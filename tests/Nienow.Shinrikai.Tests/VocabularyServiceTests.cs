using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.Vocabulary;
using Nienow.Shinrikai.Vocabulary.Model;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    public class VocabularyServiceTests
    {
        /// <summary>Vocabulário em memória; os erros do aluno vêm do <see cref="FakeMonitors"/>.</summary>
        internal sealed class FakeRepository : IVocabularyRepository
        {
            public List<Subject> Subjects { get; } = new List<Subject> { new Subject(1, "Animais"), new Subject(2, "Comida") };
            public List<TWord> Words { get; } = new List<TWord>();
            public List<TWord> Updated { get; } = new List<TWord>();
            public FakeMonitors Monitors { get; } = new FakeMonitors();

            public FakeKanjiWritingService Writing { get; } = new FakeKanjiWritingService();

            public VocabularyService Service() => new VocabularyService(this, Monitors, Writing);

            public Task<IReadOnlyList<Subject>> GetSubjectsAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<Subject>>(Subjects);

            public Task<IReadOnlyList<TWord>> GetVocabularyBySubjectAsync(int subjectId, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TWord>>(OfSubject(subjectId).ToList());

            public Task<IReadOnlyList<TWord>> GetMistakesAsync(int userId, int subjectId, MonitorTable table, CancellationToken ct = default)
            {
                var mistakes = OfSubject(subjectId).Where(w =>
                {
                    var monitor = Monitors.Find(table, userId, w.ID);
                    return monitor != null && monitor.Counter > 0;
                });
                return Task.FromResult<IReadOnlyList<TWord>>(mistakes.ToList());
            }

            public Task<IReadOnlyList<TWord>> GetAllAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TWord>>(Words);

            public Task<IReadOnlyList<TWord>> GetWordsAsync(IReadOnlyList<int> ids, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TWord>>(Words.Where(w => ids.Contains(w.ID)).ToList());

            public Task<TWord?> GetWordAsync(int id, CancellationToken ct = default) =>
                Task.FromResult(Words.FirstOrDefault(w => w.ID == id));

            public Task<TWord?> GetWordByKanaAsync(string kana, CancellationToken ct = default) =>
                Task.FromResult(Words.FirstOrDefault(w => w.Kana == kana));

            public Task<byte[]?> GetMediaAsync(int wordId, VocabularyMedia media, int slot, CancellationToken ct = default) =>
                Task.FromResult<byte[]?>(null);

            public Task AddWordAsync(TWord word, CancellationToken ct = default)
            {
                Words.Add(word);
                return Task.CompletedTask;
            }

            public Task UpdateWordAsync(TWord word, CancellationToken ct = default)
            {
                Updated.Add(word);
                return Task.CompletedTask;
            }

            private IEnumerable<TWord> OfSubject(int subjectId) =>
                Words.Where(w => w.SubjectID1 == subjectId || w.SubjectID2 == subjectId || w.SubjectID3 == subjectId);
        }

        private static FakeRepository Seed(int count = 25)
        {
            var repo = new FakeRepository();
            for (var i = 1; i <= count; i++)
                repo.Words.Add(new TWord { ID = i, Kana = $"かな{i}", SubjectID1 = 1, Subject1 = "Animais", Word1 = $"bicho{i},animal{i}" });
            repo.Words.Add(new TWord { ID = 100, Kana = "りんご", SubjectID1 = 2, Subject1 = "Comida", Word1 = "maçã" });
            return repo;
        }

        private static List<VocabularyItem> AllItems(VocabularySession session) => session.Pages.SelectMany(p => p).ToList();

        /// <summary>Como a controller: gera a sessão do assunto 1 e aplica a variação de páginas.</summary>
        private static async Task<VocabularySession> Vary(FakeRepository repo, int userId, EJLPT level, bool? multipleChoice)
        {
            var service = repo.Service();
            var session = await service.GenerateAsync(userId, EJLPT.N5, 1, false, false, false, new Random(1));
            return await service.ApplyVariationAsync(session!, userId, level, 1, false, multipleChoice, new Random(1));
        }

        [Fact]
        public async Task Generate_pages_by_ten_with_all_words_of_the_subject()
        {
            var service = Seed().Service();

            var session = await service.GenerateAsync(1, EJLPT.N5, 1, false, false, false, new Random(1));

            Assert.NotNull(session);
            Assert.Equal("Animais", session.Subject);
            Assert.Equal(new[] { 10, 10, 5 }, session.Pages.Select(p => p.Count));
            Assert.Equal(Enumerable.Range(1, 25), AllItems(session).Select(i => i.WordId).OrderBy(id => id));
            Assert.All(AllItems(session), i => Assert.Equal($"かな{i.WordId}", i.Prompt));
        }

        [Fact]
        public async Task Generate_to_japanese_prompts_with_a_translation()
        {
            var service = Seed(3).Service();
            var session = await service.GenerateAsync(1, EJLPT.N5, 1, true, false, false, new Random(1));

            Assert.All(AllItems(session!), i => Assert.Contains(i.Prompt, new[] { $"bicho{i.WordId}", $"animal{i.WordId}" }));
        }

        [Fact]
        public async Task Unknown_subject_returns_null()
        {
            var service = Seed().Service();
            Assert.Null(await service.GenerateAsync(1, EJLPT.N5, 999, false, false, false));
        }

        [Fact]
        public async Task Check_marks_right_and_wrong_and_feeds_the_mistakes_mode()
        {
            var repo = Seed(3);
            var service = repo.Service();

            var answers = new[]
            {
                new VocabularyAnswer(1, "かな1", "animal1"), // certo (segunda tradução)
                new VocabularyAnswer(2, "かな2", "errado"),
                new VocabularyAnswer(3, "かな3", ""),        // vazio conta como erro
            };
            var results = await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", false, false, answers);

            Assert.Equal(new[] { false, true, true }, results.Select(r => r.Wrong));
            Assert.Equal(new[] { "bicho2", "animal2" }, results[1].Expected);
            Assert.Empty(results[0].Expected);

            Assert.Equal(10, repo.Monitors.Get(MonitorTables.Vocabulary(false, false), 7, 2).Counter);
            Assert.Equal(0, repo.Monitors.Get(MonitorTables.Vocabulary(false, false), 7, 1).Counter);
            Assert.Equal(1, repo.Monitors.Get(MonitorTables.Vocabulary(false, false), 7, 1).SuccessCounter);

            var mistakes = await service.GenerateAsync(7, EJLPT.N5, 1, false, false, true);
            Assert.Equal(new[] { 2, 3 }, AllItems(mistakes!).Select(i => i.WordId).OrderBy(id => id));
        }

        [Fact]
        public async Task Check_to_japanese_compares_with_kana_exactly()
        {
            var service = Seed(1).Service();
            var answers = new[] { new VocabularyAnswer(1, "bicho1", "かな1"), new VocabularyAnswer(1, "bicho1", "かな1 ") };
            var results = await service.CheckAnswersAsync(1, EJLPT.N5, "Animais", true, false, answers);

            Assert.False(results[0].Wrong);
            Assert.True(results[1].Wrong); // comparação exata, como no original
            Assert.Equal(new[] { "かな1" }, results[1].Expected);
        }

        [Fact]
        public async Task Use_kanji_prompts_and_checks_the_kanji_form_of_the_subject()
        {
            var repo = new FakeRepository();
            repo.Words.Add(new TWord { ID = 1, Kana = "いぬ", SubjectID1 = 1, Subject1 = "Animais", Word1 = "cachorro", KanjiWord1 = "犬" });
            repo.Words.Add(new TWord { ID = 2, Kana = "ねこ", SubjectID1 = 1, Subject1 = "Animais", Word1 = "gato" }); // sem kanji
            var service = repo.Service();

            var session = await service.GenerateAsync(1, EJLPT.N5, 1, false, true, false, new Random(1));
            var items = AllItems(session!).OrderBy(i => i.WordId).ToList();
            Assert.Equal(new[] { "犬", "ねこ" }, items.Select(i => i.Prompt));
            Assert.Equal(new[] { "いぬ", null }, items.Select(i => i.Reading)); // furigana só no kanji

            var answers = new[]
            {
                new VocabularyAnswer(1, "cachorro", "犬"),
                new VocabularyAnswer(1, "cachorro", "いぬ"),
                new VocabularyAnswer(2, "gato", "ねこ"),
            };
            var results = await service.CheckAnswersAsync(1, EJLPT.N5, "Animais", true, true, answers);
            Assert.Equal(new[] { false, true, false }, results.Select(r => r.Wrong));
            Assert.Equal(new[] { "犬" }, results[1].Expected);
        }

        [Fact]
        public async Task Study_words_are_written_at_the_student_level()
        {
            var repo = new FakeRepository();
            repo.Words.Add(new TWord { ID = 1, Kana = "しんぶんし", SubjectID1 = 1, Subject1 = "Animais", Word1 = "papel de jornal", KanjiWord1 = "新聞紙" });
            repo.Writing.Write = (written, kana) => "新聞し";
            var service = repo.Service();

            var session = await service.GenerateAsync(1, EJLPT.N4, 1, false, true, false, new Random(1));
            Assert.Equal("新聞し", Assert.Single(AllItems(session!)).Prompt);
            Assert.Equal(EJLPT.N4, repo.Writing.Level);

            var results = await service.CheckAnswersAsync(1, EJLPT.N4, "Animais", true, true, new[] { new VocabularyAnswer(1, "papel de jornal", "新聞紙") });
            Assert.Equal(new[] { "新聞し" }, Assert.Single(results).Expected);
        }

        [Theory]
        [InlineData("impossivel", false)]
        [InlineData("Impossível", false)]
        [InlineData(" IMPOSSIVEL ", false)]
        [InlineData("possível", true)]
        [InlineData("ser bom", false)] // tradução depois da vírgula, com espaço
        public void Japanese_to_portuguese_ignores_accents_case_and_padding(string answer, bool wrong)
        {
            var word = new TWord { ID = 1, Kana = "むり", Subject1 = "Animais", Word1 = "impossível, ser bom" };
            Assert.Equal(!wrong, VocabularyService.Check(word, "Animais", false, false, answer));
        }

        [Fact]
        public void Japanese_normalization_does_not_apply_to_kana()
        {
            var word = new TWord { ID = 1, Kana = "かぎ", Subject1 = "Animais", Word1 = "chave" };
            Assert.False(VocabularyService.Check(word, "Animais", true, false, "かき"));
        }

        [Fact]
        public void Kanji_answer_follows_the_written_form()
        {
            var word = new TWord { ID = 1, Kana = "しんぶんし", Subject1 = "escritório", Word1 = "papel de jornal", KanjiWord1 = "新聞紙" };
            word.WriteKanji((written, kana) => "新聞し");

            Assert.Equal("新聞し", word.KanjiWord1);
            Assert.True(VocabularyService.Check(word, "escritório", true, true, "新聞し"));
            Assert.False(VocabularyService.Check(word, "escritório", true, true, "新聞紙"));
        }

        [Fact]
        public void A_kanji_form_written_only_in_kana_is_dropped()
        {
            var word = new TWord { ID = 1, Kana = "あめがふる", Subject1 = "tempo", Word1 = "chover", KanjiWord1 = "雨が降る" };
            word.WriteKanji((written, kana) => kana);

            Assert.Null(word.KanjiWord1);
            Assert.True(VocabularyService.Check(word, "tempo", true, true, "あめがふる"));
            Assert.Empty(TranscriptionService.BuildSession("tempo", new[] { word }, false, new Random(1)).Pages);
        }

        [Theory]
        [InlineData("", "r", 1, "w", false)]
        [InlineData("k", "", 1, "w", false)]
        [InlineData("k", "r", 0, "w", false)]
        [InlineData("k", "r", 1, "", false)]
        [InlineData("k", "r", 1, "w", true)]
        public void Validate_word_required_fields(string kana, string romaji, int subject, string word, bool ok)
        {
            var result = VocabularyService.ValidateWord(new TWord { Kana = kana, Romaji = romaji, SubjectID1 = subject, Word1 = word });
            Assert.Equal(ok, result.OK);
        }

        [Fact]
        public void Validate_word_optional_slot_requires_subject_and_translation_when_used()
        {
            var word = new TWord { Kana = "k", Romaji = "r", SubjectID1 = 1, Word1 = "w", KanjiWord2 = "字" };
            Assert.False(VocabularyService.ValidateWord(word).OK);

            word.SubjectID2 = 2;
            word.Word2 = "letra";
            Assert.True(VocabularyService.ValidateWord(word).OK);
        }

        [Fact]
        public async Task Save_word_validates_then_adds_or_updates()
        {
            var repo = Seed(1);
            var service = repo.Service();

            Assert.False((await service.SaveWordAsync(new TWord { Kana = "k" })).OK);
            Assert.Equal(2, repo.Words.Count);

            Assert.True((await service.SaveWordAsync(new TWord { Kana = "k", Romaji = "r", SubjectID1 = 1, Word1 = "w" })).OK);
            Assert.Equal(3, repo.Words.Count);

            var existing = new TWord { ID = 1, Kana = "k", Romaji = "r", SubjectID1 = 1, Word1 = "w" };
            Assert.True((await service.SaveWordAsync(existing)).OK);
            Assert.Same(existing, Assert.Single(repo.Updated));
            Assert.Equal(3, repo.Words.Count);
        }

        [Fact]
        public async Task Missing_word_is_wrong_and_not_monitored()
        {
            var repo = Seed(1);
            var result = Assert.Single(await repo.Service().CheckAnswersAsync(7, EJLPT.N5, "Animais", false, false, new[] { new VocabularyAnswer(50, "?", "bicho1") }));

            Assert.True(result.Wrong);
            Assert.Empty(result.Expected);
            Assert.Equal(0, repo.Monitors.Count);
        }

        [Fact]
        public void Subject_in_the_third_slot_uses_its_own_kanji_and_translations()
        {
            var word = new TWord { Kana = "けもの", Subject1 = "Comida", Word1 = "carne", Subject3 = "Animais", Word3 = "fera,bicho", KanjiWord3 = "獣" };

            Assert.True(VocabularyService.Check(word, "Animais", false, false, "bicho"));
            Assert.False(VocabularyService.Check(word, "Animais", false, false, "carne"));
            Assert.True(VocabularyService.Check(word, "Animais", true, true, "獣"));
            Assert.False(VocabularyService.Check(word, "Outro", false, false, "carne")); // assunto sem possibilidade
        }

        [Fact]
        public void Translated_word_check_is_exact_and_ignores_empty_options()
        {
            var word = new TWord { Kana = "いぬ", Subject2 = "Animais", Word2 = "cão,,cachorro" };

            Assert.True(word.CheckTranslatedWord("Animais", "cachorro", false));
            Assert.False(word.CheckTranslatedWord("Animais", "Cachorro", false));
            Assert.False(word.CheckTranslatedWord("Animais", "", false));
            Assert.True(word.CheckTranslatedWord("Animais", "いぬ", true));
        }

        [Fact]
        public async Task Without_a_choice_the_student_not_apt_gets_multiple_choice()
        {
            var session = await Vary(Seed(), 1, EJLPT.None, null);

            Assert.False(session.Apt);
            Assert.True(session.MultipleChoice);
            Assert.All(AllItems(session), i =>
            {
                Assert.Equal(4, i.Options!.Count);
                Assert.Contains($"bicho{i.WordId}", i.Options);
            });
        }

        [Fact]
        public async Task Without_a_choice_the_apt_student_types()
        {
            var session = await Vary(Seed(), 1, EJLPT.N5, null);

            Assert.True(session.Apt);
            Assert.False(session.MultipleChoice);
            Assert.All(AllItems(session), i => Assert.Null(i.Options));
        }

        [Fact]
        public async Task The_variation_keeps_the_generated_pages()
        {
            var service = Seed().Service();
            var generated = await service.GenerateAsync(1, EJLPT.N5, 1, false, false, false, new Random(1));
            var varied = await service.ApplyVariationAsync(generated!, 1, EJLPT.None, 1, false, null, new Random(1));

            Assert.Equal(generated!.Pages.Select(p => p.Count), varied.Pages.Select(p => p.Count));
            Assert.Equal(AllItems(generated).Select(i => i.Prompt), AllItems(varied).Select(i => i.Prompt));
            Assert.Equal(generated.Subject, varied.Subject);
        }

        [Theory]
        [InlineData(EJLPT.None, false)] // não apto pode digitar
        [InlineData(EJLPT.N5, true)]    // apto pode pedir múltipla escolha
        public async Task The_student_choice_is_never_blocked(EJLPT level, bool multipleChoice)
        {
            var session = await Vary(Seed(), 1, level, multipleChoice);
            Assert.Equal(multipleChoice, session.MultipleChoice);
        }

        [Fact]
        public async Task More_fails_than_hits_in_the_subject_recommends_multiple_choice()
        {
            var repo = Seed(3);
            await repo.Service().CheckAnswersAsync(7, EJLPT.N5, "Animais", false, false, new[] { new VocabularyAnswer(1, "かな1", "errado") });

            var session = await Vary(repo, 7, EJLPT.N5, null);
            Assert.False(session.Apt);
            Assert.True(session.MultipleChoice);
        }

        [Theory]
        [InlineData(true, false)]
        [InlineData(false, true)]
        public async Task A_mistake_stays_in_its_modality(bool toJapanese, bool useKanji)
        {
            var repo = Seed(3);
            var service = repo.Service();
            await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", false, false, new[] { new VocabularyAnswer(1, "かな1", "errado") });

            Assert.Single(AllItems((await service.GenerateAsync(7, EJLPT.N5, 1, false, false, true))!));
            Assert.Empty(AllItems((await service.GenerateAsync(7, EJLPT.N5, 1, toJapanese, useKanji, true))!));
            var other = await service.GenerateAsync(7, EJLPT.N5, 1, toJapanese, useKanji, false, new Random(1));
            Assert.True((await service.ApplyVariationAsync(other!, 7, EJLPT.N5, 1, useKanji, null, new Random(1))).Apt);
        }

        [Theory]
        [InlineData(false, "cachorro", "gato")]
        [InlineData(true, "犬", "ねこ")]
        public async Task A_kanji_hit_also_counts_for_kana_but_never_the_other_way(bool toJapanese, string dogInKanji, string catInKana)
        {
            var repo = new FakeRepository();
            repo.Words.Add(new TWord { ID = 1, Kana = "いぬ", SubjectID1 = 1, Subject1 = "Animais", Word1 = "cachorro", KanjiWord1 = "犬" });
            repo.Words.Add(new TWord { ID = 2, Kana = "ねこ", SubjectID1 = 1, Subject1 = "Animais", Word1 = "gato", KanjiWord1 = "猫" });
            var service = repo.Service();
            var kana = MonitorTables.Vocabulary(toJapanese, false);
            var kanji = MonitorTables.Vocabulary(toJapanese, true);

            // Erro pendente em kana: o acerto em kanji desconta como um acerto em kana.
            await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", toJapanese, false, new[] { new VocabularyAnswer(1, "", "errado") });
            await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", toJapanese, true, new[] { new VocabularyAnswer(1, "", dogInKanji) });
            Assert.Equal(FragmentVariation.ResetCounter - 1, repo.Monitors.Get(kana, 7, 1).Counter);

            // O erro em kanji não chega ao kana, e o acerto em kana não chega ao kanji.
            await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", toJapanese, true, new[] { new VocabularyAnswer(2, "", "errado") });
            Assert.Null(repo.Monitors.Find(kana, 7, 2));
            await service.CheckAnswersAsync(8, EJLPT.N5, "Animais", toJapanese, false, new[] { new VocabularyAnswer(2, "", catInKana) });
            Assert.Equal(1, repo.Monitors.Get(kana, 8, 2).SuccessCounter);
            Assert.Null(repo.Monitors.Find(kanji, 8, 2));
        }

        [Fact]
        public async Task Kanji_review_has_the_words_known_in_kana_but_not_in_kanji()
        {
            var repo = new FakeRepository();
            var kanas = new[] { "いぬ", "ねこ", "うま", "とり", "さかな", "くま", "しか" };
            var kanjis = new[] { "犬", null, "馬", "鳥", "魚", "熊", "鹿" };
            for (var i = 0; i < kanas.Length; i++)
                repo.Words.Add(new TWord { ID = i + 1, Kana = kanas[i], SubjectID1 = 1, Subject1 = "Animais", Word1 = $"bicho{i + 1}", KanjiWord1 = kanjis[i] });
            // 鹿 está acima do nível do aluno: escrito só em kana, não tem o que revisar em kanji.
            repo.Writing.Write = (written, kana) => written == "鹿" ? kana : written;
            var service = repo.Service();

            // Acertou em kana: 犬, ねこ (sem kanji), 鳥 (mas errou depois), 熊 e 鹿. Em kanji: acertou 馬 e errou 熊.
            await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", false, false, new[] { 1, 2, 4, 6, 7 }.Select(id => new VocabularyAnswer(id, "", $"bicho{id}")).ToList());
            await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", false, false, new[] { new VocabularyAnswer(4, "", "errado") });
            await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", false, true, new[] { new VocabularyAnswer(3, "", "bicho3") });
            await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", false, true, new[] { new VocabularyAnswer(6, "", "errado") });

            Assert.Equal(2, await service.CountKanjiReviewAsync(7, EJLPT.N5, 1, false));
            Assert.Equal(0, await service.CountKanjiReviewAsync(7, EJLPT.N5, 1, true));
            var session = await service.GenerateKanjiReviewAsync(7, EJLPT.N5, 1, false, new Random(1));
            Assert.Equal(new[] { "犬", "熊" }, AllItems(session!).OrderBy(i => i.WordId).Select(i => i.Prompt));
        }

        [Fact]
        public void Each_direction_and_script_is_its_own_modality()
        {
            Assert.Null(MonitorTables.Kanji.Mode);
            // A migração copia as linhas antigas para VocabularyModes: tem de ser todas as que o serviço grava.
            var written = new[] { MonitorTables.Vocabulary(true, false), MonitorTables.Vocabulary(true, true), MonitorTables.Vocabulary(false, false), MonitorTables.Vocabulary(false, true) };
            Assert.Equal(MonitorTables.VocabularyModes, written.Select(t => t.Mode));
        }

        [Fact]
        public async Task The_difficult_word_is_an_option_in_the_other_questions()
        {
            var repo = Seed();
            await repo.Service().CheckAnswersAsync(7, EJLPT.N5, "Animais", false, false, new[] { new VocabularyAnswer(5, "かな5", "errado") });

            var session = await Vary(repo, 7, EJLPT.N5, true);
            Assert.All(AllItems(session).Where(i => i.WordId != 5), i => Assert.Contains("bicho5", i.Options!));
        }

        [Theory]
        [InlineData(false, "bicho2", "かな2")]         // japonês → português: a tradução de outra palavra
        [InlineData(true, "かな2", "bicho2, animal2")] // português → japonês: o kana de outra palavra
        [InlineData(false, "errado", null)]           // não é resposta de nenhuma palavra
        public async Task A_wrong_answer_from_another_word_gets_its_meaning(bool toJapanese, string answer, string? meaning)
        {
            var service = Seed(3).Service();
            var results = await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", toJapanese, false, new[] { new VocabularyAnswer(1, "?", answer) });

            var result = Assert.Single(await service.ExplainMistakesAsync(EJLPT.N5, "Animais", toJapanese, false, results));
            Assert.True(result.Wrong);
            Assert.Equal(meaning, result.Meaning);
        }

        [Fact]
        public async Task A_right_answer_has_no_meaning()
        {
            var service = Seed(3).Service();
            var results = await service.CheckAnswersAsync(7, EJLPT.N5, "Animais", false, false, new[] { new VocabularyAnswer(1, "かな1", "bicho1") });

            Assert.Null(Assert.Single(await service.ExplainMistakesAsync(EJLPT.N5, "Animais", false, false, results)).Meaning);
        }

        /// <summary>Responde as palavras 1 a 3 do assunto em japonês → português; as de <paramref name="wrong"/>, errado.</summary>
        private static Task AnswerAll(VocabularyService service, bool useKanji, params int[] wrong) =>
            service.CheckAnswersAsync(7, EJLPT.N5, "Animais", false, useKanji,
                Enumerable.Range(1, 3).Select(i => new VocabularyAnswer(i, "?", wrong.Contains(i) ? "errado" : $"bicho{i}")).ToList());

        [Fact]
        public async Task Mastery_is_of_one_modality_of_the_subject()
        {
            var service = Seed(3).Service();
            await AnswerAll(service, false);

            Assert.True((await service.GetMasteryAsync(7, 1, false, false))!.Mastered);
            Assert.Equal(3, (await service.GetMasteryAsync(7, 1, false, true))!.Unseen);
            Assert.Equal(3, (await service.GetMasteryAsync(7, 1, true, false))!.Unseen);
            Assert.Equal(3, (await service.GetMasteryAsync(8, 1, false, false))!.Unseen);
            Assert.Null(await service.GetMasteryAsync(7, 999, false, false));
        }

        [Fact]
        public async Task A_mistake_holds_the_mastery_until_ten_right_answers()
        {
            var service = Seed(3).Service();
            await AnswerAll(service, false, 2);
            for (var i = 0; i < 9; i++)
                await AnswerAll(service, false);
            Assert.Equal(1, (await service.GetMasteryAsync(7, 1, false, false))!.Pending);

            await AnswerAll(service, false);
            Assert.True((await service.GetMasteryAsync(7, 1, false, false))!.Mastered);
        }

        [Fact]
        public async Task Mastering_in_kanji_also_masters_the_kana_but_a_kana_mistake_stays_there()
        {
            var service = Seed(3).Service();
            await AnswerAll(service, true);
            Assert.True((await service.GetMasteryAsync(7, 1, false, true))!.Mastered);
            Assert.True((await service.GetMasteryAsync(7, 1, false, false))!.Mastered);

            await AnswerAll(service, false, 2);
            Assert.True((await service.GetMasteryAsync(7, 1, false, true))!.Mastered);
            Assert.Equal(1, (await service.GetMasteryAsync(7, 1, false, false))!.Pending);
        }

        [Fact]
        public async Task An_unknown_subject_keeps_the_results()
        {
            var results = new[] { new VocabularyResult(1, "?", "bicho2", true, new string[0]) };
            Assert.Same(results, await Seed(3).Service().ExplainMistakesAsync(EJLPT.N5, "Nada", false, false, results));
        }
    }
}
