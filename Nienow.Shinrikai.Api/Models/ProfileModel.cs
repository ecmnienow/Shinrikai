using System;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Models
{
    /// <summary>Dados do usuário sem a senha (no perfil, login e papel vão só para exibição).</summary>
    public sealed class UserProfile(int id, string? login, string? name, string? email, ESex sex, DateTime? birthday,
        string? profession, string? otherLanguages, EJLPT jlpt, string role, DateTime? created, DateTime? deleted, bool hidesSensitive,
        bool sensitiveBlocked)
    {
        public int Id { get; } = id;
        public string? Login { get; } = login;
        public string? Name { get; } = name;
        public string? Email { get; } = email;
        public ESex Sex { get; } = sex;
        public DateTime? Birthday { get; } = birthday;
        public string? Profession { get; } = profession;
        public string? OtherLanguages { get; } = otherLanguages;
        public EJLPT Jlpt { get; } = jlpt;
        public string Role { get; } = role;
        /// <summary>Datas do cadastro e da exclusão lógica (para a listagem do administrador).</summary>
        public DateTime? Created { get; } = created;
        public DateTime? Deleted { get; } = deleted;
        public bool HidesSensitive { get; } = hidesSensitive;
        /// <summary>Bloqueio do administrador (TUser.SensitiveBlocked): no perfil, a opção aparece marcada e travada.</summary>
        public bool SensitiveBlocked { get; } = sensitiveBlocked;

        public static UserProfile From(TUser user)
        {
            // Cadastro sem data grava 0001-01-01 (ou NULL): os dois viram "sem data".
            DateTime? birthday = user.Birthday.Year <= 1 ? null : user.Birthday;
            return new UserProfile(user.ID, user.Login, user.Name, user.Email, user.Sex, birthday,
                user.Profession, user.OtherLanguages, user.JLPT, user.Role, user.Created, user.Deleted, user.HidesSensitive, user.SensitiveBlocked);
        }
    }

    public sealed class ProfileUpdateResult(string? message, UserInfo user)
    {
        public string? Message { get; } = message;
        public UserInfo User { get; } = user;
    }
}
