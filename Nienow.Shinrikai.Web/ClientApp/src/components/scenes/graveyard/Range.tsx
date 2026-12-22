import { add, noise, num, polar, samples, type Pt } from '../../battle/art'
import { crest, H, line, pick, poly, RANGE, ridge, W } from './layout'

/*
 * O fundo do vale: a serra distante, com a face de cada pico voltada para a lua acesa e os contrafortes descendo em
 * arestas, a mata de pinheiros em duas fileiras na névoa e, entre elas, a aldeia abandonada em volta da igreja, com uma
 * última janela acesa.
 */

// Encosta quebrada de a até b: n trechos com desvio de até amp na vertical.
const slope = (a: Pt, b: Pt, n: number, amp: number, seed: number) =>
  samples(n).map((u, k): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + (k % n === 0 ? 0 : (noise(seed + k) - 0.5) * 2 * amp)])

/** Pico em (x, y) com os pés a l e r dele: a silhueta, a face ao luar (até a aresta do meio) e os sulcos dela. */
const peak = (x: number, y: number, l: number, r: number, seed: number) => {
  const foot = 226
  const h = foot - y
  const left = slope([x - l, foot], [x, y], 11, h * 0.075, seed)
  const right = slope([x, y], [x + r, foot], 11, h * 0.075, seed + 20)
  const spine = slope([x, y], [x + (r - l) * 0.12 + pick(seed + 40, -8, 8), foot], 8, 0, seed).map(([px, py], k): Pt => [px + (k % 2 ? 1 : -1) * pick(seed + 50 + k, 0.5, 1) * h * 0.085 * Math.min(1, k), py])
  // Contrafortes na sombra: de pontos da aresta para a direita, cada um com a sua lasca de luz.
  const spurs = [2, 3, 5].map((k) => {
    const from = spine[k]
    const to = add(from, polar(h * pick(seed + 70 + k, 0.22, 0.4), 52 + noise(seed + 80 + k) * 14))
    return poly([from, to, add(to, [-h * 0.07, h * 0.05])])
  })
  // Sulcos na face acesa, descendo da encosta esquerda.
  const gullies = [4, 5, 6, 7, 8, 9].map((k) => {
    const from = left[k]
    return poly([add(from, [1.5, 1.5]), add(from, polar(h * pick(seed + 90 + k, 0.2, 0.38), 62)), add(from, [h * 0.055, h * 0.03])])
  })
  return { body: poly([...left, ...right.slice(1)]), lit: poly([...left, ...spine.slice(1)]), spurs: spurs.join(''), gullies: gullies.join(''), edge: line(left) }
}
const PEAKS = [[70, 164, 66, 84, 3], [612, 158, 88, 64, 11], [214, 152, 96, 104, 23], [486, 150, 108, 96, 37], [404, 166, 70, 80, 45], [334, 157, 100, 96, 51]].map(([x, y, l, r, seed]) => peak(x, y, l, r, seed))
const LOW_PEAKS = [[132, 186, 76, 82, 61], [560, 182, 92, 88, 71], [290, 190, 84, 90, 83], [424, 184, 80, 84, 97]].map(([x, y, l, r, seed]) => peak(x, y, l, r, seed))

const range = (peaks: ReturnType<typeof peak>[], fill: string, shine: number) => (
  <g>
    {peaks.map(({ body, lit, spurs, gullies, edge }, k) => (
      <g key={k}>
        <path d={body} fill={fill} />
        <path d={lit} fill="url(#graveyard-face)" opacity={shine} />
        <path d={gullies} fill={fill} opacity={0.55} />
        <path d={spurs} fill="url(#graveyard-face)" opacity={shine * 0.4} />
        <path d={edge} fill="none" stroke="#A8C7A2" strokeWidth={0.6} strokeLinejoin="round" opacity={shine * 0.6} />
      </g>
    ))}
  </g>
)

export const RANGE_LAYER = (
  <g>
    {range(PEAKS, RANGE.far, 0.6)}
    <rect y={150} width={W} height={90} fill="url(#graveyard-mist)" />
    {range(LOW_PEAKS, RANGE.near, 0.42)}
    <rect y={176} width={W} height={70} fill="url(#graveyard-mist)" />
    <path d={ridge(222, 5, 68, 560)} fill={RANGE.near} />
  </g>
)

// Pinheiro: andares de galhos caídos, cada um com a ponta quebrada pelo ruído; lit é só o lado da lua.
const fir = (x: number, y: number, h: number, seed: number) => {
  const tiers = 6
  const side = (dir: number) => Array.from({ length: tiers }, (_, k): Pt[] => {
    const top = y - h + (h * 0.94 * k) / tiers
    const reach = h * 0.19 * ((k + 1) / tiers) * pick(seed + k + dir * 9, 0.75, 1.2)
    return [[x + dir * reach, top + (h / tiers) * 1.15], [x + dir * reach * 0.42, top + h / tiers]]
  }).flat()
  return {
    body: poly([[x, y - h], ...side(1), [x + 0.8, y - 2], [x + 0.8, y + 3], [x - 0.8, y + 3], [x - 0.8, y - 2], ...side(-1).reverse()]),
    lit: line([[x, y - h], ...side(-1)]),
  }
}
// Mata ao longo de y, com clareiras onde o ruído manda; mais alta nos cantos, para emoldurar.
const wood = (y: number, n: number, h: number, seed: number, gap: [number, number]) =>
  samples(n).slice(1, -1).map((u, k) => [u * W + (noise(seed + k) - 0.5) * 7, k] as const)
    .filter(([x]) => x > 8 && x < W - 8 && (x < gap[0] || x > gap[1]))
    .map(([x, k]) => fir(x, y + noise(seed + k + 60) * 5, h * pick(seed + k + 120, 0.6, 1.15), seed + k * 5))
const BACK_WOOD = wood(224, 76, 25, 700, [404, 476])
const FRONT_WOOD = wood(236, 46, 34, 900, [386, 512])

// Casa da aldeia: parede, telhado de duas águas com a empena para a lua e, às vezes, o telhado afundado.
const house = (x: number, y: number, w: number, h: number, fallen = false) => ({
  wall: `M${x} ${y}V${y - h}L${num(x + w * 0.22)} ${num(y - h * 1.75)}L${num(x + w * 0.44)} ${y - h}V${y}Z`,
  side: `M${num(x + w * 0.44)} ${y}V${y - h}H${x + w}V${y}Z`,
  roof: fallen
    ? `M${num(x + w * 0.22)} ${num(y - h * 1.75)}L${num(x + w * 0.5)} ${num(y - h * 1.7)}L${num(x + w * 0.58)} ${num(y - h * 1.25)}L${num(x + w * 0.76)} ${num(y - h * 1.35)}L${num(x + w * 0.84)} ${num(y - h * 1.68)}L${num(x + w * 1.04)} ${y - h}H${num(x + w * 0.44)}Z`
    : `M${num(x + w * 0.22)} ${num(y - h * 1.75)}H${num(x + w * 0.84)}L${num(x + w * 1.04)} ${y - h}H${num(x + w * 0.44)}Z`,
})
const HOUSES = [house(396, 231, 15, 7), house(414, 228, 13, 6, true), house(458, 229, 16, 7), house(478, 233, 14, 6.5, true), house(494, 230, 12, 6)]
const CHURCH_TOWER = 'M432 230V196H442V230Z'
const SPIRE = 'M430.6 196L437 170L443.4 196Z'

export const WOOD_LAYER = (
  <g>
    <path d={BACK_WOOD.map(({ body }) => body).join('')} fill="#263D30" />
    <path d={BACK_WOOD.map(({ lit }) => lit).join('')} fill="none" stroke="#6E9276" strokeWidth={0.5} opacity={0.55} />
    <path d={ridge(228, 4, 85, 610)} fill="#22362B" />
    <g>
      <path d={HOUSES.map(({ side }) => side).join('')} fill="#16241C" />
      <path d={HOUSES.map(({ wall }) => wall).join('')} fill="#4B6853" />
      <path d={HOUSES.map(({ roof }) => roof).join('')} fill="#1E3026" stroke="#5F8067" strokeWidth={0.4} />
      <path d="M399 226.6h2.2v2.2h-2.2ZM461.4 224.8h2.2v2.2h-2.2ZM418 224.6h1.8v1.8h-1.8Z" fill={RANGE.near} />
      <path d={CHURCH_TOWER} fill="url(#graveyard-tower)" />
      <path d={SPIRE} fill="#1A2A21" />
      <path d="M430.6 196L437 170L435.4 196Z" fill="#6B8D70" />
      <path d="M437 170V163.4M435 165.8H439" stroke="#1A2A21" strokeWidth={0.9} />
      {/* Sineira vazada, com o sino contra o céu. */}
      <path d="M434.8 208V202.4A2.2 2.4 0 0 1 439.2 202.4V208Z" fill="#7FA084" />
      <path d="M435.8 206.4C436 204 436.4 203.2 437 203.2S438 204 438.2 206.4Z" fill="#14201A" />
      <path d="M442 230V214H456L459 219V230Z" fill="#1A2A21" />
      <path d="M442 214H456L459 219H442Z" fill="#2E4536" stroke="#5F8067" strokeWidth={0.4} />
      <rect x={483} y={228} width={2} height={2.4} fill="#FFD27A" />
      <circle cx={484} cy={229} r={7} fill="url(#graveyard-candle)" opacity={0.7} />
    </g>
    <rect y={196} width={W} height={56} fill="url(#graveyard-mist)" />
    <path d={ridge(238, 4, 68, 640)} fill="#1D2F25" />
    <path d={FRONT_WOOD.map(({ body }) => body).join('')} fill="#1B2C23" />
    <path d={FRONT_WOOD.map(({ lit }) => lit).join('')} fill="none" stroke="#587A60" strokeWidth={0.6} opacity={0.6} />
    <path d={crest(238, 4, 68, 640)} fill="none" stroke="#587A60" strokeWidth={0.6} opacity={0.5} />
    <rect y={214} width={W} height={H - 214} fill="url(#graveyard-mist)" opacity={0.7} />
  </g>
)

export const RANGE_DEFS = (
  <>
    <linearGradient id="graveyard-face" gradientUnits="userSpaceOnUse" x1="0" y1="138" x2="0" y2="224">
      <stop offset="0" stopColor="#8FB08F" />
      <stop offset="1" stopColor={RANGE.lit} stopOpacity={0.1} />
    </linearGradient>
    <linearGradient id="graveyard-mist" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#8FB292" stopOpacity={0} />
      <stop offset=".75" stopColor="#8FB292" stopOpacity={0.34} />
      <stop offset="1" stopColor="#8FB292" stopOpacity={0.1} />
    </linearGradient>
    {/* Volume de torre redonda ou de quina: aceso no lado da lua, escuro do outro. */}
    <linearGradient id="graveyard-tower">
      <stop offset="0" stopColor="#5E7F67" />
      <stop offset=".3" stopColor="#3A5444" />
      <stop offset="1" stopColor="#15231B" />
    </linearGradient>
    <radialGradient id="graveyard-candle">
      <stop offset="0" stopColor="#FFDF9A" stopOpacity={0.75} />
      <stop offset="1" stopColor="#FFC766" stopOpacity={0} />
    </radialGradient>
  </>
)
