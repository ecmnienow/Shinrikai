import type { Pt } from '../../../battle/art'
import { fix } from '../../body/kin'
import { parse } from '../skin'
import { TRACE } from '../trace'
import type { Detail } from './pen'
import { RELIEF } from './relief'

/*
 * Costas da mão de cá. O desenho mostra a palma; de lado quem aparece é o outro lado dela. As placas são as do antebraço do próprio
 * desenho, com os fios de luz e os sulcos delas, levadas para o dorso e para os dedos.
 */
const loopsIn = (d: string) => d.split(/(?=[Mm])/)
/** Escamas do antebraço que servem de molde: o laço no desenho, a raiz e a ponta. */
const MOLDS = {
  wedge: { l: 5, root: [411, 316.8], tip: [421.6, 326.4] },
  leaf: { l: 1, root: [389.6, 294], tip: [409, 296] },
  short: { l: 6, root: [416, 333], tip: [429.3, 335] },
} satisfies Record<string, { l: number; root: Pt; tip: Pt }>
/** Cada placa: o molde, a raiz e a ponta dela na mão e a largura, em relação à do molde. As de trás vêm antes. */
const PLATES: [mold: keyof typeof MOLDS, root: Pt, tip: Pt, wide: number][] = [
  // Dorso, do pulso ao nó de cada dedo
  ['wedge', [417, 352], [426.6, 364], 1.25],
  ['wedge', [424, 343], [458.6, 344], 1.5],
  ['wedge', [422, 348.4], [448.4, 361.4], 1.9],
  // Primeira falange
  ['short', [425.4, 361], [418, 372.4], 0.86],
  ['short', [456, 342.4], [472, 346.4], 0.84],
  ['leaf', [443.6, 355], [449.4, 371.4], 1.36],
]
function carried(d: string, { root, tip }: { root: Pt; tip: Pt }, to: Pt, end: Pt, wide: number) {
  const [ax, ay, bx, by] = [tip[0] - root[0], tip[1] - root[1], end[0] - to[0], end[1] - to[1]]
  const [long, reach] = [ax * ax + ay * ay, Math.hypot(bx, by)]
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => {
    const [x, y] = [Number(px) - root[0], Number(py) - root[1]]
    const [along, across] = [(x * ax + y * ay) / long, ((y * ax - x * ay) / Math.sqrt(long)) * wide]
    return `${fix(to[0] + bx * along - (by / reach) * across)} ${fix(to[1] + by * along + (bx / reach) * across)}`
  })
}
const boxOf = (d: string) => {
  const { xy } = parse(d)
  const [xs, ys] = [0, 1].map((c) => xy.map((p) => p[c]))
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
}
const within = (inner: string, outer: string) => {
  const [a, b] = [boxOf(inner), boxOf(outer)]
  return a[0] > b[0] - 1 && a[1] < b[1] + 1 && a[2] > b[2] - 1 && a[3] < b[3] + 1
}
const SCALES = loopsIn(TRACE.foreR.scale)
export const BACK_PLATES = PLATES.map(([mold, root, tip, wide]) => carried(SCALES[MOLDS[mold].l], MOLDS[mold], root, tip, wide)).join('')
/** Os riscos de cada molde. */
export const BACK_LINES: Detail[] = PLATES.flatMap(([mold, root, tip, wide]) => RELIEF
  .filter((one) => one.part === 'foreR' && !one.line && (one.tone === 'edge' || one.tone === 'groove'))
  .flatMap((one) => loopsIn(one.d).filter((d) => within(d, SCALES[MOLDS[mold].l])).map((d) => ({ ...one, part: 'backR' as const, d: carried(d, MOLDS[mold], root, tip, wide) }))))

/** O que só a palma tem: o leque dos tendões, as dobras e as almofadas; as garras aparecem dos dois lados. */
export const onPalm = (d: string) => parse(d).xy.every(([x, y]) => (x > 417 && x < 455 && y > 334 && y < 365.4) || (x > 406 && x < 416 && y > 352 && y < 364) || (x > 428 && x < 438 && y > 363 && y < 369) || (x > 443 && x < 451 && y > 360 && y < 368))
