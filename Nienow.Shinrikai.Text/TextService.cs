using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Text
{
    /// <summary>Port de TextManager.cs + TextController (leitura com stretchtext e cadastro).</summary>
    public sealed class TextService(ITextRepository repository, IKnowledgeStore knowledge, IMonitorStore monitors, TimeProvider? clock = null)
    {
        private readonly ITextRepository _repository = repository;
        private readonly IKnowledgeStore _knowledge = knowledge;
        private readonly IMonitorStore _monitors = monitors;
        private readonly TimeProvider _clock = clock ?? TimeProvider.System;

        /// <summary>TextManager.ListTexts + ordenação do TextController.Index.</summary>
        public async Task<IReadOnlyList<TextListGroup>> ListAsync(int userId, EJLPT userLevel, CancellationToken ct = default)
        {
            var texts = await _repository.ListAsync(ct);
            var declared = await _knowledge.GetDeclaredAsync(KnowledgeTables.Text, userId, ct);
            var withExercises = await _repository.GetTextsWithExercisesAsync(ct);
            var exercises = await _repository.ListExercisesAsync(ct);
            var monitors = await _monitors.GetManyAsync(MonitorTables.Exercise, userId, exercises.SelectMany(g => g).Select(e => e.Id).ToList(), ct);
            return BuildList(texts, withExercises, declared, exercises, monitors, userLevel);
        }

        /// <summary>Agrupa por nível, com os textos liberados primeiro. Texto sem nível entra no N5, como no original.</summary>
        public static IReadOnlyList<TextListGroup> BuildList(IEnumerable<TText> texts, IReadOnlySet<int> withExercises, IReadOnlySet<int> declared, ILookup<int, ExerciseLevel> exercises, IReadOnlyDictionary<int, Monitor> monitors, EJLPT userLevel)
        {
            var items = new List<TextListItem>();
            foreach (var text in texts)
            {
                var level = text.Level == EJLPT.None ? EJLPT.N5 : text.Level;
                var unlocked = JlptLevel.HasEnoughLevel(userLevel, level);
                var status = AdaptiveAnnotation.Status(unlocked, declared.Contains(text.Index), exercises[text.Index], monitors, userLevel);
                items.Add(new TextListItem(text.Index, text.Title, level, unlocked, withExercises.Contains(text.Index), status));
            }

            return items
                .GroupBy(i => i.Level)
                .Select(g => new TextListGroup(g.Key, g.OrderByDescending(i => i.HasEnoughLevel).ToList()))
                .OrderBy(g => g.Level)
                .ToList();
        }

        /// <summary>
        /// TextController.GetText para o aluno: esconde a furigana das palavras que ele já conhece ou
        /// nunca clicou (stretchtext).
        /// </summary>
        public async Task<TText?> GetForReadingAsync(int id, int userId, CancellationToken ct = default)
        {
            var text = await GetForEditingAsync(id, ct);
            if (text == null)
                return null;

            var wordIds = Stretchtext.ReferencedWordIds(text.Body);
            var counters = await _monitors.GetCountersAsync(MonitorTables.Transcription, userId, wordIds, ct);
            text.Body = Stretchtext.ApplyKnowledge(text.Body, wordId => Stretchtext.ShouldHideFurigana(CounterOf(counters, wordId)));
            return text;
        }

        /// <summary>Contador do aluno para a palavra, ou null se ele nunca clicou nela.</summary>
        private static int? CounterOf(IReadOnlyDictionary<int, int> counters, int wordId)
        {
            if (counters.TryGetValue(wordId, out var counter))
                return counter;
            return null;
        }

        /// <summary>TextManager.GetText: só converte a notação 漢字「かんじ」 (usado pelo cadastro).</summary>
        public async Task<TText?> GetForEditingAsync(int id, CancellationToken ct = default)
        {
            var text = await _repository.GetAsync(id, ct);
            if (text != null)
                text.Body = Stretchtext.ConvertFuriganaNotation(text.Body);
            return text;
        }

        public Task DeclareKnowledgeAsync(int userId, int textId, CancellationToken ct = default) =>
            _knowledge.DeclareAsync(KnowledgeTables.Text, userId, textId, _clock.GetLocalNow().DateTime, ct);

        /// <summary>TextManager.RegisterLackOfKnowledge: o aluno clicou para ver a furigana.</summary>
        public Task RegisterLackOfKnowledgeAsync(int userId, int wordId, CancellationToken ct = default) =>
            _monitors.UpdateAsync(MonitorTables.Transcription, userId, wordId, m => FragmentVariation.RegisterLackOfKnowledge(m), ct);

        /// <summary>TextManager.RemoveInvalidElements.</summary>
        public static string RemoveInvalidElements(string text) =>
            text.Replace("<ruby></ruby>", "")
                .Replace("<ruby><rb></rb></ruby>", "")
                .Replace("<ruby><rt></rt></ruby>", "");

        /// <summary>TextController.AddText (cadastro e alteração).</summary>
        public async Task<Response> SaveAsync(TextForm form, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(form.Title))
                return Response.Fail("É obrigatório que informe um título para o texto a ser cadastrado.");
            if (string.IsNullOrWhiteSpace(form.Body))
                return Response.Fail("O texto a ser cadastrado não possui um corpo.");

            var title = form.Title.Trim();
            var level = JlptLevel.Normalize(form.Level);
            var body = RemoveInvalidElements(form.Body);

            if (form.Id == 0)
            {
                await _repository.AddAsync(title, level, body, ct);
                return Response.Ok("Texto cadastrado com sucesso!");
            }

            if (await _repository.GetAsync(form.Id, ct) == null)
                return Response.Fail("Texto não encontrado.");

            await _repository.UpdateAsync(form.Id, title, level, body, ct);
            return Response.Ok("Texto alterado com sucesso!");
        }
    }
}
