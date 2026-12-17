using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;

namespace Nienow.Shinrikai.User
{
    /// <summary>Port de UserManager.cs (sem estado de sessão: o usuário corrente vem do JWT).</summary>
    public sealed class UserService(IUserRepository repository)
    {
        public const int MinPasswordLength = 5;

        private static readonly Regex EmailRegex = new Regex(
            @"^([\w-]+(?:\.[\w-]+)*)@((?:[\w-]+\.)*\w[\w-]{0,66})\.([a-z]{2,6}(?:\.[a-z]{2})?)$",
            RegexOptions.CultureInvariant | RegexOptions.IgnoreCase | RegexOptions.Compiled);

        private readonly IUserRepository _repository = repository;

        /// <summary>Usuário excluído vira nulo: o token que ele ainda tiver deixa de valer em /auth/me e no perfil.</summary>
        public async Task<TUser?> GetUserAsync(string login, CancellationToken ct = default)
        {
            var user = await _repository.GetByLoginAsync(login, ct);
            return user?.Deleted == null ? user : null;
        }

        /// <summary>Mensagem de ajuda da tela; sem <paramref name="force"/>, só se o aluno ainda não clicou em "Entendi".</summary>
        public Task<string> GetNotificationAsync(int userId, int notificationId, bool force, CancellationToken ct = default) =>
            _repository.GetNotificationAsync(userId, notificationId, force, ct);

        public Task DeclareUnderstandingAsync(int userId, int notificationId, CancellationToken ct = default) =>
            _repository.DeclareUnderstandingAsync(userId, notificationId, ct);

        /// <summary>
        /// Confere a senha com PBKDF2 (o original comparava em texto puro, concatenado no SQL). Uma
        /// senha ainda em texto puro é aceita e trocada pelo hash no mesmo login.
        /// </summary>
        public async Task<TUser?> LoginAsync(string login, string password, CancellationToken ct = default)
        {
            if (string.IsNullOrEmpty(login) || string.IsNullOrEmpty(password))
                return null;

            var stored = await _repository.GetStoredPasswordAsync(login, ct);
            if (!PasswordHasher.Verify(password, stored, out var needsRehash))
                return null;

            var user = await _repository.GetByLoginAsync(login, ct);
            if (user != null && needsRehash)
                await _repository.ReplacePasswordAsync(user.ID, stored!, PasswordHasher.Hash(password), ct);
            return user;
        }

        /// <summary>Cria as colunas de cadastro e exclusão lógica, se faltarem (roda a cada início da API).</summary>
        public Task EnsureUserColumnsAsync(CancellationToken ct = default) => _repository.EnsureUserColumnsAsync(ct);

        /// <summary>Troca por hash toda senha ainda em texto puro (roda a cada início da API).</summary>
        public async Task<int> HashPlainPasswordsAsync(CancellationToken ct = default)
        {
            await _repository.EnsurePasswordColumnAsync(ct);

            var plain = await _repository.GetPlainPasswordsAsync(ct);
            foreach (var item in plain)
            {
                // Senha vazia não autentica; grava o hash de um valor aleatório para não deixar texto puro.
                var password = item.Stored.TrimEnd();
                if (password.Length == 0)
                    password = Convert.ToBase64String(RandomNumberGenerator.GetBytes(16));

                await _repository.ReplacePasswordAsync(item.UserId, item.Stored, PasswordHasher.Hash(password), ct);
            }
            return plain.Count;
        }

        public async Task<Response> CheckAvailabilityAsync(string login, string? email, CancellationToken ct = default)
        {
            var messages = new List<string>();
            if (await _repository.GetByLoginAsync(login, ct) != null)
                messages.Add($"O login \"{login}\" já esta em uso.");
            if (!string.IsNullOrEmpty(email) && await _repository.GetByEmailAsync(email, ct) != null)
                messages.Add($"O email \"{email}\" já esta em uso.");

            if (messages.Count == 0)
                return Response.Ok();
            return Response.Fail(string.Join(Environment.NewLine, messages));
        }

        /// <summary>Sem <paramref name="checksPassword"/> (alteração que mantém a senha), a senha não é conferida.</summary>
        public static Response Validate(TUser user, bool checksPassword = true)
        {
            if (string.IsNullOrEmpty(user.Name))
                return Response.Fail("Nome de usuário inválido.");
            if (!IsValidEmail(user.Email))
                return Response.Fail("Email inválido.");
            if (string.IsNullOrEmpty(user.Login))
                return Response.Fail("Login inválido.");
            if (!checksPassword)
                return Response.Ok();
            if (string.IsNullOrEmpty(user.Password))
                return Response.Fail("Senha inválida.");
            if (user.Password.Length < MinPasswordLength)
                return Response.Fail($"A senha deve ter pelo menos {MinPasswordLength} dígitos.");
            if (user.RepeatPassword != user.Password)
                return Response.Fail("A senha repetida não é a mesma de senha informada.");

            return Response.Ok();
        }

        /// <summary>Validações da edição de perfil que não dependem do banco.</summary>
        public static Response ValidateProfile(TProfileUpdate profile)
        {
            if (string.IsNullOrWhiteSpace(profile.Name))
                return Response.Fail("Nome de usuário inválido.");
            if (!IsValidEmail(profile.Email))
                return Response.Fail("Email inválido.");
            if (!profile.ChangesPassword)
                return Response.Ok();
            if (string.IsNullOrEmpty(profile.CurrentPassword))
                return Response.Fail("Informe a senha atual para trocar a senha.");
            if ((profile.NewPassword?.Length ?? 0) < MinPasswordLength)
                return Response.Fail($"A senha deve ter pelo menos {MinPasswordLength} dígitos.");
            if (profile.RepeatPassword != profile.NewPassword)
                return Response.Fail("A senha repetida não é a mesma de senha informada.");

            return Response.Ok();
        }

        /// <summary>Altera os dados do usuário <paramref name="login"/> (sempre o do token).</summary>
        public async Task<Response> UpdateProfileAsync(string login, TProfileUpdate profile, CancellationToken ct = default)
        {
            profile.Name = profile.Name?.Trim();
            profile.Email = profile.Email?.Trim();

            var validation = ValidateProfile(profile);
            if (!validation.OK)
                return validation;

            var user = await _repository.GetByLoginAsync(login, ct);
            if (user == null)
                return Response.Fail("Usuário não encontrado.");

            var other = await _repository.GetByEmailAsync(profile.Email!, ct);
            if (other != null && other.ID != user.ID)
                return Response.Fail($"O email \"{profile.Email}\" já esta em uso.");

            string? newHash = null;
            if (profile.ChangesPassword)
            {
                if (await LoginAsync(login, profile.CurrentPassword!, ct) == null)
                    return Response.Fail("Senha atual incorreta.");
                newHash = PasswordHasher.Hash(profile.NewPassword!);
            }

            await _repository.UpdateProfileAsync(user.ID, profile, newHash, ct);
            return Response.Ok("Dados alterados com sucesso!");
        }

        public async Task<Response> SignUpAsync(TUser user, CancellationToken ct = default)
        {
            var validation = Validate(user);
            if (!validation.OK)
                return validation;

            var availability = await CheckAvailabilityAsync(user.Login!, user.Email, ct);
            if (!availability.OK)
                return availability;

            await _repository.SignUpAsync(user, PasswordHasher.Hash(user.Password!), ct);
            return Response.Ok("Usuário cadastrado com sucesso!");
        }

        // ---- Manutenção pelo administrador ----

        public Task<IReadOnlyList<TUser>> ListAsync(CancellationToken ct = default) => _repository.ListAsync(ct);

        public Task<TUser?> GetByIdAsync(int userId, CancellationToken ct = default) => _repository.GetByIdAsync(userId, ct);

        /// <summary>
        /// ID 0 inclui, outro altera (senha em branco mantém a atual). O administrador
        /// <paramref name="adminId"/> não pode tirar o próprio acesso: assim sempre resta um administrador.
        /// </summary>
        public async Task<Response> SaveAsync(TUser user, int adminId, CancellationToken ct = default)
        {
            user.Name = user.Name?.Trim();
            user.Email = user.Email?.Trim();
            user.Login = user.Login?.Trim();
            if (user.Type != "A" && user.Type != "T")
                user.Type = null;

            if (user.ID == adminId && user.Type != "A")
                return Response.Fail("Você não pode retirar o seu próprio acesso de administrador.");

            var changesPassword = user.ID == 0 || !string.IsNullOrEmpty(user.Password) || !string.IsNullOrEmpty(user.RepeatPassword);
            var validation = Validate(user, changesPassword);
            if (!validation.OK)
                return validation;

            if (user.ID != 0 && await _repository.GetByIdAsync(user.ID, ct) == null)
                return Response.Fail("Usuário não encontrado.");

            var sameLogin = await _repository.GetByLoginAsync(user.Login!, ct);
            if (sameLogin != null && sameLogin.ID != user.ID)
                return Response.Fail($"O login \"{user.Login}\" já esta em uso.");
            var sameEmail = await _repository.GetByEmailAsync(user.Email!, ct);
            if (sameEmail != null && sameEmail.ID != user.ID)
                return Response.Fail($"O email \"{user.Email}\" já esta em uso.");

            var hash = changesPassword ? PasswordHasher.Hash(user.Password!) : null;
            if (user.ID == 0)
            {
                await _repository.SignUpAsync(user, hash!, ct);
                return Response.Ok("Usuário cadastrado com sucesso!");
            }

            await _repository.UpdateAsync(user, hash, ct);
            return Response.Ok("Usuário alterado com sucesso!");
        }

        public async Task<Response> DeleteAsync(int userId, int adminId, CancellationToken ct = default)
        {
            if (userId == adminId)
                return Response.Fail("Você não pode excluir o próprio usuário.");
            if (await _repository.GetByIdAsync(userId, ct) == null)
                return Response.Fail("Usuário não encontrado.");

            await _repository.DeleteAsync(userId, ct);
            return Response.Ok("Usuário excluído com sucesso!");
        }

        public async Task<Response> RestoreAsync(int userId, CancellationToken ct = default)
        {
            if (await _repository.GetByIdAsync(userId, ct) == null)
                return Response.Fail("Usuário não encontrado.");

            await _repository.RestoreAsync(userId, ct);
            return Response.Ok("Usuário restaurado com sucesso!");
        }

        private static bool IsValidEmail(string? email) => !string.IsNullOrEmpty(email) && EmailRegex.IsMatch(email);
    }
}
