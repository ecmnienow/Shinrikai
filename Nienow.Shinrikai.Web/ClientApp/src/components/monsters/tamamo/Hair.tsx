import { at, frame, noise, num, polar, pt, samples, slice, useDef, type Pt } from '../../battle/art'
import { contourOf } from '../face/bone'
import { FACE_FIT } from '../face/features'
import { brush } from '../face/pen'
import { EDGE, FUR, GOLD, HAIR, TAMAMO_FACE } from './look'

/*
 * Cabelo, orelhas e dano no rosto da Tamamo. O cabelo negro (degradê tamamo-hair-grad) ganha volume em camadas: mechas
 * em faixa um pouco mais claras sobre o fundo, sulcos escuros entre elas, fios finos que seguem o caimento e as pontas
 * que se abrem. A lua fica no alto à esquerda: o anel de brilho (o "anel de anjo" do cabelo liso) é frio e cai no lado
 * de cima e da esquerda de cada massa; do lado de baixo e da direita fica o reflexo quente dos kitsunebi e da fogueira.
 *
 * Cada massa é descrita por duas cúbicas-guia (as bordas dela, no sentido do caimento); os fios são cúbicas
 * interpoladas entre as duas e recortadas em trechos (slice), e cada camada de cada massa vira um path só.
 */

/** Cabelo repartido ao meio no crânio antigo, o de parts/Face.tsx: é a forma que a calota da Nure-onna leva para o novo. */
export const CAP = 'M335 80C334 63 343 50 356 49C370 48 381 58 382 74C383 88 380 100 376 110L372 92C371 80 368 70 360 64.6L353.4 62C349 63 344.6 66.4 341.6 72C339.4 75.6 337 78 335 80Z'
// O mesmo repartido no crânio novo, com a testa à mostra.
const SCALP = 'M335 77.1C334 63.4 343 53.5 356 52.7C370 51.8 379.6 59.4 380.6 71C381.4 84 379.6 96.7 376 109.3L372 88.4C371 77.1 368 68.6 360 64.9L353.4 63.4C349 63.6 344.6 66 341.6 70C339.4 72.7 337 75.1 335 77.1Z'
// Cortinas que emolduram o rosto dos dois lados, ondulam de leve e se abrem em pontas finas sobre o ombro.
const SIDE_LOCK = 'M374 62C378.6 79 375.4 94.3 376 109.3C373 120 369 130 367.5 140C365.8 137.6 365.2 135 365.9 132C363.8 136 363.1 140 364 144C361 140.6 360.8 136 363.4 130C366.6 120 370.4 112 370 101.5C368.8 92 367.2 88 367.8 80C368 74 365 68.4 360.4 65Z'
// Fio que se solta da cortina de cá e volta para ela, sumindo na ponta.
const TEMPLE_STRAY = brush([[366.8, 73], [367.4, 80], [366.6, 87], [367.6, 95], [370.6, 103]], (t) => 0.5 * (1 - t))
const FAR_LOCK = 'M343 62.7C336.6 68.6 333.6 79.1 333.8 92.3C334 104.1 334.6 116 332.4 126C331 132 328.6 137 326 141C330 139.6 333 136.6 335 133C334.8 137 333.4 141 331.6 144C335.6 141 338.4 136 339.4 130C339.8 120 338.8 106.7 338.8 94.3C338.8 82.9 340 71.5 345 64.2Z'
// Mechas da frente: descem por trás do rosto e caem sobre o ombro de cá, por fora do colo, em duas pontas desiguais.
const FRONT_LOCKS = 'M374 96.6C378 114 384 124 388 138C392 150 392 166 390 182C389 192 386 200 382 208C384 198 385 190 384 180C383.6 168 382 156 379 146C376 136 373 126 372 114Z M377 102C383 118 391 128 395 142C398 154 398 168 396 182C395 172 393 162 390 152C387 140 380 126 376 116Z'
const FRONT_SHEEN = 'M374.4 109.3C379 122 383 134 386 148C388 162 387 176 385 192M379 114C385 126 390 138 393 152'
// Fios soltos que escapam das mechas e da cortina de lá.
const STRAYS = 'M384 180C386 192 388 200 392 206M336 130C334 136 330 142 324 146M364 132C362.6 138 363 144 366 150'
// Taregami: o cabelo desce solto pelas costas até o chão.
const BACK_HAIR = 'M352 53.5C367 50 381 57 384.6 70C387 86 391 118 400.6 152C407.4 186 414 220 424 254C430 274 438 290 446 300L414 300C408 278 400 252 392 224C386 198 380 168 376 140C373.6 126 374 116 374 106Z'
const HAIR_SHEEN = 'M381.6 77.1C386 109.5 391 140 398 170C404 200 412 232 422 262M378 92.3C380 124 386 156 392 186C398 214 404 244 414 276M390 120C396 150 402 182 410 214'
const NEAR_EAR = 'M360 58.1C362 47.8 366 36 372 26.1C378 38 382 49.8 382 61.1C375 58.9 367 58.1 360 58.1Z'
const NEAR_EAR_INNER = 'M364.5 57.3C366.5 49.8 369 40.9 372 34C375 41.9 377.6 50.8 378 57.8C373.6 57.2 369 57 364.5 57.3Z'
const FAR_EAR = 'M344 59.6C345 48.8 348 38 353 28.1C358 39 361 49.8 361 59.7Z'

// Tons do cabelo: o fundo das dobras, o corpo das mechas, o fio claro, o anel do luar e o reflexo quente do fogo.
const DEPTH = '#050408'
const LOCK = '#2A2236'
const STRAND = '#4A4058'
const MOONLIT = '#B4AED6'
const MOON_CORE = '#E4E0F4'
const WARM = '#C9875A'
const RAVEN = '#5E90A8'

// Cúbica-guia de uma massa de cabelo: [início, controle, controle, fim], no sentido do caimento.
type Guide = Pt[]
// Uma massa: borda de cá (a) e borda de lá (b), quantos fios, semente, se o luar bate no lado a e onde fica o anel (t).
type Mass = { a: Guide; b: Guide; n: number; seed: number; ring: [number, number]; lit: number }

const mix = (a: Guide, b: Guide, u: number): Guide => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * u, p[1] + (b[i][1] - p[1]) * u])
const cubic = (c: Guide) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`
// Posição do fio i de n na largura (0..1), um pouco fora da grade para não parecer pente.
const lane = (i: number, n: number, seed: number) => Math.min(0.97, Math.max(0.03, (i + 0.5 + (noise(seed + i) - 0.5) * 0.7) / n))

// Fios finos: cada um começa e termina num trecho diferente da massa.
const strands = ({ a, b, n, seed }: Mass, from = 0, to = 1) => Array.from({ length: n }, (_, i) => {
  const t0 = from + noise(seed + i + 40) * (to - from) * 0.3
  const t1 = to - noise(seed + i + 80) * (to - from) * 0.3
  return cubic(slice(mix(a, b, lane(i, n, seed)), Math.max(0.001, t0), Math.min(1, t1)))
}).join('')

// Mechas: faixas afiladas entre dois fios vizinhos, que se fecham numa ponta nos dois fins do trecho.
const locks = ({ a, b, seed }: Mass, count: number, from: number, to: number) => Array.from({ length: count }, (_, i) => {
  const u = lane(i, count, seed + 300)
  const w = (0.5 + noise(seed + i + 330) * 0.5) / count
  const t0 = Math.max(0.001, from + noise(seed + i + 360) * 0.12)
  const t1 = Math.min(1, to - noise(seed + i + 390) * 0.12)
  const p = slice(mix(a, b, u - w / 2), t0, t1)
  const q = slice(mix(a, b, u + w / 2), t0, t1)
  const tip = at(mix(a, b, u), Math.min(1, t1 + 0.04))
  const root = at(mix(a, b, u), Math.max(0, t0 - 0.04))
  return `M${pt(root)}L${pt(p[0])}C${pt(p[1])} ${pt(p[2])} ${pt(p[3])}L${pt(tip)}L${pt(q[3])}C${pt(q[2])} ${pt(q[1])} ${pt(q[0])}Z`
}).join('')

// Anel do luar: traços curtos ao longo de cada fio no trecho ring, mais longos perto do lado aceso (lit = 0 ou 1).
const ring = ({ a, b, seed, ring: [r0, r1], lit }: Mass, count: number, core: boolean) => Array.from({ length: count }, (_, i) => {
  const u = lane(i, count, seed + 500)
  const near = 1 - Math.abs(u - lit)
  const mid = (r0 + r1) / 2 + (noise(seed + i + 520) - 0.5) * (r1 - r0) * 0.5
  const half = (r1 - r0) * (core ? 0.18 : 0.32) * (0.4 + near * 0.8)
  return cubic(slice(mix(a, b, u), Math.max(0.001, mid - half), Math.min(1, mid + half)))
}).join('')

// Pontas que se abrem: do fim da massa saem fios em leque, alguns passando da borda.
const tips = ({ a, b, seed }: Mass, count: number, reach: number) => Array.from({ length: count }, (_, i) => {
  const c = mix(a, b, lane(i, count, seed + 700))
  const end = at(c, 1)
  const { tx, ty, nx, ny } = frame(c, 0.98)
  const spread = (noise(seed + i + 720) - 0.5) * reach * 0.9
  const len = reach * (0.5 + noise(seed + i + 740) * 0.7)
  const from = at(c, 0.9)
  const ctrl: Pt = [end[0] + nx * spread * 0.3, end[1] + ny * spread * 0.3]
  return `M${pt(from)}Q${pt(ctrl)} ${pt([end[0] + tx * len + nx * spread, end[1] + ty * len + ny * spread])}`
}).join('')

// Taregami: a borda de dentro (junto do corpo) e a de fora (as costas), abaixo da nuca; o anel bate no terço de cima.
const BACK: Mass = { a: [[374, 106], [381, 150], [392, 226], [416, 298]], b: [[383.6, 76], [392, 130], [409, 212], [444, 299]], n: 34, seed: 11, ring: [0.12, 0.3], lit: 0 }
// A parte de cima do taregami, da coroa até a nuca, por trás da orelha.
const NAPE: Mass = { a: [[371, 64.2], [375, 73.1], [376, 88.4], [375, 106.7]], b: [[379.6, 60], [384, 69], [386, 82.9], [388, 102.4]], n: 10, seed: 23, ring: [0.1, 0.4], lit: 0 }
// Calota: as duas metades a partir da risca (a: junto da risca e da testa, b: o alto da cabeça).
const CAP_NEAR: Mass = { a: [[354.4, 63.4], [362, 64.3], [369, 71.5], [372, 88.4]], b: [[357, 53.2], [371, 52.6], [379.8, 61.4], [380.4, 74.6]], n: 18, seed: 37, ring: [0.12, 0.42], lit: 1 }
const CAP_FAR: Mass = { a: [[352.6, 63.4], [347, 63.5], [340, 67.8], [335.4, 77.1]], b: [[355.4, 53.2], [345, 54.3], [337, 62.7], [335, 75.1]], n: 14, seed: 41, ring: [0.08, 0.36], lit: 1 }
// Cortinas: a de cá em dois trechos (até a altura do queixo e depois até a ponta) e a de lá.
const SIDE_UPPER: Mass = { a: [[364, 67], [369.6, 74], [368.9, 90], [371.2, 101.5]], b: [[373.5, 64], [378, 79], [375, 94], [376, 109.3]], n: 8, seed: 53, ring: [0.05, 0.3], lit: 1 }
const SIDE_LOWER: Mass = { a: [[371.2, 101.5], [371.6, 112], [368, 120], [364.2, 132]], b: [[376, 109.3], [372.6, 120], [369.4, 130], [367.1, 140]], n: 7, seed: 59, ring: [0.2, 0.5], lit: 1 }
const FAR_SIDE: Mass = { a: [[343, 63.5], [336.6, 69.3], [333.8, 90.3], [332.6, 124]], b: [[345, 64.5], [340.6, 72.2], [338.8, 94.3], [339.2, 128]], n: 7, seed: 61, ring: [0.08, 0.3], lit: 0 }
// Mechas da frente: a larga e a fina, por cima do ombro.
const FRONT_WIDE: Mass = { a: [[373, 109.3], [378, 134], [384, 160], [383, 204]], b: [[375, 99.1], [386, 130], [392, 160], [389.6, 186]], n: 10, seed: 71, ring: [0.3, 0.52], lit: 0 }
const FRONT_THIN: Mass = { a: [[376, 112], [383, 130], [390, 150], [395, 180]], b: [[377.5, 104.1], [388, 124], [397, 148], [396.4, 180]], n: 5, seed: 79, ring: [0.34, 0.56], lit: 0 }

// Fios finos que escapam do contorno contra o céu: saem da borda de fora em arco curto e pegam o luar (side escolhe
// para que lado da guia fica o lado de fora).
const halo = (c: Guide, count: number, seed: number, side: number, from = 0.05, to = 0.95) => Array.from({ length: count }, (_, i) => {
  const t = from + ((to - from) * (i + noise(seed + i) * 0.8)) / count
  const [x, y] = at(c, t)
  const { tx, ty, nx, ny } = frame(c, t)
  const len = 2 + noise(seed + i + 40) * 3.4
  const out = side * (0.4 + noise(seed + i + 80) * 0.6)
  return `M${num(x)} ${num(y)}q${num(tx * len * 0.5)} ${num(ty * len * 0.5)} ${num(tx * len + nx * out * len)} ${num(ty * len + ny * out * len)}`
}).join('')
const CROWN_HALO = halo(CAP_NEAR.b, 10, 1700, -1) + halo(CAP_FAR.b, 8, 1720, 1)
const BACK_HALO = halo(BACK.b, 16, 1740, -1, 0.02, 0.85)
// Reflexo quente da areia acesa pelos kitsunebi e pela fogueira, no lado de baixo das pontas que se abrem perto do chão.
const FLOOR_WARM = strands({ ...BACK, n: 12, seed: 1760 }, 0.84, 1)
// A cortina de lá olha para os kitsunebi da esquerda: a borda de fora dela pega o laranja do meio para baixo.
const FAR_WARM = strands({ ...FAR_SIDE, b: mix(FAR_SIDE.a, FAR_SIDE.b, 0.3), n: 4, seed: 1800 }, 0.35, 1)
// Sombra que a higanbana joga no cabelo (a do saishi reusa o traço dele), deslocada para longe da lua.
const LILY_SHADOW = 'M379 71.1L383.6 73.9M381.6 70.5L387 70M380.8 72.2L382.4 77.1M378 71.9L375 75.3'
const FRONT_WARM = [FRONT_WIDE, FRONT_THIN].map((m, k) => strands({ ...m, n: 4, seed: 1780 + k }, 0.78, 1)).join('')
// Matéria do papel do takenaga: fibras de kōzo, a borda rasgada à mão nas duas pontas e a sombra da dobra de cima.
const PAPER_FIBERS = 'M388.4 186.6q2 -.6 3.6 .2M393.6 190.6q2.4 -.8 4 -.2M398.2 185q1.8 -.6 3.4 0M402.6 189.4q2 -.6 3.8 -.2M389.6 193.4q1.6 -.4 3 .2M404.8 184.2q1.6 -.4 2.8 .2'
const PAPER_DECKLE = 'M386 184l-.3 1.4l.6 1.2l-.2 1.6l.7 1.4l-.1 1.6l.6 1.4l0 1.2l.5 1.2l.3 1.6M409 180l.6 1.2l-.2 1.6l.7 1.4l-.1 1.4l.6 1.4l-.2 1.6l.6 1.2l.4 1.2l.1 1.4'
const PAPER_FOLD = 'M386.8 187.4L409.8 183.4'

// Sombra que a franja joga na pele, sob a linha do cabelo; a da cortina já vem no plano lateral do rosto.
const HAIRLINE = 'M341.6 70C344.6 66 349 63.6 353.4 63.4L360 64.9C368 68.6 371 77.1 372 88.4'
// Penugem da linha do cabelo, sobre a testa.
const BABY_HAIRS = [0.16, 0.4, 0.6, 0.88].map((t, i) => {
  const c: Guide = [[341.6, 70], [344.6, 66], [349, 63.6], [353.4, 63.4]]
  const [x, y] = at(c, t)
  const { tx, ty, nx, ny } = frame(c, t)
  const len = 1.4 + noise(i + 900) * 1.2
  return `M${num(x)} ${num(y)}q${num(tx * 0.4 - nx * 0.6)} ${num(ty * 0.4 - ny * 0.6)} ${num((tx * 0.5 - nx) * len)} ${num((ty * 0.5 - ny) * len)}`
}).join('')
// Risca do meio: o couro claro entre as duas metades e os fios que tombam sobre ela.
const PART = 'M353.4 63.4C353.8 59.8 354.8 56.3 356.4 53'
const PART_FALL = 'M353.8 61.6C355.6 60.8 357.6 61 359.2 62.2M354.6 58.1C356.4 57.5 358.6 57.8 360.4 59.4M354 60.2C352.4 60.3 350.4 61.4 349 62.9'

// Pelo da orelha: tufos ao longo da borda, para fora (side), com o comprimento crescendo para a ponta.
const EAR_LEFT: Guide = [[360, 58.1], [362, 47.8], [366, 36], [372, 26.1]]
const EAR_RIGHT: Guide = [[372, 26.1], [378, 38], [382, 49.8], [382, 61.1]]
const FAR_LEFT: Guide = [[344, 59.6], [345, 48.8], [348, 38], [353, 28.1]]
const FAR_RIGHT: Guide = [[353, 28.1], [358, 39], [361, 49.8], [361, 59.7]]
const tufts = (c: Guide, count: number, side: number, size: number, seed: number) => Array.from({ length: count }, (_, i) => {
  const t = (i + 0.3 + noise(seed + i) * 0.4) / count
  const [x, y] = at(c, t)
  const { tx, ty, nx, ny } = frame(c, t)
  const len = size * (0.6 + noise(seed + i + 10) * 0.6) * (0.6 + t * 0.6)
  // Inclinado para a ponta da orelha, como o pelo que cresce para cima.
  const lean = c[3][1] < c[0][1] ? 0.7 : -0.7
  const end: Pt = [x + nx * side * len * 0.55 + tx * lean * len * 1.1, y + ny * side * len * 0.55 + ty * lean * len * 1.1]
  const ctrl: Pt = [x + nx * side * len * 0.3 + tx * lean * len * 0.5, y + ny * side * len * 0.3 + ty * lean * len * 0.5]
  return `M${num(x - nx * side * 0.4)} ${num(y - ny * side * 0.4)}Q${pt(ctrl)} ${pt(end)}`
}).join('')
// Tufo branco de dentro da orelha: fios longos que sobem da base e se abrem, passando da borda do miolo.
const EAR_TUFT = Array.from({ length: 16 }, (_, i) => {
  const u = (i + 0.5) / 16
  const base: Pt = [364.8 + u * 13, 57.8 - Math.sin(u * Math.PI) * 0.6]
  const top: Pt = [369 + u * 5 + (noise(i + 940) - 0.5) * 2, 37 + Math.abs(u - 0.5) * 16 + noise(i + 950) * 5]
  return `M${pt(base)}Q${num((base[0] + top[0]) / 2 + (u - 0.5) * 4)} ${num((base[1] + top[1]) / 2)} ${pt(top)}`
}).join('')
// Veias finas do miolo, rosadas, que se ramificam para a ponta.
const EAR_VEINS = 'M371.4 57C371 51.8 371.2 45.9 372 40M371.2 50.8C369.6 47.8 368.6 44.9 368.4 41.9M371.6 46.9C373.4 44.5 374.4 41.9 374.6 39.6M369.6 55.6C368.2 53.5 367.4 51.4 367.2 48.8M373.2 55.5C374.8 53.5 375.6 51.4 375.8 48.8'
// Base da orelha: o cabelo negro sobe sobre ela em fios finos e esconde a emenda.
const EAR_BASE_LOCKS = 'M361 59.7C362.6 58.4 364.4 57.6 366.2 57.3M363.6 59.8C365.6 58.2 367.8 57.5 370 57.3M367 59.9C369.4 58.5 371.8 57.9 374.2 58.1M370.4 60.2C372.8 59 375.4 58.7 377.6 59M374.4 60.8C376.4 59.9 378.6 59.8 380.6 60.2'
const FAR_BASE_LOCKS = 'M345 60.4C346.6 59.2 348.4 58.6 350.2 58.4M348.4 60.6C350.4 59.4 352.6 58.8 354.6 58.8M352.4 61C354.4 59.9 356.6 59.5 358.6 59.8M356 61.5C357.6 60.5 359.2 60.2 360.6 60.5'
// Ponta negra da orelha: o pelo escuro desce em fios curtos sobre o dourado.
const NEAR_TIP_FRINGE = 'M369.6 32.5L369.1 35M370.8 31.9L370.6 34.8M372 31.7L372.1 35M373.2 31.9L373.5 34.8M374.4 32.5L374.9 34.8'
const FAR_TIP_FRINGE = 'M351.2 33.3L350.8 35.4M352.4 32.7L352.3 35.4M353.6 32.7L353.8 35.4M354.8 33.3L355.2 35.4'

// Saishi: a faixa de ouro gravada com arabescos e as pedras engastadas, com o brilho do luar no alto.
const SAISHI = 'M341 63.4Q350 55.5 364 55'
const SAISHI_TOP = 'M341.6 62.5Q350.4 54.9 363.8 54.3'
const SAISHI_UNDER = 'M341.8 64.2Q350.4 56.9 364 55.9'
const SAISHI_ENGRAVING = samples(12).slice(1, -1).map((t, i) => {
  const p: Pt = [(1 - t) * (1 - t) * 341 + 2 * t * (1 - t) * 350 + t * t * 364, (1 - t) * (1 - t) * 63.4 + 2 * t * (1 - t) * 55.5 + t * t * 55]
  return i % 3 === 1 ? '' : `M${num(p[0] - 0.5)} ${num(p[1] + 0.7)}q.5 -1.2 1.2 -1.2`
}).join('')
const GEMS: [number, number, number, string][] = [[347, 59.3, 1.6, '#F3D27A'], [355, 56.3, 1.8, '#C8243A'], [362, 55.3, 1.4, '#F3D27A']]

/**
 * Higanbana (lírio-aranha vermelho): seis pétalas finas recurvadas e estames longos que passam delas, curvados para
 * o mesmo lado.
 */
const spiderLily = (r: number) => ({
  petals: Array.from({ length: 6 }, (_, k) => {
    const a = k * 60 + 10
    return `M0 0Q${pt(polar(r * 0.55, a - 16))} ${pt(polar(r, a))}Q${pt(polar(r * 0.8, a + 30))} ${pt(polar(r * 0.7, a + 20))}Q${pt(polar(r * 0.5, a + 12))} 0 0Z`
  }).join(''),
  stamens: Array.from({ length: 6 }, (_, k) => `M0 0Q${pt(polar(r * 1.1, k * 60 + 22))} ${pt(polar(r * 1.65, k * 60 + 40))}`).join(''),
  // A nervura clara de cada pétala, da base até a volta da ponta, e a borda ondulada mais escura do lado de dentro.
  ribs: Array.from({ length: 6 }, (_, k) => `M${pt(polar(r * 0.15, k * 60 + 8))}Q${pt(polar(r * 0.55, k * 60 - 6))} ${pt(polar(r * 0.92, k * 60 + 8))}`).join(''),
  frills: Array.from({ length: 6 }, (_, k) => `M${pt(polar(r * 0.4, k * 60 + 22))}q${pt(polar(0.8, k * 60 + 110))} ${pt(polar(1.6, k * 60 + 60))}q${pt(polar(0.8, k * 60 + 10))} ${pt(polar(1.6, k * 60 + 60))}`).join(''),
  anthers: Array.from({ length: 6 }, (_, k) => polar(r * 1.65, k * 60 + 40)),
})
export const LILY = spiderLily(9)
const LILY_CENTER = 'M-1.6 -.6Q0 -2.2 1.6 -.6Q.6 1.8 -1.6 -.6Z'

// Rachaduras de porcelana que se abrem conforme a vida cai (limite da fração de vida, traço principal, galhos finos e
// lascas). A lasca mostra a espessura da porcelana: a borda clara de um lado e o fundo cinzento por dentro.
type Crack = { below: number; d: string; twigs: string; chips: string }
const CRACKS: Crack[] = [
  { below: 0.7, d: 'M366 65.7L362 69.3L365 72.2', twigs: 'M362 69.3L359.6 68.8L358.4 69.8M365 72.2L367.2 73.5M363.6 71.1L361.8 71.9', chips: 'M362 69.3L363.4 68.7L363.6 70Z' },
  { below: 0.6, d: 'M343 69.5L346.6 73.1L345 77.1', twigs: 'M346.6 73.1L349 72.5L350.6 73.7M345 77.1L343.4 79.1M345.4 75.3L347.4 76.3', chips: 'M346.6 73.1L345.4 72.3L345.2 73.9Z' },
  { below: 0.45, d: 'M361 83.8L358 88.4L360.6 92.3L358.4 97.8M358 88.4L353 90.2', twigs: 'M353 90.2L351.2 89.5L350 90.4M360.6 92.3L362.8 92.9M358.4 97.8L357.2 100M355.4 89.3L355 87.7', chips: 'M358 88.4L359.8 88.8L359 90ZM360.6 92.3L359.4 93.9L359.6 92.1Z' },
  { below: 0.36, d: 'M356 62L354.6 65.2L356.8 67.3L355.4 69.4', twigs: 'M354.6 65.2L352.4 65.5M356.8 67.3L358.8 66.9L359.8 67.6M355.4 69.4L353.8 70.3', chips: 'M356.8 67.3L355.6 66.8L355.4 67.7Z' },
  { below: 0.28, d: 'M343.2 86.5L346 88.9L345.2 92.3L347.8 95.4', twigs: 'M346 88.9L348.2 88.4M345.2 92.3L343.4 93.1M347.8 95.4L349.8 95.7', chips: 'M346 88.9L344.8 89.7L345.4 88.2Z' },
  { below: 0.16, d: 'M369.6 77.1L366.6 78.5L366 81.6', twigs: 'M366.6 78.5L365 77.5M366 81.6L364.4 82.5', chips: 'M366.6 78.5L367.6 79.7L366.2 79.9Z' },
]

// Kumadori da raposa, em vermelho: a chama da testa (s ≥ 2) e as linhas que crescem a cada faixa sob os olhos, no canto
// deles e nas bochechas; as listras do focinho aparecem na última.
const BROW_FLAME = 'M352 66.2Q353.6 67.9 352 69.6Q350.4 67.7 352 66.2Z'
const BROW_FLAME_SIDES = 'M351.4 69.3C349.4 68.3 349 66.7 349.8 65C350 66.6 350.6 67.9 351.8 68.8ZM352.6 69.3C354.6 68.5 355 67.2 354.2 65.5C354 67 353.4 68 352.2 68.8Z'
const BROW_FLAME_CORE = 'M352 67L352 69'
const CHEEK_MARKS = 'M354 85.3Q360 83.3 366 84.7Q360 85.5 355 86.9ZM355 88.8Q359.6 87.7 364 88.4Q360 89.1 356 90.2Z'
const EYE_FLICKS = 'M365.6 79.5Q368.1 78.5 370.3 75.7Q368.8 79.1 366 80.5ZM344.2 81.3Q342.6 80.3 341.8 77.9Q342 80.7 343.6 82Z'
const FAR_CHEEK = 'M343.4 86.2Q345.6 85.6 347.4 86.4Q345.4 86.5 343.8 87.3Z'
const MUZZLE_MARKS = 'M356.2 92.3Q360.4 91.5 363.8 92.3Q360.4 92.7 356.8 93.7ZM347.6 91.7Q345.4 91.3 344.2 92.1Q345.6 92.3 347.4 92.9Z'
// Brilho úmido da tinta vermelha, no alto de cada marca.
const MARK_GLOSS = 'M356.6 85.1Q359.6 84.2 362.4 84.4M357.2 88.6Q359.6 88 361.6 88.2M351.4 67Q351.6 67.8 351.6 68.4'

// Caco do rosto caído (≤25%) com o pelo dourado por baixo, e um segundo caco na têmpora quando a vida acaba.
const SHARD = 'M362 82L369 83.5L367.6 91.3L361.6 94.3L358.6 88.4Z'
const SHARD_RIM = 'M362 82L369 83.5M358.6 88.4L362 82'
const SHARD_DEPTH = 'M362.4 82.7L368.2 84L367.6 85.1L362.8 84.2L359.8 88.6L359.2 88.2Z'
const SHARD_FUR = 'M361 86.5L365 88.4M360.6 90.2L365.6 91.7M362 94.3L367 94.9M366 86L369 88.4'
const SHARD_FUR_FINE = 'M360 87.8L363 89.3M362.4 84.9L365.8 86.7M364.2 89.8L367.8 90.8M363 92.3L366.6 93.1M361.6 91.9L364 92.5M365.6 84.2L368.2 86.2M359.6 89.3L361.6 90.6M367 88L368.6 89.3'
const SHARD_FUR_LIGHT = 'M362.6 85.6L365.6 87.3M361.4 89.1L365 90.2M364 91.9L367 92.5M366.4 89.1L368 90.2'
const TEMPLE_SHARD = 'M364.4 64.6L369.2 67.5L367.4 71.1L363.4 69.8Z'
const TEMPLE_FUR = 'M364.6 66.4L367.2 67.8M364.2 68.3L367 69.5M365.8 65.7L368.2 67.4M366.4 69.6L367.8 70.3'

// Cabelo desgrenhado a partir de 50%: fios arrepiados saindo da calota (os da última faixa só nela).
const FLYAWAYS_HALF = 'M358 53.2C356 47.8 357.6 43.9 361 41.5M366 53.8C368.4 49.2 372 47.5 375.6 47.3M347 55C344 52.4 343.2 48.8 344 45.3M377.2 59.9C381.4 58.1 385 58.1 388 59.2M337.8 65.6C334 64.3 331.6 61.8 331 58.9'
const FLYAWAYS_LAST = 'M352.4 53.5C348.6 49.2 348.6 44.5 351.4 40.8M362 53C364 47.8 367.6 45.1 371.6 44.5M372.6 55.8C377 53.2 381.4 52.9 384.6 54M335.8 70.8C331.2 70.6 328 69.3 326.4 66.1M381.6 65.6C386.4 65.2 390 66.4 392.4 68.4'
// Fios de cabelo atravessando o rosto e o peito quando ela se descabela.
const LOOSE = 'M368 106.7C362 124 352 136 348 152C346 162 348 172 344 184M372 109.3C368 128 362 142 360 158'
const LOOSE_FINE = 'M369.4 107.5C364.4 122 357 133 352.6 146C350.4 153 350.6 160 348.4 168M370.6 109.9C366.6 125 361.2 137 358.4 150M366.8 105.9C360.6 120 353.6 128 349.4 140C347.6 146 346.8 152 345.4 158'
const LOOSE_LAST = 'M366 104.1C356 114 344 122 338 136C334 146 333 156 330 166M371 112C372 126 370 140 366 152C364 160 364 168 366 176M367.4 108C360 117 352 126 346.6 134'

// Fios dourados de raposa que surgem no cabelo negro a cada faixa a partir de 50%, das raízes para baixo.
const GOLD_STRANDS: [Mass, number, number][] = [[SIDE_UPPER, 3, 6], [SIDE_LOWER, 2, 4], [CAP_NEAR, 3, 7], [FAR_SIDE, 1, 3], [CAP_FAR, 1, 4]]
const GOLD_LOOSE = 'M369 107.3C364 121 356 132 351.4 145M371 109.3C367.4 124 363 136 360.6 148'

// Fios longos que se soltam da borda do taregami e flutuam para trás (do ponto t da borda de fora, até onde vão).
const PEELS: [number, number, number][] = [[0.2, 10, -4], [0.34, 14, 2], [0.46, 11, -2], [0.58, 16, 4], [0.7, 12, 1], [0.82, 9, -3]]
const PEEL = PEELS.map(([t, len, bend]) => {
  const [x, y] = at(BACK.b, t)
  const { tx, ty } = frame(BACK.b, t)
  return `M${num(x - 1)} ${num(y)}Q${num(x + len * 0.4 + tx * len * 0.3)} ${num(y + ty * len * 0.5 + bend)} ${num(x + len * 0.7 + tx * len * 0.6)} ${num(y + ty * len + bend * 1.6)}`
}).join('')

// Bolsa marginal: a dobrinha de pele na borda de fora da orelha, perto da base, que toda orelha de canídeo tem.
const POUCH = 'M380.6 53C382.6 53.3 383.4 54.6 382.6 55.8C381.8 55 381 54.4 380.2 54.3Z'
const POUCH_FOLD = 'M380.4 53.8C381.4 54.1 382 54.7 382.2 55.3'
// Orelhas deitadas de raiva (≤25%): o pelo eriça em tufos mais longos e o miolo fica vermelho.
const RUFFLE_NEAR = 'M361.6 54L359 53M362.6 49.8L359.8 49.2M364 44.9L361.4 44.7M366 40.4L363.8 40.5M380.4 47.8L383.2 47.3M381.4 52.7L384.2 52.6M382 56.6L384.6 56.9M378.6 42.5L381 41.5'
const RUFFLE_FAR = 'M345 55L342.6 54.4M345.8 50.4L343.2 50M347.2 44.9L344.8 44.9M359.6 47.8L362 47.3M360.6 53.5L363 53.3'

// Craquelê (kan'nyū): a rede fina de fissuras do vidrado em volta das rachaduras abertas (centro, limite da vida).
const CRAZE_AT: [number, number, number][] = [[362.4, 69.8, 0.6], [345.6, 74.1, 0.5], [358.6, 90.2, 0.4], [355.6, 66.7, 0.3], [345.8, 90.8, 0.24], [366.4, 79.7, 0.14]]
const craze = ([cx, cy]: [number, number, number], k: number) => Array.from({ length: 7 }, (_, i) => {
  let p: Pt = [cx + (noise(k * 20 + i) - 0.5) * 7, cy + (noise(k * 20 + i + 7) - 0.5) * 6]
  return `M${pt(p)}${[0, 1, 2].map((j) => {
    const a = noise(k * 50 + i * 3 + j) * 6.28
    p = [p[0] + Math.cos(a) * 1.3, p[1] + Math.sin(a) * 1.3]
    return `L${pt(p)}`
  }).join('')}`
}).join('')
// Pelo dourado aparecendo no fundo das rachaduras abertas da última faixa.
const CRACK_FUR = 'M362.4 69.5L364 71.1M346 75.5L346.6 77.7M358.6 88.8L359.8 91M359.6 92.9L359 95.2'

/*
 * Desalinho e dano por faixa. A partir do primeiro golpe (s ≥ 1) o vento que apaga a fogueira despenteia a risca, solta
 * o grampo do saishi caído e prende uma folha de bordo no cabelo; com a rajada de kitsunebi (s ≥ 2) a cinza assenta no
 * alto da cabeça, o takenaga afrouxa e as mechas escapam dele; na última faixa a energia da raposa arrepia os fios da
 * coroa, as pontas chamuscam e o papel do takenaga rasga e pende.
 */
// Fios que atravessam a risca e o vinco que o saishi deixou no cabelo ao cair, com o luar na borda de cima.
const PART_MESS = 'M351.8 62.7C353.6 60.2 356.6 58.6 360.2 58.7M350.6 61.1C353 58.3 356.4 56.9 360.8 57M355.8 53.8C353.6 56.3 352.6 59.3 353.2 63M357.6 53.5C356.8 56.1 357.4 58.6 359.6 61'
const SAISHI_DENT = 'M341.4 63.9Q350.2 56.3 364 55.6'
const SAISHI_DENT_LIT = 'M341.2 63Q350 55.3 363.8 54.7'
// Kōgai: o grampo de ouro do saishi, que ficou escorregado e torto no cabelo (só s = 1; depois cai também).
const PIN = 'M357.6 51.4L373.4 61.3'
const PIN_LIT = 'M357.8 51L373.6 61'
const PIN_ENDS: Pt[] = [[357.6, 51.4], [373.4, 61.3]]
// Folha de bordo (momiji) de cinco pontas presa no cabelo, com a nervura.
const momiji = (r: number) => Array.from({ length: 5 }, (_, k) => {
  const a = ((-90 + k * 72) * Math.PI) / 180
  const b = ((-90 + k * 72 + 36) * Math.PI) / 180
  return `${k ? 'L' : 'M'}${num(Math.cos(a) * r)} ${num(Math.sin(a) * r)}L${num(Math.cos(b) * r * 0.42)} ${num(Math.sin(b) * r * 0.42)}`
}).join('') + 'Z'
const MOMIJI = momiji(3.4)
const MOMIJI_VEINS = [0, 1, 2, 3, 4].map((k) => `M0 0L${pt(polar(2.6, -90 + k * 72))}`).join('') + 'M0 0L0 3.6'
// Onde as folhas ficaram presas (x, y, giro, cor): no alto da cabeça, do lado de cá, e no taregami.
const CAUGHT: [number, number, number, string][] = [[377.4, 66.7, 24, '#C8402A'], [340.6, 68.9, -40, '#E28A2A']]
const CAUGHT_BACK: [number, number, number, string][] = [[399, 150, 60, '#B8381E'], [414, 236, -20, '#D8762A']]
// Cinza da rajada de kitsunebi assentada no cabelo: grãos espalhados pelas massas de cima.
const ashOn = (m: Mass, count: number, seed: number) => Array.from({ length: count }, (_, i) => {
  const [x, y] = at(mix(m.a, m.b, 0.1 + noise(seed + i) * 0.8), 0.05 + noise(seed + i + 30) * 0.6)
  return `M${num(x)} ${num(y)}h.01`
}).join('')
const ASH = [ashOn(CAP_NEAR, 14, 3000), ashOn(CAP_FAR, 9, 3100), ashOn(SIDE_UPPER, 5, 3200)].join('')
const ASH_LIT = [ashOn(CAP_NEAR, 6, 3300), ashOn(CAP_FAR, 4, 3400)].join('')
const ASH_BACK = [ashOn(BACK, 16, 3500), ashOn(NAPE, 5, 3600)].join('')
// Fios arrepiados pela energia na última faixa: saem da coroa para fora, em leque, com a ponta dourada da raposa.
const CROWN: Pt = [358, 77.5]
const STATIC = [-168, -150, -132, -112, -96, -80, -62, -44, -26].map((a, i) => {
  const r = 23 + noise(i + 3700) * 2
  const len = 7 + noise(i + 3710) * 6
  const bend = (noise(i + 3720) - 0.5) * 18
  const from = polar(r, a)
  const mid = polar(r + len * 0.55, a + bend * 0.4)
  const end = polar(r + len, a + bend)
  return { d: `M${num(CROWN[0] + from[0])} ${num(CROWN[1] + from[1])}Q${num(CROWN[0] + mid[0])} ${num(CROWN[1] + mid[1])} ${num(CROWN[0] + end[0])} ${num(CROWN[1] + end[1])}`, tip: [CROWN[0] + end[0], CROWN[1] + end[1]] as Pt }
})
const STATIC_PATH = STATIC.map(({ d }) => d).join('')
const STATIC_TIPS = STATIC.map(({ tip }) => `M${pt(tip)}h.01`).join('')
// Pontas chamuscadas: a ponta da cortina e das mechas da frente encrespa, escurece em castanho e guarda brasas.
const SINGE_SIDE = 'M361 139.4q-1.4 1.4-.4 2.8q1.2.8 1.6-.6M363.4 141.6q-.6 1.8.8 2.4q1.4.2 1.2-1.2M359.4 136.6q-1.6.8-1.2 2.2q.8 1 1.8 0M333 141.4q-1.6 1-1 2.4q1 .8 1.8-.4M330 140q-1.4.6-1.2 2q.6 1 1.6.2'
const SINGE_FRONT = 'M382.6 206.4q-1.2 1.6.2 2.6q1.4.4 1.4-1M384 203.4q.2 1.8 1.6 2q1.2-.4.6-1.6M396 181.4q-.4 1.8 1 2.2q1.4 0 1-1.4M394.4 179.6q-1.4 1-.6 2.2q1 .6 1.6-.6M389.8 184q-.8 1.6.4 2.4'
const EMBERS = 'M361.8 141.6h.01M364.6 143.6h.01M331.4 143.2h.01M383.4 208.6h.01M397 183.2h.01M385.4 205h.01'
// Nós e embaraços nas mechas da frente desfeitas pelo vento (s ≥ 2).
const TANGLE = 'M386.6 164.4c1.6-1.2 3.4-.4 3 1.2c-.4 1.6-2.8 1.8-3.4.4c-.6-1.6 1.2-3 2.6-2.4M390.4 150c1.2-.8 2.6 0 2.2 1.2c-.4 1-2 1-2.4 0M383 172.6c1.8-.6 2.8.8 2 1.8c-1 1-2.6.2-2.2-1'
const TANGLE_STRAYS = 'M385.6 165.6C382.4 168 380.8 172 381 176.6M391.6 151C394.6 152.6 396.4 156 396.4 160M384.4 173.8C386 177.6 386.4 181.6 385.4 185.6'

// Takenaga afrouxando (s ≥ 2): mechas que escapam por cima e por baixo da tira e o papel enrugado; na última faixa ele
// rasga, a metade de fora pende presa pelo mizuhiki desfeito e o cabelo estufa no vão.
const ESCAPE = 'M389.6 184C387.6 178.6 389 173.6 392.6 170.2M395.4 182.6C394.6 177 396.6 172.6 400.2 170M402.4 181.4C402.6 176.4 405 172.6 408.6 171M390.6 196.4C389.6 202.6 391.6 208 395.6 211.4M398.2 195C398 201.2 400.6 206 404.8 208.6M405 193.6C406.6 199.4 410.4 203 414.4 204.6'
const PAPER_CREASES = 'M391 183.6L392.6 187.6L391.8 191.2M396.4 182.6L397.2 186.4L399 189.6L398.2 194M402.8 181.6L404.4 185.2L403.4 189.4'
const TEAR = 'M398.2 182.2L399.6 185L398 187.6L400 190.8L398.6 193.4L399.8 195.4'
const FLAP = 'M399.4 194.8L411.4 192.2L414.6 203.6L404 207.6Z'
const FLAP_FOLD = 'M401 196.6L412.4 194.4M403.4 201L413.4 198.4'
const FLAP_SHADE = 'M404 207.6L414.6 203.6L414.2 202L404.4 205.6Z'
const BULGE = 'M400.6 183.2C404 184.4 407.4 186 410.4 188.6M400.8 186.6C404 188 407.4 189.8 410.6 192.4M401 190C404 191.2 407 192.4 410 193.6'
const MIZUHIKI_LOOSE = 'M410.8 187.6C414 192 413.6 198 410.6 204C408.6 208 409.6 212 412.6 215M411.2 188.2C415.6 191.4 418.4 197 418 204'
const MIZUHIKI_LOOSE_WHITE = 'M411.4 188.4C414.8 192.6 414.4 198.4 411.4 204.2C409.6 208 410.6 211.6 413.4 214.4'

// Na última faixa a orelha de cá tem um corte em V na borda de fora e a ponta chamuscada; a de lá, um pique.
const EAR_NOTCH = 'M379.4 41.5L376.6 44.3L379.8 46.5Z'
const EAR_NOTCH_RIM = 'M379.4 41.5L376.6 44.3L379.8 46.5'
const EAR_SCORCH = 'M368.6 34.6C369.6 33.1 370.4 31.5 371 29.7M375.8 34.4C374.8 32.9 374 31.1 373.6 29.3M367.4 37.6Q368.6 36 370 36.4M376.8 37.4Q375.4 36 374 36.6'
const EAR_SCORCH_CURLS = 'M368.4 33.5Q367.2 33.1 367.4 34.2Q367.8 35 368.6 34.4M376 33.3Q377.2 32.9 377 34Q376.6 34.8 375.8 34.2M370.4 30.7Q369.4 30.1 369.2 31.1M374 30.5Q375 29.9 375.2 30.9'
const FAR_NICK = 'M346.6 48.4L348.6 49.8L346.4 51Z'

// O rosto sob a porcelana: as marcas da raposa já aparecem, apagadas, através do pó branco no primeiro golpe (s = 1).
// Depois o oshiroi lasca em escamas junto das rachaduras (limite da vida); na última faixa a tinta vermelha escorre e
// migalhas de porcelana caem do caco, ainda no ar sob o queixo.
const FLAKES: [number, string][] = [
  [0.7, 'M363.4 70.3L365.6 70L366 71.5L364 71.9Z'],
  [0.6, 'M347.8 71.7L349.6 72.3L349 74.1L347.4 73.5Z'],
  [0.45, 'M355.2 91.7L357 91.3L357.4 93.1L355.8 93.7ZM361.8 94.9L363.4 94.7L363.2 96.6L361.8 96.9Z'],
  [0.36, 'M357.4 64.3L359 64L359.2 65.1L357.6 65.5Z'],
  [0.28, 'M343.6 89.8L345.2 89.5L345.4 91L344 91.5Z'],
]
const DRIPS = 'M358.6 87.1C358.4 89.1 358.8 90.8 358.4 92.7M362.6 85.6C362.8 87.5 362.4 88.9 362.8 90.2M360.6 90C360.4 91.9 360.8 93.3 360.4 94.7M352 69.6C352.2 70.8 351.8 71.7 352 72.5'
const DRIP_BEADS: Pt[] = [[358.4, 93.1], [362.8, 90.6], [360.4, 95.2], [352, 72.9]]
const CRUMBS = 'M361.4 102.3L362.8 101.5L363 103.3ZM364 107.8L365.2 108L364.6 109.5ZM359.2 112.4L360.4 112L360.3 113.2ZM366.6 113.6L367.5 114.1L366.6 114.7ZM362.4 117.6L363.2 117.4L363 118.2Z'

// Orelha de raposa: tilt a deita para trás (≤25%) e reveal a faz saltar na revelação.
type Ear = { tilt: boolean; reveal: boolean }
const earProps = ({ tilt, reveal }: Ear, [x, y]: [number, number]) => ({
  transform: tilt ? `rotate(26 ${x} ${y})` : undefined,
  className: reveal ? 'tamamo-pop' : undefined,
  style: { transformOrigin: `${x}px ${y}px` },
})

/**
 * Volume de uma massa de cabelo, em camadas de baixo para cima: sulcos fundos, mechas mais claras, fios finos, o
 * reflexo quente no lado de lá (warm) e o anel frio do luar.
 */
function Mass({ m, lockCount, warm = 0.24, ringed = true }: { m: Mass; lockCount: number; warm?: number; ringed?: boolean }) {
  const far = 1 - m.lit
  return (
    <g fill="none" strokeLinecap="round">
      <path d={locks(m, lockCount, 0.04, 0.98)} fill={LOCK} opacity={0.55} />
      <path d={strands(m, 0.02, 1)} stroke={DEPTH} strokeWidth={0.7} opacity={0.55} />
      <path d={strands({ ...m, seed: m.seed + 1000, n: Math.round(m.n * 0.7) })} stroke={STRAND} strokeWidth={0.3} opacity={0.45} />
      {warm > 0 && <path d={strands({ ...m, a: mix(m.a, m.b, far * 0.82), b: mix(m.a, m.b, far * 0.82 + (far ? 0.18 : 0.18)), n: 4, seed: m.seed + 1200 }, 0.2, 0.9)} stroke={WARM} strokeWidth={0.45} opacity={warm} />}
      {/* O véu largo e fraco do anel, que arredonda a massa antes do brilho fino. */}
      {ringed && <path d={ring({ ...m, seed: m.seed + 90 }, Math.max(2, Math.round(m.n * 0.3)), false)} stroke={MOONLIT} strokeWidth={1.8} opacity={0.07} />}
      {ringed && <path d={ring(m, Math.round(m.n * 0.8), false)} stroke={MOONLIT} strokeWidth={0.45} opacity={0.24} />}
      {ringed && <path d={ring({ ...m, seed: m.seed + 50 }, Math.round(m.n * 0.5), true)} stroke={MOON_CORE} strokeWidth={0.3} opacity={0.32} />}
      {/* Karasu-nureba: o reflexo azul-esverdeado do cabelo negro bem cuidado, logo abaixo do anel. */}
      {ringed && <path d={ring({ ...m, seed: m.seed + 70, ring: [m.ring[1], m.ring[1] + (m.ring[1] - m.ring[0]) * 0.6] }, Math.round(m.n * 0.5), false)} stroke={RAVEN} strokeWidth={0.45} opacity={0.22} />}
    </g>
  )
}

// Folhas de bordo presas no cabelo, com a nervura e a sombra que jogam nos fios.
function Caught({ leaves }: { leaves: [number, number, number, string][] }) {
  return (
    <g>
      {leaves.map(([x, y, a, c]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
          <path d={MOMIJI} fill={DEPTH} opacity={0.4} transform="translate(.8 .9)" />
          <path d={MOMIJI} fill={c} stroke="#6E1A10" strokeWidth={0.25} />
          <path d={MOMIJI_VEINS} fill="none" stroke="#F2A86A" strokeWidth={0.2} opacity={0.7} />
          <path d="M0 3.4L.6 5.6" fill="none" stroke="#6E3A1A" strokeWidth={0.35} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

// Grãos de cinza assentados no cabelo, com o alto de alguns aceso pelo luar.
function Ash({ d, lit }: { d: string; lit?: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#8C8690" strokeWidth={0.8} opacity={0.7} />
      {lit && <path d={lit} stroke="#D8D4E0" strokeWidth={0.5} opacity={0.6} transform="translate(-.15 -.15)" />}
    </g>
  )
}

// Pontas chamuscadas: o fio encrespado em castanho queimado com as brasas acesas.
function Singe({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#5A3418" strokeWidth={0.5} />
      <path d={d} stroke="#C8742A" strokeWidth={0.2} opacity={0.5} transform="translate(.2 -.2)" />
      <path d={EMBERS} stroke="#FF9A3A" strokeWidth={0.8} opacity={0.85} />
      <path d={EMBERS} stroke="#FFE2A0" strokeWidth={0.35} />
    </g>
  )
}

/** Taregami nas costas, preso pelo takenaga de papel, que afrouxa (s ≥ 2) e rasga (s = 3). */
export function BackHair({ s = 0 }: { s?: number }) {
  const def = useDef()
  return (
    <g>
      <path d={BACK_HAIR} fill={def.url('tamamo-hair-grad')} />
      {/* Sombra funda junto do corpo, onde o cabelo passa por trás do ombro. */}
      <path d={locks({ ...BACK, a: BACK.a, b: mix(BACK.a, BACK.b, 0.35) }, 3, 0, 0.7)} fill={DEPTH} opacity={0.45} />
      <Mass m={BACK} lockCount={9} warm={0.3} />
      <Mass m={NAPE} lockCount={0} warm={0} />
      <path d={HAIR_SHEEN} fill="none" stroke="#6E6478" strokeWidth={0.7} opacity={0.45} />
      {/* Segunda onda do brilho, mais fraca, onde o cabelo dobra abaixo do takenaga. */}
      <path d={ring({ ...BACK, ring: [0.6, 0.72], seed: 90 }, 20, false)} fill="none" stroke={MOONLIT} strokeWidth={0.5} strokeLinecap="round" opacity={0.22} />
      {/* A terceira onda, onde o taregami se deita sobre o mo, e o véu largo das duas de cima, que dá o volume do arco. */}
      <path d={ring({ ...BACK, ring: [0.86, 0.95], seed: 95 }, 16, false)} fill="none" stroke={MOONLIT} strokeWidth={0.45} strokeLinecap="round" opacity={0.16} />
      <path d={ring({ ...BACK, ring: [0.58, 0.74], seed: 98 }, 6, false)} fill="none" stroke={MOONLIT} strokeWidth={2.4} strokeLinecap="round" opacity={0.05} />
      {/* Fios soltos no contorno de fora, contra o céu, e o calor do chão aceso nas pontas. */}
      <path d={BACK_HALO} fill="none" stroke={HAIR} strokeWidth={0.3} strokeLinecap="round" />
      <path d={BACK_HALO} fill="none" stroke={MOONLIT} strokeWidth={0.15} strokeLinecap="round" opacity={0.5} />
      <path d={FLOOR_WARM} fill="none" stroke={WARM} strokeWidth={0.4} strokeLinecap="round" opacity={0.35} />
      {/* As pontas se abrem no chão, sobre o mo. */}
      <path d={PEEL} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" opacity={0.85} />
      <path d={PEEL} fill="none" stroke={MOONLIT} strokeWidth={0.2} strokeLinecap="round" opacity={0.3} transform="translate(-.3 -.3)" />
      <path d={tips(BACK, 22, 9)} fill="none" stroke={HAIR} strokeWidth={0.5} strokeLinecap="round" opacity={0.9} />
      <path d={tips({ ...BACK, seed: 140 }, 10, 6)} fill="none" stroke={STRAND} strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />

      {s >= 1 && <Caught leaves={CAUGHT_BACK} />}
      {s >= 2 && <Ash d={ASH_BACK} />}
      {/* Mechas que escapam do takenaga frouxo, por baixo da tira. */}
      {s >= 2 && (
        <g fill="none" strokeLinecap="round">
          <path d={ESCAPE} stroke={HAIR} strokeWidth={0.9} />
          <path d={ESCAPE} stroke={STRAND} strokeWidth={0.3} opacity={0.6} transform="translate(-.4 -.2)" />
        </g>
      )}

      {/* Takenaga: o cabelo apertado pela tira de papel dobrada em duas, com o mizuhiki vermelho e branco. */}
      <path d="M386.6 196.8C389 199 392 200.6 395 201M410.6 191.8C410 194.6 408 196.6 405.4 197.6" fill="none" stroke={DEPTH} strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
      <path d="M388 186.6C386 182 385 178 385 173M409 182C410.6 178 411 174 410.6 170" fill="none" stroke={DEPTH} strokeWidth={1.2} strokeLinecap="round" opacity={0.5} />
      <path d="M386.4 185L409.4 181L409.8 183.2L386.8 187.2Z" fill="#D8D2C2" />
      <path d="M386 184L409 180L411.5 192L388.5 196.5Z" fill="#F7F3EA" />
      <path d={PAPER_FIBERS} fill="none" stroke="#D8CFBC" strokeWidth={0.25} strokeLinecap="round" />
      <path d={PAPER_FOLD} fill="none" stroke="#B8AE98" strokeWidth={0.6} opacity={0.5} transform="translate(0 .5)" />
      <path d={PAPER_DECKLE} fill="none" stroke="#C8BEA8" strokeWidth={0.35} strokeLinejoin="round" />
      <path d="M386 184L409 180L409.6 183L386.6 187Z" fill="#FFFFFF" opacity={0.8} />
      <path d="M388.5 196.5L411.5 192L411 190.4L388.2 194.8Z" fill="#D8D0BE" />
      <path d="M392 183.4L394.4 195.6M399.6 182L402.2 194.2M405.4 181L407.6 193" fill="none" stroke="#CFC6B2" strokeWidth={0.4} />
      <path d="M386 184L388.5 196.5" fill="none" stroke="#B8AE98" strokeWidth={0.5} />
      <path d="M387 190L410.5 186" stroke="#B8322B" strokeWidth={0.8} />
      <path d="M387.2 191.2L410.7 187.2" stroke="#FFFFFF" strokeWidth={0.6} />
      <path d="M390 189.6l.6 1.4M394 188.9l.6 1.4M398 188.2l.6 1.4M402 187.5l.6 1.4M406 186.8l.6 1.4" stroke="#7E1A18" strokeWidth={0.3} />
      {/* Laço awaji do mizuhiki do lado de fora, com as duas pontas soltas. */}
      <path d="M410.6 186.8C413.4 183.6 416.8 184 416.6 186.8C416.4 189 413 189 410.8 187.4C413.4 189.6 414.6 192.6 412.4 193.6C410.4 194.4 409.8 191 410.6 187.6" fill="none" stroke="#B8322B" strokeWidth={0.8} />
      <path d="M410.8 187.6C413.6 184.8 416.2 185.4 416 187.2M410.8 187.8C412.8 190 413.6 192.4 412.2 193" fill="none" stroke="#FFFFFF" strokeWidth={0.5} />
      <path d="M411.4 188C414 191 416.6 194 417.4 198M411 188.4C412.4 192 413.2 196 412.8 200" fill="none" stroke="#B8322B" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M411.8 188.6C414.8 191.6 417.6 194.6 418.6 198.4" fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeLinecap="round" />
      <circle cx="410.8" cy="187.6" r="0.9" fill="#8E1A1A" />
      {s >= 2 && <path d={PAPER_CREASES} fill="none" stroke="#C8BEA8" strokeWidth={0.4} strokeLinejoin="round" />}
      {s === 3 && (
        <g>
          {/* O papel rasgou: a metade de fora pende pelo mizuhiki desfeito e o cabelo estufa no vão. */}
          <path d="M398.6 182.2L409.4 180L411.6 192L399.8 195Z" fill={def.url('tamamo-hair-grad')} />
          <path d={BULGE} fill="none" stroke={STRAND} strokeWidth={0.4} strokeLinecap="round" opacity={0.7} />
          <path d={BULGE} fill="none" stroke={MOONLIT} strokeWidth={0.25} strokeLinecap="round" opacity={0.3} transform="translate(-.3 -.6)" />
          <path d={TEAR} fill="none" stroke="#B8AE98" strokeWidth={0.6} strokeLinejoin="round" />
          <path d={TEAR} fill="none" stroke="#FFFFFF" strokeWidth={0.3} strokeLinejoin="round" transform="translate(-.4 0)" />
          <path d={MIZUHIKI_LOOSE} fill="none" stroke="#B8322B" strokeWidth={0.7} strokeLinecap="round" />
          <path d={MIZUHIKI_LOOSE_WHITE} fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeLinecap="round" />
          <path d={FLAP} fill="#F2EDE2" />
          <path d={FLAP_SHADE} fill="#C8BEA8" />
          <path d={FLAP_FOLD} fill="none" stroke="#CFC6B2" strokeWidth={0.4} />
          <path d="M399.4 194.8L411.4 192.2" fill="none" stroke="#B8AE98" strokeWidth={0.5} />
        </g>
      )}
    </g>
  )
}

export function FarEar(ear: Ear) {
  return (
    <g {...earProps(ear, [352, 58.9])}>
      <path d={tufts(FAR_LEFT, 9, -1, 1.8, 960)} fill="none" stroke="#9A6216" strokeWidth={0.5} strokeLinecap="round" />
      {ear.tilt && <path d={RUFFLE_FAR} fill="none" stroke="#9A6216" strokeWidth={0.5} strokeLinecap="round" />}
      <path d={FAR_EAR} fill="#B9781F" stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
      {/* A orelha de lá mostra o dorso: luar na borda de cima, sombra no meio, pelo curto penteado para a ponta. */}
      <path d="M345 58.1C346 48.8 349 39 353 30.1C351 40 349.4 49.8 349 58.1Z" fill="#D69A3A" opacity={0.55} />
      <path d="M355 34C357.6 41.9 359.6 50.8 360 58.9L355.4 59C355.6 50.8 355.6 41.9 355 34Z" fill="#7A4A10" opacity={0.35} />
      <path d="M344.6 58.1C345.6 48.8 348.6 39 353 29.7" fill="none" stroke="#F0C47A" strokeWidth={0.6} strokeLinecap="round" opacity={0.65} />
      <path d={tufts(FAR_RIGHT, 8, 1, 1.5, 990)} fill="none" stroke="#8A5212" strokeWidth={0.45} strokeLinecap="round" opacity={0.8} />
      <path d="M350.5 34L353 28.1L356 34.4Q353 33.1 350.5 34Z" fill={HAIR} />
      <path d={FAR_TIP_FRINGE} fill="none" stroke={HAIR} strokeWidth={0.45} strokeLinecap="round" />
      <path d={FAR_BASE_LOCKS} fill="none" stroke={HAIR} strokeWidth={0.5} strokeLinecap="round" />
      <path d="M345.6 59.3C347.4 58.1 349.2 57.5 351 57.3M351.6 59.4C353.6 58.1 355.6 57.8 357.4 57.9" fill="none" stroke={STRAND} strokeWidth={0.35} strokeLinecap="round" opacity={0.8} />
      {ear.tilt && <path d={FAR_NICK} fill="#3A1E10" stroke="#9A2A20" strokeWidth={0.3} />}
    </g>
  )
}

export function NearEar(ear: Ear) {
  const def = useDef()
  return (
    <g {...earProps(ear, [370, 59.6])}>
      {/* Franja de pelo além do contorno, mais longa para a ponta. */}
      <path d={tufts(EAR_LEFT, 12, -1, 2.2, 1000)} fill="none" stroke="#E2A848" strokeWidth={0.55} strokeLinecap="round" />
      <path d={tufts(EAR_RIGHT, 12, -1, 2, 1020)} fill="none" stroke="#A8661A" strokeWidth={0.55} strokeLinecap="round" />
      {ear.tilt && <path d={RUFFLE_NEAR} fill="none" stroke="#C8862A" strokeWidth={0.55} strokeLinecap="round" />}
      <path d={NEAR_EAR} fill={FUR} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
      <path d={POUCH} fill="#B87420" stroke={EDGE} strokeWidth={0.3} strokeOpacity={0.5} />
      <path d={POUCH_FOLD} fill="none" stroke="#6A3A0A" strokeWidth={0.3} strokeLinecap="round" />
      {/* Volume: a aba de fora acesa pelo luar à esquerda e a borda de lá, que dobra para trás, na sombra. */}
      <path d="M360.6 57.8C362.6 47.8 366 37 371.4 27.7C368.6 38 366.6 48.8 366 57.9Z" fill="#F2BE68" opacity={0.6} />
      <path d="M376.6 38C379.6 45.9 381.6 53.5 382 60.7L378.4 59.3C378.4 53.5 377.8 45.9 376.6 38Z" fill="#8A4C10" opacity={0.45} />
      <path d="M360.4 57.6C362.4 47.8 366 36.6 371.6 26.9" fill="none" stroke="#FFE2A8" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
      <path d={NEAR_EAR_INNER} fill={def.url('tamamo-ear-inner')} />
      {/* Sombra do miolo junto da aba de lá e a dobra da cartilagem na base. */}
      <path d="M375 41.9C376.8 47.8 377.8 53.5 378 57.8C376.4 57.5 375.4 57.3 374.4 57.3C375 52.7 375.4 46.9 375 41.9Z" fill="#C8867A" opacity={0.35} />
      <path d="M366 56.9C368.8 55.6 372 55.3 375.6 55.9" fill="none" stroke="#C8867A" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
      {ear.tilt && <path d={NEAR_EAR_INNER} fill="#D8505A" opacity={0.22} />}
      <path d={EAR_VEINS} fill="none" stroke={ear.tilt ? '#C8404A' : '#E29A94'} strokeWidth={0.3} strokeLinecap="round" opacity={ear.tilt ? 0.8 : 0.6} />
      <path d="M366 55Q368 47.8 371 40M370 55.8Q371 47.8 373 41.9M374 56.6Q374 50.8 375.4 45.9" fill="none" stroke="#E2C9A0" strokeWidth={0.6} />
      {/* O tufo branco que enche a orelha por dentro e passa da borda do miolo. */}
      <path d={EAR_TUFT} fill="none" stroke="#FFFAF0" strokeWidth={0.4} strokeLinecap="round" opacity={0.7} />
      <path d={EAR_TUFT} fill="none" stroke="#D8C8B0" strokeWidth={0.25} strokeLinecap="round" opacity={0.6} transform="translate(.4 .6)" />
      <path d="M369.4 32.1L372 26.1L375 32.7Q372 31.1 369.4 32.1Z" fill={HAIR} />
      <path d={NEAR_TIP_FRINGE} fill="none" stroke={HAIR} strokeWidth={0.45} strokeLinecap="round" />
      <path d="M370.4 29.7L371.8 26.7" fill="none" stroke="#5A5068" strokeWidth={0.4} strokeLinecap="round" />
      {/* O cabelo cobre a base da orelha. */}
      <path d={EAR_BASE_LOCKS} fill="none" stroke={HAIR} strokeWidth={0.55} strokeLinecap="round" />
      <path d="M361.4 58.9C363.4 57.3 365.4 56.6 367 56.3M367.2 59C369.6 57.6 371.8 57 373.4 57M373.6 60.1C375.8 58.9 377.8 58.5 379.4 58.9" fill="none" stroke={MOONLIT} strokeWidth={0.35} strokeLinecap="round" opacity={0.5} />
      {ear.tilt && (
        <g fill="none" strokeLinecap="round">
          {/* Corte em V na borda de fora, com a carne viva na borda, e a ponta chamuscada pelo próprio fogo. */}
          <path d={EAR_NOTCH} fill="#3A1E10" stroke="none" />
          <path d={EAR_NOTCH_RIM} stroke="#B83A2A" strokeWidth={0.4} strokeLinejoin="round" />
          <path d={EAR_SCORCH} stroke="#4A2A14" strokeWidth={0.6} opacity={0.8} />
          <path d={EAR_SCORCH_CURLS} stroke="#2A1A10" strokeWidth={0.4} />
          <path d="M370.2 30.5L370.2 30.5M374.4 31.1L374.4 31.1" stroke="#FF9A3A" strokeWidth={0.7} />
        </g>
      )}
    </g>
  )
}

/** A raposa aparecendo no rosto: marcas vermelhas (≥ 50%), o caco caído com o pelo (≤25%) e as rachaduras. */
export function FaceDamage({ s, f, lure }: { s: number; f: number; lure: boolean }) {
  const def = useDef()
  const cracks = CRACKS.filter(({ below }) => !lure && f <= below)
  return (
    <g>
      <defs><clipPath id={def.id('tamamo-face-clip')}><path d={contourOf(TAMAMO_FACE)} transform={FACE_FIT} /></clipPath></defs>
      <g clipPath={def.url('tamamo-face-clip')}>
        {/* No primeiro golpe as marcas da raposa já transparecem, apagadas, através do pó branco. */}
        {s === 1 && <path d={`${BROW_FLAME} ${CHEEK_MARKS} ${EYE_FLICKS}`} fill="#E06A7A" opacity={0.16} />}
        {s >= 2 && (
          <g fill="#C8243A" opacity={s === 3 ? 0.95 : 0.7}>
            <path d={`${BROW_FLAME} ${CHEEK_MARKS}`} />
            <path d={BROW_FLAME_SIDES} opacity={0.8} />
            <path d={EYE_FLICKS} opacity={s === 3 ? 1 : 0.6} />
            <path d={FAR_CHEEK} opacity={0.7} />
            {s === 3 && <path d={MUZZLE_MARKS} />}
            <path d={BROW_FLAME_CORE} fill="none" stroke="#7E0E1E" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
            <path d={MARK_GLOSS} fill="none" stroke="#FFB0B8" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
          </g>
        )}
        {s === 3 && (
          <g>
            {/* Um caco do rosto caiu e mostra o pelo dourado por baixo. */}
            <path d={SHARD} fill={FUR} />
            <path d={SHARD_DEPTH} fill="#9C9088" opacity={0.7} />
            <path d={SHARD_FUR} fill="none" stroke="#8A5212" strokeWidth={0.5} />
            <path d={SHARD_FUR_FINE} fill="none" stroke="#A8661A" strokeWidth={0.35} strokeLinecap="round" />
            <path d={SHARD_FUR_LIGHT} fill="none" stroke="#FFD890" strokeWidth={0.35} strokeLinecap="round" />
            <path d={SHARD} fill="none" stroke="#4A3A3A" strokeWidth={0.7} />
            <path d={SHARD_RIM} fill="none" stroke="#FFFFFF" strokeWidth={0.5} transform="translate(-.5 -.4)" opacity={0.8} />
            {f <= 0.12 && (
              <g>
                <path d={TEMPLE_SHARD} fill={FUR} />
                <path d={TEMPLE_FUR} fill="none" stroke="#8A5212" strokeWidth={0.4} strokeLinecap="round" />
                <path d={TEMPLE_SHARD} fill="none" stroke="#4A3A3A" strokeWidth={0.6} />
                <path d="M364.4 64.6L369.2 67.5" fill="none" stroke="#FFFFFF" strokeWidth={0.45} transform="translate(-.4 .4)" opacity={0.7} />
              </g>
            )}
          </g>
        )}
      </g>
      {/* Rachaduras de porcelana: brilho claro por baixo, fio escuro por cima, galhos finos e lascas. */}
      {cracks.length > 0 && (
        <g clipPath={def.url('tamamo-face-clip')} fill="none" stroke="#8A7A78" strokeWidth={0.2} strokeLinejoin="round" opacity={0.45}>
          <path d={CRAZE_AT.filter(([, , below]) => f <= below).map((c, k) => craze(c, k)).join('')} />
        </g>
      )}
      {/* O oshiroi lasca em escamas junto das rachaduras: a escama erguida com a sombra embaixo. */}
      {s >= 2 && (
        <g clipPath={def.url('tamamo-face-clip')}>
          <path d={FLAKES.filter(([below]) => f <= below).map(([, d]) => d).join('')} fill="#8A7A78" opacity={0.35} transform="translate(.4 .5)" />
          <path d={FLAKES.filter(([below]) => f <= below).map(([, d]) => d).join('')} fill="#FFFDF8" stroke="#B8AAA6" strokeWidth={0.2} />
        </g>
      )}
      {s === 3 && (
        <g>
          {/* A tinta vermelha escorre das marcas e migalhas de porcelana caem do caco, ainda no ar sob o queixo. */}
          <g clipPath={def.url('tamamo-face-clip')}>
            <path d={DRIPS} fill="none" stroke="#C8243A" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
            {DRIP_BEADS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.6" fill="#A81A2C" opacity={0.85} />)}
          </g>
          <path d={CRUMBS} fill="#EDE4DC" stroke="#8A7A78" strokeWidth={0.2} />
        </g>
      )}
      {s === 3 && cracks.length > 0 && <path d={CRACK_FUR} fill="none" stroke={FUR} strokeWidth={0.5} strokeLinecap="round" />}
      {cracks.length > 0 && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={cracks.map(({ chips }) => chips).join('')} fill="#B8AAA6" stroke="none" opacity={0.8} />
          <path d={cracks.map(({ d }) => d).join('')} stroke="#FFFFFF" strokeWidth={1.8} opacity={0.7} />
          <path d={cracks.map(({ d }) => d).join('')} stroke="#4A3A3A" strokeWidth={0.7} />
          <path d={cracks.map(({ twigs }) => twigs).join('')} stroke="#FFFFFF" strokeWidth={0.9} opacity={0.6} />
          <path d={cracks.map(({ twigs }) => twigs).join('')} stroke="#5A4848" strokeWidth={0.35} />
        </g>
      )}
    </g>
  )
}

/** Cabelo da cabeça: a calota repartida, as cortinas dos lados e, intacta, o saishi e a higanbana. */
export function HeadHair({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      {/* Sombra da franja na pele, logo antes do cabelo. */}
      {[4, 2.6, 1.4].map((w) => <path key={w} d={HAIRLINE} fill="none" stroke="#7A5248" strokeWidth={w} strokeLinecap="round" opacity={0.05} transform="translate(0 1.4)" />)}
      <path d={BABY_HAIRS} fill="none" stroke={HAIR} strokeWidth={0.25} strokeLinecap="round" opacity={0.6} />

      {/* A cortina de cá sai de baixo da calota: por cima, a raiz dela cortaria a têmpora numa cunha. */}
      <path d={SIDE_LOCK} fill={def.url('tamamo-hair-grad')} />
      <Mass m={SIDE_UPPER} lockCount={3} warm={0.14} />
      <Mass m={SIDE_LOWER} lockCount={3} warm={0.14} ringed={false} />
      {s < 3 && <path d={TEMPLE_STRAY} fill={HAIR} />}
      <path d={tips(SIDE_LOWER, 6, 4)} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" />
      <path d={SCALP} fill={def.url('tamamo-hair-grad')} />
      <Mass m={CAP_NEAR} lockCount={6} warm={0.18} />
      <Mass m={CAP_FAR} lockCount={5} warm={0} />
      <path d={CROWN_HALO} fill="none" stroke={HAIR} strokeWidth={0.25} strokeLinecap="round" opacity={0.8} />
      <path d={CROWN_HALO} fill="none" stroke={MOON_CORE} strokeWidth={0.15} strokeLinecap="round" opacity={0.45} />
      <path d={PART} fill="none" stroke="#3A3040" strokeWidth={0.9} strokeLinecap="round" />
      <path d={PART} fill="none" stroke="#D8C4BC" strokeWidth={0.3} strokeLinecap="round" opacity={0.5} />
      <path d={PART_FALL} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" />
      <path d="M356 54.3Q350 59.7 345 65.7M360 54.3Q368 59.6 372 68.6M366 55.8Q376 62.7 380 75.1" fill="none" stroke="#6E6478" strokeWidth={0.7} opacity={0.45} />
      {/* Brilho do cabelo: faixa clara em arco no alto da cabeça. */}
      <path d="M341 62.7Q351 56.1 366 57Q374 58.1 378 62.7" fill="none" stroke="#9A92B8" strokeWidth={1.8} strokeLinecap="round" opacity={0.45} />
      <path d="M343 61.1Q351.6 56.6 365 57.5Q372 58.4 376 61.9" fill="none" stroke={MOON_CORE} strokeWidth={0.5} strokeLinecap="round" strokeDasharray="2.4 1.2 4 1.6 1.4 1.2" opacity={0.45} />
      <path d={FAR_LOCK} fill={def.url('tamamo-hair-grad')} />
      <Mass m={FAR_SIDE} lockCount={3} warm={0} />
      <path d={FAR_WARM} fill="none" stroke={WARM} strokeWidth={0.4} strokeLinecap="round" opacity={0.28} />
      <path d={tips(FAR_SIDE, 6, 4)} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" />
      <path d="M342 67.1C337.6 77.1 336.6 92.3 337 112M370.7 71.5C372.5 84.7 374.3 101.5 371 118" fill="none" stroke="#6E6478" strokeWidth={0.6} opacity={0.5} />
      {s >= 1 && (
        <g fill="none" strokeLinecap="round">
          {/* O vinco que o saishi deixou ao cair e os fios que atravessam a risca. */}
          <path d={SAISHI_DENT} stroke={DEPTH} strokeWidth={0.9} opacity={0.55} />
          <path d={SAISHI_DENT_LIT} stroke={MOONLIT} strokeWidth={0.35} opacity={0.35} />
          <path d={PART_MESS} stroke={HAIR} strokeWidth={0.45} />
          <path d={PART_MESS} stroke={STRAND} strokeWidth={0.2} opacity={0.6} transform="translate(-.3 -.2)" />
        </g>
      )}
      {s === 1 && (
        <g strokeLinecap="round">
          {/* O kōgai escorregado, ainda preso no cabelo, torto. */}
          <path d={PIN} stroke="#7A5418" strokeWidth={1.4} transform="translate(.3 .4)" opacity={0.6} />
          <path d={PIN} stroke={GOLD} strokeWidth={1.1} />
          <path d={PIN_LIT} stroke="#FFF1B8" strokeWidth={0.35} opacity={0.8} />
          {PIN_ENDS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.2" fill={GOLD} stroke="#7A5418" strokeWidth={0.3} />)}
        </g>
      )}
      {s >= 1 && <Caught leaves={CAUGHT} />}
      {s >= 2 && <Ash d={ASH} lit={ASH_LIT} />}
      {s === 3 && (
        <g fill="none" strokeLinecap="round">
          {/* A energia da raposa arrepia a coroa: fios em leque com a ponta dourada. */}
          <path d={STATIC_PATH} stroke={HAIR} strokeWidth={0.4} />
          <path d={STATIC_PATH} stroke={MOONLIT} strokeWidth={0.18} opacity={0.4} transform="translate(-.2 -.2)" />
          <path d={STATIC_TIPS} stroke="#F6C766" strokeWidth={0.8} opacity={0.8} />
        </g>
      )}
      {s === 3 && <Singe d={SINGE_SIDE} />}
      {s === 3 && <path d="M358 55C350 65.9 356 79.1 350 92.3C347 101.5 348 112 345 120" fill="none" stroke={HAIR} strokeWidth={0.8} strokeLinecap="round" />}
      {s >= 2 && <path d={FLYAWAYS_HALF} fill="none" stroke={HAIR} strokeWidth={0.35} strokeLinecap="round" />}
      {s >= 2 && <path d={GOLD_STRANDS.map(([m, half, last], k) => strands({ ...m, n: s === 3 ? last : half, seed: m.seed + 2000 + k }, 0, 0.75)).join('')} fill="none" stroke={FUR} strokeWidth={0.4} strokeLinecap="round" opacity={s === 3 ? 0.75 : 0.5} />}
      {s === 3 && <path d={GOLD_STRANDS.map(([m, , last], k) => strands({ ...m, n: Math.ceil(last / 2), seed: m.seed + 2100 + k }, 0, 0.45)).join('')} fill="none" stroke="#F6C766" strokeWidth={0.3} strokeLinecap="round" opacity={0.7} />}
      {s === 3 && <path d={FLYAWAYS_LAST} fill="none" stroke={HAIR} strokeWidth={0.35} strokeLinecap="round" />}
      {s === 0 && (
        <g>
          {/* Saishi dourado no alto da cabeça e higanbana atrás da orelha; caem no primeiro golpe que a faz perder caudas. */}
          <path d={SAISHI} fill="none" stroke={DEPTH} strokeWidth={2.4} strokeLinecap="round" opacity={0.35} transform="translate(.6 1.6)" />
          <path d={LILY_SHADOW} fill="none" stroke={DEPTH} strokeWidth={1.2} strokeLinecap="round" opacity={0.3} transform="translate(1 1.4)" />
          <path d={SAISHI_UNDER} fill="none" stroke="#7A5418" strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
          <path d={SAISHI} fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinecap="round" />
          <path d={SAISHI_TOP} fill="none" stroke="#FFF1B8" strokeWidth={0.6} strokeLinecap="round" opacity={0.85} />
          <path d={SAISHI_ENGRAVING} fill="none" stroke="#8A5A1C" strokeWidth={0.3} strokeLinecap="round" />
          {GEMS.map(([x, y, r, c]) => (
            <g key={x}>
              <circle cx={x} cy={y} r={r + 0.6} fill="#8A5A1C" />
              <circle cx={x} cy={y} r={r} fill={c} />
              <circle cx={x} cy={y} r={r} fill={def.url('tamamo-bell')} opacity={0.35} />
              <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill="#FFFFFF" opacity={0.75} />
            </g>
          ))}
          <g transform="translate(380 68.6)">
            <path d={LILY.stamens} fill="none" stroke="#C8243A" strokeWidth={0.5} strokeLinecap="round" />
            {LILY.anthers.map((p) => <ellipse key={pt(p)} cx={p[0]} cy={p[1]} rx="0.9" ry="0.5" fill="#6E3A1A" transform={`rotate(${num(Math.atan2(p[1], p[0]) * 57.3)} ${pt(p)})`} />)}
            <path d={LILY.petals} fill="#C8243A" stroke="#7E0E1E" strokeWidth={0.3} />
            <path d={LILY.frills} fill="none" stroke="#7E0E1E" strokeWidth={0.3} opacity={0.7} />
            <path d={LILY.ribs} fill="none" stroke="#F26A78" strokeWidth={0.45} strokeLinecap="round" opacity={0.8} />
            <circle r="1.4" fill="#7E0E1E" />
            <path d={LILY_CENTER} fill="#F7C05A" opacity={0.8} />
          </g>
        </g>
      )}
    </g>
  )
}

/** Mechas da frente caindo sobre o ombro de cá, com os fios soltos; embaraçadas (s ≥ 2) e chamuscadas (s = 3). */
export function FrontLocks({ s = 0 }: { s?: number }) {
  const def = useDef()
  return (
    <g filter={def.url('tamamo-layer-shadow')}>
      <path d={FRONT_LOCKS} fill={def.url('tamamo-hair-grad')} />
      <Mass m={FRONT_WIDE} lockCount={4} warm={0.32} />
      <Mass m={FRONT_THIN} lockCount={2} warm={0.2} />
      <path d={FRONT_SHEEN} fill="none" stroke="#857A94" strokeWidth={0.65} opacity={0.65} />
      <path d={tips(FRONT_WIDE, 8, 6)} fill="none" stroke={HAIR} strokeWidth={0.45} strokeLinecap="round" />
      <path d={tips(FRONT_THIN, 4, 5)} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" />
      <path d={STRAYS} fill="none" stroke={HAIR} strokeWidth={0.4} strokeLinecap="round" opacity={0.8} />
      <path d={FRONT_WARM} fill="none" stroke={WARM} strokeWidth={0.4} strokeLinecap="round" opacity={0.3} />
      {s >= 2 && (
        <g fill="none" strokeLinecap="round">
          <path d={TANGLE} stroke={HAIR} strokeWidth={0.5} />
          <path d={TANGLE_STRAYS} stroke={HAIR} strokeWidth={0.35} opacity={0.85} />
          <path d={TANGLE} stroke={MOONLIT} strokeWidth={0.2} opacity={0.35} transform="translate(-.3 -.3)" />
        </g>
      )}
      {s === 3 && <Singe d={SINGE_FRONT} />}
    </g>
  )
}

/** Fios desgrenhados que caem sobre o peito a partir de 50%, mais na última faixa. */
export function LooseStrands({ s }: { s: number }) {
  if (s < 2) return null
  return (
    <g fill="none" stroke={HAIR} strokeLinecap="round">
      <path d={LOOSE} strokeWidth={1.2} />
      <path d={LOOSE_FINE} strokeWidth={0.4} opacity={0.85} />
      <path d={LOOSE} stroke={MOONLIT} strokeWidth={0.3} opacity={0.3} transform="translate(-.4 -.3)" />
      <path d={GOLD_LOOSE} stroke={FUR} strokeWidth={0.35} opacity={s === 3 ? 0.8 : 0.45} />
      {s === 3 && <path d={LOOSE_LAST} strokeWidth={0.5} opacity={0.9} />}
    </g>
  )
}
