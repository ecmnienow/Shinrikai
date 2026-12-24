using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Helper;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.Vocabulary.Model;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Vocabulary
{
    /// <summary>
    /// Port de VocabularyManager.cs. O original guardava as páginas na Session do MVC; aqui
    /// <see cref="GenerateAsync"/> devolve todas as páginas e o cliente navega entre elas.
    /// </summary>
    public sealed class VocabularyService(IVocabularyRepository repository, IMonitorStore monitors, IKanjiWritingService writing, TimeProvider? clock = null)
    {
        private readonly IVocabularyRepository _repository = repository;
        private readonly IMonitorStore _monitors = monitors;
        private readonly IKanjiWritingService _writing = writing;
        private readonly TimeProvider _clock = clock ?? TimeProvider.System;

        public Task<IReadOnlyList<Subject>> GetSubjectsAsync(CancellationToken ct = default) =>
            _repository.GetSubjectsAsync(ct);

        public Task<TWord?> GetWordAsync(int id, CancellationToken ct = default) => _repository.GetWordAsync(id, ct);

        public Task<TWord?> GetWordByKanaAsync(string kana, CancellationToken ct = default) =>
            _repository.GetWordByKanaAsync(kana, ct);

        public Task<byte[]?> GetMediaAsync(int wordId, VocabularyMedia media, int slot, CancellationToken ct = default) =>
            _repository.GetMediaAsync(wordId, media, slot, ct);

        /// <summary>
        /// GenerateVocabulary + NextPage do original: carrega o vocabulário do assunto (ou só as
        /// palavras com erro pendente), escreve os kanjis no nível do aluno, embaralha e pagina de 10 em 10.
        /// </summary>
        public async Task<VocabularySession?> GenerateAsync(int userId, EJLPT userLevel, int subjectId, bool toJapanese, bool useKanji, bool mistakes, Random? rng = null, CancellationToken ct = default)
        {
            var subjects = await _repository.GetSubjectsAsync(ct);
            var subject = subjects.FirstOrDefault(s => s.Id == subjectId);
            if (subject == null)
                return null;

            var words = await _writing.WriteAsync(mistakes
                ? await _repository.GetMistakesAsync(userId, subjectId, MonitorTables.Vocabulary(toJapanese, useKanji), ct)
                : await _repository.GetVocabularyBySubjectAsync(subjectId, ct), userLevel, ct);

            var random = rng ?? Random.Shared;
            var shuffled = new List<TWord>(words);
            shuffled.ShuffleList(random);

            var items = new List<VocabularyItem>();
            foreach (var word in shuffled)
                items.Add(CreateItem(word, subject.Name, toJapanese, useKanji, random));

            return new VocabularySession(subject.Name, toJapanese, mistakes, items.Paginate());
        }

        /// <summary>Revisão em kanji: a lista do assunto em kanji, só com as palavras de <see cref="CountKanjiReviewAsync"/>.</summary>
        public async Task<VocabularySession?> GenerateKanjiReviewAsync(int userId, EJLPT userLevel, int subjectId, bool toJapanese, Random? rng = null, CancellationToken ct = default)
        {
            var session = await GenerateAsync(userId, userLevel, subjectId, toJapanese, true, false, rng, ct);
            if (session == null)
                return null;

            var review = await KanjiReviewAsync(userId, userLevel, subjectId, session.Subject, toJapanese, ct);
            var items = session.Pages.SelectMany(p => p).Where(i => review.Contains(i.WordId));
            return new VocabularySession(session.Subject, toJapanese, false, items.Paginate());
        }

        /// <summary>Quantas palavras do assunto o aluno já acerta em kana, mas ainda não em kanji (a sugestão de revisão).</summary>
        public async Task<int> CountKanjiReviewAsync(int userId, EJLPT userLevel, int subjectId, bool toJapanese, CancellationToken ct = default)
        {
            var subject = (await _repository.GetSubjectsAsync(ct)).FirstOrDefault(s => s.Id == subjectId);
            return subject == null ? 0 : (await KanjiReviewAsync(userId, userLevel, subjectId, subject.Name, toJapanese, ct)).Count;
        }

        /// <summary>Domínio das palavras do assunto na modalidade; null se o assunto não existe.</summary>
        public async Task<Mastery?> GetMasteryAsync(int userId, int subjectId, bool toJapanese, bool useKanji, CancellationToken ct = default)
        {
            if (!(await _repository.GetSubjectsAsync(ct)).Any(s => s.Id == subjectId))
                return null;

            var ids = (await _repository.GetVocabularyBySubjectAsync(subjectId, ct)).Select(w => w.ID).ToList();
            return Mastery.Of(ids, await _monitors.GetManyAsync(MonitorTables.Vocabulary(toJapanese, useKanji), userId, ids, ct));
        }

        /// <summary>
        /// Variação de páginas sobre uma sessão já gerada: julga se o aluno está apto no assunto e, na variante de
        /// múltipla escolha, dá a cada item a resposta certa e alternativas de outras palavras do assunto. Sem escolha
        /// do aluno (<paramref name="multipleChoice"/> nulo), vale a variante recomendada: múltipla escolha enquanto ele
        /// não estiver apto.
        /// </summary>
        public async Task<VocabularySession> ApplyVariationAsync(VocabularySession session, int userId, EJLPT userLevel, int subjectId, bool useKanji, bool? multipleChoice, Random? rng = null, CancellationToken ct = default)
        {
            var words = await _writing.WriteAsync(await _repository.GetVocabularyBySubjectAsync(subjectId, ct), userLevel, ct);
            var monitors = await _monitors.GetManyAsync(MonitorTables.Vocabulary(session.ToJapanese, useKanji), userId, words.Select(w => w.ID).ToList(), ct);
            var apt = PageVariation.IsApt(userLevel, monitors.Values.ToList());
            var useOptions = multipleChoice ?? !apt;
            if (!useOptions)
                return new VocabularySession(session.Subject, session.ToJapanese, session.Mistakes, session.Pages, apt);

            var random = rng ?? Random.Shared;
            var byId = words.ToDictionary(w => w.ID);
            var candidates = words.SelectMany(w => ExpectedAnswers(w, session.Subject, session.ToJapanese, useKanji).Take(1)).ToList();
            var difficult = monitors.Where(m => PageVariation.IsDifficult(m.Value))
                .SelectMany(m => ExpectedAnswers(byId[m.Key], session.Subject, session.ToJapanese, useKanji).Take(1)).ToList();
            var pages = new List<IReadOnlyList<VocabularyItem>>();
            foreach (var page in session.Pages)
            {
                var items = new List<VocabularyItem>();
                foreach (var item in page)
                {
                    var right = ExpectedAnswers(byId[item.WordId], session.Subject, session.ToJapanese, useKanji);
                    items.Add(new VocabularyItem(item.WordId, item.Prompt, item.Reading, PageVariation.Options(right, candidates, difficult, random)));
                }
                pages.Add(items);
            }

            return new VocabularySession(session.Subject, session.ToJapanese, session.Mistakes, pages, apt, true);
        }

        /// <summary>
        /// Dá o significado de cada resposta errada que é a resposta certa de outra palavra do assunto (ex.: a
        /// alternativa escolhida por engano), para o aluno não guardar o par errado.
        /// </summary>
        public async Task<IReadOnlyList<VocabularyResult>> ExplainMistakesAsync(EJLPT userLevel, string subject, bool toJapanese, bool useKanji, IReadOnlyList<VocabularyResult> results, CancellationToken ct = default)
        {
            var subjects = await _repository.GetSubjectsAsync(ct);
            var found = subjects.FirstOrDefault(s => string.Equals(s.Name, subject, StringComparison.OrdinalIgnoreCase));
            if (found == null)
                return results;

            var words = await _writing.WriteAsync(await _repository.GetVocabularyBySubjectAsync(found.Id, ct), userLevel, ct);
            var explained = new List<VocabularyResult>();
            foreach (var result in results)
            {
                var other = result.Wrong ? words.FirstOrDefault(w => Check(w, subject, toJapanese, useKanji, result.Answer)) : null;
                var meaning = other == null ? null : string.Join(", ", ExpectedAnswers(other, subject, !toJapanese, useKanji));
                explained.Add(new VocabularyResult(result.WordId, result.Prompt, result.Answer, result.Wrong, result.Expected, meaning));
            }

            return explained;
        }

        /// <summary>CheckAnswers do original: corrige cada resposta e aplica o ManageMistake. A forma em kanji certa é a escrita no nível do aluno.</summary>
        public async Task<IReadOnlyList<VocabularyResult>> CheckAnswersAsync(int userId, EJLPT userLevel, string subject, bool toJapanese, bool useKanji, IReadOnlyList<VocabularyAnswer> answers, CancellationToken ct = default)
        {
            var ids = answers.Select(a => a.WordId).ToList();
            var words = await _writing.WriteAsync(await _repository.GetWordsAsync(ids, ct), userLevel, ct);
            var results = new List<VocabularyResult>();
            var monitor = MonitorTables.Vocabulary(toJapanese, useKanji);

            foreach (var answer in answers)
            {
                var word = words.FirstOrDefault(w => w.ID == answer.WordId);
                if (word == null)
                {
                    results.Add(new VocabularyResult(answer.WordId, answer.Prompt, answer.Answer, true, new string[0]));
                    continue;
                }

                var correct = Check(word, subject, toJapanese, useKanji, answer.Answer);
                await ManageMistakeAsync(monitor, userId, word.ID, correct, ct);
                // Quem acerta em kanji também sabe o kana: para traduzir o kanji leu sem o furigana, e para digitá-lo
                // escreveu a leitura. Só o acerto passa adiante: errar o kanji não diz nada do kana, e o kana nunca
                // mexe no kanji, para não esconder que o aluno ainda não lê o kanji.
                if (useKanji && correct)
                    await ManageMistakeAsync(MonitorTables.Vocabulary(toJapanese, false), userId, word.ID, true, ct);

                var expected = correct ? new string[0] : ExpectedAnswers(word, subject, toJapanese, useKanji);
                results.Add(new VocabularyResult(word.ID, answer.Prompt, answer.Answer, !correct, expected));
            }

            return results;
        }

        /// <summary>
        /// Português → japonês: comparação exata com o kana (ou com a forma em kanji, se
        /// <paramref name="useKanji"/>), como no original. Japonês → português: ignora acentos,
        /// maiúsculas e espaços nas pontas.
        /// </summary>
        public static bool Check(TWord word, string subject, bool toJapanese, bool useKanji, string? answer)
        {
            if (string.IsNullOrWhiteSpace(answer))
                return false;

            if (toJapanese && !useKanji)
                return word.CheckTranslatedWord(subject, answer, true);
            if (toJapanese)
                return answer == JapaneseAnswer(word, subject, true);

            var normalized = NormalizePortuguese(answer);
            foreach (var translation in word.GetAllTranslatedWords(subject))
                if (NormalizePortuguese(translation) == normalized)
                    return true;

            return false;
        }

        /// <summary>
        /// Validação do cadastro (VocabularyController.AddWord). A possibilidade 1 é obrigatória;
        /// a 2 e a 3 exigem assunto e tradução quando algum campo delas foi preenchido.
        /// </summary>
        public static Response ValidateWord(TWord word)
        {
            if (string.IsNullOrWhiteSpace(word.Kana))
                return Response.Fail("Informe o kana.");
            if (string.IsNullOrWhiteSpace(word.Romaji))
                return Response.Fail("Informe o romaji.");

            var error = ValidatePossibility(1, word.KanjiWord1, word.SubjectID1, word.Word1)
                ?? ValidatePossibility(2, word.KanjiWord2, word.SubjectID2, word.Word2)
                ?? ValidatePossibility(3, word.KanjiWord3, word.SubjectID3, word.Word3);

            return error == null ? Response.Ok() : Response.Fail(error);
        }

        public async Task<Response> SaveWordAsync(TWord word, CancellationToken ct = default)
        {
            var validation = ValidateWord(word);
            if (!validation.OK)
                return validation;

            if (word.ID == 0)
                await _repository.AddWordAsync(word, ct);
            else
                await _repository.UpdateWordAsync(word, ct);

            return Response.Ok();
        }

        /// <summary>
        /// Palavras do assunto com forma em kanji no nível do aluno que ele já acerta em kana (algum sucesso e nenhum erro
        /// pendente), mas ainda não em kanji. O acerto em kana nunca conta para o kanji: esta revisão é o caminho até lá.
        /// </summary>
        private async Task<List<int>> KanjiReviewAsync(int userId, EJLPT userLevel, int subjectId, string subject, bool toJapanese, CancellationToken ct)
        {
            var ids = (await _writing.WriteAsync(await _repository.GetVocabularyBySubjectAsync(subjectId, ct), userLevel, ct))
                .Where(w => JapaneseAnswer(w, subject, true) != w.Kana)
                .Select(w => w.ID)
                .ToList();
            var kana = await _monitors.GetManyAsync(MonitorTables.Vocabulary(toJapanese, false), userId, ids, ct);
            var kanji = await _monitors.GetManyAsync(MonitorTables.Vocabulary(toJapanese, true), userId, ids, ct);
            return ids.Where(id => Knows(kana, id) && !Knows(kanji, id)).ToList();
        }

        private static bool Knows(IReadOnlyDictionary<int, Monitor> monitors, int wordId) =>
            monitors.TryGetValue(wordId, out var monitor) && monitor.Counter == 0 && monitor.SuccessCounter > 0;

        /// <summary>
        /// Enunciado da palavra. Português → japonês: sorteia uma das traduções do assunto.
        /// Japonês → português: o kana, ou a forma em kanji com o kana como leitura (furigana).
        /// </summary>
        private static VocabularyItem CreateItem(TWord word, string subject, bool toJapanese, bool useKanji, Random rng)
        {
            if (toJapanese)
            {
                var translations = word.GetAllTranslatedWords(subject);
                var prompt = translations.Length == 0 ? string.Empty : translations[rng.Next(translations.Length)];
                return new VocabularyItem(word.ID, prompt);
            }

            var japanese = JapaneseAnswer(word, subject, useKanji);
            var reading = japanese != word.Kana ? word.Kana : null;
            return new VocabularyItem(word.ID, japanese, reading);
        }

        private static string[] ExpectedAnswers(TWord word, string subject, bool toJapanese, bool useKanji)
        {
            if (toJapanese)
                return new[] { JapaneseAnswer(word, subject, useKanji) };

            return word.GetAllTranslatedWords(subject).Select(t => t.Trim()).ToArray();
        }

        /// <summary>O kana; com <paramref name="useKanji"/>, a forma em kanji do assunto (sem kanji cadastrado, o kana).</summary>
        private static string JapaneseAnswer(TWord word, string subject, bool useKanji)
        {
            if (useKanji)
            {
                var kanji = word.GetAllKanjiWords(subject).FirstOrDefault();
                if (kanji != null)
                    return kanji;
            }

            return word.Kana ?? string.Empty;
        }

        /// <summary>ManageMistake do original: técnica de variação de fragmento (4.1).</summary>
        private Task ManageMistakeAsync(MonitorTable monitor, int userId, int wordId, bool correct, CancellationToken ct)
        {
            var now = _clock.GetLocalNow().DateTime;
            return _monitors.UpdateAsync(monitor, userId, wordId, m => FragmentVariation.ApplyVocabulary(m, correct, now), ct);
        }

        /// <summary>
        /// Remove acentos, passa para minúsculas e apara. Só para português: no japonês a
        /// decomposição separaria o dakuten (が → か + ゛).
        /// </summary>
        private static string NormalizePortuguese(string text)
        {
            var builder = new StringBuilder(text.Length);
            foreach (var c in text.Trim().Normalize(NormalizationForm.FormD))
                if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                    builder.Append(c);

            return builder.ToString().Normalize(NormalizationForm.FormC).ToLowerInvariant();
        }

        private static string? ValidatePossibility(int number, string? kanji, int subjectId, string? translation)
        {
            var filled = !string.IsNullOrWhiteSpace(kanji) || subjectId > 0 || !string.IsNullOrWhiteSpace(translation);
            if (number > 1 && !filled)
                return null;
            if (subjectId <= 0)
                return $"Informe o assunto da possibilidade {number}.";
            if (string.IsNullOrWhiteSpace(translation))
                return $"Informe a tradução da possibilidade {number}.";

            return null;
        }
    }
}
