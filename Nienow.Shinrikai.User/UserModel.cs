using System;
using Nienow.Shinrikai.Core;

namespace Nienow.Shinrikai.User
{
    public class TUser
    {
        public int ID { get; set; }
        public DateTime Birthday { get; set; }
        public string? Email { get; set; }
        public EJLPT JLPT { get; set; }
        public string? Login { get; set; }
        public string? Name { get; set; }
        public string? OtherLanguages { get; set; }
        public string? Password { get; set; }
        public string? Profession { get; set; }
        public string? RepeatPassword { get; set; }
        public ESex Sex { get; set; }
        /// <summary>USR_TYPE: "A" administrador, "T" professor, "S"/null aluno.</summary>
        public string? Type { get; set; }
        /// <summary>USR_CREATED: nulo para quem é anterior à coluna e nunca usou o sistema.</summary>
        public DateTime? Created { get; set; }
        /// <summary>USR_DELETED: exclusão lógica; preenchido, o usuário não entra mais no sistema.</summary>
        public DateTime? Deleted { get; set; }

        public string Role => Roles.FromUserType(Type);
    }

    /// <summary>
    /// Dados que o próprio usuário pode alterar (login e tipo ficam de fora). A senha nova é
    /// opcional; quando informada, exige a senha atual.
    /// </summary>
    public sealed class TProfileUpdate
    {
        public string? Name { get; set; }
        public string? Email { get; set; }
        public ESex Sex { get; set; }
        public DateTime? Birthday { get; set; }
        public string? Profession { get; set; }
        public string? OtherLanguages { get; set; }
        public EJLPT JLPT { get; set; }
        public string? CurrentPassword { get; set; }
        public string? NewPassword { get; set; }
        public string? RepeatPassword { get; set; }

        public bool ChangesPassword => !string.IsNullOrEmpty(NewPassword) || !string.IsNullOrEmpty(RepeatPassword);
    }

    /// <summary>Senha ainda em texto puro, a ser trocada por hash.</summary>
    public sealed class PlainPassword(int userId, string stored)
    {
        public int UserId { get; } = userId;
        public string Stored { get; } = stored;
    }

    public static class Roles
    {
        public const string Administrator = "Administrator";
        public const string Teacher = "Teacher";
        public const string Student = "Student"; // original: "Studenty" (nunca usado em [Authorize])
        public const string ContentEditors = Administrator + "," + Teacher;

        /// <summary>CustomRoleProvider.GetRolesForUser.</summary>
        public static string FromUserType(string? type)
        {
            if (type == "A")
                return Administrator;
            if (type == "T")
                return Teacher;
            return Student;
        }
    }
}
