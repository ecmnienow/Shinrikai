using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>Dados do usuário logado, sem a senha. Login e papel vão só para exibição.</summary>
    public sealed record UserProfile(string? Login, string? Name, string? Email, ESex Sex, DateTime? Birthday,
        string? Profession, string? OtherLanguages, EJLPT Jlpt, string Role)
    {
        public static UserProfile From(TUser user)
        {
            // Cadastro sem data grava 0001-01-01 (ou NULL): os dois viram "sem data".
            DateTime? birthday = user.Birthday.Year <= 1 ? null : user.Birthday;
            return new UserProfile(user.Login, user.Name, user.Email, user.Sex, birthday,
                user.Profession, user.OtherLanguages, user.JLPT, user.Role);
        }
    }

    public sealed record ProfileUpdateResult(string? Message, UserInfo User);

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
