import { noise, num, pt, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { on, SNOW, SNOW_SHADE, speck, type Season } from './layout'
import { Carve, crust, stoneTones } from './stone'

/**
 * Lanterna de pedra no feitio de Kasuga: base sextavada com lótus, haste roliça com nó, mesa de pétalas, casa da luz com
 * a janela, o sol e a lua, chapéu de seis águas com as pontas em voluta (warabite) e a joia. Em centímetros, com 2,3 m.
 */
// Peça sextavada: três faces à vista (a do sol, a da frente e a da sombra), com as quinas da frente mais baixas.
type Hex = [a0: number, y0: number, a1: number, y1: number, sag?: number]
const hex = ([a0, y0, a1, y1, sag = 3]: Hex) => [[-1, -0.5], [-0.5, 0.5], [0.5, 1]].map(([u, v]) => {
  const drop = (k: number) => (Math.abs(k) < 1 ? sag : 0)
  return `M${pt([a0 * u, y0 + drop(u)])}L${pt([a0 * v, y0 + drop(v)])}L${pt([a1 * v, y1 + drop(v)])}L${pt([a1 * u, y1 + drop(u)])}Z`
})
const lid = (a: number, y: number, sag = 3) => `M${pt([-a, y])}L${pt([-a / 2, y + sag])}L${pt([a / 2, y + sag])}L${pt([a, y])}L${pt([a / 2, y - sag])}L${pt([-a / 2, y - sag])}Z`
const BLOCKS: Hex[] = [[48, 0, 47, -10, 4], [38, -118, 38, -126], [25, -129, 24, -164, 2]]
const FACES = BLOCKS.map(hex)

// Coroa de pétalas de lótus: n pétalas entre a cintura (a0, y0) e a borda (a1, y1), com o vinco do meio.
const lotus = (n: number, a0: number, y0: number, a1: number, y1: number) => Array.from({ length: n }, (_, k) => {
  const [t0, t1] = [Math.sin(((k / n) * 2 - 1) * 1.45), Math.sin((((k + 1) / n) * 2 - 1) * 1.45)]
  const m = (t0 + t1) / 2
  const h = y1 - y0
  return {
    side: m,
    d: `M${pt([a0 * t0, y0])}C${pt([a1 * t0, y0 + h * 0.3])} ${pt([a1 * t0, y0 + h * 0.8])} ${pt([a1 * m, y1 + h * 0.12])}C${pt([a1 * t1, y0 + h * 0.8])} ${pt([a1 * t1, y0 + h * 0.3])} ${pt([a0 * t1, y0])}Z`,
    vein: `M${pt([a0 * m, y0 + h * 0.15])}Q${pt([a1 * m, y0 + h * 0.4])} ${pt([a1 * m, y1 - h * 0.12])}`,
  }
})
const PETALS = [...lotus(7, 16, -26, 41, -11), ...lotus(7, 15, -104, 35, -117)]
const petals = (from: number, to: number) => PETALS.filter((p) => p.side >= from && p.side < to).map((p) => p.d).join('')
const VEINS = PETALS.map((p) => p.vein).join('')

const SHAFT = 'M-14 -25C-12 -40 -11.6 -50 -11.8 -61C-16 -62 -16 -69 -11.8 -70C-11.4 -82 -11.8 -94 -13.6 -104H13.6C11.8 -94 11.4 -82 11.8 -70C16 -69 16 -62 11.8 -61C11.6 -50 12 -40 14 -25C6 -21 -6 -21 -14 -25Z'
const RINGS = 'M-13.4 -29Q0 -25 13.4 -29M-11.8 -61Q0 -57.5 11.8 -61M-11.8 -70Q0 -67 11.8 -70M-12.6 -98Q0 -95 12.6 -98M-14.4 -65.5Q0 -62 14.4 -65.5'
const BEADS = [-10, -5, 0, 5, 10].map((x) => speck([x, -63.8 - (x * x) / 60])).join('')

// Chapéu: as três águas à vista, a testeira que sobe para as pontas e as volutas.
const ROOF = [
  'M-55 -170C-44 -166 -36 -165 -27 -163C-24 -178 -16 -192 -6 -204L-10 -205C-18 -192 -32 -180 -55 -170Z',
  'M-27 -163Q0 -159 27 -163C24 -178 16 -192 6 -204H-6C-16 -192 -24 -178 -27 -163Z',
  'M55 -170C44 -166 36 -165 27 -163C24 -178 16 -192 6 -204L10 -205C18 -192 32 -180 55 -170Z',
]
const FASCIA = 'M-55 -170C-44 -166 -36 -165 -27 -163Q0 -159 27 -163C36 -165 44 -166 55 -170L53 -164C44 -160 36 -159 27 -157Q0 -153 -27 -157C-36 -159 -44 -160 -53 -164Z'
const curl = (x: number, d: number) => `M${x - d * 14} -166C${x - d * 4} -166 ${x + d * 3} -170 ${x + d * 3} -177C${x + d * 3} -183 ${x - d * 6} -183 ${x - d * 6} -177.6C${x - d * 6} -174 ${x - d * 1.6} -174 ${x - d * 1.4} -177`
const CURLS = [[-54, -1], [-27, -1], [27, 1], [54, 1]].map(([x, d]) => curl(x, d))
const JEWEL = 'M-8 -211C-13 -218 -9 -225 -4 -228C-2 -230 -1 -232 0 -236C1 -232 2 -230 4 -228C9 -225 13 -218 8 -211Q0 -208.6 -8 -211Z'

const WEATHER: Pt[] = Array.from({ length: 80 }, (_, k) => {
  const y = -noise(k + 5000) * 200
  const a = y > -12 ? 44 : y > -26 ? 28 : y > -104 ? 10 : y > -128 ? 30 : y > -164 ? 22 : 34 + (y + 164) * 0.7
  return [(noise(k + 5001) * 2 - 1) * a, y]
})
const PATCHES = [[-30, -4, 8, 3], [18, -2, 9, 2.6], [-20, -17, 5, 3], [-8, -28, 5, 3], [-26, -121, 6, 3], [-34, -172, 9, 3.4], [-12, -186, 6, 5], [16, -168, 9, 3], [2, -205, 6, 2.6]]

export function StoneLantern({ s, base: [x, y], u }: { s: Season; base: Pt; u: number }) {
  const def = useDef()
  const t = stoneTones(s)
  const id = `fi-court-toro-${Math.round(x)}`
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${(u / 100).toFixed(4)})`} strokeLinecap="round">
      <defs>
        <linearGradient id={def.id(id)}>
          <stop offset="0" stopColor={t.base} />
          <stop offset="0.22" stopColor={t.lit} />
          <stop offset="0.55" stopColor={t.half} />
          <stop offset="0.88" stopColor={t.shade} />
          <stop offset="1" stopColor={t.bounce} />
        </linearGradient>
      </defs>
      <path d="M-46 3C-10 -8 60 -10 104 -6C128 -2 118 8 84 9C40 13 -30 12 -46 3Z" fill="#1E1A28" opacity="0.3" />
      {[t.lit, t.half, t.shade].map((ink, k) => <path key={ink} d={FACES.slice(0, 1).map((f) => f[k]).join('')} fill={ink} />)}
      <path d={lid(47, -10, 4)} fill={t.lit} />
      <path d="M-34 -9C-10 -4 26 -5 44 -9C30 -14 -20 -14 -34 -9Z" fill={t.deep} opacity="0.35" />
      <path d={SHAFT} fill={def.url(id)} />
      <path d="M-13.6 -104H13.6C12.8 -99 12 -94 11.8 -88C4 -84 -6 -86 -11.7 -90C-12 -95 -12.8 -100 -13.6 -104Z" fill={t.deep} opacity="0.5" />
      <Carve d={RINGS} w={1.5} t={t} />
      <path d={BEADS} stroke={t.lit} strokeWidth="2.4" />
      <path d={petals(-1, -0.3)} fill={t.lit} />
      <path d={petals(-0.3, 0.3)} fill={t.half} />
      <path d={petals(0.3, 1)} fill={t.shade} />
      <Carve d={VEINS} w={1.1} t={t} o={0.6} />
      <path d={PETALS.map((p) => p.d).join('')} fill="none" stroke={t.deep} strokeWidth="1" opacity="0.7" />
      {[t.lit, t.half, t.shade].map((ink, k) => <path key={ink} d={FACES.slice(1).map((f) => f[k]).join('')} fill={ink} />)}
      <path d="M-38 -126L-19 -123H19L38 -126L25 -129L12 -127H-12L-25 -129Z" fill={t.lit} />
      <Carve d="M-16 -120.6H-4M4 -120.6H16M-34 -122.8L-22 -120.8M22 -120.8L34 -122.8" w={1.2} t={t} o={0.6} />
      {/* Casa da luz: a janela de papel com caixilho, o sol na face clara e a lua na da sombra. */}
      <path d="M-9 -158H9V-133H-9Z" fill={t.pit} />
      <path d="M-7 -155H9V-133H-7Z" fill={mix('#F6E2B4', t.half, 0.3)} />
      <path d="M-7 -155H9V-151C2 -150 -3 -150 -4.6 -149V-133H-7Z" fill={t.pit} opacity="0.45" />
      <path d="M0.8 -156V-133M-8 -144.6H9" stroke="#5A4636" strokeWidth="1.4" />
      <path d="M-9 -133H9" stroke={t.lit} strokeWidth="1.6" />
      <ellipse cx="-18" cy="-146" rx="2.8" ry="4.6" fill={t.deep} />
      <path d="M18.6 -151C15 -149 15 -142.6 18.8 -141C16.8 -143.6 16.8 -148.4 18.6 -151Z" fill={t.pit} />
      <path d="M-24 -164L-12 -162H12L24 -164L24.4 -155L12.2 -152H-12.2L-24.4 -155Z" fill={t.pit} opacity="0.42" />
      <path d={FASCIA} fill={t.shade} />
      <path d="M-53 -164C-44 -160 -36 -159 -27 -157L-27 -163C-36 -165 -44 -166 -55 -170Z" fill={t.half} />
      {[t.lit, t.half, t.shade].map((ink, k) => <path key={ink} d={ROOF[k]} fill={ink} />)}
      <Carve d="M-27 -163C-24 -178 -16 -192 -6 -204M27 -163C24 -178 16 -192 6 -204" w={1.6} t={t} o={0.7} />
      <path d={CURLS.join('')} fill="none" stroke={t.deep} strokeWidth="6" transform="translate(0.8 1)" />
      <path d={CURLS.slice(0, 2).join('')} fill="none" stroke={t.lit} strokeWidth="4.4" />
      <path d={CURLS.slice(2).join('')} fill="none" stroke={t.half} strokeWidth="4.4" />
      <path d="M-11 -204C-14 -209 -8 -212 0 -212S14 -209 11 -204Q0 -200 -11 -204Z" fill={t.half} />
      <Carve d="M-6 -203Q-8 -208 -4 -211M0 -202V-211M6 -203Q8 -208 4 -211" w={1} t={t} o={0.6} />
      <path d={JEWEL} fill={def.url(id)} />
      <path d={WEATHER.slice(0, 50).map(speck).join('')} stroke={t.deep} strokeWidth="1.3" opacity="0.5" />
      <path d={WEATHER.slice(50).map(speck).join('')} stroke={t.lit} strokeWidth="1.5" />
      <path d={PATCHES.map(([a, b, rx, ry], k) => crust([a, b], rx, ry, 5200 + k * 150)).join('')} fill={t.moss} opacity={s === 3 ? 0.35 : 0.75} />
      <g opacity={on(s, 3)}>
        <path d="M-58 -178C-60 -188 -46 -187 -40 -184C-28 -192 -18 -203 -12 -211C-4 -207 6 -207 12 -211C18 -202 28 -192 40 -184C48 -188 60 -187 57 -177C48 -170 38 -171 30 -167C18 -164 10 -168 0 -165S-20 -165 -30 -168C-40 -172 -50 -169 -58 -178Z" fill={SNOW} />
        <path d="M12 -211C18 -202 28 -192 40 -184C48 -188 60 -187 57 -177C48 -170 38 -171 30 -167C26 -180 18 -196 8 -208ZM-58 -178C-50 -173 -40 -176 -30 -172C-20 -169 -10 -171 0 -169L0 -165C-10 -165 -20 -165 -30 -168C-40 -172 -50 -169 -58 -178Z" fill={SNOW_SHADE} />
        <path d="M-9 -222C-8 -232 -3 -238 0 -240C3 -238 9 -232 9 -223C4 -227 -4 -226 -9 -222ZM-39 -125C-36 -133 -30 -133 -25 -131L-24 -128L-12 -126H12L24 -128C30 -133 36 -132 39 -125C26 -122 10 -120 -2 -121S-28 -121 -39 -125ZM-48 -9C-42 -17 -34 -17 -30 -14C-10 -9 14 -9 30 -14C38 -17 44 -15 48 -9C30 -3 8 -2 -8 -4S-34 -4 -48 -9Z" fill={SNOW} />
      </g>
    </g>
  )
}
