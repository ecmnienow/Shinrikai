using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json.Serialization;
using Nienow.Shinrikai.Core.Adaptive;

namespace Nienow.Shinrikai.Kanji
{
    /// <summary>Port de TKanji.cs.</summary>
    public class TKanji
    {
        public int ID { get; set; }
        public string? KanjiLetter { get; set; }
        /// <summary>Leituras em kana separadas por vírgula.</summary>
        public string? Kana { get; set; }
        public string? Romaji { get; set; }
        public string? Info { get; set; }
        /// <summary>Nível JLPT ("N5"…"N1") ou null.</summary>
        public string? JLPT { get; set; }
        public bool HasImage { get; set; }

        [JsonIgnore] public byte[]? Image { get; set; }

        public string[] KanaReadingForms => (Kana ?? string.Empty).Split(',');

        /// <summary>
        /// TKanji.CheckReading, copiado 1:1: cada posição certa soma 1, 2 ou 4. Respostas vazias ou
        /// repetidas entre si não contam.
        /// </summary>
        public int CheckReading(params string?[] readingForms)
        {
            var values = new[] { 1, 2, 4 };
            var result = 0;

            for (var i = 0; i < readingForms.Length && i < values.Length; i++)
            {
                var text = readingForms[i];
                if (string.IsNullOrEmpty(text))
                    continue;
                if (readingForms.Count(t => t == text) > 1)
                    continue;
                if (KanaReadingForms.Contains(text))
                    result += values[i];
            }

            return result;
        }
    }

    /// <summary>Kanji a ser lido: o aluno escreve até 3 leituras (GKanjiAnswer).</summary>
    public sealed class KanjiItem(int kanjiId, string kanji, int inputs)
    {
        public int KanjiId { get; } = kanjiId;
        public string Kanji { get; } = kanji;
        public int Inputs { get; } = inputs;
    }

    public sealed class KanjiSession(string level, bool mistakes, IReadOnlyList<IReadOnlyList<KanjiItem>> pages)
    {
        public string Level { get; } = level;
        public bool Mistakes { get; } = mistakes;
        public IReadOnlyList<IReadOnlyList<KanjiItem>> Pages { get; } = pages;
    }

    public sealed class KanjiAnswer(int kanjiId, string kanji, IReadOnlyList<string?> answers)
    {
        public int KanjiId { get; } = kanjiId;
        public string Kanji { get; } = kanji;
        public IReadOnlyList<string?> Answers { get; } = answers;
    }

    /// <summary>Resultado por kanji; <see cref="WrongInputs"/> marca cada campo errado.</summary>
    public sealed class KanjiResult(int kanjiId, string kanji, IReadOnlyList<string?> answers, IReadOnlyList<bool> wrongInputs, bool wrong, string[] expected, string[] required)
    {
        public int KanjiId { get; } = kanjiId;
        public string Kanji { get; } = kanji;
        public IReadOnlyList<string?> Answers { get; } = answers;
        public IReadOnlyList<bool> WrongInputs { get; } = wrongInputs;
        public bool Wrong { get; } = wrong;
        public string[] Expected { get; } = expected;
        public string[] Required { get; } = required;
    }

    public static class KanjiLevels
    {
        public static readonly string[] All = { "N5", "N4", "N3", "N2", "N1" };

        /// <summary>
        /// KanjiManager.StartLoadingKanjis: níveis cumulativos (N4 = N5 + N4 …). N1 = todos os kanjis,
        /// inclusive sem nível (null = sem filtro).
        /// </summary>
        public static IReadOnlyList<string>? Cumulative(string level)
        {
            var index = Array.IndexOf(All, JlptLevel.Normalize(level));
            if (index < 0)
                throw new ArgumentException($"Nível inválido: {level}", nameof(level));
            if (index == All.Length - 1)
                return null;
            return All.Take(index + 1).ToArray();
        }

        /// <summary>Posição do nível em <see cref="All"/>, ou -1.</summary>
        public static int IndexOf(string? level) => Array.IndexOf(All, JlptLevel.Normalize(level));
    }
}
