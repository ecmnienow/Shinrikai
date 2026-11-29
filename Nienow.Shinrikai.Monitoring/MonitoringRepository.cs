using System;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;

namespace Nienow.Shinrikai.Monitoring
{
    public interface IMonitoringRepository
    {
        Task AddMonitorAsync(int userId, string screen, string action, string? option, string? sessionId, CancellationToken ct = default);
    }

    /// <summary>Port de DBMonitoring.cs: grava uma interação na tabela INTERACTIONS.</summary>
    public sealed class MonitoringRepository(IShinrikaiDb db) : IMonitoringRepository
    {
        private readonly IShinrikaiDb _db = db;

        public Task AddMonitorAsync(int userId, string screen, string action, string? option, string? sessionId, CancellationToken ct = default) =>
            _db.ExecuteAsync(@"
                INSERT INTO INTERACTIONS (ITR_ID, ITR_USR_ID, ITR_SCR_NAME, ITR_SCR_ACTION, ITR_SCR_OPTION, ITR_DATETIME, ITR_SESSIONID)
                VALUES (GEN_ID(INTERACTIONS_ID_GEN, 1), @USR, @NAM, @ACT, @OPT, @DAT, @SES)",
                ct, ("@USR", userId), ("@NAM", screen), ("@ACT", action), ("@OPT", option), ("@DAT", DateTime.Now), ("@SES", sessionId));
    }
}
