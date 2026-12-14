using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;

namespace Nienow.Shinrikai.User
{
    public interface IUserRepository
    {
        Task<TUser?> GetByLoginAsync(string login, CancellationToken ct = default);
        Task<TUser?> GetByEmailAsync(string email, CancellationToken ct = default);
        Task<TUser?> GetByIdAsync(int userId, CancellationToken ct = default);
        Task<IReadOnlyList<TUser>> ListAsync(CancellationToken ct = default);
        Task<string?> GetStoredPasswordAsync(string login, CancellationToken ct = default);
        /// <summary>Grava o usuário com <paramref name="passwordHash"/> em USR_PASS (nunca a senha digitada).</summary>
        Task SignUpAsync(TUser user, string passwordHash, CancellationToken ct = default);
        /// <summary>Alteração pelo administrador (inclui login e tipo); <paramref name="passwordHash"/> nulo mantém a senha.</summary>
        Task UpdateAsync(TUser user, string? passwordHash, CancellationToken ct = default);
        /// <summary>Exclusão lógica: grava USR_DELETED; o histórico de estudo fica.</summary>
        Task DeleteAsync(int userId, CancellationToken ct = default);
        Task RestoreAsync(int userId, CancellationToken ct = default);
        /// <summary><paramref name="newPasswordHash"/> nulo mantém a senha atual.</summary>
        Task UpdateProfileAsync(int userId, TProfileUpdate profile, string? newPasswordHash, CancellationToken ct = default);
        /// <summary>Troca USR_PASS só se ainda for <paramref name="expected"/> (login e migração podem rodar juntos).</summary>
        Task ReplacePasswordAsync(int userId, string expected, string passwordHash, CancellationToken ct = default);
        /// <summary>Usuários cuja USR_PASS ainda está em texto puro.</summary>
        Task<IReadOnlyList<PlainPassword>> GetPlainPasswordsAsync(CancellationToken ct = default);
        /// <summary>Aumenta USR_PASS para caber o hash (a base original usava VARCHAR(20)).</summary>
        Task EnsurePasswordColumnAsync(CancellationToken ct = default);
        /// <summary>Cria USR_CREATED, USR_DELETED, USR_HIDE_SENSITIVE e USR_BLOCK_SENSITIVE (a base original não tinha) e preenche a data dos usuários antigos.</summary>
        Task EnsureUserColumnsAsync(CancellationToken ct = default);
        Task<string> GetNotificationAsync(int userId, int notificationId, bool force, CancellationToken ct = default);
        Task DeclareUnderstandingAsync(int userId, int notificationId, CancellationToken ct = default);
    }

    /// <summary>Port de DBUser.cs.</summary>
    public sealed class UserRepository(IShinrikaiDb db) : IUserRepository
    {
        private const string SelectUser = @"
            SELECT USRID, USR_NAME, USR_EMAIL, USR_LOGIN, USR_SEX, USR_BIRTHDAY,
                   USR_PROFISSION, USR_OTHERLANGUAGES, USR_JLPT, USR_TYPE, USR_CREATED, USR_DELETED, USR_HIDE_SENSITIVE, USR_BLOCK_SENSITIVE
            FROM USERS";

        /// <summary>Login sem diferenciar maiúsculas; o token leva o login como está gravado.</summary>
        private const string WhereLogin = " WHERE UPPER(USR_LOGIN) = UPPER(@LGN)";

        private readonly IShinrikaiDb _db = db;

        public Task<TUser?> GetByLoginAsync(string login, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync(SelectUser + WhereLogin, Map, ct, ("@LGN", login));

        public Task<TUser?> GetByEmailAsync(string email, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync(SelectUser + " WHERE USR_EMAIL = @EML", Map, ct, ("@EML", email));

        public Task<TUser?> GetByIdAsync(int userId, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync(SelectUser + " WHERE USRID = @ID", Map, ct, ("@ID", userId));

        public Task<IReadOnlyList<TUser>> ListAsync(CancellationToken ct = default) =>
            _db.QueryAsync(SelectUser + " ORDER BY UPPER(USR_NAME)", Map, ct);

        /// <summary>Usuário excluído não tem senha para conferir: o login falha como se ela estivesse errada.</summary>
        public async Task<string?> GetStoredPasswordAsync(string login, CancellationToken ct = default) =>
            await _db.ScalarAsync($"SELECT USR_PASS FROM USERS{WhereLogin} AND USR_DELETED IS NULL", ct, ("@LGN", login)) as string;

        public Task SignUpAsync(TUser user, string passwordHash, CancellationToken ct = default) =>
            _db.ExecuteAsync(@"
                INSERT INTO USERS (USRID, USR_NAME, USR_EMAIL, USR_LOGIN, USR_PASS,
                                   USR_SEX, USR_BIRTHDAY, USR_PROFISSION, USR_OTHERLANGUAGES, USR_JLPT, USR_TYPE, USR_BLOCK_SENSITIVE, USR_CREATED)
                VALUES (GEN_ID(USERS_ID_GEN, 1), @USR, @EML, @LGN, @PSS, @SEX, @DAT, @JOB, @LNG, @JLPT, @TYP, @BLK, CURRENT_TIMESTAMP)",
                ct,
                ("@USR", user.Name),
                ("@EML", user.Email),
                ("@LGN", user.Login),
                ("@PSS", passwordHash),
                ("@SEX", SexColumn(user.Sex)),
                ("@DAT", user.Birthday),
                ("@JOB", user.Profession),
                ("@LNG", user.OtherLanguages),
                ("@JLPT", JlptColumn(user.JLPT)),
                ("@TYP", user.Type),
                ("@BLK", user.SensitiveBlocked ? "S" : null));

        public Task UpdateAsync(TUser user, string? passwordHash, CancellationToken ct = default)
        {
            var parameters = new List<(string Name, object? Value)>
            {
                ("@USR", user.Name),
                ("@EML", user.Email),
                ("@LGN", user.Login),
                ("@SEX", SexColumn(user.Sex)),
                ("@DAT", user.Birthday.Year <= 1 ? null : user.Birthday),
                ("@JOB", user.Profession),
                ("@LNG", user.OtherLanguages),
                ("@JLPT", JlptColumn(user.JLPT)),
                ("@TYP", user.Type),
                ("@BLK", user.SensitiveBlocked ? "S" : null),
                ("@ID", user.ID),
            };

            var passwordSet = "";
            if (passwordHash != null)
            {
                passwordSet = ", USR_PASS = @PSS";
                parameters.Add(("@PSS", passwordHash));
            }

            return _db.ExecuteAsync($@"
                UPDATE USERS SET
                  USR_NAME = @USR, USR_EMAIL = @EML, USR_LOGIN = @LGN, USR_SEX = @SEX, USR_BIRTHDAY = @DAT,
                  USR_PROFISSION = @JOB, USR_OTHERLANGUAGES = @LNG, USR_JLPT = @JLPT, USR_TYPE = @TYP, USR_BLOCK_SENSITIVE = @BLK{passwordSet}
                WHERE USRID = @ID",
                ct, parameters.ToArray());
        }

        public Task DeleteAsync(int userId, CancellationToken ct = default) =>
            _db.ExecuteAsync("UPDATE USERS SET USR_DELETED = CURRENT_TIMESTAMP WHERE USRID = @ID", ct, ("@ID", userId));

        public Task RestoreAsync(int userId, CancellationToken ct = default) =>
            _db.ExecuteAsync("UPDATE USERS SET USR_DELETED = NULL WHERE USRID = @ID", ct, ("@ID", userId));

        /// <summary>Não altera USR_LOGIN nem USR_TYPE; USR_PASS só muda quando há senha nova.</summary>
        public Task UpdateProfileAsync(int userId, TProfileUpdate profile, string? newPasswordHash, CancellationToken ct = default)
        {
            var parameters = new List<(string Name, object? Value)>
            {
                ("@USR", profile.Name),
                ("@EML", profile.Email),
                ("@SEX", SexColumn(profile.Sex)),
                ("@DAT", profile.Birthday),
                ("@JOB", profile.Profession),
                ("@LNG", profile.OtherLanguages),
                ("@JLPT", JlptColumn(profile.JLPT)),
                ("@HID", profile.HidesSensitive ? "S" : null),
                ("@ID", userId),
            };

            var passwordSet = "";
            if (newPasswordHash != null)
            {
                passwordSet = ", USR_PASS = @PSS";
                parameters.Add(("@PSS", newPasswordHash));
            }

            return _db.ExecuteAsync($@"
                UPDATE USERS SET
                  USR_NAME = @USR, USR_EMAIL = @EML, USR_SEX = @SEX, USR_BIRTHDAY = @DAT,
                  USR_PROFISSION = @JOB, USR_OTHERLANGUAGES = @LNG, USR_JLPT = @JLPT, USR_HIDE_SENSITIVE = @HID{passwordSet}
                WHERE USRID = @ID",
                ct, parameters.ToArray());
        }

        public Task ReplacePasswordAsync(int userId, string expected, string passwordHash, CancellationToken ct = default) =>
            _db.ExecuteAsync("UPDATE USERS SET USR_PASS = @NEW WHERE USRID = @ID AND USR_PASS = @OLD",
                ct, ("@NEW", passwordHash), ("@ID", userId), ("@OLD", expected));

        public Task<IReadOnlyList<PlainPassword>> GetPlainPasswordsAsync(CancellationToken ct = default) =>
            _db.QueryAsync("SELECT USRID, USR_PASS FROM USERS WHERE USR_PASS NOT STARTING WITH @PFX",
                r => new PlainPassword(r.GetInt("USRID"), r.GetNullableString("USR_PASS") ?? ""),
                ct, ("@PFX", PasswordHasher.Prefix));

        public async Task EnsurePasswordColumnAsync(CancellationToken ct = default)
        {
            var length = await _db.ScalarAsync(@"
                SELECT F.RDB$CHARACTER_LENGTH
                FROM RDB$RELATION_FIELDS RF
                  JOIN RDB$FIELDS F ON F.RDB$FIELD_NAME = RF.RDB$FIELD_SOURCE
                WHERE RF.RDB$RELATION_NAME = 'USERS' AND RF.RDB$FIELD_NAME = 'USR_PASS'", ct);
            if (length != null && Convert.ToInt32(length) >= PasswordHasher.ColumnLength)
                return;

            // DDL não aceita parâmetro; o tamanho é uma constante do código.
            await _db.ExecuteAsync($"ALTER TABLE USERS ALTER COLUMN USR_PASS TYPE VARCHAR({PasswordHasher.ColumnLength})", ct);
        }

        public async Task EnsureUserColumnsAsync(CancellationToken ct = default)
        {
            if (!await HasColumnAsync("USR_CREATED", ct))
            {
                await _db.ExecuteAsync("ALTER TABLE USERS ADD USR_CREATED TIMESTAMP", ct);
                // Sem o registro real, a primeira interação (o próprio cadastro grava uma) é a melhor estimativa.
                await _db.ExecuteAsync(@"
                    UPDATE USERS SET USR_CREATED =
                      (SELECT MIN(ITR_DATETIME) FROM INTERACTIONS WHERE ITR_USR_ID = USERS.USRID)", ct);
            }
            if (!await HasColumnAsync("USR_DELETED", ct))
                await _db.ExecuteAsync("ALTER TABLE USERS ADD USR_DELETED TIMESTAMP", ct);
            if (!await HasColumnAsync("USR_HIDE_SENSITIVE", ct))
                await _db.ExecuteAsync("ALTER TABLE USERS ADD USR_HIDE_SENSITIVE CHAR(1)", ct);
            if (!await HasColumnAsync("USR_BLOCK_SENSITIVE", ct))
                await _db.ExecuteAsync("ALTER TABLE USERS ADD USR_BLOCK_SENSITIVE CHAR(1)", ct);
        }

        private async Task<bool> HasColumnAsync(string column, CancellationToken ct) =>
            await _db.ScalarAsync(@"
                SELECT 1 FROM RDB$RELATION_FIELDS
                WHERE RDB$RELATION_NAME = 'USERS' AND RDB$FIELD_NAME = @FLD", ct, ("@FLD", column)) != null;

        public async Task<string> GetNotificationAsync(int userId, int notificationId, bool force, CancellationToken ct = default)
        {
            var notUnderstood = force ? "" : " AND (NST_UNDERSTAND IS NULL OR NST_UNDERSTAND <> 'S')";
            var message = await _db.ScalarAsync($@"
                SELECT FIRST 1 NTF_MESSAGE FROM NOTIFICATIONS
                  LEFT OUTER JOIN NOT_STATUS ON NTF_ID = NST_NTF_ID AND NST_USR_ID = @USR
                WHERE NTF_ID = @NTF{notUnderstood}",
                ct, ("@USR", userId), ("@NTF", notificationId));
            return message as string ?? "";
        }

        public Task DeclareUnderstandingAsync(int userId, int notificationId, CancellationToken ct = default) =>
            _db.ExecuteAsync(@"
                INSERT INTO NOT_STATUS (NST_ID, NST_USR_ID, NST_NTF_ID, NST_UNDERSTAND, NST_DATE)
                VALUES (GEN_ID(NOTSTATUS_ID_GEN, 1), @USR, @NTF, 'S', @DT)",
                ct, ("@USR", userId), ("@NTF", notificationId), ("@DT", DateTime.Now));

        private static string SexColumn(ESex sex) => sex == ESex.Male ? "M" : "F";

        private static string? JlptColumn(EJLPT level) => level == EJLPT.None ? null : level.ToString();

        private static TUser Map(DbDataReader r) =>
            new TUser
            {
                ID = r.GetInt("USRID"),
                Name = r.GetNullableString("USR_NAME"),
                Email = r.GetNullableString("USR_EMAIL"),
                Login = r.GetNullableString("USR_LOGIN"),
                Sex = r.GetNullableString("USR_SEX") == "M" ? ESex.Male : ESex.Female,
                Birthday = r.GetDateTimeOrDefault("USR_BIRTHDAY"),
                Profession = r.GetNullableString("USR_PROFISSION"),
                OtherLanguages = r.GetNullableString("USR_OTHERLANGUAGES"),
                JLPT = JlptLevel.Parse(r.GetNullableString("USR_JLPT")),
                Type = r.GetNullableString("USR_TYPE"),
                Created = r["USR_CREATED"] as DateTime?,
                Deleted = r["USR_DELETED"] as DateTime?,
                HidesSensitive = r.GetNullableString("USR_HIDE_SENSITIVE") == "S",
                SensitiveBlocked = r.GetNullableString("USR_BLOCK_SENSITIVE") == "S",
            };
    }
}
