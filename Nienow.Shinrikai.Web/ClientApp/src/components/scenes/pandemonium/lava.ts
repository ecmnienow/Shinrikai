import { outlines, swell } from './contour'
import { plates } from './crust'
import { BOTTOM, HORIZON, LEFT, W } from './layout'
import { clamp, fbm, field, gridOf, ramp } from './planes'
import { sculpt, shine, type Knot } from './sculpt'
import { FEET, MASS, SCREEN, TOPS } from './stone'

/** A crosta do lago num só campo: Lake a pinta fechada e Seams acende as mesmas juntas. */
export const LAKE = gridOf(LEFT - 6, HORIZON, W + 12, BOTTOM - HORIZON + 4, 2.6)
const [FAR, NEAR] = [3.2, 45]
/** Miolo da rocha, onde o lago nunca aparece e não vale a conta. */
const buried = (x: number, y: number) => y > 560 && y < 616 && x > 60 && x < 700
/** Quanto falta de cada ponto até a rocha: negativo dentro dela, e a distância de lado conta menos, pela perspectiva. */
const SHORE_GAP = field(LAKE, (x, y) => {
  if (y < SCREEN.y - 12) return 99
  if (buried(x, y)) return -9
  const c = Math.round((x - SCREEN.x) / SCREEN.step)
  let gap = 99
  for (let n = -12; n <= 12; n += 2) gap = Math.min(gap, Math.max(n ? 0 : -99, (TOPS[c + n] ?? 1e4) - y, y - (FEET[c + n] ?? -1e4)) + Math.abs(n) * 0.8)
  return gap
})
export const CRUST = plates(LAKE, {
  y0: HORIZON - 4, y1: BOTTOM + 12, h: [FAR, NEAR], w: [34, 205], seed: 11, jitter: 0.7, warp: 0.045, merge: 0.2,
  hidden: buried,
})

// Agulhas de basalto grosso, curvas como chifres, e as ilhas de onde saem.
const HORNS: Knot[][] = [
  [[34, 482, 0, 13], [31, 467, 0, 11], [23, 450, 0, 8], [11, 435, 0, 5], [-6, 426, 0, 1]],
  [[14, 484, -4, 9], [8, 472, -4, 7.4], [-3, 462, -4, 4.8], [-17, 456, -4, 1]],
  [[51, 484, -2, 7.6], [56, 472, -2, 6], [55, 460, -2, 3.8], [48, 449, -2, 1]],
  [[640, 466, 0, 9.4], [645, 454, 0, 7.6], [655, 441, 0, 5], [671, 432, 0, 1]],
  [[656, 469, -3, 6.4], [664, 460, -3, 5], [677, 454, -3, 1]],
  [[-92, 512, 0, 16], [-99, 497, 0, 13.6], [-98, 478, 0, 9.6], [-84, 460, 0, 1.2]],
  [[-68, 517, -4, 9.6], [-66, 506, -4, 7.6], [-56, 494, -4, 1]],
  [[768, 505, 0, 15], [777, 490, 0, 12.6], [779, 470, 0, 9], [767, 451, 0, 1.2]],
  [[743, 509, -4, 8.6], [740, 498, -4, 6.6], [731, 487, -4, 1]],
]
/** Pé de cada ilha: centro, altura e raio, achatado pela perspectiva. */
export const ISLES: Knot[] = [[32, 487, -26, 40], [652, 471, -20, 28], [-86, 521, -26, 38], [758, 513, -26, 40]]
// Lascas grossas, em pé, que saem de trás das duas pontas da rocha, nos vãos entre o dragão e a moldura.
const SHARDS: Knot[][] = [
  [[61, 566, 0, 18], [57, 528, 0, 15], [46, 498, 0, 4]], [[85, 562, -3, 13], [87, 536, -3, 10], [95, 516, -3, 3]],
  [[690, 566, 2, 20], [695, 514, 2, 17], [713, 470, 2, 4]], [[662, 564, -2, 15], [659, 528, -2, 12], [647, 500, -2, 3]], [[723, 566, 0, 14], [728, 524, 0, 12], [724, 497, 0, 4]],
]
export const ISLANDS = sculpt(LAKE, [...HORNS.map((at) => ({ at, rings: 2 })), ...SHARDS.map((at) => ({ at, k: 2 })), ...ISLES.map((k) => ({ at: [k], tall: 0.17 }))], (x, y) => fbm(x / 9, y / 16, 7, 2) * 2.6)
export const SPIRES = shine(ISLANDS, ['#0f0a0c', '#1e161a', '#3a3036', '#605760', '#948c97'], 7, [330, 560, 60], 420, { bright: 1.15, shadow: false, under: [MASS] })


// Onde a crosta se abre em poça, junto da margem: centro e raios.
const POOLS = [[78, 524, 24, 3.6], [664, 510, 44, 6], [628, 519, 20, 3.4]]
const POND = field(LAKE, (x, y) => (y < 500 || y > 530 ? -9 : Math.max(...POOLS.map(([cx, cy, rx, ry]) => -Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))) + fbm(x / 16, y / 5, 8, 1) * 0.7))

// Meia largura de cada junta por ponto aberto: engorda e afina pelo caminho, e some ao longe.
const UNEVEN = swell(LAKE, 26, 7, 5)
const SLIT = field(LAKE, (_x, _y, i) => (0.3 + 0.87 * CRUST.row[i]) * clamp(1 + UNEVEN[i] * 1.35, 0.25, 2))
// O teto pela altura da placa mantém o lago quase todo de crosta, mesmo rompido.
const CAP = field(LAKE, (_x, _y, i) => (NEAR / FAR) ** CRUST.row[i] * FAR * 0.21)
const near = (x: number, c: number, r: number) => Math.exp(-(((x - c) / r) ** 2))
const ABOUT = Array.from({ length: LAKE.nx }, (_, c) => {
  const x = LAKE.x + c * LAKE.step
  return 0.3 + 0.4 * near(x, -10, 100) + 0.45 * near(x, 706, 110) - 0.3 * near(x, 390, 190)
})
const DRIFT = swell(LAKE, 90, 20, 14)
/** Calor de cada lugar do lago: mais forte ao pé do monte, da cascata e da rocha, fraco entre as pernas do dragão. */
export const HEAT = field(LAKE, (_x, y, i) => ABOUT[i % LAKE.nx] + DRIFT[i] * 0.5 + 0.45 * ramp(y, 590, 625))
// Sob a barriga dele as fendas ficam finas e sem miolo claro em qualquer faixa, para o corpo saltar.
const BELLY = field(LAKE, (x, y) => (Math.abs(x - 312) > 150 || y > 580 ? 1 : 1 - 0.72 * Math.exp(-(((x - 312) / 105) ** 4) - ((y - 512) / 40) ** 4)))

/** Fosso em volta da rocha, que o calor dela não deixa fechar: largo na frente, fino atrás, e contido entre as pernas dele. */
const MOAT = field(LAKE, (x, y, i) => (SHORE_GAP[i] > 14 ? 0 : (0.72 + 0.6 * ramp(y, 560, 610)) * clamp(1 + UNEVEN[i] * 1.5, 0.45, 1.8) * (y < 580 ? 1 - 0.6 * Math.exp(-(((x - 312) / 95) ** 4)) : 1)))
/**
 * Fendas das juntas nos níveis dados (0 é a borda da lava, menos é o clarão em volta, mais é o miolo). open dá a meia largura
 * em cada ponto, moat a largura do fosso e pool quanto as poças se abrem, de 0 a 1.
 */
export const seams = (open: (i: number) => number, levels: number[], moat = 0, pool = 0) => outlines(LAKE, field(LAKE, (_x, _y, i) => {
  if (SHORE_GAP[i] < -2 || ISLANDS.mask[i] > 2) return -2
  const slit = Math.min(CAP[i], open(i) * SLIT[i] * BELLY[i])
  const lava = Math.max(slit > 0.12 ? slit - CRUST.gap[i] : -9, MOAT[i] * moat - SHORE_GAP[i])
  // As costuras são pintadas por cima da imagem parada: têm de parar nas ilhas e na rocha.
  return Math.min(-ISLANDS.mask[i], SHORE_GAP[i], pool ? Math.max(lava, (pool + POND[i]) * 6) : lava)
}), levels)
