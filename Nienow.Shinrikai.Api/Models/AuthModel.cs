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

    public sealed class UserInfo(int id, string? login, string? name, EJLPT jlpt, string role, bool seesSensitive)
    {
        public int Id { get; } = id;
        public string? Login { get; } = login;
        public string? Name { get; } = name;
        public EJLPT Jlpt { get; } = jlpt;
        public string Role { get; } = role;
        public bool SeesSensitive { get; } = seesSensitive;

        public static UserInfo From(TUser user) =>
            new UserInfo(user.ID, user.Login, user.Name, user.JLPT, user.Role, user.SeesSensitive(DateTime.Today));
    }
}
