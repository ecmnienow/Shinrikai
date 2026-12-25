import type { Pt } from '../../../battle/art'
import { lerp, mixPt } from '../../body/kin'
import type { Part } from '../rig'
import { CLAWS } from './claws'
import { HORN_L, HORN_R, type Horn } from '../volume'
import { line, loopsOf, shape, stroke, type Detail, type Tone } from './pen'

/*
 * Relevo do corpo: cada escama do desenho ganha a aresta que pega a luz fria, do alto e da esquerda, e o sulco do lado oposto.
 * Os dois nascem do contorno original; as tabelas só dizem de onde a onde, sempre no sentido horário, que é o dos contornos.
 */
/** Trecho de contorno: onde começa, os bicos por onde passa e onde termina. */
type Run = Pt[]
/** Grossura das linhas finas: crescimento, canal e nervura. */
const THIN = 0.55

const layers = new Map<string, Pt[][]>()
function contour(part: Part, layer: string, l: number) {
  const key = `${part}.${layer}`
  if (!layers.has(key)) layers.set(key, loopsOf(part, layer, 1.2))
  return layers.get(key)![l]
}
/** Pontos de um trecho do contorno, com n partes entre um bico e o outro, recuados inset para dentro da escama. */
function along(loop: Pt[], stops: Run, n: number, inset: number): Pt[] {
  const far = ([x, y]: Pt, i: number) => Math.hypot(loop[i][0] - x, loop[i][1] - y)
  const marks = stops.map((p) => loop.reduce((best, _, i) => (far(p, i) < far(p, best) ? i : best), 0))
  const steps = marks.slice(1).flatMap((to, leg) => {
    const count = (to - marks[leg] + loop.length) % loop.length
    return Array.from({ length: n }, (_, k) => marks[leg] + Math.round(((k + 1) * count) / n))
  })
  return [marks[0], ...steps].map((i) => {
    const [[ax, ay], [x, y], [bx, by]] = [-2, 0, 2].map((away) => loop[(i + away + loop.length) % loop.length])
    const k = inset / (Math.hypot(bx - ax, by - ay) || 1)
    return [x - (by - ay) * k, y + (bx - ax) * k]
  })
}
/** Linha que faz quina a cada n pontos: a dos bicos do contorno. */
const bent = (points: Pt[], n: number) => shape(points, points.flatMap((_, i) => (i % n ? [] : [i])))

/** Aresta iluminada: um chanfro que afina nas pontas, rente à borda. */
const lip = (part: Part, loop: Pt[], run: Run, width: number, n = 3, tone: Tone = 'edge'): Detail => ({ part, tone, d: stroke(along(loop, run, n, width / 2 + 0.15), width) })
/** Sulco: a sombra na borda de baixo, que afina em cada bico. */
const furrow = (part: Part, loop: Pt[], run: Run): Detail => ({ part, tone: 'groove', d: run.slice(1).map((to, i) => stroke(along(loop, [run[i], to], 2, 0.6), 1.9)).join('') })
const scar = (part: Part, points: Pt[], n: number): Detail => ({ part, tone: 'groove', line: THIN, d: bent(points, n) })
/** Linha de crescimento: repete uma borda da escama, inset para dentro. */
const growth = (part: Part, loop: Pt[], run: Run, inset: number, n = 2) => scar(part, along(loop, run, n, inset), n)
const scratch = (part: Part, ...points: Pt[]): Detail => ({ part, tone: 'groove', line: THIN, d: line(points) })
const glow = (part: Part, tone: Tone, width: number, ...points: Pt[]): Detail => ({ part, tone, d: stroke(points, width) })

// Plastrão. O par de cima e o segundo são duas placas cada; dali para baixo cada placa é um V inteiro.
type Plate = { l: number; lit: Run[]; dim?: Run; low: Run; keel?: [top: Pt, tip: Pt]; rings: [run: Run, inset: number][] }
const PLATES: Plate[] = [
  // Peitorais
  {
    l: 5,
    lit: [[[225, 238], [242, 217]]],
    low: [[252, 230], [249, 242], [226, 239]],
    rings: [[[[246, 240], [230, 236]], 4]],
  },
  {
    l: 4,
    lit: [[[254, 242], [287, 216]], [[288, 217], [304, 230]]],
    low: [[306, 236], [280, 234], [254, 243]],
    rings: [[[[296, 236], [262, 239]], 4]],
  },
  {
    l: 10,
    lit: [[[226, 254], [233, 241]]],
    low: [[247.5, 256], [247, 274], [228, 256]],
    rings: [[[[243, 270], [230, 258]], 4]],
  },
  {
    l: 8,
    lit: [[[249, 262], [262, 243]], [[262, 243], [296, 242]]],
    low: [[297, 246], [285, 254.6], [251, 274]],
    rings: [[[[286, 254], [257, 269]], 4.4], [[[269, 261], [257, 269]], 8.4]],
  },
  // Ventre: a aresta mais clara é a do braço direito do V, que olha para a luz
  {
    l: 12,
    lit: [[[250, 288], [287, 263]], [[230, 277], [227.5, 264]]],
    dim: [[229, 264], [248, 288]],
    low: [[286, 267], [251, 303], [231, 279]],
    keel: [[249, 292], [251, 303]],
    rings: [[[[272, 285], [251, 303], [236, 285]], 5], [[[266, 290], [254, 300]], 8.4]],
  },
  {
    l: 15,
    lit: [[[253, 308], [281, 287]], [[239, 307], [231.5, 289]]],
    dim: [[233, 289], [251, 308]],
    low: [[279, 294], [255, 328], [240, 309]],
    keel: [[252, 312], [255, 328]],
    rings: [[[[273, 306], [255, 328], [246, 318]], 5.4], [[[251, 323], [241, 311]], 10]],
  },
  {
    l: 16,
    lit: [[[258, 332], [279, 312]], [[242, 326], [239.4, 316]]],
    dim: [[241, 317], [256, 332]],
    low: [[278, 322], [261, 355], [243, 330]],
    keel: [[257, 335], [261, 355]],
    rings: [[[[270, 344], [261, 355], [246, 336]], 5.4], [[[275, 336], [264, 351]], 10.4]],
  },
  {
    l: 17,
    lit: [[[263, 359], [278, 341]], [[248, 356], [244.6, 344]]],
    dim: [[246, 344], [261, 359]],
    low: [[282, 360], [266, 383], [249, 359]],
    keel: [[262, 362], [266, 383]],
    rings: [[[[278, 366], [266, 383], [256, 371]], 5.4], [[[262, 379], [252, 365]], 10.6]],
  },
  {
    l: 18,
    lit: [[[268, 386], [282, 366]], [[253, 385], [250, 373]]],
    dim: [[251, 373], [266, 386]],
    low: [[286, 384], [275, 413], [254, 389]],
    keel: [[267, 389], [274, 412]],
    rings: [[[[281, 400], [275, 413], [258, 395]], 5.6], [[[284, 394], [278, 408]], 10]],
  },
]
/** Quilha do ventre: a dobra pega luz e a face à esquerda dela clareia. */
function ridge([top, tip]: [Pt, Pt]): Detail[] {
  const beside = ([x, y]: Pt, by: number): Pt => [x - 0.62 * by, y - 0.79 * by]
  const [high, low] = [mixPt(top, tip, 0.06), mixPt(top, tip, 0.94)]
  return [
    { part: 'trunk', tone: 'soft', d: shape([high, beside(low, 11), low], [0, 1, 2]) },
    glow('trunk', 'edge', 0.9, high, mixPt(top, tip, 0.45), low),
  ]
}
const toward = ([x, y]: Pt, [top, tip]: [Pt, Pt], by: number): Pt => {
  const k = by / Math.hypot(top[0] - tip[0], top[1] - tip[1])
  return [x + (top[0] - tip[0]) * k, y + (top[1] - tip[1]) * k]
}
function worked({ l, lit, dim, low, keel, rings }: Plate): Detail[] {
  const plate = contour('trunk', 'plate', l)
  return [
    ...lit.map((run, i) => lip('trunk', plate, run, 1.7, i ? 2 : 3)),
    ...(dim ? [lip('trunk', plate, dim, 1.4, 2, 'soft')] : []),
    furrow('trunk', plate, low),
    // No V, a linha é a borda inteira levada quilha acima: recuada por dentro, ela se embolaria no bico.
    ...rings.map(([run, inset]) => keel ? scar('trunk', along(plate, run, 2, 0).map((p) => toward(p, keel, inset)), 2) : growth('trunk', plate, run, inset)),
    ...(keel ? ridge(keel) : []),
  ]
}
const plastron = PLATES.flatMap(worked)
/** A última placa da barriga outra vez, para a virada. */
const hem = PLATES.filter(({ l }) => l === 18).flatMap(worked).map((one) => ({ ...one, part: 'hem' as const }))
/** Bico lascado: a ponta que falta fica na sombra e a quebra pega luz. Os pontos dão a volta como em stroke, ou os sulcos se anulariam. */
const snapped = (tip: Pt, ...crack: Pt[]): Detail[] => [
  { part: 'trunk', tone: 'groove', d: shape([...crack, tip], [0, 1, 2, 3]) },
  glow('trunk', 'edge', 0.8, ...crack.map((p) => mixPt(p, tip, -0.08))),
]
const worn = [
  snapped([289.6, 262.2], [285, 261.8], [283.4, 264.6], [283.8, 268.2]),
  snapped([230.8, 286.8], [232.4, 293.8], [234.6, 293.2], [235.6, 291.2]),
  snapped([280.6, 311], [276.2, 313], [276.6, 316.2], [279, 318.6]),
  snapped([249.4, 370.6], [250.9, 378], [253, 377.4], [254, 375.2]),
].flat()

// Ombreiras: o fio no alto da lâmina, o canal no meio e a dobra na raiz, de onde ela sai da carne.
type Blade = { l: number; lit: Run; low?: Run; duct?: Pt[]; root?: Pt[]; tone?: Tone }
const RIGHT_PAD: Blade[] = [
  { l: 0, lit: [[318.4, 224], [346, 202.6]], low: [[346, 204.4], [324, 231]], duct: [[326, 218.6], [331.4, 211], [341.6, 204.6]], root: [[319.6, 224.4], [322.8, 222.6], [326.4, 224.4]] },
  { l: 2, lit: [[338, 217], [371, 208.8]], low: [[371, 210], [340, 218.6]], duct: [[349, 214], [358, 211.6], [367.6, 210.4]], root: [[343.4, 212.6], [345.6, 214.8], [345.4, 217.6]] },
  { l: 3, lit: [[370.6, 213.4], [399, 217.6]], low: [[400, 219.6], [372, 216]], duct: [[380.4, 214], [389, 215.4], [396.6, 217.8]], root: [[376, 211.4], [377.8, 214], [377.2, 217.4]] },
  { l: 4, lit: [[363, 216.8], [373, 218]] },
  { l: 5, lit: [[327.4, 234], [356, 220.2]], low: [[356, 222], [332, 241]], duct: [[336, 230], [343.4, 224.6], [352.4, 221.8]], root: [[328.2, 230.6], [332, 231], [336.2, 234.8]] },
  { l: 6, lit: [[372, 224.2], [401, 247]], low: [[401, 249], [373, 228]], duct: [[381.6, 229], [390.6, 236], [397.6, 244.6]], root: [[378.6, 225], [378.8, 228], [377, 230.8]] },
  { l: 7, lit: [[352, 231.4], [379, 235.4]], low: [[380, 238.8], [354, 233.8]], duct: [[363.6, 231], [370.6, 232.6], [376.6, 236]], root: [[359, 229.2], [360.6, 231.6], [359.6, 234.4]] },
  { l: 8, lit: [[348, 239.6], [371, 249.4]], low: [[372, 251.6], [349, 242]], duct: [[357.8, 242.6], [364, 245.8], [369.4, 249.8]], root: [[354.6, 239.8], [355.4, 242.6], [353.8, 245.2]] },
  { l: 9, lit: [[331, 244.6], [349, 246.8]], low: [[349, 247.8], [332, 246]], duct: [[335, 245], [341, 244.4], [346, 246.2]] },
  { l: 10, lit: [[380, 249.6], [391, 266]], duct: [[377.6, 247.4], [383.6, 254.4], [388.6, 262.6]], tone: 'soft' },
  { l: 11, lit: [[343, 252.4], [365.4, 267]], low: [[365, 268.4], [333, 252.6]], duct: [[344.6, 256], [352, 258.4], [358, 262.6], [363, 267]], tone: 'soft' },
  { l: 12, lit: [[363.4, 256.2], [384, 282]], duct: [[367, 259.4], [374, 266.6], [379.6, 275], [383, 281.4]], tone: 'soft' },
]
const LEFT_PAD: Blade[] = [
  { l: 0, lit: [[222, 223], [235, 213.4]], low: [[237.6, 213.6], [224, 224]], duct: [[225.4, 222], [230.6, 218], [235.6, 214.8]] },
  { l: 1, lit: [[207.6, 244], [222.6, 227.8]], low: [[224.4, 230], [209.6, 244.6]], duct: [[210.4, 242.6], [214.4, 237], [219.4, 232.8]], root: [[221, 229.4], [222.4, 232], [221.6, 235]] },
  { l: 2, lit: [[206.4, 264], [218.6, 247.6]], low: [[219.6, 248.6], [208, 265.6]], duct: [[208.8, 262.6], [212.6, 254.8], [217.4, 249.4]] },
]
const blades = (part: Part, list: Blade[]) => list.flatMap(({ l, lit, low, duct, root, tone }) => {
  const blade = contour(part, 'blade', l)
  return [
    lip(part, blade, lit, 1.3, root ? 3 : 2, tone),
    ...(low ? [furrow(part, blade, low)] : []),
    ...(duct ? [scratch(part, ...duct)] : []),
    // A parede de baixo do canal pega um resto de luz.
    ...(duct && l < 7 && root ? [glow(part, 'soft', 1.4, ...duct.map(([x, y]): Pt => [x + 0.5, y + 1.1]))] : []),
    ...(root ? [scratch(part, ...root)] : []),
  ]
})

// Escamas: número do contorno, a aresta que pega luz e o sulco do lado oposto. A largura do chanfro sai do tamanho da escama.
type Scale = [l: number, lit: Run | null, low?: Run]
const SCALES: Partial<Record<Part, Scale[]>> = {
  // Ventre da cauda, da bacia para baixo
  rump: [
    [0, [[279, 415], [286, 397]], [[289.6, 439.6], [269, 423]]],
    [1, [[293.6, 442], [298, 417]], [[309, 464.6], [284, 447.6]]],
    [2, [[313.2, 466], [312.8, 440]], [[333, 488], [306, 474.4]]],
    [3, [[335.6, 488], [332, 461]], [[359, 507], [334, 496.8]]],
    [4, [[362, 507.6], [355.2, 485]], [[379, 517], [364, 511.8]]],
  ],
  trunk: [
    // Flanco e virilha
    [2, [[279, 282], [290, 268.6]]],
    [8, [[239, 364], [237, 352]]],
    // Coxa direita, do quadril ao joelho
    [5, [[297, 379], [311, 341]], [[319, 343.4], [298, 381]]],
    [7, [[314.4, 374], [323.6, 350]], [[357, 367.6], [335, 361], [324, 390]]],
    [10, [[327.4, 402], [337, 368]], [[377, 405], [351, 390.6], [341, 423]]],
    [18, [[345.4, 426], [353, 399]], [[381, 432.6], [364, 422], [357.6, 448]]],
    [21, [[362, 450], [365.6, 430]], [[383, 448], [382, 466], [364, 454.6]]],
    [17, [[317, 404], [318.4, 395.4]]],
    [20, [[398, 416.2], [412, 421]]],
    // Coxa esquerda
    [9, [[214, 366], [231, 358.8]], [[232.8, 362], [230, 378.6], [215, 391.6]]],
    [14, [[189.6, 392.6], [207, 378.8]], [[208.4, 381], [192, 432.6]]],
    [16, [[213.4, 409], [225.6, 390.4]]],
    [19, [[171, 431], [178, 412.4]], [[183.6, 415], [183, 448]]],
    // Canela esquerda
    [28, [[205, 497.6], [218, 491.8]]],
    [32, [[196, 514.6], [208.6, 508]]],
    [37, [[189.6, 525.8], [200, 523.2]]],
    // Canela direita
    [25, [[391.6, 486], [396, 478]]],
    [31, [[414, 504.8], [423.6, 516.6]]],
    [35, [[410, 527.6], [412, 521.6]]],
    [36, [[422.4, 523], [434, 535]]],
    // Dobra de pele de onde sai cada garra do pé
    [39, [[147, 535.6], [156, 537]]],
    [41, [[176, 538], [182, 537.6]]],
    [46, [[378.6, 543.4], [387, 544.2]]],
    [48, [[401, 556], [410, 545]]],
  ],
  upperR: [[0, [[361.4, 283], [361.6, 279.4]], [[371.6, 284.6], [365, 287]]]],
  foreL: [
    [4, [[191.8, 313.6], [203.6, 305.2]], [[208.6, 308], [192.6, 315.8]]],
    [6, [[193.4, 324.6], [202.4, 318.4]]],
    [7, [[174, 327.6], [193.6, 319.2]], [[194.4, 325], [175, 329.8]]],
    [8, [[175.6, 332.4], [187.6, 328]], [[188, 329], [174, 336.4]]],
    [5, [[184.6, 314.6], [189.4, 311.2]]],
  ],
  foreR: [
    [0, [[377, 287], [385, 291.4]]],
    [1, [[391.4, 291], [404, 293.6]], [[407.6, 296.6], [395, 297.6]]],
    [2, [[385, 299], [404, 300.8]], [[413, 311], [385, 308.2]]],
    [3, [[380.4, 312], [388.8, 313.6]]],
    [4, [[394, 313.6], [410, 321.6]], [[415.4, 339], [401.6, 326]]],
    [5, [[411.6, 317], [421, 325]]],
    [6, [[416.4, 329.8], [427, 334]], [[428.6, 335], [419, 338]]],
    [7, [[430.6, 338], [439.4, 336.8]], [[440.4, 338.4], [428.6, 343]]],
  ],
  padR: [[1, [[353.6, 274], [357.4, 271.8]], [[360, 278], [356, 279.8]]]],
}
const scales = (Object.entries(SCALES) as [Part, Scale[]][]).flatMap(([part, list]) => list.flatMap(([l, lit, low]) => {
  const loop = contour(part, 'scale', l)
  const [xs, ys] = [loop.map((p) => p[0]), loop.map((p) => p[1])]
  const size = Math.sqrt((Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)))
  const n = size > 24 ? 3 : 2
  return [...(lit ? [lip(part, loop, lit, lerp(0.8, 1.8, Math.min(1, size / 40)), n)] : []), ...(low ? [furrow(part, loop, low)] : [])]
}))

const scale = (l: number) => contour('trunk', 'scale', l)
/** Escamas grandes: o segundo lado do alto, a nervura que vai do bico de fora ao de dentro e as linhas de crescimento. */
const thighs = [
  lip('trunk', scale(7), [[327, 350.4], [351, 360]], 1.6, 2),
  scratch('trunk', [324.6, 351.4], [330, 355.4], [334.6, 360]),
  growth('trunk', scale(7), [[315, 377], [321, 355]], 4.4),
  growth('trunk', scale(7), [[331, 351], [349, 359]], 4.4),
  lip('trunk', scale(10), [[338.6, 367], [357, 376]], 1.6, 2),
  scratch('trunk', [338, 368.6], [344.4, 379], [350.4, 389.6]),
  growth('trunk', scale(10), [[328, 405], [335, 374]], 4.6),
  growth('trunk', scale(10), [[344, 368.6], [371, 392]], 4.6),
  lip('trunk', scale(18), [[354, 397.8], [371, 408]], 1.5, 2),
  scratch('trunk', [354, 399.4], [359.4, 410.6], [363.6, 421]),
  growth('trunk', scale(18), [[346, 428], [351, 404]], 4.4),
  growth('trunk', scale(18), [[359, 400], [375, 415]], 4.4),
  lip('trunk', scale(21), [[368, 429], [381, 438]], 1.4, 2),
  scratch('trunk', [367, 430.6], [370.6, 439], [373.6, 449]),
  growth('trunk', scale(21), [[382, 463], [366, 455]], 4.4),
  // Coxa esquerda: a quina da frente, a nervura e o crescimento rente à borda de trás
  lip('trunk', scale(9), [[213.6, 388], [212.4, 373]], 1.3, 2),
  scratch('trunk', [224, 361.4], [222, 371], [218.4, 380.6]),
  growth('trunk', scale(9), [[232.6, 364], [230, 378.6], [220, 387]], 4.2, 1),
  lip('trunk', scale(14), [[190.4, 431], [188, 414]], 1.4, 2),
  scratch('trunk', [204.4, 381.4], [200, 403], [193, 427]),
  growth('trunk', scale(14), [[210, 392], [198, 424]], 4),
  scratch('trunk', [180, 416], [179.6, 428], [181.6, 440]),
  // Canela direita: os bicos das escamas em telha
  glow('trunk', 'edge', 1, [396, 498], [399.6, 497.4], [402.8, 490.6]),
  glow('trunk', 'edge', 1, [396.4, 506.8], [403.4, 510], [405.4, 502]),
  scratch('trunk', [402.6, 492.6], [402.8, 499], [402, 506]),
  scratch('trunk', [404, 512], [406.4, 517], [408, 522]),
]

// Carne: o pouco de luz que rola pelo volume preto entre as escamas e a lava.
const flesh = [
  // Joelho, panturrilha e tendão do calcanhar esquerdos
  glow('trunk', 'soft', 3, [193, 452], [199, 446], [207, 445.6]),
  glow('trunk', 'soft', 2.6, [196, 462], [208, 472], [213, 489]),
  glow('trunk', 'soft', 2, [247, 490], [234, 506], [222, 524]),
  // Parte de dentro da coxa direita, paralela à veia
  glow('trunk', 'soft', 2.4, [325, 438.6], [336, 449.6], [346.6, 459]),
  glow('trunk', 'soft', 2.4, [356, 477.6], [365, 486], [371.6, 497]),
  // Antebraços: o músculo que fecha a mão corre por baixo da veia
  glow('foreL', 'soft', 2, [179, 350.6], [191, 346], [204, 340.4]),
  glow('bicepL', 'soft', 2.4, [236.6, 250], [243, 262], [243.6, 276], [239.6, 291]),
  glow('bicepL', 'edge', 0.8, [241, 249], [247.4, 260], [249, 272], [246.8, 285]),
  glow('foreR', 'soft', 2.2, [368.6, 326], [376, 336.6], [388, 342.6], [401, 348]),
]

// Cabeça por fora: crista do focinho, placas do queixo e da bochecha, telhas da nuca e espinhos.
const skull = (l: number) => contour('head', 'scale', l)
const head = [
  lip('head', skull(0), [[308, 73.2], [317.6, 82]], 1.2),
  scratch('head', [309, 74.6], [307.8, 76.4], [307, 78.6]),
  scratch('head', [313.2, 77.2], [311.8, 79], [311, 81.4]),
  scratch('head', [316.6, 81.6], [315, 83.2], [314.2, 85.8]),
  glow('head', 'soft', 1.5, [304.6, 69], [312, 67.8], [318.8, 74.4]),
  // Queixo: cada emenda separa uma placa da mandíbula
  lip('head', skull(5), [[286, 94.2], [311, 107.4]], 1.2),
  furrow('head', skull(5), [[312.6, 116], [300, 104], [287, 96.6]]),
  scratch('head', [291.6, 94.6], [292.6, 96.4], [292, 98.6]),
  scratch('head', [298, 96.4], [298.4, 98.6], [297, 101]),
  scratch('head', [304, 100.6], [303.8, 103], [301.8, 105.4]),
  scratch('head', [309.6, 106], [309, 108.4], [306.8, 110.8]),
  // Bochecha, da sobrancelha ao gonzo da mandíbula
  lip('head', skull(6), [[325, 94.4], [335, 105.4]], 1.3),
  lip('head', skull(6), [[337, 109.4], [346.6, 119.4]], 1.2, 2),
  furrow('head', skull(6), [[345, 121], [331, 111], [324, 99.6]]),
  scratch('head', [324.8, 101.4], [328, 101.6], [331.4, 99.6]),
  scratch('head', [328, 107], [331.8, 107], [335.2, 104.6]),
  scratch('head', [334.6, 112.6], [338, 113], [341, 111.4]),
  // Telhas que descem da têmpora para a nuca
  lip('head', skull(2), [[325.4, 86], [331.6, 93.2]], 0.9, 2),
  lip('head', skull(7), [[352.4, 117.2], [366, 135.6]], 1.1),
  lip('head', skull(11), [[371.4, 138.6], [380, 147]], 0.9, 2),
  scratch('head', [354.4, 121.4], [357, 121.6], [359, 120.6]),
  scratch('head', [359.8, 128.6], [361.8, 128.4], [363.4, 127.2]),
  // Espinhos da nuca: o gume e a face que desce dele
  glow('head', 'edge', 0.8, [336.6, 90.6], [342.6, 95.4], [350, 98.4]),
  glow('head', 'edge', 0.8, [354, 102.8], [360, 105], [365.6, 107.1]),
  glow('head', 'soft', 1.8, [355, 105.2], [359.6, 107], [363.4, 107.7]),
  glow('head', 'edge', 0.9, [361.4, 112.8], [368, 118.7], [374.6, 123.2]),
  glow('head', 'soft', 2, [361.6, 116], [366.4, 120.4], [371.4, 122.7]),
  glow('head', 'edge', 0.8, [368.8, 126.2], [376, 131.8], [384, 136.8]),
]
/** Garganta: as mesmas telhas do ventre, na sombra do queixo. */
const THROAT: { l: number; lit: Run; low: Run; ring?: Run }[] = [
  { l: 0, lit: [[310.6, 141.8], [320.4, 132.6]], low: [[322.4, 138], [310, 151.4], [307, 144]], ring: [[319, 143], [310, 151.4]] },
  { l: 1, lit: [[310, 154], [325, 146]], low: [[325.4, 150], [305.6, 163.4]], ring: [[321, 155], [308, 162.4]] },
  { l: 2, lit: [[304.6, 167.2], [323.4, 159.2]], low: [[322, 167], [296.6, 178]], ring: [[318, 170], [301, 176.4]] },
  { l: 3, lit: [[294.6, 180.8], [316, 174.4]], low: [[312, 182], [286.4, 189.2]] },
  { l: 4, lit: [[284, 193.4], [292, 190.6]], low: [[288, 197.4], [278, 201]] },
  { l: 6, lit: [[263, 219.4], [286, 200.6]], low: [[282, 212.8], [263, 220.4]] },
  { l: 7, lit: [[261.8, 207], [270.6, 199.8]], low: [[271.4, 206], [262, 216.4]] },
  { l: 8, lit: [[245, 213], [259.4, 205.4]], low: [[259.6, 217], [256.8, 224]] },
]
const throat = THROAT.flatMap(({ l, lit, low, ring }) => {
  const [part, plate] = [l > 5 ? 'bib' as const : 'head' as const, contour('head', 'throat', l)]
  return [lip(part, plate, lit, 1.3, 2), furrow(part, plate, low), ...(ring ? [growth(part, plate, ring, 3.4)] : [])]
})

/** Ponto do chifre à altura u (0 na base, 1 na ponta) e à distância v da borda iluminada. */
function onHorn([near, far]: Horn, u: number, v: number): Pt {
  const [i, rest] = [Math.min(near.length - 2, Math.floor(u * (near.length - 1))), u * (near.length - 1)]
  return mixPt(mixPt(near[i], near[i + 1], rest - i), mixPt(far[i], far[i + 1], rest - i), v)
}
/** Anel de crescimento: um degrau que contorna o chifre, com o alto dele aceso do lado da luz. reach é até onde ele dá a volta. */
const ring = (part: Part, horn: Horn, u: number, reach: number): Detail[] => [
  scratch(part, onHorn(horn, u + 0.012, 0.06), onHorn(horn, u - 0.022, 0.45), onHorn(horn, u + 0.004, reach)),
  glow(part, 'edge', 1.1, onHorn(horn, u - 0.008, 0.08), onHorn(horn, u - 0.036, 0.34), onHorn(horn, u - 0.034, 0.62)),
]
const horns = [
  // Os anéis apertam perto da ponta e nenhum dá a volta igual ao vizinho.
  ...([[0.1, 0.8], [0.19, 0.64], [0.28, 0.86], [0.37, 0.66], [0.46, 0.84], [0.55, 0.7], [0.64, 0.84]] as Pt[]).flatMap(([u, reach]) => ring('hornL', HORN_L, u, reach)),
  ...([[0.12, 0.76], [0.21, 0.88], [0.3, 0.66], [0.39, 0.88], [0.47, 0.7], [0.55, 0.88], [0.64, 0.64]] as Pt[]).flatMap(([u, reach]) => ring('hornR', HORN_R, u, reach)),
  // Brilho frio na borda da luz
  glow('hornR', 'edge', 1, ...[0.14, 0.32, 0.5, 0.68, 0.86].map((u) => onHorn(HORN_R, u, 0.13))),
  glow('hornL', 'edge', 0.9, ...[0.1, 0.42, 0.72].map((u) => onHorn(HORN_L, u, 0.09))),
  // Trincas de briga, que abrem da borda de fora
  scratch('hornL', onHorn(HORN_L, 0.58, 0.9), onHorn(HORN_L, 0.575, 0.66), onHorn(HORN_L, 0.545, 0.5)),
  scratch('hornR', onHorn(HORN_R, 0.51, 0.08), onHorn(HORN_R, 0.5, 0.28), onHorn(HORN_R, 0.47, 0.4)),
]

/** Relevo das escamas, das placas, das ombreiras, das garras e dos chifres. */
export const RELIEF: Detail[] = [...plastron, ...worn, ...blades('padR', RIGHT_PAD), ...blades('padL', LEFT_PAD), ...scales, ...thighs, ...flesh, ...head, ...hem, ...throat, ...horns, ...CLAWS]
