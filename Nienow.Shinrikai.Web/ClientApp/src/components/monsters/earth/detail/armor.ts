import type { Pt, Stroke } from '../../../scenes/cavern/brush'
import { noise } from '../../../battle/art'
import type { Detail } from '.'
import { bow, chip, crack, dim, fill, lichen, mix, moss, moved, nicks, piece, pits, ribbon, rough, shed, soil, strata, swell } from './growth'
import { PLATES } from './plates'

const [UP, DOWN, RIGHT] = [-Math.PI / 2, Math.PI / 2, 0]

/** Degraus de crescimento de uma lâmina: a pedra engrossou em saltos, da raiz (from) à ponta (to), cada um com a beira gasta. */
const growth = (from: Pt, to: Pt, wide: number, count: number): Stroke => (pen) => {
  const turn = Math.atan2(to[1] - from[1], to[0] - from[0])
  const rings = Array.from({ length: count }, (_, i) => {
    const [x, y] = mix(from, to, (i + 0.1 + 0.9 * noise(from[0] + i)) / count)
    const half = wide * (1 - (0.55 * i) / count) * (0.6 + 0.4 * noise(from[1] + i))
    const [dx, dy] = [Math.cos(turn), Math.sin(turn)]
    return ribbon(rough(bow([x - dy * half, y + dx * half], [x + dx * half * 0.7, y + dy * half * 0.7], [x + dy * half, y - dx * half], 5), 0.6, 2), swell(1.3))
  })
  fill(pen, '#e6dfbe48', ...rings.map((ring) => moved(ring, -Math.cos(turn) * 0.9, 0.5)))
  fill(pen, '#262c2580', ...rings)
}
/** Tendão à mostra: fios pálidos lado a lado, no rumo do músculo, que somem dentro dele nas pontas. */
const tendon = (points: Pt[], width: number) => dim(0.72, (pen) => {
  const line = rough(points, 0.6, 3)
  const last = line.length - 1
  const strands = (thick: number, drop: number) => Array.from({ length: 7 }, (_, i) => {
    const [from, to] = [Math.floor(noise(points[0][0] + i) * last * 0.25), Math.ceil(last * (1 - 0.25 * noise(points[0][1] + i)))]
    const [[ax, ay], [bx, by]] = [line[0], line[last]]
    const long = Math.hypot(bx - ax, by - ay)
    return ribbon(line.slice(from, to + 1).map(([x, y], k): Pt => {
      const side = ((i - 3) / 3) * width * (0.75 + 0.3 * (2 * ((k + from) / last) - 1) ** 2)
      return [x - ((by - ay) / long) * side, y + ((bx - ax) / long) * side + drop]
    }), swell(width * thick * (0.6 + 0.7 * noise(i + points[0][1]))), 0.4)
  })
  fill(pen, '#1a050990', ...strands(0.42, width * 0.14))
  fill(pen, '#8f564c', ...strands(0.3, 0))
  fill(pen, '#cf9f8a', ...strands(0.13, -width * 0.05).filter((_, i) => i % 3 !== 1))
})
/** Sangue que escorreu e parou na beira de baixo: por onde passa, comprimento e espessura. Desce fino pela carne e engorda na gota. */
const drips = (...hangs: [x: number, y: number, long: number, width: number][]): Stroke => (pen) => {
  for (const [x, y, long, w] of hangs) {
    const run = (k: number): Pt[] => {
      const left: [across: number, down: number][] = [[0.06, -1.1], [0.16, -0.75], [0.13, -0.4], [0.22, -0.05], [0.18, 0.2], [0.42, 0.4], [0.5, 0.5], [0.34, 0.6]]
      const side = (s: 1 | -1) => left.map(([across, down]): Pt => [x + s * w * k * across + w * (noise(x + Math.floor(down * 4)) - 0.5) * (down < 0.3 ? 1 : 0), y + long * down])
      return [...side(-1), [x, y + long * 0.6 + w * 0.2 * k], ...side(1).reverse()]
    }
    fill(pen, '#24030a', run(1.25))
    fill(pen, '#7a121c', run(0.8))
    fill(pen, '#eeb0a0c0', [[x + w * 0.14, y + long * 0.34], [x + w * 0.32, y + long * 0.42], [x + w * 0.14, y + long * 0.5]])
  }
}
/** Borda do couro que ficou levantada de onde a placa foi arrancada: aba rasgada para dentro (lado de to), com a sombra embaixo. */
const flap = (points: Pt[], to: Pt): Stroke => (pen) => {
  const line = rough(points, 1.2, 2.4)
  const torn = (k: number) => [...line, ...line.map(([x, y], i): Pt => {
    const far = k * Math.sin((Math.PI * (i + 0.6)) / line.length) ** 0.5 * (0.3 + 0.9 * noise(x + i * 3))
    return [x + to[0] * far, y + to[1] * far]
  }).reverse()]
  fill(pen, '#14040690', moved(torn(1.45), 0.4, 0.8))
  fill(pen, '#3f3125', torn(1))
  fill(pen, '#6f5a43', torn(0.6))
  fill(pen, '#a08a68a0', ribbon(line, swell(0.9)))
}
/** Sangue empoçado num canto fundo, sem contorno, com o brilho molhado em cima. */
const clot = (at: Pt, size: number): Stroke => (pen) => {
  const pool = (k: number) => Array.from({ length: 16 }, (_, i): Pt => [at[0] + Math.cos(i * 0.393) * size * k * (0.6 + 0.8 * noise(at[0] + i)), at[1] + Math.sin(i * 0.393) * size * k * 0.55 * (0.6 + 0.8 * noise(at[1] + i))])
  fill(pen, '#1e030766', pool(1.25))
  fill(pen, '#1e0307b0', pool(0.9))
  fill(pen, '#520c15a0', moved(pool(0.5), size * 0.1, size * 0.08))
  fill(pen, '#e9a59690', ribbon(moved(pool(0.7).slice(9, 13), 0, size * 0.1), swell(size * 0.11)))
}
/** Fendas entre os feixes do músculo, abertas no puxão. */
const frayed = (from: Pt, to: Pt, count: number, gap: number): Stroke => (pen) => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const threads = (shift: number) => Array.from({ length: count }, (_, i) => {
    const [side, end] = [(i - (count - 1) / 2) * gap, 0.55 + 0.45 * noise(from[0] + i)]
    const root: Pt = [from[0] - ((to[1] - from[1]) / long) * side, from[1] + ((to[0] - from[0]) / long) * side]
    const tip = mix(root, [root[0] + to[0] - from[0], root[1] + to[1] - from[1]], end)
    return ribbon(moved(bow(root, mix(root, tip, 0.5), [tip[0] + 5 * noise(i) - 2.5, tip[1] + 3 * noise(i + 5)], 6), shift, shift), swell(gap * 0.42))
  })
  fill(pen, '#a5463fb0', ...threads(0.7))
  fill(pen, '#1e0307d0', ...threads(0))
}

/** As placas miúdas: base da asa, garupa, pescoço, cauda e as lâminas da crista. */
const SMALL: Record<string, Detail> = {
  // Atrás da asa e na garupa
  'plate:58': piece([
    crack(2.2, [[474, 207], [462, 218], [465, 229], [454, 239]], 2),
    strata([[439, 243], [466, 239], [463, 252], [441, 251]], 4),
    lichen([447, 227], 10, 6),
  ]),
  'plate:59': piece([strata([[463, 255], [479, 245], [483, 252], [468, 264]], 4, 0.8), nicks([[461, 254], [472, 246]], 3), lichen([478, 244], 5, 3)]),
  'plate:55': piece([
    crack(2.3, [[426, 335], [416, 351], [421, 363], [410, 374], [412, 384]], 2),
    strata([[381, 385], [397, 378], [410, 394], [400, 398]], 4, 0.8),
    lichen([403, 360], 9, 7, '#7f8561'),
    pits([428, 359], 7, 7, 9),
  ]),
  'plate:52': piece([crack(2, [[398, 362], [384, 368], [380, 380], [371, 388]], 1), pits([385, 372], 7, 5, 8)]),
  'plate:51': piece([
    crack(2.6, [[411, 330], [396, 334], [386, 329], [374, 336], [362, 333]], 3),
    strata([[336, 313], [354, 339], [362, 336], [347, 311]], 5, 0.9),
    shed([[368, 313], [385, 314], [391, 323], [380, 328], [368, 324]]),
    lichen([376, 347], 10, 5),
    pits([396, 324], 6, 5, 9),
  ], [moss([[344, 310], [354, 309], [366, 309]], 4.5)]),
  'plate:46': piece([
    crack(2.2, [[319, 310], [314, 321], [321, 330], [315, 343]], 2),
    strata([[325, 316], [337, 338], [345, 336], [333, 315]], 5, 0.9),
    lichen([300, 323], 8, 5),
  ]),
  'plate:41': piece([
    strata([[238, 349], [265, 354], [262, 360], [246, 358]], 4),
    crack(2.2, [[300, 345], [286, 341], [276, 345], [265, 340]], 2),
    lichen([255, 339], 11, 5),
    nicks([[244, 339], [262, 332], [282, 326]], 2.6),
  ], [moss([[262, 331], [272, 328], [283, 326]], 4)]),
  'plate:34': piece([crack(2, [[236, 344], [230, 354], [236, 363], [230, 372]], 1), strata([[214, 366], [226, 372], [222, 378], [212, 371]], 4, 0.8)]),
  'plate:35': piece([crack(2.1, [[242, 363], [230, 373], [232, 384], [221, 394]], 2), strata([[205, 392], [225, 394], [222, 404], [204, 401]], 4), nicks([[206, 392], [216, 382], [228, 374]], 2.6), pits([226, 388], 6, 6, 8)]),
  // Pescoço
  'plate:84': piece([
    crack(2.2, [[882, 196], [869, 191], [861, 196], [851, 190], [843, 194]], 2),
    nicks([[830, 181], [846, 184], [864, 189]], 3),
    strata([[842, 203], [876, 202], [870, 211], [845, 212]], 4),
    lichen([847, 180], 10, 3),
  ]),
  'plate:87': piece([
    crack(2.3, [[886, 166], [881, 180], [889, 189], [885, 200], [891, 210]], 2),
    shed([[868, 168], [878, 167], [884, 175], [881, 185], [872, 180]]),
    lichen([900, 194], 6, 7),
    pits([872, 190], 4, 7, 8),
  ], [moss([[860, 163], [867, 162], [874, 164]], 4)]),
  'plate:88': piece([
    strata([[846, 230], [888, 243], [885, 259], [852, 252]], 7),
    nicks([[841, 220], [866, 229], [892, 241]], 3.4),
    crack(2.2, [[861, 207], [857, 217], [864, 224], [859, 234], [864, 246]], 2),
    chip([887, 262], 6, -2.3),
    lichen([852, 218], 8, 3),
  ]),
  'plate:91': piece([crack(2.2, [[903, 212], [894, 222], [900, 233], [893, 243], [896, 257]], 2), nicks([[876, 213], [890, 222], [905, 235]], 2.8), strata([[880, 226], [903, 240], [900, 252], [893, 250]], 4, 0.8)]),
  'plate:81': piece([crack(2, [[852, 160], [840, 162], [833, 157], [824, 161]], 1), strata([[822, 168], [844, 168], [842, 176], [825, 177]], 4, 0.9)]),
  'plate:82': piece([crack(1.9, [[838, 199], [831, 205], [834, 213]], 1), strata([[766, 206], [784, 204], [786, 214], [770, 216]], 4, 0.7)]),
  'plate:86': piece([growth([902, 184], [921, 196], 5, 3)]),
  'plate:90': piece([growth([910, 204], [929, 226], 4, 4)]),
  'plate:93': piece([strata([[893, 214], [908, 230], [904, 240], [894, 228]], 4, 0.7)]),
  // Cauda, da garupa à maça: cada escudo cobre o seguinte, e a terra para nas juntas. Na sombra, tudo com menos força
  'plate:28': piece([dim(0.7, crack(2.2, [[215, 402], [204, 408], [207, 418], [197, 426]], 2), strata([[184, 409], [204, 411], [198, 422], [184, 420]], 4, 0.8)), chip([188, 407], 5, 0.7)]),
  'plate:23': piece([dim(0.7, strata([[163, 441], [186, 446], [180, 452], [162, 449]], 4), nicks([[163, 442], [172, 433], [182, 425]], 2.8)), pits([194, 436], 6, 6, 9)]),
  'plate:29': piece([
    dim(0.75, crack(2.4, [[221, 436], [209, 441], [204, 452], [193, 456]], 2), nicks([[188, 461], [196, 446], [206, 432], [219, 420]], 3)),
    dim(0.6, shed([[200, 458], [210, 453], [217, 459], [209, 467], [199, 466]], '#a9ab8c30')),
  ]),
  'plate:24': piece([dim(0.6, strata([[172, 482], [204, 483], [200, 490], [186, 488]], 4)), nicks([[171, 482], [178, 468], [186, 455]], 2.6)]),
  'plate:20': piece([
    dim(0.7, crack(2.3, [[161, 505], [172, 501], [179, 506], [189, 499]], 2), nicks([[163, 512], [167, 499], [178, 491], [192, 488]], 2.8)),
    pits([174, 511], 6, 3, 8),
  ], [moss([[176, 490], [184, 488], [193, 487]], 3.5)]),
  'plate:16': piece([soil([[165, 518], [177, 519], [190, 519]], [0, 5]), dim(0.6, crack(2.3, [[202, 528], [188, 530], [181, 537], [171, 534]], 1), strata([[161, 537], [180, 541], [178, 546], [159, 545]], 3)), chip([161, 531], 5, RIGHT)]),
  'plate:19': piece([dim(0.6, nicks([[145, 484], [153, 470], [166, 455]], 2.8), strata([[146, 480], [168, 479], [168, 486], [144, 485]], 3))]),
  'plate:25': piece([dim(0.55, strata([[203, 515], [228, 515], [226, 523], [202, 522]], 3))]),
  'plate:30': piece([dim(0.6, crack(2.1, [[232, 484], [222, 488], [219, 497], [212, 500]], 1), nicks([[211, 501], [215, 487], [220, 474]], 2.6)), pits([223, 478], 4, 5, 7)]),
  'plate:21': piece([dim(0.55, strata([[200, 530], [198, 554], [208, 552], [210, 530]], 5), chip([223, 547], 4, -2.4))]),
  'plate:15': piece([dim(0.55, strata([[139, 493], [166, 493], [160, 503], [138, 499]], 4)), pits([157, 490], 6, 2, 6)]),
  'plate:14': piece([dim(0.7, growth([158, 454], [137, 472], 5, 3), nicks([[137, 470], [147, 460], [159, 452]], 2.4))]),
  'plate:10': piece([dim(0.6, nicks([[119, 490], [127, 481], [141, 472]], 2.4))]),
  'plate:6': piece([dim(0.6, crack(2, [[138, 508], [128, 510], [122, 517], [113, 516]], 1), nicks([[105, 518], [115, 508], [130, 499]], 2.6))]),
  'plate:2': piece([dim(0.7, growth([116, 503], [94, 517], 5, 3)), pits([104, 514], 6, 4, 6)]),
  'plate:11': piece([dim(0.55, strata([[130, 523], [152, 526], [148, 532], [128, 528]], 3), nicks([[129, 526], [136, 511], [142, 505]], 2.4))]),
  'plate:7': piece([dim(0.55, crack(2.1, [[156, 540], [145, 542], [139, 549], [129, 547]], 2)), pits([138, 538], 5, 4, 7)]),
  'plate:3': piece([soil([[110, 531], [118, 530], [127, 531]], [0, 4]), dim(0.6, nicks([[101, 553], [105, 541], [110, 531]], 2.4), chip([118, 556], 4, UP))]),
  'plate:12': piece([dim(0.6, strata([[151, 552], [186, 549], [172, 559], [149, 561]], 5))]),
  // Lâminas da crista
  'plate:98': piece([growth([281, 322], [254, 326], 5, 4), chip([266, 320], 4, DOWN), nicks([[256, 326], [268, 326], [280, 323]], 2)], [moss([[270, 330], [277, 328], [284, 325]], 3)]),
  'plate:99': piece([growth([325, 308], [288, 303], 6, 4), crack(1.8, [[309, 302], [306, 308], [310, 314]], 1), nicks([[290, 303], [303, 309], [320, 311]], 2.4)]),
  'plate:100': piece([growth([362, 303], [327, 291], 7, 4), chip([345, 294], 5, DOWN), nicks([[329, 293], [338, 303], [352, 306]], 2.4)], [moss([[344, 309], [353, 309], [362, 309]], 3.5)]),
  'plate:103': piece([growth([466, 205], [443, 218], 5, 4), pits([452, 213], 5, 3, 5)]),
  'plate:104': piece([growth([506, 171], [480, 179], 5, 4), nicks([[479, 180], [492, 177], [506, 173]], 2)]),
  'plate:105': piece([crack(1.9, [[532, 147], [529, 154], [534, 161]], 1), growth([548, 151], [521, 152], 6, 3), strata([[524, 154], [541, 160], [536, 165], [525, 162]], 4)]),
  'plate:106': piece([growth([592, 142], [562, 139], 6, 4), nicks([[564, 141], [577, 143], [590, 143]], 2.2), chip([574, 137], 4, DOWN)], [moss([[578, 145], [586, 145], [595, 145]], 3)]),
  'plate:107': piece([
    crack(2.1, [[624, 133], [620, 141], [627, 148]], 1),
    growth([640, 141], [602, 133], 7, 4),
    strata([[602, 137], [614, 144], [610, 147], [603, 145]], 3),
    lichen([644, 145], 7, 4),
    pits([652, 153], 5, 4, 7),
  ]),
  'plate:108': piece([growth([671, 135], [648, 129], 6, 3), strata([[648, 132], [660, 140], [657, 145], [650, 140]], 4), chip([658, 129], 4, DOWN)]),
  'plate:109': piece([crack(2, [[718, 127], [715, 134], [720, 141]], 1), growth([738, 137], [701, 126], 6, 4), nicks([[701, 127], [712, 134], [730, 137]], 2.4)]),
  'plate:110': piece([growth([772, 146], [750, 127], 8, 5), nicks([[751, 128], [762, 139], [772, 149]], 2.6), chip([760, 129], 5, DOWN), strata([[749, 131], [768, 149], [764, 151], [750, 138]], 4, 0.8)]),
  'plate:111': piece([growth([846, 155], [815, 139], 6, 4), nicks([[814, 145], [828, 149], [842, 154]], 2.2)]),
  'plate:112': piece([crack(1.9, [[859, 149], [852, 153], [855, 160]], 1), growth([867, 160], [844, 142], 6, 4), nicks([[845, 143], [853, 153], [860, 161]], 2.4)], [moss([[861, 163], [867, 163], [873, 163]], 3)]),
  'plate:113': piece([growth([895, 176], [877, 155], 6, 4), chip([887, 160], 4, 2.4), nicks([[876, 156], [884, 167], [894, 177]], 2.2)]),
}

/** O que cada placa deixa à mostra ao cair: tendões, couro levantado e sangue parado na beira. */
const WOUNDS: Record<string, Detail> = {
  'bare:plate:128': piece([tendon([[518, 290], [529, 318], [536, 346], [539, 368]], 8), flap([[452, 354], [470, 325], [488, 303]], [6, 4]), clot([497, 364], 11)], [drips([474, 368, 12, 3], [507, 379, 17, 3.8], [528, 379, 10, 2.6])]),
  'bare:plate:127': piece([frayed([590, 340], [612, 376], 5, 4), flap([[591, 317], [606, 316], [622, 329]], [-2, 6]), clot([592, 392], 8)], [drips([596, 400, 11, 2.6])]),
  'bare:plate:124': piece([frayed([546, 378], [556, 430], 4, 5), flap([[504, 392], [517, 383], [533, 373]], [3, 5]), clot([534, 455], 10)], [drips([529, 464, 15, 3])]),
  'bare:plate:122': piece([frayed([597, 420], [588, 462], 4, 4), flap([[588, 411], [600, 407], [612, 413]], [0, 6])], [drips([574, 487, 8, 2.2])]),
  'bare:plate:118': piece([flap([[538, 484], [553, 469], [563, 463]], [3, 5]), frayed([552, 480], [546, 524], 3, 5)]),
  'bare:plate:119': piece([frayed([478, 432], [474, 490], 5, 5), flap([[451, 441], [470, 426], [488, 411]], [3, 7])], [drips([490, 504, 13, 2.8])]),
  'bare:plate:129': piece([
    tendon([[300, 356], [311, 384], [317, 408], [318, 426]], 8),
    flap([[258, 384], [274, 363], [297, 350]], [6, 5]),
    clot([344, 420], 10),
  ], [drips([285, 424, 9, 2.4], [346, 430, 16, 3.4])]),
  'bare:plate:121': piece([frayed([318, 446], [312, 500], 4, 6), flap([[282, 463], [294, 447], [311, 435]], [5, 6]), clot([330, 502], 7)]),
  'bare:plate:116': piece([flap([[284, 521], [303, 520], [323, 520]], [0, 6])], [drips([310, 556, 9, 2.4])]),
  'bare:plate:117': piece([flap([[341, 501], [353, 490], [367, 491]], [1, 5]), frayed([354, 502], [350, 530], 3, 4)]),
  'bare:plate:120': piece([flap([[240, 479], [251, 465], [267, 472]], [2, 6]), frayed([256, 484], [256, 522], 4, 4)], [drips([252, 537, 13, 2.8])]),
  'bare:plate:63': piece([frayed([506, 256], [566, 246], 5, 5), flap([[496, 237], [513, 223], [531, 219]], [2, 7]), clot([556, 276], 8)], [drips([545, 288, 11, 2.8])]),
  'bare:plate:67': piece([frayed([560, 210], [604, 200], 5, 4), flap([[547, 200], [566, 187], [591, 183]], [2, 7]), clot([586, 250], 7)]),
  'bare:plate:70': piece([flap([[610, 175], [640, 171], [669, 166]], [0, 6]), clot([668, 206], 7)]),
  'bare:plate:71': piece([frayed([644, 252], [700, 244], 4, 6), flap([[633, 239], [646, 223], [665, 218]], [4, 6])], [drips([689, 288, 14, 3])]),
  'bare:plate:75': piece([flap([[669, 197], [688, 184], [711, 179]], [2, 6]), frayed([682, 208], [722, 204], 4, 4)]),
  'bare:plate:78': piece([tendon([[718, 250], [752, 244], [792, 248]], 7), flap([[721, 231], [740, 216], [759, 207]], [3, 7]), clot([738, 264], 7)], [drips([770, 272, 11, 2.6])]),
  'bare:plate:62': piece([flap([[499, 209], [518, 193], [537, 184]], [3, 5]), clot([514, 219], 6)]),
  'bare:plate:84': piece([flap([[827, 184], [846, 178], [863, 183]], [0, 6]), frayed([832, 196], [866, 202], 3, 3.5)]),
  'bare:plate:88': piece([flap([[841, 222], [858, 213], [875, 215]], [1, 6]), frayed([850, 226], [872, 250], 3, 4)]),
  'bare:plate:23': piece([flap([[185, 441], [200, 426], [213, 415]], [3, 3])]),
  'bare:plate:29': piece([flap([[195, 453], [208, 434], [225, 417]], [6, 3]), frayed([204, 452], [236, 450], 4, 3.5)], [drips([206, 469, 9, 2.4])]),
  'bare:plate:24': piece([flap([[175, 479], [184, 466], [197, 464]], [3, 4])]),
  'bare:plate:16': piece([flap([[163, 517], [172, 506], [187, 503]], [2, 5])], [drips([176, 545, 9, 2.4])]),
  'bare:plate:106': piece([clot([628, 184], 5)]),
  'bare:plate:108': piece([flap([[706, 164], [720, 161], [732, 164]], [0, 4])]),
  'bare:plate:109': piece([flap([[748, 163], [760, 161], [770, 164]], [0, 4])]),
}

/** As placas da couraça; só ficam sem detalhe as que as vizinhas cobrem quase inteiras. */
export const ARMOR: Record<string, Detail> = { ...PLATES, ...SMALL, ...WOUNDS }
