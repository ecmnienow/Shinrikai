import type { CSSProperties } from 'react'
import { blob, noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { EDGE, FUR } from './coat'
import { StillFlame } from './Flames'
import { blade, edgeFur, join } from './fur'
import { LEAF_TINTS, MAPLE, MAPLE_VEINS, OAK, OAK_VEINS } from './leaves'
import { TailArt } from './Tails'

/*
 * Passagem entre a moça e a raposa. Diz a lenda que a raposa põe uma folha na cabeça para se transformar: ao ser
 * descoberta, a folha salta, o fogo azul sobe em espiral do chão e ela some na fumaça, de onde vem a raposa. Na volta, a
 * mesma fumaça a devolve.
 */

// Novelo de fumaça: três lóbulos com a borda acesa pelo fogo azul e a volta do redemoinho por dentro.
const PUFFS: { at: Pt; r: number }[] = [
  { at: [318, 260], r: 30 }, { at: [344, 220], r: 34 }, { at: [372, 180], r: 38 }, { at: [398, 140], r: 30 }, { at: [356, 110], r: 34 },
  { at: [404, 236], r: 38 }, { at: [430, 276], r: 30 }, { at: [366, 290], r: 36 }, { at: [300, 140], r: 28 }, { at: [240, 150], r: 24 },
  { at: [334, 176], r: 32 }, { at: [386, 90], r: 26 }, { at: [452, 246], r: 28 }, { at: [288, 206], r: 26 },
  // A lanterna e a mão estendida, e onde só a raposa aparece: a cabeça, o lombo e o leque das caudas.
  { at: [200, 134], r: 24 }, { at: [226, 158], r: 24 }, { at: [262, 110], r: 26 }, { at: [362, 62], r: 28 }, { at: [440, 112], r: 32 }, { at: [404, 66], r: 24 },
  { at: [262, 130], r: 34 }, { at: [292, 96], r: 32 }, { at: [262, 176], r: 28 }, { at: [330, 286], r: 32 }, { at: [424, 180], r: 38 }, { at: [470, 200], r: 40 },
  { at: [500, 160], r: 42 }, { at: [524, 104], r: 42 }, { at: [530, 50], r: 38 }, { at: [574, 76], r: 42 }, { at: [600, 122], r: 42 }, { at: [626, 170], r: 38 },
  { at: [572, 176], r: 42 }, { at: [560, 126], r: 40 }, { at: [506, 246], r: 34 }, { at: [494, 290], r: 32 }, { at: [560, 214], r: 34 },
]
// Lóbulos de cada novelo: [x, y, tamanho], em frações do raio.
const LOBES = [
  [0, 0, 1],
  [-0.5, 0.3, 0.62],
  [0.52, 0.22, 0.66],
  [0.1, -0.46, 0.6],
]
// Volta do redemoinho, em frações do raio: a partida e duas curvas até o centro.
const SWIRL: Pt[][] = [
  [[-0.5, 0.2]],
  [[-0.4, -0.5], [0.5, -0.5], [0.4, 0.1]],
  [[0.3, 0.4], [-0.1, 0.3], [0, 0]],
]
// Raio 1,5 vez o do novelo: a fumaça precisa fechar entre um e outro, senão a troca aparece pelas frestas.
const SMOKE = PUFFS.map(({ at: [x, y], r: core }) => ({ x, y, r: core * 1.5 })).map(({ x, y, r }, i) => ({
  body: LOBES.map(([dx, dy, k], j) => blob([x + dx * r, y + dy * r], r * k, r * k * 0.86, 6400 + i * 11 + j, 0.26)),
  swirl: SWIRL.map((leg) => leg.map(([u, v]) => pt([x + r * u, y + r * v])).join(' ')).reduce((d, leg, k) => d + (k ? 'C' : 'M') + leg, ''),
}))

// Folhas que voam em roda, do meio dela para fora.
const LEAVES = Array.from({ length: 18 }, (_, k) => {
  const deg = -170 + 20 * k + 16 * noise(6500 + k)
  const [dx, dy] = polar(90 + 90 * noise(6530 + k), deg)
  return { at: [350 + 26 * (noise(6560 + k) - 0.5), 120 + 130 * noise(6590 + k)] as Pt, dx, dy: dy * 0.7, size: 0.7 + 0.6 * noise(6620 + k), oak: k % 3 === 1 }
})

// Colunas de fogo em volta dos pés e a espiral que elas puxam para cima.
const PILLARS: [number, number, number][] = [[306, 298, 0.7], [330, 304, 0.95], [360, 306, 1.15], [392, 305, 1], [420, 301, 0.8], [446, 297, 0.6]]
const helix = (turns: number, phase: number) => {
  const points = Array.from({ length: 121 }, (_, k): Pt => {
    const t = k / 120
    const a = 2 * Math.PI * (turns * t + phase)
    return [362 + Math.cos(a) * (72 - 34 * t), 298 - 220 * t + Math.sin(a) * (11 - 4 * t)]
  })
  return `M${points.map(pt).join('L')}`
}
const HELIX = [helix(2.2, 0), helix(2.2, 0.5)]
const SPARKS = Array.from({ length: 22 }, (_, k): [number, number, number] => [300 + 124 * noise(6700 + k), 290 - 60 * noise(6730 + k), 0.7 + 1.1 * noise(6760 + k)])

export function Smoke() {
  const def = useDef()
  return (
    <>
      {SMOKE.map(({ body, swirl }, i) => (
        <g key={i} className="nogitsune-puff" style={{ '--i': i % 8 } as CSSProperties}>
          {body.map((d) => <path key={d} d={d} fill={def.url('nogi-smoke')} />)}
          {i % 4 === 0 && <path d={swirl} fill="none" stroke="#7FB4EC" strokeWidth={1.2} strokeLinecap="round" opacity={0.3} />}
        </g>
      ))}
    </>
  )
}

/** Fogo, espiral e folhas da revelação, por cima dela e por baixo da fumaça. */
export function Unmasking() {
  const def = useDef()
  return (
    <>
      <ellipse className="nogitsune-pyre" cx="362" cy="302" rx="116" ry="13" fill={def.url('kitsune-flame-glow')} />
      {HELIX.map((d, k) => (
        <g key={d} fill="none" strokeLinecap="round">
          <path className="nogitsune-helix" d={d} pathLength={100} stroke="#4A9BF0" strokeWidth={5} opacity={0.35} style={{ '--i': k } as CSSProperties} />
          <path className="nogitsune-helix" d={d} pathLength={100} stroke="#D8F1FF" strokeWidth={1.8} style={{ '--i': k } as CSSProperties} />
        </g>
      ))}
      {PILLARS.map(([x, y, k], i) => (
        <g key={x} transform={`translate(${x} ${y - 14 * k}) scale(${k})`}>
          <g className="nogitsune-pillar" style={{ '--i': i } as CSSProperties}><StillFlame /></g>
        </g>
      ))}
      {SPARKS.map(([x, y, r], k) => <circle key={k} className="nogitsune-spark" cx={num(x)} cy={num(y)} r={num(r)} fill="#DFF3FF" style={{ '--i': k } as CSSProperties} />)}
      {LEAVES.map(({ at, dx, dy, size, oak }, k) => (
        <g key={k} transform={`translate(${pt(at)}) scale(${num(size)})`}>
          <g className="nogitsune-whirl" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--i': k } as CSSProperties}>
            <path d={oak ? OAK : MAPLE} fill={LEAF_TINTS[k % LEAF_TINTS.length]} stroke="#5E1E10" strokeWidth={0.3} />
            <path d={oak ? OAK_VEINS : MAPLE_VEINS} fill="none" stroke="#FFD9A0" strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
          </g>
        </g>
      ))}
      {/* A folha da transformação, que estava na cabeça dela. */}
      <g transform="translate(358 50) rotate(-14) scale(1.5)">
        <g className="nogitsune-crown-leaf">
          <path d={OAK} fill="#5E8A3A" stroke="#2E4A1C" strokeWidth={0.3} />
          <path d={OAK_VEINS} fill="none" stroke="#C8E0A0" strokeWidth={0.4} strokeLinecap="round" />
        </g>
      </g>
    </>
  )
}

/** Caudas que brotam da barra do quimono na revelação, com o mesmo pelo das da raposa. */
export const SproutingTails = () => (
  <>
    {[-30, -10, 10, 30, 50].map((angle, i) => (
      <g key={angle} className="kept" transform={`translate(404 220) rotate(${angle}) scale(.62)`}>
        <g className="nogitsune-tail" style={{ animationDelay: `${0.5 + i * 0.08}s` }}><TailArt i={i} s={0} flat={angle > 40} /></g>
      </g>
    ))}
  </>
)

// Orelhas que brotam no cabelo, com o pelo da borda, a concha e as cerdas da entrada.
const lane = (...p: Pt[]) => p
const EARS = {
  near: 'M360 58.1C362 47.8 366 36 372 26.1C378 38 382 49.8 382 61.1C375 58.9 367 58.1 360 58.1Z',
  concha: 'M364.5 57.3C366.5 49.8 369 40.9 372 34C375 41.9 377.6 50.8 378 57.8C373.6 57.2 369 57 364.5 57.3Z',
  far: 'M344 59.6C345 48.8 348 38 353 28.1C358 39 361 49.8 361 59.7Z',
  farConcha: 'M348 58.1C349 50.8 351 42.9 353.4 36C356 43.9 357.6 51.8 357.8 58.1Z',
}
const EAR_RIM = join(
  edgeFur([lane([360, 58.1], [362, 47.8], [366, 36], [372, 26.1])], 22, 2.6, -1, 6801, 0.8).fill,
  edgeFur([lane([372, 26.1], [378, 38], [382, 49.8], [382, 61.1])], 22, 2.6, 1, 6831, 0.8).fill,
)
const EAR_TUFT = Array.from({ length: 15 }, (_, k) => blade(364.8 + k * 0.86, 57.8, -86 - 12 * (1 - k / 14) + 10 * noise(6860 + k), 11 + 10 * noise(6880 + k), 0.95, 0.1)).join('')
const FAR_TUFT = Array.from({ length: 9 }, (_, k) => blade(348.6 + k, 58.1, -90 + 8 * noise(6900 + k), 9 + 8 * noise(6920 + k), 0.8, 0.1)).join('')
const EAR_TIPS = Array.from({ length: 16 }, (_, k) => {
  const y = 28.7 + 8 * noise(6940 + k)
  return blade(372 + (noise(6960 + k) - 0.5) * (y - 26.1) * 0.9, y, -90 + 24 * (noise(6980 + k) - 0.5), 3 + 2 * noise(7000 + k), 0.9)
}).join('')

export function SproutingEars() {
  const def = useDef()
  return (
    <g className="nogitsune-ears">
      <path d={EARS.far} fill="#DCD6E2" stroke={EDGE} strokeWidth={0.5} />
      <path d={EARS.farConcha} fill="#8E5A54" opacity={0.7} />
      <path d={FAR_TUFT} fill="#F4F0F6" opacity={0.8} />
      <g transform="translate(-3.8 2.6)">
        <path d={EAR_RIM} fill={FUR[0]} />
        <path d={EARS.near} fill={FUR[0]} stroke={EDGE} strokeWidth={0.5} />
        <path d={EARS.concha} fill={def.url('kitsune-ear')} />
        <path d={EAR_TUFT} fill="#FFFFFF" opacity={0.9} />
        <path d={EAR_TIPS} fill="#5A4A4C" opacity={0.6} />
        <path d="M372 26.1C378 38 382 49.8 382 61.1" fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
      </g>
    </g>
  )
}
