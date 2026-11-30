using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Api.Models;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>Edição dos próprios dados: o usuário é sempre o do token; papel e login não mudam aqui.</summary>
    [Route("api/profile")]
    public sealed class ProfileController(UserService users, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Perfil")
    {
        private readonly UserService _users = users;

        [HttpGet]
        public async Task<ActionResult<UserProfile>> Get(CancellationToken ct)
        {
            var user = await _users.GetUserAsync(User.Identity!.Name!, ct);
            if (user == null)
                return Unauthorized();
            return UserProfile.From(user);
        }

        [HttpPut]
        public async Task<ActionResult<ProfileUpdateResult>> Update(TProfileUpdate profile, CancellationToken ct)
        {
            var login = User.Identity!.Name!;
            var response = await _users.UpdateProfileAsync(login, profile, ct);
            if (!response.OK)
                return BadRequest(response);

            await Log("Alterar dados", profile.ChangesPassword ? "com senha" : null, ct);

            var user = await _users.GetUserAsync(login, ct);
            if (user == null)
                return Unauthorized();
            return new ProfileUpdateResult(response.Message, UserInfo.From(user));
        }
    }
}
