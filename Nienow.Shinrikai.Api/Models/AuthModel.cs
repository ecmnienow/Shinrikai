using System;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Models
{
    public sealed class LoginRequest(string username, string password)
    {
        public string Username { get; } = username;
        public string Password { get; } = password;
    }

    public sealed class AuthenticatedUser(string token, DateTime expiresAt, UserInfo user)
    {
        public string Token { get; } = token;
        public DateTime ExpiresAt { get; } = expiresAt;
        public UserInfo User { get; } = user;
    }

    /// <summary><paramref name="sensual"/>: pode ver o conteúdo sensual das criaturas (TUser.SeesSensual, recalculado a cada /auth/me).</summary>
    public sealed class UserInfo(int id, string? login, string? name, EJLPT jlpt, string role, bool sensual)
    {
        public int Id { get; } = id;
        public string? Login { get; } = login;
        public string? Name { get; } = name;
        public EJLPT Jlpt { get; } = jlpt;
        public string Role { get; } = role;
        public bool Sensual { get; } = sensual;

        public static UserInfo From(TUser user) =>
            new UserInfo(user.ID, user.Login, user.Name, user.JLPT, user.Role, user.SeesSensual(DateTime.Today));
    }
}
