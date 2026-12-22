import type { CSSProperties, ReactNode } from 'react'
import { noise, num, pt, useDef, type Pt } from '../../battle/art'
import { tuft, type Season } from './layout'

/**
 * Nuvens de volume do Fushimi Inari: os cúmulos macios da primavera, o cúmulo-nimbo que ferve no verão e os cirros. Cada
 * nuvem é um punhado de torres; de cada torre nascem gomos, e deles os brotos da beirada. Cada gomo tem a luz própria,
 * viva na borda voltada para o sol e desfeita do outro lado, e os da frente cobrem os de trás.
 */
export const LIT = ['#FFFFFF', '#FFFFFF', '#FFE9BC', '#F1F4F8']
export const BODY = ['#F1F1F8', '#E9F1FA', '#F4BE92', '#CDD4DF']
export const SHADE = ['#C6D0E4', '#A3BDDC', '#A98298', '#98A4B6']
const BASE = ['#AAB6D2', '#6E8DB8', '#7E6688', '#7C899E']

type Tower = [number, number, number]
// side: quanto o gomo está do lado do sol (1) ou da sombra (-1) da torre dele.
type Puff = { x: number; y: number; r: number; seed: number; level: number; side: number }
export type Cloud = { puffs: Puff[]; seed: number; top: number; foot: number; x0: number; x1: number }

/** Torres [x, y, raio] viram gomos; foot é a base reta, onde a nuvem acaba. */
const grow = (seed: number, foot: number, towers: Tower[], buds = 13): Cloud => {
  const puffs = towers.flatMap(([x, y, r], t): Puff[] => {
    const own = seed + t * 97
    const lobes = Array.from({ length: buds }, (_, k): Puff => {
      // Os ímpares fazem o contorno da torre; os pares enchem o corpo dela.
      const rim = k % 2 === 1
      const a = Math.PI * (rim ? 1.04 + (0.94 * (k + noise(own + k))) / buds : 0.96 + noise(own + k) * 1.08)
      const d = r * (rim ? 0.72 + noise(own + k + 20) * 0.22 : Math.sqrt(noise(own + k + 20)) * 0.62)
      return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.92, r: r * (rim ? 0.2 + noise(own + k + 40) * 0.2 : 0.34 + noise(own + k + 40) * 0.2), seed: own + k * 11 + 60, level: 1, side: -(Math.cos(a) * d) / r }
    })
    const sprouts = lobes.flatMap((l, k) => [0, 1].map((j): Puff => {
      const a = Math.atan2(l.y - y, l.x - x) + (noise(l.seed + j) - 0.5) * 2.2
      return { x: l.x + Math.cos(a) * l.r * 0.86, y: l.y + Math.sin(a) * l.r * 0.86, r: l.r * (0.3 + noise(l.seed + j + 3) * 0.3), seed: own + k * 13 + j + 300, level: 2, side: l.side }
    }))
    return [{ x, y, r, seed: own, level: 0, side: 0 }, ...lobes, ...sprouts]
  }).filter((p) => p.y < foot).sort((a, b) => a.y + a.r * 0.5 - b.y - b.r * 0.5)
  const edge = (side: 1 | -1) => side * Math.max(...puffs.map((p) => side * p.x + p.r))
  return { puffs, seed, foot, top: Math.min(...puffs.map((p) => p.y - p.r)), x0: edge(-1), x1: edge(1) }
}
/** Floreta de couve-flor: contorno de bossas redondas, desiguais, mais larga que alta. */
export const floret = ([x, y]: Pt, r: number, seed: number, n: number, ky = 0.86, round = 0.54) => {
  const wide = 1.02 + noise(seed + 90) * 0.36
  const p = Array.from({ length: n }, (_, k): Pt => {
    const a = ((k + (noise(seed + k) - 0.5) * 0.7) / n) * 2 * Math.PI
    const q = r * (0.78 + noise(seed + k + 30) * 0.24)
    return [x + Math.cos(a) * q * wide, y + Math.sin(a) * q * ky]
  })
  return `M${pt(p[0])}${p.map((a, k) => {
    const b = p[(k + 1) % n]
    const c = num(Math.hypot(b[0] - a[0], b[1] - a[1]) * round * (1 + noise(seed + k + 60) * 0.24))
    return `A${c} ${c} 0 0 1 ${pt(b)}`
  }).join('')}Z`
}
const shape = (p: Puff, at: Pt = [p.x, p.y]) => floret(at, p.r, p.seed, [13, 8, 5][p.level])
// Farrapos da base e das pontas: a nuvem se desmancha no ar em vez de acabar num corte.
const rags = ({ seed, foot, x0, x1 }: Cloud) => Array.from({ length: 12 }, (_, k) => {
  const x = x0 - 8 + ((k + noise(seed + k + 700)) / 12) * (x1 - x0 + 16)
  return tuft([x, foot + 4 - noise(seed + k + 720) * 9], 14 + noise(seed + k + 740) * (x1 - x0) * 0.07, 2.5 + noise(seed + k + 760) * 4, seed + k * 9 + 780, 9, 0.7)
}).join('')

/** Gradientes dos gomos, do alto claro ao pé sombrio; a borda do lado do sol é opaca e a oposta se desfaz. */
const TIERS = [[LIT, LIT, BODY, SHADE], [LIT, BODY, SHADE, SHADE], [BODY, SHADE, SHADE, BASE]]
const FOCUS: Pt[] = [[0.32, 0.26], [0.34, 0.2], [0.2, 0.6], [0.4, 0.3]]
export function CloudDefs({ s }: { s: Season }) {
  const def = useDef()
  return (
    <>
      {TIERS.map((inks, k) => (
        <radialGradient key={k} id={def.id(`fi-puff-${k}`)} cx={FOCUS[s][0]} cy={FOCUS[s][1]} r="0.82">
          <stop offset="0.16" stopColor={inks[0][s]} />
          <stop offset="0.46" stopColor={inks[1][s]} stopOpacity="0.94" />
          <stop offset="0.76" stopColor={inks[2][s]} stopOpacity="0.66" />
          <stop offset="1" stopColor={inks[3][s]} stopOpacity="0" />
        </radialGradient>
      ))}
      <radialGradient id={def.id('fi-wisp')}>
        <stop offset="0" stopColor={LIT[s]} stopOpacity="0.62" />
        <stop offset="0.6" stopColor={LIT[s]} stopOpacity="0.2" />
        <stop offset="1" stopColor={LIT[s]} stopOpacity="0" />
      </radialGradient>
    </>
  )
}

function Volume({ s, cloud, boil = 0 }: { s: Season; cloud: Cloud; boil?: number }) {
  const def = useDef()
  const { puffs, seed, top, foot } = cloud
  const id = `fi-cloud-${seed}`
  return (
    <g>
      <defs>
        <linearGradient id={def.id(id)} gradientUnits="userSpaceOnUse" x1="0" y1={num(top)} x2="0" y2={num(foot)}>
          <stop offset="0" stopColor={BODY[s]} />
          <stop offset="0.45" stopColor={SHADE[s]} />
          <stop offset="0.86" stopColor={BASE[s]} />
          <stop offset="1" stopColor={BASE[s]} stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <path d={rags(cloud)} fill={SHADE[s]} opacity="0.5" />
      <path d={puffs.map((p) => shape(p)).join('')} fill={def.url(id)} />
      {puffs.map((p, k) => {
        if (p.level === 0) return null
        const height = (foot - p.y) / (foot - top)
        const tier = height + p.side * 0.26 + (noise(p.seed + 5) - 0.5) * 0.2 > 0.58 ? 0 : height + p.side * 0.16 > 0.26 ? 1 : 2
        const fill = def.url(`fi-puff-${tier}`)
        if (boil === 0 || p.level !== 1 || height < 0.2 || k % boil !== 0) return <path key={k} d={shape(p)} fill={fill} />
        return (
          <g key={k} transform={`translate(${pt([p.x, p.y])})`}>
            <path className="fi-sky-boil" style={{ animationDuration: `${num(9 + noise(p.seed) * 8)}s`, animationDelay: `${num(-noise(p.seed + 1) * 17)}s` }} d={shape(p, [0, 0])} fill={fill} />
          </g>
        )
      })}
    </g>
  )
}

const SPRING: Cloud[] = [
  grow(11, 186, [[318, 160, 30], [366, 132, 44], [428, 112, 52], [496, 124, 46], [552, 148, 34], [594, 164, 22]]),
  grow(1300, 266, [[-6, 232, 36], [28, 250, 30], [54, 214, 42], [112, 222, 38], [168, 240, 26], [212, 252, 15]]),
  grow(2600, 172, [[690, 146, 12], [716, 138, 17], [748, 144, 13]], 6),
  grow(3900, 116, [[1040, 92, 22], [1082, 76, 30], [1134, 78, 34], [1186, 94, 26]], 9),
]
// Cúmulo-nimbo: a torre maior à esquerda, a segunda cabeça atrás do portão e as filhas, já longe, na linha do monte.
const THUNDERHEAD = grow(6500, 292, [[20, 240, 66], [96, 196, 78], [166, 128, 74], [226, 86, 58], [290, 128, 64], [352, 188, 70], [180, 226, 80], [60, 262, 50], [290, 240, 64]], 11)
const SECOND = grow(8800, 214, [[452, 166, 42], [506, 122, 46], [560, 98, 42], [610, 130, 42], [660, 164, 32], [560, 168, 52]], 10)
const DAUGHTERS = [grow(10100, 160, [[704, 140, 17], [734, 128, 20], [768, 138, 15]], 7), grow(11400, 108, [[1060, 88, 20], [1100, 74, 26], [1150, 84, 25], [1190, 94, 18]], 7)]

/**
 * Cirros: cada fio é uma fibra que se curva e se estica afinando nas duas pontas, a favor do vento; o feixe leva por baixo um
 * véu de gradiente.
 */
type Tail = { at: Pt; len: number; lift: number; spread: number; seed: number; n: number }
const fibers = ({ at: [x, y], len, lift, spread, seed, n }: Tail) => Array.from({ length: n }, (_, k) => {
  const v = (i: number) => noise(seed + k * 7 + i)
  const [x0, y0] = [x + v(0) * len * 0.34, y + (v(1) - 0.5) * spread]
  const l = len * (0.4 + v(2) * 0.6)
  const up = lift * (0.7 + v(3) * 0.6)
  const w = 0.35 + v(4) ** 2 * 1.5
  return `M${pt([x0, y0])}Q${pt([x0 + l * 0.5, y0 - up * 0.2 - w])} ${pt([x0 + l, y0 - up])}Q${pt([x0 + l * 0.5, y0 - up * 0.2 + w])} ${pt([x0, y0])}Z`
}).join('')
const TAILS: Tail[][] = [
  [{ at: [560, 66], len: 330, lift: 34, spread: 34, seed: 300, n: 40 }, { at: [640, 34], len: 260, lift: 20, spread: 22, seed: 420, n: 26 }, { at: [210, 44], len: 210, lift: 22, spread: 16, seed: 520, n: 14 }],
  [{ at: [700, 42], len: 270, lift: 26, spread: 24, seed: 620, n: 26 }],
  [],
  [],
]
export function Cirrus({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g className="fi-sky-drift" style={{ '--dx': '34px', animationDuration: '120s' } as CSSProperties}>
      <defs>
        <linearGradient id={def.id('fi-fiber')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={LIT[s]} stopOpacity="0.1" />
          <stop offset="0.3" stopColor={LIT[s]} />
          <stop offset="1" stopColor={LIT[s]} stopOpacity="0" />
        </linearGradient>
      </defs>
      {TAILS[s].map((t, k) => (
        <g key={k} fill={LIT[s]}>
          <ellipse transform={`rotate(${num((-Math.atan2(t.lift, t.len) * 180) / Math.PI)} ${pt(t.at)})`} cx={t.at[0] + t.len * 0.45} cy={t.at[1]} rx={t.len * 0.56} ry={t.spread} fill={def.url('fi-wisp')} opacity="0.8" />
          <path d={fibers(t)} fill={def.url('fi-fiber')} opacity={[0.4, 0.45, 0.4, 0][s]} />
        </g>
      ))}
    </g>
  )
}

const Drift = ({ dx, dur, children }: { dx: number; dur: number; children: ReactNode }) => (
  <g className="fi-sky-drift" style={{ '--dx': `${dx}px`, animationDuration: `${dur}s` } as CSSProperties}>{children}</g>
)

export const SpringClouds = () => (
  <g>
    {[...SPRING].reverse().map((c, k) => <Drift key={k} dx={[8, 16, 9, 26, 34][k]} dur={90 + k * 14}><Volume s={0} cloud={c} /></Drift>)}
  </g>
)

/** O cúmulo-nimbo: a cabeça de trás, a torre que ferve e a chuva que cai longe da base. */
export function SummerClouds() {
  const def = useDef()
  return (
    <g>
      {DAUGHTERS.map((c, k) => <Drift key={k} dx={10} dur={110}><Volume s={1} cloud={c} /></Drift>)}
      <Drift dx={14} dur={100}><Volume s={1} cloud={SECOND} boil={3} /></Drift>
      <Drift dx={9} dur={130}>
        <defs>
          <linearGradient id={def.id('fi-shower')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={BASE[1]} stopOpacity="0.55" />
            <stop offset="1" stopColor={BASE[1]} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M-40 262L150 268L122 330H-70Z" fill={def.url('fi-shower')} />
        <path d="M-20 262h30l-14 70h-30ZM46 264h16l-14 66h-18ZM88 264h34l-14 60h-32Z" fill={def.url('fi-shower')} opacity="0.7" />
        <Volume s={1} cloud={THUNDERHEAD} boil={2} />
        <path d={Array.from({ length: 9 }, (_, k) => tuft([-10 + k * 46 + noise(k + 640) * 20, 268 + noise(k + 650) * 14], 34, 6, 660 + k * 9, 11, 0.7)).join('')} fill={BASE[1]} opacity="0.6" />
      </Drift>
    </g>
  )
}

// Cúmulo rente ao sol da primavera: quase contra a luz, então vai em tons (relit) e não em gomos.
export const SUNLIT = grow(18300, 214, [[186, 186, 22], [216, 166, 27], [252, 152, 31], [292, 168, 26], [324, 188, 18]], 11)
export const NIGHT_CLOUDS = { spring: [SPRING[0], SUNLIT], summer: [THUNDERHEAD, SECOND] }
