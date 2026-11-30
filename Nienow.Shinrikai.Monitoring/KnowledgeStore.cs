using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;

namespace Nienow.Shinrikai.Monitoring
{
    /// <summary>
    /// Tabela de "conhecimento declarado" (GRA_MONITOR, TEX_MONITOR): um registro por usuário e item,
    /// criado com {P}KNOWLEDGE = 'S' e com {P}ACCESS atualizado a cada nova declaração.
    /// </summary>
    public sealed class KnowledgeTable(string table, string prefix, string itemColumn, string generator)
    {
        private readonly string _prefix = prefix;

        public string Table { get; } = table;
        public string ItemColumn { get; } = itemColumn;
        public string Generator { get; } = generator;
        public string Id => _prefix + "ID";
        public string User => _prefix + "USR_ID";
        public string Knowledge => _prefix + "KNOWLEDGE";
        public string Access => _prefix + "ACCESS";
    }

    public static class KnowledgeTables
    {
        public static readonly KnowledgeTable Grammar = new KnowledgeTable("GRA_MONITOR", "GMN_", "GMN_GRM_ID", "GRAMONITOR_ID_GEN");
        public static readonly KnowledgeTable Text = new KnowledgeTable("TEX_MONITOR", "TMN_", "TMN_TXT_ID", "TEXMONITOR_ID_GEN");
    }

    public interface IKnowledgeStore
    {
        /// <summary>DeclareKnowledge do original (DBGrammar/DBText).</summary>
        Task DeclareAsync(KnowledgeTable table, int userId, int itemId, DateTime now, CancellationToken ct = default);

        /// <summary>IDs dos itens que o usuário já declarou.</summary>
        Task<IReadOnlySet<int>> GetDeclaredAsync(KnowledgeTable table, int userId, CancellationToken ct = default);
    }

    public sealed class KnowledgeStore(IShinrikaiDb db) : IKnowledgeStore
    {
        private readonly IShinrikaiDb _db = db;

        public async Task DeclareAsync(KnowledgeTable t, int userId, int itemId, DateTime now, CancellationToken ct = default)
        {
            var existing = await _db.ScalarAsync(
                $"SELECT {t.Id} FROM {t.Table} WHERE {t.ItemColumn} = @ITEM AND {t.User} = @USR",
                ct, ("@ITEM", itemId), ("@USR", userId));

            if (existing != null)
            {
                await _db.ExecuteAsync($"UPDATE {t.Table} SET {t.Access} = @ACC WHERE {t.Id} = @ID",
                    ct, ("@ACC", now), ("@ID", Convert.ToInt32(existing)));
                return;
            }

            await _db.ExecuteAsync($@"
                INSERT INTO {t.Table} ({t.Id}, {t.User}, {t.ItemColumn}, {t.Knowledge}, {t.Access})
                VALUES (GEN_ID({t.Generator}, 1), @USR, @ITEM, 'S', @ACC)",
                ct, ("@USR", userId), ("@ITEM", itemId), ("@ACC", now));
        }

        public async Task<IReadOnlySet<int>> GetDeclaredAsync(KnowledgeTable t, int userId, CancellationToken ct = default)
        {
            var ids = await _db.QueryAsync($"SELECT {t.ItemColumn} FROM {t.Table} WHERE {t.User} = @USR",
                r => r.GetInt(t.ItemColumn), ct, ("@USR", userId));
            return new HashSet<int>(ids);
        }
    }
}
