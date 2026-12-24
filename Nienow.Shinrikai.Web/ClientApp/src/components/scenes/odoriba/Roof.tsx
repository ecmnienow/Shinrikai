import { noise, num, pt, useDef, type Pt } from '../../battle/art'
import { disc, grain } from './house'
import { tone, type Scene } from './stage'

// Telhados de kawara da Mizumoto-ya. Cada água é feita de fiadas de telha redonda (marugawara) sobre calhas de telha plana
// (hiragawara), que descem da cumeeira e se abrem para a ponta, vistas de baixo e do lado.
type Slope = { top: number; foot: number; end: number; lean: number }
const UPPER: Slope = { top: 111, foot: 126, end: 188, lean: 9 }
const LOWER: Slope = { top: 169, foot: 184, end: 194, lean: 10 }
const PITCH = 8
const on = ({ top, foot, end, lean }: Slope, x: number, k: number): Pt => [x + lean * k * (Math.max(0, x) / end) ** 2, top + (foot - top) * k]
const outline = (slope: Slope) => `M-8 ${slope.top}H${slope.end}L${pt(on(slope, slope.end, 1))}H-8Z`

// Traços iguais de uma água, cada família num caminho só: as calhas, as fiadas redondas e as emendas entre as telhas.
const tiles = (slope: Slope, seed: number) => {
  const count = Math.ceil((slope.end + 6) / PITCH)
  const cols = Array.from({ length: count }, (_, i) => slope.end - 2 - (count - 1 - i) * PITCH)
  const pans = cols.slice(0, -1).flatMap((x, i) => [0.28, 0.52, 0.76, 1].map((k, j) => ({ d: `M${pt(on(slope, x + 1.8, k))}q2.2 1.9 4.4 0`, tint: noise(seed + i * 5 + j) })))
  const some = (from: number, to: number) => pans.filter(({ tint }) => tint >= from && tint < to).map(({ d }) => `${d}v-3.4q-2.2 1.9 -4.4 0Z`).join('')
  const run = (dx: number) => cols.map((x) => `M${pt(on(slope, x + dx, 0))}L${pt(on(slope, x + dx, 1))}`).join('')
  return {
    dark: some(0, 0.3),
    pale: some(0.72, 1),
    laps: pans.map(({ d }) => d).join(''),
    rounds: run(0),
    shade: run(-1.5),
    gleam: run(0.7),
    joints: cols.flatMap((x, i) => [0.3, 0.62].map((k) => `M${pt(on(slope, x - 1.8, k + noise(seed + i + 90) * 0.06))}q1.8 1.5 3.6 0`)).join(''),
    caps: cols.map((x) => on(slope, x, 1)),
  }
}
const UPPER_TILES = tiles(UPPER, 20)
const LOWER_TILES = tiles(LOWER, 260)

// Cumeeira (munagawara): três fiadas de telha chata empilhadas e a redonda por cima, com as emendas desencontradas.
const RIDGE = 'M-8 105.6H185V112H-8Z'
const RIDGE_ROUND = 'M-8 105.8Q-8 103.4 -5 103.4H184Q186.4 103.6 186.4 106H-8Z'
const RIDGE_LAYERS = 'M-8 107.8H185M-8 109.9H185'
const RIDGE_JOINTS = Array.from({ length: 16 }, (_, k) => `M${k * 12 - 4} 103.6v2.2M${k * 12 + 2} 106v1.8M${k * 12 - 4} 108v1.8M${k * 12 + 3} 110v2`).join('')
// Onigawara: a telha de ponta que protege a casa. Em casa de comerciante não traz a cara do demônio, e sim o 水 (água) entre
// nuvens enroladas, contra o fogo.
const ONI = 'M181.4 113.4C180.2 110.6 181 107.6 183.4 107.2C182.4 103 185 99.4 189 99.4C193 99.4 195.6 103 194.6 107.2C197 107.6 197.8 110.6 196.6 113.4Z'
const ONI_CURLS = 'M183.4 107.2C185 107.4 185.8 109 185 110.4C184.2 111.4 182.8 111 183 109.8M194.6 107.2C193 107.4 192.2 109 193 110.4C193.8 111.4 195.2 111 195 109.8M185 104.4C185.6 102 187.2 100.9 189 100.9C190.8 100.9 192.4 102 193 104.4'
const ONI_LIT = 'M190.6 99.6C193.8 100.4 195.4 103.6 194.6 107.2C197 107.6 197.8 110.6 196.6 113.4'

// Letreiro de telhado (yane-kanban) de pé sobre a cumeeira, com o telhadinho e as escoras; o nome se lê da direita para a
// esquerda, como os letreiros horizontais de Edo.
const KANBAN = 'M14 91H98V108H14Z'
const KANBAN_FRAME = 'M14 91H98V108H14ZM16.6 93.4V105.6H95.4V93.4Z'
const KANBAN_ROOF = 'M9 92.4L14 86.6H98L103 92.4Z'
const KANBAN_SHAKES = Array.from({ length: 17 }, (_, k) => `M${15 + k * 5.1} 86.8L${num(10.6 + k * 5.66)} 92.2`).join('')
const KANBAN_LEGS = 'M22 107V112M90 107V112M30 112L24 107M82 112L88 107'
const KANBAN_TEXT = [[82, '水'], [56, '本'], [30, '屋']] as const
const KANBAN_GRAIN = grain(17, 94, 78, 11, 7, 500)

// Beiral: a ponta redonda de cada fiada com o redemoinho de três vírgulas (tomoe) e, entre elas, a aba curva da telha plana.
const eaves = (caps: Pt[]) => ({
  drips: caps.slice(0, -1).map(([x, y]) => `M${num(x + 1.6)} ${num(y - 0.4)}q2.4 2 4.8 0v1.5q-2.4 2.2 -4.8 0Z`).join(''),
  lips: caps.slice(0, -1).map(([x, y]) => `M${num(x + 1.9)} ${num(y + 1.1)}q2.1 1.8 4.2 0`).join(''),
  discs: caps.map(([x, y]) => disc(x, y + 0.4, 2)).join(''),
  swirls: caps.map(([x, y]) => `M${num(x - 0.9)} ${num(y + 0.8)}q.2 -1.5 1.4 -1.2M${num(x + 0.9)} ${num(y)}q0 1.4 -1.2 1.4`).join(''),
  rims: caps.map(([x, y]) => `M${num(x - 0.2)} ${num(y - 1.6)}a2 2 0 0 1 2 2.6`).join(''),
})
const UPPER_EAVE = eaves(UPPER_TILES.caps)
const LOWER_EAVE = eaves(LOWER_TILES.caps)

function Water({ slope, part, eave, dawn }: { slope: Slope; part: ReturnType<typeof tiles>; eave: ReturnType<typeof eaves>; dawn: boolean }) {
  const def = useDef()
  const moon = def.url('shop-moonlit')
  return (
    <g fill="none">
      <path d={outline(slope)} fill={def.url(slope === UPPER ? 'shop-slope-up' : 'shop-slope-low')} />
      <path d={part.dark} fill="#0A0D16" opacity={0.4} />
      <path d={part.pale} fill={tone(dawn, ['#6A7896', '#A89A9C'])} opacity={0.32} />
      <path d={part.laps} stroke="#080A12" strokeWidth={0.8} opacity={0.75} />
      <path d={part.laps} stroke={moon} strokeWidth={0.4} opacity={0.6} transform="translate(0 .7)" />
      <path d={part.shade} stroke="#070910" strokeWidth={1.6} opacity={0.7} />
      <path d={part.rounds} stroke={tone(dawn, ['#343B4C', '#565460'])} strokeWidth={3} />
      <path d={part.gleam} stroke={moon} strokeWidth={0.9} opacity={0.75} />
      <path d={part.joints} stroke="#0B0E17" strokeWidth={0.6} opacity={0.8} />
      <path d={eave.drips} fill={tone(dawn, ['#2B3140', '#4C4A54'])} stroke="#0B0E17" strokeWidth={0.3} />
      <path d={eave.lips} stroke={moon} strokeWidth={0.4} opacity={0.6} />
      <path d={eave.discs} fill={tone(dawn, ['#3C4456', '#62606C'])} stroke="#0B0E17" strokeWidth={0.5} />
      <path d={eave.swirls} stroke="#10141F" strokeWidth={0.5} />
      <path d={eave.rims} stroke={moon} strokeWidth={0.6} />
    </g>
  )
}

export const LowerRoof = ({ dawn }: Scene) => <Water slope={LOWER} part={LOWER_TILES} eave={LOWER_EAVE} dawn={dawn} />

export function UpperRoof({ dawn }: Scene) {
  const def = useDef()
  const moon = def.url('shop-moonlit')
  return (
    <g>
      <Water slope={UPPER} part={UPPER_TILES} eave={UPPER_EAVE} dawn={dawn} />
      <path d={RIDGE} fill={tone(dawn, ['#232836', '#45434E'])} />
      <path d={RIDGE_LAYERS} stroke="#0A0D15" strokeWidth={0.7} />
      <path d={RIDGE_LAYERS} stroke={moon} strokeWidth={0.4} opacity={0.5} transform="translate(0 .6)" />
      <path d={RIDGE_ROUND} fill={tone(dawn, ['#363E50', '#5E5C68'])} />
      <path d={RIDGE_JOINTS} stroke="#0A0D15" strokeWidth={0.5} opacity={0.8} />
      <path d="M-8 103.9H185" stroke={moon} strokeWidth={0.8} />
      <path d={ONI} fill={tone(dawn, ['#2C3342', '#504E5A'])} stroke="#0A0D15" strokeWidth={0.5} />
      <path d={ONI_CURLS} fill="none" stroke="#0A0D15" strokeWidth={0.7} strokeLinecap="round" />
      <path d={ONI_LIT} fill="none" stroke={moon} strokeWidth={0.9} />
      <text x="189" y="108.6" fontSize="5.6" textAnchor="middle" fontFamily="serif" fill={tone(dawn, ['#8E9CBC', '#D8C8C0'])}>水</text>

      {/* A sombra do letreiro deita na cumeeira e nas telhas, para a esquerda, longe da lua. */}
      <path d="M8 106H92L88 120H4Z" fill="#05070E" opacity={dawn ? 0.15 : 0.35} />
      <path d={KANBAN_LEGS} stroke="#120C0A" strokeWidth={1.8} />
      <path d={KANBAN} fill={tone(dawn, ['#241812', '#3E2A1C'])} />
      <path d={KANBAN_GRAIN} fill="none" stroke={tone(dawn, ['#3E2C20', '#6A4A30'])} strokeWidth={0.4} />
      <path d={KANBAN_FRAME} fillRule="evenodd" fill={tone(dawn, ['#3A2A1E', '#5C4430'])} stroke="#0E0906" strokeWidth={0.4} />
      <path d="M16.6 93.4H95.4V94.8H17.8V105.6H16.6Z" fill="#0A0604" opacity={0.6} />
      <path d="M97.7 92V107.6M16 105.8H95.4V93.4" fill="none" stroke={moon} strokeWidth={0.5} opacity={0.7} />
      <path d={KANBAN_ROOF} fill={tone(dawn, ['#2A303E', '#4E4C58'])} stroke="#0A0D15" strokeWidth={0.4} />
      <path d={KANBAN_SHAKES} stroke="#0D1019" strokeWidth={0.5} />
      <path d="M14 86.8H98L102.6 92.2" fill="none" stroke={moon} strokeWidth={0.6} />
      <path d="M14 92.6H98V94H14Z" fill="#050305" opacity={0.5} />
      {KANBAN_TEXT.map(([x, c]) => (
        <g key={x} fontSize="11" textAnchor="middle" fontFamily="serif">
          <text x={x - 0.5} y="104.1" fill="#080504">{c}</text>
          <text x={x} y="103.6" fill={tone(dawn, ['#C6C4BE', '#F0E8D6'])}>{c}</text>
        </g>
      ))}
    </g>
  )
}
