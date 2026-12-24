import { blob, noise, pt, type Pt } from '../../battle/art'
import { blade } from '../kitsune/fur'
import { BLOOD, STRIPE } from './coat'

/*
 * Feridas que se somam a cada ponto de vida perdido: a briga deixa marca nova a cada golpe. at é a fração da vida perdida
 * em que ela aparece; cada lista fica na parte do corpo em que é desenhada. São riscos finos no meio do pelo
 * empapado, sem sangue escorrendo: ela é de classificação livre.
 */
type Layer = { d: string; fill: string; opacity?: number }
type Wound = { at: number; layers: Layer[] }
const DEEP = '#3A0A08'
const WET = '#2A0E0A'
const GLOSS = '#F0A898'
// O k-ésimo golpe de doze.
const hitOf = (k: number) => (k + 1) / 13

// Corte em folha: fino nas pontas, aberto no meio, arqueado por bow.
const slit = (a: Pt, b: Pt, w: number, bow = 0) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy)
  const mid = (off: number): Pt => [(a[0] + b[0]) / 2 - (dy / len) * off, (a[1] + b[1]) / 2 + (dx / len) * off]
  return `M${pt(a)}Q${pt(mid(bow + w))} ${pt(b)}Q${pt(mid(bow - w))} ${pt(a)}Z`
}

/** Arranhão: riscos paralelos de garra. */
function rake(from: number, lines: [Pt, Pt][], w = 1): Wound {
  const cut = (k: number, bow: number) => lines.map(([a, b], i) => slit(a, b, w * k * (0.8 + noise(from * 90 + i) * 0.5), bow)).join('')
  const matted = lines.flatMap(([a, b], i) => [0.2, 0.5, 0.8].map((t, j) => {
    const p: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    return blade(p[0], p[1], 60 + noise(from * 70 + i * 5 + j) * 60, 3.6, 0.8, 0.1)
  })).join('')
  return {
    at: from,
    layers: [
      { d: cut(1.7, 0.4), fill: WET, opacity: 0.4 }, { d: matted, fill: WET, opacity: 0.6 }, { d: cut(0.95, 0.4), fill: BLOOD }, { d: cut(0.36, 0.5), fill: DEEP },
      { d: lines.map(([a, b]) => slit([a[0] + 0.5, a[1] - 0.3], [b[0] + 0.5, b[1] - 0.3], 0.16, -w * 0.5)).join(''), fill: GLOSS, opacity: 0.8 },
    ],
  }
}

/** Mordida: os furos dos caninos, inchados em volta. */
const bite = (from: number, holes: Pt[]): Wound => ({
  at: from,
  layers: [
    { d: holes.map((p, i) => blob(p, 2.2, 1.9, from * 300 + i, 0.4)).join(''), fill: WET, opacity: 0.45 }, { d: holes.map((p, i) => blob(p, 1.1, 0.95, from * 310 + i, 0.3)).join(''), fill: '#9A4038' },
    { d: holes.map((p, i) => blob(p, 0.7, 0.55, from * 320 + i, 0.3)).join(''), fill: DEEP },
  ],
})

/** Pelada: o tufo arrancado deixa a pele rosada, com raízes curtas, e o pelo em volta cai por cima da borda. */
function bald(from: number, c: Pt, rx: number, ry: number, turn: number, fur: string): Wound {
  const around = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * 2 * Math.PI + noise(i + from * 40) * 0.2
    const [x, y] = [c[0] + Math.cos(a) * rx * 1.12, c[1] + Math.sin(a) * ry * 1.12]
    return blade(x, y, 88 + Math.cos(a) * 34, 3.4 + noise(i + from * 50) * 1.6, 0.9, 0.1)
  }).join('')
  const stubble = Array.from({ length: 18 }, (_, i): Pt => [c[0] + (noise(i + from * 60) - 0.5) * rx * 1.3, c[1] + (noise(i + from * 80) - 0.5) * ry * 1.3])
  return {
    at: from,
    layers: [
      { d: blob(c, rx, ry, from * 200, 0.4, turn), fill: '#9C7468' }, { d: blob([c[0] + rx * 0.2, c[1] - ry * 0.2], rx * 0.66, ry * 0.6, from * 210, 0.4, turn), fill: '#C49A8C', opacity: 0.8 },
      { d: stubble.map(([x, y]) => blade(x, y, 84, 1.3, 0.3)).join(''), fill: STRIPE, opacity: 0.6 }, { d: slit([c[0] - rx * 0.4, c[1] + ry * 0.1], [c[0] + rx * 0.5, c[1] + ry * 0.4], 0.5, 0.4), fill: BLOOD },
      { d: around, fill: fur },
    ],
  }
}

/** Barro seco: crostas no pelo, com as mechas coladas em ponta. */
const mud = (from: number, c: Pt, rx: number, ry: number): Wound => ({
  at: from,
  layers: [
    { d: Array.from({ length: 9 }, (_, i) => blob([c[0] + (noise(i + from * 30) - 0.5) * rx * 2, c[1] + (noise(i + from * 35) - 0.5) * ry * 2], 1 + noise(i + 3) * rx * 0.4, 0.8 + noise(i + 7) * ry * 0.34, i * 13, 0.6)).join(''), fill: '#5A4A34', opacity: 0.8 },
    { d: Array.from({ length: 14 }, (_, i) => blade(c[0] + (noise(i + from * 41) - 0.5) * rx * 1.8, c[1] + (noise(i + from * 43) - 0.5) * ry * 1.8, 84, 4.4, 1, 0.1)).join(''), fill: '#3E3222', opacity: 0.7 },
  ],
})

/** Inchaço: a pele arroxeada por baixo do pelo, sem borda. */
const bruise = (from: number, c: Pt, rx: number, ry: number): Wound => ({ at: from, layers: [1, 0.72, 0.44].map((k) => ({ d: blob(c, rx * k, ry * k, from * 100, 0.2), fill: '#4A2446', opacity: 0.17 })) })

const scab = (from: number, c: Pt, rx: number, ry: number): Wound => ({ at: from, layers: [{ d: blob(c, rx, ry, from * 140, 0.6), fill: '#5E241A' }, { d: blob([c[0] - 0.3, c[1] - 0.3], rx * 0.6, ry * 0.5, from * 150, 0.6), fill: '#34120C' }] })

const TAWNY = '#6A563C'
export const HEAD_WOUNDS = [
  rake(hitOf(0), [[[304, 126], [312, 121]], [[306, 131], [314, 126.4]]], 0.9), rake(hitOf(0.5), [[[295, 128], [302, 131.4]]], 0.8), rake(0.25, [[[270, 103], [276.4, 109]], [[273.4, 101], [280, 106.6]]], 0.7),
  rake(hitOf(3), [[[276.6, 122.6], [278.6, 128.4]]], 0.8), bruise(hitOf(6), [274, 104], 8, 8), bruise(hitOf(6.5), [299, 104], 5, 4),
  bite(hitOf(9), [[308, 132], [313, 130], [309, 137], [314, 135]]), scab(hitOf(9.5), [273, 103], 1.4, 1),
]
export const TORSO_WOUNDS = [
  bite(hitOf(1), [[337, 151], [345, 148], [339, 158], [347, 155]]), rake(hitOf(1.5), [[[352, 166], [347, 178]], [[357, 169], [352, 181]]]),
  rake(hitOf(4), [[[300, 169], [311, 179]], [[303, 163], [314, 172]], [[306, 157], [316, 165]]], 1.1), scab(hitOf(4.5), [372, 209], 3, 3.4),
  rake(0.5, [[[345, 184], [337, 199]], [[351, 186], [343, 202]], [[357, 190], [350, 204]]], 1.3), bald(hitOf(7), [367, 181], 5.6, 7, -16, TAWNY), mud(hitOf(7.5), [308, 238], 6, 6),
  rake(hitOf(10), [[[337, 205], [331, 219]], [[345, 207], [338, 222]], [[353, 206], [346, 220]]]), rake(hitOf(10.5), [[[317, 191], [325, 181]], [[321, 196], [329, 186]]], 0.9),
]
export const THIGH_WOUNDS = [
  rake(0.25, [[[341, 231], [350, 243]], [[345, 227], [355, 239]], [[350, 224], [359, 235]]], 1.1), rake(hitOf(2), [[[331, 240], [338, 245]], [[330, 246], [336, 250]]], 0.8),
  bald(0.5, [367, 230], 5, 5.4, 10, TAWNY), bite(hitOf(5.5), [[356, 246], [362, 242], [359, 252]]), mud(hitOf(8), [339, 255], 9, 6), rake(hitOf(10), [[[346, 220], [353, 226]], [[343, 225], [350, 230]]], 0.9),
]
export const ARM_WOUNDS = [
  bite(hitOf(2.5), [[300, 213], [305, 215]]), rake(hitOf(5), [[[311, 199], [304, 206]], [[313, 204], [306, 211]]], 0.9), bruise(hitOf(7.5), [306, 207], 4, 4), scab(hitOf(9.5), [313, 196], 2.2, 1.2),
]

export const Scars = ({ list, lost }: { list: Wound[]; lost: number }) => (
  <>{list.filter((w) => lost >= w.at).map((w, i) => <g key={i}>{w.layers.map((layer, k) => <path key={k} {...layer} />)}</g>)}</>
)
