import type { Pt } from '../../../battle/art'
import { at, Batch, dab, disc, fill, line, pick, puff, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, g3, px, type Season } from '../layout'
import { ROWS, VINES, X0, X1, Z1 } from './canopy'
import { layLeaf, layRibs } from './leaf'

/**
 * O chão da latada. O sol entra pela esquerda e pela frente, então a sombra da folhagem começa meio metro para dentro;
 * entre as fileiras vai o capim e, ao pé das videiras, a terra. Cada estação põe o seu por cima.
 */
const SHADE = ['#2F6330', '#15331F', '#43371C', '#7E8C62']
const SOIL = [['#5E4A2C', '#86683F'], ['#2A2A1C', '#4C4228'], ['#4E3622', '#7A5836'], ['#77654C', '#9C8A6E']]
const BLADES = [['#3C7A32', '#6FA743', '#A4CC5C'], ['#1F4526', '#2F5E2E', '#4F7F36'], ['#4E4A22', '#77703A', '#A6954C'], ['#66754A', '#8D9A66', '#B3B98A']]
/** Quanto o chão achata um círculo na distância z. */
const flat = (z: number) => 3.35 / z

const base = (r: Rng, s: Season, url: (n: string) => string): Ink[] => {
  // A beira da sombra é a sombra das folhas da beira: lobos soltos em volta de uma linha torta.
  const rim = Array.from({ length: 150 }, (_, i) => {
    const [x, z] = i < 96 ? [X0 + 0.36 + r(-0.34, 0.2), 10.3 + r() ** 1.3 * 11] : [X0 + 0.4 + r(3.6), 10.25 + r(-0.3, 0.2)]
    return puff(r, ...g3(x, z), px(z) * r(0.06, 0.16), px(z) * r(0.06, 0.16) * flat(z), 7, 0.4)
  }).join('')
  const ring = `${smooth([...Array.from({ length: 24 }, (_, i) => g3(X0 + 0.42 + r(-0.14, 0.14), 21.3 - i * 0.47)),
    ...Array.from({ length: 12 }, (_, i) => g3(X0 + 0.9 + i * 0.36, 10.3 + r(-0.12, 0.12)))])}L${at(g3(X1, 10.2))}L${at(g3(X1, Z1))}Z`
  const strips = ROWS.slice(1).flatMap((z) => [0, 1].map((tone) => fill(Array.from({ length: 26 }, (_, i) =>
    puff(r, ...g3(X0 + 0.2 + i * 0.42 + r(-0.1, 0.1), z + r(-0.12, 0.12) - tone * 0.05), px(z) * r(0.2, 0.34) * (1 - tone * 0.35),
      px(z) * flat(z) * r(0.16, 0.26) * (1 - tone * 0.45), 8, 0.3)).join(''), SOIL[s][tone], tone ? 0.32 : 0.42)))
  const blades = new Batch()
  for (let i = 0; i < 520; i++) {
    const z = 9.7 + r() ** 1.5 * 8
    const [[x, y], h] = [g3(r(X0 - 0.2, Math.min(X1, 700 / px(z))), z), px(z) * r(0.03, 0.09)]
    blades.add(BLADES[s][Math.floor(r(3))], `M${at([x, y])}q${at([r(-0.1, 0.1) * h, -h * 0.6])} ${at([r(-0.5, 0.6) * h, -h])}`)
  }
  return [
    ...(s === 3 ? [fill(ring, SHADE[s], 0.42)] : [fill(ring, SHADE[s], 0.62), fill(rim, SHADE[s], 0.5), fill(ring, url('cx-vines-under'), [0.62, 1, 0.72][s])]),
    ...strips, ...blades.strokes(1, [0.8, 0.75, 0.75, 0.8][s]),
  ]
}

/** Réstias: discos de sol que passam pelas falhas da folhagem, em cachos, cada um com a penumbra em volta. */
const flecks = (r: Rng, s: Season): Ink[] => {
  const [halo, core] = [['#76AC48', '#C3DE72'], ['#4C7D35', '#B4CC5E'], ['#8A7434', '#E2B656'], ['', '']][s]
  const [soft, hot] = [[] as string[], [] as string[]]
  for (let i = 0; i < (s === 1 ? 34 : 46); i++) {
    const [u, z] = [r() ** 1.5, 10 + r() ** 1.3 * 7]
    const [x, k] = [X0 + 0.3 + u * (Math.min(X1, 680 / px(z)) - X0), px(z)]
    for (let n = 0; n < 6; n++) {
      const [p, w] = [g3(x + r(-0.4, 0.4), z + r(-0.34, 0.34)), k * r(0.02, 0.1)]
      soft.push(puff(r, p[0] + w * 0.2, p[1], w * 1.35, w * 1.35 * flat(z), 6, 0.5))
      if (n % 3) hot.push(puff(r, ...p, w * 0.8, w * 0.8 * flat(z), 5, 0.75))
    }
  }
  return [fill(soft.join(''), halo, 0.5), fill(hot.join(''), tint(halo, core, 0.8), 0.8)]
}

/** Primavera: manchas de trevo com a flor branca, azedinha cor-de-rosa e dente-de-leão entre as fileiras. */
const clover = (r: Rng): Ink[] => {
  const [leaves, stems, petals] = [new Batch(), new Batch(), new Batch()]
  const spots: [number, number, number][] = [
    [2.9, 10.9, 0.5], [4, 11.1, 0.62], [5.3, 10.9, 0.5], [3.7, 12.9, 0.7], [5.6, 12.8, 0.7], [7, 12.9, 0.6], [4.8, 14.7, 0.9], [7.2, 14.8, 0.9], [3.2, 14.6, 0.6],
    [6.2, 16.6, 1.1], [2.5, 12.2, 0.35],
  ]
  for (const [cx, cz, reach] of spots) for (let i = 0; i < 46; i++) {
    const [a, d] = [r(6.28), r() ** 0.6 * reach]
    const [x, z] = [cx + Math.cos(a) * d * 1.3, cz + Math.sin(a) * d]
    const [k, [px0, py]] = [px(z), g3(x, z, 0.04)]
    const [ink, q] = [pick(r, ['#3F8436', '#5FA544', '#8CC65A']), k * r(0.022, 0.034)]
    for (const g of [-1.57, 0.5, 2.6]) leaves.add(ink, disc([px0 + Math.cos(g) * q * 0.85, py + Math.sin(g) * q * 0.5], q * 0.68, q * 0.46))
    leaves.add('#CFE8A0', disc([px0, py], q * 0.22, q * 0.16))
    if (i % 4) continue
    const [y, m, kind] = [py - k * r(0.05, 0.1), k * 0.026, i % 12 === 0 ? 'oxalis' : i % 20 === 4 ? 'lion' : 'clover']
    stems.add('#6E9E48', line([[px0, py], [px0 + r(-2, 2), y]]))
    if (kind === 'clover') {
      petals.add('#C9B7BE', disc([px0 + m * 0.2, y + m * 0.24], m * 0.95, m * 0.85))
      for (let j = 0; j < 9; j++) petals.add(j % 3 ? '#F7F3EE' : '#E9D4DC', dab(px0 + Math.cos(j * 0.7) * m * 0.55, y + Math.sin(j * 0.7) * m * 0.45, m * 0.8, m * 0.34, j * 0.7))
    } else for (let j = 0; j < 5; j++) petals.add(kind === 'lion' ? '#F2C53A' : '#E58BB0',
    dab(px0 + Math.cos(j * 1.257) * m * 0.5, y + Math.sin(j * 1.257) * m * 0.36, m * 1.05, m * 0.5, j * 1.257))
  }
  return [
    fill(spots.map(([x, z, d]) => puff(r, ...g3(x, z), px(z) * d * 1.3, px(z) * d * flat(z), 13, 0.3)).join(''), '#2F6A30', 0.4), ...leaves.fills(),
    ...stems.strokes(0.8), ...petals.fills(),
  ]
}

const FALLEN = ['#6E2A20', '#A2452A', '#C9702E', '#DD9A38', '#EFC45C', '#8C6A34']
/** Folha caída, deitada na perspectiva do chão; up a levanta na encosta do monte. */
const dropped = (x: number, z: number, size: number, a: number, up = 0) => ([u, v]: Pt): Pt =>
  g3(x + (u * Math.cos(a) - (v - 0.5) * Math.sin(a)) * size, z + (u * Math.sin(a) + (v - 0.5) * Math.cos(a)) * size, up + 0.012 * u * u)
const scatter = (r: Rng): Ink[] => {
  const [shade, body, veins] = [[] as string[], new Batch(), [] as string[]]
  for (let i = 0; i < 300; i++) {
    const z = 9.8 + r() ** 1.5 * 7.5
    const [x, size, a] = [r(X0 - 0.7, Math.min(X1, 690 / px(z))), r(0.05, 0.085), r(6.28)]
    const put = dropped(x, z, size, a)
    shade.push(layLeaf(0, (p) => { const [q, w] = put(p); return [q + 1.6, w + 1.2] }))
    body.add(pick(r, FALLEN), layLeaf(z < 13 ? 1 : 0, put))
    if (z < 12) veins.push(layRibs(put))
  }
  return [fill(shade.join(''), '#24180E', 0.45), ...body.fills(), stroke(veins.join(''), '#F2D48C', 0.5, 0.55)]
}
/** Monte de folhas varrido ao pé das videiras: do fundo para cá, cada folha com a cor dela e a luz do lado do monte em que caiu. */
const pile = (r: Rng, x: number, z: number, reach: number, tall: number): Ink[] => {
  const [k, [cx, cy]] = [px(z), g3(x, z)]
  const [layers, veins] = [[0, 1, 2].map(() => new Batch()), ['', '', '']]
  for (let i = 0; i < 260; i++) {
    const [g, d] = [r(6.28), r() ** 0.52 * (r() < 0.12 ? 1.25 : 1)]
    const [u, w] = [Math.cos(g) * d, Math.sin(g) * d]
    const dome = Math.max(0, 1 - d ** 2.2) * tall
    const lit = Math.round(Math.max(0.1, Math.min(1, 0.6 - u * 0.42 + (dome / tall) * 0.24 - Math.max(0, -w) * 0.3 + r(-0.16, 0.16))) * 4) / 4
    const [a, b] = g3(x + u * reach, z + w * reach * 0.8, dome)
    const [turn, q, squash] = [r(6.28), k * r(0.055, 0.08), 0.42 + 0.4 * d * (w < 0 ? 1 : 0.3)]
    const put = ([m, n]: Pt): Pt => [a + (m * Math.cos(turn) - (n - 0.5) * Math.sin(turn)) * q, b + (m * Math.sin(turn) + (n - 0.5) * Math.cos(turn)) * q * squash]
    const n = w > 0.3 ? 0 : w > -0.35 ? 1 : 2
    layers[n].add(tint('#2A130E', pick(r, FALLEN), lit), layLeaf(1, put))
    if (lit > 0.5) veins[n] += line([put([0, 0]), put([0, 1.2])])
  }
  return [
    fill(disc([cx + k * reach * 0.36, cy + k * 0.02], k * reach * 1.2, k * reach * 0.34), '#1E150C', 0.4),
    fill(puff(r, cx, cy - k * tall * 0.42, k * reach * 0.86, k * (tall * 0.44 + reach * 0.16), 14, 0.2), '#4A2218'),
    ...layers.flatMap((leaves, n) => [...leaves.fills(), stroke(veins[n], '#FFE9B4', 0.5, 0.35)]),
  ]
}

/** Inverno: a sombra fina da armação e, só dentro dela, a geada que o sol ainda não pegou. */
const frost = (r: Rng): Ink[] => {
  const shade = (x: number, z: number, l: number) => line([g3(x, z), g3(x + l * 0.75, z + l * 0.75)])
  const [stems, bars] = [
    ROWS.flatMap((z) => VINES.map((x) => shade(x, z, 1.5))).join(''),
    ROWS.map((z) => smooth(Array.from({ length: 16 }, (_, i) => g3(X0 + 0.8 + i * 0.85, z + 1.15 + r(-0.07, 0.07))))).join(''),
  ]
  const [nap, veil, spark] = [new Batch(), [] as string[], [] as string[]]
  const rime = (x: number, z: number, n: number, reach: number) => {
    const [k, [cx, cy]] = [px(z), g3(x, z)]
    veil.push(puff(r, cx, cy, k * reach, k * reach * flat(z) * 0.62, 11, 0.4))
    for (let i = 0; i < n; i++) {
      const [a, d] = [r(6.28), r() ** 0.5 * 1.15]
      const [p, h]: [Pt, number] = [[cx + Math.cos(a) * d * k * reach, cy + Math.sin(a) * d * k * reach * flat(z) * 0.7], k * r(0.025, 0.06)]
      nap.add(pick(r, FROST), `M${at(p)}q${at([0, -h * 0.6])} ${at([r(-0.5, 0.5) * h, -h])}`)
      if (i % 9 === 0) spark.push(`M${at([p[0], p[1] - h])}h.1`)
    }
  }
  for (const z of ROWS.slice(2)) for (const x of VINES) if (x * px(z) < 700) rime(x + r(0.4, 1), z + r(0.5, 1), 26, r(0.3, 0.55))
  for (let i = 0; i < 26; i++) {
    const z = 10 + r() ** 1.4 * 7
    rime(r(X0 + 0.4, 690 / px(z)), z, 14, r(0.14, 0.34))
  }
  return [
    stroke(stems, '#4E5E4C', 6, 0.24), stroke(bars, '#4E5E4C', 4, 0.26), fill(veil.join(''), FROST[1], 0.3), ...nap.strokes(1, 0.85),
    stroke(spark.join(''), '#FFFFFF', 1.1),
  ]
}

export const floor = (r: Rng, s: Season, url: (n: string) => string): Ink[] => [
  ...base(r, s, url), ...(s === 3 ? frost(r) : flecks(r, s)), ...(s === 0 ? clover(r) : []), ...(s === 2 ? scatter(r) : []),
]
/** Os montes, cada um na profundidade dele. */
export const piles = (r: Rng) => [[7.35, 13.2, 0.56, 0.2], [4.7, 11.5, 0.56, 0.24], [2.6, 11.3, 0.42, 0.18]].map(([x, z, reach, tall]): [number, () => Ink[]] => [z, () => pile(r, x, z, reach, tall)])
