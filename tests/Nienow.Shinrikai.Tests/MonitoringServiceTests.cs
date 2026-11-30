using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using Nienow.Shinrikai.Monitoring;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    public sealed class MonitoringServiceTests
    {
        /// <summary>Grava as interações, ou lança <see cref="Error"/> quando definido.</summary>
        private sealed class FakeInteractions : IMonitoringRepository
        {
            public List<string> Rows { get; } = new List<string>();
            public Exception? Error { get; set; }

            public Task AddMonitorAsync(int userId, string screen, string action, string? option, string? sessionId, CancellationToken ct = default)
            {
                if (Error != null)
                    throw Error;
                Rows.Add($"{userId}|{screen}|{action}|{option}|{sessionId}");
                return Task.CompletedTask;
            }
        }

        private sealed class CountingLogger : ILogger<MonitoringService>
        {
            public int Warnings { get; private set; }

            public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

            public bool IsEnabled(LogLevel logLevel) => true;

            public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
            {
                if (logLevel == LogLevel.Warning)
                    Warnings++;
            }
        }

        private readonly FakeInteractions _repository = new FakeInteractions();
        private readonly CountingLogger _logger = new CountingLogger();

        private MonitoringService Service() => new MonitoringService(_repository, _logger);

        [Fact]
        public async Task Interaction_is_recorded_as_given()
        {
            await Service().AddAsync(7, "Vocabulario", "Responder", null, "s1");

            Assert.Equal("7|Vocabulario|Responder||s1", Assert.Single(_repository.Rows));
            Assert.Equal(0, _logger.Warnings);
        }

        [Fact]
        public async Task Database_failure_is_logged_and_does_not_break_the_request()
        {
            _repository.Error = new InvalidOperationException("banco fora");

            await Service().AddAsync(7, "Texto", "Abrir", "3", null);

            Assert.Equal(1, _logger.Warnings);
        }

        [Fact]
        public async Task Cancellation_is_not_swallowed()
        {
            _repository.Error = new OperationCanceledException();

            await Assert.ThrowsAsync<OperationCanceledException>(() => Service().AddAsync(7, "Texto", "Abrir", null, null));
            Assert.Equal(0, _logger.Warnings);
        }

        [Fact]
        public void Table_columns_come_from_the_prefix()
        {
            Assert.Equal("VMN_COUNTER", MonitorTables.Vocabulary.Counter);
            Assert.Equal("KMN_LASTHIT", MonitorTables.Kanji.LastHit);
            Assert.False(MonitorTables.Exercise.HasCounter);
            Assert.True(MonitorTables.Transcription.HasCounter);
            Assert.Equal("GMN_USR_ID", KnowledgeTables.Grammar.User);
            Assert.Equal("TMN_KNOWLEDGE", KnowledgeTables.Text.Knowledge);
        }
    }
}
