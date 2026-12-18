using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Api.Models;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;
using Nienow.Shinrikai.Vocabulary;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>Port de VocabularyController (estudo + cadastro).</summary>
    [Route("api/vocabulary")]
    public sealed class VocabularyController(VocabularyService vocabulary, UserService users, IMonitoringService monitoring)
        : StudyController(monitoring, "Estudo de vocabulario")
    {
        private readonly VocabularyService _vocabulary = vocabulary;
        private readonly UserService _users = users;

        /// <summary>
        /// Assuntos (estudo e cadastro). A "Pagina inicial" é registrada pela tela de estudo via
        /// /interactions, para o cadastro não contar como acesso ao estudo.
        /// </summary>
        [HttpGet("subjects")]
        public Task<IReadOnlyList<Subject>> Subjects(CancellationToken ct) => _vocabulary.GetSubjectsAsync(ct);

        /// <summary>Devolve todas as páginas; o cliente faz Anterior/Próximo/Repetir.</summary>
        [HttpPost("sessions")]
        public async Task<ActionResult<VocabularySession>> Generate(GenerateVocabularyRequest request, CancellationToken ct)
        {
            var level = await Jlpt(_users, ct);
            // "Refazer erradas" vale também na revisão em kanji: são as erradas em kanji.
            var review = request.KanjiReview && !request.Mistakes;
            var session = review
                ? await _vocabulary.GenerateKanjiReviewAsync(User.UserId(), level, request.SubjectId, request.ToJapanese, null, ct)
                : await _vocabulary.GenerateAsync(User.UserId(), level, request.SubjectId, request.ToJapanese, request.UseKanji, request.Mistakes, null, ct);
            if (session == null)
                return NotFound(Core.Response.Fail("Assunto não encontrado."));

            await Log("Gerar lista", session.Subject + (request.Mistakes ? " mistakes" : ""), ct);
            var varied = await _vocabulary.ApplyVariationAsync(session, User.UserId(), level, request.SubjectId, request.UseKanji, request.MultipleChoice, null, ct);
            // Em linha própria, para "Gerar lista" continuar no formato do original.
            var direction = request.ToJapanese ? "Português → japonês" : "Japonês → português";
            var variant = varied.MultipleChoice ? "múltipla escolha" : "digitação";
            await Log("Modalidade", $"{direction}, {(request.UseKanji ? "kanji" : "kana")}{(review ? " (revisão)" : "")}, {variant}{(request.MultipleChoice == null ? " recomendada" : "")}", ct);
            return varied;
        }

        /// <summary>Sugestão de revisão em kanji: quantas palavras do assunto o aluno já acerta em kana, mas ainda não em kanji.</summary>
        [HttpGet("kanji-review")]
        public async Task<int> KanjiReview([FromQuery] int subjectId, [FromQuery] bool toJapanese, CancellationToken ct) =>
            await _vocabulary.CountKanjiReviewAsync(User.UserId(), await Jlpt(_users, ct), subjectId, toJapanese, ct);

        [HttpPost("check")]
        public async Task<ActionResult<IReadOnlyList<VocabularyResult>>> Check(CheckVocabularyRequest request, CancellationToken ct)
        {
            if (!IsValidPage(request.Answers?.Count ?? 0))
                return PageSizeError();

            var level = await Jlpt(_users, ct);
            var results = await _vocabulary.CheckAnswersAsync(User.UserId(), level, request.Subject, request.ToJapanese, request.UseKanji, request.Answers, ct);
            await Log("Verificar respostas", results.Count(r => !r.Wrong) + " Acertos", ct);
            return Ok(await _vocabulary.ExplainMistakesAsync(level, request.Subject, request.ToJapanese, request.UseKanji, results, ct));
        }

        [HttpGet("words/{id:int}/{media:regex(^(image|audio)$)}/{slot:int:range(1,3)}")]
        public async Task<IActionResult> Media(int id, string media, int slot, CancellationToken ct)
        {
            var kind = media == "image" ? VocabularyMedia.Image : VocabularyMedia.Audio;
            var bytes = await _vocabulary.GetMediaAsync(id, kind, slot, ct);
            if (bytes == null)
                return NotFound();
            return File(bytes, kind == VocabularyMedia.Image ? "image/jpeg" : "audio/mpeg");
        }

        // ---- Cadastro (Administrator, Teacher) ----

        [HttpGet("words/{id:int}")]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<TWord>> GetWord(int id, CancellationToken ct)
        {
            var word = await _vocabulary.GetWordAsync(id, ct);
            if (word == null)
                return NotFound();
            return word;
        }

        [HttpGet("words")]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<TWord>> SearchWord([FromQuery] string kana, CancellationToken ct)
        {
            if (string.IsNullOrWhiteSpace(kana))
                return BadRequest();

            var word = await _vocabulary.GetWordByKanaAsync(kana, ct);
            if (word == null)
                return NotFound();
            return word;
        }

        [HttpPost("words")]
        [Authorize(Roles = Roles.ContentEditors)]
        [RequestSizeLimit(MaxUploadBytes)]
        public async Task<ActionResult<Response>> SaveWord([FromForm] WordForm form, CancellationToken ct) =>
            Result(await _vocabulary.SaveWordAsync(form.ToWord(), ct));
    }
}
