using System.Collections.Generic;
using Microsoft.AspNetCore.Http;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Api.Models
{
    public sealed class GenerateVocabularyRequest(int subjectId, bool toJapanese, bool mistakes, bool useKanji = false, bool? multipleChoice = null, bool kanjiReview = false)
    {
        public int SubjectId { get; } = subjectId;
        public bool ToJapanese { get; } = toJapanese;
        public bool Mistakes { get; } = mistakes;
        public bool UseKanji { get; } = useKanji;
        /// <summary>Variante escolhida pelo aluno; nula, vale a recomendada.</summary>
        public bool? MultipleChoice { get; } = multipleChoice;
        /// <summary>Revisão em kanji: só as palavras que o aluno já acerta em kana, mas ainda não em kanji; vem com useKanji.</summary>
        public bool KanjiReview { get; } = kanjiReview;
    }

    public sealed class CheckVocabularyRequest(string subject, bool toJapanese, IReadOnlyList<VocabularyAnswer> answers, bool useKanji = false)
    {
        public string Subject { get; } = subject;
        public bool ToJapanese { get; } = toJapanese;
        public IReadOnlyList<VocabularyAnswer> Answers { get; } = answers;
        public bool UseKanji { get; } = useKanji;
    }

    /// <summary>Formulário de cadastro: campos do TWord + até 3 imagens e 3 áudios.</summary>
    public sealed class WordForm
    {
        public int ID { get; set; }
        public string? Kana { get; set; }
        public string? Romaji { get; set; }
        public int SubjectID1 { get; set; }
        public int SubjectID2 { get; set; }
        public int SubjectID3 { get; set; }
        public string? KanjiWord1 { get; set; }
        public string? KanjiWord2 { get; set; }
        public string? KanjiWord3 { get; set; }
        public string? Word1 { get; set; }
        public string? Word2 { get; set; }
        public string? Word3 { get; set; }
        public IFormFile? Image1 { get; set; }
        public IFormFile? Image2 { get; set; }
        public IFormFile? Image3 { get; set; }
        public IFormFile? Audio1 { get; set; }
        public IFormFile? Audio2 { get; set; }
        public IFormFile? Audio3 { get; set; }

        public TWord ToWord() =>
            new TWord
            {
                ID = ID,
                Kana = Kana,
                Romaji = Romaji,
                SubjectID1 = SubjectID1,
                SubjectID2 = SubjectID2,
                SubjectID3 = SubjectID3,
                KanjiWord1 = KanjiWord1,
                KanjiWord2 = KanjiWord2,
                KanjiWord3 = KanjiWord3,
                Word1 = Word1,
                Word2 = Word2,
                Word3 = Word3,
                Image1 = Image1.ReadBytes(),
                Image2 = Image2.ReadBytes(),
                Image3 = Image3.ReadBytes(),
                Audio1 = Audio1.ReadBytes(),
                Audio2 = Audio2.ReadBytes(),
                Audio3 = Audio3.ReadBytes(),
            };
    }
}
