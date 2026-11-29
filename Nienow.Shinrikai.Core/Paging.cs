using System.Collections.Generic;
using System.Linq;

namespace Nienow.Shinrikai.Core
{
    /// <summary>Paginação das listas de estudo (10 itens por página, como no original).</summary>
    public static class Paging
    {
        public const int PageSize = 10;

        public static IReadOnlyList<IReadOnlyList<T>> Paginate<T>(this IEnumerable<T> items) =>
            items.Chunk(PageSize).Select(page => (IReadOnlyList<T>)page).ToList();
    }
}
