import { Fragment } from 'react'
import { add, noise, polar, pt, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { along, BOUGHS, heading, lens, local, rand, smooth, type Twig } from './branching'
import { bud, cherryLeaf, mapleLeaf, merge, openBloom, sideBloom, type Blade, type Bloom } from './blades'
import { speck, type Season } from './layout'

/**
 * O que pende do galho em cada estação, em três planos: atrás, na sombra da própria copa; no meio; e na frente, onde o
 * sol atravessa a folha.
 */
type Cluster = { stalks: string; flowers: Bloom[][]; shut: string; sheath: string; sprout: string }
// Umbela da somei-yoshino: de uma gema só saem três a cinco flores de cabinho comprido, abertas para todo lado.
const umbel = (p: Pt, dir: number, seed: number): Cluster => {
  const n = 4 + Math.floor(noise(seed) * 3)
  const heads = Array.from({ length: n }, (_, k) => {
    const a = dir + (k * 360) / n + rand(-24, 24, seed + k + 1)
    const c = add(add(p, polar(rand(6, 11.5, seed + k + 11), a)), [0, 2])
    return { a, c, r: rand(6.2, 8.2, seed + k + 21), seed: seed + k * 31, side: noise(seed + k + 41) < 0.24 }
  })
  const flowers = heads.map(({ a, c, r, seed: q, side }) => side ? sideBloom(c, r * 1.1, a, q) : openBloom(c, r, a, rand(0.66, 1, q + 5), q))
  const buds = noise(seed + 7) < 0.45 ? [0, 1].map((k) => {
    const a = rand(40, 140, seed + k + 51)
    const c = add(p, polar(rand(13, 18, seed + k + 53), a))
    return { ...bud(c, 5.4, a), stalk: `M${pt(p)}L${pt(c)}` }
  }) : []
  return {
    stalks: heads.map(({ c }) => `M${pt(p)}Q${pt([(p[0] + c[0]) / 2, (p[1] + c[1]) / 2 - 2])} ${pt(c)}`).join('') + buds.map((b) => b.stalk).join(''),
    flowers: [flowers.filter((_, k) => k % 2 === 0), flowers.filter((_, k) => k % 2)],
    shut: merge(buds, 'shut'),
    sheath: merge(buds, 'sheath'),
    sprout: noise(seed + 8) < 0.3 ? [-26, 20].map((d) => lens(p, rand(9, 14, seed + d), dir + d, 1.7)).join('') : '',
  }
}
const SPRING = BOUGHS.map(({ twigs }) => [0, 1, 2].map((depth) => twigs.filter((t) => t.depth === depth).flatMap((t) =>
  [0.98, 0.4].slice(0, noise(t.seed + 9) < 0.4 ? 2 : 1).map((u, k) => umbel(along(t, u), heading(t, u), t.seed * 3 + k * 97)))))

const PINK = [
  { petals: '#E2AABF', throat: '#CB809E', folds: '#CB809E', rim: '#C587A2' },
  { petals: '#F7D3DF', throat: '#EBA2BA', folds: '#E6ADC0', rim: '#D592AC' },
  { petals: '#FFF3F6', throat: '#F7BECD', folds: '#EFC3D1', rim: '#DFA0B6' },
]
// Os cachos de trás, na sombra, num desenho só; os outros um por um, para cada flor cobrir a de baixo.
const Shade = ({ clusters, ink }: { clusters: Cluster[]; ink: (typeof PINK)[number] }) => {
  const flowers = clusters.flatMap((c) => c.flowers.flat())
  return (
    <g strokeLinecap="round" fill="none">
      <path d={merge(clusters, 'stalks')} stroke="#75803F" strokeWidth="0.9" />
      <path d={merge(clusters, 'sheath') + merge(flowers, 'calyx')} fill="#7E3448" />
      <path d={merge(clusters, 'shut')} fill="#CC7898" />
      <path d={merge(flowers, 'petals')} fill={ink.petals} stroke={ink.rim} strokeWidth="0.5" />
      <path d={merge(flowers, 'throat')} fill={ink.throat} opacity="0.7" />
      <path d={merge(flowers, 'anthers')} stroke="#A8705A" strokeWidth="1.1" />
    </g>
  )
}
function Blossoms({ clusters, depth }: { clusters: Cluster[]; depth: number }) {
  const ink = PINK[depth]
  if (!depth) return <Shade clusters={clusters} ink={ink} />
  return (
    <g strokeLinecap="round" fill="none">
      {clusters.map(({ stalks, flowers, shut, sheath, sprout }, k) => (
        <g key={k}>
          <path d={stalks} stroke="#8C9A4E" strokeWidth="0.9" />
          {sprout && <path d={sprout} fill="#A8944A" />}
          {shut && <path d={shut} fill="#EE8FAE" />}
          {sheath && <path d={sheath} fill="#8E3E4E" />}
          {flowers.map((set, j) => (
            <Fragment key={j}>
              {set.some((f) => f.calyx) && <path d={merge(set, 'calyx')} fill="#9A4054" />}
              <path d={merge(set, 'petals')} fill={j ? ink.petals : mix(ink.petals, PINK[depth - 1].petals, 0.6)} stroke={ink.rim} strokeWidth="0.45" />
              <path d={merge(set, 'throat')} fill={ink.throat} opacity="0.6" />
              <path d={merge(set, 'folds') + merge(set, 'threads')} stroke={ink.folds} strokeWidth="0.45" />
              <path d={merge(set, 'anthers')} stroke="#CF9A52" strokeWidth="1" />
            </Fragment>
          ))}
        </g>
      ))}
    </g>
  )
}

type Leaf = Blade & { tone: number; stem: string; rust: string; c: Pt }
// Folha por folha do ramo: alternas na cerejeira, aos pares no bordo; todas cedem ao peso e apontam para baixo.
const hang = (t: Twig, n: number, make: (p: Pt, dir: number, side: number, seed: number) => Leaf) => Array.from({ length: n }, (_, k) => {
  const u = 0.16 + (0.84 * k) / (n - 1)
  return make(along(t, u), heading(t, u), k === n - 1 ? 0 : k % 2 ? 1 : -1, t.seed * 5 + k * 17)
})
const droop = (deg: number, k: number) => {
  const turn = ((90 - deg + 540) % 360) - 180
  return deg + turn * k
}
const stemmed = (p: Pt, dir: number, len: number) => {
  const c = add(p, polar(len, dir))
  return { c, stem: smooth([p, add(p, polar(len * 0.6, dir - 10)), c]) }
}
const SUMMER = BOUGHS.map(({ twigs }) => [0, 1, 2].map((depth) => twigs.filter((t) => t.depth === depth).flatMap((t) => hang(t, 6, (p, dir, side, seed) => {
  const deg = droop(dir + side * rand(38, 66, seed), rand(0.25, 0.62, seed + 1))
  const { c, stem } = stemmed(p, deg - 8, 4)
  const [len, bend] = [rand(17, 27, seed + 2), rand(-26, 26, seed + 4)]
  const rust = noise(seed + 11) < 0.2 ? [0.3, 0.46, 0.6].map((t, k) => speck(local(c, deg + bend * t, len * t, rand(-2, 2, seed + k + 12)))).join('') : ''
  return { ...cherryLeaf(c, len, deg, rand(0.6, 1, seed + 3), bend, noise(seed + 9) < 0.16 ? rand(0.36, 0.66, seed + 10) : 0), rust, stem, tone: Math.floor(noise(seed + 5) * 3), c }
}))))
// Sombra de folha sobre folha: escurece as que têm outra logo acima, do lado do sol, num plano mais à frente.
const COVERED = SUMMER.map((planes) => planes.map((leaves, depth) => leaves.filter(({ c: [x, y] }, k) =>
  [...leaves.slice(k + 1), ...(planes[depth + 1] ?? [])].some(({ c }) => Math.abs(c[0] + 4 - x) < 6 && c[1] < y && y - c[1] < 13))))
// No bordo a cor avança da ponta do galho (mais sol e frio) para dentro, onde ainda há verde.
const AUTUMN = BOUGHS.map(({ twigs }) => [0, 1, 2].map((depth) => twigs.filter((t) => t.depth === depth).flatMap((t) => hang(t, 7, (p, dir, side, seed) => {
  const deg = droop(dir + side * rand(40, 80, seed), rand(0.3, 0.8, seed + 1))
  const { c, stem } = stemmed(p, deg, rand(6, 11, seed + 6))
  const tone = Math.round(Math.min(5, Math.max(0, t.u * 4.2 + rand(-0.9, 2, seed + 5))))
  return { ...mapleLeaf(c, rand(9.5, 14.5, seed + 2), deg, rand(0.55, 1, seed + 3), rand(-14, 14, seed + 4)), stem, rust: '', c, tone: noise(seed + 8) < 0.08 ? 6 : tone }
}))))

type Ink = { fill: string[]; dim: string[]; veins: string[]; stem: string }
const GREEN: Ink[] = [
  { fill: ['#1F4A26', '#28582A', '#30642E'], dim: ['#193E22', '#204A25', '#285628'], veins: ['#3A6E38', '#447A3C', '#4E8640'], stem: '#5A5A34' },
  { fill: ['#3A7A30', '#4A8E36', '#5CA03C'], dim: ['#2C6429', '#39762D', '#488832'], veins: ['#5E9C44', '#72AE4A', '#86BE52'], stem: '#8A6E3E' },
  { fill: ['#6CAE3E', '#86C248', '#A4D456'], dim: ['#4C9434', '#62A83A', '#7EBC44'], veins: ['#96CA5E', '#AEDA68', '#C8E87E'], stem: '#A88448' },
]
// Do verde ao carmim; o último tom é o verso da folha, fosco e pálido.
const FIRE: Ink[] = [
  { fill: ['#5E6A2C', '#8A7A2A', '#A8682A', '#A24420', '#8C2A1C', '#74181C', '#A86E4A'], dim: ['#4C5826', '#746624', '#8E5624', '#88381C', '#742218', '#601418', '#925E40'], veins: ['#7E8A40', '#A8943C', '#C28238', '#BE5C30', '#A83E2A', '#90282A', '#C08A62'], stem: '#7A3A24' },
  { fill: ['#8E9E3A', '#CCA834', '#E08E2E', '#DA5E24', '#C4351E', '#A01E20', '#CC8E60'], dim: ['#76862E', '#B28E2A', '#C67624', '#BE481E', '#A6281A', '#84161C', '#B47C50'], veins: ['#A2B048', '#DCBC4C', '#F0A446', '#E87438', '#D84E32', '#B4302E', '#E8B482'], stem: '#A44A2A' },
  { fill: ['#B4C24C', '#F4CC4A', '#FFAE3E', '#FA7A2E', '#EA4A26', '#C62A28', '#E8A878'], dim: ['#98A83C', '#DCAE38', '#EC922E', '#E26024', '#CC361E', '#A81E22', '#D09060'], veins: ['#C8D468', '#FFDE72', '#FFC464', '#FF9650', '#F8683E', '#DC4238', '#FFCCA0'], stem: '#C25A32' },
]
function Greenery({ leaves, ink }: { leaves: Leaf[]; ink: Ink }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={merge(leaves, 'stem')} stroke={ink.stem} strokeWidth="1" />
      {/* Folhas vizinhas em levas alternadas: no mesmo path, as nervuras da de baixo apareceriam por cima. */}
      {[0, 1].flatMap((turn) => ink.fill.map((fill, tone) => {
        const own = leaves.filter((l, k) => l.tone === tone && k % 2 === turn)
        return own.length > 0 && (
          <g key={`${turn}-${tone}`}>
            <path d={merge(own, 'fill')} fill={fill} stroke={shade(ink.dim[tone], 0.78)} strokeWidth="0.7" />
            <path d={merge(own, 'dim')} fill={ink.dim[tone]} />
            <path d={merge(own, 'veins')} stroke={ink.veins[tone]} strokeWidth="0.55" />
          </g>
        )
      }))}
    </g>
  )
}

// Sâmaras do bordo: pares de sementes de asas abertas, pendentes de um fio, já secas quando a folha avermelha.
const SAMARAS = BOUGHS.map(({ twigs }) => twigs.filter((t) => noise(t.seed + 12) < 0.3).map((t) => {
  const from = along(t, 0.55)
  const c = add(from, [rand(-3, 3, t.seed), rand(10, 16, t.seed + 13)])
  const wings = [34, 146].map((a) => ({ a: a + rand(-10, 10, t.seed + a), nut: add(c, polar(1.6, a)) }))
  return {
    thread: smooth([from, add(from, [1.5, 6]), c]),
    wing: wings.map(({ a, nut }) => lens(nut, 9.5, a, 1.5, 0.66)).join(''),
    rib: wings.map(({ a, nut }) => `M${pt(nut)}Q${pt(add(nut, polar(5, a - (a < 90 ? 14 : -14))))} ${pt(add(nut, polar(9, a)))}`).join(''),
    nut: wings.map(({ nut }) => `M${pt(nut)}h.1`).join(''),
  }
}))
export const Samaras = ({ bough }: { bough: number }) => (
  <g fill="none" strokeLinecap="round">
    <path d={merge(SAMARAS[bough], 'thread')} stroke="#8A4A2A" strokeWidth="0.7" />
    <path d={merge(SAMARAS[bough], 'wing')} fill="#D8A468" opacity="0.92" />
    <path d={merge(SAMARAS[bough], 'rib')} stroke="#9A5A34" strokeWidth="0.6" />
    <path d={merge(SAMARAS[bough], 'nut')} stroke="#7A3A22" strokeWidth="2.8" />
  </g>
)

export function Foliage({ s, bough, depth }: { s: Season; bough: number; depth: number }) {
  if (s === 0) return <Blossoms clusters={SPRING[bough][depth]} depth={depth} />
  if (s === 1) {
    return (
      <>
        <Greenery leaves={SUMMER[bough][depth]} ink={GREEN[depth]} />
        <path d={merge(COVERED[bough][depth], 'fill')} fill="#0C2A20" opacity={depth ? 0.3 : 0.4} />
        {/* Ferrugem de fim de verão numa folha ou outra. */}
        <path d={merge(SUMMER[bough][depth], 'rust')} stroke="#7A5A2A" strokeWidth="1.1" strokeLinecap="round" fill="none" />
      </>
    )
  }
  if (s === 2) return <Greenery leaves={AUTUMN[bough][depth]} ink={FIRE[depth]} />
  return null
}
