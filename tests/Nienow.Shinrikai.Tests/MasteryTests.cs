using System.Linq;
using Nienow.Helper;
using Nienow.Shinrikai.Core;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    public sealed class MasteryTests
    {
        /// <summary>Os contadores são dos itens 1, 2...: item sem contador é item sem registro.</summary>
        [Theory]
        [InlineData(new int[0], new int[0], 0, 0, false)]
        [InlineData(new[] { 1, 2 }, new[] { 0 }, 1, 0, false)]
        [InlineData(new[] { 1, 2 }, new[] { 0, 10 }, 0, 1, false)]
        [InlineData(new[] { 1, 2 }, new[] { 0, 0 }, 0, 0, true)]
        public void Needs_every_item_answered_and_none_pending(int[] itemIds, int[] counters, int unseen, int pending, bool mastered)
        {
            var monitors = counters.Select((c, i) => new Monitor { VcbID = i + 1, Counter = c }).ToDictionary(m => m.VcbID);
            var mastery = Mastery.Of(itemIds, monitors);
            Assert.Equal((unseen, pending, mastered), (mastery.Unseen, mastery.Pending, mastery.Mastered));
        }
    }
}
