import { blob, noise, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { PALETTE, type Season } from './layout'

/** Pedra lavrada do pátio: os tons do volume (luz da esquerda) e o sulco de cinzel. */
export const stoneTones = (s: Season) => {
  const [light, stone, dark] = [PALETTE.stoneLight[s], PALETTE.stone[s], PALETTE.stoneDark[s]]
  return {
    lit: mix(light, PALETTE.light[s], 0.6),
    base: light,
    half: mix(light, stone, 0.75),
    shade: mix(stone, dark, 0.5),
    deep: mix(dark, '#3A3448', 0.25),
    pit: shade(dark, 0.55),
    // Luz devolvida pelo granito do chão, na borda da sombra.
    bounce: mix(stone, PALETTE.gravel[s], 0.45),
    lichen: mix(['#D2D6AE', '#C2CC9A', '#D8C88A', '#CCD4C4'][s], light, 0.25),
    moss: mix(PALETTE.moss[s], dark, 0.2),
  }
}
export type Tones = ReturnType<typeof stoneTones>

/** Crosta de musgo ou líquen: grumos miúdos que se adensam no meio da mancha. */
export const crust = ([x, y]: Pt, rx: number, ry: number, seed: number, n = 11) => Array.from({ length: n }, (_, k) => {
  const [a, d] = [noise(seed + k) * Math.PI * 2, noise(seed + k + 0.4) ** 0.7]
  const r = Math.min(rx, ry) * (0.75 - d * 0.42)
  return blob([x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry], r * 1.25, r, seed + k * 13, 0.5)
}).join('')

/** Sulco: a parede do lado do sol fica na sombra e a oposta apanha um fio de luz. */
export const Carve = ({ d, w, t, o = 0.75, lit = 1 }: { d: string; w: number; t: Tones; o?: number; lit?: 1 | -1 }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={o}>
    <path d={d} transform={`translate(${w * 0.6 * lit} ${w * 0.6})`} stroke={t.lit} strokeWidth={w * 0.8} />
    <path d={d} stroke={t.deep} strokeWidth={w} />
  </g>
)
