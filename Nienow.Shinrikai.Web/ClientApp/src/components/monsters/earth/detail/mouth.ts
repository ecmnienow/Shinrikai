import { noise } from '../../../battle/art'
import { stain, type Pen, type Pt } from '../../../scenes/cavern/brush'
import { carve, draw, flake, pit, ribs, spot, weave, type Patch, type Tones } from './skull'

/** Dente: o eixo, da raiz à ponta, o raio na coroa e as marcas dele. */
interface Tooth {
  axis: Pt[]
  r: number
  /** Racha no esmalte: de que lado (-1 a 1) e até onde desce. */
  split?: [number, number]
  /** Lasca na quina: onde no eixo, de que lado e o tamanho. */
  chip?: [number, number, number]
  /** Tártaro na raiz, de 0 a 1. */
  tartar?: number
}
export const UPPER: Tooth[] = [
  { axis: [[928, 331.6], [923, 339.6], [919.3, 344.6], [914.9, 347.8]], r: 3.6, tartar: 0.9 },
  { axis: [[941.7, 343.7], [936.6, 354.9], [930.9, 364.5], [922.6, 370.3]], r: 5.4, split: [0.3, 0.72], chip: [0.62, 1, 1.5], tartar: 1 },
  { axis: [[953.3, 351.4], [947.6, 359.1], [943.6, 364.4], [939.2, 368.1]], r: 3.6, split: [-0.2, 0.5], tartar: 0.8 },
  { axis: [[970.1, 361], [964.9, 370.6], [960.3, 378], [953.8, 382.5]], r: 4.6, chip: [0.72, -1, 1.2], split: [0.45, 0.6], tartar: 0.7 },
  { axis: [[980.3, 368.9], [974.4, 376], [970.7, 380.4], [967, 383.8]], r: 3.4, tartar: 0.9 },
  { axis: [[991.6, 380.5], [986.3, 392.8], [979.8, 403.8], [970.2, 410.6]], r: 5.8, split: [-0.25, 0.8], chip: [0.5, 1, 1.9], tartar: 0.8 },
  { axis: [[1002.8, 393.4], [997.1, 402], [992.6, 408.3], [987.1, 412.7]], r: 4.2, split: [0.4, 0.55], tartar: 0.7 },
  { axis: [[1011.9, 404.5], [1006.5, 412.8], [1002.4, 418.5], [997.4, 422.2]], r: 3.6, chip: [0.6, 1, 1.2], tartar: 0.6 },
]
export const LOWER: Tooth[] = [
  { axis: [[904, 339.2], [908.1, 336.4], [909.8, 334.3], [911.1, 330.2]], r: 3.4, tartar: 1 },
  { axis: [[916.6, 353.7], [922.2, 350.3], [925.5, 346.8], [928, 340.6]], r: 4, split: [0.2, 0.6], tartar: 1 },
  { axis: [[939.5, 377.9], [946.5, 374.4], [951.2, 369.8], [954.2, 361.3]], r: 4.8, split: [-0.3, 0.7], chip: [0.6, 1, 1.4], tartar: 0.9 },
  { axis: [[951, 389.1], [955.2, 385.9], [957.3, 383.7], [959.3, 379.9]], r: 3.4, tartar: 1 },
  { axis: [[960.9, 400.5], [966.2, 397.1], [969.3, 393.9], [972, 388.6]], r: 3.8, split: [0.3, 0.55], tartar: 0.8 },
  { axis: [[970.9, 414.8], [978.6, 411], [984.2, 405.7], [988.2, 396.5]], r: 5, split: [-0.2, 0.75], chip: [0.68, -1, 1.5], tartar: 0.9 },
  { axis: [[979.3, 427.5], [984.2, 424.4], [986.8, 421.8], [988.9, 417]], r: 3.6, tartar: 0.8 },
]
/** Os de lá, que aparecem por cima da gengiva. */
export const BEYOND: Tooth[] = [
  { axis: [[936.1, 331.2], [942.6, 327.9], [946.1, 325.4], [947.7, 321.3]], r: 3.4, tartar: 0.9 },
  { axis: [[945.8, 346.1], [953.6, 342.2], [958.7, 338.3], [961.6, 332.1]], r: 4, split: [0.2, 0.5], tartar: 0.8 },
  { axis: [[963.6, 371.1], [972.8, 367.1], [979.3, 362], [982.7, 353.5]], r: 4.8, split: [-0.3, 0.7], tartar: 0.8 },
  { axis: [[972.9, 382.8], [979.4, 379], [983.3, 376.2], [985.6, 372.4]], r: 3.4, tartar: 1 },
  { axis: [[980.5, 394.6], [988, 390.5], [993, 386.8], [996, 381.5]], r: 3.8, chip: [0.6, 1, 1.1], tartar: 0.7 },
  { axis: [[987.5, 409.6], [997.3, 405.2], [1004.8, 399.4], [1009, 390.2]], r: 5, split: [0.25, 0.7], tartar: 0.8 },
  { axis: [[988.5, 424.5], [995.6, 420.7], [1000.1, 417.5], [1002.6, 412.6]], r: 3.6, tartar: 0.9 },
]

/** Ponto do dente: t da raiz à ponta e side de uma borda (-1) à outra. */
function on({ axis, r }: Tooth, t: number, side: number): Pt {
  const [x, y] = spot(axis, t)
  const [[ax, ay], [bx, by]] = [spot(axis, Math.max(0, t - 0.03)), spot(axis, Math.min(1, t + 0.03))]
  const wide = (r * (t < 0.33 ? 0.9 + 0.3 * t : Math.max(0.06, 1 - 0.94 * ((t - 0.33) / 0.67) ** 1.15)) * side * 1.05) / (Math.hypot(bx - ax, by - ay) || 1)
  return [x - (by - ay) * wide, y + (bx - ax) * wide]
}
const LENGTH = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1]
/** Contorno do dente, com a raiz arredondada. */
function outline(tooth: Tooth) {
  const path = new Path2D()
  LENGTH.forEach((t) => path.lineTo(...on(tooth, t, -1)))
  LENGTH.slice().reverse().forEach((t) => path.lineTo(...on(tooth, t, 1)))
  const [[ax, ay], [bx, by]] = [on(tooth, 0, 1), on(tooth, 0, -1)]
  const [dx, dy] = [tooth.axis[0][0] - tooth.axis[1][0], tooth.axis[0][1] - tooth.axis[1][1]]
  path.bezierCurveTo(ax + dx * 0.4, ay + dy * 0.4, bx + dx * 0.4, by + dy * 0.4, bx, by)
  path.closePath()
  return path
}
const FISSURE: Tones = ['rgba(66,40,16,.85)', 'rgba(255,246,214,.6)']
function enamel(pen: Pen, tooth: Tooth, seed: number, clear = 1) {
  const { axis, r, split, chip, tartar = 0.7 } = tooth
  pen.save()
  pen.clip(outline(tooth))
  const [[x, y], [z, w]] = [axis[0], spot(axis, 0.62)]
  const root = pen.createLinearGradient(x, y, z, w)
  root.addColorStop(0, `rgba(66,34,14,${0.55 * tartar})`)
  root.addColorStop(0.3, `rgba(112,68,26,${0.24 * tartar})`)
  root.addColorStop(0.75, 'rgba(150,104,48,0)')
  pen.fillStyle = root
  pen.fillRect(x - 40, y - 40, 80, 80)
  // Estrias do esmalte, de ponta a ponta, e os degraus de crescimento que as cruzam.
  for (let i = 0; i < 6; i++) {
    const side = -0.82 + (i + 0.6 * noise(seed + i)) * 0.3
    const from = 0.04 + 0.24 * noise(seed + i + 20)
    draw(pen, [from, 0.45, 0.66 + 0.24 * noise(seed + i + 40)].map((t) => on(tooth, t, side)), r * (0.1 + 0.07 * noise(seed + i + 60)), i % 3 ? `rgba(92,60,26,${0.34 * clear})` : `rgba(255,247,220,${0.36 * clear})`, 0.3)
  }
  for (let i = 0; i < 3; i++) {
    const t = 0.18 + i * 0.12 + 0.05 * noise(seed + i + 80)
    draw(pen, [on(tooth, t, -1), on(tooth, t + 0.05, 0), on(tooth, t, 1)], r * 0.13, `rgba(80,48,20,${0.24 * clear})`, 0.5)
  }
  if (tartar > 0.65) {
    for (let i = 0; i < 6; i++) stain(pen, on(tooth, 0.05 + 0.15 * noise(seed + i + 90), -0.9 + 1.8 * noise(seed + i + 100)), r * 0.2, r * 0.13, seed + i, i % 2 ? 'rgba(52,34,14,.5)' : 'rgba(158,122,62,.4)', 40)
  }
  // O reflexo frio do lado de trás e o brilho molhado do lado da luz.
  draw(pen, [0.3, 0.55, 0.85].map((t) => on(tooth, t, 0.9)), r * 0.2, `rgba(98,150,146,${0.34 * clear})`, 0.4)
  draw(pen, [0.2, 0.36, 0.56].map((t) => on(tooth, t, -0.44)), r * 0.24, `rgba(255,252,236,${0.72 * clear})`, 0.4)
  draw(pen, [0.68, 0.8, 0.94].map((t) => on(tooth, t, -0.3)), r * 0.14, `rgba(255,252,236,${0.6 * clear})`, 0.4)
  if (split) carve(pen, [0.02, 0.35, 0.7, 1].map((k) => on(tooth, k * split[1], split[0] + 0.24 * (noise(seed + k * 40) - 0.5))), r * 0.17, FISSURE, 0.2)
  if (chip) {
    const [t, side, size] = chip
    const [[ax, ay], [bx, by]] = [on(tooth, t - 0.05, side), on(tooth, t + 0.05, side)]
    flake(pen, on(tooth, t, side * 0.98), size, (Math.atan2(by - ay, bx - ax) * 180) / Math.PI + (side > 0 ? 180 : 0), ['rgba(40,24,10,.9)', '#cdb888'])
  }
  pen.restore()
}
/** Gengiva que abraça a raiz: a bainha escura e o fio molhado na beira dela. */
function gum(pen: Pen, tooth: Tooth) {
  const { axis, r } = tooth
  const [dx, dy] = [axis[0][0] - axis[1][0], axis[0][1] - axis[1][1]]
  const long = Math.hypot(dx, dy) / r
  const collar = (deep: number, wide: number): Pt[] => [-1, -0.55, 0, 0.55, 1].map((k): Pt => {
    const [x, y] = on(tooth, 0.06, k * wide)
    return [x + (dx / long) * deep * (1 - k * k), y + (dy / long) * deep * (1 - k * k)]
  })
  draw(pen, collar(0.42, 1.12), r * 0.42, '#1b0a08', 0.5)
  draw(pen, collar(0.36, 1.02), r * 0.22, '#46201a', 0.4)
  draw(pen, collar(0.3, 0.9).slice(1, 4), r * 0.08, 'rgba(178,120,98,.5)', 0.5)
}
/** Tudo menos os dentes, para a carne e a língua passarem por trás deles. */
export function around(teeth: Tooth[]) {
  const path = new Path2D('M700 100H1200V600H700Z')
  teeth.forEach((tooth) => path.addPath(outline(tooth)))
  return path
}

const FOLD: Tones = ['rgba(12,2,3,.75)', 'rgba(112,46,38,.36)']
/** Entre os dentes de cima, o céu da boca: arcos de carne que vão de um dente ao outro. */
export function upperMouth(pen: Pen) {
  pen.save()
  pen.clip(around(UPPER), 'evenodd')
  for (let i = 0; i < UPPER.length - 1; i++) {
    const [a, b] = [on(UPPER[i], 0.3, -1), on(UPPER[i + 1], 0.3, 1)]
    for (const deep of [0, 3.4, 6.8, 10]) {
      const at = ([x, y]: Pt): Pt => [x - deep * 0.68, y + deep * 0.6]
      const [[ax, ay], [bx, by]] = [at(a), at(b)]
      carve(pen, [[ax, ay], [(ax + bx) / 2 + 1, (ay + by) / 2 - 1.4], [bx, by]], 1.9 - deep * 0.06, FOLD, 0.5)
    }
  }
  pen.restore()
  UPPER.forEach((tooth, i) => {
    enamel(pen, tooth, 100 + i * 131)
    gum(pen, tooth)
  })
}

/** Gengiva de cá e de lá da mandíbula, da articulação ao queixo. */
export const NEAR_GUM: Pt[] = [[903, 326], [914, 342], [926, 355], [939, 368], [953, 380], [964, 392], [975, 406], [985, 420], [989, 428]]
export const FAR_GUM: Pt[] = [[932, 319], [937, 331], [947, 346], [958, 361], [970, 376], [981, 392], [988, 406], [990, 424]]
/** Onde a gengiva de lá termina e os dentes de lá aparecem. */
const FAR_EDGE: Pt[] = [[936, 320], [940, 327], [949, 341], [966, 366], [977, 378], [984, 389], [990, 403], [993, 416], [994, 428]]
/** Tudo o que fica do lado de lá de uma gengiva. */
export function above(gum: Pt[]) {
  const path = new Path2D()
  const beyond: Pt[] = [[1120, 440], [1120, 160], [900, 160]]
  gum.concat(beyond).forEach((p) => path.lineTo(...p))
  path.closePath()
  return path
}
const shifted = (points: Pt[], dx: number, dy: number) => points.map(([x, y]): Pt => [x + dx, y + dy])

const HORNY = ['rgba(18,13,8,.5)', 'rgba(150,130,90,.34)', 'rgba(30,22,13,.5)', 'rgba(176,156,112,.28)']
const SPLIT: Tones = ['rgba(12,9,6,.88)', 'rgba(158,138,98,.5)']
const SCUTE: Tones = ['#120d08', 'rgba(150,132,94,.75)']
/** Placas da mandíbula, com a fibra de cada uma: do ramo ao queixo, e os espinhos de baixo. */
const JAWBONES: [Patch, number, number][] = [
  [[[[915, 358], [928, 374], [944, 393]], [[925, 360], [936, 377], [950, 391]]], 15, 1.3],
  [[[[934, 398], [944, 412], [954, 424]], [[944, 396], [955, 411], [966, 424]]], 18, 1.4],
  [[[[940, 384], [950, 396], [958, 403]], [[948, 386], [956, 393], [964, 403]]], 11, 1.2],
  [[[[956, 406], [966, 418], [974, 430]], [[964, 404], [974, 416], [982, 430]]], 13, 1.2],
  [[[[960, 430], [968, 436], [972, 442]], [[978, 430], [984, 433], [982, 440]]], 11, 1.2],
  [[[[912, 404], [920, 401], [928, 400]], [[912, 405], [922, 410], [934, 411]]], 11, 1.1],
  [[[[935, 438], [945, 431], [951, 428]], [[935, 439], [946, 443], [962, 440]]], 13, 1.1],
]
/** Bordas das placas da mandíbula: [largura, pontos]. */
const PLATES: [number, Pt[]][] = [
  [2.2, [[907, 360], [915, 371], [926, 381], [934, 393], [943, 401]]], [2, [[926, 366], [936, 379], [945, 388], [954, 402]]], [1.9, [[943, 401], [949, 409], [957, 414], [966, 426]]], [1.7, [[954, 402], [960, 407], [962, 414], [969, 420]]],
  [1.8, [[930, 397], [926, 402], [928, 409]]], [1.8, [[953, 425], [957, 431], [963, 435], [966, 442]]], [1.6, [[966, 426], [972, 431], [980, 432], [987, 430]]], [1.5, [[969, 420], [974, 425], [972, 431]]], [1.5, [[912, 366], [907, 375], [909, 384]]],
]
const JAW_CRACKS: [number, Pt[]][] = [
  [1.2, [[944, 414], [948, 416], [951, 421], [957, 423]]], [1, [[958, 410], [963, 412], [964, 417], [970, 423]]], [1, [[922, 372], [928, 378], [928, 384], [935, 390]]], [0.9, [[917, 402], [922, 404], [926, 408]]],
  [0.9, [[941, 436], [947, 436], [951, 440], [957, 439]]], [0.8, [[950, 393], [953, 398], [951, 402]]], [0.9, [[971, 434], [975, 437], [974, 441]]], [0.8, [[948, 416], [947, 421]]],
]
const JAW_PITS: [number, number, number][] = [
  [944, 383, 1.2], [950, 393.5, 1], [957, 402, 1.3], [963, 413, 1.4], [969, 422, 1.2], [975, 431, 1], [935, 374, 1.1], [926, 363.5, 1], [916, 361, 0.8], [981, 434, 0.9], [952, 417, 0.9], [940, 406, 0.8], [960, 433, 0.9], [920, 404, 0.8], [944, 438, 0.9],
]
const JAW_FLAKES: [number, number, number, number][] = [
  [920, 401, 1.6, -26], [915, 407, 1.4, 200], [924, 411, 1.9, 192], [943, 415, 2, 236], [950, 425.5, 1.6, 236], [944, 432, 1.8, -34], [941, 441, 1.6, 206], [952, 444.6, 2, 184], [968, 443.6, 1.8, 176], [981, 439.5, 1.7, 150], [893, 379.6, 1.6, 206], [917, 389, 1.7, 232],
]
export function lowerMouth(pen: Pen) {
  // Bochecha e assoalho da boca: couro dobrado atrás, carne entre as duas gengivas.
  ribs(pen, [[884, 300], [896, 316], [903, 334], [906, 352]], [[862, 318], [872, 336], [888, 352], [904, 368]], 6, 3.4, ['rgba(8,6,4,.55)', 'rgba(82,70,48,.3)'], 210)
  weave(pen, [[[906, 324], [922, 344], [946, 368], [968, 390], [986, 418]], [[930, 322], [942, 344], [960, 366], [976, 388], [988, 410]]], 13, 340, 3, ['rgba(52,14,14,.62)', 'rgba(20,6,6,.6)', 'rgba(84,30,28,.42)'])
  pen.save()
  pen.clip(around(LOWER), 'evenodd')
  pen.clip(around(BEYOND), 'evenodd')
  ribs(pen, FAR_GUM.slice(0, 7), shifted(FAR_GUM, -5, 3.6).slice(0, 7), 18, 1.5, ['rgba(12,2,3,.7)', 'rgba(92,36,30,.45)'], 400)
  ribs(pen, shifted(NEAR_GUM, 3.4, -2.4), shifted(NEAR_GUM, -1.4, 2.8), 20, 1.5, FOLD, 470)
  // O molhado das gengivas, em pedaços, entre um dente e outro.
  for (let i = 0; i < 9; i++) {
    const [u, far] = [(i + 0.3 * noise(i + 500)) / 9, (i + 0.4 * noise(i + 520)) / 9]
    draw(pen, [0, 0.035, 0.07].map((k) => spot(shifted(NEAR_GUM, 1.4, -1), u + k)), 1.2, 'rgba(196,110,96,.5)', 0.5)
    draw(pen, [0, 0.04, 0.08].map((k) => spot(shifted(FAR_GUM, 2.6, -1.6), far + k)), 1.3, 'rgba(176,84,74,.5)', 0.5)
  }
  pen.restore()

  JAWBONES.forEach(([patch, count, width], i) => weave(pen, patch, count, 600 + i * 71, width, HORNY))
  PLATES.forEach(([width, points]) => carve(pen, points, width, SCUTE, 0.4))
  JAW_CRACKS.forEach(([width, points]) => carve(pen, points, width, SPLIT, 0.2))
  JAW_PITS.forEach(([x, y, size]) => pit(pen, [x, y], size, ['#0d0a06', 'rgba(170,150,108,.6)']))
  JAW_FLAKES.forEach(([x, y, size, turn]) => flake(pen, [x, y], size, turn, ['#0e0a07', 'rgba(146,126,86,.4)']))
  for (let i = 0; i < 46; i++) {
    const [u, v] = [noise(i * 3 + 700), noise(i * 3 + 701)]
    pit(pen, [918 + 52 * u + 8 * v, 366 + 62 * u + 14 * (v - 0.5) + 8 * v], 0.4 + 0.45 * noise(i * 3 + 702), ['rgba(12,9,6,.62)', 'rgba(158,138,98,.36)'])
  }
  // Terra presa entre as placas, quinas gastas no alto e o reflexo dos cristais por baixo do queixo.
  for (const [x, y, rx, ry, turn] of [[930, 386, 8, 2, 46], [950, 408, 8, 2.2, 48], [926, 404, 5, 2.4, 20], [957, 432, 6, 2.2, 30], [972, 428, 4, 2.4, 60], [946, 398, 5, 2, 50], [913, 374, 3, 6, -10]]) {
    stain(pen, [x, y], rx, ry, x, 'rgba(104,78,40,.42)', turn, 0.7)
  }
  for (const [width, points] of [[1.7, [[936, 398], [943, 407], [951, 419], [958, 423]]], [1.5, [[943, 385], [949, 392], [955, 396]]], [1.4, [[912, 403.6], [919, 400.4], [926, 398]]], [1.4, [[935, 437], [943, 432], [950, 428]]], [1.2, [[913, 378], [918, 386], [925, 394]]]] as [number, Pt[]][]) {
    draw(pen, points, width, 'rgba(196,176,130,.6)', 0.5)
  }
  for (const [width, points] of [[2.6, [[942, 443], [954, 444], [965, 442]]], [2.6, [[968, 443], [979, 440], [988, 431]]], [2, [[915, 408], [924, 411], [936, 412], [943, 420]]], [2, [[891, 379], [902, 383], [914, 386]]]] as [number, Pt[]][]) {
    draw(pen, points, width, 'rgba(70,132,130,.16)', 0.5)
  }
  pen.save()
  pen.clip(above(FAR_EDGE))
  BEYOND.forEach((tooth, i) => enamel(pen, tooth, 1400 + i * 131, 0.75))
  pen.restore()
  LOWER.forEach((tooth, i) => {
    enamel(pen, tooth, 2600 + i * 131, 0.85)
    gum(pen, tooth)
  })
}
/** Papo: pregas de couro em volta da goela, cada uma com o dorso aceso. */
export function gullet(pen: Pen) {
  for (let i = 0; i < 9; i++) {
    const [x, y] = [838 + i * 10.5, 268 + i * 11]
    const reach = 46 - i * 2.6
    carve(pen, [[x + reach * 0.62, y - reach * 0.72], [x + reach * 0.2, y - 2], [x - 8, y + reach * 0.42], [x - 22, y + reach * 0.62]], 3.4 - i * 0.16, ['rgba(6,3,3,.75)', 'rgba(92,60,46,.42)'], 0.5)
  }
  for (let i = 0; i < 28; i++) stain(pen, [836 + 84 * noise(i + 800), 262 + 92 * noise(i + 840)], 1.6, 0.8, i, i % 2 ? 'rgba(98,68,50,.3)' : 'rgba(8,4,4,.5)', 50)
}
