using System.Collections.Generic;
using System.Linq;
using Nienow.Helper;

namespace Nienow.Shinrikai.Core.Adaptive
{
    /// <summary>Anotação adaptativa: situação do aluno em cada link do mapa, pelo conhecimento declarado e pelo monitor dos exercícios.</summary>
    public static class AdaptiveAnnotation
    {
        /// <param name="exercises">Exercícios do conteúdo; só contam os que o nível do aluno libera (como em <see cref="AdaptiveOrdering"/>).</param>
        /// <param name="monitors">Monitor do aluno por exercício (só os já respondidos).</param>
        public static EStudyStatus Status(bool unlocked, bool read, IEnumerable<ExerciseLevel> exercises, IReadOnlyDictionary<int, Monitor> monitors, EJLPT userLevel)
        {
            if (!unlocked)
                return EStudyStatus.Locked;

            var available = exercises.Where(e => JlptLevel.HasEnoughLevel(userLevel, e.Level)).ToList();
            if (available.Count == 0)
                return read ? EStudyStatus.Studied : EStudyStatus.New;

            var answered = available.Where(e => monitors.ContainsKey(e.Id)).Select(e => monitors[e.Id]).ToList();
            // O monitor de exercícios só acumula; "mais erros que acertos" é o sinal de que falta revisar.
            if (answered.Any(m => m.FailCounter > m.SuccessCounter))
                return EStudyStatus.Review;

            var hits = answered.Count(m => m.SuccessCounter > 0);
            if (hits == available.Count)
                return EStudyStatus.Mastered;
            if (read)
                return EStudyStatus.Studied;

            // Dá para responder os exercícios antes dos 20 s de leitura.
            return hits > 0 ? EStudyStatus.Studied : EStudyStatus.New;
        }
    }
}
