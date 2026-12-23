import { noise, num, samples, type Pt } from '../../battle/art'
import { FIELDS, near } from './PaddiesField'
import { join, lerp, line, lump, pick, type Mass } from './HillsShape'
import { DAWN, NIGHT } from './layout'

/*
 * A colheita de fim de setembro: o talhão maduro ainda de pé, os varais (inakake) com os feixes secando de cabeça para
 * baixo, o espantalho e o lírio-aranha na quina dos taludes.
 */

/** Arroz maduro: um bloco baixo de espigas pendentes que se ergue da beira de cá do talhão. */
const STANDS = FIELDS.filter((f) => f.kind === 'g').map(({ front, back, seed }) => {
  const tall = near(front[3][1]) * 11
  const raise = (pts: Pt[], h: number, k: number) => samples(26).map((u, i): Pt => {
    const at = u * (pts.length - 1)
    const [a, b] = [pts[Math.floor(at)], pts[Math.min(pts.length - 1, Math.floor(at) + 1)]]
    return [lerp(a[0], b[0], at % 1), lerp(a[1], b[1], at % 1) - h * pick(seed + k + i, 0.82, 1.1)]
  })
  const [rim, far] = [raise(front, tall, 0), raise(back, tall * 0.62, 60)]
  const ears = Array.from({ length: 150 }, (_, k) => {
    const [i, v] = [Math.floor(noise(seed + k + 700) * 26), noise(seed + k + 760)]
    const [x, y] = [lerp(far[i][0], rim[i][0], v) + pick(seed + k + 820, -2, 2), lerp(far[i][1], rim[i][1], v)]
    const size = lerp(0.6, 1, v) * tall * 0.34
    return `M${num(x)} ${num(y)}q${num(size * 0.5)} ${num(-size * 0.9)} ${num(size)} ${num(size * 0.25)}`
  }).join('')
  const stalks = rim.flatMap(([x, y], k) => [0, 1, 2].map((j) => `M${num(x + j * 1.3)} ${num(y + 0.6)}l${num(pick(seed + k * 3 + j + 900, -0.7, 0.7))} ${num(tall * pick(seed + k * 3 + j + 940, 0.6, 0.95))}`)).join('')
  return { top: `${line([...far, ...rim.slice().reverse()])}Z`, face: `${line([...rim, ...front.slice().reverse()])}Z`, ears, stalks }
})
const stand = (part: 'top' | 'face' | 'ears' | 'stalks') => STANDS.map((s) => s[part]).join('')

// Varal: cavaletes de estacas cruzadas, a vara e os feixes montados nela, abertos embaixo.
type Rack = { from: Pt; to: Pt; h: number; seed: number }
const RACKS: Rack[] = [{ from: [58, 240.6], to: [112, 238.4], h: 9.5, seed: 9300 }, { from: [122, 255], to: [205, 250.6], h: 16, seed: 9400 }]
const sheaves = ({ from, to, h, seed }: Rack): Mass => {
  const w = h * 0.25
  return join(Array.from({ length: Math.floor((to[0] - from[0] - h * 0.3) / (w * 0.92)) }, (_, k) => {
    const x = from[0] + h * 0.22 + (k + 0.5) * w * 0.92
    const y = lerp(from[1], to[1], (x - from[0]) / (to[0] - from[0])) - h * 0.92
    const long = h * pick(seed + k, 0.56, 0.68)
    const foot = samples(5).map((u, j): Pt => [x + w * lerp(-0.62, 0.62, u), y + long * (j % 2 ? 0.93 : 1.03)])
    return {
      body: `M${num(x - w * 0.34)} ${num(y - h * 0.05)}Q${num(x)} ${num(y - h * 0.11)} ${num(x + w * 0.34)} ${num(y - h * 0.05)}Q${num(x + w * 0.4)} ${num(y + long * 0.4)} ${foot.slice().reverse().map((p) => p.map(num).join(' ')).join('L')}Q${num(x - w * 0.4)} ${num(y + long * 0.4)} ${num(x - w * 0.34)} ${num(y - h * 0.05)}Z`,
      lit: [-0.16, 0.06, 0.22, 0.4].map((u, j) => `M${num(x + w * u * 0.6)} ${num(y + h * 0.02 * j)}L${num(x + w * u * 1.4)} ${num(y + long * pick(seed + k + j * 30, 0.5, 0.95))}`).join(''),
    }
  }))
}
const SHEAVES = join(RACKS.map(sheaves))
const FRAMES = RACKS.map(({ from, to, h }) => samples(3).map((u) => {
  const [x, y] = [lerp(from[0], to[0], u), lerp(from[1], to[1], u)]
  return `M${num(x - h * 0.17)} ${num(y)}L${num(x + h * 0.06)} ${num(y - h * 1.06)}M${num(x + h * 0.17)} ${num(y + 0.3)}L${num(x - h * 0.06)} ${num(y - h * 1.06)}`
}).join('') + `M${num(from[0] - h * 0.22)} ${num(from[1] - h * 0.91)}L${num(to[0] + h * 0.22)} ${num(to[1] - h * 0.95)}`).join('')
const SHADOWS = RACKS.map(({ from, to, h }) => `M${from.map(num).join(' ')}L${to.map(num).join(' ')}L${num(to[0] - h * 0.5)} ${num(to[1] + h * 0.17)}L${num(from[0] - h * 0.5)} ${num(from[1] + h * 0.17)}Z`).join('')

// Higanbana na quina dos taludes: umbela de pétalas viradas e estames compridos, sem folha.
const LILIES: Pt[] = [[66, 262.6], [70.4, 262], [73.6, 263], [79, 262.4], [204, 243.8], [207.6, 243.2], [210.6, 244], [217, 262.4], [221.4, 261.6], [225, 262.8], [148, 231.4], [151, 231]]
const LILY_STEMS = LILIES.map(([x, y], k) => `M${x} ${y}q${num(pick(k + 9500, -0.8, 0.8))} ${num(-near(y) * 5)} 0.2 ${num(-near(y) * 9)}`).join('')
const LILY_HEADS = LILIES.map(([x, y]) => {
  const r = near(y) * 3.4
  return [-160, -128, -96, -64, -32, -8].map((deg) => {
    const [dx, dy] = [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r]
    return `M${num(x + 0.2)} ${num(y - near(y) * 9)}q${num(dx)} ${num(dy * 0.4)} ${num(dx * 1.1)} ${num(dy)}`
  }).join('')
}).join('')

/** Tudo o que está de pé nos tabuleiros, do fundo para a frente. */
export function Harvest({ s }: { s: number }) {
  const both = (d: string, night: string, dawn: string) => (
    <g>
      <path d={d} fill={night} />
      <path className="inari-dawn" d={d} fill={dawn} opacity={DAWN[s]} />
    </g>
  )
  const brush = (d: string, night: string, dawn: string, width: number, o = 1) => (
    <g fill="none" strokeWidth={width} strokeLinecap="round" opacity={o}>
      <path className="inari-dawn" d={d} stroke={night} opacity={NIGHT[s]} />
      <path className="inari-dawn" d={d} stroke={dawn} opacity={DAWN[s]} />
    </g>
  )
  return (
    <g>
      {both(stand('face'), '#2B2F42', '#8E6A3E')}
      {brush(stand('stalks'), '#5B5F6C', '#D8A85C', 0.4)}
      {both(stand('top'), '#4A4E62', '#C8974F')}
      {brush(stand('ears'), '#9A9A94', '#FFDB92', 0.5, 0.9)}

      <Scarecrow s={s} />

      <path d={SHADOWS} fill="#070B18" opacity={0.5} />
      <path d={FRAMES} fill="none" stroke="#141828" strokeWidth={0.9} strokeLinecap="round" />
      {both(SHEAVES.body, '#5C5D6C', '#B98C50')}
      <path d={SHEAVES.body} fill="none" stroke="#23263A" strokeWidth={0.35} />
      {brush(SHEAVES.lit, '#A39D88', '#FFE0A0', 0.34)}

      {brush(LILY_STEMS, '#33465A', '#5E7A4C', 0.5)}
      {brush(LILY_HEADS, '#A6303C', '#E8442E', 0.55)}
    </g>
  )
}

/** Kakashi: chapéu de palha, casaco remendado numa cruz de bambu, o rosto de pano. */
function Scarecrow({ s }: { s: number }) {
  return (
    <g transform="translate(217 243.6) scale(.17)">
      <path d="M-14 3L4 0L2 -2Z" fill="#070B18" opacity={0.5} />
      <path d="M0 2V-64M-44 -68L42 -72" stroke="#3A3A48" strokeWidth={4} strokeLinecap="round" />
      <path d="M-42 -76L-12 -80L12 -80L42 -79L41 -56L16 -60L19 -22L9 -26L4 -18L-5 -25L-13 -19L-14 -59L-40 -54Z" fill="#34446E" />
      <path d="M12 -80L42 -79L41 -56L16 -60L19 -22L9 -26Z" fill="#6176A8" />
      <path d="M-9 -52h11v11h-11Z" fill="#7A5A5E" stroke="#C6CDE4" strokeWidth={1} strokeDasharray="2 2" />
      <path d={lump(1, -90, 11, 12, 9600, 0.1)} fill="#A9A6AE" />
      <path d="M-5 -91l4 1M4 -90l4 -1M-2 -84q3 2 6 0" fill="none" stroke="#2A2A3A" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M-27 -94C-12 -103 -4 -114 1 -118C7 -113 14 -103 29 -95C12 -90 -10 -90 -27 -94Z" fill="#6E6C74" />
      <path d="M1 -118C7 -113 14 -103 29 -95C20 -92 10 -91 4 -91Z" fill="#B9B5AC" />
      <g className="inari-dawn" opacity={DAWN[s] * 0.6}>
        <path d="M-27 -94C-12 -103 -4 -114 1 -118C7 -113 14 -103 29 -95C12 -90 -10 -90 -27 -94Z" fill="#E8BC7C" />
        <path d="M12 -80L42 -79L41 -56L16 -60L19 -22L9 -26Z" fill="#E0A88C" />
      </g>
    </g>
  )
}
