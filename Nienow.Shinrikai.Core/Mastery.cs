using System.Collections.Generic;
using System.Linq;
using Nienow.Helper;

namespace Nienow.Shinrikai.Core
{
    /// <summary>
    /// Domínio de um conteúdo (a lista de um assunto ou de um nível, na modalidade estudada): o aluno já respondeu todos
    /// os itens e nenhum tem erro pendente, o contador que alimenta o "Refazer erradas". Lista vazia não é dominada.
    /// </summary>
    public sealed class Mastery(int unseen, int pending, bool mastered)
    {
        public int Unseen { get; } = unseen;
        public int Pending { get; } = pending;
        public bool Mastered { get; } = mastered;

        public static Mastery Of(IReadOnlyList<int> itemIds, IReadOnlyDictionary<int, Monitor> monitors)
        {
            var unseen = itemIds.Count(id => !monitors.ContainsKey(id));
            var pending = itemIds.Count(id => monitors.TryGetValue(id, out var monitor) && monitor.Counter > 0);
            return new Mastery(unseen, pending, itemIds.Count > 0 && unseen == 0 && pending == 0);
        }
    }
}
