import type { Pt } from '../../battle/art'
import { bent, depthIn, grit, relief, type Crack, type Solid } from './gorgeRelief'
import { FACE, lineAt } from './layout'

// Contorno irregular de tantos lados, girado turn graus.
const ring = (cx: number, cy: number, rx: number, ry: number, seed: number, sides = 9, turn = 0) => Array.from({ length: sides }, (_, i): Pt => {
  const a = (i / sides) * 2 * Math.PI + (grit(i * 1.7, seed, 3) * 2.7) / sides
  const k = 0.94 + grit(i * 2.3, seed + 0.5, 9) * 0.24
  const [x, y, t] = [rx * k * Math.cos(a), ry * k * Math.sin(a), (turn * Math.PI) / 180]
  return [cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)]
})

/*
 * Sólidos da garganta, do fundo para a frente. A altura 0 é a parede por onde a água desce; o que vem para quem olha é
 * positivo. Medidas em px do quadro, tiradas a olho das proporções do lugar.
 */
const SHEET: [number, number, number] = [15, 34, 4]
// Nicho do fundo, que fecha os vãos entre os planos.
const NICHE: Solid[] = [
  { poly: [[822, 444], [860, 458], [940, 470], [1010, 466], [1052, 490], [1060, 516], [1050, 552], [1034, 590], [1030, 640], [960, 640], [908, 610],
    [850, 560], [796, 510], [804, 490]], h: -16, tilt: [0, 0.02], crag: 2, cell: SHEET, tone: 0.18 },
]
const FACES: Solid[] = [
  // Pedras escuras atrás da soleira, com a fresta por onde o rio passa entre elas.
  { poly: [[911, 463], [919, 457], [929, 456], [936, 459.5], [940, 466], [942, 473], [930, 476], [920, 474]], h: -26, tilt: [0.02, 0.3],
    round: 4, crag: 2.4, cell: [12, 8, -12], warm: 0.35, tone: 0.42 },
  { poly: [[952, 475], [951, 466], [955, 460], [963, 457.5], [976, 457], [1004, 460], [1008, 474], [984, 480]], h: -26, tilt: [0, 0.3],
    round: 4, crag: 2.6, cell: [13, 8, -12], warm: 0.4, tone: 0.45 },
  { poly: [[958, 474], [963, 463], [976, 459.5], [990, 463], [996, 474]], h: -19, tilt: [0.1, 0.3], round: 5, crag: 1, cell: [9, 6, 0],
    warm: 0.45, tone: 0.45 },
  // Paredão inclinado da esquerda: a ponta de cima, a laje lisa que espelha o céu e a sombra que vai até a rampa.
  { poly: [[818, 440], [834, 443], [852, 455], [866, 470], [872, 494], [856, 500], [838, 482]], h: -7, tilt: [-0.15, 0.2],
    crag: 1.4, cell: [9, 26, -40], tone: 0.42 },
  { poly: [[794, 490], [826, 504], [860, 530], [890, 552], [920, 580], [914, 612], [890, 594], [850, 558], [804, 522]], h: -7, tilt: [-0.12, 0.24],
    crag: 0.9, cell: [40, 13, 42], warm: 0.3, tone: 0.26, grain: [42, 0.35] },
  { poly: [[828, 503], [846, 492], [866, 488], [884, 505], [904, 522], [924, 534], [920, 584], [900, 566], [884, 550], [856, 530]],
    h: 0, tilt: [-0.42, 0.26], round: 1.6, crag: 1, cell: [34, 44, 10], tone: 0.36, grain: [84, 0.35] },
  // Ombro à esquerda da queda: teto que avança sobre a laje lisa.
  { poly: [[854, 460], [874, 458], [898, 462], [920, 466], [940, 474], [932, 486], [927, 502], [925, 522], [922, 541], [908, 534], [894, 519],
    [878, 501], [866, 491], [859, 478]], h: 7, tilt: [-0.04, -0.12], round: 7, crag: 1.3, cell: [17, 30, 8],
    warm: 0.66, stain: 0.7, tone: 0.42, grain: [88, 0.5] },
  { poly: [[858, 472], [874, 474], [886, 480], [890, 500], [880, 503], [866, 492]], h: 6, tilt: [0.25, -0.2], round: 3, crag: 0.8, cell: [9, 26, 6],
    tone: 0.42, grain: [88, 0.4] },
  // Parede da direita: funda e lisa sob o teto, o pilar e o pano rachado.
  { poly: [[962, 502], [986, 500], [1014, 498], [1016, 566], [992, 570], [972, 566], [960, 548]], h: -13, tilt: [-0.04, 0.12],
    crag: 3, cell: [23, 11, -7], tone: 0.2, grain: [94, 0.25] },
  { poly: [[1012, 496], [1034, 493], [1052, 490], [1060, 512], [1053, 546], [1040, 574], [1032, 596], [1012, 584]], h: -7, tilt: [0.02, 0.06],
    crag: 2.8, cell: [11, 27, 3], warm: 0.34, tone: 0.26, grain: [92, 0.4] },
  { poly: [[1007, 498], [1015, 497], [1017, 540], [1016, 572], [1008, 570], [1010, 540]], h: -3, tilt: [0.2, 0],
    round: 3, crag: 1, cell: [9, 20, 0], warm: 0.5, tone: 0.44 },
  // Rocha lavada ao pé da queda, à direita.
  { poly: [[958, 562], [967, 552], [976, 562], [983, 584], [986, 610], [956, 612]], h: 1, tilt: [-0.12, 0.12],
    round: 5, crag: 1.2, cell: [7, 24, 4], warm: 0.15, tone: 0.36, grain: [88, 0.6] },
  // Pedra em que o véu da esquerda bate.
  { poly: [[914, 606], [915, 599], [919, 595], [925, 595], [929, 599], [930, 607]], h: 6, tilt: [0, 0.2], round: 4, crag: 1, cell: [7, 7, 20],
    warm: 0.4, tone: 0.34 },
  // Blocos caídos, empilhados à direita.
  { poly: [[976, 566], [998, 562], [1022, 566], [1030, 584], [1012, 596], [988, 590]], h: -4, tilt: [0.05, 0.2],
    round: 2, crag: 3.4, cell: [13, 8, 28], warm: 0.36, tone: 0.27 },
  { poly: [[978, 592], [1000, 587], [1026, 576], [1026, 592], [1004, 603], [982, 608]], h: 3, tilt: [0.05, 0.55],
    round: 2, crag: 1, cell: [20, 9, -18], warm: 0.5, tone: 0.34 },
  { poly: [[1000, 600], [1020, 590], [1032, 598], [1030, 622], [1010, 616]], h: 5, tilt: [0.1, 0.2], round: 4, crag: 1.4, cell: [12, 10, 20],
    warm: 0.5, tone: 0.3 },
  { poly: [[961, 607], [972, 601], [992, 602], [1003, 608], [1000, 626], [984, 633], [966, 630], [959, 619]], h: 9, tilt: [0, 0.16],
    round: 6, crag: 1.3, cell: [18, 11, -8], warm: 0.6, tone: 0.3 },
  { poly: [[985, 616], [999, 605], [1014, 607], [1026, 616], [1028, 634], [1014, 646], [996, 645], [984, 634]], h: 12, tilt: [0.02, 0.18],
    round: 9, crag: 0.9, cell: [22, 16, 12], warm: 0.66, tone: 0.32 },
]
const SILL: Solid[] = [
  // Teto quebrado à direita da soleira.
  { poly: [[970, 500], [984, 494], [998, 483], [1010, 479], [1014, 490], [1012, 502], [992, 503], [972, 506]], h: 7, tilt: [0.02, -0.1],
    round: 3, crag: 1.8, cell: [12, 7, -14], warm: 0.76, tone: 0.46 },
  // Soleira: o granito polido por cima do qual o rio passa, e a rampa que sobe à direita.
  { poly: [[855, 462], [866, 458], [882, 459], [902, 462], [924, 466], [942, 474], [938, 482], [916, 477], [896, 474], [874, 472], [858, 470]],
    h: 0, tilt: [0.02, 0.85], round: 3, crag: 0.9, cell: [20, 7, 10], warm: 0.95, tone: 0.46, grain: [18, 0.35] },
  { poly: [[934, 475], [960, 473], [984, 470], [1004, 464], [1012, 464], [1004, 478], [994, 490], [982, 498], [972, 502], [956, 492], [938, 486]],
    h: 1, tilt: [0.05, 0.8], round: 3, crag: 0.5, cell: [26, 9, -12], warm: 1.1, tone: 0.54, grain: [100, 0.3] },
  { poly: [[984, 471], [1000, 461], [1014, 456], [1023, 458], [1020, 465], [1006, 474], [996, 482], [990, 478]], h: 5, tilt: [0.1, 0.7],
    round: 2, crag: 1.6, cell: [13, 6, -30], warm: 1, tone: 0.5 },
]
const CRACKS: Crack[] = [
  // Sob a laje lisa, a sombra diagonal que a separa da rampa.
  [[[826, 507], [856, 533], [888, 555], [919, 585]], 1.5, 7],
  [[[838, 519], [866, 541], [892, 566]], 0.8, 2.4],
  [[[866, 492], [880, 505], [898, 522], [922, 540]], 1.6, 5],
  [[[898, 464], [902, 480], [900, 500], [903, 516]], 0.8, 2.6],
  [[[912, 468], [918, 482], [917, 508]], 0.7, 2.2],
  [[[872, 462], [873, 478], [878, 496]], 0.7, 2],
  // Sulcos da soleira, por onde os fios do inverno correm.
  [[[949, 472], [953, 478], [951, 486], [949, 493]], 2.2, 2.6],
  [[[941, 473], [933, 479], [929, 486]], 1.4, 2],
  // Vão entre a soleira e a rampa da direita.
  [[[1020, 467], [1004, 477], [994, 487], [984, 496]], 1.5, 6],
  [[[970, 505], [990, 505], [1014, 502], [1046, 496]], 1.8, 5],
  [[[974, 536], [992, 531], [1008, 534]], 0.8, 2.6],
  [[[968, 552], [988, 549], [1008, 553]], 0.9, 2.6],
  [[[1026, 500], [1028, 530], [1024, 566]], 0.8, 3],
  [[[1040, 498], [1041, 528], [1036, 552]], 0.7, 2.6],
  [[[970, 566], [994, 564], [1020, 566]], 1.3, 5],
  [[[966, 604], [985, 598], [1004, 604]], 1.2, 4],
  [[[958, 632], [984, 635], [1002, 647], [1026, 646]], 1.8, 6],
  [[[1000, 610], [998, 628]], 1, 3],
]

/**
 * Degrau de cima, visto de baixo: o rio chega por uma fresta da mata, espalha-se numa laje baixa, cai um degrau curto e
 * escorre para trás da soleira. As pontas das lajes entram nas margens, sob a franja de mato.
 */
const STEP: Solid[] = [
  // Ao fundo, a fresta: o chão do rio entre duas pedras da margem.
  { poly: [[922, 440], [925, 431], [942, 430.5], [944, 440]], h: -40, tilt: [0, 0.6], crag: 0.8, cell: [9, 3, 4], warm: 0.6, tone: 0.32 },
  { poly: [[906, 438], [912, 432.5], [920, 430.5], [927, 432], [928.5, 436], [925, 440]], h: -36, tilt: [0.05, 0.35],
    round: 2.4, crag: 1.2, cell: [8, 5, 12], warm: 0.5, tone: 0.34 },
  { poly: [[939, 440], [939.5, 434], [946, 430], [956, 430.5], [966, 434], [968, 440]], h: -36, tilt: [-0.02, 0.35],
    round: 2.6, crag: 1.2, cell: [9, 5, -10], warm: 0.5, tone: 0.34 },
  { poly: [[886, 449], [904, 450], [930, 451], [958, 449], [980, 452], [984, 466], [960, 474], [926, 474], [898, 468], [884, 460]],
    h: -29, tilt: [0.03, 0.42], round: 1.5, crag: 1.5, cell: [17, 6, 14], warm: 0.72, tone: 0.42, grain: [28, 0.35] },
  { poly: [[888, 441], [912, 441], [938, 442], [966, 440], [976, 446], [964, 452], [938, 453.5], [908, 452.5], [886, 450]], h: -29, tilt: [0, -0.12],
    round: 1.2, crag: 1.8, cell: [8, 9, -6], warm: 0.55, tone: 0.36, grain: [88, 0.45] },
  { poly: [[884, 441], [894, 435.5], [910, 434], [928, 435], [944, 433.5], [962, 435], [976, 439], [972, 444], [946, 444.5], [920, 445.5],
    [900, 445], [886, 446]],
    h: -30, tilt: [0.02, 0.7], round: 1.6, crag: 1.1, cell: [19, 4, 5], warm: 0.84, tone: 0.42, grain: [6, 0.35] },
  { poly: ring(955, 444.5, 7, 4.4, 71, 7, -8), h: -26, tilt: [0.05, 0.4], round: 2.6, crag: 0.9, cell: [8, 5, 14], warm: 0.6, tone: 0.42 },
  { poly: ring(901, 449.5, 5, 3.4, 72, 6, 10), h: -26, tilt: [0.05, 0.4], round: 2, crag: 0.8, cell: [6, 5, 0], warm: 0.62, tone: 0.42 },
  { poly: ring(947, 456, 7.5, 2.8, 74, 7, 8), h: -26, tilt: [0.05, 0.4], round: 1.8, crag: 0.8, cell: [7, 4, 10], warm: 0.66, tone: 0.42 },
]
const BED: Solid[] = [
  // Leito, do poço à borda do quadro, e a margem direita.
  { poly: [[908, 606], [962, 606], [1000, 636], [1026, 640], [1040, 654], [1030, 672], [1004, 684], [974, 694], [950, 710], [938, 724], [866, 724],
    [886, 704], [926, 684], [936, 664], [946, 642]], h: -2, tilt: [0, 0.5], round: 1, crag: 2.6, cell: [15, 8, 14], warm: 0.5, tone: 0.34 },
  { poly: [[962, 652], [986, 652], [1014, 658], [1010, 668], [980, 666], [964, 664]], h: 1, tilt: [0.05, 0.7],
    round: 1.5, crag: 0.4, cell: [30, 8, 8], warm: 0.95, tone: 0.5, grain: [10, 0.3] },
]
/** Bloco: [x, y, raio, raio, lados, giro, quanto é rosado, brilho do topo, quanto do alto é face virada para o céu (0 = seixo redondo)]. */
type Block = [number, number, number, number, number, number, number, number, number]
/** A face que cai na água, escura, e o topo que pega o céu; o seixo redondo é um domo só. */
const rolled = ([x, y, rx, ry, sides, turn, warm, lit, flat]: Block, seed: number): Solid[] => {
  const cell: [number, number, number] = [Math.min(rx, 13) * 0.95, ry * 1.1, turn * 1.5 + 12]
  const body: Solid = {
    poly: ring(x, y, rx, ry, seed, sides, turn), h: 2 + ry * 0.45, tilt: [0.05, flat ? 0.02 : 0.22], round: ry * (flat ? 0.4 : 0.85),
    crag: ry * (flat ? 0.2 : 0.09), cell, warm: warm - 0.06, stain: 0.3, tone: lit * (flat ? 0.66 : 0.92), grain: [80, 0.25],
  }
  if (!flat) return [body]
  return [body, {
    poly: ring(x + rx * 0.05, y - ry * (1 - flat) * 0.92, rx * 0.88, ry * flat, seed + 0.5, sides, turn), h: 2.4 + ry * 0.45,
    tilt: [grit(seed * 2.7, 4, 7) * 0.4, 0.6], round: ry * 0.22, crag: ry * 0.12, cell, warm: warm + 0.1, stain: 0.2, tone: lit, grain: [14, 0.25],
  }]
}
// Blocos na frente da água, do fundo para a frente: três grandes, que mandam no curso do rio, e os médios encaixados neles.
export const BLOCKS: Block[] = [
  [972, 632.5, 9.5, 4, 6, -7, 0.46, 0.36, 0.5], [957.5, 631.5, 4.8, 3.6, 8, 0, 0.92, 0.66, 0], [988, 640, 8, 7, 5, 14, 0.55, 0.36, 0.45],
  [977, 645, 8, 6.4, 6, -18, 0.6, 0.4, 0.55], [963, 643.5, 11, 4.4, 6, 9, 0.86, 0.54, 0.6], [1001, 648, 8.5, 5.6, 7, -10, 0.6, 0.4, 0.5],
  [1014, 660, 6, 5, 6, 10, 0.66, 0.42, 0], [969, 660, 6.6, 9, 6, 16, 0.55, 0.38, 0.4],
  [988, 671, 23, 12.5, 7, -5, 0.6, 0.44, 0.42], [953, 657.5, 14.5, 9.6, 6, 5, 0.74, 0.5, 0.5], [970, 677, 8, 6, 5, 24, 0.5, 0.34, 0.45],
  [956, 681, 7.5, 5, 7, -12, 0.55, 0.36, 0], [935, 679, 8.6, 6.4, 9, 6, 0.42, 0.32, 0], [975, 690.5, 13, 5.4, 6, -6, 0.75, 0.44, 0.6],
  [959, 689.5, 12, 4, 6, 4, 0.88, 0.54, 0.66], [949, 694.5, 5.4, 3.6, 6, -15, 0.5, 0.36, 0.5],
  [939, 704, 17.5, 11, 8, -9, 0.84, 0.54, 0.5], [915, 706.5, 6.4, 3.6, 7, 8, 0.66, 0.44, 0], [893, 709.5, 7.4, 3.4, 5, -6, 0.96, 0.62, 0.6],
  [925, 721, 20, 7, 7, -4, 0.75, 0.5, 0.56], [900, 720.5, 6, 3.4, 8, 0, 0.6, 0.4, 0],
]
/*
 * Seixos do leito, atrás da água: a vazão da estação decide quantos aparecem. Seguem o curso, [x, y, meia largura], miúdos
 * em maioria, com alguns do tamanho de um bloco pequeno.
 */
const COURSE: [number, number, number][] = [
  [946, 630, 11], [957, 640, 12], [955, 652, 13], [948, 664, 13], [943, 676, 14], [934, 688, 15], [918, 699, 15], [900, 709, 18], [882, 720, 20],
]
const SHORE = FACE.slice(6).map(([x, y]): Pt => [y, x])
const pebbles = () => Array.from({ length: 130 }, (_, k): Block => {
  const rnd = (n: number) => 0.5 + grit(k * 3.37 + n * 11.3, n * 5.1, 151, 1) / 2
  const [x, y, half] = COURSE[k % COURSE.length]
  const r = 1.2 + 4 * rnd(1) ** 3
  const at = y + (rnd(3) - 0.5) * 14
  const wide = r * (1.1 + rnd(4) * 0.7)
  return [
    Math.max(lineAt(SHORE, at) + wide + 1, x + (rnd(2) * 2 - 1) * half * 1.2), at, wide, r * (0.62 + rnd(5) * 0.25), 5 + (k % 4), (rnd(6) - 0.5) * 50,
    0.45 + rnd(7) * 0.55, 0.36 + rnd(8) * 0.36, k % 3 ? 0 : 0.5,
  ]
}).sort((a, b) => a[1] - b[1])

// Cada grupo numera as suas sementes: acrescentar pedra a um não muda as facetas dos outros.
const from = (seed: number, list: Solid[]) => list.map((solid, k): Solid => ({ ...solid, seed: seed + k }))
const SOLIDS = [...from(0, NICHE), ...from(40, STEP), ...from(2, FACES), ...from(20, BED), ...from(22, SILL)]
const SEED = 11
const [, , SLAB, RAMP] = SILL
const hides = (solids: Solid[], x: number, y: number) => Math.max(...solids.map(({ poly }) => depthIn(poly, x, y)))
/** Quanto (x, y) está escondido pela soleira e pelas pedras escuras dela: positivo atrás, negativo à vista. */
export const behindSill = (x: number, y: number) => hides([...FACES.slice(0, 3), ...SILL], ...bent(x, y, SEED))
/** Idem para a água que corre sobre a laje da soleira: aí quem esconde são as pedras em volta dela. */
export const besideSill = (x: number, y: number) => {
  const p = bent(x, y, SEED)
  return Math.max(hides([RAMP], ...p), Math.min(hides(FACES.slice(0, 3), ...p), -hides([SLAB], ...p)))
}
export const wallField = () => relief([792, 424, 1066, 724], SOLIDS, CRACKS, SEED)
export const blockField = () => relief([862, 590, 1030, 724], from(2, BLOCKS.flatMap((b, k) => rolled(b, k + 2))), [], 47, 0.4)
export const pebbleField = () => relief([862, 622, 976, 724], pebbles().flatMap((b, k) => rolled(b, k + 200)), [], 53, 0.25)
