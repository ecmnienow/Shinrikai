using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Grammar
{
    /// <summary>Port de GrammarManager.cs + GrammarController (mapa adaptativo).</summary>
    public sealed class GrammarService(IGrammarRepository repository, IKnowledgeStore knowledge, IMonitorStore monitors, TimeProvider? clock = null)
    {
        private readonly IGrammarRepository _repository = repository;
        private readonly IKnowledgeStore _knowledge = knowledge;
        private readonly IMonitorStore _monitors = monitors;
        private readonly TimeProvider _clock = clock ?? TimeProvider.System;

        /// <summary>GrammarManager.ListGrammars + ordenação do GrammarController.Index.</summary>
        public async Task<IReadOnlyList<GrammarMapGroup>> GetMapAsync(int userId, EJLPT userLevel, CancellationToken ct = default)
        {
            var grammars = await _repository.ListAsync(ct);
            var declared = await _knowledge.GetDeclaredAsync(KnowledgeTables.Grammar, userId, ct);
            var withExercises = await _repository.GetGrammarsWithExercisesAsync(ct);
            var exercises = await _repository.ListExercisesAsync(ct);
            var monitors = await _monitors.GetManyAsync(MonitorTables.Exercise, userId, exercises.SelectMany(g => g).Select(e => e.Id).ToList(), ct);
            return BuildMap(grammars, declared, withExercises, exercises, monitors, userLevel);
        }

        /// <summary>
        /// Agrupa por nível (grupos em ordem de nível), com os conteúdos liberados primeiro dentro de
        /// cada grupo, mantendo a ordem do banco.
        /// </summary>
        public static IReadOnlyList<GrammarMapGroup> BuildMap(IEnumerable<TGrammar> grammars, IReadOnlySet<int> declared, IReadOnlySet<int> withExercises, ILookup<int, ExerciseLevel> exercises, IReadOnlyDictionary<int, Monitor> monitors, EJLPT userLevel)
        {
            var items = new List<GrammarMapItem>();
            foreach (var grammar in grammars)
            {
                // Equivale ao COUNT(*) em GRA_MONITOR ... IN (requisitos) do original.
                var declaredCount = AdaptiveMap.ParseRequisites(grammar.RawRequisites).Distinct().Count(declared.Contains);
                var hasKnowledge = AdaptiveMap.HasKnowledge(grammar.RawRequisites, declaredCount);
                var unlocked = AdaptiveMap.IsUnlocked(userLevel, grammar.Level, hasKnowledge);
                var status = AdaptiveAnnotation.Status(unlocked, declared.Contains(grammar.Index), exercises[grammar.Index], monitors, userLevel);
                items.Add(new GrammarMapItem(grammar.Index, grammar.Title, grammar.Level, unlocked, withExercises.Contains(grammar.Index), status));
            }

            return items
                .GroupBy(i => i.Level)
                .Select(g => new GrammarMapGroup(g.Key, g.OrderByDescending(i => i.HasEnoughLevel).ToList()))
                .OrderBy(g => g.Level)
                .ToList();
        }

        public Task<TGrammar?> GetAsync(int id, CancellationToken ct = default) => _repository.GetAsync(id, ct);

        public Task<IReadOnlyList<GrammarSummary>> ListByLevelAsync(EJLPT? level, CancellationToken ct = default) =>
            _repository.ListByLevelAsync(level, ct);

        public Task DeclareKnowledgeAsync(int userId, int grammarId, CancellationToken ct = default) =>
            _knowledge.DeclareAsync(KnowledgeTables.Grammar, userId, grammarId, _clock.GetLocalNow().DateTime, ct);

        /// <summary>GrammarController.GetRequisites.</summary>
        public async Task<GrammarRequisites?> GetRequisitesAsync(int id, EJLPT userLevel, CancellationToken ct = default)
        {
            var grammar = await _repository.GetAsync(id, ct);
            if (grammar == null)
                return null;

            if (!JlptLevel.HasEnoughLevel(userLevel, grammar.Level))
                return new GrammarRequisites(true, "Conteúdo ainda não disponível.", new List<string>());

            var titles = new List<string>();
            foreach (var requisiteId in grammar.Requisites)
            {
                var requisite = await _repository.GetAsync(requisiteId, ct);
                if (requisite != null)
                    titles.Add(requisite.Title);
            }

            return new GrammarRequisites(false, "Conteúdo não disponível, para tal deve-se primeiramente estudar os seguintes conteúdos:", titles);
        }

        /// <summary>GrammarController.AddGrammar (cadastro e alteração).</summary>
        public async Task<Response> SaveAsync(GrammarForm form, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(form.Title))
                return Response.Fail("É obrigatório que informe um título para o conteúdo a ser cadastrado.");
            if (string.IsNullOrWhiteSpace(form.Body))
                return Response.Fail("O conteúdo a ser cadastrado não possui um corpo.");

            var title = form.Title.Trim();
            var level = JlptLevel.Normalize(form.Level);
            var requisites = (form.Requisites ?? new int[0]).Where(r => r > 0 && r != form.Id).Distinct().ToArray();

            if (form.Id == 0)
            {
                await _repository.AddAsync(title, level, form.Body, requisites, ct);
                return Response.Ok("Conteúdo cadastrado com sucesso!");
            }

            if (await _repository.GetAsync(form.Id, ct) == null)
                return Response.Fail("Conteúdo não encontrado.");

            await _repository.UpdateAsync(form.Id, title, level, form.Body, requisites, ct);
            return Response.Ok("Conteúdo alterado com sucesso!");
        }
    }
}
