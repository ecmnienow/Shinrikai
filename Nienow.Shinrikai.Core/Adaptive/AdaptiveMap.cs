using System;
using System.Collections.Generic;

namespace Nienow.Shinrikai.Core.Adaptive
{
    /// <summary>Técnica 4.2 — mapa adaptativo (GrammarManager.ListGrammars + DBGrammar.HasKnowledge).</summary>
    public static class AdaptiveMap
    {
        /// <summary>Tempo de leitura após o qual o front declara o conhecimento.</summary>
        public static readonly TimeSpan ReadingTimeToDeclareKnowledge = TimeSpan.FromSeconds(20);

        /// <summary>Converte GRM_REQUISITES ("001;002;010") nos IDs, ignorando itens inválidos.</summary>
        public static IReadOnlyList<int> ParseRequisites(string? requisites)
        {
            var ids = new List<int>();
            if (string.IsNullOrEmpty(requisites))
                return ids;

            foreach (var item in requisites.Split(';'))
            {
                if (int.TryParse(item.Trim(), out var id))
                    ids.Add(id);
            }
            return ids;
        }

        /// <summary>Sem pré-requisitos, true; senão, todos declarados (contagem bruta do Split, como no original).</summary>
        public static bool HasKnowledge(string? requisites, int declaredCount) =>
            string.IsNullOrEmpty(requisites) || declaredCount == requisites.Split(';').Length;

        /// <summary>Liberado no nível do aluno, ou até um nível acima com os pré-requisitos cumpridos.</summary>
        public static bool IsUnlocked(EJLPT userLevel, EJLPT contentLevel, bool hasKnowledge) =>
            JlptLevel.HasEnoughLevel(userLevel, contentLevel, true) ||
            (hasKnowledge && JlptLevel.HasEnoughLevel(userLevel, contentLevel));
    }
}
