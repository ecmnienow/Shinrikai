using System;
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
    /// <summary>Port de LoginController (Forms Auth + Session → JWT).</summary>
    [Route("api/auth")]
    public sealed class AuthController(UserService users, JwtTokenService tokens, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Logout")
    {
        private readonly UserService _users = users;
        private readonly JwtTokenService _tokens = tokens;

        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<ActionResult<AuthenticatedUser>> Login(LoginRequest request, CancellationToken ct)
        {
            var user = await _users.LoginAsync(request.Username, request.Password, ct);
            if (user == null)
                return Unauthorized(Core.Response.Fail("Usuário ou senha inválidos."));

            // A sessão nasce aqui para o login entrar na mesma sessão das interações que vêm depois.
            var session = Guid.NewGuid().ToString("N");
            await Monitoring.AddAsync(user.ID, "Login", "Autenticacao", "Autenticado", session, ct);
            return _tokens.Issue(user, session);
        }

        [HttpPost("signup")]
        [AllowAnonymous]
        public async Task<ActionResult<Response>> SignUp(TUser user, CancellationToken ct)
        {
            // Nunca aceitar o papel nem o bloqueio do administrador vindos do cliente.
            user.Type = null;
            user.SensitiveBlocked = false;
            var response = await _users.SignUpAsync(user, ct);
            if (response.OK)
            {
                var created = await _users.GetUserAsync(user.Login!, ct);
                if (created != null)
                    await Monitoring.AddAsync(created.ID, "SignUp", "Cadastro de usuario", user.Name, null, ct);
            }
            return Result(response);
        }

        [HttpGet("me")]
        public async Task<ActionResult<UserInfo>> Me(CancellationToken ct)
        {
            var user = await _users.GetUserAsync(User.Identity!.Name!, ct);
            if (user == null)
                return Unauthorized();
            return UserInfo.From(user);
        }

        /// <summary>JWT não tem estado: o cliente descarta o token. Mantém o registro de interação do original.</summary>
        [HttpPost("logout")]
        public async Task<IActionResult> Logout(CancellationToken ct)
        {
            await Log("Logout", null, ct);
            return NoContent();
        }
    }
}
