using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace Nienow.Shinrikai.Core.Adaptive
{
    /// <summary>Técnica 4.3 — stretchtext (leitura de textos com furigana adaptativa).</summary>
    public static class Stretchtext
    {
        // Notação manual 漢字「かんじ」 (TextManager.GetText).
        private static readonly Regex FuriganaNotation = new Regex(
            @"([一-龠]{1,}「[ぁ-ゔァ-ヴー々〆〤]{1,}[」]{1})",
            RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.Multiline | RegexOptions.Compiled);

        // Palavra ligada ao vocabulário (TextController.GetText).
        private static readonly Regex StretchSpan = new Regex(
            "<span class=\"stretchText\" data-id=\"([0-9]{0,})\">.*?<rt\\s{0,}>.*?<\\/rt>.*?<\\/span>",
            RegexOptions.Compiled);

        /// <summary>Converte 漢字「かんじ」 em &lt;ruby&gt; (textos antigos; o editor atual já grava &lt;ruby&gt;).</summary>
        public static string ConvertFuriganaNotation(string body)
        {
            foreach (Match match in FuriganaNotation.Matches(body))
            {
                var value = match.Groups[1].Value;
                var open = value.IndexOf('「');
                var kanji = value.Substring(0, open);
                var reading = value.Substring(open + 1, value.Length - open - 2);
                body = body.Replace(value, $"<ruby><rb>{kanji}</rb><rt>{reading}</rt></ruby>");
            }
            return body;
        }

        /// <summary>Esconde o &lt;rt&gt; de cada palavra para a qual <paramref name="hideFurigana"/> retornar true.</summary>
        public static string ApplyKnowledge(string body, Func<int, bool> hideFurigana)
        {
            foreach (Match match in StretchSpan.Matches(body))
            {
                var id = match.Groups[1].Value;
                if (id.Length == 0)
                    continue;
                if (!hideFurigana(int.Parse(id)))
                    continue;

                var span = match.Groups[0].Value;
                body = body.Replace(span, span.Replace("<rt>", "<rt style=\"display: none;\">"));
            }
            return body;
        }

        /// <summary>IDs de palavra referenciados no corpo.</summary>
        public static IReadOnlyList<int> ReferencedWordIds(string body)
        {
            var ids = new List<int>();
            foreach (Match match in StretchSpan.Matches(body))
            {
                var id = match.Groups[1].Value;
                if (id.Length > 0 && !ids.Contains(int.Parse(id)))
                    ids.Add(int.Parse(id));
            }
            return ids;
        }

        /// <summary>
        /// Critério do original: esconde se o aluno conhece a palavra (contador 0) ou nunca clicou nela
        /// (sem registro). Só mostra com contador diferente de 0.
        /// </summary>
        public static bool ShouldHideFurigana(int? monitorCounter) => monitorCounter == null || monitorCounter == 0;
    }
}
