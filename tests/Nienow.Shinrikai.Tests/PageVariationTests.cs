using System;
using System.Linq;
using Nienow.Helper;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    public class PageVariationTests
    {
        private static Monitor M(int fails, int successes) => new Monitor { FailCounter = fails, SuccessCounter = successes };

        [Theory]
        [InlineData(EJLPT.N5, 0, 0, true)]   // com JLPT e sem histórico: apto
        [InlineData(EJLPT.N5, 3, 2, false)]  // mais erros que acertos
        [InlineData(EJLPT.None, 0, 0, false)] // sem JLPT precisa acertar uma página
        [InlineData(EJLPT.None, 2, 9, false)]
        [InlineData(EJLPT.None, 2, 10, true)]
        public void Apt_depends_on_level_and_performance(EJLPT level, int fails, int successes, bool expected) =>
            Assert.Equal(expected, PageVariation.IsApt(level, new[] { M(fails, successes) }));

        [Fact]
        public void Options_have_the_right_answer_and_three_wrong_ones()
        {
            var options = PageVariation.Options(new[] { "gato", "felino" }, new[] { "gato", "cão", "peixe", "ave", "rato", "cão" }, new string[0], new Random(1));

            Assert.Equal(PageVariation.OptionCount, options.Count);
            Assert.Contains("gato", options);
            Assert.DoesNotContain("felino", options);
            Assert.Equal(options.Count, options.Distinct().Count());
        }

        [Fact]
        public void Small_subjects_give_fewer_options() =>
            Assert.Equal(2, PageVariation.Options(new[] { "gato" }, new[] { "gato", "cão" }, new string[0], new Random(1)).Count);

        [Theory]
        [InlineData(1)]
        [InlineData(2)]
        [InlineData(3)]
        [InlineData(4)]
        [InlineData(5)]
        public void Exactly_one_option_comes_from_the_difficult_words(int seed)
        {
            var difficult = new[] { "cão", "peixe", "ave", "gato" };
            var options = PageVariation.Options(new[] { "gato" }, new[] { "gato", "cão", "peixe", "ave", "rato", "lobo", "urso" }, difficult, new Random(seed));

            Assert.Equal(PageVariation.OptionCount, options.Count);
            Assert.Contains("gato", options);
            Assert.Single(options, o => o != "gato" && difficult.Contains(o));
        }

        [Fact]
        public void Only_difficult_words_left_still_fill_the_options()
        {
            var options = PageVariation.Options(new[] { "gato" }, new[] { "gato", "cão", "peixe", "ave" }, new[] { "cão", "peixe", "ave" }, new Random(1));
            Assert.Equal(PageVariation.OptionCount, options.Count);
        }

        [Theory]
        [InlineData(1, 0, 5, true)]  // erro pendente
        [InlineData(0, 3, 2, true)]  // mais erros que acertos
        [InlineData(0, 2, 2, false)]
        [InlineData(0, 0, 0, false)]
        public void Difficult_words_have_pending_or_prevailing_mistakes(int counter, int fails, int successes, bool expected) =>
            Assert.Equal(expected, PageVariation.IsDifficult(new Monitor { Counter = counter, FailCounter = fails, SuccessCounter = successes }));
    }
}
