using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Nienow.DataBaseConn;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>
    /// Sinal de vida consultado pelo front enquanto a API reinicia (republicação). Abre uma conexão porque,
    /// sem banco, toda tela responderia 503 do mesmo jeito: 204 só quando o sistema está utilizável de fato.
    /// </summary>
    [ApiController]
    [Route("api/health")]
    public sealed class HealthController(IShinrikaiDb db) : ControllerBase
    {
        private readonly IShinrikaiDb _db = db;

        [HttpGet]
        public async Task<IActionResult> Get(CancellationToken ct)
        {
            await using var conn = await _db.OpenAsync(ct);
            return NoContent();
        }
    }
}
