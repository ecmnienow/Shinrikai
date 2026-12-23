import type { CSSProperties } from 'react'
import { noise, pt, type Pt } from '../../battle/art'
import { DUSK, FUR, MOONLIGHT } from './coat'
import { blade } from './fur'

/*
 * Pelo comprido que o vento da noite mexe: cada mecha gira presa na raiz, com atraso crescente do peito para a garupa, para
 * a rajada ser vista passando pelo corpo. Derrotada, param (a amplitude vem de --amp).
 */
// edge é a direção da silhueta em at: as raízes se espalham ao longo dela, para nenhum fio nascer solto no ar.
type Lock = { at: Pt; edge: number; deg: number; len: number; count: number; spread: number }
const BACK: Lock[] = [
  { at: [348, 158], edge: 4, deg: -14, len: 15, count: 11, spread: 15 },
  { at: [372, 158], edge: 8, deg: -4, len: 14, count: 10, spread: 16 },
  { at: [398, 162], edge: 12, deg: 2, len: 13, count: 10, spread: 17 },
  { at: [424, 166], edge: 4, deg: 0, len: 12, count: 9, spread: 17 },
  { at: [450, 166], edge: -6, deg: -8, len: 13, count: 9, spread: 16 },
  { at: [476, 162], edge: -10, deg: -4, len: 14, count: 10, spread: 14 },
]
const SIDES: Lock[] = [
  { at: [306, 206], edge: 80, deg: 112, len: 18, count: 10, spread: 9 },
  { at: [314, 228], edge: 58, deg: 96, len: 17, count: 11, spread: 12 },
  { at: [338, 240], edge: -4, deg: 72, len: 16, count: 11, spread: 16 },
  { at: [372, 236], edge: -18, deg: 44, len: 14, count: 10, spread: 16 },
  { at: [404, 224], edge: -28, deg: 32, len: 12, count: 9, spread: 15 },
  { at: [522, 214], edge: 98, deg: 74, len: 15, count: 10, spread: 9 },
  { at: [514, 228], edge: 140, deg: 96, len: 12, count: 8, spread: 10 },
]
const NECK: Lock[] = [
  { at: [284, 176], edge: 48, deg: 106, len: 19, count: 11, spread: 9 },
  { at: [300, 194], edge: 50, deg: 98, len: 20, count: 11, spread: 11 },
  { at: [318, 136], edge: 48, deg: 40, len: 14, count: 10, spread: 11 },
  { at: [334, 154], edge: 58, deg: 34, len: 15, count: 10, spread: 11 },
]
// No espaço da cabeça: a ponta das suíças.
const CHEEK: Lock[] = [
  { at: [303, 134], edge: 100, deg: 44, len: 13, count: 9, spread: 8 },
  { at: [292, 147], edge: 150, deg: 74, len: 13, count: 9, spread: 10 },
]

const drawn = (locks: Lock[], seed: number) => locks.map(({ at, edge, deg, len, count, spread }, i) => {
  const grow = (k: number, stretch: number, w: number, turn = 0) => {
    const n = seed + i * 40 + k
    const off = (noise(n) - 0.5) * spread
    const a = (edge * Math.PI) / 180
    return blade(Math.cos(a) * off, Math.sin(a) * off, deg + turn + (noise(n + 13) - 0.5) * 24, len * stretch * (0.6 + noise(n + 26) * 0.7), w, 0.1)
  }
  return {
    at,
    fill: Array.from({ length: count }, (_, k) => grow(k, 1, 1.5)).join(''),
    shade: Array.from({ length: Math.ceil(count / 2) }, (_, k) => grow(k, 0.9, 0.7, 5)).join(''),
    glint: Array.from({ length: Math.ceil(count / 2) }, (_, k) => grow(k + 20, 1.2, 0.45, -4)).join(''),
  }
})
const LOCKS = { back: drawn(BACK, 7101), sides: drawn(SIDES, 7401), neck: drawn(NECK, 7801), cheek: drawn(CHEEK, 8001) }

export function Windswept({ part, s }: { part: keyof typeof LOCKS; s: number }) {
  return (
    <>
      {LOCKS[part].map(({ at, fill, shade, glint }) => (
        <g key={pt(at)} transform={`translate(${pt(at)})`}>
          <g className="kitsune-gust" style={{ '--lag': `${(-(at[0] - 280) / 110).toFixed(2)}s` } as CSSProperties}>
            <path d={shade} fill={DUSK} opacity={0.24} />
            <path d={fill} fill={FUR[s]} opacity={part === 'sides' ? 0.6 : 0.85} />
            <path d={glint} fill={MOONLIGHT} opacity={s === 4 ? 0.3 : 0.65} />
          </g>
        </g>
      ))}
    </>
  )
}
