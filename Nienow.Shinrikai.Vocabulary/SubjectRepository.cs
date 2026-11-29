using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Vocabulary
{
    public interface ISubjectRepository
    {
        Task<IReadOnlyList<Subject>> GetAllAsync(CancellationToken ct = default);
        Task<Subject?> GetByIdAsync(int id, CancellationToken ct = default);
        Task<Subject?> GetByNameAsync(string name, CancellationToken ct = default);
        Task<int> CountWordsAsync(int id, CancellationToken ct = default);
        Task AddAsync(Subject subject, CancellationToken ct = default);
        Task UpdateAsync(Subject subject, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    /// <summary>Acesso à tabela SUBJECTS.</summary>
    public sealed class SubjectRepository(IShinrikaiDb db) : ISubjectRepository
    {
        private const string Select = "SELECT SBJ_ID, SBJ_NAME FROM SUBJECTS";

        private readonly IShinrikaiDb _db = db;

        public Task<IReadOnlyList<Subject>> GetAllAsync(CancellationToken ct = default) =>
            _db.QueryAsync(Select + " ORDER BY SBJ_NAME", VocabularyRepository.MapSubject, ct);

        public Task<Subject?> GetByIdAsync(int id, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync(Select + " WHERE SBJ_ID = @ID", VocabularyRepository.MapSubject, ct, ("@ID", id));

        /// <summary>Sem diferenciar maiúsculas, para não deixar cadastrar "Animais" e "animais".</summary>
        public Task<Subject?> GetByNameAsync(string name, CancellationToken ct = default) =>
            _db.QuerySingleOrDefaultAsync(Select + " WHERE UPPER(SBJ_NAME) = UPPER(@NAME)", VocabularyRepository.MapSubject, ct, ("@NAME", name));

        /// <summary>Quantas palavras usam o assunto em qualquer uma das 3 possibilidades.</summary>
        public async Task<int> CountWordsAsync(int id, CancellationToken ct = default)
        {
            var count = await _db.ScalarAsync(
                "SELECT COUNT(*) FROM VOCABULARY WHERE VCB_SBJ_ID_1 = @ID OR VCB_SBJ_ID_2 = @ID OR VCB_SBJ_ID_3 = @ID",
                ct, ("@ID", id));
            return Convert.ToInt32(count);
        }

        public Task AddAsync(Subject subject, CancellationToken ct = default) =>
            _db.ExecuteAsync("INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (GEN_ID(SUBJECTS_ID_GEN, 1), @NAME)",
                ct, ("@NAME", subject.Name));

        public Task UpdateAsync(Subject subject, CancellationToken ct = default) =>
            _db.ExecuteAsync("UPDATE SUBJECTS SET SBJ_NAME = @NAME WHERE SBJ_ID = @ID",
                ct, ("@NAME", subject.Name), ("@ID", subject.Id));

        public Task DeleteAsync(int id, CancellationToken ct = default) =>
            _db.ExecuteAsync("DELETE FROM SUBJECTS WHERE SBJ_ID = @ID", ct, ("@ID", id));
    }
}
