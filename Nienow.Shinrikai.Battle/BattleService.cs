using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;

namespace Nienow.Shinrikai.Battle
{
    /// <summary>
    /// Qual criatura cada modalidade de estudo desafia, escolhida pelo administrador. As criaturas existem só no
    /// cliente; aqui basta um identificador bem formado. Modalidade sem escolha gravada enfrenta o dragão.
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
            if (creature == null || !CreatureId.IsMatch(creature))
                return Response.Fail("Criatura inválida.");

            await _repository.SaveAsync(new TBattle(modality, creature), ct);
            return Response.Ok("Criatura salva.");
        }

        public Task EnsureTableAsync(CancellationToken ct = default) => _repository.EnsureTableAsync(ct);
    }
}
