import { noise } from '../../../battle/art'
import type { Pt, Stroke } from '../../../scenes/cavern/brush'
import type { Detail } from '.'
import { along, bow, chip, crack, dim, each, etch, fill, lichen, mix, moss, moved, nicks, paint, piece, pits, ribbon, rough, shed, soil, strata, swell } from './growth'

const DOWN = Math.PI / 2

/** Estrias de crescimento de um chifre, da borda de fora (outer) à de dentro (inner), puxadas para a raiz: umas curtas, outras de lado a lado. */
function striae(outer: Pt[], inner: Pt[], count: number): Stroke {
  const cut = (drop: number, thick: number) => () => Array.from({ length: count }, (_, i) => {
    const t = (0.88 * (i + 0.1 + 0.8 * noise(i + outer[0][0]))) / count
    const [[a], [b]] = [along(outer, t), along(inner, t)]
    const [from, to] = [noise(i * 3) < 0.6 ? 0 : 0.25 * noise(i * 5), noise(i * 7) < 0.3 ? 1 : 0.35 + 0.4 * noise(i * 11)]
    const [mx, my] = mix(a, b, 0.5)
    const [back] = along(outer, Math.max(0, t - 0.06))
    const line = bow(a, [mx + (back[0] - a[0]) * 0.8, my + (back[1] - a[1]) * 0.8], b, 16).slice(Math.floor(from * 16), Math.ceil(to * 16) + 1)
    return ribbon(moved(line, drop * 0.4, drop), swell(thick * (0.6 + 0.9 * noise(i * 13)) * (1 - 0.5 * t)), 0.9)
  })
  return paint(etch('#ddd3b248', cut(0.9, 1)), etch('#1f1c16a0', cut(0, 1.2)))
}
/** Junta entre duas cintas: a de cima faz sombra no couro, que enruga aqui e ali, e a beira dela está mordida. */
const gaiter = (points: Pt[], to: Pt, force = 1): Stroke => dim(force, (pen) => {
  const line = rough(points, 0.8, 2)
  const folds = (drop: number) => line.filter(([x, y]) => noise(x * 3 + y) > 0.76).map(([x, y]) => {
    const [far, lean] = [0.7 + 1.1 * noise(x + y), 3 * noise(x) - 1.5]
    return ribbon(bow([x + drop, y], [x + to[0] * far * 0.5 + lean + drop, y + to[1] * far * 0.5], [x + to[0] * far + lean * 0.4 + drop, y + to[1] * far], 5), swell(0.9 + 0.7 * noise(y)), 1)
  })
  fill(pen, '#14121070', ribbon(moved(line, to[0] * 0.12, to[1] * 0.16), swell(Math.hypot(...to) * 0.55), 1.2))
  fill(pen, '#c9bfa04c', ...folds(0.8))
  fill(pen, '#1a1713b0', ...folds(0))
  nicks(points, 1.8)(pen)
})

const HOOK_OUT: Pt[] = [[231, 140], [239, 112], [254, 88], [276, 70], [300, 58], [326, 53], [352, 53], [378, 61], [402, 78], [424, 101], [437, 126], [442, 143]]
const HOOK_IN: Pt[] = [[291, 152], [295, 132], [305, 118], [318, 105], [334, 96], [352, 92], [372, 92], [390, 97], [406, 106], [420, 118], [433, 132], [442, 143]]
const FAR_OUT: Pt[] = [[438, 184], [443, 158], [457, 137], [475, 119], [494, 105], [515, 96], [537, 90], [558, 91], [576, 96], [590, 104], [599, 112], [603, 117]]
const FAR_IN: Pt[] = [[478, 184], [488, 166], [499, 151], [512, 138], [527, 125], [541, 115], [556, 110], [570, 109], [580, 109], [589, 112], [597, 115], [603, 117]]
const hook = piece([
  striae(HOOK_OUT, HOOK_IN, 27),
  crack(2.2, [[262, 78], [270, 88], [268, 98], [279, 107], [277, 118]], 2),
  crack(1.9, [[322, 50], [327, 61], [322, 70], [329, 80]], 1),
  crack(1.6, [[372, 57], [376, 66], [386, 71], [389, 80]], 1),
  shed([[247, 116], [260, 108], [272, 114], [270, 126], [257, 130], [247, 125]]),
  nicks([[240, 111], [254, 88], [276, 70], [300, 58]], 2.8),
  chip([290, 62], 6, DOWN),
  lichen([285, 78], 9, 6),
  lichen([249, 134], 9, 4),
  pits([300, 88], 14, 9, 13),
  pits([262, 98], 9, 7, 9),
])
const farHook = piece([dim(0.6, striae(FAR_OUT, FAR_IN, 22)), dim(0.7, crack(2, [[466, 125], [473, 134], [470, 143], [480, 152]], 2), crack(1.7, [[528, 90], [531, 99], [526, 106]], 1), lichen([460, 160], 8, 6, '#7f8561'), nicks([[457, 137], [475, 119], [494, 105]], 2.6))])

/** Dedo da asa: o mesmo chifre, fino e comprido, com a ponta lascada. */
const FINGER_OUT: Pt[] = [[213, 162], [204, 181], [199, 204], [196, 226], [196, 250], [200, 274], [209, 298], [224, 325]]
const FINGER_IN: Pt[] = [[222, 184], [224, 200], [217, 216], [215, 236], [215, 256], [217, 278], [219, 298], [224, 325]]
const finger = piece([
  striae(FINGER_OUT, FINGER_IN, 17),
  crack(1.7, [[193, 236], [202, 240], [204, 248], [211, 252]], 1),
  crack(1.5, [[221, 288], [214, 285], [210, 279]], 1),
  shed([[201, 208], [210, 206], [214, 214], [208, 222], [201, 219]]),
  pits([209, 232], 4, 10, 10, 0.9),
])

/** Veias da membrana, do dedo até a ponta de cada trapo; cada uma solta ramos finos. */
const VEINS: [width: number, line: Pt[]][] = [
  [1.5, [[232, 204], [231, 222], [227, 240], [229, 258], [227, 272]]],
  [1.9, [[240, 202], [243, 226], [240, 250], [243, 276], [241, 301]]],
  [1.7, [[247, 200], [250, 224], [249, 250], [253, 272], [249, 293]]],
  [1.4, [[256, 200], [260, 222], [263, 240], [266, 256], [266, 271]]],
  [1.3, [[262, 200], [268, 220], [271, 242], [273, 262], [272, 277]]],
  [1, [[196, 212], [192, 218], [190, 223]]],
  [1, [[196, 232], [194, 242], [190, 251]]],
]
/** Rasgos compridos, no sentido em que a pele esticava. */
const HOLES: [at: Pt, wide: number, high: number][] = [[[235, 241], 2.6, 8], [[257, 248], 2.2, 6.5], [[246, 263], 1.5, 5.5], [[224, 256], 1.4, 4.5], [[268, 236], 1.3, 3.4]]
const membrane: Stroke = (pen) => {
  const twigs = VEINS.flatMap(([width, line], v) => Array.from({ length: Math.round(width * 5) }, (_, i) => {
    const [[x, y]] = along(line, (i + 0.5) / Math.round(width * 5))
    const side = (i + v) % 2 ? 1 : -1
    return ribbon(rough([[x, y], [x + side * (3 + 2 * noise(i + v)), y + 5], [x + side * (4 + 4 * noise(i * 3 + v)), y + 10 + 5 * noise(v * 7 + i)]], 1.6, 3), (t) => width * 0.4 * (1 - t))
  }))
  const trunks = VEINS.map(([width, line]) => ribbon(rough(line, 1.4, 5), (t) => width * (1 - 0.75 * t)))
  fill(pen, '#050203a0', ...trunks.map((trunk) => moved(trunk, 0.7, 0.4)))
  fill(pen, '#4a231d', ...trunks)
  fill(pen, '#4a231da0', ...twigs)
  fill(pen, '#7d4a3c90', ...VEINS.map(([width, line]) => moved(ribbon(rough(line, 1.4, 5), (t) => width * 0.35 * (1 - t)), -0.3, 0)))
  const torn = (k: number) => HOLES.map(([[x, y], wide, high], h) => Array.from({ length: 13 }, (_, i): Pt => {
    const [a, r] = [i * 0.483, 0.55 + 0.7 * noise(h * 13 + i)]
    return [x + Math.cos(a) * (wide * r + k), y + Math.sin(a) * (high * r + k) - Math.cos(a) * h * 0.4]
  }))
  fill(pen, '#5d3228b0', ...torn(0.75))
  fill(pen, '#150707', ...torn(0.4))
  // Furo de verdade: o fundo aparece por ele.
  pen.globalCompositeOperation = 'destination-out'
  fill(pen, '#000', ...torn(0))
  pen.globalCompositeOperation = 'source-atop'
}
/** Fiapos que sobraram na barra rasgada, uns presos dos dois lados de um furo. */
const threads: Stroke = (pen) => {
  const loose: [at: Pt, long: number, lean: number][] = [[[221, 277], 9, -2], [[229, 271], 7, 1], [[236, 270], 6, -1], [[241, 302], 10, 1.5], [[243, 298], 6, 3], [[249, 293], 11, -1], [[254, 280], 6, 2], [[264, 272], 7, -1.5], [[272, 278], 9, 1], [[190, 252], 7, -1], [[198, 286], 6, 1]]
  const hang = (thick: number) => loose.map(([[x, y], long, lean], i) => ribbon(bow([x, y - 3], [x - lean, y + long * 0.5], [x + lean, y + long], 6), (t) => thick * (1 - 0.6 * t) * (0.7 + 0.5 * noise(i))))
  fill(pen, '#0c0405', ...hang(1.5))
  fill(pen, '#33181580', ...hang(0.7))
  fill(pen, '#3a1a17', ribbon([[233, 237], [235, 240], [237.5, 242]], swell(0.8)), ribbon([[255, 247.5], [257, 246], [259, 243]], swell(0.7)))
}

/** Asas atrofiadas: o braço em cintas, o gancho, os dedos e o que sobrou da membrana. */
export const WINGS: Record<string, Detail> = {
  ...each('hook:N', 0, 5, hook),
  ...each('hook:F', 0, 5, farHook),
  ...Object.fromEntries([1, 2, 3].map((k) => [`blade:N:${k}`, finger])),
  'web:N': { on: membrane, over: threads },
  // Do pulso ao ombro
  'ring:N:8': piece([
    gaiter([[232, 138], [249, 134], [268, 141], [289, 149]], [1, 6]),
    dim(0.7, strata([[250, 147], [290, 154], [288, 161], [250, 159]], 5)),
    crack(1.9, [[213, 160], [223, 163], [227, 172], [221, 181]], 1),
    pits([229, 152], 8, 7, 11),
  ]),
  'ring:N:7': piece([
    gaiter([[250, 161], [267, 160], [286, 163], [296, 175]], [0, 6]),
    crack(2.1, [[275, 157], [270, 166], [275, 173], [270, 184]], 1),
    dim(0.75, lichen([255, 171], 9, 5)),
    chip([294, 170], 6, 2.4),
    pits([243, 184], 7, 9, 12),
  ]),
  'ring:N:6': piece([
    gaiter([[262, 187], [280, 184], [299, 182], [312, 195]], [0, 6]),
    shed([[266, 191], [279, 188], [287, 194], [280, 202], [267, 202]]),
    crack(2, [[252, 222], [262, 217], [268, 222], [278, 216]], 1),
    pits([262, 206], 6, 8, 10),
  ]),
  'ring:N:5': piece([
    gaiter([[284, 209], [300, 202], [316, 198], [328, 203]], [1, 6]),
    crack(2.3, [[336, 205], [324, 212], [315, 209], [307, 217], [309, 228]], 2),
    lichen([296, 212], 12, 5),
    dim(0.7, strata([[280, 250], [310, 260], [310, 271], [284, 262]], 4)),
    pits([298, 238], 9, 6, 12),
  ], [moss([[312, 199], [320, 198], [328, 202]], 3.5)]),
  'ring:N:4': piece([
    gaiter([[316, 228], [328, 218], [339, 212], [351, 210]], [2, 6]),
    crack(2.5, [[315, 258], [326, 254], [333, 259], [343, 254], [351, 260]], 2),
    chip([370, 219], 7, 2.6),
    lichen([336, 224], 10, 6),
    pits([336, 246], 12, 5, 13),
  ]),
  // Do meio do braço para o ombro a pedra é mais velha e rachou fundo
  'ring:N:3': piece([
    gaiter([[358, 243], [371, 233], [385, 225], [400, 224]], [2, 7]),
    crack(2.7, [[415, 231], [404, 241], [407, 250], [396, 257], [398, 268], [390, 278]], 3),
    dim(0.75, lichen([375, 246], 10, 6)),
    dim(0.7, strata([[360, 292], [400, 300], [400, 316], [370, 308]], 6)),
    dim(0.55, lichen([377, 276], 9, 6, '#7f8561')),
    pits([384, 286], 13, 8, 14),
  ], [moss([[383, 226], [392, 223], [402, 224]], 4)]),
  'ring:N:2': piece([
    gaiter([[407, 268], [421, 261], [436, 253], [452, 250]], [2, 7]),
    shed([[424, 268], [440, 260], [453, 264], [451, 275], [436, 281], [425, 277]]),
    crack(2.6, [[477, 264], [466, 271], [467, 281], [456, 286], [457, 297]], 2),
    chip([486, 278], 7, 2.6),
    dim(0.7, strata([[408, 322], [446, 332], [446, 347], [410, 334]], 6)),
    dim(0.55, lichen([424, 306], 12, 7, '#7f8561')),
    pits([436, 304], 9, 8, 12),
  ], [moss([[436, 252], [446, 249], [457, 252]], 4)]),
  'ring:N:1': piece([soil([[452, 344], [457, 326], [463, 310]], [4, 1]), crack(2, [[489, 293], [477, 298], [471, 307], [460, 312]], 2), strata([[458, 316], [474, 312], [466, 330], [452, 342]], 5, 0.8), pits([470, 302], 7, 4, 8)]),
  'ring:F:8': piece([dim(0.7, gaiter([[428, 184], [448, 187], [470, 191]], [0, 6]), crack(2, [[452, 184], [449, 196], [455, 205], [450, 214]], 2), strata([[430, 206], [468, 204], [468, 218], [430, 222]], 5))]),
  'ring:F:7': piece([dim(0.65, gaiter([[430, 222], [452, 212], [474, 207]], [1, 6]), crack(2, [[428, 238], [440, 236], [448, 242]], 1), pits([448, 226], 10, 6, 9))]),
  'blade:F:1': piece([dim(0.6, striae([[424, 200], [416, 218], [411, 244]], [[434, 204], [428, 224], [414, 248]], 10))]),
  // Maça da cauda: a ponta clara é onde ela bate
  club: piece([
    crack(2.6, [[24, 520], [37, 522], [44, 518], [55, 524], [66, 522]], 2),
    shed([[36, 514], [48, 513], [58, 517], [51, 525], [39, 522]], '#e6dfbe40'),
    shed([[60, 481], [68, 485], [73, 494], [67, 503], [62, 494]], '#b9b58d28'),
    crack(2.3, [[84, 487], [77, 496], [80, 504], [72, 510]], 2),
    crack(2.3, [[108, 548], [94, 546], [88, 552], [77, 550]], 2),
    dim(0.7, strata([[70, 558], [100, 556], [96, 565], [76, 564]], 4)),
    dim(0.8, lichen([90, 503], 12, 6), lichen([112, 487], 4, 7, '#7f8561')),
    dim(0.8, strata([[50, 534], [76, 534], [74, 543], [56, 543]], 4)),
    pits([62, 528], 10, 5, 14),
    pits([84, 541], 9, 5, 11),
  ], [dim(0.75, moss([[70, 484], [80, 489], [90, 496]], 4))]),
}
