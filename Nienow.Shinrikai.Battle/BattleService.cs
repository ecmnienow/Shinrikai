using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;

namespace Nienow.Shinrikai.Battle
{
    /// <summary>
    /// Qual criatura cada modalidade de estudo desafia, escolhida pelo professor. As criaturas existem só no
    /// cliente (creatures.ts); aqui só passa o id delas. Modalidade sem escolha gravada enfrenta o dragão.
    /// O professor só escolhe entre as que o administrador liberou em CREATURES, que também guarda a ordem delas; vale para
    /// todos, e criatura nova começa não liberada e no fim. Em VICTORIES ficam as que cada
    /// aluno derrotou com o conteúdo dominado.
    /// </summary>
    public sealed class BattleService(IBattleRepository repository)
    {
        public const string DefaultCreature = "dragon";
        public static readonly string[] Modalities = new[] { "vocabulary", "kanji" };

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
            if (creature == null || !(await _repository.ListCreaturesAsync(ct)).Any(c => c.Id == creature && c.ForTeachers))
                return Response.Fail("Esta criatura não está habilitada para professores.");

            await _repository.SaveAsync(new TBattle(modality, creature), ct);
            return Response.Ok("Criatura salva.");
        }

        public Task<IReadOnlyList<TCreature>> ListCreaturesAsync(CancellationToken ct = default) => _repository.ListCreaturesAsync(ct);

        public async Task<Response> SaveForTeachersAsync(string creature, bool enabled, CancellationToken ct = default)
        {
            await _repository.SaveForTeachersAsync(creature, enabled, ct);
            return Response.Ok(enabled ? "Criatura liberada aos professores." : "Criatura retirada dos professores.");
        }

        /// <summary>Grava a posição de cada criatura, na ordem da lista.</summary>
        public async Task<Response> SaveOrderAsync(IReadOnlyList<string> creatures, CancellationToken ct = default)
        {
            if (creatures.Count == 0 || creatures.Distinct().Count() != creatures.Count)
                return Response.Fail("Ordem inválida.");

            await _repository.SaveOrderAsync(creatures, ct);
            return Response.Ok("Ordem salva.");
        }

        public Task<IReadOnlyList<TVictory>> ListVictoriesAsync(int userId, CancellationToken ct = default) => _repository.ListVictoriesAsync(userId, ct);

        /// <summary>
        /// Só vale criatura que alguma modalidade desafia hoje, ou o dragão, que substitui a 18+ para quem não pode vê-la.
        /// Só grava com o conteúdo dominado; derrotar sem dominar não é erro.
        /// </summary>
        public async Task<Response> AddVictoryAsync(int userId, string creature, Mastery mastery, CancellationToken ct = default)
        {
            if (creature != DefaultCreature && !(await ListAsync(ct)).Any(b => b.Creature == creature))
                return Response.Fail("Esta criatura não está em batalha.");

            if (mastery.Mastered)
                await _repository.AddVictoryAsync(userId, creature, ct);
            return Response.Ok();
        }

        public Task EnsureTablesAsync(CancellationToken ct = default) => _repository.EnsureTablesAsync(ct);
    }
}
