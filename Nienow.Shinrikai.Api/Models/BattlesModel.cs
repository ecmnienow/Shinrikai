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
}
