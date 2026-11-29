using System.Collections.Generic;
using System.Data.Common;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Core.Adaptive;

namespace Nienow.Shinrikai.Exercises
{
    public interface IExerciseRepository
    {
        Task<IReadOnlyList<ExerciseLevel>> ListAllAsync(CancellationToken ct = default);
        Task<IReadOnlyList<ExerciseLevel>> ListAsync(int grammarId, int textId, CancellationToken ct = default);
        Task<TExercise?> GetAsync(int id, CancellationToken ct = default);
        Task AddAsync(TExercise exercise, CancellationToken ct = default);
        Task UpdateAsync(TExercise exercise, CancellationToken ct = default);
    }

    /// <summary>Port de DBExercise.cs.</summary>
    public sealed class ExerciseRepository(IShinrikaiDb db) : IExerciseRepository
    {
        private readonly IShinrikaiDb _db = db;

        /// <summary>ListAllExercises: exercícios gerais e de gramática (os de texto ficam de fora).</summary>
        public Task<IReadOnlyList<ExerciseLevel>> ListAllAsync(CancellationToken ct = default) =>
            _db.QueryAsync("SELECT EXR_ID, EXR_LEVEL FROM EXERCISES WHERE EXR_TXT_ID IS NULL", MapLevel, ct);

        /// <summary>Exercícios de uma gramática (se <paramref name="grammarId"/> &gt; 0) ou de um texto.</summary>
        public Task<IReadOnlyList<ExerciseLevel>> ListAsync(int grammarId, int textId, CancellationToken ct = default)
        {
            if (grammarId > 0)
                return _db.QueryAsync("SELECT EXR_ID, EXR_LEVEL FROM EXERCISES WHERE EXR_GRM_ID = @ID", MapLevel, ct, ("@ID", grammarId));
            return _db.QueryAsync("SELECT EXR_ID, EXR_LEVEL FROM EXERCISES WHERE EXR_TXT_ID = @ID", MapLevel, ct, ("@ID", textId));
        }

        public Task<TExercise?> GetAsync(int id, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync("SELECT * FROM EXERCISES WHERE EXR_ID = @ID", Map, ct, ("@ID", id));

        public Task AddAsync(TExercise exercise, CancellationToken ct = default) =>
            _db.ExecuteAsync(@"
                INSERT INTO EXERCISES (EXR_ID, EXR_GRM_ID, EXR_TXT_ID, EXR_TEXT,
                                       EXR_OPTION_1, EXR_OPTION_2, EXR_OPTION_3, EXR_OPTION_4, EXR_RIGHT, EXR_LEVEL)
                VALUES (GEN_ID(EXERCISES_ID_GEN, 1), @GRM, @TXT, @QST, @OP1, @OP2, @OP3, @OP4, @RGT, @LVL)",
                ct, Parameters(exercise).ToArray());

        public Task UpdateAsync(TExercise exercise, CancellationToken ct = default)
        {
            var parameters = Parameters(exercise);
            parameters.Add(("@ID", exercise.ID));

            return _db.ExecuteAsync(@"
                UPDATE EXERCISES SET
                  EXR_GRM_ID = @GRM, EXR_TXT_ID = @TXT, EXR_TEXT = @QST,
                  EXR_OPTION_1 = @OP1, EXR_OPTION_2 = @OP2, EXR_OPTION_3 = @OP3, EXR_OPTION_4 = @OP4,
                  EXR_RIGHT = @RGT, EXR_LEVEL = @LVL
                WHERE EXR_ID = @ID",
                ct, parameters.ToArray());
        }

        private static List<(string Name, object? Value)> Parameters(TExercise e)
        {
            var parameters = new List<(string Name, object? Value)>
            {
                ("@GRM", e.GrammarId > 0 ? e.GrammarId : null),
                ("@TXT", e.TextId > 0 ? e.TextId : null),
                ("@QST", e.Question),
                ("@OP1", e.Option1),
                ("@OP2", e.Option2),
                ("@OP3", e.Option3),
                ("@OP4", e.Option4),
                ("@RGT", e.RightAnswer),
                ("@LVL", e.Level.ToString()),
            };
            return parameters;
        }

        private static ExerciseLevel MapLevel(DbDataReader r) =>
            new ExerciseLevel(r.GetInt("EXR_ID"), JlptLevel.Parse(r.GetNullableString("EXR_LEVEL")));

        private static TExercise Map(DbDataReader r) =>
            new TExercise
            {
                ID = r.GetInt("EXR_ID"),
                GrammarId = r.GetInt("EXR_GRM_ID"),
                TextId = r.GetInt("EXR_TXT_ID"),
                Question = r.GetNullableString("EXR_TEXT") ?? string.Empty,
                Option1 = r.GetNullableString("EXR_OPTION_1") ?? string.Empty,
                Option2 = r.GetNullableString("EXR_OPTION_2") ?? string.Empty,
                Option3 = r.GetNullableString("EXR_OPTION_3") ?? string.Empty,
                Option4 = r.GetNullableString("EXR_OPTION_4") ?? string.Empty,
                RightAnswer = r.GetInt("EXR_RIGHT"),
                Level = JlptLevel.Parse(r.GetNullableString("EXR_LEVEL")),
            };
    }
}
