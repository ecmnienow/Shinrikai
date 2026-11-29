using System;

namespace Nienow.Shinrikai.Core.Adaptive
{
    /// <summary>Regra de nível do JLPT (ManagerCore.HasEnoughLevel do original).</summary>
    public static class JlptLevel
    {
        /// <summary>Sem <paramref name="restrict"/>, o aluno vê até um nível acima do seu; com, só até o seu.</summary>
        public static bool HasEnoughLevel(EJLPT userLevel, EJLPT contentLevel, bool restrict = false)
        {
            if (!Enum.IsDefined(userLevel))
                return false;

            var allowance = restrict ? 0 : 1;
            return (int)contentLevel <= (int)userLevel + allowance;
        }

        /// <summary>Valor gravado nas colunas de nível: "none"/vazio vira null; o resto, maiúsculas ("n5" → "N5").</summary>
        public static string? Normalize(string? level) =>
            string.IsNullOrWhiteSpace(level) || level.Equals("none", StringComparison.OrdinalIgnoreCase)
                ? null
                : level.Trim().ToUpperInvariant();

        /// <summary>Lê a coluna de nível ("N5", "n4"…); nulo ou inválido vira <paramref name="fallback"/>.</summary>
        public static EJLPT Parse(string? value, EJLPT fallback = EJLPT.None) =>
            Enum.TryParse<EJLPT>(value, true, out var level) && Enum.IsDefined(level) ? level : fallback;
    }
}
