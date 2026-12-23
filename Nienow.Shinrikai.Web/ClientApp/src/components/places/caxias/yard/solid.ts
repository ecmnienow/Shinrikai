import type { Pt } from '../../../battle/art'
import { Batch, fill, line, poly, stroke, tint, type Ink } from '../draw'
import { ground, p3, type P3 } from '../layout'

/** Sólidos do pátio, postos pela câmera: cada face pega a luz pelo lado para onde está virada, e as de costas somem. */
const EYE: P3 = [0, 3.4, 0]
const SUN: P3 = [-0.55, 0.62, -0.56]
export type Tone = [string, string]
/** Objeto com o pé em (x, z), girado de a: dentro dele, u é o comprimento, y sobe e v vem para cá. */
export type Spot = { at: (u: number, y: number, v: number) => Pt; sun: (n: P3) => number; seen: (n: P3, p: P3) => boolean; cast: (u: number, y: number, v: number) => Pt }
export const spot = (x: number, z: number, a = 0): Spot => {
  const [c, k, y0] = [Math.cos(a), Math.sin(a), ground(x, z)]
  const turn = ([u, y, v]: P3): P3 => [c * u - k * v, y, -k * u - c * v]
  const world = (p: P3): P3 => turn(p).map((d, i) => d + [x, y0, z][i]) as P3
  const dot = (n: P3, m: P3) => n[0] * m[0] + n[1] * m[1] + n[2] * m[2]
  return {
    at: (...p) => p3(world(p)),
    sun: (n) => Math.round(Math.max(0, 0.14 + 0.98 * dot(turn(n), SUN)) * 9) / 9,
    seen: (n, p) => dot(turn(n), world(p).map((v, i) => EYE[i] - v) as P3) > 0,
    // Onde a sombra do ponto cai no chão.
    cast: (...p) => {
      const [wx, wy, wz] = world(p)
      const t = (wy - y0) / SUN[1]
      return p3([wx - SUN[0] * t, y0, wz - SUN[2] * t])
    },
  }
}

/** Contorno convexo dos pontos, para sombra no chão e silhueta. */
export const hull = (pts: Pt[]): Pt[] => {
  const sorted = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const bends = ([ax, ay]: Pt, [bx, by]: Pt, [x, y]: Pt) => (bx - ax) * (y - ay) > (by - ay) * (x - ax)
  const half = (list: Pt[]) => list.reduce<Pt[]>((out, p) => {
    while (out.length > 1 && !bends(out[out.length - 2], out[out.length - 1], p)) out.pop()
    return [...out, p]
  }, []).slice(0, -1)
  return [...half(sorted), ...half(sorted.reverse())]
}
/** Sombra que o volume deita no chão, com o contato mais escuro no pé. */
export const shadow = (o: Spot, foot: P3[], tops: P3[], opacity = 0.42): Ink[] => {
  const base = foot.map((p) => o.at(...p))
  return [fill(poly(hull([...base, ...tops.map((p) => o.cast(...p))])), '#17341F', opacity), stroke(line([...base, base[0]]), '#122417', 2.4, 0.4)]
}

const SIDES: [P3, (b: number[]) => P3[]][] = [
  [[0, 0, -1], ([a, b, c, d, e]) => [[b, c, e], [a, c, e], [a, d, e], [b, d, e]]],
  [[0, -1, 0], ([a, b, c, , e, f]) => [[a, c, e], [b, c, e], [b, c, f], [a, c, f]]],
  [[1, 0, 0], ([, b, c, d, e, f]) => [[b, c, f], [b, c, e], [b, d, e], [b, d, f]]],
  [[-1, 0, 0], ([a, , c, d, e, f]) => [[a, c, e], [a, c, f], [a, d, f], [a, d, e]]],
  [[0, 0, 1], ([a, b, c, d, , f]) => [[a, c, f], [b, c, f], [b, d, f], [a, d, f]]],
  [[0, 1, 0], ([a, b, , d, e, f]) => [[a, d, f], [b, d, f], [b, d, e], [a, d, e]]],
]
/** Caixa de u0 a u1, y0 a y1 e v0 a v1, com um fio de luz na quina de cima. */
export const box = (o: Spot, b: [number, number, number, number, number, number], [dark, lit]: Tone, edge = 0.8): Ink[] => [
  ...SIDES.filter(([n, on]) => o.seen(n, on(b)[0])).map(([n, on]) => fill(poly(on(b).map((p) => o.at(...p))), tint(dark, lit, o.sun(n)))),
  ...(edge ? [stroke(line([o.at(b[0], b[3], b[5]), o.at(b[1], b[3], b[5])]), tint(lit, '#FFF3D8', 0.4), edge, 0.7)] : []),
]

/** Corpo torneado em volta de um eixo: perfil em pares de distância e raio, uma cor por aduela; band é só uma cinta por cima de outro. */
export const lathe = (o: Spot, [u, y, v]: P3, axis: 'u' | 'v' | 'y', profile: Pt[], n: number, tones: Tone[], band = false): Ink[] => {
  const skin = new Batch()
  const on = (t: number, r: number, a: number): P3 => {
    const [p, q] = [Math.cos(a) * r, Math.sin(a) * r]
    return axis === 'u' ? [u + t, y + p, v + q] : axis === 'v' ? [u + q, y + p, v + t] : [u + p, y + t, v + q]
  }
  for (let i = 0; i < n; i++) for (let j = 1; j < profile.length; j++) {
    const [[t0, r0], [t1, r1], a, b] = [profile[j - 1], profile[j], (i / n) * 6.283, ((i + 1) / n) * 6.283]
    const l = Math.hypot(t1 - t0, r1 - r0)
    const [zero, tip] = [on(0, 0, 0), on((r0 - r1) / l, (t1 - t0) / l, (a + b) / 2)]
    const normal = tip.map((c, k) => c - zero[k]) as P3
    if (!o.seen(normal, on(t0, r0, (a + b) / 2))) continue
    const [dark, lit] = tones[i % tones.length]
    skin.add(tint(dark, lit, o.sun(normal)), poly([on(t0, r0, a), on(t1, r1, a), on(t1, r1, b), on(t0, r0, b)].map((p) => o.at(...p))))
  }
  if (band) return skin.fills()
  // O fundo tampa o fio de céu ou de grama que o serrilhado deixa entre as aduelas.
  const silhouette = hull(profile.flatMap(([t, l]) => Array.from({ length: n }, (_, i) => o.at(...on(t, l * 0.985, (i / n) * 6.283)))))
  return [fill(poly(silhouette), tint(...tones[0], 0.35)), ...skin.fills()]
}
/** Círculo no plano de face para u, v ou y. */
export const ring = (o: Spot, [u, y, v]: P3, axis: 'u' | 'v' | 'y', r: number, n = 22): Pt[] => Array.from({ length: n }, (_, i) => {
  const [p, q] = [Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r]
  return axis === 'u' ? o.at(u, y + p, v + q) : axis === 'v' ? o.at(u + q, y + p, v) : o.at(u + p, y, v + q)
})
/** Viga, cabo ou poste entre dois pontos: sombra embaixo e à direita, luz em cima. */
export const beam = (a: Pt, b: Pt, w: number, [dark, lit]: Tone): Ink[] => [
  stroke(line([a, b]), dark, w), stroke(line([[a[0] - w * 0.18, a[1] - w * 0.2], [b[0] - w * 0.18, b[1] - w * 0.2]]), lit, w * 0.42),
]
