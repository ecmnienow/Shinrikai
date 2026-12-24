using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Helper;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;

namespace Nienow.Shinrikai.Kanji
{
    /// <summary>Port de KanjiManager.cs (leitura de kanjis + cadastro).</summary>
    public sealed class KanjiService(IKanjiRepository repository, IMonitorStore monitors, TimeProvider? clock = null)
    {
        public const int MaxInputs = 3;

        private readonly IKanjiRepository _repository = repository;
        private readonly IMonitorStore _monitors = monitors;
        private readonly TimeProvider _clock = clock ?? TimeProvider.System;

        public async Task<KanjiSession> GenerateAsync(int userId, string level, bool mistakes, Random? rng = null, CancellationToken ct = default)
        {
            var levels = KanjiLevels.Of(level);
            var kanjis = mistakes
                ? await _repository.GetMistakesAsync(userId, levels, ct)
                : await _repository.GetKanjisAsync(levels, ct);

            var normalized = JlptLevel.Normalize(level)!;
            var requirements = await GetRequirementsAsync(ct);
            return BuildSession(normalized, kanjis, mistakes, rng ?? Random.Shared, k => requirements.Inputs(k, normalized));
        }

        /// <summary>Domínio dos kanjis da sessão normal do nível; null se o nível é inválido.</summary>
        public async Task<Mastery?> GetMasteryAsync(int userId, string? level, CancellationToken ct = default)
        {
            if (KanjiLevels.IndexOf(level) < 0)
                return null;

            var kanjis = await _repository.GetKanjisAsync(KanjiLevels.Of(level!), ct);
            var ids = kanjis.Where(k => !string.IsNullOrEmpty(k.KanjiLetter)).Select(k => k.ID).ToList();
            return Mastery.Of(ids, await _monitors.GetManyAsync(MonitorTables.Kanji, userId, ids, ct));
        }

        public async Task<ReadingRequirements> GetRequirementsAsync(CancellationToken ct = default)
        {
            var kanjis = await _repository.GetKanjisAsync(null, ct);
            var words = await _repository.GetVocabularyFormsAsync(ct);
            return ReadingRequirements.Build(kanjis, words);
        }

        /// <summary>Escrita das palavras no nível do aluno: (forma em kanji, kana) → <see cref="ReadingRequirements.Write"/>.</summary>
        public async Task<Func<string, string, string>> GetWritingAsync(string level, CancellationToken ct = default)
        {
            var requirements = ReadingRequirements.Build(await _repository.GetKanjisAsync(null, ct), new VocabularyForm[0]);
            return (written, kana) => requirements.Write(written, kana, level);
        }

        /// <summary>Como no original: um campo por leitura cadastrada, até 3.</summary>
        public static KanjiSession BuildSession(string level, IEnumerable<TKanji> kanjis, bool mistakes, Random rng) =>
            BuildSession(level, kanjis, mistakes, rng, k => Math.Min(k.KanaReadingForms.Length, MaxInputs));

        /// <summary>Embaralha e pagina; <paramref name="inputs"/> diz quantas leituras pedir de cada kanji.</summary>
        public static KanjiSession BuildSession(string level, IEnumerable<TKanji> kanjis, bool mistakes, Random rng, Func<TKanji, int> inputs)
        {
            var items = new List<KanjiItem>();
            foreach (var kanji in kanjis)
                if (!string.IsNullOrEmpty(kanji.KanjiLetter))
                    items.Add(new KanjiItem(kanji.ID, kanji.KanjiLetter, inputs(kanji)));

            items.ShuffleList(rng);
            return new KanjiSession(level, mistakes, items.Paginate());
        }

        /// <summary>
        /// KanjiManager.CheckAnswers: o kanji está certo só se todas as leituras pedidas estão certas.
        /// <paramref name="required"/> só define a ordem das leituras mostradas no erro.
        /// </summary>
        public static KanjiResult Check(TKanji kanji, KanjiAnswer answer, IReadOnlyList<string>? required = null)
        {
            var answers = answer.Answers.Take(MaxInputs).ToArray();
            var bits = kanji.CheckReading(answers);

            var wrongInputs = new bool[answers.Length];
            for (var i = 0; i < answers.Length; i++)
                wrongInputs[i] = (bits & (1 << i)) == 0;

            var wrong = wrongInputs.Length == 0 || wrongInputs.Contains(true);
            if (!wrong)
                return new KanjiResult(kanji.ID, answer.Kanji, answers, wrongInputs, false, new string[0], new string[0]);

            var first = required?.ToArray() ?? new string[0];
            var expected = first.Concat(kanji.KanaReadingForms.Where(r => !first.Contains(r))).ToArray();
            return new KanjiResult(kanji.ID, answer.Kanji, answers, wrongInputs, true, expected, first);
        }

        public async Task<IReadOnlyList<KanjiResult>> CheckAnswersAsync(int userId, IReadOnlyList<KanjiAnswer> answers, string? level = null, CancellationToken ct = default)
        {
            var ids = answers.Select(a => a.KanjiId).ToList();
            var kanjis = await _repository.GetByIdsAsync(ids, ct);

            var normalized = JlptLevel.Normalize(level);
            ReadingRequirements? requirements = null;
            if (KanjiLevels.IndexOf(normalized) >= 0)
                requirements = await GetRequirementsAsync(ct);

            var results = new List<KanjiResult>();
            foreach (var answer in answers)
            {
                var kanji = kanjis.FirstOrDefault(k => k.ID == answer.KanjiId);
                if (kanji == null)
                {
                    var allWrong = answer.Answers.Select(a => true).ToArray();
                    results.Add(new KanjiResult(answer.KanjiId, answer.Kanji, answer.Answers, allWrong, true, new string[0], new string[0]));
                    continue;
                }

                var required = requirements?.Required(kanji, normalized!);
                var result = Check(kanji, answer, required);
                var now = _clock.GetLocalNow().DateTime;
                await _monitors.UpdateAsync(MonitorTables.Kanji, userId, kanji.ID, m => FragmentVariation.ApplyKanji(m, !result.Wrong, now), ct);
                results.Add(result);
            }
            return results;
        }

        public Task<TKanji?> GetByLetterAsync(string letter, CancellationToken ct = default) =>
            _repository.GetByLetterAsync(letter.Trim(), ct);

        public Task<byte[]?> GetImageAsync(int id, CancellationToken ct = default) => _repository.GetImageAsync(id, ct);

        public async Task<KanjiReadingReport?> GetReadingReportAsync(string letter, CancellationToken ct = default)
        {
            var kanji = await _repository.GetByLetterAsync(letter.Trim(), ct);
            if (kanji == null)
                return null;

            var requirements = await GetRequirementsAsync(ct);
            return requirements.Report(kanji);
        }

        /// <summary>Um único caractere visível (o original testava Length == 1, que recusava kanjis fora do BMP).</summary>
        public static bool IsSingleCharacter(string? text) =>
            !string.IsNullOrEmpty(text) && new StringInfo(text).LengthInTextElements == 1;

        /// <summary>KanjisController.AddKanji / UpdateKanji.</summary>
        public async Task<Response> SaveAsync(TKanji kanji, CancellationToken ct = default)
        {
            if (!IsSingleCharacter(kanji.KanjiLetter))
                return Response.Fail("Informe um único kanji.");
            if (string.IsNullOrEmpty(kanji.Kana))
                return Response.Fail("Informe a(s) leitura(s) em kana.");
            if (string.IsNullOrEmpty(kanji.Romaji))
                return Response.Fail("Informe o romaji.");
            if (string.IsNullOrEmpty(kanji.Info))
                return Response.Fail("Informe as informações do kanji.");

            var existing = await _repository.GetByLetterAsync(kanji.KanjiLetter!, ct);
            if (kanji.ID == 0)
            {
                if (existing != null)
                    return Response.Fail("Este kanji já está cadastrado.");

                await _repository.AddAsync(kanji, ct);
                return Response.Ok("Kanji cadastrado com sucesso!");
            }

            if (existing == null || existing.ID != kanji.ID)
                return Response.Fail("Kanji não encontrado.");

            await _repository.UpdateAsync(kanji, ct);
            return Response.Ok("Kanji alterado com sucesso!");
        }
    }
}
