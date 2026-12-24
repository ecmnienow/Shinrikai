import { noise } from '../../../battle/art'
import type { Pt } from '../../../scenes/cavern/brush'
import type { Detail } from '.'
import { along, bow, each, etch, mix, moved, piece, ribbon, rough, swell } from './growth'
import { LIMBS } from './limbs'
import { WINGS } from './wings'

/** Cristas das pregas da barriga, de trás para a frente, com a grossura do couro em cada uma. */
const FOLDS: [thick: number, crest: Pt[]][] = [
  [3.4, [[650, 317], [659, 324], [668, 333], [679, 345], [690, 356]]],
  [4, [[641, 328], [652, 334], [662, 345], [671, 354], [683, 363], [692, 368]]],
  [4.4, [[630, 342], [640, 346], [648, 353], [657, 365], [669, 374], [684, 381], [700, 387], [720, 394]]],
  [4.6, [[629, 364], [636, 372], [645, 381], [659, 388], [676, 395], [694, 403], [714, 411]]],
  [4.8, [[620, 386], [630, 395], [645, 403], [659, 409], [674, 414], [690, 418]]],
  [4.4, [[616, 414], [630, 423], [646, 429], [662, 433], [678, 435], [700, 436], [716, 440]]],
  [3.4, [[606, 446], [627, 446], [642, 449], [658, 447], [675, 446], [694, 449], [712, 452]]],
  [3, [[604, 465], [628, 465], [647, 467], [663, 465], [676, 462], [700, 464]]],
  [3, [[600, 469], [616, 471], [632, 470], [652, 469]]],
  [3, [[623, 490], [634, 487], [647, 482], [664, 481], [682, 481], [700, 478]]],
  [2.6, [[600, 493], [622, 494], [638, 490], [652, 485], [671, 484], [686, 484]]],
  [2.4, [[645, 500], [657, 494], [668, 490], [683, 490]]],
]
/** Percorre cada crista de step em step, com um número de sorte por ponto. */
const walk = <T,>(step: number, visit: (at: Pt, angle: number, thick: number, k: number) => T[]) => FOLDS.flatMap(([thick, crest], f) => {
  const long = Math.hypot(crest[crest.length - 1][0] - crest[0][0], crest[crest.length - 1][1] - crest[0][1])
  return Array.from({ length: Math.floor(long / step) }, (_, i) => {
    const k = noise(f * 97 + i * 5)
    return visit(...along(crest, Math.min(0.99, ((i + 0.2 + 0.6 * k) * step) / long)), thick, k)
  }).flat()
})
const beside = ([x, y]: Pt, angle: number, ahead: number, across: number): Pt => [x + Math.cos(angle) * ahead - Math.sin(angle) * across, y + Math.sin(angle) * ahead + Math.cos(angle) * across]

/** Dobras da garganta e do peito, que descem quase a pique. */
const THROAT: Pt[][] = [[[664, 292], [690, 322], [720, 356]], [[690, 276], [712, 304], [738, 338]], [[724, 270], [748, 300], [768, 322]], [[752, 264], [776, 296], [792, 308]]]
const GRAIN = [...THROAT, ...FOLDS.map(([, crest]) => crest)].flatMap((line) => line.slice(1).map((b, i): [Pt, number] => [mix(line[i], b, 0.5), Math.atan2(b[1] - line[i][1], b[0] - line[i][0])]))
/** Rumo das pregas em qualquer ponto: a média das cristas e das dobras da garganta, pesando mais as de perto. */
function flow(x: number, y: number) {
  let [cos, sin] = [0, 0]
  for (const [[gx, gy], angle] of GRAIN) {
    const pull = 1 / ((gx - x) ** 2 + (gy - y) ** 2 + 30)
    cos += Math.cos(angle) * pull
    sin += Math.sin(angle) * pull
  }
  return Math.atan2(sin, cos)
}
/** Pontos espalhados pela barriga e pela garganta, com o rumo da prega e um número de sorte. */
const scatter = (count: number, seed: number) => Array.from({ length: count }, (_, i): [at: Pt, angle: number, k: number] => {
  const y = 268 + 250 * noise(i * 3 + seed)
  const at: Pt = [596 + (y < 350 ? 60 : 0) + (y < 350 ? 140 : 132) * noise(i * 5 + seed), y]
  return [at, flow(...at), noise(i * 7 + seed)]
})
/** Fibra do couro: riscos curtos e falhados que correm com a prega. */
const fibres = (drop: number, width: number) => () => scatter(520, 3).map(([at, angle, k]) => {
  const next = beside(at, angle, 3 + 4 * k, 0)
  return ribbon(moved([at, next, beside(next, flow(...next), 2 + 3 * k, 0.4)], 0, drop), swell(width * (0.6 + 0.8 * k)), 1)
})
/** Rugas miúdas de través, em moitas: a pele de elefante que quebra onde a prega dobra. */
const wrinkles = (drop: number, width: number) => () => scatter(520, 11).filter(([[x, y]]) => y > 330 && noise(Math.floor(x / 13) + Math.floor(y / 9) * 17) > 0.45).map(([at, angle, k]) =>
  ribbon(moved([beside(at, angle, (k - 0.5) * 1.5, -0.9 - k), at, beside(at, angle, (0.5 - k) * 1.5, 0.8 + k)], drop, 0), swell(width * (0.6 + 0.7 * k)), 1))
/** Beirada da prega: o couro engrossa em calos irregulares, com luz em cima. */
const calluses = (lift: number, grow: number) => () => walk(7, (at, angle, thick, k) => (k < 0.35 ? [] : [Array.from({ length: 8 }, (_, i): Pt => {
  const r = grow * (0.7 + 0.5 * noise(at[0] + i))
  return beside(at, angle, Math.cos(i * 0.785) * r * (1.6 + 1.6 * k), Math.sin(i * 0.785) * r * thick * 0.24 - thick * lift)
})]))
/** Brilho úmido, em traços partidos no alto de algumas pregas. */
const shine = () => walk(11, (at, angle, thick, k) => (k < 0.45 ? [] : [ribbon(bow(beside(at, angle, -4.5 * k, -thick * 0.18), beside(at, angle, 0, -thick * 0.28), beside(at, angle, 6 * k, -thick * 0.16), 5), swell(1.1 * k), 1)]))

const belly = piece([
  etch('#c99a8078', calluses(0.06, 0.95)), etch('#b98f7760', calluses(0.16, 0.55)),
  etch('#c39a8126', fibres(0.7, 0.8)), etch('#150a0898', fibres(0, 0.9)), etch('#150a0870', wrinkles(0, 0.7)),
  etch('#f3dccba8', shine),
])

/** Couro entre as placas: rugas longas e frouxas ao comprido do tronco, quase no escuro. */
const RUGAE = Array.from({ length: 130 }, (_, i): Pt[] => {
  const x = 110 + 520 * noise(i * 3)
  const top = Math.max(322, 548 - Math.max(0, x - 110) * 1.35)
  const y = top + (548 - top) * noise(i * 5 + 1)
  const [long, lean] = [14 + 26 * noise(i * 7), Math.min(0, (x - 300) / 420)]
  return rough(bow([x, y], [x + long * 0.5, y + long * lean * 0.5 + 3], [x + long, y + long * lean], 4), 1.4, 5)
})
const rugae = (drop: number, width: number) => () => RUGAE.map((line, i) => ribbon(moved(line, 0, drop), swell(width * (0.5 + 0.9 * noise(i))), 1))
/** Papada lisa de baixo da barriga: dobras largas que caem, para ela não ficar chapada. */
const SAGS: Pt[][] = [
  [[570, 494], [590, 503], [614, 506], [640, 500]], [[574, 508], [598, 517], [624, 517], [650, 508]], [[586, 522], [610, 529], [636, 526], [660, 517]], [[566, 482], [584, 490], [604, 491]],
  [[604, 498], [618, 499], [630, 496]], [[600, 511], [616, 512], [630, 510]], [[616, 522], [630, 521], [642, 517]], [[596, 535], [616, 537], [636, 533]], [[572, 472], [586, 478], [600, 479]],
]
const sags = (drop: number, width: number) => () => SAGS.map((line, i) => ribbon(moved(rough(line, 1.4, 6), 0, drop), swell(width * (0.6 + 0.7 * noise(i))), 0.8))
/** Por baixo da cauda, onde ela arrasta: escudos largos, gastos pelo chão. */
const SCUTES = Array.from({ length: 13 }, (_, i): [Pt, Pt] => [mix([98, 560], [212, 536], i / 12), mix([104, 573], [222, 546], i / 12)])
const scutes = (drop: number, width: number) => () => SCUTES.map(([a, b]) => ribbon(moved(bow(a, [a[0] + 7, (a[1] + b[1]) / 2], b, 5), drop, 0), swell(width)))
const pores = etch('#000000b0', () => Array.from({ length: 260 }, (_, i) => {
  const [x, y] = [90 + 540 * noise(i * 3), 330 + 240 * noise(i * 5 + 2)]
  return [[x - 0.7, y], [x, y - 0.5], [x + 0.8, y + 0.1], [x, y + 0.6]] as Pt[]
}))
const hide = piece([
  etch('#4a37295c', rugae(1.2, 1.1)), etch('#000000b0', rugae(0, 1.5)), pores,
  etch('#000000b0', scutes(0, 1.8)), etch('#5a3f3190', scutes(1.4, 1.2)),
  etch('#040202b8', sags(0, 2.6)), etch('#4c30287a', sags(1.9, 1.9)), etch('#7a55465c', sags(1.4, 0.7)),
])

/** Barriga, couro, pernas, garras, asas e cauda. */
export const BODY: Record<string, Detail> = { ...each('band', 2, 18, belly), ...each('hide', 19, 43, hide), ...LIMBS, ...WINGS }
