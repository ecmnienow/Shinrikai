using System;
using System.Collections.Generic;

namespace Nienow.Helper
{
    public static class ExtensionMethods
    {
        /// <summary>Embaralha a lista no lugar (Fisher–Yates).</summary>
        public static IList<T> ShuffleList<T>(this IList<T> list, Random? rng = null)
        {
            var random = rng ?? Random.Shared;
            for (var n = list.Count - 1; n > 0; n--)
            {
                var k = random.Next(n + 1);
                var temp = list[k];
                list[k] = list[n];
                list[n] = temp;
            }
            return list;
        }
    }
}
