import type { CSSProperties } from 'react'
import { noise, num, polar, pt, type Pt } from '../../battle/art'

// Libélula-vermelha (akatombo) pousada de asas abertas na ponta do susuki no amanhecer, ainda fria do sereno.
const AKATOMBO = 'M0 0L9 0.4'
const AKATOMBO_WINGS = 'M2 0Q3 -4 5 -4.4Q4.4 -1 2.6 0ZM2 0Q3 4 5 4.4Q4.4 1 2.6 0ZM3 0Q4.4 -3.4 6.6 -3.2Q5.6 -0.6 3.4 0ZM3 0Q4.4 3.4 6.6 3.2Q5.6 0.6 3.4 0Z'
// Teia de aranha (kumo no su) entre as hastes de susuki da direita, que o orvalho do amanhecer revela.
const WEB_SPOKES = Array.from({ length: 8 }, (_, k) => polar(8, k * 45))
const WEB_RINGS = [2.4, 4.4, 6.4].map((r) => Array.from({ length: 9 }, (_, k) => pt(polar(r, k * 45 + 8))).join('L'))
// Galo do amanhecer no telhado: corpo, crista e a cauda em arco.
const ROOSTER = 'M0 0C2 -6 8 -8 12 -6L14 -12L17 -9L16 -4C18 0 16 6 10 8C4 9 -2 6 0 0Z'
const ROOSTER_TAIL = 'M0 1C-8 -2 -12 -10 -10 -18C-6 -12 -4 -8 2 -4Z'
// Orvalho no capim do amanhecer: gotas que brilham nas pontas.
const DEW = Array.from({ length: 30 }, (_, k): Pt => [380 + noise(k + 980) * 300, 262 + noise(k + 1010) * 64])

// Amanhecer: o galo canta no telhado da loja, o orvalho brilha no capim e a libélula espera o sol.
export function Dawn() {
  return (
    <g>
      <g transform="translate(118 112)">
        <g className="odo-rooster">
          <path d={ROOSTER_TAIL} fill="#1E1A16" />
          <path d={ROOSTER} fill="#2A2420" />
          <path d="M12 -6L14 -12L17 -9" fill="#C8302A" />
          <path d="M16.6 -4l3 .6l-3 1Z" fill="#D8A040" />
          <path d="M15.4 -2.4q1 2 -.4 3" fill="#C8302A" />
          <path d="M6 8V12M9 8V12" stroke="#D8A040" strokeWidth={0.8} />
          <path d="M2 -2Q6 -4 10 -1" fill="none" stroke="#8A5A2A" strokeWidth={0.6} opacity={0.7} />
          {[0, 1, 2].map((i) => <path key={i} className="odo-crow" d={`M${23 + i * 4} ${-8 - i * 2}q3 4 0 8`} fill="none" stroke="#F0E8D0" strokeWidth={0.8} style={{ '--i': i } as CSSProperties} />)}
        </g>
      </g>
      <g fill="#F4FAFF">
        {DEW.map(([x, y], i) => <circle key={i} className="odo-star" cx={num(x)} cy={num(y)} r="0.6" style={{ '--i': i % 7 } as CSSProperties} />)}
      </g>
      <g transform="translate(668 274)" fill="none" stroke="#E8F0F8" strokeWidth={0.2} opacity={0.8}>
        <path d={WEB_SPOKES.map((p) => `M0 0L${pt(p)}`).join('')} />
        {WEB_RINGS.map((d) => <path key={d} d={`M${d}`} />)}
        <path d="M-0.8 -0.6Q0 -1.6 0.8 -0.6Q1 0.8 0 1.4Q-1 0.8 -0.8 -0.6Z" fill="#2A2420" stroke="none" />
        <path d={`M${pt(WEB_SPOKES[2])}L1 -12M${pt(WEB_SPOKES[6])}L-1 12`} />
      </g>
      <g transform="translate(668 274)" fill="#F4FAFF">
        {WEB_SPOKES.map(([x, y], i) => <circle key={i} className="odo-star" cx={num(x)} cy={num(y)} r="0.45" style={{ '--i': i % 7 } as CSSProperties} />)}
      </g>
      <g transform="translate(660 262) rotate(-14)">
        <path d={AKATOMBO_WINGS} fill="#E8F0F8" opacity={0.5} stroke="#C8D0D8" strokeWidth={0.15} />
        <path d={AKATOMBO} stroke="#C8382A" strokeWidth={0.9} strokeLinecap="round" />
        <circle cx="-0.4" cy="0" r="0.9" fill="#8A2A1E" />
      </g>
    </g>
  )
}
