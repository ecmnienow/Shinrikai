using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Api.Models;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>
    /// Base dos controllers: exige login e registra cada ação em INTERACTIONS com o nome da tela,
    /// como o MonitoringManager do original.
    /// </summary>
    [ApiController]
    [Authorize]
    public abstract class ShinrikaiController(IMonitoringService monitoring, string screen) : ControllerBase
    {
        public const int MaxUploadBytes = 20 * 1024 * 1024;

        private readonly string _screen = screen;

        protected IMonitoringService Monitoring { get; } = monitoring;

        protected Task Log(string action, string? option, CancellationToken ct) =>
            Monitoring.AddAsync(User.UserId(), _screen, action, option, User.SessionId(), ct);

        protected Task<EJLPT> Jlpt(UserService users, CancellationToken ct) => User.Jlpt(users, ct);

        /// <summary>Regra de negócio recusada: 400 com a mensagem.</summary>
        protected ActionResult<Response> Result(Response response)
        {
            if (response.OK)
                return response;
            return BadRequest(response);
        }

        protected static ActionResult PageSizeError() =>
            new BadRequestObjectResult(Core.Response.Fail($"Envie de 1 a {Paging.PageSize} respostas."));

        protected static bool IsValidPage(int count) => count > 0 && count <= Paging.PageSize;
    }

    /// <summary>
    /// Telas de estudo em lista: a navegação feita no cliente (páginas, repetir) é registrada por aqui.
    /// Só aceita as ações que as telas enviam (mais <paramref name="actions"/>), para o cliente não gravar
    /// texto livre nos dados de pesquisa.
    /// </summary>
    public abstract class StudyController(IMonitoringService monitoring, string screen, params string[] actions)
        : ShinrikaiController(monitoring, screen)
    {
        private static readonly string[] NavigationActions = { "Pagina inicial", "Proxima pagina", "Pagina anterior", "Repetir lista" };
        private readonly string[] _actions = NavigationActions.Concat(actions).ToArray();

        [HttpPost("interactions")]
        public async Task<IActionResult> Interaction(InteractionRequest request, CancellationToken ct)
        {
            if (!_actions.Contains(request.Action))
                return BadRequest(Core.Response.Fail("Ação desconhecida."));

            await Log(request.Action, request.Option, ct);
            return NoContent();
        }
    }
}
