import { noise } from '../../../battle/art'
import type { Pen } from '../brush'
import type { Air } from '.'
import { COLUMNS, ease, wherever } from './drift'

/*
 * A água que fez tudo isto: a gota engorda na ponta, treme, solta e cai. Na água abre anéis; na estalagmite, respinga. Não para
 * nem quando ele cai.
 */
interface Drop {
  /** Onde pende e onde bate, na camada em que corre. */
  x: number; from: number; to: number; speed: number
  /** De quantos em quantos segundos cai e quanto o relógio dela está adiantado. */
  every: number; ahead: number
  /** Meia largura do anel maior; sem ele, bateu em pedra. */
  ring?: number
  /** Quanto ela aparece maior do que as do fundo. */
  size: number
}
/** A última cai na poça de cá (POND, em floor.ts), do teto acima do quadro. */
export const DROPS: Drop[] = [
  { x: 500, from: 232, to: 334, speed: COLUMNS, every: 5.2, ahead: 0.6, size: 1 },
  { x: 902, from: 206, to: 286, speed: COLUMNS, every: 6.7, ahead: 3.1, size: 1 },
  { x: 549.4, from: 102, to: 453, speed: COLUMNS, every: 4.4, ahead: 1.7, ring: 19, size: 0.9 },
  { x: 768.4, from: 88, to: 435, speed: COLUMNS, every: 7.9, ahead: 5, ring: 17, size: 0.9 },
  { x: 424, from: -12, to: 728, speed: 1, every: 8.6, ahead: 2.2, ring: 34, size: 1.7 },
]
/** Unidades por segundo ao quadrado: a mesma das estalactites que caem. */
const FALL = 900
/** Segundos entre soltar e bater. */
export const falling = ({ from, to }: Drop) => Math.sqrt((2 * (to - from)) / FALL)
const RIPPLE = 1.9

const bead = (pen: Pen, x: number, y: number, rx: number, ry: number) => {
  pen.beginPath()
  pen.ellipse(x, y, rx, ry, 0, 0, 7)
  pen.fill()
}
function drop(pen: Pen, one: Drop, x: number, t: number) {
  const { from, to, every, ahead, ring, size } = one
  const clock = (t + ahead) % every
  const fall = falling(one)
  if (clock < fall) {
    // Caindo: estica com a velocidade.
    const y = from + (FALL * clock * clock) / 2
    pen.fillStyle = 'rgba(196,228,220,.62)'
    bead(pen, x, y, 0.95 * size, (1.5 + clock * 5.4) * size)
    return
  }
  // A próxima engorda na ponta; perto de soltar, treme e pende.
  const grown = ease(fall + 0.4, every, clock)
  const heavy = ease(every - 0.7, every, clock)
  if (from > 0) {
    pen.fillStyle = 'rgba(170,206,198,.55)'
    bead(pen, x + 0.3 * heavy * Math.sin(t * 31), from + grown * 1.4 + heavy * 1.6, 1.5 * grown * size, (1.5 * grown + 1.2 * heavy) * size)
    pen.fillStyle = 'rgba(236,252,246,.8)'
    pen.fillRect(x - 0.7, from + grown * 0.8, 0.8 * grown, 1.1 * grown)
  }
  const since = clock - fall
  if (since > RIPPLE) return
  // Respingo: gotas miúdas que sobem e caem em arco.
  pen.fillStyle = `rgba(190,226,216,${0.6 * (1 - ease(0.1, 0.42, since))})`
  if (since < 0.42) {
    for (let i = 0; i < 4; i++) {
      const way = (i - 1.5) * 15 * (0.7 + 0.6 * noise(i + every))
      const up = (62 + 34 * noise(i * 3 + every)) * since - 260 * since * since
      if (up > 0) bead(pen, x + way * since * size, to - up * size, 0.7 * size, 0.7 * size)
    }
  }
  if (!ring) return
  pen.lineWidth = 0.9 * Math.sqrt(size)
  for (const late of [0, 0.26, 0.56]) {
    const k = (since - late) / (RIPPLE - late)
    if (k <= 0) continue
    pen.strokeStyle = `rgba(186,224,214,${0.55 * (1 - k) ** 1.6 * (1 - late)})`
    pen.beginPath()
    pen.ellipse(x, to, ring * Math.sqrt(k), ring * 0.17 * Math.sqrt(k), 0, 0, 7)
    pen.stroke()
  }
}
/** As das colunas ficam atrás dele; a da poça de cá, na frente. */
export function drops(pen: Pen, air: Air, near: boolean) {
  for (const one of DROPS) {
    if ((one.speed === 1) === near) wherever(one.x, air, one.speed, 40, (x) => drop(pen, one, x, air.t))
  }
}
