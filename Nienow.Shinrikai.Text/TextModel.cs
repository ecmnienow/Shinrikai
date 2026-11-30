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
    public sealed class TextListItem(int id, string title, EJLPT level, bool hasEnoughLevel, bool hasExercises, EStudyStatus status)
    {
        public int Id { get; } = id;
        public string Title { get; } = title;
        public EJLPT Level { get; } = level;
        public bool HasEnoughLevel { get; } = hasEnoughLevel;
        public bool HasExercises { get; } = hasExercises;
        public EStudyStatus Status { get; } = status;
    }

    public sealed class TextListGroup(EJLPT level, IReadOnlyList<TextListItem> items)
    {
        public EJLPT Level { get; } = level;
        public IReadOnlyList<TextListItem> Items { get; } = items;
    }

    public sealed class TextForm
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Level { get; set; }
        public string? Body { get; set; }
    }
}
