import { noise } from '../../../battle/art'
import type { Pen, Pt, Stroke } from '../brush'
import { grain, once, sculpt, type Chisel, type Knot, type Skin } from './relief'

/*
 * O vão entre as colunas, em três planos: ao fundo, colunas finas e canudos; no meio, a cortina de calcita e a coluna de pedra
 * escorrida, com os travertinos cheios de água ao pé dela. Coordenadas da camada das colunas.
 */
const FARTHEST: Skin = { ramp: ['#070c0e', '#0b1214', '#101a1c', '#162224', '#1c2a2b', '#233231'], rings: [9, 1.2], rim: 0.12 }
const MIDDLE: Skin = { ramp: ['#080d0e', '#0f1515', '#171e1c', '#212621', '#2d2f26', '#3a392d', '#4a4738'], rings: [8, 1.1], wet: 0.13, rim: 0.2 }
const VEIL: Skin = { ramp: ['#0e1312', '#1a1f1b', '#292a22', '#3a382b', '#4d4837', '#645c45'], rings: [5, 0.4], wet: 0.12, rim: 0.2, rough: 0.16 }
const PLATES: Skin = { ramp: ['#0a0f10', '#121918', '#1d2320', '#2b2e27', '#3b3b2f', '#4f4c3b'], rings: [4, 0.8], wet: 0.3, rim: 0.22 }

/** Colunas do fundo, de cima a baixo: a cintura fina é onde a estalactite encontrou a estalagmite. E de quantos fios cada uma é feita. */
const PILLARS: [strands: number, ...knots: Knot[]][] = [
  [4, [350, -20, 21], [357, 70, 12], [361, 180, 8], [360, 262, 5], [357, 330, 7], [352, 420, 13], [346, 520, 23]],
  [2, [392, -20, 11], [390, 90, 6], [388, 210, 3.4], [389, 300, 3], [391, 400, 5], [394, 520, 10]],
  [3, [536, -20, 17], [540, 60, 10], [542, 170, 5.5], [541, 250, 3.2], [538, 318, 5], [534, 430, 9], [528, 520, 17]],
  [4, [812, -20, 25], [806, 60, 15], [800, 160, 10], [799, 280, 7], [802, 380, 11], [806, 460, 17], [812, 520, 27]],
  [2, [852, -20, 11], [847, 90, 6], [843, 200, 3.6], [844, 330, 4], [848, 440, 7], [854, 520, 13]],
  [4, [968, -20, 22], [960, 90, 13], [955, 230, 7.5], [957, 350, 8.5], [963, 450, 14], [972, 520, 25]],
]
/** Ainda não se encontraram: a gota que cai de uma faz a outra crescer. Até onde a de cima desce, a largura, e o topo e o pé da de baixo. */
const PAIRS: { x: number; tip: number; wide: number; rise: number; foot: number }[] = [
  { x: 500, tip: 232, wide: 19, rise: 334, foot: 24 },
  { x: 902, tip: 206, wide: 22, rise: 286, foot: 27 },
]
/** Canudos, a primeira forma de toda estalactite: um tubo da grossura da gota. */
const STRAWS: [x: number, long: number][] = [
  [463, 58], [471, 92], [476, 40], [483, 116], [519, 74], [526, 38], [548, 102], [758, 54], [767, 88], [774, 36], [863, 96], [871, 132], [878, 62], [928, 78], [937, 44],
]

/**
 * A coluna escorrida: uma estalactite e uma estalagmite que se juntaram, com a cintura fora do eixo. O pé não se abre: estriado e
 * em leque parece raiz de árvore, e em cone, como pinheiro. Quem alarga a base são as vizinhas, coladas nela.
 */
const TRUNK: Knot[] = [[690, -20, 80], [689, 24, 70], [684, 58, 54], [676, 90, 39], [667, 124, 30], [660, 168, 25], [659, 206, 26], [663, 244, 32], [669, 292, 38], [672, 350, 42], [673, 430, 47], [673, 530, 52]]
/** Quantos escorridos a cobrem de lado a lado. */
const FLOWS = 11
/** Ressaltos, onde a pedra engrossa sem que o escorrido pare: a altura, em que parte da largura (de -1 a 1), o alcance e o quanto salta. */
const SWELLS: [y: number, side: number, reach: number, out: number][] = [[56, -0.4, 0.6, 7], [84, 0.5, 0.6, 8], [146, -0.3, 0.8, 5], [196, 0.4, 0.8, 5], [252, -0.3, 0.8, 9], [296, 0.6, 0.7, 9], [352, -0.1, 0.8, 9]]
/** Vizinhas que subiram coladas nela: eixo, topo, raio no pé, para onde pendem e quanto estão à frente. */
const MATES: [x: number, top: number, r: number, lean: number, out: number][] = [[620, 238, 33, -9, 4], [728, 262, 31, 12, 4], [652, 318, 27, -6, 24], [698, 346, 28, 7, 28]]
/** Estalactites que pendem do ombro de cima, as maiores sobre a vizinha que alimentam: eixo, raiz, ponta e raio. */
const TEATS: [x: number, root: number, tip: number, r: number][] = [[620, 0, 164, 15], [728, 26, 186, 14], [758, 0, 96, 10], [644, 46, 120, 9], [702, 60, 150, 10], [715, 44, 112, 9], [741, 14, 120, 8]]
/** Laje baixa do teto, entre a cortina e a coluna: é dela que pendem os morcegos (bats.ts). */
const SLAB: [x: number, y: number, rx: number, ry: number, tall: number][] = [[572, -6, 34, 62, 26], [552, -10, 24, 50, 18], [594, -8, 26, 54, 22], [612, -10, 22, 34, 15]]
const across = (knots: Knot[], y: number): [x: number, r: number] => {
  const k = Math.max(0, knots.findIndex((_, i) => i === knots.length - 2 || knots[i + 1][1] >= y))
  const [[x0, y0, r0], [x1, y1, r1]] = [knots[k], knots[k + 1]]
  const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)))
  const s = t * t * (3 - 2 * t)
  return [x0 + (x1 - x0) * s, r0 + (r1 - r0) * s]
}
/** Feixe: fios que descem juntos, cruzam de leve e somem uns atrás dos outros. */
export function bundle({ turn }: Chisel, knots: Knot[], strands: number, seed: number, round = 0.7) {
  const [from, to] = [knots[0][1], knots[knots.length - 1][1]]
  for (let i = 0; i < strands; i++) {
    const own = ((i + 0.5) / strands) * 2 - 1
    turn(Array.from({ length: 15 }, (_, n): Knot => {
      const y = from + ((to - from) * n) / 14
      const [x, r] = across(knots, y)
      const k = own + (0.55 / strands) * Math.sin(y / 71 + i * 2.6 + seed)
      return [x + k * r, y, (r / strands) * (1.25 + 0.9 * noise(seed + i * 17 + Math.floor(n / 2)))]
    }), { base: across(knots, (from + to) / 2)[1] * round * (1 - own * own), wobble: 0.16, sway: 0.5, seed: seed + i * 7 })
  }
}
/** Um escorrido, do teto ao chão: segue a coluna, desliza de leve para o lado e incha em cada ressalto que atravessa. */
function flow({ turn }: Chisel, i: number) {
  const own = ((i + 0.5) / FLOWS) * 2 - 1
  const wide = 0.8 + 0.8 * noise(i * 5 + 2)
  // Uns saltam e outros ficam no fundo: os sulcos descem a coluna inteira.
  const proud = i % 4 === 1 ? -0.2 : 0.26 * noise(i * 11 + 5)
  turn(Array.from({ length: 93 }, (_, n): Knot => {
    const y = n * 6 - 20
    const [x, r] = across(TRUNK, y)
    const k = own + (0.7 / FLOWS) * Math.sin(y / 83 + i * 2.1)
    let swell = 0
    for (const [at, side, reach, out] of SWELLS) {
      // Cada escorrido incha numa altura sua: em linha, os ressaltos viram andares.
      const below = y - at - 44 * (noise(i * 7 + at) - 0.5)
      swell += out * Math.max(0, 1 - ((k - side) / reach) ** 2) * Math.exp(-((below / (below < 0 ? 46 : 20)) ** 2))
    }
    return [x + k * r + Math.sign(k) * k * k * swell * 0.5, y, (r / FLOWS) * wide * 1.5 + 1.2 + swell * 0.26, r * (0.66 * Math.max(0, 1 - k * k) + proud * (0.4 + 0.6 * Math.max(0, 1 - k * k))) + swell]
  }), { wobble: 0.08, flat: 1.25, seed: i * 7, traced: true })
}

/** Vizinha: cada escorrido nasce numa altura, em volta da ponta, e desce até o chão inchando no seu ritmo. */
function mate({ turn }: Chisel, [x, top, r, lean, out]: (typeof MATES)[number], n: number) {
  const strands = Math.round(r / 3.6)
  for (let i = 0; i < strands; i++) {
    const own = ((i + 0.5) / strands) * 2 - 1
    const from = top + 40 * own * own + 12 * noise(i * 3 + n * 5) * Math.abs(own)
    turn(Array.from({ length: 72 }, (_, k): Knot => {
      const y = from + k * 4
      const wide = r * (0.27 + 0.73 * (1 - Math.exp((top - y) / 66)))
      const fresh = Math.min(1, 0.25 + k / 5)
      const swell = 0.5 + 0.5 * Math.sin(y / (19 + 9 * noise(i + n * 7)) + i * 2.4 + n)
      return [x + lean * ((y - top) / 200) + own * wide * 0.86, y, (wide / strands) * (1.25 + 0.8 * noise(i * 5 + n)) * fresh + 0.7 + swell, out + wide * (0.8 * Math.sqrt(1 - own * own) + 0.24 * noise(i * 9 + n)) + 2.6 * swell - 5 * (1 - fresh)]
    }), { flat: 1.1, wobble: 0.08, sway: 0.4, seed: n * 13 + i, traced: true })
  }
}

/** Travertinos: meio, linha da água, meia largura e meia altura do espelho. Do mais alto, junto da coluna, ao mais baixo; cada um represa o de cima. */
const BASINS: [x: number, y: number, half: number, deep: number][] = [
  [604, 430, 40, 4], [742, 434, 42, 4], [672, 446, 54, 4.6], [556, 452, 46, 4.6], [796, 456, 46, 4.8], [616, 464, 56, 5.4], [730, 470, 60, 5.8], [502, 472, 50, 5.4],
  [664, 484, 62, 6.4], [560, 486, 58, 6.2], [812, 486, 56, 6], [446, 492, 44, 5.4], [742, 498, 70, 7], [616, 504, 66, 7],
]
/** Borda recortada de um travertino, como a curva de nível de um morro. */
export const brink = ([x, y, half, deep]: readonly number[], a: number): Pt => {
  const k = 1 + 0.11 * Math.sin(a * 4 + x) + 0.08 * Math.sin(a * 9 + y)
  return [x + half * k * Math.cos(a), y + deep * k * Math.sin(a)]
}
/** A parede desce da borda em escorridos emendados até o próximo degrau; a borda sobra um tico, em gomos. */
export function terrace({ turn, dome }: Chisel, basin: readonly number[], rank: number, wall = 30) {
  const [x, , half] = basin
  const lobes = Math.round(half / 2.6)
  for (let i = 0; i <= lobes; i++) {
    const a = Math.PI * (i / lobes)
    const [px, py] = brink(basin, a)
    const bulge = 2.8 + 3.6 * grain(i / 2.3, x)
    const base = rank * 5 + 9 * Math.sin(a)
    dome([px, py + 0.8], bulge * 1.2, 2, 3, base + 2)
    turn([[px, py, bulge * 0.9], [px + Math.cos(a) * 3, py + wall * 0.4, bulge * 1.3], [px + Math.cos(a) * 9, py + wall, bulge * 1.6]], { base, seed: i + x, sway: 0.4 })
  }
}

const farthest = once(() => sculpt([310, -12, 700, 532], FARTHEST, (chisel) => PILLARS.forEach(([strands, ...knots], i) => bundle(chisel, knots, strands, i * 9))))
const trunk = once(() => sculpt([530, -12, 280, 552], MIDDLE, (chisel) => {
  SLAB.forEach(([x, y, rx, ry, tall]) => chisel.dome([x, y], rx, ry, tall))
  chisel.turn(TRUNK.map(([x, y, r]) => [x, y, r * 0.92]), { flat: 0.34 })
  for (let i = 0; i < FLOWS; i++) flow(chisel, i)
  TEATS.forEach(([x, root, tip, r], i) => chisel.turn([[x + 2, root, r], [x + 1, root + (tip - root) * 0.4, r * 0.6], [x, root + (tip - root) * 0.8, r * 0.28], [x, tip, 0.9]], { base: 8, seed: i * 11, sway: 0.4 }))
  MATES.forEach((one, i) => mate(chisel, one, i))
}))
const pairs = PAIRS.map(({ x, tip, wide, rise, foot }) => once(() => sculpt([x - 38, -12, 76, 552], MIDDLE, (chisel) => {
  bundle(chisel, [[x + 3, -20, wide], [x + 2, tip * 0.3, wide * 0.66], [x + 1, tip * 0.7, wide * 0.3], [x, tip * 0.8, 1]], 3, x, 0.4)
  chisel.turn([[x + 2, -20, wide * 0.8], [x + 1, tip * 0.45, wide * 0.5], [x, tip * 0.8, wide * 0.22], [x, tip, 1.2]], { base: wide * 0.3, seed: x, sway: 0.5 })
  chisel.turn([[x, rise, 2], [x, rise + 6, foot * 0.2], [x, rise + 50, foot * 0.34], [x - 1, rise + 120, foot * 0.6], [x - 3, 530, foot * 0.8]], { base: foot * 0.4, seed: x + 5, sway: 0.5 })
  bundle(chisel, [[x, rise + 20, 1], [x - 1, rise + 60, foot * 0.42], [x - 3, 530, foot * 1.2]], 4, x + 8, 0.4)
})))
const plates = once(() => sculpt([390, 415, 500, 125], PLATES, (chisel) => BASINS.forEach((basin, i) => terrace(chisel, basin, i))))

/**
 * Cortina: estalactites em fila que se soldaram. Encosta na coluna quase no teto e desce para a direita; embaixo cada fio se solta
 * e acaba na sua ponta. Barra contínua, com faixas, lê como manta rasgada. Eixo, ponta, raio e quanto salta.
 */
const DRAPES: [x: number, tip: number, r: number, out: number][] = [
  [303, 34, 7, 0], [311, 66, 8, 4], [320, 52, 7, 1], [330, 104, 9, 6], [341, 84, 8, 2], [351, 148, 9, 7], [361, 118, 8, 1], [372, 196, 10, 8], [383, 136, 8, 3], [393, 226, 10, 9], [404, 160, 9, 3], [414, 182, 9, 7], [424, 98, 8, 2], [434, 122, 8, 5], [444, 58, 8, 1], [452, 36, 7, 3],
]
/** Desvio do eixo, da raiz (0) à ponta (1): nenhum fio desce a prumo. */
const stray = (i: number, k: number) => 2.2 * Math.sin(k * 4 + i * 1.9) - 5 * k * (i / 15)
const curtain = once(() => {
  const made = sculpt([288, -12, 176, 246], VEIL, ({ turn }) => DRAPES.forEach(([x, tip, r, out], i) => {
    const long = tip + 20
    // Soldada até pouco mais da metade; dali para baixo cada fio afina sozinho.
    turn(Array.from({ length: 24 }, (_, n): Knot => {
      const k = n / 23
      const thin = 1 - Math.max(0, (k - 0.56) / 0.44) ** 1.5
      return [x + stray(i, k), -20 + long * k, 0.6 + (r - 0.6) * thin * (0.92 + 0.16 * noise(i * 7 + (n >> 2))), out * thin]
    }), { flat: 1.1, wobble: 0.1, seed: i * 5, traced: true })
  }))
  // Fina, ela deixa passar a claridade morna do fundo.
  const pen = made.image.getContext('2d')!
  const through = pen.createRadialGradient(84, 150, 6, 84, 150, 96)
  through.addColorStop(0, 'rgba(120,96,58,.20)')
  through.addColorStop(1, 'rgba(120,96,58,0)')
  pen.globalCompositeOperation = 'source-atop'
  pen.fillStyle = through
  pen.fillRect(0, 0, 176, 246)
  return made
})
function drapery(pen: Pen) {
  const { image, box } = curtain()
  pen.drawImage(image, ...box)
  // A gota que ainda não caiu, na ponta das duas mais compridas.
  pen.fillStyle = 'rgba(160,190,180,.42)'
  for (const i of [7, 9]) {
    pen.beginPath()
    pen.ellipse(DRAPES[i][0] + stray(i, 1), DRAPES[i][1] - 0.6, 1, 1.7, 0, 0, 7)
    pen.fill()
  }
}

function straws(pen: Pen) {
  for (const [x, long] of STRAWS) {
    pen.fillStyle = '#182022'
    pen.fillRect(x, -2, 2.8, long)
    pen.fillStyle = 'rgba(120,142,134,.30)'
    pen.fillRect(x + 0.4, -2, 0.9, long - 3)
    pen.fillStyle = 'rgba(150,182,174,.24)'
    pen.fillRect(x + 0.4, long - 7, 1.8, 4.6)
  }
}

/** Água parada: o fundo escuro, o reflexo da pedra de cima e a risca clara junto da borda. */
function pool(pen: Pen, basin: readonly number[]) {
  const [x, y, half, deep] = basin
  const shore = new Path2D()
  for (let i = 0; i < 48; i++) shore.lineTo(...brink(basin, (i / 48) * Math.PI * 2))
  shore.closePath()
  pen.save()
  pen.clip(shore)
  const depth = pen.createLinearGradient(0, y - deep, 0, y + deep)
  depth.addColorStop(0, '#0a1213')
  depth.addColorStop(0.55, '#101c1d')
  depth.addColorStop(1, 'rgba(92,128,122,.5)')
  pen.fillStyle = depth
  pen.fillRect(x - half * 1.2, y - deep * 1.2, half * 2.4, deep * 2.4)
  for (let i = 0; i < half / 7; i++) {
    const at = x + (noise(i * 5 + x) * 2 - 1) * half * 0.86
    pen.fillStyle = `rgba(92,128,122,${0.06 + 0.16 * noise(i * 3 + y)})`
    pen.fillRect(at, y - deep * 1.2, 2 + 6 * noise(i + x), deep * (0.8 + noise(i * 9 + x)))
  }
  pen.strokeStyle = 'rgba(176,206,196,.34)'
  pen.lineWidth = 1.2
  pen.stroke(shore)
  pen.restore()
}

/** A claridade dos cristais vem de baixo: enche a barriga da laje e risca de leve a beira. */
function ledge(pen: Pen) {
  const under = (x: number) => Math.max(...SLAB.map(([cx, cy, rx, ry]) => cy + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2))))
  const belly = (thick: (x: number) => number) => {
    pen.beginPath()
    for (let x = 532; x <= 616; x += 3) pen.lineTo(x, under(x) - 0.3)
    for (let x = 616; x >= 532; x -= 3) pen.lineTo(x, under(x) - thick(x))
    pen.fill()
  }
  for (const [tall, alpha] of [[22, 0.07], [13, 0.09], [6, 0.12]]) {
    pen.fillStyle = `rgba(96,132,124,${alpha})`
    belly((x) => tall * Math.sin(((x - 531) / 86) * Math.PI) * (0.7 + 0.6 * grain(x / 9, tall)))
  }
  pen.fillStyle = 'rgba(134,172,162,.3)'
  belly((x) => 0.4 + 1.5 * Math.max(0, grain(x / 7, 3) - 0.35))
}

/** Em passos: esculpir tudo de uma vez travaria a página ao abrir. */
export const flowstone: Stroke[] = [
  (pen) => {
    // O que a camada já tinha fica na frente do fundo.
    pen.globalCompositeOperation = 'destination-over'
    pen.drawImage(farthest().image, 310, -12)
    pen.globalCompositeOperation = 'source-over'
    straws(pen)
  },
  ...[...pairs, trunk, plates].map((carved): Stroke => (pen) => {
    const { image, box } = carved()
    pen.drawImage(image, ...box)
  }),
  (pen) => {
    ledge(pen)
    BASINS.forEach((basin) => pool(pen, basin))
    drapery(pen)
  },
]
