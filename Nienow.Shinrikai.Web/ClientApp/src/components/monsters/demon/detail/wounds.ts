import type { Pt } from '../../../battle/art'
import type { Part } from '../rig'
import type { Side } from '../skeleton'
import { shape, spindle, stroke } from './pen'

/*
 * Feridas, na ordem em que se abrem: uma por ponto de vida perdido, cada uma num lugar e de um jeito. Todas ficam sobre
 * placas do desenho e fecham na ordem contrária quando ele se cura.
 */
/**
 * Pintura de uma ferida na pele, do fundo para a frente: o buraco preto, a rocha crua, a lava empoçada, o miolo dela e o fio de
 * luz na borda.
 */
type Paint = { lip: string; raw: string; core: string; heart: string; glint: string }
/** O que se solta: a forma do pedaço em volta do meio dele, de onde ele cai e em que x para, longe dos pés. */
type Rock = { shard: Pt[]; from: Pt; rest: number }
/** Pedaço de chifre: o brilho do dorso, a base partida, ainda quente, e os anéis. */
type Horn = { shine: Pt[]; stub: Pt[]; rings: Pt[][] }
type Cut = { kind: 'cut'; part: Part; at: Pt; drip?: Pt } & Paint & Rock
/** Furo na membrana: o fundo aparece por ele. Cada contorno traz os pontos de quina marcados com 1. */
type Edge = [x: number, y: number, corner?: 1][]
type Hole = { kind: 'hole'; side: Side; at: Pt; edges: Edge[]; flap?: Edge; ember: string }
/** A ponta do chifre da frente, partida em at; toward é para onde ela apontava. */
type Snap = { kind: 'snap'; at: Pt; toward: Pt } & Paint & Rock & Horn
type Wound = Cut | Hole | Snap

const round = (points: Pt[]) => points.map((_, i) => i)
const grown = (points: Pt[], [cx, cy]: Pt, k: number) => points.map(([x, y]): Pt => [cx + (x - cx) * k, cy + (y - cy) * k])
const middle = (points: Pt[]): Pt => [points.reduce((s, p) => s + p[0], 0) / points.length, points.reduce((s, p) => s + p[1], 0) / points.length]
const slid = (points: Pt[], [dx, dy]: Pt) => points.map(([x, y]): Pt => [x + dx, y + dy])

const outward = ([x, y]: Pt, [cx, cy]: Pt, by: number): Pt => {
  const far = Math.hypot(x - cx, y - cy) || 1
  return [x + ((x - cx) / far) * by, y + ((y - cy) / far) * by]
}

/**
 * Placa quebrada: rim é a borda do buraco, em sentido horário. A parede de cima fica na sombra, a de baixo pega luz, a lava
 * empoça no fundo e cracks são as rachaduras que correm pela placa.
 */
function crater(part: Part, rest: number, rim: Pt[], cracks: Pt[][], drip?: Pt): Cut {
  // Metade dos pontos é quina: a rocha quebra em pontas, mas entre elas se esfarela.
  const broken = rim.flatMap((_, i) => (i % 2 ? [] : [i]))
  const at = middle(rim)
  const low = Math.max(...rim.map((p) => p[1]))
  const pool = (k: number) => grown(rim, at, k).map(([x, y]): Pt => [x + 0.8, low - 0.6 - (low - y) * 0.62])
  const lit = rim.filter(([x, y]) => (x - at[0]) * 0.5 + (y - at[1]) * 0.86 > 0)
  return {
    kind: 'cut', part, at, drip, rest, from: at,
    lip: shape(rim, broken) + cracks.map((c) => stroke(c, 2.8)).join(''),
    raw: shape(slid(grown(rim, at, 0.86), [0.7, 1.1]), broken),
    core: shape(pool(0.76), broken) + cracks.map((c) => stroke(c, 1.3)).join(''),
    heart: shape(slid(pool(0.4), [0.6, -1.6])),
    glint: stroke(slid(lit, [0.5, 0.7]), 1.1),
    shard: slid(grown(rim, at, 0.95), [-at[0], -at[1]]),
  }
}
/** Talho: a primeira linha é a mais funda, a única que pega luz na borda; wide é a abertura no meio dela. */
function slash(part: Part, rest: number, lines: Pt[][], wide: number, drip?: Pt): Cut {
  const at = middle(lines.flat())
  const all = (w: number) => lines.map((l, i) => stroke(l, i ? w * 0.8 : w)).join('')
  return {
    kind: 'cut', part, at, drip, rest, from: at,
    lip: all(wide + 2.6),
    raw: all(wide + 0.6),
    core: all(wide * 0.6),
    heart: all(wide * 0.24),
    glint: stroke(slid(lines[0].slice(1, -1), [-wide * 0.5 - 1.1, -wide * 0.3 - 0.7]), 0.9),
    shard: [[-6, -3], [1, -5], [7, -1], [3, 4], [-4, 4]],
  }
}
/** Chifre partido: a face do corte, em cunha, com lascas do lado de fora e o miolo quente que o chifre escondia. */
function snap(at: Pt, toward: Pt, rest: number, tip: Pt[], from: Pt, { shine, stub, rings }: Horn): Snap {
  const near = (points: Pt[]) => slid(points, [-from[0], -from[1]])
  // along corre pela face do corte, da esquerda para a direita; up, para onde ficava a ponta.
  const on = (points: Pt[]) => points.map(([along, up]): Pt => [at[0] - toward[1] * along + toward[0] * up, at[1] + toward[0] * along + toward[1] * up])
  const face: Pt[] = [[-6.8, -0.4], [-5.4, 2.6], [-2.7, 2.2], [-1.3, 5.6], [0.4, 2.8], [2.5, 3.3], [3.9, 6.6], [5, 2.2], [6.8, 0.2], [3.9, -2.6], [0, -3.3], [-3.9, -2.6]]
  const inner: Pt[] = [[-5, 0], [-2.4, 1.3], [1.1, 1.6], [4.3, 0.9], [3.1, -1.2], [0, -2], [-3.1, -1.4]]
  return {
    kind: 'snap', at, toward, rest, from,
    lip: shape(on(face), round(face)),
    raw: shape(on(inner)),
    core: shape(on(grown(inner, [0, -0.2], 0.66))),
    heart: shape(on(grown(inner, [0, -0.2], 0.3))),
    glint: stroke(on([[-6, -1.6], [-3.4, -3.4], [0.3, -4], [4.2, -3.3]]), 1),
    shard: near(tip), shine: near(shine), stub: near(stub), rings: rings.map(near),
  }
}

export const WOUNDS: Wound[] = [
  // O ombro direito aparou o primeiro golpe: a lâmina de cima perdeu um pedaço.
  crater('padR', 598, [[340, 218], [346, 211], [354, 207.5], [362, 210], [372, 215], [368, 222], [360, 226], [352, 223.5], [345, 228]], [[[372, 215], [380, 214], [386, 217], [394, 215.5]], [[345, 228], [338, 234], [336, 242]], [[360, 226], [363, 233], [369, 236]]]),
  // Três garras na coxa esquerda, de cima para baixo.
  slash('trunk', 84, [[[195, 383], [202.5, 399], [205.5, 417], [201, 434]], [[185, 390], [191.5, 404], [194.5, 420], [191.5, 434]], [[206, 380], [212.5, 394], [213.5, 410], [209, 421]]], 4.6),
  // Furo com a aba de couro ainda pendurada.
  {
    kind: 'hole', side: 'R', at: [524, 176],
    edges: [[[511, 149, 1], [520, 155], [528, 165], [531, 171, 1], [534, 176], [537, 184], [539, 194, 1], [532, 193], [527, 190, 1], [525, 199, 1], [518, 191], [513, 179], [511, 165]]],
    flap: [[528, 164, 1], [524, 172], [520, 184, 1], [526, 180], [533, 175, 1]],
    ember: stroke([[511.5, 160], [512, 174], [516, 187], [525, 198]], 2.6) + stroke([[534, 176], [537.5, 185], [539, 193]], 1.8),
  },
  // A segunda placa do peito rachou de lado a lado, e o peito brilha por dentro.
  slash('trunk', 262, [[[256, 261], [266, 254], [272, 260.5], [283, 249], [290, 255], [303, 243]], [[272, 260.5], [269, 269], [275, 278], [271, 287]], [[290, 255], [295, 263], [292.5, 271]], [[283, 249], [280.5, 242], [284, 237]]], 5.4),
  crater('foreR', 632, [[380, 303], [386, 298], [395, 299], [403, 302], [406, 309], [399, 314], [391, 311], [384, 314]], [[[406, 309], [412, 314], [413, 321]], [[384, 314], [380, 320], [381, 326]], [[380, 303], [374, 300]]]),
  // Duas garras que passaram de raspão: talhos finos e compridos, um maior que o outro.
  {
    kind: 'hole', side: 'L', at: [142, 222],
    edges: [
      [[161, 186, 1], [157, 202], [153, 219], [143, 237], [126, 253, 1], [132, 236], [136, 225], [134, 215, 1], [142, 207], [150, 197]],
      [[154, 229, 1], [153, 241], [144, 254, 1], [142, 244], [146, 235]],
    ],
    ember: stroke([[159.5, 192], [155, 209], [151, 223], [141, 239]], 2.4) + stroke([[153.5, 231], [152.5, 241], [146, 251]], 1.4),
  },
  // Uma placa do ventre se foi: por baixo, a lava escorre.
  crater('trunk', 236, [[256, 338], [263, 328], [273, 319], [281, 314], [282, 326], [278, 340], [270, 351], [262, 356], [255, 348]], [[[255, 348], [248, 344], [244, 336]], [[262, 356], [259, 366], [262, 374]], [[281, 314], [284, 304]], [[278, 340], [283, 346]]], [266, 353]),
  snap([391, 92], [-0.55, -0.835], 526, [[350, 41], [366, 50], [383, 65], [392.5, 78], [398, 88], [394.5, 87.5], [393, 93], [389.5, 89.5], [386.5, 95], [383.5, 88], [374, 70], [362, 54]], [374, 68], {
    shine: spindle([[355, 44.5], [367, 54], [378, 66], [386, 78], [391, 87]], 3),
    stub: [[398, 88], [394.5, 87.5], [393, 93], [389.5, 89.5], [386.5, 95], [383.5, 88], [387, 85.5], [393, 84]],
    rings: [[[369, 63], [374, 61.5], [379, 58]], [[375, 73], [381, 71], [387, 67]], [[380, 82], [387, 79.5], [392.5, 76]]],
  }),
  // A coxa direita, aberta fundo.
  slash('trunk', 574, [[[340, 392], [352, 406], [361, 424], [365, 446]], [[353, 387], [366, 401], [374, 417], [377, 434]]], 5.6, [365, 447]),
  // A garganta: o talho corre entre as placas dela.
  slash('head', 322, [[[299, 180], [308, 172], [318, 166], [327, 155]], [[318, 166], [323, 173], [321, 180]]], 4.4, [307, 176]),
  // Queimadura que comeu o couro de baixo para cima.
  {
    kind: 'hole', side: 'R', at: [481, 189],
    edges: [[[478, 163, 1], [482, 172], [487, 184], [490, 197], [487, 207], [481, 211], [476, 207], [473, 196], [474, 182], [476, 171]]],
    ember: stroke([[473.5, 190], [475, 204], [481, 210.5], [487, 206], [489.5, 196]], 2.6),
  },
]
export const STEPS = WOUNDS.length + 1
const plain = (edge: Edge) => edge.map(([x, y]): Pt => [x, y])
const corners = (edge: Edge) => edge.flatMap(([, , corner], i) => (corner ? [i] : []))
const cutOut = (edge: Edge) => (turning(plain(edge)) > 0 ? [...edge].reverse() : edge)
/**
 * Os furos de uma asa, com o número da ferida. skin vaza a pele: o contorno gira ao contrário do dela. char é o couro queimado
 * em volta, vazado também, com a aba que ficou pendurada; ember, a brasa que ainda come um lado da beirada.
 */
export const holesIn = (side: Side) => WOUNDS.flatMap((w, id) => {
  if (w.kind !== 'hole' || w.side !== side) return []
  const char = w.edges.map((edge) => {
    const mid = middle(plain(edge))
    const burnt = cutOut(edge).map(([x, y], i) => outward([x, y], mid, [3.4, 5.6, 2.6, 4.6][i % 4]))
    const inside = cutOut(edge).map(([x, y]) => outward([x, y], mid, -0.7))
    return shape([...burnt].reverse()) + shape(inside, corners(cutOut(edge)))
  })
  const flap = w.flap ? shape(turning(plain(w.flap)) > 0 ? plain(w.flap) : plain(w.flap).reverse(), corners(turning(plain(w.flap)) > 0 ? w.flap : [...w.flap].reverse())) : ''
  /** O couro rasgado perde a tensão: a dobra ou o vaso que passava por ali se desfaz. */
  const crosses = (loop: Pt[]) => w.edges.some((edge) => loop.some((p) => within(p, grown(plain(edge), middle(plain(edge)), 1.15))))
  return [{ id, at: w.at, skin: w.edges.map((edge) => shape(plain(cutOut(edge)), corners(cutOut(edge)))), char: char.join('') + flap, ember: w.ember, crosses }]
})
const within = ([x, y]: Pt, points: Pt[]) => points.reduce((odd, [ax, ay], i) => {
  const [bx, by] = points[(i + 1) % points.length]
  return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd
}, false)
/** Área com sinal: diz para que lado um contorno gira. */
export const turning = (points: Pt[]) => points.reduce((sum, [x, y], i) => {
  const [a, b] = points[(i + 1) % points.length]
  return sum + (x * b - a * y) / 2
}, 0)
