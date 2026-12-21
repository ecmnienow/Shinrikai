import { blob, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { lerp } from './draw'
import { H, inLake, LAKE, SNOW, WATER, type Season } from './layout'

/**
 * A superfície e a orla de cá do Urnersee, que Lake desenha dentro do recorte do lago.
 *
 * Ripples são as rugas do vento em perspectiva: miúdas e juntas ao longe, compridas e espaçadas perto de quem olha.
 * Shore é a margem de cá, do porto ao pé do quadro: o cascalho seco ao pé do muro do calçadão, a faixa molhada, a
 * espuma da marola, a água rasa e transparente com as pedras do fundo, a sombra das árvores da orla e o que cada estação
 * deixa ali (as folhas do outono, o gelo fino e a neve do inverno).
 */

// Distância de quem olha: 0 na margem de lá, 1 no pé do quadro.
const far = (y: number) => (y - WATER) / (H - WATER)

const TROUGH = ['#1E5E68', '#07484F', '#123E44', '#22384A']

// Ruído contínuo, para as beiras não pularem de um ponto ao vizinho.
const smooth = (x: number, seed: number) => {
  const i = Math.floor(x)
  const t = (x - i) ** 2 * (3 - 2 * (x - i))
  return noise(seed + i) * (1 - t) + noise(seed + i + 1) * t
}
const dot = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0Z`

/* ------------------------------------------------------------ Rugas ------------------------------------------------------------ */

const ripples = (seed: number, t0: number, t1: number, rows: number, per: number) => Array.from({ length: rows }, (_, r) => {
  const y = WATER + 4 + (t0 + (t1 - t0) * ((r + noise(seed + r)) / rows) ** 1.25) * (H - WATER)
  const k = far(y)
  return Array.from({ length: per }, (_, j) => {
    const i = seed + r * 53 + j * 7
    const l = (2.4 + k * 24) * (0.4 + noise(i) * 0.9)
    const x = 430 + noise(i + 1) * 860
    const yy = y + (noise(i + 2) - 0.5) * (1.4 + k * 7)
    const bow = (0.15 + k * 0.9) * (noise(i + 3) < 0.5 ? 1 : -1)
    return inLake([x, yy]) && inLake([x + l, yy]) ? `M${num(x)} ${num(yy)}q${num(l / 2)} ${num(bow)} ${num(l)} 0` : ''
  }).join('')
}).join('')
const RIPPLES = [
  { dark: ripples(7000, 0, 0.16, 26, 40), light: ripples(7300, 0, 0.16, 22, 34), width: 0.4 },
  { dark: ripples(7600, 0.16, 0.5, 22, 26), light: ripples(7900, 0.16, 0.5, 18, 20), width: 0.75 },
  { dark: ripples(8200, 0.5, 1, 14, 15), light: ripples(8500, 0.5, 1, 11, 12), width: 1.3 },
]
// O outono do föhn parado quase não encrespa; o inverno fosco mal acende as cristas.
const RUFFLE = [0.8, 1, 0.5, 0.7]

export function Ripples({ s, sky }: { s: Season; sky: string }) {
  return (
    <g fill="none" strokeLinecap="round" opacity={RUFFLE[s]}>
      {RIPPLES.map(({ dark, light, width }) => (
        <g key={width} strokeWidth={width}>
          <path d={dark} stroke={TROUGH[s]} opacity={0.3} />
          <path d={light} stroke={sky} opacity={s === 3 ? 0.2 : 0.34} />
        </g>
      ))}
    </g>
  )
}

/* ------------------------------------------------------------- Orla ------------------------------------------------------------- */

// A margem de cá, do porto ao pé do quadro, em pontos juntos; a água fica do lado (0,6; -0,8) dela.
const SHORE = LAKE.slice(7, 18).reverse()
const EDGE = [...SHORE.slice(1).flatMap((b, j) => [0, 1, 2, 3, 4, 5].map((i) => lerp(SHORE[j], b, i / 6))), SHORE[10]]
// Linha paralela à margem, d(k, i) px para dentro da água (k é a distância de quem olha, i o ponto da margem).
const out = (d: (k: number, i: number) => number) => EDGE.map(([x, y], i): Pt => {
  const v = d(far(y), i)
  return [x + v * 0.6, y - v * 0.8]
})
const line = (p: Pt[]) => `M${p.map(pt).join('L')}`
const strip = (a: Pt[], b: Pt[]) => `${line([...a, ...[...b].reverse()])}Z`
// Ponto sorteado na faixa da orla, a uma fração t (0 na margem) da largura w.
const spot = (seed: number, w: (k: number, i: number) => number, t: number): Pt => {
  const u = noise(seed) * (EDGE.length - 1)
  const i = Math.floor(u)
  const [x, y] = lerp(EDGE[i], EDGE[i + 1], u - i)
  const v = w(far(y), i) * t
  return [x + v * 0.6, y - v * 0.8]
}

const gravel = (k: number, i: number) => (1.6 + k * 11) * (0.7 + smooth(i / 2.5, 8800) * 0.6)
const wet = (k: number, i: number) => gravel(k, i) + 1 + k * 4.5
const shoal = (k: number, i: number) => (9 + k * 62) * (0.45 + smooth(i / 8, 8830) * 0.9)
const ice = (k: number, i: number) => (5 + k * 36) * (0.35 + smooth(i / 3, 8860))
const BANK = out(() => 0)
const DRY = strip(BANK, out(gravel))
const WET_LINE = out(wet)
const WET = strip(BANK, WET_LINE)
const SHOAL = strip(BANK, out(shoal))
const SHOAL_MID = strip(BANK, out((k, i) => shoal(k, i) * 0.62))
const SHOAL_IN = strip(BANK, out((k, i) => shoal(k, i) * 0.3))

// Pedras do fundo raso: escuras, com o alto claro, nítidas rente à margem e apagadas onde o fundo desce.
const BED = Array.from({ length: 260 }, (_, j) => {
  const t = 0.12 + noise(j + 9001) ** 1.4 * 0.85
  const p = spot(j + 9000, shoal, t)
  return { p, t, r: (0.7 + far(p[1]) * 3.4) * (0.5 + noise(j + 9002)) }
})
const bed = (inner: boolean, lit: boolean) => BED.filter((b) => b.t < 0.45 === inner)
  .map(({ p: [x, y], r }, j) => (lit ? (j % 3 ? dot([x - r * 0.2, y - r * 0.2], r * 0.5, r * 0.2) : '') : dot([x, y], r * (0.7 + noise(j + 9003) * 0.8), r * 0.5))).join('')
// Seixos do cascalho, claros e escuros.
const PEBBLES = [0, 1].map((tone) => Array.from({ length: 420 }, (_, j) => {
  const p = spot(j + 9300 + tone * 500, wet, noise(j + 9310 + tone * 500))
  return dot(p, (0.3 + far(p[1]) * 1.2) * (0.5 + noise(j + 9320)), 0.2 + far(p[1]) * 0.5)
}).join(''))
// Pedras maiores na linha d'água, meio dentro, meio fora.
const BOULDERS = Array.from({ length: 13 }, (_, j) => {
  const p = spot(j * 3 + 9400, wet, 0.8 + noise(j + 9410) * 0.7)
  return { p, r: (1.2 + far(p[1]) * 5.4) * (0.6 + noise(j + 9420) * 0.7), seed: 9430 + j * 13 }
})
const boulders = (part: 0 | 1 | 2) => BOULDERS.map(({ p: [x, y], r, seed }) =>
  part === 0 ? blob([x, y], r, r * 0.62, seed, 0.4) : part === 1 ? blob([x - r * 0.2, y - r * 0.22], r * 0.6, r * 0.28, seed + 1, 0.4) : `M${num(x - r * 0.9)} ${num(y + r * 0.5)}q${num(r * 0.9)} ${num(r * 0.34)} ${num(r * 1.8)} 0`).join('')

// A marola que quebra no cascalho: a linha de espuma rente à faixa molhada, partida, e as ondinhas que chegam atrás dela.
const lap = (d: number, seed: number, keep: number) => out((k, i) => wet(k, i) + d * (0.4 + k * 2.4) + Math.sin(i * 1.7 + seed) * (0.3 + k)).slice(1)
  .map(([x, y], i, a) => (i && noise(seed + i) < keep ? `M${pt(a[i - 1])}Q${num((a[i - 1][0] + x) / 2 + d * 0.5)} ${num((a[i - 1][1] + y) / 2 - d * 0.7)} ${num(x)} ${num(y)}` : '')).join('')
const FOAM = lap(0, 9500, 0.7)
const LAPS = [lap(1.6, 9530, 0.4), lap(3.4, 9560, 0.28)]

// Sombra das árvores da orla (as de SHORE_TREES, em Village) deitada na água rasa; o sol vem do alto, à esquerda.
const SHADES = ([[612, 478, 15], [686, 528, 18], [770, 586, 22], [836, 632, 26]] as const)
  .map(([x, y, r], j) => blob([x + r * 1.5, y + r * 0.9], r * 1.5, r * 0.6, 9600 + j * 13, 0.5, 24)).join('')
const SHADE = [0.3, 0.36, 0.26, 0]

// Folhas do outono: a maioria presa à orla, onde a marola as junta; umas poucas à deriva mais para fora.
const LEAVES = [0, 1, 2].map((tone) => Array.from({ length: 64 }, (_, j) => {
  const i = 9700 + tone * 300 + j * 3
  const [x, y] = spot(i, shoal, 0.1 + noise(i + 1) ** 2.2 * 1.8)
  const [r, a] = [(0.5 + far(y) * 1.7) * (0.6 + noise(i + 2) * 0.8), noise(i + 3) * Math.PI]
  const [c, sn] = [Math.cos(a) * r, Math.sin(a) * r * 0.5]
  return inLake([x, y]) ? `M${num(x - c)} ${num(y - sn)}Q${num(x + sn)} ${num(y - c * 0.5)} ${num(x + c)} ${num(y + sn)}Q${num(x - sn)} ${num(y + c * 0.5)} ${num(x - c)} ${num(y - sn)}Z` : ''
}).join(''))

/*
 * Gelo fino da orla (o lago em si nunca fecha): a lâmina que cresce da margem para a água parada, fosca de neve junto do
 * cascalho e transparente na beira, que é recortada; as rachaduras que a cortam da margem até a beira e as placas que
 * a marola soltou.
 */
const ICE_LINE = out(ice)
const ICE = strip(WET_LINE, ICE_LINE)
const FROST = strip(WET_LINE, out((k, i) => wet(k, i) + (ice(k, i) - wet(k, i)) * (0.25 + smooth(i / 2, 8890) * 0.4)))
const CRACKS = Array.from({ length: 16 }, (_, j) => {
  const i = 3 + Math.floor(noise(j + 9900) * (EDGE.length - 6))
  const bend = lerp(WET_LINE[i], ICE_LINE[i + 1], 0.4 + noise(j + 9910) * 0.3)
  return `M${pt(WET_LINE[i])}L${pt(bend)}L${pt(ICE_LINE[i + (noise(j + 9920) < 0.5 ? 0 : 2)])}${noise(j + 9930) < 0.5 ? `M${pt(bend)}L${pt(lerp(bend, ICE_LINE[i - 2], 0.8))}` : ''}`
}).join('')
const FLOES = Array.from({ length: 22 }, (_, j) => {
  const p = spot(j * 3 + 9950, ice, 1.08 + noise(j + 9960) * 0.5)
  return blob(p, (1.4 + far(p[1]) * 7) * (0.5 + noise(j + 9970)), (0.5 + far(p[1]) * 2.4) * (0.6 + noise(j + 9980) * 0.6), 9990 + j * 13, 0.7, 20)
}).join('')

const DRY_TONE = ['#CEC7B2', '#D3CBB3', '#C8BCA2', SNOW]
const WET_TONE = ['#98917E', '#9A9480', '#8E8470', '#A2A9B0']
const SAND = ['#C8DCC6', '#B4E0CC', '#C2CCAA', '#B4C0C4']
const LEAF = ['#C2441E', '#E08A28', '#EEC044']

export function Shore({ s, deep }: { s: Season; deep: string }) {
  const def = useDef()
  const winter = s === 3
  return (
    <g>
      <defs>
        <filter id={def.id('fl-shore-soft')} x="-0.1" y="-0.1" width="1.2" height="1.2">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      {/* O raso: o fundo de cascalho claro visto através da água, que some macio onde o lago afunda. */}
      <g filter={def.url('fl-shore-soft')}>
        <path d={SHOAL} fill={SAND[s]} opacity={0.42} />
        <path d={SHOAL_MID} fill={SAND[s]} opacity={0.4} />
        <path d={SHOAL_IN} fill={SAND[s]} opacity={0.5} />
        <path d={SHADES} fill={shade(deep, 0.55)} opacity={SHADE[s]} />
      </g>
      <path d={bed(false, false)} fill={shade(deep, 0.7)} opacity={0.22} />
      <path d={bed(true, false)} fill={shade(deep, 0.6)} opacity={0.42} />
      <path d={bed(false, true)} fill="#E4EAD8" opacity={0.12} />
      <path d={bed(true, true)} fill="#E4EAD8" opacity={0.3} />
      {winter && (
        <g>
          <path d={FLOES} fill="#E6EEF2" opacity={0.6} />
          <path d={line(out((k, i) => ice(k, i) + 1 + k * 3))} stroke={shade(deep, 0.7)} strokeWidth={1} fill="none" opacity={0.25} />
          <path d={ICE} fill="#DCE8EE" opacity={0.6} />
          <path d={FROST} fill="#F6FAFC" opacity={0.7} />
          <path d={CRACKS} stroke="#8FA6B4" strokeWidth={0.6} fill="none" strokeLinejoin="round" opacity={0.7} />
          <path d={line(ICE_LINE)} stroke="#FFFFFF" strokeWidth={0.9} fill="none" opacity={0.85} />
        </g>
      )}
      <path d={WET} fill={WET_TONE[s]} />
      <path d={DRY} fill={DRY_TONE[s]} />
      <path d={PEBBLES[0]} fill={winter ? '#C4CCD4' : '#ECE6D6'} opacity={0.8} />
      <path d={PEBBLES[1]} fill={winter ? '#7E858C' : '#857E6C'} opacity={0.6} />
      <path d={boulders(2)} stroke={shade(deep, 0.6)} strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.5} />
      <path d={boulders(0)} fill={winter ? '#8C929A' : '#8E8A7E'} />
      <path d={boulders(1)} fill={winter ? SNOW : '#CAC6B8'} />
      {!winter && <path d={FOAM} stroke="#FFFFFF" strokeWidth={1.1} fill="none" strokeLinecap="round" opacity={0.75} />}
      {s === 2 && LEAVES.map((d, tone) => <path key={tone} d={d} fill={LEAF[tone]} opacity={0.9} />)}
    </g>
  )
}

// As ondinhas que chegam à orla, para a camada animada: duas fileiras que acendem e apagam fora de passo.
export function Laps() {
  return (
    <g fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.6}>
      {LAPS.map((d, i) => <path key={i} className="fl-lake-glint" style={{ animationDuration: `${3.2 + i * 1.3}s`, animationDelay: `${-i * 1.7}s` }} d={d} />)}
    </g>
  )
}
