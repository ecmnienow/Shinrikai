import type { Pt } from '../../../battle/art'
import { at, Batch, dab, disc, fill, line, pick, puff, rng, smooth, stroke, type Ink, type Rng } from '../draw'
import { FROST, type Season } from '../layout'
import { broad, chip, lance, layered, sunny, veins } from './shapes'

/**
 * O canteiro do canto: duas azaleias, sempre verdes, e as hortênsias entre elas, que florescem no verão, guardam a flor
 * velha no outono e chegam ao inverno só com as varas. A borda é de basalto. À direita de x 215 nada passa de y 645,
 * por causa do banco do chimarrão.
 */
type Mound = [number, number, number, number]
const AZALEAS: Mound[] = [[122, 676, 44, 38], [226, 706, 48, 40]]
// Hortênsias: base da haste, centro da flor, raio e cor; de trás para a frente.
type Bloom = [number, Pt, number, number]
const BLOOMS: Bloom[] = [[150, [136, 653], 27, 0], [178, [188, 659], 25, 1], [232, [236, 678], 23, 2], [136, [110, 692], 29, 2], [180, [164, 695], 31, 0],
  [214, [217, 709], 28, 1], [252, [262, 712], 22, 0], [160, [136, 730], 28, 1], [204, [190, 737], 29, 2]]
type Head = [string, string, string, string, string]
const HEADS: Head[][] = [
  [],
  [['#1C2F72', '#3558B8', '#5E8BE4', '#9BC0FA', '#E6F2FF'], ['#3A2A78', '#6350B4', '#8E7CDD', '#BDB0F6', '#F0EAFF'],
    ['#1E3F86', '#3D70C8', '#6FA2EC', '#A8CEFC', '#EEF8FF']],
  [['#3E2844', '#72486E', '#9A6E92', '#C4A0B4', '#EAD6D8'], ['#3C4628', '#66743E', '#90995E', '#BEC48C', '#EAEBC4'],
    ['#4A2434', '#80424F', '#AE6670', '#D29A9A', '#F2D3C6']],
  [['#38281C', '#62472F', '#8C6B48', '#B0946C', '#CDBB9C'], ['#33261E', '#5A4532', '#83684C', '#A68D6C', '#C4B498'],
    ['#3C2B1C', '#6C5034', '#977650', '#BA9E74', '#D6C4A2']],
]
const LEAVES = [['#16351E', '#2C6434', '#4E9440', '#8CC858', '#D8F29A'], ['#10291A', '#1F4F2C', '#35783A', '#62A046', '#B9DC78'],
  ['#26301A', '#4B5626', '#7C7F34', '#B0A244', '#ECDC86'], ['#241C16', '#40322A', '#5C4A3C', '#7D6A58', '#C8CDC8']]
const EVERGREEN = [['#12301C', '#285C30', '#4A8A3C', '#86BC52'], ['#0F2A1B', '#214F2C', '#3C7638', '#70A048'], ['#1E2C1A', '#3F5228', '#6C7434', '#A68E40'],
  ['#1A2C24', '#36503C', '#587256', '#86997A']]
/** Fio de contorno: separa pétala de pétala e folha de folha; na geada, é ele que fica branco no que está no alto (lit). */
const rimmed = (list: Ink[], edge: string, lit: string[], s: Season) =>
  list.map((i) => ({ ...i, stroke: s === 3 && lit.includes(i.fill) ? FROST[1] : edge, strokeWidth: 0.5 }))

/** Folhas largas em volta de um ponto, cada uma com a sombra, as duas metades, o brilho entre as nervuras e a ponta caída. */
const collar = (r: Rng, [x, y]: Pt, angles: number[], reach: number, z: number, s: Season): Ink[] => {
  const [deep, dark, mid, light, hot] = LEAVES[s]
  const blades = angles.map((a) => {
    const [l, w] = [z * r(0.92, 1.1), z * r(0.36, 0.42)]
    const [bx, by, lit] = [x + Math.cos(a) * reach, y + Math.sin(a) * reach * 0.8, -Math.cos(a) * 0.4 - Math.sin(a) * 0.5 + r(0.1, 0.5) > 0.3]
    const s1 = sunny(a)
    const on = (t: number, v: number): Pt => [bx + Math.cos(a) * t * l - Math.sin(a) * v * w * s1, by + Math.sin(a) * t * l + Math.cos(a) * v * w * s1]
    return [
      fill(broad(bx + 1.6, by + 2.6, l, w * 1.04, a, 1) + broad(bx + 1.6, by + 2.6, l, w * 1.04, a, -1), deep, 0.75),
      fill(broad(bx, by, l, w, a, s1 === 1 ? -1 : 1), lit ? mid : dark), fill(broad(bx, by, l, w, a, s1), lit ? light : mid),
      stroke([0.28, 0.46, 0.62].map((t) => line([on(t, 0.25), on(t + 0.12, 0.5)])).join(''), hot, 1.8, lit ? 0.65 : 0.25),
      stroke(veins(bx, by, l, w, a), lit ? dark : deep, 0.7, 0.7),
    ]
  })
  return [0, 1].flatMap((odd) => layered(blades.filter((_, i) => i % 2 === odd)))
}

/** Cabeça de hortênsia: floretes de quatro sépalas numa meia esfera, do anel de fora para o topo. */
const head = (r: Rng, [, [x, y], z, hue]: Bloom, s: Season): Ink[] => {
  const ink = HEADS[s][hue]
  const rings = Array.from({ length: 4 }, () => ({ gap: '', sepals: new Batch(), eyes: '' }))
  const N = Math.round(z * 2.3)
  for (let i = N; i > 0; i--) {
    const [d, a] = [Math.sqrt(i / N), i * 2.39996]
    const [u, v, w] = [Math.cos(a) * d, Math.sin(a) * d, Math.sqrt(1.12 - d * d)]
    const [px, py, q, t0] = [x + u * z * 0.92, y + v * z * 0.8, z * 0.2 * (0.72 + 0.28 * w), r(1.57)]
    const lit = -u * 0.42 - v * 0.5 + w * 0.36 + 0.1 + r(-0.17, 0.17)
    const ring = rings[Math.min(3, Math.floor((1 - d * d) * 4))]
    ring.gap += disc([px + q * 0.24, py + q * 0.4], q * 0.98, q * 0.86)
    for (let k = 0; k < 4; k++) {
      const g = t0 + k * 1.571
      const sun = lit + Math.cos(g + 2.4) * 0.16
      ring.sepals.add(ink[sun > 0.84 ? 4 : sun > 0.52 ? 3 : sun > 0.2 ? 2 : 1], dab(px + Math.cos(g) * q * 0.52, py + Math.sin(g) * q * 0.46, q * 1.02,
        q * (s === 3 ? 0.6 : 0.92), g))
    }
    if (s < 3) ring.eyes += disc([px, py], q * 0.13)
  }
  return [
    fill(puff(r, x + z * 0.14, y + z * 0.2, z * 0.98, z * 0.86, 15, 0.1), '#0C1D14', 0.5), fill(puff(r, x, y, z * 0.9, z * 0.78, 15, 0.1), ink[0]),
    ...rings.flatMap(({ gap, sepals, eyes }) => [fill(gap, ink[0], 0.75), ...rimmed(sepals.fills(), s === 3 ? ink[0] : ink[1], ink.slice(4), s),
      ...(eyes ? [fill(eyes, s === 1 ? '#FFF6D0' : '#5A4A34')] : [])]),
  ]
}

/** Azaleia: moita fechada de folhas miúdas; na primavera, some debaixo das flores. */
const azalea = (r: Rng, [x, y, rx, ry]: Mound, s: Season): Ink[] => {
  const [deep, dark, mid, light] = EVERGREEN[s]
  const [back, front] = [new Batch(), new Batch()]
  for (let i = 0; i < 460; i++) {
    const [a, d] = [r(6.28), r() ** 0.5]
    const [u, v] = [Math.cos(a) * d, Math.sin(a) * d]
    const lit = 0.45 - u * 0.35 - v * 0.5 + r(-0.25, 0.25)
    const g = Math.atan2(v - 0.4, u) + r(-0.6, 0.6)
    ;(i % 2 ? front : back).add(lit > 0.75 ? light : lit > 0.42 ? mid : dark, lance(x + u * rx, y + v * ry, r(6, 9.5), 3.4, g))
  }
  return [fill(puff(r, x + 3, y + 4, rx * 1.06, ry * 1.02, 15, 0.14), '#0C1D14', 0.5), fill(puff(r, x, y, rx, ry, 17, 0.12), deep),
    fill(puff(r, x - 3, y - 4, rx * 0.88, ry * 0.84, 15, 0.14), dark), ...back.fills(), fill(puff(r, x + rx * 0.2, y + ry * 0.36, rx * 0.7, ry * 0.5, 11), deep, 0.35),
    ...rimmed(front.fills(), deep, [light], s)]
}
const PINKS = [['#7E1448', '#C22A72', '#EE5A9C', '#FFA2CB', '#FFE0EE'], ['#8E2156', '#D64686', '#F884B2', '#FFC0DA', '#FFF2F8'],
  ['#A2486E', '#E08AB0', '#FAC0D6', '#FFE2EE', '#FFFFFF']]
/** Flor da azaleia: funil de cinco pétalas onduladas, a do alto pintada de carmim, com os estames compridos. */
const azaleaBloom = (r: Rng, x: number, y: number, z: number, hue: number, lit: number): Ink[] => {
  const [deep, dark, mid, light, hot] = PINKS[hue]
  const t0 = r(-0.4, 0.4) - 1.57
  const petal = (k: number, w: number) => { const a = t0 + k * 1.257; return dab(x + Math.cos(a) * z * 0.54, y + Math.sin(a) * z * 0.5, z * 1.06, z * w, a) }
  return [
    fill(disc([x + z * 0.2, y + z * 0.34], z * 0.98, z * 0.84), deep, 0.7), fill([0, 1, 2, 3, 4].map((k) => petal(k, 0.72)).join(''), lit > 0.5 ? mid : dark),
    fill([0, 3, 4].map((k) => petal(k, 0.5)).join(''), lit > 0.5 ? light : mid),
    fill([4, 0].map((k) => petal(k, 0.26)).join(''), hot, lit > 0.5 ? 0.8 : 0.35), fill(disc([x, y], z * 0.2, z * 0.17), deep, 0.8),
    stroke([-0.5, -0.1, 0.3].map((a) => `M${at([x, y])}q${at([Math.sin(a) * z * 0.3 + 1, z * 0.1])} ${at([Math.sin(a) * z * 0.75, z * 0.5])}`).join(''), '#FFF0F4', 0.7),
  ]
}
const inBloom = (r: Rng, [x, y, rx, ry]: Mound): Ink[] => {
  const flowers = Array.from({ length: 62 }, (_, i) => {
    // Buquês: as flores se juntam em volta de poucos centros e deixam a folhagem aparecer entre eles.
    const [c, d] = [i % 13, r() ** 0.5 * 0.3]
    const [ca, cd, a] = [c * 2.4, Math.sqrt((c + 0.4) / 13) * 0.88, r(6.28)]
    const [u, v] = [Math.cos(ca) * cd + Math.cos(a) * d, Math.sin(ca) * cd + Math.sin(a) * d]
    return { u, v, z: r(6.4, 9), hue: c % 3, lit: 0.55 - u * 0.35 - v * 0.45 + r(-0.15, 0.15) }
  }).sort((a, b) => a.v - b.v).map(({ u, v, z, hue, lit }) => azaleaBloom(r, x + u * rx, y + v * ry, z, hue, lit))
  return Array.from({ length: 11 }, (_, i) => layered(flowers.slice(i * 6, i * 6 + 6))).flat()
}

// Borda de basalto, do fundo para a frente: centro e raios de cada pedra.
const EDGE: Mound[] = [[176, 664, 14, 7], [204, 663, 15, 8], [233, 666, 16, 9], [260, 675, 16, 10], [282, 690, 16, 11], [286, 709, 17, 12], [276, 731, 20, 14]]
const STONE = ['#26282A', '#45484A', '#63666A', '#878A88', '#B0B2AC', '#DEDED2']
/** Pedra lascada: bloco escuro, a face de cima no sol, quinas vivas, poros e musgo no pé. */
const rock = (r: Rng, [x, y, rx, ry]: Mound, s: Season): Ink[] => {
  const moss = [['#3E5E26', '#8CAE46'], ['#37552A', '#7C9C48'], ['#565C28', '#A39A3E'], ['#5E7460', '#E8EFEE']][s]
  return [
    fill(disc([x + rx * 0.22, y + ry * 0.7], rx * 1.08, ry * 0.6), '#0E1812', 0.55), fill(chip(r, x, y, rx, ry, 8, 0.16), STONE[1]),
    fill(chip(r, x - rx * 0.06, y - ry * 0.26, rx * 0.86, ry * 0.62, 7, 0.16), STONE[3]),
    fill(chip(r, x - rx * 0.2, y - ry * 0.4, rx * 0.52, ry * 0.34, 6, 0.2), STONE[4]), stroke(line([[x - rx * 0.86, y - ry * 0.3], [x - rx * 0.3, y - ry * 0.84],
      [x + rx * 0.36, y - ry * 0.8]]), STONE[5], 1.1, 0.8),
    stroke(line([[x + rx * 0.2, y - ry * 0.7], [x + rx * 0.34, y - ry * 0.1], [x + rx * 0.2, y + ry * 0.7]]), STONE[0], 1, 0.8),
    fill(Array.from({ length: 9 }, () => disc([x + r(-0.7, 0.7) * rx, y + r(-0.6, 0.6) * ry], 0.7)).join(''), STONE[0], 0.7),
    fill(puff(r, x - rx * 0.3, y + ry * 0.62, rx * 0.6, ry * 0.34, 9, 0.4), moss[0]), fill(puff(r, x - rx * 0.36, y + ry * 0.48, rx * 0.4, ry * 0.2, 8, 0.4), moss[1]),
    ...(s === 3 ? [stroke(line([[x - rx * 0.7, y - ry * 0.5], [x - rx * 0.2, y - ry * 0.86], [x + rx * 0.5, y - ry * 0.74]]), FROST[0], 2, 0.75)] : []),
  ]
}

const FALLEN = [['#F884B2', '#EE5A9C', '#FFC0DA'], ['#6FA2EC', '#A8CEFC', '#5E8BE4'], ['#C87A2E', '#8A4A24', '#C4A0B4'], []]
/** Pétalas caídas em volta do canteiro, mais juntas perto das pedras. */
const petals = (r: Rng, s: Season): Ink[] => {
  const [ground, shade] = [new Batch(), new Batch()]
  if (FALLEN[s].length) for (let i = 0; i < 44; i++) {
    const [t, d] = [r(), r() ** 2 * 34]
    const [x, y, l] = [226 + t * 76 + d * 0.8, 672 + t * t * 56 - d * 0.35, r(4, 6.4)]
    shade.add('#12241A', dab(x + 1, y + 1.1, l, 1.7, 0.1))
    ground.add(pick(r, FALLEN[s]), dab(x, y, l, r(1.4, 2.4), r(-0.5, 0.5)))
  }
  return [...shade.fills(0.4), ...ground.fills()]
}
const CANE = ['#3E2E24', '#7A5E48', '#B69C80']
/** Varas da hortênsia no inverno: lenho claro, nós aos pares e a gema verde na ponta de baixo da flor seca. */
const canes = (r: Rng): Ink[] => BLOOMS.flatMap(([x0, [x, y]]) => {
  const d = `M${at([x0, 744])}Q${at([(x0 + x) / 2 + r(-6, 6), (744 + y) / 2])} ${at([x, y])}`
  const nodes = [0.3, 0.52, 0.72].map((t) => [x0 + (x - x0) * t, 744 + (y - 744) * t] as Pt)
  return [
    stroke(d, CANE[0], 4), stroke(d, CANE[1], 2.6), stroke(d, CANE[2], 0.8), stroke(nodes.map(([a, b]) => `M${at([a - 3, b])}h6`).join(''), CANE[0], 1.6),
    fill(nodes.map(([a, b]) => lance(a - 2, b, 7, 3, -2.4) + lance(a + 2, b, 7, 3, -0.7)).join(''), '#7E8A4A'),
  ]
})

export const flowerbed = (s: Season): Ink[] => {
  const r = rng(6)
  const soil = smooth([[70, 744], [84, 672], [130, 656], [206, 666], [262, 676], [284, 700], [272, 744]])
  const fan = (n: number, a0: number, a1: number) => Array.from({ length: n }, (_, i) => a0 + ((a1 - a0) * (i + r(0.2, 0.8))) / n)
  // No inverno só sobram duas folhas secas debaixo de cada flor.
  const plants = (list: Bloom[]) => list.flatMap((b) => [
    ...collar(r, b[1], s === 3 ? fan(2, 0.7, 2.4) : fan(6, -0.4, 3.5), b[2] * 0.6, s === 3 ? 15 : 24, s), ...head(r, b, s),
  ])
  return [
    fill(soil, '#1A120E'), fill(Array.from({ length: 40 }, () => chip(r, r(200, 278), r(676, 736), r(2, 5), r(1, 2.4), 6)).join(''), '#4A382C', 0.7), ...petals(r, s),
    ...EDGE.flatMap((e) => rock(r, e, s)),
    ...azalea(r, AZALEAS[0], s), ...(s === 0 ? inBloom(r, AZALEAS[0]) : []),
    ...(s === 3 ? canes(r) : []),
    // Folhagem nova da hortênsia, na primavera, só entre as azaleias; nas outras estações, um colar embaixo de cada flor.
    ...(s === 0 ? ([[176, 690], [160, 716], [196, 726], [128, 732]] as Pt[]).flatMap((p) => collar(r, p, [...fan(5, -3.3, 0.2), ...fan(4, 0.3, 2.9)], 4, 25, 0)) : []),
    ...(s > 0 ? plants(BLOOMS.slice(0, 5)) : []),
    ...azalea(r, AZALEAS[1], s), ...(s === 0 ? inBloom(r, AZALEAS[1]) : []),
    ...(s > 0 ? plants(BLOOMS.slice(5)) : []),
  ]
}
