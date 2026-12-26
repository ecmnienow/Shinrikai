import { add, angleOf, noise, num, polar, samples, STILL, type Pt } from '../../../../battle/art'
import { lerp } from '../../../parts/Skeleton'
import { line } from './kit'

/*
 * Eletricidade nos espinhos: a corrente nasce na cernelha, sobe a crina e se espalha pelos chifres, da raiz à ponta de cada
 * um, e salta para o vizinho. Vai dentro da peça do espinho, para cair com ele e acompanhar o giro da cabeça.
 */

/** Descarga de um espinho: a vez dele na subida, a raiz, a ponta e o salto até o vizinho. */
export type Volt = { turn: number; from: Pt; to: Pt; leap?: [Pt, Pt] }

/** Voltas da corrente: a crina primeiro, depois os chifres, da bochecha à testa. */
export const MANE_TURNS = 6
const horn = (turn: number, from: Pt, to: Pt, leap?: [Pt, Pt]): Volt => ({ turn: MANE_TURNS + turn, from, to, leap })
/** No sistema da cabeça. Valem para a lâmina do elmo e para o chifre do crânio, que corre por dentro dela. */
export const HORN_VOLTS = {
  spur: horn(0, [303, 109], [335, 116]),
  cheek: horn(1, [314, 91], [366, 95]),
  long: horn(2, [352, 60], [437, 24], [[404, 34], [380, 21]]),
  blade: horn(3, [280, 76], [379, 21]),
  high: horn(4, [286, 53], [367, 13], [[366, 14], [379, 21]]),
  crest: horn(5, [250, 60], [287, 39]),
}

const WAVE = { every: 3.2, step: 0.08, snap: 0.06 }
/** Trechos acesos de cada forma do raio, em segundos desde a vez do espinho: as duas se revezam, e um estalo solto vem depois. */
const FLICKER = [[[0, 0.07], [0.15, 0.2], [0.3, 0.37]], [[0.07, 0.15], [0.2, 0.27]]]

const zigzag = (a: Pt, b: Pt, seed: number, swing: number) => {
  const [n, deg] = [Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)), angleOf(a, b)]
  return samples(n).map((u, i) => add(lerp(a, b, u), polar(i === 0 || i === n ? 0 : (noise(seed + i * 3) - 0.5) * swing, deg + 90)))
}
/** Raio com um galho que escapa no meio do caminho. */
const boltOf = ({ from, to, leap }: Volt, seed: number) => {
  const trunk = zigzag(from, to, seed, 11)
  const fork = trunk[Math.floor(trunk.length * (0.35 + noise(seed) * 0.3))]
  const twig = add(fork, polar(12, angleOf(from, to) + (noise(seed + 1) > 0.5 ? 42 : -42)))
  return line(trunk) + line(zigzag(fork, twig, seed + 50, 6)) + (leap ? line(zigzag(...leap, seed + 90, 9)) : '')
}

export const electric = (volt: Volt) => {
  if (STILL) return ''
  const { turn, to } = volt
  const start = 0.02 + turn * WAVE.step
  const shapes = FLICKER.map((spans, k) => {
    // O estalo que passaria do fim do laço cai no começo dele, antes da vez do espinho.
    const late = (start + 1.5 + noise(turn * 7 + k) * 1.1) % (WAVE.every - WAVE.snap)
    const steps = [...spans.map(([on, off]) => [start + on, start + off]), [late, late + WAVE.snap]].sort(([a], [b]) => a - b).flatMap(([on, off]) => [[on, 1], [off, 0]])
    const d = boltOf(volt, turn * 31 + k * 13)
    return `<g opacity="0"><animate attributeName="opacity" calcMode="discrete" values="0;${steps.map(([, v]) => v).join(';')}" keyTimes="0;${steps.map(([t]) => (t / WAVE.every).toFixed(4)).join(';')}" dur="${WAVE.every}s" repeatCount="indefinite"/>`
      + `<circle cx="${num(to[0])}" cy="${num(to[1])}" r="${k ? 7 : 10}" fill="url(#sango-flare)"/>`
      + `<path d="${d}" stroke="#2F9CFF" stroke-width="3.6" opacity=".45"/><path d="${d}" stroke="#E8FAFF" stroke-width="1.1"/></g>`
  })
  return `<g class="sango-volt" fill="none" stroke-linecap="round" stroke-linejoin="round" data-sound="volt" data-begin="${num(start)}" data-period="${WAVE.every}">${shapes.join('')}</g>`
}
