namespace Nienow.Shinrikai.Battle
{
    /// <summary>Criatura que o aluno enfrenta na batalha de uma modalidade de estudo (tabela BATTLES).</summary>
    public sealed class TBattle(string modality, string creature)
    {
        public string Modality { get; } = modality;
        public string Creature { get; } = creature;
    }
}
