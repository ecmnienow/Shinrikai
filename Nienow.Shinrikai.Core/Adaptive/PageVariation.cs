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

        /// <summary>Palavra com erro pendente (o contador da variação de fragmento) ou com mais erros que acertos.</summary>
        public static bool IsDifficult(Monitor monitor)
        {
            if (monitor.Counter > 0)
                return true;

            return monitor.FailCounter > monitor.SuccessCounter;
        }

        /// <summary>
        /// A resposta certa e até três alternativas que não são respostas válidas, embaralhadas. Uma alternativa vem
        /// das palavras difíceis do aluno (<paramref name="difficult"/>), para expô-las de novo; as demais são
        /// sorteadas preferindo as outras, para a questão não ficar só com palavras que ele ainda não domina.
        /// </summary>
        public static List<string> Options(IReadOnlyCollection<string> right, IEnumerable<string> candidates, IReadOnlyCollection<string> difficult, Random rng)
        {
            var wrong = candidates.Where(c => !right.Contains(c)).Distinct().ToList();
            wrong.ShuffleList(rng);

            var options = wrong.Where(difficult.Contains).Take(1).ToList();
            options.AddRange(wrong.Except(options).OrderBy(difficult.Contains).Take(OptionCount - 1 - options.Count));
            options.Add(right.First());
            options.ShuffleList(rng);
            return options;
        }
    }
}
