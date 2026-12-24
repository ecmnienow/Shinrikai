import { noise } from '../../battle/art'
import type { Cavern, Layer } from './layers'
import { HEIGHT, sheet, WIDTH } from './sheet'

/*
 * O teto que cede: a cada degrau de dano duas brechas se alargam na abóbada e deixam entrar a luz do dia. Correm com a caverna,
 * então ele atravessa os fachos ao andar. A queda abre mais uma, sobre a cabeça dele.
 */
export const HOLES = [340, 1020]
const SPAN = 1360
/** Onde algo do teto está na tela, com a caverna já tendo corrido dist; dá a volta fora de vista. */
export const overhead = (x: number, dist: number) => ((((x - dist + 160) % SPAN) + SPAN) % SPAN) - 160
/** Meio do facho, na figura dele. */
const CENTER = 600
/** Buraco aberto de todo, do centro para os lados e para baixo, e as pedras quebradas da borda: qual laje, onde, tamanho e giro. */
export const HALF = 128
const DROP = 40
const RUBBLE: [slab: number, x: number, y: number, size: number, turn: number][] = [
  [1, -1.12, 6, 1.05, 74], [3, -0.86, 24, 0.95, 38], [5, -0.62, 39, 0.9, 12], [2, -0.36, 44, 0.8, 200], [6, -0.08, 52, 0.95, 24], [4, 0.17, 46, 0.85, 96],
  [7, 0.36, 50, 1, 8], [3, 0.6, 40, 0.85, 168], [5, 0.84, 28, 1, 140], [2, 1.1, 8, 1, 104],
]

/** O facho: três folhas de luz numa figura miúda, que ampliada sai difusa (o filter do canvas não existe no Safari). */
function bakeBeam() {
  const { image, pen } = sheet(WIDTH / 28, HEIGHT / 28)
  pen.scale(1 / 28, 1 / 28)
  for (const [from, to, shift, alpha] of [[150, 330, -40, 0.34], [80, 170, 30, 0.3], [30, 80, -90, 0.34]]) {
    const fade = pen.createLinearGradient(0, 0, 0, 690)
    fade.addColorStop(0, `rgba(196,222,214,${alpha})`)
    fade.addColorStop(0.6, `rgba(150,186,182,${alpha * 0.5})`)
    fade.addColorStop(1, 'rgba(120,160,160,0)')
    pen.fillStyle = fade
    pen.beginPath()
    pen.moveTo(CENTER - from, -30)
    pen.lineTo(CENTER + from, -30)
    pen.lineTo(CENTER + to + shift, 700)
    pen.lineTo(CENTER - to + shift, 700)
    pen.fill()
  }
  return image
}

/** O buraco e a borda, com as mesmas pedras que caem dele, escurecidas contra a luz. */
function bakeHole(cavern: Cavern, res: number) {
  const [w, h] = [HALF * 2 + 150, DROP + 70]
  const { image, pen } = sheet(w * res, h * res)
  const place = (x: number, y: number, size = 1, turn = 0) => {
    const [cos, sin] = [Math.cos((turn * Math.PI) / 180) * size * res, Math.sin((turn * Math.PI) / 180) * size * res]
    pen.setTransform(cos, sin, -sin, cos, (w / 2 + x) * res, y * res)
  }
  for (const [slab, x, y, size, turn] of RUBBLE) {
    place(x * HALF, y, size, turn)
    const { image: rock, box } = cavern[`slab-${slab}` as Layer]
    pen.drawImage(rock, ...box)
  }
  pen.setTransform(res, 0, 0, res, 0, 0)
  pen.globalCompositeOperation = 'source-atop'
  pen.fillStyle = 'rgba(12,22,24,.5)'
  pen.fillRect(0, 0, w, h)
  // O céu entra por trás das pedras.
  pen.globalCompositeOperation = 'destination-over'
  const sky = pen.createLinearGradient(0, 0, 0, DROP)
  sky.addColorStop(0, '#b9cfc4')
  sky.addColorStop(1, '#6d8b85')
  pen.fillStyle = sky
  pen.beginPath()
  for (let i = 0; i <= 12; i++) pen.lineTo(w / 2 + (i / 6 - 1) * HALF, 4 + DROP * Math.sin((i / 12) * Math.PI) ** 0.6 * (0.8 + 0.25 * noise(i + 9)))
  pen.lineTo(w / 2 + HALF, -4)
  pen.lineTo(w / 2 - HALF, -4)
  pen.fill()
  return { image, w, h }
}

export function createBreach(cavern: Cavern, res: number) {
  const beam = bakeBeam()
  const { image, w, h } = bakeHole(cavern, res)
  function hole(pen: CanvasRenderingContext2D, x: number, open: number, t: number) {
    if (open < 0.002 || x < -260 || x > WIDTH + 260) return
    const wide = Math.sqrt(open)
    pen.drawImage(image, x - (w * wide) / 2, -4, w * wide, h * wide)
    pen.globalCompositeOperation = 'lighter'
    pen.globalAlpha = open * (0.92 + 0.08 * Math.sin(t * 0.9 + x * 0.01))
    pen.drawImage(beam, x - CENTER * wide, 0, WIDTH * wide, HEIGHT)
    pen.globalCompositeOperation = 'source-over'
    pen.globalAlpha = 1
  }
  return { hole, breach: (pen: CanvasRenderingContext2D, open: number, dist: number, t: number) => HOLES.forEach((x) => hole(pen, overhead(x, dist), open, t)) }
}
