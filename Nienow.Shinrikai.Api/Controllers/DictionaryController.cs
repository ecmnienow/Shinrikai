using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Dictionary;
using Nienow.Shinrikai.Monitoring;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>
    /// Port de DictionaryController. Imagem e áudio vêm de /api/vocabulary/words/{id}/{image|audio}/{slot}
    /// (o original só servia os da possibilidade 1).
    /// </summary>
    [Route("api/dictionary")]
    public sealed class DictionaryController(DictionaryService dictionary, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Dicionario")
    {
        private readonly DictionaryService _dictionary = dictionary;

        [HttpPost("interactions")]
        public async Task<IActionResult> Opened(CancellationToken ct)
        {
            await Log("Pagina inicial", null, ct);
            return NoContent();
        }

        [HttpGet("search")]
        public async Task<SearchResult> Search([FromQuery] string? term, [FromQuery] ESearchType type = ESearchType.General, CancellationToken ct = default)
        {
            await Log("Pesquisa", term, ct);
            return await _dictionary.SearchAsync(term, type, ct);
        }
    }
}
