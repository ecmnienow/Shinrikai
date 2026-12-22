using System.Collections.Generic;
using System.Diagnostics.CodeAnalysis;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;

namespace Nienow.Shinrikai.Battle
{
    /// <summary>
    /// Qual criatura cada modalidade de estudo desafia, escolhida pelo professor. As criaturas existem só no
    /// cliente; aqui basta um identificador bem formado. Modalidade sem escolha gravada enfrenta o dragão.
    /// O professor só escolhe entre as que o administrador liberou em CREATURES, que também guarda a ordem delas; vale para
    /// todos, e criatura nova começa não liberada e no fim.
    /// </summary>
    public sealed class BattleService(IBattleRepository repository)
    {
        public const string DefaultCreature = "dragon";
        public static readonly string[] Modalities = new[] { "vocabulary", "kanji" };

        private static readonly Regex CreatureId = new Regex("^[A-Za-z][A-Za-z0-9]{0,29}$");

        private readonly IBattleRepository _repository = repository;

        public async Task<IReadOnlyList<TBattle>> ListAsync(CancellationToken ct = default)
        {
            var saved = await _repository.ListAsync(ct);
            return Modalities
                .Select(m => saved.FirstOrDefault(b => b.Modality == m) ?? new TBattle(m, DefaultCreature))
                .ToList();
        }

        public async Task<Response> SaveAsync(string modality, string? creature, CancellationToken ct = default)
        {
            if (!Modalities.Contains(modality))
                return Response.Fail("Modalidade inválida.");
            if (!IsCreature(creature))
                return Response.Fail("Criatura inválida.");
            if (!(await _repository.ListCreaturesAsync(ct)).Any(c => c.Id == creature && c.ForTeachers))
                return Response.Fail("Esta criatura não está habilitada para professores.");

            await _repository.SaveAsync(new TBattle(modality, creature), ct);
            return Response.Ok("Criatura salva.");
        }

        public Task<IReadOnlyList<TCreature>> ListCreaturesAsync(CancellationToken ct = default) => _repository.ListCreaturesAsync(ct);

        public async Task<Response> SaveForTeachersAsync(string creature, bool enabled, CancellationToken ct = default)
        {
            if (!IsCreature(creature))
                return Response.Fail("Criatura inválida.");

            await _repository.SaveForTeachersAsync(creature, enabled, ct);
            return Response.Ok(enabled ? "Criatura liberada aos professores." : "Criatura retirada dos professores.");
        }

        /// <summary>Grava a posição de cada criatura, na ordem da lista.</summary>
        public async Task<Response> SaveOrderAsync(IReadOnlyList<string> creatures, CancellationToken ct = default)
        {
            if (creatures.Count == 0 || !creatures.All(IsCreature) || creatures.Distinct().Count() != creatures.Count)
                return Response.Fail("Ordem inválida.");

            await _repository.SaveOrderAsync(creatures, ct);
            return Response.Ok("Ordem salva.");
        }

        public Task EnsureTablesAsync(CancellationToken ct = default) => _repository.EnsureTablesAsync(ct);

        private static bool IsCreature([NotNullWhen(true)] string? creature) => creature != null && CreatureId.IsMatch(creature);
    }
}
