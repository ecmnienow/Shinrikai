using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Monitoring;

namespace Nienow.Shinrikai.Exercises
{
    /// <summary>Port de ExercisesManager.cs + ExercisesController.</summary>
    public sealed class ExercisesService(IExerciseRepository repository, IMonitorStore monitors, TimeProvider? clock = null)
    {
        private readonly IExerciseRepository _repository = repository;
        private readonly IMonitorStore _monitors = monitors;
        private readonly TimeProvider _clock = clock ?? TimeProvider.System;

        /// <summary>
        /// De uma gramática ou de um texto: todos os exercícios dele liberados para o nível,
        /// embaralhados. Sem nenhum dos dois: 10 exercícios gerais (técnica 4.4).
        /// </summary>
        public async Task<IReadOnlyList<int>> ListAsync(EJLPT userLevel, int grammarId, int textId, Random? rng = null, CancellationToken ct = default)
        {
            if (grammarId > 0 && textId > 0)
                throw new ArgumentException("Informe gramática ou texto, não os dois.");

            if (grammarId > 0 || textId > 0)
                return AdaptiveOrdering.Select(await _repository.ListAsync(grammarId, textId, ct), userLevel, null, rng);

            return AdaptiveOrdering.Select(await _repository.ListAllAsync(ct), userLevel, AdaptiveOrdering.AllExercisesTake, rng);
        }

        public async Task<ExerciseQuestion?> GetQuestionAsync(int id, CancellationToken ct = default)
        {
            var exercise = await _repository.GetAsync(id, ct);
            if (exercise == null)
                return null;

            var options = new List<ExerciseOption>();
            for (var i = 0; i < exercise.Options.Length; i++)
                options.Add(new ExerciseOption(i + 1, exercise.Options[i]));
            return new ExerciseQuestion(exercise.ID, exercise.Question, options);
        }

        public Task<TExercise?> GetAsync(int id, CancellationToken ct = default) => _repository.GetAsync(id, ct);

        /// <summary>
        /// ExercisesManager.CheckAnswer. O original dizia o número da opção certa, mas as opções são
        /// embaralhadas na tela; aqui a mensagem traz o texto da opção.
        /// </summary>
        public async Task<Response?> CheckAnswerAsync(int userId, int exerciseId, int answer, CancellationToken ct = default)
        {
            var exercise = await _repository.GetAsync(exerciseId, ct);
            if (exercise == null)
                return null;

            var correct = exercise.RightAnswer == answer;
            var now = _clock.GetLocalNow().DateTime;
            await _monitors.UpdateAsync(MonitorTables.Exercise, userId, exercise.ID, m => FragmentVariation.ApplyExercise(m, correct, now), ct);

            if (correct)
                return Response.Ok();

            var rightText = IsValidOption(exercise.RightAnswer)
                ? exercise.Options[exercise.RightAnswer - 1]
                : exercise.RightAnswer.ToString();
            return Response.Fail($"A resposta correta era: \"{rightText}\"");
        }

        public static Response Validate(TExercise exercise)
        {
            if (string.IsNullOrWhiteSpace(exercise.Question))
                return Response.Fail("É obrigatório que informe uma questão para o exercício a ser cadastrado.");
            if (exercise.Options.Any(string.IsNullOrWhiteSpace))
                return Response.Fail("Todas as opções de respostas devem ser preenchidas.");
            if (!IsValidOption(exercise.RightAnswer))
                return Response.Fail("Nenhuma resposta foi marcada como correta.");
            if (exercise.GrammarId > 0 && exercise.TextId > 0)
                return Response.Fail("O exercício pertence a uma gramática ou a um texto, não aos dois.");
            return Response.Ok();
        }

        /// <summary>ExercisesController.AddExercise (cadastro e alteração).</summary>
        public async Task<Response> SaveAsync(TExercise exercise, CancellationToken ct = default)
        {
            var validation = Validate(exercise);
            if (!validation.OK)
                return validation;

            if (exercise.ID == 0)
            {
                await _repository.AddAsync(exercise, ct);
                return Response.Ok("Exercício cadastrado com sucesso!");
            }

            if (await _repository.GetAsync(exercise.ID, ct) == null)
                return Response.Fail("Exercício não encontrado.");

            await _repository.UpdateAsync(exercise, ct);
            return Response.Ok("Exercício alterado com sucesso!");
        }

        private static bool IsValidOption(int option) => option >= 1 && option <= 4;
    }
}
