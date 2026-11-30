using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;

namespace Nienow.Shinrikai.Grammar
{
    public interface IGrammarRepository
    {
        /// <summary>Todos os conteúdos, na ordem de DBGrammar.ListGrammars (sem requisitos primeiro).</summary>
        Task<IReadOnlyList<TGrammar>> ListAsync(CancellationToken ct = default);
        /// <summary>DBGrammar.ListGrammars(jlpt), usado no cadastro para escolher pré-requisitos.</summary>
        Task<IReadOnlyList<GrammarSummary>> ListByLevelAsync(EJLPT? level, CancellationToken ct = default);
        Task<TGrammar?> GetAsync(int id, CancellationToken ct = default);
        Task<IReadOnlySet<int>> GetGrammarsWithExercisesAsync(CancellationToken ct = default);
        /// <summary>Exercícios de cada gramática, pelo ID da gramática (anotação adaptativa).</summary>
        Task<ILookup<int, ExerciseLevel>> ListExercisesAsync(CancellationToken ct = default);
        Task AddAsync(string title, string? level, string body, int[] requisites, CancellationToken ct = default);
        Task UpdateAsync(int id, string title, string? level, string body, int[] requisites, CancellationToken ct = default);
    }

    /// <summary>Port de DBGrammar.cs.</summary>
    public sealed class GrammarRepository(IShinrikaiDb db) : IGrammarRepository
    {
        private const string OrderBy = " ORDER BY (CASE WHEN GRM_REQUISITES IS NULL THEN 0 ELSE 1 END), GRM_REQUISITES, 1";

        private readonly IShinrikaiDb _db = db;

        public Task<IReadOnlyList<TGrammar>> ListAsync(CancellationToken ct = default) =>
            _db.QueryAsync("SELECT * FROM GRAMMAR" + OrderBy, Map, ct);

        public Task<IReadOnlyList<GrammarSummary>> ListByLevelAsync(EJLPT? level, CancellationToken ct = default)
        {
            var where = "";
            var parameters = new List<(string Name, object? Value)>();
            if (level == EJLPT.None || level == EJLPT.N5)
            {
                where = " WHERE GRM_LEVEL IS NULL OR UPPER(GRM_LEVEL) = 'N5'";
            }
            else if (level != null)
            {
                where = " WHERE UPPER(GRM_LEVEL) = @LVL";
                parameters.Add(("@LVL", level.Value.ToString().ToUpperInvariant()));
            }

            return _db.QueryAsync($"SELECT GRM_ID, GRM_TITLE FROM GRAMMAR{where}{OrderBy}",
                r => new GrammarSummary(r.GetInt("GRM_ID"), r.GetNullableString("GRM_TITLE") ?? ""),
                ct, parameters.ToArray());
        }

        public Task<TGrammar?> GetAsync(int id, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync("SELECT * FROM GRAMMAR WHERE GRM_ID = @ID", Map, ct, ("@ID", id));

        public async Task<IReadOnlySet<int>> GetGrammarsWithExercisesAsync(CancellationToken ct = default)
        {
            var ids = await _db.QueryAsync("SELECT DISTINCT EXR_GRM_ID FROM EXERCISES WHERE EXR_GRM_ID IS NOT NULL",
                r => r.GetInt("EXR_GRM_ID"), ct);
            return new HashSet<int>(ids);
        }

        public async Task<ILookup<int, ExerciseLevel>> ListExercisesAsync(CancellationToken ct = default)
        {
            var rows = await _db.QueryAsync("SELECT EXR_GRM_ID, EXR_ID, EXR_LEVEL FROM EXERCISES WHERE EXR_GRM_ID IS NOT NULL",
                r => new KeyValuePair<int, ExerciseLevel>(r.GetInt("EXR_GRM_ID"), new ExerciseLevel(r.GetInt("EXR_ID"), JlptLevel.Parse(r.GetNullableString("EXR_LEVEL")))),
                ct);
            return rows.ToLookup(r => r.Key, r => r.Value);
        }

        public Task AddAsync(string title, string? level, string body, int[] requisites, CancellationToken ct = default) =>
            _db.ExecuteAsync(@"
                INSERT INTO GRAMMAR (GRM_ID, GRM_TITLE, GRM_LEVEL, GRM_BODY, GRM_REQUISITES)
                VALUES (GEN_ID(GRAMMAR_ID_GEN, 1), @TTL, @LVL, @BODY, @REQ)",
                ct, ("@TTL", title), ("@LVL", level), ("@BODY", body), ("@REQ", FormatRequisites(requisites)));

        public Task UpdateAsync(int id, string title, string? level, string body, int[] requisites, CancellationToken ct = default) =>
            _db.ExecuteAsync(
                "UPDATE GRAMMAR SET GRM_TITLE = @TTL, GRM_LEVEL = @LVL, GRM_BODY = @BODY, GRM_REQUISITES = @REQ WHERE GRM_ID = @ID",
                ct, ("@ID", id), ("@TTL", title), ("@LVL", level), ("@BODY", body), ("@REQ", FormatRequisites(requisites)));

        /// <summary>
        /// "001;002;010", como o AddGrammar original (o UpdateGrammar gravava sem zeros; os dois são
        /// lidos igual). A ordem do mapa usa GRM_REQUISITES, por isso os zeros à esquerda.
        /// </summary>
        public static string? FormatRequisites(int[] requisites)
        {
            if (requisites.Length == 0)
                return null;
            return string.Join(";", requisites.Select(r => r.ToString("000")));
        }

        private static TGrammar Map(DbDataReader r)
        {
            var raw = r.GetNullableString("GRM_REQUISITES");
            return new TGrammar
            {
                Index = r.GetInt("GRM_ID"),
                Title = r.GetNullableString("GRM_TITLE") ?? string.Empty,
                // Como no original: nível nulo é tratado como N5.
                Level = JlptLevel.Parse(r.GetNullableString("GRM_LEVEL"), EJLPT.N5),
                Body = r.GetNullableString("GRM_BODY") ?? string.Empty,
                RawRequisites = raw,
                Requisites = AdaptiveMap.ParseRequisites(raw).ToArray(),
            };
        }
    }
}
