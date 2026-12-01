using System;
using System.Collections.Generic;
using System.Linq;
using Nienow.Helper;

namespace Nienow.Shinrikai.Core.Adaptive
{
    /// <summary>
    /// Variação de páginas: para o aluno ainda não apto no assunto, a variante recomendada é a de múltipla
    /// escolha; para o apto, a digitação. O aluno pode escolher a outra.
    /// </summary>
    public static class PageVariation
    {
        public const int OptionCount = 4;

        /// <summary>
        /// Apto quando não tem mais erros que acertos no assunto. Sem JLPT, precisa ainda ter acertado
        /// ao menos uma página de palavras, para não ser liberado só por nunca ter errado.
        /// </summary>
        public static bool IsApt(EJLPT userLevel, IReadOnlyCollection<Monitor> monitors)
        {
            var hits = monitors.Sum(m => m.SuccessCounter);
            if (monitors.Sum(m => m.FailCounter) > hits)
                return false;
            if (userLevel == EJLPT.None)
                return hits >= Paging.PageSize;

            return true;
        }

        /// <summary>A resposta certa e até três alternativas que não são respostas válidas, embaralhadas.</summary>
        public static List<string> Options(IReadOnlyCollection<string> right, IEnumerable<string> candidates, Random rng)
        {
            var wrong = candidates.Where(c => !right.Contains(c)).Distinct().ToList();
            wrong.ShuffleList(rng);

            var options = wrong.Take(OptionCount - 1).ToList();
            options.Add(right.First());
            options.ShuffleList(rng);
            return options;
        }
    }
}
