import { add, angleOf, polar, pt, samples, type Pt } from '../../../../battle/art'
import { oval } from '../../../parts/Skeleton'
import { line } from '../armor/kit'
import { MANE_ROOTS, RINGS } from '../armor/neck'
import type { On } from '../armor/vertebra'
import { bolts, box, clamp, coolant, damper, DARK, fibres, gauge, label, led, power, ribbed, rope, rotor, rubber, turningCog, type Art, type System } from './parts'

/*
 * Sistemas do pescoço e da cabeça. No pescoço, cada linha vem cortada em um trecho por vértebra, que dobra e gira com ela; de
 * cima para baixo: o ligamento nucal, a força e o retorno, os redutores entre as vértebras, a ida e a volta do líquido, o
 * barramento de dados, a mangueira do plasma e os sensores presos às costelas.
 */
const run = (on: On, v: number) => line(samples(3).map((u) => on(-0.05 + 1.12 * u, v)))
const SNAP = 4
type Line = { from: number; w: number; at: number; art: (on: On, i: number, n: number) => Art[]; only?: number[]; spark?: boolean }
const LINES: Line[] = [
  // Mangueira do plasma, da câmara à boca
  { from: 18, w: 3, at: 0.52, art: (on) => [ribbed(run(on, 0.52), 3.2)] },
  // Barramento de dados, com o módulo de relés na terceira vértebra
  { from: 16, w: 2, at: 0.38, art: (on) => [fibres([0.35, 0.385, 0.42].map((v) => run(on, v))), ...clamp(on(0.3, 0.385), angleOf(on(0, 0.385), on(1, 0.385)), 2)], spark: true },
  { from: 17, w: 4, at: 0.36, only: [2], spark: true, art: (on, _, n) => [...box(on(0.6, 0.38), 9, 6.4), ...gauge(on(0.6, 0.38)[0] - 3, on(0.6, 0.38)[1] - 1.8, 2.6, 3.6, n < 16 ? 1 : 0.2), led(add(on(0.6, 0.38), [2.2, -0.6])), ['edge', `M${pt(add(on(0.6, 0.38), [0.8, 1.4]))}h2.8`]] },
  // Ida e volta do líquido, com as presilhas que as seguram juntas
  { from: 20, w: 3, at: 0.18, art: (on, _, n) => [coolant(run(on, 0.16), 1.5, n), coolant(run(on, 0.275), 1.4, n, 1.1), ...clamp(on(0.62, 0.22), angleOf(on(0, 0.22), on(1, 0.22)), 3.2)] },
  // Força e retorno, no dorso
  { from: 19, w: 3, at: -0.8, art: (on, i) => [power(run(on, -0.76), 1.4), rubber(run(on, -0.86), 1.1), ...(i % 2 ? [] : clamp(on(0.2, -0.81), angleOf(on(0, -0.81), on(1, -0.81)), 2))], spark: true },
  // Redutor de cada junta
  { from: 18, w: 3, at: -0.25, spark: true, art: (on) => [turningCog(on(0, -0.25), 3.1, 0, 9), ['ink', oval(on(0, -0.25), 1.7)], ['azure', oval(on(0, -0.25), 1.1)]] },
  // Sensores presos às costelas
  { from: 18, w: 3, at: 0.62, only: [1, 3, 5], art: (on) => [...box(on(0.5, 0.62), 6.4, 4.4, 'panel'), ['navy', oval(on(0.5, 0.62), 1.2)], led(on(0.5, 0.62))] },
]
/** Ligamento nucal: o cabo que segura a cabeça passa por uma roldana na ponta de cada vértebra e rompe no fim. */
const tendon = (i: number, n: number): Art[] => {
  const { on } = RINGS[i]
  const [a, b] = [on(1.08, -0.98), on(-0.06, -0.98)]
  const pulley = add(MANE_ROOTS[i], polar(1.4, -120))
  const cord = n < DARK || i < SNAP ? rope(line([a, pulley, b]), 1.1) : i === SNAP ? rope(`M${pt(a)}Q${pt(pulley)} ${pt(add(pulley, [2, 8]))}`, 1.1) : ''
  return [cord, ['ink', oval(pulley, 2.5)], ['face', oval(pulley, 1.8)], ['deep', oval(pulley, 0.8)], ...(i === 0 ? damper(on(1.1, -0.9), on(0.7, -0.98), 1.2) : [])]
}
export const NECK_SYSTEMS: System[] = RINGS.map((_, k) => RINGS.length - 1 - k).flatMap((i): System[] => {
  const { on } = RINGS[i]
  const piece = { slot: 'neck', link: i, axis: -30, opens: 10 }
  return [
    ...LINES.filter(({ only }) => !only || only.includes(i)).map(({ from, w, at, art, spark }) => ({ ...piece, from, w, c: on(0.5, at), spark: spark && i % 2 === 0, art: (n: number) => art(on, i, n) })),
    { ...piece, from: 19, w: 1.5, c: MANE_ROOTS[i], art: (n) => tendon(i, n) },
  ]
})

// ——— Cabeça, no sistema dela ———
const SWIVEL: Pt = [299, 105]
/** União rotativa do líquido, em que o crânio gira sobre o pescoço sem torcer as mangueiras. */
const HEAD_COOLANT: System = { slot: 'head', from: 20, c: SWIVEL, w: 6, art: (n) => [
  ['ink', oval(SWIVEL, 8.4)], ['panel', oval(SWIVEL, 7.4)], ['deep', oval(SWIVEL, 6.2)], coolant(oval(SWIVEL, 4.9), 1.1, n), coolant(oval(SWIVEL, 2.7), 0.9, n), ['bone', oval(SWIVEL, 1.1)], bolts([45, 135, 225, 315].map((a) => add(SWIVEL, polar(6.8, a))), 0.5),
] }
/** LIDAR na têmpora: o espelho varre o horizonte pela janela até a bateria cair. */
const EYE: Pt = [276, 77]
const LIDAR: System = { slot: 'head', from: 20, c: EYE, w: 4, art: (n) => [...rotor(EYE, 4.2, n < 19 ? 0.7 : 0)] }
/** Controlador principal, na face: a luz diz o que ele ainda comanda. */
const ECU_C: Pt = [250, 104]
const ECU_A: System = { slot: 'head', from: 20, c: ECU_C, w: 6, art: (n) => [
  ...box(ECU_C, 19, 8, 'panel'), ['deep', [-7, -5, -3].map((dx) => `M${ECU_C[0] + dx} ${ECU_C[1] - 2}h1v4h-1Z`).join('')], label(add(ECU_C, [3.4, 2.6]), 'ECU-A', 1.9), ...(n < 13 ? [led(add(ECU_C, [1.4, -1.4]), add(ECU_C, [4, -1.4]), add(ECU_C, [6.6, -1.4]))] : n < 16 ? [led(add(ECU_C, [1.4, -1.4]))] : []),
] }
// Aparecem com o crânio, quando o elmo cai: a união por trás dele, os outros dois na face.
const bared = (s: System): System => ({ ...s, opens: 11 })
export const HEAD_SYSTEMS = [HEAD_COOLANT].map(bared)
export const FACE_SYSTEMS = [LIDAR, ECU_A].map(bared)
