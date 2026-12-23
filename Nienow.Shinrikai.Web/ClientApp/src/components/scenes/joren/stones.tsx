import { noise, num, samples, type Pt } from '../../battle/art'
import { TONES, type prism } from './basalt'
import { carpet } from './foliage'
import { line, mix, MOSS, pick, poly, ROCK, WATER } from './layout'

/** Pedra arredondada pela água, com a base em y: contorno, face da lua (em cima e à direita), quina, trincas e musgo. */
const boulder = (x: number, y: number, w: number, h: number, seed: number) => {
  const rim = samples(9).map((u, k): Pt => {
    const a = Math.PI * (1 - u)
    const r = k === 0 || k === 9 ? 1 : pick(seed + k, 0.84, 1.1)
    return [x + Math.cos(a) * w * r, y - Math.sin(a) ** 0.7 * h * r]
  })
  // Quina que separa a face da lua da face de sombra: desce do alto, à esquerda, até a base, à direita.
  const edge = [rim[2], ...[0.3, 0.55, 0.8].map((t, k): Pt => {
    const [px, py] = mix(rim[2], rim[9], t)
    return [px + pick(seed + 20 + k, -0.12, 0.1) * w, py - h * pick(seed + 30 + k, 0, 0.22)]
  }), rim[9]]
  return {
    body: poly(rim),
    lit: poly([...rim.slice(2), ...edge.slice(1, -1).reverse()]),
    shine: poly([...rim.slice(4, 9), mix(rim[7], [x, y], 0.24), mix(rim[5], [x, y], 0.2)]),
    edge: line(edge.slice(0, 4)),
    cracks: [0, 1].map((k) => `M${num(x + pick(seed + 40 + k, -0.4, 0.5) * w)} ${num(y - h * pick(seed + 44 + k, 0.5, 0.8))}l${num(pick(seed + 48 + k, -2, 1))} ${num(h * 0.24)}l${num(pick(seed + 52 + k, 0, 2))} ${num(h * 0.16)}`).join(''),
    moss: carpet([[2, 4], [4, 6], [6, 8]].map(([i, j]) => ({ x: rim[i][0], w: rim[j][0] - rim[i][0], y: Math.min(rim[i][1], rim[j][1]) + h * 0.14 })), h * 0.4, seed + 60),
    line: `M${num(x - w * 1.04)} ${num(y)}Q${num(x)} ${num(y + 1.6)} ${num(x + w * 1.04)} ${num(y)}`,
  }
}
export type Stone = [x: number, y: number, w: number, h: number, seed: number, mossy?: boolean]

/** Pedras molhadas do poço e da boca da queda; wet põe a linha d'água e o reflexo no pé de cada uma. */
export const Stones = ({ list, wet = true }: { list: Stone[]; wet?: boolean }) => (
  <g>
    {list.map(([x, y, w, h, seed, mossy = noise(seed) > 0.3]) => {
      const s = boulder(x, y, w, h, seed)
      return (
        <g key={seed}>
          {wet && <ellipse cx={x - w * 0.12} cy={y + h * 0.16} rx={w * 1.12} ry={h * 0.34} fill="#050B10" opacity={0.6} />}
          <path d={s.body} fill={ROCK.base} />
          <path d={s.lit} fill={ROCK.face} />
          <path d={s.shine} fill={ROCK.lit} opacity={0.75} />
          <path d={s.edge + s.cracks} fill="none" stroke={ROCK.dark} strokeWidth={0.5} opacity={0.7} />
          {mossy && <path d={s.moss.body} fill="#2F4A30" />}
          {mossy && <path d={s.moss.lit} fill={MOSS.lit} opacity={0.7} />}
          {wet && <path d={s.line} fill="none" stroke={WATER.foam} strokeWidth={0.6} strokeLinecap="round" opacity={0.55} />}
        </g>
      )
    })}
  </g>
)

/** Colunas tombadas no pé dos paredões. */
export const Logs = ({ list }: { list: ReturnType<typeof prism>[] }) => (
  <g>
    {list.map(({ sides, mouth, cracks, rim }) => (
      <g key={mouth}>
        {sides.map(([d, tone]) => <path key={d} d={d} fill={TONES[tone]} stroke={TONES[tone]} strokeWidth={0.3} />)}
        <path d={cracks} fill="none" stroke={ROCK.dark} strokeWidth={0.6} />
        <path d={mouth} fill={TONES[4]} stroke={ROCK.dark} strokeWidth={0.4} />
        <path d={rim} fill="none" stroke={ROCK.lit} strokeWidth={0.5} opacity={0.7} />
      </g>
    ))}
  </g>
)
