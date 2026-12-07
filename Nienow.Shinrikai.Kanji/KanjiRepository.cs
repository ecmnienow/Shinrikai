using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Core.Adaptive;

namespace Nienow.Shinrikai.Kanji
{
    public interface IKanjiRepository
    {
        Task<IReadOnlyList<TKanji>> GetKanjisAsync(IReadOnlyList<string?>? levels, CancellationToken ct = default);
        Task<IReadOnlyList<TKanji>> GetMistakesAsync(int userId, IReadOnlyList<string?>? levels, CancellationToken ct = default);
        Task<IReadOnlyList<TKanji>> GetByIdsAsync(IReadOnlyList<int> ids, CancellationToken ct = default);
        Task<TKanji?> GetByLetterAsync(string letter, CancellationToken ct = default);
        Task<byte[]?> GetImageAsync(int id, CancellationToken ct = default);
        Task<IReadOnlyList<VocabularyForm>> GetVocabularyFormsAsync(CancellationToken ct = default);
        Task AddAsync(TKanji kanji, CancellationToken ct = default);
        Task UpdateAsync(TKanji kanji, CancellationToken ct = default);
    }

    /// <summary>Port de DBKanji.cs.</summary>
    public sealed class KanjiRepository(IShinrikaiDb db) : IKanjiRepository
    {
        private const string Select = @"
            SELECT KNJ_ID, KNJ_KANJI, KNJ_KANA, KNJ_ROMAJI, KNJ_JLPT, KNJ_INFO,
              (CASE WHEN KNJ_IMAGE IS NOT NULL THEN 'T' ELSE 'F' END) HAS_IMAGE
            FROM KANJI";

        private readonly IShinrikaiDb _db = db;

        public Task<IReadOnlyList<TKanji>> GetKanjisAsync(IReadOnlyList<string?>? levels, CancellationToken ct = default)
        {
            var parameters = new List<(string Name, object? Value)>();
            var levelFilter = LevelFilter(levels, parameters);
            var where = levelFilter.Length > 0 ? " WHERE " + levelFilter : "";
            return _db.QueryAsync(Select + where, Map, ct, parameters.ToArray());
        }

        public Task<IReadOnlyList<TKanji>> GetMistakesAsync(int userId, IReadOnlyList<string?>? levels, CancellationToken ct = default)
        {
            var parameters = new List<(string Name, object? Value)> { ("@USR", userId) };
            var levelFilter = LevelFilter(levels, parameters);
            var levelCondition = levelFilter.Length > 0 ? " AND " + levelFilter : "";

            return _db.QueryAsync(Select + @"
                LEFT OUTER JOIN KAN_MONITOR ON KMN_KNJ_ID = KNJ_ID
                WHERE KMN_COUNTER > 0 AND KMN_USR_ID = @USR" + levelCondition,
                Map, ct, parameters.ToArray());
        }

        public async Task<IReadOnlyList<TKanji>> GetByIdsAsync(IReadOnlyList<int> ids, CancellationToken ct = default)
        {
            if (ids.Count == 0)
                return new List<TKanji>();

            var parameters = new List<(string Name, object? Value)>();
            var inSql = DbExtensions.InClause(ids, parameters);
            return await _db.QueryAsync($"{Select} WHERE KNJ_ID IN ({inSql})", Map, ct, parameters.ToArray());
        }

        public Task<TKanji?> GetByLetterAsync(string letter, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync(Select + " WHERE KNJ_KANJI = @KNJ", Map, ct, ("@KNJ", letter));

        public async Task<byte[]?> GetImageAsync(int id, CancellationToken ct = default) =>
            await _db.ScalarAsync("SELECT KNJ_IMAGE FROM KANJI WHERE KNJ_ID = @ID", ct, ("@ID", id)) as byte[];

        /// <summary>Cada forma em kanji (sem repetir) das palavras do vocabulário, com o kana da palavra.</summary>
        public async Task<IReadOnlyList<VocabularyForm>> GetVocabularyFormsAsync(CancellationToken ct = default)
        {
            var words = await _db.QueryAsync(@"
                SELECT VCB_ID, VCB_KANA, VCB_KANJI_1, VCB_KANJI_2, VCB_KANJI_3
                FROM VOCABULARY
                WHERE VCB_KANJI_1 IS NOT NULL OR VCB_KANJI_2 IS NOT NULL OR VCB_KANJI_3 IS NOT NULL",
                ReadForms, ct);

            var forms = new List<VocabularyForm>();
            foreach (var wordForms in words)
                forms.AddRange(wordForms);
            return forms;
        }

        public Task AddAsync(TKanji kanji, CancellationToken ct = default)
        {
            var parameters = Parameters(kanji);
            parameters.Add(("@IMG", kanji.Image));

            return _db.ExecuteAsync(@"
                INSERT INTO KANJI (KNJ_ID, KNJ_KANJI, KNJ_KANA, KNJ_ROMAJI, KNJ_JLPT, KNJ_INFO, KNJ_IMAGE)
                VALUES (GEN_ID(KANJI_ID_GEN, 1), @KNJ, @KAN, @RMJ, @LVL, @INF, @IMG)",
                ct, parameters.ToArray());
        }

        /// <summary>A imagem só é trocada quando uma nova foi enviada.</summary>
        public Task UpdateAsync(TKanji kanji, CancellationToken ct = default)
        {
            var parameters = Parameters(kanji);
            parameters.Add(("@ID", kanji.ID));

            var imageSet = "";
            if ((kanji.Image?.Length ?? 0) > 0)
            {
                imageSet = ", KNJ_IMAGE = @IMG";
                parameters.Add(("@IMG", kanji.Image));
            }

            return _db.ExecuteAsync($@"
                UPDATE KANJI SET
                  KNJ_KANJI = @KNJ, KNJ_KANA = @KAN, KNJ_ROMAJI = @RMJ, KNJ_JLPT = @LVL, KNJ_INFO = @INF{imageSet}
                WHERE KNJ_ID = @ID",
                ct, parameters.ToArray());
        }

        /// <summary>
        /// "UPPER(KNJ_JLPT) IN (...)", mais os kanjis sem nível quando <paramref name="levels"/> tem null;
        /// vazio quando <paramref name="levels"/> é null (sem filtro).
        /// </summary>
        private static string LevelFilter(IReadOnlyList<string?>? levels, List<(string Name, object? Value)> parameters)
        {
            if (levels == null)
                return "";
            var filter = $"UPPER(KNJ_JLPT) IN ({DbExtensions.InClause(levels.Where(l => l != null), parameters, "lvl")})";
            return levels.Contains(null) ? $"({filter} OR KNJ_JLPT IS NULL)" : filter;
        }

        private static List<(string Name, object? Value)> Parameters(TKanji kanji)
        {
            var parameters = new List<(string Name, object? Value)>
            {
                ("@KNJ", kanji.KanjiLetter),
                ("@KAN", kanji.Kana),
                ("@RMJ", kanji.Romaji),
                ("@LVL", JlptLevel.Normalize(kanji.JLPT)),
                ("@INF", kanji.Info == "none" ? null : kanji.Info),
            };
            return parameters;
        }

        private static List<VocabularyForm> ReadForms(DbDataReader r)
        {
            var forms = new List<VocabularyForm>();
            var kana = r.GetNullableString("VCB_KANA");
            if (string.IsNullOrWhiteSpace(kana))
                return forms;

            foreach (var column in new[] { "VCB_KANJI_1", "VCB_KANJI_2", "VCB_KANJI_3" })
            {
                var written = r.GetNullableString(column);
                if (string.IsNullOrWhiteSpace(written))
                    continue;

                var form = new VocabularyForm(r.GetInt("VCB_ID"), kana.Trim(), written.Trim());
                if (!forms.Contains(form))
                    forms.Add(form);
            }
            return forms;
        }

        private static TKanji Map(DbDataReader r) =>
            new TKanji
            {
                ID = r.GetInt("KNJ_ID"),
                KanjiLetter = r.GetNullableString("KNJ_KANJI"),
                Kana = r.GetNullableString("KNJ_KANA"),
                Romaji = r.GetNullableString("KNJ_ROMAJI"),
                JLPT = JlptLevel.Normalize(r.GetNullableString("KNJ_JLPT")),
                Info = r.GetNullableString("KNJ_INFO"),
                HasImage = r.GetFlag("HAS_IMAGE"),
            };
    }
}
