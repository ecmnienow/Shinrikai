import { blob, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { band, depth, dot, mix } from './draw'
import { inLake, LAKE, PALETTE, scale, SNOW_SHADE, track, TRACK_DEG, WATER, Z, type Season } from './layout'

/**
 * Chão da margem de cá: o prado que desce da vila até a orla, dos dois lados da linha. É um chão só, em perspectiva
 * (tudo é posto por q e pelo lado, como a linha), repartido em talhões como os prados de Uri: o capim ceifado, em
 * faixas claras; o capim alto por ceifar, mais fundo, com as flores em manchas; o pasto; e, no verão, o feno secando em
 * leiras. Por cima vêm as ondas do terreno (luz nas lombas, sombra nas baixadas), os caminhos e a orla com o calçadão
 * de saibro e a praia de seixos. No inverno a neve cobre os talhões e ficam o relevo em sombra azul, as ondas do vento
 * e as trilhas pisadas.
 */

// Margem de cá do lago, do porto ao pé do quadro, e o chão que ela fecha.
const SHORE = LAKE.slice(7).reverse()
const LAND = `M-10 372L520 374${SHORE.map((p) => `L${pt(p)}`).join('')}L-10 730Z`


type Kind = 'mown' | 'tall' | 'pasture' | 'hay'
type Field = { q: [number, number]; side: [number, number]; kind: Kind }
const FIELDS: Field[] = [
  // Do lado da vila, entre a estrada e a encosta de onde se olha.
  { q: [-90, 170], side: [-150, -16.5], kind: 'pasture' },
  { q: [170, 360], side: [-150, -16.5], kind: 'hay' },
  { q: [360, 560], side: [-150, -16.5], kind: 'tall' },
  { q: [560, 1000], side: [-150, -16.5], kind: 'mown' },
  // Do lado do lago, entre a linha e o calçadão.
  { q: [-90, 170], side: [7.5, 70], kind: 'tall' },
  { q: [170, 400], side: [7.5, 80], kind: 'mown' },
  { q: [400, 640], side: [7.5, 100], kind: 'tall' },
  { q: [640, 1000], side: [7.5, 120], kind: 'mown' },
  // Canto por ceifar do gramado do cais, entre a trilha e a orla.
  { q: [850, 1000], side: [52, 120], kind: 'tall' },
]
const TINT: Record<Kind, string[]> = {
  mown: ['#A8D162', '#A6C95C', '#BAB866'],
  tall: ['#7DB347', '#5C983D', '#929E4B'],
  pasture: ['#93C455', '#76AD49', '#A7AB59'],
  hay: ['#A8D162', '#C3C873', '#B3B563'],
}
const of = (kind: Kind) => FIELDS.filter((f) => f.kind === kind)
// Faixas paralelas à linha dentro de um talhão: uma a cada step metros, de largura w, a partir de off.
const stripes = ({ q, side }: Field, step: number, w: number, off = 0) =>
  Array.from({ length: Math.ceil((side[1] - side[0]) / step) }, (_, i) => band(q, [side[0] + off + i * step, Math.min(side[1], side[0] + off + i * step + w)])).join('')
// Pontos sorteados num talhão, com a mesma densidade na tela de perto e de longe; k é a escala de cada um.
const scatter = ({ q, side }: Field, n: number, seed: number) => Array.from({ length: n }, (_, i) => {
  const k = scale(q[1]) + (scale(q[0]) - scale(q[1])) * noise(seed + i * 2)
  return { p: track(Z / k - Z, side[0] + (side[1] - side[0]) * noise(seed + i * 2 + 1)), k }
}).filter(({ p }) => p[0] > -10 && !inLake(p))
type Spot = ReturnType<typeof scatter>[number]

const MOWN = [...of('mown'), ...of('hay')].map((f) => stripes(f, 5, 2.5)).join('')
const WINDROWS = of('hay').map((f) => stripes(f, 3.6, 1.1, 1)).join('')
const WINDROW_SHADE = of('hay').map((f) => stripes(f, 3.6, 0.5, 2.1)).join('')
// Capim alto: três folhas por tufo, as escuras e as claras em passes separados.
const tuft = ({ p: [x, y], k }: Spot) => `M${num(x)} ${num(y)}l${num(-k)} ${num(-3.2 * k)}M${num(x + 1.2 * k)} ${num(y)}l${num(0.5 * k)} ${num(-3.8 * k)}M${num(x + 2.3 * k)} ${num(y)}l${num(1.4 * k)} ${num(-2.7 * k)}`
const TUFTS = [0, 1].map((part) => of('tall').flatMap((f, i) => scatter(f, 230, 6000 + i * 600 + part * 300).map(tuft)).join(''))
// Touceiras que o gado deixa no pasto, mais escuras.
const TUSSOCKS = of('pasture').flatMap((f) => scatter(f, 46, 6900)).map(({ p, k }, i) => blob(p, 4.4 * k, 1.3 * k, 6950 + i, 0.4)).join('')

/*
 * Flores do capim alto, em manchas (cada uma puxada para uma cor): dentes-de-leão, cardamina e prímula na primavera;
 * margaridas, centáureas e ranúnculos no verão; os cólquicos lilases, ralos, no outono.
 */
const INKS: (string[] | null)[] = [['#F4D21E', '#F6F2FA', '#F0E27A'], ['#FFFFFF', '#C27CC4', '#F2DC3A'], ['#C9A2DE', '#E4D0EC', '#C9A2DE'], null]
const BLOOM = [1, 1, 0.4, 0]
const FLOWERS = [0, 1, 2].map((ink) => of('tall').flatMap((f, fi) => Array.from({ length: 7 }, (_, c) => c).filter((c) => (c + fi) % 3 === ink).flatMap((c) => {
  const seed = 7100 + fi * 97 + c * 31
  const k0 = scale(f.q[1]) + (scale(f.q[0]) - scale(f.q[1])) * (0.1 + noise(seed) * 0.8)
  // A parte do talhão que se vê fica nos 46 m junto da linha: o resto cai no lago ou atrás da encosta.
  const inner = f.side[0] < 0 ? f.side[1] : f.side[0]
  const side0 = inner + Math.sign(inner) * 46 * (0.06 + noise(seed + 1) * 0.9)
  return Array.from({ length: 70 }, (_, i) => {
    const spread = (j: number) => noise(seed + i * 7 + j) + noise(seed + i * 7 + j + 1) - 1
    const q = Z / k0 - Z + spread(2) * 50
    return { p: track(q, side0 + spread(4) * 8), k: scale(q) }
  })
})).filter(({ p }) => !inLake(p)).map(({ p, k }, i) => dot(p, (0.42 + noise(i + 7400) * 0.34) * k)).join(''))

/*
 * Relevo: lombas (true) e baixadas, deitadas no sentido da linha. Cada uma é uma elipse que some para a borda, clara
 * ou escura, por cima dos talhões.
 */
const RELIEF: [number, number, number, number, boolean][] = [
  [150, 520, 130, 30, true], [270, 566, 140, 24, false], [230, 640, 170, 34, true], [110, 604, 120, 22, false], [410, 654, 120, 20, false], [430, 702, 140, 22, true], [90, 470, 90, 16, false],
  [420, 430, 80, 13, true], [380, 454, 90, 11, false], [500, 482, 80, 15, true], [560, 522, 90, 15, false], [640, 562, 90, 19, true], [700, 612, 90, 17, false], [780, 652, 90, 19, true], [830, 702, 70, 13, false],
  [340, 420, 70, 8, true], [455, 446, 80, 10, false], [318, 440, 60, 7, false], [478, 420, 50, 7, true], [560, 470, 60, 9, false], [60, 560, 110, 18, false], [520, 596, 70, 12, false],
]
// Ondas da neve soprada, espalhadas por todo o chão.
const DRIFTS = FIELDS.flatMap((f, i) => scatter(f, 16, 7600 + i * 40)).map(({ p: [x, y], k }, i) => {
  const l = (18 + noise(i + 7700) * 36) * k
  return `M${num(x)} ${num(y)}q${num(l / 2)} ${num(-2.4 * k)} ${num(l)} 0`
}).join('')
// Trilha pisada na neve do gramado da orla, do cais para o pé do quadro, e os dois sulcos da pista de esqui de fundo.
const curve = (pts: Pt[]) => `M${pt(pts[0])}${pts.slice(1, -1).map((p, i) => `Q${pt(p)} ${pt(i === pts.length - 3 ? pts[i + 2] : [(p[0] + pts[i + 2][0]) / 2, (p[1] + pts[i + 2][1]) / 2])}`).join('')}`
const TRAIL = curve([[940, 30], [800, 24], [650, 31], [500, 21], [350, 27], [200, 17], [60, 23], [-90, 15]].map(([q, side]) => track(q, side)))
const LOIPE = [0, 0.7].map((d) => curve(Array.from({ length: 12 }, (_, i) => track(900 - i * 90, 44 - i * 2.2 + d + Math.sin(i * 0.9) * 4)))).join('')
// Caminho da roça, da estrada ao paiol, e a trilha de caminhada que sobe da encosta até a estrada.
const LANE = band([160, 176], [-58, -16.5])
const HIKE = 'M512 640Q478 662 470 690T452 724'
// Caminho de saibro da estação ao pontão dos barcos, por cima do gramado.
const PIER_PATH = 'M270 456Q346 454 420 428'
// Trilha batida no gramado do cais, que passa pela porteira da sebe e some no capim alto.
const FOOTPATH = 'M352 451Q420 458 467 483T540 526'

// Orla: a margem recuada de m px (na escala de perto) para dentro da terra.
const inland = (m: number) => SHORE.slice(2).map(([x, y]): Pt => [x - m * depth(y), y])
const between = (m0: number, m1: number) => `M${inland(m0).map(pt).join('L')}L${inland(m1).reverse().map(pt).join('L')}Z`

export function Lawn({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  const ground = winter ? '#EEF2F7' : PALETTE.meadow[s]
  const haze = PALETTE.haze[s]
  const inks = INKS[s]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fl-land')} x1="0" y1={WATER} x2="0" y2="720" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={mix(ground, haze, 0.55)} />
          <stop offset="0.2" stopColor={mix(ground, haze, 0.2)} />
          <stop offset="0.55" stopColor={ground} />
          <stop offset="1" stopColor={winter ? '#D3DEEE' : shade(ground, 0.86)} />
        </linearGradient>
        <radialGradient id={def.id('fl-swell')}>
          <stop offset="0" stopColor={winter ? '#FFFFFF' : PALETTE.pastureLit[s]} stopOpacity={winter ? 0.95 : 0.62} />
          <stop offset="1" stopColor={winter ? '#FFFFFF' : PALETTE.pastureLit[s]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fl-dip')}>
          <stop offset="0" stopColor={winter ? '#7C96C4' : mix(shade(ground, 0.5), '#1E4A5A', 0.3)} stopOpacity={winter ? 0.66 : 0.42} />
          <stop offset="1" stopColor={winter ? '#7C96C4' : shade(ground, 0.5)} stopOpacity="0" />
        </radialGradient>
        <clipPath id={def.id('fl-land-clip')}>
          <path d={LAND} />
        </clipPath>
      </defs>
      <path d={LAND} fill={def.url('fl-land')} />
      <g clipPath={def.url('fl-land-clip')}>
        {!winter && (
          <g>
            {/* Talhões, cada um na cor do seu capim, com a beira por ceifar mais escura. */}
            {FIELDS.map((f, i) => <path key={i} d={band(f.q, f.side)} fill={TINT[f.kind][s]} opacity={0.78} stroke={shade(ground, 0.62)} strokeWidth={0.9} strokeOpacity={0.4} />)}
            <path d={MOWN} fill={PALETTE.pastureLit[s]} opacity={0.4} />
            {s === 1 && <path d={WINDROW_SHADE} fill="#4A5A24" opacity={0.3} />}
            {s === 1 && <path d={WINDROWS} fill="#E4DA98" opacity={0.9} />}
            <path d={TUSSOCKS} fill={shade(TINT.pasture[s], 0.8)} opacity={0.6} />
            <path d={TUFTS[0]} stroke={shade(TINT.tall[s], 0.72)} strokeWidth={0.8} />
            <path d={TUFTS[1]} stroke={s === 2 ? '#D2C27A' : shade(TINT.tall[s], 1.3)} strokeWidth={0.7} opacity={0.8} />
            {/* Caminho da roça, de duas rodeiras, e a trilha de saibro. */}
            <path d={LANE} fill="#C9BC98" opacity={0.9} />
            <path d={band([166, 170], [-58, -16.5])} fill={TINT.pasture[s]} opacity={0.8} />
            <path d={HIKE} stroke="#CDBF98" strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d={HIKE} stroke={shade(ground, 0.9)} strokeWidth={1.2} fill="none" opacity={0.6} />
            <path d={PIER_PATH} stroke="#A99D7C" strokeWidth={4.6} fill="none" opacity={0.6} />
            <path d={PIER_PATH} stroke="#D9CEAC" strokeWidth={3.4} fill="none" />
            <path d={FOOTPATH} stroke="#B9AD86" strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.85} />
          </g>
        )}

        {RELIEF.map(([cx, cy, rx, ry, up], i) => <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${num(TRACK_DEG)} ${cx} ${cy})`} fill={def.url(up ? 'fl-swell' : 'fl-dip')} />)}

        {inks && FLOWERS.map((d, i) => <path key={i} d={d} fill={inks[i]} opacity={BLOOM[s]} />)}

        {winter && (
          <g fill="none">
            {/* A neve acumulada na beira dos talhões: um degrau de sombra azul. */}
            <path d={FIELDS.map((f) => band(f.q, f.side)).join('')} stroke="#8FA6CC" strokeWidth={2.4} opacity={0.4} strokeLinejoin="round" />
            <path d={DRIFTS} stroke={SNOW_SHADE} strokeWidth={1.1} opacity={0.7} />
            <path d={DRIFTS} stroke="#FFFFFF" strokeWidth={0.8} transform="translate(0 -1.3)" />
            <path d={LANE} fill="#DCE4EE" />
            <path d={TRAIL} stroke="#B7C6DC" strokeWidth={2.6} strokeLinecap="round" />
            <path d={TRAIL} stroke="#8FA3C4" strokeWidth={0.7} transform="translate(-0.9 -0.6)" />
            <path d={LOIPE} stroke="#A9BAD4" strokeWidth={0.7} />
            <path d={HIKE + PIER_PATH + FOOTPATH} stroke="#C6D2E2" strokeWidth={4.4} strokeLinecap="round" />
            <path d={HIKE + PIER_PATH} stroke="#8FA3C4" strokeWidth={0.6} transform="translate(-1.6 -0.8)" />
          </g>
        )}
      </g>

      {/* Orla: a água rasa e clara, a linha molhada, a praia de seixos e o calçadão de saibro com as duas beiras. */}
      <path d={`M${inland(-3).map(pt).join('L')}`} stroke={PALETTE.lakeLight[s]} strokeWidth={4} fill="none" opacity={0.55} strokeLinejoin="round" />
      <path d={between(0, 5.5)} fill={winter ? '#E6ECF3' : '#D8D0BA'} />
      <path d={`M${inland(0).map(pt).join('L')}`} stroke={winter ? '#F4F8FC' : '#8E866F'} strokeWidth={winter ? 1.6 : 1} fill="none" strokeLinejoin="round" />
      <path d={`M${inland(-1.2).map(pt).join('L')}`} stroke="#22525C" strokeWidth={0.8} fill="none" opacity={0.4} />
      <path d={between(5.5, 19)} fill={winter ? '#D5DDE9' : '#D9CEAC'} />
      <path d={between(5.5, 9)} fill="#FFFFFF" opacity={winter ? 0.4 : 0.22} />
      <path d={`M${inland(19).map(pt).join('L')}M${inland(5.5).map(pt).join('L')}`} stroke={winter ? '#A9B8CE' : '#A89C7C'} strokeWidth={0.7} fill="none" />
      {/* Seixos claros e escuros na praia. */}
      {!winter && <path d={inland(2.6).flatMap(([x, y], i, list) => i ? Array.from({ length: 9 }, (_, j): Pt => [list[i - 1][0] + ((x - list[i - 1][0]) * j) / 9 + (noise(i * 9 + j) - 0.5) * 3, list[i - 1][1] + ((y - list[i - 1][1]) * j) / 9]) : []).map((p, i) => blob(p, 1.1 * depth(p[1]), 0.6 * depth(p[1]), 7800 + i, 0.3)).join('')} fill="#A89F8A" opacity={0.8} />}
    </g>
  )
}
