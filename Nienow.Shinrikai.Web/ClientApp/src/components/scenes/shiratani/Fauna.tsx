import { useState } from 'react'
import { STILL, taper, useDef, type Pt } from '../../battle/art'
import { DUSK, soft } from './layout'

/*
 * Os bichos da ilha, mansos enquanto ela é só uma moça cantando: uma corça de yakushika, pequena e escura no pelo de outono,
 * pastando o musgo dentro de um facho de sol, e um macaco de Yakushima sentado numa pedra junto da cascata. Quando ela se
 * revela, a corça dá o salto de alarme (a garupa branca se abre) e some atrás do cedro grande, e o macaco pula para trás do
 * cedro da direita. Só existem se a cena começou na isca; no combate não voltam.
 */
type Leg = [Pt, Pt, Pt, Pt]
const leg = ([hip, knee, ankle, hoof]: Leg, r: number) => taper(hip, knee, r, r * 0.62) + taper(knee, ankle, r * 0.55, r * 0.42) + taper(ankle, hoof, r * 0.42, r * 0.36)
const hoof = ([, , , [x, y]]: Leg) => `M${x - 1.6} ${y}L${x - 1.2} ${y - 2.2}L${x + 1.4} ${y - 2.2}L${x + 1.8} ${y}Z`

// Corça pastando, virada para a esquerda: cascos em y 0, peito em x 0, cernelha a 40.
const GRAZE = {
  torso: soft([[2, -29], [8, -38], [16, -41], [30, -40], [44, -41], [54, -42], [60, -38], [62, -31], [59, -25], [52, -22], [40, -21], [26, -20], [14, -21], [6, -23]]),
  neck: soft([[15, -39], [8, -36], [0, -29], [-6, -21], [-10, -17], [-15, -14], [-20, -8], [-23, -3], [-20, -1], [-15, -4], [-10, -9], [-4, -16], [3, -24], [9, -26]]),
  ears: ['M-9 -16C-9 -21 -7 -25 -4 -27C-3 -23 -5 -19 -7 -16Z', 'M-12 -15C-13 -20 -14 -23 -16 -25C-17 -21 -15 -17 -13 -14Z'],
  eye: [-14, -10] as Pt,
  near: [[[8, -24], [7, -12], [6, -3], [5, 0]], [[54, -28], [57, -13], [54, -3], [53, 0]]] as Leg[],
  far: [[[14, -23], [15, -12], [16, -3], [17, 0]], [[47, -26], [50, -12], [47, -3], [46, 0]]] as Leg[],
  rump: 'M58.6 -40C60.8 -39 61.8 -36 61.4 -33C60.4 -33.4 59.6 -35 59.2 -37Z',
  tail: 'M59.6 -39C61.6 -38 62.4 -35 61.6 -32.4C60.6 -33.6 59.8 -36 59.6 -39Z',
}
// O salto de alarme: corpo esticado, pescoço erguido, mãos dobradas, pernas de trás abertas e a garupa branca aberta em leque.
const LEAP = {
  torso: soft([[0, -36], [8, -46], [22, -47], [38, -45], [52, -46], [60, -42], [64, -35], [60, -29], [50, -27], [34, -27], [18, -29], [6, -31]]),
  neck: soft([[12, -46], [2, -52], [-8, -58], [-14, -62], [-20, -62], [-28, -56], [-32, -52], [-29, -50], [-22, -52], [-14, -52], [-6, -46], [4, -38]]),
  ears: ['M-14 -61C-13 -66 -10 -70 -7 -71C-7 -67 -9 -63 -12 -60Z', 'M-17 -61C-18 -66 -18 -70 -20 -72C-21 -68 -20 -64 -19 -61Z'],
  eye: [-20, -57] as Pt,
  near: [[[6, -32], [-4, -27], [2, -20], [-2, -16]], [[58, -32], [70, -26], [80, -21], [84, -20]]] as Leg[],
  far: [[[12, -31], [2, -24], [8, -18], [5, -14]], [[52, -30], [64, -21], [74, -15], [78, -14]]] as Leg[],
  rump: 'M52 -46C58 -52 66 -48 67 -40C67 -32 62 -27 56 -28C58 -34 56 -41 52 -46Z',
  tail: 'M58 -46C59 -52 62 -55 64 -55C64 -51 62 -47 60 -44Z',
}

function Deer({ pose: p, className }: { pose: typeof GRAZE; className: string }) {
  const def = useDef()
  const graze = p === GRAZE
  return (
    <g className={className}>
      <path d={p.far.map((l) => leg(l, 2.6)).join('')} fill="#2E241D" />
      <path d={p.far.map(hoof).join('')} fill="#0E0A08" />
      <path d={p.torso} fill={def.url('shiratani-deer-coat')} />
      <g>
        {graze && !STILL && <animateTransform attributeName="transform" type="rotate" values="0 9 -30;-4 9 -30;0 9 -30;-2 9 -30;0 9 -30" keyTimes="0;.3;.5;.8;1" dur="5.5s" repeatCount="indefinite" />}
        <path d={p.ears[1]} fill="#2A201A" />
        <path d={p.neck} fill={def.url('shiratani-deer-coat')} />
        <path d={p.ears[0]} fill="#4A3A2E" />
        <path d={p.ears[0]} fill="none" stroke={DUSK} strokeWidth={0.5} opacity={0.6} />
        <circle cx={p.eye[0]} cy={p.eye[1]} r={1.1} fill="#0A0706" />
        <circle cx={p.eye[0] - 0.4} cy={p.eye[1] - 0.4} r={0.35} fill="#FFE6C8" />
      </g>
      <path d={p.near.map((l) => leg(l, 3)).join('')} fill="#4E4034" />
      <path d={p.near.map(hoof).join('')} fill="#120D0A" />
      <path d={p.rump} fill="#EDE6D8" />
      <path d={p.tail} fill="#1A1410" />
      <path d={p.torso} fill="none" stroke={DUSK} strokeWidth={0.8} strokeDasharray="60 400" opacity={0.75} />
    </g>
  )
}

// Macaco sentado, de lado para a esquerda: a pedra em y 0, o corpo curvado e os joelhos junto do peito.
const SIT = {
  body: soft([[-8, 0], [-11, -5], [-11, -12], [-8, -18], [-3, -22], [3, -23], [8, -20], [11, -13], [12, -6], [10, 0]]),
  lit: soft([[-10, -12], [-8, -18], [-3, -22], [2, -22.4], [-2, -19], [-6, -14]]),
  head: soft([[-11, -27], [-10, -32], [-6, -34.5], [-1, -33.5], [1.5, -30], [1, -25], [-3, -22.5], [-8, -22.5]]),
  face: 'M-11.4 -28C-11.6 -31 -9.8 -32.4 -7.8 -31.8C-6.6 -31.2 -6.6 -28.6 -7.2 -26.6C-7.8 -24.8 -9.6 -24.4 -10.8 -25.6Z',
  limb: taper([4, -4], [-9, -13], 3.8, 2.8) + taper([-9, -13], [-12, -1], 2.6, 2) + taper([-1, -19], [-8, -10], 2.4, 1.9) + taper([-8, -10], [-13, -9], 1.9, 1.5),
  tail: taper([10, -2], [14, 1], 1.6, 1),
}
const SPRING = {
  body: soft([[-14, -12], [-8, -20], [2, -24], [12, -26], [18, -24], [16, -18], [6, -14], [-4, -10]]),
  lit: soft([[-8, -20], [2, -24], [12, -26], [8, -23], [-2, -21]]),
  head: soft([[16, -30], [20, -34], [25, -33], [27, -29], [25, -25], [20, -24], [16, -26]]),
  face: 'M23 -32C25.4 -32 27 -30 26.6 -28C26.2 -26.2 24.4 -25.6 23 -26.4C22 -27.4 21.8 -31 23 -32Z',
  limb: taper([12, -24], [24, -20], 2.2, 1.6) + taper([10, -22], [22, -15], 2.2, 1.6) + taper([-10, -14], [-20, -8], 3, 2) + taper([-8, -12], [-18, -2], 3, 2),
  tail: taper([-14, -14], [-17, -20], 1.6, 1),
}

function Monkey({ pose: p, className }: { pose: typeof SIT; className: string }) {
  const sit = p === SIT
  return (
    <g className={className}>
      <path d={p.tail} fill="#3E342C" />
      <path d={p.body} fill="#54483E" />
      <path d={p.lit} fill="#8E7C68" />
      <path d={p.limb} fill="#4A3F36" />
      <g>
        {sit && !STILL && <animateTransform attributeName="transform" type="rotate" values="0 -2 -22;-10 -2 -22;-10 -2 -22;4 -2 -22;0 -2 -22" keyTimes="0;.2;.5;.7;1" dur="7s" repeatCount="indefinite" />}
        <path d={p.head} fill="#665648" />
        <path d={p.face} fill="#C26E62" />
        <path d={sit ? 'M-10.6 -29.2h1.1M-8.6 -29.4h.9' : 'M23.6 -30h1M25.2 -29.8h.9'} stroke="#1E1210" strokeWidth={0.9} strokeLinecap="round" />
      </g>
      <path d={p.body} fill="none" stroke={DUSK} strokeWidth={0.7} strokeDasharray="22 200" strokeDashoffset={-10} opacity={0.6} />
    </g>
  )
}

/** Corça e macaco; present guarda se a cena começou na isca, e a classe fled dispara a fuga, uma vez. */
export function Fauna({ lure }: { lure: boolean }) {
  const def = useDef()
  const [present] = useState(lure)
  if (!present) return null
  return (
    <g className={lure ? undefined : 'shiratani-fled'}>
      <defs>
        <linearGradient id={def.id('shiratani-deer-coat')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E4A3A" />
          <stop offset=".45" stopColor="#45362B" />
          <stop offset="1" stopColor="#6E5E4C" />
        </linearGradient>
      </defs>
      <g className="shiratani-deer">
        <g transform="translate(198 238) scale(.95)">
          <Deer pose={GRAZE} className="shiratani-rest" />
          <Deer pose={LEAP} className="shiratani-leap" />
        </g>
      </g>
      <g className="shiratani-monkey">
        <g transform="translate(626 226) scale(1.15)">
          <Monkey pose={SIT} className="shiratani-rest" />
          <Monkey pose={SPRING} className="shiratani-leap" />
        </g>
      </g>
    </g>
  )
}
