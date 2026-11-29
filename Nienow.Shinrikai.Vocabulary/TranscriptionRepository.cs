using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Vocabulary
{
    public interface ITranscriptionRepository
    {
        Task<IReadOnlyList<Subject>> GetSubjectsAsync(CancellationToken ct = default);
        Task<IReadOnlyList<TWord>> GetVocabularyBySubjectAsync(int subjectId, CancellationToken ct = default);
        Task<IReadOnlyList<TWord>> GetMistakesAsync(int userId, int subjectId, CancellationToken ct = default);
        Task<IReadOnlyList<TWord>> GetWordsAsync(IReadOnlyList<int> ids, CancellationToken ct = default);
        Task<IReadOnlyList<TWord>> SearchKanjiWordAsync(string term, CancellationToken ct = default);
    }

    /// <summary>Port de DBTranscription.cs (monitor em TRL_MONITOR).</summary>
    public sealed class TranscriptionRepository(IShinrikaiDb db) : ITranscriptionRepository
    {
        private const string HasKanji = "(VCB_KANJI_1 IS NOT NULL OR VCB_KANJI_2 IS NOT NULL OR VCB_KANJI_3 IS NOT NULL)";

        private readonly IShinrikaiDb _db = db;

        /// <summary>Só assuntos com alguma palavra que tenha kanji na possibilidade daquele assunto.</summary>
        public Task<IReadOnlyList<Subject>> GetSubjectsAsync(CancellationToken ct = default) =>
            _db.QueryAsync(@"
                SELECT SBJ_ID, SBJ_NAME
                FROM SUBJECTS
                WHERE (SELECT COUNT(*)
                       FROM VOCABULARY
                       WHERE (VCB_SBJ_ID_1 = SBJ_ID AND VCB_KANJI_1 IS NOT NULL) OR
                             (VCB_SBJ_ID_2 = SBJ_ID AND VCB_KANJI_2 IS NOT NULL) OR
                             (VCB_SBJ_ID_3 = SBJ_ID AND VCB_KANJI_3 IS NOT NULL)) > 0
                ORDER BY SBJ_NAME",
                VocabularyRepository.MapSubject, ct);

        public Task<IReadOnlyList<TWord>> GetVocabularyBySubjectAsync(int subjectId, CancellationToken ct = default) =>
            _db.QueryAsync(
                $"{VocabularyRepository.SelectWord} WHERE {HasKanji} AND {VocabularyRepository.SubjectFilter}",
                VocabularyRepository.Map, ct, ("@SBJ", subjectId));

        public Task<IReadOnlyList<TWord>> GetMistakesAsync(int userId, int subjectId, CancellationToken ct = default) =>
            _db.QueryAsync($@"{VocabularyRepository.SelectWord}
                LEFT OUTER JOIN TRL_MONITOR ON TMN_VCB_ID = VCB_ID
                WHERE {HasKanji} AND TMN_COUNTER > 0 AND TMN_USR_ID = @USR AND {VocabularyRepository.SubjectFilter}",
                VocabularyRepository.Map, ct, ("@USR", userId), ("@SBJ", subjectId));

        public Task<IReadOnlyList<TWord>> GetWordsAsync(IReadOnlyList<int> ids, CancellationToken ct = default) =>
            VocabularyRepository.GetWordsAsync(_db, ids, ct);

        /// <summary>TranscriptionController.SearchKanjiWord: busca por kanji ou por tradução (com kanji).</summary>
        public Task<IReadOnlyList<TWord>> SearchKanjiWordAsync(string term, CancellationToken ct = default) =>
            _db.QueryAsync(VocabularyRepository.SelectWord + @"
                WHERE VCB_KANJI_1 LIKE @TERM OR VCB_KANJI_2 LIKE @TERM OR VCB_KANJI_3 LIKE @TERM
                   OR (VCB_TRANSLATION_1 LIKE @TERM AND VCB_KANJI_1 IS NOT NULL)
                   OR (VCB_TRANSLATION_2 LIKE @TERM AND VCB_KANJI_2 IS NOT NULL)
                   OR (VCB_TRANSLATION_3 LIKE @TERM AND VCB_KANJI_3 IS NOT NULL)",
                VocabularyRepository.Map, ct, ("@TERM", $"%{term}%"));
    }
}
