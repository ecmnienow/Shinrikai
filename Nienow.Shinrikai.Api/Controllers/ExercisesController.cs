using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Exercises;
using Nienow.Shinrikai.Grammar;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.Text;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Controllers
{
    public sealed record CheckExerciseRequest(int Answer);

    /// <summary>Port de ExercisesController (resolução + cadastro).</summary>
    [Route("api/exercises")]
    public sealed class ExercisesController(ExercisesService exercises, GrammarService grammar, TextService texts, UserService users, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Resolução de exercícios")
    {
        private const string BothContents = "Informe gramática ou texto, não os dois.";

        private readonly ExercisesService _exercises = exercises;
        private readonly GrammarService _grammar = grammar;
        private readonly TextService _texts = texts;
        private readonly UserService _users = users;

        /// <summary>IDs dos exercícios na ordem adaptativa (técnica 4.4).</summary>
        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<int>>> List([FromQuery] int grammarId, [FromQuery] int textId, CancellationToken ct)
        {
            if (grammarId > 0 && textId > 0)
                return BadRequest(Core.Response.Fail(BothContents));

            // O original registrava "Texto " + grammarId (bug); aqui vai o ID do texto.
            var option = "Geral";
            if (grammarId > 0)
                option = $"Gramática {grammarId}";
            else if (textId > 0)
                option = $"Texto {textId}";
            await Log("Pagina inicial", option, ct);

            var level = await CurrentLevelAsync(_users, ct);
            return Ok(await _exercises.ListAsync(level, grammarId, textId, null, ct));
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ExerciseQuestion>> Get(int id, CancellationToken ct)
        {
            var question = await _exercises.GetQuestionAsync(id, ct);
            if (question == null)
                return NotFound();

            await Log("Selecao", id.ToString(), ct);
            return question;
        }

        [HttpPost("{id:int}/check")]
        public async Task<ActionResult<Response>> Check(int id, CheckExerciseRequest request, CancellationToken ct)
        {
            var result = await _exercises.CheckAnswerAsync(User.UserId(), id, request.Answer, ct);
            if (result == null)
                return NotFound();

            await Log("Verifica resposta", $"Questao {id}: {result.OK}", ct);
            return result;
        }

        // ---- Cadastro (Administrator, Teacher) ----

        /// <summary>Exercício existente, ou um novo já ligado ao conteúdo e com o nível dele.</summary>
        [HttpGet("edit")]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<TExercise>> GetForEdit([FromQuery] int id, [FromQuery] int grammarId, [FromQuery] int textId, CancellationToken ct)
        {
            if (id != 0)
            {
                var existing = await _exercises.GetAsync(id, ct);
                if (existing == null)
                    return NotFound();
                return existing;
            }

            if (grammarId > 0 && textId > 0)
                return BadRequest(Core.Response.Fail(BothContents));

            var level = EJLPT.None;
            if (grammarId > 0)
            {
                var grammar = await _grammar.GetAsync(grammarId, ct);
                if (grammar != null)
                    level = grammar.Level;
            }
            else if (textId > 0)
            {
                var text = await _texts.GetForEditingAsync(textId, ct);
                if (text != null)
                    level = text.Level;
            }

            return new TExercise { GrammarId = grammarId, TextId = textId, Level = level };
        }

        [HttpPost]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<Response>> Save(TExercise exercise, CancellationToken ct) =>
            Result(await _exercises.SaveAsync(exercise, ct));
    }
}
