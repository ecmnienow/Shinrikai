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
    /// <summary>Criatura de cada modalidade de estudo: qualquer aluno lê, só o administrador troca.</summary>
    [Route("api/battles")]
    public sealed class BattlesController(BattleService battles, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Criaturas")
    {
        private readonly BattleService _battles = battles;

        [HttpGet]
        public Task<IReadOnlyList<TBattle>> List(CancellationToken ct) => _battles.ListAsync(ct);

        [HttpPut("{modality}")]
        [Authorize(Roles = Roles.Administrator)]
        public async Task<ActionResult<Response>> Save(string modality, SaveBattleRequest request, CancellationToken ct)
        {
            var response = await _battles.SaveAsync(modality, request.Creature, ct);
            if (response.OK)
                await Log("Alterar", $"{modality} {request.Creature}", ct);
            return Result(response);
        }
    }
}
