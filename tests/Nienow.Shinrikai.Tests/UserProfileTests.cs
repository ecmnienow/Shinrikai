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
            public bool ColumnEnsured { get; private set; }

            public string Password(int id) => _passwords[id];

            public void SetPassword(int id, string stored) => _passwords[id] = stored;

            public Task<TUser?> GetByLoginAsync(string login, CancellationToken ct = default) =>
                Task.FromResult(_users.FirstOrDefault(u => u.Login == login));

            public Task<TUser?> GetByEmailAsync(string email, CancellationToken ct = default) =>
                Task.FromResult(_users.FirstOrDefault(u => u.Email == email));

            public Task<string?> GetStoredPasswordAsync(string login, CancellationToken ct = default)
            {
                var user = _users.FirstOrDefault(u => u.Login == login);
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
