using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json.Serialization;

namespace Nienow.Shinrikai.Vocabulary.Model
{
    /// <summary>
    /// Item de vocabulário. Até 3 "possibilidades" (significados) por palavra, cada uma com assunto,
    /// kanji e tradução(ões) separadas por vírgula. Port de TWord.cs.
    /// </summary>
    public class TWord
    {
        public int ID { get; set; }

        public string? Subject1 { get; set; }
        public string? Subject2 { get; set; }
        public string? Subject3 { get; set; }
        public int SubjectID1 { get; set; }
        public int SubjectID2 { get; set; }
        public int SubjectID3 { get; set; }

        public string? Kana { get; set; }
        public string? Romaji { get; set; }
        public string? Word1 { get; set; }
        public string? Word2 { get; set; }
        public string? Word3 { get; set; }
        public string? KanjiWord1 { get; set; }
        public string? KanjiWord2 { get; set; }
        public string? KanjiWord3 { get; set; }

        public bool HasImage1 { get; set; }
        public bool HasImage2 { get; set; }
        public bool HasImage3 { get; set; }
        public bool HasAudio1 { get; set; }
        public bool HasAudio2 { get; set; }
        public bool HasAudio3 { get; set; }

        // Arquivos só são preenchidos no cadastro; nunca vão nas listagens.
        [JsonIgnore] public byte[]? Image1 { get; set; }
        [JsonIgnore] public byte[]? Image2 { get; set; }
        [JsonIgnore] public byte[]? Image3 { get; set; }
        [JsonIgnore] public byte[]? Audio1 { get; set; }
        [JsonIgnore] public byte[]? Audio2 { get; set; }
        [JsonIgnore] public byte[]? Audio3 { get; set; }

        public bool CheckTranscriptedWord(string word) => word.Equals(Kana);

        /// <summary>
        /// Como no original: comparação exata (sem trim nem maiúsculas) com o kana (<paramref name="toJapanese"/>)
        /// ou com qualquer tradução não vazia do assunto.
        /// </summary>
        public bool CheckTranslatedWord(string? subject, string word, bool toJapanese)
        {
            if (toJapanese)
                return word.Equals(Kana);

            foreach (var option in GetAllTranslatedWords(subject))
                if (!string.IsNullOrEmpty(option) && word.Equals(option))
                    return true;
            return false;
        }

        public bool ContainsKanjiWord(string text) => FirstKanjiWordContaining(text) != null;

        /// <summary>Primeira forma em kanji que contém o texto (busca do dicionário), ou null.</summary>
        public string? FirstKanjiWordContaining(string text)
        {
            foreach (var kanji in new[] { KanjiWord1, KanjiWord2, KanjiWord3 })
                if (!string.IsNullOrEmpty(kanji) && kanji.Contains(text))
                    return kanji;
            return null;
        }

        /// <summary>
        /// A forma em kanji da possibilidade do assunto (ou todas, sem assunto). Vazio quando a
        /// possibilidade não tem kanji (o original devolvia [null]).
        /// </summary>
        public string[] GetAllKanjiWords(string? subject)
        {
            var candidates = string.IsNullOrEmpty(subject)
                ? new[] { KanjiWord1, KanjiWord2, KanjiWord3 }
                : new[] { KanjiOf(subject) };

            return candidates.Where(k => !string.IsNullOrEmpty(k)).Select(k => k!).ToArray();
        }

        /// <summary>
        /// Traduções do assunto (ou de todos, sem assunto). O original retornava null quando o
        /// assunto não batia com nenhum dos três; aqui retorna vazio.
        /// </summary>
        public string[] GetAllTranslatedWords(string? subject)
        {
            if (!string.IsNullOrEmpty(subject))
            {
                var translations = TranslationsOf(subject);
                return translations?.Split(',') ?? new string[0];
            }

            var all = new List<string>();
            foreach (var words in new[] { Word1, Word2, Word3 })
                if (!string.IsNullOrEmpty(words))
                    all.AddRange(words.Split(','));
            return all.ToArray();
        }

        /// <summary>
        /// Reescreve as formas em kanji com <paramref name="write"/> (forma, kana) → forma escrita, por exemplo no nível
        /// do aluno. A forma que fica só em kana deixa de existir: a palavra segue como se não tivesse kanji.
        /// </summary>
        public void WriteKanji(Func<string, string, string> write)
        {
            KanjiWord1 = Write(KanjiWord1, write);
            KanjiWord2 = Write(KanjiWord2, write);
            KanjiWord3 = Write(KanjiWord3, write);
        }

        private string? Write(string? kanji, Func<string, string, string> write)
        {
            if (string.IsNullOrEmpty(kanji))
                return kanji;

            var written = write(kanji, Kana ?? string.Empty);
            return written == Kana ? null : written;
        }

        // A primeira possibilidade do assunto, como os if/else if do original.
        private string? KanjiOf(string subject)
        {
            if (Subject1 == subject) return KanjiWord1;
            if (Subject2 == subject) return KanjiWord2;
            if (Subject3 == subject) return KanjiWord3;
            return null;
        }

        private string? TranslationsOf(string subject)
        {
            if (Subject1 == subject) return Word1;
            if (Subject2 == subject) return Word2;
            if (Subject3 == subject) return Word3;
            return null;
        }
    }

    /// <summary>
    /// Item a responder. <paramref name="Reading"/> é o kana mostrado sobre o kanji (furigana) quando o
    /// enunciado está em kanji; nulo nos demais casos. <paramref name="Options"/> só existe na variante de
    /// múltipla escolha.
    /// </summary>
    public sealed class VocabularyItem(int wordId, string prompt, string? reading = null, IReadOnlyList<string>? options = null)
    {
        public int WordId { get; } = wordId;
        public string Prompt { get; } = prompt;
        public string? Reading { get; } = reading;
        public IReadOnlyList<string>? Options { get; } = options;
    }

    /// <summary>Resposta enviada pelo aluno.</summary>
    public sealed class VocabularyAnswer(int wordId, string prompt, string? answer)
    {
        public int WordId { get; } = wordId;
        public string Prompt { get; } = prompt;
        public string? Answer { get; } = answer;
    }

    /// <summary>Resultado da correção (port de GWordAnswer, com a resposta esperada separada).</summary>
    public sealed class VocabularyResult(int wordId, string prompt, string? answer, bool wrong, string[] expected, string? meaning = null)
    {
        public int WordId { get; } = wordId;
        public string Prompt { get; } = prompt;
        public string? Answer { get; } = answer;
        public bool Wrong { get; } = wrong;
        public string[] Expected { get; } = expected;
        /// <summary>Significado da resposta errada, quando ela é a resposta certa de outra palavra do assunto.</summary>
        public string? Meaning { get; } = meaning;
    }

    public sealed class Subject(int id, string name)
    {
        public int Id { get; } = id;
        public string Name { get; } = name;
    }

    /// <summary>Lista gerada para estudo: as páginas (10 itens) ficam no cliente; a correção é por WordId.</summary>
    public sealed class VocabularySession(string subject, bool toJapanese, bool mistakes, IReadOnlyList<IReadOnlyList<VocabularyItem>> pages, bool apt = true, bool multipleChoice = false)
    {
        public string Subject { get; } = subject;
        public bool ToJapanese { get; } = toJapanese;
        public bool Mistakes { get; } = mistakes;
        public IReadOnlyList<IReadOnlyList<VocabularyItem>> Pages { get; } = pages;
        /// <summary>Variação de páginas: apto, a digitação é a variante recomendada; senão, a múltipla escolha.</summary>
        public bool Apt { get; } = apt;
        public bool MultipleChoice { get; } = multipleChoice;
    }
}
