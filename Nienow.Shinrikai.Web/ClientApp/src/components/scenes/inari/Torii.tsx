import { noise, num, pt, samples, useDef, type Pt } from '../../battle/art'
import { crack, line, poly } from '../graveyard/layout'
import { DAWN, VERMILION } from './layout'
import { MOONLIT, mix, RISING, STONE } from './ShrineShapes'
import { H, onGate, way } from './ToriiPath'
import { Shimenawa } from './ToriiRope'

/*
 * Senbon torii: nove portais que sobem o morro em curva, cada vez menores e mais azulados. Todos usam o mesmo desenho,
 * de 62 de altura e com o pé em (0, 0), encolhido e enviesado pela direção do caminho naquele ponto.
 */

// Viga entre x0 e x1, com as pontas erguidas (rise a 30 do meio) e cortadas em bisel; jag é o lado partido.
const arch = (x: number, y: number, rise: number) => y - rise * (x / 30) ** 2
const beam = (x0: number, x1: number, top: number, bottom: number, rise: number, jag = false) => {
  const xs = samples(12).map((u) => x0 + (x1 - x0) * u)
  const torn = jag ? samples(6).slice(1, 6).map((u, i): Pt => [x0 + (i % 2 ? 2.6 : -2.2) * (1 - u * 0.3), bottom + (top - bottom) * u]) : []
  return poly([...xs.map((x): Pt => [x, arch(x, top, rise)]), ...xs.reverse().map((x): Pt => [x * 0.955, arch(x, bottom, rise)]), ...torn])
}
const KASAGI = [-56.8, -52.8, 5.6] as const
const SHIMAKI = [-53, -48.4, 4] as const
const NUKI = beam(-23.6, 23.6, -43.6, -39, 0)
const BREAK = -7
// A madeira clara que aparece na quebra, em lascas; o outro lado dela está no pedaço caído.
const SPLINTERS = `M${BREAK + 3} -56.6L${BREAK - 1.6} -57.4L${BREAK + 1} -55.6L${BREAK - 3.4} -54.6L${BREAK + 0.6} -53.2L${BREAK - 2.2} -51.4L${BREAK + 1} -50.6L${BREAK - 1} -48.6L${BREAK + 3} -48.8L${BREAK + 1.8} -52.4Z`

const POSTS = ['M-19.3 0Q-16.4 1.3 -13.5 0L-12.1 -50H-17.7Z', 'M13.5 0Q16.4 1.3 19.3 0L17.7 -50H12.1Z']
const NEMAKI = 'M-19.7 0.2Q-16.4 1.7 -13.1 0.2L-13.2 -7.4Q-16.4 -6 -19.6 -7.4ZM13.1 0.2Q16.4 1.7 19.7 0.2L19.6 -7.4Q16.4 -6 13.2 -7.4Z'
const FOOTING = 'M-22 2.4C-22.4 -0.4 -20 -1.8 -16.4 -1.8S-10.6 -0.4 -10.8 2.4Q-16.4 4.4 -22 2.4ZM10.8 2.4C10.4 -0.4 13 -1.8 16.4 -1.8S22.2 -0.4 22 2.4Q16.4 4.4 10.8 2.4Z'
const FOOTING_TOP = 'M-21.4 0.2C-20.6 -1.4 -18.6 -1.8 -16.4 -1.8S-11.8 -1.4 -11.2 0.2Q-16.4 -1 -21.4 0.2ZM11.2 0.2C12 -1.4 14.2 -1.8 16.4 -1.8S20.8 -1.4 21.4 0.2Q16.4 -1 11.2 0.2Z'
const MOSS = 'M-22 2.4C-22.2 0.6 -21 0.2 -20 0.8C-18.8 -0.2 -17.8 1.6 -16.4 1.2C-15 2.6 -14 1.4 -13 2.8Q-17 4 -22 2.4ZM10.8 2.4C11.4 0.6 12.6 1.8 13.4 1C14.6 2.2 15.8 1.4 16.6 2.6C17.6 2 18.4 3 19 3Q14 4 10.8 2.4Z'
// Cunhas que travam o nuki nos dois lados de cada pilar.
const WEDGES = [-19.8, -11.2, 11.2, 19.8].map((x) => `M${x - 1.2} -44.6h2.4l-0.5 2.6h-1.4Z`).join('')
// Sombras: a do kasagi e a do nuki caem no pilar logo abaixo, em bisel, para a esquerda.
const CAST = 'M-17.7 -49.4H-12.1L-12.2 -46.2L-17.6 -44.6ZM12.1 -49.4H17.7L17.6 -46.2L12.2 -44.6ZM-17.5 -39H-12.4L-12.5 -36.6L-17.4 -34.4ZM12.4 -39H17.5L17.4 -36.6L12.5 -34.4Z'
// A sombra do portal da frente, atravessada nos pilares do seguinte.
const NEIGHBOUR = 'M-18.2 -34L-12.7 -29.4L-12.9 -21L-18.6 -25.6ZM12.7 -30L18.1 -25.4L18.5 -17L13 -21.6Z'
const MOON_EDGE = 'M-13.9 -7.6L-12.5 -48.6L-13.3 -48.6L-15 -7.2ZM18.9 -7.6L17.3 -48.6L16.5 -48.6L17.8 -7.2Z'
const DAWN_EDGE = 'M-19 -7.6L-17.4 -48.6L-16.2 -48.6L-17.4 -7.2ZM13.8 -7.6L12.4 -48.6L13.6 -48.6L15.2 -7.2Z'
// Luz das lanternas do chão, que sobe por dentro dos pilares.
const FOOTLIGHT = 'M-14.6 -7L-13.6 -34L-12.6 -34L-13.3 -7ZM14.6 -7L13.6 -34L12.6 -34L13.3 -7Z'
// Tinta lascada: tiras no veio da madeira, em pé nos pilares e deitadas nas vigas, mais junto do pé e das emendas.
const PEELS = [[-17.6, -11, 0.6, 3.6], [-17.6, -20, 0.5, 3.4], [17.9, -11, 0.5, 3.4], [13.9, -10, 0.5, 3], [17.4, -36, 0.4, 3], [-13.5, -30, 0.4, 4], [7, -40.6, 3.4, 0.4], [-8, -42.8, 4, 0.35], [21, -40.4, 1.6, 0.4], [10, -50.6, 3, 0.4]]
  .map(([x, y, w, h], i) => poly(samples(10).slice(1).map((u, j): Pt => [x + Math.cos(u * 6.28) * w * (0.4 + noise(i * 9 + j)), y + Math.sin(u * 6.28) * h * (0.5 + noise(i * 7 + j + 40) * 0.8)]))).join('')
const CRACKS = [[-13.8, -38, 86], [18.2, -46, 95], [-17.8, -16, 82], [14, -18, 98]].map(([x, y, deg], i) => crack([x, y], deg, 9, i * 13 + 5)).join('')

// Doadores: de um lado o voto, do outro o nome e a data, de cima para baixo como no pilar de verdade.
const DONORS: [number, string][] = [[-15.6, '奉納文久二年九月'], [15.8, '願主稲荷講中敬白']]
const Donors = ({ fill }: { fill: string }) => (
  <g fontSize="3.2" fontFamily="serif" textAnchor="middle" fill={fill} opacity={0.8}>
    {DONORS.map(([x, words]) => <text key={x}>{[...words].map((c, i) => <tspan key={i} x={num(x - Math.sign(x) * i * -0.1)} y={num(-33 + i * 3.3)}>{c}</tspan>)}</text>)}
  </g>
)

// Gakuzuka: o suporte curto entre as vigas, com a placa de moldura dourada e o nome do santuário.
const Plaque = () => (
  <g>
    <path d="M-5.6 -52.4L5.6 -52.4L4.8 -37.6H-4.8Z" fill="#0A0A12" opacity={0.6} transform="translate(-1.2 1)" />
    <path d="M-5.6 -52.4H5.6L4.8 -38.4H-4.8Z" fill="#8A6A2C" />
    <path d="M-5.6 -52.4H5.6L5.2 -51.4H-4.6L-4 -38.4H-4.8Z" fill="#E2C67C" />
    <path d="M-4.2 -51H4.2L3.7 -39.6H-3.7Z" fill="#14121C" />
    <g fontSize="5" fontFamily="serif" fontWeight="700" textAnchor="middle" fill="#E8CE86">
      <text y="-46.2">稲</text>
      <text y="-40.8">荷</text>
    </g>
  </g>
)

const HAZE = '#1B2746'

export const TORII_DEFS = (def: ReturnType<typeof useDef>) => samples(8).map((t, k) => (
  <linearGradient key={k} id={def.id(`inari-torii-${k}`)}>
    {[['0', '#35101A'], ['.3', '#742020'], ['.66', '#A8382A'], ['.86', '#C9583F'], ['1', '#7A2A2A']].map(([o, c]) => <stop key={o} offset={o} stopColor={mix(c, HAZE, t * 0.6)} />)}
  </linearGradient>
))

/** Um portal. broken: o portal grande sem a ponta esquerda do kasagi, que está caída na frente dele. */
export function Gate({ k, s, warm }: { k: number; s: number; warm: number }) {
  const def = useDef()
  const t = k / 8
  const { x, y, h, slope } = way(t)
  const size = h / H
  const broken = k === 0 && s >= 3
  const tone = (c: string) => mix(c, HAZE, t * 0.6)
  const from = (x0: number) => (broken ? BREAK : x0)
  return (
    <g transform={`matrix(${(size * (1 - slope)).toFixed(3)} ${(-size * slope).toFixed(3)} 0 ${size.toFixed(3)} ${num(x)} ${num(y)})`}>
      <path d={FOOTING} fill={tone(STONE.dark)} />
      <path d={FOOTING_TOP} fill={tone(STONE.lit)} opacity={0.7} />
      <path d={MOSS} fill={tone(STONE.moss)} />
      {POSTS.map((d) => <path key={d} d={d} fill={def.url(`inari-torii-${k}`)} />)}
      {k > 0 && <path d={NEIGHBOUR} fill="#120A18" opacity={0.5} />}
      <path d={CAST} fill="#120A18" opacity={0.62} />
      <path d={NEMAKI} fill={tone('#13121C')} />
      <path d={NUKI} transform="translate(-1 -1.1)" fill={tone('#B04A3A')} />
      <path d={NUKI} fill={tone('#7E2620')} />
      <path d="M-22.6 -39.9H22.6L22.5 -39H-22.5Z" fill={tone('#35101A')} />
      <path d={WEDGES} fill={tone('#2A1518')} />
      <path d={beam(from(-26.4), 26.4, ...SHIMAKI, broken)} fill={tone('#8E2C24')} />
      <path d={beam(from(-26.4), 26.4, -49.6, -48.4, 4)} fill={tone('#3E1118')} />
      <path d={beam(from(-30), 30, ...KASAGI, broken)} transform="translate(-1.1 -1.5)" fill={tone('#6E7FA8')} />
      <path d={beam(from(-30), 30, ...KASAGI, broken)} fill={tone('#14131F')} />
      {broken && <path d={SPLINTERS} fill="#B08A5E" />}
      <path d={beam(from(-26.4), 26.4, -53, -52, 4)} fill="#0A0812" opacity={0.6} />
      <path d={beam(from(-28.6), 28.6, -54.4, -54, 5.6)} fill={MOONLIT} opacity={0.34 * (1 - t) * (1 - DAWN[s])} />
      {k < 5 && (
        <g>
          <path d={PEELS} transform="translate(-0.3 -0.3)" fill={tone('#2A1016')} />
          <path d={PEELS} fill={tone('#77696C')} />
          <path d={CRACKS} fill="none" stroke={tone('#22090F')} strokeWidth={0.4} />
        </g>
      )}
      {k < 3 && <Donors fill={tone('#14080E')} />}
      <path d={FOOTLIGHT} fill="#FF9A4A" opacity={num(warm * 0.6)} />
      <path d={MOON_EDGE} fill="#F0A890" opacity={num(0.5 * (1 - t * 0.7) * (1 - DAWN[s]))} />
      <path d={POSTS.join('') + NUKI} className="inari-dawn" fill={VERMILION} opacity={DAWN[s] * 0.45} />
      <path d={beam(from(-30), 30, ...KASAGI, broken)} transform="translate(-1.1 -1.5)" className="inari-dawn" fill={RISING} opacity={DAWN[s] * 0.4} />
      <path d={DAWN_EDGE} className="inari-dawn" fill={RISING} opacity={DAWN[s] * 0.85} />
      {k === 0 && <Shimenawa snapped={s >= 2} />}
      {k === 0 && <Plaque />}
    </g>
  )
}

/** A ponta do kasagi e do shimaki que o portal grande perdeu, no chão da frente, com a madeira clara na quebra. */
export const FallenBeam = () => (
  <g transform="translate(594 304)">
    <path d="M-20 4.6C-8 2 12 2.6 21 5.4C10 8 -10 8 -20 4.6Z" fill="#080A14" opacity={0.6} />
    <g className="inari-fallen">
      <g transform="rotate(7) translate(19 53.4)">
        <path d={beam(-26.4, BREAK, ...SHIMAKI)} fill="#8E2C24" />
        <path d={beam(-30, BREAK, ...KASAGI)} transform="translate(-0.6 -1.4)" fill="#7F90B8" />
        <path d={beam(-30, BREAK, ...KASAGI)} fill="#191825" />
        <path d={`M${BREAK - 0.6} -57L${BREAK + 3.4} -55.8L${BREAK + 0.4} -54.8L${BREAK + 4.6} -53.2L${BREAK + 0.6} -52L${BREAK + 3} -50.6L${BREAK - 0.6} -48.6Z`} fill="#B08A5E" />
        <path d={`M${BREAK - 0.4} -55.6l2.6 0.4M${BREAK - 0.4} -53.4l3.2 0.4M${BREAK - 0.4} -50.6l2 0.2`} stroke="#5E3F28" strokeWidth={0.4} />
      </g>
    </g>
  </g>
)

/** O corpo escuro do túnel entre dois portais: a parede de fora, a de dentro e o alto, com as nervuras na sombra. */
const rib = (t: number, side: number) => line([onGate(t, [side * 16.4, -2]), onGate(t, [side * 15, -50])])
export const Passage = ({ k }: { k: number }) => {
  const [a, b] = [k / 8, (k + 1) / 8]
  const wall = (side: number) => `M${pt(onGate(a, [side * 16.4, -1]))}L${pt(onGate(a, [side * 15, -50]))}L${pt(onGate(b, [side * 15, -50]))}L${pt(onGate(b, [side * 16.4, -1]))}Z`
  // No alto, a cumeeira dos portais do meio aparece como nervuras paralelas ao kasagi.
  const back = [0.3, 0.6].map((u) => { const t = a + (b - a) * u; return `M${pt(onGate(t, [-28.6, -59]))}Q${pt(onGate(t, [0, -49]))} ${pt(onGate(t, [28.6, -59]))}` }).join('')
  const roof = poly([onGate(a, [-27, -52]), onGate(a, [27, -52]), onGate(b, [27, -54]), onGate(b, [-27, -54])])
  return (
    <g>
      <path d={wall(1)} fill="#0D0F1E" opacity={0.7} />
      <path d={wall(-1)} fill="#0D0F1E" opacity={0.82} />
      <path d={roof} fill="#0B0C18" />
      <path d={back} fill="none" stroke={mix('#3C4666', '#2A3557', a)} strokeWidth={num(1.7 * (1 - a * 0.7))} />
      <path d={[0.35, 0.7].map((u) => rib(a + (b - a) * u, -1) + rib(a + (b - a) * u, 1)).join('')} stroke={mix('#5A1C20', HAZE, a * 0.7)} strokeWidth={num(4.4 * (1 - a * 0.8))} />
    </g>
  )
}
