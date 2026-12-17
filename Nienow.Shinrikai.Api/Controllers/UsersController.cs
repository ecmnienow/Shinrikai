using System.Collections.Generic;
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
    /// Manutenção de usuários (só Administrator). O papel alterado vale no próximo login do usuário,
    /// pois o token já emitido leva o papel antigo.
    /// </summary>
    [Route("api/users")]
    [Authorize(Roles = Roles.Administrator)]
    public sealed class UsersController(UserService users, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Manutenção de usuários")
    {
        private readonly UserService _users = users;

        [HttpGet]
        public async Task<IEnumerable<UserProfile>> List(CancellationToken ct) =>
            (await _users.ListAsync(ct)).Select(UserProfile.From);

        [HttpPost]
        public async Task<ActionResult<Response>> Create(TUser user, CancellationToken ct)
        {
            user.ID = 0;
            var response = await _users.SaveAsync(user, User.UserId(), ct);
            if (response.OK)
                await Log("Cadastrar", user.Login, ct);
            return Result(response);
        }

        [HttpPut("{id:int}")]
        public async Task<ActionResult<Response>> Update(int id, TUser user, CancellationToken ct)
        {
            if (id <= 0)
                return BadRequest(Core.Response.Fail("Usuário inválido."));

            user.ID = id;
            var before = (await _users.GetByIdAsync(id, ct))?.JLPT;
            var response = await _users.SaveAsync(user, User.UserId(), ct);
            if (!response.OK)
                return Result(response);

            await Log("Alterar", $"{id} {user.Login}", ct);
            if (before != null && before != user.JLPT)
                await Log("Alterar nível", $"{id} {user.Login}: {before} → {user.JLPT}", ct);
            return Result(response);
        }

        [HttpDelete("{id:int}")]
        public async Task<ActionResult<Response>> Delete(int id, CancellationToken ct)
        {
            var response = await _users.DeleteAsync(id, User.UserId(), ct);
            if (response.OK)
                await Log("Excluir", id.ToString(), ct);
            return Result(response);
        }

        [HttpPut("{id:int}/restore")]
        public async Task<ActionResult<Response>> Restore(int id, CancellationToken ct)
        {
            var response = await _users.RestoreAsync(id, ct);
            if (response.OK)
                await Log("Restaurar", id.ToString(), ct);
            return Result(response);
        }
    }
}
