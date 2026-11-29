using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using System.Net.Sockets;
using System.Threading;
using System.Threading.Tasks;
using FirebirdSql.Data.FirebirdClient;
using Microsoft.Extensions.Options;

namespace Nienow.DataBaseConn
{
    public sealed class ShinrikaiDbOptions
    {
        public const string SectionName = "ConnectionStrings";

        /// <summary>Connection string do Firebird.</summary>
        public string ShinrikaiDB { get; set; } = string.Empty;
    }

    /// <summary>Fábrica de conexões: cada operação abre a sua (o pool do driver cuida do custo).</summary>
    public interface IShinrikaiDb
    {
        Task<DbConnection> OpenAsync(CancellationToken ct = default);
    }

    /// <summary>Falha ao acessar o banco: a API responde 503 com a explicação.</summary>
    public sealed class DatabaseUnavailableException(string message, Exception? inner = null) : Exception(message, inner);

    public sealed class ShinrikaiDB(IOptions<ShinrikaiDbOptions> options) : IShinrikaiDb
    {
        public const string NotConfiguredMessage =
            "A conexão com o banco não está configurada (ConnectionStrings:ShinrikaiDB). " +
            "Configure com: dotnet user-secrets --project Nienow.Shinrikai.Api set \"ConnectionStrings:ShinrikaiDB\" \"...\"";

        private readonly string _connectionString = options.Value.ShinrikaiDB;

        public static bool IsConfigured(string? connectionString) =>
            !string.IsNullOrWhiteSpace(connectionString)
                && !connectionString.Contains("CONFIGURE_ME", StringComparison.OrdinalIgnoreCase);

        public async Task<DbConnection> OpenAsync(CancellationToken ct = default)
        {
            if (!IsConfigured(_connectionString))
                throw new DatabaseUnavailableException(NotConfiguredMessage);

            var conn = new FbConnection(_connectionString);
            try
            {
                await conn.OpenAsync(ct);
                return conn;
            }
            catch (Exception ex) when (ex is FbException || ex is NotSupportedException || ex is SocketException)
            {
                conn.Dispose();
                throw new DatabaseUnavailableException(Explain(ex), ex);
            }
        }

        /// <summary>Traduz as falhas de conexão mais comuns para uma orientação.</summary>
        public static string Explain(Exception ex)
        {
            var message = ex.Message;

            if (Has(message, "unsupported on-disk structure"))
                return "O arquivo do banco está num formato antigo (Firebird 2.5, ODS 11) que o servidor Firebird atual não abre. " +
                       "Converta com gbak (backup no 2.5, restore no servidor atual) — ver README. Detalhe: " + message;
            if (Has(message, "Legacy_Auth"))
                return "O servidor Firebird recusou o usuário/senha pela autenticação SRP e tentou a antiga (Legacy_Auth), " +
                       "que o driver não suporta. Confira usuário e senha da connection string (o usuário precisa existir no SRP).";
            if (Has(message, "password") || Has(message, "user name"))
                return "Usuário ou senha do banco inválidos. Detalhe: " + message;
            if (Has(message, "I/O error") || Has(message, "CreateFile"))
                return "O servidor Firebird não encontrou/abriu o arquivo do banco (initial catalog). Detalhe: " + message;
            if (ex is SocketException || Has(message, "Unable to complete network request"))
                return "Não foi possível conectar ao servidor Firebird (data source/port). Detalhe: " + message;
            return "Não foi possível acessar o banco de dados. Detalhe: " + message;
        }

        private static bool Has(string message, string text) => message.Contains(text, StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>
    /// Helpers sobre ADO.NET. Cada chamada abre a própria conexão e todo valor vai por parâmetro,
    /// no formato ("@NOME", valor).
    /// </summary>
    public static class DbExtensions
    {
        public static async Task<IReadOnlyList<T>> QueryAsync<T>(this IShinrikaiDb db, string sql, Func<DbDataReader, T> map, CancellationToken ct = default, params (string Name, object? Value)[] parameters)
        {
            var list = new List<T>();
            using (var conn = await db.OpenAsync(ct))
            using (var cmd = Command(conn, sql, null, parameters))
            using (var reader = await cmd.ExecuteReaderAsync(ct))
            {
                while (await reader.ReadAsync(ct))
                    list.Add(map(reader));
            }
            return list;
        }

        public static async Task<T?> QuerySingleOrDefaultAsync<T>(this IShinrikaiDb db, string sql, Func<DbDataReader, T> map, CancellationToken ct = default, params (string Name, object? Value)[] parameters)
            where T : class
        {
            return (await db.QueryAsync(sql, map, ct, parameters)).FirstOrDefault();
        }

        public static async Task<object?> ScalarAsync(this IShinrikaiDb db, string sql, CancellationToken ct = default, params (string Name, object? Value)[] parameters)
        {
            using (var conn = await db.OpenAsync(ct))
            using (var cmd = Command(conn, sql, null, parameters))
            {
                var result = await cmd.ExecuteScalarAsync(ct);
                return result is DBNull ? null : result;
            }
        }

        /// <summary>Executa em transação própria, com commit/rollback (como os Add*/Update* do original).</summary>
        public static async Task ExecuteAsync(this IShinrikaiDb db, string sql, CancellationToken ct = default, params (string Name, object? Value)[] parameters)
        {
            using (var conn = await db.OpenAsync(ct))
            using (var tx = await conn.BeginTransactionAsync(ct))
            using (var cmd = Command(conn, sql, tx, parameters))
            {
                try
                {
                    await cmd.ExecuteNonQueryAsync(ct);
                    await tx.CommitAsync(ct);
                }
                catch
                {
                    await tx.RollbackAsync(ct);
                    throw;
                }
            }
        }

        /// <summary>
        /// Gera "@p0, @p1, ..." para uma cláusula IN (sem valores repetidos) e acrescenta os
        /// parâmetros correspondentes em <paramref name="parameters"/>.
        /// </summary>
        public static string InClause<T>(IEnumerable<T> values, List<(string Name, object? Value)> parameters, string prefix = "p")
        {
            var names = new List<string>();
            foreach (var value in values.Distinct())
            {
                var name = $"@{prefix}{names.Count}";
                names.Add(name);
                parameters.Add((name, value));
            }
            return string.Join(", ", names);
        }

        // Leitura tolerante a NULL, como os "as int?" / "as string" do original.
        public static int GetInt(this DbDataReader r, string column)
        {
            var value = r[column];
            return value == null || value is DBNull ? 0 : Convert.ToInt32(value);
        }

        public static string? GetNullableString(this DbDataReader r, string column)
        {
            var value = r[column];
            return value == null || value is DBNull ? null : Convert.ToString(value)?.TrimEnd();
        }

        /// <summary>Colunas "(CASE WHEN X IS NOT NULL THEN 'T' ELSE 'F' END)".</summary>
        public static bool GetFlag(this DbDataReader r, string column) => r.GetNullableString(column) == "T";

        public static DateTime GetDateTimeOrDefault(this DbDataReader r, string column)
        {
            var value = r[column];
            return value is DateTime ? (DateTime)value : default(DateTime);
        }

        private static DbCommand Command(DbConnection conn, string sql, DbTransaction? tx, (string Name, object? Value)[] parameters)
        {
            var cmd = conn.CreateCommand();
            cmd.CommandText = sql;
            cmd.Transaction = tx;
            foreach (var parameter in parameters)
            {
                var p = cmd.CreateParameter();
                p.ParameterName = parameter.Name;
                p.Value = parameter.Value ?? DBNull.Value;
                cmd.Parameters.Add(p);
            }
            return cmd;
        }
    }
}
