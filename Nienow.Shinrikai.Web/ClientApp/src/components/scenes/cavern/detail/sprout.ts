import { noise } from '../../../battle/art'
import { HALF, HOLES, overhead } from '../breach'
import { fissure, type Pen, type Pt } from '../brush'
import { sheet } from '../sheet'
import type { Air } from '.'
import { ease } from './drift'

/*
 * O mato de cima, que a brecha põe à mostra: samambaias e raízes que já viviam na beira e ficam penduradas quando o teto cede.
 * Pintadas antes do buraco, elas saem de trás das pedras da borda e recebem o facho por cima.
 */
const BAKED = 2.5
const at = ([[x0, y0], [x1, y1], [x2, y2]]: Pt[], k: number): Pt => [(1 - k) ** 2 * x0 + 2 * k * (1 - k) * x1 + k * k * x2, (1 - k) ** 2 * y0 + 2 * k * (1 - k) * y1 + k * k * y2]

/** Uma fronde: a haste que arqueia e, dos dois lados, folíolos que encurtam até a ponta, cada um uma pena de folhinhas. */
function frond(pen: Pen, bend: Pt[], broad: number, light: string, dark: string) {
  const PAIRS = 17
  for (let i = PAIRS; i >= 1; i--) {
    const k = i / (PAIRS + 1)
    const [[x, y], [nx, ny]] = [at(bend, k), at(bend, k + 0.02)]
    const along = Math.atan2(ny - y, nx - x)
    const long = broad * Math.min(1, 0.45 + k * 2.2) * (1.06 - k) ** 0.5 * (0.88 + 0.24 * noise(i + broad))
    for (const side of [-1, 1]) {
      pen.save()
      pen.translate(x, y)
      // O peso puxa os folíolos para baixo.
      pen.rotate(along + side * (1.2 - 0.35 * k) + 0.16 * Math.cos(along + side))
      pen.fillStyle = side * Math.cos(along) < 0 || i % 3 === 0 ? light : dark
      pen.beginPath()
      pen.moveTo(0, -0.9)
      for (let n = 1; n <= 5; n++) {
        const u = n / 5.4
        pen.quadraticCurveTo(long * (u - 0.06), -2.5 * (1 - u) - 0.9, long * u, -1.1 * (1 - u) - 0.3)
      }
      pen.lineTo(long, 0)
      for (let n = 5; n >= 1; n--) {
        const u = n / 5.4
        pen.quadraticCurveTo(long * (u + 0.05), 2.4 * (1 - u) + 0.9, long * (u - 0.1), 0.9 * (1 - u) + 0.3)
      }
      pen.fill()
      pen.restore()
    }
  }
  pen.fillStyle = '#525c3a'
  pen.fill(fissure(Array.from({ length: 11 }, (_, i) => at(bend, i / 10)), 1.7, 0))
}
/** Moita: a raiz em (90, 30); as frondes sobem um pouco, arqueiam e pendem, as de trás escuras, as da frente com a luz do céu. */
const clump = (() => {
  const { image, pen } = sheet(180 * BAKED, 130 * BAKED)
  pen.scale(BAKED, BAKED)
  const FRONDS: [over: Pt, end: Pt, broad: number, light: string, dark: string][] = [
    [[52, 14], [40, 98], 17, '#2a4034', '#1d2f27'], [[126, 12], [140, 92], 17, '#2a4034', '#1d2f27'], [[96, 40], [104, 120], 16, '#2f4938', '#21342a'],
    [[44, 4], [14, 62], 19, '#3d5a3c', '#26402f'], [[132, 0], [168, 60], 20, '#45643f', '#294533'], [[70, 20], [66, 116], 18, '#54754a', '#304c37'], [[112, 18], [126, 104], 19, '#5f8150', '#37553b'],
  ]
  for (const [over, end, ...rest] of FRONDS) frond(pen, [[90, 30], over, end], ...rest)
  return image
})()
/** Raízes finas, que perderam a terra em volta. */
const roots = (() => {
  const { image, pen } = sheet(80 * BAKED, 130 * BAKED)
  pen.scale(BAKED, BAKED)
  for (let i = 0; i < 9; i++) {
    const [x, long] = [10 + 60 * noise(i * 3 + 1), 46 + 78 * noise(i * 5 + 2)]
    const run = Array.from({ length: 8 }, (_, n): Pt => [x + 9 * (noise(n + i * 9) - 0.5) + n * 1.2 * (noise(i) - 0.5), (long * n) / 7])
    pen.fillStyle = i % 2 ? '#2e2820' : '#453b2c'
    pen.fill(fissure(run, 2.6 + 1.6 * noise(i + 4), 0))
    for (const n of [2, 4, 5]) pen.fill(fissure([run[n], [run[n][0] + 7 * (noise(n * 7 + i) - 0.5) * 2, run[n][1] + 9], [run[n][0] + 12 * (noise(n * 7 + i) - 0.5) * 2, run[n][1] + 20]], 1.1, 0))
  }
  return image
})()

/** O que pende de cada brecha: qual figura, onde na borda (de -1 a 1), a altura, o tamanho e o lado. */
const HANGING: [what: 'clump' | 'roots', side: number, y: number, size: number, flip: 1 | -1][] = [['roots', -0.62, 26, 1.1, 1], ['roots', 0.46, 34, 0.9, -1], ['clump', -0.96, 40, 0.8, 1], ['clump', 0.8, 58, 0.94, -1]]
export function sprouts(pen: Pen, { t, dist, open, rumble }: Air) {
  const grown = ease(0.06, 0.4, open)
  if (grown === 0) return
  const wide = Math.sqrt(open)
  HOLES.forEach((mouth, m) => {
    const x = overhead(mouth, dist)
    if (x < -230 || x > 1430) return
    HANGING.forEach(([what, side, y, size, flip], i) => {
      const sway = 0.045 * Math.sin(t * 0.9 + i * 2 + m) + 0.05 * rumble * Math.sin(t * 38 + i)
      const [cos, sin] = [Math.cos(sway) * size * wide, Math.sin(sway) * size * wide]
      pen.save()
      pen.transform(cos * flip * (m ? -1 : 1), sin, -sin, cos, x + side * (m ? -1 : 1) * HALF * wide, y * wide)
      pen.globalAlpha = grown
      if (what === 'clump') pen.drawImage(clump, -90, -30, 180, 130)
      else pen.drawImage(roots, -40, 0, 80, 130)
      pen.restore()
    })
  })
}
