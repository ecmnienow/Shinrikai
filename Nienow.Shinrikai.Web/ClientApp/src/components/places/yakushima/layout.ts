import { noise, type Pt } from '../../battle/art'

/**
 * Medidas, contornos e cores comuns às partes de Yakushima. A vista é a do mirante da Senpiro-no-taki (千尋の滝), que olha
 * para o norte: à esquerda desce a laje de granito do flanco leste do Mocchomu-dake, tomada por mata em manchas; no
 * fundo do vale em V, à direita do centro, o Tainokawa cai 60 m num paredão escuro; à direita sobe a encosta leste.
 * Os contornos seguem as proporções de uma foto do mirante, em px do quadro de 1280 x 720.
 */
export { FADE_MS, on, SEASONS, type Season } from '../season'

export const W = 1280
export const H = 720

// Cumeadas, da mais distante à mais próxima: o morro do fundo, o morro das lajes ao norte, a encosta direita e a esquerda.
export const FAR_LINE: Pt[] = [[640, 262], [655, 257], [675, 246], [695, 237], [725, 230], [755, 232], [785, 234], [810, 240]]
export const BACK_LINE: Pt[] = [[700, 288], [725, 272], [760, 247], [800, 230], [840, 227], [880, 210], [910, 200], [960, 192], [1010, 161], [1040, 157], [1090, 150], [1140, 125], [1200, 95], [1280, 65]]
export const RIGHT_LINE: Pt[] = [[800, 352], [845, 344], [890, 328], [935, 318], [980, 308], [1030, 285], [1080, 260], [1140, 238], [1210, 206], [1280, 175]]
export const LEFT_LINE: Pt[] = [[0, -120], [110, -62], [170, -26], [205, 0], [245, 28], [282, 62], [318, 80], [360, 95], [400, 116], [440, 140], [480, 162], [520, 182], [560, 210], [600, 227], [640, 248], [675, 272], [720, 295], [760, 317], [800, 345], [845, 382], [885, 420], [900, 440]]

/*
 * Laje de granito da esquerda, por trechos nus. FACE é a borda de baixo e da direita da encosta (o pé da laje, junto do
 * rio), da crista da mata até o rio; tudo à esquerda dela é a encosta esquerda.
 */
export const FACE: Pt[] = [[900, 440], [862, 462], [830, 470], [800, 486], [785, 500], [805, 520], [850, 555], [890, 590], [910, 605], [945, 642], [935, 665], [925, 685], [885, 706], [872, 722]]
export const SLABS: Record<string, Pt[]> = {
  // Ombro do alto, à esquerda.
  shoulder: [[134, 140], [158, 142], [176, 160], [204, 172], [222, 164], [262, 168], [296, 182], [288, 194], [258, 196], [262, 220], [272, 256], [258, 262], [222, 250], [188, 232], [160, 216], [156, 188], [146, 162]],
  // Laje principal de cima: a faixa mais clara do quadro.
  upper: [[322, 240], [345, 241], [380, 268], [404, 292], [440, 312], [441, 296], [420, 270], [400, 248], [382, 218], [418, 230], [462, 245], [478, 265], [492, 285], [508, 306], [522, 324], [540, 360], [562, 402], [560, 413], [536, 396], [505, 372], [484, 380], [462, 372], [430, 360], [410, 345], [402, 322], [390, 300], [350, 262]],
  // Laje lisa e arroxeada, na sombra.
  dusk: [[240, 386], [280, 377], [320, 388], [370, 387], [388, 415], [382, 455], [396, 498], [350, 485], [277, 478], [270, 462], [247, 432]],
  // Tiras do meio, entre os arbustos, paralelas à crista.
  strips: [[540, 265], [562, 272], [585, 287], [612, 304], [640, 325], [655, 345], [672, 362], [692, 390], [706, 410], [726, 432], [746, 452], [773, 488], [758, 486], [735, 464], [702, 436], [670, 415], [660, 382], [640, 356], [620, 344], [590, 318], [566, 300], [548, 284]],
  // A laje grande de baixo, listrada de escorridos, até o rio.
  main: [[597, 445], [604, 420], [622, 412], [642, 414], [668, 438], [695, 460], [728, 494], [760, 520], [805, 556], [850, 582], [890, 611], [943, 645], [935, 665], [925, 685], [885, 706], [872, 722], [520, 722], [470, 650], [420, 660], [384, 640], [392, 606], [430, 590], [444, 566], [420, 512], [434, 516], [470, 556], [492, 596], [530, 597], [516, 556], [518, 500], [492, 462], [487, 446], [530, 458], [556, 486], [594, 496]],
  // Rampa lisa e rosada à direita, entre a tira de arbustos e o paredão da cachoeira.
  ramp: [[785, 500], [805, 520], [850, 555], [890, 590], [910, 605], [945, 642], [912, 632], [868, 598], [842, 570], [808, 536], [788, 516]],
}
// Tiras e ilhas de mata que crescem por cima da laje grande.
export const THICKETS: Pt[][] = [
  [[642, 490], [672, 508], [700, 540], [716, 562], [712, 592], [690, 580], [668, 552], [652, 520]],
  [[722, 476], [752, 498], [792, 540], [842, 572], [880, 604], [912, 632], [880, 616], [838, 590], [800, 562], [762, 530], [732, 500]],
  [[604, 590], [628, 580], [652, 590], [664, 618], [662, 644], [634, 640], [610, 622]],
  [[672, 596], [694, 590], [710, 612], [704, 632], [682, 626]],
  [[596, 330], [622, 352], [650, 384], [668, 416], [650, 420], [628, 400], [606, 372], [590, 346]],
]

// Lajes menores da encosta direita e do morro do norte.
export const RIGHT_SLABS: Pt[][] = [
  [[1110, 494], [1122, 480], [1138, 474], [1152, 471], [1154, 478], [1132, 492], [1120, 506], [1112, 508]],
  [[1280, 434], [1264, 444], [1246, 454], [1235, 454], [1230, 474], [1214, 490], [1200, 500], [1180, 526], [1160, 552], [1166, 558], [1186, 546], [1200, 534], [1226, 518], [1246, 498], [1252, 482], [1280, 462]],
]
export const BACK_SLABS: Pt[][] = [
  [[755, 288], [775, 272], [800, 262], [828, 250], [830, 256], [806, 272], [780, 284], [760, 292]],
  [[812, 287], [830, 272], [858, 261], [866, 268], [864, 276], [844, 288], [824, 291]],
  [[874, 282], [888, 270], [908, 260], [922, 268], [934, 256], [942, 266], [946, 280], [930, 278], [912, 288], [890, 290]],
  [[968, 291], [980, 276], [988, 254], [1002, 244], [1012, 256], [1034, 252], [1040, 266], [1060, 262], [1078, 252], [1082, 258], [1062, 270], [1040, 282], [1010, 300], [980, 311], [972, 302]],
]

/*
 * Garganta: o paredão escuro onde a água cai (wall, o anfiteatro inteiro), o pano da queda (left e right são as suas
 * bordas, de cima para baixo), o degrau de cima (step) e o rio, do poço à borda do quadro, por eixo [x, y, meia largura].
 */
export const GORGE = {
  wall: [[825, 450], [842, 452], [862, 460], [900, 464], [938, 472], [1002, 466], [1020, 458], [1050, 486], [1058, 512], [1050, 548], [1034, 580], [1022, 620], [1010, 640], [950, 645], [910, 606], [885, 580], [850, 552], [806, 520], [800, 494]] as Pt[],
  left: [[936, 476], [928, 482], [924, 500], [921, 535], [916, 570], [912, 606]] as Pt[],
  right: [[1000, 472], [986, 480], [974, 494], [966, 512], [962, 545], [960, 580], [960, 612]] as Pt[],
  step: [[902, 437], [922, 434], [945, 434], [942, 446], [934, 456], [926, 462], [916, 452]] as Pt[],
  pool: [936, 616] as Pt,
  river: [[936, 618, 24], [950, 634, 12], [948, 648, 10], [940, 660, 9], [930, 672, 11], [924, 686, 12], [908, 698, 14], [890, 710, 18], [874, 724, 24]] as [number, number, number][],
}

/** y do contorno line em x (polilinha), prolongado reto fora das pontas. */
export const lineAt = (line: Pt[], x: number) => {
  const k = line.findIndex(([px]) => px >= x)
  const i = k < 0 ? line.length - 1 : Math.max(1, k)
  const [[x0, y0], [x1, y1]] = [line[i - 1], line[i]]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}
/** Ponto dentro do polígono (paridade dos cruzamentos de um raio para a direita). */
export const inside = (poly: Pt[], [x, y]: Pt) => {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [poly[i], poly[j]]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
// Encosta esquerda inteira (mata e laje), como polígono.
export const LEFT: Pt[] = [...LEFT_LINE, ...FACE.slice(1), [0, 722]]

/*
 * Tamanho das copas (raio, em px) em cada encosta: a perspectiva da mata. As da crista são miúdas; as do pé do mirante,
 * à esquerda e embaixo, têm porte de árvore inteira.
 */
export const crownAt = {
  left: ([x, y]: Pt) => 6 + 17 * Math.min(1, Math.max(0, (y + 60 - x * 0.42) / 720)) ** 1.1,
  right: ([x, y]: Pt) => 4 + 13 * Math.min(1, Math.max(0, (y - 300 + (x - 900) * 0.12) / 400)),
  back: ([, y]: Pt) => 3.2 + 1.6 * Math.min(1, Math.max(0, (y - 160) / 180)),
}

/** Mistura de duas cores #RRGGBB: t = 0 dá a, t = 1 dá b. */
export const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
// Ruído suave em duas dimensões (0 a 1), com oitavas: relevo e manchas contínuos.
const smooth = (x: number, y: number, seed: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t))
  const n = (a: number, b: number) => noise(seed + a * 57.3 + b * 131.9)
  return (n(i, j) * (1 - u) + n(i + 1, j) * u) * (1 - v) + (n(i, j + 1) * (1 - u) + n(i + 1, j + 1) * u) * v
}
export const fbm = (x: number, y: number, seed: number, octaves = 3) => {
  let [sum, amp, total] = [0, 1, 0]
  for (let k = 0; k < octaves; k++, amp /= 2) {
    sum += smooth(x * 2 ** k, y * 2 ** k, seed + k * 911) * amp
    total += amp
  }
  return sum / total
}

/*
 * Luz: a de um céu claro no alto e à direita de quem olha (o vale aberto): o alto e a direita das copas e dos blocos
 * acendem, e a sombra própria fica embaixo e à esquerda. Paleta por estação (primavera de manhã com névoa; verão no
 * poente depois da chuva, a hora da foto; outono de ar limpo e sol baixo dourado; inverno de céu prateado). A mata é
 * perene: quase não muda de cor, muda de luz. Nada de neve nem geada: a mínima média de janeiro é de uns 8 graus.
 */
export const PALETTE = {
  skyTop: ['#7FB0DC', '#7C8CD6', '#3F78C0', '#8C9CB4'],
  skyLow: ['#F4E8DC', '#F6B48C', '#F6E2BC', '#DCE0E4'],
  haze: ['#DCE6EA', '#E0A898', '#EBDCC0', '#CBD3DA'],
  light: ['#FFF6DC', '#FFD9A8', '#FFE2A4', '#EEF2F6'],
  shadow: ['#1E3034', '#1E2028', '#1C2A30', '#222C36'],
  // Granito: a face lavada, a de meia-luz, a sombra das calhas, o escorrido molhado e o rosa do reflexo do céu.
  graniteLit: ['#D8C6B8', '#DBA294', '#E4C49C', '#BDB8B6'],
  granite: ['#A89488', '#B47E7C', '#B4906C', '#8E8886'],
  graniteLow: ['#7A6A64', '#6A4C4A', '#7C5E4C', '#66625F'],
  graniteDark: ['#4A4244', '#432F33', '#48382F', '#3E3D40'],
  seep: ['#38353A', '#2E2126', '#332822', '#2C2D32'],
  // Lajes do lado direito, mais alaranjadas.
  ochre: ['#C09A7C', '#B4724F', '#C88C54', '#998678'],
  // Paredão molhado da cachoeira.
  wall: ['#3A4244', '#282C2E', '#363634', '#363C42'],
  wallDark: ['#1E2426', '#141617', '#1A1A1A', '#1A1E23'],
  // Mata perene em cinco tons: o vão entre as copas, a sombra, o corpo, a luz e a ponta acesa.
  gap: ['#16281E', '#13200F', '#14241A', '#16241F'],
  leafDark: ['#24442A', '#22371A', '#243F22', '#22382C'],
  leaf: ['#3F6C34', '#3A551F', '#3E6428', '#35523A'],
  leafLight: ['#73A044', '#637F2A', '#728C34', '#5A7850'],
  leafTip: ['#B4CC62', '#93A83A', '#B8B44C', '#88A070'],
  // Matizes por copa: o verde azulado, o oliva, o dourado do sudajii, o broto acobreado.
  tintBlue: ['#2F5E4A', '#28482C', '#2E5A40', '#2A4A40'],
  tintOlive: ['#6E8A38', '#5E6A24', '#7A7A2E', '#58663C'],
  tintShoot: ['#C49A58', '#A8923A', '#C08A3C', '#7C7050'],
  bark: ['#5A4C42', '#4A3830', '#5C4634', '#4A4440'],
  water: ['#EAF2F4', '#F0DCE6', '#F6EEDC', '#E4EAEE'],
  waterShade: ['#A8BEC6', '#B498AC', '#B8B4A4', '#A0AEB8'],
  pool: ['#6E98A0', '#9A7C90', '#7C9890', '#6E828E'],
}
