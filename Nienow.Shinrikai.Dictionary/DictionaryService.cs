using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Vocabulary;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Dictionary
{
    public enum ESearchType
    {
        Japanese,
        Portuguese,
        General
    }

    /// <summary>GSearchWord: o termo encontrado e a palavra a que pertence.</summary>
    public sealed class SearchWord(string foundTerm, TWord word)
    {
        public string FoundTerm { get; } = foundTerm;
        public TWord Word { get; } = word;
    }

    /// <summary>GResult.</summary>
    public sealed class SearchResult(string term, IReadOnlyList<SearchWord> results)
    {
        public string Term { get; } = term;
        public IReadOnlyList<SearchWord> Results { get; } = results;
    }

    /// <summary>Port de DictionaryManager.cs + DictionaryController.Search.</summary>
    public sealed class DictionaryService(IVocabularyRepository vocabulary)
    {
        private readonly IVocabularyRepository _vocabulary = vocabulary;

        public async Task<SearchResult> SearchAsync(string? term, ESearchType type, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(term))
                return new SearchResult(term ?? string.Empty, new List<SearchWord>());

            return Search(await _vocabulary.GetAllAsync(ct), term, type);
        }

        /// <summary>
        /// Busca e ordena como o original: termo exato, depois os que começam com o termo, depois os
        /// que o contêm (ordem alfabética). Diferencia maiúsculas, e uma palavra pode aparecer mais de
        /// uma vez (por kanji, kana, romaji e tradução), também como no original.
        /// </summary>
        public static SearchResult Search(IEnumerable<TWord> vocabulary, string term, ESearchType type)
        {
            var words = vocabulary.ToList();
            var found = new List<SearchWord>();
            var japanese = type == ESearchType.Japanese || type == ESearchType.General;
            var portuguese = type == ESearchType.Portuguese || type == ESearchType.General;

            if (japanese)
            {
                foreach (var word in words)
                    if (word.ContainsKanjiWord(term))
                        found.Add(new SearchWord(word.FirstKanjiWordContaining(term)!, word));
                foreach (var word in words)
                    AddIfFound(found, word, word.Kana != null && word.Kana.Contains(term) ? word.Kana : null);
                foreach (var word in words)
                    AddIfFound(found, word, word.Romaji != null && word.Romaji.Contains(term) ? word.Romaji : null);
            }

            if (portuguese)
            {
                foreach (var word in words)
                    AddIfFound(found, word, word.GetAllTranslatedWords(null).FirstOrDefault(t => t.Contains(term)));
            }

            var comparer = StringComparer.InvariantCulture;
            var exact = found.Where(r => r.FoundTerm == term);
            var startsWith = found
                .Where(r => r.FoundTerm != term && r.FoundTerm.StartsWith(term, StringComparison.Ordinal))
                .OrderBy(r => r.FoundTerm, comparer);
            var contains = found
                .Where(r => r.FoundTerm.IndexOf(term, StringComparison.Ordinal) > 0)
                .OrderBy(r => r.FoundTerm, comparer);

            return new SearchResult(term, exact.Concat(startsWith).Concat(contains).ToList());
        }

        private static void AddIfFound(List<SearchWord> found, TWord word, string? foundTerm)
        {
            if (foundTerm != null)
                found.Add(new SearchWord(foundTerm, word));
        }
    }
}
