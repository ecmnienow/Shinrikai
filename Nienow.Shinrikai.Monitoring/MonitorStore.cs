using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Monitoring
{
    /// <summary>
    /// Tabela de monitor do original (VOC_MONITOR, TRL_MONITOR, KAN_MONITOR, EXE_MONITOR). Todas têm o
    /// mesmo layout: {P}ID, {P}USR_ID, {item}, {P}COUNTER, {P}FAILS, {P}SUCCESSES, {P}LASTHIT.
    /// Os nomes vêm só de <see cref="MonitorTables"/>, nunca de entrada do usuário.
    /// </summary>
    public sealed class MonitorTable(string table, string prefix, string itemColumn, string generator, bool hasCounter = true)
    {
        private readonly string _prefix = prefix;

        public string Table { get; } = table;
        public string ItemColumn { get; } = itemColumn;
        public string Generator { get; } = generator;
        public bool HasCounter { get; } = hasCounter;
        public string Id => _prefix + "ID";
        public string User => _prefix + "USR_ID";
        public string Counter => _prefix + "COUNTER";
        public string Fails => _prefix + "FAILS";
        public string Successes => _prefix + "SUCCESSES";
        public string LastHit => _prefix + "LASTHIT";
    }

    public static class MonitorTables
    {
        /// <summary>Estudo de vocabulário.</summary>
        public static readonly MonitorTable Vocabulary = new MonitorTable("VOC_MONITOR", "VMN_", "VMN_VCB_ID", "VOCMONITOR_ID_GEN");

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
            var sql = $"SELECT * FROM {t.Table} WHERE {t.ItemColumn} = @ITEM AND {t.User} = @USR";
            return _db.QuerySingleOrDefaultAsync(sql, r => Map(r, t), ct, ("@ITEM", itemId), ("@USR", userId));
        }

        public async Task<IReadOnlyDictionary<int, Monitor>> GetManyAsync(MonitorTable t, int userId, IReadOnlyList<int> itemIds, CancellationToken ct = default)
        {
            var monitors = new Dictionary<int, Monitor>();
            if (itemIds.Count == 0)
                return monitors;

            var parameters = new List<(string Name, object? Value)> { ("@USR", userId) };
            var inSql = DbExtensions.InClause(itemIds, parameters);

            var sql = $"SELECT * FROM {t.Table} WHERE {t.User} = @USR AND {t.ItemColumn} IN ({inSql})";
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
            var rows = await _db.QueryAsync(sql,
                r => new KeyValuePair<int, int>(r.GetInt(t.ItemColumn), r.GetInt(t.Counter)),
                ct, parameters.ToArray());

            foreach (var row in rows)
                counters.TryAdd(row.Key, row.Value);
            return counters;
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
                parameters.Add(("@USR", m.UsrID));
                parameters.Add(("@ITEM", m.VcbID));

                return _db.ExecuteAsync($@"
                    INSERT INTO {t.Table} ({t.Id}, {t.User}, {t.ItemColumn}, {counterColumn}{t.Fails}, {t.Successes}, {t.LastHit})
                    VALUES (GEN_ID({t.Generator}, 1), @USR, @ITEM, {counterValue}@FAI, @SUC, @HIT)",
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
