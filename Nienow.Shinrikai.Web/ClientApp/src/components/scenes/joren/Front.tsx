import { noise, num, samples, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { H, MAPLE, MOSS, pick, tufts, W, type Joren } from './layout'
import { Maple } from './Maple'
import { frond, light, momiji, moonward, stone } from './near'

/*
 * A moldura, que passa na frente dela: o galho de bordo no alto (Maple.tsx) e, embaixo, os cantos de samambaia e pedra quase
 * pretos, só com a borda na lua, o capim rente ao quadro e a névoa rasteira. Entre x 165 e 605 nada sobe de y 304: ali estão
 * as patas.
 */

/** Frondes em leque a partir dos cantos: [x da raiz, ponta, largura]. As de trás vêm primeiro. */
const FERNS = ([
  [-4, [20, 262], 9], [2, [62, 286], 10], [-8, [-2, 280], 9], [10, [88, 311], 9], [6, [44, 304], 10],
  [684, [658, 290], 9], [672, [604, 298], 10], [690, [674, 262], 9], [668, [584, 316], 9], [676, [628, 302], 11], [640, [560, 322], 7], [40, [118, 322], 7],
] satisfies [number, Pt, number][]).map(([x, tip, width], k) => {
  const rise = Math.min(tip[1], 322) - 14
  return frond([[x, H + 6], [x + (tip[0] - x) * 0.12, (H + rise) / 2], [x + (tip[0] - x) * 0.52, rise], tip], width, 100 + k * 90, 30)
})
// Báculo: a fronde nova ainda enrolada.
const CROZIERS = [[26, 24, 1], [648, 30, -1], [80, 15, 1]].map(([x, h, dir]) => `M${x} ${H + 4}C${x} ${H - h * 0.5} ${x + dir * 2} ${H - h} ${x + dir * 6} ${H - h}C${x + dir * 10} ${H - h} ${x + dir * 10} ${H - h + 6} ${x + dir * 6.4} ${H - h + 6}C${x + dir * 3.6} ${H - h + 6} ${x + dir * 4} ${H - h + 2.6} ${x + dir * 6.6} ${H - h + 3}`).join('')

const BOULDERS = ([[-2, 336, 34, 34], [30, 338, 22, 18], [676, 338, 36, 30], [638, 338, 24, 17], [604, 338, 14, 9]] as const).map(([x, y, w, h], k) => ({ x, y, w, h, ...stone([x, y], w, h, 700 + k * 37) }))
// Musgo que escorre do alto das pedras e o grão que a lua acende.
const BOULDER_MOSS = BOULDERS.slice(0, 4).map(({ x, y, w, h }, k) => samples(16).map((t, n) => {
  const px = x + (t - 0.5) * w * 1.3
  const py = y - h * (0.98 - 1.1 * (t - 0.5 - moonward(x) * 0.04) ** 2)
  return `M${num(px)} ${num(py + 1)}l${num(pick(k * 40 + n + 800, -0.8, 0.8))} ${num(pick(k * 40 + n + 830, -2.4, -1))}M${num(px)} ${num(py + 2)}q0.4 2 ${num(pick(k * 40 + n + 860, -1, 1))} ${num(pick(k * 40 + n + 890, 2, 6))}`
}).join('')).join('')

// Capim rente à borda: baixo no meio, alto nos cantos.
const BLADES = Array.from({ length: 120 }, (_, k) => {
  const x = noise(k + 1000) * W
  const edge = Math.abs(x / W - 0.5) * 2
  const h = pick(k + 1100, 9, 17) + edge ** 3 * 20
  const [lean, w] = [pick(k + 1200, -0.5, 0.5) * h, pick(k + 1300, 0.7, 1.5)]
  return { near: k % 3 === 0, d: `M${num(x - w)} ${H + 3}Q${num(x - w * 0.6 + lean * 0.1)} ${num(H + 3 - h * 0.6)} ${num(x + lean)} ${num(H + 3 - h)}Q${num(x + w * 0.8 + lean * 0.24)} ${num(H + 3 - h * 0.5)} ${num(x + w)} ${H + 3}Z`, edge: `M${num(x + lean)} ${num(H + 3 - h)}Q${num(x + moonward(x) * w * 0.7 + lean * 0.24)} ${num(H + 3 - h * 0.5)} ${num(x + moonward(x) * w)} ${H + 3}` }
})
const LITTER = Array.from({ length: 13 }, (_, k) => momiji([noise(k + 1400) ** 1.5 * W, 318 + noise(k + 1430) * 10], pick(k + 1460, 4.4, 7), noise(k + 1490) * 360, 1500 + k * 7, 0.42))

// Névoa rasteira: [x, y, raio, ida, período].
const MIST = [[150, 314, 210, 60, 26], [440, 318, 240, -70, 33], [640, 308, 170, -44, 21]]
/** Folhas que se soltam do galho e descem girando: [x, y de saída, deriva, período, atraso]. */
const DRIFTERS = [[70, 26, 70, 15, 0], [150, 20, -46, 19, 7], [492, -8, 60, 22, 12]]
const LOOSE = momiji([0, 0], 5, 90, 1700)

export const Front = ({ mist, dawn }: Joren) => {
  const { rim, lit, haze } = light(dawn)
  return (
    <g>
      <g opacity={mist}>
        {MIST.map(([x, y, r, dx, dur]) => (
          <ellipse key={x} cx={x} cy={y} rx={r} ry={19} fill={`url(#joren-front-mist${dawn ? '-dawn' : ''})`}>
            {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${dx} -2;0 0`} dur={`${dur}s`} repeatCount="indefinite" />}
          </ellipse>
        ))}
      </g>
      <Still name={`joren-front-${dawn}`} box={[0, 244, W, 88]}>
        {FERNS.slice(0, 3).concat(FERNS.slice(5, 8)).map(({ spine, up, down }) => (
          <g key={spine}>
            <path d={down} fill="#0A1214" />
            <path d={up} fill={dawn ? '#4A4032' : '#1C2F30'} />
            <path d={spine} fill="none" stroke={lit} strokeWidth={0.5} opacity={0.4} />
          </g>
        ))}
        {BOULDERS.map(({ body, top, side, edge }) => (
          <g key={body}>
            <path d={body} fill="#06090D" />
            <path d={side} fill="#0F1620" />
            <path d={top} fill={dawn ? '#3E302E' : '#182230'} />
            <path d={edge} fill="none" stroke={rim} strokeWidth={0.8} opacity={0.6} />
          </g>
        ))}
        <path d={BOULDER_MOSS} fill="none" stroke={MOSS.base} strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
        <path d={LITTER.map((l) => l.body).join('')} fill={dawn ? MAPLE.base : '#4A0F1A'} />
        <path d={LITTER.map((l) => l.veins).join('')} fill="none" stroke={MAPLE.lit} strokeWidth={0.4} opacity={0.6} />
        <path d={BLADES.filter((b) => !b.near).map((b) => b.d).join('')} fill="#0B1413" />
        <path d={FERNS.slice(3, 5).concat(FERNS.slice(8)).map((f) => f.up + f.down).join('')} fill="#070C0E" />
        <path d={FERNS.slice(3, 5).concat(FERNS.slice(8)).map((f) => f.spine).join('')} fill="none" stroke={rim} strokeWidth={0.5} opacity={0.3} />
        <path d={BLADES.filter((b) => b.near).map((b) => b.d).join('')} fill="#05090A" />
        <path d={BLADES.filter((b) => b.near).map((b) => b.edge).join('')} fill="none" stroke={lit} strokeWidth={0.4} opacity={0.4} />
        <path d={CROZIERS} fill="none" stroke="#0B1315" strokeWidth={2.2} strokeLinecap="round" />
        <path d={CROZIERS} transform="translate(0.4 -0.6)" fill="none" stroke={rim} strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
        <path d={tufts(4, W - 4, H + 2, 26, 11, 1600)} fill="none" stroke="#05090A" strokeWidth={1.1} strokeLinecap="round" />
      </Still>
      <Maple dawn={dawn} />
      {!STILL && DRIFTERS.map(([x, y, dx, dur, wait]) => (
        <g key={x} opacity={0}>
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.04;0.94;1" dur={`${dur}s`} begin={`${wait}s`} repeatCount="indefinite" />
          <animateMotion path={`M${x} ${y}q${dx * 0.7} 40 ${dx * 0.2} 90t${dx * 0.5} 96t${dx * 0.3} ${314 - y - 186}`} dur={`${dur}s`} begin={`${wait}s`} repeatCount="indefinite" />
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0;150;90;260;360" dur={`${dur * 0.4}s`} repeatCount="indefinite" />
            <path d={LOOSE.body} fill={dawn ? MAPLE.lit : '#A3262A'} stroke={haze} strokeWidth={0.3} strokeOpacity={0.6} />
            <path d={LOOSE.veins} fill="none" stroke="#3E0E16" strokeWidth={0.4} />
          </g>
        </g>
      ))}
    </g>
  )
}

const fog = (id: string, color: string) => (
  <radialGradient id={id}>
    <stop offset="0" stopColor={color} stopOpacity={0.26} />
    <stop offset=".55" stopColor={color} stopOpacity={0.12} />
    <stop offset="1" stopColor={color} stopOpacity={0} />
  </radialGradient>
)
export const FRONT_DEFS = (
  <>
    {fog('joren-front-mist', '#B9C3DC')}
    {fog('joren-front-mist-dawn', '#FFD9B4')}
  </>
)
