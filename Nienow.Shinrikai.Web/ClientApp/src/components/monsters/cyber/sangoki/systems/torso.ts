import { add, angleOf, num, polar, pt, samples, STILL, type Pt } from '../../../../battle/art'
import { hullAt } from '../../../parts/Mech'
import { lerp, oval } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { line, path } from '../armor/kit'
import { CORE } from '../armor/torso'
import { bolts, bottle, box, BURST, chargeOf, clamp, cog, coolant, damper, DARK, DRAINED, fibres, fins, gauge, label, led, power, ribbed, rope, rotor, rubber, steel, through, turningCog, type Art, type System } from './parts'

/*
 * Sistemas do tronco, no sistema do Dragon. Na frente do reator ficam os do óleo e do combustível; atrás dele, os elétricos; por
 * baixo do dorso e por cima da quilha correm as linhas. Os degraus em que caem são os do primeiro dragão.
 */
const system = (from: number, c: Pt, w: number, axis: number, art: System['art'], more: Partial<System> = {}): System => ({ slot: 'torso', from, c, w, axis, art, opens: 8, spark: true, ...more })
const still = { spark: false }
const at = (deg: number, r: number) => add(CORE, polar(r, deg))
const spinIf = (on: boolean, seconds: number) => (on ? seconds : 0)

// ——— Energia ———
/** Bateria de partida e de picos: três células com a carga em cada janela. */
const BATTERY = system(DRAINED, [470, 211], 9, 0, (n) => [
  ...box([470, 211], 32, 17, 'panel'), ['hazard', [456, 459.4, 462.8, 474, 477.4, 480.8].map((x) => `M${x} 204h1.8l-1 2.4h-1.8Z`).join('')],
  ...[457, 467, 477].flatMap((x) => gauge(x, 208.4, 6, 8.6, chargeOf(n))), ['seam', 'M465 204.6V218M475 204.6V218'], ['mid', 'M458 201.4h5v-2h-5ZM477 201.4h5v-2h-5Z'], ['edge', 'M458 199.4h5M477 199.4h5'],
  bolts([[455.6, 217.4], [484.4, 217.4]]), label([470, 206.4], 'HV-03', 2.2),
])
/** Células auxiliares, a última reserva: só elas restam depois que a bateria cai. */
const AUX = ([[462, 226], [481, 225]] as Pt[]).map(([x, y]) => system(20, [x, y], 4, 0, (n) => [
  ...box([x, y], 16.4, 7.4), ...[-6, -1.4, 3.2].flatMap((dx) => gauge(x + dx, y - 2, 2.9, 4, chargeOf(n))), ['edge', `M${x - 9.4} ${y - 1.4}h-1.4M${x + 9.4} ${y + 1.4}h1.4`],
], still))
/** Capacitores do barramento, em latas com a válvula de alívio na tampa. */
const CAPACITORS = ([[441, 12], [447.6, 15], [454.2, 13]] as const).map(([x, from], i) => system(from, [x, 176], 3, 90, () => {
  const h = [11, 13, 12][i]
  const top = 183 - h
  return [
    rubber(`M${x - 1.4} ${top}q-2.4 -1 -2 5`, 0.8), ['ink', `M${x - 3.4} ${top - 0.8}h6.8v${h + 1.8}h-6.8Z`], ['dusk', `M${x - 2.6} ${top}h5.2v${h}h-5.2Z`], ['night', `M${x + 0.4} ${top}h2.2v${h}h-2.2Z`], ['haze', `M${x - 2} ${top + 1}h1v${h - 2}h-1Z`],
    ['face', oval([x, top], 2.5)], ['seam', `M${x - 1.6} ${top}h3.2M${x} ${top - 1.6}v3.2`], ['gun', `M${x - 3.2} ${top + h - 1.4}h6.4v2h-6.4Z`], ['neon', `M${x - 1.6} ${top + h - 3}h3`],
  ]
}))
/** Bobina toroidal do conversor: o enrolamento de barra em volta do anel. */
const COIL_C: Pt = [402, 189]
const COIL = system(17, COIL_C, 5, 0, (n) => {
  const ring = (k: number, a: number): Pt => add(COIL_C, [8.6 * k * Math.cos(a), 5.4 * k * Math.sin(a)])
  const turns = samples(20).slice(1).map((u) => u * Math.PI * 2)
  return [
    steel('M396 186Q392 182 395 178M408 186Q412 182 410 178', 1), ['ink', path(samples(18).map((u) => ring(1.16, u * Math.PI * 2)))], ['gun', path(samples(18).map((u) => ring(1, u * Math.PI * 2)))],
    ['edge', turns.map((a) => `M${pt(ring(0.46, a))}L${pt(ring(0.98, a + 0.12))}`).join('')], ['rim', turns.slice(9, 17).map((a) => `M${pt(ring(0.6, a))}L${pt(ring(0.94, a + 0.1))}`).join('')],
    ['deep', path(samples(12).map((u) => ring(0.42, u * Math.PI * 2)))], ...(n < DARK ? [['aura', line(samples(12).map((u) => ring(0.46, u * Math.PI * 2)))] as Mark] : []),
  ]
})
/** Regulador trifásico, com os isoladores em cima e as trilhas à vista. */
const REGULATOR = system(17, [467, 194.6], 6, 0, (n) => [
  ['mid', [459, 463, 467, 471, 475].map((x) => `M${x - 0.8} 189.6v-3h1.6v3Z`).join('')], ['rim', [459, 463, 467, 471, 475].map((x) => `M${x - 1.2} 187.6h2.4`).join('')], ...box([467, 194.6], 22, 10.6),
  ...fins(458.6, 465, 191.6, 5.6, 4), ['navy', 'M467.6 191.4h8v3.2h-8Z'], ['neon', 'M468.4 193h1.8l.8 -.9h1.4l.8 .9h1.6'], ['wire', 'M467.8 196.6h7.6M467.8 198h5'], ...(n < 17 ? [led([476.4, 197.4])] : []), label([471.8, 191], 'TRI-09', 1.5),
])
/** Banco de fusíveis: quatro cartuchos com a janela; o de fora já queimou. */
const FUSES = system(18, [493, 194.4], 5, 90, () => [
  ...box([493, 194.4], 18, 12.6, 'panel'), ...[486.2, 490.2, 494.2, 498.2].flatMap((x, k): Mark[] => [['ink', `M${x - 0.5} 189.6h3v9.6h-3Z`], [k === 3 ? 'dark' : 'azure', `M${x} 191h2v6.8h-2Z`], ['bone', `M${x} 190h2v1h-2ZM${x} 197.8h2v1h-2Z`]]),
  ['hazard', 'M485 187.9h2l-.8 1h-2ZM489 187.9h2l-.8 1h-2Z'], bolts([[501, 188.8], [485.2, 200]], 0.45),
])
/** Barras de alimentação do reator à bateria e ao redutor. */
const BUS_BARS = system(18, [466, 222], 2.4, 0, () => [
  power('M446 214C450 222 456 221 463 221H479C486 221 490 220 494 214', 2), steel('M443 217C449 227 458 232 470 231C484 231 494 227 500 219', 1.5), ...clamp([452, 219.4], 24, 2), ...clamp([478, 221], 0, 2), ...clamp([486, 229.4], -20, 1.8),
], still)
/** Oito cabos de força: quatro para trás e quatro para a bomba. */
const LOOM = system(16, [452, 208], 2, 0, () => {
  const rear = [0, 1, 2, 3].map((k) => `M${450 + k} ${196 + k * 1.6}C${455 + k} ${200 + k * 1.4} ${490 + k * 2} ${199 + k * 1.6} ${500 + k * 2} ${206 + k * 1.8}`)
  const front = [0, 1, 2, 3].map((k) => `M${413 - k * 0.6} ${202 + k * 1.7}C${408 - k} ${204 + k * 2} ${407 - k} ${210 + k * 2} ${402 - k * 0.4} ${212 + k * 2.2}`)
  return [rubber(rear.join('') + front.join(''), 0.9), ['neon', rear[1] + front[2]], ...clamp([489, 202.6], 12, 3.4), ...clamp([408, 211], 116, 3.4)]
}, still)
/** Alternador e regulador ligados ao controlador reserva. */
const HARNESS = system(14, [462, 187], 2, 90, () => [fibres(['M462 187C456 189 452 190 449 193', 'M464 187C459 190 454 192 450 196', 'M467 187C467 190 465 199 461 201', 'M485 187C489 190 487 199 480 201']), ...clamp([458, 189.6], 150, 2.2)], still)

// ——— Dados ———
/** Controlador reserva: a caixa com aletas, o visor de estado e os três conectores rosqueados. */
const ECU_B = system(13, [474, 179], 8, 0, () => [
  ...([[459, 172.4], [489, 172.4], [459, 185.6], [489, 185.6]] as Pt[]).map((p): Mark => ['ink', oval(p, 1.9)]), ...box([474, 179], 31, 14, 'panel'), ...fins(461, 473, 174.6, 8.4, 7),
  ['ink', 'M477 174.4h10v5h-10Z'], ['navy', 'M477.6 175h8.8v3.8h-8.8Z'], led([479.6, 176.9], [482, 176.9], [484.4, 176.9]), label([482, 183.4], 'ECU-B', 2.3),
  ['mid', [462, 467, 485].map((x) => `M${x - 1.8} 186h3.6v2.6h-3.6Z`).join('')], ['seam', [462, 467, 485].map((x) => `M${x - 0.6} 186.2v2.2M${x + 0.6} 186.2v2.2`).join('')], bolts([[459.8, 173.4], [488.2, 184.6]], 0.45),
])
/** Feixe óptico: seis fibras do controlador aos módulos do dorso e da anca. */
const FIBRES = system(15, [488, 184], 2, 0, () => [
  fibres(samples(5).map((u) => `M${num(486 + u * 2)} 187C${num(494 + u * 2)} ${num(188 + u * 3)} ${num(500 + u * 3)} ${num(180 + u * 4)} ${num(514 + u * 2)} ${num(186 + u * 9)}`)), ...clamp([500, 186.4], -14, 3),
], still)
/** Giroscópio de estabilização: o anel cardânico gira dentro do berço. */
const GYRO_C: Pt = [386, 190]
const GYRO = system(18, GYRO_C, 6, 0, (n) => {
  const ring = (r: number, gap: number) => `<path d="${[0, 120, 240].map((a) => `M${pt(add(GYRO_C, polar(r, a)))}A${r} ${r} 0 0 1 ${pt(add(GYRO_C, polar(r, a + gap)))}`).join('')}" fill="none" stroke="#45BEFF" stroke-width="1" stroke-linecap="round"/>`
  const spin = (r: number, gap: number, by: string) => `<g>${STILL || n >= 17 ? '' : `<animateTransform attributeName="transform" type="rotate" values="${by}" dur="4.2s" repeatCount="indefinite"/>`}${ring(r, gap)}</g>`
  return [
    ['mid', 'M380.6 195.4L378.6 199.4H393.4L391.4 195.4Z'], ['edge', 'M379 199.2H393'], ...box(GYRO_C, 14.4, 14, 'panel'), ['ink', oval(GYRO_C, 5.6)], ['navy', oval(GYRO_C, 5)],
    spin(4.1, 96, `0 ${GYRO_C};360 ${GYRO_C}`), spin(2.6, 70, `360 ${GYRO_C};0 ${GYRO_C}`), ['ice', oval(GYRO_C, 0.9)], bolts([[380.4, 184.6], [391.6, 184.6], [380.4, 195.4], [391.6, 195.4]], 0.45), label([386, 198.6], 'GYR-01', 1.6),
  ]
})

// ——— Combustível e gases ———
const TANKS = ([
  { c: [399, 177.4], text: 'N₂', line: 'M409 176Q414 176 415 171' },
  { c: [422, 173.6], text: 'JP-8', line: 'M430 176Q434 178 433 182' },
] as { c: Pt; text: string; line: string }[]).map(({ c: [x, y], text, line: feed }) => system(DARK, [x, y], 4, -8, () => [
  steel(feed, 1), ...bottle([x - 9, y + 1.2], [x + 9, y - 1.2], 3.8), ['ink', `M${x - 4} ${num(y - 1)}h8v2.4h-8Z`], ['azure', `M${x - 3.4} ${num(y - 0.5)}h6.8v1.4h-6.8Z`], label([x, y + 3.3], text, 1.8, -7),
]))
/** Admissão: o bocal com a tela do filtro no peito e o duto que vai ao reator. */
const INTAKE = system(16, [360, 212], 5, 0, () => [
  ribbed('M364 212C378 214 396 206 412 206', 4.4), ['ink', 'M351 204.6L365 206.6V217.4L351 219.6Z'], ['mid', 'M352.4 206L364 207.8V216.2L352.4 218Z'], ['deep', oval([353.6, 212], 1) + 'M352.6 206.8L356.4 207.4V216.8L352.6 217.4Z'],
  ['edge', 'M352.6 209h3.8M352.6 211.2h3.8M352.6 213.4h3.8M352.6 215.6h3.8M354.4 207V217.2'], ['rim', 'M352.6 206L364 207.8'], ['seam', 'M359 207V217.2'], bolts([[361.6, 209.4], [361.6, 214.8]], 0.45),
])
/** Escape: o duto com a manta térmica, do reator às venezianas da garupa. */
const EXHAUST = system(20, [484, 176], 5, -6, () => [ribbed('M440 184C456 168 494 168 519 184L528 192', 5.2), ['ink', oval([529, 193], 3.8)], ['mid', oval([529, 193], 3)], ['deep', oval([529, 193], 1.9)]], { slot: 'back', ...still })

// ——— Óleo ———
/** Motor de compressor deitado: as bobinas nas janelas, o eixo com a engrenagem e o rotor na tampa. */
const motor = ([x, y]: Pt, from: number, stop: number) => system(from, [x, y], 6, 0, (n) => [
  ...box([x - 1, y], 20, 11.4, 'panel'), ['deep', [-8.4, -5.4, -2.4].map((dx) => `M${x + dx} ${y - 3.8}h2v7.6h-2Z`).join('')], ['edge', [-7.4, -4.4, -1.4].map((dx) => `M${x + dx} ${y - 3.2}v6.4`).join('')],
  ['mid', `M${x + 9} ${y - 1.2}h4.4v2.4h-4.4Z`], turningCog([x + 14, y], 3.2, spinIf(n < stop, 1.6), 8), ...rotor([x + 4.6, y], 4.5, spinIf(n < stop, 1.3)), bolts([[x - 9.6, y - 4.4], [x - 9.6, y + 4.4]], 0.45),
])
/** Bomba da frente, sob o reservatório com o visor; dela saem a linha de pressão e a de retorno. */
const PUMP = system(BURST, [399, 225], 6, 90, (n) => [
  steel('M404 232Q408 236 414 231', 1.7), rubber('M404 218Q410 215 416 223', 1.4), ['mid', 'M394.6 214.6L396 210H402L403.4 214.6Z'], ...box([399, 225], 12, 20, 'panel'), ...gauge(395, 219, 3, 11, n < 14 ? 0.8 : 0.4),
  ...rotor([402, 229.4], 2.9, spinIf(true, 0.9)), ['ink', oval([402, 220.4], 2.7)], ['bone', oval([402, 220.4], 2)], ['neon', 'M402 220.4L403.2 219.2'], ['hazard', 'M394.6 216.8h1.8l-.8 1.4h-1.8ZM398 216.8h1.8l-.8 1.4h-1.8Z'],
])
/** Acumulador de nitrogênio, que segura a pressão no pico da passada. */
const ACCUMULATOR = system(17, [384, 224], 4.5, 90, () => [steel('M384 236Q388 240 396 236', 1.4), ...bottle([384, 235], [384, 214], 4), label([385, 225], 'N₂ 210', 1.7, -90)])
/** Distribuidor das patas da frente: o bloco com cinco válvulas; sem a bomba, a entrada vira um toco que vaza. */
const MANIFOLD = system(17, [428, 229], 7, 0, (n) => [
  steel([416, 422, 428, 434, 440].map((x) => `M${x} 226v-3.4`).join('') + [416, 428, 440].map((x) => `M${x} 233v3`).join(''), 1), ...box([428, 229.4], 30, 7.6),
  ...[416, 422, 428, 434, 440].flatMap((x, k): Mark[] => [['ink', oval([x, 229.4], 2)], [k === 2 ? 'azure' : 'face', oval([x, 229.4], 1.4)], ['seam', `M${x - 0.9} 229.4h1.8`]]),
  ...(n >= BURST ? [steel('M412.6 230Q410 231 409 234', 1.2), ['edge', 'M409 234l-1.4 .6M409 234l-.6 1.6M409 234l.9 1.5'] as Mark] : []),
])
/** Saída do óleo depois que a bomba se solta (ver Root, no suit). */
export const LEAK: Pt = [409, 234.6]
const LEG_LINES = system(17, [384, 238], 2, 0, () => [steel('M416 236C400 246 374 240 368 194', 1.3), rubber('M422 236C402 250 370 244 365 196', 1.2), ...clamp([392, 241], 8, 2.6)], still)
/** Redutor planetário da bomba de trás, com as duas tomadas para o quadril. */
const GEARBOX = system(DRAINED, [497, 211], 7, 0, (n) => [
  steel('M499 204L500 197', 1.2), rubber('M503 206L506 199', 1.2), turningCog([497, 211], 7.6, spinIf(n < 17, 5), 14), ['ink', oval([497, 211], 4.8)], ['gun', oval([497, 211], 4.2)],
  ...[0, 120, 240].map((a): Mark => ['panel', cog(add([497, 211], polar(2.6, a)), 1.6, 6)]), ['bone', oval([497, 211], 1.1)],
])

// ——— Refrigeração ———
/** Serpentina em volta do reator e os dois ramais que a ligam ao circuito do dorso. */
const CORE_LOOP = system(20, at(0, 24), 5, 0, (n) => {
  const arc = (r: number, a0: number, a1: number) => `M${pt(at(a0, r))}A${r} ${r} 0 0 1 ${pt(at(a1, r))}`
  return [coolant(arc(23.4, 128, 232), 1.5, n), coolant(arc(23.4, -52, 52), 1.5, n), ...[128, 232, -52, 52].flatMap((a) => clamp(at(a, 23.4), a + 90, 2))]
}, still)
/** Circuito do tórax: ida sob o dorso, a ponte na anca e o retorno acima da quilha. */
const SUPPLY = [366, 384, 404, 426, 448, 470, 492, 512].map((x) => add(hullAt(x, 0), [0, 26]))
const RETURN = [512, 492, 470, 448, 426, 404, 384, 366].map((x) => hullAt(x, 0.88))
const RUPTURE: Pt = [479, 173]
const THORAX = system(20, [440, 190], 3, 0, (n) => {
  const drop = (dx: number, dy: number, late: number) => (STILL ? '' : `<circle r=".8" fill="#8FDCFF" opacity="0"><animateMotion path="M${pt(RUPTURE)}q${dx * 0.6} ${-dy * 0.2} ${dx} ${dy}" dur="1.5s" begin="${late}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="1.5s" begin="${late}s" repeatCount="indefinite"/></circle>`)
  return [
    coolant(through(SUPPLY), 1.5, n), coolant(through([SUPPLY[7], [519, 190], [520, 206], RETURN[0]]), 1.5, n), coolant(through(RETURN), 1.4, n, 1.1), ...[1, 3, 5].flatMap((i) => [...clamp(SUPPLY[i], angleOf(SUPPLY[i - 1], SUPPLY[i + 1]), 1.9), ...clamp(RETURN[i], 180, 1.8)]),
    ...(n >= BURST ? [['ink', oval(RUPTURE, 2.4)], ['edge', `M${pt(add(RUPTURE, [-2, -2]))}l1 1.6M${pt(add(RUPTURE, [1.6, -2.2]))}l-.6 1.8`], drop(-5, 14, 0), drop(4, 18, 0.5), drop(1, 11, 1)] as Art[] : []),
  ]
}, { slot: 'back', ...still })

// ——— Suspensão ———
/** Berços amortecidos entre as costelas e a carcaça do reator. */
const CRADLES = ([[[402, 196], at(188, 19), 18], [[466, 190], at(-22, 19), 16], [[404, 219], at(146, 19), 17], [[460, 220], at(38, 19), 17]] as [Pt, Pt, number][])
  .map(([a, b, from]) => system(from, lerp(a, b, 0.5), 2.4, angleOf(a, b), () => damper(a, b, 2), { spark: from !== 17 }))
/** Atuadores longos do tronco: o do ventre e o da garupa. */
const ACTUATORS = [system(16, [380, 212], 3, 60, () => damper([372, 186], [388, 236], 2.6), still), system(14, [507, 204], 3, 72, () => damper([502, 178], [512, 230], 2.6))]
/** Cabos soltos do ventre, que pendem sob a quilha. */
const SLACK = ([[13, 'M376 236Q424 252 474 238', 1.5], [15, 'M388 240Q440 256 494 236', 1.2], [18, 'M396 232Q448 248 506 230', 1.8]] as const).map(([from, d, w], k) => system(from, [430 + k * 8, 242], w, 0, () => [k === 0 ? power(d, w) : k === 1 ? fibres([d]) : rubber(d, w)]))
/** Alavanca da cernelha e a mola que devolve o pescoço; a frente fica com o ligamento nucal (neck). */
const WITHERS: Pt[] = [[386, 162], [381, 149]]
export const WITHERS_TIP = WITHERS[1]
const LEVER = system(20, [384, 155], 2, -110, () => [...damper([404, 157], lerp(WITHERS[0], WITHERS[1], 0.7), 1.5), ['ink', path([[384, 162.6], [379.4, 148.4], [382.6, 147.4], [388.6, 161.4]])], ['panel', path([[385.2, 161.8], [380.4, 149], [382, 148.4], [387.4, 161]])], bolts([WITHERS[0], WITHERS[1]], 0.7)], still)
/** Sela cardânica em que o pescoço se apoia. */
const GIMBAL_C: Pt = [366, 172]
const GIMBAL = system(20, GIMBAL_C, 9, 0, () => [
  ...box(GIMBAL_C, 24, 21, 'panel'), ['ink', oval(GIMBAL_C, 8.4)], ['mid', oval(GIMBAL_C, 7.6)], ['deep', oval(GIMBAL_C, 5.8)], ['wire', oval(GIMBAL_C, 5)], ['gun', oval(GIMBAL_C, 3.4)], ['edge', `M${pt(add(GIMBAL_C, [-7, 0]))}h14M${pt(add(GIMBAL_C, [0, -7]))}v14`], ['azure', oval(GIMBAL_C, 1.4)],
  bolts([[356.6, 163.8], [375.4, 163.8], [356.6, 180.2], [375.4, 180.2]], 0.7),
], still)
/** Corda do ligamento, da alavanca à raiz do pescoço, até ele romper. */
const NUCHAL_ROOT = system(20, [374, 154], 1, 20, (n) => (n < DARK ? [rope(`M${pt(WITHERS_TIP)}Q372 150 364 156`, 1.1)] : [rope(`M${pt(WITHERS_TIP)}q-4 1 -4.6 8`, 1.1), ['edge', 'M376.4 157l-1.4 2M376.4 157l.2 2.4M376.4 157l1.6 1.8']]), still)

/** Atrás das costelas de lá. */
export const DEEP: System[] = [EXHAUST, THORAX]
/** Entre as costelas de lá e as de cá, do fundo para a frente. */
export const CAVITY: System[] = [
  GIMBAL, LEG_LINES, INTAKE, ...TANKS, LOOM, BUS_BARS, ...CAPACITORS, ...ACTUATORS, ECU_B, FIBRES, HARNESS, REGULATOR, FUSES, BATTERY, ...AUX, motor([391, 205], 18, 17), motor([511, 216], 17, 16), GEARBOX, COIL, GYRO, ACCUMULATOR, PUMP, MANIFOLD, ...SLACK,
]
/** Presos à carcaça do reator e ao dorso, por cima dos ossos. */
export const MOUNTED: System[] = [...CRADLES, CORE_LOOP, LEVER, NUCHAL_ROOT]
