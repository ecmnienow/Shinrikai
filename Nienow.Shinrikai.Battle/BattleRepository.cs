using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Nienow.DataBaseConn;

namespace Nienow.Shinrikai.Battle
{
    public interface IBattleRepository
    {
        Task<IReadOnlyList<TBattle>> ListAsync(CancellationToken ct = default);
        Task SaveAsync(TBattle battle, CancellationToken ct = default);
        /// <summary>Cria BATTLES quando falta (a base original não tinha).</summary>
        Task EnsureTableAsync(CancellationToken ct = default);
    }

    public sealed class BattleRepository(IShinrikaiDb db) : IBattleRepository
    {
        private readonly IShinrikaiDb _db = db;

        public Task<IReadOnlyList<TBattle>> ListAsync(CancellationToken ct = default) =>
            _db.QueryAsync("SELECT BAT_MODALITY, BAT_CREATURE FROM BATTLES", r => new TBattle(r.GetString(0), r.GetString(1)), ct);

        public Task SaveAsync(TBattle battle, CancellationToken ct = default) =>
            _db.ExecuteAsync(@"
                UPDATE OR INSERT INTO BATTLES (BAT_MODALITY, BAT_CREATURE) VALUES (@MOD, @CRT)
                MATCHING (BAT_MODALITY)",
                ct, ("@MOD", battle.Modality), ("@CRT", battle.Creature));

        public async Task EnsureTableAsync(CancellationToken ct = default)
        {
            if (await _db.ScalarAsync("SELECT 1 FROM RDB$RELATIONS WHERE RDB$RELATION_NAME = 'BATTLES'", ct) != null)
                return;

            await _db.ExecuteAsync(@"
                CREATE TABLE BATTLES (
                  BAT_MODALITY  VARCHAR(30) NOT NULL,
                  BAT_CREATURE  VARCHAR(30) NOT NULL,
                  CONSTRAINT PK_BATTLES PRIMARY KEY (BAT_MODALITY)
                )", ct);
        }
    }
}
