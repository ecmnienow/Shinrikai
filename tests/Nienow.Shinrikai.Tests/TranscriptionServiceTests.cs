using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.Vocabulary;
using Nienow.Shinrikai.Vocabulary.Model;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    public sealed class TranscriptionServiceTests
    {
        /// <summary>Vocabulário em memória; os erros do aluno vêm do <see cref="FakeMonitors"/>.</summary>
        private sealed class FakeTranscriptions(FakeMonitors monitors) : ITranscriptionRepository
        {
            private readonly FakeMonitors _monitors = monitors;

            public List<Subject> Subjects { get; } = new List<Subject> { new Subject(1, "Animais"), new Subject(2, "Comida") };
            public List<TWord> Words { get; } = new List<TWord>();
            public string? SearchedTerm { get; private set; }

            public Task<IReadOnlyList<Subject>> GetSubjectsAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<Subject>>(Subjects);

            public Task<IReadOnlyList<TWord>> GetVocabularyBySubjectAsync(int subjectId, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TWord>>(Words.Where(w => w.SubjectID1 == subjectId).ToList());

            public Task<IReadOnlyList<TWord>> GetMistakesAsync(int userId, int subjectId, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TWord>>(Words
                    .Where(w => w.SubjectID1 == subjectId && (_monitors.Find(MonitorTables.Transcription, userId, w.ID)?.Counter ?? 0) > 0)
                    .ToList());

            public Task<IReadOnlyList<TWord>> GetWordsAsync(IReadOnlyList<int> ids, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TWord>>(Words.Where(w => ids.Contains(w.ID)).ToList());

            public Task<IReadOnlyList<TWord>> SearchKanjiWordAsync(string term, CancellationToken ct = default)
            {
                SearchedTerm = term;
                return Task.FromResult<IReadOnlyList<TWord>>(Words.Where(w => w.ContainsKanjiWord(term)).ToList());
            }
        }

        private readonly FakeMonitors _monitors = new FakeMonitors();
        private readonly FakeKanjiWritingService _writing = new FakeKanjiWritingService();
        private readonly FakeTranscriptions _repository;
        private readonly TranscriptionService _service;

        public TranscriptionServiceTests()
        {
            _repository = new FakeTranscriptions(_monitors);
            for (var i = 1; i <= 12; i++)
                _repository.Words.Add(new TWord { ID = i, Kana = $"ねこ{i}", KanjiWord1 = $"猫{i}", SubjectID1 = 1, Subject1 = "Animais" });
            _repository.Words.Add(new TWord { ID = 100, Kana = "りんご", KanjiWord1 = "林檎", SubjectID1 = 2, Subject1 = "Comida" });
            _service = new TranscriptionService(_repository, _monitors, _writing, new FixedClock());
        }

        private static VocabularyAnswer Answer(int id, string? answer) => new VocabularyAnswer(id, "?", answer);

        [Fact]
        public async Task Unknown_subject_returns_null()
        {
            Assert.Null(await _service.GenerateAsync(7, EJLPT.N5, 50, false));
        }

        [Fact]
        public async Task Generate_pages_all_words_of_the_subject()
        {
            var session = await _service.GenerateAsync(7, EJLPT.N5, 1, false, new Random(1));

            Assert.Equal("Animais", session!.Subject);
            Assert.False(session.Mistakes);
            Assert.Equal(new[] { 10, 2 }, session.Pages.Select(p => p.Count));
        }

        [Fact]
        public async Task A_word_written_only_in_kana_at_the_student_level_leaves_the_list()
        {
            _writing.Write = (written, kana) => written == "猫1" ? kana : written;

            var session = await _service.GenerateAsync(7, EJLPT.None, 1, false, new Random(1));

            Assert.Equal(EJLPT.None, _writing.Level);
            Assert.Equal(Enumerable.Range(2, 11), session!.Pages.SelectMany(p => p).Select(i => i.WordId).OrderBy(id => id));
        }

        [Fact]
        public async Task Mistakes_mode_brings_only_words_answered_wrong()
        {
            await _service.CheckAnswersAsync(7, new[] { Answer(3, "x"), Answer(4, "ねこ4") });

            var session = await _service.GenerateAsync(7, EJLPT.N5, 1, true);
            Assert.True(session!.Mistakes);
            Assert.Equal(3, Assert.Single(session.Pages.SelectMany(p => p)).WordId);
        }

        [Fact]
        public async Task Check_feeds_the_transcription_monitor_and_shows_the_kana()
        {
            var results = await _service.CheckAnswersAsync(7, new[] { Answer(1, "ねこ1"), Answer(2, "ねこ"), Answer(5, " ") });

            Assert.False(results[0].Wrong);
            Assert.Empty(results[0].Expected);
            Assert.True(results[1].Wrong);
            Assert.Equal(new[] { "ねこ2" }, results[1].Expected);
            Assert.True(results[2].Wrong);

            var right = _monitors.Get(MonitorTables.Transcription, 7, 1);
            Assert.Equal(1, right.SuccessCounter);
            Assert.Equal(FixedClock.Now, right.LastHittedTime);
            Assert.Equal(10, _monitors.Get(MonitorTables.Transcription, 7, 2).Counter);
            Assert.Null(_monitors.Find(MonitorTables.Vocabulary(false, false), 7, 1));
        }

        [Fact]
        public async Task Missing_word_is_wrong_and_not_monitored()
        {
            var result = Assert.Single(await _service.CheckAnswersAsync(7, new[] { Answer(50, "ねこ") }));

            Assert.True(result.Wrong);
            Assert.Empty(result.Expected);
            Assert.Equal(0, _monitors.Count);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("  ")]
        public async Task Blank_search_does_not_query(string? term)
        {
            Assert.Empty(await _service.SearchKanjiWordAsync(term!));
            Assert.Null(_repository.SearchedTerm);
        }

        [Fact]
        public async Task Search_trims_the_term_and_takes_at_most_ten()
        {
            var words = await _service.SearchKanjiWordAsync(" 猫 ");

            Assert.Equal("猫", _repository.SearchedTerm);
            Assert.Equal(TranscriptionService.SearchLimit, words.Count);
        }
    }
}
