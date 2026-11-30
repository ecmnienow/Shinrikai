using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Monitoring;

namespace Nienow.Shinrikai.Tests
{
    /// <summary>Conhecimento declarado em memória, com o horário de acesso de cada item.</summary>
    public sealed class FakeKnowledge : IKnowledgeStore
    {
        private readonly Dictionary<string, Dictionary<int, DateTime>> _declared = new Dictionary<string, Dictionary<int, DateTime>>();

        public DateTime Access(KnowledgeTable table, int userId, int itemId) => Items(table, userId)[itemId];

        public Task DeclareAsync(KnowledgeTable table, int userId, int itemId, DateTime now, CancellationToken ct = default)
        {
            Items(table, userId)[itemId] = now;
            return Task.CompletedTask;
        }

        public Task<IReadOnlySet<int>> GetDeclaredAsync(KnowledgeTable table, int userId, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlySet<int>>(new HashSet<int>(Items(table, userId).Keys));

        private Dictionary<int, DateTime> Items(KnowledgeTable table, int userId)
        {
            var key = $"{table.Table}|{userId}";
            if (!_declared.TryGetValue(key, out var items))
                _declared[key] = items = new Dictionary<int, DateTime>();
            return items;
        }
    }

    /// <summary>Relógio parado, em UTC, para conferir as datas gravadas.</summary>
    public sealed class FixedClock(DateTime now) : TimeProvider
    {
        public static readonly DateTime Now = new DateTime(2026, 11, 29, 10, 30, 0);

        private readonly DateTimeOffset _now = new DateTimeOffset(now, TimeSpan.Zero);

        public FixedClock() : this(Now) { }

        public override DateTimeOffset GetUtcNow() => _now;

        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
    }
}
