import { noise, type Pt } from '../../battle/art'
import { clamp, cross, dot, mix, mul, smooth, unit, type V3 as Vec } from '../../monsters/parts/space'

/*
 * A torre de Vortigern: a obra que a terra engole toda noite (Geoffrey de Monmouth). É montada pedra a pedra em três dimensões, com x
 * para a direita, y para cima e z para o fundo, a partir do meio da base; a cor de cada face sai das mesmas luzes, e por isso pedra,
 * tronco e entulho pertencem ao mesmo quadro. A margem da lagoa esconde o que fica abaixo de y = 800.
 */
type Pen = CanvasRenderingContext2D

export const TOWER: [x: number, y: number, width: number, height: number] = [972, 200, 492, 646]

const [AXIS, GROUND, EYE, FAR] = [1238, 812, 752, 1300]
/** Quanto a torre pende, em radianos: a cabeça vai para a esquerda e a base da direita, onde o dragão empurra, sobe. */
const LEAN = 0.085
const [COS, SIN] = [Math.cos(LEAN), Math.sin(LEAN)]

const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const lean = ([x, y, z]: Vec): Vec => [x * COS - y * SIN, x * SIN + y * COS, z]
const depth = (z: number) => FAR / (FAR + z)
const project = ([x, y, z]: Vec): Pt => [AXIS + x * depth(z), EYE - (y + EYE - GROUND) * depth(z)]
const seen = (at: Vec, normal: Vec) => dot(normal, add(at, [0, GROUND - EYE, -FAR], -1)) < 0
/** Lê uma tabela de linhas [onde, valores...], entre uma e outra. */
function read(table: number[][], at: number) {
  const k = Math.max(1, table.findIndex((row, i) => i === table.length - 1 || row[0] >= at))
  const [a, b] = [table[k - 1], table[k]]
  return a.slice(1).map((v, i) => v + (b[i + 1] - v) * clamp((at - a[0]) / (b[0] - a[0])))
}

/* As luzes */

const SLATES: Vec[] = [[0.2, 0.215, 0.25], [0.215, 0.2, 0.232], [0.18, 0.205, 0.215], [0.235, 0.215, 0.21], [0.155, 0.17, 0.205]]
const BARK: Vec = [0.21, 0.155, 0.12]
const PLANK: Vec = [0.26, 0.195, 0.145]
/** Pau descascado, gasto de mão e de pé. */
const RUNG: Vec = [0.4, 0.31, 0.23]
const ROPE: Vec = [0.42, 0.33, 0.22]
const KEY = unit([-0.8, 0.3, -0.5])
const FIRE = unit([-0.85, -0.25, -0.45])
const EAST = unit([0.8, -0.15, -0.55])
const SKY = unit([-0.25, 1, 0.1])
interface Lamp { at: Vec; color: Vec; reach: number }
const lamps: Lamp[] = []

/** Cor de uma face: a lava de baixo, o incêndio do horizonte dos dois lados, o céu frio nas quinas de cima, as tochas e a brasa. */
function shine(at: Vec, normal: Vec, stuff: Vec, gain = 1) {
  const high = Math.max(0, at[1])
  const lava = Math.exp(-Math.max(0, high - 40) / 88) * clamp(0.05 - 0.9 * normal[1] - 0.15 * normal[2]) * 5
  const fire = Math.exp(-high / 250) * (Math.max(0, dot(normal, FIRE)) * 0.56 + Math.max(0, dot(normal, EAST)) * 0.2)
  const key = Math.max(0, dot(normal, KEY)) * 0.2
  const sky = Math.max(0, dot(normal, SKY)) * (0.08 + 1.45 * smooth(120, 430, high))
  let red = 0.1 + lava + fire + key * 0.85 + sky * 0.76
  let green = 0.095 + lava * 0.28 + fire * 0.42 + key * 0.88 + sky * 0.86
  let blue = 0.115 + lava * 0.06 + fire * 0.24 + key + sky * 1.05
  for (const { at: [x, y, z], color, reach } of lamps) {
    const [dx, dy, dz] = [x - at[0], y - at[1], z - at[2]]
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (far > reach * 5) continue
    const k = clamp(0.2 + (0.8 * (dx * normal[0] + dy * normal[1] + dz * normal[2])) / (far + 1)) / (1 + (far / reach) ** 2.4)
    red += color[0] * k
    green += color[1] * k
    blue += color[2] * k
  }
  const tone = (light: number, i: number) => Math.round(255 * (1 - Math.exp(-light * stuff[i] * gain)) ** 0.72)
  return `rgb(${tone(red, 0)},${tone(green, 1)},${tone(blue, 2)})`
}
function fill(pen: Pen, points: Pt[], color: string | CanvasGradient) {
  pen.beginPath()
  for (const [x, y] of points) pen.lineTo(x, y)
  pen.fillStyle = color
  pen.fill()
}
/** Clarão ou sombra macia, por cima só do que já foi pintado. */
function haze(pen: Pen, [x, y]: Pt, r: number, color: string, alpha: number, tall = 1) {
  pen.save()
  pen.globalCompositeOperation = 'source-atop'
  pen.translate(x, y)
  pen.scale(1, tall)
  const fade = pen.createRadialGradient(0, 0, 0, 0, 0, r)
  for (const [at, k] of [[0, 1], [0.35, 0.55], [0.7, 0.14], [1, 0]]) fade.addColorStop(at, `rgba(${color},${alpha * k})`)
  pen.fillStyle = fade
  pen.fillRect(-r, -r, r * 2, r * 2)
  pen.restore()
}

/* As paredes */

const SIDE = 240
/** Altura de cada fiada, de baixo para cima: lajes finas de ardósia entre blocos grossos. */
const COURSES = [22, 14, 8, 17, 11, 7, 20, 10, 15, 8, 12, 21, 8, 10, 17, 9, 13, 8, 19, 11, 9, 15, 10, 22, 8, 12, 9, 16, 10, 13, 8, 18, 9, 12, 8, 15, 10, 14, 9, 12]
const BEDS = COURSES.reduce<number[]>((beds, tall) => [...beds, beds[beds.length - 1] + tall], [0])
const LEFTWARD: Vec = [-0.64, 0, 0.768]
const RIGHTWARD: Vec = [0.768, 0, 0.64]
const TO_LEFT: Vec = [-0.768, 0, -0.64]
const TO_RIGHT: Vec = [0.64, 0, -0.768]
const NEAR = add(mul(LEFTWARD, -SIDE / 2), RIGHTWARD, -SIDE / 2)

/** Trecho da parede: de onde a onde ao longo dela, e da fiada low à high. */
type Span = [from: number, to: number, low: number, high: number]
interface Face {
  /** O canto onde as fiadas começam, para onde seguem e para onde a parede olha. */
  from: Vec
  along: Vec
  out: Vec
  /** Até onde a obra chegou: em degraus, ao longo da parede. */
  tops: [until: number, height: number][]
  /** A primeira fiada que se vê; as de baixo ficam escondidas. */
  first: number
  seed: number
  /** Porta e frestas. */
  gaps?: Span[]
  /** Pedras grandes postas à mão: lintel, ombreira e verga. */
  slabs?: Span[]
  rent?: boolean
}
const LEFT: Face = {
  from: NEAR, along: LEFTWARD, out: TO_LEFT, seed: 3, first: 1,
  tops: [[26, 474], [52, 455], [84, 440], [112, 421], [140, 393], [172, 372], [206, 345], [240, 324]],
  gaps: [[30, 82, 2, 8], [150, 158, 19, 22]],
  slabs: [[14, 100, 8, 10], [138, 170, 22, 23], [82, 104, 2, 4], [0, 30, 4, 6]],
}
const RIGHT: Face = {
  from: NEAR, along: RIGHTWARD, out: TO_RIGHT, seed: 11, first: 1, rent: true,
  tops: [[34, 474], [62, 458], [88, 440], [112, 415], [150, 397], [196, 381], [240, 370]],
  gaps: [[160, 168, 21, 25]],
  slabs: [[146, 182, 25, 27]],
}
/** As duas paredes de trás, por dentro: só os trechos que aparecem acima dos degraus da frente. */
const BEHIND: Face[] = [
  { from: add(NEAR, RIGHTWARD, SIDE - 26), along: LEFTWARD, out: TO_LEFT, seed: 23, first: 28, tops: [[34, 438], [74, 452], [240, 0]] },
  { from: add(NEAR, LEFTWARD, SIDE - 26), along: RIGHTWARD, out: TO_RIGHT, seed: 31, first: 22, tops: [[52, 405], [240, 0]] },
]

/** A rachadura: altura, por onde passa na parede e a largura. Embaixo ela se abre na boca por onde o dragão espia. */
const RENT = [[0, 98, 60], [22, 97, 84], [44, 95, 98], [66, 97, 94], [84, 101, 74], [100, 107, 48], [114, 113, 30], [130, 120, 20], [152, 104, 17], [172, 113, 15], [192, 86, 15], [214, 95, 12], [236, 68, 11], [258, 77, 8], [280, 56, 7], [298, 62, 4], [312, 59, 0]]
/** Onde a parede incha por cima da boca, empurrada de baixo. */
const heave = (u: number, v: number) => 12 * smooth(40, 100, v) * Math.exp(-(((u - 100) / 70) ** 2) - Math.max(0, v - 90) / 110)
/** Ponto da parede: ela afina para cima, as fiadas ondulam e nenhuma fica no prumo. */
function wall({ from, along, seed, out, rent }: Face, u: number, v: number, off = 0): Vec {
  const y = v + 2.6 * Math.sin(u / 41 + v / 60 + seed) + 1.5 * Math.sin(u / 15 + v / 23 + seed * 2) + (rent ? heave(u, v) : 0)
  const [x, , z] = add(mul(add(from, along, u), 1 - 0.00034 * v), out, off)
  return lean([x, y, z])
}
const topAt = ({ tops }: Face, u: number) => (tops.find(([until]) => u <= until) ?? tops[tops.length - 1])[1]
/** Os lábios da rachadura em cada fiada: ela segue as juntas, por isso sobe em degraus. */
function lips(i: number): [from: number, to: number] {
  const [at, wide] = read(RENT, (BEDS[i] + BEDS[i + 1]) / 2)
  return [at - wide / 2 - 5 * noise(i * 3), at + wide / 2 + 5 * noise(i * 3 + 1)]
}
const TORN = BEDS.findIndex((v) => v >= 306)

type Stone = [u0: number, u1: number, v0: number, v1: number, seed: number]
/** Onde a pedra está: para onde corre, para onde olha e o ponto (u, v) dela, afastado off do plano. */
interface Bed { along: Vec; out: Vec; up: Vec; at: (u: number, v: number, off: number) => Vec }
const cut = (stones: Stone[], from: number, to: number) => stones.flatMap(([u0, u1, ...rest]): Stone[] => {
  if (u1 <= from || u0 >= to) return [[u0, u1, ...rest]]
  return ([[u0, from, ...rest], [to, u1, ...rest]] as Stone[]).filter(([a, b]) => b - a > 5)
})
function lay(face: Face): Stone[] {
  const { gaps = [], slabs = [], first, seed: own } = face
  const laid = slabs.map(([a, b, low, high], i): Stone => [a, b, BEDS[low], BEDS[high], own + i * 5])
  for (let i = first; i < COURSES.length; i++) {
    const [v0, v1] = [BEDS[i], BEDS[i + 1]]
    let course: Stone[] = []
    for (let u = 0, n = 0; u < SIDE - 6; n++) {
      const seed = own * 101 + i * 37 + n * 3
      // Na quina, pedra comprida de um lado e curta do outro, trocando a cada fiada: é o que amarra as duas paredes.
      const long = n === 0 ? ((i + own) % 4 < 2 ? 20 : 42) + 9 * noise(seed) : (13 + 46 * noise(seed) ** 1.6) * (0.72 + COURSES[i] / 34)
      const end = SIDE - u - long < 12 ? SIDE + 5 * noise(seed + 9) - 2 : u + long
      const mid = v0 + (v1 - v0) * (0.35 + 0.3 * noise(seed + 7))
      if (n > 0 && v1 - v0 > 14 && noise(seed + 1) > 0.5) course.push([u, end, v0, mid, seed], [u, end, mid, v1, seed + 0.5])
      else course.push([u, end, v0, v1, seed])
      u = end
    }
    for (const [a, b, low, high] of [...gaps, ...slabs]) if (i >= low && i < high) course = cut(course, a, b)
    if (face.rent && i < TORN) course = cut(course, ...lips(i))
    laid.push(...course.filter(([a, b, , top]) => top < topAt(face, (a + b) / 2)))
  }
  return laid
}

/** Uma pedra: o corpo, o chanfro de baixo, que pega a lava, o de cima, que pega o céu, e a cara, um pouco torta e lascada. */
function stone(pen: Pen, bed: Bed, [u0, u1, v0, v1, seed]: Stone, dim: number, [dark, light]: Path2D[]) {
  const r = (i: number) => noise(seed * 7.3 + i)
  const [w, h] = [u1 - u0, v1 - v0]
  const slate = SLATES[Math.floor(r(1) * 5)]
  const gain = dim * (0.68 + 0.64 * r(2))
  const quoin = u0 === 0
  const proud = quoin ? 0 : 3.6 * r(3) ** 2
  const nick = [4, 5, 6, 7].map((i) => 0.5 + Math.min(w, h) * 0.26 * r(i) ** 2)
  const skew = (r(16) - 0.5) * Math.min(5, h * 0.3)
  const [a, b, c, d] = [quoin ? 0 : u0 + 0.3 + 0.5 * r(8), u1 - 0.3 - 0.5 * r(9), v0 + 0.2 + 0.5 * r(10), v1 - 0.2 - 0.6 * r(11)]
  const rim = [[a, c + nick[0]], [a + nick[0] * 1.5, c], [b - nick[1] * 1.5, c], [b, c + nick[1]], [b - skew, d - nick[2]], [b - skew - nick[2] * 1.5, d], [a + nick[3] * 1.5, d], [a, d - nick[3]]]
  const bevel = Math.min(0.9 + 1.7 * r(12), h * 0.2)
  const [mu, mv] = [(a + b) / 2, (c + d) / 2]
  const inner = rim.map(([u, v]) => [mu + (u - mu) * (1 - (2 * bevel) / w), mv + (v - mv) * (1 - (2 * bevel) / h)])
  // Só os quatro cantos passam pela perspectiva; o resto sai deles, e a pedra fica reta mesmo onde a fiada ondula.
  const [p00, p10, p01, p11] = [[a, c], [b, c], [a, d], [b, d]].map(([u, v]) => project(bed.at(u, v, proud)))
  const spot = (u: number, v: number): Pt => {
    const [s, t] = [(u - a) / (b - a), (v - c) / (d - c)]
    const [k00, k10, k01, k11] = [(1 - s) * (1 - t), s * (1 - t), (1 - s) * t, s * t]
    return [p00[0] * k00 + p10[0] * k10 + p01[0] * k01 + p11[0] * k11, p00[1] * k00 + p10[1] * k10 + p01[1] * k01 + p11[1] * k11]
  }
  const outer = rim.map(([u, v]) => spot(u, v))
  const top = inner.map(([u, v]) => spot(u, v))
  const at = bed.at(mu, mv, 2)
  const tilted = (up: number, side: number) => unit(add(add(bed.out, bed.up, up), bed.along, side))
  const [lift, turn] = [0.55 * (r(14) - 0.5), 0.8 * (r(15) - 0.5)]
  fill(pen, outer, shine(at, tilted(0, r(13) - 0.5), slate, gain * 0.66))
  fill(pen, [outer[0], outer[1], outer[2], outer[3], top[3], top[2], top[1], top[0]], shine(at, tilted(-1.1, 0), slate, gain * 1.1))
  fill(pen, [outer[4], outer[5], outer[6], outer[7], top[7], top[6], top[5], top[4]], shine(at, tilted(1, 0), slate, gain))
  fill(pen, top, shine(at, tilted(lift, turn), slate, gain))
  if (w < 17) return
  // Onde a marreta pegou: um pedaço da cara vira para outro lado.
  const [k, e] = [0.25 + 0.5 * r(17), r(18) > 0.5]
  const split = spot(a + (b - a) * k, e ? d - bevel : c + bevel)
  const cheek = spot(a + (b - a) * (k + 0.24 * (r(19) - 0.5)), e ? c + bevel : d - bevel)
  fill(pen, e ? [top[0], top[1], cheek, split, top[6], top[7]] : [split, top[2], top[3], top[4], top[5], cheek], shine(at, tilted(-lift - 0.2, turn + (r(20) - 0.5) * 0.9), slate, gain))
  // A ardósia abre em lâminas: riscas finas no comprimento da pedra, com o fio de baixo aceso.
  for (let i = 0; i < h / 7; i++) {
    const v = c + (d - c) * (0.2 + 0.62 * r(21 + i))
    const from = a + bevel + (b - a) * 0.6 * r(31 + i)
    const to = Math.min(b - bevel, from + (b - a) * (0.26 + 0.6 * r(41 + i)))
    const [p, q] = [spot(from, v), spot(to, v + 1.4 * (r(51 + i) - 0.5))]
    const thick = 0.3 + 0.45 * r(61 + i)
    for (const [path, low] of [[dark, 0], [light, thick]] as [Path2D, number][]) {
      path.moveTo(p[0], p[1] + low)
      path.lineTo(p[0] + (q[0] - p[0]) * 0.4, (p[1] + q[1]) / 2 + low + thick)
      path.lineTo(q[0], q[1] + low)
      path.lineTo(p[0] + (q[0] - p[0]) * 0.55, (p[1] + q[1]) / 2 + low)
      path.closePath()
    }
  }
}
const scars = () => [new Path2D(), new Path2D()]
function etch(pen: Pen, [dark, light]: Path2D[], dim: number) {
  pen.fillStyle = 'rgba(5,4,8,.5)'
  pen.fill(dark)
  pen.fillStyle = `rgba(214,160,132,${0.13 * dim})`
  pen.fill(light)
}
function raise(pen: Pen, face: Face, dim = 1) {
  const stones = lay(face)
  pen.beginPath()
  for (const [u0, u1, v0, v1] of stones) {
    const corners = [[u0 - 0.5, v0 - 1.2], [u1 + 0.2, v0 - 1.2], [u1 + 0.2, v1 + 0.8], [u0 - 0.5, v1 + 0.8]].map(([u, v]) => project(wall(face, Math.max(0, u), v)))
    corners.forEach((p, i) => (i ? pen.lineTo(...p) : pen.moveTo(...p)))
    pen.closePath()
  }
  pen.fillStyle = '#0d0a0e'
  pen.fill()
  if (face.rent) embers(pen)
  for (const [from, to, low, high] of face.gaps ?? []) hollow(pen, face, from, to, low, high)
  const bed: Bed = { along: face.along, out: face.out, up: [0, 1, 0], at: (u, v, off) => wall(face, u, v, off) }
  const marks = scars()
  for (const one of stones) stone(pen, bed, one, dim, marks)
  etch(pen, marks, dim)
}
/** A espessura da parede na fiada i, do lado do vão que se vê de quem olha da quina. */
const jamb = (face: Face, u: number, i: number, deep: number) =>
  [[0.4, 0], [0.4, -deep], [COURSES[i] - 0.4, -deep * 0.92], [COURSES[i] - 0.4, 0]].map(([up, off]) => project(wall(face, u, BEDS[i] + up, off)))
function hollow(pen: Pen, face: Face, from: number, to: number, low: number, high: number) {
  const deep = Math.min(15, (to - from) * 0.7)
  const [v0, v1] = [BEDS[low], BEDS[high]]
  fill(pen, [[from - 3, v0 - 3], [to + 3, v0 - 3], [to + 3, v1 + 3], [from - 3, v1 + 3]].map(([u, v]) => project(wall(face, u, v))), '#050406')
  for (let i = low; i < high; i++) fill(pen, jamb(face, to, i, deep * (0.75 + 0.5 * noise(i * 7))), shine(wall(face, to, BEDS[i]), mul(face.along, -1), SLATES[i % 5], 0.35 + 0.5 * noise(i * 5)))
  // A barriga do lintel é o que a lava mais acende.
  fill(pen, [[from, 0], [to, 0], [to, -deep], [from, -deep]].map(([u, off]) => project(wall(face, u, v1, off))), shine(wall(face, from, v1), [0, -1, 0], SLATES[0], 0.8))
}

/** Do vermelho morto da beira ao miolo: quanto da largura cada tom ocupa. */
const HEAT: [wide: number, color: string, from: number, to: number][] = [
  [1.02, '92,24,10', 84, 312], [0.84, '158,46,13', 98, 304], [0.62, '216,80,22', 110, 290], [0.42, '246,130,46', 120, 268], [0.22, '255,196,108', 128, 236],
]
/** O fundo da rachadura: a brasa, alta na garganta, e a boca escura. */
function embers(pen: Pen) {
  const band = (from: number, to: number, wide: number, jag: number, spare = 0) => {
    const heights = Array.from({ length: 46 }, (_, i) => from + ((to - from) * i) / 45)
    const edge = (side: number) => heights.map((v, i) => {
      const [at, all] = read(RENT, v)
      return project(wall(RIGHT, at + side * (spare + (all / 2 + 3) * wide * (1 - jag * noise(i * 3 + wide * 90 + side))), v))
    })
    return [...edge(-1), ...edge(1).reverse()]
  }
  fill(pen, band(0, 316, 1, 0, 12), '#070405')
  for (const [wide, color, from, to] of HEAT) {
    const fade = pen.createLinearGradient(0, project(wall(RIGHT, 105, from))[1], 0, project(wall(RIGHT, 60, to))[1])
    for (const [at, alpha] of [[0, 0], [0.2, 0.85], [0.6, 0.8], [1, 0]]) fade.addColorStop(at, `rgba(${color},${alpha})`)
    fill(pen, band(from, to, wide, 0.5), fade)
  }
  // Lascas presas no meio do rasgo, escuras contra a brasa.
  for (const [v, side, tall] of [[128, -9, 8], [163, 6, 6], [199, -6, 7], [226, 5, 5], [262, -3, 5]]) {
    const at = read(RENT, v)[0] + side
    fill(pen, [[at - 6, v], [at + 2, v - tall * 0.5], [at + 7, v + tall * 0.3], [at + 1, v + tall]].map((p) => project(wall(RIGHT, p[0], p[1]))), '#2a0f0b')
  }
  // O lábio direito mostra a espessura: aceso na rachadura, quase apagado na boca.
  for (let i = 0; i < TORN; i++) {
    const glow = 0.35 + 0.65 * noise(i * 5)
    const [mouth, end] = [BEDS[i] < 92, smooth(300, 200, BEDS[i])]
    fill(pen, jamb(RIGHT, lips(i)[1], i, mouth ? 17 : 5), `rgb(${(mouth ? [34, 17, 15] : [60 + 130 * end, 24 + 44 * end, 14 + 10 * end]).map((c) => Math.round(c * glow)).join()})`)
  }
}

/* A madeira */

/** Tronco: tiras de sombreado em volta do eixo, torto de leve e mais fino na ponta. */
function log(pen: Pen, a: Vec, b: Vec, r: number, seed = 0, wood = BARK) {
  const [p, q] = [project(a), project(b)]
  const long = Math.hypot(q[0] - p[0], q[1] - p[1])
  const [sx, sy] = [-(q[1] - p[1]) / long, (q[0] - p[0]) / long]
  const steps = Math.max(2, Math.round(long / 28))
  const spine = Array.from({ length: steps + 1 }, (_, i): [Pt, number] => {
    const k = i / steps
    const bow = (noise(seed + i * 3) - 0.5) * r * 0.6
    return [[p[0] + (q[0] - p[0]) * k + sx * bow, p[1] + (q[1] - p[1]) * k + sy * bow], r * (1.08 - 0.26 * k) * depth(a[2] + (b[2] - a[2]) * k) * (0.92 + 0.2 * noise(seed + i * 5))]
  })
  const line = (t: number) => spine.map(([[x, y], wide]): Pt => [x + sx * wide * t, y + sy * wide * t])
  const strip = (from: number, to: number, color: string | CanvasGradient) => fill(pen, [...line(from), ...line(to).reverse()], color)
  strip(-1.12, 1.12, 'rgba(6,4,6,.6)')
  for (let i = 0; i < 5; i++) {
    const t = (i - 2) / 2.3
    const normal: Vec = [sx * t, -sy * t, -Math.sqrt(1 - t * t)]
    const along = pen.createLinearGradient(...p, ...q)
    for (const k of [0, 0.5, 1]) along.addColorStop(k, shine(mix(a, b, k), normal, wood, 0.75 + 0.5 * noise(seed + i * 7)))
    strip(-1 + i * 0.4, -0.54 + i * 0.4, along)
  }
  strip(-0.3, -0.18, 'rgba(6,4,6,.4)')
  strip(0.32, 0.4, 'rgba(6,4,6,.35)')
}
/** Amarra no encontro de dois troncos: voltas de corda justas, numa diagonal e depois na outra. */
function lash(pen: Pen, at: Vec, r: number) {
  const [x, y] = project(at)
  const turns = (side: number) => {
    pen.beginPath()
    for (const i of [-1, 0, 1]) {
      pen.moveTo(x - r * side + i * side, y - r * 0.6 - i * 1.4)
      pen.quadraticCurveTo(x + i * 0.6, y + 0.8 - i * 1.5, x + r * side + i * side, y + r * 0.6 - i * 1.4)
    }
  }
  for (const side of [-1, 1]) {
    for (const [wide, color] of [[1.9, 'rgba(9,6,7,.7)'], [1, shine(at, [0, 0, -1], ROPE, side < 0 ? 0.45 : 0.8)]] as [number, string][]) {
      turns(side)
      pen.lineWidth = wide
      pen.strokeStyle = color
      pen.stroke()
    }
  }
}
/** Corda entre dois pontos; sag é quanto a barriga cai. */
function rope(pen: Pen, a: Pt, b: Pt, lit: string, sag = 0, wide = 1.5) {
  for (const [width, color] of [[wide + 1.1, 'rgba(7,5,7,.75)'], [wide, lit]] as [number, string][]) {
    pen.beginPath()
    pen.moveTo(...a)
    pen.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2, ...b)
    pen.lineWidth = width
    pen.strokeStyle = color
    pen.stroke()
  }
}
/** Tábua de a até b, com a largura para um lado: a face que se vê e a espessura da beira de fora. */
function board(pen: Pen, a: Vec, b: Vec, across: Vec, gain: number, thick = 3) {
  const middle = mix(a, b, 0.5)
  const face = unit(cross(add(b, a, -1), across))
  const [c, d, drop] = [add(a, across), add(b, across), [0, thick, 0] as Vec]
  fill(pen, [a, b, d, c].map(project), shine(middle, seen(middle, face) ? face : mul(face, -1), PLANK, gain))
  fill(pen, [c, d, add(d, drop), add(c, drop)].map(project), shine(middle, unit([-0.7, 0.1, -0.7]), PLANK, gain * 1.1))
}

/** O andaime: três mastros afastados da parede, travessas amarradas neles, barrotes cravados na pedra e as tábuas em cima. */
const POLES: [u: number, tall: number][] = [[66, 412], [156, 452], [246, 366]]
const STAGES = [156, 292]
const OUTWARD = 44
const stage = (u: number, y: number, off = OUTWARD) => wall(LEFT, u, y, off + y * 0.02)
function scaffold(pen: Pen) {
  for (const y of STAGES) {
    // Vistas de baixo: primeiro as tábuas, depois o que as segura.
    for (let i = 0; i < 4; i++) {
      const [from, to] = [20 + 5 * noise(i * 3 + y), 252 + 14 * noise(i * 5 + y)]
      board(pen, stage(from, y, 6 + i * 10), stage(to, y, 6 + i * 10), mul(TO_LEFT, 9.2), 0.3 + 0.35 * noise(i * 11 + y))
    }
    for (const [i, u] of [30, 78, 128, 180, 228].entries()) log(pen, stage(u, y - 4, -4), stage(u + 2, y - 5, OUTWARD + 9 + 6 * noise(i + y)), 2.9, i * 9 + y)
  }
  // Pedra já subida, à espera do pedreiro.
  for (const [u, y, half, tall] of [[132, 292, 12, 8], [104, 292, 8, 5], [204, 156, 11, 6]]) fallen(pen, add(stage(u, y, 38), [0, tall - 4, 0]), TO_LEFT, half, tall, u, 0.2)
  log(pen, stage(240, 146, OUTWARD + 8), stage(156, 284, OUTWARD + 8), 3.1, 61)
  POLES.forEach(([u, tall], i) => log(pen, stage(u, -8), stage(u + 3, tall), 4.4, i * 17 + 2))
  for (const y of STAGES) {
    log(pen, stage(16, y - 9, OUTWARD + 7), stage(264, y - 6, OUTWARD + 7), 3.5, y)
    for (const [u] of POLES) lash(pen, stage(u, y - 8, OUTWARD + 8), 4.8)
  }
  ladder(pen, stage(112, STAGES[0] + 4, OUTWARD + 4), stage(98, STAGES[1] + 24, OUTWARD + 10), 24, 10)
}
function ladder(pen: Pen, foot: Vec, head: Vec, wide: number, rungs: number) {
  const side = mul(LEFTWARD, wide)
  for (let i = 1; i < rungs; i++) log(pen, add(mix(foot, head, i / rungs), side, -0.12), add(mix(foot, head, i / rungs), side, 1.12), 1.5, i, RUNG)
  for (const k of [0, 1]) log(pen, add(foot, side, k), add(head, side, k), 1.9, k * 7 + rungs, RUNG)
}
/** A rampa por onde a pedra sobe: tábuas atravessadas sobre dois troncos, do chão ao primeiro andar, escorada no meio e no alto. */
function ramp(pen: Pen) {
  const at = (k: number, off: number, down = 0) => stage(272 - 214 * k, -14 + (STAGES[0] + 18) * k - down, OUTWARD + off)
  const props = [0.5, 0.95]
  for (let i = 0; i < 24; i++) board(pen, at(i / 24, 6 - 2 * noise(i)), at((i + 0.92) / 24, 6 - 2 * noise(i)), mul(TO_LEFT, 37 + 6 * noise(i + 9)), 0.24 + 0.32 * noise(i * 3), 2.4)
  for (const off of [12, 40]) log(pen, at(0, off, 4), at(1.03, off, 4), 2.9, off)
  for (const k of props) {
    log(pen, at(k, -2, 9), at(k, 48, 9), 2.8, k * 40)
    const [x, , z] = at(k, 42)
    log(pen, [x, -14, z], at(k, 42, 2), 3.4, k * 60)
    lash(pen, at(k, 43, 8), 4)
  }
}

/* O guincho */

/** Ponto do mastro, na altura y; reach anda pela lança, para fora da torre. */
const mast = (y: number, reach = 0): Vec => {
  const [x, , z] = wall(RIGHT, 206, 380, -16)
  return add(add([x, 0, z], RIGHTWARD, reach), lean([0, y, 0]))
}
const TIP = mast(584, 178)
const HANG = 206
function crane(pen: Pen) {
  const lit = shine(mast(480), [-0.4, 0.3, -0.85], ROPE, 1.1)
  const [head, tip] = [project(mast(578)), project(TIP)]
  log(pen, mast(330), mast(596), 4.9, 5)
  log(pen, mast(532, -58), add(TIP, RIGHTWARD, 8), 4.1, 9)
  log(pen, mast(462, 2), mast(562, 88), 3.1, 13)
  // O rabo da lança, amarrado à parede: é o que segura o peso do outro lado.
  rope(pen, project(mast(534, -53)), project(mast(400, -44)), lit)
  // O sarilho: o tambor da corda entre o mastro e um pé curto, com as alavancas na ponta.
  log(pen, mast(370, 38), mast(438, 38), 3, 25)
  log(pen, mast(426, -2), mast(427, 50), 4.6, 21, PLANK)
  for (const [across, up] of [[4, 15], [-13, 5]]) log(pen, mast(427 + up, 47 + across), mast(427 - up, 47 - across), 1.5, up, PLANK)
  for (let i = 0; i < 6; i++) rope(pen, project(mast(431, 14 + i * 2.6)), project(mast(422, 15 + i * 2.6)), lit, 0, 1.1)
  // A corda sobe do tambor, dobra na argola do alto do mastro e segue até a ponta da lança.
  rope(pen, head, project(mast(430, 20)), lit)
  rope(pen, head, tip, lit)
  lash(pen, mast(578), 4)
  lash(pen, mast(551), 5)
  lash(pen, mast(470, 3), 4)
  lash(pen, mast(558, 84), 5)
  // A corda carregada cai a prumo: é ela que mostra o quanto a torre pende.
  const load = add(TIP, [0, -HANG, 0])
  const [x, y] = project(load)
  for (const side of [-1, 1]) rope(pen, [x, y - 32], [x + side * 14, y - 8], lit)
  fallen(pen, load, unit([-0.7, -0.1, -0.7]), 22, 12, 78, 0.2)
  for (const side of [-1, 1]) rope(pen, [x + side * 11 - 2, y - 11], [x + side * 10 - 2, y + 14], lit, 0, 1.2)
  rope(pen, tip, [x, y - 32], lit, 0, 1.8)
  lash(pen, TIP, 4)
}

/* O entulho */

/** O monte ao pé da torre, do canto da esquerda (-1) à quina (0) e ao da direita (1): quanto o entulho sobe na parede. */
const HEAP = [[-1.12, 26], [-0.94, 60], [-0.7, 52], [-0.44, 44], [-0.34, 30], [-0.14, 34], [-0.04, 62], [0.06, 66], [0.16, 48], [0.24, 26], [0.4, 18], [0.56, 24], [0.68, 58], [0.84, 80], [0.98, 60], [1.12, 22]]
/** Na quina, o lado para onde o monte escorre gira de uma parede para a outra; sem isso sobra um vão entre os dois. */
const outward = (s: number) => unit(mix(TO_LEFT, TO_RIGHT, smooth(-0.14, 0.14, s)))
const beside = (s: number, off: number, y: number) => add(add(add(NEAR, s < 0 ? LEFTWARD : RIGHTWARD, Math.abs(s) * SIDE), outward(s), off), [0, y, 0])
function heap(pen: Pen) {
  const ridge = Array.from({ length: 45 }, (_, i) => -1.1 + i * 0.05)
  fill(pen, [...ridge.map((s, i) => project(beside(s, 14, read(HEAP, s)[0] * 0.8 + 6 * noise(i)))), [1424, 826], [1016, 826]], '#0a0709')
  // Em camadas, da parede para fora e de cima para baixo: as de fora encobrem o pé das de trás.
  for (let layer = 0; layer < 5; layer++) {
    for (let i = 0; i < 27; i++) {
      const seed = layer * 131 + i * 17
      const s = ((i + noise(seed)) / 27) * 2.2 - 1.1
      const away = (layer + 0.7 * noise(seed + 1)) / 5
      const at = beside(s, 5 + away * 48, read(HEAP, s)[0] * (1 - 0.86 * away) - 2)
      const [half, tall] = [6 + 18 * noise(seed + 2) ** 2, 4.5 + 8 * noise(seed + 3) ** 1.6]
      if (project(at)[1] < 806 + tall) fallen(pen, at, outward(s), half, tall, seed)
    }
  }
}
/** Pedra solta: a mesma da parede, tombada, com o assento e a ponta que dão para quem olha. */
function fallen(pen: Pen, center: Vec, out: Vec, half: number, tall: number, seed: number, tumble = 1) {
  const r = (i: number) => (noise(seed * 3.1 + i) - 0.5) * tumble
  const look = unit(add(add(out, [0, 1, 0], 0.7 * r(1) + 0.16 * tumble), [1, 0, 0], 0.9 * r(2)))
  const flat = unit(cross([0, 1, 0], look))
  const along = unit(add(flat, cross(look, flat), 0.9 * r(3)))
  const up = cross(look, along)
  const at = (u: number, v: number, off: number) => add(add(add(center, along, u), up, v), look, off)
  const side = seen(center, up) ? tall : -tall
  const back = -Math.min(half, 13)
  const seat = [at(-half * 0.94, side * 0.9, 0), at(half * 0.94, side * 0.9, 0), at(half * 0.86, side * 0.94, back * 0.8), at(half * 0.5, side * 0.96, back), at(-half * 0.8, side * 0.94, back * 0.9)]
  fill(pen, [[-half - 1, -tall - 1], [half + 1, -tall - 1], [half + 1, tall + 0.6], [-half - 1, tall + 0.6]].map(([u, v]) => project(at(u, v, -1))), 'rgba(8,6,8,.8)')
  const end = seen(center, along) ? half : -half
  const flank = [at(end * 0.95, -tall * 0.9, 0), at(end * 0.95, tall * 0.9, 0), at(end * 0.92, tall * 0.8, back * 0.8), at(end * 0.93, -tall * 0.7, back)]
  fill(pen, seat.map(project), shine(center, mul(up, Math.sign(side)), SLATES[seed % 5], 0.7))
  fill(pen, flank.map(project), shine(center, mul(along, Math.sign(end)), SLATES[seed % 5], 0.7))
  const marks = scars()
  stone(pen, { along, up, out: look, at }, [-half, half, -tall, tall, seed + 0.5], 0.8, marks)
  etch(pen, marks, 1)
}

/* As tochas e o acabamento */

const BRANDS: [u: number, y: number][] = [[156, 226], [66, 366]]
const flame = ([u, y]: [number, number]) => stage(u + 8, y, OUTWARD + 24)
export const TORCHES: [x: number, y: number][] = BRANDS.map((brand) => project(flame(brand)))
export const CLEFT: [x: number, y: number] = project(wall(RIGHT, 96, 58))
lamps.push(
  ...BRANDS.map((brand): Lamp => ({ at: flame(brand), color: [3.4, 1.45, 0.46], reach: 40 })),
  ...[116, 138, 162, 186, 212, 236].map((v, i): Lamp => ({ at: wall(RIGHT, read(RENT, v)[0], v, 6), color: mul([5.6, 1.5, 0.3], 1 - i * 0.12), reach: 13 - i })),
)
function torch(pen: Pen, brand: [number, number]) {
  const [u, y] = brand
  const [foot, head] = [stage(u, y - 36, OUTWARD + 5), flame(brand)]
  log(pen, foot, head, 1.8, u, PLANK)
  log(pen, mix(foot, head, 0.72), add(head, [0, 2, 0]), 3.4, u + 3, [0.12, 0.08, 0.07])
  lash(pen, stage(u, y - 27, OUTWARD + 9), 4)
}
/** Manchas largas que juntam as pedras em massa: umidade e fuligem, e o clarão das brasas e das tochas, que enche até as juntas. */
function weather(pen: Pen) {
  for (let i = 0; i < 10; i++) haze(pen, project(wall(i % 2 ? LEFT : RIGHT, 20 + 200 * noise(i * 3), 120 + 320 * noise(i * 5))), 40 + 46 * noise(i * 7), '5,4,8', 0.42, 1.5)
  for (const [v, r, alpha] of [[128, 74, 0.34], [180, 60, 0.26], [236, 46, 0.18]]) haze(pen, project(wall(RIGHT, read(RENT, v)[0], v)), r, '232,84,26', alpha, 1.2)
  // A lava enche a base dos dois lados da boca, que fica no escuro.
  for (const [x, r] of [[1118, 150], [1404, 104]]) haze(pen, [x, 800], r, '222,82,30', 0.3, 0.9)
  for (const [u, y] of BRANDS) haze(pen, project(wall(LEFT, u + 26, y)), 84, '240,132,58', 0.24)
}

export function paintTower(pen: Pen): void {
  pen.save()
  pen.lineCap = pen.lineJoin = 'round'
  for (const face of BEHIND) raise(pen, face, 0.5)
  crane(pen)
  raise(pen, LEFT)
  raise(pen, RIGHT)
  weather(pen)
  scaffold(pen)
  for (const brand of BRANDS) torch(pen, brand)
  ramp(pen)
  heap(pen)
  pen.restore()
}
