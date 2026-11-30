using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.Text;
using Xunit;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Tests
{
    public sealed class TextServiceTests
    {
        /// <summary>Textos em memória; cada leitura devolve uma cópia, como o banco.</summary>
        private sealed class FakeTexts : ITextRepository
        {
            public List<TText> Items { get; } = new List<TText>();
            public HashSet<int> WithExercises { get; } = new HashSet<int>();
            public List<KeyValuePair<int, ExerciseLevel>> Exercises { get; } = new List<KeyValuePair<int, ExerciseLevel>>();

            public Task<IReadOnlyList<TText>> ListAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TText>>(Items);

            public Task<TText?> GetAsync(int id, CancellationToken ct = default)
            {
                var text = Items.FirstOrDefault(t => t.Index == id);
                return Task.FromResult(text == null ? null : T(text.Index, text.Level, text.Body, text.Title));
            }

            public Task<IReadOnlySet<int>> GetTextsWithExercisesAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlySet<int>>(WithExercises);

            public Task<ILookup<int, ExerciseLevel>> ListExercisesAsync(CancellationToken ct = default) =>
                Task.FromResult(Exercises.ToLookup(e => e.Key, e => e.Value));

            public Task AddAsync(string title, string? level, string body, CancellationToken ct = default)
            {
                Items.Add(T(Items.Count + 1, JlptLevel.Parse(level), body, title));
                return Task.CompletedTask;
            }

            public Task UpdateAsync(int id, string title, string? level, string body, CancellationToken ct = default)
            {
                Items[Items.FindIndex(t => t.Index == id)] = T(id, JlptLevel.Parse(level), body, title);
                return Task.CompletedTask;
            }
        }

        private static TText T(int id, EJLPT level, string body = "corpo", string? title = null) =>
            new TText { Index = id, Title = title ?? $"T{id}", Level = level, Body = body };

        private static FakeTexts Seed()
        {
            var repo = new FakeTexts();
            repo.Items.Add(T(1, EJLPT.N5, "日本語「にほんご」"));
            repo.Items.Add(T(2, EJLPT.None));
            return repo;
        }

        private static TextService Service(FakeTexts repo, FakeKnowledge? knowledge = null, FakeMonitors? monitors = null) =>
            new TextService(repo, knowledge ?? new FakeKnowledge(), monitors ?? new FakeMonitors(), new FixedClock());

        [Fact]
        public async Task List_uses_the_knowledge_and_exercise_monitors_of_the_user()
        {
            var repo = Seed();
            repo.WithExercises.Add(1);
            repo.Exercises.Add(new KeyValuePair<int, ExerciseLevel>(1, new ExerciseLevel(30, EJLPT.N5)));
            var knowledge = new FakeKnowledge();
            var monitors = new FakeMonitors();
            var service = Service(repo, knowledge, monitors);

            await service.DeclareKnowledgeAsync(7, 2);
            await monitors.SaveAsync(MonitorTables.Exercise, new Monitor { UsrID = 7, VcbID = 30, FailCounter = 1 });

            var items = Assert.Single(await service.ListAsync(7, EJLPT.N5)).Items;
            Assert.Equal(EStudyStatus.Review, items.Single(i => i.Id == 1).Status);
            Assert.Equal(EStudyStatus.Studied, items.Single(i => i.Id == 2).Status);
            Assert.True(items.Single(i => i.Id == 1).HasExercises);

            var other = Assert.Single(await service.ListAsync(8, EJLPT.N5)).Items;
            Assert.All(other, i => Assert.Equal(EStudyStatus.New, i.Status));
        }

        [Fact]
        public async Task Editing_converts_the_furigana_notation_without_hiding_it()
        {
            var service = Service(Seed());

            var text = await service.GetForEditingAsync(1);
            Assert.Equal("<ruby><rb>日本語</rb><rt>にほんご</rt></ruby>", text!.Body);
            Assert.Null(await service.GetForEditingAsync(50));
            Assert.Null(await service.GetForReadingAsync(50, 7));
        }

        [Theory]
        [InlineData(null, "b", false)]
        [InlineData(" ", "b", false)]
        [InlineData("t", null, false)]
        [InlineData("t", "  ", false)]
        [InlineData("t", "b", true)]
        public async Task Save_requires_title_and_body(string? title, string? body, bool ok)
        {
            var repo = Seed();
            var response = await Service(repo).SaveAsync(new TextForm { Title = title, Body = body });

            Assert.Equal(ok, response.OK);
            Assert.Equal(ok ? 3 : 2, repo.Items.Count);
        }

        [Fact]
        public async Task Save_new_trims_title_normalizes_level_and_removes_empty_ruby()
        {
            var repo = Seed();
            var form = new TextForm { Title = " Conto ", Level = " n4 ", Body = "a<ruby></ruby>b<ruby><rt></rt></ruby>" };

            Assert.True((await Service(repo).SaveAsync(form)).OK);

            var saved = repo.Items.Last();
            Assert.Equal("Conto", saved.Title);
            Assert.Equal(EJLPT.N4, saved.Level);
            Assert.Equal("ab", saved.Body);
        }

        [Fact]
        public async Task Update_replaces_the_text()
        {
            var repo = Seed();
            var response = await Service(repo).SaveAsync(new TextForm { Id = 2, Title = "novo", Level = "N3", Body = "x<ruby><rb></rb></ruby>" });

            Assert.True(response.OK);
            Assert.Equal("novo", repo.Items[1].Title);
            Assert.Equal(EJLPT.N3, repo.Items[1].Level);
            Assert.Equal("x", repo.Items[1].Body);
        }

        [Fact]
        public async Task Update_of_missing_text_fails()
        {
            var repo = Seed();
            Assert.False((await Service(repo).SaveAsync(new TextForm { Id = 50, Title = "t", Body = "b" })).OK);
            Assert.Equal(2, repo.Items.Count);
        }

        [Fact]
        public async Task Declaring_knowledge_stamps_the_clock_only_in_the_text_table()
        {
            var knowledge = new FakeKnowledge();
            await Service(Seed(), knowledge).DeclareKnowledgeAsync(7, 1);

            Assert.Equal(FixedClock.Now, knowledge.Access(KnowledgeTables.Text, 7, 1));
            Assert.Empty(await knowledge.GetDeclaredAsync(KnowledgeTables.Grammar, 7));
        }
    }
}
