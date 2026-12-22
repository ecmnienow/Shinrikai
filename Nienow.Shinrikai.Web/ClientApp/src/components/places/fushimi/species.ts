import { noise, num, polar, pt, type Pt } from '../../battle/art'
import { lerp } from '../fluelen/draw'
import { billow, bole, bough, cushion, layer, marks, mass, ramify, twig, type Habit, type Species } from './leafage'

/**
 * As árvores do monte Inari, espécie por espécie. Cada uma devolve as mesmas camadas, do escuro ao claro, para a mata
 * juntar numa fileira todas as da mesma espécie. foot é o pé, r a meia largura da copa, lod o quanto se vê dela (0 na
 * cumeada, 3 na borda de baixo).
 */
export type Plant = {
  top: number
  stem: string
  wood: string
  dark: string
  mid: string
  lit: string
  rim: string
  leaf: string
  snow: string
}
const plant = (parts: Partial<Plant>): Plant => ({ top: 0, stem: '', wood: '', dark: '', mid: '', lit: '', rim: '', leaf: '', snow: '', ...parts })
type Draw = (foot: Pt, r: number, seed: number, lod: number) => Plant

const trunk = ([x, y]: Pt, h: number, r0: number, r1: number, lean: number) =>
  bole({ from: [x, y], mid: [x + lean * 0.7, y - h * 0.5], to: [x + lean, y - h], deg: -90, len: h, lvl: 0, seed: 0 }, r0, r1)

/** Copa em massas (folhosas): count bolotas em espiral numa cúpula, acesas só as que olham para o sol. */
type Dome = { wide: number; tall: number; bole: number; count: number[]; lump: number; gap: number }
const dome = (d: Dome): Draw => ([x, y], r, seed, lod) => {
  const [rx, ry, lift] = [r * d.wide, r * d.tall, r * d.bole]
  const c: Pt = [x, y - lift - ry * 0.8]
  const lumps = Array.from({ length: d.count[lod] }, (_, k) => {
    const a = k * 2.4 + noise(seed) * 6.3
    const reach = Math.sqrt((k + 0.4) / d.count[lod]) * d.gap
    const [dx, dy] = [Math.cos(a) * reach, Math.sin(a) * reach * 0.86]
    const size = (d.lump / Math.sqrt(d.count[lod])) * (0.8 + noise(seed + k * 3) * 0.45)
    return { at: [c[0] + dx * rx, c[1] + dy * ry] as Pt, rx: size * rx, ry: size * ry * 0.92, sun: -dx * 0.55 - dy * 0.85, seed: seed + k * 11 }
  }).sort((a, b) => a.at[1] - b.at[1])
  const n = 5 + Math.floor(lod / 2)
  const caps = (from: number, k: number, up: number) => lumps.filter((l) => l.sun > from)
    .map((l) => billow([l.at[0] - l.rx * up * 0.55, l.at[1] - l.ry * up], l.rx * k, l.ry * k, l.seed + k * 9, n, 0.3 + noise(l.seed) * 0.5)).join('')
  return plant({
    top: c[1] - ry,
    stem: trunk([x, y], lift + ry * 0.7, r * 0.09, r * 0.05, (noise(seed + 1) - 0.5) * r * 0.3),
    dark: lumps.map((l) => mass([l.at[0] + l.rx * 0.08, l.at[1] + l.ry * 0.14], l.rx * 1.12, l.ry * 1.12, l.seed, lod < 1 ? 6 : n + 3)).join(''),
    mid: caps(-2, 0.98, 0.08),
    lit: caps(-0.24, 0.68, 0.3),
    rim: lod < 1 ? '' : caps(0.12, 0.36, 0.62),
    leaf: marks('dash', c, rx * 0.94, ry * 0.94, seed + 50, [7, 12, 20, 40][lod], r * 0.05, 1.18),
    snow: caps(-0.1, 0.74, 0.5),
  })
}

/** Iroha-momiji: camadas horizontais desencontradas, largas embaixo, com vão entre elas. */
const maple: Draw = ([x, y], r, seed, lod) => {
  const tiers = [4, 6, 9, 13][lod]
  const [h, lift] = [r * 1.5, r * 0.45]
  const layers = Array.from({ length: tiers }, (_, k) => {
    const v = k / (tiers - 1)
    const half = r * Math.sqrt(Math.sin((0.16 + v * 0.62) * Math.PI))
    const side = (k % 2 ? 1 : -1) * (0.25 + noise(seed + k) * 0.35) * (k === 0 ? 0 : 1)
    const rx = half * (0.5 + noise(seed + k * 3) * 0.2)
    return { at: [x + side * half, y - lift - h * (1 - v)] as Pt, rx, ry: Math.max(r * 0.12, rx * 0.26), tilt: side * 0.3, seed: seed + k * 7 }
  })
  const all = (dx: number, dy: number, k: number, thick = 1) =>
    layers.map((l) => layer([l.at[0] + dx * l.rx, l.at[1] + dy * l.ry], l.rx * k, l.ry * k * thick, l.seed, l.tilt, 2 + lod)).join('')
  return plant({
    top: y - lift - h * 1.1,
    stem: trunk([x, y], lift + h * 0.7, r * 0.06, r * 0.025, (noise(seed) - 0.5) * r * 0.5),
    dark: all(0.05, 0.55, 1.06, 1.25),
    mid: all(0, 0, 0.98),
    lit: all(-0.16, -0.34, 0.68, 0.72),
    rim: lod < 1 ? '' : all(-0.3, -0.62, 0.36, 0.55),
    leaf: marks('dot', [x, y - lift - h * 0.45], r, h * 0.6, seed + 60, 12 * lod, r * 0.04),
    snow: all(-0.05, -0.5, 0.8, 0.6),
  })
}

/** Coníferas: andares de ramos de cada lado do tronco. O sugi é uma flecha; o hinoki, mais largo e de topo rombudo. */
type Spire = { tall: number; wide: number; tiers: number[]; drop: number; blunt: number; bole: number }
const spire = (d: Spire): Draw => ([x, y], r, seed, lod) => {
  const tall = r * d.tall * (0.68 + noise(seed) * 0.62)
  const n = d.tiers[lod]
  const lean = (noise(seed + 1) - 0.5) * r * 0.14
  const tier = Array.from({ length: n }, (_, k) => {
    const v = (k + 0.4 + noise(seed + k * 7) * 0.5) / n
    const wide = r * d.wide * (d.blunt + (1 - d.blunt) * v ** 0.8) * (1 - Math.max(0, v - 0.75) * 1.3) * (0.8 + noise(seed + k * 11) * 0.4)
    return { at: [x + lean * (1 - v), y - r * d.bole - tall * (1 - v)] as Pt, wide, drop: (tall / n) * d.drop, k: seed + k * 17 }
  })
  const tip: Pt = [x + lean, y - r * d.bole - tall]
  // thick afina o ramo aceso: a sombra do andar de cima aparece por baixo dele, e é ela que separa os andares.
  const boughs = (sides: number[], size: number, up: number, thick = 1, from = 0) => tier.slice(from).flatMap((t) => sides.map((dir) =>
    bough([t.at[0], t.at[1] - t.drop * up], dir, t.wide * size * (0.66 + noise(t.k + dir) * 0.56), t.drop * thick * (0.8 + noise(t.k + dir * 2) * 0.4), t.k + dir, 1 + lod))).join('')
  // O miolo escuro fecha a flecha entre os ramos.
  const core = `M${pt(tip)}L${num(x + r * d.wide * 0.42)} ${num(y - r * d.bole)}L${num(x)} ${num(y - r * d.bole + r * 0.24)}L${num(x - r * d.wide * 0.42)} ${num(y - r * d.bole)}Z`
  const crown = `M${pt([tip[0] - r * 0.03, tip[1] + tall * 0.12])}L${pt([tip[0], tip[1] - tall * 0.05])}L${pt([tip[0] + r * 0.05, tip[1] + tall * 0.12])}Z`
  return plant({
    top: tip[1],
    stem: trunk([x, y], r * d.bole + tall * 0.3, r * 0.1, r * 0.06, lean * 0.3),
    dark: core + crown + boughs([-1, 1], 1.04, 0),
    mid: boughs([-1], 0.98, 0.1, 0.6) + boughs([1], 0.76, 0.1, 0.56),
    lit: boughs([-1], 0.8, 0.16, 0.36) + boughs([1], 0.34, 0.16, 0.34),
    rim: lod < 1 ? '' : boughs([-1], 0.5, 0.2, 0.2, lod > 1 ? 1 : 0),
    leaf: lod < 2 ? '' : tier.map((t) => marks('needle', [t.at[0], t.at[1] + t.drop * 0.6], t.wide, t.drop * 0.5, t.k, 4 + lod * 2, r * 0.03)).join(''),
    snow: boughs([-1, 1], 0.82, 0.24, 0.48),
  })
}

/** Akamatsu: tronco alaranjado e torto, nu até o alto, com almofadas de agulhas em andares. */
const pine: Draw = ([x, y], r, seed, lod) => {
  const tall = r * (2 + noise(seed) * 0.7)
  const lean = (noise(seed + 1) - 0.5) * r * 0.9
  const stem = { from: [x, y] as Pt, mid: [x + lean * 1.1, y - tall * 0.42] as Pt, to: [x + lean * 0.5, y - tall] as Pt, deg: -90, len: tall, lvl: 0, seed }
  const pads = Array.from({ length: 4 + lod }, (_, k) => {
    const v = k / (3 + lod)
    const from = lerp(stem.mid, stem.to, 0.1 + v * 0.9)
    const side = k === 3 + lod ? 0 : (k % 2 ? 1 : -1) * r * (0.62 - v * 0.3) * (0.75 + noise(seed + k) * 0.5)
    const rx = r * (0.56 - v * 0.16) * (0.85 + noise(seed + k * 3) * 0.3)
    return { from, at: [from[0] + side, from[1] - r * 0.1] as Pt, rx, ry: rx * 0.36, seed: seed + k * 9 }
  })
  const all = (dx: number, dy: number, k: number, thick = 1) => pads.map((p) => cushion([p.at[0] + dx * p.rx, p.at[1] + dy * p.ry], p.rx * k, p.ry * k * thick, p.seed, 2 + lod)).join('')
  return plant({
    top: stem.to[1] - r * 0.3,
    stem: bole(stem, r * 0.075, r * 0.035),
    wood: pads.map((p) => `M${pt(p.from)}Q${num((p.from[0] + p.at[0]) / 2)} ${num(p.from[1] - r * 0.02)} ${pt(p.at)}`).join(''),
    dark: all(0.04, 0.24, 1.04),
    mid: all(-0.02, -0.16, 0.92, 0.9),
    lit: all(-0.16, -0.5, 0.64, 0.7),
    rim: lod < 1 ? '' : all(-0.3, -0.9, 0.34, 0.5),
    leaf: lod < 2 ? '' : pads.map((p) => marks('needle', [p.at[0], p.at[1] - p.ry * 0.6], p.rx * 0.95, p.ry * 0.7, p.seed, 3 + lod * 4, r * 0.035)).join(''),
    snow: all(-0.04, -0.72, 0.8, 0.6),
  })
}

/** Touceira de bambu: colmos finos que arqueiam na ponta, cada um com a sua pluma de folhas pendentes. */
const bamboo: Draw = ([x, y], r, seed, lod) => {
  const culms = Array.from({ length: 4 + lod }, (_, k) => {
    const h = r * (2.3 + noise(seed + k) * 1.4)
    const foot: Pt = [x + ((k + 0.5) / (4 + lod) - 0.5) * r * 1.5, y - noise(seed + k * 2) * r * 0.2]
    const dir = noise(seed + k * 3) < 0.62 ? -1 : 1
    const bow = dir * r * (0.35 + noise(seed + k * 5) * 0.55)
    return { foot, mid: [foot[0] + bow * 0.08, foot[1] - h * 0.92] as Pt, tip: [foot[0] + bow, foot[1] - h * 0.9] as Pt, seed: seed + k * 13, dir }
  })
  const bend = (c: (typeof culms)[number], t: number) => lerp(lerp(c.foot, c.mid, t), lerp(c.mid, c.tip, t), t)
  // Pluma: tufos ao longo do colmo, do meio à ponta, mais cheios no terço de cima.
  const plume = (k: number, dx: number, dy: number, sun: number) => culms.map((c) => Array.from({ length: 5 + lod }, (_, i) => {
    const t = 0.36 + (0.64 * i) / (4 + lod)
    const [px, py] = bend(c, t)
    const size = r * (0.12 + 0.18 * Math.sin(t * 2.9)) * k * (0.8 + noise(c.seed + i) * 0.4)
    if (noise(c.seed + i * 3) < sun) return ''
    return layer([px + (dx + (noise(c.seed + i * 2) - 0.5) * 0.7) * size, py + dy * size], size, size * 0.8, c.seed + i, c.dir * 0.5, 2 + Math.floor(lod / 2))
  }).join('')).join('')
  return plant({
    top: y - r * 3,
    wood: culms.map((c) => `M${pt(c.foot)}Q${pt(c.mid)} ${pt(c.tip)}`).join(''),
    dark: plume(1.15, 0.1, 0.24, 0),
    mid: plume(0.86, -0.1, -0.06, 0.26),
    lit: plume(0.56, -0.3, -0.26, 0.5),
    rim: plume(0.3, -0.5, -0.44, 0.68),
    leaf: lod < 3 ? '' : culms.map((c) => marks('blade', bend(c, 0.8), r * 0.2, r * 0.5, c.seed, 4 + lod * 3, r * 0.045)).join(''),
    snow: plume(0.7, -0.1, -0.36, 0.3),
  })
}

// De longe as camadas do bordo e as almofadas do pinheiro viram riscos: a copa pequena é desenhada em massas.
const afar = (far: Draw, near: Draw): Draw => (foot, r, seed, lod) => (lod < 2 ? far : near)(foot, r, seed, lod)
const roundMaple = dome({ wide: 1.12, tall: 0.74, bole: 0.34, count: [5, 7, 9, 13], lump: 1.06, gap: 0.8 })
const umbrella = dome({ wide: 0.92, tall: 0.5, bole: 1.25, count: [3, 5, 8, 11], lump: 1.05, gap: 0.8 })

export const DRAW: Record<Species, Draw> = {
  sugi: spire({ tall: 2.9, wide: 0.94, tiers: [6, 8, 9, 10], drop: 1.3, blunt: 0.08, bole: 0.3 }),
  hinoki: spire({ tall: 2.3, wide: 1, tiers: [5, 6, 8, 9], drop: 1.25, blunt: 0.32, bole: 0.26 }),
  pine: afar(umbrella, pine),
  kashi: dome({ wide: 0.98, tall: 0.92, bole: 0.3, count: [5, 7, 9, 12], lump: 1.06, gap: 0.74 }),
  shii: dome({ wide: 1.12, tall: 0.84, bole: 0.3, count: [5, 8, 12, 18], lump: 1.12, gap: 0.82 }),
  konara: dome({ wide: 0.86, tall: 1.12, bole: 0.5, count: [5, 7, 9, 14], lump: 1, gap: 0.86 }),
  sakura: dome({ wide: 1.16, tall: 0.72, bole: 0.42, count: [5, 7, 10, 15], lump: 1.06, gap: 0.86 }),
  maple: afar(roundMaple, maple),
  gold: afar(roundMaple, maple),
  bamboo,
}

const NAKED: Record<string, Habit> = {
  konara: { fork: [3, 3, 3], spread: 66, level: 0.04, ratio: 0.72, wander: 0.3 },
  sakura: { fork: [3, 3, 3], spread: 104, level: 0.26, ratio: 0.74, wander: 0.36 },
  maple: { fork: [3, 3, 3], spread: 92, level: 0.34, ratio: 0.72, wander: 0.4 },
}
/** Caduca no inverno: ramagem fina, a bruma dos raminhos em volta (dark) e a neve no dorso dos galhos. */
export const naked = (sp: Species, foot: Pt, r: number, seed: number, lod: number): Plant => {
  const habit = NAKED[sp === 'gold' ? 'maple' : sp]
  const limbs = ramify(foot, -90 + (noise(seed) - 0.5) * 14, r * 0.8, { ...habit, fork: habit.fork.slice(0, lod === 0 ? 1 : lod === 3 ? 3 : 2) }, seed)
  const tips = limbs.filter((l) => l.lvl > 0)
  const spray = tips.flatMap((l) => [-26, 4, 30].map((d, i) => `M${pt(l.to)}l${pt(polar(r * (0.2 + noise(l.seed + i) * 0.16), l.deg + d))}`)).join('')
  return plant({
    top: foot[1] - r * 2,
    stem: limbs.filter((l) => l.lvl < 2).map((l) => bole(l, r * 0.07 / (l.lvl + 1), r * 0.035 / (l.lvl + 1))).join(''),
    wood: limbs.filter((l) => l.lvl > 1).map(twig).join('') + spray,
    dark: tips.filter((l) => l.lvl === 1).map((l) => mass(l.to, r * 0.52, r * 0.44, l.seed, 6 + lod)).join(''),
    snow: tips.map((l) => bole({ ...l, from: [l.from[0], l.from[1] - r * 0.03], mid: [l.mid[0], l.mid[1] - r * 0.035], to: [l.to[0], l.to[1] - r * 0.03] }, r * 0.03, r * 0.012)).join(''),
  })
}
