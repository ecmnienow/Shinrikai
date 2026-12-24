import { polar, STILL } from '../../battle/art'
import { MOUTH, onFace, OUTLINE } from './face'
import { craggy, fade, LAVA, noise, num, pick, poly, pt, RAGE, soft, type Pt } from './layout'
import { at, DOOR, WINDOWS } from './temple'

/*
 * O que se mexe na boca do inferno e na cidadela. A lava sai em leque de um ponto acima do beiço (SPRING): crosta e cordas se
 * repetem em escala, e cada laço só amplia o desenho por STRETCH em volta dele. Ela cai, abre e acelera sem emenda.
 */
const SPRING: Pt = [693, 250]
const FOOT: Pt = [693, 418]
const [STRETCH, SPREAD] = [1.6, 1.5]
// Contorno: do beiço, entre as presas de baixo, ao lago. De baixo não se vê o fundo da boca, só a lava que transborda.
const FALL = soft([[659, 363], [664, 356], [674, 357.5], [685, 354.5], [697, 356.5], [708, 354], [719, 357], [727, 362], [728, 374], [726, 383], [732, 394], [731, 403], [739, 411], [747, 418], [735, 424], [714, 421], [693, 427], [672, 421], [652, 424], [639, 418], [648, 409], [655, 399], [654, 389], [660, 379], [658, 371]])
// Ponto do leque: u de -1 a 1 na largura, t em voltas do laço a partir da garganta.
const fan = (u: number, t: number): Pt => { const r = 100 * STRETCH ** t; return [u * r * 0.3, r] }
const again = (copies: number[], draw: (t: number) => string) => copies.map(draw).join('')
const FALLS = [-2, -1, 0, 1]
// Placas de crosta que se rasgam para baixo em duas pontas.
const CRUST = Array.from({ length: 20 }, (_, i) => {
  const [u, w, t, long] = [-0.93 + (i % 10) * 0.205 + pick(i + 40, -0.05, 0.05), pick(i + 50, 0.05, 0.13), (i >= 10 ? 0.5 : 0) + pick(i + 60, 0, 0.42), pick(i + 80, 0.22, 0.46)]
  return again(FALLS, (n) => poly([
    [-1, 0.2], [-0.5, 0.04], [-0.1, 0.13], [0.4, -0.08], [1, 0.16], [0.8, 0.36], [1.05, 0.5], [0.5, 1], [0.25, 0.62], [-0.1, 0.74], [-0.45, 1.12], [-0.7, 0.6], [-1.1, 0.42],
  ].map(([du, dt], k) => fan(u + du * w * (0.8 + 0.4 * noise(i * 20 + k)), n + t + dt * long))))
}).join('')
// Cordas quentes, compridas, entre as placas.
const ROPES = Array.from({ length: 13 }, (_, i) => {
  const [u, w, t, long] = [-0.88 + i * 0.146 + pick(i + 90, -0.04, 0.04), pick(i + 100, 0.012, 0.045), pick(i + 110, 0, 1), pick(i + 120, 0.3, 0.75)]
  return again(FALLS, (n) => soft([[0, 0], [0.7, 0.2], [1, 0.55], [0.3, 0.9], [0, 1], [-0.5, 0.8], [-1, 0.45], [-0.6, 0.15]].map(([du, dt]) => fan(u + du * w, n + t + dt * long))))
}).join('')
// No lago a mesma conta, em anéis: placas que se afastam do pé da queda (o grupo as achata).
const POOL = soft(Array.from({ length: 22 }, (_, i): Pt => polar((i % 2 ? 78 : 104) * pick(i + 140, 0.82, 1.12), (i / 22) * 360)))
const FLOES = Array.from({ length: 15 }, (_, i) => {
  const [turn, r, w] = [(i / 15) * 360 + pick(i + 160, -8, 8), pick(i + 180, 0, 1), pick(i + 200, 7, 13)]
  return again([-1, 0, 1, 2], (n) => soft([[-1, 0], [0.1, -0.05], [1, 0.05], [0.8, 0.5], [0.2, 0.62], [-0.8, 0.45]].map(([da, dr]) => polar(34 * SPREAD ** (n + r + dr * 0.7), turn + da * w))))
}).join('')

const GLOW = onFace(0, 98, -10)
const EYES = ([-1, 1] as const).map((s) => {
  const p = (u: number, v: number) => onFace(s * u, v, 14)
  return { c: p(32, 4), core: soft([p(22, 8), p(31, 3.5), p(42, -2), p(38, 4.5), p(30, 8)]) }
})

const lamps = (list: [number, number, number][]) => list.map(([a, b, c]) => `M${pt(at(a, b, c))}h0`).join('')
const row = (n: number, a0: number, a1: number, b: number, c: number): [number, number, number][] => Array.from({ length: n }, (_, i) => [a0 + ((a1 - a0) * i) / (n - 1), b, c])
// Lâmpadas penduradas "como estrelas": no pórtico, nos beirais e nas torres.
const LAMPS = [
  lamps([[15, 298, 0], [65, 306, 0], [115, 298, 0], [24, 397, 54], [84, 425, 62], [-10, 352, 44]]),
  lamps([...row(4, -8, 118, 321, -8), [46, 425, 62]]),
  lamps([[33.5, 296, 0], [96.5, 296, 0], ...row(3, 13, 97, 321, -8), [138, 368, 44]]),
]

const { a0, a1, b0, b1, c: back } = DOOR
const MID = (a0 + a1) / 2
const GATE = poly([at(a0, b1, back), at(a1, b1, back), at(a1, b0, back), at(a0, b0, back)])
const LEAVES = [a0, a1].map((hinge) => {
  const [hx, hy] = at(hinge, b0, back)
  const from = (a: number, b: number): Pt => [at(a, b, back)[0] - hx, at(a, b, back)[1] - hy]
  const inner = hinge + (MID - hinge) * 0.86
  return {
    at: pt([hx, hy]),
    leaf: poly([from(hinge, b1), from(MID, b1), from(MID, b0), from(hinge, b0)]),
    panels: [0, 1, 2].map((n) => poly([from(hinge + (MID - hinge) * 0.16, b0 + 14 + n * 15), from(inner, b0 + 14 + n * 15), from(inner, b0 + 3 + n * 15), from(hinge + (MID - hinge) * 0.16, b0 + 3 + n * 15)])).join(''),
  }
})
const [DX, DY] = at(MID, b1 - 14, back)

// Trincas da lava depois de fria.
const CRACKS = [[[690, 358], [686, 371], [691, 384], [681, 400], [685, 421]], [[686, 371], [671, 381], [667, 397], [654, 417]], [[691, 384], [706, 392], [711, 406], [727, 419]]].map((pts, i) => `M${craggy(pts as Pt[], 6, 700 + i * 50, 6).map(pt).join('L')}`).join('')

const pulse = (values: string, dur: number, begin = 0) => !STILL && <animate attributeName="opacity" values={values} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
const move = (type: 'translate' | 'scale', values: string, dur: number, begin = 0) => !STILL && <animateTransform attributeName="transform" type={type} values={values} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
const zoom = (k: number, dur: number) => move('scale', [0, 0.25, 0.5, 0.75, 1].map((t) => (k ** t).toFixed(3)).join(';'), dur)

export function Maw({ s }: { s: number }) {
  const out = s === 4
  const open = s >= 2
  return (
    <g>
      <defs>
        <clipPath id="pand-fall"><path d={FALL} /></clipPath>
        <clipPath id="pand-pool"><path d={POOL} /></clipPath>
        <linearGradient id="pand-spill-lava" x1="645" y1="0" x2="741" y2="0" gradientUnits="userSpaceOnUse">
          {[LAVA.dull, LAVA.deep, LAVA.body, LAVA.deep, LAVA.body, LAVA.deep, LAVA.body, LAVA.deep, LAVA.dull].map((tone, i) => <stop key={i} offset={i / 8} stopColor={tone} />)}
        </linearGradient>
        <linearGradient id="pand-sides" x1="645" y1="0" x2="741" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#1f0a08" stopOpacity={0.45} /><stop offset=".3" stopColor="#1f0a08" stopOpacity={0} /><stop offset=".6" stopColor="#1f0a08" stopOpacity={0} /><stop offset="1" stopColor="#1f0a08" stopOpacity={0.6} /></linearGradient>
        <linearGradient id="pand-lip" x1="0" y1="354" x2="0" y2="426" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={LAVA.hot} stopOpacity={0.75} /><stop offset=".22" stopColor={LAVA.body} stopOpacity={0.3} /><stop offset=".4" stopColor="#3a0f0a" stopOpacity={0.12} /><stop offset=".7" stopColor={LAVA.body} stopOpacity={0} /><stop offset="1" stopColor={LAVA.body} stopOpacity={0.85} /></linearGradient>
        <linearGradient id="pand-cooling" x1="0" y1="354" x2="0" y2="374" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3f110a" stopOpacity={0} /><stop offset="1" stopColor="#3f110a" /></linearGradient>
        <radialGradient id="pand-pool-lava" cx="0" cy="0" r="106" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={LAVA.hot} /><stop offset=".45" stopColor={LAVA.body} /><stop offset=".75" stopColor={LAVA.deep} stopOpacity={0.75} /><stop offset="1" stopColor={LAVA.dull} stopOpacity={0} /></radialGradient>
        <linearGradient id="pand-spill-cold" x1="0" y1="354" x2="0" y2="424" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#160d0e" /><stop offset=".35" stopColor="#3d2f30" /><stop offset="1" stopColor="#1d1314" /></linearGradient>
        <radialGradient id="pand-ember"><stop offset="0" stopColor={LAVA.hot} stopOpacity={0.9} /><stop offset=".35" stopColor={LAVA.body} stopOpacity={0.5} /><stop offset="1" stopColor={LAVA.deep} stopOpacity={0} /></radialGradient>
        <radialGradient id="pand-core"><stop offset="0" stopColor={LAVA.white} /><stop offset=".45" stopColor={LAVA.hot} /><stop offset="1" stopColor={LAVA.deep} /></radialGradient>
        <radialGradient id="pand-coal"><stop offset="0" stopColor={LAVA.deep} stopOpacity={0.9} /><stop offset="1" stopColor={LAVA.dull} stopOpacity={0} /></radialGradient>
        <linearGradient id="pand-gate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={LAVA.deep} /><stop offset="1" stopColor={LAVA.white} /></linearGradient>
        <linearGradient id="pand-leaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#33261e" /><stop offset="1" stopColor="#613d24" /></linearGradient>
        <radialGradient id="pand-puff"><stop offset="0" stopColor="#6b4638" stopOpacity={0.7} /><stop offset="1" stopColor="#4a3a3a" stopOpacity={0} /></radialGradient>
      </defs>

      {/* A cidadela: janelas, lâmpadas e a porta. */}
      <path d={WINDOWS} fill="#e8742a" style={fade([0, 0.3, 0.45, 0.65, 0][s])} />
      <path d={GATE} fill="#160c0c" />
      <path d={GATE} fill="url(#pand-gate)" style={fade(out ? 0.14 : +open)} />
      {LEAVES.map(({ at, leaf, panels }) => (
        <g key={at} transform={`translate(${at})`}>
          <g style={{ transform: `scaleX(${open ? 0.3 : 1})`, transition: 'transform 2.6s ease-in-out' }}><path d={leaf} fill="url(#pand-leaf)" /><path d={panels} fill="#3a281d" /></g>
        </g>
      ))}
      <g style={fade(open && !out ? 0.9 : 0)}>
        <ellipse cx={DX} cy={DY + 12} rx={46} ry={34} fill="url(#pand-ember)" opacity={0.7}>{pulse('.7;.95;.65;.85;.7', 3.7)}</ellipse>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${num(DX)} ${num(DY - 8)})`}>
            {move('translate', `${num(DX)} ${num(DY - 4)};${num(DX - 8 - i * 5)} ${num(DY - 74)}`, 6, i * -2)}
            <ellipse rx={13} ry={11} fill="url(#pand-puff)" opacity={0.4}>{move('scale', '.5;2.4', 6, i * -2)}{pulse('0;.9;.5;0', 6, i * -2)}</ellipse>
          </g>
        ))}
      </g>
      <g strokeLinecap="round" style={fade([0, 0.8, 0.9, 1, 0][s])}>
        {LAMPS.map((d, i) => <g key={i} opacity={0.9}>{pulse('.9;.55;1;.75;.9', 2.9 + i * 1.3)}<path d={d} stroke={LAVA.body} strokeWidth={5.5} opacity={0.35} /><path d={d} stroke="#ffe3a6" strokeWidth={2} /></g>)}
      </g>

      {/* A goela e a cascata. */}
      <path d={MOUTH} fill="#120808" style={fade(out ? 0.72 : 0, 2.4)} />
      <g style={fade(out ? 0 : 1, 2.4)}>
        <g transform={`translate(${pt(FOOT)}) scale(1 .17)`} clipPath="url(#pand-pool)">
          <path d={POOL} fill="url(#pand-pool-lava)" style={fade([0.6, 0.75, 0.9, 1, 0][s])} />
          <g>{zoom(SPREAD, 7)}<path d={FLOES} fill="#43150c" opacity={0.8} /></g>
        </g>
        <g clipPath="url(#pand-fall)">
          <path d={FALL} fill="url(#pand-spill-lava)" />
          <g transform={`translate(${pt(SPRING)})`}>
            <g>{zoom(STRETCH, 6.4)}<path d={CRUST} fill="#4a150b" style={{ opacity: 0.95 - RAGE[s] * 0.35, transition: 'opacity 1.6s' }} /></g>
            <g>{zoom(STRETCH, 4.3)}<path d={ROPES} fill={LAVA.hot} style={{ opacity: 0.25 + RAGE[s] * 0.6, transition: 'opacity 1.6s' }} /></g>
          </g>
          <path d={FALL} fill="url(#pand-sides)" />
          <path d={FALL} fill="url(#pand-lip)" />
        </g>
        <path d={FALL} fill="url(#pand-cooling)" style={fade([0.55, 0.35, 0.12, 0, 0][s])} />
        <ellipse cx={FOOT[0]} cy={FOOT[1] - 2} rx={74} ry={15} fill="url(#pand-ember)" opacity={0.6}>{pulse('.5;.75;.55;.8;.5', 2.3)}</ellipse>
        {[-41, -22, 17, 38].map((dx, i) => (
          <circle key={dx} cx={FOOT[0] + dx} cy={FOOT[1] - 1} r={1.1} fill={LAVA.hot}>{move('translate', `0 2;${dx * 0.2} -9;${dx * 0.3} -12;${dx * 0.42} -8;${dx * 0.55} 4`, 1.3 + i * 0.3, i * -0.5)}{pulse('0;1;1;1;0', 1.3 + i * 0.3, i * -0.5)}</circle>
        ))}
      </g>
      <g style={fade([0.35, 0.55, 0.8, 1, 0][s], out ? 2.4 : 1.6)}>
        <ellipse cx={GLOW[0]} cy={GLOW[1]} rx={58} ry={38} fill="url(#pand-ember)">{pulse('.75;1;.8;.95;.75', 4.3)}</ellipse>
      </g>
      <g style={fade(out ? 1 : 0, 2.8)}>
        <path d={FALL} fill="url(#pand-spill-cold)" />
        <g clipPath="url(#pand-fall)"><path d={CRUST} fill="#4b3b3b" opacity={0.6} transform={`translate(${pt(SPRING)})`} /></g>
        <path d={CRACKS} fill="none" stroke={LAVA.dull} strokeWidth={1.8} strokeLinejoin="round">{pulse('.9;.5;.9', 6)}</path>
      </g>

      {/* Os olhos: brasa no fundo da órbita, que o fogo dele acende. */}
      <g style={fade([0.4, 0.55, 0.75, 1, 0][s])}>
        {EYES.map(({ c }, i) => <ellipse key={i} cx={c[0]} cy={c[1] + 1} rx={19} ry={11} fill="url(#pand-coal)" />)}
      </g>
      <g style={fade([0, 0.15, 0.55, 1, 0][s])}>
        {EYES.map(({ c, core }, i) => <g key={i}><ellipse cx={c[0]} cy={c[1]} rx={21} ry={12} fill="url(#pand-ember)">{pulse('.7;1;.8;.95;.7', 3.1 + i * 0.4)}</ellipse><path d={core} fill="url(#pand-core)" /></g>)}
      </g>
      <path d={OUTLINE} fill="#120c0e" style={fade(out ? 0.35 : 0, 2.4)} />
    </g>
  )
}
