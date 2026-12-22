import { blob, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { band, depth, LOT, mix, poly, shore, SHORE } from './draw'
import { PALETTE, SNOW_SHADE, track, TRACK_DEG, WATER, type Season } from './layout'

/**
 * Chão da margem de cá, em perspectiva (tudo é posto por q e pelo lado, como a linha). Do lado da vila, os talhões de
 * prado, cada um no seu verde, um ceifado em faixas e outro por ceifar; do lado do lago, o parque da orla: o gramado
 * fundo, ceifado em faixas largas, o largo de asfalto do porto, a trilha de saibro e, na beira d'água, o calçadão sobre
 * o enrocamento. Por cima de tudo, as sombras das nuvens e as lombas do terreno. No inverno a neve cobre os talhões e
 * ficam o relevo em sombra azul, as ondas do vento e o asfalto limpo.
 */

const LAND = `M-10 372L520 374${SHORE.map((p) => `L${pt(p)}`).join('')}L-10 730Z`
const inland = (m: number) => SHORE.slice(3).map(([, y]) => shore(y, m))
const between = (m0: number, m1: number) => poly([...inland(m0), ...inland(m1).reverse()])

const GRASS = ['#6AA044', '#4C8638', '#5E8A36']
type Field = { q: [number, number]; side: [number, number]; tone: number; mown?: boolean }
const FIELDS: Field[] = [
  // Do lado da vila, entre a estrada e a encosta de onde se olha.
  { q: [-90, 170], side: [-150, -16.5], tone: 1.05 },
  { q: [170, 360], side: [-150, -16.5], tone: 0.9, mown: true },
  { q: [360, 620], side: [-150, -16.5], tone: 0.76 },
  { q: [620, 1000], side: [-150, -16.5], tone: 0.94, mown: true },
  // Parque da orla, entre a linha e o calçadão.
  { q: [-90, 1000], side: [7.5, 140], tone: 0.92, mown: true },
]
// Faixas da ceifa, paralelas à linha: uma sim, uma não.
const MOWN = FIELDS.filter((f) => f.mown).map(({ q, side }) =>
  Array.from({ length: Math.ceil((side[1] - side[0]) / 9) }, (_, i) => band(q, [side[0] + i * 9, Math.min(side[1], side[0] + i * 9 + 4.5)])).join('')).join('')

// Largo do porto e a rua que sobe dele ao cais dos hotéis.
const LOT_D = band(LOT.q, LOT.side) + band([LOT.q[1] - 1, 1012], [20, 40])
// Trilha de saibro do parque, do largo ao pé do quadro, em curvas largas entre os maciços.
const WALK = Array.from({ length: 28 }, (_, i) => 720 - i * 30)
const walk = (d: number) => WALK.map((q) => track(q, 31 - (720 - q) * 0.02 + Math.sin(q / 120) * 5 + d))
const WALK_D = poly([...walk(-1.1), ...walk(1.1).reverse()])
// Caminho da roça, da estrada ao paiol, e a trilha de caminhada que sobe da encosta até a estrada.
const LANE = band([160, 176], [-58, -16.5])
const HIKE = 'M512 640Q478 662 470 690T452 724'

/*
 * Sombras de nuvem e baixadas (false) e lombas ao sol (true), deitadas no sentido da linha: elipses que somem para a
 * borda, por cima dos talhões.
 */
const RELIEF: [number, number, number, number, boolean][] = [
  [330, 500, 210, 46, false], [640, 640, 170, 40, false], [120, 600, 170, 40, false], [250, 440, 130, 20, false], [760, 700, 120, 26, false],
  [470, 560, 150, 26, true], [230, 660, 170, 30, true], [560, 470, 110, 16, true], [90, 500, 110, 20, true], [700, 590, 80, 15, true],
]
// Ondas da neve soprada, ralas, em todo o chão.
const DRIFTS = Array.from({ length: 46 }, (_, i) => {
  const [x, y] = track(-60 + noise(i + 7600) * 960, -120 + noise(i + 7601) * 180)
  const l = (20 + noise(i + 7700) * 40) * depth(y)
  return `M${num(x)} ${num(y)}q${num(l / 2)} ${num(-2.4 * depth(y))} ${num(l)} 0`
}).join('')
// Pedras do enrocamento, na beira d'água.
const ROCKS = Array.from({ length: 150 }, (_, i) => {
  const [x, y] = shore(424 + (i / 150) * 300 + noise(i + 7800) * 2, -0.2 + noise(i + 7801) * 1.1)
  return { p: [x, y] as Pt, r: (1.6 + noise(i + 7802) * 1.6) * depth(y), i }
})
const rocks = (pick: number, dx: number, k: number) => ROCKS.filter(({ i }) => i % 2 === pick).map(({ p, r, i }) => blob([p[0] + dx * r, p[1] + dx * r], r * k, r * k * 0.62, 7820 + i, 0.3)).join('')

export function Lawn({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  const ground = winter ? '#EEF2F7' : GRASS[s]
  const asphalt = winter ? '#6E747E' : '#666A70'
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fl-land')} x1="0" y1={WATER} x2="0" y2="720" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={mix(ground, PALETTE.far[s], 0.3)} />
          <stop offset="0.25" stopColor={mix(ground, PALETTE.far[s], 0.08)} />
          <stop offset="1" stopColor={winter ? '#C6D4E8' : shade(ground, 0.84)} />
        </linearGradient>
        <radialGradient id={def.id('fl-swell')}>
          <stop offset="0" stopColor={winter ? '#FFFFFF' : PALETTE.pastureLit[s]} stopOpacity={winter ? 0.95 : 0.4} />
          <stop offset="1" stopColor={winter ? '#FFFFFF' : PALETTE.pastureLit[s]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fl-dip')}>
          <stop offset="0" stopColor={winter ? '#7C96C4' : '#12342C'} stopOpacity={winter ? 0.6 : 0.5} />
          <stop offset="0.6" stopColor={winter ? '#7C96C4' : '#12342C'} stopOpacity="0.3" />
          <stop offset="1" stopColor={winter ? '#7C96C4' : '#12342C'} stopOpacity="0" />
        </radialGradient>
        <clipPath id={def.id('fl-land-clip')}>
          <path d={LAND} />
        </clipPath>
      </defs>
      <path d={LAND} fill={def.url('fl-land')} />
      <g clipPath={def.url('fl-land-clip')}>
        {FIELDS.map((f, i) => <path key={i} d={band(f.q, f.side)} fill={winter ? mix(ground, '#A9BEDD', 1.06 - f.tone) : shade(ground, f.tone)} opacity={0.8} />)}
        {!winter && <path d={MOWN} fill={PALETTE.pastureLit[s]} opacity={0.2} />}
        {winter && <path d={FIELDS.map((f) => band(f.q, f.side)).join('')} stroke="#8FA6CC" strokeWidth={2.4} opacity={0.35} fill="none" strokeLinejoin="round" />}

        {RELIEF.map(([cx, cy, rx, ry, up], i) => <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${num(TRACK_DEG)} ${cx} ${cy})`} fill={def.url(up ? 'fl-swell' : 'fl-dip')} />)}

        {winter && <path d={DRIFTS} stroke={SNOW_SHADE} strokeWidth={1.1} opacity={0.7} fill="none" />}
        {winter && <path d={DRIFTS} stroke="#FFFFFF" strokeWidth={0.8} transform="translate(0 -1.3)" fill="none" />}

        {/* Caminhos: o da roça, a trilha da encosta e a do parque, com a beira de capim pisado. */}
        <path d={LANE} fill={winter ? '#DCE4EE' : '#B8AC8A'} />
        <path d={HIKE} stroke={winter ? '#C6D2E2' : '#B8AC8A'} strokeWidth={4.4} fill="none" strokeLinecap="round" />
        <path d={WALK_D} fill={winter ? '#C9D5E6' : '#CFC4A6'} stroke={winter ? '#9DB0CC' : shade(ground, 0.62)} strokeWidth={0.8} />

        {/* Largo do porto: o asfalto e a guia clara. */}
        <path d={LOT_D} stroke={winter ? '#F4F8FC' : '#B9B4A6'} strokeWidth={1.4} strokeLinejoin="round" />
        <path d={LOT_D} fill={asphalt} />
      </g>

      {/* Orla: a água rasa, o enrocamento na sombra, o muro de capa clara e o calçadão de saibro com a guia do gramado. */}
      <path d={`M${inland(-1.4).map(pt).join('L')}`} stroke={PALETTE.lakeLight[s]} strokeWidth={3} fill="none" opacity={0.45} strokeLinejoin="round" />
      <path d={between(-0.5, 8.4)} fill={winter ? '#DCE4EE' : shade(ground, 0.7)} />
      <path d={between(1.2, 7.4)} fill={winter ? '#E3E9F1' : '#CFC6AE'} />
      <path d={between(1.2, 3)} fill="#FFFFFF" opacity={winter ? 0.5 : 0.24} />
      <path d={`M${inland(-0.6).map(pt).join('L')}`} stroke="#123A44" strokeWidth={1.6} fill="none" opacity={0.5} strokeLinejoin="round" />
      <path d={rocks(0, 0.3, 1.1) + rocks(1, 0.3, 1.1)} fill="#2E3A3E" opacity={0.7} />
      <path d={rocks(0, 0, 1)} fill={winter ? '#C4CEDC' : '#8C8A80'} />
      <path d={rocks(1, 0, 1)} fill={winter ? '#F4F8FC' : '#B4B0A2'} />
      <path d={`M${inland(1.2).map(pt).join('L')}`} stroke={winter ? '#FFFFFF' : '#E8E2D0'} strokeWidth={1.3} fill="none" strokeLinejoin="round" />
      <path d={`M${inland(7.4).map(pt).join('L')}`} stroke={winter ? '#A9B8CE' : '#8C8468'} strokeWidth={0.7} fill="none" strokeLinejoin="round" />
    </g>
  )
}
