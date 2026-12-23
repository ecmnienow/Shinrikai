import { add, angleOf, dist, noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { Fangs } from './Fangs'
import { FLIP, HIPS, ROOTS } from './gait'
import { Crack, Drip, Rill } from './Injury'
import { litSide, piece } from './limb'
import { BLOOD, CRUST, INK, inkOf, line, setae, smooth, WALL, YELLOW } from './look'
import { Part } from './Part'

/*
 * Cefalotórax. O escudo é achatado e coberto de pelo prateado: a fóvea no meio, os sulcos que irradiam dela para cada
 * pata e a região cefálica, erguida, de onde o tronco de mulher sobe. A saia cobre o alto; à mostra ficam a margem do
 * escudo, as coxas encaixadas embaixo dela, o esterno e, na frente, a boca.
 */
const SHIELD: Pt[] = [
  [317.6, 246], [321, 237], [331, 230], [343, 226.6], [353, 227.6], [364, 224.4], [382, 224], [399, 227.4], [411, 234], [416, 242.6],
  [412.4, 250], [402, 254.6], [388, 257], [373, 258.4], [357, 258.2], [342, 257], [329, 254.6], [320, 251],
]
const SHIELD_PATH = smooth(SHIELD, true)
const FOVEA: Pt = [377, 238]
// Pontos da margem onde cada sulco termina, entre uma coxa e outra.
const FURROWS: Pt[] = [[331, 254.4], [347, 256.8], [364, 257.6], [382, 257], [398, 254.6], [411, 248.6]]
const furrow = (end: Pt, k: number) => {
  const [a, b] = [0.24, 0.94].map((t): Pt => [FOVEA[0] + (end[0] - FOVEA[0]) * t, FOVEA[1] + (end[1] - FOVEA[1]) * t])
  const side = polar(1.3, angleOf(a, b) + 90)
  const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.4 + noise(k) * 1.6]
  return `M${pt(a)}Q${pt(add(mid, side))} ${pt(b)}Q${pt(add(mid, [-side[0], -side[1]]))} ${pt(a)}Z`
}
// Pelo deitado da fóvea para a margem, em cinco voltas, e a franja que passa dela.
const PELT = [0.5, 0.62, 0.72, 0.82, 0.92].map((t, r) => setae(44 + r * 10, 9800 + r * 90, (u) => {
  const p = SHIELD[Math.min(17, 9 + Math.floor(u * 9))]
  const q = SHIELD[Math.min(17, 10 + Math.floor(u * 9))]
  const f = (u * 9) % 1
  return [FOVEA[0] + (p[0] + (q[0] - p[0]) * f - FOVEA[0]) * t, FOVEA[1] + (p[1] + (q[1] - p[1]) * f - FOVEA[1]) * t]
}, (u) => 24 + u * 132, 2, 4)).join('')
const HEM_HAIR = setae(130, 9950, (u) => [322 + u * 90, 251.4 + Math.sin(u * Math.PI) * 6.4], (u) => 126 - u * 76, 1.2, 2.8)

// Face de baixo: o esterno em coração, com a faixa clara, e as peças da boca na frente dele.
const UNDERSIDE = 'M330 251C333 259 342 266 354 268.6C366 270.6 380 270 390 266.4C399 263 405 257 407 249Z'
const STERNUM = 'M350 258C352 264 358 268.4 367 269.4C376 268.6 382 264.4 384 258C376 255.4 358 255.4 350 258Z'
const STRIPE = 'M365.4 257.4C364.6 260 365.6 262 365 264.4C365.4 266.6 366.4 268 367.2 268.8C368.2 267.6 369.4 266 369.2 263.8C368.6 261.8 369.8 259.8 369 257.4Z'
const LABIUM = 'M340 257C339 260.6 340.6 264 344 265.2C347 265 348.8 262.4 348.4 258.6C346 256.6 342 256 340 257Z'
const COXAE = HIPS.map((hip, k) => {
  const deg = FLIP[k] * angleOf(hip, ROOTS[k])
  return { deg, art: piece('coxa', dist(hip, ROOTS[k]), 1, litSide(FLIP[k], deg), 9100 + k * 40, { rings: [[0.5, 0.74]], spines: [[0.3, 1, 3, 48], [0.62, -1, 3.2, 46]], hairs: 20, hair: [1, 2.4] }) }
})

/** Pedicelo: a cintura que prende o abdome, um tubo curto de placas com a pele clara entre elas. */
const PEDICEL = 'M398 240C405 238.4 411 235.4 418 230L428 243.6C420 248.4 412 253 403.6 256Z'
const Pedicel = () => {
  const def = useDef()
  return (
    <g>
      <path d={PEDICEL} fill={INK[0].membrane} />
      <path d={PEDICEL} fill={def.url('joro-pedicel')} />
      <path d="M404 239.6C409.6 244 411.4 249 410.6 254L414 252.4C415.4 247 413.4 241.4 408.4 237.6Z" fill={INK[0].base} />
      <path d="M413 235C418.6 239.4 420.4 244.4 419.6 249.2L422.6 247.4C424 242.2 422 236.4 416.8 232Z" fill={INK[0].base} />
      <path d="M408.4 237.6C413.4 241.4 415.4 247 414 252.4M416.8 232C422 236.4 424 242.2 422.6 247.4" fill="none" stroke={INK[0].rim} strokeWidth={0.4} opacity={0.6} />
      <path d="M402.4 241C406.6 245 408 250 407.2 255M411.6 236.4C416.4 240.6 418.2 245.6 417.4 250.4" fill="none" stroke="#2A2010" strokeWidth={0.5} opacity={0.7} />
      <path d="M405 255.4C411 253 418 249.4 425 245" fill="none" stroke="#C9A24A" strokeWidth={0.6} opacity={0.4} />
    </g>
  )
}

/**
 * Dano do cefalotórax: riscos de garra no escudo e nas coxas (faixa 1), a rachadura que segue um sulco até a margem (2) e o
 * esterno afundado entre as coxas, pingando no chão (3).
 */
const SCRATCHES: Pt[][] = [
  [[336.6, 250.4], [339, 252.8], [342.8, 256.6]], [[340, 250.2], [343.4, 253.4], [345.8, 256.4]], [[343.6, 250.4], [345.4, 252.4], [347.2, 255.2]],
  [[379.4, 258.4], [377.4, 261.4], [373.8, 264.8]], [[382, 259.2], [380, 261.6], [377, 265.4]], [[355.6, 252.6], [357, 255.2], [357.6, 258.6]],
]
const CRACK: Pt[] = [[404, 238], [402, 243.4], [403, 246.4], [399.6, 249.6], [400, 252.8], [396.6, 255.6], [395.6, 259.6]]
const TWIGS: Pt[][] = [[[402.6, 245.6], [406.4, 247.6], [407.4, 250.2], [411, 251.4]], [[399.8, 250.6], [395, 250.2], [392.4, 252.2], [388.6, 251.8]], [[398.4, 254.4], [402, 255.4], [403.6, 257.6]]]
const CAVE = smooth([[359.8, 264.2], [362.6, 262.4], [366, 263.2], [369.4, 262], [373.4, 263.4], [375, 265.6], [372.6, 268], [369, 268.4], [366, 269.4], [362.2, 268.2], [360.4, 266.6]], true)
const RILLS: [Pt, number][] = [[[396, 257.6], 10], [[363.4, 267.4], 6], [[367.6, 268.4], 11], [[371.6, 267.2], 4.6]]
const Runs = ({ list }: { list: [Pt, number][] }) => <>{list.map(([p, len]) => <g key={p[0]} transform={`translate(${pt(p)})`}><Rill len={len} w={0.95} seed={p[0]} /></g>)}</>
const CHITIN_WALL = '#7C88A2'
const CarapaceWounds = ({ s }: { s: number }) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    {s > 0 && SCRATCHES.map((pts, k) => (
      <g key={k}>
        <Crack pts={pts} w={0.75} wall={CHITIN_WALL} />
        <path d={line(pts.slice(0, 2))} fill="none" stroke={BLOOD.base} strokeWidth={0.28} />
      </g>
    ))}
    {s > 1 && (
      <g>
        <Crack pts={CRACK} w={1.4} wall={CHITIN_WALL} />
        {TWIGS.map((pts) => <Crack key={pts[1][0]} pts={pts} w={0.7} wall={CHITIN_WALL} />)}
        <path d={line(CRACK.slice(1, 6).map((p) => add(p, [-0.1, 0.1])))} fill="none" stroke={BLOOD.base} strokeWidth={0.5} />
        <Runs list={RILLS.slice(0, 1)} />
      </g>
    )}
    {s > 2 && (
      <g>
        <Crack pts={[[361, 264.6], [356.4, 263], [353.6, 264.4], [350, 263]]} w={0.8} />
        <Crack pts={[[374, 265], [379, 266.6], [382.4, 265.4], [386, 266.4]]} w={0.8} />
        <path d={CAVE} fill={WALL} />
        <path d={CAVE} fill={CRUST} transform="translate(367.8 265.4) scale(0.88) translate(-367.3 -266)" />
        <path d="M362 265.4C365 264.2 370 264.4 373 265.2L371.6 267L366.4 268L363 267.2Z" fill="#9A8E70" opacity={0.75} />
        <path d="M363.4 266.6L366 264.8M366.6 267.2L369 264.8M369.6 266.8L371.6 265" fill="none" stroke={BLOOD.deep} strokeWidth={0.4} />
        <Runs list={RILLS.slice(1)} />
        <g transform="translate(367.6 279.6)"><Drip w={0.9} fall={s < 4 ? 20 : 0} dur={3.7} /></g>
      </g>
    )}
  </g>
)

/** Cefalotórax de onde saem as patas e o tronco de mulher, com o pedicelo, as coxas e a boca. */
export function Carapace({ s }: { s: number }) {
  const def = useDef()
  const ink = inkOf(s, false)
  return (
    <g className="joro-ceph">
      <defs>
        <linearGradient id={def.id('joro-shield')} x1=".62" y1="0" x2=".42" y2="1">
          <stop offset="0" stopColor={s === 4 ? '#A89B8E' : '#C2CCDF'} />
          <stop offset=".45" stopColor={s === 4 ? '#6B625D' : '#6F7B96'} />
          <stop offset=".75" stopColor={s === 4 ? '#3A3639' : '#39425A'} />
          <stop offset="1" stopColor="#181D2B" />
        </linearGradient>
        <linearGradient id={def.id('joro-pedicel')} x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#1A1420" stopOpacity={0.35} />
          <stop offset="1" stopColor="#0A0810" stopOpacity={0.88} />
        </linearGradient>
        <linearGradient id={def.id('joro-under')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04050A" />
          <stop offset=".7" stopColor="#12141E" />
          <stop offset="1" stopColor="#3A3222" />
        </linearGradient>
      </defs>
      <Pedicel />
      <path d={UNDERSIDE} fill={def.url('joro-under')} />
      <path d={STERNUM} fill="#1C1A20" />
      <path d={STRIPE} fill={YELLOW[s]} opacity={0.32} />
      <path d="M352 261C355 265.6 360 268 366 268.6M382.6 260.6C380 265 375 267.8 368.6 268.6" fill="none" stroke="#8A7440" strokeWidth={0.45} opacity={0.6} />
      <path d={LABIUM} fill="#1A1016" stroke="#5E4A3A" strokeWidth={0.35} />
      <path d={SHIELD_PATH} fill={def.url('joro-shield')} />
      <path d="M343 226.6C350 236 352 246 349 257M343 226.6C338 235 335 245 337 256" fill="none" stroke="#2A3246" strokeWidth={1} opacity={0.6} />
      <path d={FURROWS.map(furrow).join('')} fill="#1A2132" opacity={0.75} />
      <ellipse cx={FOVEA[0]} cy={FOVEA[1]} rx={4} ry={1.7} fill="#0E1320" />
      <path d={PELT} fill="none" stroke="#D5DEEE" strokeWidth={0.28} opacity={s === 4 ? 0.3 : 0.5} />
      <path d={HEM_HAIR} fill="none" stroke="#B9C6DE" strokeWidth={0.27} opacity={s === 4 ? 0.3 : 0.6} />
      {[1, 2, 0, 3].map((k) => (
        <g key={k} transform={`translate(${pt(HIPS[k])}) scale(1 ${FLIP[k]}) rotate(${num(COXAE[k].deg)})`}>
          <Part art={COXAE[k].art} ink={ink} band={YELLOW[s]} far={false} />
        </g>
      ))}
      <CarapaceWounds s={s} />
      <Fangs s={s} />
    </g>
  )
}
