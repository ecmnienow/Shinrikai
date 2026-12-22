import { at, noise, num, polar, pt, samples, type Pt } from '../../battle/art'
import { lerp } from '../fluelen/draw'
import { limb } from '../kinkakuji/trees'
import { billow, bole, cushion, layer, marks, mass, ramify, twig, type Habit, type Limb } from './leafage'

/**
 * As árvores antigas da encosta, desenhadas uma a uma nos pontos que ficam à vista: tronco com casca, ramos que nascem
 * dele e a folhagem presa aos ramos. foot é o pé e h, a altura na tela. As camadas saem na ordem em que são pintadas.
 */
export type Elder = {
  back: string
  trunk: string
  bark: string
  glow: string
  limbs: string
  dark: string
  mid: string
  lit: string
  rim: string
  leaf: string
  snow: string
}
const steps = (n: number) => Array.from({ length: n }, (_, k) => k)
const many = (n: number, draw: (k: number) => string) => steps(n).map(draw).join('')

/** Fibras da casca: riscos ao longo do tronco c, de raio r0 no pé a r1 no alto, entre os lados a e b (-1 a 1). */
const fibres = (c: Pt[], r0: number, r1: number, a: number, b: number, n: number, seed: number) => many(n, (k) => {
  const t = noise(seed + k) * 0.9
  const side = a + (b - a) * noise(seed + k * 3)
  const [p, q] = [at(c, t), at(c, t + 0.05 + noise(seed + k * 5) * 0.07)]
  const r = r0 + (r1 - r0) * t
  return `M${num(p[0] + side * r)} ${num(p[1])}L${num(q[0] + side * r * 0.95)} ${num(q[1])}`
})
// Metade do tronco, do eixo para um dos lados: a face do sol ou a da sombra.
const half = (c: Pt[], r0: number, r1: number, from: number, to: number) => {
  const edge = (side: number) => samples(8).map((t): Pt => {
    const [x, y] = at(c, t)
    return [x + side * (r0 + (r1 - r0) * t), y]
  })
  return `M${[...edge(from), ...edge(to).reverse()].map(pt).join('L')}Z`
}
// Raízes que abrem o pé do tronco.
const flare = ([x, y]: Pt, r: number) => [-1, -0.4, 0.5, 1].map((k) =>
  `M${pt([x + k * r * 2.1, y + r * 0.5])}Q${pt([x + k * r, y - r * 0.2])} ${pt([x + k * r * 0.7, y - r * 2.6])}L${pt([x + k * r * 0.1, y - r * 1.6])}Z`).join('')

/** Ramo do sugi: desce do tronco, arrebita na ponta e carrega cachos de raminhos pendentes. */
type Branch = { c: Pt[]; dir: number; reach: number; seed: number }
const branchAt = (from: Pt, dir: number, reach: number, seed: number): Branch => {
  const sink = reach * (0.24 + noise(seed) * 0.22)
  return { c: [from, [from[0] + dir * reach * 0.4, from[1] + sink * 0.4], [from[0] + dir * reach * 0.75, from[1] + sink * 1.3], [from[0] + dir * reach, from[1] + sink * 0.7]], dir, reach, seed }
}
// Cacho pendente: os raminhos do sugi são cordas curvas, que saem do ramo e caem em pontas.
const tassel = ([x, y]: Pt, w: number, h: number, dir: number, seed: number) => {
  const n = 4
  const tips = steps(n).map((k) => {
    const u = 1 - (2 * (k + 0.5)) / n
    const drop = h * (0.72 + noise(seed + k) * 0.5) * (1 - Math.abs(u) * 0.35)
    return `L${pt([x + u * w + dir * w * 0.25, y + drop])}L${pt([x + (u - 1 / n) * w, y + drop * 0.55])}`
  }).join('')
  return `M${pt([x - w, y + h * 0.1])}Q${pt([x - w * 0.5, y - h * 0.5])} ${pt([x + dir * w * 0.1, y - h * 0.38])}Q${pt([x + w * 0.7, y - h * 0.42])} ${pt([x + w, y + h * 0.12])}${tips}Z`
}
const tasselsOf = (b: Branch, k: number, up: number, keep: (t: number) => boolean) => samples(3).filter(keep).map((t, i) => {
  const [x, y] = at(b.c, 0.22 + t * 0.76)
  const size = b.reach * (0.36 - t * 0.1) * (0.85 + noise(b.seed + i) * 0.35) * k
  return tassel([x - size * up * 0.5, y - size * up], size, size * 0.95, b.dir, b.seed + i * 5)
}).join('')

/** Sugi antigo: fuste nu e avermelhado, copa em coluna de topo rombudo, ramos secos por baixo dela. */
export const oldSugi = (foot: Pt, h: number, seed: number): Elder => {
  const [x, y] = foot
  const lean = (noise(seed) - 0.5) * h * 0.05
  const r = h * 0.032
  const c: Pt[] = [foot, [x + lean, y - h * 0.33], [x - lean * 0.4, y - h * 0.66], [x + lean * 0.6, y - h * 0.94]]
  const clear = 0.24 + noise(seed + 1) * 0.08
  const tiers = 11
  const branches = steps(tiers).flatMap((k) => [-1, 1].map((dir) => {
    const v = k / (tiers - 1)
    const t = clear + (0.98 - clear) * v
    // Coluna que estreita só no quarto de cima, com falhas de um lado ou do outro.
    const full = Math.min(1, 0.7 + v * 0.9) * Math.min(1, (1 - v) * 1.7 + 0.24)
    const lost = noise(seed + k * 7 + dir * 3) < 0.14 ? 0.45 : 1
    return { ...branchAt(at(c, t - (dir > 0 ? 0.02 : 0)), dir, h * 0.145 * full * lost * (0.82 + noise(seed + k * 5 + dir) * 0.36), seed + k * 31 + dir * 7), v }
  }))
  const inner = steps(tiers - 1).map((k) => {
    const v = (k + 0.5) / tiers
    const [px, py] = at(c, clear + 0.03 + (0.95 - clear) * v)
    return { p: [px + (noise(seed + k * 4) - 0.6) * h * 0.05, py] as Pt, size: h * 0.05 * Math.min(1, (1 - v) * 1.6 + 0.4), seed: seed + k * 19 }
  })
  const tuft = (k: number, dy: number) => inner.map((i) => tassel([i.p[0] - i.size * dy * 0.4, i.p[1] - i.size * dy], i.size * k, i.size * k, -1, i.seed)).join('')
  const stubs = many(5, (k) => {
    const [px, py] = at(c, clear * (0.4 + k * 0.14))
    const dir = k % 2 ? 1 : -1
    return `M${pt([px, py])}q${num(dir * h * 0.025)} ${num(h * 0.004)} ${num(dir * h * (0.035 + noise(seed + k) * 0.03))} ${num(h * 0.016)}`
  })
  const tip = at(c, 1)
  return {
    back: branches.map((b) => tasselsOf(b, 1.22, -0.16, () => true)).join('') + tuft(1.3, -0.1),
    trunk: limb(c, r, r * 0.3) + flare(foot, r),
    bark: half(c, r, r * 0.3, 0.1, 1),
    glow: half(c, r, r * 0.3, -0.9, -0.45),
    limbs: branches.map((b) => `M${pt(b.c[0])}C${b.c.slice(1).map(pt).join(' ')}`).join('') + stubs + fibres(c, r, r * 0.3, -0.8, 0.8, 26, seed),
    dark: branches.map((b) => tasselsOf(b, 1.02, 0, () => true)).join('') + tuft(1.05, 0.1),
    mid: branches.map((b) => tasselsOf(b, 0.86, 0.16, (t) => b.dir < 0 || t < 0.9)).join('') + tuft(0.9, 0.22) + `M${pt([tip[0], tip[1] - h * 0.06])}l${num(h * 0.022)} ${num(h * 0.1)}h${num(-h * 0.044)}Z`,
    lit: branches.map((b) => tasselsOf(b, 0.6, 0.38, (t) => b.dir < 0 || (t < 0.5 && b.v > 0.4))).join('') + tuft(0.6, 0.4),
    rim: branches.filter((b) => b.dir < 0).map((b) => tasselsOf(b, 0.34, 0.74, (t) => t > 0.3)).join(''),
    leaf: '',
    snow: branches.map((b) => tasselsOf(b, 0.72, 0.44, () => true)).join('') + tuft(0.6, 0.5),
  }
}

/** Akamatsu de crista: tronco em S, cinza e rachado embaixo e cor de cobre no alto, copa em andares largos e abertos. */
export const oldPine = (foot: Pt, h: number, seed: number): Elder => {
  const [x, y] = foot
  const dir = noise(seed) < 0.5 ? -1 : 1
  const r = h * 0.034
  const c: Pt[] = [foot, [x + dir * h * 0.26, y - h * 0.3], [x - dir * h * 0.16, y - h * 0.6], [x + dir * h * 0.12, y - h * 0.9]]
  const arms = steps(7).map((k) => {
    const v = k / 6
    const from = at(c, 0.46 + v * 0.52)
    const side = k === 6 ? 0.1 : k % 2 ? 1 : -1
    const reach = h * (0.36 - v * 0.17) * (0.7 + noise(seed + k * 3) * 0.55)
    const end: Pt = [from[0] + side * reach, from[1] - h * (0.03 + noise(seed + k) * 0.06)]
    return { c: [from, [from[0] + side * reach * 0.3, from[1] + h * 0.015], [end[0] - side * reach * 0.3, end[1] + h * 0.05], end] as Pt[], end, size: h * (0.17 - v * 0.035), seed: seed + k * 23 }
  })
  // Cada braço leva três almofadas: duas nos lados, mais baixas, e a do meio por cima.
  const pads = arms.flatMap((a) => [[-0.7, 0.16, 0.66], [0.72, 0.12, 0.6], [0, -0.2, 0.86]].map(([dx, dy, k], i) =>
    ({ at: [a.end[0] + dx * a.size, a.end[1] + dy * a.size] as Pt, rx: a.size * k, ry: a.size * k * 0.42, seed: a.seed + i * 7 })))
  const all = (dx: number, dy: number, k: number, thick = 1) =>
    pads.map((p) => cushion([p.at[0] + dx * p.rx, p.at[1] + dy * p.ry], p.rx * k, p.ry * k * thick, p.seed, 6)).join('')
  return {
    back: all(0.08, 0.36, 1.08, 1.1),
    trunk: limb(c, r, r * 0.42) + flare(foot, r * 0.8) + arms.map((a) => limb(a.c, r * 0.4, r * 0.14)).join(''),
    bark: half(c, r, r * 0.42, 0.15, 1),
    glow: half(c, r, r * 0.42, -0.9, -0.4),
    limbs: many(20, (k) => {
      // Placas da casca: casquinhas curtas atravessadas, só na metade de baixo.
      const t = noise(seed + k * 2) * 0.5
      const [px, py] = at(c, t)
      return `M${pt([px + (noise(seed + k) - 0.6) * r * 1.2, py])}q${num(r * 0.3)} ${num(r * 0.3)} ${num(r * 0.6)} 0`
    }),
    dark: all(0.02, 0.12, 1.02),
    mid: all(-0.04, -0.16, 0.94, 0.95),
    lit: all(-0.16, -0.56, 0.7, 0.8),
    rim: all(-0.3, -1.05, 0.38, 0.6),
    leaf: pads.map((p) => marks('needle', [p.at[0], p.at[1] - p.ry * 0.7], p.rx * 0.95, p.ry * 0.7, p.seed, 9, h * 0.011)).join(''),
    snow: all(-0.05, -0.75, 0.84, 0.7),
  }
}

/** Folhosas isoladas: a ramagem abre do tronco baixo, e a folha nasce na ponta dos galhos. */
type Broad = { habit: Habit; stems: number[]; bole: number; lobe: Pt; layered: boolean }
const BROAD: Record<'maple' | 'sakura', Broad> = {
  maple: { habit: { fork: [0, 3, 3], spread: 96, level: 0.34, ratio: 0.78, wander: 0.4 }, stems: [-134, -96, -48], bole: 0.17, lobe: [0.15, 0.04], layered: true },
  sakura: { habit: { fork: [0, 3, 3], spread: 100, level: 0.18, ratio: 0.76, wander: 0.36 }, stems: [-126, -90, -54], bole: 0.22, lobe: [0.105, 0.075], layered: false },
}
const skeleton = ([x, y]: Pt, h: number, { habit, stems, bole: low }: Broad, seed: number, fine: boolean): Limb[] => {
  const fork: Pt = [x + (noise(seed) - 0.5) * h * 0.08, y - h * low]
  const root: Limb = { from: [x, y], mid: [x + (noise(seed + 1) - 0.5) * h * 0.06, y - h * low * 0.5], to: fork, deg: -90, len: h * low, lvl: 0, seed }
  const grown = { ...habit, fork: fine ? [...habit.fork, 3] : habit.fork }
  return [root, ...stems.flatMap((deg, k) => ramify(fork, deg + (noise(seed + k * 3) - 0.5) * 16, h * 0.27, grown, seed + k * 41 + 5, 1))]
}
const woodOf = (limbs: Limb[], h: number) => {
  const width = (lvl: number) => h * 0.03 * 0.58 ** lvl
  const thick = limbs.filter((l) => l.lvl < 3)
  const shifted = (l: Limb, d: number): Limb => ({ ...l, from: [l.from[0] + d, l.from[1]], mid: [l.mid[0] + d, l.mid[1]], to: [l.to[0] + d, l.to[1]] })
  return {
    trunk: thick.map((l) => bole(l, width(l.lvl), width(l.lvl + 0.8))).join('') + flare(limbs[0].from, h * 0.022),
    bark: thick.filter((l) => l.lvl < 2).map((l) => bole(shifted(l, width(l.lvl) * 0.45), width(l.lvl) * 0.5, width(l.lvl) * 0.3)).join(''),
    glow: thick.filter((l) => l.lvl < 2).map((l) => bole(shifted(l, -width(l.lvl) * 0.6), width(l.lvl) * 0.22, width(l.lvl) * 0.12)).join(''),
  }
}
export const broad = (kind: keyof typeof BROAD, foot: Pt, h: number, seed: number): Elder => {
  const form = BROAD[kind]
  const limbs = skeleton(foot, h, form, seed, false)
  const lobes = limbs.filter((l) => l.lvl > 1).map((l) => {
    const k = 0.78 + noise(l.seed) * 0.5
    return { at: l.to, rx: h * form.lobe[0] * k, ry: h * form.lobe[1] * k, seed: l.seed, tilt: ((l.to[0] - foot[0]) / h) * 0.5, sun: (foot[0] - l.to[0]) / h + (foot[1] - h * 0.62 - l.to[1]) / h }
  }).sort((a, b) => a.at[1] - b.at[1])
  const all = (dx: number, dy: number, k: number, from = -9) => lobes.filter((l) => l.sun > from).map((l) => {
    const c: Pt = [l.at[0] + dx * l.rx, l.at[1] + dy * l.ry]
    return form.layered ? layer(c, l.rx * k, l.ry * k, l.seed, l.tilt, 5) : billow(c, l.rx * k, l.ry * k, l.seed, 6, 0.35)
  }).join('')
  return {
    ...woodOf(limbs, h),
    back: '',
    limbs: limbs.filter((l) => l.lvl === 3).map(twig).join(''),
    dark: form.layered ? all(0.06, 0.9, 1.08) : lobes.map((l) => mass([l.at[0] + l.rx * 0.1, l.at[1] + l.ry * 0.2], l.rx * 1.1, l.ry * 1.1, l.seed, 8)).join(''),
    mid: all(0, 0, 0.98),
    lit: all(-0.16, -0.4, 0.7, -0.22),
    rim: all(-0.3, -0.8, 0.4, 0.02),
    leaf: lobes.map((l) => marks(form.layered ? 'star' : 'dot', l.at, l.rx, l.ry * 1.4, l.seed + 3, form.layered ? 7 : 12, h * 0.011)).join(''),
    snow: '',
  }
}
/** A mesma árvore no inverno: um nível a mais de raminhos e a neve no dorso dos galhos. */
export const broadBare = (kind: keyof typeof BROAD, foot: Pt, h: number, seed: number): Elder => {
  const limbs = skeleton(foot, h, BROAD[kind], seed, true)
  const lifted = limbs.filter((l) => l.lvl > 0 && l.lvl < 4).map((l): Limb => {
    const d = h * 0.02 * 0.6 ** l.lvl
    return { ...l, from: [l.from[0], l.from[1] - d], mid: [l.mid[0], l.mid[1] - d], to: [l.to[0], l.to[1] - d] }
  })
  return {
    ...woodOf(limbs, h),
    back: '', dark: '', mid: '', lit: '', rim: '', leaf: '',
    limbs: limbs.filter((l) => l.lvl > 2).map(twig).join(''),
    snow: lifted.map((l) => bole(l, h * 0.012 * 0.7 ** l.lvl, h * 0.007 * 0.7 ** l.lvl)).join(''),
  }
}

/** Sugi seco, de ponta quebrada por raio: tronco cinzento, lascas no alto, tocos de galho e a fenda escura. */
export const snag = ([x, y]: Pt, h: number, seed: number) => {
  const r = h * 0.05
  const c: Pt[] = [[x, y], [x + h * 0.03, y - h * 0.35], [x - h * 0.02, y - h * 0.65], [x + h * 0.02, y - h * 0.9]]
  const [tx, ty] = at(c, 1)
  const arms = steps(7).map((k): Limb => {
    const from = at(c, 0.36 + k * 0.08 + noise(seed + k * 9) * 0.05)
    const dir = k % 2 ? 1 : -1
    const reach = h * (0.05 + noise(seed + k) ** 2 * 0.24)
    const to: Pt = [from[0] + dir * reach, from[1] - reach * (noise(seed + k * 3) * 1.1 - 0.15)]
    return { from, mid: [from[0] + dir * reach * 0.5, from[1] + reach * 0.12], to, deg: dir > 0 ? -20 : -160, len: reach, lvl: 1, seed: seed + k }
  })
  return {
    trunk: limb(c, r, r * 0.55) + flare([x, y], r) + `M${pt([tx - r * 0.55, ty + 1])}l${num(r * 0.1)} ${num(-h * 0.07)}l${num(r * 0.25)} ${num(h * 0.04)}l${num(r * 0.25)} ${num(-h * 0.1)}l${num(r * 0.2)} ${num(h * 0.08)}l${num(r * 0.3)} ${num(h * 0.05)}Z` + arms.map((a) => bole(a, r * 0.3, r * 0.06)).join(''),
    bark: half(c, r, r * 0.55, 0.2, 1),
    glow: half(c, r, r * 0.55, -0.92, -0.4),
    lines: fibres(c, r, r * 0.55, -0.8, 0.8, 22, seed) + arms.map((a) => [-40, 30].map((d) => `M${pt(lerp(a.from, a.to, 0.7))}l${pt(polar(a.len * 0.4, a.deg + d))}`).join('')).join(''),
    split: `M${pt(at(c, 0.2))}Q${pt([x + r * 0.5, y - h * 0.3])} ${pt(at(c, 0.46))}Q${pt([x - r * 0.3, y - h * 0.3])} ${pt(at(c, 0.2))}Z`,
    snow: arms.map((a) => bole({ ...a, from: [a.from[0], a.from[1] - r * 0.3], mid: [a.mid[0], a.mid[1] - r * 0.28], to: [a.to[0], a.to[1] - r * 0.12] }, r * 0.16, r * 0.06)).join('') + mass([tx, ty - h * 0.01], r * 0.7, r * 0.35, seed, 5),
  }
}
