using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Nienow.Shinrikai.Kanji
{
    /// <summary>Forma escrita de uma palavra do vocabulário, com o kana da palavra.</summary>
    public sealed class VocabularyForm(int wordId, string kana, string written)
    {
        public int WordId { get; } = wordId;
        public string Kana { get; } = kana;
        public string Written { get; } = written;
    }

    /// <summary>Um kanji da palavra e a leitura que ele tem nela; <see cref="Surface"/> é como ela aparece no kana (ex.: ぶん sonorizada).</summary>
    public sealed class KanjiReading(string kanji, string reading, string surface)
    {
        public string Kanji { get; } = kanji;
        public string Reading { get; } = reading;
        public string Surface { get; } = surface;
    }

    public sealed class ReadingWord(string word, string kana, string level)
    {
        public string Word { get; } = word;
        public string Kana { get; } = kana;
        public string Level { get; } = level;
    }

    /// <summary><see cref="RequiredFrom"/> null: nenhuma palavra de treino usa a leitura.</summary>
    public sealed class ReadingLevelInfo(string reading, string? romaji, string? requiredFrom, IReadOnlyList<ReadingWord> words)
    {
        public string Reading { get; } = reading;
        public string? Romaji { get; } = romaji;
        public string? RequiredFrom { get; } = requiredFrom;
        public IReadOnlyList<ReadingWord> Words { get; } = words;
    }

    /// <summary><see cref="MissingKanji"/> vazio: leitura especial (今日) ou leitura faltando no cadastro.</summary>
    public sealed class UnalignedWord(string word, string kana, IReadOnlyList<string> missingKanji)
    {
        public string Word { get; } = word;
        public string Kana { get; } = kana;
        public IReadOnlyList<string> MissingKanji { get; } = missingKanji;
    }

    public sealed class KanjiReadingReport(string kanji, IReadOnlyList<ReadingLevelInfo> readings, IReadOnlyList<UnalignedWord> unaligned)
    {
        public string Kanji { get; } = kanji;
        public IReadOnlyList<ReadingLevelInfo> Readings { get; } = readings;
        public IReadOnlyList<UnalignedWord> Unaligned { get; } = unaligned;
    }

    /// <summary>
    /// Extensão ao original: uma leitura é exigida no nível L quando alguma palavra do vocabulário de
    /// nível ≤ L a usa. O nível da palavra é o mais alto entre os seus kanjis (sem nível = N1).
    /// A correção continua aceitando qualquer leitura cadastrada.
    /// </summary>
    public sealed class ReadingRequirements
    {
        private const int NoLevel = 4;

        private static readonly Dictionary<char, string> Voiced = new Dictionary<char, string>
        {
            { 'か', "が" }, { 'き', "ぎ" }, { 'く', "ぐ" }, { 'け', "げ" }, { 'こ', "ご" },
            { 'さ', "ざ" }, { 'し', "じ" }, { 'す', "ず" }, { 'せ', "ぜ" }, { 'そ', "ぞ" },
            { 'た', "だ" }, { 'ち', "ぢ" }, { 'つ', "づ" }, { 'て', "で" }, { 'と', "ど" },
            { 'は', "ばぱ" }, { 'ひ', "びぴ" }, { 'ふ', "ぶぷ" }, { 'へ', "べぺ" }, { 'ほ', "ぼぽ" },
        };

        // Kanji → leituras cadastradas (em hiragana).
        private readonly Dictionary<string, string[]> _readings = new Dictionary<string, string[]>();
        // Kanji → posição do nível em KanjiLevels.All (NoLevel sem nível).
        private readonly Dictionary<string, int> _levels = new Dictionary<string, int>();
        // Kanji → leitura → palavras que a usam.
        private readonly Dictionary<string, Dictionary<string, List<ReadingUse>>> _uses = new Dictionary<string, Dictionary<string, List<ReadingUse>>>();
        private readonly List<UnalignedWord> _unaligned = new List<UnalignedWord>();

        private ReadingRequirements(IEnumerable<TKanji> kanjis)
        {
            foreach (var kanji in kanjis)
            {
                var letter = kanji.KanjiLetter;
                if (string.IsNullOrEmpty(letter) || _readings.ContainsKey(letter))
                    continue;

                _readings[letter] = Readings(kanji);
                _levels[letter] = LevelIndex(kanji.JLPT);
            }
        }

        public IReadOnlyList<UnalignedWord> Unaligned => _unaligned;

        public static ReadingRequirements Build(IEnumerable<TKanji> kanjis, IEnumerable<VocabularyForm> words)
        {
            var result = new ReadingRequirements(kanjis);
            var seen = new HashSet<string>();
            foreach (var form in words)
                if (seen.Add($"{form.WordId}|{form.Written}"))
                    result.Add(form);
            return result;
        }

        /// <summary>Leituras do kanji usadas por alguma palavra até o nível informado.</summary>
        public IReadOnlyList<string> Required(TKanji kanji, string level)
        {
            var required = new List<string>();
            if (kanji.KanjiLetter == null || !_uses.TryGetValue(kanji.KanjiLetter, out var uses))
                return required;

            var index = LevelIndex(level);
            foreach (var reading in Readings(kanji))
            {
                if (uses.TryGetValue(reading, out var used) && MinLevel(used) <= index)
                    required.Add(reading);
            }
            return required;
        }

        /// <summary>Quantos campos pedir: as leituras exigidas, entre 1 e 3.</summary>
        public int Inputs(TKanji kanji, string level) => Math.Clamp(Required(kanji, level).Count, 1, KanjiService.MaxInputs);

        /// <summary>Relatório do cadastro: em que nível cada leitura passa a ser pedida e por quais palavras.</summary>
        public KanjiReadingReport Report(TKanji kanji)
        {
            var letter = kanji.KanjiLetter ?? string.Empty;
            var romaji = (kanji.Romaji ?? string.Empty).Split(',');
            var forms = kanji.KanaReadingForms;
            _uses.TryGetValue(letter, out var uses);

            var readings = new List<ReadingLevelInfo>();
            for (var i = 0; i < forms.Length; i++)
            {
                var reading = Normalize(forms[i]);
                if (reading.Length == 0)
                    continue;

                if (uses == null || !uses.TryGetValue(reading, out var used))
                    used = new List<ReadingUse>();

                var words = new List<ReadingWord>();
                var sorted = used.OrderBy(u => u.Level).ThenBy(u => u.Form.Kana, StringComparer.Ordinal);
                foreach (var use in sorted)
                    if (!words.Any(w => w.Word == use.Form.Written))
                        words.Add(new ReadingWord(use.Form.Written, use.Form.Kana, KanjiLevels.All[use.Level]));

                var requiredFrom = used.Count == 0 ? null : KanjiLevels.All[MinLevel(used)];
                var readingRomaji = i < romaji.Length ? romaji[i].Trim() : null;
                readings.Add(new ReadingLevelInfo(forms[i].Trim(), readingRomaji, requiredFrom, words));
            }

            var unaligned = _unaligned.Where(w => Elements(w.Word).Contains(letter)).ToList();
            return new KanjiReadingReport(letter, readings, unaligned);
        }

        /// <summary>Divide o kana entre os kanjis, aceitando sonorização (ひ → び) e っ no fim (いち → いっ).</summary>
        public static IReadOnlyList<KanjiReading>? Align(string written, string kana, Func<string, IReadOnlyList<string>?> readingsOf) =>
            Align(Elements(written), ToHiragana(kana), readingsOf);

        /// <summary>
        /// Forma escrita no nível do aluno: kanji acima do nível ou sem cadastro vira o kana que tem na palavra
        /// (新聞紙 → 新聞し no N5). Sem divisão kanji a kanji, a forma escrita só fica se todos os kanjis estão no nível.
        /// </summary>
        public string Write(string written, string kana, string level)
        {
            var index = LevelIndex(level);
            var elements = Elements(written);
            var alignment = Align(elements, ToHiragana(kana), ReadingsOf);
            if (alignment == null)
                return elements.Where(e => IsKanji(e) && e != "々").All(k => WithinLevel(k, index)) ? written : kana;

            var builder = new StringBuilder();
            var next = 0;
            foreach (var element in elements)
            {
                if (!IsKanji(element))
                {
                    builder.Append(element);
                    continue;
                }

                var pair = alignment[next++];
                builder.Append(WithinLevel(pair.Kanji, index) ? element : pair.Surface);
            }
            return builder.ToString();
        }

        private void Add(VocabularyForm form)
        {
            var elements = Elements(form.Written);
            var kanjis = elements.Where(IsKanji).ToList();
            if (kanjis.Count == 0)
                return;

            var missing = kanjis.Where(k => k != "々" && !_readings.ContainsKey(k)).Distinct().ToList();
            IReadOnlyList<KanjiReading>? alignment = null;
            if (missing.Count == 0)
                alignment = Align(elements, ToHiragana(form.Kana), ReadingsOf);

            if (alignment == null)
            {
                _unaligned.Add(new UnalignedWord(form.Written, form.Kana, missing));
                return;
            }

            var level = kanjis.Where(k => k != "々").Select(k => _levels[k]).DefaultIfEmpty(NoLevel).Max();
            foreach (var pair in alignment)
            {
                if (!_uses.ContainsKey(pair.Kanji))
                    _uses[pair.Kanji] = new Dictionary<string, List<ReadingUse>>();
                if (!_uses[pair.Kanji].ContainsKey(pair.Reading))
                    _uses[pair.Kanji][pair.Reading] = new List<ReadingUse>();

                _uses[pair.Kanji][pair.Reading].Add(new ReadingUse(form, level));
            }
        }

        private IReadOnlyList<string>? ReadingsOf(string kanji) =>
            _readings.TryGetValue(kanji, out var readings) ? readings : null;

        private static IReadOnlyList<KanjiReading>? Align(List<string> elements, string kana, Func<string, IReadOnlyList<string>?> readingsOf)
        {
            var result = new List<KanjiReading>();
            if (AlignFrom(elements, kana, readingsOf, 0, 0, result))
                return result;
            return null;
        }

        /// <summary>Tenta alinhar a partir do elemento <paramref name="i"/> e da posição <paramref name="j"/> do kana (com retrocesso).</summary>
        private static bool AlignFrom(List<string> elements, string kana, Func<string, IReadOnlyList<string>?> readingsOf, int i, int j, List<KanjiReading> result)
        {
            if (i == elements.Count)
                return j == kana.Length;

            var element = elements[i];
            if (!IsKanji(element))
            {
                var text = ToHiragana(element);
                return string.CompareOrdinal(kana, j, text, 0, text.Length) == 0
                    && AlignFrom(elements, kana, readingsOf, i + 1, j + text.Length, result);
            }

            // 々 repete o kanji anterior.
            var kanji = element == "々" && i > 0 ? elements[i - 1] : element;
            var readings = readingsOf(kanji);
            if (readings == null)
                return false;

            foreach (var candidate in Candidates(readings))
            {
                if (string.CompareOrdinal(kana, j, candidate.Surface, 0, candidate.Surface.Length) != 0)
                    continue;

                result.Add(new KanjiReading(kanji, candidate.Reading, candidate.Surface));
                if (AlignFrom(elements, kana, readingsOf, i + 1, j + candidate.Surface.Length, result))
                    return true;
                result.RemoveAt(result.Count - 1);
            }
            return false;
        }

        /// <summary>Formas que a leitura pode tomar na palavra: como está, sonorizada e com っ no fim (nessa ordem).</summary>
        private static List<Candidate> Candidates(IReadOnlyList<string> all)
        {
            var plain = new List<Candidate>();
            var voiced = new List<Candidate>();
            foreach (var reading in all)
            {
                if (reading.Length == 0)
                    continue;

                plain.Add(new Candidate(reading, reading));
                if (Voiced.TryGetValue(reading[0], out var voicedHeads))
                    foreach (var head in voicedHeads)
                        voiced.Add(new Candidate(head + reading.Substring(1), reading));
            }

            var geminated = new List<Candidate>();
            foreach (var candidate in plain.Concat(voiced))
            {
                var surface = candidate.Surface;
                if (surface.Length > 1 && "つちくき".IndexOf(surface[surface.Length - 1]) >= 0)
                    geminated.Add(new Candidate(surface.Substring(0, surface.Length - 1) + "っ", candidate.Reading));
            }

            return plain.Concat(voiced).Concat(geminated).DistinctBy(c => $"{c.Surface} {c.Reading}").ToList();
        }

        private static string[] Readings(TKanji kanji) =>
            kanji.KanaReadingForms.Select(Normalize).Where(r => r.Length > 0).Distinct().ToArray();

        private static string Normalize(string reading) => ToHiragana(reading.Trim());

        private static int LevelIndex(string? level)
        {
            var index = KanjiLevels.IndexOf(level);
            return index >= 0 ? index : NoLevel;
        }

        private bool WithinLevel(string kanji, int index) => _levels.TryGetValue(kanji, out var level) && level <= index;

        private static int MinLevel(List<ReadingUse> uses) => uses.Min(u => u.Level);

        private static List<string> Elements(string text)
        {
            var list = new List<string>();
            var e = StringInfo.GetTextElementEnumerator(text);
            while (e.MoveNext())
                list.Add(e.GetTextElement());
            return list;
        }

        private static bool IsKanji(string element)
        {
            if (element == "々")
                return true;

            var rune = Rune.GetRuneAt(element, 0);
            var isKana = rune.Value >= 0x3040 && rune.Value <= 0x30FF;
            return !isKana && Rune.GetUnicodeCategory(rune) == UnicodeCategory.OtherLetter;
        }

        private static string ToHiragana(string text)
        {
            var chars = text.ToCharArray();
            for (var i = 0; i < chars.Length; i++)
                if (chars[i] >= 'ァ' && chars[i] <= 'ヶ')
                    chars[i] = (char)(chars[i] - 0x60);
            return new string(chars);
        }

        private sealed class ReadingUse(VocabularyForm form, int level)
        {
            public VocabularyForm Form { get; } = form;
            public int Level { get; } = level;
        }

        private sealed class Candidate(string surface, string reading)
        {
            public string Surface { get; } = surface;
            public string Reading { get; } = reading;
        }
    }
}
