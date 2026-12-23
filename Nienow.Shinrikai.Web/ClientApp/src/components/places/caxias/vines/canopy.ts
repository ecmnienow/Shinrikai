import { noise, type Pt } from '../../../battle/art'
import { at, Batch, dab, disc, fill, lerp, poly, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { ground, HAZE, p3, px, VINEYARD, W, type Season } from '../layout'
import { halfLeaf, LATE, leaf, outline, ramp, ribs, TONES, WINE, type Blade } from './leaf'

/** A folhagem da latada: as fileiras vistas de cima, a barra que pende na esquerda e a da frente, com os ramos de perto. */
export type Leafy = Exclude<Season, 3>
export const { x0: X0, x1: X1, z0: Z0, z1: Z1, up: UP } = VINEYARD
export const top = (x: number, z: number, up = 0) => p3([x, ground(x, z) + UP + up, z])
/** Fileiras, do fundo para cá, e as videiras de cada uma. */
export const ROWS = Array.from({ length: 7 }, (_, i) => 21.1 - i * 1.82)
export const VINES = Array.from({ length: 9 }, (_, i) => 3 + i * 1.6)
// Quanto da latada as folhas cobrem e o tamanho delas.
const COVER = [0.5, 1, 0.72]
const SIZE = [0.8, 1, 0.96]
const EARTH = ['#2F5524', '#12301A', '#3A1D14']
const right = (z: number) => Math.min(X1, (W - 600) / px(z) + 0.3)

/** Manchas largas de luz e sombra, para o tapete não brilhar por igual. */
const patch = (x: number, z: number) => {
  const [i, j] = [Math.floor(x / 1.9), Math.floor(z / 2.6)]
  const [u, v] = [(x / 1.9) % 1, (z / 2.6) % 1].map((k) => k * k * (3 - 2 * k))
  const n = (a: number, b: number) => noise((i + a) * 17 + (j + b) * 43 + 5)
  return (n(0, 0) * (1 - u) + n(1, 0) * u) * (1 - v) + (n(0, 1) * (1 - u) + n(1, 1) * u) * v
}
/** No outono, a cor da videira que cresce em (x, z): 0 ouro, 1 vinho, 2 ainda verde. */
const turn = (s: Leafy, x: number, z: number) => {
  const v = s === 2 ? patch(x * 0.8 + 11, z * 1.3 + 4) : 0.5
  return v > 0.62 ? 1 : v < 0.3 ? 2 : 0
}
type Spray = { b: Blade; lit: number; hue?: number }
/** Folhas de um plano só, das escuras para as acesas; de perto, com a metade da dobra e as nervuras. */
const sheet = (s: Leafy, leaves: Spray[], level: number, mist = 0): Ink[] => {
  const tiers = Array.from({ length: 21 }, () => ['', '', ''])
  for (const { b, lit, hue = 0 } of leaves) {
    const tier = tiers[Math.max(0, Math.min(6, Math.round(lit * 6))) * 3 + hue]
    tier[0] += outline(level, b)
    if (level) {
      tier[1] += halfLeaf(level, b)
      tier[2] += ribs(b)
    }
  }
  return tiers.flatMap(([all, half, veins], k) => {
    const [ink, shade] = [0, 0.2].map((d) => tint(ramp([TONES[s], WINE, LATE][k % 3], Math.floor(k / 3) / 6 - d), HAZE[s], mist))
    return all ? [fill(all, ink), ...(half ? [fill(half, shade), stroke(veins, tint(ink, '#F4F4B8', 0.35), 0.6, 0.7)] : [])] : []
  })
}

/** Uma fileira vista de cima e de frente: uma sebe baixa, acesa na crista e no lado esquerdo de cada videira. */
const ridge = (r: Rng, s: Leafy, z: number, i: number, url: (n: string) => string): Ink[] => {
  const [k, tall] = [px(z), 0.7 + i * 0.05]
  const hump = (x: number) => 0.5 + 0.5 * Math.cos(((x - 3) / 1.6) * 6.283)
  const height = (x: number) => (0.13 + 0.13 * hump(x) + 0.07 * Math.sin(x * 5.3 + z)) * tall * Math.min(1, (x - X0 + 0.35) / 0.6)
  const crest = (x: number) => top(x, z, height(x))
  const foot = (x: number) => top(x, Math.max(Z0, z - 0.95), -0.03)
  const [xs, end] = [Array.from({ length: 34 }, (_, j) => X0 - 0.05 + ((right(z) - X0) * j) / 33), right(z)]
  const count = ((end - X0) * k * (foot(3)[1] - crest(3)[1] + 6)) / (k * 0.1) ** 2
  const leaves = Array.from({ length: Math.round(count * 1.5 * COVER[s]) }, () => {
    const [x, v] = [r(X0 - 0.12, end), r() ** 0.85]
    const [a, b] = lerp(crest(x), foot(x), v)
    const side = Math.sin(((x - 3) / 1.6) * 6.283)
    const lit = 0.82 - v ** 0.8 * 0.76 - side * 0.16 + (patch(x, z) - 0.5) * 0.44 + r(-0.12, 0.12)
    return { b: { x: a, y: b - k * 0.03, z: k * r(0.07, 0.115) * SIZE[s], a: r(-1.3, 1.3), flat: r(0.5, 0.95), l: r(0.6, 1), r: r(0.6, 1) }, lit, hue: turn(s, x + r(-0.3, 0.3), z) }
  })
  // Brotos que passam da crista e quebram a linha.
  const sprigs = Array.from({ length: s === 1 ? 26 : 34 }, () => {
    const x = r(X0, end)
    const [a, b] = crest(x)
    return [0, 1, 2].map((n) => ({ b: { x: a + r(-0.5, 1) * k * 0.05 * n, y: b - k * 0.045 * n, z: k * (0.075 - n * 0.016), a: r(-1.4, 1.4), flat: 0.8 }, lit: r(0.62, 1), hue: turn(s, x, z) }))
  }).flat()
  const mist = (1 - i / 6) * 0.13
  return [
    fill(poly([...xs.map(crest), ...[...xs].reverse().map(foot)]), tint(EARTH[s], HAZE[s], mist), [0.42, 1, 0.66][s]),
    ...sheet(s, leaves, i < 3 ? 0 : 1, mist),
    fill(poly([...xs.slice(1).map((x) => lerp(crest(x), foot(x), 0.1)), ...[...xs].slice(1).reverse().map(foot)]), url('cx-vines-foot'), [0.8, 1, 1][s]),
    ...sheet(s, sprigs, i < 3 ? 0 : 1, mist),
  ]
}
/** Folhas que pendem na ponta das fileiras, ao sol da esquerda. */
const flank = (r: Rng, s: Leafy, z: number, i: number): Ink[] => {
  const leaves = Array.from({ length: Math.round(58 * COVER[s]) }, () => {
    const [d, near] = [r() ** 1.3, Math.max(Z0, z + r(-0.95, 0.95))]
    const drop = d * (0.34 + 0.2 * Math.sin(near * 3.4))
    return { b: { x: 0, y: 0, z: px(near) * r(0.07, 0.115) * SIZE[s], a: r(-0.9, 0.9), l: r(0.6, 1), r: r(0.45, 1), bend: r(-0.2, 0.2) },
      p: top(X0 + r(-0.16, 0.12), near, 0.16 - drop), lit: 0.8 - d * 0.62 + r(-0.2, 0.18), hue: turn(s, 2, near) }
  })
  const spray = leaves.map(({ b, p, lit, hue }) => ({ b: { ...b, x: p[0], y: p[1] }, lit, hue }))
  // Nas duas fileiras de cá, uma parte das folhas já é das que se veem de perto.
  const near = i > 4 ? 10 : 0
  return [...sheet(s, spray.slice(near), i < 2 ? 0 : 1, (1 - i / 6) * 0.13), ...spray.slice(0, near).flatMap(({ b, lit, hue }) => leaf(r, b, lit, s, hue))]
}
export const canopy = (r: Rng, s: Leafy, url: (n: string) => string) => ROWS.flatMap((z, i) => [...ridge(r, s, z, i, url), ...flank(r, s, z, i)])

/** Barra da frente: o escuro de dentro, as folhas de meia distância e, por cima, as de perto, uma a uma. */
export const curtain = (r: Rng, s: Leafy): Ink[] => {
  const hang = (n: number, reach: number, light: number, size = 1) => Array.from({ length: Math.round(n * (s === 1 ? 1 : COVER[s] + 0.1)) }, () => {
    const [x, d] = [r(X0 - 0.12, 6.1), r() ** 1.15]
    const [a, b] = top(x, Z0, 0.17 + 0.08 * Math.sin(x * 3.3 + 1) + r(-0.04, 0.04) - d * (reach + 0.13 * Math.sin(x * 4.7) + 0.06 * Math.sin(x * 11.3)))
    return { b: { x: a, y: b, z: px(Z0) * r(0.078, 0.128) * SIZE[s] * size, a: r(-0.75, 0.75) + (d - 0.4) * 0.2, l: r(0.55, 1), r: r(0.55, 1), bend: r(-0.2, 0.2) },
      lit: light - d * 0.75 + (patch(x, 3) - 0.5) * 0.5 + r(-0.17, 0.17), hue: turn(s, x, Z0), d }
  })
  return [
    ...sheet(s, hang(130, 0.6, s === 2 ? 0.36 : 0.26), 1), ...sheet(s, hang(90, 0.4, 0.66), 1),
    ...hang(72, 0.44, 0.86, 1.26).sort((a, b) => b.d - a.d).flatMap(({ b, lit, hue }) => leaf(r, b, lit, s, hue)),
  ]
}

type Stem = { len: number; a: number; curl: number; n: number; z: number; lit: number }
const WOOD = ['#8FB24A', '#6F7F38', '#9A5A34']
/** Gavinha: sai em arco e se enrola na ponta. */
export const tendril = ([x, y]: Pt, z: number, side: number) =>
  `M${at([x, y])}c${at([side * z * 0.5, z * 0.1])} ${at([side * z * 1.1, z * 0.5])} ${at([side * z * 1.05, z * 1.15])}s${at([-side * z * 0.5, z * 0.55])} ${at([-side * z * 0.5, z * 0.1])}s${at([side * z * 0.36, -z * 0.12])} ${at([side * z * 0.3, z * 0.1])}`
/** Inflorescência da primavera: um cachinho de botões verdes, ainda sem pétala. */
const bloom = (r: Rng, [x, y]: Pt, z: number): Ink[] => {
  const beads = new Batch()
  for (let i = 0; i < 26; i++) {
    const t = i / 26
    beads.add(r() < 0.5 ? '#DDE99A' : '#A9C45E', disc([x + r(-1, 1) * z * 0.36 * (1 - t * 0.8), y + z * (0.25 + t * 1.25)], z * 0.085))
  }
  return [stroke(`M${at([x, y])}l${at([z * 0.04, z * 1.4])}`, '#7C9A44', z * 0.07), ...beads.fills()]
}
/** Ponta do broto: as folhinhas ainda enroladas, de feltro rosado. */
const tip = ([x, y]: Pt, z: number): Ink[] => [
  fill(dab(x - z * 0.1, y + z * 0.16, z * 0.62, z * 0.22, 1.9), '#C9808A'), fill(dab(x + z * 0.12, y + z * 0.12, z * 0.6, z * 0.24, 1.2), '#EFC9B4'),
  fill(dab(x + z * 0.14, y + z * 0.1, z * 0.36, z * 0.08, 1.2), '#FFF1E2'),
]
/** Ramo de perto: a haste em curva, as folhas alternadas que diminuem até o broto e, do outro lado, gavinha ou flor. */
export const shoot = (r: Rng, s: Leafy, root: Pt, { len, a, curl, n, z, lit }: Stem): Ink[] => {
  const pts: Pt[] = [root]
  for (let i = 1; i <= n; i++) {
    const g = a + curl * (i / n) ** 1.4
    pts.push([pts[i - 1][0] + (Math.cos(g) * len) / n, pts[i - 1][1] + (Math.sin(g) * len) / n])
  }
  const nodes = pts.slice(1).map((p, i) => {
    const [side, k] = [i % 2 ? 1 : -1, z * (1 - 0.6 * (i / n) ** 1.3) * r(0.86, 1.1)]
    const q: Pt = [p[0] + side * k * r(0.4, 0.75), p[1] + k * r(-0.3, 0.15)]
    return { p, q, k, side, i }
  })
  const kept = nodes.filter(({ i }) => s !== 2 || i % 3 !== 1 || r() < 0.4)
  return [
    stroke(smooth(pts), tint(WOOD[s], '#1E2A14', 0.45), z * 0.15), stroke(smooth(pts.map(([x, y]) => [x - z * 0.02, y - z * 0.03])), WOOD[s], z * 0.08),
    stroke(nodes.map(({ p, q }) => `M${at(p)}Q${at([(p[0] + q[0]) / 2, Math.min(p[1], q[1]) - z * 0.12])} ${at(q)}`).join(''), tint(WOOD[s], '#D0705A', s === 0 ? 0.25 : 0.4), Math.max(0.7, z * 0.06)),
    ...nodes.filter(({ i }) => i % 3 === 2).flatMap(({ p, k, side }) => (s === 0 ? bloom(r, p, k * 1.1) : [stroke(tendril(p, k * 0.9, -side), s === 1 ? '#A4C45A' : '#A8683A', Math.max(0.6, z * 0.045))])),
    ...(s === 0 ? tip(pts[n], z) : []), ...kept.reverse().flatMap(({ q, k, side, i }) => leaf(r, {
      x: q[0], y: q[1], z: k, a: -side * r(0.05, 0.6), l: side < 0 ? r(0.85, 1) : r(0.5, 0.95), r: side > 0 ? r(0.85, 1) : r(0.5, 0.95), bend: side * r(-0.1, 0.25),
      flat: r(0.82, 1),
    }, lit - (i / n) * 0.3 - side * 0.08 + r(-0.14, 0.14), s, turn(s, (root[0] - 610) / px(Z0), Z0))),
  ]
}
