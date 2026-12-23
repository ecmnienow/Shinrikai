import { add, angleOf, polar, pt, samples, STILL, type Pt } from '../../../battle/art'
import { lerp, oval } from '../../parts/Skeleton'
import { line } from '../sangoki/armor/kit'
import { along } from '../sangoki/bones/bone'
import { bolts, bottle, box, chargeOf, clamp, coolant, damper, fibres, fins, gauge, label, led, power, ribbed, rope, rotor, rubber, steel, through, turningCog, type Art } from '../sangoki/systems/parts'
import { body, LIMBS, NECK_AXES, REACTOR, TAIL_AXES, TAIL_NODES, WING, type Axis } from './frame'
import { inked } from './ink'
import type { Module } from './kit'

/*
 * Sistemas internos do Nigōki, entre os ossos: a mecânica que já aparecia por baixo das placas (pistões, engrenagens, molas,
 * mangueiras e células), no material do terceiro dragão (sangoki/systems/parts), e o que a alimenta. art recebe o degrau: carga,
 * rotação e fluxo mudam com as falhas.
 */
/** burns: circuito longo, que se desfaz em vez de cair inteiro como um aro. */
type Spot = { c: Pt; w?: number; axis?: number; burns?: boolean }
const system = (slot: string, from: number, { c, w = 4, axis = 0, burns }: Spot, art: (n: number) => Art[]): Module => ({
  slot, from, burns, c, w, axis, bare: true, marks: [], live: (n) => art(n).map((a) => (typeof a === 'string' ? a : inked([a]))).join(''),
})
/** Linha do líquido sem o reflexo correndo: só os circuitos principais se mexem. */
const pipe = (d: string, w: number, n: number) => coolant(d, w, n).replace(/<animate[^>]*>/g, '')
/** Segundos por volta, e parado do degrau stop em diante. */
const turn = (n: number, stop: number, seconds: number) => (n < stop && !STILL ? seconds : 0)
/** Engrenagem com o eixo aceso. */
const gear = (c: Pt, r: number, seconds: number, teeth = 10): Art[] => [turningCog(c, r, seconds, teeth), ['ink', oval(c, r * 0.32)], ['azure', oval(c, r * 0.22)]]
const mid = (a: Pt, b: Pt): Spot => ({ c: lerp(a, b, 0.5), axis: angleOf(a, b), w: 3 })

// ——— Tronco ———
const SUPPLY = [0.06, 0.2, 0.34, 0.48, 0.62, 0.76, 0.92].map((u) => body(u, 0.2))
const RETURN = [0.92, 0.76, 0.6, 0.44, 0.28, 0.12, 0.02].map((u) => body(u, 0.86))
const TORSO: Module[] = [
  // Refrigeração: a ida sob o dorso, a ponte na bacia e a volta por cima da quilha
  system('torso', 18, { c: body(0.5, 0.5), w: 30, burns: true }, (n) => [coolant(through(SUPPLY), 1.8, n), coolant(through([SUPPLY[6], [186, 276], [204, 292], RETURN[0]]), 1.8, n), coolant(through(RETURN), 1.7, n, 1.1), ...[1, 3, 5].flatMap((i) => [...clamp(SUPPLY[i], angleOf(SUPPLY[i - 1], SUPPLY[i + 1]), 2.4), ...clamp(RETURN[i], angleOf(RETURN[i - 1], RETURN[i + 1]), 2.2)])]),
  // Energia: as barras do reator à bacia e o feixe de cabos ao lado delas
  system('torso', 18, { c: [240, 246], w: 14, burns: true }, () => [power('M268 226C252 236 246 252 232 262S206 268 196 276', 2.4), rubber([0, 1, 2, 3].map((k) => `M${264 + k} ${220 - k * 1.6}C${244 + k} ${226 - k} ${232 + k * 2} ${240 - k} ${206 + k * 2} ${256 - k * 1.8}`).join(''), 1.2), ...clamp([250, 238], 130, 3), ...clamp([222, 262], 160, 3)]),
  system('torso', 19, { c: [236, 234], w: 9 }, (n) => [
    ...box([236, 234], 30, 17, 'panel'), ...[224, 233.4, 242.8].flatMap((x) => gauge(x, 231.4, 6, 8.4, chargeOf(n))), ['hazard', [223, 226.4, 229.8, 240, 243.4].map((x) => `M${x} 227h1.8l-1 2.2h-1.8Z`).join('')], ['seam', 'M231.8 227.6V241M241.2 227.6V241'], bolts([[222.6, 240.6], [249.4, 240.6]]), label([236, 229.6], 'HV-02', 2.2),
  ]),
  ...([[214, 248, 13], [221, 254, 15], [228, 260, 14]] as const).map(([x, y, from]) => system('torso', from, { c: [x, y], w: 3, axis: 90 }, () => [['ink', `M${x - 3.6} ${y - 7}h7.2v14h-7.2Z`], ['slab', `M${x - 2.8} ${y - 6.2}h5.6v12.4h-5.6Z`], ['haze', `M${x - 2.2} ${y - 5.4}h1v10.6h-1Z`], ['face', oval([x, y - 6.2], 2.7)], ['seam', `M${x - 1.7} ${y - 6.2}h3.4`], ['glow', `M${x - 1.7} ${y + 4}h3.4`]])),
  system('torso', 14, { c: [250, 262], w: 6 }, () => [...box([250, 262], 28, 13, 'panel'), ...fins(238, 249, 258, 8, 6), ['ink', 'M252 257.4h9.4v4.8h-9.4Z'], ['navy', 'M252.6 258h8.2v3.6h-8.2Z'], led([254.4, 259.8], [256.8, 259.8], [259.2, 259.8]), label([256.6, 266.4], 'ECU-II', 2.2), bolts([[237.8, 257.4], [262.2, 267]], 0.45)]),
  system('torso', 18, { c: [213, 276], w: 7 }, (n) => gear([213, 276], 9, turn(n, 17, 5), 14)),
  system('torso', 16, { c: [226, 274], w: 5 }, (n) => gear([226, 274], 5.6, turn(n, 16, 3))),
  // Peito: a admissão, os tanques, o giroscópio e a bomba
  system('torso', 17, { c: [348, 212], w: 5 }, () => [ribbed('M374 214C356 208 334 220 308 216', 5), ['ink', 'M368 205L383 208V220L368 223Z'], ['mid', 'M369.4 206.6L381.8 209.2V218.8L369.4 221.4Z'], ['deep', 'M371 208.6L380.4 210.4V217.6L371 219.4Z'], ['edge', 'M371 211h9.4M371 213.4h9.4M371 215.8h9.4M374 209V219M377.4 209.8V218.4'], bolts([[370.4, 207.8], [370.4, 220.2]], 0.5)]),
  ...([[[322, 200], [348, 191], 'N₂', 16], [[326, 209], [352, 200], 'JP-8', 18]] as [Pt, Pt, string, number][]).map(([a, b, text, from]) => system('torso', from, mid(a, b), () => [...bottle(a, b, 4.2), label(add(lerp(a, b, 0.5), [0, 0.8]), text, 2, angleOf(a, b))])),
  system('torso', 15, { c: [334, 240], w: 6, axis: 90 }, (n) => [steel('M340 248Q346 254 356 246', 1.8), rubber('M340 230Q348 226 356 232', 1.5), ...box([334, 240], 14, 22, 'panel'), ...gauge(329, 232.6, 3.2, 12, n < 14 ? 0.8 : 0.4), ...rotor([337.4, 245], 3.2, turn(n, 15, 0.9)), ['ink', oval([337.4, 235], 3)], ['bone', oval([337.4, 235], 2.2)], ['glow', 'M337.4 235L338.8 233.6']]),
  system('torso', 18, { c: [356, 228], w: 6 }, (n) => [...box([356, 228], 15, 15, 'panel'), ['ink', oval([356, 228], 6)], ['navy', oval([356, 228], 5.2)], `<circle class="${n < 17 ? 'nigo-spin' : ''}" style="transform-origin:356px 228px" cx="356" cy="228" r="4" fill="none" stroke="#45BEFF" stroke-width="1.1" stroke-dasharray="6 2.4"/>`, ['ice', oval([356, 228], 1.1)], bolts([[350.4, 222.4], [361.6, 222.4], [350.4, 233.6], [361.6, 233.6]], 0.5)]),
  system('torso', 13, mid([366, 250], [346, 262]), () => damper([368, 246], [344, 262], 3)),
  system('torso', 14, { c: [318, 262], w: 4, axis: -18 }, () => [...box([318, 263], 30, 8), ...[307, 312.6, 318.2, 323.8, 329.4].flatMap((x, k): Art[] => [['ink', oval([x, 263], 2.1)], [k === 2 ? 'azure' : 'face', oval([x, 263], 1.5)]]), steel('M307 259V252M318.2 259V250M329.4 259V254', 1.1)]),
  // Raiz do pescoço: a sela em que ele se apoia
  system('torso', 20, { c: [326, 186], w: 9 }, () => [...box([326, 187], 26, 20, 'panel'), ['ink', oval([326, 186], 8.6)], ['mid', oval([326, 186], 7.6)], ['deep', oval([326, 186], 5.8)], ['wire', oval([326, 186], 5)], ['azure', oval([326, 186], 1.6)], bolts([[315.6, 179.4], [336.4, 179.4], [315.6, 194.6], [336.4, 194.6]], 0.7)]),
]
/** Em volta do reator, na frente do pescoço: o trem de engrenagens, a serpentina e os pistões da carenagem. */
const at = (deg: number, r: number) => add(REACTOR, polar(r, deg))
const arc = (r: number, a0: number, a1: number) => `M${pt(at(a0, r))}A${r} ${r} 0 0 1 ${pt(at(a1, r))}`
const SHOULDER: Module[] = [
  system('shoulder', 14, { c: [299, 177], w: 6 }, (n) => gear([299, 177], 8, turn(n, 14, 3.6))), system('shoulder', 16, { c: [319, 189], w: 8 }, (n) => gear([319, 189], 11, turn(n, 16, 5), 12)), system('shoulder', 15, { c: [334, 207], w: 6 }, (n) => gear([334, 207], 7.4, turn(n, 15, 3.4))),
  system('shoulder', 15, mid([266, 189], [253, 221]), () => damper([267, 184], [251, 222], 3.4)), system('shoulder', 13, mid([254, 224], [264, 240]), () => damper([252, 224], [265, 242], 2.6)),
  system('shoulder', 20, { c: REACTOR, w: 14, burns: true }, (n) => [coolant(arc(29, 118, 236), 1.8, n), coolant(arc(29, -58, 52), 1.8, n), ...[118, 236, -58, 52].flatMap((a) => clamp(at(a, 29), a + 90, 2.4))]),
  system('shoulder', 17, mid([298, 230], [312, 256]), () => damper([297, 229], [313, 258], 4)), system('shoulder', 16, { c: [308, 234], w: 7 }, (n) => gear([308, 234], 9.4, turn(n, 16, 4.2))),
]

// ——— Pescoço e cauda: cada linha vem cortada em um trecho por vértebra, que dobra com ela ———
/** Linha que acompanha a vértebra à distância d do eixo, passando um pouco das juntas. */
const run = (on: Axis, d: number) => line(samples(3).map((u) => on(-0.08 + 1.16 * u, d * (1 + 0.06 * Math.sin(Math.PI * u)))))
const deg = (on: Axis) => angleOf(on(0, 0), on(1, 0))
const NECK: Module[] = NECK_AXES.flatMap((on, i): Module[] => {
  const k = 1.12 - i * 0.07
  const spot = (d: number): Spot => ({ c: on(0.5, d * k), axis: deg(on), w: 3 })
  return [
    // Na garganta: a mangueira do plasma e, rente à coluna, a ida e a volta do líquido com os dados
    system(`neck${i}`, 18, spot(18), () => [ribbed(run(on, 18.5 * k), 4 * k)]),
    system(`neck${i}`, 20, spot(9), (n) => [pipe(run(on, 8.2 * k), 1.7, n), pipe(run(on, 10.6 * k), 1.5, n), ...clamp(on(0.5, 9.4 * k), deg(on), 3)]),
    system(`neck${i}`, 16, spot(13), () => [fibres([13, 14.2, 15.4].map((d) => run(on, d * k)))]),
  ]
})
const LAST = TAIL_AXES.length - 1
const TAIL: Module[] = TAIL_AXES.slice(0, -1).map((on, i) => {
  const k = TAIL_NODES[i].up / 27
  const lines = (n: number): Art[] => [power(run(on, 7.4 * k), 1.3 * k + 0.3), pipe(run(on, -7.6 * k), 1.5 * k + 0.3, n), rope(run(on, 12.4 * k), 1.1), rope(run(on, -15.6 * k), 1.1)]
  const eyelets = [-15.6, 12.4].flatMap((d): Art[] => [['ink', oval(on(0, d * k), 2)], ['face', oval(on(0, d * k), 1.4)], ['deep', oval(on(0, d * k), 0.6)]])
  return system(`tail${i}`, i < 2 ? 20 : 12 + Math.floor((LAST - i) * 0.9), { c: on(0.5, 0), axis: deg(on), w: 5 }, (n) => (i < 7 ? [...lines(n), ...eyelets] : lines(n)))
})

// ——— Patas: em cada junta, a engrenagem do atuador em volta do eixo; ao longo do osso, o líquido e os dados ———
const cog = (slot: string, from: number, c: Pt, r: number) => system(slot, from, { c, w: r * 0.8 }, (n) => gear(c, r, turn(n, from - 1, r * 0.5), 12))
const shaft = (slot: string, from: number, a: Pt, b: Pt, d: number, k: number) => {
  const f = along(a, b)
  const curve = (s: number) => line(samples(6).map((u) => f(0.06 + 0.88 * u, s)))
  return system(slot, from, mid(a, b), (n) => [pipe(curve(d), 1.9 * k, n), fibres([curve(d + 2 * k)]), ...[0.3, 0.72].flatMap((u) => clamp(f(u, d + 0.6 * k), angleOf(a, b), 3.6 * k))])
}
const LIMB: Module[] = [
  cog('far', 14, LIMBS.far[1], 8), cog('far', 12, LIMBS.far[2], 7), shaft('far', 13, LIMBS.far[1], LIMBS.far[2], 0, 0.86),
  cog('near', 18, LIMBS.near[1], 9), cog('near', 17, LIMBS.near[2], 8), shaft('near', 19, LIMBS.near[1], LIMBS.near[2], 0, 1),
  cog('haunch', 18, LIMBS.haunch[1], 10), cog('shank', 14, LIMBS.haunch[2], 8.6), shaft('haunch', 17, LIMBS.haunch[1], LIMBS.haunch[2], -4.4, 1),
  cog('farHind', 12, LIMBS.farHind[1], 8.4), cog('farHind', 11, LIMBS.farHind[2], 7.4), shaft('farHind', 13, LIMBS.farHind[1], LIMBS.farHind[2], -4, 0.86),
]

// ——— Asa e cabeça ———
const { shoulder, elbow, wrist } = WING
const upper = along(shoulder, elbow)
const curved = (f: typeof upper, s: number, bow: number) => line(samples(6).map((u) => f(0.05 + 0.88 * u, s + bow * Math.sin(Math.PI * u))))
const REST: Module[] = [
  cog('arm', 18, elbow, 10), cog('arm', 19, shoulder, 12),
  system('arm', 18, mid(shoulder, elbow), (n) => [pipe(curved(upper, 8.4, 1.4), 1.8, n), rubber(curved(upper, -7.4, -1), 1.6), ...clamp(upper(0.62, 0), angleOf(shoulder, elbow), 9.6)]),
  system('arm', 15, mid(upper(0.36, 9), upper(0.9, 8)), () => damper(upper(0.4, 9.6), upper(0.94, 7.4), 3)),
  system('arm', 19, mid(elbow, wrist), (n) => [pipe('M161.4 146C163 120 161 90 159.6 62', 1.7, n), fibres(['M159 146C160.4 120 158.6 90 157.6 62']), ...clamp([161.4, 118], 88, 3.4), ...clamp([160.4, 88], 88, 3.4)]),
  // Cabeça: a mangueira que sobe à garganta e o pistão que abre a mandíbula
  system('head', 18, { c: [334, 90] }, () => [ribbed('M322 101C330 101 342 96 353 87', 3.2), rubber('M318 92C330 92 340 88 350 80', 1.4)]),
  system('head', 17, mid([324, 84], [350, 82]), () => damper([325, 82], [349, 85], 2.6)),
]

export const SYSTEMS: Module[] = [...TORSO, ...SHOULDER, ...NECK, ...TAIL, ...LIMB, ...REST]
