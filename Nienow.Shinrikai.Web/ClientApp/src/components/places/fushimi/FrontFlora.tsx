import { add, noise, polar, pt, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { disc, lens, rand, smooth } from './branching'
import { daisy, merge, roundLeaf } from './blades'
import { violet } from './ferns'
import { PALETTE, SNOW, SNOW_SHADE, speck, type Season } from './layout'

/** Flores rasteiras do primeiro plano, uma espécie por estação, nos mesmos lugares da beira do caminho. */
const SPOTS: { at: Pt; k: number }[] = [{ at: [276, 717], k: 0.95 }, { at: [240, 722], k: 0.8 }, { at: [1140, 719], k: 0.92 }, { at: [1106, 722], k: 0.72 }]

// Primavera: sumire, com as folhas em coração de cabo comprido na base.
const VIOLETS = SPOTS.map(({ at: [x, y], k }, i) => {
  const seed = 8800 + i * 40
  return {
    blooms: Array.from({ length: 5 }, (_, j) => violet([x + (j - 2) * 4 * k, y], rand(14, 25, seed + j) * k, (j - 2) * 3.4 + rand(-2, 2, seed + j + 9), seed + j)),
    leaves: Array.from({ length: 7 }, (_, j) => roundLeaf([x + (j - 3) * 5.6 * k + rand(-2, 2, seed + j + 20), y - rand(2, 9, seed + j + 21)], rand(5, 7, seed + j + 22) * k, -90 + (j - 3) * 24, 0.7, 6)),
  }
})
const Violets = () => (
  <>
    {VIOLETS.map(({ blooms, leaves }, k) => (
      <g key={k}>
        <path d={merge(leaves, 'fill')} fill="#4E7E38" stroke="#2E5226" strokeWidth="0.5" />
        <path d={merge(leaves, 'dim')} fill="#3C6830" />
        <path d={merge(leaves, 'veins')} stroke="#8EB860" strokeWidth="0.5" />
        <path d={merge(blooms, 'stem')} stroke="#6E8A44" strokeWidth="1" />
        <path d={merge(blooms, 'top')} fill="#6A48A8" />
        <path d={merge(blooms, 'side')} fill="#8460C4" />
        <path d={merge(blooms, 'lip')} fill="#9E7CDA" />
        <path d={merge(blooms, 'lines')} stroke="#42247E" strokeWidth="0.5" />
        <path d={merge(blooms, 'eye')} stroke="#FFF4C8" strokeWidth="1.8" />
      </g>
    ))}
  </>
)

// Verão: tsuyukusa, duas pétalas azuis em orelha sobre a bráctea dobrada, os estames amarelos e a folha de bambu.
const DAYFLOWERS = SPOTS.flatMap(({ at: [x, y], k }, i) => Array.from({ length: 4 }, (_, j) => {
  const seed = 8960 + i * 30 + j
  const base: Pt = [x + (j - 1.5) * 7 * k, y]
  const c: Pt = add(base, [(j - 1.5) * 5 + rand(-3, 3, seed), -rand(16, 28, seed + 7) * k])
  const joint = (t: number): Pt => [base[0] + (c[0] - base[0]) * t, base[1] + (c[1] - base[1]) * t]
  return {
    stem: smooth([base, add(joint(0.5), [-2, 0]), c]),
    leaves: [0.15, 0.42, 0.7].map((t, n) => lens(joint(t), rand(12, 17, seed + n) * k, n % 2 ? -28 : -152, 2.1 * k)).join(''),
    ribs: [0.15, 0.42, 0.7].map((t, n) => `M${pt(joint(t))}L${pt(add(joint(t), polar(11 * k, n % 2 ? -28 : -152)))}`).join(''),
    ears: [-128, -52].map((a) => disc(add(c, polar(3.3 * k, a)), 2.9 * k, 0.95)).join(''),
    folds: [-128, -52].map((a) => `M${pt(c)}L${pt(add(c, polar(5 * k, a)))}`).join(''),
    bract: lens(add(c, [-4 * k, 1.4]), 8 * k, 8, 1.6 * k),
    anthers: [70, 95, 120].map((a) => speck(add(c, polar(3.6 * k, a)))).join('') + speck(add(c, [0, -1])),
  }
}))
const Dayflowers = () => (
  <>
    <path d={merge(DAYFLOWERS, 'stem')} stroke="#5C8A3C" strokeWidth="1.3" />
    <path d={merge(DAYFLOWERS, 'leaves')} fill="#4C8A38" stroke="#2C5C28" strokeWidth="0.5" />
    <path d={merge(DAYFLOWERS, 'ribs')} stroke="#94C868" strokeWidth="0.5" />
    <path d={merge(DAYFLOWERS, 'ears')} fill="#3C6CE0" stroke="#2648A8" strokeWidth="0.4" />
    <path d={merge(DAYFLOWERS, 'folds')} stroke="#7EA4FA" strokeWidth="0.6" />
    <path d={merge(DAYFLOWERS, 'bract')} fill="#76AE50" />
    <path d={merge(DAYFLOWERS, 'anthers')} stroke="#FFD64A" strokeWidth="1.4" />
  </>
)

// Outono: tsuwabuki, as margaridas amarelas em cacho na haste alta, sobre as folhas de FrontMould.
const LEOPARDS = SPOTS.map(({ at: [x, y], k }, i) => {
  const seed = 9100 + i * 50
  const heads = Array.from({ length: 5 }, (_, j) => {
    const c: Pt = [x + (j - 2) * 7 * k + rand(-1.5, 1.5, seed + j + 20), y - (38 - Math.abs(j - 2) * 4 + rand(-3, 3, seed + j + 21)) * k]
    return { ...daisy(c, rand(5, 6.4, seed + j + 22) * k, 0.72, seed + j), stalk: smooth([[x, y - 16 * k], [c[0], c[1] + 9 * k], c]) }
  })
  return { heads, stem: `M${pt([x, y])}L${pt([x, y - 17 * k])}` }
})
const Leopards = () => (
  <>
    {LEOPARDS.map(({ heads, stem }, k) => (
      <g key={k}>
        <path d={stem + merge(heads, 'stalk')} stroke="#8A8A48" strokeWidth="1.2" />
        <path d={merge(heads, 'rays')} fill="#FFD038" stroke="#D8981C" strokeWidth="0.4" />
        <path d={merge(heads, 'core')} fill="#D8821E" />
      </g>
    ))}
  </>
)

// Inverno: yabukōji, arbusto de um palmo com a roda de folhas serrilhadas e as bagas vermelhas penduradas embaixo.
const ARDISIAS = SPOTS.flatMap(({ at: [x, y], k }, i) => [-1, 0, 1].map((j) => {
  const seed = 9320 + i * 30 + j * 7
  const c: Pt = [x + j * 13 * k, y - (19 - Math.abs(j) * 6) * k]
  const wheel = Array.from({ length: 6 }, (_, n) => ({ a: -168 + n * 31 + rand(-7, 7, seed + n), len: rand(10, 14, seed + n + 9) * k }))
  const berries = [0, 1, 2].map((n): Pt => add(c, [(n - 1) * 4.6 * k, rand(5, 8.5, seed + n + 20) * k]))
  return {
    stem: `M${pt([x + j * 5, y + 2])}L${pt(c)}` + berries.map((b) => `M${pt(c)}L${pt(b)}`).join(''),
    leaves: wheel.map(({ a, len }) => lens(c, len, a, len * 0.17)).join(''),
    ribs: wheel.map(({ a, len }) => `M${pt(c)}L${pt(add(c, polar(len * 0.86, a)))}`).join(''),
    snow: wheel.filter((_, n) => noise(seed + n + 40) < 0.6).map(({ a, len }) => lens(add(add(c, polar(len * 0.2, a)), [0, -1.2]), len * 0.66, a, len * 0.12)).join(''),
    berries: berries.map((b) => disc(b, 2.3 * k)).join(''),
    glint: berries.map((b) => speck(add(b, [-0.8 * k, -0.8 * k]))).join(''),
  }
}))
const Ardisias = () => (
  <>
    <path d={merge(ARDISIAS, 'stem')} stroke="#6A4A38" strokeWidth="1.1" />
    <path d={merge(ARDISIAS, 'berries')} fill="#D0202A" stroke="#7E1018" strokeWidth="0.5" />
    <path d={merge(ARDISIAS, 'glint')} stroke="#FFD0C8" strokeWidth="1" />
    <path d={merge(ARDISIAS, 'leaves')} fill="#3A5E3C" stroke="#1E3626" strokeWidth="0.5" />
    <path d={merge(ARDISIAS, 'ribs')} stroke="#7E9C70" strokeWidth="0.5" />
    <path d={merge(ARDISIAS, 'snow')} transform="translate(0.4 1)" fill={SNOW_SHADE} />
    <path d={merge(ARDISIAS, 'snow')} fill={SNOW} />
  </>
)
const BLOOMS = [Violets, Dayflowers, Leopards, Ardisias]
export function Flora({ s }: { s: Season }) {
  const Bloom = BLOOMS[s]
  return <Bloom />
}

/** Cores da folhagem rasteira na estação: sombra, corpo e luz. */
export const herb = (s: Season) => {
  const base = mix(PALETTE.moss[s], '#3E6A34', 0.45)
  return [shade(base, 0.6), shade(base, 0.86), mix(base, PALETTE.light[s], 0.28)]
}
