using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>Uso do sistema (só Administrator): telas e funções mais usadas, a partir de INTERACTIONS.</summary>
    [Route("api/usage")]
    [Authorize(Roles = Roles.Administrator)]
    public sealed class UsageController(IMonitoringService monitoring) : ShinrikaiController(monitoring, "Uso do sistema")
    {
        /// <summary>Consultar não gera interação, para o próprio relatório não entrar nas contagens.</summary>
        [HttpGet]
        public Task<UsageReport> Get([FromQuery] DateTime? from, [FromQuery] DateTime? until, [FromQuery] bool studentsOnly, CancellationToken ct) =>
            Monitoring.GetUsageAsync(from, until, studentsOnly, ct);
    }
}
