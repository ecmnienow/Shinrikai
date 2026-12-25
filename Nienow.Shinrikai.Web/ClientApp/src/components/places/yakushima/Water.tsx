import type { CSSProperties } from 'react'
import { num, polar, useDef } from '../../battle/art'
import { mix, PALETTE as P, type Season } from './layout'
import { burst, FLOW, foam, RUNS, still, wave } from './waterFlow'

const times = (n: number) => Array.from({ length: n }, (_, k) => k)
const beat = (seconds: number, k: number, of: number, more = {}): CSSProperties => ({
  animationDuration: `${seconds}s`, animationDelay: `${((-seconds * k) / of).toFixed(2)}s`, ...more,
})

// Levas da queda: [quantas se revezam, segundos, fios, espalhamento, comprimento, largura, cor, opacidade].
const WAVES: [number, number, number, number, number, number, 'shade' | 'body' | 'crest', number][] = [
  [3, 3.1, 46, 26, 34, 1.9, 'shade', 0.6],
  [4, 2.7, 50, 26, 30, 1.6, 'body', 0.62],
  [4, 2.2, 34, 26, 20, 1.5, 'crest', 0.9],
]
const built: Partial<Record<Season, ReturnType<typeof build>>> = {}
const build = (s: Season) => ({
  waves: WAVES.map(([of, , count, spread, long, wide], w) => times(of).map((k) => wave(s, w * 10 + k + 1, count, spread, long, wide))),
  bursts: times(3).map((k) => burst(s, k + 1)),
  // O degrau e a soleira correm juntos, no mesmo elemento.
  runs: times(5).map((r) => times(2).map((k) => foam(s, r, k + 1) + (r === 4 ? foam(s, 5, k + 1) : ''))),
})

/** A água que se mexe: o degrau, o pano da queda, o poço, o rio e a névoa do pé. */
export const Water = ({ s }: { s: Season }) => {
  const def = useDef()
  const { sheet, stream, ledge, sill, boil } = still(s)
  const { waves, bursts, runs } = (built[s] ??= build(s))
  const white = mix(P.water[s], '#FFFFFF', 0.65)
  const ink = { shade: mix(P.waterShade[s], P.wall[s], 0.18), body: mix(P.water[s], '#FFFFFF', 0.2), crest: white }
  const rise = (k: number, last: number) =>
    k < last ? mix(P.waterShade[s], P.water[s], k / last) : mix(P.water[s], '#FFFFFF', 0.35 + 0.3 * (k - last))
  // A névoa é água no ar: branca, com um pouco da cor do céu.
  const mist = mix(P.water[s], P.haze[s], 0.3)
  const depth = [mix(P.pool[s], P.wallDark[s], 0.62), mix(P.pool[s], P.wallDark[s], 0.3), P.pool[s]]
  return (
    <g>
      <defs>
        <radialGradient id={def.id('water-mist')}>
          <stop offset="0" stopColor={mist} stopOpacity={0.42} />
          <stop offset="0.45" stopColor={mist} stopOpacity={0.2} />
          <stop offset="1" stopColor={mist} stopOpacity={0} />
        </radialGradient>
      </defs>
      {ledge.map((d, k) => <path key={k} d={d} fill={rise(k, 6)} fillOpacity={Math.min(1, 0.3 + k * 0.11)} />)}
      {sill.map((d, k) => <path key={k} d={d} fill={mix(P.skyLow[s], white, Math.min(1, 0.15 + k / 6))} fillOpacity={0.24 + k * 0.1} />)}
      {stream.map((d, k) => <path key={k} d={d} fill={depth[k] ?? rise(k - 2, 5)} fillOpacity={k < 3 ? 0.8 : 1} />)}
      {sheet.map((d, k) => <path key={k} d={d} fill={rise(k, 6)} fillOpacity={Math.min(1, 0.24 + k * 0.11)} />)}
      {WAVES.map(([of, seconds, , , , , tone, opacity], w) => (
        <g key={w} fill={ink[tone]} fillOpacity={opacity}>
          {waves[w].map((d, k) => <path key={k} d={d} className="yakushima-water-fall" style={beat(seconds, k, of)} />)}
        </g>
      ))}
      {boil.map((d, k) => <path key={k} d={d} fill={rise(k, 4)} fillOpacity={Math.min(1, 0.3 + k * 0.14)} />)}
      <g fill={white} fillOpacity={0.85}>
        {bursts.map((d, k) => <path key={k} d={d} className="yakushima-water-burst" style={beat(1.3, k, 3)} />)}
        {runs.map((pair, r) => {
          const [, , deg, long] = RUNS[r]
          const [dx, dy] = polar(long * 0.6, deg).map((n) => `${num(n)}px`)
          return pair.map((d, k) => (
            <path key={`${r}${k}`} d={d} className="yakushima-water-run" style={beat(1.5 + r * 0.15, k, 2, { '--dx': dx, '--dy': dy })} />
          ))
        })}
      </g>
      <ellipse cx={938} cy={606} rx={34 + 14 * FLOW[s]} ry={12 + 9 * FLOW[s]} fill={def.url('water-mist')} />
      {times(2).map((k) => (
        <ellipse key={k} cx={930 + k * 9} cy={604 - k * 3} rx={24 + 13 * FLOW[s]} ry={14 + 11 * FLOW[s]} fill={def.url('water-mist')}
          className="yakushima-water-mist" style={beat(9 + k * 2, k, 2)} />
      ))}
    </g>
  )
}
