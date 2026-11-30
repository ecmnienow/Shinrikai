using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Grammar;
using Nienow.Shinrikai.Monitoring;
using Xunit;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Tests
{
    public sealed class GrammarServiceTests
    {
        /// <summary>Conteúdos em memória; inclusão e alteração gravam como o repositório (requisitos formatados).</summary>
        private sealed class FakeGrammars : IGrammarRepository
        {
            public List<TGrammar> Items { get; } = new List<TGrammar>();
            public HashSet<int> WithExercises { get; } = new HashSet<int>();
            public List<KeyValuePair<int, ExerciseLevel>> Exercises { get; } = new List<KeyValuePair<int, ExerciseLevel>>();

            public Task<IReadOnlyList<TGrammar>> ListAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TGrammar>>(Items);

            public Task<IReadOnlyList<GrammarSummary>> ListByLevelAsync(EJLPT? level, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<GrammarSummary>>(Items.Select(g => new GrammarSummary(g.Index, g.Title)).ToList());

            public Task<TGrammar?> GetAsync(int id, CancellationToken ct = default) =>
                Task.FromResult(Items.FirstOrDefault(g => g.Index == id));

            public Task<IReadOnlySet<int>> GetGrammarsWithExercisesAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlySet<int>>(WithExercises);

            public Task<ILookup<int, ExerciseLevel>> ListExercisesAsync(CancellationToken ct = default) =>
                Task.FromResult(Exercises.ToLookup(e => e.Key, e => e.Value));

            public Task AddAsync(string title, string? level, string body, int[] requisites, CancellationToken ct = default)
            {
                Items.Add(G(Items.Count + 1, JlptLevel.Parse(level), title, body, requisites));
                return Task.CompletedTask;
            }

            public Task UpdateAsync(int id, string title, string? level, string body, int[] requisites, CancellationToken ct = default)
            {
                Items[Items.FindIndex(g => g.Index == id)] = G(id, JlptLevel.Parse(level), title, body, requisites);
                return Task.CompletedTask;
            }
        }

        private static TGrammar G(int id, EJLPT level, string? title = null, string body = "corpo", params int[] requisites) =>
            new TGrammar
            {
                Index = id,
                Title = title ?? $"G{id}",
                Level = level,
                Body = body,
                Requisites = requisites,
                RawRequisites = GrammarRepository.FormatRequisites(requisites),
            };

        private static FakeGrammars Seed()
        {
            var repo = new FakeGrammars();
            repo.Items.Add(G(1, EJLPT.N5));
            repo.Items.Add(G(2, EJLPT.N4, requisites: new[] { 1 }));
            repo.Items.Add(G(3, EJLPT.N4, requisites: new[] { 1, 99 }));
            repo.Items.Add(G(4, EJLPT.N3));
            return repo;
        }

        private static GrammarService Service(FakeGrammars repo, FakeKnowledge? knowledge = null, FakeMonitors? monitors = null) =>
            new GrammarService(repo, knowledge ?? new FakeKnowledge(), monitors ?? new FakeMonitors(), new FixedClock());

        [Fact]
        public async Task Map_uses_the_knowledge_and_exercise_monitors_of_the_user()
        {
            var repo = Seed();
            repo.WithExercises.Add(1);
            repo.Exercises.Add(new KeyValuePair<int, ExerciseLevel>(1, new ExerciseLevel(10, EJLPT.N5)));
            var knowledge = new FakeKnowledge();
            var monitors = new FakeMonitors();
            var service = Service(repo, knowledge, monitors);

            await service.DeclareKnowledgeAsync(7, 1);
            await monitors.SaveAsync(MonitorTables.Exercise, new Monitor { UsrID = 7, VcbID = 10, SuccessCounter = 1 });

            var studied = await service.GetMapAsync(7, EJLPT.N5);
            Assert.Equal(EStudyStatus.Mastered, studied[0].Items[0].Status);
            Assert.True(studied[0].Items[0].HasExercises);
            Assert.Equal(new[] { 2, 3 }, studied[1].Items.Select(i => i.Id));
            Assert.Equal(EStudyStatus.New, studied[1].Items[0].Status);

            // Outro aluno: nada declarado, nada respondido.
            var fresh = await service.GetMapAsync(8, EJLPT.N5);
            Assert.Equal(EStudyStatus.New, fresh[0].Items[0].Status);
            Assert.Equal(EStudyStatus.Locked, fresh[1].Items[0].Status);
        }

        [Fact]
        public async Task Requisites_of_missing_grammar_is_null()
        {
            Assert.Null(await Service(Seed()).GetRequisitesAsync(50, EJLPT.N5));
        }

        [Fact]
        public async Task Requisites_above_the_next_level_only_say_it_is_not_available()
        {
            var requisites = await Service(Seed()).GetRequisitesAsync(4, EJLPT.N5);

            Assert.True(requisites!.LevelTooHigh);
            Assert.Empty(requisites.Requisites);
        }

        [Fact]
        public async Task Requisites_list_the_titles_and_skip_deleted_grammars()
        {
            var requisites = await Service(Seed()).GetRequisitesAsync(3, EJLPT.N5);

            Assert.False(requisites!.LevelTooHigh);
            Assert.Equal(new[] { "G1" }, requisites.Requisites);
        }

        [Theory]
        [InlineData(null, "b", false)]
        [InlineData("  ", "b", false)]
        [InlineData("t", null, false)]
        [InlineData("t", " ", false)]
        [InlineData("t", "b", true)]
        public async Task Save_requires_title_and_body(string? title, string? body, bool ok)
        {
            var repo = Seed();
            var response = await Service(repo).SaveAsync(new GrammarForm { Title = title, Body = body });

            Assert.Equal(ok, response.OK);
            Assert.Equal(ok ? 5 : 4, repo.Items.Count);
        }

        [Fact]
        public async Task Save_new_trims_title_normalizes_level_and_cleans_requisites()
        {
            var repo = Seed();
            var form = new GrammarForm { Title = " Partícula は ", Level = "n5", Body = "b", Requisites = new[] { 0, -1, 2, 2, 3 } };

            Assert.True((await Service(repo).SaveAsync(form)).OK);

            var saved = repo.Items.Last();
            Assert.Equal("Partícula は", saved.Title);
            Assert.Equal(EJLPT.N5, saved.Level);
            Assert.Equal(new[] { 2, 3 }, saved.Requisites);
        }

        [Fact]
        public async Task Save_without_requisites_or_level_is_accepted()
        {
            var repo = Seed();
            Assert.True((await Service(repo).SaveAsync(new GrammarForm { Title = "t", Level = "none", Body = "b" })).OK);
            Assert.Equal(EJLPT.None, repo.Items.Last().Level);
            Assert.Empty(repo.Items.Last().Requisites);
        }

        [Fact]
        public async Task Update_drops_the_grammar_itself_from_its_requisites()
        {
            var repo = Seed();
            var response = await Service(repo).SaveAsync(new GrammarForm { Id = 2, Title = "novo", Level = "N4", Body = "b", Requisites = new[] { 1, 2 } });

            Assert.True(response.OK);
            Assert.Equal("novo", repo.Items[1].Title);
            Assert.Equal(new[] { 1 }, repo.Items[1].Requisites);
        }

        [Fact]
        public async Task Update_of_missing_grammar_fails()
        {
            var response = await Service(Seed()).SaveAsync(new GrammarForm { Id = 50, Title = "t", Body = "b" });
            Assert.False(response.OK);
        }

        [Fact]
        public async Task Declaring_knowledge_stamps_the_clock_only_in_the_grammar_table()
        {
            var knowledge = new FakeKnowledge();
            await Service(Seed(), knowledge).DeclareKnowledgeAsync(7, 2);

            Assert.Equal(FixedClock.Now, knowledge.Access(KnowledgeTables.Grammar, 7, 2));
            Assert.Empty(await knowledge.GetDeclaredAsync(KnowledgeTables.Text, 7));
        }
    }
}
