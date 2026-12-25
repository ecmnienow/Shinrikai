import { noise } from '../../battle/art'
import { sheet, type Sprite } from '../../monsters/parts/sheet'
import { lerp } from '../../monsters/parts/space'

/*
 * O que voa e fica pelo chão: pedras da torre, escamas, placas do ventre e trapos da membrana. Cada um é uma folhinha centrada em 0.
 */
type Pen = CanvasRenderingContext2D
type Spot = [number, number]
export type Scrap = 'stone-1' | 'stone-2' | 'stone-3' | 'stone-4' | 'stone-5' | 'scale' | 'plate' | 'cloth'

const shape = (pen: Pen, points: Spot[], color: string) => {
  pen.beginPath()
  points.forEach((p) => pen.lineTo(...p))
  pen.closePath()
  pen.fillStyle = color
  pen.fill()
}
/** Bloco de ardósia: a face de cima pega o frio do céu, a de baixo, a brasa do chão. */
function stone(pen: Pen, seed: number) {
  const outline = Array.from({ length: 9 }, (_, i): Spot => {
    const a = (i / 9) * 2 * Math.PI + noise(seed + i) * 0.4
    const r = lerp(0.74, 1.08, noise(seed + i * 3))
    return [Math.cos(a) * 36 * r, Math.sin(a) * 23 * r]
  })
  const [cx, cy]: Spot = [lerp(-7, 7, noise(seed + 40)), lerp(-7, 1, noise(seed + 41))]
  shape(pen, outline.map(([x, y]): Spot => [x * 1.03, y * 1.04]), '#120e10')
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]
    const up = -(p[1] + q[1]) / 46
    const [r, g, b] = up > 0 ? [lerp(34, 84, up), lerp(32, 76, up), lerp(35, 78, up)] : [lerp(34, 62, -up), lerp(33, 32, -up), lerp(39, 28, -up)]
    shape(pen, [p, q, [cx, cy]], `rgb(${r | 0},${g | 0},${b | 0})`)
  })
  pen.strokeStyle = '#0c0c1199'
  pen.lineWidth = 1.4
  for (let i = 0; i < 3; i++) {
    pen.beginPath()
    pen.moveTo(lerp(-28, 10, noise(seed + i + 50)), lerp(-14, 14, noise(seed + i + 60)))
    pen.lineTo(lerp(-8, 28, noise(seed + i + 70)), lerp(-14, 14, noise(seed + i + 80)))
    pen.stroke()
  }
}
const PAINT: Record<Scrap, { size: Spot; paint: (pen: Pen) => void }> = {
  'stone-1': { size: [84, 56], paint: (pen) => stone(pen, 3) },
  'stone-2': { size: [84, 56], paint: (pen) => stone(pen, 21) },
  'stone-3': { size: [84, 56], paint: (pen) => stone(pen, 58) },
  'stone-4': { size: [84, 56], paint: (pen) => stone(pen, 90) },
  'stone-5': { size: [84, 56], paint: (pen) => stone(pen, 133) },
  scale: {
    size: [40, 28],
    paint: (pen) => {
      shape(pen, [[-18, 2], [-9, -10], [8, -11], [18, 0], [6, 11], [-10, 10]], '#1c0409')
      shape(pen, [[-16, 1], [-8, -8], [7, -9], [15, 0], [5, 8], [-9, 8]], '#8c1c3a')
      shape(pen, [[-16, 1], [-8, -8], [7, -9], [3, -3], [-6, -2]], '#d8607a')
      shape(pen, [[5, 8], [15, 0], [3, 2], [-9, 8]], '#4b0c1e')
    },
  },
  plate: {
    size: [48, 32],
    paint: (pen) => {
      shape(pen, [[-22, -4], [-6, -13], [16, -11], [22, 3], [8, 13], [-14, 11]], '#241004')
      shape(pen, [[-19, -3], [-5, -10], [14, -9], [19, 3], [7, 10], [-12, 8]], '#86581c')
      shape(pen, [[-19, -3], [-5, -10], [14, -9], [8, -4], [-6, -4]], '#c4984a')
      shape(pen, [[7, 10], [19, 3], [6, 3], [-12, 8]], '#5e3410')
    },
  },
  cloth: {
    size: [60, 44],
    paint: (pen) => {
      shape(pen, [[-28, -4], [-14, -11], [4, -8], [28, -12], [21, -1], [24, 6], [4, 5], [-9, 12], [-15, 4]], '#4a1c12')
      shape(pen, [[-26, -4], [-13, -9.5], [4, -6.5], [26, -10.5], [19, -1], [21, 5], [3, 4], [-8, 10.5], [-13, 3.4]], '#7a3a22')
      shape(pen, [[-13, -9.5], [4, -6.5], [26, -10.5], [6, -2], [-6, -3]], '#a86440')
    },
  },
}
export function bakeScraps(res: number) {
  return Object.fromEntries(Object.entries(PAINT).map(([name, { size: [w, h], paint }]): [string, Sprite] => {
    const { image, pen } = sheet(w * res * 1.5, h * res * 1.5)
    pen.setTransform(image.width / w, 0, 0, image.height / h, image.width / 2, image.height / 2)
    paint(pen)
    return [name, { image, box: [-w / 2, -h / 2, w, h] }]
  })) as Record<Scrap, Sprite>
}
