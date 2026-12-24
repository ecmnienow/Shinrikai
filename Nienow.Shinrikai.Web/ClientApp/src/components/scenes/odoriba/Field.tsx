import type { CSSProperties } from 'react'
import { blob, num, type Pt } from '../../battle/art'
import { type Scene } from './stage'

// Cerca de bambu (yotsume-gaki, de quadrados vazados) que separa o quintal da loja do campo, atrás do varal.
const FENCE_POSTS = [334, 350, 366, 382]
const FENCE = 'M330 254H386M330 262H386' + Array.from({ length: 12 }, (_, k) => `M${331 + k * 4.6} 251V268`).join('')
// Pedras soltas no campo e a sandália de palha (waraji) gasta que um viajante largou na beira da trilha.
const PEBBLES = [[404, 268, 2.4], [444, 280, 1.8], [512, 296, 2.2], [590, 278, 1.6], [654, 284, 2], [470, 286, 1.4]]
const pebble = (x: number, y: number, r: number) => blob([x, y], r, r * 0.62, x, 0.3)
const WARAJI = 'M0 0Q-1 -2 2 -2.6H9Q11 -2 10 0Q9 1.4 2 1.2Q-0.4 1 0 0Z'
const WARAJI_WEAVE = 'M2.6 -2.2V1M5 -2.4V1.2M7.4 -2.4V1.2M1 -0.6H9.6'
// Grilos do outono (suzumushi, matsumushi), que se ia ouvir no campo nas noites de lua (mushi-kiki): pousados no
// capim, cantando; calam quando a roda se dispersa.
const CRICKETS = [[418, 306, -20], [588, 300, 15], [462, 282, -10]]
const CRICKET = 'M0 0Q2 -1.4 5 -0.6Q6 0 5 0.6Q2 1.2 0 0ZM5 -0.4L8 -2.6M5 0.4L8.4 -1.4M1.6 0.6L0.4 2.4M3 0.8L3.4 2.6'
// Rastro das patinhas da Tora atravessando o campo da loja até a roda, que o aprendiz seguiu; no amanhecer o orvalho o
// deixa nítido. Cada pegada: x, y.
const TRAIL = Array.from({ length: 9 }, (_, k): Pt => [392 + k * 11, 290 - k * 2.6 + (k % 2) * 3])

/** A cerca, as pedras, a sandália e o rastro das patas da gata até a roda. */
export function Field({ dawn }: Scene) {
  const [dark, mid, lit] = dawn ? ['#3A2E1E', '#9A865A', '#F0D8A0'] : ['#101624', '#3A4358', '#8FA0C4']
  return (
    <g>
      <path d={FENCE_POSTS.map((x) => `M${x} 270l-9 5`).join('') + 'M326 266L380 266'} stroke="#050912" strokeWidth={1.4} opacity={0.25} />
      <path d={FENCE_POSTS.map((x) => `M${x} 250V270`).join('')} stroke={dark} strokeWidth={1.8} />
      <path d={FENCE_POSTS.map((x) => `M${x + 0.6} 250V269`).join('')} stroke={lit} strokeWidth={0.35} opacity={0.5} />
      <path d={FENCE} fill="none" stroke={mid} strokeWidth={0.9} />
      <path d="M330 253.6H386M330 261.6H386" stroke={lit} strokeWidth={0.3} opacity={0.7} />
      {/* Os nós do bambu. */}
      <path d={Array.from({ length: 12 }, (_, k) => `M${num(330.4 + k * 4.6)} ${257 + (k % 3)}h1.2`).join('')} stroke={dark} strokeWidth={0.35} />
      {/* As amarrações de corda de palmeira (shuro) nos cruzamentos. */}
      <path d={FENCE_POSTS.map((x) => `M${x - 1} 253l2 2M${x - 1} 261l2 2`).join('')} stroke="#1A140C" strokeWidth={0.6} />
      {/* Pedra: a sombra no pé, a massa e o alto que pega a lua. */}
      <path d={PEBBLES.map(([x, y, r]) => pebble(x - r * 0.3, y + r * 0.4, r * 1.2)).join('')} fill="#050912" opacity={0.35} />
      <path d={PEBBLES.map(([x, y, r]) => pebble(x, y, r)).join('')} fill={dawn ? '#8A8278' : '#4A5264'} />
      <path d={PEBBLES.map(([x, y, r]) => pebble(x + r * 0.16, y - r * 0.2, r * 0.6)).join('')} fill={dawn ? '#D8C8B4' : '#98A4BC'} opacity={0.7} />
      <g transform="translate(476 300) rotate(-12)">
        <path d={WARAJI} fill={dawn ? '#B8A070' : '#5E6274'} />
        <path d={WARAJI_WEAVE} fill="none" stroke={dark} strokeWidth={0.4} opacity={0.7} />
        <path d="M2 -2.4Q4 -5 7 -2.4" fill="none" stroke={mid} strokeWidth={0.5} />
      </g>
      <g fill={dawn ? '#3E4424' : '#080E16'} opacity={dawn ? 0.8 : 0.5}>
        {TRAIL.map(([x, y], i) => (
          <g key={i} transform={`translate(${num(x)} ${num(y)}) scale(1 .45)`}>
            <ellipse rx="1.6" ry="1.4" />
            {[-1.8, -0.6, 0.6, 1.8].map((dx) => <circle key={dx} cx={dx} cy="-2.2" r="0.6" />)}
          </g>
        ))}
      </g>
    </g>
  )
}

/** Os grilos cantando no capim. */
export const Crickets = () => (
  <g>
    {CRICKETS.map(([x, y, a], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
        <path d="M-4 3Q0 0 6 -1" fill="none" stroke="#5E7A8A" strokeWidth={0.6} />
        <path d={CRICKET} fill="#0E1018" stroke="#5E6E8E" strokeWidth={0.2} />
        {[0, 1].map((k) => <path key={k} className="odo-crow" d={`M${-2 - k * 2.4} ${-2 - k}q-1.4 1.6 0 3.4`} fill="none" stroke="#C8C4B0" strokeWidth={0.4} style={{ '--i': k + i } as CSSProperties} />)}
      </g>
    ))}
  </g>
)
