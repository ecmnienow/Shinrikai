using System;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;

namespace Nienow.Shinrikai.Monitoring
{
    public interface IMonitoringRepository
    {
        Task AddMonitorAsync(int userId, string screen, string action, string? option, string? sessionId, CancellationToken ct = default);
        Task<UsageReport> GetUsageAsync(DateTime? from, DateTime? before, bool studentsOnly, CancellationToken ct = default);
    }

    /// <summary>Port de DBMonitoring.cs: grava uma interação na tabela INTERACTIONS.</summary>
    public sealed class MonitoringRepository(IShinrikaiDb db, TimeProvider? clock = null) : IMonitoringRepository
    {
        private readonly IShinrikaiDb _db = db;
        private readonly TimeProvider _clock = clock ?? TimeProvider.System;

        // Texto maior que a coluna faria o Firebird recusar a linha inteira, e a interação se perderia.
        public Task AddMonitorAsync(int userId, string screen, string action, string? option, string? sessionId, CancellationToken ct = default) =>
            _db.ExecuteAsync(@"
                INSERT INTO INTERACTIONS (ITR_ID, ITR_USR_ID, ITR_SCR_NAME, ITR_SCR_ACTION, ITR_SCR_OPTION, ITR_DATETIME, ITR_SESSIONID)
                VALUES (GEN_ID(INTERACTIONS_ID_GEN, 1), @USR, @NAM, @ACT, @OPT, @DAT, @SES)",
                ct, ("@USR", userId), ("@NAM", Fit(screen, 150)), ("@ACT", Fit(action, 150)), ("@OPT", Fit(option, 1000)),
                ("@DAT", _clock.GetLocalNow().DateTime), ("@SES", Fit(sessionId, 100)));

        /// <summary>
        /// Interações com ITR_DATETIME em [from, before). Sem <paramref name="from"/> ou <paramref name="before"/>, o período
        /// fica aberto daquele lado. Com <paramref name="studentsOnly"/>, só entram as interações de alunos.
        /// </summary>
        public async Task<UsageReport> GetUsageAsync(DateTime? from, DateTime? before, bool studentsOnly, CancellationToken ct = default)
        {
            // Todas as consultas abaixo filtram igual: o período e, com @STUDENTS = 1, só alunos. Aluno é quem tem
            // USR_TYPE nulo ou diferente de "A" (administrador) e "T" (professor), como em Roles.FromUserType.
            // Período aberto vira o primeiro e o último dia que o TIMESTAMP do Firebird guarda.
            var parameters = new (string Name, object? Value)[]
            {
                ("@FROM", from ?? new DateTime(1, 1, 1)),
                ("@BEFORE", before ?? new DateTime(9999, 12, 31)),
                ("@STUDENTS", studentsOnly ? 1 : 0),
            };

            // Telas, da mais usada para a menos.
            var screens = await _db.QueryAsync(@"
                SELECT ITR_SCR_NAME,
                       COUNT(*) INTERACTIONS_COUNT,
                       COUNT(DISTINCT ITR_USR_ID) USERS_COUNT,
                       COUNT(DISTINCT ITR_SESSIONID) SESSIONS_COUNT
                FROM INTERACTIONS
                WHERE ITR_DATETIME >= @FROM AND ITR_DATETIME < @BEFORE
                  AND (@STUDENTS = 0 OR EXISTS (SELECT 1 FROM USERS WHERE USRID = ITR_USR_ID AND COALESCE(USR_TYPE, 'S') NOT IN ('A', 'T')))
                GROUP BY ITR_SCR_NAME
                ORDER BY INTERACTIONS_COUNT DESC, ITR_SCR_NAME",
                r => new UsageCount(
                    r.GetNullableString("ITR_SCR_NAME") ?? "(sem nome)",
                    null,
                    r.GetInt("INTERACTIONS_COUNT"),
                    r.GetInt("USERS_COUNT"),
                    r.GetInt("SESSIONS_COUNT")),
                ct, parameters);

            // Funções (tela + ação), da mais usada para a menos.
            var actions = await _db.QueryAsync(@"
                SELECT ITR_SCR_NAME,
                       ITR_SCR_ACTION,
                       COUNT(*) INTERACTIONS_COUNT,
                       COUNT(DISTINCT ITR_USR_ID) USERS_COUNT,
                       COUNT(DISTINCT ITR_SESSIONID) SESSIONS_COUNT
                FROM INTERACTIONS
                WHERE ITR_DATETIME >= @FROM AND ITR_DATETIME < @BEFORE
                  AND (@STUDENTS = 0 OR EXISTS (SELECT 1 FROM USERS WHERE USRID = ITR_USR_ID AND COALESCE(USR_TYPE, 'S') NOT IN ('A', 'T')))
                GROUP BY ITR_SCR_NAME, ITR_SCR_ACTION
                ORDER BY INTERACTIONS_COUNT DESC, ITR_SCR_NAME, ITR_SCR_ACTION",
                r => new UsageCount(
                    r.GetNullableString("ITR_SCR_NAME") ?? "(sem nome)",
                    r.GetNullableString("ITR_SCR_ACTION") ?? "(sem nome)",
                    r.GetInt("INTERACTIONS_COUNT"),
                    r.GetInt("USERS_COUNT"),
                    r.GetInt("SESSIONS_COUNT")),
                ct, parameters);

            // Dias com interação, em ordem.
            var days = await _db.QueryAsync(@"
                SELECT CAST(ITR_DATETIME AS DATE) USAGE_DAY,
                       COUNT(*) INTERACTIONS_COUNT,
                       COUNT(DISTINCT ITR_USR_ID) USERS_COUNT
                FROM INTERACTIONS
                WHERE ITR_DATETIME >= @FROM AND ITR_DATETIME < @BEFORE
                  AND (@STUDENTS = 0 OR EXISTS (SELECT 1 FROM USERS WHERE USRID = ITR_USR_ID AND COALESCE(USR_TYPE, 'S') NOT IN ('A', 'T')))
                GROUP BY CAST(ITR_DATETIME AS DATE)
                ORDER BY USAGE_DAY",
                r => new DailyUsage(
                    r.GetDateTimeOrDefault("USAGE_DAY"),
                    r.GetInt("INTERACTIONS_COUNT"),
                    r.GetInt("USERS_COUNT")),
                ct, parameters);

            // Totais do período (sempre uma linha), que fecham o relatório com as listas acima.
            var report = await _db.QuerySingleOrDefaultAsync(@"
                SELECT COUNT(*) INTERACTIONS_COUNT,
                       COUNT(DISTINCT ITR_USR_ID) USERS_COUNT,
                       COUNT(DISTINCT ITR_SESSIONID) SESSIONS_COUNT
                FROM INTERACTIONS
                WHERE ITR_DATETIME >= @FROM AND ITR_DATETIME < @BEFORE
                  AND (@STUDENTS = 0 OR EXISTS (SELECT 1 FROM USERS WHERE USRID = ITR_USR_ID AND COALESCE(USR_TYPE, 'S') NOT IN ('A', 'T')))",
                r => new UsageReport(
                    r.GetInt("INTERACTIONS_COUNT"),
                    r.GetInt("USERS_COUNT"),
                    r.GetInt("SESSIONS_COUNT"),
                    screens,
                    actions,
                    days),
                ct, parameters);
            return report!;
        }

        /// <summary>O original gravava a volta de página como "Proxima anterior"; as linhas dele passam ao nome que o log grava hoje.</summary>
        public Task RenamePreviousPageActionAsync(CancellationToken ct = default) =>
            _db.ExecuteAsync("UPDATE INTERACTIONS SET ITR_SCR_ACTION = 'Pagina anterior' WHERE ITR_SCR_ACTION = 'Proxima anterior'", ct);

        private static string? Fit(string? value, int size) => value == null || value.Length <= size ? value : value.Substring(0, size);
    }
}
