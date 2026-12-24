import type { Pen } from '../brush'
import { sheet } from '../sheet'
import type { Air } from '.'
import { COLUMNS, ease, frac, hush, SCARE, TAU, wherever } from './drift'

/*
 * Três morcegos-de-ferradura (kikugashira-kōmori), que dormem pendurados pelos pés na laje entre a cortina e a coluna, enrolados
 * nas asas. De tempos em tempos um sai e atravessa a caverna; no abalo todos se encolhem e, se é forte, largam a pedra e só
 * voltam SCARE segundos depois. Sem contorno claro: neste tamanho, ele desmancha a silhueta.
 */
interface Bat {
  /** Onde se penduram, na camada das colunas, o tamanho e o quanto pendem tortos. */
  x: number; y: number; size: number; lean: number
  /** A volta: de quantos em quantos segundos sai, quanto adiantado, quanto dura, e até onde vai. */
  every: number; ahead: number; lasts: number; reach: [number, number]
}
export const BATS: Bat[] = [
  { x: 555, y: 46.5, size: 1.45, lean: 0.07, every: 29, ahead: 4, lasts: 5.4, reach: [-430, 210] },
  { x: 572, y: 54.5, size: 1.7, lean: -0.05, every: 37, ahead: 21, lasts: 6.2, reach: [390, 60] },
  { x: 593, y: 44.5, size: 1.5, lean: -0.1, every: 43, ahead: 33, lasts: 5.8, reach: [-300, 90] },
]
/** Ampliação da figura assada. */
const BAKED = 6

/** Pendurado, em pera: estreito nos pés, largo nos ombros, que ficam embaixo, e a cabeça sem pescoço. Largo no meio, ele lê como peixe. */
const hanging = (() => {
  const { image, pen } = sheet(12 * BAKED, 20 * BAKED)
  pen.setTransform(BAKED, 0, 0, BAKED, 6 * BAKED, 0)
  const fill = (color: string | CanvasGradient, path: string) => {
    pen.fillStyle = color
    pen.fill(new Path2D(path))
  }
  fill('#1b1a16', 'M-1.6 -.4L-.8 -.4L-.3 3.4L.3 3.4L.8 -.4L1.6 -.4L1.2 4.6L-1.2 4.6Z')
  const fur = pen.createLinearGradient(-4.4, 5, 4.4, 9)
  fur.addColorStop(0, '#42433a')
  fur.addColorStop(0.4, '#2e2f29')
  fur.addColorStop(1, '#191a17')
  fill('#1f201b', 'M-2.1 15.6L-3.2 19.6L-.6 17.8ZM2.1 15.6L3.2 19.6L.6 17.8Z')
  fill('#262721', 'M-2.5 14.4C-2.7 17-1.4 18.5 0 18.5C1.4 18.5 2.7 17 2.5 14.4Z')
  fill(fur, 'M-.9 2.4C-2.2 4.8-4.9 8-4.8 12C-4.7 14.7-2.8 16.2 0 16.4C2.8 16.2 4.7 14.7 4.8 12C4.9 8 2.2 4.8.9 2.4Z')
  // A asa de cá passa por cima da outra: uma prega funda, e não riscos.
  fill('rgba(10,12,11,.6)', 'M.5 3.2C2.4 7 2.6 11.6.9 16.2L-.3 16.2C1.4 11.6 1.3 7.2-.1 3.2Z')
  return image
})()

/** Voando, com a origem no peito. A asa fica quase sempre aberta: beat, de -1 a 1, é quanto a ponta desce ou sobe. */
function flying(pen: Pen, x: number, y: number, size: number, tilt: number, beat: number, spread: number) {
  const [cos, sin] = [Math.cos(tilt) * size, Math.sin(tilt) * size]
  pen.save()
  pen.transform(cos, sin, -sin, cos, x, y)
  pen.fillStyle = '#04070a'
  pen.beginPath()
  for (const side of [-1, 1]) {
    const [far, up] = [side * 15 * spread, -6 * beat]
    pen.moveTo(0, -2.4)
    pen.quadraticCurveTo(far * 0.22, up * 0.4 - 4.4, far * 0.46, up * 0.7 - 4.6)
    pen.quadraticCurveTo(far * 0.8, up * 0.95 - 3.6, far, up * 1.2 + 1)
    // Barra recortada entre os dedos.
    pen.quadraticCurveTo(far * 0.84, up * 0.8 + 1.4, far * 0.72, up * 0.7 + 5)
    pen.quadraticCurveTo(far * 0.58, up * 0.45 + 2.6, far * 0.44, up * 0.35 + 6)
    pen.quadraticCurveTo(far * 0.28, up * 0.1 + 3.6, side * 1.4, 5.4)
    pen.lineTo(0, 5.4)
  }
  pen.fill()
  pen.beginPath()
  pen.ellipse(0, 1, 2.4, 4.6, 0, 0, 7)
  pen.moveTo(-2.1, -2)
  pen.lineTo(-2, -6.6)
  pen.lineTo(0, -4.4)
  pen.lineTo(2, -6.6)
  pen.lineTo(2.1, -2)
  pen.fill()
  pen.restore()
}

/** Onde ele está em relação ao pouso: a volta de sempre, em laço, ida por baixo e retorno por cima; e o susto, em giros largos rente
    ao teto, por cima do dorso dele. */
function flight({ every, ahead, lasts, reach }: Bat, t: number, startled: number, calm: number, i: number): [x: number, y: number, z: number] {
  const s = (frac((t + ahead) / every) * every) / lasts
  const out = s < 1 ? Math.sin(Math.PI * s) * calm : 0
  const fright = ease(0, 0.9, startled) * (1 - ease(SCARE - 1.8, SCARE, startled))
  const a = startled * (1.6 + 0.3 * i) + i * 0.9
  return [
    reach[0] * out + fright * (290 + 50 * i) * Math.sin(a) * (i % 2 ? -1 : 1),
    reach[1] * out + 46 * Math.sin(TAU * Math.min(1, s)) * out + fright * (30 + 14 * i + 26 * Math.cos(a * 1.7)),
    Math.max(out, 0.6 * fright),
  ]
}

export function bats(pen: Pen, air: Air) {
  const { t, rumble, startled } = air
  const calm = 1 - hush(air)
  wherever(0, air, COLUMNS, 900, (left) => BATS.forEach((bat, i) => {
    const [dx, dy, near] = flight(bat, t, startled, calm, i)
    const [x, y] = [left + bat.x + dx, bat.y + dy]
    if (x < -40 || x > 1240) return
    const away = Math.hypot(dx, dy)
    if (away < 1) {
      // Dorme balançando de leve; ao abalo treme e se aperta nas asas.
      const flinch = ease(0.08, 0.45, rumble)
      const sway = bat.lean + 0.035 * Math.sin(t * 0.8 + i * 1.7) + 0.1 * flinch * Math.sin(t * 47 + i)
      const [cos, sin] = [Math.cos(sway) * bat.size, Math.sin(sway) * bat.size]
      pen.save()
      pen.transform(cos * (1 - 0.16 * flinch), sin, -sin, cos * (1 - 0.1 * flinch), x, y)
      pen.drawImage(hanging, -6, 0, 12, 20)
      pen.restore()
      return
    }
    const [nx, ny] = flight(bat, t + 0.03, startled + 0.03, calm, i)
    const loose = ease(0, 26, away)
    const tilt = Math.max(-0.5, Math.min(0.5, (nx - dx) * 0.05)) + Math.PI * (1 - loose) * (i % 2 ? 1 : -1)
    flying(pen, x, y + 9 * bat.size * (1 - loose), bat.size * (1 + 0.35 * near), tilt, 0.25 + 0.75 * Math.sin(t * 34 + i * 1.9) - (ny - dy) * 0.03, 0.3 + 0.7 * loose)
  }))
}
