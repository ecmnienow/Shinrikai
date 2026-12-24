using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Battle;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api
{
    /// <summary>
    /// Ao iniciar a API, ajusta o banco ao que o código espera: cria USERS.USR_CREATED, USR_DELETED, USR_HIDE_SENSITIVE, USR_BLOCK_SENSITIVE e as tabelas BATTLES, CREATURES e VICTORIES se
    /// faltarem, separa VOC_MONITOR por modalidade (VMN_MODE), corrige em INTERACTIONS o "Proxima anterior" do original e troca por hash as senhas ainda em texto puro (herdadas da base original).
    /// Roda em segundo plano; enquanto isso, o login aceita a senha antiga e já a converte. Se o banco
    /// ainda não respondeu (a VM do Firebird pode subir depois), tenta de novo algumas vezes.
    /// </summary>
    public sealed class DatabaseMigration(IServiceScopeFactory scopes, IConfiguration configuration, ILogger<DatabaseMigration> logger) : BackgroundService
    {
        private const int Attempts = 5;
        private static readonly TimeSpan RetryDelay = TimeSpan.FromSeconds(30);

        private readonly IServiceScopeFactory _scopes = scopes;
        private readonly IConfiguration _configuration = configuration;
        private readonly ILogger<DatabaseMigration> _logger = logger;

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            if (!ShinrikaiDB.IsConfigured(_configuration.GetConnectionString("ShinrikaiDB")))
                return;

            for (var attempt = 1; attempt <= Attempts; attempt++)
            {
                try
                {
                    using (var scope = _scopes.CreateScope())
                    {
                        var users = scope.ServiceProvider.GetRequiredService<UserService>();
                        await users.EnsureUserColumnsAsync(stoppingToken);
                        await scope.ServiceProvider.GetRequiredService<BattleService>().EnsureTablesAsync(stoppingToken);
                        var db = scope.ServiceProvider.GetRequiredService<IShinrikaiDb>();
                        await new MonitorStore(db).EnsureVocabularyModesAsync(stoppingToken);
                        await new MonitoringRepository(db).RenamePreviousPageActionAsync(stoppingToken);
                        var count = await users.HashPlainPasswordsAsync(stoppingToken);
                        if (count > 0)
                            _logger.LogInformation("Senhas em texto puro convertidas para hash: {Count}.", count);
                    }
                    return;
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    return;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Migração do banco falhou (tentativa {Attempt} de {Attempts}).", attempt, Attempts);
                    if (attempt == Attempts)
                        return;
                    await Task.Delay(RetryDelay, stoppingToken);
                }
            }
        }
    }
}
