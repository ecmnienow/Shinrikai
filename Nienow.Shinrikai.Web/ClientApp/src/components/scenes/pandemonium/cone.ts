import { CRATER, HORIZON, noise, type Pt } from './layout'
import { clamp, contours, fbm, field, ramp, type Grid } from './planes'

/** Medidas do monte, comuns à pedra (Volcano) e ao fogo (Eruption). */
export const [CX, CY] = CRATER
/** Meia largura da boca. */
export const MOUTH = 33

/** Quadro do lábio, que o Eruption repinta por cima da coluna para ela sair de trás dele. */
export const LIP_BOX: [number, number, number, number] = [CX - 60, CY - 6, 120, 102]

/** Descida do lábio (0) ao lago (1). */
export const down = (y: number) => (y - CY) / (HORIZON - CY)
/** Meia largura do cone na altura t: íngreme no alto, aberto no pé. */
export const width = (t: number) => MOUTH + 88 * t + 150 * t * t
/** Ponto da encosta no rumo a (-1 na borda esquerda, 0 de frente, 1 na direita). */
const slope = (a: number, t: number): Pt => [CX + Math.sin((a * Math.PI) / 2) * width(t), CY + t * (HORIZON - CY)]

/** Leitos por onde a lava desce: [t, rumo, meia largura]. Os que não chegam ao lago morrem na própria crosta. */
const BEDS: [number, number, number][][] = [
  [[0.04, 0.3, 2.4], [0.2, 0.31, 2.8], [0.36, 0.33, 3.4], [0.5, 0.25, 4.6], [0.66, 0.27, 5.4], [0.82, 0.24, 7.6], [1, 0.27, 15]],
  [[0.36, 0.33, 2.2], [0.5, 0.42, 3.2], [0.7, 0.48, 4], [0.86, 0.5, 5.6], [1, 0.53, 11]],
  [[0.05, -0.38, 2], [0.2, -0.44, 2.6], [0.4, -0.42, 3.4], [0.6, -0.42, 4.4], [0.8, -0.45, 6], [1, -0.4, 12]],
  [[0.56, 0.25, 2.6], [0.68, 0.17, 3.4], [0.8, 0.14, 3.6], [0.92, 0.15, 3.2]],
  [[0.26, -0.43, 1.8], [0.38, -0.33, 2.6], [0.52, -0.3, 3], [0.66, -0.27, 2.6]],
]
/*
 * Lava nos leitos. Cada leito é uma fita medida em larguras dele, de través e ao comprido, e nela o ruído abre braços, deixa ilhas
 * e fecha a crosta aqui e ali. Os níveis do mesmo campo dão, de fora para dentro, a margem queimada, a crosta e, na lava viva, a
 * borda, o corpo e o miolo.
 */
const FLOW = 0.2
const LAYERS = [-0.45, 0.05, 0.5, 0.88, 1.3]
const streams = BEDS.map((bed, b) => {
  const [start, end] = [bed[0][0], bed[bed.length - 1][0]]
  const at = (t: number): [x: number, y: number, w: number] => {
    const j = Math.max(1, bed.findIndex(([stop]) => stop >= t))
    const v = ramp(t, bed[j - 1][0], bed[j][0])
    const [a, w] = [1, 2].map((q) => bed[j - 1][q] + (bed[j][q] - bed[j - 1][q]) * v)
    const [x, y] = slope(a + 0.09 * fbm(t * 9, b * 3.3, 61, 3) * ramp(t, start, start + 0.1) * ramp(t, 1, 0.8), t)
    return [x, y, w]
  }
  // Uma linha da fita a cada FLOW larguras de descida.
  const rows = [at(start)]
  for (let t = start; t < end; rows.push(at(t))) t = Math.min(end, t + (FLOW * rows[rows.length - 1][2]) / (HORIZON - CY))
  const long = rows.length * FLOW
  const strip: Grid = { x: -2, y: 0, nx: 21, ny: rows.length, step: FLOW }
  const heat = field(strip, (u, s) => 0.86 - 0.75 * u * u + 2.7 * fbm(u * 0.62 + b * 9, s * 0.3, 40 + b, 3) - (end < 1 ? 2.2 * ramp(s, long * 0.45, long) : 0))
  return contours(strip, heat, LAYERS, { min: 5, map: ([u, s]) => {
    const k = clamp(s / FLOW, 0, rows.length - 1)
    const [from, to] = [rows[Math.floor(k)], rows[Math.ceil(k)]]
    const [x, y, w] = from.map((v, i) => v + (to[i] - v) * (k % 1))
    return [x + u * w * 0.8, y]
  } })
})
export const [MARGIN, CRUST, ...RIVERS] = LAYERS.map((_, k) => streams.map((s) => s[k]).join(''))
// Borda comida pela erosão, de cada lado.
const worn = (t: number, side: number) => width(t) + (fbm(t * 9, side * 3.7, 5, 4) * 26 + (noise(Math.floor(t * 34) + side * 50) - 0.5) * 3) * Math.min(1, 0.35 + t)
// Lábio roído, com a brecha por onde a lava transborda.
const lip = (x: number) => 7 + fbm(x / 13, 2.2, 9, 3) * 9 + 9 * Math.exp(-(((x - CX - 15) / 7) ** 2)) - 5 * Math.exp(-(((x - CX + 24) / 8) ** 2))
/** Cone na grade: o rumo de cada ponto em volta do eixo, de -1 a 1, e quanto ele está dentro do monte (negativo fora). */
export function profile(g: Grid) {
  const rows = Array.from({ length: g.ny }, (_, j) => [-1, 1].map((side) => worn(Math.max(0.02, down(g.y + j * g.step)), side)))
  const lips = Array.from({ length: g.nx }, (_, i) => lip(g.x + i * g.step))
  const around = field(g, (x, _, i) => (x - CX) / rows[Math.floor(i / g.nx)][x < CX ? 0 : 1])
  return { around, inside: field(g, (_, y, i) => Math.min((1 - Math.abs(around[i])) * 60, y - CY - lips[i % g.nx])) }
}
