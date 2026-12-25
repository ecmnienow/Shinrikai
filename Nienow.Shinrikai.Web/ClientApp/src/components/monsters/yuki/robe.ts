import type { Pt } from '../../battle/art'
import { fix, lerp, line, mixPt, p2, ramp, smooth, type Pen } from '../body/kin'
import { ART, type Sway } from '../body/sleeve'
import { cycle, speedAt } from '../hair/wind'

/*
 * Quimono na mesma rajada do cabelo (hair/wind.ts). O pano pesa mais que o fio: pende do braço ou da cintura, o vento o inclina até um
 * limite, e a barra chega depois do alto.
 */
/** Força do vento no pano, de 0 a 1: cresce com o quadrado da velocidade, por isso a brisa mal o move e a rajada o enche. */
const push = (speed: number) => 1 - Math.exp(-((0.48 * speed) ** 2))

const STEPS = 8
/** Manga: a bolsa sai do braço a prumo e se curva até a barra sem esticar, somando trechos. long é a altura dela e late, o atraso. */
export function sleeveSway(time: number, wind: number, long: number, late: number): Sway {
  const path: Pt[] = [[0, 0]]
  for (let k = 1; k <= STEPS; k++) {
    const v = (k - 0.5) / STEPS
    const p = push(speedAt(time - late - 0.5 * v, wind))
    const angle = p * (0.74 * ramp(v, -0.15, 0.75) + v * (0.2 * cycle(time, 7, -3.4 * v) + 0.07 * cycle(time, 11, -5 * v - 1)))
    path.push([path[k - 1][0] + (Math.sin(angle) * long) / STEPS, path[k - 1][1] + ((Math.cos(angle) - 1) * long) / STEPS])
  }
  const [ex, ey] = path[STEPS]
  // A barra gira com a manga até a metade: só deslizada de lado, ela afinaria em lâmina.
  const turn = 0.5 * ART.width * Math.sin(Math.atan2(ex, long + ey))
  const stir = 0.25 + push(speedAt(time - late - 0.5, wind))
  return (u, v) => {
    const at = Math.min(STEPS - 0.001, Math.max(0, v) * STEPS)
    const [x, y] = mixPt(path[Math.floor(at)], path[Math.floor(at) + 1], at % 1)
    const k = v ** 1.5
    return [x + 2.2 * stir * k * cycle(time, 6, -3.4 * u - 2 * v), y + k * ((0.5 - u) * turn + 0.7 * Math.sin(u * 23) + 1.5 * stir * cycle(time, 8, -5.5 * u))]
  }
}

const cubic = (a: Pt, b: Pt, c: Pt, d: Pt) => (v: number): Pt => mixPt(mixPt(mixPt(a, b, v), mixPt(b, c, v), v), mixPt(mixPt(b, c, v), mixPt(c, d, v), v), v)
/** Bordas da saia da isca, parada, e o chão. */
const [LEFT, RIGHT] = [cubic([330, 186], [326, 222], [316, 262], [302, 300]), cubic([396, 186], [418, 228], [440, 270], [450, 300])]
const GROUND = 300
/** Onde os pés empurram a barra. */
const FEET = [0.17, 0.36]
type Cloth = (u: number, v: number) => Pt
/**
 * Saia: u da borda de onde vem o vento (0) à de lá (1) e v da cintura à barra. De cá o pano cola nas pernas; de lá ele enche, uma onda
 * desce por ele e a barra levanta do chão. lift é quanto ela sobe.
 */
const skirtAt = (time: number, wind: number, lift: number): Cloth => (u, v) => {
  const [x, y] = mixPt(LEFT(v), RIGHT(v), u)
  const p = push(speedAt(time - 0.2 - 0.4 * v - 0.2 * u, wind))
  const free = v ** 1.7
  const roll = u * v * (6.5 * cycle(time, 7, -6.5 * v - 1.5 * u) + 2 * cycle(time, 11, -10 * v - 4 * u))
  const rise = lift * p * free * (15 * u ** 1.6 + 3.6 * u ** 0.7 * (1 + cycle(time, 5, -19 * u ** 1.15 - 2 * v)))
  // Na barra o pano cobre o peito dos pés e deixa as pontas de fora.
  const step = 5 * v ** 8 * FEET.reduce((sum, foot) => sum + Math.exp(-(((u - foot) / 0.075) ** 2)), 0)
  return [x + p * (free * (3 + 44 * u ** 1.2) + 6 * (1 - u) * Math.sin(Math.PI * v) + roll), Math.min(GROUND + 0.6 * v, y - rise) - step]
}
const range = (n: number, a = 0, b = 1) => Array.from({ length: n }, (_, i) => lerp(a, b, i / (n - 1)))
const [HEM, DOWN] = [range(27), range(7)]
const sheet = (cloth: Cloth) => `${line(DOWN.map((v) => cloth(0, v)))}${smooth(HEM.map((u) => cloth(u, 1)))}${smooth(DOWN.map((v) => cloth(1, v)).reverse())}Z`

/** Pregas: onde nascem na cintura, onde chegam à barra e a largura lá. */
const FOLDS: [from: number, to: number, wide: number][] = [[0.16, 0.13, 0.05], [0.36, 0.31, 0.06], [0.52, 0.5, 0.07], [0.7, 0.69, 0.08], [0.88, 0.86, 0.06]]
/** Cunhas das pregas a partir da altura top, afastadas shift larguras; elas andam com a onda da saia, mais quanto maior sway. */
const wedges = (cloth: Cloth, time: number, sway: number, scale: number, top: number, shift = 0) => FOLDS.map(([from, to, wide], k) => {
  const at = (v: number, side: number) => cloth(lerp(from, to, v) + wide * shift * v + 0.022 * sway * v * cycle(time, 7, -6.5 * v - 0.9 * k) + side * wide * scale * v ** 1.3 * (1 + 0.35 * cycle(time, 6, -4 * v - 1.7 * k)), v)
  const rows = range(6, top, 1)
  const back = rows.map((v) => at(v, 1)).reverse()
  return `${line(rows.map((v) => at(v, 0)))}L${p2(back[0])}${smooth(back)}Z`
}).join('')

/** Anéis de neve estampados: o lugar de cada um no pano parado, à barra dele. */
const SPOTS: Pt[] = [[0.281, 0.502], [0.79, 0.583], [0.085, 0.771]]
export const SKIRT_SPOTS = SPOTS.length
const STILL_SKIRT = skirtAt(0, 0, 0)
/** O estampado gira e se inclina com o pedaço de pano em que está. */
const placed = (cloth: Cloth, [u, v]: Pt) => {
  const [o, r, d] = [cloth(u, v), cloth(u + 0.04, v), cloth(u, v + 0.04)]
  const [O, R, D] = [STILL_SKIRT(u, v), STILL_SKIRT(u + 0.04, v), STILL_SKIRT(u, v + 0.04)]
  const [wide, tall] = [R[0] - O[0], D[1] - O[1]]
  const [ax, ay] = [(r[0] - o[0]) / wide, (r[1] - o[1]) / wide]
  const skew = (D[0] - O[0]) / tall
  return `matrix(${[ax, ay, (d[0] - o[0]) / tall - ax * skew, (d[1] - o[1]) / tall - ay * skew, o[0], o[1]].map((n) => Math.round(n * 1000) / 1000).join(' ')})`
}

/** Preenche as peças skirt.*: a sombra na neve, o avesso com as mesmas pregas, o pano, as pregas, a barra e o estampado. */
export function drawSkirt(ink: Pen, time: number, wind: number) {
  const cloth = skirtAt(time, wind, 1)
  const sway = push(speedAt(time - 0.4, wind))
  const behind = skirtAt(time - 0.35, wind, 0.45)
  // O pano de trás sobe menos, e as duas bordas se encontram na ponta.
  const inside: Cloth = (u, v) => mixPt(behind(u, v), cloth(u, v), ramp(u, 0.72, 1))
  const shadow = range(8, 0.3, 1).map((u) => cloth(u, 1))
  const [tip, high] = shadow[7]
  const cast = (y: number) => shadow.map(([x], i): Pt => [x + 1.5, GROUND + 0.6 + y * Math.sin((Math.PI * i) / 7) ** 0.6])
  ink.d('skirt.cast', `${line(cast(-0.8))}L${fix(tip + 3)} ${GROUND + 0.8}${smooth(cast(3.4).reverse())}Z`)
  // Quanto mais a ponta sobe, mais clara a sombra.
  ink.fade('skirt.cast', 0.34 - 0.012 * (GROUND - high))
  ink.d('skirt.back', sheet(inside))
  ink.d('skirt.pleats', wedges(inside, time, sway, 0.8, 0.6, 0.6))
  ink.d('skirt.inner', line(HEM.map((u) => inside(u, 0.994))))
  ink.d('skirt.cloth', sheet(cloth))
  ink.d('skirt.shade', wedges(cloth, time, sway, 1, 0.05))
  ink.d('skirt.deep', wedges(cloth, time, sway, 0.4, 0.3))
  ink.d('skirt.light', wedges(cloth, time, sway, 0.28, 0.08, 1.1))
  ink.d('skirt.hem', line(HEM.map((u) => cloth(u, 0.993))))
  SPOTS.forEach((at, k) => ink.move(`skirt.spot.${k}`, placed(cloth, at)))
}
