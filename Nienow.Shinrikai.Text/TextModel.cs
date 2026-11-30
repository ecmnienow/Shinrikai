using System.Collections.Generic;
using Nienow.Shinrikai.Core;

namespace Nienow.Shinrikai.Text
{
    /// <summary>Port de TText.cs.</summary>
    public class TText
    {
        public int Index { get; set; }
        public string Title { get; set; } = string.Empty;
        public EJLPT Level { get; set; } = EJLPT.None;
        public string Body { get; set; } = string.Empty;
    }

    /// <summary>Item da lista de textos (GText).</summary>
    public record TextListItem(int Id, string Title, EJLPT Level, bool HasEnoughLevel, bool HasExercises, EStudyStatus Status);

    public record TextListGroup(EJLPT Level, IReadOnlyList<TextListItem> Items);

    public sealed class TextForm
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Level { get; set; }
        public string? Body { get; set; }
    }
}
