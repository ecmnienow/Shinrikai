using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Options;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Battle;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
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

            public Task EnsureTablesAsync(CancellationToken ct = default) => Task.CompletedTask;
        }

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
        [InlineData("kanji", "")]
        [InlineData("kanji", "nue; DROP")]
        [InlineData("kanji", "oni")]
        public async Task Rejects_unknown_modality_and_malformed_or_not_enabled_creature(string modality, string? creature)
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
            Assert.False((await service.SaveForTeachersAsync("oni; DROP", true)).OK);
            Assert.True((await service.SaveOrderAsync(new[] { "oni", "nue" })).OK);

            var creatures = await service.ListCreaturesAsync();
            Assert.Equal(new[] { "oni", "nue" }, creatures.Select(c => c.Id));
            Assert.Equal(new[] { false, true }, creatures.Select(c => c.ForTeachers));
        }

        [Theory]
        [InlineData]
        [InlineData("nue", "nue")]
        [InlineData("nue", "oni; DROP")]
        [InlineData("nue", null)]
        public async Task Rejects_an_empty_repeated_or_malformed_order(params string?[] creatures) =>
            Assert.False((await new BattleService(new FakeBattles()).SaveOrderAsync(creatures!)).OK);

        /// <summary>O SQL num Firebird de verdade: a migração da TEACHER_CREATURES, a liberação e a ordem.</summary>
        [DatabaseFact]
        public async Task The_repository_migrates_the_old_table_and_saves_creatures()
        {
            var db = new ShinrikaiDB(Options.Create(new ShinrikaiDbOptions { ShinrikaiDB = DatabaseFactAttribute.ConnectionString ?? "" }));
            var repository = new BattleRepository(db);
            await repository.EnsureTablesAsync();
            await db.ExecuteAsync("DROP TABLE CREATURES");
            await db.ExecuteAsync("CREATE TABLE TEACHER_CREATURES (TCR_CREATURE VARCHAR(30) NOT NULL)");
            await db.ExecuteAsync("INSERT INTO TEACHER_CREATURES VALUES ('nue')");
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
