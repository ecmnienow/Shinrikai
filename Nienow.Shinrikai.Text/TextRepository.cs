using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Core.Adaptive;

namespace Nienow.Shinrikai.Text
{
    public interface ITextRepository
    {
        Task<IReadOnlyList<TText>> ListAsync(CancellationToken ct = default);
        Task<TText?> GetAsync(int id, CancellationToken ct = default);
        Task<IReadOnlySet<int>> GetTextsWithExercisesAsync(CancellationToken ct = default);
        /// <summary>Exercícios de cada texto, pelo ID do texto (anotação adaptativa).</summary>
        Task<ILookup<int, ExerciseLevel>> ListExercisesAsync(CancellationToken ct = default);
        Task AddAsync(string title, string? level, string body, CancellationToken ct = default);
        Task UpdateAsync(int id, string title, string? level, string body, CancellationToken ct = default);
    }

    /// <summary>Port de DBText.cs.</summary>
    public sealed class TextRepository(IShinrikaiDb db) : ITextRepository
    {
        private readonly IShinrikaiDb _db = db;

        public Task<IReadOnlyList<TText>> ListAsync(CancellationToken ct = default) =>
            _db.QueryAsync("SELECT * FROM TEXTS", Map, ct);

        public Task<TText?> GetAsync(int id, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync("SELECT * FROM TEXTS WHERE TXT_ID = @ID", Map, ct, ("@ID", id));

        public async Task<IReadOnlySet<int>> GetTextsWithExercisesAsync(CancellationToken ct = default)
        {
            var ids = await _db.QueryAsync("SELECT DISTINCT EXR_TXT_ID FROM EXERCISES WHERE EXR_TXT_ID IS NOT NULL",
                r => r.GetInt("EXR_TXT_ID"), ct);
            return new HashSet<int>(ids);
        }

        public async Task<ILookup<int, ExerciseLevel>> ListExercisesAsync(CancellationToken ct = default)
        {
            var rows = await _db.QueryAsync("SELECT EXR_TXT_ID, EXR_ID, EXR_LEVEL FROM EXERCISES WHERE EXR_TXT_ID IS NOT NULL",
                r => new KeyValuePair<int, ExerciseLevel>(r.GetInt("EXR_TXT_ID"), new ExerciseLevel(r.GetInt("EXR_ID"), JlptLevel.Parse(r.GetNullableString("EXR_LEVEL")))),
                ct);
            return rows.ToLookup(r => r.Key, r => r.Value);
        }

        public Task AddAsync(string title, string? level, string body, CancellationToken ct = default) =>
            _db.ExecuteAsync(
                "INSERT INTO TEXTS (TXT_ID, TXT_TITLE, TXT_LEVEL, TXT_BODY) VALUES (GEN_ID(TEXTS_ID_GEN, 1), @TTL, @LVL, @BODY)",
                ct, ("@TTL", title), ("@LVL", level), ("@BODY", body));

        public Task UpdateAsync(int id, string title, string? level, string body, CancellationToken ct = default) =>
            _db.ExecuteAsync(
                "UPDATE TEXTS SET TXT_TITLE = @TTL, TXT_LEVEL = @LVL, TXT_BODY = @BODY WHERE TXT_ID = @ID",
                ct, ("@ID", id), ("@TTL", title), ("@LVL", level), ("@BODY", body));

        private static TText Map(DbDataReader r) =>
            new TText
            {
                Index = r.GetInt("TXT_ID"),
                Title = r.GetNullableString("TXT_TITLE") ?? string.Empty,
                Level = JlptLevel.Parse(r.GetNullableString("TXT_LEVEL")),
                Body = r.GetNullableString("TXT_BODY") ?? string.Empty,
            };
    }
}
