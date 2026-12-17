using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Monitoring;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Tests
{
    /// <summary>Tabelas de monitor em memória. Guarda cópias, como o banco (alterar o objeto lido não grava).</summary>
    public sealed class FakeMonitors : IMonitorStore
    {
        private readonly Dictionary<string, Monitor> _rows = new Dictionary<string, Monitor>();

        public int Count => _rows.Count;

        /// <summary>O registro gravado, ou null.</summary>
        public Monitor? Find(MonitorTable table, int userId, int itemId) =>
            _rows.TryGetValue(Key(table, userId, itemId), out var monitor) ? monitor : null;

        public Monitor Get(MonitorTable table, int userId, int itemId) => _rows[Key(table, userId, itemId)];

        public Task<Monitor?> GetAsync(MonitorTable table, int userId, int itemId, CancellationToken ct = default)
        {
            var monitor = Find(table, userId, itemId);
            return Task.FromResult(monitor == null ? null : Clone(monitor));
        }

        public Task<IReadOnlyDictionary<int, int>> GetCountersAsync(MonitorTable table, int userId, IReadOnlyList<int> itemIds, CancellationToken ct = default)
        {
            var counters = new Dictionary<int, int>();
            foreach (var itemId in itemIds)
            {
                var monitor = Find(table, userId, itemId);
                if (monitor != null)
                    counters[itemId] = monitor.Counter;
            }
            return Task.FromResult<IReadOnlyDictionary<int, int>>(counters);
        }

        public Task<IReadOnlyDictionary<int, Monitor>> GetManyAsync(MonitorTable table, int userId, IReadOnlyList<int> itemIds, CancellationToken ct = default)
        {
            var monitors = new Dictionary<int, Monitor>();
            foreach (var itemId in itemIds)
            {
                var monitor = Find(table, userId, itemId);
                if (monitor != null)
                    monitors[itemId] = Clone(monitor);
            }
            return Task.FromResult<IReadOnlyDictionary<int, Monitor>>(monitors);
        }

        public Task SaveAsync(MonitorTable table, Monitor monitor, CancellationToken ct = default)
        {
            if (monitor.IsNew)
                monitor.ID = _rows.Count + 1;
            _rows[Key(table, monitor.UsrID, monitor.VcbID)] = Clone(monitor);
            return Task.CompletedTask;
        }

        private static string Key(MonitorTable table, int userId, int itemId) => $"{table.Table}|{table.Mode}|{userId}|{itemId}";

        private static Monitor Clone(Monitor m) =>
            new Monitor
            {
                ID = m.ID,
                UsrID = m.UsrID,
                VcbID = m.VcbID,
                Counter = m.Counter,
                FailCounter = m.FailCounter,
                SuccessCounter = m.SuccessCounter,
                LastHittedTime = m.LastHittedTime,
            };
    }
}
