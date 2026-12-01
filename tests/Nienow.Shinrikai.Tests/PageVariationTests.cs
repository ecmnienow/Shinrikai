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
            var options = PageVariation.Options(new[] { "gato", "felino" }, new[] { "gato", "cão", "peixe", "ave", "rato", "cão" }, new Random(1));

            Assert.Equal(PageVariation.OptionCount, options.Count);
            Assert.Contains("gato", options);
            Assert.DoesNotContain("felino", options);
            Assert.Equal(options.Count, options.Distinct().Count());
        }

        [Fact]
        public void Small_subjects_give_fewer_options() =>
            Assert.Equal(2, PageVariation.Options(new[] { "gato" }, new[] { "gato", "cão" }, new Random(1)).Count);
    }
}
