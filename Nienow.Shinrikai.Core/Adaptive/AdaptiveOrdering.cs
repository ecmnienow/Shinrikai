using System;
using System.Collections.Generic;
using System.Linq;
using Nienow.Helper;

namespace Nienow.Shinrikai.Core.Adaptive
{
    public record ExerciseLevel(int Id, EJLPT Level);

    /// <summary>Técnica 4.4 — ordenação adaptativa (ExercisesManager.ListExercises / ListAllExercises).</summary>
    public static class AdaptiveOrdering
    {
        /// <summary>Quantidade usada por ListAllExercises.</summary>
        public const int AllExercisesTake = 10;

        /// <summary>Filtra pelo nível do aluno e embaralha; com <paramref name="take"/>, limita a quantidade.</summary>
        public static List<int> Select(IEnumerable<ExerciseLevel> exercises, EJLPT userLevel, int? take = null, Random? rng = null)
        {
            var allowed = exercises.Where(e => JlptLevel.HasEnoughLevel(userLevel, e.Level)).Select(e => e.Id).ToList();
            allowed.ShuffleList(rng);
            return take.HasValue ? allowed.Take(take.Value).ToList() : allowed;
        }
    }
}
