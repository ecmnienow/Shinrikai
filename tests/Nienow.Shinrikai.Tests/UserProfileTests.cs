using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.User;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    public sealed class UserProfileTests
    {
        private static TProfileUpdate Valid() =>
            new TProfileUpdate { Name = "Ana", Email = "ana@b.com", Sex = ESex.Female, JLPT = EJLPT.N4 };

        [Fact]
        public void User_validation()
        {
            var user = new TUser { Name = "A", Email = "a@b.com", Login = "a", Password = "12345", RepeatPassword = "12345" };
            Assert.True(UserService.Validate(user).OK);

            user.RepeatPassword = "45678";
            Assert.False(UserService.Validate(user).OK);

            user.RepeatPassword = "12345";
            user.Email = "invalido";
            Assert.False(UserService.Validate(user).OK);

            // Mínimo de 5 dígitos (regra da tela original, agora também no servidor).
            user.Email = "a@b.com";
            user.Password = "1234";
            user.RepeatPassword = "1234";
            Assert.False(UserService.Validate(user).OK);
        }

        [Theory]
        [InlineData("A", Roles.Administrator)]
        [InlineData("T", Roles.Teacher)]
        [InlineData("S", Roles.Student)]
        [InlineData(null, Roles.Student)]
        public void Roles_from_user_type(string? type, string role)
        {
            Assert.Equal(role, Roles.FromUserType(type));
        }

        // Faz 18 anos em 2026-12-13; sem data (0001-01-01, o que o cadastro grava), fica censurado.
        [Theory]
        [InlineData("2008-12-13", false, false, "2026-12-13", true)]
        [InlineData("2008-12-14", false, false, "2026-12-13", false)]
        [InlineData("2008-12-13", true, false, "2026-12-13", false)]
        [InlineData("2008-12-13", false, true, "2026-12-13", false)]
        [InlineData("0001-01-01", false, false, "2026-12-13", false)]
        public void Sensitive_content_needs_adult_age_and_consent(string birthday, bool hides, bool blocked, string today, bool sees)
        {
            var user = new TUser { Birthday = DateTime.Parse(birthday), HidesSensitive = hides, SensitiveBlocked = blocked };
            Assert.Equal(sees, user.SeesSensitive(DateTime.Parse(today)));
        }

        [Fact]
        public void Validate_profile_without_password_change()
        {
            Assert.True(UserService.ValidateProfile(Valid()).OK);

            var noName = Valid();
            noName.Name = "  ";
            Assert.False(UserService.ValidateProfile(noName).OK);

            var badEmail = Valid();
            badEmail.Email = "invalido";
            Assert.False(UserService.ValidateProfile(badEmail).OK);
        }

        [Theory]
        [InlineData(null, "12345", "12345", false)]  // sem senha atual
        [InlineData("old", "1234", "1234", false)]    // menos de 5 dígitos
        [InlineData("old", "12345", "54321", false)]  // repetição diferente
        [InlineData("old", "", "12345", false)]       // só a repetição preenchida
        [InlineData("old", "12345", "12345", true)]
        public void Validate_profile_password_change(string? current, string next, string repeat, bool ok)
        {
            var profile = Valid();
            profile.CurrentPassword = current;
            profile.NewPassword = next;
            profile.RepeatPassword = repeat;
            Assert.Equal(ok, UserService.ValidateProfile(profile).OK);
        }

        [Fact]
        public async Task Update_saves_for_the_logged_user()
        {
            var repo = new FakeUsers();
            var response = await new UserService(repo).UpdateProfileAsync("ana", Valid());

            Assert.True(response.OK);
            var update = Assert.Single(repo.Updates);
            Assert.Equal(1, update.UserId);
            Assert.False(update.Profile.ChangesPassword);
            Assert.Null(update.Hash);
        }

        [Fact]
        public async Task Update_rejects_email_of_another_user()
        {
            var repo = new FakeUsers();
            var profile = Valid();
            profile.Email = "bia@b.com";

            var response = await new UserService(repo).UpdateProfileAsync("ana", profile);
            Assert.False(response.OK);
            Assert.Empty(repo.Updates);
        }

        [Fact]
        public async Task Update_keeps_own_email()
        {
            var response = await new UserService(new FakeUsers()).UpdateProfileAsync("ana", Valid());
            Assert.True(response.OK);
        }

        [Theory]
        [InlineData("errada", false)]
        [InlineData("senha1", true)]
        public async Task Password_change_requires_the_current_password(string current, bool ok)
        {
            var repo = new FakeUsers();
            var profile = Valid();
            profile.CurrentPassword = current;
            profile.NewPassword = "nova123";
            profile.RepeatPassword = "nova123";

            var response = await new UserService(repo).UpdateProfileAsync("ana", profile);
            Assert.Equal(ok, response.OK);
            Assert.Equal(ok ? 1 : 0, repo.Updates.Count);

            if (ok)
                Assert.True(PasswordHasher.Verify("nova123", repo.Updates[0].Hash, out _));
        }

        [Fact]
        public async Task Login_with_plain_password_replaces_it_with_a_hash()
        {
            var repo = new FakeUsers();
            var service = new UserService(repo);

            Assert.Null(await service.LoginAsync("ana", "errada"));
            Assert.Equal("senha1", repo.Password(1));

            Assert.NotNull(await service.LoginAsync("ana", "senha1"));
            Assert.True(PasswordHasher.IsHash(repo.Password(1)));
            Assert.NotNull(await service.LoginAsync("ana", "senha1"));
            Assert.Null(await service.LoginAsync("ana", "errada"));
        }

        [Fact]
        public async Task Sign_up_stores_only_the_hash()
        {
            var repo = new FakeUsers();
            var user = new TUser { Name = "Caio", Email = "caio@b.com", Login = "caio", Password = "segredo", RepeatPassword = "segredo" };

            var response = await new UserService(repo).SignUpAsync(user);
            Assert.True(response.OK);

            var stored = repo.Password(3);
            Assert.True(PasswordHasher.IsHash(stored));
            Assert.DoesNotContain("segredo", stored);
            Assert.NotNull(await new UserService(repo).LoginAsync("caio", "segredo"));
        }

        [Fact]
        public async Task Migration_hashes_every_plain_password_once()
        {
            var repo = new FakeUsers();
            var service = new UserService(repo);

            Assert.Equal(2, await service.HashPlainPasswordsAsync());
            Assert.True(repo.ColumnEnsured);
            Assert.True(PasswordHasher.IsHash(repo.Password(1)));
            Assert.True(PasswordHasher.IsHash(repo.Password(2)));
            Assert.NotNull(await service.LoginAsync("bia", "senha2"));

            Assert.Equal(0, await service.HashPlainPasswordsAsync());
        }

        [Fact]
        public async Task Migration_trims_padding_and_never_keeps_an_empty_password()
        {
            var repo = new FakeUsers();
            repo.SetPassword(1, "senha1   "); // CHAR do banco original vem com espaços
            repo.SetPassword(2, "  ");
            var service = new UserService(repo);

            await service.HashPlainPasswordsAsync();

            Assert.NotNull(await service.LoginAsync("ana", "senha1"));
            Assert.True(PasswordHasher.IsHash(repo.Password(2)));
            Assert.Null(await service.LoginAsync("bia", "  "));
        }

        [Theory]
        [InlineData("", "senha1")]
        [InlineData("ana", "")]
        [InlineData(null, "senha1")]
        [InlineData("ninguem", "senha1")]
        public async Task Login_without_login_password_or_user_fails(string? login, string password)
        {
            Assert.Null(await new UserService(new FakeUsers()).LoginAsync(login!, password));
        }

        [Fact]
        public void User_validation_requires_name_login_and_password()
        {
            Assert.False(UserService.Validate(new TUser { Email = "a@b.com", Login = "a", Password = "12345", RepeatPassword = "12345" }).OK);
            Assert.False(UserService.Validate(new TUser { Name = "A", Email = "a@b.com", Password = "12345", RepeatPassword = "12345" }).OK);
            Assert.False(UserService.Validate(new TUser { Name = "A", Email = "a@b.com", Login = "a" }).OK);
        }

        [Fact]
        public async Task Availability_reports_login_and_email_in_use_together()
        {
            var service = new UserService(new FakeUsers());

            var taken = await service.CheckAvailabilityAsync("ana", "bia@b.com");
            Assert.False(taken.OK);
            Assert.Contains("\"ana\"", taken.Message);
            Assert.Contains("\"bia@b.com\"", taken.Message);

            Assert.True((await service.CheckAvailabilityAsync("caio", null)).OK);
            Assert.True((await service.CheckAvailabilityAsync("caio", "caio@b.com")).OK);
        }

        [Fact]
        public async Task Sign_up_rejects_invalid_or_taken_user()
        {
            var repo = new FakeUsers();
            var service = new UserService(repo);

            Assert.False((await service.SignUpAsync(new TUser { Name = "Caio", Email = "x", Login = "caio", Password = "12345", RepeatPassword = "12345" })).OK);
            Assert.False((await service.SignUpAsync(new TUser { Name = "Caio", Email = "ana@b.com", Login = "caio", Password = "12345", RepeatPassword = "12345" })).OK);
            Assert.Null(await service.GetUserAsync("caio"));
        }

        [Fact]
        public async Task Update_trims_name_and_email()
        {
            var repo = new FakeUsers();
            var profile = Valid();
            profile.Name = " Ana Maria ";
            profile.Email = " ana@b.com ";

            Assert.True((await new UserService(repo).UpdateProfileAsync("ana", profile)).OK);
            Assert.Equal("Ana Maria", repo.Updates[0].Profile.Name);
            Assert.Equal("ana@b.com", repo.Updates[0].Profile.Email);
        }

        [Fact]
        public async Task Update_of_unknown_login_fails()
        {
            var repo = new FakeUsers();
            Assert.False((await new UserService(repo).UpdateProfileAsync("ninguem", Valid())).OK);
            Assert.Empty(repo.Updates);
        }

        private static TUser Edited(int id) =>
            new TUser { ID = id, Name = "Bia", Email = "bia@b.com", Login = "bia", Type = "T" };

        [Fact]
        public async Task Admin_edit_without_password_keeps_it()
        {
            var repo = new FakeUsers();
            Assert.True((await new UserService(repo).SaveAsync(Edited(2), 1)).OK);
            Assert.Single(repo.Edits);
            Assert.Null(repo.Edits[0].Hash);
            Assert.Equal("T", repo.Edits[0].User.Type);
        }

        [Fact]
        public async Task Admin_edit_with_password_hashes_it()
        {
            var repo = new FakeUsers();
            var user = Edited(2);
            user.Password = "nova123";
            user.RepeatPassword = "nova123";
            Assert.True((await new UserService(repo).SaveAsync(user, 1)).OK);
            Assert.True(PasswordHasher.Verify("nova123", repo.Edits[0].Hash, out _));
        }

        [Fact]
        public async Task Admin_save_rejects_taken_login_and_unknown_type()
        {
            var repo = new FakeUsers();
            var service = new UserService(repo);

            var user = Edited(2);
            user.Login = "ANA";
            Assert.False((await service.SaveAsync(user, 1)).OK);

            var other = Edited(2);
            other.Type = "X";
            Assert.True((await service.SaveAsync(other, 1)).OK);
            Assert.Null(repo.Edits.Single().User.Type);
        }

        [Fact]
        public async Task Admin_create_requires_password()
        {
            var repo = new FakeUsers();
            var user = new TUser { Name = "Caio", Email = "caio@b.com", Login = "caio", Type = "A" };
            Assert.False((await new UserService(repo).SaveAsync(user, 1)).OK);

            user.Password = "12345";
            user.RepeatPassword = "12345";
            Assert.True((await new UserService(repo).SaveAsync(user, 1)).OK);
            Assert.Equal("A", (await repo.GetByLoginAsync("caio"))!.Type);
        }

        [Fact]
        public async Task Admin_cannot_demote_or_delete_own_user()
        {
            var repo = new FakeUsers();
            var service = new UserService(repo);
            var self = Edited(1);
            self.Type = "T";
            Assert.False((await service.SaveAsync(self, 1)).OK);
            Assert.False((await service.DeleteAsync(1, 1)).OK);
            Assert.False((await service.DeleteAsync(99, 1)).OK);
            Assert.True((await service.DeleteAsync(2, 1)).OK);
            Assert.NotNull((await repo.GetByIdAsync(2))!.Deleted);
        }

        [Fact]
        public async Task Deleted_user_cannot_log_in_until_restored()
        {
            var repo = new FakeUsers();
            var service = new UserService(repo);
            Assert.True((await service.DeleteAsync(2, 1)).OK);

            // Exclusão lógica: o registro continua lá para o administrador, mas some para o login e o token.
            Assert.NotNull(await repo.GetByIdAsync(2));
            Assert.Null(await service.LoginAsync("bia", "senha2"));
            Assert.Null(await service.GetUserAsync("bia"));

            Assert.True((await service.RestoreAsync(2)).OK);
            Assert.NotNull(await service.LoginAsync("bia", "senha2"));
            Assert.False((await service.RestoreAsync(99)).OK);
        }

        private sealed class UserEditCall(TUser user, string? hash)
        {
            public TUser User { get; } = user;
            public string? Hash { get; } = hash;
        }

        private sealed class ProfileUpdateCall
        {
            public int UserId { get; set; }
            public TProfileUpdate Profile { get; set; } = new TProfileUpdate();
            public string? Hash { get; set; }
        }

        /// <summary>Usuários em memória; as senhas começam em texto puro, como na base original.</summary>
        private sealed class FakeUsers : IUserRepository
        {
            private readonly List<TUser> _users = new List<TUser>
            {
                new TUser { ID = 1, Login = "ana", Name = "Ana", Email = "ana@b.com", Type = "T" },
                new TUser { ID = 2, Login = "bia", Name = "Bia", Email = "bia@b.com" },
            };

            private readonly Dictionary<int, string> _passwords = new Dictionary<int, string> { { 1, "senha1" }, { 2, "senha2" } };

            public List<ProfileUpdateCall> Updates { get; } = new List<ProfileUpdateCall>();
            public List<UserEditCall> Edits { get; } = new List<UserEditCall>();
            public bool ColumnEnsured { get; private set; }

            public Task<TUser?> GetByIdAsync(int userId, CancellationToken ct = default) =>
                Task.FromResult(_users.FirstOrDefault(u => u.ID == userId));

            public Task<IReadOnlyList<TUser>> ListAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TUser>>(_users);

            public Task UpdateAsync(TUser user, string? passwordHash, CancellationToken ct = default)
            {
                Edits.Add(new UserEditCall(user, passwordHash));
                return Task.CompletedTask;
            }

            public Task DeleteAsync(int userId, CancellationToken ct = default)
            {
                _users.Single(u => u.ID == userId).Deleted = DateTime.Now;
                return Task.CompletedTask;
            }

            public Task RestoreAsync(int userId, CancellationToken ct = default)
            {
                _users.Single(u => u.ID == userId).Deleted = null;
                return Task.CompletedTask;
            }

            public string Password(int id) => _passwords[id];

            public void SetPassword(int id, string stored) => _passwords[id] = stored;

            public Task<TUser?> GetByLoginAsync(string login, CancellationToken ct = default) =>
                Task.FromResult(_users.FirstOrDefault(u => string.Equals(u.Login, login, StringComparison.OrdinalIgnoreCase)));

            public Task<TUser?> GetByEmailAsync(string email, CancellationToken ct = default) =>
                Task.FromResult(_users.FirstOrDefault(u => u.Email == email));

            public Task<string?> GetStoredPasswordAsync(string login, CancellationToken ct = default)
            {
                var user = _users.FirstOrDefault(u => u.Login == login && u.Deleted == null);
                return Task.FromResult(user == null ? null : _passwords[user.ID]);
            }

            public Task UpdateProfileAsync(int userId, TProfileUpdate profile, string? newPasswordHash, CancellationToken ct = default)
            {
                Updates.Add(new ProfileUpdateCall { UserId = userId, Profile = profile, Hash = newPasswordHash });
                return Task.CompletedTask;
            }

            public Task SignUpAsync(TUser user, string passwordHash, CancellationToken ct = default)
            {
                user.ID = _users.Max(u => u.ID) + 1;
                _users.Add(user);
                _passwords[user.ID] = passwordHash;
                return Task.CompletedTask;
            }

            public Task ReplacePasswordAsync(int userId, string expected, string passwordHash, CancellationToken ct = default)
            {
                if (_passwords.ContainsKey(userId) && _passwords[userId] == expected)
                    _passwords[userId] = passwordHash;
                return Task.CompletedTask;
            }

            public Task<IReadOnlyList<PlainPassword>> GetPlainPasswordsAsync(CancellationToken ct = default)
            {
                var plain = _passwords
                    .Where(p => !PasswordHasher.IsHash(p.Value))
                    .Select(p => new PlainPassword(p.Key, p.Value))
                    .ToList();
                return Task.FromResult<IReadOnlyList<PlainPassword>>(plain);
            }

            public Task EnsureUserColumnsAsync(CancellationToken ct = default) => Task.CompletedTask;

            public Task EnsurePasswordColumnAsync(CancellationToken ct = default)
            {
                ColumnEnsured = true;
                return Task.CompletedTask;
            }

            public Task<string> GetNotificationAsync(int userId, int notificationId, bool force, CancellationToken ct = default) =>
                Task.FromResult("");

            public Task DeclareUnderstandingAsync(int userId, int notificationId, CancellationToken ct = default) =>
                Task.CompletedTask;
        }
    }
}
