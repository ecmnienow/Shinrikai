import { blob, noise, type Pt } from '../../battle/art'

/*
 * Pincéis dos detalhes do dragão da terra e da caverna. Tudo é pintado uma vez, na folha de cada peça ou camada; a luz vem do
 * alto, e por isso todo sulco tem a borda de baixo clareada.
 */
export type Pen = CanvasRenderingContext2D
export type Stroke = (pen: Pen) => void
export type { Pt }

/** Traço que nasce largo e some na ponta, com a borda quebrada: racha, veio, arranhão, raiz. */
export function fissure(points: Pt[], width: number, slant = 3) {
  const path = new Path2D()
  const edge = points.map(([x, y], i): [number, number, number] => [x, y, width * (1 - i / (points.length - 1)) * (0.45 + 0.75 * noise(i * 7 + width))])
  edge.forEach(([x, y, w]) => path.lineTo(x - w / 2, y))
  edge.reverse().forEach(([x, y, w]) => path.lineTo(x + w / 2, y + slant * (w / width)))
  path.closePath()
  return path
}
/** Sulco: a borda clara, um tico para baixo, e o escuro por cima. */
export function groove(pen: Pen, points: Pt[], width: number, dark = '#0d0f0d', light = 'rgba(226,218,186,.38)') {
  const path = fissure(points, width, width * 0.3)
  pen.translate(0.5, width * 0.45)
  pen.fillStyle = light
  pen.fill(path)
  pen.translate(-0.5, -width * 0.45)
  pen.fillStyle = dark
  pen.fill(path)
}
/** Mancha de borda irregular. */
export function stain(pen: Pen, center: Pt, rx: number, ry: number, seed: number, color: string, turn = 0, jag = 0.5) {
  pen.fillStyle = color
  pen.fill(new Path2D(blob(center, rx, ry, seed, jag, turn)))
}
