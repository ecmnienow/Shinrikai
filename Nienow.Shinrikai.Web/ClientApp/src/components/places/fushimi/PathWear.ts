import { blob, noise, type Pt } from '../../battle/art'
import { lerp, poly, seg } from '../fluelen/draw'
import { px } from './layout'
import { at, line, samples, sink, STEPS, times, TUNNEL, type Frame, type Gate } from './Trail'

/**
 * O desgaste do piso do túnel: o que a pedra tem de textura, quina e lasca, a luz que passa entre os pilares com a
 * penumbra de cada lado, e as folhas pousadas com a sua sombra.
 */
export const EDGE = 1.12
export const WEAR = sink()

STEPS.slice(0, 26).forEach((f, k) => {
  const next = STEPS[k + 1]
  const q = 50000 + k * 170
  const u = px(f.c[2])
  // Ponto do tampo: a de través e v da beira (0) à face do degrau seguinte (1).
  const flat: Frame = { ...next, c: [next.c[0], f.c[1], next.c[2]] }
  const p = (a: number, v: number) => lerp(at(f, a, 0), at(flat, a, 0), v)
  // Apicoado: riscos curtos de ponteiro, todos quase na mesma direção em cada laje.
  times(k < 12 ? 34 : 14, (i) => {
    const [a, v, tilt] = [(noise(q + i) * 2 - 1) * 1.08, 0.08 + noise(q + 40 + i) * 0.82, noise(q + Math.floor(i / 6)) - 0.5]
    WEAR.put(i % 3 ? 'chisel' : 'chiselLit', seg(p(a, v), p(a + 0.03 + tilt * 0.03, v + 0.03 + tilt * 0.05)))
  })
  // Manchas do granito: água velha, líquen e o lustro dos pés.
  times(4, (i) => WEAR.put('stain', blob(p((noise(q + 80 + i) * 2 - 1) * 1.0, 0.2 + noise(q + 84 + i) * 0.6), (0.06 + noise(q + 88 + i) * 0.13) * u, (0.012 + noise(q + 92 + i) * 0.022) * u, q + i, 0.7)))
  times(2, (i) => WEAR.put('lichen', blob(p((i ? 1 : -1) * (0.7 + noise(q + 96 + i) * 0.36), 0.2 + noise(q + 98 + i) * 0.6), (0.02 + noise(q + 100 + i) * 0.03) * u, 0.011 * u, q + i, 0.9)))
  // Quina quebrada: a lasca escura na beira e a face nova, mais clara, dentro dela.
  times(3, (i) => {
    if (noise(q + 110 + i) < 0.35) return
    const [a, w, d] = [(noise(q + 113 + i) * 2 - 1) * 1.02, 0.03 + noise(q + 116 + i) * 0.05, 0.06 + noise(q + 119 + i) * 0.1]
    WEAR.put('nick', poly([p(a - w, 0), p(a - w * 0.5, d * 0.8), p(a + w * 0.2, d), p(a + w * 0.7, d * 0.5), p(a + w, 0)]))
    WEAR.put('nickLit', poly([p(a - w * 0.4, d * 0.72), p(a + w * 0.2, d), p(a + w * 0.7, d * 0.5), p(a + w * 0.2, d * 0.55)]))
  })
  // Aresta arredondada: um fio de sombra logo atrás do fio de luz da beira.
  WEAR.put('round', line(samples(8, -EDGE, EDGE).map((a, i) => p(a, 0.075 + noise(q + 130 + i) * 0.03))))
  // Face do degrau: cada pedra com a sua altura de sombra, e a cavidade no pé.
  if (next.c[1] - f.c[1] > 0.02) {
    WEAR.put('foot', poly([p(-EDGE, 1), p(EDGE, 1), ...samples(8, EDGE, -EDGE).map((a, i) => p(a, 0.8 + noise(q + 140 + i) * 0.1))]))
    WEAR.put('footSoft', poly([p(-EDGE, 1), p(EDGE, 1), ...samples(8, EDGE, -EDGE).map((a, i) => p(a, 0.6 + noise(q + 150 + i) * 0.14))]))
  }
  // Areia varrida para os cantos.
  times(10, (i) => {
    const side = i % 2 ? 1 : -1
    WEAR.put('sand', blob(p(side * (0.86 + noise(q + 160 + i) * 0.24), noise(q + 170 + i)), 0.008 * u, 0.004 * u, i, 0.4))
  })
})

/*
 * Réstias no chão. A luz entra pelo vão de dois pilares e atravessa a trilha em diagonal; perto do pilar as bordas são
 * firmes, e do outro lado já se abriram em penumbra. A mata de fora come pedaços de cada uma.
 */
function ray(g: Gate, grow: number) {
  const q = 56000 + g.k * 40
  const across = samples(12, -1.24, 1.22)
  const spread = (a: number) => grow * (0.25 + (a + 1.24) * 0.42)
  const bite = (i: number) => (noise(q + i) < 0.24 ? 0.09 : 0) + noise(q + 20 + i) * 0.03
  const middle = (a: number) => 0.34 + (a + 1.24) * 0.54
  const edge = (dir: number) => across.map((a, i) => at(g, a, 0.016, middle(a) + dir * (0.13 + spread(a) - (grow ? 0 : bite(i + (dir > 0 ? 40 : 0))))))
  return poly([...edge(-1), ...edge(1).reverse()])
}
TUNNEL.slice(1).forEach((g) => {
  if (noise(g.k + 57000) < 0.16) return
  WEAR.put('ray', ray(g, 0))
  WEAR.put('rayHalf', ray(g, 0.05))
  WEAR.put('raySoft', ray(g, 0.11))
  // Folhas de fora recortadas dentro da réstia.
  times(g.k < 12 ? 7 : 3, (i) => {
    const a = -1 + noise(g.k * 11 + i + 57100) * 2
    const c = at(g, a, 0.018, 0.34 + (a + 1.24) * 0.54 + (noise(g.k * 13 + i + 57200) - 0.5) * 0.2)
    WEAR.put('dapple', blob(c, (0.03 + noise(i + g.k) * 0.03) * px(g.c[2]), 0.009 * px(g.c[2]), g.k + i, 0.6, -14))
  })
})

/** Folha de bordo pousada: a sombra deslocada, os cinco lobos, a nervura e o pecíolo que fica no ar. */
export function lay(c: Pt, r: number, rot: number, ink: number) {
  const p = (a: number, k: number): Pt => [c[0] + Math.cos(a + rot) * r * k, c[1] + Math.sin(a + rot) * r * k * 0.52]
  const lobes = [-1.9, -0.95, 0, 0.95, 1.9]
  const body = poly([p(Math.PI, 0.2), ...lobes.flatMap((a, i): Pt[] => [p(a - 0.24, 0.52), p(a, i === 2 ? 1.1 : 0.94), p(a + 0.24, 0.52), ...(i < 4 ? [p(a + 0.475, 0.32)] : [])])])
  WEAR.put('leafShade', blob([c[0] + r * 0.22, c[1] + r * 0.24], r * 0.92, r * 0.44, rot + r, 0.4))
  WEAR.put(`leaf${ink}`, body)
  if (r > 2.4) WEAR.put('leafRib', ...lobes.map((a) => seg(c, p(a, 0.74))), seg(c, p(Math.PI, 0.85)))
}
