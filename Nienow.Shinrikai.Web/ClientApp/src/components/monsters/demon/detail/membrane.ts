import type { Pt } from '../../../battle/art'
import type { Side } from '../skeleton'
import { shape, stroke } from './pen'

/** Camadas de detalhe da asa, do fundo para a frente: a tinta de cada uma está em MEMBRANE_PAINT. */
type WingDetail = 'fold' | 'vein' | 'sheen' | 'knuckle'
export const MEMBRANE_PAINT: Record<WingDetail, { fill: string; opacity: number }> = {
  fold: { fill: '#07080b', opacity: 0.4 },
  vein: { fill: '#a5421c', opacity: 0.6 },
  sheen: { fill: '#8d93a0', opacity: 0.2 },
  knuckle: { fill: '#9aa0ac', opacity: 0.5 },
}

type Way = [width: number, ...way: Pt[]]
/** Dobra de couro esticado: funda onde nasce, no osso, e some no meio do vão. */
const pleat = ([width, ...way]: Way) => stroke(way, (u) => width * (1 - u) ** 0.7)
/** O lábio de uma dobra funda: a beira virada para a luz fria, do alto e da esquerda. */
function lip([width, ...way]: Way) {
  const [[ax, ay], [bx, by]] = [way[0], way[way.length - 1]]
  const [dx, dy] = [bx - ax, by - ay]
  const reach = ((dy * 0.57 > dx * 0.82 ? -0.85 : 0.85) * width) / Math.hypot(dx, dy)
  return stroke(way.map(([x, y]) => [x + dy * reach, y - dx * reach]), 0.6 * width)
}
const DEEP = 3.6
/** Vaso: sai do osso já grosso e afina até a ponta. */
function vessel([width, ...way]: Way) {
  const last = way.length - 1
  const side = (sign: number) => way.slice(0, last).map(([x, y], i): Pt => {
    const [dx, dy] = [way[i + 1][0] - x, way[i + 1][1] - y]
    const half = (sign * width * (1 - (0.8 * i) / last)) / 2 / Math.hypot(dx, dy)
    return [x - dy * half, y + dx * half]
  })
  return shape([...side(1), way[last], ...side(-1).reverse()], [0, last, 2 * last])
}
/** Luz que corre por um osso, um tendão ou o couro cheio de ar. */
const gleam = ([width, ...way]: Way) => stroke(way, width)
type Phalanx = [width: number, from: Pt, mid: Pt, to: Pt]
/** Falange: a luz alarga nas duas cabeças do osso e afina no meio; a junta é o escuro entre uma e a seguinte. */
const phalanx = ([width, from, mid, to]: Phalanx) => stroke([0, 0.08, 0.5, 0.92, 1].map((u): Pt => {
  const [a, b, c] = [(2 * u - 1) * (u - 1), 4 * u * (1 - u), u * (2 * u - 1)]
  return [a * from[0] + b * mid[0] + c * to[0], a * from[1] + b * mid[1] + c * to[1]]
}), (u) => (u === 0.5 ? 0.45 : 1) * width)

/** Dobras: abrem em leque do pulso e saem de cada dedo; as da borda são puxadas pelas pontas do arco de lava. */
const PLEATS: Record<Side, Way[]> = {
  L: [
    // Entre o dedo da frente e o segundo, do pulso à ponta.
    [3.8, [210, 87], [196, 103], [185, 121], [175, 141]],
    [3, [153, 178], [143, 192], [131, 214]],
    [3.6, [129, 220], [118, 236], [109, 250], [102, 264]],
    [2.6, [101, 262], [93, 283], [84, 306]],
    [2.6, [86, 304], [78, 334], [73, 368]],
    // A aba de fora, até o esporão.
    [3.4, [172, 137], [160, 152.5], [147, 165], [128, 178]],
    // O vão grande: leque do pulso.
    [3.8, [164, 187], [152, 206], [139, 228], [128, 250]],
    [4, [166, 186], [156, 210], [147, 231], [141, 252]],
    [3.4, [166, 190], [160, 219], [155, 247]],
    [3.4, [133, 224], [125, 239], [119, 255]],
    // Puxadas pelo arco de lava: a de baixo segue a borda e a do meio continua o bico.
    [2.6, [83, 327], [92, 302], [104, 281], [118, 265]],
    [3.4, [151, 250], [150, 237], [152, 222]],
    // O vão marrom, junto do corpo: na batida ele triplica de largura, e dobra larga viraria estilhaço.
    [3, [185, 197], [182, 215], [177.5, 235], [173, 256]],
    [2.8, [186, 198], [185.6, 224], [181.5, 253]],
    [3, [187, 203], [191, 221], [195, 240], [199, 258]],
    [2.6, [164, 288], [168, 272], [175, 258]],
  ],
  R: [
    // Entre o dedo da frente e o segundo, do pulso à ponta.
    [3.8, [445, 65], [468, 81], [490, 102], [508, 124]],
    [3.4, [478, 87], [499, 106], [518, 127], [533, 149]],
    [3.4, [519, 139], [534, 156], [546, 174], [552, 191]],
    [3.4, [570, 217], [578, 237], [585, 258], [591, 281]],
    [2.8, [582, 280], [591, 314], [598, 352]],
    [2.6, [601, 349], [602, 372], [603, 397]],
    // O vão grande: leque do pulso.
    [3.8, [488, 121], [498, 144], [505, 168], [509, 194]],
    [4.4, [489, 121], [503, 146], [514, 171], [521, 197]],
    [4.4, [491, 122], [512, 151], [528, 180], [540, 212]],
    [3.4, [505, 134], [524, 160], [539, 188], [550, 216]],
    [3.6, [550, 205], [557, 226], [561, 247]],
    // Puxadas pelo arco de lava.
    [3.4, [525, 251], [524, 236], [520, 220]],
    [3, [540, 224], [546, 238], [548, 252]],
    [2.8, [581, 312], [569, 286], [555, 267], [541, 255]],
    // O vão do meio e a faixa entre os dois arcos.
    [4, [475, 153], [474.5, 177], [467, 200], [457, 222]],
    [3.4, [475, 154], [478.5, 184], [475, 215]],
    [3.6, [476, 155], [484.5, 177], [488.5, 197], [489.5, 213]],
    [3.4, [468, 247], [469, 236], [473, 223]],
    [3, [494, 266], [490, 250], [484, 235]],
    [2.8, [443, 258], [451, 246], [461, 234]],
    // O vão marrom, junto do corpo.
    [2.6, [442, 204], [431, 226], [414, 253]],
    [2.4, [442, 207], [437, 230], [429, 248], [421, 264]],
  ],
}

/** Sombra na carne do braço da asa e anéis de crescimento da garra do polegar. */
const HOLLOWS: Record<Side, Way[]> = {
  L: [
    [2.6, [217, 100], [213, 119], [214, 138]],
    [3, [212, 142], [219, 153], [220, 166]],
    [3.4, [217, 170], [228, 179], [232, 190]],
    [2.4, [218, 62], [223, 66], [223, 72]],
    [2.2, [225, 58], [229, 61], [229, 66]],
    [2, [232, 54], [235, 57], [235, 61]],
    [1.8, [239, 50], [242, 52], [242, 56]],
    [2.2, [228, 85], [230, 75], [237, 63]],
  ],
  R: [
    [3, [450, 143], [446, 160], [434, 172]],
    [3, [442, 176], [432, 192], [414, 200]],
    [2.6, [427, 202], [414, 213], [398, 215]],
    [2.4, [442, 47], [438, 51], [438, 56]],
    [2.4, [432, 42], [428, 47], [428, 54]],
    [2.2, [421, 37], [418, 41], [418, 46]],
    [1.8, [410, 32], [408, 35], [408, 39]],
    [2.2, [423, 70], [419, 58], [408, 45]],
  ],
}

/** Vasos: cada tronco sai de um osso e se abre duas ou três vezes; a lava os acende por trás na parte marrom. */
const VESSELS: Record<Side, Way[]> = {
  L: [
    // Vão marrom, do braço.
    [2.6, [205, 236], [194, 241], [187, 249], [184, 261]],
    [1.5, [194.6, 241], [189, 236], [184, 237]],
    [1.6, [189, 247], [193, 254], [199, 263]],
    // Vão marrom, do dedo.
    [2.3, [171, 221], [178, 231], [178, 245], [172, 261]],
    [1.4, [178, 234], [183, 229], [184, 221]],
    // Vão grande, do segundo dedo.
    [2.4, [121, 237], [129, 241], [135, 250], [138, 264]],
    [1.5, [128, 241.5], [136, 239], [144, 243]],
    [1.4, [133, 248], [129, 254], [129, 264]],
    // Vão grande, do lado da lava.
    [2, [164, 209], [154, 217], [148, 229], [146, 243]],
    [1.3, [153, 219], [147, 218], [141, 224]],
    // Junto do dedo da frente, até a ponta.
    [2, [109.6, 257], [99, 267], [92, 283], [88, 299]],
    [1.6, [86, 311], [79, 325], [76, 341], [73, 358]],
  ],
  R: [
    // Vão marrom, do quarto dedo.
    [2.6, [443, 232], [429, 241], [419, 252], [412, 267]],
    [1.6, [429, 241.5], [425.6, 250], [428, 262]],
    [1.5, [421, 250], [413, 249], [405, 256]],
    // Entre os dois arcos de lava.
    [2.6, [502, 260], [488, 246], [476, 240], [462, 240]],
    [1.6, [489, 247], [486, 253], [479, 255]],
    [1.6, [479, 241.8], [474, 233], [466, 229]],
    // Acima deles.
    [2, [497, 207], [485, 202], [477, 206], [469, 215]],
    [1.3, [485, 202.4], [480, 195], [480, 184]],
    // Vão grande, do segundo dedo.
    [2.6, [558.4, 220], [548, 226], [542, 236], [537, 253]],
    [1.7, [543, 235], [547, 244], [547, 258]],
    [1.6, [545, 231], [535, 231], [526, 239]],
    [2.1, [536, 171], [523, 175], [518, 184], [518, 198]],
    [1.4, [524, 175], [519, 168], [512, 167]],
    // Junto do dedo da frente, até a ponta.
    [2, [597.6, 282], [591, 290], [590, 303], [594, 321]],
    [1.4, [590.6, 294], [588, 286], [584, 279]],
    [1.6, [603.4, 338], [600, 353], [601, 371], [604, 392]],
  ],
}

/** Couro cheio de ar: a lombada de cada gomo, entre uma dobra e a seguinte. */
const SWELLS: Record<Side, Way[]> = {
  L: [
    [5, [148, 177], [137, 193], [128, 211]],
    [4.6, [165, 143], [151.5, 156.5], [133, 172]],
    [7, [158, 202], [145, 225], [133, 252]],
    [4.6, [162, 201], [154, 224], [148, 244]],
    [3, [185.4, 208], [181, 228], [178, 248]],
    // Braço: o alto de cada feixe de músculo.
    [2.6, [216, 97], [210, 112], [209, 127]],
    [2.6, [207, 137], [209, 150], [215, 160]],
    [3, [208, 162], [212, 174], [221, 183]],
    // Crista da garra do polegar.
    [3, [206, 74.6], [221, 62.6], [239, 51]],
  ],
  R: [
    [5, [498, 113], [514, 131], [528, 151]],
    [7, [503, 139], [518, 168], [528, 200]],
    [5, [516, 151], [533, 180], [545, 209]],
    // Braço: o alto de cada feixe de músculo.
    [2.4, [438, 86], [443, 108], [442, 126]],
    [2.8, [434, 158], [428, 169], [424, 177]],
    [2.8, [418, 181], [411, 192], [405, 200]],
    // Crista da garra do polegar.
    [3, [449, 53], [429, 42.6], [406, 32]],
  ],
}

/** O resto do osso: esporões, tendões que correm do pulso, dorso e cutícula da garra. */
const BONES: Record<Side, Way[]> = {
  L: [
    // Esporões do dedo da frente e a ponta dele.
    [2.4, [172, 121], [165, 128.6], [158, 136]],
    [2.6, [103, 197], [93, 210], [84, 224]],
    [2, [88, 263], [81, 275], [75.6, 287]],
    [2, [73, 415], [78, 431], [84, 445]],
    // Tendões do pulso e do braço.
    [1.8, [197, 124], [184, 147], [171, 171]],
    [1.8, [201, 132], [199.4, 157], [201.4, 184]],
    [2, [218, 103], [217, 122], [220, 146]],
    // Garra do polegar: dorso, cutícula e o esporão de baixo.
    [2.2, [198, 79], [209, 69], [221, 60.4]],
    [1.8, [225, 57.6], [240, 49], [257, 40.4]],
    [2.4, [206, 77.6], [219, 75.4], [224.4, 86]],
    [1.6, [228.2, 95], [230.4, 86], [235, 74]],
  ],
  R: [
    // Esporões do dedo da frente e a ponta dele.
    [2.4, [580, 191], [588, 203.6], [594.4, 217]],
    [2.2, [601, 309], [606.4, 319], [609.6, 331]],
    [2, [599, 314], [602.4, 335], [604.4, 357]],
    // Tendões que descem ao lado dos dedos.
    [1.7, [479, 158], [486.6, 178], [493.6, 199], [497.6, 221]],
    [2, [448, 186], [445, 208], [440.6, 231]],
    // Tendões do pulso e do braço.
    [1.6, [447, 96], [451.4, 118], [453, 142], [452, 166]],
    [1.8, [456, 84], [470, 101], [481, 120]],
    [2, [436, 96], [439.4, 112], [437.6, 132]],
    // Garra do polegar: dorso, cutícula e o esporão de baixo.
    [2.2, [466, 62.6], [453, 53.8], [440, 46]],
    [1.8, [434, 41.4], [417, 34.4], [398, 28.4]],
    [2.4, [450, 58.8], [429, 56.6], [425, 71]],
    [2, [422, 79], [416, 65], [405, 49]],
  ],
}

/** Dedos: a quina iluminada de cada falange, do pulso para a ponta. */
const FINGERS: Record<Side, Phalanx[]> = {
  L: [
    // O da frente.
    [2.6, [205, 85], [191, 100], [177, 115.6]],
    [2.2, [163, 139.4], [138, 161.6], [111, 187]],
    [2.2, [125.6, 206], [110, 232], [91, 259]],
    [1.8, [90.4, 279], [83, 299], [76, 322]],
    // O segundo.
    [2.8, [194, 118], [178, 144], [163, 169]],
    [2.6, [160, 174], [150, 191], [140, 209.6]],
    [2.2, [137.6, 213.6], [116, 246], [97, 286]],
    // O terceiro.
    [1.8, [188, 160], [184, 176], [181, 192]],
    [2, [177, 199], [171.4, 221], [167.4, 246]],
  ],
  R: [
    // O da frente.
    [2.4, [459, 68], [489, 90], [518, 117]],
    [2.4, [524, 122.6], [549, 148.6], [573, 179]],
    // O segundo.
    [2.8, [463, 85], [492, 114], [517, 146]],
    [2.6, [521, 152], [541, 183], [556, 215]],
    [2, [558.4, 220.6], [573, 257], [587, 307]],
    // O terceiro, à direita da veia de lava.
    [2.6, [477, 114], [489, 138.6], [496.4, 161]],
    [2.2, [498, 166], [502, 187], [504.4, 203]],
    // O quarto.
    [2.6, [459, 112], [464, 141], [462, 172]],
    [2.2, [461, 178], [456, 203], [448.4, 229]],
  ],
}

const layersOf = (side: Side): Record<WingDetail, string> => ({
  fold: [...PLEATS[side].map(pleat), ...HOLLOWS[side].map(gleam)].join(''),
  vein: VESSELS[side].map(vessel).join(''),
  sheen: [...PLEATS[side].filter(([width]) => width >= DEEP).map(lip), ...SWELLS[side].map(gleam)].join(''),
  knuckle: [...FINGERS[side].map(phalanx), ...BONES[side].map(gleam)].join(''),
})
/** Formas fechadas, em coordenadas do viewBox; a asa as estica com a membrana. */
export const MEMBRANE: Record<Side, Record<WingDetail, string>> = { L: layersOf('L'), R: layersOf('R') }
