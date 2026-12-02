using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Vocabulary;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Tests
{
    /// <summary>Escrita no nível sem kanjis cadastrados: por padrão mantém a forma gravada e guarda o nível pedido.</summary>
    public sealed class FakeKanjiWritingService : IKanjiWritingService
    {
        public Func<string, string, string> Write { get; set; } = (written, kana) => written;
        public EJLPT? Level { get; private set; }

        public Task<IReadOnlyList<TWord>> WriteAsync(IReadOnlyList<TWord> words, EJLPT level, CancellationToken ct = default)
        {
            Level = level;
            foreach (var word in words)
                word.WriteKanji(Write);
            return Task.FromResult(words);
        }
    }
}
