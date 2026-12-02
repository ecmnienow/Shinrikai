using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Kanji;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Vocabulary
{
    /// <summary>Escreve as formas em kanji das palavras de estudo no nível do aluno (kanji acima do nível vira kana).</summary>
    public interface IKanjiWritingService
    {
        Task<IReadOnlyList<TWord>> WriteAsync(IReadOnlyList<TWord> words, EJLPT level, CancellationToken ct = default);
    }

    /// <summary>
    /// <see cref="KanjiService.GetWritingAsync"/> aplicado com <see cref="TWord.WriteKanji"/>; sem nível, só os kanjis do
    /// N5. Scoped: a escrita de cada nível é montada uma vez por requisição, porque lê todos os kanjis.
    /// </summary>
    public sealed class KanjiWritingService(KanjiService kanjis) : IKanjiWritingService
    {
        private readonly KanjiService _kanjis = kanjis;
        private readonly Dictionary<EJLPT, Func<string, string, string>> _writings = new Dictionary<EJLPT, Func<string, string, string>>();

        public async Task<IReadOnlyList<TWord>> WriteAsync(IReadOnlyList<TWord> words, EJLPT level, CancellationToken ct = default)
        {
            if (!_writings.TryGetValue(level, out var write))
            {
                write = await _kanjis.GetWritingAsync(level == EJLPT.None ? KanjiLevels.All[0] : level.ToString(), ct);
                _writings[level] = write;
            }

            foreach (var word in words)
                word.WriteKanji(write);
            return words;
        }
    }
}
