import { Fragment } from 'react'
import { blob, noise, num, pt, shade, type Pt } from '../../battle/art'
import { mix, seg } from '../fluelen/draw'
import { airy, PALETTE, SNOW, SNOW_SHADE, speck, tuft, type Season } from './layout'
import { line, samples, sink, times, type Sink } from './Trail'
import { gloss, sprout, veins } from './LeafDetail'
import { inks } from './Forest'
import { LEAF } from './Trees'
import { DRAW } from './species'

/**
 * As plantas que ladeiam o túnel, folha por folha: azaleia podada em almofada (tsutsuji), carvalho sempre-verde (kashi),
 * aoki de folha larga e fruto vermelho, bambu-anão (sasa), hortênsia (ajisai), samambaia, bordo novo e o cedro (sugi).
 * Cada moita é um punhado de lóbulos; a folha escolhe o tom pela face do lóbulo em que nasce, e daí vem o volume.
 */
export type Kind = 'azalea' | 'kashi' | 'aoki' | 'sasa' | 'ajisai' | 'momiji' | 'fern' | 'sugi'
/** base: o pé da planta na tela; u: px por metro; w: meia largura e h: altura, em metros. */
export type Plant = { kind: Kind; base: Pt; u: number; w: number; h: number; seed: number; far?: number; dim?: number }

const GREEN: Record<Kind, string[]> = {
  azalea: ['#7C9E46', '#4E8036', '#A2703A', '#70694A'],
  kashi: LEAF.kashi,
  aoki: ['#4C8440', '#377232', '#467234', '#446A46'],
  sasa: ['#83A44E', '#5E9438', '#8E9646', '#76865A'],
  ajisai: ['#8CB850', '#4C8C3E', '#B09C42', '#8A765C'],
  momiji: ['#A8CC58', '#5E9A3C', '#D8401E', '#8A7468'],
  fern: ['#86B44E', '#4F903A', '#AC9440', '#7C7448'],
  sugi: LEAF.sugi,
}
// Comprimento da folha (m), largura em relação a ele, quantas saem de cada broto, em que leque, e a menor na tela (px).
const LEAFAGE: Record<Exclude<Kind, 'sugi'>, { len: number; wide: number; n: number; fan: number; min: number; thick: number }> = {
  azalea: { len: 0.05, wide: 0.44, n: 3, fan: 1.1, min: 3.6, thick: 0.8 },
  kashi: { len: 0.1, wide: 0.4, n: 3, fan: 0.8, min: 3.8, thick: 0.8 },
  aoki: { len: 0.17, wide: 0.42, n: 5, fan: 1.5, min: 4, thick: 0.62 },
  sasa: { len: 0.24, wide: 0.17, n: 4, fan: 0.95, min: 5, thick: 0.8 },
  ajisai: { len: 0.15, wide: 0.74, n: 3, fan: 1.2, min: 4, thick: 0.66 },
  momiji: { len: 0.07, wide: 0.32, n: 4, fan: 1.2, min: 3.4, thick: 0.72 },
  fern: { len: 0.06, wide: 0.3, n: 1, fan: 0, min: 2, thick: 1 },
}
const FLOWERS = [['#C22E74', '#E8569A', '#FF9CC8'], ['#B83A8C', '#DA6CB6', '#F8B4DE'], ['#D8506A', '#F4889A', '#FFC4C8'], ['#D8CCD8', '#F4ECF2', '#FFFFFF']]
const MOPS = [['#3E58A8', '#6A8CDC', '#B4CCF8'], ['#6A4AA2', '#9A7ED2', '#D0BCF2'], ['#A84A8A', '#DA86BE', '#F6C4E2']]

// Folha de duas curvas; a miúda sai em losango, que de longe é igual e pesa a metade.
const blade = ([x, y]: Pt, len: number, wide: number, a: number) => {
  const [c, s] = [Math.cos(a) * len, Math.sin(a) * len]
  if (len < 6.5) return `M${num(x)} ${num(y)}l${num(c * 0.45 - s * wide * 0.55)} ${num(s * 0.45 + c * wide * 0.55)} ${num(c * 0.55 + s * wide * 0.55)} ${num(s * 0.55 - c * wide * 0.55)} ${num(-c * 0.55 + s * wide * 0.55)} ${num(-s * 0.55 - c * wide * 0.55)}Z`
  return `M${num(x)} ${num(y)}q${num(c * 0.45 - s * wide)} ${num(s * 0.45 + c * wide)} ${num(c)} ${num(s)}q${num(-c * 0.55 + s * wide)} ${num(-s * 0.55 - c * wide)} ${num(-c)} ${num(-s)}Z`
}
type Lobe = { x: number; y: number; r: number; near: boolean }
const lobesOf = ({ base: [x, y], u, w, h, seed, kind }: Plant): Lobe[] => {
  const [W, H] = [w * u, h * u]
  const row = (n: number, v: number, spread: number, r: number, near: boolean) => samples(n - 1, -1, 1).map((t, i): Lobe => {
    const k = seed + v * 90 + i * 3
    return { x: x + (t * spread + (noise(k) - 0.5) * 0.16) * W, y: y - (v + (1 - t * t) * 0.1 + (noise(k + 1) - 0.5) * 0.1) * H, r: r * (0.85 + noise(k + 2) * 0.35), near }
  })
  const size = Math.min(W * 0.52, H * 0.46)
  return kind === 'azalea'
    ? [...row(3, 0.6, 0.44, size * 0.86, false), ...row(4, 0.3, 0.7, size * 0.8, true)]
    : [...row(2, 0.74, 0.3, size * 0.74, false), ...row(3, 0.54, 0.6, size * 0.78, false), ...row(4, 0.24, 0.72, size * 0.74, true)]
}

// Fronde: a ráquis em arco e os folíolos aos pares, encurtando para a ponta.
const frond = (to: Sink, key: string, c: Pt, len: number, a: number, seed: number) => {
  const p = (t: number): Pt => [c[0] + Math.cos(a) * len * t, c[1] - Math.sin(a) * len * t + len * 0.5 * t * t]
  const n = Math.max(6, Math.min(14, Math.round(len / 3.4)))
  to.put('stem', line(samples(5).map(p)))
  times(n, (i) => {
    const t = 0.12 + (0.86 * i) / n
    const [q, r] = [p(t), p(t + 0.02)]
    const dir = Math.atan2(r[1] - q[1], r[0] - q[0])
    const out = len * 0.3 * Math.sin(Math.PI * (0.22 + 0.74 * t)) * (0.85 + noise(seed + i) * 0.3)
    to.put(key, blade(q, out, 0.17, dir - 1.15), blade(q, out, 0.17, dir + 1.15))
  })
}

function grow(plant: Plant) {
  const { kind, base: [x, y], u, w, h, seed } = plant
  const to = sink()
  if (kind === 'sugi') {
    const { stem, dark, mid, lit, rim, snow } = DRAW.sugi([x, y], w * u, seed, 3)
    Object.entries({ stem, dark, mid, lit, rim, snow }).forEach(([key, d]) => to.put(key, d))
    return to
  }
  if (kind === 'fern') {
    samples(10, 0.12, 0.88).forEach((t, i) => {
      const a = Math.PI * (1 - t) + (noise(seed + i) - 0.5) * 0.2
      frond(to, `tone${t < 0.36 ? 2 : t < 0.66 ? 1 : 0}`, [x + (t - 0.5) * w * u * 0.3, y], w * u * (0.72 + noise(seed + i * 3) * 0.45), a, seed + i * 17)
    })
    times(5, (i) => to.put('snow', blob([x + (i - 2) * w * u * 0.3, y - h * u * (0.5 - Math.abs(i - 2) * 0.08)], w * u * 0.2, 2.2, seed + i, 0.5)))
    return to
  }
  const spec = LEAFAGE[kind]
  const lobes = lobesOf(plant)
  // De longe, menos folhas e um tom a menos: a mais escura entra no fundo da copa.
  const small = u < 38
  const len = Math.max(spec.min * (small ? 1.15 : 1), spec.len * u)
  const hold = Math.min(9, len)
  const wideLeaf = u > 45 && kind !== 'azalea' && kind !== 'momiji'
  // Hastes: o que sobra no inverno das que perdem a folha, e o pé que aparece por baixo das outras.
  const stems = kind === 'momiji' ? 9 : 7
  times(stems, (i) => {
    const lobe = lobes[i % lobes.length]
    const tip: Pt = [lobe.x + (noise(seed + i + 30) - 0.5) * lobe.r, lobe.y - lobe.r * 0.5]
    const foot: Pt = [x + (i / stems - 0.5) * w * u * (kind === 'momiji' ? 0.08 : 0.5), y]
    const mid: Pt = [foot[0] * 0.62 + tip[0] * 0.38, foot[1] * 0.4 + tip[1] * 0.6]
    to.put('stem', `M${pt(foot)}Q${pt(mid)} ${pt(tip)}`)
    if (kind === 'momiji' || kind === 'ajisai') {
      times(5, (j) => {
        const from: Pt = [mid[0] + (tip[0] - mid[0]) * j * 0.24, mid[1] + (tip[1] - mid[1]) * j * 0.24]
        const twig: Pt = [from[0] + (noise(seed + i * 7 + j) - 0.5) * lobe.r * 1.5, from[1] - lobe.r * (0.2 + noise(seed + i * 9 + j) * 0.6)]
        to.put(small ? 'stem' : 'twig', seg(from, twig))
        to.put('bud', speck(twig))
      })
    }
  })
  lobes.forEach((l, li) => {
    const layer = l.near || small ? 'near' : 'back'
    to.put(`${layer}Under`, tuft([l.x + l.r * 0.06, l.y + l.r * 0.1], l.r * 1.02, l.r * 0.94, seed + li * 13, 11, 0.36))
    // A borda da massa de fundo sai em folhas também: sem elas o lóbulo recorta uma bola lisa.
    times(18, (i) => {
      const a = (i / 18) * Math.PI * 2 + noise(seed + li * 31 + i) * 0.2
      const c: Pt = [l.x + l.r * 0.06 + Math.cos(a) * l.r * 0.9, l.y + l.r * 0.1 + Math.sin(a) * l.r * 0.82]
      to.put(`${layer}Under`, blade(c, len * (1 + noise(seed + li * 37 + i) * 0.6), spec.wide * 1.3, a + (i % 2 ? 0.5 : -0.5)))
    })
    const n = Math.min(small ? 64 : 105, Math.max(14, Math.round((l.r * l.r * 3.6 * spec.thick) / (len * len))))
    times(n, (i) => {
      const q = seed + li * 700 + i * 4
      const [a, d] = [noise(q) * Math.PI * 2, Math.sqrt(noise(q + 1)) * 1.1]
      const [nx, ny] = [Math.cos(a) * d, Math.sin(a) * d]
      const p: Pt = [l.x + nx * l.r, l.y + ny * l.r * 0.92]
      const light = -0.5 * nx - 0.6 * ny + 0.3 * Math.sqrt(Math.max(0, 1 - d * d)) + 0.5 * ((y - p[1]) / (h * u) - 0.45) + (noise(q + 2) - 0.5) * (spec.len > 0.12 ? 0.8 : 0.42)
      const tone = light < 0.06 ? 0 : light < 0.4 ? 1 : light < 0.74 || layer === 'back' ? 2 : 3
      if (light > 0.36 && noise(q + 7) < (len > 7 ? 0.24 : 0.62)) {
        to.put('snowShade', tuft([p[0], p[1] + hold * 0.16], hold * 0.8, hold * 0.42, q, 6, 0.6))
        to.put('snow', tuft([p[0] - hold * 0.08, p[1] - hold * 0.06], hold * 0.72, hold * 0.34, q, 6, 0.6))
      }
      const dir = Math.atan2(ny + 0.35, nx) + (noise(q + 3) - 0.5) * 0.9
      const size = len * (0.8 + noise(q + 5) * 0.45)
      to.put(`${layer}${(small || layer === 'back') && !tone ? 'Under' : tone}`, samples(spec.n - 1, -spec.fan, spec.fan).map((f) => blade(p, size * (1 - Math.abs(f) * 0.16), spec.wide, dir + f)).join(''))
      if (wideLeaf && tone > 0) {
        samples(spec.n - 1, -spec.fan, spec.fan).forEach((f, j) => {
          const [k, a, at] = [size * (1 - Math.abs(f) * 0.16), dir + f, `${layer}${tone === 2 && (i + j) % 2 ? '2b' : tone}`]
          to.put(`fall${at}`, blade([p[0] + len * 0.09, p[1] + len * 0.14], k, spec.wide * 1.05, a))
          to.put(`leaf${at}`, blade(p, k, spec.wide, a))
          if (l.near || at === 'back2b') to.put(`rib${at}`, veins(p, k, spec.wide, a, kind === 'sasa' ? 0 : kind === 'kashi' ? 2 : 3))
          if (tone > 1 && l.near) to.put(`gloss${at}`, gloss(p, k, spec.wide, a))
        })
        return
      }
      if (kind === 'azalea' && light > 0.02 && noise(q + 6) < 0.5) {
        const bloom = len * 0.72
        to.put(`bloom${light < 0.3 ? 0 : light < 0.62 ? 1 : 2}`, samples(4, 0, 5.03).map((f) => blade(p, bloom, 0.52, f + a)).join(''))
      }
    })
    if (wideLeaf && l.near && kind !== 'sasa') times(2, (i) => sprout(to, [l.x + (noise(seed + li * 41 + i) * 1.3 - 0.8) * l.r, l.y - l.r * (0.45 + noise(seed + li * 43 + i) * 0.4)], len * 1.2, seed + li * 47 + i))
    // Neve: um lombo roto no alto de cada lóbulo; em volta dele, o que cada folha segurou.
    if (l.y < y - h * u * 0.2) {
      to.put('snowShade', tuft([l.x - l.r * 0.02, l.y - l.r * 0.54], l.r * 0.72, l.r * 0.36, seed + li * 7, 13, 0.8))
      to.put('snow', tuft([l.x - l.r * 0.08, l.y - l.r * 0.62], l.r * 0.62, l.r * 0.28, seed + li * 7, 13, 0.8))
    }
    if (kind === 'aoki') {
      const c: Pt = [l.x - l.r * 0.2 + noise(seed + li) * l.r * 0.5, l.y - l.r * 0.3]
      times(9, (i) => {
        const p: Pt = [c[0] + (noise(seed + li * 11 + i) - 0.5) * len * 1.3, c[1] + (noise(seed + li * 13 + i) - 0.4) * len]
        to.put('berry', speck(p))
        to.put('berryLit', speck([p[0] - len * 0.06, p[1] - len * 0.07]))
      })
    }
    if (kind === 'ajisai') {
      const c: Pt = [l.x + (noise(seed + li + 5) - 0.6) * l.r * 0.7, l.y - l.r * (0.2 + noise(seed + li + 6) * 0.5)]
      const r = Math.max(4.5, 0.125 * u)
      to.put('mopUnder', blob([c[0] + r * 0.08, c[1] + r * 0.12], r * 1.06, r * 0.86, seed + li, 0.2))
      times(26, (i) => {
        const [a, d] = [i * 2.4, Math.sqrt((i + 0.5) / 26)]
        const p: Pt = [c[0] + Math.cos(a) * d * r, c[1] + Math.sin(a) * d * r * 0.82]
        const key = -Math.cos(a) * d * 0.6 - Math.sin(a) * d * 0.7 > 0.16 ? 'mop2' : 'mop1'
        to.put(key, samples(3, 0.4, 5.1).map((f) => blade(p, r * 0.24, 0.6, f + i)).join(''))
        to.put('mopEye', speck(p))
      })
    }
  })
  return to
}

// Folha larga de perto, em camadas: cada uma com a sua sombra na de baixo, para não se fundirem num tom só.
const PILE: [string, number, number][] = [['1', 0.74, 0], ['2', 0.88, 0], ['2b', 1.04, 0.06], ['3', 1.08, 0.24]]

const cache = new Map<Plant, Sink>()
const artOf = (plant: Plant) => {
  const art = cache.get(plant) ?? grow(plant)
  cache.set(plant, art)
  return art
}

export function Shrub({ s, plant }: { s: Season; plant: Plant }) {
  const { kind, u, seed, base, w, far = 0, dim = 1 } = plant
  const art = artOf(plant)
  const bare = s === 3 && (kind === 'ajisai' || kind === 'momiji')
  // Cada pé tem o seu verde: uns puxam para o amarelo do broto, outros para o azul da folha velha.
  const green = mix(GREEN[kind][s], noise(seed + 0.2) < 0.5 ? '#B8B040' : '#1E5A50', Math.abs(noise(seed + 0.2) - 0.5) * (kind === 'sugi' ? 0.2 : 0.55))
  const ink = (k: number, warm = 0) => airy(mix(shade(green, k * dim), PALETTE.light[s], warm), s, far)
  const leaves = [ink(0.5), ink(0.76), ink(1.02), ink(1.08, 0.26)]
  const big = u > 45
  const waxy = kind === 'aoki' || kind === 'kashi'
  const d = (key: string, props: object) => {
    const path = art.d(key)
    return path ? <path d={path} {...props} /> : null
  }
  // O broto do carvalho nasce avermelhado; o das outras, verde-limão.
  const tender = (kind === 'kashi' && s === 0 ? ['#A8603C', '#D08A58'] : ['#8CB648', '#C2DC78']).map((c) => airy(shade(c, dim), s, far))
  const flowers = FLOWERS[Math.floor(noise(seed + 0.4) * FLOWERS.length)]
  const mops = MOPS[Math.floor(noise(seed + 0.7) * MOPS.length)]
  const wood = airy(shade(PALETTE.bark[s], (bare ? 0.9 : 0.6) * dim), s, far)
  if (kind === 'sugi') {
    return (
      <g>
        {d('stem', { fill: airy(shade(PALETTE.trunk[s], 0.8), s, far) })}
        {(['dark', 'mid', 'lit', 'rim'] as const).map((key) => (key !== 'rim' || s !== 3) && <path key={key} d={art.d(key)} fill={inks(green, s, far)[key]} />)}
        {s === 3 && d('snow', { fill: airy(SNOW, s, far * 0.6), opacity: 0.9 })}
      </g>
    )
  }
  return (
    <g strokeLinecap="round" fill="none">
      {big && <ellipse cx={num(base[0] + w * u * 0.12)} cy={num(base[1])} rx={num(w * u * 1.04)} ry={num(w * u * 0.14)} fill="#141018" opacity="0.42" />}
      {d('stem', { stroke: kind === 'fern' ? ink(0.7) : wood, strokeWidth: num(Math.max(0.8, u * (kind === 'momiji' ? 0.028 : 0.014))) })}
      {bare && d('twig', { stroke: wood, strokeWidth: num(Math.max(0.6, u * 0.008)) })}
      {bare && big && d('bud', { stroke: airy('#A8604E', s, far), strokeWidth: num(Math.max(1.2, u * 0.018)) })}
      {kind === 'fern' && [0, 1, 2].map((t) => <path key={t} d={art.d(`tone${t}`)} fill={leaves[t + 1]} />)}
      {!bare && kind !== 'fern' && ['back', 'near'].map((layer) => art.d(`${layer}Under`) && (
        <Fragment key={layer}>
          <path d={art.d(`${layer}Under`)} fill={big ? mix(ink(0.4), '#16281E', layer === 'near' ? 0.42 : 0.55) : ink(0.6)} />
          {leaves.map((c, t) => art.d(`${layer}${t}`) && <path key={t} d={art.d(`${layer}${t}`)} fill={c} />)}
          {PILE.map(([tone, k, warm]) => [layer + tone, k, warm] as const).map(([key, k, warm]) => art.d(`leaf${key}`) && (
            <Fragment key={key}>
              <path d={art.d(`fall${key}`)} fill={mix(ink(0.36), '#101C1C', 0.4)} opacity="0.65" />
              <path d={art.d(`leaf${key}`)} fill={ink(k, warm)} />
              {d(`gloss${key}`, { fill: ink(k * 1.12, warm + (waxy ? 0.3 : 0.14)), opacity: '0.7' })}
              {d(`rib${key}`, { stroke: kind === 'sasa' && s === 3 ? ink(1.5, 0.3) : ink(k * 0.66), strokeWidth: '0.5', opacity: '0.8' })}
            </Fragment>
          ))}
        </Fragment>
      ))}
      {s < 2 && d('shoot', { stroke: ink(0.8), strokeWidth: '0.9' })}
      {s < 2 && d('sprout', { fill: tender[0] })}
      {s < 2 && d('sproutLit', { fill: tender[1] })}
      {kind === 'azalea' && s === 0 && flowers.map((c, t) => <path key={c} d={art.d(`bloom${t}`)} fill={airy(shade(c, dim), s, far)} />)}
      {kind === 'aoki' && u > 30 && (s === 3 || s === 0) && (
        <>
          {d('berry', { stroke: airy('#B81E1E', s, far), strokeWidth: num(Math.max(1.8, u * 0.034)) })}
          {big && d('berryLit', { stroke: '#FF9C84', strokeWidth: num(u * 0.011) })}
        </>
      )}
      {kind === 'ajisai' && s === 1 && (
        <>
          {d('mopUnder', { fill: airy(shade(mops[0], dim), s, far) })}
          {d('mop1', { fill: airy(shade(mops[1], dim), s, far) })}
          {d('mop2', { fill: airy(shade(mops[2], dim), s, far) })}
          {big && d('mopEye', { stroke: shade(mops[0], 0.9), strokeWidth: '0.9' })}
        </>
      )}
      {kind === 'ajisai' && s === 2 && d('mop1', { fill: airy('#A8926C', s, far) })}
      {s === 3 && !bare && u > 24 && d('snowShade', { fill: airy(SNOW_SHADE, s, far) })}
      {s === 3 && d('snow', { fill: airy(SNOW, s, far * 0.6), opacity: bare ? 0 : 0.96 })}
    </g>
  )
}
