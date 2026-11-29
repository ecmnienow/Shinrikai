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
