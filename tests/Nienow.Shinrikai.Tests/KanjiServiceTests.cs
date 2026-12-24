using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Kanji;
using Nienow.Shinrikai.Monitoring;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    public sealed class KanjiServiceTests
    {
        /// <summary>Kanjis em memória; os erros do aluno vêm do <see cref="FakeMonitors"/>.</summary>
        private sealed class FakeKanjis(FakeMonitors monitors) : IKanjiRepository
        {
            private readonly FakeMonitors _monitors = monitors;

            public List<TKanji> Items { get; } = new List<TKanji>
            {
                new TKanji { ID = 1, KanjiLetter = "日", Kana = "にち,ひ,か", Romaji = "nichi,hi,ka", Info = "sol", JLPT = "N5" },
                new TKanji { ID = 2, KanjiLetter = "銀", Kana = "ぎん", Romaji = "gin", Info = "prata", JLPT = "N4" },
                new TKanji { ID = 3, KanjiLetter = "雨", Kana = "あめ", Romaji = "ame", Info = "chuva", JLPT = null },
            };

            public List<VocabularyForm> Forms { get; } = new List<VocabularyForm> { new VocabularyForm(1, "ひ", "日") };

            public Task<IReadOnlyList<TKanji>> GetKanjisAsync(IReadOnlyList<string?>? levels, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TKanji>>(OfLevels(levels).ToList());

            public Task<IReadOnlyList<TKanji>> GetMistakesAsync(int userId, IReadOnlyList<string?>? levels, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TKanji>>(OfLevels(levels).Where(k => (_monitors.Find(MonitorTables.Kanji, userId, k.ID)?.Counter ?? 0) > 0).ToList());

            public Task<IReadOnlyList<TKanji>> GetByIdsAsync(IReadOnlyList<int> ids, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TKanji>>(Items.Where(k => ids.Contains(k.ID)).ToList());

            public Task<TKanji?> GetByLetterAsync(string letter, CancellationToken ct = default) =>
                Task.FromResult(Items.FirstOrDefault(k => k.KanjiLetter == letter));

            public Task<byte[]?> GetImageAsync(int id, CancellationToken ct = default) => Task.FromResult<byte[]?>(null);

            public Task<IReadOnlyList<VocabularyForm>> GetVocabularyFormsAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<VocabularyForm>>(Forms);

            public Task AddAsync(TKanji kanji, CancellationToken ct = default)
            {
                Items.Add(kanji);
                return Task.CompletedTask;
            }

            public Task UpdateAsync(TKanji kanji, CancellationToken ct = default)
            {
                Items[Items.FindIndex(k => k.ID == kanji.ID)] = kanji;
                return Task.CompletedTask;
            }

            private IEnumerable<TKanji> OfLevels(IReadOnlyList<string?>? levels) =>
                levels == null ? Items : Items.Where(k => levels.Contains(k.JLPT));
        }

        private readonly FakeMonitors _monitors = new FakeMonitors();
        private readonly FakeKanjis _repository;
        private readonly KanjiService _service;

        public KanjiServiceTests()
        {
            _repository = new FakeKanjis(_monitors);
            _service = new KanjiService(_repository, _monitors, new FixedClock());
        }

        private static KanjiAnswer Answer(int id, params string[] answers) => new KanjiAnswer(id, "?", answers);

        private static TKanji New(string? letter = "水", string? kana = "みず", string? romaji = "mizu", string? info = "água", int id = 0) =>
            new TKanji { ID = id, KanjiLetter = letter, Kana = kana, Romaji = romaji, Info = info, JLPT = "N5" };

        [Fact]
        public async Task Generate_uses_only_the_level_kanjis_and_the_required_readings()
        {
            var n5 = await _service.GenerateAsync(7, "n5", false, new Random(1));
            Assert.Equal("N5", n5.Level);
            var item = Assert.Single(n5.Pages.SelectMany(p => p));
            Assert.Equal("日", item.Kanji);
            Assert.Equal(1, item.Inputs); // só ひ é usada no vocabulário; sem as exigências seriam 3

            var n4 = await _service.GenerateAsync(7, "N4", false, new Random(1));
            Assert.Equal(2, Assert.Single(n4.Pages.SelectMany(p => p)).KanjiId);

            var n1 = await _service.GenerateAsync(7, "N1", false, new Random(1));
            Assert.Equal(3, Assert.Single(n1.Pages.SelectMany(p => p)).KanjiId);
        }

        [Fact]
        public async Task Generate_mistakes_only_brings_kanjis_with_a_pending_error()
        {
            await _service.CheckAnswersAsync(7, new[] { Answer(2, "x") });

            var session = await _service.GenerateAsync(7, "N4", true, new Random(1));
            Assert.True(session.Mistakes);
            Assert.Equal(2, Assert.Single(session.Pages.SelectMany(p => p)).KanjiId);
            Assert.Empty((await _service.GenerateAsync(8, "N4", true)).Pages.SelectMany(p => p));
        }

        [Fact]
        public async Task Check_answers_feeds_the_kanji_monitor()
        {
            var results = await _service.CheckAnswersAsync(7, new[] { Answer(1, "ひ"), Answer(2, "x") });

            Assert.False(results[0].Wrong);
            Assert.True(results[1].Wrong);

            var right = _monitors.Get(MonitorTables.Kanji, 7, 1);
            Assert.Equal(1, right.SuccessCounter);
            Assert.Equal(FixedClock.Now, right.LastHittedTime);

            var wrong = _monitors.Get(MonitorTables.Kanji, 7, 2);
            Assert.Equal(10, wrong.Counter);
            Assert.Equal(1, wrong.FailCounter);
        }

        [Fact]
        public async Task Missing_kanji_is_all_wrong_and_not_monitored()
        {
            var result = Assert.Single(await _service.CheckAnswersAsync(7, new[] { Answer(50, "a", "b") }));

            Assert.True(result.Wrong);
            Assert.Equal(new[] { true, true }, result.WrongInputs);
            Assert.Empty(result.Expected);
            Assert.Equal(0, _monitors.Count);
        }

        [Fact]
        public async Task Valid_level_puts_the_required_readings_first_in_the_expected_answer()
        {
            var withLevel = Assert.Single(await _service.CheckAnswersAsync(7, new[] { Answer(1, "x") }, "n5"));
            Assert.Equal(new[] { "ひ", "にち", "か" }, withLevel.Expected);
            Assert.Equal(new[] { "ひ" }, withLevel.Required);

            var withoutLevel = Assert.Single(await _service.CheckAnswersAsync(7, new[] { Answer(1, "x") }, "N9"));
            Assert.Equal(new[] { "にち", "ひ", "か" }, withoutLevel.Expected);
            Assert.Empty(withoutLevel.Required);
        }

        [Fact]
        public async Task Reading_report_trims_the_letter_and_is_null_for_unknown_kanji()
        {
            Assert.Equal("日", (await _service.GetReadingReportAsync(" 日 "))!.Kanji);
            Assert.Null(await _service.GetReadingReportAsync("水"));
        }

        [Fact]
        public async Task Mastery_is_of_the_kanjis_of_one_level()
        {
            _repository.Items.Add(new TKanji { ID = 4, KanjiLetter = "", JLPT = "N5" }); // a sessão também ignora
            await _service.CheckAnswersAsync(7, new[] { Answer(1, "ひ"), Answer(3, "x") });

            Assert.True((await _service.GetMasteryAsync(7, "n5"))!.Mastered);
            Assert.Equal(1, (await _service.GetMasteryAsync(7, "N4"))!.Unseen);
            Assert.Equal(1, (await _service.GetMasteryAsync(7, "N1"))!.Pending);
            Assert.False((await _service.GetMasteryAsync(8, "N5"))!.Mastered);
            Assert.Null(await _service.GetMasteryAsync(7, "N6"));
        }

        public static IEnumerable<object?[]> InvalidKanjis()
        {
            yield return new object?[] { New(letter: "日本") };
            yield return new object?[] { New(letter: null) };
            yield return new object?[] { New(kana: "") };
            yield return new object?[] { New(romaji: null) };
            yield return new object?[] { New(info: "") };
        }

        [Theory]
        [MemberData(nameof(InvalidKanjis))]
        public async Task Save_requires_one_kanji_kana_romaji_and_info(TKanji kanji)
        {
            Assert.False((await _service.SaveAsync(kanji)).OK);
            Assert.Equal(3, _repository.Items.Count);
        }

        [Fact]
        public async Task Save_new_adds_and_rejects_an_already_registered_letter()
        {
            Assert.True((await _service.SaveAsync(New())).OK);
            Assert.Equal("水", _repository.Items.Last().KanjiLetter);

            Assert.False((await _service.SaveAsync(New(letter: "日"))).OK);
            Assert.Equal(4, _repository.Items.Count);
        }

        [Fact]
        public async Task Update_must_keep_the_letter_of_the_same_kanji()
        {
            Assert.True((await _service.SaveAsync(New(letter: "日", kana: "ひ", id: 1))).OK);
            Assert.Equal("ひ", _repository.Items[0].Kana);

            // A letra pertence a outro kanji, ou não está cadastrada.
            Assert.False((await _service.SaveAsync(New(letter: "日", id: 2))).OK);
            Assert.False((await _service.SaveAsync(New(letter: "水", id: 2))).OK);
            Assert.Equal("ぎん", _repository.Items[1].Kana);
        }
    }
}
