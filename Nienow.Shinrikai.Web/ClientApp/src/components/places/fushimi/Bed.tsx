import { at, blob, noise, polar, pt, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { limb } from '../kinkakuji/trees'
import { face, on, p3, PALETTE, px, SNOW, SNOW_SHADE, speck, type P3, type Season } from './layout'
import { crust, stoneTones } from './stone'
import { LEAF, Tree } from './Trees'

/** Canteiro da esquerda: a guia de granito em curva, o musgo em almofadas, as raízes, as moitas podadas e o arvoredo. */
const KERB: Pt[] = [[-20, 37], [-17.2, 27], [-13.6, 19.5], [-9.6, 12.5]]
const RISE = 0.24
// Ponto do canteiro: t ao longo da guia, d metros para dentro dele e y de altura.
const bed = (t: number, d: number, y = RISE): P3 => {
  const [x, z] = at(KERB, t)
  return [x - d * 0.86, y, z + d * 0.34]
}
const spot = (t: number, d: number, y?: number) => p3(bed(t, d, y))

const STONES = Array.from({ length: 24 }, (_, k) => {
  const [a, b, h] = [k / 24, (k + 1) / 24 - 0.0025, RISE + (noise(k + 12000) - 0.5) * 0.016]
  return {
    top: face([bed(a, 0, h), bed(b, 0, h), bed(b, 0.46, h), bed(a, 0.46, h)]),
    side: face([bed(a, 0, 0), bed(b, 0, 0), bed(b, 0, h), bed(a, 0, h)]),
    lip: `M${pt(spot(a, 0, h))}L${pt(spot(b, 0, h))}`,
    tone: k % 3,
  }
})
const join = (key: 'top' | 'side' | 'lip', tone?: number) => STONES.filter((c) => tone === undefined || c.tone === tone).map((c) => c[key]).join('')

const SOIL = `M-20 470L${pt(spot(0, 1.4))}L${Array.from({ length: 13 }, (_, k) => pt(spot(k / 12, 0.3))).join('L')}L-60 640L-60 470Z`
const CUSHIONS = Array.from({ length: 70 }, (_, k) => {
  const [t, d] = [noise(k + 12100), 0.5 + noise(k + 12101) * 6]
  const c = bed(t, d)
  return { c: p3(c), r: px(c[2]) * (0.35 + noise(k + 12102) * 0.45), seed: 12200 + k * 13 }
}).sort((a, b) => a.c[1] - b.c[1])
const cushions = (k: number, dy: number) => CUSHIONS.map(({ c: [x, y], r, seed }) => blob([x - r * (1 - k) * 0.5, y - r * dy], r * k, r * 0.34 * k, seed, 0.4)).join('')
const NAP = Array.from({ length: 170 }, (_, k) => speck(spot(noise(k + 13200), 0.4 + noise(k + 13201) * 6))).join('')

// Raízes que afloram do pé das duas árvores e mergulham no musgo.
const TREES: P3[] = [[-19.6, 0, 33], [-19.5, 0, 25]]
const ROOTS = TREES.flatMap((p, i) => Array.from({ length: 6 }, (_, k): { c: Pt[]; r: number } => {
  const [[x, y], u] = [p3(p), px(p[2])]
  const a = i ? 96 + k * 16 : 34 + k * 27
  const len = u * (0.9 + noise(i * 9 + k + 13400) * 0.8)
  const tip: Pt = [x + polar(len, a)[0], y + polar(len, a)[1] * 0.32]
  return { c: [[x + polar(u * 0.14, a)[0], y - u * 0.2], [x + (tip[0] - x) * 0.35, y - u * 0.02], [x + (tip[0] - x) * 0.6, y + (tip[1] - y) * 0.9 - u * 0.06], tip], r: u * 0.11 }
}))

// Moitas de azaleia (satsuki) podadas em domo, assentadas atrás da guia.
const BUSHES = [[0.02, 1.1, 0.75], [0.14, 1.5, 0.95], [0.27, 1.1, 0.8], [0.4, 1.7, 1.05], [0.55, 1.2, 0.9], [0.68, 1.6, 1]].map(([t, d, r], k) => {
  const p = bed(t, d)
  return { foot: p3(p), u: px(p[2]) * r, seed: 13600 + k * 40 }
})
const dome = ([x, y]: Pt, u: number, seed: number, k = 1, dx = 0, dy = 0) =>
  blob([x + dx * u, y - (0.52 + dy) * u], u * 1.02 * k, u * 0.6 * k, seed, 0.2)
// Folhagem em tufos de três folhas que abrem do raminho; a orla do domo se desfaz neles em vez de fechar numa curva lisa.
const trio = ([x, y]: Pt, r: number, seed: number) => [-62, 0, 62].map((a) => {
  const deg = a + (noise(seed) - 0.5) * 80
  const p = (k: number, d: number) => {
    const [dx, dy] = polar(r * k, deg + d)
    return pt([x + dx, y + dy])
  }
  return `M${pt([x, y])}C${p(0.45, -52)} ${p(0.86, -26)} ${p(1, 0)}C${p(0.86, 26)} ${p(0.45, 52)} ${pt([x, y])}Z`
}).join('')
const leaves = (n: number, seed: number, reach: number, up: number, size: number) => BUSHES.map(({ foot: [x, y], u, seed: b }) => Array.from({ length: n }, (_, k) => {
  const [a, r] = [noise(b + seed + k * 1.3) * Math.PI * 2, Math.sqrt(noise(b + seed + k * 1.3 + 0.4)) * reach]
  return trio([x + (Math.cos(a) * r - up * 0.5) * u, y - (0.5 + up) * u + Math.sin(a) * r * 0.56 * u], u * size * (0.7 + noise(b + seed + k) * 0.6), b + seed + k)
}).join('')).join('')
const RUFF = BUSHES.map(({ foot: [x, y], u, seed }) => Array.from({ length: 34 }, (_, k) => {
  const a = Math.PI * (1 + (k + noise(seed + k + 0.7)) / 34)
  return trio([x + Math.cos(a) * u * 0.96, y - 0.52 * u + Math.sin(a) * u * 0.55], u * 0.15, seed + k + 60)
}).join('')).join('')
const FOLIAGE = [leaves(96, 100, 1, 0, 0.13), leaves(84, 300, 0.9, 0.08, 0.12), leaves(62, 500, 0.74, 0.17, 0.11), leaves(36, 700, 0.52, 0.28, 0.1)]
// Satsuki na primavera e a segunda flor, rala, do verão; no outono parte da folha avermelha; no frio, bagas de manryō.
const BLOOMS = BUSHES.flatMap(({ foot: [x, y], u, seed }) => Array.from({ length: 22 }, (_, k) => {
  const [a, r] = [noise(seed + k + 900) * Math.PI * 2, Math.sqrt(noise(seed + k + 900.4)) * 0.84]
  return { c: [x + (Math.cos(a) * r - 0.06) * u, y - 0.6 * u + Math.sin(a) * r * 0.5 * u] as Pt, r: u * (0.062 + noise(seed + k + 901) * 0.024), k }
}))
const petals = (list: typeof BLOOMS, scale: number) => list.map(({ c: [x, y], r, k }) => [0, 72, 144, 216, 288].map((a) => {
  const [px0, py0] = polar(r * 0.72, a + k * 23)
  return blob([x + px0, y + py0 * 0.8], r * 0.44 * scale, r * 0.38 * scale, k * 7 + a, 0.2)
}).join('')).join('')

// Ryūnohige, o capim escuro que arremata a guia: lâminas em arco, para os dois lados.
const TUFTS = Array.from({ length: 30 }, (_, k) => {
  const p = bed(0.03 + k * 0.031, 0.62 + noise(k + 15600) * 0.3)
  return { c: p3(p), u: px(p[2]) * (0.3 + noise(k + 15601) * 0.16), k }
})
const BERRIES = TUFTS.filter(({ k }) => k % 3 === 1).map(({ c: [x, y], u, k }) => [0, 1, 2, 3, 4].map((i) => blob([x + (noise(k * 5 + i + 23000) - 0.5) * u * 0.7, y - u * (0.35 + noise(k * 5 + i + 23001) * 0.3)], u * 0.085, u * 0.085, 23100 + k * 60 + i * 13, 0.1)).join('')).join('')
const blades = (part: number, lift = 0) => TUFTS.map(({ c: [x, y], u, k }) => Array.from({ length: 11 }, (_, i) => {
  if (i % 2 !== part) return ''
  const [t, h] = [(i / 10) * 2 - 1, 0.7 + noise(k * 11 + i + 15700) * 0.5]
  return `M${pt([x + t * u * 0.2, y - lift])}Q${pt([x + t * u * 0.5, y - u * h - lift])} ${pt([x + t * u * 1.15, y - u * h * (0.75 - Math.abs(t) * 0.5) - lift])}`
}).join('')).join('')

export function Bed({ s }: { s: Season }) {
  const t = stoneTones(s)
  const [moss, sun] = [PALETTE.moss[s], PALETTE.light[s]]
  const leaf = LEAF.kashi[s]
  const bark = PALETTE.trunk[s]
  const snowy = on(s, 3)
  return (
    <g strokeLinecap="round">
      <path d={SOIL} fill={shade(moss, 0.72)} />
      <path d={cushions(1.06, -0.05)} fill={shade(moss, 0.58)} opacity="0.6" />
      <path d={cushions(1, 0.04)} fill={moss} />
      <path d={cushions(0.62, 0.12)} fill={mix(moss, sun, 0.28)} opacity="0.75" />
      <path d={NAP} stroke={mix(moss, sun, 0.45)} strokeWidth="1.3" opacity="0.7" />
      {s === 2 && ['#C8381E', '#EE8A2C'].map((ink, k) => <path key={ink} d={Array.from({ length: 60 }, (_, i) => speck(spot(noise(i + k * 90 + 14000), 0.5 + noise(i + k * 90 + 14001) * 5))).join('')} stroke={ink} strokeWidth="3" />)}
      {s === 0 && <path d={Array.from({ length: 80 }, (_, i) => speck(spot(noise(i + 14200), 0.5 + noise(i + 14201) * 5))).join('')} stroke="#FBDCE4" strokeWidth="2.4" />}
      <path d={cushions(0.9, 0.1)} fill={SNOW} opacity={snowy * 0.92} />
      <Tree s={s} foot={p3([-24, 0, 39])} h={210} seed={4100} sp="kashi" far={0.16} />
      <path d={ROOTS.map(({ c, r }) => limb(c.map(([x, y]): Pt => [x + 1, y + 1.6]), r, 0.6)).join('')} fill="#1E1A28" opacity="0.35" />
      <path d={ROOTS.map(({ c, r }) => limb(c, r, 0.5)).join('')} fill={shade(bark, 0.8)} />
      <path d={ROOTS.map(({ c, r }) => limb(c.map(([x, y]): Pt => [x - 0.6, y - r * 0.4]), r * 0.35, 0.3)).join('')} fill={s === 3 ? SNOW : mix(bark, sun, 0.4)} />
      <Tree s={s} foot={p3(TREES[0])} h={225} seed={4200} sp="sakura" far={0.06} />
      <Tree s={s} foot={p3(TREES[1])} h={250} seed={4300} sp="maple" />
      {/* Moitas: a sombra no musgo, a saia escura, o domo e a calota acesa. */}
      <path d={BUSHES.map(({ foot: [x, y], u, seed }) => blob([x + u * 0.3, y], u * 1.2, u * 0.2, seed, 0.2)).join('')} fill="#17141E" opacity="0.4" />
      <path d={BUSHES.map(({ foot, u, seed }) => dome(foot, u, seed)).join('') + RUFF} fill={shade(leaf, 0.5)} />
      <path d={BUSHES.map(({ foot, u, seed }) => dome(foot, u, seed + 5, 0.86, -0.08, 0.1)).join('')} fill={shade(leaf, 0.82)} />
      <path d={BUSHES.map(({ foot, u, seed }) => dome(foot, u, seed + 11, 0.56, -0.2, 0.24)).join('')} fill={mix(leaf, sun, 0.12)} />
      <path d={blades(0)} fill="none" stroke={shade(LEAF.kashi[s], 0.45)} strokeWidth="1.7" />
      <path d={blades(1)} fill="none" stroke={shade(LEAF.kashi[s], 0.85)} strokeWidth="1.3" />
      <path d={blades(1, 1.4)} fill="none" stroke={SNOW} strokeWidth="1.3" opacity={snowy} />
      {/* Folhas da sombra para a luz: cada camada mais alta, mais à esquerda e mais clara. */}
      <path d={FOLIAGE[0]} fill={shade(leaf, 0.62)} />
      <path d={FOLIAGE[1]} fill={shade(leaf, 0.98)} />
      <path d={FOLIAGE[2]} fill={mix(leaf, sun, 0.24)} />
      <path d={FOLIAGE[3]} fill={mix(leaf, sun, 0.5)} />
      {s < 2 && <path d={petals(BLOOMS.filter(({ k }) => s === 0 || k % 4 === 0), 1.25)} fill="#9A2E62" opacity="0.7" />}
      {s < 2 && <path d={petals(BLOOMS.filter(({ k }) => s === 0 || k % 4 === 0), 1)} fill={s === 0 ? '#E86A9C' : '#F2A0B8'} />}
      {s < 2 && <path d={BLOOMS.filter(({ k }) => s === 0 || k % 4 === 0).map(({ c: [x, y], r }) => speck([x - r * 0.2, y - r * 0.2])).join('')} stroke="#A02C5C" strokeWidth="1" />}
      {s === 2 && <path d={BLOOMS.map(({ c, r, k }) => trio(c, r * 1.7, k * 5)).join('')} fill="#A83E24" />}
      {s === 2 && <path d={BLOOMS.filter(({ k }) => k % 3 === 0).map(({ c: [x, y], r, k }) => trio([x - 1.4, y - 1.6], r * 1.3, k * 5)).join('')} fill="#E08A3C" />}
      {s > 1 && <path d={BERRIES} fill="#C4261E" />}
      <path d={BUSHES.map(({ foot, u, seed }) => dome(foot, u, seed + 17, 0.7, -0.06, 0.27)).join('')} fill={SNOW_SHADE} opacity={snowy} />
      <path d={BUSHES.map(({ foot, u, seed }) => dome(foot, u, seed + 17, 0.62, -0.12, 0.33)).join('')} fill={SNOW} opacity={snowy} />
      {/* Guia: a face na sombra, o tampo ao sol e a aresta gasta. */}
      <path d={`M${pt(spot(0, 0, 0))}${Array.from({ length: 12 }, (_, k) => `L${pt(spot((k + 1) / 12, 0, 0))}`).join('')}`} fill="none" stroke="#1E1A28" strokeWidth="5" opacity="0.28" />
      {[t.shade, mix(t.half, t.shade, 0.8), mix(t.shade, t.deep, 0.2)].map((ink, k) => <path key={ink} d={join('side', k)} fill={ink} />)}
      {[t.base, mix(t.base, t.lit, 0.4), mix(t.base, t.half, 0.6)].map((ink, k) => <path key={ink} d={join('top', k)} fill={ink} />)}
      <path d={join('lip')} fill="none" stroke={t.lit} strokeWidth="1.2" />
      <path d={Array.from({ length: 26 }, (_, k) => crust(spot(noise(k + 14400), 0.42), 6 + noise(k + 14401) * 7, 2 + noise(k + 14402) * 1.6, 14500 + k * 150, 9)).join('')} fill={s === 3 ? SNOW : moss} />
      {s === 3 && <path d={STONES.map((c, k) => (k % 5 === 3 ? '' : c.top)).join('')} fill={SNOW} />}
    </g>
  )
}
