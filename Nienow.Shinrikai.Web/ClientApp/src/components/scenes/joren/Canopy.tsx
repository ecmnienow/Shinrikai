import { add, noise, polar, pt, samples, type Pt } from '../../battle/art'
import { clump, frond, maple } from './foliage'
import { BARK, join, MAPLE, pick, strip } from './layout'

/*
 * A mata que coroa os paredões: carvalhos de folha perene (kashi) e um bordo que se debruça sobre a boca da queda, com
 * as primeiras folhas viradas. Cada copa é um punhado de moitas iluminadas pela lua, com os galhos aparecendo entre elas;
 * da beirada pendem raízes e samambaias.
 */
type Tint = [dark: string, base: string, lit: string, rim: string]
const KASHI: Tint = ['#070D0D', '#13221D', '#2C4636', '#6F9076']
const KEYAKI: Tint = ['#0A1311', '#1B2E24', '#3F5B41', '#94AE80']
const DISTANT: Tint = ['#141D2A', '#1F2C38', '#33485A', '#5E7C92']

// Copa: centro, raio e tinta de cada moita, de trás para a frente.
const CROWNS: [Pt, number, Tint][] = [
  [[8, 6], 17, DISTANT], [[38, 0], 16, DISTANT], [[66, 6], 13, DISTANT], [[146, 6], 14, DISTANT], [[176, 0], 17, DISTANT], [[206, 10], 12, DISTANT],
  [[-2, 24], 17, KASHI], [[20, 12], 15, KEYAKI], [[74, 21], 10, KASHI], [[52, 10], 15, KASHI], [[30, 27], 13, KASHI], [[60, 26], 11, KEYAKI], [[8, 34], 11, KASHI],
  [[156, 14], 13, KASHI], [[172, 22], 13, KEYAKI], [[192, 12], 15, KASHI], [[214, 24], 10, KEYAKI], [[203, 29], 11, KASHI], [[184, 33], 9, KASHI],
]
const MASSES = CROWNS.map(([c, r, tint], k) => ({ tint, ...clump(c, r, tint === DISTANT ? 4 : 3.2, 40 + k * 400) }))

const BRANCHES = join([
  strip([[14, 46], [12, 34], [20, 22], [30, 8]], 3.2, 1), strip([[14, 34], [6, 26], [2, 18], [-4, 12]], 2, 0.8),
  strip([[62, 40], [58, 30], [50, 20], [44, 6]], 3, 1), strip([[59, 32], [66, 26], [70, 20], [78, 14]], 2, 0.7),
  strip([[168, 42], [168, 30], [160, 20], [152, 8]], 3, 1), strip([[168, 30], [178, 24], [188, 16], [196, 6]], 2.4, 0.8),
  strip([[206, 50], [204, 38], [208, 28], [216, 18]], 2.4, 0.8),
])
// Raízes que perderam a terra e descem pela face da pedra.
const ROOTS = join([
  strip([[26, 34], [22, 52], [30, 66], [25, 92]], 1.8, 0.4), strip([[29, 40], [36, 54], [33, 70], [39, 84]], 1.3, 0.3),
  strip([[70, 32], [66, 46], [73, 58], [70, 78]], 1.5, 0.3), strip([[54, 34], [56, 46], [50, 56], [53, 70]], 1.1, 0.3),
  strip([[158, 32], [155, 50], [163, 66], [158, 96]], 1.8, 0.4), strip([[161, 42], [168, 56], [165, 72], [171, 82]], 1.2, 0.3),
  strip([[194, 38], [198, 54], [192, 68], [196, 88]], 1.4, 0.3),
])

// O bordo nasce no paredão direito e se debruça para a esquerda, na frente da água.
const BOUGH: Pt[] = [[152, 34], [140, 14], [120, 14], [101, 25]]
const TWIGS: Pt[][] = [BOUGH, [[132, 17], [124, 22], [118, 27], [109, 31]], [[139, 17], [134, 26], [130, 31], [124, 37]], [[116, 17], [108, 14], [100, 15], [92, 19]]]
const SPRAYS: [Pt, number, number][] = [[[100, 24], 10, 20], [[109, 31], 8, 15], [[124, 36], 9, 18], [[91, 18], 8, 14], [[117, 17], 11, 22], [[133, 22], 10, 22], [[145, 13], 12, 26], [[129, 8], 11, 22]]
const LEAVES = SPRAYS.flatMap(([c, r, n], i) => Array.from({ length: n }, (_, k): [string, number] => {
  const s = 7000 + i * 60 + k
  const p = add(c, polar(r * Math.sqrt(noise(s)), noise(s + 20) * 360))
  return [maple(p, pick(s + 30, 2.6, 4.2), pick(s + 40, 50, 130)), noise(s + 50)]
}))
const shades: [string, number, number][] = [[MAPLE.dark, 0, 0.3], [MAPLE.base, 0.3, 0.6], [MAPLE.lit, 0.6, 0.86], [MAPLE.gold, 0.86, 1]]

const FERNS = samples(17).map((u, k) => {
  const x = u < 0.5 ? 2 + u * 2 * 76 : 138 + (u - 0.5) * 2 * 72
  return frond([x, 36 + noise(k + 7600) * 8], noise(k + 7620) < 0.5 ? -1 : 1, pick(k + 7640, 12, 22), 7660 + k)
})

export const CANOPY = (
  <g>
    <path d={ROOTS.body} fill={BARK.dark} />
    <path d={ROOTS.lit} fill={BARK.lit} opacity={0.75} />
    <path d={FERNS.map((f) => f.pinnae).join('')} fill="#2C4630" />
    <path d={FERNS.filter((_, k) => k % 3 === 0).map((f) => f.pinnae).join('')} fill="#5C7F4C" />
    <path d={FERNS.map((f) => f.rib).join('')} fill="none" stroke="#8FA868" strokeWidth={0.35} opacity={0.7} />
    {MASSES.slice(0, 6).map(({ dark, base, lit, rim, tint }, k) => (
      <g key={k}>{[dark, base, lit, rim].map((d, i) => <path key={i} d={d} fill={tint[i]} />)}</g>
    ))}
    <path d={BRANCHES.body} fill={BARK.dark} />
    <path d={BRANCHES.lit} fill={BARK.lit} opacity={0.6} />
    {MASSES.slice(6).map(({ dark, base, lit, rim, tint }, k) => (
      <g key={k}>{[dark, base, lit, rim].map((d, i) => <path key={i} d={d} fill={tint[i]} />)}</g>
    ))}
  </g>
)

/** O galho do bordo passa na frente da boca da queda, por isso é desenhado depois da água. */
export const MAPLE_BOUGH = (
  <g>
    <path d={TWIGS.map((c) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`).join('')} fill="none" stroke={BARK.dark} strokeWidth={1.1} strokeLinecap="round" />
    <path d={strip(BOUGH, 2.6, 0.8).body} fill={BARK.dark} />
    <path d={strip(BOUGH, 2.6, 0.8).lit} fill={BARK.lit} />
    {shades.map(([fill, a, b]) => <path key={fill} d={LEAVES.filter(([, u]) => u >= a && u < b).map(([d]) => d).join('')} fill={fill} />)}
  </g>
)
