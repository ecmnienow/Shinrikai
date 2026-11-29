using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Nienow.DataBaseConn;

namespace Nienow.Shinrikai.Api
{
    /// <summary>Converte exceções em ProblemDetails legíveis (o front mostra title + detail).</summary>
    public sealed class ApiExceptionHandler(IProblemDetailsService problemDetails, IWebHostEnvironment env, ILogger<ApiExceptionHandler> logger) : IExceptionHandler
    {
        private readonly IProblemDetailsService _problemDetails = problemDetails;
        private readonly IWebHostEnvironment _env = env;
        private readonly ILogger<ApiExceptionHandler> _logger = logger;

        public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
        {
            var unavailable = exception is DatabaseUnavailableException;
            if (unavailable)
                _logger.LogError(exception, "Banco de dados indisponível");
            else
                _logger.LogError(exception, "Erro não tratado em {Path}", context.Request.Path);

            var status = unavailable ? StatusCodes.Status503ServiceUnavailable : StatusCodes.Status500InternalServerError;
            context.Response.StatusCode = status;

            var problem = new ProblemDetails
            {
                Status = status,
                Title = unavailable ? "Banco de dados indisponível." : "Ocorreu um erro inesperado.",
                Detail = unavailable || _env.IsDevelopment() ? exception.Message : null,
            };

            return await _problemDetails.TryWriteAsync(new ProblemDetailsContext
            {
                HttpContext = context,
                Exception = exception,
                ProblemDetails = problem,
            });
        }
    }
}
