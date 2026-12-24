import { noise, type Pt } from '../../battle/art'
import { drawArm, type ArmBones } from '../nure/arm'
import type { HandPose } from '../nure/hand'
import { fix, lerp, minus, mix3, p2, plus, smooth, times, unit, type Pen, type V3 } from '../nure/kin'

/*
 * O que resta de carne no braço, do ombro até o corte (cut: 0 no ombro, 1 no cotovelo, 2 no pulso): é o braço da Nure-onna,
 * recortado (clip) onde a pele acabou. Dali saem abas de pele seca que o peso puxa para baixo, as fibras do músculo que se
 * afinam até o osso e os tendões finos que ainda o ligam à junta seguinte.
 */
const LIGHT: Pt = [0.6, -0.8]
const GIRTH = [6.6, 5.9, 5.2, 4.7, 4.9, 4.4, 3.4, 2.8]
const girth = (a: number) => {
  const f = Math.min(1.99, a) * 3.5
  const i = Math.floor(f)
  return lerp(GIRTH[i], GIRTH[Math.min(7, i + 1)], f - i)
}
const PARTS = ['clip', 'flaps', 'curls', 'under', 'fibres', 'dry']

/** Um trecho de carne sobre o osso a → b, até a fração cut dele; base é onde ele começa no braço. */
function piece(ink: Pen, key: string, bones: ArmBones, a: V3, b: V3, cut: number, base: number, seed: number) {
  if (cut <= 0) {
    PARTS.forEach((part) => ink.d(`${key}.${part}`, ''))
    return
  }
  drawArm({ ...ink, d: (name, d) => { if (!/beads|glints/.test(name)) ink.d(name, d) } }, key, bones, { light: LIGHT, wrist: 1, scales: 0, fin: 0 })
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const long = Math.hypot(dx, dy) || 1
  const [ux, uy] = [dx / long, dy / long]
  /** across em raios do braço (1 e -1 são as bordas) e along em unidades, para além do corte. */
  const at = (across: number, along: number, t = cut): Pt => {
    const r = girth(base + t) * across
    return [a[0] + dx * t - uy * r + ux * along, a[1] + dy * t + ux * r + uy * along]
  }
  const whole = cut >= 1
  const wave = (u: number) => 1.5 * Math.sin(u * 2.3 + seed) + 1.1 * Math.sin(u * 5.1 + seed * 2)
  const edge = [-2.4, -1.2, -0.7, -0.2, 0.3, 0.75, 1.2, 2.4].map((u) => at(u, whole ? 6 : wave(u)))
  // O antebraço começa no cotovelo, senão a pele dele vazaria por cima da manga do braço.
  const root = base === 0 ? -16 : -1
  ink.d(`${key}.clip`, `M${p2(at(-2.4, root, 0))}L${p2(edge[0])}${smooth(edge)}L${p2(at(2.4, root, 0))}Z`)
  // Abas: uma língua de pele que acompanha o osso, amolece e cai, de ponta gasta, com a beirada enrolada do avesso.
  const flap = ([u, width, reach, curl]: number[], i: number) => {
    const long = reach * (0.8 + 0.5 * noise(seed + i))
    const [p, q] = [u - width, u + width].map((v) => at(v, wave(v) - 1.6))
    const spine = [0.34, 0.7, 1].map((k): Pt => {
      const [x, y] = at(u, wave(u) + long * 0.7 * k * (1 - 0.35 * k))
      return [x + curl * k * k, y + long * 0.62 * k * k]
    })
    const half = (way: number) => spine.map(([x, y], k): Pt => {
      const w = girth(base + cut) * width * [0.82, 0.56, 0.24][k] * way
      return [x - uy * w * 0.6 + (Math.abs(uy) < 0.5 ? 0 : w * 0.3), y + ux * w * 0.8]
    })
    const [l, r] = [half(-1), half(1)]
    return {
      skin: `M${p2(p)}${smooth([p, ...l])}Q${fix(spine[2][0] + curl * 0.3)} ${fix(spine[2][1] + 0.7)} ${p2(r[2])}${smooth([r[2], r[1], r[0], q])}Z`,
      curl: `M${p2(r[0])}${smooth([r[0], r[1], r[2]])}Q${p2(spine[1])} ${p2(r[0])}Z`,
    }
  }
  const FLAPS = [[-0.78, 0.22, 4.6, -0.9], [-0.3, 0.3, 7.4, 0.8], [0.12, 0.2, 3.6, 0.4], [0.46, 0.26, 5.6, -0.7], [0.84, 0.2, 8.6, 0.9]]
  const flaps = whole ? [] : FLAPS.map(flap)
  ink.d(`${key}.under`, flaps.filter((_, k) => k % 2 === 1).map(({ skin }) => skin).join(''))
  ink.d(`${key}.flaps`, flaps.filter((_, k) => k % 2 === 0).map(({ skin }) => skin).join(''))
  ink.d(`${key}.curls`, flaps.filter((_, k) => k % 2 === 0).map(({ curl }) => curl).join(''))
  // A pele junto da borda, já seca e enrugada.
  ink.d(`${key}.dry`, whole ? '' : [-2.2, -4.6].map((back, i) => {
    const line = [-0.9, -0.4, 0.1, 0.55, 0.92].map((u) => at(u, wave(u + i * 0.4) * 0.7 + back))
    return `M${p2(line[0])}${smooth(line)}`
  }).join(''))
  ink.d(`${key}.fibres`, whole ? '' : [-0.75, -0.52, -0.3, -0.12, 0.08, 0.27, 0.45, 0.62, 0.8].map((u, i) => {
    const reach = 3.6 + 7 * noise(seed + i + 40)
    const [p, m, q] = [at(u, wave(u) - 2), at(u * 0.72, reach * 0.45), at(u * 0.34, reach)]
    return `M${p2(p)}Q${fix(m[0])} ${fix(m[1] + 0.5)} ${p2(q)}`
  }).join(''))
}

/** seen diz se o alto do braço aparece, pelo ombro nu ou por um buraco da manga. */
export function drawFlesh(ink: Pen, key: string, bones: ArmBones, hand: HandPose, cut: number, seen: boolean) {
  const { shoulder, elbow, wrist } = bones
  // O alto é desenhado de braço reto: o antebraço, dobrado sobre ele, não entra no recorte.
  if (seen) piece(ink, `${key}.up`, { ...bones, wrist: plus(elbow, times(unit(minus(elbow, shoulder)), 38.5)) }, shoulder, elbow, Math.min(1, cut), 0, 1.1)
  piece(ink, `${key}.low`, bones, elbow, wrist, cut - 1, 1, 4.3)
  const [start, end] = cut < 1 ? [mix3(shoulder, elbow, cut), elbow] : [mix3(elbow, wrist, cut - 1), wrist]
  const bare = cut < 1 ? 1 - cut : 2 - cut
  ink.d(`${key}.cords`, bare < 0.1 ? '' : [-1.6, 0.3, 1.9].map((y, i) => {
    const [a, b] = [plus(start, times(hand.axes[1], y * 1.2)), plus(end, times(hand.axes[1], y * 0.8))]
    const [mx, my] = mix3(a, b, 0.45)
    return `M${p2(a)}Q${fix(mx)} ${fix(my + (0.8 + 2 * noise(i + 5)) * bare)} ${p2(b)}`
  }).join(''))
}
