using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Api.Models;
using Nienow.Shinrikai.Battle;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Kanji;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;
using Nienow.Shinrikai.Vocabulary;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>Criatura de cada modalidade de estudo: qualquer aluno lê, o professor troca. Em creatures, o que o administrador definiu: as liberadas aos professores e a ordem. Em victories, as que o próprio usuário derrotou com o conteúdo dominado (as medalhas).</summary>
    [Route("api/battles")]
    public sealed class BattlesController(BattleService battles, VocabularyService vocabulary, KanjiService kanjis, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Criaturas")
    {
        private readonly BattleService _battles = battles;
        private readonly VocabularyService _vocabulary = vocabulary;
        private readonly KanjiService _kanjis = kanjis;

        [HttpGet]
        public Task<IReadOnlyList<TBattle>> List(CancellationToken ct) => _battles.ListAsync(ct);

        [HttpPut("{modality}")]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<Response>> Save(string modality, SaveBattleRequest request, CancellationToken ct)
        {
            var response = await _battles.SaveAsync(modality, request.Creature, ct);
            if (response.OK)
                await Log("Alterar", $"{modality} {request.Creature}", ct);
            return Result(response);
        }

        [HttpGet("creatures")]
        [Authorize(Roles = Roles.ContentEditors)]
        public Task<IReadOnlyList<TCreature>> ListCreatures(CancellationToken ct) => _battles.ListCreaturesAsync(ct);

        [HttpPut("creatures/{creature}")]
        [Authorize(Roles = Roles.Administrator)]
        public async Task<ActionResult<Response>> SaveCreature(string creature, SaveCreatureRequest request, CancellationToken ct)
        {
            var response = await _battles.SaveForTeachersAsync(creature, request.ForTeachers, ct);
            if (response.OK)
                await Log(request.ForTeachers ? "Liberar" : "Retirar", $"professores {creature}", ct);
            return Result(response);
        }

        [HttpPut("creatures")]
        [Authorize(Roles = Roles.Administrator)]
        public async Task<ActionResult<Response>> SaveOrder(SaveCreatureOrderRequest request, CancellationToken ct)
        {
            var response = await _battles.SaveOrderAsync(request.Creatures, ct);
            if (response.OK)
                await Log("Ordenar", "criaturas", ct);
            return Result(response);
        }

        [HttpGet("victories")]
        public Task<IReadOnlyList<TVictory>> ListVictories(CancellationToken ct) => _battles.ListVictoriesAsync(User.UserId(), ct);

        /// <summary>O cliente chama a cada correção depois da derrota, até a medalha sair; por isso só ela é registrada.</summary>
        [HttpPost("victories")]
        public async Task<ActionResult<Mastery>> AddVictory(AddVictoryRequest request, CancellationToken ct)
        {
            Mastery? mastery;
            if (request.Modality == "vocabulary")
                mastery = await _vocabulary.GetMasteryAsync(User.UserId(), request.SubjectId, request.ToJapanese, request.UseKanji, ct);
            else if (request.Modality == "kanji")
                mastery = await _kanjis.GetMasteryAsync(User.UserId(), request.Level, ct);
            else
                return BadRequest(Core.Response.Fail("Modalidade inválida."));

            if (mastery == null)
                return BadRequest(Core.Response.Fail("Assunto ou nível inválido."));

            var response = await _battles.AddVictoryAsync(User.UserId(), request.Creature ?? "", mastery, ct);
            if (!response.OK)
                return BadRequest(response);

            if (mastery.Mastered)
                await Log("Ganhar medalha", request.Creature, ct);
            return mastery;
        }
    }
}
