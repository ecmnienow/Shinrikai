import { noise, num, samples, useDef, type Pt } from '../../battle/art'
import { crown, join, lerp, lump, pick, sugi, tufts } from './HillsShape'
import { DAWN, NIGHT } from './layout'
import { Kura, Minka, type House } from './VillageHouse'

/*
 * A vila aos pés do morro, abraçada pela mata: casas de colmo de tamanhos diferentes, o armazém, a horta e o caquizeiro.
 * As casas se apagam uma a uma com a vida; a grande é a última. A de x 436 fica atrás da criatura, por isso é a mais apagada.
 */
const HOUSES: House[] = [
  { x: 212, y: 209.5, k: 0.62, w: 22, side: 8, wall: 8, roof: 12, bays: 'cssr', off: 1, seed: 6300 },
  { x: 134, y: 205.5, k: 0.56, w: 24, side: 9, wall: 8, roof: 13, bays: 'dssc', gable: true, off: 2, seed: 6340 },
  { x: 97, y: 209, k: 0.78, w: 21, side: 8, wall: 7.6, roof: 11.5, bays: 'cssd', off: 3, seed: 6380 },
  { x: 173, y: 212.5, k: 1.02, w: 24, side: 9, wall: 7.8, roof: 13, bays: 'rdsssc', gable: true, off: 3, seed: 6420 },
  { x: 58, y: 212, k: 1.08, w: 27, side: 10, wall: 8, roof: 14.5, bays: 'dssssr', gable: true, off: 4, seed: 6460 },
]
const FAR_HOUSE: House = { x: 436, y: 207, k: 0.66, w: 22, side: 8, wall: 8, roof: 12, bays: 'cssd', off: 2, seed: 6500 }
const GROUND = 'M0 206C36 203 84 204 128 204.6C170 205 206 207 240 210.4C270 213 300 214.6 340 215.4C420 216 470 210 540 212C600 213 640 211 680 212V236H0Z'

// Copas atrás das casas (mais altas que os telhados) e os arbustos que descem até o terreiro.
const BEHIND: [number, number, number][] = [[4, 210, 9], [20, 207, 8], [33, 208, 7], [80, 207, 8], [114, 206, 7], [150, 206, 8], [160, 208, 7], [194, 208, 8], [228, 212, 7], [241, 214, 5.5], [422, 208, 6], [452, 210, 6.5]]
const BACK_CROWNS = join(BEHIND.map(([x, y, r], k) => crown(x, y, r, 6600 + k * 40)))
const CEDARS = join(([[121, 207, 25], [126.5, 208, 20], [199, 209, 21], [204, 210, 17], [44, 206, 16], [87, 206, 21]] as const).map(([x, y, h], k) => sugi(x, y, h, 6900 + k * 20)))
const SHRUBS: [number, number, number, number][] = [[74, 90, 212.6, 2], [110, 122, 211.4, 1.6], [190, 238, 214.4, 2.3], [0, 38, 215, 2.8], [150, 156, 213.6, 1.8]]
const HEDGE = join(SHRUBS.flatMap(([x0, x1, y, r], n) => samples(Math.round((x1 - x0) / (r * 1.3))).map((u, k) => crown(lerp(x0, x1, u), y + pick(n * 30 + k + 7000, -0.4, 0.6), r * pick(n * 30 + k + 7020, 0.7, 1.2), 7040 + n * 200 + k * 9))))

// Bambuzal da ponta esquerda: colmos que se curvam para fora com o peso da folha.
const CULMS = Array.from({ length: 11 }, (_, k): Pt[] => {
  const x = 2 + k * 2.6
  const h = pick(k + 7200, 17, 25)
  return [[x, 211], [x + pick(k + 7220, -1, 2), 211 - h * 0.6], [x + pick(k + 7240, 1, 6), 211 - h]]
})
const BAMBOO = CULMS.map(([a, b, c]) => `M${a.map(num).join(' ')}Q${b.map(num).join(' ')} ${c.map(num).join(' ')}`).join('')
const BAMBOO_LEAVES = CULMS.flatMap(([a, b, c], k) => samples(16).slice(3).map((u, j) => {
  const [from, to] = u < 0.5 ? [a, b] : [b, c]
  const [x, y] = [lerp(from[0], to[0], (u * 2) % 1.001), lerp(from[1], to[1], (u * 2) % 1.001)]
  const dir = pick(k * 19 + j + 7270, -1, 1)
  return `M${num(x)} ${num(y)}q${num(dir * 1.2)} -0.4 ${num(dir * pick(k * 19 + j + 7300, 1.6, 3.4))} ${num(pick(k * 19 + j + 7350, 0.4, 2))}`
})).join('')

// Horta em canteiros, a cerca de bambu e o caquizeiro carregado.
const BEDS = [0, 1, 2, 3].map((row) => tufts(samples(8).map((u): Pt => [107 + row * 1.6 + u * (18 - row), 210.8 + row * 1.7]), () => 1 + row * 0.2, 7400 + row * 60)).join('')
const FENCE = `${Array.from({ length: 12 }, (_, k) => `M${num(105 + k * 2)} 217.4v${num(-3 - noise(k + 7600))}`).join('')}M104 215.4H128M104 216.6H128`
const KAKI: Pt = [146, 213]
const KAKI_CROWN = crown(KAKI[0], KAKI[1] - 4.4, 5.6, 7700)
const FRUITS = Array.from({ length: 13 }, (_, k) => `M${num(KAKI[0] + pick(k + 7720, -5.4, 5.6))} ${num(KAKI[1] - pick(k + 7750, 5, 12.6))}h.01`).join('')

// Fumaça do irori: fita que sai da empena, abre e se desfaz com o vento, sempre para a direita.
const SMOKE = 'M0 0C-1.6 -5 2.4 -8 1.6 -13C0.8 -18 5 -21 6 -27C7 -32 12 -35 17 -38C14 -32 12 -29 11 -24C10 -18 6 -16 5.6 -11C5.2 -7 2 -5 1.4 0Z'
const CHIMNEYS: [Pt, number, number][] = [[[68, 197], 0.9, 4], [[182, 198], 0.75, 3]]

/** O muro baixo de pedra e o barranco de capim entre o terreiro e o primeiro arrozal. */
const STONES = Array.from({ length: 58 }, (_, k) => lump(6 + k * 4.05 + pick(k + 7800, -0.8, 0.8), 217.4 + (k % 2) * 0.9, pick(k + 7830, 1.6, 2.5), pick(k + 7860, 0.9, 1.4), k + 7900, 0.4)).join('')
const STONE_TOPS = Array.from({ length: 58 }, (_, k) => `M${num(5.4 + k * 4.05)} ${num(216.7 + (k % 2) * 0.9)}h${num(pick(k + 7930, 0.8, 2))}`).join('')

export function Village({ s }: { s: number }) {
  const def = useDef()
  const leaf = (mass: { body: string; lit: string }, night: string, dawn: string, shine: number) => (
    <g>
      <path d={mass.body} fill={night} />
      <path d={mass.lit} fill="none" stroke="#93A6DA" strokeWidth={0.65} strokeLinecap="round" opacity={shine * NIGHT[s]} />
      <g className="inari-dawn" opacity={DAWN[s]}>
        <path d={mass.body} fill={dawn} />
        <path d={mass.lit} fill="none" stroke="#FFCF98" strokeWidth={0.65} strokeLinecap="round" opacity={0.55} />
      </g>
    </g>
  )
  return (
    <g>
      <defs>
        <linearGradient id={def.id('inari-village-thatch')} x1=".2" y1="1" x2=".6" y2="0">
          <stop offset="0" stopColor="#141A31" />
          <stop offset=".6" stopColor="#252E4F" />
          <stop offset="1" stopColor="#3C4871" />
        </linearGradient>
        <linearGradient id={def.id('inari-village-thatch-moon')} x1="0" y1="1" x2=".5" y2="0">
          <stop offset="0" stopColor="#4A5884" />
          <stop offset="1" stopColor="#7C8CBC" />
        </linearGradient>
        <linearGradient id={def.id('inari-village-clay')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#262F52" />
          <stop offset=".5" stopColor="#5C6B99" />
          <stop offset="1" stopColor="#46537E" />
        </linearGradient>
        <linearGradient id={def.id('inari-village-plaster')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8494C2" />
          <stop offset=".6" stopColor="#B4C2EA" />
        </linearGradient>
        <linearGradient id={def.id('inari-village-paper')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F2A850" />
          <stop offset=".55" stopColor="#FFD791" />
          <stop offset="1" stopColor="#FFE7B4" />
        </linearGradient>
        <linearGradient id={def.id('inari-village-spill')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFC678" stopOpacity={0.34} />
          <stop offset="1" stopColor="#F29A3A" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('inari-village-glow')}>
          <stop offset="0" stopColor="#FFB45C" stopOpacity={0.5} />
          <stop offset="1" stopColor="#F29A3A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('inari-village-smoke')} x1="0" y1="1" x2=".3" y2="0">
          <stop offset="0" stopColor="#B7C4EA" stopOpacity={0.5} />
          <stop offset=".5" stopColor="#8C9CCC" stopOpacity={0.24} />
          <stop offset="1" stopColor="#8C9CCC" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('inari-village-ground')} gradientUnits="userSpaceOnUse" x1="0" y1="204" x2="0" y2="219">
          <stop offset="0" stopColor="#1C2647" />
          <stop offset="1" stopColor="#0E152B" />
        </linearGradient>
      </defs>

      {leaf(CEDARS, '#0F1730', '#3F4F50', 0.4)}
      {leaf(BACK_CROWNS, '#121B37', '#4B5A54', 0.45)}
      <path d={BAMBOO} fill="none" stroke="#2C3A66" strokeWidth={0.6} />
      <path d={BAMBOO_LEAVES} fill="none" stroke="#24315A" strokeWidth={0.9} strokeLinecap="round" />
      <path d={BAMBOO_LEAVES} fill="none" stroke="#7E90C4" strokeWidth={0.25} strokeLinecap="round" transform="translate(.3 -.4)" opacity={0.42} />
      <path className="inari-dawn" d={BAMBOO + BAMBOO_LEAVES} fill="none" stroke="#66785C" strokeWidth={0.8} strokeLinecap="round" opacity={DAWN[s]} />

      <path d={GROUND} fill={def.url('inari-village-ground')} />
      <path className="inari-dawn" d={GROUND} fill="#5F5B54" opacity={DAWN[s]} />

      <g className="inari-dawn" opacity={0.55 + 0.45 * DAWN[s]}><Minka house={FAR_HOUSE} s={s} /></g>
      {HOUSES.slice(0, 3).map((house) => <Minka key={house.x} house={house} s={s} />)}
      <Kura x={82} y={209.6} k={0.68} s={s} />
      {leaf(HEDGE, '#0E162F', '#3C4B44', 0.34)}
      <path d={BEDS} fill="none" stroke="#51698A" strokeWidth={0.4} strokeLinecap="round" />
      <path className="inari-dawn" d={BEDS} fill="none" stroke="#8FA06A" strokeWidth={0.45} strokeLinecap="round" opacity={DAWN[s]} />

      <path d={`M${KAKI[0]} ${KAKI[1] + 1}q-0.6 -4 0.4 -8M${KAKI[0]} ${KAKI[1] - 4}l3 -4M${KAKI[0]} ${KAKI[1] - 3}l-3 -4`} fill="none" stroke="#0B1022" strokeWidth={0.9} strokeLinecap="round" />
      {leaf(KAKI_CROWN, '#1A2340', '#6C5A44', 0.5)}
      <path d={FRUITS} stroke="#A6643E" strokeWidth={1.4} strokeLinecap="round" />
      <path className="inari-dawn" d={FRUITS} stroke="#E8803A" strokeWidth={1.4} strokeLinecap="round" opacity={DAWN[s]} />
      <path d={FRUITS} stroke="#F0C39A" strokeWidth={0.4} strokeLinecap="round" transform="translate(.25 -.3)" />

      {HOUSES.slice(3).map((house) => <Minka key={house.x} house={house} s={s} />)}
      <path d={FENCE} fill="none" stroke={DAWN[s] === 1 ? '#A98C64' : '#5A6893'} strokeWidth={0.45} strokeLinecap="round" />

      {CHIMNEYS.map(([[x, y], k, off]) => (
        <g key={x} className="inari-dawn" opacity={s < off ? 1 : 0} transform={`translate(${x} ${y}) scale(${k})`}>
          <path className="inari-hearth" d={SMOKE} fill={def.url('inari-village-smoke')} />
          <path className="inari-hearth" d={SMOKE} fill={def.url('inari-village-smoke')} style={{ animationDelay: '-4s' }} />
        </g>
      ))}

      <path d={STONES} fill="#26304F" />
      <path className="inari-dawn" d={STONES} fill="#857468" opacity={DAWN[s]} />
      <path d={STONE_TOPS} fill="none" stroke="#8495C6" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
    </g>
  )
}
