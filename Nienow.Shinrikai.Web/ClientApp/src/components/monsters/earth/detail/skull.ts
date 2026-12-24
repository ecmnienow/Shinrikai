import { noise } from '../../../battle/art'
import { stain, type Pen, type Pt } from '../../../scenes/cavern/brush'

// ---- pincéis da cabeça ----
/** Trecho de osso, chifre ou músculo entre duas guias, as duas no sentido da fibra. */
export type Patch = [Pt[], Pt[]]
export type Tones = [dark: string, light: string]

/** Ponto da curva que passa por todos os pontos, com u de 0 a 1; fora disso, segue a ponta. */
export function spot(points: Pt[], u: number): Pt {
  const last = points.length - 1
  const i = Math.max(0, Math.min(last - 1, Math.floor(u * last)))
  const t = u * last - i
  const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(last, i + 2)]]
  const axis = (k: 0 | 1) => b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * b[k] - a[k] - 3 * c[k] + d[k])))
  return [axis(0), axis(1)]
}
const within = ([a, b]: Patch, u: number, v: number): Pt => {
  const [[x, y], [z, w]] = [spot(a, v), spot(b, v)]
  return [x + (z - x) * u, y + (w - y) * u]
}
/** Fio que nasce e morre fino, mais gordo em peak, com a largura tremida. */
function strand(points: Pt[], width: number, peak = 0.35) {
  const path = new Path2D()
  const count = (points.length - 1) * 4
  const line = Array.from({ length: count + 1 }, (_, i) => spot(points, i / count))
  const edge = line.map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [line[Math.max(0, i - 1)], line[Math.min(count, i + 1)]]
    const t = i / count
    const half = (width / 2) * (t < peak ? t / peak : (1 - t) / (1 - peak)) ** 0.6 * (0.7 + 0.6 * noise(x * 3 + y)) / (Math.hypot(bx - ax, by - ay) || 1)
    return [x, y, (ay - by) * half, (bx - ax) * half]
  })
  edge.forEach(([x, y, u, v]) => path.lineTo(x + u, y + v))
  edge.reverse().forEach(([x, y, u, v]) => path.lineTo(x - u, y - v))
  path.closePath()
  return path
}
export function draw(pen: Pen, points: Pt[], width: number, color: string, peak?: number) {
  pen.fillStyle = color
  pen.fill(strand(points, width, peak))
}
/** Talho: a parede de baixo e de trás, virada para a luz, aparece clara ao lado do fundo escuro. */
export function carve(pen: Pen, points: Pt[], width: number, [dark, light]: Tones, peak?: number) {
  const path = strand(points, width, peak)
  pen.save()
  pen.translate(-width * 0.4, width * 0.6)
  pen.fillStyle = light
  pen.fill(path)
  pen.restore()
  pen.fillStyle = dark
  pen.fill(path)
}
/** Fibras soltas entre as guias, cada uma com começo, tamanho e tom próprios. */
export function weave(pen: Pen, patch: Patch, count: number, seed: number, width: number, tones: string[]) {
  for (let i = 0; i < count; i++) {
    const [p, q, r] = [noise(seed + i * 3), noise(seed + i * 3 + 1), noise(seed + i * 3 + 2)]
    const u = (i + 0.15 + 0.7 * p) / count
    const from = 0.72 * q
    const to = Math.min(1, from + 0.22 + 0.5 * r)
    const lean = (p - 0.5) * 0.05
    draw(pen, [within(patch, u, from), within(patch, u + lean, (from + to) / 2), within(patch, u, to)], width * (0.5 + 0.9 * r), tones[i % tones.length], 0.2 + 0.5 * q)
  }
}
/** Pregas atravessadas, de uma borda à outra. */
export function ribs(pen: Pen, top: Pt[], bottom: Pt[], count: number, width: number, tones: Tones, seed = 0) {
  for (let i = 0; i < count; i++) {
    const u = (i + 0.2 + 0.6 * noise(seed + i)) / count
    const [[ax, ay], [bx, by]] = [spot(top, u), spot(bottom, Math.min(1, u + 0.25 * (noise(seed + i + 40) - 0.5) / count))]
    const sag = 0.18 * (noise(seed + i + 80) - 0.3)
    carve(pen, [[ax, ay], [(ax + bx) / 2 + (by - ay) * sag, (ay + by) / 2 - (bx - ax) * sag], [bx, by]], width * (0.6 + 0.8 * noise(seed + i + 20)), tones, 0.25)
  }
}
/** Lasca que saltou da quina: cunha rasa que entra pela borda, com a face nova acesa; turn leva o y para o miolo do osso. */
export function flake(pen: Pen, [x, y]: Pt, size: number, turn: number, [dark, light]: Tones) {
  const deep = (k: number) => size * (0.5 + 0.7 * noise(x + y * 3 + k))
  const wedge = (k: number) => new Path2D(`M${-size * 1.5} ${-size * 0.3}L${-size * 0.7} ${deep(1) * 0.5 * k}L${-size * 0.2} ${deep(2) * k}L${size * 0.35} ${deep(3) * 0.6 * k}L${size * 0.8} ${deep(4) * 0.7 * k}L${size * 1.6} ${-size * 0.3}Z`)
  pen.save()
  pen.translate(x, y)
  pen.rotate((turn * Math.PI) / 180)
  pen.fillStyle = light
  pen.fill(wedge(1.5))
  pen.fillStyle = dark
  pen.fill(wedge(0.85))
  pen.restore()
}
/** Furo no osso, com a borda de baixo acesa. */
export function pit(pen: Pen, [x, y]: Pt, size: number, [dark, light]: Tones, turn = 48) {
  stain(pen, [x - size * 0.2, y + size * 0.34], size * 1.2, size * 0.8, x * 7, light, turn, 0.2)
  stain(pen, [x, y], size * 1.1, size * 0.58, y * 7, dark, turn, 0.4)
}

// ---- crânio ----
const GRAIN = ['rgba(104,84,50,.42)', 'rgba(250,240,206,.5)', 'rgba(134,111,70,.38)', 'rgba(78,60,34,.4)', 'rgba(250,238,200,.42)']
const DULL = ['rgba(52,41,23,.5)', 'rgba(226,212,170,.4)', 'rgba(38,29,17,.46)', 'rgba(210,194,150,.34)']
const CRACK: Tones = ['rgba(58,42,22,.88)', 'rgba(250,240,208,.5)']
const SEAM: Tones = ['rgba(92,72,42,.8)', 'rgba(250,240,206,.42)']
const HOLE: Tones = ['#3a2a17', 'rgba(250,240,208,.55)']
const CHIPPED: Tones = ['rgba(48,36,20,.82)', 'rgba(150,130,88,.45)']

/** Cada osso com o rumo da fibra dele: [guias, quantas fibras, grossura, na sombra]. */
const BONES: [Patch, number, number, boolean?][] = [
  // Frontal: a face de trás, na sombra, e a de cima.
  [[[[917, 256], [925, 268], [933, 284], [941, 301]], [[927, 261], [936, 276], [943, 290], [948, 298]]], 13, 1],
  [[[[921, 252], [932, 264], [942, 281], [949, 297]], [[931, 252], [949, 269], [955, 282], [968, 300]]], 17, 1.1],
  // Placa da coroa, crista do meio e arcada de lá.
  [[[[934, 251], [944, 261], [957, 268]], [[942, 245], [953, 254], [964, 263]]], 12, 1],
  [[[[952, 270], [962, 277], [970, 294], [977, 303]], [[965, 259], [972, 274], [977, 288], [983, 299]]], 16, 1],
  [[[[954, 244], [968, 256], [979, 276], [984, 300]], [[961, 243], [975, 255], [984, 268], [983, 280]]], 12, 1],
  [[[[985, 288], [986, 303]], [[992, 290], [994, 307]]], 8, 0.9],
  // Pré-frontal, nasal e os dois pedaços do maxilar.
  [[[[945, 309], [953, 320], [961, 327]], [[952, 302], [959, 311], [966, 326]]], 10, 1],
  [[[[953, 301], [961, 312], [967, 325]], [[968, 304], [971, 312], [973, 320]]], 11, 1],
  [[[[973, 306], [985, 321], [999, 337], [1012, 353], [1021, 367]], [[984, 303], [997, 314], [1008, 329], [1017, 343]]], 26, 1.1],
  [[[[963, 338], [974, 347], [986, 354]], [[968, 329], [979, 340], [989, 352]]], 11, 1],
  [[[[968, 328], [979, 340], [988, 351]], [[973, 324], [982, 334], [991, 344]]], 11, 1],
  [[[[991, 353], [1003, 366], [1015, 374]], [[994, 346], [1005, 357], [1017, 368]]], 13, 1],
  [[[[960, 352], [972, 360], [985, 372], [1002, 385]], [[963, 347], [978, 353], [990, 359], [996, 370]]], 19, 1],
  // Zigoma: a ponta da frente, a barra sob a órbita e a de trás.
  [[[[936, 336], [945, 343], [954, 348]], [[944, 334], [952, 335], [958, 341]]], 11, 0.9],
  [[[[913, 314], [916, 323], [933, 336]], [[917, 310], [921, 319], [931, 329]]], 9, 0.8],
  [[[[891, 295], [896, 304], [905, 313]], [[899, 288], [904, 298], [911, 308]]], 13, 1],
  [[[[901, 256], [904, 268], [911, 281]], [[906, 253], [911, 265], [912, 279]]], 8, 0.9],
  // Bico do focinho.
  [[[[1012, 372], [1020, 385], [1032, 393]], [[1022, 362], [1031, 376], [1038, 387]]], 17, 1],
]
/** Coroa e chifre do nariz, que são de osso mais escuro. */
const SPIKES: [Patch, number, number][] = [
  [[[[904, 202], [908, 220], [923, 246]], [[905, 200], [919, 217], [930, 244]]], 17, 1.1],
  [[[[906, 228], [912, 236], [916, 245]], [[909, 228], [914, 234], [917, 242]]], 5, 0.9],
  [[[[921, 201], [929, 220], [938, 243]], [[922, 199], [932, 215], [942, 241]]], 12, 0.9],
  [[[[932, 199], [940, 217], [948, 238]], [[934, 198], [943, 214], [949, 232]]], 9, 0.9],
  [[[[936, 195], [944, 215], [951, 230]], [[937, 195], [949, 213], [954, 230]]], 13, 1],
  [[[[1025, 338], [1026, 353], [1033, 371]], [[1026, 337], [1036, 352], [1036, 369]]], 17, 1.1],
]
/** Suturas: onde dois ossos se fecharam, em dentes miúdos. */
const SEAMS: Pt[][] = [
  [[949, 298], [956, 300.5], [963, 301.6], [970, 304]],
  [[935, 288], [941, 286], [948, 284], [957, 281]],
  [[966, 261], [970, 271], [976, 285], [982, 298]],
  [[941, 341], [943, 337], [947, 334]],
  [[1016, 371], [1023, 366], [1030, 368], [1037, 366]],
  [[894, 303], [900, 299], [905, 297]],
  [[955, 246], [961, 248], [966, 254]],
]
/** Craquelado: [largura, pontos]. Cada rachadura entra pela borda da placa e corre com a fibra. */
const CRACKS: [number, Pt[]][] = [
  [1.1, [[953, 276], [949, 274], [947, 269], [944, 267]]], [1.1, [[957, 300], [955, 294], [951, 290], [949, 283]]], [0.8, [[951, 290], [946, 288]]],
  [1.1, [[960, 302], [961, 308], [958, 313], [960, 320]]], [0.7, [[958, 313], [954, 315], [953, 318]]],
  [1.2, [[999, 322], [1003, 328], [1003, 334], [1009, 341], [1012, 348]]], [0.8, [[1003, 334], [999, 335], [997, 339]]], [1, [[986, 305], [990, 310], [992, 315], [997, 320]]],
  [1.1, [[991, 345], [986, 342], [983, 337], [979, 335], [975, 329]]], [0.7, [[983, 337], [984, 332]]], [0.8, [[976, 349], [974, 344], [970, 341]]],
  [1, [[941, 247], [945, 253], [950, 256], [953, 262]]], [0.7, [[950, 256], [955, 256]]],
  [1.1, [[966, 350], [971, 354], [974, 359], [981, 362], [986, 368]]], [0.7, [[974, 359], [972, 362]]], [0.9, [[1001, 352], [1002, 358], [1007, 362], [1009, 367]]],
  [1.1, [[1038, 379], [1033, 380], [1030, 384], [1025, 384]]], [0.7, [[1030, 384], [1031, 390]]], [0.9, [[1016, 364], [1020, 368], [1020, 373], [1024, 376]]],
  [1.1, [[1037, 358], [1033, 356], [1031, 350], [1028, 346]]], [0.7, [[1033, 356], [1030, 360], [1031, 365]]],
  [0.9, [[955, 347], [952, 342], [948, 341], [944, 338]]], [0.9, [[911, 307], [906, 304], [903, 298], [900, 295]]], [0.7, [[906, 304], [902, 306]]],
  [0.9, [[984, 268], [979, 267], [976, 271], [973, 268]]], [0.9, [[983, 297], [978, 292], [977, 286], [972, 280]]],
  [1, [[926, 232], [922, 229], [920, 223], [915, 219], [912, 211]]], [0.8, [[920, 223], [916, 226]]], [0.8, [[950, 214], [946, 212], [944, 206]]],
]
/** Talhos de luta, já cicatrizados: atravessam a fibra e têm a borda polida. */
const SCARS: [number, Pt[]][] = [
  // No focinho, um só, ao comprido e falhado: três atravessados liam como correia.
  [2.3, [[983, 312], [988, 319], [995, 325]]], [1.9, [[999, 329], [1004, 335], [1007, 342]]],
  [2.2, [[935, 255], [931, 262], [929, 270]]], [2.7, [[941, 259], [936, 269], [933, 280]]],
  [1.9, [[971, 326], [975, 334], [974, 342]]], [2, [[1035, 351], [1030, 354], [1026, 354]]],
]
/** Furos dos nervos e dentadas: [x, y, raio]. */
const HOLES: [number, number, number][] = [
  [965, 354, 0.9], [973, 359.5, 1.2], [981, 365.5, 0.9], [988, 372, 1.3], [994, 378, 0.9], [999, 357, 1], [953, 341, 0.9], [963, 308, 1.1], [980, 311, 0.9],
  [1014, 367, 1.3], [1021, 378, 1], [1033, 379, 1.2], [1026, 390, 1.1], [926, 257, 0.8], [903, 308, 0.9], [958, 258, 0.8],
]
/** Poros em bando: [x, y, largura, altura, quantos]. O focinho tem os mais cerrados. */
const PORES: [number, number, number, number, number][] = [
  [1020, 372, 9, 6, 20], [1031, 384, 6, 7, 18], [1009, 352, 7, 6, 11], [992, 312, 8, 6, 12], [1003, 331, 6, 7, 11], [980, 337, 7, 6, 10], [961, 316, 6, 6, 9], [944, 268, 7, 9, 12], [953, 287, 6, 7, 10],
  [952, 256, 8, 5, 10], [971, 285, 4, 9, 9], [975, 264, 5, 6, 8], [951, 340, 5, 4, 8], [900, 301, 6, 6, 10], [985, 366, 9, 5, 11], [1000, 363, 7, 5, 9], [915, 226, 5, 8, 9], [1031, 358, 4, 8, 9],
]
/** Lascas nas quinas: [x, y, tamanho, giro]. */
const FLAKES: [number, number, number, number][] = [
  // Frontal, crista e arcada de lá.
  [921, 262, 1.8, 238], [927, 272, 2.4, 242], [933.5, 285.5, 2, 244], [938, 295, 1.6, 242], [954, 278, 2.2, 62], [961, 289, 1.7, 56], [965, 284, 1.7, 246], [969, 295, 2.1, 250], [968, 249, 1.8, 38], [978, 259, 2.3, 50], [994, 298, 1.8, 90],
  // Nasal e maxilar.
  [999, 317, 1.8, 54], [1007, 327, 2.3, 55], [983, 330, 1.9, 222], [993, 339, 1.5, 224], [1003, 351, 2, 230], [980, 332, 2, 42], [987, 339, 1.4, 44], [971, 348.5, 1.5, 205], [980, 352.5, 2, 204], [969, 349, 1.7, 22], [980, 354, 1.4, 22],
  [968, 360, 1.8, 216], [978, 368, 2.3, 218], [989, 377.5, 1.7, 220], [1001, 355, 1.7, 50], [1008, 362, 1.4, 52], [998, 366, 1.8, 225],
  // Zigoma, coroa e chifre do nariz.
  [944, 343, 1.6, 206], [897, 307, 1.8, 222], [921, 328.5, 1.4, 214], [911, 208, 1.7, 54], [918, 217, 2.4, 50], [924, 227, 1.8, 64], [928.5, 237, 1.5, 68], [928, 209, 1.5, 58], [943, 204, 1.7, 58], [950, 217, 2.2, 68], [1031, 343, 1.7, 62], [1036, 353, 2.2, 74],
]
/** Quinas altas, gastas e lustradas: [largura, pontos]. */
const WORN: [number, Pt[]][] = [
  [2, [[922, 253], [932, 265], [941, 281], [948, 296]]], [1.5, [[936, 253], [948, 264], [957, 270], [966, 281]]], [1.4, [[956, 242], [966, 248], [975, 256], [985, 267]]], [1.8, [[985, 304], [996, 315], [1006, 328], [1012, 334]]],
  [1.5, [[945, 306], [951, 301], [960, 303]]], [1.6, [[974, 325], [983, 335], [990, 343]]], [1.6, [[961, 348], [972, 351], [987, 358]]], [1.5, [[996, 347], [1006, 358], [1014, 366]]], [1.4, [[938, 336], [946, 334], [954, 335]]],
  [1.4, [[918, 311], [921, 319], [931, 330]]], [1.4, [[884, 285], [892, 291], [899, 288], [905, 298]]], [1.6, [[1027, 337], [1034, 348], [1037, 361], [1036, 369]]], [1.5, [[1019, 377], [1022, 385], [1031, 385]]],
  [1.4, [[906, 201], [918, 214], [925, 228], [930, 241]]], [1.1, [[922, 200], [931, 212], [935, 220]]], [1.4, [[938, 196], [948, 211], [954, 228]]], [1.1, [[934, 199], [941, 211], [946, 222]]], [1.2, [[965, 276], [972, 290], [979, 300]]],
]
/** Encardido que escorre das frestas: [largura, pontos]. */
const PATINA: [number, Pt[]][] = [
  [7, [[920, 256], [929, 272], [937, 290], [943, 301]]], [5, [[932, 252], [945, 265], [955, 279], [965, 295]]], [5, [[960, 271], [967, 285], [974, 301]]], [6, [[964, 248], [975, 261], [984, 281]]],
  [6, [[947, 308], [955, 320], [964, 328]]], [4, [[952, 300], [962, 303], [971, 309], [973, 321]]], [6, [[976, 318], [988, 331], [1002, 346], [1014, 363]]], [5, [[964, 340], [975, 349], [989, 354]]],
  [6, [[963, 353], [978, 366], [996, 381]]], [5, [[994, 360], [1005, 370], [1016, 377]]], [5, [[939, 340], [948, 345], [957, 344]]], [4, [[893, 299], [901, 309], [909, 312]]], [6, [[1022, 360], [1027, 371], [1034, 377]]], [5, [[1015, 383], [1023, 391], [1033, 391]]],
  [7, [[912, 228], [919, 239], [927, 247]]], [5, [[933, 226], [937, 236], [941, 243]]], [6, [[1025, 344], [1028, 357], [1034, 370]]],
]
/** Terra seca assentada nos fundos: [x, y, comprimento, altura, giro, força]. */
const DIRT: [number, number, number, number, number, number][] = [
  [934, 254, 7, 2.2, 42, 0.5], [947, 266, 8, 2, 46, 0.45], [960, 269, 6, 1.8, 12, 0.5], [958, 283, 6, 2.6, 58, 0.4], [974, 302, 5, 2, 30, 0.5], [962, 303, 9, 1.8, 14, 0.36], [943, 299, 5, 3, -30, 0.4], [973, 312, 2, 8, 0, 0.42],
  [986, 330, 9, 2.4, 40, 0.42], [977, 350, 10, 2.2, 25, 0.45], [996, 361, 7, 2, 50, 0.42], [1008, 358, 7, 2, 52, 0.4], [1016, 353, 5, 3.4, 60, 0.42], [1023, 363, 6, 2.4, 20, 0.36], [1029, 391, 6, 2.6, -40, 0.42], [1019, 382, 3, 5, -20, 0.36],
  [926, 243, 5, 5, 0, 0.5], [940, 240, 4, 4, 0, 0.46], [952, 231, 4, 2, 20, 0.44], [907, 311, 5, 2, 45, 0.44], [934, 333, 5, 2, 38, 0.42], [893, 297, 4, 2, 50, 0.4], [957, 252, 5, 1.8, 35, 0.34], [978, 288, 2.4, 6, -14, 0.36],
]

/** Dentes da sutura: zigue-zague miúdo em volta da linha. */
const toothed = (points: Pt[], size: number) => {
  const count = (points.length - 1) * 6
  return Array.from({ length: count + 1 }, (_, i): Pt => {
    const [x, y] = spot(points, i / count)
    const [z, w] = spot(points, Math.min(1, i / count + 0.02))
    const off = (i % 2 ? 1 : -1) * size * (0.4 + noise(x + i)) / (Math.hypot(z - x, w - y) || 1)
    return [x - (w - y) * off, y + (z - x) * off]
  })
}
/** Músculo seco da têmpora, do alto do crânio à mandíbula, e o couro em volta da órbita. */
function flesh(pen: Pen) {
  const temple: Patch = [[[914, 259], [913, 276], [906, 301]], [[919, 263], [927, 281], [933, 299]]]
  weave(pen, temple, 8, 31, 5, ['rgba(52,24,17,.85)', 'rgba(30,14,10,.8)', 'rgba(62,31,21,.75)'])
  weave(pen, temple, 18, 77, 1.5, ['rgba(112,68,46,.55)', 'rgba(14,6,4,.8)', 'rgba(86,50,35,.6)', 'rgba(12,5,4,.75)'])
  // Dois tendões, claros e soltos, que ainda prendem o músculo ao osso.
  draw(pen, [[916, 261], [914, 275], [908, 292]], 1.9, 'rgba(158,128,88,.55)', 0.2)
  draw(pen, [[920, 269], [925, 284], [928, 298]], 1.5, 'rgba(146,112,76,.5)', 0.2)
  const around = (turn: number, grow: number): Pt => {
    const [x, y] = [19 * grow * Math.cos(turn), 9.5 * grow * Math.sin(turn)]
    return [932 + x * 0.56 - y * 0.83, 316 + x * 0.83 + y * 0.56]
  }
  // Pregas em anéis abertos e, atravessadas, as rugas que elas dobram.
  for (const [grow, from, to, width] of [[1.08, 0.5, 2, 2.6], [1.1, 2.2, 3, 1.8], [1.3, 1, 2.3, 2], [1.1, 3.5, 4.6, 2.4], [1.16, 4.8, 5.9, 2], [1.36, 3.9, 5.2, 2.2]] as const) {
    carve(pen, [0, 0.33, 0.67, 1].map((k) => around(from + (to - from) * k, grow)), width, ['rgba(14,11,8,.7)', 'rgba(128,106,72,.42)'], 0.5)
  }
  for (let i = 0; i < 19; i++) {
    const turn = (i / 19) * 2 * Math.PI + 0.2 * noise(i)
    draw(pen, [around(turn, 1.02), around(turn + 0.08, 1.18), around(turn + 0.02, 1.3 + 0.25 * noise(i + 9))], 1.3, i % 2 ? 'rgba(10,7,5,.6)' : 'rgba(128,106,72,.4)')
  }
}
/** Couro do lábio, entre o osso e os dentes, narina e nuca. */
function hide(pen: Pen) {
  const fold: Tones = ['rgba(9,7,5,.62)', 'rgba(112,92,62,.4)']
  ribs(pen, [[936, 340], [954, 350], [961, 356], [973, 365], [986, 376], [998, 385]], [[933, 345], [943, 347], [954, 355], [970, 366], [982, 374], [994, 383]], 13, 2, fold, 5)
  // Diante da narina o lábio dobra em rolos, no rumo da boca.
  for (const [width, points] of [[2.6, [[1003, 384], [1010, 394], [1023, 399]]], [2.4, [[1001, 390], [1009, 402], [1021, 407]]], [2, [[1005, 401], [1010, 409], [1018, 414]]], [1.8, [[998, 372], [1003, 380], [1009, 387]]], [1.6, [[996, 378], [999, 386], [1004, 391]]]] as [number, Pt[]][]) carve(pen, points, width, fold, 0.45)
  for (let i = 0; i < 22; i++) pit(pen, [1002 + 24 * noise(i + 300), 384 + 28 * noise(i + 330)], 0.5 + 0.5 * noise(i + 360), fold)
  ribs(pen, [[866, 226], [884, 228], [900, 240]], [[856, 262], [872, 268], [890, 272]], 8, 3.4, ['rgba(8,7,5,.55)', 'rgba(70,62,45,.34)'], 90)
  // Dentro da narina, a dobra que a fecha; na beirada, o osso úmido.
  draw(pen, [[1010, 375], [1012, 381], [1017, 387]], 2.2, 'rgba(74,50,32,.9)', 0.6)
  draw(pen, [[1012, 376], [1014, 382], [1018, 386]], 0.9, 'rgba(164,126,88,.7)', 0.6)
  draw(pen, [[1010, 373], [1016, 378], [1020, 386]], 1.2, 'rgba(250,240,208,.7)', 0.7)
}

export function skull(pen: Pen) {
  hide(pen)
  flesh(pen)
  for (const [x, y, rx, ry, turn, force] of DIRT) {
    stain(pen, [x, y], rx, ry, x, `rgba(92,68,32,${force})`, turn, 0.7)
    stain(pen, [x + 0.6, y + 0.8], rx * 0.6, ry * 0.5, y, `rgba(58,42,20,${force})`, turn, 0.8)
  }
  PATINA.forEach(([width, points]) => draw(pen, points, width, 'rgba(112,84,42,.2)', 0.5))
  BONES.forEach(([patch, count, width, dull], i) => weave(pen, patch, count, i * 97, width, dull ? DULL : GRAIN))
  SPIKES.forEach(([patch, count, width], i) => {
    weave(pen, patch, count, 900 + i * 61, width, DULL)
    // Na raiz, os degraus de crescimento.
    for (const v of [0.72, 0.8, 0.87, 0.93]) draw(pen, [within(patch, 0.05, v - 0.02), within(patch, 0.5, v + 0.025), within(patch, 0.95, v - 0.03)], 1.3, 'rgba(60,46,26,.36)', 0.5)
  })
  WORN.forEach(([width, points]) => draw(pen, points, width, 'rgba(250,241,212,.55)', 0.5))
  for (const [x, y, w, h, count] of PORES) {
    for (let i = 0; i < count; i++) {
      const [turn, far] = [noise(x + i) * 6.3, Math.sqrt(noise(y + i * 5))]
      pit(pen, [x + w * far * Math.cos(turn), y + h * far * Math.sin(turn)], 0.4 + 0.55 * noise(i + x * y) ** 2, ['rgba(74,57,33,.62)', 'rgba(250,241,212,.4)'])
    }
  }
  SEAMS.forEach((points) => carve(pen, toothed(points, 1.1), 1.1, SEAM, 0.5))
  for (const [width, points] of SCARS) {
    draw(pen, points, width * 2.4, 'rgba(120,98,60,.26)', 0.5)
    carve(pen, points, width, ['#7a6440', 'rgba(250,241,212,.75)'], 0.45)
    draw(pen, points, width * 0.45, '#3a2b18', 0.45)
  }
  CRACKS.forEach(([width, points]) => carve(pen, points, width, CRACK, 0.15))
  FLAKES.forEach(([x, y, size, turn]) => flake(pen, [x, y], size, turn, CHIPPED))
  HOLES.forEach(([x, y, size]) => pit(pen, [x, y], size, HOLE))
  // Dos cristais do chão, o avesso do focinho e da coroa.
  for (const [width, points] of [[2.4, [[1038, 386], [1034, 398], [1026, 409]]], [1.6, [[904, 208], [906, 222], [912, 236]]], [1.5, [[921, 206], [928, 221], [936, 240]]], [1.6, [[960, 352], [976, 366], [997, 383]]], [1.4, [[893, 301], [899, 308], [906, 314]]]] as [number, Pt[]][]) {
    draw(pen, points, width, 'rgba(70,132,130,.3)', 0.5)
  }
}
