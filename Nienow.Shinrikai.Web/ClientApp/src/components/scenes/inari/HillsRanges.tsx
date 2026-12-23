import { noise, num, useDef, type Pt } from '../../battle/art'
import { canopy, crest, grove, HILL, lerp, line, mass, pick, relief, tufts, W, type Height, type Mass } from './HillsShape'
import { DAWN, MOON, NIGHT, SUN } from './layout'

/*
 * Os planos da serra, do mais longe ao mais perto. Perspectiva aérea: cada plano nasce na cor da crista e termina na da
 * névoa do vale, e o plano seguinte começa mais escuro. Todos abrem uma garganta em x 318, por onde o sol nasce.
 */
const FAR = relief([[-20, 150], [66, 131], [136, 145], [204, 135], [262, 158], [318, 187], [372, 160], [436, 143], [500, 132], [562, 141], [624, 127], [700, 138]], 2.2, 4100)
const MID = relief([[-20, 164], [44, 149], [112, 160], [176, 151], [236, 168], [292, 188], [322, 192], [356, 186], [416, 168], [478, 157], [544, 163], [612, 150], [700, 160]], 2.6, 4200)
const FOOT = relief([[-20, 178], [30, 166], [92, 172], [150, 160], [214, 170], [262, 184], [320, 197], [392, 186], [452, 176], [520, 181], [588, 170], [700, 174]], 2, 4300)

// Contraforte que desce da crista em x: uma face clara e uma escura, elipses de borda macia deitadas na encosta. dir é o
// lado da luz (a lua à direita; o sol nasce na garganta, então depende do lado em que o contraforte está).
type Spur = { x: number; w: number; depth: number; lean: number }
const spurs = (xs: number[], w: number, depth: number, seed: number): Spur[] =>
  xs.map((x, k) => ({ x, w: w * pick(seed + k, 0.8, 1.6), depth: depth * pick(seed + k + 20, 0.7, 1.1), lean: (k % 2 ? 1 : -1) * pick(seed + k + 40, 0.3, 0.8) }))
const faceOf = (h: Height, { x, w, depth, lean }: Spur, dir: number) => {
  // Desce no caimento da crista: para a esquerda de um lado do pico, para a direita do outro.
  const fall = Math.max(-1.2, Math.min(1.2, (h(x + 14) - h(x - 14)) / 14 + lean))
  const cx = x + dir * w * 0.55 + fall * depth * 0.4
  return { rx: num(w * 0.62), ry: num(depth * 0.8), transform: `translate(${num(cx)} ${num(Math.max(h(cx), h(x)) + depth * 0.55)}) rotate(${num(-fall * 38 - dir * 9)})` }
}
const sunSide = ({ x }: Spur) => (x < SUN[0] ? 1 : -1)

type Tone = [top: string, bottom: string]
type Range = { id: string; h: Height; y: number; night: Tone; dawn: Tone; shine: number; faces: Spur[]; woods: Mass; rows: Mass[] }
// Nos planos de trás a copa em si não se distingue: ficam só as pinceladas de luz.
const glints = (rows: Mass[]) => rows.map(({ lit }) => ({ body: '', lit }))
const RANGES: Range[] = [
  {
    id: 'far', h: FAR, y: 126, night: ['#27345E', '#3B4A78'], dawn: ['#A98CA6', '#F0BE9E'], shine: 0.2,
    faces: spurs([14, 58, 92, 146, 190, 226, 262, 384, 424, 468, 506, 548, 596, 640], 13, 26, 4500), woods: { body: '', lit: '' }, rows: glints([canopy(FAR, 0, W, 4, 1.7, 4550), canopy(FAR, 0, W, 9, 1.9, 4570)]),
  },
  {
    id: 'mid', h: MID, y: 146, night: ['#1D294E', '#33426E'], dawn: ['#7F7496', '#DDA494'], shine: 0.22,
    faces: spurs([10, 40, 80, 128, 168, 206, 240, 402, 446, 486, 530, 576, 616, 656], 13, 22, 4600), woods: grove(MID, -4, 684, 3.4, 5, 4700, 0.75), rows: glints([canopy(MID, 0, W, 6, 2.6, 4750)]),
  },
  {
    id: 'foot', h: FOOT, y: 158, night: ['#152042', '#2A3862'], dawn: ['#5C5F7C', '#B98E90'], shine: 0.26,
    faces: spurs([4, 34, 70, 116, 150, 192, 228, 420, 458, 500, 550, 592, 634], 13, 20, 4800), woods: grove(FOOT, -4, 684, 4, 8.5, 4900, 0.6),
    rows: [canopy(FOOT, 0, W, 5, 3.2, 4950), canopy(FOOT, 0, W, 11, 3.4, 4980)],
  },
]

// Névoa deitada nos vales entre os planos [x, y, rx, ry, opacidade]; mais grossa longe da criatura.
const MIST: Record<string, number[][]> = {
  far: [[90, 168, 150, 13, 0.7], [318, 188, 90, 10, 0.4], [600, 166, 170, 13, 0.7]],
  mid: [[60, 178, 130, 11, 0.8], [210, 182, 90, 9, 0.55], [330, 198, 120, 9, 0.4], [580, 180, 160, 12, 0.7]],
  foot: [[20, 192, 90, 9, 0.8], [250, 196, 90, 8, 0.6], [470, 198, 130, 9, 0.35], [630, 188, 120, 11, 0.7]],
}

/** Uma serra: a massa nas duas luzes, os contrafortes, a mata da crista e da encosta, o fio de luar e a névoa ao pé. */
function RangePlane({ range, s }: { range: Range; s: number }) {
  const def = useDef()
  const { id, h, y, night, dawn, shine, faces, woods, rows } = range
  const name = (part: string) => `inari-hills-${id}-${part}`
  const fade = (part: string, [top, bottom]: Tone) => (
    <linearGradient id={def.id(name(part))} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y + 52}>
      <stop offset="0" stopColor={top} />
      <stop offset="1" stopColor={bottom} />
    </linearGradient>
  )
  return (
    <g>
      <defs>
        {fade('night', night)}
        {fade('dawn', dawn)}
      </defs>
      <path d={mass(h, 236) + woods.body} fill={def.url(name('night'))} />
      <path className="inari-dawn" d={mass(h, 236) + woods.body} fill={def.url(name('dawn'))} opacity={DAWN[s]} />
      <g className="inari-dawn" opacity={NIGHT[s]}>
        {faces.map((f) => (
          <g key={f.x}>
            <ellipse {...faceOf(h, f, -1)} fill={def.url('inari-hills-shade')} />
            <ellipse {...faceOf(h, f, 1)} fill={def.url('inari-hills-moonlit')} opacity={shine * 2.6} />
          </g>
        ))}
        <path d={rows.map((row) => row.body).join('')} fill={night[0]} opacity={0.42} />
        <path d={rows.map((row) => row.lit).join('') + woods.lit} fill="none" stroke={def.url('inari-hills-leaf')} strokeWidth={id === 'foot' ? 0.5 : 0.38} strokeLinecap="round" opacity={shine * (id === 'far' ? 0.8 : 1.5)} />
        <path d={line(crest(h))} fill="none" stroke={def.url('inari-hills-rim')} strokeWidth={id === 'far' ? 0.6 : 0.4} />
      </g>
      <g className="inari-dawn" opacity={DAWN[s]}>
        {faces.map((f) => (
          <g key={f.x}>
            <ellipse {...faceOf(h, f, -sunSide(f))} fill={def.url('inari-hills-haze')} />
            <ellipse {...faceOf(h, f, sunSide(f))} fill={def.url('inari-hills-sunlit')} opacity={0.7} />
          </g>
        ))}
        <path d={rows.map((row) => row.lit).join('') + woods.lit} fill="none" stroke={def.url('inari-hills-sunleaf')} strokeWidth={0.45} strokeLinecap="round" opacity={0.5} />
        <path d={line(crest(h))} fill="none" stroke={def.url('inari-hills-sunrim')} strokeWidth={0.9} />
      </g>
      {MIST[id].map(([mx, my, rx, ry, o], k) => (
        <g key={mx} className={k === 0 ? 'inari-mist' : undefined}>
          <ellipse cx={mx} cy={my} rx={rx} ry={ry} fill={def.url('inari-hills-mist')} opacity={o} />
          <ellipse className="inari-dawn" cx={mx} cy={my} rx={rx} ry={num(ry * 1.3)} fill={def.url('inari-hills-mist-dawn')} opacity={o * DAWN[s]} />
        </g>
      ))}
    </g>
  )
}

/** O morro do cortejo, com o caminho batido na crista, o capim da beira e a mata que desce até a vila. */
const SLOPE = [7, 12, 17, 22, 27, 32].map((drop, k) => canopy(HILL, -4, 300 - k * 6, drop, 3.4 + k * 0.35, 5100 + k * 60))
const FLANK = [3, 9, 15, 21].map((drop, k) => canopy(HILL, 262, 684, drop, 3.8, 5500 + k * 60))
const FLANK_WOODS = grove(HILL, 270, 560, 5, 10, 5700, 0.55)
const PATH_TOP = crest(HILL, 20, 262)
const PATH = `${line(PATH_TOP)}L${PATH_TOP.slice().reverse().map(([x, y]) => `${num(x)} ${num(y + 2.4 + pick(Math.round(x), -0.4, 0.6))}`).join('L')}Z`
// O capim da beira de baixo cresce em touceiras, com trechos nus onde o caminho aparece inteiro.
const TUFTS = crest(HILL, 10, 264, 1.3).filter(([x], k) => Math.sin(x * 0.21) + Math.sin(x * 0.083 + 2) > 0.1 && noise(k + 5800) > 0.25).map(([x, y], k): Pt => [x + pick(k + 5820, -0.8, 0.8), y + 3.4])
const BLADES = tufts(TUFTS, ([x]) => 2 + noise(x) * 2.4, 5850)

export function ProcessionHill({ s }: { s: number }) {
  const def = useDef()
  const rows = [...SLOPE, ...FLANK]
  // As fileiras escurecem encosta abaixo: a de cima ainda pega o céu, a de baixo já é a sombra da vila.
  const dark = (k: number, of: number, from: string, to: string) => `color-mix(in srgb, ${from}, ${to} ${Math.round((k / of) * 100)}%)`
  return (
    <g>
      <path d={mass(HILL, 236) + FLANK_WOODS.body} fill={def.url('inari-hills-near')} />
      <path className="inari-dawn" d={mass(HILL, 236) + FLANK_WOODS.body} fill={def.url('inari-hills-near-dawn')} opacity={DAWN[s]} />
      {rows.map((row, k) => {
        const u = k < SLOPE.length ? k : k - SLOPE.length
        return (
          <g key={k}>
            <path d={row.body} fill={dark(u, 6, '#16203F', '#0B1226')} opacity={0.9} />
            <path d={row.lit} fill="none" stroke={def.url('inari-hills-leaf')} strokeWidth={0.7} strokeLinecap="round" opacity={num(lerp(0.36, 0.16, u / 6))} />
            <g className="inari-dawn" opacity={DAWN[s]}>
              <path d={row.body} fill={dark(u, 6, '#5B6166', '#2C3A3E')} />
              <path d={row.lit} fill="none" stroke={def.url('inari-hills-sunleaf')} strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
            </g>
          </g>
        )
      })}
      <path d={FLANK_WOODS.lit} fill="none" stroke={def.url('inari-hills-leaf')} strokeWidth={0.7} opacity={0.34 * NIGHT[s]} />
      <path d={PATH} fill="#3A466C" />
      <path className="inari-dawn" d={PATH} fill="#D8A88C" opacity={DAWN[s] * 0.7} />
      <path d={line(PATH_TOP)} fill="none" stroke="#9DB0E6" strokeWidth={0.45} opacity={0.7 * NIGHT[s]} />
      <path d={BLADES} fill="none" stroke="#1C2748" strokeWidth={0.5} strokeLinecap="round" />
      <path d={BLADES} fill="none" stroke="#7F92C6" strokeWidth={0.22} strokeLinecap="round" transform="translate(.3 -.3)" opacity={0.5} />
      <path className="inari-dawn" d={BLADES} fill="none" stroke="#B99C78" strokeWidth={0.45} strokeLinecap="round" opacity={DAWN[s]} />
    </g>
  )
}

/** Planos ao longe com os degradês que todos usam. */
export function Ranges({ s }: { s: number }) {
  const def = useDef()
  const glow = (id: string, [cx, cy]: Pt, r: number, color: string, near: number, away: number) => (
    <radialGradient id={def.id(`inari-hills-${id}`)} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={r}>
      <stop offset="0" stopColor={color} stopOpacity={near} />
      <stop offset="1" stopColor={color} stopOpacity={away} />
    </radialGradient>
  )
  const veil = (id: string, color: string, o: number) => (
    <radialGradient id={def.id(`inari-hills-${id}`)}>
      <stop offset="0" stopColor={color} stopOpacity={o} />
      <stop offset=".55" stopColor={color} stopOpacity={o * 0.42} />
      <stop offset="1" stopColor={color} stopOpacity={0} />
    </radialGradient>
  )

  return (
    <g>
      <defs>
        {glow('rim', MOON, 560, '#D3DEFF', 0.85, 0.12)}
        {glow('leaf', MOON, 620, '#A9BCEE', 1, 0.45)}
        {glow('sunrim', SUN, 240, '#FFF0C0', 1, 0)}
        {glow('sunleaf', SUN, 380, '#FFD49C', 1, 0.2)}
        {veil('shade', '#0A1024', 0.28)}
        {veil('moonlit', '#9FB4EE', 0.28)}
        {veil('haze', '#55507A', 0.2)}
        {veil('sunlit', '#FFE0A8', 0.26)}
        {veil('mist', '#7284B8', 0.55)}
        {veil('mist-dawn', '#FFE3C8', 0.85)}
        <linearGradient id={def.id('inari-hills-near')} gradientUnits="userSpaceOnUse" x1="0" y1="166" x2="0" y2="216">
          <stop offset="0" stopColor="#1A2547" />
          <stop offset="1" stopColor="#0C142A" />
        </linearGradient>
        <linearGradient id={def.id('inari-hills-near-dawn')} gradientUnits="userSpaceOnUse" x1="0" y1="166" x2="0" y2="216">
          <stop offset="0" stopColor="#6C6A74" />
          <stop offset="1" stopColor="#33443F" />
        </linearGradient>
      </defs>
      {RANGES.map((range) => <RangePlane key={range.id} range={range} s={s} />)}
    </g>
  )
}


