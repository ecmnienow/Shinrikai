import type { Pt } from '../../../battle/art'
import { at, Batch, dab, disc, fill, line, puff, rng, stroke, type Ink, type Rng } from '../draw'
import { g3, type Season } from '../layout'
import { dryGrimpa, pinha } from './grimpa'
import { lance, sward } from './shapes'

/**
 * O gramado de perto: a sombra das copas furada de sol, touceiras de capim, trevo e as flores do campo de cada estação. No
 * outono, ao pé da araucária, as grimpas secas, as pinhas abertas e o pinhão. Nada entre x 200 e 420: é o lugar do banco.
 */
const GRASS = [['#2F6A2C', '#4F9238', '#83B846', '#BEDA62', '#EAF29C'], ['#2A5F29', '#457F32', '#749F3E', '#AAC455', '#DCE284'],
  ['#4E5C2A', '#7A7F34', '#A89C40', '#D0BA5A', '#F0DC92'], ['#4F5E3E', '#76805A', '#A09E70', '#C8BC94', '#E9E2CC']]

/** Touceira: lâminas em leque, as de trás escuras e as da frente claras; na geada, a ponta fica branca. */
export const tussock = (r: Rng, [x, y]: Pt, h: number, w: number, n: number, s: Season): Ink[] => {
  const [back, front, rime] = [new Batch(), new Batch(), [] as string[]]
  for (let i = 0; i < n; i++) {
    const [u, k] = [r(-1, 1), i / n]
    const [bx, by, l, dx, droop] = [x + u * w * 0.42, y + r(-0.03, 0.05) * h + k * h * 0.07, h * r(0.5, 1) * (1 - Math.abs(u) * 0.3),
      u * w * r(0.4, 1) + r(-0.1, 0.16) * w, Math.abs(u) * r(0.2, 0.6)]
    const ink = GRASS[s][Math.max(0, Math.min(4, Math.floor(k * 3.6 - u * 0.5 + r(0.9))))]
    ;(k < 0.45 ? back : front).add(ink, sward(bx, by, l, dx, (1.3 + h * 0.026) * r(0.75, 1.2), droop))
    if (s === 3 && i % 2) rime.push(dab(bx + dx * 0.95, by - l * (1 - droop) * 0.98, h * 0.13, h * 0.026,
      Math.atan2(-(1 - droop) * l * (droop > 0.45 ? -0.2 : 0.7), dx || 1)))
  }
  return [fill(puff(r, x + w * 0.12, y + h * 0.03, w * 0.72, h * 0.13, 11, 0.4), '#142A16', 0.42), ...back.fills(),
    ...front.fills().map((i) => (h > 38 ? { ...i, stroke: GRASS[s][0], strokeWidth: 0.6 } : i)), ...(rime.length ? [fill(rime.join(''), '#DDE5E2', 0.75)] : [])]
}

/** Colmos com a panícula: verde na primavera, roxa no verão e de palha depois. */
export const plumes = (r: Rng, [x, y]: Pt, h: number, w: number, n: number, s: Season): Ink[] => {
  const [stem, seed] = [[] as string[], new Batch()]
  const inks = [['#B8C86A', '#DDE59A'], ['#8E5A7A', '#C493A8'], ['#B0713E', '#E8C48A'], ['#B7A482', '#F2F2EA']][s]
  for (let i = 0; i < n; i++) {
    const [u, l] = [r(-1, 1), h * r(0.75, 1.1)]
    const [tx, ty] = [x + u * w + r(-3, 5), y - l]
    stem.push(`M${at([x + u * w * 0.3, y])}Q${at([x + u * w * 0.5, y - l * 0.6])} ${at([tx, ty])}`)
    for (let k = 0; k < 16; k++) {
      const [t, side] = [k / 16, k % 2 ? 1 : -1]
      seed.add(inks[k % 3 ? 0 : 1], lance(tx - u * w * 0.16 * t, ty + t * h * 0.3, h * 0.075 * (0.5 + t), h * 0.022, -1.57 + side * 0.75 + u * 0.3))
    }
  }
  return [stroke(stem.join(''), GRASS[s][2], 1), ...seed.fills()]
}

/** Trevo: três folíolos com a marca clara em V, e as cabecinhas brancas de primavera e verão. */
const clover = (r: Rng, x0: number, x1: number, z0: number, z1: number, n: number, s: Season): Ink[] => {
  const [shade, leaf, mark, head] = [new Batch(), new Batch(), new Batch(), new Batch()]
  const spots = Array.from({ length: n }, () => {
    const [a, d] = [r(6.28), r() ** 0.6]
    return g3((x0 + x1) / 2 + Math.cos(a) * d * (x1 - x0) * 0.5, (z0 + z1) / 2 + Math.sin(a) * d * (z1 - z0) * 0.5)
  }).sort((a, b) => a[1] - b[1])
  for (const [x, y] of spots) {
    const [k, t0] = [r(3, 4.6), r(-0.5, 0.5)]
    shade.add('#17351C', disc([x + 1.4, y + 2.2], k * 1.3, k * 0.6))
    for (const a of [-1.57, 0.4, 2.7]) {
      const [cx, cy] = [x + Math.cos(a + t0) * k * 0.62, y + Math.sin(a + t0) * k * 0.4]
      leaf.add(GRASS[s][s === 3 ? (r() < 0.6 ? 0 : 1) : r() < 0.6 ? 1 : 2], disc([cx, cy], k * 0.64, k * 0.42))
      if (s < 3 && r() < 0.4) mark.add(GRASS[s][3], `M${at([cx - k * 0.3, cy])}q${at([k * 0.3, -k * 0.24])} ${at([k * 0.6, 0])}`)
    }
  }
  if (s < 2) for (const [x, y] of spots.filter((_, i) => i % 9 === 4)) {
    head.add('#7E9A4A', `M${at([x - 0.5, y])}h1l0.4 -9h-1Z`)
    for (let k = 0; k < 11; k++) {
      const a = -3.6 + k * 0.4
      head.add(k < 4 || k > 9 ? '#F3D6DC' : '#FFFDF4', dab(x + Math.cos(a) * 2.2, y - 10 + Math.sin(a) * 2, 3.4, 1.3, a))
    }
  }
  return [...shade.fills(0.4), ...leaf.fills(), ...mark.strokes(0.6, 0.6), ...head.fills()]
}

/** Macela, colhida na Sexta-feira Santa: haste felpuda e cachos miúdos, amarelos no outono e secos no inverno. */
export const macela = (r: Rng, [x, y]: Pt, h: number, s: Season): Ink[] => {
  const [stem, bud, leaf] = [[] as string[], new Batch(), new Batch()]
  const inks = s === 2 ? ['#A87818', '#E2B02C', '#FFE071'] : ['#8A7448', '#B8A274', '#EDE8D4']
  for (let i = 0; i < 7; i++) {
    const [u, l] = [(i - 3) / 3, h * r(0.62, 1) * (1 - Math.abs(i - 3) * 0.06)]
    const tip: Pt = [x + u * h * 0.5 + r(-2, 2), y - l]
    stem.push(`M${at([x + u * 2, y])}Q${at([x + u * h * 0.16, y - l * 0.6])} ${at(tip)}`)
    for (let k = 3; k < 7; k++) leaf.add(k % 2 ? '#8E9C78' : '#BCC6A2', lance(x + (tip[0] - x) * k * 0.12, y - l * k * 0.13, h * 0.13, h * 0.022, k % 2 ? -0.7 : -2.4))
    for (let k = 0; k < 20; k++) {
      const [a, d] = [r(6.28), r() ** 0.5]
      const v = Math.sin(a) * d
      bud.add(inks[v < -0.25 ? 2 : v < 0.4 ? 1 : 0], disc([tip[0] + Math.cos(a) * d * h * 0.105, tip[1] + v * h * 0.07], h * 0.02, h * 0.025))
    }
  }
  return [fill(disc([x + 5, y + 1], h * 0.42, h * 0.07), '#142A16', 0.4), stroke(stem.join(''), '#7C8A62', 1), ...leaf.fills(), ...bud.fills()]
}
/** Margaridas do campo na primavera e, no verão, almeirão amarelo de haste comprida. */
const daisies = (r: Rng, [x, y]: Pt, w: number, h: number, n: number, s: Season): Ink[] => {
  const heads = Array.from({ length: n }, () => ({ p: [x + r(-1, 1) * w, y - h * r(0.45, 1)] as Pt, b: x + r(-0.6, 0.6) * w, z: r(2.8, 3.8), a: r(6) }))
    .sort((p, q) => p.p[1] - q.p[1])
  const [petal, tip, eye] = s === 0 ? ['#F4EEF4', '#FFFFFF', '#F2B62A'] : ['#E9B41E', '#FFE25A', '#C98A14']
  return [
    stroke(heads.map(({ p, b }) => `M${at([b, y])}Q${at([b, (y + p[1]) / 2])} ${at(p)}`).join(''), GRASS[s][1], 1.1),
    ...heads.flatMap(({ p: [px0, py], z, a }) => {
      const ray = (k: number, l: number) => dab(px0 + Math.cos(a + k * 0.57) * z * 0.58, py + Math.sin(a + k * 0.57) * z * 0.38, z * l, z * 0.36,
        Math.atan2(Math.sin(a + k * 0.57) * 0.66, Math.cos(a + k * 0.57)))
      return [fill(Array.from({ length: 11 }, (_, k) => ray(k, 0.96)).join(''), petal), fill([5, 6, 7, 8].map((k) => ray(k, 0.8)).join(''), tip),
        fill(disc([px0, py + 0.3], z * 0.27, z * 0.2), '#A8741A'), fill(disc([px0 - 0.3, py - 0.2], z * 0.22, z * 0.15), eye)]
    }),
  ]
}

// Sol que passa entre as folhas: discos que se juntam em cachos, mais fracos na borda. Faixa: z, x de começo e de fim, meia largura.
const DAPPLE = [[16.4, -9.4, -6.3, 0.9], [16.4, -0.45, 1.3, 0.8]]
const SUNSPOT = ['#A3CE52', '#8DB548', '#C4B458']
const dapple = (r: Rng, s: Season): Ink[] => {
  const [halo, core, edge] = [[] as string[], [] as string[], [] as string[]]
  for (const [z0, a, b, w] of DAPPLE) {
    for (let i = 0; i < 16; i++) edge.push(puff(r, ...g3(r(a, b), z0 + (i % 2 ? 1 : -1) * w * r(0.9, 1.5)), r(8, 22), r(1.4, 3), 9, 0.4))
    for (let c = 0; c < 9; c++) {
      const [cx, cz] = [a + ((c + r(0.2, 0.8)) / 9) * (b - a), z0 + r(-0.7, 0.7) * w]
      for (let k = 0; k < 7; k++) {
        const [[x, y], q] = [g3(cx + r(-0.34, 0.34), cz + r(-0.4, 0.4)), r() ** 2 * 7 + 1.6]
        ;(k % 3 ? core : halo).push(puff(r, x, y, q, q * 0.27, 7, 0.3))
      }
    }
  }
  return [fill(edge.join(''), ['#2A6A38', '#1F5230', '#4A5A2A'][s], 0.24), fill(halo.join(''), SUNSPOT[s], 0.4), fill(core.join(''), SUNSPOT[s], 0.62)]
}

/** Pinhão: semente em gota, lustrosa, castanha com a ponta clara. */
const pinhoes = (r: Rng, spots: Pt[], z: number): Ink[] => {
  const [shade, body, shine, tip] = Array.from({ length: 4 }, () => [] as string[])
  for (const [x, y] of spots) {
    const a = r(6.28)
    const [c, k] = [Math.cos(a), Math.sin(a) * 0.6]
    const g = Math.atan2(k, c)
    shade.push(lance(x + 1, y + 1.6, z * 1.1, z * 0.46, g))
    body.push(lance(x, y, z, z * 0.5, g))
    shine.push(line([[x + c * z * 0.2, y + k * z * 0.2 - z * 0.08], [x + c * z * 0.56, y + k * z * 0.56 - z * 0.06]]))
    tip.push(lance(x + c * z * 0.02, y + k * z * 0.02, z * 0.26, z * 0.26, g))
  }
  return [fill(shade.join(''), '#1C1A10', 0.5), fill(body.join(''), '#8C3E1C'), stroke(shine.join(''), '#E8A468', z * 0.13, 0.9), fill(tip.join(''), '#E9CFA0')]
}
/** Pinha que se abriu ao cair: o miolo, as escamas soltas em volta e o pinhão derramado para a direita. */
const burst = (r: Rng, [x, y]: Pt, R: number): Ink[] => [
  fill(disc([x + R * 0.5, y + R * 0.5], R * 1.9, R * 0.5), '#1C1A10', 0.34), ...pinha(r, [x, y - R * 0.1], R * 0.92, 1),
  ...['#5A3A20', '#9A6C36', '#CFA05C'].map((ink, k) => fill(Array.from({ length: 9 }, () => {
    const a = r(6.28)
    return lance(x + Math.cos(a) * R * r(0.9, 2.1), y + R * 0.45 + Math.sin(a) * R * 0.44, R * r(0.36, 0.5), R * 0.17, r(-0.5, 0.5) + (k % 2) * 3.1)
  }).join(''), ink)),
  ...pinhoes(r, Array.from({ length: 15 }, (): Pt => [x + R * r(0.5, 2.6), y + R * r(0.1, 0.95)]), R * 0.42),
]
/** Mingote, o cone do pinheiro-macho vizinho, que solta o pólen em setembro e cai: um charutinho de escamas. */
const mingote = (r: Rng, [x, y]: Pt, l: number, a: number): Ink[] => {
  const [c, k, w] = [Math.cos(a), Math.sin(a), l * 0.17]
  const at2 = (u: number, v: number): Pt => [x + c * u * l - k * v * w, y + k * u * l + c * v * w]
  const scales = [new Batch(), new Batch()]
  for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) {
    const v = -0.75 + j * 0.5 + (i % 2) * 0.24
    scales[i % 2].add(v < -0.3 ? '#E2C27A' : v < 0.3 ? '#B98E4A' : '#7E5A2C', lance(...at2(i / 14, v), l * 0.12, w * 0.5, a + v * 0.3))
  }
  return [stroke(line([at2(0.04, 0.8), at2(0.98, 0.8)]), '#17301A', w * 1.7, 0.4), stroke(line([at2(0.03, 0), at2(0.96, 0)]), '#6B4A24', w * 1.9),
    ...scales.flatMap((b) => b.fills()), fill(disc(at2(0, 0), w * 0.5, w * 0.6), '#4A3220'),
    ...(r() < 0.7 ? [fill(puff(r, ...at2(0.7, 1.7), l * 0.4, w * 0.4, 9, 0.5), '#F1DE86', 0.4)] : [])]
}
/** Chão ao pé da araucária, da esquerda do banco à beira da rua. */
const underPine = (r: Rng, s: Season): Ink[] => {
  const twig = (x: number, y: number, l: number, a: number, bend: number) =>
    dryGrimpa(r, [0, 0.33, 0.66, 1].map((t): Pt => [x + Math.cos(a) * l * t, y + Math.sin(a) * l * t * 0.6 + Math.sin(t * 3.1) * bend]), 7.6)
  const shade = (x: number, y: number, l: number) => fill(disc([x + l * 0.5, y + 3], l * 0.56, 3), '#1C1A10', 0.32)
  if (s === 0) return [[126, 606, 15, 0.25], [140, 598, 14, -0.4], [158, 588, 13, 0.1], [640, 702, 17, -0.25], [656, 711, 16, 0.35],
    [676, 698, 15, -0.05]].flatMap(([x, y, l, a]) => mingote(r, [x, y], l, a))
  if (s === 2) return [shade(112, 588, 56), ...twig(112, 590, 54, -0.3, 4), shade(142, 566, 40), ...twig(182, 562, 42, 3.0, -3), ...burst(r, [132, 612], 12),
    shade(596, 706, 66), ...twig(596, 712, 64, -0.24, 5), ...burst(r, [664, 700], 13.5), ...pinhoes(r, [[588, 660], [596, 663], [604, 658]], 5.6)]
  return s === 3 ? [shade(116, 594, 46), ...twig(116, 596, 46, -0.2, 3), shade(612, 704, 50), ...twig(612, 708, 50, -0.2, 4)] : []
}

export const meadow = (s: Season): Ink[] => {
  const r = rng(131)
  return [
    ...(s < 3 ? [...dapple(r, s), ...clover(r, 0.3, 1.05, 10.9, 12.4, s === 2 ? 46 : 74, s), ...clover(r, 0.95, 1.2, 12.2, 12.9, 16, s)]
      : clover(r, 0.45, 0.9, 11.2, 11.9, 34, s)), ...underPine(r, s),
    ...tussock(r, g3(-6.75, 15.8), 21, 24, 34, s), ...tussock(r, g3(0.3, 14.6), 24, 26, 34, s), ...tussock(r, g3(0.56, 14.2), 17, 20, 24, s),
    ...(s < 2 ? [...daisies(r, g3(0.42, 14.3), 24, 25, 17, s), ...daisies(r, g3(-6.6, 15.6), 13, 23, 9, s)] : [...macela(r, g3(0.46, 14.4), 40, s),
      ...macela(r, g3(-6.6, 15.7), 32, s)]),
    ...tussock(r, g3(-0.02, 9.9), 40, 40, 46, s), ...plumes(r, g3(0.02, 9.9), 50, 15, 5, s), ...tussock(r, g3(1.98, 10.3), 30, 34, 36, s),
  ]
}
