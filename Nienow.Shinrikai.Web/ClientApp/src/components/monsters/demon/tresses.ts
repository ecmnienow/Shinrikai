import type { Pt } from '../../battle/art'
import { cos, lerp, ramp, sin, type V3 } from '../body/kin'
import type { Ink } from './ink'
import type { Neck } from './neck'
import { outline, parse, type Outline } from './skin'
import type { Frame } from './skeleton'
import { rotate } from './space'
import { TRACE } from './trace'

/*
 * Juba vista de lado: o que de frente fica escondido atrás da cabeça. São os próprios cachos do desenho, copiados e deitados para
 * trás; mecha inventada, por mais que imite, lê como pena.
 */
type Lock = keyof typeof TRACE.hair
type Tress = {
  /** Cacho do desenho, com a raiz e a ponta dele; flip espelha, e flat achata a curva. */
  lock: Lock; root: Pt; tip: Pt; flip?: boolean; flat: number
  /** Onde nasce no pescoço (neck.on), o comprimento, quanto se ergue, em graus, e quanto está no fundo (1 é na frente). */
  u: number; v: number; long: number; lean: number; near: number
}
const FORKED = { lock: 'lock4', root: [272, 190], tip: [201, 225] } as const
const BOWED = { lock: 'lock5', root: [319, 193], tip: [297, 223] } as const
const HOOKED = { lock: 'lock6', root: [339, 198], tip: [302, 251] } as const
const piece = (art: { lock: Lock; root: readonly [number, number]; tip: readonly [number, number] }, rest: Omit<Tress, 'lock' | 'root' | 'tip'>): Tress => ({ lock: art.lock, root: [...art.root], tip: [...art.tip], ...rest })
/** Da mais funda à mais próxima. */
const TRESSES: Tress[] = [
  piece(FORKED, { flip: true, flat: 0.8, u: 0.92, v: 1, long: 88, lean: 2, near: 0.6 }),
  piece(BOWED, { flip: true, flat: 0.34, u: 0.2, v: 1, long: 60, lean: -38, near: 0.55 }),
  piece(HOOKED, { flip: true, flat: 0.5, u: 0.74, v: 1.5, long: 66, lean: 4, near: 0.72 }),
  piece(BOWED, { flat: 0.5, u: 0.9, v: 1.9, long: 76, lean: 18, near: 0.9 }),
  piece(BOWED, { flat: 0.46, u: 0.4, v: 1, long: 72, lean: -20, near: 0.8 }),
  piece(FORKED, { flat: 1.1, u: 0.58, v: 1, long: 82, lean: -6, near: 1 }),
]
export const TRESS_COUNT = TRESSES.length
/** Do focinho para a nuca e da garganta para a testa, com a cabeça em repouso. */
const [BACK, CROWN]: V3[] = [[0.41, 0.91, 0], [0.91, -0.41, 0]]

let model: (Outline & { spots: Pt[] })[] | null = null
/** Cada ponto do cacho no rumo dele: 0 na raiz e 1 na ponta, e quanto se afasta desse rumo. */
const modelOf = () => (model ??= TRESSES.map(({ lock, root, tip, flip, flat }) => {
  const { xy, on, ends } = parse(TRACE.hair[lock])
  const [dx, dy] = [tip[0] - root[0], tip[1] - root[1]]
  const long = dx * dx + dy * dy
  const spots = xy.map(([x, y]): Pt => [((x - root[0]) * dx + (y - root[1]) * dy) / long, ((flip ? 1 : -1) * flat * ((y - root[1]) * dx - (x - root[0]) * dy)) / long])
  return { spots, on, ends, p: new Float64Array(xy.length * 3) }
}))

export function drawTresses(ink: Ink, neck: Neck, t: number, frames: Frame[], ash: number) {
  const out = ramp(frames[0].side, 0.5, 0.95)
  ink.show('tresses', out > 0)
  if (!out) return
  // Direções da cabeça agora, há pouco e antes disso: a ponta segue a mais antiga.
  const past = frames.map(({ skull }) => [BACK, CROWN].map((axis) => rotate(skull, axis)))
  modelOf().forEach((shape, i) => {
    const { u, v, long, lean, near } = TRESSES[i]
    // Ao virar, elas deslizam para fora de trás da cabeça, já formadas.
    const [x0, y0] = neck.on(u, lerp(-1.3, v, out))
    const size = long * lerp(0.6, 1, out)
    shape.spots.forEach(([a, b], k) => {
      const s = Math.min(1, Math.max(0, a))
      const lag = s * 1.999
      const [now, then] = [past[Math.floor(lag)], past[Math.floor(lag) + 1]]
      // Na raiz, que fica na beirada da nuca, a mecha é fina: cheia, ela acabaria ali num corte reto.
      const off = b * ramp(a, -0.1, 0.4) + (1 - 0.5 * ash) * 0.06 * s * s * Math.sin(t * 2.3 - s * 3.2 + i * 1.3)
      const [back, up] = [a * cos(lean) - off * sin(lean), a * sin(lean) + off * cos(lean)]
      const at = [0, 1].map((c) => size * (back * lerp(now[0][c], then[0][c], lag % 1) + up * lerp(now[1][c], then[1][c], lag % 1)))
      shape.p.set([x0 + at[0], y0 + at[1], 0], k * 3)
    })
    const d = outline(shape)
    for (const key of [`tress.${i}.back`, `tress.${i}`]) ink.d(key, d)
    // O fundo é preto: transparente, a mecha de trás escurece sem perder o degradê da juba.
    ink.fade(`tress.${i}`, near)
  })
}
