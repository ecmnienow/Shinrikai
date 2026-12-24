using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Options;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Battle;
using Nienow.Shinrikai.Core;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    [Collection(DatabaseFactAttribute.Collection)]
    public sealed class BattleServiceTests
    {
        private sealed class FakeBattles : IBattleRepository
        {
            public List<TBattle> Saved { get; } = new List<TBattle>();

            public Task<IReadOnlyList<TBattle>> ListAsync(CancellationToken ct = default) => Task.FromResult<IReadOnlyList<TBattle>>(Saved);

            public Task SaveAsync(TBattle battle, CancellationToken ct = default)
            {
                Saved.RemoveAll(b => b.Modality == battle.Modality);
                Saved.Add(battle);
                return Task.CompletedTask;
            }

            private readonly Dictionary<string, TCreature> _creatures = new Dictionary<string, TCreature>();

            public Task<IReadOnlyList<TCreature>> ListCreaturesAsync(CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TCreature>>(_creatures.Values.OrderBy(c => c.Order ?? int.MaxValue).ToList());

            public Task SaveForTeachersAsync(string creature, bool enabled, CancellationToken ct = default)
            {
                _creatures[creature] = new TCreature(creature, enabled, _creatures.GetValueOrDefault(creature)?.Order);
                return Task.CompletedTask;
            }

            public Task SaveOrderAsync(IReadOnlyList<string> creatures, CancellationToken ct = default)
            {
                for (var i = 0; i < creatures.Count; i++)
                    _creatures[creatures[i]] = new TCreature(creatures[i], _creatures.GetValueOrDefault(creatures[i])?.ForTeachers ?? false, i);
                return Task.CompletedTask;
            }

            private readonly List<KeyValuePair<int, TVictory>> _victories = new List<KeyValuePair<int, TVictory>>();

            public Task<IReadOnlyList<TVictory>> ListVictoriesAsync(int userId, CancellationToken ct = default) =>
                Task.FromResult<IReadOnlyList<TVictory>>(_victories
                    .Where(v => v.Key == userId)
                    .GroupBy(v => v.Value.Creature)
                    .Select(g => new TVictory(g.Key, g.Count(), g.Min(v => v.Value.First)))
                    .OrderByDescending(v => v.First)
                    .ToList());

            public Task AddVictoryAsync(int userId, string creature, CancellationToken ct = default)
            {
                _victories.Add(KeyValuePair.Create(userId, new TVictory(creature, 1, DateTime.Now)));
                return Task.CompletedTask;
            }

            public Task EnsureTablesAsync(CancellationToken ct = default) => Task.CompletedTask;
        }

        private static readonly Mastery Mastered = new Mastery(0, 0, true);

        private readonly IShinrikaiDb _db = new ShinrikaiDB(Options.Create(new ShinrikaiDbOptions { ShinrikaiDB = DatabaseFactAttribute.ConnectionString ?? "" }));

        [Fact]
        public async Task Every_modality_has_a_creature_and_defaults_to_the_dragon()
        {
            var repository = new FakeBattles();
            await repository.SaveForTeachersAsync("nue", true);
            var service = new BattleService(repository);
            Assert.True((await service.SaveAsync("kanji", "nue")).OK);

            var battles = await service.ListAsync();
            Assert.Equal(BattleService.Modalities, battles.Select(b => b.Modality));
            Assert.Equal(new[] { "dragon", "nue" }, battles.Select(b => b.Creature));
        }

        [Theory]
        [InlineData("grammar", "nue")]
        [InlineData("kanji", null)]
        [InlineData("kanji", "oni")]
        public async Task Rejects_unknown_modality_and_not_enabled_creature(string modality, string? creature)
        {
            var repository = new FakeBattles();
            await repository.SaveForTeachersAsync("nue", true);
            Assert.False((await new BattleService(repository).SaveAsync(modality, creature)).OK);
            Assert.Empty(repository.Saved);
        }

        [Fact]
        public async Task The_admin_enables_creatures_and_orders_them()
        {
            var service = new BattleService(new FakeBattles());
            Assert.True((await service.SaveForTeachersAsync("nue", true)).OK);
            Assert.True((await service.SaveOrderAsync(new[] { "oni", "nue" })).OK);

            var creatures = await service.ListCreaturesAsync();
            Assert.Equal(new[] { "oni", "nue" }, creatures.Select(c => c.Id));
            Assert.Equal(new[] { false, true }, creatures.Select(c => c.ForTeachers));
        }

        [Theory]
        [InlineData]
        [InlineData("nue", "nue")]
        public async Task Rejects_an_empty_or_repeated_order(params string[] creatures) =>
            Assert.False((await new BattleService(new FakeBattles()).SaveOrderAsync(creatures)).OK);

        [Fact]
        public Task Victories_are_counted_by_creature() => CheckVictories(new FakeBattles(), 1, 2);

        [Theory]
        [InlineData(1, 0)]
        [InlineData(0, 1)]
        public async Task A_victory_without_mastery_is_not_saved(int unseen, int pending)
        {
            var service = new BattleService(new FakeBattles());
            Assert.True((await service.AddVictoryAsync(1, "dragon", new Mastery(unseen, pending, false))).OK);
            Assert.Empty(await service.ListVictoriesAsync(1));
        }

        [Theory]
        [InlineData("")]
        [InlineData("oni")]
        public async Task Rejects_a_victory_over_a_creature_that_is_not_in_battle(string creature)
        {
            var service = new BattleService(new FakeBattles());
            Assert.False((await service.AddVictoryAsync(1, creature, Mastered)).OK);
            Assert.Empty(await service.ListVictoriesAsync(1));
        }

        /// <summary>O mesmo no SQL de verdade, com a tabela criada pela migração, que pode rodar de novo sem perder nada.</summary>
        [DatabaseFact]
        public async Task The_repository_creates_the_table_and_saves_victories()
        {
            var repository = new BattleRepository(_db);
            await repository.EnsureTablesAsync();
            await _db.ExecuteAsync("DROP TABLE VICTORIES");
            await repository.EnsureTablesAsync();
            var user = Random.Shared.Next(1_000_000, int.MaxValue - 1);
            await CheckVictories(repository, user, user + 1);

            Assert.InRange((await repository.ListVictoriesAsync(user))[0].First, DateTime.UtcNow.AddMinutes(-5), DateTime.UtcNow.AddMinutes(5));
            await _db.ExecuteAsync("INSERT INTO VICTORIES VALUES (@USR, 'nue', TIMESTAMP '2020-01-02 22:30 America/Sao_Paulo')", default, ("@USR", user));
            await repository.EnsureTablesAsync();
            var victories = await repository.ListVictoriesAsync(user);
            Assert.Equal(new[] { "dragon", "nue" }, victories.Select(v => v.Creature));
            Assert.Equal((3, new DateTime(2020, 1, 3, 1, 30, 0), DateTimeKind.Utc), (victories[1].Count, victories[1].First, victories[1].First.Kind));
        }

        private static async Task CheckVictories(IBattleRepository repository, int user, int other)
        {
            await repository.SaveAsync(new TBattle("kanji", "nue"));
            var service = new BattleService(repository);
            foreach (var creature in new[] { "nue", "dragon", "nue" })
                Assert.True((await service.AddVictoryAsync(user, creature, Mastered)).OK);
            Assert.True((await service.AddVictoryAsync(other, "nue", Mastered)).OK);

            var victories = await service.ListVictoriesAsync(user);
            Assert.Equal(new[] { ("dragon", 1), ("nue", 2) }, victories.OrderBy(v => v.Creature).Select(v => (v.Creature, v.Count)));
            Assert.Equal(1, Assert.Single(await service.ListVictoriesAsync(other)).Count);
        }

        /// <summary>O SQL num Firebird de verdade: a migração da TEACHER_CREATURES, a liberação e a ordem.</summary>
        [DatabaseFact]
        public async Task The_repository_migrates_the_old_table_and_saves_creatures()
        {
            var repository = new BattleRepository(_db);
            await repository.EnsureTablesAsync();
            await _db.ExecuteAsync("DROP TABLE CREATURES");
            await _db.ExecuteAsync("CREATE TABLE TEACHER_CREATURES (TCR_CREATURE VARCHAR(30) NOT NULL)");
            await _db.ExecuteAsync("INSERT INTO TEACHER_CREATURES VALUES ('nue')");
            await repository.EnsureTablesAsync();
            await repository.EnsureTablesAsync();
            var migrated = Assert.Single(await repository.ListCreaturesAsync());
            Assert.Equal(("nue", true, null), (migrated.Id, migrated.ForTeachers, migrated.Order));

            await repository.SaveForTeachersAsync("kasha", true);
            await repository.SaveOrderAsync(new[] { "oni", "nue" });
            await repository.SaveOrderAsync(new[] { "nue", "oni" });
            await repository.SaveForTeachersAsync("nue", false);

            var creatures = await repository.ListCreaturesAsync();
            Assert.Equal(new[] { "nue", "oni", "kasha" }, creatures.Select(c => c.Id));
            Assert.Equal(new[] { false, false, true }, creatures.Select(c => c.ForTeachers));
            Assert.Equal(new int?[] { 0, 1, null }, creatures.Select(c => c.Order));
        }
    }
}
