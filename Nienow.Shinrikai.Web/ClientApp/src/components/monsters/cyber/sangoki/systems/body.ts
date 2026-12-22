import { add, angleOf, polar, samples, type Pt } from '../../../../battle/art'
import type { LimbSlot } from '../../../parts/Mech'
import { lerp, oval } from '../../../parts/Skeleton'
import { line } from '../armor/kit'
import { restOf } from '../armor/limbs'
import { arched, type Vertebra } from '../armor/tail'
import { along } from '../bones/bone'
import { bolts, box, clamp, cog, coolant, fibres, gauge, power, ribbed, rope, rubber, steel, turningCog, type Art, type System } from './parts'

// ——— Patas ———
/**
 * Em cada pata, por osso: na raiz, o atuador rotativo por onde o óleo entra; ao longo dela, a pressão e o retorno, que passam de
 * junta em junta pelo eixo, a linha de força e os dados do sensor de ângulo; no fim, o tendão do pé.
 */
export const limbSystems = (part0: LimbSlot): System[] => {
  const hind = part0.endsWith('ind')
  const r = restOf(part0)
  const k = hind ? 1.2 : 0.95
  const curve = (i: number, side: number, bow: number) => {
    const f = along(r[i], r[i + 1])
    return line(samples(6).map((u) => f(0.06 + 0.9 * u, side + bow * Math.sin(Math.PI * u))))
  }
  const deg = [0, 1, 2].map((i) => angleOf(r[i], r[i + 1]))
  const mid = (i: number, u: number, s: number) => along(r[i], r[i + 1])(u, s)
  const arts: ((n: number) => Art[])[] = [
    () => [
      ['ink', cog(r[0], 11.4 * k, 18)], ['gun', cog(r[0], 10.4 * k, 18)], ['mid', oval(r[0], 8.6 * k)], bolts([0, 60, 120, 180, 240, 300].map((a) => add(r[0], polar(7.8 * k, a))), 0.6),
      steel(curve(0, 6 * k, 1.2), 1.4), rubber(curve(0, -6 * k, -1.4), 1.4), fibres([curve(0, -7.8 * k, -1.4)]), power(curve(0, 8 * k, 1), 1.1), ...clamp(mid(0, 0.36, 0), deg[0], 9 * k), ...clamp(mid(0, 0.72, 0), deg[0], 8.4 * k),
    ],
    () => [steel(curve(1, 0.9, 0), 1.3), rubber(curve(1, -1, 0), 1.2), fibres([curve(1, 6.4 * k, 1)]), ...clamp(mid(1, 0.42, 0), deg[1], 5.6 * k), ...clamp(mid(1, 0.72, 0), deg[1], 4.8 * k)],
    () => [rope(curve(2, -3.4 * k, -0.6), 0.9), rope(curve(2, 3.4 * k, 0.6), 0.9), ...clamp(mid(2, 0.5, 0), deg[2], 4 * k)],
  ]
  return arts.map((art, i) => ({ slot: `${part0}${i}`, from: [19, 18, 20][i], c: lerp(r[i], r[i + 1], 0.5), w: 3, axis: deg[i], opens: 3, art }))
}

// ——— Cauda, no sistema de cada vértebra ———
/**
 * A cauda enverga por um par de cabos, um no dorso e um no ventre, que saem do cabrestante na raiz e passam pelos olhais de cada
 * junta. Entre o osso e o arco de baixo vai, uma sim, outra não, a célula ou a bomba que alimenta o gomo.
 */
export const tailSystems = (v: Vertebra, n: number): Art[] => {
  const on = arched(v)
  const last = v.k === 9
  if (last) return [rope(line([[0, -v.h0 * 0.42], [v.len * 0.5, -v.h0 * 0.2]]), 1), rope(line([[0, v.h0 * 0.42], [v.len * 0.5, v.h0 * 0.2]]), 1)]
  const tendon = (side: number) => line([[0, side * v.h0 * 0.46], on(1.02, side * 0.46)])
  const eyelet = (side: number): Art[] => {
    const p: Pt = [0, side * v.h0 * 0.46]
    return [['ink', oval(p, 2.2)], ['face', oval(p, 1.6)], ['deep', oval(p, 0.7)]]
  }
  const pod = on(0.52, 0.5)
  const module: Art[] = v.k % 2
    ? [ribbed(line([on(0.2, 0.3), on(0.34, 0.56), on(0.66, 0.6), on(0.86, 0.3)]), 2.2)]
    : [...box(pod, Math.min(15, v.len * 0.42), 6.4), ...gauge(pod[0] - 3.6, pod[1] - 1.7, 7.2, 3.4, n < 15 ? 1 : 0.4)]
  return [
    ...module, power(line([on(0, 0.36), on(1.02, 0.36)]), 1.1), coolant(line([on(0, -0.36), on(1.02, -0.36)]), 1.2, n), rope(tendon(-1), 1.1), rope(tendon(1), 1.1), ...eyelet(-1), ...eyelet(1),
    ...(v.k === 0 ? [turningCog([v.len * 0.46, 0], v.h0 * 0.36, 0, 14), ['ink', oval([v.len * 0.46, 0], v.h0 * 0.2)], ['azure', oval([v.len * 0.46, 0], v.h0 * 0.14)]] as Art[] : []),
  ]
}
