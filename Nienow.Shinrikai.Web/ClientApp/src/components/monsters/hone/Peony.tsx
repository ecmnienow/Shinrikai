import { add, noise, num, polar, pt, type Pt } from '../../battle/art'
import { PEONY } from './look'

/**
 * Peônia (botan) de seda: as pétalas em três voltas, de fora para dentro, franzidas na borda, com o miolo de estames
 * dourados. Enfeita o kanzashi e a lanterna. tint 0 é o carmim vivo, até 1 o murcho escurecido.
 */
const peonyRing = (r: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const a = (360 / n) * k + noise(seed + k) * 20
  const [p0, p1] = [polar(r * 0.3, a - 18), polar(r * 0.3, a + 18)]
  const tip = polar(r * (0.9 + noise(seed + k + 5) * 0.2), a)
  const [c0, c1] = [polar(r * 1.05, a - 34), polar(r * 1.05, a + 34)]
  return `M${pt(p0)}C${pt(c0)} ${pt(add(tip, polar(r * 0.3, a - 90)))} ${pt(tip)}C${pt(add(tip, polar(r * 0.3, a + 90)))} ${pt(c1)} ${pt(p1)}Z`
}).join('')
const PEONY_RINGS = [peonyRing(1, 7, 101), peonyRing(0.74, 6, 111), peonyRing(0.48, 5, 121)]
const PEONY_FRILL = Array.from({ length: 14 }, (_, k) => {
  const a = k * 25.7
  return `M${pt(polar(0.72, a))}l${pt(polar(0.14, a + 70))}`
}).join('')
export function Peony({ at: [x, y], r, tint }: { at: Pt; r: number; tint: number }) {
  const c = PEONY[tint > 0.5 ? 1 : 0]
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <path d={PEONY_RINGS[0]} fill={c[0]} stroke={c[2]} strokeWidth={0.04} />
      <path d={PEONY_RINGS[1]} fill={c[1]} stroke={c[2]} strokeWidth={0.04} transform="rotate(20)" />
      <path d={PEONY_RINGS[2]} fill={c[2]} stroke={c[3]} strokeWidth={0.04} transform="rotate(-14)" />
      <path d={PEONY_FRILL} fill="none" stroke={c[3]} strokeWidth={0.04} opacity={0.6} />
      <circle r="0.2" fill="#F2C650" />
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={num(Math.cos((a * Math.PI) / 180) * 0.16)} cy={num(Math.sin((a * Math.PI) / 180) * 0.16)} r="0.05" fill="#8A5A10" />)}
      <ellipse cx="-0.3" cy="-0.36" rx="0.3" ry="0.12" fill="#FFFFFF" opacity={0.35} />
    </g>
  )
}
