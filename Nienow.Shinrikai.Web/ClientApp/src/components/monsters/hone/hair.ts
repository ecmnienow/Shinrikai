import { blob, noise, type Pt } from '../../battle/art'
import { line, mixPt, p2, smooth } from '../body/kin'
import { brush, closed, swell } from '../face/pen'
import { sheetOf, type Box, type Hair } from '../hair/brushes'
import { curve, strandsOf, type Blow, type Mass, type Tones } from '../hair/mass'

/*
 * Taka-shimada, o penteado da moça solteira de família de samurai, no espaço de 200×240 do rosto: topete (maegami), asas (bin), bojo da
 * nuca (tabo) e coque em laço (mage) são volumes untados de óleo de camélia, e todos morrem no nó sob o tegara. Luar frio do alto à
 * esquerda, lanterna à direita. Fora da isca ele se desfaz: a 75% o bojo escorre pelas costas e o coque tomba, a 50% só resta cabelo solto.
 */
type Light = { tones: Tones; warm: [string, string] }
const MOONLIT: Light = { tones: { deep: '#020307', dark: '#07090F', body: '#0B0E16', light: '#121722', strand: '#2F3A54', lit: '#6F89BC', core: '#DCE8FC' }, warm: ['#D8692C', '#FFCB90'] }
/** Sem óleo e sob o fogo-fátuo. */
const DEAD: Light = { tones: { deep: '#020306', dark: '#07080D', body: '#0C0E14', light: '#14181F', strand: '#333C4C', lit: '#5C7090', core: '#A9BBD2' }, warm: ['#3E7E92', '#9ADCE6'] }

type Paint = (ctx: CanvasRenderingContext2D) => void
const fill = (d: string, color: string, opacity = 1): Paint => {
  const shape = new Path2D(d)
  return (ctx) => {
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.fill(shape)
  }
}
const place = (guides: Pt[][]) => {
  const lines = guides.map(curve)
  return (t: number, u: number) => {
    const s = Math.min(0.9999, Math.max(0, u)) * (lines.length - 1)
    return mixPt(lines[Math.floor(s)](t), lines[Math.floor(s) + 1](t), s % 1)
  }
}
/** Entre duas guias entra uma terceira, arredondada, para a raiz seguir a curva da testa. */
const round = (guides: Pt[][]) => {
  const even = guides.map((p) => { const on = curve(p); return Array.from({ length: 9 }, (_, i) => on(i / 8)) })
  return even.flatMap((p, i) => {
    if (i === even.length - 1) return [p]
    const [before, next, after] = [even[i - 1] ?? p, even[i + 1], even[i + 2] ?? even[i + 1]]
    return [p, p.map((q, k): Pt => [0, 1].map((x) => (9 * (q[x] + next[k][x]) - before[k][x] - after[k][x]) / 16) as Pt)]
  })
}
/** Faixa que cruza os fios entre as alturas from(v) e to(v). */
const across = (guides: Pt[][], from: (v: number) => number, to: (v: number) => number, [u0, u1] = [0, 1]) => {
  const at = place(guides)
  const side = (t: (v: number) => number) => Array.from({ length: 22 }, (_, i) => at(t(i / 21), u0 + ((u1 - u0) * i) / 21))
  const back = side(to).reverse()
  return `${line(side(from))}L${p2(back[0])}${smooth(back)}Z`
}
/** Volume laqueado: mechas entre guias vizinhas e um brilho contínuo, da altura glow[0] (primeira guia) à glow[1] (última), com espessura e força. */
type Volume = Partial<Mass> & { guides: Pt[][]; n: number; seed: number; glow: [number, number, number, number]; sheen?: [number, number] }
const lacquer = (c: Tones, { guides, n, seed, glow: [t0, t1, h, force], sheen = [0.04, 0.96], ...mass }: Volume): Paint[] => {
  const mid = (u: number) => t0 + (t1 - t0) * u
  const center = (v: number) => mid(sheen[0] + (sheen[1] - sheen[0]) * v)
  const lanes = guides.slice(1).map((b, i) => {
    const u = (i + 0.5) / (guides.length - 1)
    return strandsOf({ ragged: 0.02, taper: 0.06, sway: 0, turn: 'none', fine: 0.7, ...mass, n, a: guides[i], b, seed: seed + i, rings: u < sheen[0] ? [] : [[mid(u), h, force]] }, c).draw
  })
  return [...lanes, ...[1, 0.78, 0.58, 0.4, 0.24].map((w, j) => {
    const half = (v: number) => h * 0.55 * w * Math.sin(Math.PI * v) ** 0.5 * (0.7 + 0.6 * noise(seed + Math.round(v * 21) + j * 40))
    return fill(across(guides, (v) => center(v) - half(v), (v) => center(v) + half(v), sheen), j > 2 ? c.core : c.lit, 0.13 * force)
  })]
}
/** Sombra funda onde um volume entra no outro, do nó (ou da raiz) para dentro. */
const sink = (c: Tones, guides: Pt[][], h = 0.3, opacity = 0.2, root = false) => Array.from({ length: 8 }, (_, i) => h * (1 - i / 8) ** 1.3)
  .map((w) => fill(across(guides, () => (root ? 0 : 1 - w), () => (root ? w : 1)), c.deep, opacity))
/** Fios acesos na borda edge, mais juntos nela: o laranja da lanterna ou o azul do luar. */
const rim = (guides: Pt[][], edge: 0 | 1, [t0, t1]: [number, number], n: number, opacity: number, seed: number, [halo, core]: string[]): Paint[] => {
  const at = place(guides)
  const threads = (w: number, step: number) => Array.from({ length: Math.ceil(n / step) }, (_, k) => {
    const i = k * step
    const [r, q] = [noise(seed + i), noise(seed + i + 50)]
    const [from, long] = [t0 + (t1 - t0) * 0.5 * q, (t1 - t0) * (0.3 + 0.2 * r)]
    const inner = 0.004 + 0.16 * (i / n) ** 2
    return brush(Array.from({ length: 6 }, (_, j) => at(from + (long * j) / 5, edge ? 1 - inner : inner)), swell(w * (0.6 + 0.6 * r) * (1 - (0.6 * i) / n)))
  }).join('')
  return [fill(threads(1.3, 1), halo, opacity * 0.6), fill(threads(0.5, 2), core, opacity)]
}
/** Penugem da raiz: fios finos que saem da pele no sentido do penteado e quebram a linha dura. */
const down = (guides: Pt[][], n: number) => {
  const at = place(guides)
  return Array.from({ length: n }, (_, i) => {
    const u = (i + noise(i + 5)) / n
    const [p, q] = [at(0, u), at(0.09, u)]
    const back = (0.64 + 2.56 * noise(i + 11) ** 2) / Math.hypot(q[0] - p[0], q[1] - p[1])
    const slip = (noise(i + 31) - 0.5) * 1.28
    return brush([[p[0] - (q[0] - p[0]) * back + slip, p[1] - (q[1] - p[1]) * back - slip], p, mixPt(p, q, 0.7)], swell(0.36, 0.6))
  }).join('')
}

const HAIRLINE: Pt[] = [[58.4, 101], [62.2, 85], [69.8, 71.4], [81, 62.8], [94, 58.9], [108, 58.3], [121, 61], [133, 67.6], [143.8, 80.2], [151, 93], [156.8, 106], [160.6, 119]]
// Guias no sentido do fio, da raiz ao nó.
const MAEGAMI = round([
  [[58, 100], [49, 87], [46, 68], [51, 48], [64, 31], [90, 20], [126, 17], [162, 24]],
  [[72, 67.6], [66, 56], [69, 43], [83, 32], [105, 25], [133, 23], [163, 27]],
  [[92, 58.6], [90, 47], [97, 38], [114, 31], [138, 28], [164, 30]],
  [[114, 58.4], [115, 47], [126, 39], [143, 35], [166, 32]],
  [[135, 68], [138, 55], [149, 45], [168, 35]],
])
const BIN = round([
  [[130, 64.6], [134, 49], [148, 36], [170, 30]],
  [[144, 80], [154, 63], [169, 49], [177, 31]],
  [[151, 93], [168, 82], [185, 66], [189, 47], [182, 31]],
  [[157, 106], [176, 101], [196, 87], [204, 65], [197, 45], [185, 31]],
  [[159.8, 114], [179, 116], [203, 106], [215, 85], [211, 62], [200, 44], [188, 31]],
  [[161, 121], [179, 130], [203, 126], [220, 107], [222, 82], [212, 57], [199, 40], [190, 30]],
])
const BIN_FAR: Pt[][] = [
  [[68, 54], [57, 68], [55, 84], [57, 98], [61.6, 107]],
  [[58, 50], [44, 64], [38, 85], [42, 103], [52, 112], [62, 116]],
]
const TABO: Pt[][] = [
  [[170, 120], [186, 128], [204, 122], [214, 104], [214, 80], [204, 53], [190, 32]],
  [[169, 146], [181, 156], [199, 160], [217, 149], [226, 122], [224, 90], [212, 62], [190, 30]],
  [[168, 160], [178, 173], [194, 180], [212, 175], [229, 150], [231, 114], [218, 74], [198, 40]],
  [[169, 170], [180, 184], [196, 191.6], [216, 190], [233, 177], [239, 148], [234, 108], [220, 70], [202, 42]],
]
const MAGE_REAR: Pt[][] = [
  [[166, -28], [190, -34], [218, -45], [245, -37], [257, -10], [250, 20], [229, 38], [200, 41], [166, 38]],
  [[166, -14], [190, -19], [216, -28], [237, -21], [244, -3], [238, 15], [222, 26], [198, 27], [166, 24]],
  [[166, 0], [190, -4], [210, -9], [225, -7], [231, 1], [226, 9], [211, 13], [192, 12], [166, 10]],
]
const MAGE_FRONT: Pt[][] = [
  [[186, -28], [160, -31], [134, -36], [110, -31], [95, -14], [94, 8], [110, 26], [146, 35], [186, 38]],
  [[186, -14], [160, -18], [136, -21], [117, -17], [107, -5], [108, 8], [122, 18], [150, 25], [186, 24]],
  [[186, 3], [160, -1], [138, -4], [123, -2], [118, 2], [123, 7], [138, 10], [160, 12], [186, 10]],
]
const HOLLOW: Pt[] = [[192, 11], [211, 12.6], [226, 9], [230.6, 1], [224, -6], [210, -8.4], [192, -4]]

const temple = ({ tones }: Light) => lacquer(tones, { guides: BIN_FAR, n: 8, seed: 71, glow: [0.4, 0.4, 0.1, 0.3], ragged: 0, taper: 0.01 })
const nape = ({ tones: c, warm }: Light) => [
  fill(closed([[162, 116], [180, 136], [206, 132], [218, 104], [212, 62], [190, 32], [160, 40]]), c.deep),
  ...lacquer(c, { guides: TABO, n: 8, seed: 51, glow: [0.4, 0.37, 0.07, 0.3], sheen: [0.42, 0.97] }),
  ...sink(c, TABO, 0.26, 0.2, true), ...sink(c, TABO, 0.42), ...rim(TABO, 1, [0.3, 0.74], 26, 0.55, 1, warm),
  // Sombra da asa sobre o bojo.
  ...[22, 17, 12, 8, 4].map((w) => fill(brush([[160, 122], [179, 131], [203, 127], [220, 108], [222, 82], [211, 56]], swell(w, 0.4)), c.deep, 0.34)),
]
const bun = ({ tones: c, warm }: Light) => [
  fill(closed(MAGE_REAR[2]) + closed(MAGE_FRONT[2]), c.deep),
  ...[0.86, 0.68, 0.5, 0.32, 0.16].map((k) => fill(brush(HOLLOW.map(([x, y]): Pt => [192 + (x - 192) * k, 2.6 + (y - 2.6) * k]), swell(1.1)), c.strand, 0.3 + 0.5 * k)),
  ...lacquer(c, { guides: MAGE_REAR, n: 8, seed: 31, glow: [0.25, 0.23, 0.05, 0.7] }),
  ...rim(MAGE_REAR, 0, [0.42, 0.74], 10, 0.4, 8, warm), ...sink(c, MAGE_REAR, 0.2, 0.2, true), ...sink(c, MAGE_REAR, 0.3, 0.12),
  ...lacquer(c, { guides: MAGE_FRONT, n: 8, seed: 41, glow: [0.33, 0.37, 0.05, 0.75] }),
  ...sink(c, MAGE_FRONT, 0.2, 0.2, true), ...sink(c, MAGE_FRONT, 0.4, 0.12),
  // Sombra do kōgai.
  fill(brush([[97, -2], [170, 4.6], [252, 11.6]], swell(3.6)), c.deep, 0.5),
]
/** Raiz arredondada por baixo das mechas, para a testa não ficar em segmentos nem deixar pele à mostra. */
const HAIRLINE_ROOT = HAIRLINE.map(([x, y]): Pt => [x + (x - 104) * 0.035, y + (y - 118) * 0.035])
const roots = (c: Tones) => [
  ...[4.8, 3.8, 2.8].map((w) => fill(brush(HAIRLINE, (t) => w * Math.min(1, 8 * t, 8 - 8 * t)), c.dark, w < 3 ? 1 : 0.2)),
  fill(brush(HAIRLINE_ROOT, (t) => 5 * Math.min(1, 8 * t, 8 - 8 * t)), c.dark),
]
const brow = ({ tones: c, warm }: Light) => [
  ...roots(c),
  ...lacquer(c, { guides: MAEGAMI, n: 3, seed: 11, glow: [0.3, 0.34, 0.1, 0.8], sheen: [0.02, 0.9] }),
  ...sink(c, MAEGAMI, 0.34), ...sink(c, MAEGAMI, 0.14, 0.1, true),
  // Sombra do pente no topete e do topete sob a asa.
  fill([7, 4.5, 2.4].map((w) => brush([[62, 32], [90, 27], [134, 24]], swell(w))).join(''), c.deep, 0.5),
  ...[14, 10, 6.5, 3.5].map((w) => fill(brush([[127, 63], [131, 48], [145, 35], [168, 29]], swell(w, 0.4)), c.deep, 0.4)),
  ...lacquer(c, { guides: BIN, n: 3, seed: 21, glow: [0.42, 0.54, 0.09, 0.8], sheen: [0.16, 0.97] }),
  ...rim(BIN, 0, [0.2, 0.8], 12, 0.4, 14, [c.lit, c.core]), ...sink(c, BIN, 0.26),
  ...rim(BIN, 1, [0.24, 0.62], 14, 0.42, 4, warm), ...rim(BIN, 1, [0.02, 0.5], 12, 0.3, 24, [c.lit, c.core]),
  fill(down(MAEGAMI, 90) + down(BIN, 50), c.dark, 0.34),
  fill(brush([[161, 110], [163.4, 119], [163.2, 127], [161.8, 134]], swell(1.1, 0.35)), c.dark, 0.85),
]

const HEAD = 0.62
const still = (box: Box, layers: () => Paint[]): Hair => {
  const sheet = sheetOf((ctx) => layers().forEach((paint) => paint(ctx)))
  return { box, head: HEAD, still: true, pose: () => {}, draw: (ctx) => ctx.drawImage(sheet(ctx), 0, 0) }
}
const flying = (box: Box, mass: Mass, blow: Blow): Hair => ({ box, head: HEAD, ...strandsOf(mass, DEAD.tones, blow) })

/** Desfeito, o cabelo se reparte no alto e cai rente ao crânio; o do bojo desce pelas costas até o quadril. */
const LOOSE_CAP: Mass[] = [
  {
    a: [[96, 59], [82, 62], [70, 72], [62, 88], [58, 106], [55, 130], [54, 158], [53, 186]],
    b: [[116, 25], [96, 25], [76, 34], [59, 51], [49, 74], [43, 102], [39, 134], [36, 170]],
    n: 7, seed: 95, ragged: 0.3, taper: 0.4, rings: [[0.4, 0.12, 0.6]], turn: 'none',
  },
  {
    a: [[96, 59], [116, 58], [134, 66], [149, 82], [157, 102], [162, 126], [167, 152], [174, 182], [181, 214]],
    b: [[116, 25], [146, 23], [176, 35], [198, 60], [207, 92], [209, 126], [209, 160], [211, 196], [214, 232]],
    n: 11, seed: 97, ragged: 0.26, taper: 0.36, rings: [[0.36, 0.12, 0.7]], shade: 0.7,
  },
]
const LOOSE_BACK: Mass = {
  a: [[150, 60], [174, 110], [192, 180], [202, 280], [210, 380], [222, 480], [240, 580], [258, 650]],
  b: [[180, 50], [204, 98], [220, 160], [246, 260], [278, 370], [308, 470], [340, 560], [370, 622]],
  n: 13, seed: 83, ragged: 0.22, taper: 0.3, rings: [[0.18, 0.1, 0.5], [0.52, 0.12, 0.3]], turn: 'both', shade: 0.6, sway: 1,
}
const LOOSE_NEAR: Mass = {
  a: [[150, 86], [168, 140], [178, 200], [176, 270], [174, 340], [180, 410], [188, 470]],
  b: [[176, 78], [194, 140], [204, 200], [201, 270], [197, 340], [203, 400], [210, 448]],
  n: 5, seed: 87, ragged: 0.36, taper: 0.5, rings: [[0.4, 0.14, 0.45]], turn: 'both', shade: 0.4,
}
const LOOSE_FAR: Mass = {
  a: [[66, 88], [62, 104], [60, 126], [60, 170], [63, 230], [68, 290], [74, 350]],
  b: [[50, 78], [42, 100], [36, 128], [34, 180], [38, 240], [46, 296], [56, 332]],
  n: 6, seed: 91, ragged: 0.36, taper: 0.45, rings: [[0.46, 0.14, 0.4]], turn: 'both', shade: 0.4,
}
const cap = ({ tones: c }: Light) => [
  fill(closed([...HAIRLINE, [192, 124], [204, 92], [195, 60], [174, 37], [146, 26], [116, 27], [96, 28], [78, 37], [62, 53], [53, 76]]), c.dark),
  ...roots(c),
  ...LOOSE_CAP.map((mass) => strandsOf(mass, c).draw),
  fill(brush([[97, 57], [103, 44], [110, 33], [117, 24]], (t) => 6 - 3 * t), c.deep, 0.34),
]
/** Falhas do couro cabeludo a 25%, por onde aparece o crânio, com uns fios que ainda as atravessam. */
const BALD = blob([120, 50], 17, 7, 81, 0.4) + blob([169, 68], 11, 13, 83, 0.4) + blob([80, 56], 7, 6, 85, 0.5)
const ACROSS: Pt[][] = [[[112, 36], [111, 48], [106, 60]], [[125, 36], [127, 47], [126, 62]], [[131, 36], [136, 48], [138, 64]], [[158, 50], [168, 64], [174, 86]], [[164, 48], [176, 62], [182, 80]], [[88, 44], [80, 54], [73, 68]]]
const bald = ({ tones: c }: Light): Paint[] => [
  (ctx) => { ctx.globalCompositeOperation = 'destination-out' },
  fill(BALD, '#000000'),
  (ctx) => { ctx.globalCompositeOperation = 'source-over' },
  fill(ACROSS.map((p) => brush(p, swell(1.1))).join(''), c.dark),
]
const [NAPE, TEMPLE, BUN, BROW, CAP]: Box[] = [[150, 20, 100, 180], [30, 40, 50, 84], [84, -56, 184, 106], [34, 4, 200, 214], [20, 10, 210, 240]]
export const HONE_HAIR: Record<string, Hair> = {
  nape: still(NAPE, () => nape(MOONLIT)),
  temple: still(TEMPLE, () => temple(MOONLIT)),
  bun: still(BUN, () => bun(MOONLIT)),
  brow: still(BROW, () => brow(MOONLIT)),
  'dead-nape': still(NAPE, () => nape(DEAD)),
  'dead-temple': still(TEMPLE, () => temple(DEAD)),
  'dead-bun': still(BUN, () => bun(DEAD)),
  'dead-brow': still(BROW, () => brow(DEAD)),
  cap: still(CAP, () => cap(DEAD)),
  bald: still(CAP, () => [...cap(DEAD), ...bald(DEAD)]),
  back: flying([100, 10, 460, 720], LOOSE_BACK, { lift: 0.3, ripple: 0.12, from: 0.14, waves: 0.9, spread: 0.36 }),
  near: flying([110, 60, 190, 440], LOOSE_NEAR, { lift: 0.18, ripple: 0.07, from: 0.12, waves: 0.4, spread: 0.4 }),
  far: flying([-20, 20, 160, 380], LOOSE_FAR, { lift: 0.14, ripple: 0.07, from: 0.2, waves: 0.4, spread: 0.4 }),
}
