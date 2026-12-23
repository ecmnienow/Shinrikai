import { memo, type CSSProperties } from 'react'
import { num, useDef, type Pt } from '../../../battle/art'
import { at, Batch, disc, line, poly, rng, stroke, type Ink } from '../draw'
import { Inks } from '../Inks'
import { px, type Season } from '../layout'
import { shoot, top, X0, Z0, type Leafy } from './canopy'
import { bunch } from './grapes'
import { leaf } from './leaf'
import { Thrush } from './Thrush'

/**
 * O que se mexe no parreiral: a barra da frente, com os cachos, que o vento balança em poucos grupos; o sabiá que pousa no
 * palanque da esquina; as abelhas da vindima; a teia orvalhada; e as folhas que se soltam no outono.
 */
const loop = (dur: number, lag: number, vars: Record<string, string> = {}) => ({ animationDuration: `${num(dur)}s`, animationDelay: `${num(lag)}s`, ...vars }) as CSSProperties

// Grupos que balançam: o x de onde pendem e, no verão, os cachos de cada um (desvio em metros, altura e tamanho).
const HANGS: [number, [number, number, number][]][] = [
  [2.48, [[-0.14, -0.2, 0.13], [0.14, -0.3, 0.2]]], [3.4, [[-0.12, -0.16, 0.14], [0.12, -0.28, 0.17]]], [4.44, [[-0.14, -0.24, 0.21], [0.18, -0.14, 0.14]]],
  [5.3, [[0, -0.3, 0.18]]], [6.06, [[-0.1, -0.18, 0.2], [0.14, -0.3, 0.14]]],
]
const Hanging = ({ s, url }: { s: Leafy; url: (n: string) => string }) => {
  const [r, k] = [rng(77), px(Z0)]
  return <g>{HANGS.map(([x, grapes], i) => (
    <g key={x} transform={`translate(${at(top(x, Z0, 0.05))})`}>
      <g className="cx-vines-sway" style={loop(5.2 + i * 0.7, -i * 1.9)}>
        <Inks of={[
          ...(s === 1 ? grapes.flatMap(([dx, y, z]) => bunch(r, [dx * k, -y * k], z * k * 0.8, url)) : []),
          ...[-0.15, 0.16].flatMap((dx) =>
            shoot(r, s, [dx * k, r(-14, 8)], { len: k * r(0.22, 0.42), a: 1.57 - dx * r(-3, 5), curl: r(-0.6, 0.6), n: s === 1 ? 3 : 4, z: r(12, 17), lit: r(0.6, 0.9) })),
        ]} />
      </g>
    </g>
  ))}</g>
}

/** Onde o sabiá pousa quando há folha: a ponta de uma vara, com as folhas que escondem os pés dele. */
const roost = (s: Leafy): Ink[] => {
  const [r, [x, y]] = [rng(4141), top(X0, 9.9, 0.27)]
  const cane = (up: number) => `M${at([x - 36, y + 15 - up])}Q${at([x - 20, y - 2 - up])} ${at([x, y + 1 - up])}T${at([x + 36, y + 14 - up])}`
  return [
    stroke(cane(0), '#4E3A28', 3), stroke(cane(1), '#9A7A54', 1.2),
    ...[[-34, 1, 11, 0.9], [32, 2, 12, -0.8], [-20, 5, 9, 0.5], [18, 4, 10, -0.5], [-8, 8, 10, 0.2], [6, 9, 11, -0.2]].flatMap(([dx, dy, z, a]) =>
      leaf(r, { x: x + dx, y: y + dy, z, a, l: 0.9, r: 0.7 }, r(0.55, 0.85), s, 0)),
  ]
}

/** Abelha: o corpo listrado e as asas em borrão. */
const Bee = () => (
  <g>
    <path d={disc([-0.6, -2.6], 2.6, 1.3) + disc([1.4, -2.4], 1.8, 1)} fill="#F2F6FA" opacity="0.7" />
    <path d="M-4 0.300Q-3 -1.900 0 -1.700Q3.200 -1.700 3.600 0.100Q2.600 1.900 -0.400 1.700Q-3.200 1.700 -4 0.300Z" fill="#E0A02E" />
    <path d="M-2.900 -1.100Q-2.200 0.400 -2.700 1.300M-1.400 -1.600Q-0.700 0 -1.200 1.600M1.600 -1.600Q3.600 -1.200 3.500 0.200Q2.800 1.500 1.300 1.500Q2.200 0 1.600 -1.600Z" fill="#3A2412" stroke="#3A2412" strokeWidth="0.7" />
  </g>
)
const BEES: [number, number, number, number][] = [[2.66, -0.5, 8.4, 0], [3.5, -0.42, 10.2, -3], [4.32, -0.6, 9.2, -6], [5.36, -0.5, 11.4, -2]]

/** Teia entre o palanque da esquina e o arame, com o orvalho nos fios. */
const RAYS = Array.from({ length: 13 }, (_, i): Pt => {
  const g = (i / 13) * 6.283 + (i % 3) * 0.07
  return [Math.cos(g) * (i % 4 === 1 ? 27 : 23), Math.sin(g) * (i % 3 === 0 ? 26 : 22)]
})
// Fios de amarra: ao palanque, à esquerda; ao tronco, à direita; e à barra, em cima.
const GUYS: Pt[] = [[-31, -32], [-31, 6], [-30, 29], [51, -24], [51, 14], [-4, -46], [15, -46]]
const web = (() => {
  const [rings, dew, r] = [[] as Pt[][], new Batch(), rng(31)]
  for (let n = 1; n < 9; n++) rings.push([...RAYS, RAYS[0]].map(([x, y]): Pt => [x * n * 0.108 + 0.4, y * n * 0.108 + n * 0.12]))
  for (const ring of rings) for (let i = 0; i < 13; i++) for (const t of [0.25, 0.6]) if (r() < 0.62) {
    const [[a, b], [c, d]] = [ring[i], ring[i + 1]]
    dew.add(r() < 0.4 ? '#FFFFFF' : '#CFE2EE', `M${at([a + (c - a) * t, b + (d - b) * t + 0.5])}h.1`)
  }
  // Os fios de volta cedem um pouco entre os raios.
  const sag = rings.map((ring) => ring.map(([x, y], i) => (i ? `Q${at([((x + ring[i - 1][0]) / 2) * 0.93, ((y + ring[i - 1][1]) / 2) * 0.93 + 0.6])} ${at([x, y])}` : `M${at([x, y])}`)).join('')).join('')
  return [stroke([...RAYS, ...GUYS].map((p) => line([[0, 0], p])).join(''), '#EDF3F6', 0.45, 0.5), stroke(sag, '#EDF3F6', 0.4, 0.5), ...dew.strokes(1, 0.85)] as Ink[]
})()
const Web = ({ y }: { y: number }) => (
  <g transform={`translate(884 ${y})`}>
    <Inks of={web} />
    {[[-11, -7], [7, -13], [14, 5], [-5, 12]].map(([a, b], i) =>
      <path key={a} className="cx-vines-dew" style={loop(2.6 + i * 0.7, -i * 1.3)}
      d={`M${a} ${b - 4}L${a + 0.8} ${b}L${a} ${b + 4}L${a - 0.8} ${b}ZM${a - 4} ${b}L${a} ${b - 0.8}L${a + 4} ${b}L${a} ${b + 0.8}Z`}
      fill="#FFFFFF" />)}
  </g>
)

/** Folhas que se soltam da barra: ficam presas por um tempo, caem de lado a lado e somem no chão. */
const DROPS: [number, number, number, number, number][] = [
  [2.78, 14, -2, 0, 20], [3.14, 17, -9, 2, -30], [4.1, 15, -5, 1, 34], [4.86, 19, -14, 0, -26], [5.7, 16, -11, 1, 28],
]
const Drops = () => {
  const r = rng(93)
  return <g>{DROPS.map(([x, dur, lag, hue, dx]) => (
    <g key={x} transform={`translate(${at(top(x, Z0, -0.32))})`}>
      <g className="cx-vines-drop" style={loop(dur, lag, { '--dx': `${dx}px` })}><Inks of={leaf(r, { x: 0, y: 0, z: 9.5, a: 0.2, l: 0.8 }, 0.8, 2, hue).slice(1)} /></g>
    </g>
  ))}</g>
}

/** Réstias do verão: o sol que desce da folhagem para as manchas do chão. */
const BEAMS = [[3.02, 0.12, 0.2], [3.86, 0.2, 0.34], [4.9, 0.1, 0.2], [5.52, 0.14, 0.26]].map(([x, w, wide]) => {
  const [[a, b], k] = [top(x, 10.6, -0.3), px(10.6)]
  return poly([[a, b], [a + w * k, b], [a + (0.62 + wide) * k, b + 1.62 * k], [a + 0.55 * k, b + 1.66 * k]])
}).join('')

export const VineyardLife = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  return (
    <g>
      {s === 1 && (
        <g className="place-day">
          <linearGradient id={id('cx-vines-beam')} gradientUnits="userSpaceOnUse" x1="0" y1="530" x2="40" y2="705">
            <stop offset="0" stopColor="#FFF2B0" stopOpacity="0.34" />
            <stop offset="1" stopColor="#FFF2B0" stopOpacity="0.05" />
          </linearGradient>
          <path className="cx-breathe" d={BEAMS} fill={url('cx-vines-beam')} />
        </g>
      )}
      {s > 1 && <Web y={s === 3 ? 550 : 586} />}
      {s < 3 && <Hanging s={s as Leafy} url={url} />}
      {s === 2 && <Drops />}
      <g className="place-day">
        {s === 1 && BEES.map(([x, y, dur, lag]) => (
          <g key={x} transform={`translate(${at(top(x, Z0, y))})`}><g className="cx-vines-bee" style={loop(dur, lag)}><Bee /></g></g>
        ))}
        <g transform={`translate(${at(top(X0, 9.9, s === 3 ? 0.11 : 0.27))})`}><Thrush /></g>
        {s < 3 && <Inks of={roost(s as Leafy)} />}
      </g>
    </g>
  )
})
