import { noise, type Pt } from '../../../battle/art'
import { at, Batch, disc, fill, lerp, pick, puff, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, g3, px, type Season } from '../layout'
import { ROWS, top, VINES, X0, X1 } from './canopy'
import { tufts } from './trellis'

/** As videiras: troncos velhos, cada um torcido de um jeito, com a casca que solta em tiras, e os braços podados. */
const SOIL = [['#6B4B31', '#94704A'], ['#2E2A1C', '#5A4A2C'], ['#54382A', '#82603C'], ['#6C5442', '#A08A72']]
const VIME = ['#8A5A22', '#D9A648']

/** Um tronco do chão ao arame. near liga a casca, as tiras e os nós, que de longe não se leem. */
export const trunk = (r: Rng, x: number, z: number, s: Season, near: boolean): Ink[] => {
  const [k, base, head] = [px(z), g3(x + r(-0.12, 0.12), z), top(x, z, -0.02)]
  const [sway, crook, twist] = [r(-0.09, 0.09) * k, r(0.3, 0.7), r(-1.4, 1.4)]
  const seed = Math.floor(r(1, 900))
  const mid = (t: number) => base[0] + (head[0] - base[0]) * t + sway * Math.sin(t * 3.14) + (Math.abs(t - crook) < 0.16 ? (0.16 - Math.abs(t - crook)) * k * 0.34 * Math.sign(sway) : 0) + Math.sin(t * 8 + seed) * k * 0.012
  const wide = (t: number) => k * (0.046 + 0.032 * (1 - t) ** 4 + 0.02 * t ** 7 + 0.011 * noise(seed + Math.floor(t * 9)))
  const on = (u: number, t: number): Pt => [mid(t) + u * wide(t), base[1] + (head[1] - base[1]) * t]
  const band = (u0: number, u1: number, n = near ? 13 : 7) => {
    const ts = Array.from({ length: n }, (_, i) => i / (n - 1))
    return smooth([...ts.map((t) => on(u0, t)), ...ts.reverse().map((t) => on(u1, t))], true)
  }
  const [w, [soil, lit]] = [k * 0.05, SOIL[s]]
  const ground = [
    fill(disc([base[0] + w * 2.6, base[1] - w * 0.4], w * 5, w * 1), '#10261A', 0.36), fill(puff(r, base[0], base[1] + w * 0.1, w * 4.2, w * 0.95, 12, 0.3), soil, 0.85),
    fill(puff(r, base[0] - w * 1.2, base[1] - w * 0.1, w * 2.3, w * 0.45, 9, 0.3), lit, 0.75),
  ]
  const body = [fill(band(-1, 1), '#4A382C'), fill(band(-1, -0.3), '#97795E'), fill(band(0.42, 1), '#21160F')]
  if (!near) return [...ground, ...body]
  const [fibres, strips] = [new Batch(), new Batch()]
  for (let i = 0; i < 34; i++) {
    const [u, t, l] = [r(-0.9, 0.85), r(0.02, 0.8), r(0.06, 0.2)]
    const color = u < -0.2 ? pick(r, ['#C9AC8A', '#6A503C', '#E2CBA8']) : pick(r, ['#17100C', '#7A6049', '#5E4838'])
    fibres.add(color, smooth([0, 0.5, 1].map((n) => on(Math.max(-0.95, Math.min(0.95, u + twist * l * n)), t + l * n))))
  }
  // Tiras soltas: presas em cima, elas abrem para fora e pendem.
  for (let i = 0; i < 8; i++) {
    const [side, t, l] = [i % 2 ? 1 : -1, r(0.2, 0.92), w * r(2.4, 6)]
    const [a, b] = on(side * 0.72, t)
    strips.add(side < 0 ? pick(r, ['#B99A78', '#8C6F55']) : pick(r, ['#3A2A20', '#6A503C']),
      `M${at([a, b])}q${at([side * w * 0.5, l * 0.35])} ${at([side * w * r(0.4, 0.95), l])}q${at([-side * w * 0.55, -l * 0.4])} ${at([-side * w * 0.6, -l * 0.86])}Z`)
  }
  const [scar, tie] = [on(-0.25, r(0.45, 0.8)), r(0.2, 0.36)]
  const vime = [0, 0.012, 0.024].map((d) => `M${at(on(-1.12, tie + d))}q${at([w, w * 0.4])} ${at([w * 2.2, -w * 0.1])}`).join('')
  return [
    ...ground, ...body, fill(band(-0.98, -0.66), '#C4A583', 0.7), ...fibres.strokes(Math.max(0.6, w * 0.16), 0.85), ...strips.fills(),
    fill(disc(scar, w * 0.42, w * 0.56), '#2A1C14'), fill(disc([scar[0] - w * 0.06, scar[1] - w * 0.06], w * 0.27, w * 0.38), '#C8A77E'),
    stroke(disc(scar, w * 0.13, w * 0.19), '#7A5B40', w * 0.08),
    stroke(vime, VIME[0], w * 0.3), stroke(vime, VIME[1], w * 0.13),
    ...tufts(r, base, w * 3.6, w * 1.7, [['#5B9438', '#98C650'], ['#2F5E2B', '#5F9239'], ['#7A7A38', '#B8A44C'], ['#8C986A', FROST[1]]][s], 16),
  ]
}

const patchy = (v: number) => noise(Math.floor(v * 3.1) + 60)
/** Braços e varas: do alto de cada tronco abrem dois braços pela fileira e as varas podadas, amarradas ao arame com vime. */
export const arms = (r: Rng, s: Season): Ink[] => ROWS.flatMap((z, i) => {
  const [k, far] = [px(z), (1 - i / 6) * 0.42]
  const out = { arm: '', crust: '', cane: '', knot: '', tie: '', rime: '', spur: '' }
  const cane = (x: number, g: number, len: number, lift: number) => {
    const on = (t: number, up = 0) => top(Math.max(X0 - 0.1, Math.min(X1, x + Math.cos(g) * len * t)), z + Math.sin(g) * len * t, 0.02 + Math.sin(t * 2.6) * lift + up)
    const pts = [0, 0.2, 0.45, 0.72, 1].map((t) => on(t, r(-0.012, 0.012)))
    out.cane += smooth(pts)
    if (r() < 0.6) for (let t = r(0.62, 0.8); t <= 1; t += r(0.014, 0.05)) out.rime += `M${at(on(t, r(0.004, 0.024)))}h.1`
    for (let t = 0.16; t < 1; t += 0.14) out.knot += disc(on(t), k * 0.013)
    if (r() < 0.45) out.tie += `M${at([pts[3][0], pts[3][1] - k * 0.022])}l${at([k * 0.008, k * 0.044])}`
  }
  for (const x of VINES) {
    for (const side of [-1, 1]) {
      const pts = [0, 0.16, 0.34, 0.55, 0.8].map((d) => top(Math.max(X0, Math.min(X1, x + side * d)), z + r(-0.04, 0.04), r(-0.02, 0.05) * Math.min(1, d * 6)))
      out.arm += smooth(pts)
      out.crust += smooth(pts.slice(0, 4).map(([a, b]) => [a, b - k * 0.012]))
      for (let t = 0; t < 1; t += r(0.02, 0.08)) if (patchy(x + side * t * 3 + z) > 0.62) out.rime += `M${at([lerp(pts[1], pts[3], t)[0], lerp(pts[1], pts[3], t)[1] - k * r(0.014, 0.03)])}h.1`
      for (const [a, b] of pts.slice(1)) out.spur += `M${at([a, b])}q${at([r(-0.02, 0.02) * k, -k * 0.05])} ${at([r(-0.06, 0.06) * k, -k * r(0.07, 0.13)])}`
    }
    for (let n = 0; n < 9; n++) cane(x + r(-0.3, 0.3), (n / 9) * 6.283 + r(-0.35, 0.35), r(0.6, 1.15), r(0.03, 0.2))
  }
  const ink = (c: string) => tint(c, s === 3 ? '#C2CDD0' : '#7F9A5C', far)
  return [
    stroke(out.cane, ink('#4A3024'), k * 0.03), stroke(out.cane, ink('#A5754F'), k * 0.016), fill(out.knot, ink('#6A4632')), stroke(out.spur, ink('#6E4C36'), k * 0.022),
    stroke(out.arm, ink('#33251D'), k * 0.054), stroke(out.arm, ink('#7C604A'), k * 0.03), stroke(out.crust, ink('#B0906E'), k * 0.009, 0.8),
    stroke(out.tie, ink('#C99538'), Math.max(0.7, k * 0.016)),
    ...(s === 3 ? [stroke(out.rime, FROST[0], Math.max(0.8, k * 0.014), 0.8)] : []),
  ]
})
