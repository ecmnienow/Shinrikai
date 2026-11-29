using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Vocabulary
{
    /// <summary>Cadastro de assuntos: nome obrigatório e único; só exclui assunto sem palavras.</summary>
    public sealed class SubjectService(ISubjectRepository repository)
    {
        /// <summary>Tamanho da coluna SBJ_NAME (VARCHAR(150)).</summary>
        public const int MaxNameLength = 150;

        private readonly ISubjectRepository _repository = repository;

        public Task<IReadOnlyList<Subject>> ListAsync(CancellationToken ct = default) => _repository.GetAllAsync(ct);

        public Task<Subject?> GetAsync(int id, CancellationToken ct = default) => _repository.GetByIdAsync(id, ct);

        public static Response Validate(string? name)
        {
            if (string.IsNullOrWhiteSpace(name))
                return Response.Fail("Informe o nome do assunto.");
            if (name.Trim().Length > MaxNameLength)
                return Response.Fail($"O nome do assunto pode ter no máximo {MaxNameLength} caracteres.");
            return Response.Ok();
        }

        /// <summary>Id 0 cadastra; senão altera.</summary>
        public async Task<Response> SaveAsync(Subject subject, CancellationToken ct = default)
        {
            var validation = Validate(subject.Name);
            if (!validation.OK)
                return validation;

            var clean = new Subject(subject.Id, subject.Name.Trim());
            var sameName = await _repository.GetByNameAsync(clean.Name, ct);
            if (sameName != null && sameName.Id != clean.Id)
                return Response.Fail("Já existe um assunto com este nome.");

            if (clean.Id == 0)
            {
                await _repository.AddAsync(clean, ct);
                return Response.Ok("Assunto cadastrado com sucesso!");
            }

            if (await _repository.GetByIdAsync(clean.Id, ct) == null)
                return Response.Fail("Assunto não encontrado.");

            await _repository.UpdateAsync(clean, ct);
            return Response.Ok("Assunto alterado com sucesso!");
        }

        public async Task<Response> DeleteAsync(int id, CancellationToken ct = default)
        {
            if (await _repository.GetByIdAsync(id, ct) == null)
                return Response.Fail("Assunto não encontrado.");

            var words = await _repository.CountWordsAsync(id, ct);
            if (words > 0)
                return Response.Fail($"Este assunto não pode ser excluído: {words} palavra(s) o utilizam.");

            await _repository.DeleteAsync(id, ct);
            return Response.Ok("Assunto excluído com sucesso!");
        }
    }
}
