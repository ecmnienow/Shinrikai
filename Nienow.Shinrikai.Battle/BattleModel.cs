using System;

namespace Nienow.Shinrikai.Battle
{
    /// <summary>Criatura que o aluno enfrenta na batalha de uma modalidade de estudo (tabela BATTLES).</summary>
    public sealed class TBattle(string modality, string creature)
    {
        public string Modality { get; } = modality;
        public string Creature { get; } = creature;
    }

    /// <summary>
    /// O que o administrador definiu para uma criatura (tabela CREATURES), com efeito para todos. Order nulo: ainda não
    /// ordenada, vai depois das outras.
    /// </summary>
    public sealed class TCreature(string id, bool forTeachers, int? order)
    {
        public string Id { get; } = id;
        public bool ForTeachers { get; } = forTeachers;
        public int? Order { get; } = order;
    }

    /// <summary>Criatura que o aluno derrotou com o conteúdo dominado, quantas vezes e desde quando (tabela VICTORIES).</summary>
    public sealed class TVictory(string creature, int count, DateTime first)
    {
        public string Creature { get; } = creature;
        public int Count { get; } = count;
        public DateTime First { get; } = first;
    }
}
