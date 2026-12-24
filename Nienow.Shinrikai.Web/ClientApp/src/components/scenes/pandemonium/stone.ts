import { bands, outlines, slopes, swell } from './contour'
import { plates } from './crust'
import { BOTTOM, noise } from './layout'
import { clamp, field, gridOf, ramp, type Grid } from './planes'
import type { Shape } from './sculpt'

/*
 * A rocha de magma em que o dragão pisa: um afloramento largo e baixo no meio do lago, de blocos grossos de basalto. Os blocos
 * nascem no plano do lago (GROUND) e cada um sobe a sua altura; de cada coluna da tela fica, da frente para o fundo, o que se
 * vê deles: o alto e a face da frente.
 */
const STEP = 2
const GROUND = gridOf(4, 556, 770, BOTTOM - 556, STEP)
export const SCREEN: Grid = { ...GROUND, y: 500, ny: (BOTTOM - 500) / STEP + 1 }
const BLOCKS = plates(GROUND, { y0: 500, y1: 668, h: [14, 29], w: [72, 124], seed: 58, jitter: 0.95, warp: 0.035, merge: 0.16, squash: 0.6 })
const [LUCK, LEAN_A, LEAN_B, SHADE] = [1, 2, 3, 4].map(BLOCKS.dice)

/** Onde ficam os pés: ali o alto vai inteiro até a quina da frente, sem degrau. */
const under = (x: number) => Math.max(ramp(Math.abs(x - 160), 88, 58), ramp(Math.abs(x - 420), 100, 70))
/** Altura de cada bloco sobre o lago; zero é o que ficou de fora da rocha. */
const RISE = BLOCKS.sites.map(([x, y], id) => {
  const [left, right] = [50 + ((y - 600) / 9) ** 2, 748 - ((y - 590) / 6.5) ** 2]
  if (x < left || x > right || y < 560 || y > 641) return 0
  // As pontas sobem em ombros, a frente desce em degraus, e sob ele a pedra é quase plana.
  const shoulder = Math.max(ramp(x, 104, 58) * 24, ramp(x, 638, 700) * 34) * (0.35 + 0.65 * LUCK[id])
  const step = ramp(y, 612, 628) * (5 + 17 * LUCK[id]) * (1 - under(x))
  return 32 + shoulder - step + (y < 576 ? LUCK[id] * 7 : 0)
})
// Os pés nunca ficam sem apoio, mesmo onde o sorteio abriu um vão.
const core = (x: number, y: number) => x > 74 && x < 690 && y > 570 && y < 628 + 9 * under(x)
const LIFT = field(GROUND, (x, y, i) => {
  const id = BLOCKS.id[i]
  if (!RISE[id]) return core(x, y) ? 30 : 0
  // Duas pontas de pedra à frente, sob os pés, e entre elas uma enseada por onde a lava entra.
  if (y > 629 + 14 * under(x) + 3 * Math.sin(x / 17)) return 0
  const loose = 1 - 0.8 * Math.max(under(x), ramp(x, 70, 110) * ramp(x, 640, 600) * ramp(y, 626, 616))
  return RISE[id] + (BLOCKS.a[i] * (LEAN_A[id] - 0.5) + BLOCKS.b[i] * (LEAN_B[id] - 0.5)) * 9 * loose
})

const size = SCREEN.nx * SCREEN.ny
/** De cada ponto da tela: o ponto do chão que aparece nele (-1 é lago) e, na face, a distância até a quina de cima. */
const SEEN = new Int32Array(size).fill(-1)
const DROP = new Float32Array(size)
/** Na face, quanto falta até o pé dela, se ela se apoia em outro bloco e não na lava. */
const BASE = new Float32Array(size).fill(99)
/** Silhueta por coluna: onde a rocha começa, no alto, e onde ela entra na lava. */
export const TOPS = new Float32Array(SCREEN.nx).fill(1e4)
export const FEET = new Float32Array(SCREEN.nx).fill(-1e4)
for (let c = 0; c < SCREEN.nx; c++) {
  let seen = SCREEN.ny
  for (let r = GROUND.ny - 1; r >= 0; r--) {
    const i = r * GROUND.nx + c
    if (LIFT[i] <= 0) continue
    const y = GROUND.y + r * STEP
    if (FEET[c] < 0) FEET[c] = y
    const row = Math.max(0, Math.round((y - LIFT[i] - SCREEN.y) / STEP))
    const wall = seen - row > 2
    for (let k = Math.min(seen - 1, Math.round((y - SCREEN.y) / STEP)); k >= row; k--) {
      SEEN[k * SCREEN.nx + c] = i
      DROP[k * SCREEN.nx + c] = wall ? (k - row) * STEP : 0
      if (wall && TOPS[c] < 1e4) BASE[k * SCREEN.nx + c] = (seen - k) * STEP * 0.9
    }
    if (row < seen) TOPS[c] = SCREEN.y + row * STEP
    seen = Math.min(seen, row)
  }
}

/** Distância até a junta mais próxima: no alto a do plano, na face a fresta em pé entre dois blocos vizinhos. */
const CLEFT = field(SCREEN, (_x, _y, k) => {
  const i = SEEN[k]
  if (DROP[k] > 0) return BASE[k]
  // Na quina de um degrau não há fresta: do outro lado o bloco é mais baixo.
  return i < 0 || RISE[BLOCKS.across[i]] < RISE[BLOCKS.id[i]] - 5 ? 99 : BLOCKS.gap[i]
})
for (const way of [1, -1]) {
  for (let r = 0; r < SCREEN.ny; r++) {
    let far = 99
    for (let n = 1; n < SCREEN.nx; n++) {
      const k = r * SCREEN.nx + (way > 0 ? n : SCREEN.nx - 1 - n)
      const [one, two] = [SEEN[k], SEEN[k - way]]
      if (one < 0 || two < 0) far = 99
      else if (BLOCKS.id[one] === BLOCKS.id[two]) far += STEP * 0.6
      else far = Math.abs(RISE[BLOCKS.id[one]] - RISE[BLOCKS.id[two]]) > 12 ? 99 : 0
      CLEFT[k] = Math.min(CLEFT[k], far)
    }
  }
}

const [SWAY, GRIT, FINE, STREAK] = [swell(GROUND, 34, 11, 12), swell(GROUND, 9, 4, 31), swell(GROUND, 4.5, 2.2, 32), swell(SCREEN, 7, 26, 77)]
const SKIN = field(GROUND, (_x, _y, i) => {
  const id = BLOCKS.id[i]
  // Pāhoehoe: em alguns blocos a pele esfriou franzida, em cordas.
  let rope = 0
  if (SHADE[id] > 0.7) {
    const v = BLOCKS.b[i] + BLOCKS.a[i] ** 2 * 0.9 + BLOCKS.a[i] * (LEAN_A[id] - 0.5) + SWAY[i] * 0.12
    rope = Math.sin(v * 30) * 1.3 * ramp(BLOCKS.edge[i], 0.05, 0.16)
  }
  return ramp(BLOCKS.gap[i], 0, 3) * 3.2 + SWAY[i] * 2.6 + GRIT[i] * 1.2 + FINE[i] * 0.6 + rope + (BLOCKS.a[i] * (LEAN_A[id] - 0.5) + BLOCKS.b[i] * (LEAN_B[id] - 0.5)) * 8
})
const TOP_LIGHT = slopes(GROUND, SKIN, (nx, ny, nz, i) => 0.5 + clamp(-ny * 1.1 + nx * 0.16, 0, 0.55) * 0.8 - clamp(ny) * 0.55 + (nz - 0.85) * 0.5 + (SHADE[BLOCKS.id[i]] - 0.5) * 0.2)
const THICK = swell(SCREEN, 15, 6, 17)
/** Face de cada bloco em dois ou três planos, uns de frente para a luz e outros não. */
const facet = (x: number, id: number) => noise(Math.floor((x + LUCK[id] * 40) / (13 + LUCK[id] * 16)) * 5.1 + id)
const COLD = field(SCREEN, (x, y, k) => {
  const i = SEEN[k]
  if (i < 0) return -1
  const spread = 0.55 + 0.6 * Math.exp(-(((x - 320) / 300) ** 2))
  if (DROP[k] <= 0) return clamp(TOP_LIGHT[i] * spread, 0.004, 0.999)
  const lip = Math.exp(-(DROP[k] - 1) / 2.2) * 0.34
  return clamp((lip + 0.07 + facet(x, BLOCKS.id[i]) * 0.17 + STREAK[k] * 0.1) * (1 - ramp(y, 604, 642) * 0.4) * ramp(CLEFT[k], 0, 2.4), 0.004, 0.999)
})
/** Calor da lava na pedra: a quina de trás, as faces, acesas de baixo, e a beira das frestas. */
const HOT = field(SCREEN, (x, y, k) => {
  if (SEEN[k] < 0) return -1
  const c = k % SCREEN.nx
  if (DROP[k] <= 0) return Math.exp(-(y - TOPS[c]) / 3.4) * 0.8 - 0.04
  return Math.exp(-(FEET[c] - y + THICK[k] * 12) / 8) * (0.62 + facet(x, BLOCKS.id[SEEN[k]]) * 0.16) - 0.04
})
/** A rocha como peça de sculpt.ts, para tapar o que está atrás dela. */
export const MASS: Shape = { grid: SCREEN, z: COLD, mask: field(SCREEN, (_x, _y, k) => (SEEN[k] < 0 ? -1 : 1)) }
export const PLANES = bands(SCREEN, COLD, ['#0a0709', '#1a1418', '#322b32', '#524c56', '#7b7681', '#aaa6b2'], 11)
export const SCORCH = outlines(SCREEN, HOT, [0.16, 0.32, 0.5, 0.68])

// Longe dos pés do dragão, em pontos: o peso dele abre a pedra ali, e dali para fora ela esfria quando ele cai.
const AWAY = field(SCREEN, (x, y) => Math.sqrt(Math.min((x - 178) ** 2 + ((y - 574) * 3.4) ** 2, (x - 420) ** 2 + ((y - 577) * 3.4) ** 2)))
const EMBER = swell(SCREEN, 58, 17, 91)

// Fios de lava que escorrem pela face da frente: lugar e meia largura.
const STREAMS: [x: number, half: number][] = [[276, 4], [436, 3.2], [614, 4.6]]
const RUN = field(SCREEN, (x, y, k) => {
  if (DROP[k] <= 0) return -9
  const low = ramp(DROP[k], 0, 26)
  return Math.max(...STREAMS.map(([at, half]) => half * (0.4 + 0.8 * low) * (1 + THICK[k] * 0.7) - Math.abs(x - at - 4 * low * Math.sin(y / 9 + at))))
})
/** Por onde cada fio escorre: lugar, quina e pé. */
export const FALLS = STREAMS.map(([x]) => {
  const c = Math.round((x - SCREEN.x) / STEP)
  let row = Math.round((FEET[c] - SCREEN.y) / STEP)
  while (row > 0 && DROP[row * SCREEN.nx + c] > 0) row--
  return [x, SCREEN.y + row * STEP, FEET[c]]
})
// Três voltas de frestas, dos pés para fora, que se sobrepõem para a emenda não aparecer.
const ROUNDS = [[-60, -40, 86, 104], [66, 84, 200, 222], [178, 198, 2000, 2001]]
/**
 * Frestas acesas da rocha nos níveis dados (0 é a borda da lava, menos é o clarão, mais é o miolo): wide é a meia largura e from
 * o calor em que elas começam a abrir.
 */
export const veins = (round: number, wide: number, from: number, levels: number[]) => outlines(SCREEN, field(SCREEN, (_x, _y, k) => {
  if (SEEN[k] < 0) return -9
  const [a, b, c, d] = ROUNDS[round]
  const here = ramp(AWAY[k], a, b) * (1 - ramp(AWAY[k], c, d))
  if (here <= 0) return -9
  const heat = 0.34 + EMBER[k] * 0.75 + 0.55 * Math.exp(-((AWAY[k] / 95) ** 2)) + (DROP[k] > 0 ? 0.12 : 0)
  const open = wide * ramp(heat, from, from + 0.4) * here * (1 + THICK[k] * 1.1)
  const run = round === 2 && RUN[k] > -9 ? RUN[k] + (wide - 2) * 0.8 : -9
  return Math.max(open > 0.15 ? open - CLEFT[k] : -9, run)
}), levels)
