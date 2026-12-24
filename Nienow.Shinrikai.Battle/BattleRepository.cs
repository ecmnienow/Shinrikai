using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;

namespace Nienow.Shinrikai.Battle
{
    public interface IBattleRepository
    {
        Task<IReadOnlyList<TBattle>> ListAsync(CancellationToken ct = default);
        Task SaveAsync(TBattle battle, CancellationToken ct = default);
        Task<IReadOnlyList<TCreature>> ListCreaturesAsync(CancellationToken ct = default);
        Task SaveForTeachersAsync(string creature, bool enabled, CancellationToken ct = default);
        Task SaveOrderAsync(IReadOnlyList<string> creatures, CancellationToken ct = default);
        /// <summary>As do aluno, da mais recente para a mais antiga.</summary>
        Task<IReadOnlyList<TVictory>> ListVictoriesAsync(int userId, CancellationToken ct = default);
        Task AddVictoryAsync(int userId, string creature, CancellationToken ct = default);
        /// <summary>Cria BATTLES, CREATURES e VICTORIES quando faltam (a base original não tinha) e traz para CREATURES o que estava em TEACHER_CREATURES.</summary>
        Task EnsureTablesAsync(CancellationToken ct = default);
    }

    public sealed class BattleRepository(IShinrikaiDb db) : IBattleRepository
    {
        private readonly IShinrikaiDb _db = db;

        public Task<IReadOnlyList<TBattle>> ListAsync(CancellationToken ct = default) =>
            _db.QueryAsync("SELECT BAT_MODALITY, BAT_CREATURE FROM BATTLES", r => new TBattle(r.GetString(0), r.GetString(1)), ct);

        public Task SaveAsync(TBattle battle, CancellationToken ct = default) =>
            _db.ExecuteAsync(@"
                UPDATE OR INSERT INTO BATTLES (BAT_MODALITY, BAT_CREATURE) VALUES (@MOD, @CRT)
                MATCHING (BAT_MODALITY)",
                ct, ("@MOD", battle.Modality), ("@CRT", battle.Creature));

        public Task<IReadOnlyList<TCreature>> ListCreaturesAsync(CancellationToken ct = default) =>
            _db.QueryAsync(
                "SELECT CRT_ID, CRT_TEACHERS, CRT_ORDER FROM CREATURES ORDER BY CRT_ORDER NULLS LAST, CRT_ID",
                r => new TCreature(r.GetString(0), r.GetNullableString("CRT_TEACHERS") == "S", r.IsDBNull(2) ? null : r.GetInt32(2)), ct);

        public Task SaveForTeachersAsync(string creature, bool enabled, CancellationToken ct = default) =>
            _db.ExecuteAsync(
                "UPDATE OR INSERT INTO CREATURES (CRT_ID, CRT_TEACHERS) VALUES (@CRT, @TCH) MATCHING (CRT_ID)",
                ct, ("@CRT", creature), ("@TCH", enabled ? "S" : null));

        /// <summary>Um MERGE só, para a ordem nunca ficar gravada pela metade.</summary>
        public Task SaveOrderAsync(IReadOnlyList<string> creatures, CancellationToken ct = default)
        {
            var rows = creatures.Select((_, i) => $"SELECT CAST(@C{i} AS VARCHAR(30)) AS ID, {i} AS POS FROM RDB$DATABASE");
            return _db.ExecuteAsync($@"
                MERGE INTO CREATURES USING ({string.Join(" UNION ALL ", rows)}) N ON CRT_ID = N.ID
                WHEN MATCHED THEN UPDATE SET CRT_ORDER = N.POS
                WHEN NOT MATCHED THEN INSERT (CRT_ID, CRT_ORDER) VALUES (N.ID, N.POS)",
                ct, creatures.Select((c, i) => ($"@C{i}", (object?)c)).ToArray());
        }

        public Task<IReadOnlyList<TVictory>> ListVictoriesAsync(int userId, CancellationToken ct = default) =>
            _db.QueryAsync(
                "SELECT VIC_CREATURE, COUNT(*), MIN(VIC_DATETIME) FROM VICTORIES WHERE VIC_USR_ID = @USR GROUP BY VIC_CREATURE ORDER BY 3 DESC",
                r => new TVictory(r.GetString(0), r.GetInt32(1), r.GetDateTime(2)), ct, ("@USR", userId));

        public Task AddVictoryAsync(int userId, string creature, CancellationToken ct = default) =>
            _db.ExecuteAsync(
                "INSERT INTO VICTORIES (VIC_USR_ID, VIC_CREATURE, VIC_DATETIME) VALUES (@USR, @CRT, CURRENT_TIMESTAMP)",
                ct, ("@USR", userId), ("@CRT", creature));

        public async Task EnsureTablesAsync(CancellationToken ct = default)
        {
            await EnsureTableAsync("BATTLES", @"
                CREATE TABLE BATTLES (
                  BAT_MODALITY  VARCHAR(30) NOT NULL,
                  BAT_CREATURE  VARCHAR(30) NOT NULL,
                  CONSTRAINT PK_BATTLES PRIMARY KEY (BAT_MODALITY)
                )", ct);
            await EnsureTableAsync("CREATURES", @"
                CREATE TABLE CREATURES (
                  CRT_ID        VARCHAR(30) NOT NULL,
                  CRT_TEACHERS  CHAR(1),
                  CRT_ORDER     INTEGER,
                  CONSTRAINT PK_CREATURES PRIMARY KEY (CRT_ID)
                )", ct);
            await EnsureTableAsync("VICTORIES", @"
                CREATE TABLE VICTORIES (
                  VIC_USR_ID    INTEGER NOT NULL,
                  VIC_CREATURE  VARCHAR(30) NOT NULL,
                  VIC_DATETIME  TIMESTAMP WITH TIME ZONE NOT NULL,
                  CONSTRAINT PK_VICTORIES PRIMARY KEY (VIC_USR_ID, VIC_CREATURE, VIC_DATETIME)
                )", ct);
            if (!await HasTableAsync("TEACHER_CREATURES", ct))
                return;

            await _db.ExecuteAsync(@"
                MERGE INTO CREATURES USING TEACHER_CREATURES ON CRT_ID = TCR_CREATURE
                WHEN NOT MATCHED THEN INSERT (CRT_ID, CRT_TEACHERS) VALUES (TCR_CREATURE, 'S')", ct);
            await _db.ExecuteAsync("DROP TABLE TEACHER_CREATURES", ct);
        }

        private async Task EnsureTableAsync(string table, string create, CancellationToken ct)
        {
            if (!await HasTableAsync(table, ct))
                await _db.ExecuteAsync(create, ct);
        }

        private async Task<bool> HasTableAsync(string table, CancellationToken ct) =>
            await _db.ScalarAsync("SELECT 1 FROM RDB$RELATIONS WHERE RDB$RELATION_NAME = @TBL", ct, ("@TBL", table)) != null;
    }
}
