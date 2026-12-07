namespace Nienow.Shinrikai.Api.Models
{
    public sealed class SaveBattleRequest(string? creature)
    {
        public string? Creature { get; } = creature;
    }
}
