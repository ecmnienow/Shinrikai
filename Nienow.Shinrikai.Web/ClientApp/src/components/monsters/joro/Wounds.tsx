import type { ReactNode } from 'react'
import { add, at as onCurve, blob, frame, noise, num, polar, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { PLACE, skin, toEdge } from './dome'
import { Crack, Rill } from './Injury'
import { BLOOD, CRUST, line, pick, smooth, WALL } from './look'

/**
 * Ferimentos do abdome, um por ponto de vida perdido. Cada golpe deixa a sua marca: a garra rasga, a ponta fura, a pancada
 * racha a casca, e com o tempo ela levanta em placas, cai e mostra o que há dentro (as glândulas da digestão, em cachos, e
 * as da seda, em tubos cor de âmbar). Tudo sangra hemolinfa azul, na largura da própria ferida.
 */
const EDGE = '#F0DCA0'
const FLESH = '#8FA9AE'
const SINEW = '#CFC8B0'

/**
 * Buraco na casca: o luar entra do alto, à direita, e só acende a espessura do lado de baixo, à esquerda (o fundo é a mesma
 * boca, menor e puxada para o lado da luz). inner é o que se vê lá dentro. d é desenhada em volta da origem.
 */
const Hole = ({ d, size, children }: { d: string; size: number; children?: ReactNode }) => {
  const shift = size * 0.05
  return (
    <g>
      <path d={d} fill={WALL} stroke={CRUST} strokeWidth={0.35} />
      <path d={d} fill="none" stroke={EDGE} strokeWidth={0.5} strokeDasharray={`${num(size * 0.5)} ${num(size * 0.3)} ${num(size * 0.24)} ${num(size * 2.2)}`} opacity={0.75} />
      <path d={d} fill={CRUST} transform={`translate(${num(shift)} ${num(-shift)}) scale(0.9)`} />
      {children}
    </g>
  )
}
// Mancha escura e sem borda em volta da ferida: a casca encharcada por baixo.
const Soak = ({ rx, ry, x = 0, y = 0 }: { rx: number; ry: number; x?: number; y?: number }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={useDef().url('joro-soak')} />
export const WoundDefs = () => {
  const def = useDef()
  return (
    <defs>
      <radialGradient id={def.id('joro-soak')}>
        <stop offset="0" stopColor="#0A1A2C" stopOpacity={0.78} />
        <stop offset=".55" stopColor="#141A2A" stopOpacity={0.42} />
        <stop offset="1" stopColor="#1A1A28" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('joro-pit')} x1=".7" y1="0" x2=".3" y2="1">
        <stop offset="0" stopColor="#020308" stopOpacity={0.95} />
        <stop offset=".5" stopColor="#04060C" stopOpacity={0.45} />
        <stop offset="1" stopColor="#04060C" stopOpacity={0} />
      </linearGradient>
    </defs>
  )
}

/** Rasgo ao longo de x, de lábios desiguais que se fecham nas pontas, com o fundo molhado. */
function Tear({ len, wide, seed }: { len: number; wide: number; seed: number }) {
  const ts = samples(8)
  const edge = (side: number, k: number) => ts.map((t, i): Pt => [len * t, side * k * wide * Math.sin(Math.PI * Math.min(1, t * 1.01)) ** 0.7 * pick(seed + i + side * 20, 0.6, 1.2) + Math.sin(t * 5 + seed) * wide * 0.22])
  const mouth = (k: number, dy = 0) => smooth([...edge(-1, k), ...edge(1, k).reverse()].map(([x, y]): Pt => [x, y + dy]), true)
  return (
    <g>
      <path d={mouth(1.15, 0.3)} fill={WALL} />
      <path d={line(edge(1, 1.15).slice(2, 7).map(([x, y]): Pt => [x, y + 0.4]))} fill="none" stroke={EDGE} strokeWidth={0.4} strokeLinecap="round" opacity={0.8} />
      <path d={mouth(0.96)} fill={CRUST} />
      <path d={mouth(0.52, wide * 0.3)} fill={BLOOD.deep} />
      <path d={mouth(0.26, wide * 0.42)} fill={BLOOD.base} />
      <path d={line(edge(1, 0.4).slice(3, 6))} fill="none" stroke={BLOOD.lit} strokeWidth={0.35} strokeLinecap="round" opacity={0.8} />
    </g>
  )
}
const at = (x: number, y: number, deg = 0) => `translate(${x} ${y}) rotate(${deg})`
const Bead = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={BLOOD.base} stroke={BLOOD.deep} strokeWidth={0.25} />
    <circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill={BLOOD.lit} />
  </g>
)
// Fibra esticada entre dois pontos: larga onde se prende e fina no meio, de tão puxada.
const fiber = ([x, y]: Pt, [dx, dy]: Pt, w: number) =>
  `M${num(x - w)} ${num(y)}C${num(x + dx * 0.2)} ${num(y + dy * 0.35)} ${num(x + dx * 0.7)} ${num(y + dy * 0.6)} ${num(x + dx - w)} ${num(y + dy)}L${num(x + dx + w)} ${num(y + dy)}C${num(x + dx * 0.8 + 0.3)} ${num(y + dy * 0.6)} ${num(x + dx * 0.3 + 0.4)} ${num(y + dy * 0.35)} ${num(x + w)} ${num(y)}Z`

// 1. Três garras de uma vez, a do meio mais funda.
const Rake = () => (
  <g>
    <Soak rx={19} ry={11} x={2} y={-1} />
    <g transform={at(-9, -9, 5)}><Tear len={20} wide={1.5} seed={11} /></g>
    <g transform={at(-13, -1)}><Tear len={30} wide={2.5} seed={23} /></g>
    <g transform={at(-7, 7.2, -4)}><Tear len={17} wide={1.3} seed={37} /></g>
    <path d="M-12 -1C-15 -2.4 -17.6 -2.2 -20 -3M-9 -9C-11.4 -10 -13 -9.8 -14.6 -10.6" fill="none" stroke={CRUST} strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
  </g>
)

// 2. Furo de ponta: a casca afundou em volta e os cacos ficaram virados para dentro.
const PUNCTURE = smooth([[-3.4, -0.8], [-2, -3], [0.4, -2.6], [2.6, -3.4], [3.9, -0.8], [3, 2], [0.8, 3.3], [-1.2, 2.6], [-3, 2]], true)
const Puncture = () => (
  <g>
    <Soak rx={11} ry={9} />
    <path d="M-7 3C-5.4 7 1 8.6 5.4 5.8" fill="none" stroke="#FFF0B4" strokeWidth={0.55} strokeLinecap="round" opacity={0.4} />
    <Crack pts={[[2.6, -2.4], [5.6, -4.2], [6.6, -7], [9.8, -8.8]]} w={0.7} />
    <Crack pts={[[-3, 0.6], [-6.4, 0.6], [-8.4, 3], [-11.8, 3.2]]} w={0.65} />
    <Crack pts={[[-1.4, -2.6], [-3.4, -5.4], [-3, -8.6]]} w={0.4} />
    <Crack pts={[[1, 2.8], [2.6, 5.6], [2, 8.4], [3.4, 11]]} w={0.5} />
    <Hole d={PUNCTURE} size={7}>
      <path d="M-2.6 -1.4L-1.4 -2.6L-0.6 -0.4ZM1.4 -2.4L2.8 -2.7L1.5 -0.2ZM3 0.4L2.2 1.8L1.2 0.6Z" fill="#6E5C2E" stroke={EDGE} strokeWidth={0.18} />
      <path d="M-2.3 1C-1.2 0.4 0.8 0.5 2 1.4C1.4 2.3 0.5 2.7 -0.5 2.5C-1.4 2.3 -2 1.7 -2.3 1Z" fill={BLOOD.base} />
      <path d="M-1.4 1.1C-0.6 0.8 0.5 0.9 1.2 1.4" fill="none" stroke={BLOOD.lit} strokeWidth={0.32} strokeLinecap="round" />
    </Hole>
  </g>
)

// 3. Raspão: o pelo e o verniz arrancados, riscos rasos e a hemolinfa brotando em contas.
const GRAZE = Array.from({ length: 14 }, (_, i): [Pt, Pt] => {
  const y = -6 + i * 0.95
  const x = -11 + noise(i + 60) * 7
  return [[x, y], [x + pick(i + 80, 7, 19), y + pick(i + 90, -1.6, 0.9)]]
})
const Graze = () => (
  <g>
    <Soak rx={19} ry={11} />
    <path d={blob([-1, 0], 13, 6.6, 71, 0.6, -4)} fill="#5A4A26" opacity={0.6} />
    <path d={blob([-0.4, 0.4], 10, 4.4, 83, 0.7, -4)} fill="#A8935A" opacity={0.42} />
    <path d={GRAZE.map(line).join('')} stroke={CRUST} strokeWidth={0.55} strokeLinecap="round" opacity={0.8} />
    <path d={GRAZE.filter((_, i) => i % 2 === 0).map(([a, b]) => line([add(a, [1, 0.4]), add(b, [-1, 0.4])])).join('')} stroke="#F7E7AE" strokeWidth={0.25} strokeLinecap="round" opacity={0.6} />
    <path d="M8.6 -5C10 -6.6 12.4 -7.6 14.8 -6.4C14.2 -5 12.4 -3.8 10.6 -3.9ZM10 1.2C11.6 0 14 -0.2 15.6 1.4C14.6 3 12.2 3.4 10.8 2.8Z" fill="#7A6836" stroke={CRUST} strokeWidth={0.35} />
    <path d="M8.6 -5C10 -6.6 12.4 -7.6 14.8 -6.4M10 1.2C11.6 0 14 -0.2 15.6 1.4" fill="none" stroke={EDGE} strokeWidth={0.35} strokeLinecap="round" />
    {[[-7, -2.6, 0.7], [-3.4, 1.2, 1], [0.6, -3.4, 0.6], [2.6, 2.8, 0.9], [6, -0.6, 1.1], [-5.6, 4, 0.6], [7.6, 3.6, 0.6]].map(([x, y, r]) => <Bead key={x} x={x} y={y} r={r} />)}
  </g>
)

// 4. Casca rachada do alto do dorso para baixo, com os lados desencontrados.
const FISSURE: Pt[] = [[0, -2], [1.4, 3.2], [0.2, 7], [1.8, 11.4], [-0.6, 15], [0.4, 19.4], [-2.6, 23.4], [-1.6, 28], [-3, 34]]
const Cracked = () => {
  const wall = (k: number) => FISSURE.map(([x, y], i): Pt => [x + k * pick(i + 120, 1.1, 2) * (1 - i / 9), y])
  const gap = (k: number, dx = 0) => smooth([...wall(-k), ...wall(k).reverse()].map(([x, y]): Pt => [x + dx, y]), true)
  return (
    <g>
      <Soak rx={12} ry={20} y={14} />
      <path d="M2 7C6 9 9.4 12.6 16 14.6C16.6 8 13 1.6 7.6 -1.6Z" fill={CRUST} opacity={0.2} />
      <g transform="rotate(8 1 8)"><Crack pts={[[1, 7.4], [5.4, 9], [8.6, 13], [13.6, 14], [18, 18.4], [22.6, 18.6]]} w={0.95} /></g>
      <Crack pts={[[-1.6, 20], [-6, 21.6], [-9.4, 26], [-14.6, 26.8], [-18, 30]]} w={0.85} />
      <Crack pts={[[1, 13], [4.4, 17.6], [4.8, 22], [7.4, 25.4]]} w={0.6} />
      <path d={gap(1.2, -0.7)} fill={WALL} />
      <path d={gap(1)} fill={CRUST} />
      <path d={gap(0.46, -0.3)} fill={BLOOD.deep} />
      <path d={gap(0.24, -0.4)} fill={BLOOD.base} />
      <path d="M-1.6 3.4C-0.8 5.4 -1.8 7 -1 9.4M-2.4 14.6C-1.8 17 -2 18.4 -3.4 21" fill="none" stroke={EDGE} strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
    </g>
  )
}

// 5. Placa que descolou e ficou em pé na dobradiça, com o avesso pálido à mostra e a carne úmida embaixo.
const SOCKET = smooth([[-10.4, -4], [-6, -6], [-1, -5.4], [4, -6.4], [9.4, -5.4], [11.6, -1], [9.6, 3.4], [7.6, 6.6], [3, 6.4], [0.6, 9.6], [-3.6, 8.8], [-6.4, 6.6], [-10, 7], [-12, 2]], true)
const FLAP = smooth([[-10.2, -4.6], [-4, -6.2], [3, -6], [9.4, -6], [11.4, -10.4], [9.6, -15], [5.4, -15.4], [2.4, -18], [-2.6, -17], [-6.6, -18.2], [-10.4, -14.6], [-11.8, -9]], true)
const Plate = () => (
  <g>
    <Soak rx={20} ry={16} y={1} />
    <Hole d={SOCKET} size={14}>
      <path d={smooth([[-10, 0.4], [-4, -2], [4, -1.6], [10, -0.4], [8.6, 3.6], [6.6, 5.6], [2.6, 5.6], [0.4, 8.4], [-3.4, 7.6], [-6.2, 5.6], [-9.4, 5.6]], true)} fill={FLESH} opacity={0.5} />
      <path d={Array.from({ length: 9 }, (_, i) => fiber([-8.6 + i * 2, -2.4 + noise(i + 140) * 1.4], [pick(i + 150, 1.4, 4.4), pick(i + 170, 4.4, 9)], 0.42)).join('')} fill="#D0DEDC" opacity={0.42} />
      <path d={smooth([[-9, 5.4], [-5, 3.8], [-1, 5.6], [3, 4], [8.2, 3.6], [6.6, 5.8], [2.6, 5.8], [0.4, 8.6], [-3.4, 7.8], [-6.2, 5.8]], true)} fill={BLOOD.base} opacity={0.85} />
      <path d="M-6.4 5.4C-4 4.8 -1.6 6.4 1.4 5.2" fill="none" stroke={BLOOD.lit} strokeWidth={0.4} strokeLinecap="round" />
      <path d={SOCKET} fill={useDef().url('joro-pit')} />
    </Hole>
    <path d={FLAP} fill="#5A4B2A" stroke={CRUST} strokeWidth={0.5} />
    <path d={smooth([[-10.8, -9.6], [-10, -14.4], [-6.4, -17.6], [-2.4, -16.4], [2.4, -17.4], [5.4, -14.8], [9.2, -14.4], [10.8, -10.4], [4, -11.6], [-4, -11.2]], true)} fill="#A8955E" opacity={0.62} />
    <path d="M-7.6 -7.6C-3 -9 3 -8.8 8.4 -8.2M-8.4 -12.6C-3 -14.4 3 -13.8 8.4 -12.8M-3.4 -6.8C-4.4 -10 -4.2 -13 -5 -16M3.4 -6.6C4 -9.6 3.4 -12.4 4.4 -14.6" fill="none" stroke="#33280F" strokeWidth={0.3} opacity={0.6} />
    <path d="M-1.4 -17.2C1 -17.6 2.4 -17.8 5.4 -15.4C7.4 -15.2 9.4 -15.4 10.6 -12.6" fill="none" stroke={EDGE} strokeWidth={0.65} strokeLinecap="round" />
  </g>
)

// 6. Corte comprido que abriu na largura: as fibras que ainda o seguram, umas esticadas, outras já partidas.
const Sutured = () => (
  <g>
    <Soak rx={24} ry={10} x={18} y={1} />
    <Tear len={38} wide={4.2} seed={191} />
    <path d={([[[8, -2.8], [2.6, 5.6]], [[12.4, -3.6], [-1.6, 7.4]], [[17, -3.8], [3.4, 7.8]], [[23.4, -3.6], [-2, 7.4]], [[27, -3.2], [3, 6]]] as [Pt, Pt][]).map(([from, by]) => fiber(from, by, 0.7)).join('')} fill={SINEW} stroke="#4A565C" strokeWidth={0.15} />
    <path d="M14.6 -3.6C15.8 -2 14.8 -1 16 0.2M25.6 3.4C24.8 2 26 1 25 0M31 -2.4C31.4 -1.2 30.6 -0.8 31.2 0.4M20.4 3.8C20.8 2.6 20 2 20.6 1" fill="none" stroke={SINEW} strokeWidth={0.4} strokeLinecap="round" />
    <Crack pts={[[37, 0.4], [40.6, -0.8], [43, 0.8], [46.4, 0.2]]} w={0.6} />
    <Crack pts={[[1, 0], [-3, 1.2], [-5.4, 0.4]]} w={0.5} />
  </g>
)

// 7. Mordida: quatro furos em arco, cada um com o hematoma em volta.
const BITES = [[-11, -4.4, 2.5], [-4, -0.4, 1.8], [3.4, -0.8, 2.2], [10.4, -5, 1.6]]
const Bite = () => (
  <g>
    {BITES.map(([x, y, r], k) => (
      <g key={x} transform={at(x, y)}>
        <Soak rx={r * 2.8} ry={r * 2.4} />
        <Hole d={blob([0, 0], r * 1.1, r * 0.95, 230 + k * 14, 0.4, k * 40)} size={r * 2}>
          <path d={`M${num(-r * 0.6)} ${num(r * 0.25)}Q0 ${num(-r * 0.1)} ${num(r * 0.6)} ${num(r * 0.25)}Q${num(r * 0.1)} ${num(r * 1)} ${num(-r * 0.6)} ${num(r * 0.25)}Z`} fill={BLOOD.base} />
        </Hole>
        <Crack pts={[[r * 0.9, 0], [r * 1.7, -r * 0.4], [r * 2.4, r * 0.1]]} w={0.35} />
      </g>
    ))}
    <path d="M-8 -3C-6.8 -2.4 -6.2 -1.8 -5.6 -1.2M-1.8 -0.8C-0.6 -1.4 0.4 -1.2 1.2 -1" fill="none" stroke={CRUST} strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
  </g>
)

// 8. Pedaço da casca que caiu: a beirada em camadas e, dentro, os cachos da glândula digestiva, os tubos da seda e a poça.
const BREACH = smooth([[-15, -1.6], [-12.6, -6.4], [-8, -7], [-4.6, -9.4], [0.6, -8], [4.6, -9.6], [9.4, -7.6], [11.8, -4.6], [15.8, -3.6], [16.4, 0.8], [13, 4], [11.6, 7.2], [6.8, 6.8], [3.8, 9.8], [-1.4, 8.8], [-5, 9.6], [-8.4, 6.6], [-13, 6], [-13.6, 2.4]], true)
const LOBES = [[-9, -3, 2.4], [-5, -5.2, 3], [0, -4.2, 2.2], [3.8, -5.6, 2.7], [8.4, -3.6, 3], [-10.4, 1.2, 2], [-6, 0.4, 2.8], [-1.4, -0.4, 2.3], [2.4, -1.4, 1.9], [12, -0.8, 2.2], [-3.4, 3, 2]]
const TUBES = 'M-2 5C-0.4 1.6 3.6 3.8 5 1C6.2 -1.8 9.6 -1.6 10.6 1.2M1.6 6C3.6 4.4 5.8 6.4 8 4.2C9.2 2.8 11 3.2 11.6 4.6'
const Breach = () => (
  <g>
    <Soak rx={25} ry={18} />
    <Crack pts={[[-13, -4], [-17, -5.6], [-20, -4.4], [-23.6, -6]]} w={0.8} />
    <Crack pts={[[14, -3], [18, -6.4], [22, -6], [25.4, -8.4]]} w={0.8} />
    <Crack pts={[[11, 6], [14.8, 9.4], [15, 12.6], [18, 14.6]]} w={0.7} />
    <Crack pts={[[-3, -8], [-4.4, -12.4], [-2.4, -15.4], [-3.4, -18.6]]} w={0.7} />
    <Hole d={BREACH} size={19}>
      {LOBES.map(([x, y, r], k) => (
        <g key={k}>
          <path d={blob([x + 0.6, y - 0.4], r * 1.2, r, 300 + k * 12, 0.5, k * 50)} fill={k % 3 ? '#77743C' : '#8E6236'} stroke="#100E0A" strokeWidth={0.45} />
          <path d={`M${num(x + 0.6)} ${num(y - r * 0.8)}q${num(r * 0.7)} ${num(r * 0.1)} ${num(r * 0.7)} ${num(r * 0.8)}`} fill="none" stroke="#E2D898" strokeWidth={0.45} strokeLinecap="round" opacity={0.75} />
        </g>
      ))}
      <path d={TUBES} fill="none" stroke="#33200A" strokeWidth={2.3} strokeLinecap="round" />
      <path d={TUBES} fill="none" stroke="#D9922F" strokeWidth={1.5} strokeLinecap="round" />
      <path d={TUBES} fill="none" stroke="#FFDF9A" strokeWidth={0.35} strokeLinecap="round" opacity={0.85} transform="translate(0.3 -0.35)" />
      <path d={smooth([[-11.6, 3.6], [-7, 3.4], [-3, 5.4], [2, 5.8], [7, 6], [11.4, 4.6], [10.6, 6], [6.4, 5.8], [3.6, 8.6], [-1.2, 7.8], [-4.8, 8.4], [-8, 5.8]], true)} fill={BLOOD.base} opacity={0.82} />
      <path d="M-9.6 4C-6.6 4 -4.4 5.8 -1.4 6.2M3 6.4C5 6.6 7 6.6 9 6" fill="none" stroke={BLOOD.lit} strokeWidth={0.4} strokeLinecap="round" />
      <path d={BREACH} fill={useDef().url('joro-pit')} transform="translate(0.9 -0.9) scale(0.9)" />
    </Hole>
  </g>
)

// 9. Talho de machado: fundo, em cunha, com o lado de cima da casca pisado para fora.
const Chop = () => (
  <g>
    <Soak rx={24} ry={13} x={14} />
    <path d="M-2 -2.6C3 -7.4 10 -9.6 17 -8.8C23 -8 28 -5.4 31 -1.6C22 -4.6 9 -5 -2 -2.6Z" fill="#3C3318" opacity={0.75} />
    <path d="M6 -7.6C11 -9.4 17 -9.4 23 -7.2" fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
    <Tear len={30} wide={5} seed={401} />
    <path d="M6 -2.4C12 -4 20 -3.6 25 -1.6C19 -1.6 12 -1.2 6 -2.4Z" fill={WALL} />
    <path d="M7 -1.4C12 -2.4 19 -2.2 24 -0.8M8.4 -0.4C13 -1.2 18 -1 22.4 0" fill="none" stroke={FLESH} strokeWidth={0.5} opacity={0.75} />
    <path d={fiber([12, -2.4], [2, 5], 0.6) + fiber([18.6, -2.6], [-1.4, 5.6], 0.6)} fill={SINEW} opacity={0.85} />
    <Crack pts={[[29, 0], [33.6, 1.6], [35.6, 4.6], [39.4, 5]]} w={0.8} />
  </g>
)

// 10. Tira de casca arrancada: a carne listrada por baixo, e a tira que pende enrolada da ponta de trás.
const STRIPPED = smooth([[-19, -0.6], [-12, -3.4], [-4, -4], [4, -5], [12, -4.2], [18, -4.6], [21.4, -1], [19.6, 3], [13, 3.8], [6, 5], [-3, 3.8], [-11, 3.4]], true)
const Peel = () => (
  <g>
    <Soak rx={25} ry={12} />
    <Hole d={STRIPPED} size={12}>
      <path d={smooth([[-15, 0], [-8, -2], [2, -2.8], [12, -2.4], [18.6, -1.4], [17, 2.4], [6, 3.8], [-6, 2.6]], true)} fill="#4E6068" />
      <path d={Array.from({ length: 9 }, (_, i) => {
        const y = -2.4 + i * 0.68
        return `M${num(-13 + noise(i + 470) * 7)} ${num(y + 0.5)}C${num(-4 + noise(i + 480) * 4)} ${num(y - 0.9)} ${num(4 + noise(i + 485) * 4)} ${num(y - 0.6)} ${num(11 + noise(i + 490) * 7)} ${num(y)}`
      }).join('')} fill="none" stroke={FLESH} strokeWidth={0.45} strokeLinecap="round" opacity={0.75} />
      <path d={smooth([[-9, 1.8], [-1, 1.4], [8, 2.6], [16.4, 1.6], [15.4, 2.8], [6, 4], [-4, 3]], true)} fill={BLOOD.base} opacity={0.8} />
      <path d="M-4 2.2C1 2 6 3 12 2.4" fill="none" stroke={BLOOD.lit} strokeWidth={0.35} strokeLinecap="round" />
    </Hole>
    {[[-6, -1.4], [4, 0], [13, -2]].map(([x, y]) => <Bead key={x} x={x} y={y} r={0.7} />)}
    <path d="M17 -4.4C22.4 -5 27 -2 27.4 3C27.8 8.6 23.4 12.4 19 11C15.8 9.8 15.6 6 18.4 5.4C17.6 7.6 19.4 9 21.2 8C24 6.4 23.4 2.4 19.8 2.8Z" fill="#8A6F2C" stroke={CRUST} strokeWidth={0.5} />
    <path d="M19.8 2.8C23.4 2.4 24 6.4 21.2 8C19.4 9 17.6 7.6 18.4 5.4C15.6 6 15.8 9.8 19 11C16 8.4 17.4 5 19.8 2.8Z" fill="#3A2E14" />
    <path d="M20 -4.2C24.4 -3.4 26.6 -0.4 26.6 3.4C26.6 6 25.4 8.4 23.6 9.8" fill="none" stroke={EDGE} strokeWidth={0.6} strokeLinecap="round" opacity={0.75} />
  </g>
)

// 11. A barriga estoura: as glândulas da seda escorregam para fora e pendem em alças, balançando.
const GASH = smooth([[-15, -1.4], [-10, -4], [-3, -3.4], [3, -5], [10, -3.6], [15.4, -0.4], [11, 2.4], [5, 2.4], [-1, 4], [-7, 2.8], [-12, 2.4]], true)
const Burst = () => (
  <g>
    <Soak rx={23} ry={11} />
    <Crack pts={[[13, -1], [17.6, -3], [21, -2], [25, -4]]} w={0.8} />
    <Hole d={GASH} size={14}><path d={smooth([[-11, -0.4], [-4, -1.8], [5, -2.4], [12, -0.6], [8, 1.6], [-1, 2.6], [-8, 1.6]], true)} fill="#8E6236" /></Hole>
  </g>
)
const LOOPS: [spine: Pt[], w: number, tone: string, seed: number][] = [
  [[[-8, -1], [-12.4, 15], [-2.6, 17], [-3.4, 0]], 2, '#8C5E22', 810],
  [[[4, 0], [7.6, 12], [15, 10], [8.6, -0.6]], 1.6, '#7E541E', 830],
  [[[-2.4, 0], [-6.4, 22], [7.6, 26], [4.4, 0.6]], 2.4, '#A8742E', 850],
]
// Tubo de grossura desigual ao longo da espinha: a glândula incha onde a seda ficou presa. from e to são as alturas da tira.
const gland = (spine: Pt[], w: number, seed: number, from: number, to: number) => {
  const side = (v: number) => samples(16).map((t, k): Pt => {
    const [x, y] = onCurve(spine, t)
    const { nx, ny } = frame(spine, Math.min(0.98, Math.max(0.02, t)))
    const half = w * (0.5 + 0.34 * Math.sin(t * 13 + seed) + noise(seed + k) * 0.16)
    return [x + nx * half * v, y + ny * half * v]
  })
  return smooth([...side(from), ...side(to).reverse()], true)
}
const BurstLoops = () => (
  <g>
    {!STILL && <animateTransform attributeName="transform" type="rotate" values="-3.4;4;-3.4" keyTimes="0;0.5;1" calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1" dur="4.6s" repeatCount="indefinite" />}
    <path d="M-7 11.4C-6.2 15 -6.6 17.4 -6.2 20.6M1.4 18.4C2.4 21 1.8 24 2.8 27.6" fill="none" stroke="#F3E6C4" strokeWidth={0.35} strokeLinecap="round" />
    {LOOPS.map(([spine, w, tone, seed]) => (
      <g key={seed}>
        <path d={gland(spine, w, seed, -1, 1)} fill={tone} stroke="#1E1206" strokeWidth={0.7} />
        <path d={gland(spine, w, seed, 0.2, 0.95)} fill="#2E1A08" opacity={0.45} />
        <path d={gland(spine, w, seed, -0.72, -0.42)} fill="#FFDF9E" opacity={0.5} />
        <path d={gland(spine, w * 0.9, seed + 3, -0.3, 0.1)} fill={BLOOD.base} opacity={0.35} />
      </g>
    ))}
  </g>
)

// 12. O último golpe abre a ponta do abdome junto às fieiras, e a seda que restava se desfaz em meada até o chão.
const SKEIN = Array.from({ length: 24 }, (_, i) => {
  const [x, y] = [pick(i + 600, -7, 8), pick(i + 630, -1, 3)]
  const reach = pick(i + 660, 6, 40)
  return `M${num(x)} ${num(y)}C${num(x + reach * 0.2)} ${num(y + pick(i + 690, 6, 14))} ${num(x + reach * 0.4)} ${num(pick(i + 720, 22, 31))} ${num(x + reach)} ${num(pick(i + 750, 30, 34))}`
}).join('')
const RENT = smooth([[-13, -1.4], [-8, -5.4], [-1, -5], [5, -7], [10.6, -4], [13.4, 0.6], [8.6, 3.6], [2, 3], [-4, 5], [-9.6, 3]], true)
const Undone = () => (
  <g>
    <Soak rx={20} ry={13} />
    <Hole d={RENT} size={13}>
      <path d="M-8 1.4C-5.6 -1.4 -0.4 -0.8 1.6 1C4.4 -1.4 8.6 -0.8 10 1.2L7.4 2.8L1 2.2L-5 3.6Z" fill="#8C5E22" />
      <path d="M-6 1.2C-4.4 0 -1.4 0.2 0.6 1.8M4 0.8C5.6 -0.2 7.6 0 9 1" fill="none" stroke="#FFE2A4" strokeWidth={0.4} strokeLinecap="round" />
      <path d="M-9 2C-6 1.4 -2.4 3.2 1 2.6L-5 4Z" fill={BLOOD.base} />
    </Hole>
  </g>
)
const Skein = () => (
  <g fill="none" strokeLinecap="round">
    <path d={SKEIN} stroke="#8A7B58" strokeWidth={0.8} opacity={0.35} />
    <path d={SKEIN} stroke="#F6EDD2" strokeWidth={0.3} opacity={0.8} />
  </g>
)

/**
 * Onde cada marca fica (u, v e giro sobre a casca), na ordem em que chegam, os fios que escorrem dela (de que ponto, com que
 * largura e até onde; 1 vai à borda de baixo e pinga) e o que sai para fora da silhueta.
 */
type Mark = { at: [u: number, v: number]; rot: number; size?: number; Art: () => ReactNode; rills: [from: Pt, w: number, reach: number][]; Out?: () => ReactNode }
const MARKS: Mark[] = [
  { at: [0.17, -0.08], rot: 58, size: 1.3, Art: Rake, rills: [[[14, -0.4], 1.7, 0.9], [[7, 6.6], 1.2, 0.5]] },
  { at: [0.5, -0.04], rot: 0, size: 1.45, Art: Puncture, rills: [[[0.4, 2.4], 1.8, 1]] },
  { at: [-0.5, -0.1], rot: -12, Art: Graze, rills: [[[2.6, 3.4], 0.6, 0.14], [[-3.4, 2], 0.6, 0.2]] },
  { at: [0.2, -0.985], rot: 6, Art: Cracked, rills: [[[-3, 33], 0.9, 0.34], [[-14, 27], 0.6, 0.16]] },
  { at: [-0.12, 0.26], rot: -8, Art: Plate, rills: [[[-1.6, 8.6], 1.4, 1], [[-8, 6.4], 0.7, 0.4], [[5, 6], 0.6, 0.24]] },
  { at: [-0.62, -0.62], rot: 14, Art: Sutured, rills: [[[12, 3.6], 0.7, 0.12], [[26, 3.6], 1, 0.22]] },
  { at: [0.7, -0.12], rot: 24, Art: Bite, rills: [[[-11, -2.6], 1, 0.36], [[3.4, 0.8], 0.9, 1]] },
  { at: [0.27, 0.46], rot: -4, Art: Breach, rills: [[[-5.4, 8.6], 1, 0.7], [[3.4, 8.8], 1.6, 1], [[11, 6.4], 0.7, 0.4]] },
  { at: [-0.76, -0.06], rot: 74, Art: Chop, rills: [[[24, 2], 1.5, 1], [[10, 4], 0.8, 0.3]] },
  { at: [0.46, -0.56], rot: 20, Art: Peel, rills: [[[-3, 3], 0.7, 0.12], [[8, 4.2], 0.9, 0.2]] },
  { at: [-0.3, 0.8], rot: 8, Art: Burst, rills: [[[-11, 2], 1, 1]], Out: BurstLoops },
  { at: [0.86, 0.1], rot: 20, Art: Undone, rills: [[[-6, 4], 1.2, 0.7]], Out: Skein },
]
const spot = ({ at: [u, v], rot, size = 1 }: Mark, [x, y]: Pt, limp: boolean) => add(skin(u, v, limp), polar(size * Math.hypot(x, y), (Math.atan2(y, x) * 180) / Math.PI + rot))
/** De que ponto da borda pinga cada ferida que escorre até lá, e a partir de quantos golpes. */
export const DRIPPING = MARKS.flatMap((mark, k) => mark.rills.filter(([, , reach]) => reach === 1).map(([from]) => {
  const p = spot(mark, from, false)
  return { from: k + 1, edge: add(p, polar(toEdge(p, false), 90 - PLACE[0].tilt)) }
}))

// Só a última marca entra com um clarão, para o golpe seguinte não repetir as outras.
const fresh = (k: number, hits: number) => (k === hits - 1 ? 'joro-wound' : undefined)
/** As marcas até agora, por baixo da sombra do volume. */
export const Wounds = ({ hits, limp }: { hits: number; limp: boolean }) => (
  <g>
    {MARKS.slice(0, hits).map((mark, k) => (
      <g key={k} className={fresh(k, hits)}>
        <g transform={`translate(${pt(skin(...mark.at, limp))}) rotate(${mark.rot}) scale(${mark.size ?? 1})`}><mark.Art /></g>
        {mark.rills.map(([from, w, reach], n) => {
          const p = spot(mark, from, limp)
          const len = toEdge(p, limp) * reach
          return len > 2 && <g key={n} transform={`translate(${pt(p)}) rotate(${-PLACE[limp ? 1 : 0].tilt})`}><Rill len={len} w={w} seed={k * 40 + n * 9} wet={!limp} /></g>
        })}
      </g>
    ))}
  </g>
)
/** O que pende das feridas para fora da silhueta, na vertical. */
export const Spill = ({ hits, limp }: { hits: number; limp: boolean }) => (
  <g>
    {MARKS.slice(0, hits).map(({ at: spotAt, Out }, k) => Out && (
      <g key={k} className={fresh(k, hits)} transform={`translate(${pt(skin(...spotAt, limp))}) rotate(${-PLACE[limp ? 1 : 0].tilt})`}><Out /></g>
    ))}
  </g>
)
