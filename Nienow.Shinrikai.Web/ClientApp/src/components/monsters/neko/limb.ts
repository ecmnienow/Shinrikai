import { type Pt, type Shape } from '../../battle/art'

/** Contorno fechado e liso pelos pontos dados, em cúbicas: o pelo da borda nasce exatamente nele. */
export const closed = (ring: Pt[]): Shape => {
  const p = (i: number) => ring[(i + ring.length) % ring.length]
  return {
    start: ring[0],
    segs: ring.map(([x, y], i) => {
      const [[ox, oy], [qx, qy], [rx, ry]] = [p(i - 1), p(i + 1), p(i + 2)]
      return [[x + (qx - ox) / 6, y + (qy - oy) / 6], [qx - (rx - x) / 6, qy - (ry - y) / 6], [qx, qy]]
    }),
  }
}

/** Membro de a até b pela carne de cada lado em cada altura: [t, frente, trás], com t além de 0 e 1 para arredondar as pontas. */
export function limb(a: Pt, b: Pt, stations: [number, number, number][]): Shape {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy)
  const on = (t: number, off: number): Pt => [a[0] + dx * t - (dy / len) * off, a[1] + dy * t + (dx / len) * off]
  return closed([...stations.map(([t, front]) => on(t, front)), ...stations.map(([t, , rear]) => on(t, -rear)).reverse()])
}

/** Risco que atravessa o membro na altura t, da borda de trás para a frente, arqueado em volta da carne. */
export function band(a: Pt, b: Pt, t: number, rear: number, front: number, sag = 0.08): Pt[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy)
  const on = (u: number, off: number): Pt => [a[0] + dx * u - (dy / len) * off, a[1] + dy * u + (dx / len) * off]
  return [on(t, -rear), on(t + sag, -rear * 0.4), on(t + sag, front * 0.4), on(t + sag * 0.4, front)]
}
