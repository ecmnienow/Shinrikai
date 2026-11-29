using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nienow.Shinrikai.Api.Auth;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Grammar;
using Nienow.Shinrikai.Monitoring;
using Nienow.Shinrikai.User;

namespace Nienow.Shinrikai.Api.Controllers
{
    /// <summary>Port de GrammarController (mapa adaptativo + cadastro).</summary>
    [Route("api/grammar")]
    public sealed class GrammarController(GrammarService grammar, UserService users, IMonitoringService monitoring)
        : ShinrikaiController(monitoring, "Estudo de gramatica")
    {
        private readonly GrammarService _grammar = grammar;
        private readonly UserService _users = users;

        /// <summary>O mapa, agrupado por nível, com cada conteúdo liberado ou não para o aluno.</summary>
        [HttpGet]
        public async Task<IReadOnlyList<GrammarMapGroup>> Map(CancellationToken ct)
        {
            await Log("Pagina inicial", null, ct);
            var level = await CurrentLevelAsync(_users, ct);
            return await _grammar.GetMapAsync(User.UserId(), level, ct);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<TGrammar>> Get(int id, CancellationToken ct)
        {
            var grammar = await _grammar.GetAsync(id, ct);
            if (grammar == null)
                return NotFound();

            await Log("Selecao", id.ToString(), ct);
            return grammar;
        }

        [HttpGet("{id:int}/requisites")]
        public async Task<ActionResult<GrammarRequisites>> Requisites(int id, CancellationToken ct)
        {
            await Log("Ver requisitos", id.ToString(), ct);
            var level = await CurrentLevelAsync(_users, ct);
            var requisites = await _grammar.GetRequisitesAsync(id, level, ct);
            if (requisites == null)
                return NotFound();
            return requisites;
        }

        /// <summary>Chamado pelo front após 20 s de leitura (AdaptiveMap.ReadingTimeToDeclareKnowledge).</summary>
        [HttpPost("{id:int}/knowledge")]
        public async Task<IActionResult> DeclareKnowledge(int id, CancellationToken ct)
        {
            await _grammar.DeclareKnowledgeAsync(User.UserId(), id, ct);
            return NoContent();
        }

        // ---- Cadastro (Administrator, Teacher) ----

        /// <summary>Conteúdos de um nível, para escolher pré-requisitos.</summary>
        [HttpGet("all")]
        [Authorize(Roles = Roles.ContentEditors)]
        public Task<IReadOnlyList<GrammarSummary>> ListAll([FromQuery] EJLPT? jlpt, CancellationToken ct) =>
            _grammar.ListByLevelAsync(jlpt, ct);

        [HttpGet("{id:int}/edit")]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<TGrammar>> GetForEdit(int id, CancellationToken ct)
        {
            var grammar = await _grammar.GetAsync(id, ct);
            if (grammar == null)
                return NotFound();
            return grammar;
        }

        [HttpPost]
        [Authorize(Roles = Roles.ContentEditors)]
        public async Task<ActionResult<Response>> Save(GrammarForm form, CancellationToken ct) =>
            Result(await _grammar.SaveAsync(form, ct));
    }
}
