import type { CSSProperties } from 'react'
import type { Pt } from '../../../battle/art'
import { Batch, dab, rng, stroke, at, type Ink, type Rng } from '../draw'
import { Inks } from '../Inks'
import type { Season } from '../layout'
import { macela, plumes, tussock } from './meadow'
import { lance } from './shapes'

/** Capim alto dos cantos de baixo, na frente de tudo, com a flor de cada estação; cada touceira balança em volta do pé. */
// Pé, altura, abertura, lâminas e o que nasce no meio dela.
type Clump = [Pt, number, number, number, 'plume' | 'flower' | '']
const CLUMPS: Clump[] = [[[1196, 734], 58, 52, 40, ''], [[1258, 738], 104, 62, 60, 'plume'], [[1226, 742], 62, 58, 46, 'flower'], [[10, 734], 62, 44, 36, ''],
  [[66, 740], 48, 46, 36, 'flower']]

/** Verbena do campo: umbela de flores miúdas roxas, de haste dura. */
const verbena = (r: Rng, [x, y]: Pt, h: number, s: Season): Ink[] => {
  const [stem, leaf, bloom] = [[] as string[], new Batch(), new Batch()]
  const inks = s === 0 ? ['#5E3A94', '#8E62C4', '#C9A2EC'] : ['#7A3486', '#B05CB4', '#E4A6DC']
  for (let i = 0; i < 5; i++) {
    const tip: Pt = [x + (i - 2) * h * 0.2 + r(-3, 3), y - h * r(0.78, 1.08)]
    stem.push(`M${at([x + (i - 2) * 3, y])}Q${at([x + (i - 2) * h * 0.05, y - h * 0.5])} ${at(tip)}`)
    for (const t of [0.42, 0.62]) for (const side of [-1, 1]) leaf.add(side < 0 ? '#7DA64A' : '#3F6E36',
      lance(x + (tip[0] - x) * t, y + (tip[1] - y) * t, h * 0.17, h * 0.035, -1.57 + side * 0.9))
    for (let k = 0; k < 13; k++) {
      const [a, d] = [k * 2.4, Math.sqrt(k / 13) * h * 0.1]
      const [fx, fy] = [tip[0] + Math.cos(a) * d, tip[1] + Math.sin(a) * d * 0.55]
      for (let q = 0; q < 5; q++) bloom.add(inks[k > 8 && Math.sin(a) > 0 ? 0 : Math.sin(a) < 0 || k < 3 ? 2 : 1],
        dab(fx + Math.cos(q * 1.257) * h * 0.02, fy + Math.sin(q * 1.257) * h * 0.014, h * 0.036, h * 0.02, q * 1.257))
    }
  }
  return [stroke(stem.join(''), '#4F7A3A', 1.5), ...leaf.fills(), ...bloom.fills()]
}

export const Corners = ({ s }: { s: Season }) => {
  const r = rng(409)
  return CLUMPS.map(([p, h, w, n, extra], k) => (
    <g key={k} className="cx-near-lean" style={{ transformOrigin: `${p[0]}px ${p[1]}px`, animationDuration: `${4.6 + k * 0.7}s`,
      animationDelay: `${-k * 1.3}s` } as CSSProperties}>
      <Inks of={[
        ...(extra === 'plume' ? plumes(r, p, h * 1.12, w * 0.5, 7, s) : []), ...tussock(r, p, h, w, n, s),
        ...(extra !== 'flower' ? [] : s < 2 ? verbena(r, [p[0], p[1] - 4], h * 1.05, s) : macela(r, [p[0], p[1] - 4], h, s)),
      ]} />
    </g>
  ))
}
