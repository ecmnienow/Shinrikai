import { add, noise, num, polar, samples, STILL, type Pt } from '../../battle/art'
import { grow, INK, join, pick, strip } from './layout'
import { Spider } from './Relics'

/*
 * As árvores secas do cemitério: o tronco com as raízes que seguram a terra, os sulcos da casca, o oco e a barba de
 * musgo dos galhos; nelas pousam os corvos, que fogem no primeiro golpe, e a coruja no oco.
 */

const crow = 'M-7 1.6L-4 -0.6C-3 -3 -0.6 -3.8 1 -4.4C1.4 -6 3 -6.6 4.2 -5.8L7 -4.8L4.4 -4.2C4.2 -1.8 2.6 0.8 -0.4 1.4L-3.4 1.2ZM-0.2 1.2V3.4M1 1V3.2'
const crowWings = 'M0 -1C-3 -7 -8 -9 -12 -8C-10 -6 -10 -5 -10.6 -3.6C-7 -3 -3 -1 0 1C3 -1 7 -3 10.6 -3.6C10 -5 10 -6 12 -8C8 -9 3 -7 0 -1ZM-1.4 0L0 5L1.4 0Z'

/** Corvo pousado num galho: vira a cabeça e ajeita a asa; assustado (fled), bate asas e some pelo alto. */
function Crow({ at: [x, y], flip, k }: { at: Pt; flip: boolean; k: number }) {
  return (
    <g transform={`translate(${num(x)} ${num(y - 3)}) scale(${flip ? -1 : 1} 1)`}>
      <path d={crow} fill={INK}>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="0;0;-9;-9;0;0;5;0" keyTimes="0;0.3;0.34;0.5;0.54;0.8;0.86;1" dur={`${4.4 + k * 1.3}s`} repeatCount="indefinite" />}
      </path>
      <path d="M-4 -0.6C-3 -3 -0.6 -3.8 1 -4.4C1.4 -6 3 -6.6 4.2 -5.8" fill="none" stroke="#7C9A80" strokeWidth={0.5} />
    </g>
  )
}
const FleeingCrow = ({ at: [x, y], k }: { at: Pt; k: number }) => (
  <g transform={`translate(${num(x)} ${num(y - 3)})`}>
    <g className="graveyard-flee" style={{ '--fx': `${-120 - k * 46}px`, '--fy': `${-150 - (k % 3) * 34}px`, animationDelay: `${k * 0.09}s` } as React.CSSProperties}>
      <path d={crowWings} fill={INK}>
        {!STILL && <animateTransform attributeName="transform" type="scale" values="1 1;1 -0.5;1 1" dur={`${0.26 + k * 0.02}s`} repeatCount="indefinite" />}
      </path>
    </g>
  </g>
)

/** Coruja no oco: só os olhos acendem no escuro, e piscam. */
const Owl = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-3.4 5C-4 0 -3.6 -3 -3 -5L-1.6 -3.8H1.6L3 -5C3.6 -3 4 0 3.4 5Z" fill="#2A352B" />
    <path d="M-2 1.6q1 1 2 0q1 1 2 0M-2 3.4q1 1 2 0q1 1 2 0" fill="none" stroke="#5D7259" strokeWidth={0.5} />
    <g fill="#FFD36B">
      <circle cx={-1.5} cy={-1.4} r={1.3} />
      <circle cx={1.5} cy={-1.4} r={1.3} />
      {!STILL && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.05;1 1;1 1" keyTimes="0;0.9;0.93;0.96;1" dur="5.3s" repeatCount="indefinite" />}
    </g>
    <path d="M-1.5 -1.4h.01M1.5 -1.4h.01" stroke="#0A0F0C" strokeWidth={1.2} strokeLinecap="round" />
    <path d="M-0.5 -0.4L0 0.8L0.5 -0.4Z" fill="#B8A878" />
  </g>
)

/** Lanterna de ferro esquecida num galho, com a vela ainda acesa. */
const Lantern = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${num(x)} ${num(y)})`}>
    {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values="-4;4;-4" dur="4.6s" calcMode="spline" keyTimes="0;0.5;1" keySplines=".4 0 .6 1;.4 0 .6 1" repeatCount="indefinite" />}
    <circle cy={16} r={30} fill="url(#graveyard-candle)" opacity={0.6} />
    <path d="M0 0V8.4" stroke="#0B110E" strokeWidth={0.7} />
    <path d="M-3.4 11.4L0 8L3.4 11.4ZM-3 21.4H3V23H-3Z" fill="#0B110E" />
    <path d="M-2.6 11.4H2.6V21.4H-2.6Z" fill="#FFC45E" opacity={0.75} />
    <path d="M0 13.4C1.2 15.4 1 17 0 17.6C-1 17 -1.2 15.4 0 13.4Z" fill="#FFF3C8" />
    <path d="M-2.6 11.4V21.4M0 11.4V13M0 18V21.4M2.6 11.4V21.4M-2.6 16.4H2.6" stroke="#0B110E" strokeWidth={0.7} />
  </g>
)

type Spec = { x: number; y: number; h: number; lean: number; seed: number; hollow?: boolean }
const plant = ({ x, y, h, lean, seed, hollow = false }: Spec) => {
  const w = h * 0.085
  const top = add([x, y], polar(h * 0.34, lean - 90))
  // Ponto do tronco: u de baixo para cima, v da esquerda para a direita (-1 a 1).
  const trunk = (u: number, v: number): Pt => [x + (top[0] - x) * u + v * w * 0.46 * (1 - u * 0.32), y + (top[1] - y) * u]
  const roots = join([-1.6, -1, -0.45, 0.45, 1.05, 1.7].map((r, k) => {
    const [bx, by] = trunk(0.12, Math.max(-0.8, Math.min(0.8, r * 0.7)))
    const reach = r * w * pick(seed + k, 0.8, 1.25)
    return strip([[bx, by - w * 0.4], [bx + reach * 0.3, y - w * 0.3], [bx + reach * 0.6, y - 1], [bx + reach * 1.2, y + 3 + (k % 2) * 2]], w * 0.52, 0.8)
  }))
  const bark = Array.from({ length: 16 }, (_, k) => {
    const v = pick(seed + k + 30, -0.85, 0.9)
    const u = noise(seed + k + 60) * 0.7
    const [a, b, c] = [trunk(u, v), trunk(u + 0.14, v + (noise(seed + k + 90) - 0.5) * 0.4), trunk(u + 0.28, v * 0.9)]
    return `M${num(a[0])} ${num(a[1])}Q${num(b[0])} ${num(b[1])} ${num(c[0])} ${num(c[1])}`
  }).join('')
  const { body, lit, tips } = grow([x, y], h, lean, seed)
  // Barba de musgo pendente das pontas mais baixas.
  const beards = tips.filter((_, k) => k % 5 === 2).map(([tx, ty], k) => [-1.2, 0, 1.3].map((d, j) => `M${num(tx + d)} ${num(ty)}q${num((noise(k * 3 + j + seed) - 0.5) * 3)} 4 0 ${num(pick(k * 3 + j + seed + 7, 5, 13))}`).join('')).join('')
  return { x, y, w, body: body + roots.body, lit: lit + roots.lit, bark, beards, tips, hole: hollow ? trunk(0.58, 0.1) : null }
}
export type Planted = ReturnType<typeof plant>

export const TREES: Planted[] = ([
  { x: 122, y: 270, h: 168, lean: -3, seed: 11, hollow: true },
  { x: 514, y: 270, h: 146, lean: 8, seed: 23 },
  { x: 872, y: 268, h: 128, lean: -9, seed: 71 },
  { x: 1236, y: 272, h: 168, lean: 4, seed: 37, hollow: true },
] satisfies Spec[]).map(plant)

// Onde pousam os corvos: árvore e ponta (as mais altas de cada uma).
const PERCHES = TREES.flatMap(({ tips }, t) => [...tips].sort((a, b) => a[1] - b[1]).filter((_, k) => k === 1 || k === 6 || k === 13).map((p, k) => ({ p, flip: (t + k) % 2 === 0 })))
// A lanterna pende do galho mais baixo da segunda árvore.
const LANTERN = [...TREES[1].tips].sort((a, b) => b[1] - a[1])[1]

const WOOD_ART = (
  <g>
    {TREES.map(({ x, y, w, body, lit, bark, beards, hole }) => (
      <g key={x}>
        <ellipse cx={x + w * 2} cy={y + 4} rx={w * 5} ry={3.6} fill="#050907" opacity={0.5} />
        <path d={beards} fill="none" stroke="#24331F" strokeWidth={0.8} strokeLinecap="round" />
        <path d={body} fill="#0B120E" />
        <path d={lit} fill="#6B8A6D" opacity={0.8} />
        <path d={bark} fill="none" stroke="#3B5140" strokeWidth={0.7} strokeLinecap="round" opacity={0.75} />
        {hole && (
          <g>
            <ellipse cx={hole[0]} cy={hole[1]} rx={w * 0.36} ry={w * 0.58} fill="#030504" stroke="#2C3D30" strokeWidth={1.1} />
            <Owl x={hole[0]} y={hole[1] + 1} />
          </g>
        )}
      </g>
    ))}
    <Lantern x={LANTERN[0]} y={LANTERN[1]} />
  </g>
)

export const Trees = ({ s }: { s: number }) => (
  <g>
    {WOOD_ART}
    {s === 0 && PERCHES.map(({ p, flip }, k) => <Crow key={k} at={p} flip={flip} k={k % 4} />)}
    {s === 1 && !STILL && PERCHES.map(({ p }, k) => <FleeingCrow key={k} at={p} k={k % 6} />)}
  </g>
)

/** Tronco de primeiro plano, que passa na velocidade dos pés: sobe até fora do quadro e emoldura a cena. */
const [TX, TY] = [1010, 312]
const TRUNK = `M${TX - 26} ${TY + 6}C${TX - 16} ${TY - 6} ${TX - 15} ${TY - 60} ${TX - 13} ${TY - 120}C${TX - 12} ${TY - 190} ${TX - 20} ${TY - 260} ${TX - 26} -4H${TX + 20}C${TX + 10} 60 ${TX + 12} 130 ${TX + 15} ${TY - 110}C${TX + 17} ${TY - 50} ${TX + 18} ${TY - 8} ${TX + 32} ${TY + 6}Z`
const LIMBS = join([
  strip([[TX - 10, 96], [TX - 40, 74], [TX - 78, 66], [TX - 128, 34]], 13, 3, 14),
  strip([[TX - 70, 64], [TX - 90, 70], [TX - 112, 70], [TX - 136, 82]], 4.6, 0.7),
  strip([[TX - 96, 54], [TX - 104, 40], [TX - 110, 26], [TX - 108, 8]], 3.6, 0.7),
  strip([[TX + 8, 70], [TX + 40, 56], [TX + 64, 34], [TX + 84, -4]], 11, 4, 14),
  strip([[TX + 48, 48], [TX + 72, 50], [TX + 92, 58], [TX + 118, 54]], 4.4, 0.7),
  strip([[TX + 86, 54], [TX + 96, 62], [TX + 100, 72], [TX + 102, 84]], 1.8, 0.4),
  strip([[TX - 112, 71], [TX - 116, 80], [TX - 122, 88], [TX - 122, 100]], 1.8, 0.4),
  strip([[TX - 14, TY - 30], [TX - 30, TY - 12], [TX - 48, TY - 2], [TX - 74, TY + 6]], 11, 2),
  strip([[TX + 14, TY - 26], [TX + 32, TY - 10], [TX + 54, TY], [TX + 86, TY + 5]], 11, 2),
])
const FURROWS = Array.from({ length: 34 }, (_, k) => {
  const x = TX - 11 + noise(k + 40) * 22
  const y = noise(k + 80) * 270
  return `M${num(x)} ${num(y)}C${num(x - 2)} ${num(y + 12)} ${num(x + 3)} ${num(y + 24)} ${num(x + (noise(k + 120) - 0.5) * 4)} ${num(y + pick(k + 160, 26, 46))}`
}).join('')
// Orelhas-de-pau no tronco, em prateleiras, e as cascas soltas.
const SHELVES = [[-13, 196, 1], [-12.6, 205, 0.8], [-13.6, 188, 0.7], [15, 226, -0.9], [15.4, 235, -0.7]]
export const NEAR_TREE = (
  <g>
    <path d={LIMBS.body} fill="#050907" />
    <path d={TRUNK} fill="url(#graveyard-trunk)" />
    <path d={LIMBS.lit} fill="#4C6551" opacity={0.7} />
    <path d={FURROWS} fill="none" stroke="#010302" strokeWidth={1.6} strokeLinecap="round" />
    <path d={FURROWS} transform="translate(-1 0)" fill="none" stroke="#3E5544" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
    {SHELVES.map(([dx, y, k], i) => (
      <g key={i} transform={`translate(${TX + dx} ${y}) scale(${k} ${Math.abs(k)})`}>
        <path d="M2 0C-4 -5 -11 -3 -12 0C-10 2.4 -3 3 2 2.4Z" fill="#4A5B45" />
        <path d="M2 0C-4 -5 -11 -3 -12 0" fill="none" stroke="#A8BC95" strokeWidth={0.8} />
        <path d="M-10 0.8C-6 -1 -2 -0.6 2 1" fill="none" stroke="#1C271D" strokeWidth={0.6} />
      </g>
    ))}
    {/* Teia entre o galho e o tronco, com o orvalho no fio. */}
    <g fill="none" stroke="#9DB79E" strokeWidth={0.4} opacity={0.55}>
      <path d={[-64, -52, -40, -30].map((dx, k) => `M${TX - 11} ${num(128 - k * 2)}L${TX + dx} ${num(72 + k * 5)}`).join('')} />
      <path d={samples(5).slice(1).map((u) => `M${num(TX - 11 - 53 * u)} ${num(128 - 56 * u)}Q${num(TX - 11 - 36 * u)} ${num(126 - 46 * u)} ${num(TX - 11 - 41 * u)} ${num(126 - 49 * u)}T${num(TX - 11 - 29 * u)} ${num(124 - 42 * u)}T${num(TX - 11 - 19 * u)} ${num(122 - 35 * u)}`).join('')} />
    </g>
    <Spider x={TX - 46} y={79} drop={46} />
  </g>
)

export const TREE_DEFS = (
  <linearGradient id="graveyard-trunk">
    <stop offset="0" stopColor="#26362B" />
    <stop offset=".25" stopColor="#0E1612" />
    <stop offset="1" stopColor="#030504" />
  </linearGradient>
)
