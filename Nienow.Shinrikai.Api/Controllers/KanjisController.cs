using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Nienow.Shinrikai.Kanji;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Controllers
{
    public sealed record GenerateKanjiRequest(string Level, bool Mistakes);

    public sealed record CheckKanjiRequest(IReadOnlyList<KanjiAnswer> Answers, string? Level = null);

    public sealed class KanjiForm
    {
        public int ID { get; set; }
        public string? KanjiLetter { get; set; }
        public string? Kana { get; set; }
        public string? Romaji { get; set; }
        public string? JLPT { get; set; }
        public string? Info { get; set; }
        public IFormFile? Image { get; set; }

        public TKanji ToKanji() =>
            new TKanji
            {
                ID = ID,
                KanjiLetter = KanjiLetter?.Trim(),
                Kana = Kana,
                Romaji = Romaji,
                JLPT = JLPT,
                Info = Info,
                Image = Image.ReadBytes(),
            };
    }

    /// <summary>Port de KanjisController (leitura de kanjis + cadastro).</summary>
    [Route("api/kanjis")]
    public sealed class KanjisController(KanjiService kanjis, IMonitoringService monitoring)
        : StudyController(monitoring, "Leitura de kanjis")
    {
        private readonly KanjiService _kanjis = kanjis;

        [HttpPost("sessions")]
        public async Task<ActionResult<KanjiSession>> Generate(GenerateKanjiRequest request, CancellationToken ct)
        {
            var level = JlptLevel.Normalize(request.Level);
            if (KanjiLevels.IndexOf(level) < 0)
                return BadRequest(Core.Response.Fail("Nível inválido."));

            await Log("Gerar lista", level + (request.Mistakes ? " mistakes" : ""), ct);
            return await _kanjis.GenerateAsync(User.UserId(), level!, request.Mistakes, null, ct);
        }

        [HttpPost("check")]
        public async Task<ActionResult<IReadOnlyList<KanjiResult>>> Check(CheckKanjiRequest request, CancellationToken ct)
        {
            if (!IsValidPage(request.Answers?.Count ?? 0))
                return PageSizeError();

            var results = await _kanjis.CheckAnswersAsync(User.UserId(), request.Answers, request.Level, ct);
            await Log("Verificar respostas", results.Count(r => !r.Wrong) + " Acertos", ct);
            return Ok(results);
        }

        [HttpGet("{id:int}/image")]
        public async Task<IActionResult> Image(int id, CancellationToken ct)
        {
            var bytes = await _kanjis.GetImageAsync(id, ct);
            if (bytes == null)
                return NotFound();
            return File(bytes, "image/jpeg");
        }

        // ---- Cadastro (Administrator, Teacher) ----

        [HttpGet]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<TKanji>> Get([FromQuery] string letter, CancellationToken ct)
        {
            if (string.IsNullOrWhiteSpace(letter))
                return BadRequest();

            var kanji = await _kanjis.GetByLetterAsync(letter, ct);
            if (kanji == null)
                return NotFound(Core.Response.Fail("Kanji não encontrado!"));
            return kanji;
        }

        [HttpGet("readings")]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<KanjiReadingReport>> Readings([FromQuery] string letter, CancellationToken ct)
        {
            if (string.IsNullOrWhiteSpace(letter))
                return BadRequest();

            var report = await _kanjis.GetReadingReportAsync(letter, ct);
            if (report == null)
                return NotFound(Core.Response.Fail("Kanji não encontrado!"));
            return report;
        }

        [HttpPost]
        [Authorize(Roles = Roles.ContentEditors)]
        [RequestSizeLimit(MaxUploadBytes)]
        public async Task<ActionResult<Response>> Save([FromForm] KanjiForm form, CancellationToken ct) =>
            Result(await _kanjis.SaveAsync(form.ToKanji(), ct));
    }
}
