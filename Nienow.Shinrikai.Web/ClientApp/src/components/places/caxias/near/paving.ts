import type { Pt } from '../../../battle/art'
import { at, Batch, dab, fill, lerp, line, pick, poly, puff, rng, tint, type Ink, type Rng } from '../draw'
import { vineLeaf } from '../flora'
import { FROST, px, road, roadEdge, type Season } from '../layout'
import { chip, sward } from './shapes'

/**
 * A rua de perto: as fiadas da frente da mesma malha de Terra.tsx, agora com quina, desgaste e musgo nas juntas, a guia de
 * basalto dos dois lados e as folhas que o vento junta ali.
 */
const ROWS = 58
const row = (i: number) => (i / 168) ** 1.1
const STONES = [['#77706A', '#8A827B', '#9C948B', '#AEA69B', '#C2BAAE', '#D8D1C4'], ['#776F68', '#8B8279', '#9E9589', '#B1A89B', '#C6BDAF', '#DCD4C5'],
  ['#75695F', '#897B6F', '#9D8E80', '#B1A191', '#C6B6A4', '#DDCDBA'], ['#706D69', '#84807B', '#97938D', '#A9A6A1', '#BDBCB8', '#D5D8D8']]
// As quatro cores da rua de Terra.tsx, para onde as últimas fiadas daqui caminham.
const FAR = [['#C2B8A8', '#A89F94', '#988F87', '#89817B'], ['#C2B8A8', '#A89F94', '#988F87', '#89817B'], ['#C0AE98', '#A6978A', '#94867C', '#847770'],
  ['#B9B8B4', '#A6A29C', '#97928C', '#88837E']]
export const JOINT = ['#4A4A3C', '#4C473F', '#4E4438', '#4A4B4C']
const WEEDS = [['#3C7030', '#6BA23E', '#A9CC54', '#DDE98A'], ['#356A2C', '#5E9438', '#96BA4C', '#CCD874'], ['#5C6430', '#8C8E3C', '#BDB050', '#E6D27C'],
  ['#5C6644', '#7E8458', '#A6A27C', '#CFCDB4']]
const MOSS = [['#3F5E2A', '#7E9E40'], ['#385629', '#6C8E3C'], ['#5C602C', '#98923E'], ['#4C6450', '#B9CCC0']]
/** Sobe um ponto do calçamento up metros. */
const raise = (t: number, side: number, up: number): Pt => { const [x, y] = roadEdge(t, side); return [x, y - up * px(road(t)[1])] }

/** Pedras de quatro quinas gastas: corpo, beirada acesa (alto e esquerda), beirada escura, lascas e o topo polido pelo pé. */
const cobbles = (r: Rng, s: Season, url: (n: string) => string): Ink[] => {
  const [body, lit, dark, worn, pits, moss, blades] = Array.from({ length: 7 }, () => new Batch())
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < 9; j++) {
    const u0 = -1.08 + j * 0.235 + (i % 2) * 0.08
    const [t0, t1, z] = [row(i) + r(0, 0.0006), row(i + 0.88), px(road(row(i))[1]) / 100]
    const [a, b, c, d] = [roadEdge(t0, u0 + r(0, 0.012)), roadEdge(t0, u0 + 0.212 - r(0, 0.012)), roadEdge(t1, u0 + 0.212 - r(0, 0.012)), roadEdge(t1, u0 + r(0, 0.012))]
    // Longe, a pedra perde quina, desgaste e musgo aos poucos, até ficar igual às de Terra.tsx.
    const fade = Math.round(Math.max(0, Math.min(1, (i - 14) / 40)) * 5) / 5
    const k = r(0.1, 0.24) * (1 - fade) + 0.02
    // Cada canto gasta de um jeito.
    const cut = (p: Pt, q: Pt) => lerp(p, q, k * r(0.5, 1))
    const [front, back] = [[cut(a, d), cut(a, b), lerp(a, b, r(0.4, 0.6)), cut(b, a), cut(b, c)], [cut(c, b), cut(c, d), lerp(d, c, r(0.4, 0.6)), cut(d, c), cut(d, a)]]
    // O pé de quem passa clareia o meio; a beira fica escura e verde.
    const [mid, n] = [1 - Math.abs(u0 + 0.1), 0.25 + r(-0.34, 0.34)]
    const q = Math.max(0, Math.min(4, Math.round(1.7 + mid * 1.1 + n * 1.6)))
    const f = r()
    const far = FAR[s][f > 0.86 ? 0 : f > 0.5 ? 1 : f > 0.2 ? 2 : 3]
    const ink = (n: number) => tint(STONES[s][Math.max(0, Math.min(5, n))], far, fade)
    body.add(ink(q), poly([...front, ...back]))
    if (fade > 0.9) continue
    lit.add(ink(q + 1), line([front[0], back[4], back[3], back[2], back[1]]))
    dark.add(ink(q - 2), line([back[0], front[4], front[3], front[2], front[1]]))
    const [cx, cy] = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + c[1]) / 2]
    if (r() < fade) continue
    if (mid > 0.35 && r() < 0.6) worn.add(STONES[s][Math.min(5, q + 1)], puff(r, cx - 2 * z, cy - 0.8 * z, r(4, 8) * z, r(1.4, 2.8) * z, 7, 0.4))
    if (r() < 0.34) for (let g = 0; g < 3; g++) pits.add(STONES[s][Math.max(0, q - 1)], chip(r, cx + r(-8, 8) * z, cy + r(-2.6, 3) * z, r(0.8, 2) * z, r(0.5, 1) * z, 5))
    const damp = Math.abs(u0 + 0.1) ** 2 * 0.85 + (Math.sin(i * 0.5 + j * 1.3) > 0.72 ? 0.35 : 0)
    if (r() < damp) {
      const [mx, my] = lerp(a, d, r(0.1, 0.9))
      moss.add(MOSS[s][0], puff(r, mx - z, my + 0.6 * z, r(2, 4.4) * z, r(1.2, 2.4) * z, 7, 0.4) + puff(r, lerp(a, b, r())[0], a[1] + 1.2 * z, r(3, 8) * z,
        r(0.9, 1.6) * z, 9, 0.4))
      moss.add(MOSS[s][1], puff(r, mx - 1.4 * z, my, r(1, 2.4) * z, r(0.7, 1.4) * z, 6, 0.4))
      if (r() < damp * 0.3) for (let g = 0; g < 6; g++) blades.add(pick(r, WEEDS[s]), sward(mx + r(-3, 3) * z, my + z, r(5, 12) * z, r(-6, 6) * z, 1.7 * z, r(0.2)))
    }
  }
  const T = Array.from({ length: 24 }, (_, i) => (i / 23) * row(ROWS - 0.4))
  return [
    fill(poly([...T.map((t) => roadEdge(t, -1.16)), ...T.reverse().map((t) => roadEdge(t, 1.16))]), url('cx-near-joint')), ...body.fills(), ...worn.fills(0.55),
    ...pits.fills(0.8),
    ...dark.strokes(1.5, 0.85), ...lit.strokes(1.1, 0.85), ...moss.fills(0.9), ...blades.fills(),
  ]
}

/** Guia: blocos compridos de basalto, um palmo acima da rua. A face de dentro está no sol à direita e na sombra à esquerda. */
const curb = (r: Rng, side: 1 | -1, s: Season): Ink[] => {
  const [face, top, edge, wear] = Array.from({ length: 4 }, () => new Batch())
  const BLOCK = ['#4A4C50', '#5E6064', '#787A7A', '#92938F', '#ABACA5', '#C8C9C0']
  for (let t = 0; t < 0.95;) {
    const e = Math.min(0.95, t + r(0.011, 0.021))
    // Cada bloco assentou de um jeito: um pouco para dentro, um pouco mais alto.
    const [f, off, up] = [e - 0.0005, r(-0.012, 0.012), r(0.055, 0.075)]
    const u = (k: number) => side * (k + off)
    const tone = 2 + Math.round(r(1.6))
    // Longe, tudo caminha para uma cor só, e as juntas somem.
    const ink = (k: number) => tint(BLOCK[Math.min(5, k)], '#9A978E', Math.min(1, t * 1.3))
    const bend = [t, (t + f) / 2, f]
    face.add(ink(side > 0 ? tone : tone - 2), poly([...bend.map((q) => raise(q, u(1.14), 0)), ...[...bend].reverse().map((q) => raise(q, u(1.15), up))]))
    top.add(ink(tone + 1 + (r() < 0.3 ? 1 : 0)), poly([...bend.map((q) => raise(q, u(1.15), up)), ...[...bend].reverse().map((q) => raise(q, u(1.27 + r(0.02)), up))]))
    edge.add(ink(tone + 3), line(bend.map((q) => raise(q, u(side > 0 ? 1.155 : 1.265), up))))
    if (t < 0.3) for (let k = 0; k < 2; k++) {
      const [[x, y], z] = [raise(r(t, f), u(r(1.18, 1.25)), up), px(road(t)[1]) / 100]
      wear.add(k ? ink(tone - 1) : pick(r, [MOSS[s][0], MOSS[s][1], '#B4BBA2']), puff(r, x, y, r(1.4, 4) * z, r(0.8, 1.8) * z, 7, 0.4))
    }
    t = e
  }
  const T = Array.from({ length: 40 }, (_, i) => (i / 39) * 0.95)
  return [fill(poly([...T.map((t) => raise(t, side * 1.13, 0)), ...T.reverse().map((t) => raise(t, side * 1.28, 0.055))]), '#33342E'), ...face.fills(), ...top.fills(),
    ...wear.fills(0.75), ...edge.strokes(1, 0.8)]
}
/** Capim que transborda por fora da guia, em touceiras com falhas entre elas. */
const verge = (r: Rng, side: 1 | -1, s: Season): Ink[] => {
  const blades = new Batch()
  for (let c = 0; c < 46; c++) {
    const t = (c / 46) ** 1.5 * 0.92 + r(0.006)
    if (Math.sin(c * 1.9 + side) < -0.35) continue
    const z = px(road(t)[1])
    for (let k = 0; k < 9; k++) {
      const [x, y] = raise(t + r(-0.005, 0.005), side * r(1.27, 1.38), 0.02)
      blades.add(WEEDS[s][Math.min(3, Math.floor(r(0.4, 3.7)))], sward(x, y, z * r(0.08, 0.24), z * r(-0.13, 0.15), Math.max(0.9, z * 0.017), r(0.35)))
    }
  }
  return blades.fills()
}

const LITTER = [
  { inks: ['#F8D63C', '#FFE77A', '#EDBE22', '#F884B2'], n: 60 }, { inks: ['#6A9A45', '#A8B84C', '#C9A84A'], n: 10 },
  { inks: ['#D9762A', '#EDB23C', '#B4442A', '#F2CE5A', '#8E3A26', '#C9943A'], n: 74 }, { inks: ['#6E4E34', '#8A6846', '#5A4030'], n: 14 },
]
/** O que o vento juntou na sarjeta: pétalas do ipê, folhas de plátano ou as últimas, secas, com a beira branca. */
const litter = (r: Rng, s: Season): Ink[] => {
  const [shade, leaf, rib] = [new Batch(), new Batch(), new Batch()]
  const { inks, n } = LITTER[s]
  for (let i = 0; i < n; i++) {
    // Três quartos vão para a sarjeta, em montes; o resto fica espalhado no meio.
    const drift = i % 4 > 0
    const [t, u] = drift
      ? [[0.045, 0.085, 0.15, 0.17][i % 3 + (i % 8 > 4 ? 1 : 0)] + r(-0.018, 0.018), (i % 5 < 2 ? -1 : 1) * (1.12 - r() ** 2 * 0.3)]
      : [r(0.01, 0.19), r(-0.8, 0.8)]
    const [[x, y], z, a, ink] = [roadEdge(t, u), px(road(t)[1]) * r(0.05, 0.085), r(6.28), pick(r, inks)]
    if (s === 0) {
      shade.add('#1E1C1A', dab(x + 1, y + 1, z * 1.2, z * 0.4, a * 0.1))
      leaf.add(ink, dab(x, y, z * 1.2, z * r(0.36, 0.56), a * 0.15 - 0.4))
      continue
    }
    shade.add('#1E1C1A', vineLeaf(x + z * 0.24, y + z * 0.2, z * 1.02, a, 0.46))
    leaf.add(ink, vineLeaf(x, y, z, a, 0.46))
    rib.add(s === 3 ? FROST[0] : '#FFE9B0', [-0.8, 0, 0.8].map((k) => `M${at([x, y])}l${at([Math.sin(a + k) * z * 0.7, -Math.cos(a + k) * z * 0.34])}`).join(''))
  }
  return [...shade.fills(0.4), ...leaf.fills(), ...rib.strokes(0.6, 0.6)]
}

export const paving = (s: Season, url: (n: string) => string): Ink[] => {
  const r = rng(77)
  return [...cobbles(r, s, url), ...curb(r, -1, s), ...curb(r, 1, s), ...litter(r, s), ...verge(r, -1, s), ...verge(r, 1, s)]
}
