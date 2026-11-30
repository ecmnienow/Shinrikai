using System.Collections.Generic;
using Microsoft.AspNetCore.Http;
using Nienow.Shinrikai.Kanji;

namespace Nienow.Shinrikai.Api.Models
{
    public sealed class GenerateKanjiRequest(string level, bool mistakes)
    {
        public string Level { get; } = level;
        public bool Mistakes { get; } = mistakes;
    }

    public sealed class CheckKanjiRequest(IReadOnlyList<KanjiAnswer> answers, string? level = null)
    {
        public IReadOnlyList<KanjiAnswer> Answers { get; } = answers;
        public string? Level { get; } = level;
    }

    public sealed class KanjiForm
    {
        public int ID { get; set; }
        public string? KanjiLetter { get; set; }
        public string? Kana { get; set; }
        public string? Romaji { get; set; }
        public string? JLPT { get; set; }
        public string? Info { get; set; }
        public IFormFile? Image { get; set; }

        public TKanji ToKanji() =>
            new TKanji
            {
                ID = ID,
                KanjiLetter = KanjiLetter?.Trim(),
                Kana = Kana,
                Romaji = Romaji,
                JLPT = JLPT,
                Info = Info,
                Image = Image.ReadBytes(),
            };
    }
}
