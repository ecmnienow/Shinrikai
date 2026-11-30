using System.Collections.Generic;
using System.Text.Json.Serialization;
using Nienow.Shinrikai.Core;

namespace Nienow.Shinrikai.Grammar
{
    /// <summary>Port de TGrammar.cs (o original chamava o ID de "Index").</summary>
    public class TGrammar
    {
        public int Index { get; set; }
        public string Title { get; set; } = string.Empty;
        public EJLPT Level { get; set; } = EJLPT.None;
        public string Body { get; set; } = string.Empty;
        public int[] Requisites { get; set; } = new int[0];

        /// <summary>Valor cru de GRM_REQUISITES (para a regra de HasKnowledge do original).</summary>
        [JsonIgnore]
        public string? RawRequisites { get; set; }
    }

    /// <summary>Item do mapa (GGrammar).</summary>
    public sealed class GrammarMapItem(int id, string title, EJLPT level, bool hasEnoughLevel, bool hasExercises, EStudyStatus status)
    {
        public int Id { get; } = id;
        public string Title { get; } = title;
        public EJLPT Level { get; } = level;
        public bool HasEnoughLevel { get; } = hasEnoughLevel;
        public bool HasExercises { get; } = hasExercises;
        public EStudyStatus Status { get; } = status;
    }

    public sealed class GrammarMapGroup(EJLPT level, IReadOnlyList<GrammarMapItem> items)
    {
        public EJLPT Level { get; } = level;
        public IReadOnlyList<GrammarMapItem> Items { get; } = items;
    }

    /// <summary>Por que o conteúdo está bloqueado (GetRequisites).</summary>
    public sealed class GrammarRequisites(bool levelTooHigh, string message, IReadOnlyList<string> requisites)
    {
        public bool LevelTooHigh { get; } = levelTooHigh;
        public string Message { get; } = message;
        public IReadOnlyList<string> Requisites { get; } = requisites;
    }

    public sealed class GrammarSummary(int id, string title)
    {
        public int Id { get; } = id;
        public string Title { get; } = title;
    }

    public sealed class GrammarForm
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        /// <summary>"none", "N5"…"N1" (sem diferenciar maiúsculas).</summary>
        public string? Level { get; set; }
        public string? Body { get; set; }
        public int[]? Requisites { get; set; }
    }
}
