import { add, at, blob, frame, polar, pt, samples, type Pt } from '../../battle/art'
import type { Drum } from './basalt'
import { mid, pick, soft } from './layout'

/*
 * Folhas da mata de Jōren: a folha solta, a moita (as mesmas folhas em volta de um centro, com a luz da lua no alto à
 * direita), a folha do bordo, o musgo e a haikomochi-shida, a samambaia que pende dos paredões e é símbolo do lugar.
 */
export const leaf = (p: Pt, len: number, deg: number, fat = 0.3) => {
  const tip = add(p, polar(len, deg))
  const m = mid(p, tip)
  return `M${pt(p)}Q${pt(add(m, polar(len * fat, deg + 90)))} ${pt(tip)}Q${pt(add(m, polar(len * fat, deg - 90)))} ${pt(p)}`
}

/** Moita de raio r em c: a sombra inteira, o meio-tom, a luz e o brilho, cada um menor e mais para a lua. */
export const clump = (c: Pt, r: number, size: number, seed: number) => {
  const cover = (shift: number, reach: number, density: number, part: number) => {
    const n = Math.round(density * (r * reach) ** 2 / size ** 2)
    return Array.from({ length: n }, (_, k) => {
      const d = Math.sqrt((k + 0.5) / n) * r * reach * pick(seed + k + part, 0.85, 1.12)
      const [dx, dy] = polar(d, k * 137.5 + seed)
      // As de fora apontam para fora; todas pendem um pouco.
      return leaf(add(c, [dx + r * shift * 0.8, dy * 0.78 - r * shift]), size * pick(seed + k * 3 + part, 0.7, 1.25), (Math.atan2(dy * 0.6 + r * 0.42, dx) * 180) / Math.PI + pick(seed + k * 5 + part, -34, 34))
    }).join('')
  }
  return { dark: blob(c, r * 0.8, r * 0.62, seed, 0.4) + cover(0, 1, 7, 0), base: cover(0.12, 0.88, 5, 100), lit: cover(0.28, 0.66, 3.4, 200), rim: cover(0.42, 0.46, 1.8, 300) }
}

/** Folha de bordo com a haste em p: cinco pontas abertas em volta de deg. */
export const maple = (p: Pt, r: number, deg: number) => [-104, -52, 0, 52, 104].map((a, i) => leaf(p, r * [0.62, 0.9, 1, 0.9, 0.62][i], deg + a, 0.2)).join('')

/** Fronde pendente: sai de p para o lado dir, arqueia e cai len; as pinas encurtam nas duas pontas. */
export const frond = (p: Pt, dir: number, len: number, seed: number) => {
  const c: Pt[] = [p, add(p, [dir * len * 0.2, -len * 0.1]), add(p, [dir * len * pick(seed, 0.3, 0.46), len * 0.36]), add(p, [dir * len * pick(seed + 1, 0.22, 0.4), len])]
  return {
    rib: `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`,
    pinnae: samples(Math.round(len / 1.5)).slice(1).map((t) => {
      const { tx, ty } = frame(c, t)
      const deg = (Math.atan2(ty, tx) * 180) / Math.PI
      const reach = len * 0.19 * Math.sin(Math.PI * (0.12 + t * 0.84)) + 0.6
      return [-1, 1].map((side) => leaf(at(c, t), reach * pick(seed + t * 90 + side, 0.85, 1.1), deg + side * (66 - t * 22), 0.17)).join('')
    }).join(''),
  }
}

/** Tapete de musgo sobre topos vizinhos (run): acompanha os degraus e escorre pela frente em línguas desiguais. */
export const carpet = (run: Drum[], drip: number, seed: number) => {
  const top = run.flatMap(({ x, w, y }, k): Pt[] => [[x - 0.4, y - 0.6], [x + w * pick(seed + k, 0.3, 0.7), y - pick(seed + k + 20, 1.2, 2.6)], [x + w + 0.2, y - 0.4]])
  const hang = run.flatMap(({ x, w, y }, k) => [0.04, 0.22, 0.42, 0.6, 0.8, 0.98].map((u, i): Pt => [x + w * u, y + 1 + drip * (i % 2 ? pick(seed + k * 6 + i, 0.4, 1.2) : pick(seed + k * 6 + i, 0.1, 0.35))]))
  return { body: `${soft([...top, ...hang.reverse()])}Z`, lit: `${soft([...top, ...top.slice().reverse().map(([x, y]): Pt => [x - 0.6, y + 1.5])])}Z` }
}
