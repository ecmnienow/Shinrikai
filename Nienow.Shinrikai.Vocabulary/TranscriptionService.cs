using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Helper;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Vocabulary
{
    public sealed class TranscriptionSession(string subject, bool mistakes, IReadOnlyList<IReadOnlyList<VocabularyItem>> pages)
    {
        public string Subject { get; } = subject;
        public bool Mistakes { get; } = mistakes;
        public IReadOnlyList<IReadOnlyList<VocabularyItem>> Pages { get; } = pages;
    }

    /// <summary>
    /// Port de TranscriptionManager.cs (Transcrição para hiragana): o aluno vê a forma em kanji do
    /// assunto e escreve o kana. O contador usa a variante <see cref="FragmentVariation.ApplyTranscription"/>.
    /// </summary>
    public sealed class TranscriptionService(ITranscriptionRepository repository, IMonitorStore monitors, IKanjiWritingService writing, TimeProvider? clock = null)
    {
        public const int SearchLimit = 10;

        private readonly ITranscriptionRepository _repository = repository;
        private readonly IMonitorStore _monitors = monitors;
        private readonly IKanjiWritingService _writing = writing;
        private readonly TimeProvider _clock = clock ?? TimeProvider.System;

        public Task<IReadOnlyList<Subject>> GetSubjectsAsync(CancellationToken ct = default) =>
            _repository.GetSubjectsAsync(ct);

        /// <summary>Com os kanjis escritos no nível do aluno: a palavra que fica só em kana sai da lista.</summary>
        public async Task<TranscriptionSession?> GenerateAsync(int userId, EJLPT userLevel, int subjectId, bool mistakes, Random? rng = null, CancellationToken ct = default)
        {
            var subjects = await _repository.GetSubjectsAsync(ct);
            var subject = subjects.FirstOrDefault(s => s.Id == subjectId);
            if (subject == null)
                return null;

            var words = await _writing.WriteAsync(mistakes
                ? await _repository.GetMistakesAsync(userId, subjectId, ct)
                : await _repository.GetVocabularyBySubjectAsync(subjectId, ct), userLevel, ct);

            return BuildSession(subject.Name, words, mistakes, rng ?? Random.Shared);
        }

        /// <summary>
        /// Embaralha e pagina de 10 em 10. Palavras sem kanji na possibilidade do assunto ficam de fora
        /// (o original as pulava só na exibição, e a correção por posição desalinhava as respostas).
        /// </summary>
        public static TranscriptionSession BuildSession(string subject, IEnumerable<TWord> words, bool mistakes, Random rng)
        {
            var items = new List<VocabularyItem>();
            foreach (var word in words)
            {
                var kanji = word.GetAllKanjiWords(subject);
                if (kanji.Length > 0)
                    items.Add(new VocabularyItem(word.ID, kanji[rng.Next(kanji.Length)]));
            }

            items.ShuffleList(rng);
            return new TranscriptionSession(subject, mistakes, items.Paginate());
        }

        public static bool Check(TWord word, string? answer) =>
            !string.IsNullOrWhiteSpace(answer) && word.CheckTranscriptedWord(answer);

        public async Task<IReadOnlyList<VocabularyResult>> CheckAnswersAsync(int userId, IReadOnlyList<VocabularyAnswer> answers, CancellationToken ct = default)
        {
            var ids = answers.Select(a => a.WordId).ToList();
            var words = await _repository.GetWordsAsync(ids, ct);
            var results = new List<VocabularyResult>();

            foreach (var answer in answers)
            {
                var word = words.FirstOrDefault(w => w.ID == answer.WordId);
                if (word == null)
                {
                    results.Add(new VocabularyResult(answer.WordId, answer.Prompt, answer.Answer, true, new string[0]));
                    continue;
                }

                var correct = Check(word, answer.Answer);
                var now = _clock.GetLocalNow().DateTime;
                await _monitors.UpdateAsync(MonitorTables.Transcription, userId, word.ID, m => FragmentVariation.ApplyTranscription(m, correct, now), ct);

                var expected = correct ? new string[0] : new[] { word.Kana ?? string.Empty };
                results.Add(new VocabularyResult(word.ID, answer.Prompt, answer.Answer, !correct, expected));
            }

            return results;
        }

        public async Task<IReadOnlyList<TWord>> SearchKanjiWordAsync(string term, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(term))
                return new List<TWord>();

            var words = await _repository.SearchKanjiWordAsync(term.Trim(), ct);
            return words.Take(SearchLimit).ToList();
        }
    }
}
