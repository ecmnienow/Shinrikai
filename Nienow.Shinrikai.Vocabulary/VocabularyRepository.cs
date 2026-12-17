using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Vocabulary
{
    public enum VocabularyMedia { Image, Audio }

    public interface IVocabularyRepository
    {
        Task<IReadOnlyList<Subject>> GetSubjectsAsync(CancellationToken ct = default);
        Task<IReadOnlyList<TWord>> GetVocabularyBySubjectAsync(int subjectId, CancellationToken ct = default);
        Task<IReadOnlyList<TWord>> GetMistakesAsync(int userId, int subjectId, MonitorTable monitor, CancellationToken ct = default);
        Task<IReadOnlyList<TWord>> GetWordsAsync(IReadOnlyList<int> ids, CancellationToken ct = default);
        Task<TWord?> GetWordAsync(int id, CancellationToken ct = default);
        Task<TWord?> GetWordByKanaAsync(string kana, CancellationToken ct = default);
        Task<byte[]?> GetMediaAsync(int wordId, VocabularyMedia media, int slot, CancellationToken ct = default);
        Task AddWordAsync(TWord word, CancellationToken ct = default);
        Task UpdateWordAsync(TWord word, CancellationToken ct = default);
        Task<IReadOnlyList<TWord>> GetAllAsync(CancellationToken ct = default);
    }

    /// <summary>Port de DBVocabulary.cs.</summary>
    public sealed class VocabularyRepository(IShinrikaiDb db) : IVocabularyRepository
    {
        internal const string SelectWord = @"
            SELECT VCB_ID, VCB_SBJ_ID_1, VCB_SBJ_ID_2, VCB_SBJ_ID_3,
              (SELECT SBJ_NAME FROM SUBJECTS WHERE SBJ_ID = VCB_SBJ_ID_1) SUBJECT_1,
              (SELECT SBJ_NAME FROM SUBJECTS WHERE SBJ_ID = VCB_SBJ_ID_2) SUBJECT_2,
              (SELECT SBJ_NAME FROM SUBJECTS WHERE SBJ_ID = VCB_SBJ_ID_3) SUBJECT_3,
              VCB_KANA, VCB_ROMAJI, VCB_TRANSLATION_1, VCB_TRANSLATION_2, VCB_TRANSLATION_3,
              VCB_KANJI_1, VCB_KANJI_2, VCB_KANJI_3,
              (CASE WHEN VCB_IMAGE_1 IS NOT NULL THEN 'T' ELSE 'F' END) IMG1,
              (CASE WHEN VCB_IMAGE_2 IS NOT NULL THEN 'T' ELSE 'F' END) IMG2,
              (CASE WHEN VCB_IMAGE_3 IS NOT NULL THEN 'T' ELSE 'F' END) IMG3,
              (CASE WHEN VCB_AUDIO_1 IS NOT NULL THEN 'T' ELSE 'F' END) AUD1,
              (CASE WHEN VCB_AUDIO_2 IS NOT NULL THEN 'T' ELSE 'F' END) AUD2,
              (CASE WHEN VCB_AUDIO_3 IS NOT NULL THEN 'T' ELSE 'F' END) AUD3
            FROM VOCABULARY";

        internal const string SubjectFilter = "(VCB_SBJ_ID_1 = @SBJ OR VCB_SBJ_ID_2 = @SBJ OR VCB_SBJ_ID_3 = @SBJ)";

        private static readonly string[] MediaColumns =
        {
            "VCB_IMAGE_1", "VCB_IMAGE_2", "VCB_IMAGE_3", "VCB_AUDIO_1", "VCB_AUDIO_2", "VCB_AUDIO_3"
        };

        private readonly IShinrikaiDb _db = db;

        public Task<IReadOnlyList<Subject>> GetSubjectsAsync(CancellationToken ct = default) =>
            _db.QueryAsync("SELECT SBJ_ID, SBJ_NAME FROM SUBJECTS ORDER BY SBJ_NAME", MapSubject, ct);

        /// <summary>Modo normal: as palavras do assunto (o original filtrava em memória).</summary>
        public Task<IReadOnlyList<TWord>> GetVocabularyBySubjectAsync(int subjectId, CancellationToken ct = default) =>
            _db.QueryAsync($"{SelectWord} WHERE {SubjectFilter}", Map, ct, ("@SBJ", subjectId));

        /// <summary>Modo "Refazer erradas": palavras com VMN_COUNTER &gt; 0 para o aluno na modalidade de <paramref name="monitor"/>.</summary>
        public Task<IReadOnlyList<TWord>> GetMistakesAsync(int userId, int subjectId, MonitorTable monitor, CancellationToken ct = default) =>
            _db.QueryAsync($@"{SelectWord}
                LEFT OUTER JOIN VOC_MONITOR ON VMN_VCB_ID = VCB_ID
                WHERE VMN_COUNTER > 0 AND VMN_USR_ID = @USR AND VMN_MODE = @MODE AND {SubjectFilter}",
                Map, ct, ("@USR", userId), ("@MODE", monitor.Mode), ("@SBJ", subjectId));

        public Task<IReadOnlyList<TWord>> GetWordsAsync(IReadOnlyList<int> ids, CancellationToken ct = default) =>
            GetWordsAsync(_db, ids, ct);

        public Task<TWord?> GetWordAsync(int id, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync(SelectWord + " WHERE VCB_ID = @ID", Map, ct, ("@ID", id));

        public Task<TWord?> GetWordByKanaAsync(string kana, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync(SelectWord + " WHERE VCB_KANA = @KAN", Map, ct, ("@KAN", kana));

        public async Task<byte[]?> GetMediaAsync(int wordId, VocabularyMedia media, int slot, CancellationToken ct = default)
        {
            if (slot < 1 || slot > 3)
                throw new ArgumentOutOfRangeException(nameof(slot));

            // Nome de coluna de um conjunto fechado (enum + 1..3), nunca de entrada livre.
            var column = (media == VocabularyMedia.Image ? "VCB_IMAGE_" : "VCB_AUDIO_") + slot;
            return await _db.ScalarAsync($"SELECT {column} FROM VOCABULARY WHERE VCB_ID = @ID", ct, ("@ID", wordId)) as byte[];
        }

        public Task AddWordAsync(TWord word, CancellationToken ct = default)
        {
            var parameters = WordParameters(word);
            var media = Media(word);
            for (var i = 0; i < MediaColumns.Length; i++)
                parameters.Add(($"@{MediaColumns[i]}", media[i]));

            return _db.ExecuteAsync($@"
                INSERT INTO VOCABULARY (
                  VCB_ID, VCB_KANA, VCB_ROMAJI, VCB_KANJI_1, VCB_KANJI_2, VCB_KANJI_3,
                  VCB_SBJ_ID_1, VCB_SBJ_ID_2, VCB_SBJ_ID_3,
                  VCB_TRANSLATION_1, VCB_TRANSLATION_2, VCB_TRANSLATION_3,
                  {string.Join(", ", MediaColumns)}
                ) VALUES (
                  GEN_ID(VOCABULARY_ID_GEN, 1), @KAN, @RMJ, @KNJ1, @KNJ2, @KNJ3,
                  @SBJ1, @SBJ2, @SBJ3, @WRD1, @WRD2, @WRD3,
                  @{string.Join(", @", MediaColumns)}
                )",
                ct, parameters.ToArray());
        }

        public Task UpdateWordAsync(TWord word, CancellationToken ct = default)
        {
            var parameters = WordParameters(word);
            parameters.Add(("@ID", word.ID));

            // Como no original: imagem e áudio só são trocados quando um arquivo novo foi enviado.
            var mediaSet = "";
            var media = Media(word);
            for (var i = 0; i < MediaColumns.Length; i++)
            {
                if ((media[i]?.Length ?? 0) == 0)
                    continue;
                mediaSet += $", {MediaColumns[i]} = @{MediaColumns[i]}";
                parameters.Add(($"@{MediaColumns[i]}", media[i]));
            }

            return _db.ExecuteAsync($@"
                UPDATE VOCABULARY SET
                  VCB_KANA = @KAN, VCB_ROMAJI = @RMJ, VCB_KANJI_1 = @KNJ1, VCB_KANJI_2 = @KNJ2, VCB_KANJI_3 = @KNJ3,
                  VCB_SBJ_ID_1 = @SBJ1, VCB_SBJ_ID_2 = @SBJ2, VCB_SBJ_ID_3 = @SBJ3,
                  VCB_TRANSLATION_1 = @WRD1, VCB_TRANSLATION_2 = @WRD2, VCB_TRANSLATION_3 = @WRD3{mediaSet}
                WHERE VCB_ID = @ID",
                ct, parameters.ToArray());
        }

        /// <summary>Vocabulário inteiro (usado pelo dicionário).</summary>
        public Task<IReadOnlyList<TWord>> GetAllAsync(CancellationToken ct = default) => _db.QueryAsync(SelectWord, Map, ct);

        internal static async Task<IReadOnlyList<TWord>> GetWordsAsync(IShinrikaiDb db, IReadOnlyList<int> ids, CancellationToken ct)
        {
            if (ids.Count == 0)
                return new List<TWord>();

            var parameters = new List<(string Name, object? Value)>();
            var inSql = DbExtensions.InClause(ids, parameters);
            return await db.QueryAsync($"{SelectWord} WHERE VCB_ID IN ({inSql})", Map, ct, parameters.ToArray());
        }

        internal static Subject MapSubject(DbDataReader r) =>
            new Subject(r.GetInt("SBJ_ID"), r.GetNullableString("SBJ_NAME") ?? "");

        internal static TWord Map(DbDataReader r) =>
            new TWord
            {
                ID = r.GetInt("VCB_ID"),
                SubjectID1 = r.GetInt("VCB_SBJ_ID_1"),
                SubjectID2 = r.GetInt("VCB_SBJ_ID_2"),
                SubjectID3 = r.GetInt("VCB_SBJ_ID_3"),
                Subject1 = r.GetNullableString("SUBJECT_1"),
                Subject2 = r.GetNullableString("SUBJECT_2"),
                Subject3 = r.GetNullableString("SUBJECT_3"),
                Kana = r.GetNullableString("VCB_KANA"),
                Romaji = r.GetNullableString("VCB_ROMAJI"),
                Word1 = r.GetNullableString("VCB_TRANSLATION_1"),
                Word2 = r.GetNullableString("VCB_TRANSLATION_2"),
                Word3 = r.GetNullableString("VCB_TRANSLATION_3"),
                KanjiWord1 = r.GetNullableString("VCB_KANJI_1"),
                KanjiWord2 = r.GetNullableString("VCB_KANJI_2"),
                KanjiWord3 = r.GetNullableString("VCB_KANJI_3"),
                HasImage1 = r.GetFlag("IMG1"),
                HasImage2 = r.GetFlag("IMG2"),
                HasImage3 = r.GetFlag("IMG3"),
                HasAudio1 = r.GetFlag("AUD1"),
                HasAudio2 = r.GetFlag("AUD2"),
                HasAudio3 = r.GetFlag("AUD3"),
            };

        private static List<(string Name, object? Value)> WordParameters(TWord word)
        {
            var parameters = new List<(string Name, object? Value)>
            {
                ("@KAN", word.Kana),
                ("@RMJ", word.Romaji),
                ("@KNJ1", word.KanjiWord1),
                ("@KNJ2", word.KanjiWord2),
                ("@KNJ3", word.KanjiWord3),
                ("@SBJ1", word.SubjectID1),
                ("@SBJ2", word.SubjectID2 == 0 ? null : word.SubjectID2),
                ("@SBJ3", word.SubjectID3 == 0 ? null : word.SubjectID3),
                ("@WRD1", word.Word1),
                ("@WRD2", word.Word2),
                ("@WRD3", word.Word3),
            };
            return parameters;
        }

        // Na mesma ordem de MediaColumns.
        private static byte[]?[] Media(TWord w) => new[] { w.Image1, w.Image2, w.Image3, w.Audio1, w.Audio2, w.Audio3 };
    }
}
