using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Api.Models;
using Nienow.Shinrikai.Battle;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>Criatura de cada modalidade de estudo: qualquer aluno lê, o professor troca. Em creatures, o que o administrador definiu: as liberadas aos professores e a ordem.</summary>
    [Route("api/battles")]
    public sealed class BattlesController(BattleService battles, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Criaturas")
    {
        private readonly BattleService _battles = battles;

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
    }
}
