import { at, blob, frame, noise, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import { EDGE, GOLD, HAIR, KARAGINU, KASANE, UCHIKI } from './look'
import { Kasane, WAVES } from './Robes'
import { ARROW } from './Spirits'
import { TAIL_SHAPES } from './Tails'

/*
 * A Sesshō-seki em Nasu, num dia encoberto: a luz é difusa e vem do alto, um pouco da direita (o rasgo claro das nuvens
 * acima do Chausu-dake), então as faces de cima e as voltadas para a direita clareiam, os flancos da esquerda e a base
 * ficam na sombra e não há sombra projetada dura, só o escuro de contato no chão. A pedra é andesito poroso partido
 * ao meio; da fenda ainda escapa o veneno, em brilho roxo, vapor de enxofre e miasma rente ao chão.
 */

// Sesshō-seki, a pedra em que ela se transforma, partida ao meio.
const STONE_LEFT = 'M316 300C310 286 312 268 322 256C326 242 334 232 346 226C354 216 366 210 378 210L384 214L380 232L388 248L382 264L390 282L384 300Z'
const STONE_RIGHT = 'M391 300L397 282L389 264L395 248L387 232L391 214L394 208C408 206 420 212 430 220C444 224 456 236 462 252C470 266 474 284 470 300Z'
const STONE = `${STONE_LEFT}${STONE_RIGHT}`
// Linha do meio da fenda e as duas bordas dela, uma em cada metade.
const CRACK = 'M386 214L382 232L390 248L384 264L392 282L386 300'
const LIP_LEFT = 'M384 214L380 232L388 248L382 264L390 282L384 300'
const LIP_RIGHT = 'M391 214L387 232L395 248L389 264L397 282L391 300'

const oval = (x: number, y: number, rx: number, ry: number) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(rx * 2)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-rx * 2)} 0Z`
// Polígono e linha aberta a partir de uma lista plana de coordenadas (x0, y0, x1, y1...).
const line = (p: number[]) => `M${p.map((v, i) => (i % 2 ? ` ${v}` : `${i ? 'L' : ''}${v}`)).join('')}`
const poly = (p: number[]) => `${line(p)}Z`

// Facetas da rocha partida (polígono, tom): tom > 0 clareia (faces de cima e da direita), tom < 0 escurece.
const FACETS: [number[], number][] = [
  [[346, 226, 358, 216, 378, 210, 384, 214, 380, 232, 362, 236], 0.2],
  [[322, 256, 334, 236, 346, 226, 362, 236, 350, 252, 330, 262], 0.06],
  [[316, 300, 312, 280, 322, 256, 330, 262, 334, 284, 326, 300], -0.22],
  [[330, 262, 350, 252, 362, 236, 380, 232, 388, 248, 370, 262, 346, 272], 0.02],
  [[334, 284, 346, 272, 370, 262, 388, 248, 382, 264, 372, 286, 352, 292], -0.1],
  [[326, 300, 334, 284, 352, 292, 372, 286, 382, 264, 390, 282, 384, 300], -0.26],
  [[394, 208, 408, 206, 430, 220, 420, 236, 402, 238, 391, 214], 0.26],
  [[430, 220, 444, 224, 456, 236, 462, 252, 446, 256, 428, 244, 420, 236], 0.18],
  [[391, 214, 402, 238, 395, 248, 387, 232], -0.24],
  [[395, 248, 402, 238, 420, 236, 428, 244, 446, 256, 436, 272, 412, 274, 389, 264], 0.04],
  [[446, 256, 462, 252, 470, 266, 474, 284, 456, 282, 436, 272], 0.1],
  [[389, 264, 412, 274, 436, 272, 456, 282, 474, 284, 470, 300, 391, 300, 397, 282], -0.2],
]
const FACETS_LIT = FACETS.filter(([, k]) => k > 0)
const FACETS_DARK = FACETS.filter(([, k]) => k < 0)
// Arestas das facetas que pegam a luz (lado de cima) e as quebras em sombra.
const RIDGES = [
  [346, 226, 362, 236, 380, 232], [334, 236, 346, 226, 358, 216], [330, 262, 350, 252, 362, 236],
  [402, 238, 420, 236, 430, 220], [420, 236, 428, 244, 446, 256], [446, 256, 462, 252], [408, 206, 430, 220, 444, 224],
].map(line).join('')
const SEAMS = [
  [322, 256, 330, 262, 334, 284, 326, 300], [334, 284, 346, 272, 370, 262, 388, 248], [352, 292, 372, 286, 382, 264],
  [389, 264, 412, 274, 436, 272, 456, 282, 474, 284], [395, 248, 402, 238, 391, 214], [436, 272, 446, 256],
].map(line).join('')

// Vesículas do andesito (x, y, raio): poros escuros com a parede de baixo à esquerda acesa por dentro.
const PORES = Array.from({ length: 80 }, (_, k): [number, number, number] => [314 + noise(k + 4000) * 160, 212 + noise(k + 4100) * 88, 0.35 + noise(k + 4200) ** 2 * 1.2])
const PORE_PITS = PORES.map(([x, y, r]) => oval(x, y, r, r * 0.62)).join('')
const PORE_LIT = PORES.filter(([, , r]) => r > 0.8).map(([x, y, r]) => `M${num(x - r)} ${num(y)}A${num(r)} ${num(r * 0.62)} 0 0 0 ${num(x + r * 0.4)} ${num(y + r * 0.58)}`).join('')
// Grão: pontinhos claros e escuros que tiram a cara de plástico da rocha.
const GRAIN = Array.from({ length: 160 }, (_, k): Pt => [314 + noise(k + 4300) * 160, 210 + noise(k + 4400) * 90])
const GRAIN_LIGHT = GRAIN.filter((_, k) => k % 2).map(([x, y]) => `M${num(x)} ${num(y)}h.6`).join('')
const GRAIN_DARK = GRAIN.filter((_, k) => !(k % 2)).map(([x, y]) => `M${num(x)} ${num(y)}h.5`).join('')

// Líquen nas faces de cima, onde a umidade assenta (x, y, rx, ry, laranja?): o cinza-esverdeado e o laranja (Xanthoria).
const LICHEN: [number, number, number, number, boolean][] = [
  [352, 228, 5, 2.4, false], [366, 218, 4, 2, false], [340, 238, 3.4, 1.8, true], [330, 252, 4.4, 2, false],
  [410, 212, 6, 2.6, false], [426, 222, 4, 2, true], [444, 232, 5, 2.4, false], [456, 246, 3.6, 1.8, false],
  [418, 232, 3, 1.4, true], [372, 224, 2.4, 1.2, true], [322, 270, 3, 2, false], [466, 270, 3, 2, false],
  [402, 216, 2.6, 1.2, false], [438, 244, 2.4, 1.2, true],
]
const lichenOf = (orange: boolean, k: number) => LICHEN.filter(([, , , , o]) => o === orange).map(([x, y, rx, ry], i) => blob([x, y], rx * k, ry * k, i * 13 + (orange ? 4500 : 4600), 0.6)).join('')
const LICHEN_DOTS = LICHEN.flatMap(([x, y, rx, ry], i) => [0, 1, 2].map((n) => {
  const [dx, dy] = polar(rx * 0.5 * noise(i * 5 + n + 4700), noise(i * 5 + n + 4710) * 360)
  return oval(x + dx, y + dy * (ry / rx), 0.45, 0.35)
})).join('')

// Crostas de enxofre (x, y, rx, ry), mais grossas rente à fenda, por onde o vapor sai, e na base.
const CRUSTS: [number, number, number, number][] = [
  [386, 296, 9, 3.4], [392, 276, 5, 2.6], [381, 258, 4, 2], [348, 296, 10, 3], [446, 294, 12, 3.4],
  [322, 292, 6, 2.4], [466, 292, 5, 2.4], [389, 238, 3.4, 1.8], [404, 288, 6, 2.2],
]
const crustOf = (k: number, dx: number, dy: number) => CRUSTS.map(([x, y, rx, ry], i) => blob([x + dx, y + dy], rx * k, ry * k, i * 11 + 4800, 0.55)).join('')
const CRYSTALS = CRUSTS.flatMap(([x, y, rx, ry], i) => [0, 1, 2, 3].map((n) => {
  const [cx, cy] = [x + (noise(i * 7 + n + 4900) - 0.5) * rx * 1.4, y + (noise(i * 7 + n + 4910) - 0.5) * ry * 1.2]
  return `M${num(cx)} ${num(cy - 0.7)}l.5 .7l-.5 .7l-.5 -.7Z`
})).join('')
// Escorridos de ferro e enxofre descendo pelas faces, em ferrugem.
const STAINS = [
  'M356 240C357 250 355 258 356 266C357 272 355 278 356 284', 'M342 246C343 254 341 262 342 270',
  'M372 236C373 244 371 252 372 258', 'M392 279C393 284 391 288 392 293', 'M382 261C383 266 381 270 382 276',
  'M414 240C415 250 413 258 414 266C415 272 413 278 414 284', 'M432 248C433 256 431 264 432 270',
  'M452 262C453 270 451 276 452 282', 'M404 218C405 226 403 232 404 238',
]

// Fissuras finas que saem da fenda pelas duas metades, acesas por dentro com o veneno.
const FISSURES = [
  'M381 230L374 236L368 235L362 240', 'M386 247L378 252L373 251L368 256', 'M383 265L376 269L370 275',
  'M389 281L381 286L376 285', 'M383 216L377 220L372 219', 'M388 234L396 238L402 236L406 241',
  'M394 250L402 256L410 255L416 260', 'M390 266L398 270L404 276L410 276', 'M396 284L404 288L410 286', 'M392 212L398 210L403 213',
]
// Cacos e lascas que saltaram quando a pedra partiu (x, y, escala, giro).
const SHARD = 'M-3 0L-2 -2.4L1.2 -3L3.2 -.6L2 .8Z'
const SHARD_TOP = 'M-2 -2.4L1.2 -3L3.2 -.6L.4 -1Z'
const SHARDS: [number, number, number, number][] = [
  [372, 303, 1, 10], [380, 307, 0.7, -30], [399, 304, 1.2, 40], [406, 309, 0.8, -12], [388, 310, 0.9, 70],
  [414, 302, 0.6, 18], [362, 306, 0.8, -50], [424, 307, 1, 24], [394, 314, 0.7, -8], [352, 304, 0.6, 32],
  [432, 303, 0.7, -40], [376, 313, 0.6, 52], [410, 315, 0.9, -24], [344, 309, 0.5, 8],
]
const GRAVEL = Array.from({ length: 46 }, (_, k): [number, number, number] => [300 + noise(k + 5000) * 190, 300.5 + noise(k + 5100) ** 1.5 * 14, 0.4 + noise(k + 5200) * 0.8])

/*
 * Shimenawa: duas pernas de palha torcidas uma na outra (torção para a esquerda), cada volta um lóbulo inclinado que
 * nasce na borda de cima e morre na de baixo, mais adiante. As voltas alternam o tom das duas pernas; a luz de cima
 * acende o ombro de cada lóbulo e o sulco entre eles fica escuro. Nas pontas a corda dá a volta por trás da pedra.
 */
const ROPE: Pt[] = [[320, 252], [352, 238], [424, 238], [466, 256]]
const ROPE_W = 3.6
const ropeAt = (t: number, s: number): Pt => {
  const [x, y] = at(ROPE, t)
  const { nx, ny } = frame(ROPE, t)
  return [x + nx * ROPE_W * s, y + ny * ROPE_W * s]
}
const TURNS = 30
const D = 1 / TURNS
const lobe = (k: number) => {
  const t = k * D
  const r = (u: number, s: number) => pt(ropeAt(t + u * D, s))
  return `M${r(0, -1)}Q${r(0.35, -1.2)} ${r(0.7, -1)}C${r(1.2, -0.4)} ${r(1.4, 0.4)} ${r(1.7, 1)}Q${r(1.35, 1.2)} ${r(1, 1)}C${r(0.7, 0.4)} ${r(0.5, -0.4)} ${r(0, -1)}Z`
}
const LOBES = Array.from({ length: TURNS - 1 }, (_, k) => k)
const STRAND_A = LOBES.filter((k) => k % 2 === 0).map(lobe).join('')
const STRAND_B = LOBES.filter((k) => k % 2).map(lobe).join('')
const ROPE_SHINE = LOBES.map((k) => `M${pt(ropeAt((k + 0.55) * D, -0.88))}Q${pt(ropeAt((k + 1.1) * D, -0.5))} ${pt(ropeAt((k + 1.4) * D, 0.3))}`).join('')
const ROPE_CREASE = LOBES.map((k) => `M${pt(ropeAt((k + 0.2) * D, -0.6))}Q${pt(ropeAt((k + 0.7) * D, 0.2))} ${pt(ropeAt((k + 1.05) * D, 0.95))}`).join('')
// Fiapos de palha: riscos ao longo de cada lóbulo e pontas soltas que escapam da trança.
const FIBERS = LOBES.map((k) => {
  const t = k * D
  return `M${pt(ropeAt(t + 0.4 * D, -0.6))}L${pt(ropeAt(t + 1.1 * D, 0.5))}M${pt(ropeAt(t + 0.7 * D, -0.7))}L${pt(ropeAt(t + 1.35 * D, 0.4))}`
}).join('')
const STRAWS = [0.08, 0.19, 0.33, 0.47, 0.6, 0.71, 0.86, 0.94].map((t, i) => {
  const [x, y] = ropeAt(t, i % 2 ? 1 : -1)
  const [dx, dy] = polar(3 + noise(i + 5300) * 3, (i % 2 ? 70 : -110) + (noise(i + 5310) - 0.5) * 60)
  return `M${num(x)} ${num(y)}q${num(dx * 0.5)} ${num(dy * 0.2)} ${num(dx)} ${num(dy)}`
}).join('')
const ROPE_LINE = `M${pt(ROPE[0])}C${pt(ROPE[1])} ${pt(ROPE[2])} ${pt(ROPE[3])}`
// As pontas que dobram para trás da pedra escurecem.
const ROPE_ENDS = [[0, 0.07], [0.93, 1]].map(([a, b]) => `M${samples(5).map((u) => pt(ropeAt(a + (b - a) * u, 0))).join('L')}`).join('')

// Shide: tira de papel cortada e dobrada em quatro painéis em zigue-zague, presa na corda (x de cada painel, topo).
const PANELS: [number, number][] = [[0, 3], [-2.2, 10], [0, 17], [-2.2, 24]]
const SHIDE_W = 4.6
const panel = ([x, y]: [number, number]) => `M${x} ${y}h${SHIDE_W}v7h${-SHIDE_W}Z`
const SHIDE_BACK = PANELS.filter((_, k) => k % 2).map(panel).join('')
// Dobras: o vinco no pé de cada painel e o triângulo do papel virando para o painel de baixo.
const SHIDE_FOLDS = PANELS.slice(0, -1).map(([x, y], k) => {
  const [nx] = PANELS[k + 1]
  return nx < x ? `M${x} ${y + 7}L${x + 1.4} ${y + 8.4}L${nx + SHIDE_W} ${y + 7}Z` : `M${x + SHIDE_W} ${y + 7}L${x + SHIDE_W - 1.4} ${y + 8.4}L${nx} ${y + 7}Z`
}).join('')
// Contorno da tira inteira: desce pela borda da direita e sobe pela da esquerda, painel a painel.
const SHIDE_OUTLINE = `M${[...PANELS.flatMap(([x, y]) => [[x + SHIDE_W, y], [x + SHIDE_W, y + 7]]), ...PANELS.slice().reverse().flatMap(([x, y]) => [[x, y + 7], [x, y]])].map(([x, y]) => `${num(x)} ${y}`).join('L')}Z`
const SHIDE_CREASES = PANELS.slice(0, -1).map(([x, y]) => `M${x} ${y + 7}h${SHIDE_W}`).join('')
const SHIDE_AT = [0.22, 0.42, 0.62, 0.82].map((t) => ropeAt(t, 0.2))

// Roupas caídas em volta da pedra.
const PILE = 'M256 300C260 292 274 286 294 282C312 276 332 274 350 276L470 276C496 280 520 288 548 294L560 300Z'
// O karaginu vermelho embolado à esquerda, a hakama por baixo, as dobras e o cabelo dela saindo de baixo da pedra.
const PILE_RED = 'M258 299C262 293 270 289 280 287C290 285 302 283 314 284L317 300Z'
const PILE_HAKAMA = 'M266 300C278 297 296 296 314 297.6V300Z'
const PILE_FOLDS = 'M262 298C270 292 282 290 290 292M280 299C286 293 296 290 306 291M296 299C300 295 306 293 314 294M470 286C484 288 496 294 506 299M500 291C512 293 524 297 532 300'
const PILE_LIGHT = 'M264 295C272 290 282 288 292 289M284 296C290 291 298 289 308 289M478 283C492 285 504 289 516 294'
const PILE_HAIR = 'M318 297C306 294 292 297 280 300M318 294C304 291 290 293 270 299M318 299.4C310 298 300 299 292 300.6M318 291C310 290 302 291 296 293C290 295 286 297 282 300'
const PILE_CORDS = 'M486 298C496 292 510 296 522 292C530 290 538 293 546 297'
const KARAHANA = Array.from({ length: 8 }, (_, k) => `M0 0Q${pt(polar(4, k * 45 - 22))} ${pt(polar(7, k * 45))}Q${pt(polar(4, k * 45 + 22))} 0 0Z`).join('')
const PILE_FLOWERS: [number, number, number][] = [[272, 294, 10], [292, 289.4, 40], [306, 294.6, -20], [282, 298, 60]]

// Hiōgi fechado, caído: o feixe de varetas visto de lado (comprimento 46), o rebite (kaname), as varetas de fora
// laqueadas e os cordões nas cores do kasane, com o nó agemaki e as flores de seda.
const FAN_BODY = 'M0 0L46 -5L47 -1L1 3Z'
const FAN_SLATS = samples(5).slice(1, -1).map((u) => `M${num(0.6 + u * 0.4)} ${num(u * 3)}L${num(46.2 + u * 0.8)} ${num(-5 + u * 4)}`).join('')
const FAN_PAINT: [number, number, string][] = [[30, -2.2, '#C8243A'], [34, -2.6, '#5B8FC0'], [38, -3, '#6B7A2E'], [42, -3.4, '#C8243A']]
const FAN_GOLD = Array.from({ length: 10 }, (_, k) => `M${num(8 + k * 3.6)} ${num(-0.6 - k * 0.38 + noise(k + 5400) * 1.4)}h.7`).join('')
const FAN_CORDS = KASANE.map((_, k) => `M2 1.6C-6 ${num(3 + k * 0.4)} -14 ${num(2 + k)} -22 ${num(4 + k * 0.8)}C-28 ${num(5.6 + k * 0.6)} -34 ${num(5 + k)} ${num(-38 - k * 1.6)} ${num(7 + k * 0.6)}`)
const AGEMAKI = 'M-8 3.6C-10 1 -12.6 1.4 -12.4 3.4C-12.2 5.4 -9.6 5.2 -8 3.6C-6.6 1.6 -4 1.8 -4.2 3.8C-4.4 5.8 -7 5.4 -8 3.6Z'

// O tecido embolado: cada amarrotado é um vale escuro entre duas cristas que pegam a luz difusa de cima; a cinza do
// vulcão assenta só nas cristas, e o brocado do karaginu ficou com manchas de fuligem e uma de vapor condensado.
const CRUMPLES: [number, number, number, number][] = [
  [262, 297, 9, -18], [270, 292, 11, -10], [282, 289, 10, -4], [294, 287, 12, 6], [304, 292, 9, 14],
  [276, 297.6, 8, 8], [290, 296, 10, -12], [306, 297, 7, 20], [480, 287, 12, 16], [496, 291, 11, 10],
  [512, 294, 12, 6], [528, 296.6, 10, 2], [544, 298.4, 9, -4], [488, 296, 9, 22],
]
const crumple = ([x, y, w, a]: [number, number, number, number], lift: number) => {
  const [dx, dy] = polar(w / 2, a)
  const [ox, oy] = polar(1.2, a - 90)
  return `M${num(x - dx + ox * lift)} ${num(y - dy + oy * lift)}Q${num(x + ox * (lift + 1.4))} ${num(y + oy * (lift + 1.4) + 0.8)} ${num(x + dx + ox * lift)} ${num(y + dy + oy * lift)}`
}
const CRUMPLE_VALLEYS = CRUMPLES.map((c) => crumple(c, 0)).join('')
const CRUMPLE_RIDGES = CRUMPLES.map((c) => crumple(c, -1)).join('')
const CRUMPLE_ASH = CRUMPLES.flatMap(([x, y, w, a], i) => [-0.3, 0, 0.3].map((u) => {
  const [dx, dy] = polar(w * u, a)
  return oval(x + dx + (noise(i * 3 + u * 10 + 9100) - 0.5) * 2, y + dy - 1.6, 0.9 + noise(i + 9110) * 0.7, 0.35)
})).join('')
const SOOT = [[268, 292, 5, 2.4], [300, 289, 6, 2], [286, 298, 4, 1.6], [520, 293, 7, 2.2]].map(([x, y, rx, ry], i) => blob([x, y], rx, ry, i * 7 + 9200, 0.5)).join('')
const DAMP = blob([506, 296], 10, 2.6, 9300, 0.4)
// A borda do kasane desfiada onde a pilha toca a pedra quente: fios soltos das cinco cores, curtos e tortos.
const FRAY = KASANE.map((_, k) => Array.from({ length: 4 }, (_, n) => {
  const x = 300 + n * 3.4 + k * 0.7
  const y = 281.4 + k * 0.6 - n * 0.9
  return `M${num(x)} ${num(y)}q${num(noise(k * 5 + n + 9400) * 1.6 - 0.8)} ${num(-1.2 - noise(k * 5 + n + 9410))} ${num(noise(k * 5 + n + 9420) * 2 - 1)} ${num(-2.4 - noise(k * 5 + n + 9430) * 1.4)}`
}).join(''))

// A cauda morta: o pelo empapado de cinza e vapor gruda em cachos torcidos (um S escuro com o fio de luz por cima) e os
// pelos que se soltaram ficam no chão em volta, finos e cinzentos.
const DEAD_TAIL = TAIL_SHAPES[2]
const MATS = Array.from({ length: 16 }, (_, k) => {
  const t = 0.1 + k * 0.052
  const [x, y] = at(DEAD_TAIL.spine, t)
  const { nx, ny } = frame(DEAD_TAIL.spine, t)
  const s = (k % 2 ? 1 : -1) * (3 + noise(k + 9500) * 7)
  const [ax, ay] = at(DEAD_TAIL.spine, t + 0.05)
  return `M${num(x + nx * s)} ${num(y + ny * s)}C${num(x + nx * (s + 3))} ${num(y + ny * (s + 3) - 2)} ${num(ax + nx * (s - 3))} ${num(ay + ny * (s - 3) + 2)} ${num(ax + nx * s * 0.5)} ${num(ay + ny * s * 0.5)}`
})
const MAT_DARK = MATS.join('')
const MAT_LIT = MATS.filter((_, k) => k % 3).join('')
const SHED = Array.from({ length: 18 }, (_, k) => {
  const x = 452 + noise(k + 9600) * 70
  const y = 300.6 + noise(k + 9610) * 6
  return `M${num(x)} ${num(y)}q${num(2 + noise(k + 9620) * 3)} ${num(-1 - noise(k + 9630))} ${num(4 + noise(k + 9640) * 4)} ${num(noise(k + 9650) - 0.4)}`
}).join('')

// O leque caído: a guarda de cima rachou na queda e lascou na ponta, e o rebite (kaname) é de prata com o crisântemo
// gravado em oito pétalas.
const FAN_SPLIT = 'M30 -3.1L38.6 -3.9L41 -3.6M38.6 -3.9L40.4 -4.6'
const FAN_CHIP = 'M44 -4.7L46 -5L45.6 -3.6Z'
const KANAME_PETALS = Array.from({ length: 8 }, (_, k) => `M${pt(polar(0.45, k * 45))}L${pt(polar(1.25, k * 45))}`).join('')

// Tare: os feixes de palha que pendem da corda entre os shide, amarrados no alto e abrindo em fios para baixo.
const TARE = [0.12, 0.32, 0.52, 0.72, 0.92].map((t, i) => {
  const [x, y] = ropeAt(t, 0.7)
  const len = 10 + noise(i + 6100) * 5
  const strands = Array.from({ length: 9 }, (_, n) => {
    const spread = (n - 4) * 0.55
    const end = len * (0.8 + noise(i * 11 + n + 6110) * 0.25)
    return `M${num(x + spread * 0.3)} ${num(y + 2)}Q${num(x + spread * 0.6)} ${num(y + end * 0.5)} ${num(x + spread + (noise(i * 11 + n + 6120) - 0.5))} ${num(y + end)}`
  }).join('')
  return { strands, band: `M${num(x - 2)} ${num(y + 2.6)}h4`, tip: [x, y + len] as Pt }
})

// Flechas dos caçadores de Nasu (Miura-no-suke e Kazusa-no-suke) cravadas no chão em volta (x, y, giro, comprimento) e
// uma quebrada caída: haste de bambu com os nós, as penas de gavião (takanoha) com as faixas e o entalhe da corda.
const HUNTER_ARROWS: [number, number, number, number][] = [[304, 303, -112, 34], [486, 302, -66, 30], [452, 309, -80, 26]]
const shaftNodes = (len: number) => [0.3, 0.62].map((u) => `M${num(len * u)} -0.9v1.8`).join('')
const FLETCH = 'M0 0L4 -3.6H11L9.4 0L11 3.6H4Z'
const FLETCH_BANDS = 'M5.6 -3.6V3.6M8.2 -3.6V3.6'
const BROKEN_SHAFT = 'M-14 0.4L8 -0.4'
const SPLINTERS = 'M8 -0.4l1.6 -.9M8 -0.4l1.8 .2M8 -0.4l1.2 .9M-14 0.4l-1.4 -.7M-14 0.4l-1.6 .5'

// Guizo dourado dela, caído e meio enterrado na cinza, com a borla oliva espalhada.
const BELL_AT: Pt = [298, 306]
const BELL_TASSEL = 'M300 307C304 308 308 307 312 309M300 307.6C303 309.6 307 310 310 312M300 308C302 311 305 312 307 314.4M299.6 308.4C301 311.6 302 314 302.4 316'

// Fraturas secas da rocha, sem veneno: o andesito resfriado racha em fios finos e escuros.
const HAIRLINES = [
  'M334 244C338 248 337 254 342 258', 'M352 270L358 276L356 282', 'M326 280C330 284 328 290 332 294',
  'M368 246L372 252L370 258L374 262', 'M432 232C436 238 434 244 440 248', 'M456 270L460 278L458 286',
  'M420 280C424 284 422 290 426 296', 'M446 236L452 238L456 244', 'M406 262L410 268L408 274',
]

// Cinza do vulcão assentada nos ombros da pedra (só onde a face olha para cima).
const ASH = [
  'M348 224C356 216 366 212 378 211L382 214C372 215 362 218 354 224C352 226 349 226 348 224Z',
  'M326 246C330 238 336 232 344 228C340 234 334 240 330 248C328 250 326 249 326 246Z',
  'M396 209C408 207 420 212 430 220C424 218 414 214 404 213C400 213 396 212 396 209Z',
  'M432 222C444 225 454 234 460 248C454 242 446 234 436 228C433 226 431 224 432 222Z',
]
const ASH_SPECKS = Array.from({ length: 40 }, (_, k) => {
  const left = k % 2 === 0
  const t = noise(k + 6200)
  const [x, y] = left ? [336 + t * 44, 230 - t * 18 + noise(k + 6210) * 6] : [398 + t * 58, 210 + t * t * 34 + noise(k + 6220) * 6]
  return `M${num(x)} ${num(y)}h.5`
}).join('')

// Veneno escorrendo da fenda: os fios brilhantes que descem e a poça lisa no pé, com o reflexo.
const DRIPS = 'M386 286C385.6 290 386.6 294 386 298M391 270C390.6 276 391.4 282 391 288M383 266C382.6 270 383.4 274 383 277'
const POISON_POOL = 'M372 300.6C378 298.6 392 298.4 404 300C410 301 410 303.6 404 304.6C394 306 380 305.8 372 304C366 302.8 366 301.6 372 300.6Z'
const POOL_GLINT = 'M378 301.4C384 300.4 392 300.4 398 301.2'

// Manchas de enxofre no chão em volta (x, y, rx, ry), onde o vapor da pedra condensa.
const GROUND_SULFUR: [number, number, number, number][] = [[338, 306, 12, 2.6], [446, 308, 14, 2.8], [410, 316, 9, 2], [312, 312, 8, 1.8], [478, 314, 10, 2]]

// Vapor de enxofre subindo por trás da pedra, em volutas que o vento leva para a direita.
const CURLS = [
  'M350 222C344 210 352 200 346 190C342 182 348 174 356 172C350 178 352 186 356 194C360 204 354 214 356 222Z',
  'M440 222C446 210 440 198 448 188C454 180 452 170 446 164C456 168 460 178 456 188C452 198 458 208 452 222Z',
  'M418 210C424 198 418 188 424 178C428 172 426 164 420 160C430 164 432 172 430 180C428 190 432 200 428 210Z',
]
const CURL_LINES = 'M352 188C346 182 350 176 356 176M448 180C454 174 452 168 446 166M424 174C428 170 426 164 421 162'

// Sesshō-seki quer dizer "pedra que mata": em volta dela ficam os bichos que chegaram perto. Um pardal caído de lado
// (corpo, asa, cauda, bico, pata encolhida), borboletas de asas abertas no chão e abelhas, como no haicai de Bashō.
const SPARROW = 'M0 0C1 -3 5 -4.6 9 -4C12 -3.6 14 -2 14 0.4C14 2 12 3 9 3.2C5 3.4 1 2.4 0 0Z'
const SPARROW_WING = 'M3 -1.6C6 -3.6 10 -3.6 12.6 -1.6C10 -0.6 6 -0.2 3 -1.6Z'
const SPARROW_BARS = 'M5 -2.2L6.4 -1M7.4 -2.8L8.8 -1.4M9.8 -2.8L11 -1.6'
const SPARROW_TAIL = 'M0 0L-5 -1.6L-5.6 0.6L-0.4 1.2Z'
const SPARROW_HEAD = 'M14 0.4C16.4 0.2 18 1.4 17.6 3C17 4.4 15 4.4 13.6 3.6Z'
const SPARROW_LEGS = 'M8 3.2L8.6 5.6L10 6M8.6 5.6L7.8 6.6M10.4 3L11.4 5.2L12.6 5.4'
const butterfly = (s: number) => `M0 0C-${num(3 * s)} -${num(4 * s)} -${num(7 * s)} -${num(3 * s)} -${num(6 * s)} 0C-${num(5 * s)} ${num(2 * s)} -${num(2 * s)} ${num(2 * s)} 0 0C${num(2 * s)} ${num(2 * s)} ${num(5 * s)} ${num(2 * s)} ${num(6 * s)} 0C${num(7 * s)} -${num(3 * s)} ${num(3 * s)} -${num(4 * s)} 0 0Z`
const BUTTERFLIES: [number, number, number, number, string][] = [[428, 314, 1, 20, '#E8E0C8'], [358, 318, 0.8, -30, '#D8A040'], [478, 320, 0.7, 60, '#E8E0C8']]
const BEES: [number, number, number][] = [[372, 316, 30], [418, 320, -40], [404, 312, 80], [452, 318, 10]]
const BEE = 'M-2 0C-2 -1.1 2 -1.1 2 0C2 1.1 -2 1.1 -2 0Z'
const BEE_STRIPES = 'M-0.8 -0.9V0.9M0.4 -0.9V0.9'

// Martelo do monge Gennō, que partiu a pedra ao meio (o nome dele ficou para o martelo de carpinteiro): o cabo de
// madeira com a fita de papel e a cabeça de ferro, caído à frente.
const HAMMER_HANDLE = 'M0 -0.9L30 -1.3L30 1.3L0 0.9Z'
const HAMMER_HEAD = 'M28 -5C28 -6 29 -6.6 30 -6.6H34C35 -6.6 36 -6 36 -5V5C36 6 35 6.6 34 6.6H30C29 6.6 28 6 28 5Z'
const HAMMER_FACES = 'M28 -5H36M28 5H36'
const HAMMER_BAND = 'M8 -1.1V1.1M10 -1.1V1.1'

// Capim morto pelo veneno em volta da base: touceiras secas, de pontas caídas.
const DEAD_GRASS: [number, number, number][] = [[318, 301, 1], [470, 302, -1], [336, 304, 1], [458, 306, -1]]
const deadTuft = (x: number, y: number, side: number) => [-6, -3, 0, 2, 5].map((a, n) => {
  const h = 6 + noise(x + n + 6400) * 5
  return `M${x + n * 0.6 * side} ${y}Q${num(x + a * 0.4 * side)} ${num(y - h)} ${num(x + (a + 4) * side)} ${num(y - h * 0.4)}`
}).join('')

// Miasma: as poças rente ao chão (x, y, rx, ry), as línguas que sobem da fenda e as partículas soltas.
const POOLS: [number, number, number, number][] = [[300, 299, 40, 7], [352, 303, 60, 8], [430, 301, 70, 9], [502, 302, 50, 6], [394, 294, 30, 6], [262, 302, 30, 5]]
const TENDRILS = [
  'M384 214C378 200 390 190 384 176C380 166 386 158 392 150C388 162 394 172 392 186C390 198 394 206 392 214Z',
  'M390 222C398 210 404 198 400 186C398 178 404 170 410 166C406 176 410 188 406 200C404 210 398 218 394 226Z',
  'M380 240C370 232 366 220 370 208C372 200 368 192 362 188C370 190 376 198 376 208C376 220 382 230 386 236Z',
  'M388 300C380 292 376 284 378 276C380 270 376 264 372 262C380 262 384 270 383 278C382 286 386 292 392 298Z',
]
const MOTES = Array.from({ length: 22 }, (_, k): [number, number, number] => {
  const h = noise(k + 5500)
  return [386 + (noise(k + 5600) - 0.5) * (20 + h * 50), 214 - h * 70, 0.5 + noise(k + 5700) * 0.9]
})
// Vapor de enxofre saindo do chão quente em volta da base.
const STEAM: [number, number, number, number][] = [[306, 296, 10, 5], [480, 293, 12, 6], [338, 303, 9, 3.6], [446, 304, 10, 3.6]]

// Chão morto pelo veneno: a mancha escura em volta da base, mais funda perto da fenda, e a terra seca rachada: cada
// nó solta três rachas tortas achatadas pela perspectiva, e a beira de cima de cada racha pega a luz.
const SCORCH: [number, number, number, number, number][] = [[392, 304, 92, 11, 0.32], [388, 306, 58, 8, 0.3], [390, 304, 26, 5, 0.35]]
const MUD_NODES = Array.from({ length: 22 }, (_, k): Pt => [320 + noise(k + 7000) * 144, 303.5 + noise(k + 7100) * 11])
const mudBranch = ([x, y]: Pt, k: number, n: number, lift: number) => {
  const a = n * 120 + noise(k * 3 + n + 7200) * 50
  const len = 2.6 + noise(k * 3 + n + 7300) * 3.4
  const [mx, my] = polar(len * 0.5, a + 14)
  const [ex, ey] = polar(len, a)
  return `M${num(x)} ${num(y + lift)}L${num(x + mx)} ${num(y + my * 0.35 + lift)}L${num(x + ex)} ${num(y + ey * 0.35 + lift)}`
}
const MUD_CRACKS = MUD_NODES.flatMap((p, k) => [0, 1, 2].map((n) => mudBranch(p, k, n, 0))).join('')
const MUD_LIT = MUD_NODES.flatMap((p, k) => [0, 1, 2].map((n) => mudBranch(p, k, n, -0.35))).join('')
// Capim morto deitado no chão: folhas secas tombadas para fora da pedra e as espigas vazias.
const FLAT_BLADES = Array.from({ length: 14 }, (_, k) => {
  const x = 312 + noise(k + 7400) * 168
  const y = 306 + noise(k + 7500) * 10
  const out = x < 390 ? -1 : 1
  const len = 6 + noise(k + 7600) * 6
  return `M${num(x)} ${num(y)}Q${num(x + out * len * 0.5)} ${num(y - 1.4)} ${num(x + out * len)} ${num(y + 0.6 + noise(k + 7700))}`
}).join('')
const SEED_HEADS = [[318, 301, 1], [470, 302, -1], [336, 304, 1], [458, 306, -1]].map(([x, y, side]) => {
  const tip: Pt = [x + 6 * side, y - 4.6]
  return `M${pt(tip)}q${num(1.6 * side)} 1 ${num(2 * side)} 3.2M${pt(tip)}q${num(0.4 * side)} 1.4 ${num(0.2 * side)} 3.6`
}).join('')

// Lascas grandes que saltaram da fenda, em três faces (a de cima clara, a da direita em meio-tom, a da esquerda escura)
// com a sombra de contato embaixo (x, y, escala, giro).
const CHUNKS: [number, number, number, number][] = [[360, 309, 1, -8], [420, 312, 1.2, 12], [396, 318, 0.9, -20], [446, 311, 0.8, 30]]
const CHUNK_TOP = 'M-5 -2L-1 -5L4 -4L5 -1L0 0Z'
const CHUNK_RIGHT = 'M0 0L5 -1L5.4 2L1 3.4Z'
const CHUNK_LEFT = 'M-5 -2L0 0L1 3.4L-4.4 2Z'
const CHUNK_EDGES = 'M-5 -2L0 0L5 -1M0 0L1 3.4'
// Faíscas do brilho roxo presas nos poros das lascas que saíram de dentro da fenda.
const CHUNK_GLINTS = 'M-2 -2.6h.5M1.6 -3h.4M2.6 .8h.4'

// Os shide molhados pelo vapor: o papel ficou translúcido em manchas, as pontas pesadas caem e pinga uma gota.
const SHIDE_WET = 'M0.6 4.4a1.6 1.2 0 1 0 3.2 0a1.6 1.2 0 1 0 -3.2 0ZM-1.2 12a1.4 1.6 0 1 0 2.8 0a1.4 1.6 0 1 0 -2.8 0ZM0.8 19.6a1.8 1.4 0 1 0 3.6 0a1.8 1.4 0 1 0 -3.6 0ZM-1.6 26.4a1.6 1.2 0 1 0 3.2 0a1.6 1.2 0 1 0 -3.2 0Z'
const SHIDE_DRIP = 'M0.2 31.4C-0.4 32.4 -0.4 33.2 0.2 33.6C0.8 33.2 0.8 32.4 0.2 31.4Z'
const SHIDE_CURL = 'M-2.2 31C-1.6 31.6 -0.6 31.8 0.4 31.4M2.4 31H-0.4'

// Martelo de Gennō: o veio do cabo, a cunha de ferro na cabeça, o chanfro e as faces lascadas de bater na pedra.
const HANDLE_GRAIN = 'M2 -0.4C8 -0.6 14 -0.2 20 -0.5C24 -0.7 27 -0.5 29 -0.6M3 0.4C9 0.2 15 0.6 21 0.3M14 -0.2C15 -0.6 16 -0.6 17 -0.2'
const HEAD_WEDGE = 'M31.4 -1.6L32.6 -1.6L32.4 1.6L31.6 1.6Z'
const HEAD_CHIPS = 'M28 -5L28.8 -4.2L28 -3.6M36 4L35.2 4.8L36 5.4M28 3.4L28.6 4.2'
const HEAD_BEVEL = 'M28.6 -6.2H35.4M28.6 6.2H35.4'
const HEAD_RUST = 'M29.4 2C30.6 3 32 2.6 33 3.6M34.6 -2C34 -3.4 34.6 -4.4 35.2 -5'

// Flechas: a amarração de casca de cerejeira (kabamaki) abaixo das penas e no pé, e a cinza levantada onde entraram.
const bindings = (len: number) => [len - 13.4, len - 14.6, 2.4, 3.6].map((x) => `M${num(x)} -0.8v1.6`).join('')
const KICKUP = 'M-3 0.6C-2 -0.6 -0.6 -1 0.6 -0.6C2 -1 3 -0.4 3.6 0.6M-1.6 1C-1 0.2 0 0.2 0.8 0.6'

// Vapor de enxofre que sobe em fios finos do chão quente e das bordas da fenda, torcido pelo vento.
const STEAM_THREADS = [
  'M330 300C328 292 334 286 330 278C327 272 331 266 336 262',
  'M462 300C466 292 460 284 466 276C470 270 466 262 460 258',
  'M404 300C406 294 402 288 406 282C408 278 406 274 402 270',
  'M372 302C368 296 372 290 368 284C366 280 368 276 372 272',
  'M488 296C492 290 488 284 494 278',
  'M318 300C314 294 318 288 314 282',
].join('')

// O veneno que vaza da poça corre pelas rachaduras do chão, brilhando no fundo de cada uma.
const GROUND_VEINS = [
  'M372 302C364 303 358 306 350 305C344 304 338 307 332 309',
  'M404 302C412 304 418 302 426 305C432 307 438 306 446 309',
  'M388 305C386 309 390 312 386 316',
  'M350 305L346 309M426 305L430 310M366 303L362 300',
].join('')
// Película oleosa na poça: os anéis de cor que o veneno deixa na água parada.
const POOL_RINGS: [number, string][] = [[0.8, '#7AC0C8'], [0.6, '#E0C060'], [0.4, '#D07AB8']]

// Mais mortos da pedra: uma libélula caída de asas abertas e um besouro de costas, de patas para o ar.
const DRAGONFLY_BODY = 'M0 0L16 0'
const DRAGONFLY_WINGS = 'M3 0C4 -4 8 -5.4 10 -4.6C9.6 -2.4 6 -0.6 3 0ZM3 0C4 4 8 5.4 10 4.6C9.6 2.4 6 0.6 3 0ZM4.4 0C5.6 -3 9 -3.6 11.4 -2.8C10.6 -1.2 7.4 -0.2 4.4 0ZM4.4 0C5.6 3 9 3.6 11.4 2.8C10.6 1.2 7.4 0.2 4.4 0Z'
const DRAGONFLY_VEINS = 'M3.4 -0.4L9.6 -4.2M3.4 0.4L9.6 4.2M5 -0.3L11 -2.6M5 0.3L11 2.6'
const DRAGONFLY_SEGMENTS = 'M6 -0.6v1.2M8.4 -0.6v1.2M10.8 -0.6v1.2M13.2 -0.6v1.2'
const BEETLE = 'M-3 0C-3 -2.2 3 -2.2 3 0C3 2.2 -3 2.2 -3 0Z'
const BEETLE_LEGS = 'M-1.6 -1.6L-2.4 -3.4L-1.8 -4.2M0 -1.8V-3.8L.6 -4.6M1.6 -1.6L2.6 -3.2L3.4 -3.6M-1.6 1.6L-2.6 3.2M0 1.8V3.6M1.6 1.6L2.4 3.4'
const BEETLE_SHINE = 'M-2 -.8C-1 -1.4 1 -1.4 2 -.8'

// Penas de gavião soltas das flechas, espalhadas pela cinza com as faixas escuras.
const LOOSE_FEATHERS: [number, number, number][] = [[322, 316, -20], [470, 318, 34], [384, 322, 70]]
const FEATHER = 'M0 0C2 -1.6 6 -1.8 9 -0.6C6 0.6 2 0.8 0 0Z'
const FEATHER_BANDS = 'M3 -1.2V0.6M5.4 -1.4V0.6M7.6 -1V0.4'

// Cristais de enxofre que crescem na boca da fenda, onde o vapor sai mais quente.
const VENT_CRYSTALS = [[384, 298], [392, 297], [380, 300], [396, 299], [388, 296.6]].map(([x, y], k) => {
  const h = 0.8 + noise(k + 7900) * 1.2
  return `M${x - 0.8} ${y}L${num(x - 0.3)} ${num(y - h)}L${num(x + 0.4)} ${num(y - h * 0.8)}L${x + 0.8} ${y}Z`
}).join('')

/** Derrotada: some numa nuvem e vira a Sesshō-seki partida, com a corda sagrada e o miasma, sobre as roupas caídas. */
export function Sesshoseki() {
  const def = useDef()
  return (
    <g>
      <defs>
        <clipPath id={def.id('tamamo-pile-clip')}><path d={PILE} /></clipPath>
        <clipPath id={def.id('seki-clip')}><path d={STONE} /></clipPath>
        {/* Sombra de contato: o escuro que a pedra faz no chão sob a luz difusa. */}
        <radialGradient id={def.id('seki-contact')}>
          <stop offset="0" stopColor="#1A1612" stopOpacity={0.6} />
          <stop offset=".6" stopColor="#1A1612" stopOpacity={0.25} />
          <stop offset="1" stopColor="#1A1612" stopOpacity={0} />
        </radialGradient>
        {/* A base escurece onde a luz do céu não chega e reflete o chão. */}
        <linearGradient id={def.id('seki-ao')} gradientUnits="userSpaceOnUse" x1="0" y1="246" x2="0" y2="301">
          <stop offset="0" stopColor="#14100E" stopOpacity={0} />
          <stop offset=".7" stopColor="#14100E" stopOpacity={0.28} />
          <stop offset="1" stopColor="#14100E" stopOpacity={0.55} />
        </linearGradient>
        <radialGradient id={def.id('seki-sheen')}>
          <stop offset="0" stopColor="#F2EEE6" stopOpacity={0.38} />
          <stop offset="1" stopColor="#F2EEE6" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('seki-glow')}>
          <stop offset="0" stopColor="#D49AF0" stopOpacity={0.6} />
          <stop offset=".5" stopColor="#9A5AC0" stopOpacity={0.22} />
          <stop offset="1" stopColor="#9A5AC0" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('seki-wisp')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#9A5AC0" stopOpacity={0.5} />
          <stop offset=".6" stopColor="#8E5AA8" stopOpacity={0.2} />
          <stop offset="1" stopColor="#8E5AA8" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('seki-steam')}>
          <stop offset="0" stopColor="#ECE8DC" stopOpacity={0.5} />
          <stop offset="1" stopColor="#ECE8DC" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g className="tamamo-stone">
        <g opacity={0.4}>
          {CURLS.map((d) => <path key={d} d={d} fill={def.url('seki-steam')} />)}
          <path d={CURL_LINES} fill="none" stroke="#ECE8DC" strokeWidth={0.6} strokeLinecap="round" opacity={0.4} />
        </g>
        {/* As roupas caídas: o uchiki lavanda por baixo, o karaginu vermelho embolado, as bordas do kasane, a hakama, o mo
            branco com as ondas e o cabelo dela saindo de baixo da pedra. */}
        <path d={PILE} fill={UCHIKI} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
        <g clipPath={def.url('tamamo-pile-clip')}>
          <path d={PILE_RED} fill={KARAGINU} />
          {PILE_FLOWERS.map(([x, y, a]) => <path key={x} d={KARAHANA} fill={GOLD} opacity={0.75} transform={`translate(${x} ${y}) rotate(${a}) scale(.42 .3)`} />)}
          <Kasane d="M258 299C264 290 280 284 300 280C320 275 340 274 356 276" dx={0.6} dy={2.6} />
          {FRAY.map((d, k) => <path key={k} d={d} fill="none" stroke={KASANE[k]} strokeWidth={0.35} strokeLinecap="round" />)}
          <path d={PILE_HAKAMA} fill="#B52A2A" />
          <path d="M470 276C496 280 520 288 548 294L560 300H470Z" fill="#F4F1EA" />
          <path d={WAVES} fill="none" stroke="#7FA3C4" strokeWidth={0.7} opacity={0.6} transform="translate(30 4)" />
          <path d={PILE_FOLDS} fill="none" stroke="#2A121A" strokeWidth={1.1} strokeLinecap="round" opacity={0.3} />
          <path d={PILE_LIGHT} fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.25} />
          <path d={PILE_CORDS} fill="none" stroke="#B8322B" strokeWidth={1.2} strokeLinecap="round" />
          <path d={PILE_HAIR} fill="none" stroke={HAIR} strokeWidth={1.3} strokeLinecap="round" />
          <path d={PILE_HAIR} fill="none" stroke="#6E6478" strokeWidth={0.4} strokeLinecap="round" opacity={0.5} transform="translate(0 -.5)" />
          <path d={SOOT} fill="#1E1612" opacity={0.28} />
          <path d={DAMP} fill="#8FA0B0" opacity={0.16} stroke="#5A6A7A" strokeWidth={0.3} strokeOpacity={0.3} />
          <path d={CRUMPLE_VALLEYS} fill="none" stroke="#1E0E12" strokeWidth={0.8} strokeLinecap="round" opacity={0.35} />
          <path d={CRUMPLE_RIDGES} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.3} />
          <path d={CRUMPLE_ASH} fill="#B8B0A2" opacity={0.45} />
          {/* Pó de cinza assentado sobre o tecido. */}
          <path d="M256 300C280 296 330 294 360 296L470 296C500 297 530 299 560 300Z" fill="#8A8172" opacity={0.3} />
        </g>
        <ellipse cx="394" cy="301" rx="96" ry="7" fill={def.url('seki-contact')} />
        {/* O chão morto pelo veneno: a mancha escura e a terra rachada em placas secas. */}
        {SCORCH.map(([x, y, rx, ry, o], k) => <path key={rx} d={blob([x, y], rx, ry, k * 5 + 7800, 0.3)} fill="#1E1612" opacity={o} />)}
        <path d={MUD_CRACKS} fill="none" stroke="#14100E" strokeWidth={0.45} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} />
        <path d={MUD_LIT} fill="none" stroke="#A89C88" strokeWidth={0.25} strokeLinecap="round" opacity={0.3} />

        {/* A cauda caída, já sem vida: o mesmo pelo dourado acinzentado e a sombra no chão. */}
        <g transform="translate(472 300) rotate(78) scale(.75)">
          <path d={TAIL_SHAPES[2].outline} fill="#14100E" opacity={0.25} />
        </g>
        <g transform="translate(470 296) rotate(78) scale(.75)">
          <path d={TAIL_SHAPES[2].outline} fill={def.url('tamamo-tail')} stroke="#8A5A1C" strokeWidth={0.5} strokeOpacity={0.4} />
          <path d={TAIL_SHAPES[2].outline} fill={def.url('tamamo-tail-side')} />
          <path d={TAIL_SHAPES[2].dark} fill="none" stroke="#7A4A14" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
          <path d={TAIL_SHAPES[2].light} fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.4} />
          <path d={TAIL_SHAPES[2].outline} fill="#8A8478" opacity={0.2} />
          <path d={blob([0, -4], 9, 7, 5800, 0.5)} fill="#9A5A14" opacity={0.7} />
          <path d={MAT_DARK} fill="none" stroke="#7A4A18" strokeWidth={0.6} strokeLinecap="round" opacity={0.3} />
          <path d={MAT_LIT} fill="none" stroke="#D8CCB0" strokeWidth={0.4} strokeLinecap="round" opacity={0.45} transform="translate(-.4 -.4)" />
        </g>
        <path d={SHED} fill="none" stroke="#9A8C70" strokeWidth={0.3} strokeLinecap="round" opacity={0.6} />

        {/* O leque fechado, caído com os cordões. */}
        <g transform="translate(236 296) rotate(-6)">
          <path d={FAN_BODY} fill="#14100E" opacity={0.25} transform="translate(1 2.4)" />
          <path d={FAN_CORDS.join('')} fill="none" stroke="#14100E" strokeWidth={1} opacity={0.18} transform="translate(.6 1.6)" />
          {FAN_CORDS.map((d, k) => <path key={k} d={d} fill="none" stroke={KASANE[k]} strokeWidth={0.9} strokeLinecap="round" />)}
          <path d={AGEMAKI} fill="none" stroke="#C8243A" strokeWidth={0.9} />
          <g fill="#F2B8C6" stroke="#B85A72" strokeWidth={0.3}>
            <circle cx="-24" cy="5.2" r="1.6" />
            <circle cx="-31" cy="7.4" r="1.4" />
            <circle cx="-36.6" cy="6.8" r="1.2" fill="#FFFFFF" />
          </g>
          <path d={FAN_BODY} fill="#E6BC55" stroke="#8A5A2A" strokeWidth={0.6} />
          <path d={FAN_SLATS} fill="none" stroke="#A8782C" strokeWidth={0.35} opacity={0.7} />
          {FAN_PAINT.map(([x, y, c]) => <rect key={x} x={x} y={y} width="2.6" height="1.6" fill={c} opacity={0.75} transform={`rotate(-6 ${x} ${y})`} />)}
          <path d={FAN_GOLD} stroke="#FFF1B0" strokeWidth={0.5} opacity={0.8} />
          <path d="M1 0.4L46 -4.4" stroke="#FFF1B0" strokeWidth={0.4} opacity={0.6} />
          <path d="M46 -5L47 -1" stroke="#5A3A18" strokeWidth={1.2} strokeLinecap="round" />
          <path d={FAN_SPLIT} fill="none" stroke="#3A2410" strokeWidth={0.35} strokeLinecap="round" />
          <path d={FAN_CHIP} fill="#C8A86A" stroke="#5A3A18" strokeWidth={0.2} />
          <g transform="translate(3.2 1.4)">
            <circle r="1.5" fill="#C9CCD0" stroke="#4A4E54" strokeWidth={0.3} />
            <path d={KANAME_PETALS} stroke="#5E636A" strokeWidth={0.2} strokeLinecap="round" />
            <circle r="0.42" fill="#7E848C" />
            <path d="M-1 -.6A1.2 1.2 0 0 1 .4 -1.2" fill="none" stroke="#FFFFFF" strokeWidth={0.3} strokeLinecap="round" opacity={0.8} />
          </g>
        </g>

        {/* A pedra: o andesito em facetas, os poros, o grão, o líquen, as crostas de enxofre e a ferrugem. */}
        <path d={STONE_LEFT} fill={def.url('tamamo-rock')} />
        <path d={STONE_RIGHT} fill={def.url('tamamo-rock')} />
        <g clipPath={def.url('seki-clip')}>
          {FACETS_LIT.map(([p, k]) => <path key={p.join()} d={poly(p)} fill="#F2EEE6" opacity={k} />)}
          {FACETS_DARK.map(([p, k]) => <path key={p.join()} d={poly(p)} fill="#14100E" opacity={-k} />)}
          <path d={SEAMS} fill="none" stroke="#1E1A16" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.22} />
          <path d={RIDGES} fill="none" stroke="#D8D2C8" strokeWidth={0.7} strokeLinecap="round" strokeLinejoin="round" opacity={0.22} />
          <path d={GRAIN_DARK} stroke="#1E1A16" strokeWidth={0.8} strokeLinecap="round" opacity={0.35} />
          <path d={GRAIN_LIGHT} stroke="#C8C2B8" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
          <path d={PORE_PITS} fill="#1A1612" opacity={0.45} />
          <path d={PORE_LIT} fill="none" stroke="#A8A298" strokeWidth={0.35} opacity={0.7} />
          <path d={STAINS.join('')} fill="none" stroke="#7A4020" strokeWidth={1.8} strokeLinecap="round" opacity={0.12} />
          <path d={STAINS.join('')} fill="none" stroke="#A0602A" strokeWidth={0.5} strokeLinecap="round" opacity={0.15} />
          <path d={lichenOf(false, 1)} fill="#A9B094" opacity={0.4} />
          <path d={lichenOf(false, 0.55)} fill="#7C866A" opacity={0.4} />
          <path d={lichenOf(true, 1)} fill="#C98B3C" opacity={0.45} />
          <path d={lichenOf(true, 0.5)} fill="#E8B060" opacity={0.6} />
          <path d={LICHEN_DOTS} fill="#4E5640" opacity={0.6} />
          <path d={crustOf(1, 0, 0)} fill="#BFAC3A" stroke="#7A6A1E" strokeWidth={0.4} strokeOpacity={0.6} opacity={0.7} />
          <path d={crustOf(0.6, 0.6, -0.4)} fill="#E8D86A" opacity={0.8} />
          <path d={CRYSTALS} fill="#FFF4A8" />
          <ellipse cx="368" cy="222" rx="20" ry="11" fill={def.url('seki-sheen')} />
          <ellipse cx="424" cy="222" rx="30" ry="13" fill={def.url('seki-sheen')} />
          <ellipse cx="458" cy="262" rx="12" ry="14" fill={def.url('seki-sheen')} opacity={0.6} />
          <path d={HAIRLINES.join('')} fill="none" stroke="#1A1612" strokeWidth={0.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} />
          <path d={HAIRLINES.join('')} fill="none" stroke="#B8B2A8" strokeWidth={0.3} strokeLinecap="round" opacity={0.3} transform="translate(.5 -.4)" />
          <path d={ASH.join('')} fill="#B8B0A2" opacity={0.4} />
          <path d={ASH_SPECKS} stroke="#D8D2C6" strokeWidth={0.6} strokeLinecap="round" opacity={0.55} />
          <rect x="300" y="200" width="180" height="102" fill={def.url('seki-ao')} />
          {/* O veneno acende por dentro as bordas da fenda. */}
          <path d={`${LIP_LEFT}${LIP_RIGHT}`} fill="none" stroke="#B57AD0" strokeWidth={2.4} opacity={0.35} />
        </g>
        {/* A fenda: o vão escuro, o brilho roxo em camadas e as fissuras que se abrem dela. */}
        <path d={CRACK} fill="none" stroke="#1E1424" strokeWidth={4.2} strokeLinejoin="round" opacity={0.8} />
        <path d={CRACK} fill="none" stroke="#8E4AB0" strokeWidth={3} strokeLinejoin="round" opacity={0.3} />
        <path d={CRACK} fill="none" stroke="#B57AD0" strokeWidth={1.2} strokeLinejoin="round" opacity={0.55} />
        <path d={CRACK} fill="none" stroke="#F2DCFF" strokeWidth={0.5} strokeLinejoin="round" opacity={0.8} />
        <path d={FISSURES.join('')} fill="none" stroke="#2A1E2A" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" opacity={0.5} />
        <path d={FISSURES.join('')} fill="none" stroke="#C894E4" strokeWidth={0.35} strokeLinecap="round" strokeLinejoin="round" opacity={0.5} />
        <path d={STONE_LEFT} fill="none" stroke="#2A2622" strokeWidth={0.8} />
        <path d={STONE_RIGHT} fill="none" stroke="#2A2622" strokeWidth={0.8} />

        {/* A shimenawa: a sombra que faz na pedra, as duas pernas torcidas, os fiapos e as pontas por trás. */}
        <g clipPath={def.url('seki-clip')}>
          <path d={ROPE_LINE} fill="none" stroke="#14100E" strokeWidth={7} strokeLinecap="round" opacity={0.28} transform="translate(1.2 3.6)" />
        </g>
        {/* Os shide passam por dentro da corda: o papel dobrado preso por trás das voltas. */}
        {SHIDE_AT.map(([x, y], k) => (
          <g key={x} transform={`translate(${num(x)} ${num(y)}) rotate(${num((noise(k + 5900) - 0.5) * 12)})`}>
            <path d={SHIDE_OUTLINE} fill="#14100E" opacity={0.12} transform="translate(1.4 1.2)" />
            <path d="M1 -4V3.4M3.6 -4V3.4" stroke="#F6F3EA" strokeWidth={0.9} />
            <path d={SHIDE_OUTLINE} fill="#F8F6F0" />
            <path d={SHIDE_BACK} fill="#DDD8CC" />
            <path d={SHIDE_FOLDS} fill="#DCD6C8" />
            <path d={SHIDE_CREASES} stroke="#8A8478" strokeWidth={0.3} opacity={0.5} />
            <path d={SHIDE_OUTLINE} fill="none" stroke="#9A9488" strokeWidth={0.3} />
            {/* Cinza do vulcão assentada nas dobras de cima. */}
            <path d="M0 3.4h4.6M-2.2 10.4h4.6" stroke="#8A8172" strokeWidth={0.5} opacity={0.4} />
            {/* Molhado de vapor: manchas translúcidas, a ponta enrolada e a gota pendurada. */}
            <path d={SHIDE_WET} fill="#B8B2A4" opacity={0.22} />
            <path d={SHIDE_CURL} fill="none" stroke="#9A9488" strokeWidth={0.3} strokeLinecap="round" />
            {k % 2 === 0 && <path d={SHIDE_DRIP} fill="#D8E0E4" stroke="#8A9098" strokeWidth={0.2} opacity={0.8} />}
          </g>
        ))}
        <path d={ROPE_LINE} fill="none" stroke="#5E4A26" strokeWidth={8} strokeLinecap="round" />
        <path d={ROPE_LINE} fill="none" stroke="#9A8248" strokeWidth={6.8} strokeLinecap="round" />
        <path d={STRAND_A} fill="#CDB67E" stroke="#6E5A30" strokeWidth={0.35} />
        <path d={STRAND_B} fill="#B89E62" stroke="#6E5A30" strokeWidth={0.35} />
        <path d={ROPE_CREASE} fill="none" stroke="#5E4A26" strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />
        <path d={FIBERS} fill="none" stroke="#8A7440" strokeWidth={0.3} strokeLinecap="round" opacity={0.7} />
        <path d={ROPE_SHINE} fill="none" stroke="#F2E6C2" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
        <path d={STRAWS} fill="none" stroke="#C9B27A" strokeWidth={0.45} strokeLinecap="round" />
        <path d={ROPE_ENDS} fill="none" stroke="#14100E" strokeWidth={7.6} strokeLinecap="round" opacity={0.3} />
        {/* Tare: feixes de palha pendendo entre os shide, com a sombra na pedra e a amarra no alto. */}
        <path d={TARE.map(({ strands }) => strands).join('')} fill="none" stroke="#14100E" strokeWidth={0.6} opacity={0.18} transform="translate(1.2 1)" />
        <path d={TARE.map(({ strands }) => strands).join('')} fill="none" stroke="#B89E62" strokeWidth={0.6} strokeLinecap="round" />
        <path d={TARE.map(({ strands }) => strands).join('')} fill="none" stroke="#E8D8A8" strokeWidth={0.25} strokeLinecap="round" opacity={0.7} transform="translate(-.3 0)" />
        <path d={TARE.map(({ band }) => band).join('')} stroke="#6E5A30" strokeWidth={1.2} strokeLinecap="round" />

        {/* O chão em volta: as manchas de enxofre, o veneno que escorre da fenda para a poça e o guizo dela caído. */}
        <path d={GROUND_SULFUR.map(([x, y, rx, ry], k) => blob([x, y], rx, ry, k * 7 + 6300, 0.5)).join('')} fill="#C9B640" opacity={0.45} />
        <path d={GROUND_SULFUR.map(([x, y, rx, ry], k) => blob([x + 1, y - 0.4], rx * 0.5, ry * 0.5, k * 7 + 6350, 0.5)).join('')} fill="#EADB6E" opacity={0.5} />
        <path d={DRIPS} fill="none" stroke="#B57AD0" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
        <path d={DRIPS} fill="none" stroke="#F2DCFF" strokeWidth={0.3} strokeLinecap="round" opacity={0.8} />
        <path d={POISON_POOL} fill="#4A2A5A" opacity={0.75} />
        <path d={POISON_POOL} fill="#B57AD0" opacity={0.3} transform="translate(0 -.6) scale(1 .96)" />
        <path d={POOL_GLINT} fill="none" stroke="#F2DCFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
        {POOL_RINGS.map(([k, c]) => <path key={c} d={POISON_POOL} fill="none" stroke={c} strokeWidth={0.3} opacity={0.35} transform={`translate(${num(388 * (1 - k))} ${num(302.6 * (1 - k))}) scale(${k})`} />)}
        <path d={GROUND_VEINS} fill="none" stroke="#2A1E2A" strokeWidth={0.9} strokeLinecap="round" opacity={0.55} />
        <path d={GROUND_VEINS} fill="none" stroke="#B57AD0" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
        <path d={VENT_CRYSTALS} fill="#E8D86A" stroke="#8A7A2A" strokeWidth={0.2} />
        <path d={BELL_TASSEL} fill="none" stroke="#6B7A2E" strokeWidth={0.7} strokeLinecap="round" />
        <ellipse cx={BELL_AT[0] + 0.6} cy={BELL_AT[1] + 3} rx="5" ry="1.4" fill="#14100E" opacity={0.3} />
        <circle cx={BELL_AT[0]} cy={BELL_AT[1]} r="3.6" fill={def.url('tamamo-bell')} stroke="#8A5A1C" strokeWidth={0.4} />
        <path d={`M${BELL_AT[0] - 3} ${BELL_AT[1] + 0.4}H${BELL_AT[0] + 3}M${BELL_AT[0]} ${BELL_AT[1] + 0.4}V${BELL_AT[1] + 3}`} stroke="#6A4410" strokeWidth={0.5} />
        <path d={`M${BELL_AT[0] - 3.6} ${BELL_AT[1] + 1.6}C${BELL_AT[0] - 2} ${BELL_AT[1] + 3.6} ${BELL_AT[0] + 2} ${BELL_AT[1] + 3.6} ${BELL_AT[0] + 3.6} ${BELL_AT[1] + 1.6}`} fill="#8A8172" opacity={0.7} />
        {/* Flechas dos caçadores cravadas em volta, com a sombra, e uma quebrada no chão. */}
        {HUNTER_ARROWS.map(([x, y, a, len]) => (
          <g key={x}>
            <path d={`M${x} ${y}l${num(len * 0.5)} ${num(len * 0.12)}`} stroke="#14100E" strokeWidth={1.4} strokeLinecap="round" opacity={0.22} />
            <path d={KICKUP} transform={`translate(${x} ${y})`} fill="none" stroke="#8A8172" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
            <g transform={`translate(${x} ${y}) rotate(${a})`}>
              <path d={`M0 0H${len}`} stroke="#8C6C4C" strokeWidth={1.1} />
              <path d={`M0 -.3H${len}`} stroke="#C8A878" strokeWidth={0.3} opacity={0.6} />
              <path d={shaftNodes(len)} stroke="#5A4030" strokeWidth={0.4} />
              <path d={bindings(len)} stroke="#3A2418" strokeWidth={0.9} />
              <path d={bindings(len)} stroke="#8A5A3A" strokeWidth={0.3} transform="translate(.3 -.3)" />
              <g transform={`translate(${len - 12} 0)`}>
                <path d={FLETCH} fill="#F4F1EA" stroke="#9A9488" strokeWidth={0.3} />
                <path d={FLETCH_BANDS} stroke="#1A1414" strokeWidth={1.1} />
                <path d="M4 0H11" stroke="#C8C2B6" strokeWidth={0.3} />
              </g>
              <path d={`M${len} -1.2L${len + 1.6} 0L${len} 1.2`} fill="none" stroke="#5A4030" strokeWidth={0.5} />
              <path d="M-1.6 -1.6Q0 0 -1.6 1.6" fill="none" stroke="#6E655A" strokeWidth={0.8} />
            </g>
          </g>
        ))}
        <g transform="translate(344 316) rotate(-4)">
          <path d={BROKEN_SHAFT} stroke="#14100E" strokeWidth={1.4} opacity={0.2} transform="translate(.4 1.2)" />
          <path d={BROKEN_SHAFT} stroke="#8C6C4C" strokeWidth={1.1} />
          <path d={SPLINTERS} stroke="#A8885C" strokeWidth={0.4} strokeLinecap="round" />
          <g transform="translate(-26 1) scale(.8)">
            <path d={FLETCH} fill="#F4F1EA" stroke="#9A9488" strokeWidth={0.3} />
            <path d={FLETCH_BANDS} stroke="#1A1414" strokeWidth={1.1} />
          </g>
        </g>
        {/* Os mortos da pedra: o capim seco, o pardal, as borboletas e as abelhas, e o martelo de Gennō. */}
        <path d={FLAT_BLADES} fill="none" stroke="#7A6644" strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
        <path d={DEAD_GRASS.map(([x, y, side]) => deadTuft(x, y, side)).join('')} fill="none" stroke="#8A7450" strokeWidth={0.7} strokeLinecap="round" />
        <path d={SEED_HEADS} fill="none" stroke="#A89068" strokeWidth={0.45} strokeLinecap="round" />
        <path d={DEAD_GRASS.map(([x, y, side]) => deadTuft(x, y, side)).join('')} fill="none" stroke="#C8B488" strokeWidth={0.25} strokeLinecap="round" opacity={0.6} transform="translate(-.3 -.2)" />
        <g transform="translate(492 314) rotate(8)">
          <ellipse cx="8" cy="4.4" rx="10" ry="1.8" fill="#14100E" opacity={0.25} />
          <path d={SPARROW_TAIL} fill="#5A4030" />
          <path d={SPARROW} fill="#8C6A48" stroke="#4A3424" strokeWidth={0.3} />
          <path d="M2 1.4C5 2.8 9 3 13 1.6" fill="none" stroke="#D8CCB4" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
          <path d={SPARROW_WING} fill="#6A4C34" />
          <path d={SPARROW_BARS} stroke="#E8DCC4" strokeWidth={0.4} strokeLinecap="round" />
          <path d={SPARROW_HEAD} fill="#7A5034" stroke="#4A3424" strokeWidth={0.3} />
          <path d="M17.4 2.2L19.2 2.8L17.6 3.2Z" fill="#2A2018" />
          <path d="M15.4 2.2l.8 .4" stroke="#1A1410" strokeWidth={0.5} strokeLinecap="round" />
          <path d={SPARROW_LEGS} fill="none" stroke="#9A7A5A" strokeWidth={0.4} strokeLinecap="round" />
        </g>
        {BUTTERFLIES.map(([x, y, s, a, c]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(1 .5)`}>
            <path d={butterfly(s)} fill={c} stroke="#5A4A3A" strokeWidth={0.3} />
            <path d={`M${num(-4 * s)} ${num(-1 * s)}a.7 .7 0 1 0 .1 0M${num(4 * s)} ${num(-1 * s)}a.7 .7 0 1 0 .1 0`} fill="none" stroke="#3A2A20" strokeWidth={0.5} />
            <path d="M0 -1.4V1.4" stroke="#2A2018" strokeWidth={0.6} strokeLinecap="round" />
          </g>
        ))}
        {BEES.map(([x, y, a]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
            <path d="M-1 -0.6L0.4 -2.2M0.2 -0.6L1.6 -2" stroke="#E8E4D8" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
            <path d={BEE} fill="#D8A030" />
            <path d={BEE_STRIPES} stroke="#2A2018" strokeWidth={0.45} />
          </g>
        ))}
        <g transform="translate(336 320) rotate(-24)">
          <path d={DRAGONFLY_WINGS} fill="#E8ECEE" opacity={0.5} stroke="#8A9098" strokeWidth={0.2} />
          <path d={DRAGONFLY_VEINS} stroke="#6A7078" strokeWidth={0.2} opacity={0.7} />
          <path d={DRAGONFLY_BODY} stroke="#A83A22" strokeWidth={1} strokeLinecap="round" />
          <path d={DRAGONFLY_SEGMENTS} stroke="#5A1E12" strokeWidth={0.3} />
          <circle cx="0" cy="0" r="1.2" fill="#6A2A18" />
        </g>
        <g transform="translate(462 322) rotate(14)">
          <path d={BEETLE_LEGS} fill="none" stroke="#1A1612" strokeWidth={0.35} strokeLinecap="round" strokeLinejoin="round" />
          <path d={BEETLE} fill="#2E3A2A" stroke="#14100E" strokeWidth={0.3} />
          <path d={BEETLE_SHINE} fill="none" stroke="#8AB090" strokeWidth={0.3} opacity={0.7} />
        </g>
        {LOOSE_FEATHERS.map(([x, y, a]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
            <path d={FEATHER} fill="#F4F1EA" stroke="#9A9488" strokeWidth={0.25} />
            <path d={FEATHER_BANDS} stroke="#3A3430" strokeWidth={0.7} />
            <path d="M0 0H8.4" stroke="#C8C2B6" strokeWidth={0.25} />
          </g>
        ))}
        <g transform="translate(416 322) rotate(-10)">
          <path d={HAMMER_HANDLE} fill="#14100E" opacity={0.25} transform="translate(.6 1.6)" />
          <path d={HAMMER_HANDLE} fill="#A07A4E" stroke="#5A4030" strokeWidth={0.3} />
          <path d="M1 -0.5L29 -0.8" stroke="#D0B080" strokeWidth={0.35} opacity={0.7} />
          <path d={HAMMER_BAND} stroke="#F4F1EA" strokeWidth={1} />
          <path d="M9 1L7.6 4.4L9.4 5.6L8.2 8.4" fill="none" stroke="#F4F1EA" strokeWidth={1} strokeLinejoin="bevel" />
          <path d={HAMMER_HEAD} fill="#14100E" opacity={0.25} transform="translate(.8 1.8)" />
          <path d={HAMMER_HEAD} fill="#4A4642" stroke="#1E1A16" strokeWidth={0.4} />
          <path d={HAMMER_FACES} stroke="#8A847D" strokeWidth={0.6} />
          <path d="M29 -4.6V4.6" stroke="#9A948C" strokeWidth={0.6} opacity={0.6} />
          <path d={HANDLE_GRAIN} fill="none" stroke="#6E5034" strokeWidth={0.25} strokeLinecap="round" opacity={0.7} />
          <path d={HEAD_BEVEL} stroke="#B8B2A8" strokeWidth={0.4} opacity={0.6} />
          <path d={HEAD_WEDGE} fill="#2A2622" stroke="#8A847D" strokeWidth={0.2} />
          <path d={HEAD_CHIPS} fill="none" stroke="#C8C2B8" strokeWidth={0.35} strokeLinejoin="bevel" />
          <path d={HEAD_RUST} fill="none" stroke="#8A4A22" strokeWidth={0.6} strokeLinecap="round" opacity={0.45} />
          <path d="M33 -3C33.6 -1 33.4 1 34 3" fill="none" stroke="#7A4020" strokeWidth={0.8} opacity={0.4} />
        </g>
        <ellipse cx="388" cy="252" rx="16" ry="20" fill={def.url('seki-glow')} opacity={0.55} />
        {/* Cacos, lascas e cascalho em volta da base, com o alto claro. */}
        {SHARDS.map(([x, y, k, a]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}>
            <path d={SHARD} fill="#4A4540" stroke="#1E1A16" strokeWidth={0.3} />
            <path d={SHARD_TOP} fill="#8A847D" />
          </g>
        ))}
        {CHUNKS.map(([x, y, k, a]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}>
            <ellipse cx="0.6" cy="3.2" rx="6.4" ry="1.4" fill="#14100E" opacity={0.3} />
            <path d={CHUNK_LEFT} fill="#36322E" />
            <path d={CHUNK_RIGHT} fill="#5E5953" />
            <path d={CHUNK_TOP} fill="#8A847D" />
            <path d={CHUNK_EDGES} fill="none" stroke="#1E1A16" strokeWidth={0.3} strokeLinejoin="round" />
            <path d={CHUNK_GLINTS} stroke="#C894E4" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
          </g>
        ))}
        <path d={GRAVEL.map(([x, y, r]) => oval(x, y, r, r * 0.6)).join('')} fill="#3E3A34" opacity={0.75} />
        <path d={GRAVEL.map(([x, y, r]) => `M${num(x - r * 0.6)} ${num(y - r * 0.3)}h${num(r * 0.9)}`).join('')} stroke="#A8A298" strokeWidth={0.35} opacity={0.6} />

        {/* Miasma: a poça de luz roxa no pé da fenda, as poças rente ao chão, as línguas que sobem, as partículas e o
            vapor de enxofre. */}
        <ellipse cx="388" cy="300" rx="28" ry="7" fill={def.url('seki-glow')} />
        {POOLS.map(([x, y, rx, ry], k) => <path key={x} d={blob([x, y], rx, ry, k * 9 + 6000, 0.35)} fill={def.url('tamamo-miasma')} />)}
        <ellipse cx="352" cy="288" rx="46" ry="12" fill={def.url('tamamo-miasma')} />
        <ellipse cx="438" cy="284" rx="52" ry="14" fill={def.url('tamamo-miasma')} />
        <ellipse cx="396" cy="196" rx="30" ry="18" fill={def.url('tamamo-miasma')} />
        {TENDRILS.map((d) => <path key={d} d={d} fill={def.url('seki-wisp')} opacity={0.7} />)}
        <path d={MOTES.map(([x, y, r]) => oval(x, y, r, r)).join('')} fill="#C894E4" opacity={0.4} />
        {STEAM.map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('seki-steam')} />)}
        <path d={STEAM_THREADS} fill="none" stroke="#ECE8DC" strokeWidth={1.4} strokeLinecap="round" opacity={0.07} />
        <path d={STEAM_THREADS} fill="none" stroke="#F6F4EE" strokeWidth={0.4} strokeLinecap="round" opacity={0.13} />
      </g>
      <ellipse className="tamamo-poof" cx="380" cy="190" rx="110" ry="90" fill={def.url('tamamo-puff')} />
      {/* A flecha final dos caçadores, que a derruba antes de ela virar pedra. */}
      <g transform="translate(392 176) rotate(-12)">
        <path className="tamamo-final-arrow" d={ARROW} fill="none" stroke="#8C6C4C" strokeWidth={2} strokeLinecap="round" transform="scale(1.6)" />
      </g>
    </g>
  )
}
