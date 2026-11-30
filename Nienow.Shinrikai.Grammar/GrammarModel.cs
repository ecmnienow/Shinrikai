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
    public record GrammarMapItem(int Id, string Title, EJLPT Level, bool HasEnoughLevel, bool HasExercises, EStudyStatus Status);

    public record GrammarMapGroup(EJLPT Level, IReadOnlyList<GrammarMapItem> Items);

    /// <summary>Por que o conteúdo está bloqueado (GetRequisites).</summary>
    public record GrammarRequisites(bool LevelTooHigh, string Message, IReadOnlyList<string> Requisites);

    public record GrammarSummary(int Id, string Title);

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
