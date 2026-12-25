import { add, at, blob, dist, frame, noise, polar, pt, samples, type Pt } from '../../battle/art'
import { mid, pick, smooth, soft } from './layout'

/*
 * O que cresce no vale: o musgo que veste as pedras e as raízes, as samambaias, as folhas e a ramagem do sugi. A luz vem
 * da esquerda e de cima, então o lado aceso de tudo é o de cima à esquerda.
 */

/** Folha de p até a ponta, len de comprimento, a deg graus; fat é a barriga. */
export const leaf = (p: Pt, len: number, deg: number, fat = 0.3) => {
  const tip = add(p, polar(len, deg))
  const m = mid(p, tip)
  return `M${pt(p)}Q${pt(add(m, polar(len * fat, deg + 90)))} ${pt(tip)}Q${pt(add(m, polar(len * fat, deg - 90)))} ${pt(p)}Z`
}

/** n + 1 pontos a passos iguais ao longo da poligonal. */
export const along = (pts: Pt[], n: number): Pt[] => {
  const lens = pts.slice(1).map((p, i) => dist(pts[i], p))
  const total = lens.reduce((a, b) => a + b, 0)
  return samples(n).map((u) => {
    let d = u * total
    let i = 0
    while (i < lens.length - 1 && d > lens[i]) d -= lens[i++]
    const t = Math.min(1, d / lens[i])
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]
  })
}

/**
 * Almofada de musgo sobre o contorno de cima de uma pedra ou raiz (top, da esquerda para a direita): incha acima dele em
 * bolos, escorre por baixo em línguas desiguais (drip) e devolve o corpo, a luz do alto à esquerda e a borda acesa.
 */
export const cushion = (top: Pt[], thick: number, drip: number, seed: number) => {
  const n = Math.max(5, Math.round(dist(top[0], top[top.length - 1]) / 5))
  const base = along(top, n)
  const swell = (k: number) => Math.sin(Math.PI * (0.06 + (0.88 * k) / n)) ** 0.6
  // Línguas desiguais: duas ondas de período e fase sorteados, afiadas pela potência.
  const tongue = (k: number) => Math.max(0, Math.sin(k * pick(seed, 0.45, 0.8) + seed) * 0.6 + Math.sin(k * pick(seed + 1, 1.2, 1.8) + seed * 2) * 0.4) ** 1.4
  const up = base.map(([x, y], k): Pt => [x, y - thick * swell(k) * pick(seed + k, 0.5, 1)])
  const down = base.map(([x, y], k): Pt => [x + pick(seed + k + 40, -1, 1), y + drip * swell(k) * (0.3 + 0.7 * tongue(k) * pick(seed + k + 80, 0.6, 1))])
  const sunny = up.slice(0, Math.ceil(n * 0.72))
  return {
    body: soft([...up, ...down.reverse()]),
    lit: soft([...sunny, ...sunny.slice().reverse().map(([x, y], k): Pt => [x + 1.2, y + thick * pick(seed + k + 120, 0.45, 0.85) + 0.8])]),
    rim: smooth(up.slice(0, Math.ceil(n * 0.5))),
  }
}

/** Fronde ao longo da cúbica c: pinas dos dois lados, cheias no meio e miúdas na ponta; up é o lado de cima, que pega a luz. */
export const frond = (c: Pt[], width: number, seed: number, n = 13) => {
  const sides = [1, -1].map((side) => samples(n).slice(1, -1).map((t, k) => {
    const { tx, ty, nx, ny } = frame(c, t)
    const len = width * Math.sin(Math.PI * (0.12 + t * 0.88)) ** 0.7 * pick(seed + k * 2 + side, 0.82, 1.12)
    return leaf(at(c, t), len, (Math.atan2(side * ny * 0.8 + ty * 0.65, side * nx * 0.8 + tx * 0.65) * 180) / Math.PI, 0.2)
  }).join(''))
  const up = frame(c, 0.5).ny < 0 ? 0 : 1
  return { rib: `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`, up: sides[up], down: sides[1 - up] }
}

/**
 * Touceira de samambaia com a raiz em p: n frondes em leque de from a to graus (−90 é para cima), compridas len, que
 * arqueiam para fora e pendem na ponta. As de trás ficam na sombra; as da frente, viradas para a esquerda, acendem.
 */
export const fern = (p: Pt, len: number, n: number, [from, to]: [number, number], seed: number) => {
  const all = samples(n - 1).map((u, k) => {
    const deg = from + (to - from) * u + pick(seed + k, -6, 6)
    const l = len * pick(seed + k + 20, 0.72, 1.08)
    const out = Math.cos((deg * Math.PI) / 180)
    const tip = add(p, [Math.cos((deg * Math.PI) / 180) * l, Math.sin((deg * Math.PI) / 180) * l * 0.62 + l * 0.18])
    const c: Pt[] = [p, add(p, polar(l * 0.42, deg)), add(tip, [-out * l * 0.12, -l * 0.3]), tip]
    return { back: noise(seed + k + 900) < 0.4, ...frond(c, l * 0.15, seed + k * 31, Math.max(12, Math.round(l / 2.6))) }
  })
  const of = (back: boolean, key: 'up' | 'down' | 'rib') => all.filter((f) => f.back === back).map((f) => f[key]).join('')
  return { far: of(true, 'up') + of(true, 'down'), farRib: of(true, 'rib'), shade: of(false, 'down'), lit: of(false, 'up'), rib: of(false, 'rib') }
}

/** Nuvem de agulhas do sugi vista de baixo: contorno eriçado de pontas finas, em gomos, em volta de c. */
export const tuft = ([cx, cy]: Pt, rx: number, ry: number, seed: number) => `M${samples(140).slice(1).map((u, k) => {
  const a = u * Math.PI * 2
  const r = (k % 2 ? 1 : 0.93 - noise(seed + k) * 0.05) * (0.8 + noise(seed + Math.floor(k / 9)) * 0.22 + noise(seed + 50 + Math.floor(k / 4)) * 0.08)
  return pt([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r])
}).join('L')}Z`

/** Ramagem do sugi: um cacho de agulhas que pende e vira a ponta. */
export const spray = (p: Pt, deg: number, len: number, w: number, curl: number) => {
  const c: Pt[] = [p, add(p, polar(len * 0.35, deg)), add(p, polar(len * 0.75, deg + curl * 0.5)), add(p, polar(len, deg + curl))]
  const edge = (side: number) => [0.1, 0.26, 0.42, 0.58, 0.74, 0.88].flatMap((t) => {
    const { nx, ny } = frame(c, t)
    const h = w * Math.sin(Math.PI * (0.2 + t * 0.72)) * side
    return [add(at(c, t), [nx * h * 0.7, ny * h * 0.7]), add(at(c, t + 0.12), [nx * h * 1.25, ny * h * 1.25])]
  })
  return `M${[p, ...edge(1), c[3], ...edge(-1).reverse()].map(pt).join('L')}Z`
}

/** Moita de folhas largas em c: a massa na sombra e as folhas da borda, as de cima à esquerda acesas. */
export const bush = (c: Pt, r: number, size: number, seed: number) => {
  const cover = (shift: number, reach: number, count: number, part: number) => Array.from({ length: count }, (_, k) => {
    const d = Math.sqrt((k + 0.5) / count) * r * reach
    const [dx, dy] = polar(d, k * 137.5 + seed)
    return leaf(add(c, [dx - r * shift * 0.8, dy * 0.7 - r * shift]), size * pick(seed + k * 3 + part, 0.7, 1.25), (Math.atan2(dy * 0.6 + r * 0.4, dx) * 180) / Math.PI + pick(seed + k * 5 + part, -30, 30))
  }).join('')
  const n = Math.round((r / size) ** 2 * 3)
  return { dark: blob(c, r * 0.85, r * 0.6, seed, 0.4) + cover(0, 1, n * 2, 0), base: cover(0.15, 0.8, n, 100), lit: cover(0.32, 0.55, Math.ceil(n * 0.6), 200) }
}
