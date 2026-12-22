using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Monitoring
{
    /// <summary>
    /// Tabela de monitor do original (VOC_MONITOR, TRL_MONITOR, KAN_MONITOR, EXE_MONITOR). Todas têm o
    /// mesmo layout: {P}ID, {P}USR_ID, {item}, {P}COUNTER, {P}FAILS, {P}SUCCESSES, {P}LASTHIT.
    /// Com <paramref name="mode"/>, a tabela guarda um registro por modalidade em {P}MODE, e cada
    /// <see cref="MonitorTable"/> enxerga só o da sua (a modalidade vai ao SQL como @MODE). Os nomes vêm só de
    /// <see cref="MonitorTables"/>, nunca de entrada do usuário (por isso entram direto no SQL).
    /// </summary>
    public sealed class MonitorTable(string table, string prefix, string itemColumn, string generator, bool hasCounter = true, string? mode = null)
    {
        private readonly string _prefix = prefix;

        public string Table { get; } = table;
        public string ItemColumn { get; } = itemColumn;
        public string Generator { get; } = generator;
        public bool HasCounter { get; } = hasCounter;
        public string? Mode { get; } = mode;
        public string Id => _prefix + "ID";
        public string User => _prefix + "USR_ID";
        public string Counter => _prefix + "COUNTER";
        public string Fails => _prefix + "FAILS";
        public string Successes => _prefix + "SUCCESSES";
        public string LastHit => _prefix + "LASTHIT";
        public string ModeColumn => _prefix + "MODE";
    }

    public static class MonitorTables
    {
        /// <summary>Modalidades do vocabulário: o idioma da resposta e a escrita do japonês.</summary>
        public static readonly string[] VocabularyModes = { "JA-KANA", "JA-KANJI", "PT-KANA", "PT-KANJI" };

        /// <summary>
        /// Estudo de vocabulário. O TCC (4.1.8) registra erros e acertos separados por modalidade; a escrita
        /// em kanji, acréscimo do port, também tem o seu.
        /// </summary>
        public static MonitorTable Vocabulary(bool toJapanese, bool useKanji) =>
            new MonitorTable("VOC_MONITOR", "VMN_", "VMN_VCB_ID", "VOCMONITOR_ID_GEN", true, $"{(toJapanese ? "JA" : "PT")}-{(useKanji ? "KANJI" : "KANA")}");

        /// <summary>
        /// Transcrição e palavras do stretchtext (mesma tabela). O original inseria pelo DBText com o
        /// gerador de outra tabela; aqui os dois usam o da própria.
        /// </summary>
        public static readonly MonitorTable Transcription = new MonitorTable("TRL_MONITOR", "TMN_", "TMN_VCB_ID", "TRLCMONITOR_ID_GEN");

        /// <summary>Leitura de kanjis.</summary>
        public static readonly MonitorTable Kanji = new MonitorTable("KAN_MONITOR", "KMN_", "KMN_KNJ_ID", "KANMONITOR_ID_GEN");

        /// <summary>Exercícios (sem coluna de contador).</summary>
        public static readonly MonitorTable Exercise = new MonitorTable("EXE_MONITOR", "EMN_", "EMN_EXR_ID", "EXEMONITOR_ID_GEN", false);
    }

    public interface IMonitorStore
    {
        Task<Monitor?> GetAsync(MonitorTable table, int userId, int itemId, CancellationToken ct = default);

        /// <summary>Contador de cada item para o usuário (só itens com registro).</summary>
        Task<IReadOnlyDictionary<int, int>> GetCountersAsync(MonitorTable table, int userId, IReadOnlyList<int> itemIds, CancellationToken ct = default);

        /// <summary>Monitor de cada item para o usuário (só itens com registro).</summary>
        Task<IReadOnlyDictionary<int, Monitor>> GetManyAsync(MonitorTable table, int userId, IReadOnlyList<int> itemIds, CancellationToken ct = default);

        Task SaveAsync(MonitorTable table, Monitor monitor, CancellationToken ct = default);
    }

    public static class MonitorStoreExtensions
    {
        /// <summary>Lê (ou cria) o monitor do usuário para o item, aplica a regra e grava (o ManageMistake do original).</summary>
        public static async Task UpdateAsync(this IMonitorStore store, MonitorTable table, int userId, int itemId, Action<Monitor> apply, CancellationToken ct = default)
        {
            var monitor = await store.GetAsync(table, userId, itemId, ct)
                ?? new Monitor { UsrID = userId, VcbID = itemId };

            apply(monitor);
            await store.SaveAsync(table, monitor, ct);
        }
    }

    public sealed class MonitorStore(IShinrikaiDb db) : IMonitorStore
    {
        private readonly IShinrikaiDb _db = db;

        public Task<Monitor?> GetAsync(MonitorTable t, int userId, int itemId, CancellationToken ct = default)
        {
            var parameters = new List<(string Name, object? Value)> { ("@ITEM", itemId), ("@USR", userId) };
            var sql = $"SELECT * FROM {t.Table} WHERE {t.ItemColumn} = @ITEM AND {t.User} = @USR";
            if (t.Mode != null)
            {
                sql += $" AND {t.ModeColumn} = @MODE";
                parameters.Add(("@MODE", t.Mode));
            }
            return _db.QuerySingleOrDefaultAsync(sql, r => Map(r, t), ct, parameters.ToArray());
        }

        public async Task<IReadOnlyDictionary<int, Monitor>> GetManyAsync(MonitorTable t, int userId, IReadOnlyList<int> itemIds, CancellationToken ct = default)
        {
            var monitors = new Dictionary<int, Monitor>();
            if (itemIds.Count == 0)
                return monitors;

            var parameters = new List<(string Name, object? Value)> { ("@USR", userId) };
            var inSql = DbExtensions.InClause(itemIds, parameters);

            var sql = $"SELECT * FROM {t.Table} WHERE {t.User} = @USR AND {t.ItemColumn} IN ({inSql})";
            if (t.Mode != null)
            {
                sql += $" AND {t.ModeColumn} = @MODE";
                parameters.Add(("@MODE", t.Mode));
            }
            foreach (var monitor in await _db.QueryAsync(sql, r => Map(r, t), ct, parameters.ToArray()))
                monitors.TryAdd(monitor.VcbID, monitor);
            return monitors;
        }

        public async Task<IReadOnlyDictionary<int, int>> GetCountersAsync(MonitorTable t, int userId, IReadOnlyList<int> itemIds, CancellationToken ct = default)
        {
            var counters = new Dictionary<int, int>();
            if (itemIds.Count == 0 || !t.HasCounter)
                return counters;

            var parameters = new List<(string Name, object? Value)> { ("@USR", userId) };
            var inSql = DbExtensions.InClause(itemIds, parameters);

            var sql = $"SELECT {t.ItemColumn}, {t.Counter} FROM {t.Table} WHERE {t.User} = @USR AND {t.ItemColumn} IN ({inSql})";
            if (t.Mode != null)
            {
                sql += $" AND {t.ModeColumn} = @MODE";
                parameters.Add(("@MODE", t.Mode));
            }
            var rows = await _db.QueryAsync(sql,
                r => new KeyValuePair<int, int>(r.GetInt(t.ItemColumn), r.GetInt(t.Counter)),
                ct, parameters.ToArray());

            foreach (var row in rows)
                counters.TryAdd(row.Key, row.Value);
            return counters;
        }

        /// <summary>
        /// Leva um banco anterior às modalidades ao VOC_MONITOR com VMN_MODE. Cada linha antiga, que misturava as
        /// modalidades, vira uma por modalidade com os mesmos contadores, para o aluno não perder o "Refazer erradas".
        /// O DDL do Firebird só vale após o commit, então são passos separados, e cada um confere o estado antes:
        /// uma migração interrompida continua de onde parou.
        /// </summary>
        public async Task EnsureVocabularyModesAsync(CancellationToken ct = default)
        {
            if (await _db.ScalarAsync(@"
                SELECT 1 FROM RDB$RELATION_FIELDS
                WHERE RDB$RELATION_NAME = 'VOC_MONITOR' AND RDB$FIELD_NAME = 'VMN_MODE'", ct) == null)
                await _db.ExecuteAsync("ALTER TABLE VOC_MONITOR ADD VMN_MODE VARCHAR(8)", ct);

            var uniqueColumns = Convert.ToInt32(await _db.ScalarAsync(@"
                SELECT COUNT(*) FROM RDB$RELATION_CONSTRAINTS C
                JOIN RDB$INDEX_SEGMENTS S ON S.RDB$INDEX_NAME = C.RDB$INDEX_NAME
                WHERE C.RDB$CONSTRAINT_NAME = 'UQ_VOC_MONITOR'", ct));
            // A chave única antiga (usuário, palavra) barra a linha por modalidade. O nome varia: UQ_VOC_MONITOR no
            // schema.sql anterior, UNQ_VOC_MONITOR_1 no banco do original.
            var oldKeys = await _db.QueryAsync(@"
                SELECT TRIM(C.RDB$CONSTRAINT_NAME) AS NAME FROM RDB$RELATION_CONSTRAINTS C
                JOIN RDB$INDEX_SEGMENTS S ON S.RDB$INDEX_NAME = C.RDB$INDEX_NAME
                WHERE C.RDB$RELATION_NAME = 'VOC_MONITOR' AND C.RDB$CONSTRAINT_TYPE = 'UNIQUE'
                GROUP BY C.RDB$CONSTRAINT_NAME HAVING COUNT(*) = 2", r => r.GetNullableString("NAME"), ct);
            foreach (var key in oldKeys)
                await _db.ExecuteAsync($"ALTER TABLE VOC_MONITOR DROP CONSTRAINT {key}", ct);

            if (await _db.ScalarAsync("SELECT FIRST 1 1 FROM VOC_MONITOR WHERE VMN_MODE IS NULL", ct) != null)
            {
                var copies = MonitorTables.VocabularyModes.Skip(1).Select(mode => $@"
                    INSERT INTO VOC_MONITOR (VMN_ID, VMN_USR_ID, VMN_VCB_ID, VMN_COUNTER, VMN_FAILS, VMN_SUCCESSES, VMN_LASTHIT, VMN_MODE)
                    SELECT GEN_ID(VOCMONITOR_ID_GEN, 1), VMN_USR_ID, VMN_VCB_ID, VMN_COUNTER, VMN_FAILS, VMN_SUCCESSES, VMN_LASTHIT, '{mode}'
                    FROM VOC_MONITOR WHERE VMN_MODE IS NULL;");
                // Num bloco só, para as cópias e a marcação da linha original serem gravadas juntas.
                await _db.ExecuteAsync($@"EXECUTE BLOCK AS BEGIN {string.Concat(copies)}
                    UPDATE VOC_MONITOR SET VMN_MODE = '{MonitorTables.VocabularyModes[0]}' WHERE VMN_MODE IS NULL;
                    END", ct);
            }

            if (Convert.ToInt32(await _db.ScalarAsync(@"
                SELECT COALESCE(RDB$NULL_FLAG, 0) FROM RDB$RELATION_FIELDS
                WHERE RDB$RELATION_NAME = 'VOC_MONITOR' AND RDB$FIELD_NAME = 'VMN_MODE'", ct)) == 0)
                await _db.ExecuteAsync("ALTER TABLE VOC_MONITOR ALTER VMN_MODE SET NOT NULL", ct);
            if (uniqueColumns != 3)
                await _db.ExecuteAsync("ALTER TABLE VOC_MONITOR ADD CONSTRAINT UQ_VOC_MONITOR UNIQUE (VMN_USR_ID, VMN_VCB_ID, VMN_MODE)", ct);
        }

        public Task SaveAsync(MonitorTable t, Monitor m, CancellationToken ct = default)
        {
            var parameters = new List<(string Name, object? Value)>
            {
                ("@FAI", m.FailCounter),
                ("@SUC", m.SuccessCounter),
                ("@HIT", m.LastHittedTime),
            };
            if (t.HasCounter)
                parameters.Add(("@CNT", m.Counter));

            if (m.IsNew)
            {
                var counterColumn = t.HasCounter ? t.Counter + ", " : "";
                var counterValue = t.HasCounter ? "@CNT, " : "";
                var modeColumn = t.Mode == null ? "" : t.ModeColumn + ", ";
                var modeValue = t.Mode == null ? "" : "@MODE, ";
                parameters.Add(("@USR", m.UsrID));
                parameters.Add(("@ITEM", m.VcbID));
                if (t.Mode != null)
                    parameters.Add(("@MODE", t.Mode));

                return _db.ExecuteAsync($@"
                    INSERT INTO {t.Table} ({t.Id}, {t.User}, {t.ItemColumn}, {modeColumn}{counterColumn}{t.Fails}, {t.Successes}, {t.LastHit})
                    VALUES (GEN_ID({t.Generator}, 1), @USR, @ITEM, {modeValue}{counterValue}@FAI, @SUC, @HIT)",
                    ct, parameters.ToArray());
            }

            var counterSet = t.HasCounter ? t.Counter + " = @CNT, " : "";
            parameters.Add(("@ID", m.ID));
            return _db.ExecuteAsync(
                $"UPDATE {t.Table} SET {counterSet}{t.Fails} = @FAI, {t.Successes} = @SUC, {t.LastHit} = @HIT WHERE {t.Id} = @ID",
                ct, parameters.ToArray());
        }

        private static Monitor Map(DbDataReader r, MonitorTable t) =>
            new Monitor
            {
                ID = r.GetInt(t.Id),
                UsrID = r.GetInt(t.User),
                VcbID = r.GetInt(t.ItemColumn),
                Counter = t.HasCounter ? r.GetInt(t.Counter) : 0,
                FailCounter = r.GetInt(t.Fails),
                SuccessCounter = r.GetInt(t.Successes),
                LastHittedTime = r.GetDateTimeOrDefault(t.LastHit),
            };
    }
}
