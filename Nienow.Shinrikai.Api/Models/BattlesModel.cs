namespace Nienow.Shinrikai.Api.Models
{
    public sealed class SaveBattleRequest(string? creature)
    {
        public string? Creature { get; } = creature;
    }

    public sealed class SaveCreatureRequest(bool forTeachers)
    {
        public bool ForTeachers { get; } = forTeachers;
    }

    public sealed class SaveCreatureOrderRequest(string[]? creatures)
    {
        public string[] Creatures { get; } = creatures ?? new string[0];
    }

    /// <summary>O conteúdo da batalha: SubjectId, ToJapanese e UseKanji no "vocabulary"; Level no "kanji".</summary>
    public sealed class AddVictoryRequest(string? creature, string? modality, int subjectId, bool toJapanese, bool useKanji, string? level)
    {
        public string? Creature { get; } = creature;
        public string? Modality { get; } = modality;
        public int SubjectId { get; } = subjectId;
        public bool ToJapanese { get; } = toJapanese;
        public bool UseKanji { get; } = useKanji;
        public string? Level { get; } = level;
    }
}
