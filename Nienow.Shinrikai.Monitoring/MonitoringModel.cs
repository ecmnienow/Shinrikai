using System;
using System.Collections.Generic;

namespace Nienow.Shinrikai.Monitoring
{
    /// <summary>Uso de uma tela (Action nulo) ou de uma função dela, no período consultado.</summary>
    public sealed class UsageCount(string screen, string? action, int interactions, int users, int sessions)
    {
        public string Screen { get; } = screen;
        public string? Action { get; } = action;
        public int Interactions { get; } = interactions;
        public int Users { get; } = users;
        public int Sessions { get; } = sessions;
    }

    /// <summary>Interações e usuários distintos de um dia.</summary>
    public sealed class DailyUsage(DateTime day, int interactions, int users)
    {
        public DateTime Day { get; } = day;
        public int Interactions { get; } = interactions;
        public int Users { get; } = users;
    }

    /// <summary>Resumo de INTERACTIONS para a tela de uso do sistema: telas e funções da mais usada para a menos, dias em ordem.</summary>
    public sealed class UsageReport(int interactions, int users, int sessions, IReadOnlyList<UsageCount> screens, IReadOnlyList<UsageCount> actions, IReadOnlyList<DailyUsage> days)
    {
        public int Interactions { get; } = interactions;
        public int Users { get; } = users;
        public int Sessions { get; } = sessions;
        public IReadOnlyList<UsageCount> Screens { get; } = screens;
        public IReadOnlyList<UsageCount> Actions { get; } = actions;
        public IReadOnlyList<DailyUsage> Days { get; } = days;
    }
}
