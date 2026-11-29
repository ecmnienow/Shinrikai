using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Auth
{
    public sealed class JwtOptions
    {
        public const string SectionName = "Jwt";

        public string Issuer { get; set; } = "Shinrikai";
        public string Audience { get; set; } = "Shinrikai";
        /// <summary>Chave HMAC (mín. 32 bytes). Em produção, via variável de ambiente Jwt__Key ou user-secrets.</summary>
        public string Key { get; set; } = string.Empty;
        public int ExpirationMinutes { get; set; } = 8 * 60;

        public SymmetricSecurityKey SigningKey()
        {
            if (Encoding.UTF8.GetByteCount(Key) < 32)
                throw new InvalidOperationException("Jwt:Key ausente ou com menos de 32 bytes.");
            return new SymmetricSecurityKey(Encoding.UTF8.GetBytes(Key));
        }
    }

    public static class ShinrikaiClaims
    {
        public const string Jlpt = "jlpt";
        /// <summary>Substitui o Session.SessionID usado em INTERACTIONS.ITR_SESSIONID.</summary>
        public const string SessionId = "shinrikai_session";
    }

    public sealed record AuthenticatedUser(string Token, DateTime ExpiresAt, UserInfo User);

    public sealed record UserInfo(int Id, string? Login, string? Name, EJLPT Jlpt, string Role)
    {
        public static UserInfo From(TUser user) => new UserInfo(user.ID, user.Login, user.Name, user.JLPT, user.Role);
    }

    public sealed class JwtTokenService(IOptions<JwtOptions> options, TimeProvider clock)
    {
        private readonly JwtOptions _options = options.Value;
        private readonly TimeProvider _clock = clock;

        public AuthenticatedUser Issue(TUser user)
        {
            var now = _clock.GetUtcNow().UtcDateTime;
            var expires = now.AddMinutes(_options.ExpirationMinutes);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.ID.ToString()),
                new Claim(ClaimTypes.Name, user.Login ?? string.Empty),
                new Claim(ClaimTypes.GivenName, user.Name ?? string.Empty),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim(ShinrikaiClaims.Jlpt, user.JLPT.ToString()),
                new Claim(ShinrikaiClaims.SessionId, Guid.NewGuid().ToString("N")),
            };

            var token = new JwtSecurityToken(
                _options.Issuer,
                _options.Audience,
                claims,
                now,
                expires,
                new SigningCredentials(_options.SigningKey(), SecurityAlgorithms.HmacSha256));

            return new AuthenticatedUser(new JwtSecurityTokenHandler().WriteToken(token), expires, UserInfo.From(user));
        }
    }

    public static class ClaimsPrincipalExtensions
    {
        public static int UserId(this ClaimsPrincipal user) =>
            int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;

        public static EJLPT Jlpt(this ClaimsPrincipal user) =>
            Enum.TryParse<EJLPT>(user.FindFirstValue(ShinrikaiClaims.Jlpt), out var level) ? level : EJLPT.None;

        public static string? SessionId(this ClaimsPrincipal user) => user.FindFirstValue(ShinrikaiClaims.SessionId);
    }
}
