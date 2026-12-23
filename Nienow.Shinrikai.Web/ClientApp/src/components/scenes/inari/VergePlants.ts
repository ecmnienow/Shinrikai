import { add, num, polar, pt, samples, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'

// Susuki e higanbana, as duas plantas da beira da estrada, em traços prontos para um path só.

export type Lily = { stem: string; core: string; back: string; petals: string; lit: string; stamens: string }
/**
 * Higanbana: seis flores numa roda no alto da haste, cada uma com as pétalas finas que se enrolam para trás e três
 * estames bem mais longos que elas, em arco para cima.
 */
export const lily = ([x, y]: Pt, h: number, k: number, seed: number): Lily => {
  const lean = pick(seed, -0.12, 0.12) * h
  const c: Pt = [x + lean, y - h]
  const heads = samples(5).map((u, i) => {
    const a = -196 + u * 212 + pick(seed + i, -9, 9)
    const base = add(c, polar(2 * k, a))
    return { a, i, near: (r: number, deg: number) => add(base, polar(r * k, deg)) }
  })
  const petals = heads.flatMap(({ a, i, near }) => [-78, -40, 6, 44, 80].map((off, j) => {
    const curl = a + off * 1.5 + (off < 0 ? -20 : 20)
    const r = pick(seed + i * 5 + j, 4.4, 5.8)
    return { a: a + off, d: `M${pt(near(0, 0))}C${pt(near(r * 0.5, a + off * 0.5))} ${pt(near(r * 1.2, a + off * 0.8))} ${pt(near(r * 1.06, curl))}` }
  }))
  return {
    stem: `M${pt([x, y])}Q${num(x + lean * 0.2)} ${num(y - h * 0.6)} ${pt(c)}`,
    core: `M${pt(add(c, [-1.6 * k, 0]))}a${num(1.6 * k)} ${num(1.5 * k)} 0 1 0 ${num(3.2 * k)} 0a${num(1.6 * k)} ${num(1.5 * k)} 0 1 0 ${num(-3.2 * k)} 0Z`,
    back: petals.filter((_, i) => i % 2).map(({ d }) => d).join(''),
    petals: petals.filter((_, i) => i % 2 === 0).map(({ d }) => d).join(''),
    lit: petals.filter(({ a }, i) => i % 2 === 0 && a > -130 && a < 0).map(({ d }) => d).join(''),
    stamens: heads.flatMap(({ a, i, near }) => [-22, 4, 26].map((off, j) => {
      const up = (-90 - a) * 0.3
      return `M${pt(near(0, 0))}Q${pt(near(6, a + off - up * 0.3))} ${pt(near(pick(seed + i * 3 + j + 40, 8.6, 11), a + off + up))}`
    })).join(''),
  }
}
export type Tussock = { blades: string; ribs: string; stems: string; plumes: string; silk: string }
/** Touceira de susuki com a raiz em (0, 0): folhas em arco, colmos e as plumas que pendem todas para o lado do vento. */
export const tussock = (h: number, n: number, plumes: number, seed: number, side = 1): Tussock => {
  const blades = samples(n - 1).map((u, i) => {
    const a = (-66 + u * 132 + pick(seed + i, -7, 7)) * (Math.PI / 180)
    const len = h * pick(seed + i + 30, 0.55, 0.9)
    const tip: Pt = [Math.sin(a) * len, -Math.cos(a) * len * 0.8 + Math.abs(Math.sin(a)) * len * 0.12]
    const mid: Pt = [Math.sin(a) * len * 0.36, -len * 0.74]
    return { tip, mid, w: h * 0.012, x: (u - 0.5) * h * 0.09 }
  })
  const heads = samples(plumes - 1).map((u, i) => {
    const x = (-0.2 + u * 0.46 + pick(seed + i + 60, -0.03, 0.03)) * h
    const top: Pt = [x, -h * pick(seed + i + 70, 0.68, 0.9)]
    const reach = h * pick(seed + i + 80, 0.13, 0.19) * side
    // Fios da pluma: os de baixo caem compridos, os da ponta seguem o eixo, que verga com o vento.
    const strands = samples(12).map((v, j): Pt[] => {
      const p = add(top, [reach * 0.75 * v * v, -h * (0.17 * v - 0.05 * v * v)])
      const long = pick(seed + i * 11 + j, 0.65, 1.15) * (1 - v * 0.35)
      return [p, add(p, [reach * 0.5 * long, -h * 0.045 * long]), add(p, [reach * long, h * pick(seed + i * 7 + j + 90, 0.02, 0.07) * (1.2 - v * 1.5)])]
    })
    return { stem: `M${num(x * 0.12)} 0Q${num(x * 0.35)} ${num(top[1] * 0.6)} ${pt(top)}`, strands }
  })
  return {
    blades: blades.map(({ tip, mid, w, x }) => `M${num(x - w)} 0Q${num(mid[0] - w)} ${num(mid[1])} ${pt(tip)}Q${num(mid[0] + w)} ${num(mid[1] + w)} ${num(x + w)} 0Z`).join(''),
    ribs: blades.map(({ tip, mid, w, x }) => `M${num(x + w)} 0Q${num(mid[0] + w * 0.8)} ${num(mid[1])} ${pt(tip)}`).join(''),
    stems: heads.map((d) => d.stem).join(''),
    plumes: heads.flatMap((d) => d.strands).map(([a, b, c]) => `M${pt(a)}Q${pt(b)} ${pt(c)}`).join(''),
    silk: heads.flatMap((d, i) => d.strands.flatMap(([a, b, c], j) => [0.45, 0.7, 0.95].map((t, m) => {
      const q: Pt = [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]]
      return `M${pt(q)}l${num(side * h * pick(seed + i * 41 + j * 3 + m, 0.012, 0.04))} ${num(h * pick(seed + i * 23 + j * 3 + m + 9, -0.014, 0.03))}`
    }))).join(''),
  }
}
