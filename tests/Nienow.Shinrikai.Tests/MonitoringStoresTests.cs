using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    /// <summary>
    /// Só roda contra um Firebird de verdade, com a connection string em SHINRIKAI_TEST_DB: um banco descartável
    /// criado por database/create-database.ps1 -SkipUserSecrets. Cada teste usa um usuário sorteado.
    /// </summary>
    public sealed class DatabaseFactAttribute : FactAttribute
    {
        /// <summary>Coleção das classes com testes de banco: em paralelo, o DDL de uma trava o da outra ("lock conflict on no wait").</summary>
        public const string Collection = "Database";

        public static readonly string? ConnectionString = Environment.GetEnvironmentVariable("SHINRIKAI_TEST_DB");

        public DatabaseFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(ConnectionString))
                Skip = "Defina SHINRIKAI_TEST_DB com a connection string de um banco descartável.";
        }
    }

    [Collection(DatabaseFactAttribute.Collection)]
    public sealed class MonitoringStoresTests
    {
        private static readonly DateTime Now = new DateTime(2026, 12, 17, 9, 30, 0);

        private readonly IShinrikaiDb _db = new ShinrikaiDB(Options.Create(new ShinrikaiDbOptions { ShinrikaiDB = DatabaseFactAttribute.ConnectionString ?? "" }));
        private readonly int _user = Random.Shared.Next(1_000_000, int.MaxValue);

        [DatabaseFact]
        public async Task Each_vocabulary_modality_has_its_own_row()
        {
            var store = new MonitorStore(_db);
            await store.UpdateAsync(MonitorTables.Vocabulary(true, false), _user, 1, m => FragmentVariation.ApplyVocabulary(m, false, Now));
            await store.UpdateAsync(MonitorTables.Vocabulary(false, true), _user, 1, m => FragmentVariation.ApplyVocabulary(m, true, Now));

            Assert.Equal(10, (await store.GetAsync(MonitorTables.Vocabulary(true, false), _user, 1))!.Counter);
            Assert.Equal(1, (await store.GetAsync(MonitorTables.Vocabulary(false, true), _user, 1))!.SuccessCounter);
            Assert.Null(await store.GetAsync(MonitorTables.Vocabulary(false, false), _user, 1));
        }

        [DatabaseFact]
        public async Task The_migration_copies_each_old_row_to_every_modality()
        {
            // Qualquer que seja o layout do banco de teste, volta o VOC_MONITOR ao anterior às modalidades, com uma linha antiga do usuário.
            var store = new MonitorStore(_db);
            await store.EnsureVocabularyModesAsync();
            await _db.ExecuteAsync($"DELETE FROM VOC_MONITOR WHERE VMN_MODE <> '{MonitorTables.VocabularyModes[0]}'");
            await _db.ExecuteAsync("ALTER TABLE VOC_MONITOR DROP CONSTRAINT UQ_VOC_MONITOR");
            await _db.ExecuteAsync("ALTER TABLE VOC_MONITOR DROP VMN_MODE");
            // Com o nome do banco do original, não o do schema.sql.
            await _db.ExecuteAsync("ALTER TABLE VOC_MONITOR ADD CONSTRAINT UNQ_VOC_MONITOR_1 UNIQUE (VMN_USR_ID, VMN_VCB_ID)");
            await _db.ExecuteAsync(@"
                INSERT INTO VOC_MONITOR (VMN_ID, VMN_USR_ID, VMN_VCB_ID, VMN_COUNTER, VMN_FAILS, VMN_SUCCESSES)
                VALUES (GEN_ID(VOCMONITOR_ID_GEN, 1), @USR, 3, 7, 2, 5)", default, ("@USR", _user));

            await store.EnsureVocabularyModesAsync();
            await store.EnsureVocabularyModesAsync();

            var rows = await _db.QueryAsync("SELECT * FROM VOC_MONITOR WHERE VMN_USR_ID = @USR ORDER BY VMN_MODE",
                r => $"{r.GetNullableString("VMN_MODE")} {r.GetInt("VMN_COUNTER")} {r.GetInt("VMN_FAILS")} {r.GetInt("VMN_SUCCESSES")}",
                default, ("@USR", _user));
            Assert.Equal(MonitorTables.VocabularyModes.Select(mode => $"{mode} 7 2 5"), rows);
            Assert.Equal(1, Convert.ToInt32(await _db.ScalarAsync(
                "SELECT RDB$NULL_FLAG FROM RDB$RELATION_FIELDS WHERE RDB$RELATION_NAME = 'VOC_MONITOR' AND RDB$FIELD_NAME = 'VMN_MODE'")));
            Assert.Equal(3, Convert.ToInt32(await _db.ScalarAsync(@"
                SELECT COUNT(*) FROM RDB$RELATION_CONSTRAINTS C JOIN RDB$INDEX_SEGMENTS S ON S.RDB$INDEX_NAME = C.RDB$INDEX_NAME
                WHERE C.RDB$CONSTRAINT_NAME = 'UQ_VOC_MONITOR'")));
        }

        [DatabaseFact]
        public async Task Update_creates_the_row_and_then_applies_the_rule_to_it()
        {
            var store = new MonitorStore(_db);
            await store.UpdateAsync(MonitorTables.Vocabulary(true, false), _user, 1, m => FragmentVariation.ApplyVocabulary(m, false, Now));
            await store.UpdateAsync(MonitorTables.Vocabulary(true, false), _user, 1, m => FragmentVariation.ApplyVocabulary(m, true, Now));

            var monitor = await store.GetAsync(MonitorTables.Vocabulary(true, false), _user, 1);
            Assert.Equal(new[] { 9, 1, 0 }, new[] { monitor!.Counter, monitor.FailCounter, monitor.SuccessCounter });
        }

        [DatabaseFact]
        public async Task Interaction_fits_the_columns_and_uses_the_clock()
        {
            await new MonitoringRepository(_db, new FixedClock(Now)).AddMonitorAsync(_user, "Dicionario", "Pesquisa", new string('a', 1500), "sessao");

            var where = "FROM INTERACTIONS WHERE ITR_USR_ID = @USR";
            Assert.Equal(1000, Convert.ToInt32(await _db.ScalarAsync($"SELECT CHAR_LENGTH(ITR_SCR_OPTION) {where}", default, ("@USR", _user))));
            Assert.Equal(Now, await _db.ScalarAsync($"SELECT ITR_DATETIME {where}", default, ("@USR", _user)));
        }

        [DatabaseFact]
        public async Task Usage_groups_the_period_by_screen_action_and_day()
        {
            // Um dia sorteado num futuro distante, para as interações de outras execuções não entrarem na conta.
            var day = new DateTime(2200, 1, 1).AddDays(Random.Shared.Next(0, 250_000));
            var admin = _user - 1;
            await AddUserAsync(_user, null);
            await AddUserAsync(admin, "A");
            await AddInteractionAsync(_user, day.AddMinutes(-1), "Vocabulario", "Gerar lista", "s0");
            await AddInteractionAsync(_user, day.AddHours(9), "Vocabulario", "Gerar lista", "s1");
            await AddInteractionAsync(_user, day.AddDays(1).AddMinutes(-1), "Vocabulario", "Gerar lista", "s1");
            await AddInteractionAsync(_user, day.AddDays(1).AddHours(8), "Kanji", "Pagina inicial", "s2");
            await AddInteractionAsync(admin, day.AddHours(10), "Vocabulario", "Gerar lista", "s3");
            await AddInteractionAsync(_user, day.AddDays(2), "Kanji", "Pagina inicial", "s4");

            var service = new MonitoringService(new MonitoringRepository(_db), NullLogger<MonitoringService>.Instance);
            var all = await service.GetUsageAsync(day, day.AddDays(1), false);
            Assert.Equal(new[] { 4, 2, 3 }, new[] { all.Interactions, all.Users, all.Sessions });
            Assert.Equal(new[] { "Vocabulario 3 2 2", "Kanji 1 1 1" }, all.Screens.Select(s => $"{s.Screen} {s.Interactions} {s.Users} {s.Sessions}"));
            Assert.Equal(new[] { "Vocabulario Gerar lista 3", "Kanji Pagina inicial 1" }, all.Actions.Select(a => $"{a.Screen} {a.Action} {a.Interactions}"));
            Assert.Equal(new[] { $"{day:d} 3 2", $"{day.AddDays(1):d} 1 1" }, all.Days.Select(d => $"{d.Day:d} {d.Interactions} {d.Users}"));

            var students = await service.GetUsageAsync(day, day.AddDays(1), true);
            Assert.Equal(new[] { 3, 1, 2 }, new[] { students.Interactions, students.Users, students.Sessions });

            var open = await service.GetUsageAsync(null, null, false);
            Assert.True(open.Interactions >= 6);
            Assert.Contains(open.Days, d => d.Day == day.AddDays(2));
        }

        [DatabaseFact]
        public async Task The_original_previous_page_action_gets_its_current_name()
        {
            await AddInteractionAsync(_user, Now, "Leitura de Kanjis", "Proxima anterior", "s1");
            await AddInteractionAsync(_user, Now, "Leitura de Kanjis", "Proxima pagina", "s1");

            await new MonitoringRepository(_db).RenamePreviousPageActionAsync();

            var actions = await _db.QueryAsync("SELECT ITR_SCR_ACTION FROM INTERACTIONS WHERE ITR_USR_ID = @USR ORDER BY ITR_ID",
                r => r.GetNullableString("ITR_SCR_ACTION"), default, ("@USR", _user));
            Assert.Equal(new[] { "Pagina anterior", "Proxima pagina" }, actions);
        }

        private Task AddUserAsync(int id, string? type) =>
            _db.ExecuteAsync("INSERT INTO USERS (USRID, USR_NAME, USR_LOGIN, USR_PASS, USR_TYPE) VALUES (@ID, 'Teste', @LGN, '-', @TYP)",
                default, ("@ID", id), ("@LGN", $"uso{id}"), ("@TYP", type));

        private Task AddInteractionAsync(int user, DateTime at, string screen, string action, string session) =>
            new MonitoringRepository(_db, new FixedClock(at)).AddMonitorAsync(user, screen, action, null, session);
    }
}
