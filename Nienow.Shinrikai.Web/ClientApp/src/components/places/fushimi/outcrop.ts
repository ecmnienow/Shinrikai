import { noise, num, pt, type Pt } from '../../battle/art'
import { lerp, poly } from '../fluelen/draw'
import { billow, mass } from './leafage'

/** Tronco tombado há anos: atravessa a grota, com o torrão das raízes no ar, o topo partido e o musgo no dorso. */
export const fallen = ([x, y]: Pt, len: number, seed: number) => {
  const [a, b]: Pt[] = [[x, y], [x + len, y - len * 0.2]]
  const r = len * 0.055
  const edge = (t: number, side: number): Pt => {
    const [px, py] = lerp(a, b, t)
    return [px + side * 0.2 * r, py - side * r * (1 - t * 0.4)]
  }
  return {
    body: `M${pt(edge(0, 1))}L${pt(edge(1, 1))}l${num(r * 0.9)} ${num(r * 0.1)}l${num(-r * 0.7)} ${num(r * 0.5)}l${num(r * 0.8)} ${num(r * 0.4)}L${pt(edge(1, -1))}L${pt(edge(0, -1))}Z`,
    under: poly([edge(0, -0.2), edge(1, -0.2), edge(1, -1), edge(0, -1)]),
    roots: Array.from({ length: 9 }, (_, k) => {
      const deg = 90 + k * 22.5
      const l = r * (1.6 + noise(seed + k) * 1.5)
      const [dx, dy] = [Math.cos((deg * Math.PI) / 180) * l * 0.7, Math.sin((deg * Math.PI) / 180) * l]
      return `M${pt([a[0], a[1] - r * 0.4])}L${num(a[0] + dx * 0.6 - dy * 0.1)} ${num(a[1] + dy * 0.6)}L${num(a[0] + dx)} ${num(a[1] + dy)}L${num(a[0] + dx * 0.5 + dy * 0.16)} ${num(a[1] + dy * 0.5)}Z`
    }).join('') + mass([a[0], a[1]], r * 1.1, r * 1.5, seed, 9),
    moss: Array.from({ length: 6 }, (_, k) => billow(edge(0.1 + k * 0.15, 0.8), r * (1.1 + noise(seed + k) * 0.9), r * 0.5, seed + k * 7, 5)).join(''),
    stubs: [0.35, 0.6, 0.82].map((t, k) => `M${pt(edge(t, 0.8))}l${num(r * (k - 0.6))} ${num(-r * (1.4 + k * 0.5))}`).join(''),
    snow: poly([edge(0.02, 1.5), edge(0.5, 1.75), edge(0.98, 1.5), edge(0.98, 0.8), edge(0.5, 0.95), edge(0.02, 0.8)]),
  }
}
