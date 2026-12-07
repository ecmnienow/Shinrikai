using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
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

            public Task EnsureTableAsync(CancellationToken ct = default) => Task.CompletedTask;
        }

        [Fact]
        public async Task Every_modality_has_a_creature_and_defaults_to_the_dragon()
        {
            var repository = new FakeBattles();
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
        public async Task Rejects_unknown_modality_and_malformed_creature(string modality, string? creature)
        {
            var repository = new FakeBattles();
            Assert.False((await new BattleService(repository).SaveAsync(modality, creature)).OK);
            Assert.Empty(repository.Saved);
        }
    }
}
