using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;

namespace Nienow.Shinrikai.Monitoring
{
    /// <summary>
    /// Log de interações do usuário (tabela INTERACTIONS), port de MonitoringManager.
    /// Uma falha ao gravar é registrada mas não derruba a requisição; o resumo de uso lança normalmente.
    /// </summary>
    public interface IMonitoringService
    {
        Task AddAsync(int userId, string screen, string action, string? option, string? sessionId, CancellationToken ct = default);

        /// <summary>Uso do sistema do dia <paramref name="from"/> ao dia <paramref name="until"/>, os dois inclusive; nulo deixa o lado aberto.</summary>
        Task<UsageReport> GetUsageAsync(DateTime? from, DateTime? until, bool studentsOnly, CancellationToken ct = default);
    }

    public sealed class MonitoringService(IMonitoringRepository repository, ILogger<MonitoringService> logger) : IMonitoringService
    {
        private readonly IMonitoringRepository _repository = repository;
        private readonly ILogger<MonitoringService> _logger = logger;

        public async Task AddAsync(int userId, string screen, string action, string? option, string? sessionId, CancellationToken ct = default)
        {
            try
            {
                await _repository.AddMonitorAsync(userId, screen, action, option, sessionId, ct);
            }
            catch (Exception ex) when (!(ex is OperationCanceledException))
            {
                _logger.LogWarning(ex, "Falha ao registrar interação {Screen}/{Action} do usuário {UserId}", screen, action, userId);
            }
        }

        public Task<UsageReport> GetUsageAsync(DateTime? from, DateTime? until, bool studentsOnly, CancellationToken ct = default) =>
            _repository.GetUsageAsync(from?.Date, until?.Date.AddDays(1), studentsOnly, ct);
    }
}
