import { CX, down, width } from './cone'
import { CRATER, HORIZON, LEFT, noise, TOP, W, type Pt } from './layout'
import { billow, clamp, contours, fbm, field, gridOf, light, loose, planes, ramp, ridges, type Field } from './planes'

/*
 * Massas do longe, com a luz já calculada: os bancos de fumaça da abóbada e as serras. Sky as pinta; Eruption usa GLARE, o
 * clarão da cratera na barriga dos rolos, e SHUT, a tampa que se fecha na queda.
 */

/** O rasgo na fumaça por onde entra a luz fria, acima da cabeça do dragão. */
export const HOLE: Pt = [330, -78]
const GRID = gridOf(LEFT - 12, TOP - 12, W + 24, HORIZON - TOP + 30, 6.5)

/*
 * Banco de fumaça: edge diz onde ele existe (positivo dentro, em unidades de 100), os rolos quebram a borda e dão o relevo.
 * A luz fria é a do rasgo e morre perto dele; a do lago acende a barriga, menos atrás do dragão. Os rolos encolhem e achatam na
 * direção do horizonte, como teto visto de baixo.
 */
function bank(edge: (x: number, y: number) => number, size: number, seed: number) {
  const puff = field(GRID, (x, y) => {
    // Longe da borda o banco nem existe.
    if (edge(x, y) < -0.6) return 0
    const far = 800 / (750 - y)
    const [u, v] = [((x - HOLE[0]) * far) / size, (800 * far) / size]
    return billow(u + fbm(u, v, seed + 40, 2) * 0.55, v + fbm(u, v, seed + 60, 2) * 0.55, seed)
  })
  const mass = field(GRID, (x, y, i) => edge(x, y) + (puff[i] - 1) * 0.9)
  const z = mass.map((h, i) => (Math.tanh(h * 2.2) * 0.42 + puff[i] * 0.42) * size)
  const cold = light(GRID, z, (nx, ny, nz, x, y, i) => {
    const [dx, dy] = [HOLE[0] - x, HOLE[1] - y]
    const d = Math.hypot(dx, dy, 60)
    const facing = clamp(((nx * dx + ny * dy) / d) * 0.75 + nz * 0.3)
    return clamp(0.04 + (facing * 0.78 + 0.28 * ramp(puff[i], 0.6, 1.3)) * (0.5 + 0.95 / (1 + (d / 165) ** 2)), 0, 0.999)
  })
  const warm = light(GRID, z, (_nx, ny, nz, x, y, i) => Math.min(mass[i] * 9, clamp(ny * 0.9 + nz * 0.12) * ramp(y, -20, 380) * (0.55 + 0.45 * ramp(Math.abs(x - 330), 170, 340))))
  return { mass, z, cold, belly: () => contours(GRID, warm, [0.08, 0.16, 0.25, 0.35]) }
}

const ROOF = bank((_, y) => 1.5 - y / 700, 130, 3)
const LEFT_BANK = bank((x, y) => (120 - x) / 120 - ((y - 10) / 165) ** 2, 120, 21)
const RIGHT_BANK = bank((x, y) => (x - 500) / 130 - (y + 40) / 75, 120, 33)
const LID = bank((x, y) => 1.5 - Math.abs(x - 322) / 190 - ((y + 60) / 135) ** 2, 110, 47)
const SMOKE = ['#1e1818', '#352a29', '#544542', '#7d6d69']
const SHADES = [0.4, 0.33, 0.25, 0.17, 0.48, 0.57, 0.67]
export const BANKS = [
  { tones: planes(GRID, ROOF.cold, ['#352a28', '#483a37', '#63534f', '#83756f', '#bdbac2'], 15), belly: ROOF.belly() },
  ...[LEFT_BANK, RIGHT_BANK].map(({ mass, cold, belly }) => ({ tones: loose(GRID, mass, cold, SMOKE, SHADES), belly: belly() })),
]
/** A fumaça que fecha o rasgo na queda: a luz fria também se apaga. */
export const SHUT = loose(GRID, LID.mass, LID.cold, ['#1f1a1c', '#332c2f', '#4b4346', '#665c5f'], [0.42, 0.32, 0.22, 0.54, 0.66])

// O banco da esquerda fica na frente do teto: o relevo que recebe o clarão é o de quem aparece.
const front = field(GRID, (_x, _y, i) => (LEFT_BANK.mass[i] > 0 ? LEFT_BANK.z[i] + 40 : ROOF.z[i]))
const glare: Field = light(GRID, front, (nx, ny, nz, x, y) => {
  if (x > 160 || y > 250 || (y > CRATER[1] && Math.abs(x - CX) < width(down(y)) + 3)) return -1
  const [dx, dy] = [CRATER[0] - x, CRATER[1] - y]
  const d = Math.hypot(dx, dy, 50)
  return clamp((nx * dx + ny * dy + nz * 25) / d) / (1 + (d / 95) ** 2) * ramp(y, 250, 170)
})
export const GLARE = contours(GRID, glare, [0.05, 0.1, 0.16, 0.23, 0.31, 0.4])

// Serras de basalto na névoa: mesas de borda roída, cada uma com a sua luz.
const crest = (x: number, base: number, tall: number, seed: number) => base - tall * clamp(0.5 + fbm(x / 95, 1.5, seed, 2) * 1.5) - noise(Math.floor(x / 7) + seed) * 3 - fbm(x / 16, 4.5, seed, 2) * 6
export const RANGES = [{ base: 404, tall: 62, seed: 12, scale: ['#4e3d3a', '#614d49', '#786561'] }, { base: 414, tall: 34, seed: 29, scale: ['#372827', '#4a3735', '#63504c'] }].map(({ base, tall, seed, scale }) => {
  const grid = gridOf(90, 330, 520, 88, 4)
  const tops = Array.from({ length: grid.nx }, (_, i) => crest(grid.x + i * grid.step, base, tall, seed))
  const top = field(grid, (_, y, i) => y - tops[i % grid.nx])
  const z = field(grid, (x, y, i) => (top[i] < -8 ? 0 : Math.tanh(top[i] / 14) * 12 + ridges(x / 26, y / 70, seed, 3) * 7))
  const lit = light(grid, z, (nx, ny, nz, _x, _y, i) => (top[i] < -4 ? -1 : clamp(0.1 - nx * 0.3 - ny * 0.6 + nz * 0.35, 0, 0.999)))
  return { outline: contours(grid, top, [0], { hard: true })[0], tones: planes(grid, lit, scale, 5, { hard: true }) }
})
