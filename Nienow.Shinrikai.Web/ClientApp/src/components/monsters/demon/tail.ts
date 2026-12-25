import type { Pt } from '../../battle/art'
import { clamp, cross, lerp, minus, p2, plus, ramp, times, track, unit, type V3 } from '../body/kin'
import { sampled } from './curve'
import { facing, outline, parse, type Outline } from './skin'
import { turnBy, type Frame } from './skeleton'
import { apply, lift, mul, project, rotate, spin } from './space'

/*
 * Cauda: um tubo em volta de uma espinha de quarenta trechos. Cada trecho gira por conta própria, com a onda que lhe chega da
 * raiz. O que está pintado no tubo (escamas, lava, relevo) desliza em volta quando ele rola: girado como uma fita, o desenho
 * afinaria e mostraria o avesso. O desenho traz um flanco só, e o outro é o espelho dele. Os espinhos ficam num plano, o do dorso.
 */
/** Recua atrás das pernas, dá a volta e a ponta vem de novo para a frente. */
const SPINE: V3[] = [[276, 390, -50], [298, 424, -58], [342, 476, -76], [400, 507, -98], [450, 516, -108], [500, 513, -104], [545, 497, -88], [574, 465, -62], [579, 428, -34], [561, 398, -10], [530, 387, 8], [495, 388, 20], [465, 397, 28], [436, 411, 32]]
const N = 40
const BONE = sampled(SPINE, N)
const Z: V3 = [0, 0, 1]
const Y: V3 = [0, 1, 0]
/** Partes do desenho: a última placa da barriga (hem) e as do ventre, entre as pernas, a raiz até depois da curva e a ponta enrolada, que passa na frente. */
type Stretch = 'hem' | 'rump' | 'tailA' | 'tailB'
/** roll é o giro de cada parte e o da ligação entre elas (seam); over, quanto da meia volta cada altura já deu. */
type TailPose = { bone: V3[]; along: V3[]; side: V3[]; front: V3[]; roll: Record<Stretch | 'seam', number[]>; over: number[] }
/** Em cada altura, along segue a espinha, side vai do eixo ao contorno, como nós o vemos, e front vem do eixo para nós. */
function around(bone: V3[], roll: TailPose['roll'], over: number[]): TailPose {
  const along = bone.map((_, k) => unit(minus(bone[Math.min(N, k + 1)], bone[Math.max(0, k - 1)])))
  const side = along.map((a) => unit(cross(Z, a)))
  return { bone, along, side, front: along.map((a, k) => cross(a, side[k])), roll, over }
}
const AT_REST = around(BONE, { hem: BONE.map(() => 0), rump: BONE.map(() => 0), tailA: BONE.map(() => 0), tailB: BONE.map(() => 0), seam: BONE.map(() => 0) }, BONE.map(() => 0))

/** Direção de cada trecho em repouso, em graus e sem saltar de volta: da raiz, que desce, à ponta, que volta por cima. */
const COURSE = BONE.slice(1).reduce<number[]>((all, b, k) => {
  const now = (Math.atan2(b[1] - BONE[k][1], b[0] - BONE[k][0]) * 180) / Math.PI
  const last = all[k - 1] ?? now
  return [...all, last + ((((now - last) % 360) + 540) % 360) - 180]
}, [])

/** Onde começa a volta que a ponta dá: dali em diante ela se enrola e desenrola. */
const CURL = 0.36
const STRAIGHT = COURSE[Math.round(CURL * N)]

/**
 * Trecho da raiz que torce ao encontro da ponta: no meio da volta os dois dorsos se juntam de frente para nós, e dali em diante
 * voltam juntos, a raiz para a pose do desenho.
 */
const TWIST = [0.42, 0.66]

/**
 * Giro de cada altura u da cauda, em graus: swing para os lados, em volta do eixo vertical; turn no plano da tela; reach para
 * nós ou para longe; roll em volta dela mesma. De 0 a 1, open desenrola a ponta, over a rola meia volta, com o dorso passando à
 * nossa frente, e lie a estende inteira na direção course.
 */
export type Whip = { swing: number; turn: number; reach: number; roll: number; open: number; over: number; lie: number; course: number }
/** O ponto da espinha, entre as alturas from e to, mais perto de (x, y) na tela, e a distância até ele, com sinal. */
function nearest(x: number, y: number, from: number, to: number): [u: number, v: number] {
  let [best, u, v] = [Infinity, 0, 0]
  for (let k = Math.floor(from * N); k < to * N; k++) {
    const [a, b] = [BONE[k], BONE[k + 1]]
    const p = lift(x, y, a[2])
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const s = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))
    const [ox, oy] = [p[0] - a[0] - dx * s, p[1] - a[1] - dy * s]
    const away = Math.hypot(ox, oy)
    if (away < best) [best, u, v] = [away, k + s, ox * AT_REST.side[k][0] + oy * AT_REST.side[k][1]]
  }
  return [u, v]
}
/** Trecho da espinha em que cada parte do desenho se prende: a ponta enrolada passa perto da raiz e roubaria pontos dela. */
export const SPAN: Record<Stretch, [number, number]> = { hem: [0, 0.68], rump: [0, 0.68], tailA: [0, 0.68], tailB: [0.42, 1] }
/** Onde a ponta passa a tapar a raiz. */
const SEAM = 0.65
/**
 * O corpo da cauda em cada altura, sem os espinhos: a distância da espinha à beirada de dentro da volta e à de fora, medidas no
 * contorno. A espinha não corre pelo meio dele, e é em volta do meio que ele rola.
 */
const BODY = track([[0, -52, 36], [0.2, -60, 40], [0.3, -60, 34], [0.4, -55, 29], [0.5, -42, 30], [0.56, -34, 30], [0.62, -29, 24], [0.67, -29, 15], [0.72, -31, 9.5], [0.8, -30, 9], [0.86, -24, 8], [0.91, -14.5, 6.5], [0.96, -6, 3], [1, -1, 1]])
const [MIDDLE, RADIUS] = [1, -1].map((side) => BONE.map((_, k) => {
  const [inner, outer] = BODY(k / N)
  return (outer + side * inner) / 2
}))
const mixed = (list: number[], u: number) => {
  const k = Math.min(N - 1, Math.floor(u))
  return lerp(list[k], list[k + 1], u - k)
}
/** De uma distância v à espinha, o ângulo em volta do tubo e quanto ela passa dele (os espinhos). */
const wrapped = (u: number, v: number): [angle: number, spike: number] => {
  const [off, r] = [v - mixed(MIDDLE, u), mixed(RADIUS, u)]
  return [Math.asin(clamp(off / r, -1, 1)), Math.max(0, Math.abs(off) - r)]
}

/**
 * at guarda, de cada ponto, a altura na espinha, o ângulo em volta do tubo, quanto passa dele e a sobra ao longo, que o põe
 * exatamente no desenho em repouso. No contorno (solid) o ângulo dá lugar à distância à espinha. O que é pintado vem duas vezes,
 * uma por flanco: os loops do desenho e depois, na mesma ordem, os do espelho; shown diz quais estão virados para nós.
 */
export type TailSkin = Outline & { part: keyof TailPose['roll']; at: Float64Array; solid: boolean; loops: number; shown: Uint8Array }
const STRIDE = 4
/** Meio achatado: o tubo é mais largo do que fundo. */
const FLAT = 0.7
const EDGE = Math.PI / 2
/**
 * Distância à espinha e profundidade de um ponto pintado, com o tubo rolado, e se ele está à vista. O do lado de lá se espreme na
 * beirada por onde saiu, a não ser o espinho, que passa dela. far diz que o ponto é do espelho, e a que meia volta ele está.
 */
function wound(u: number, angle: number, spike: number, rolled: number, far = 0): [across: number, depth: number, seen: boolean] {
  // Rolado, o que é pintado fica um pouco para dentro: rente à beirada, sobraria como um fio solto.
  const [middle, r] = [mixed(MIDDLE, u), mixed(RADIUS, u) * (1 - 0.06 * ramp(Math.abs(rolled), 0, 0.6))]
  const now = far ? rolled + far - angle : angle + rolled
  const off = (r + spike) * Math.sin(now)
  if (Math.abs(now) <= EDGE + 1e-6) return [middle + off, FLAT * (r + spike) * Math.cos(now), true]
  const side = Math.sign(now)
  return side * off > r ? [middle + off, 0, true] : [middle + side * r * (1 - 0.1 * ramp(Math.abs(now) - EDGE, 0, 0.3)), 0, false]
}
const put = ({ bone, along, side, front }: TailPose, u: number, across: number, depth: number, ahead: number): V3 => {
  const k = Math.min(N - 1, Math.floor(u))
  const w = u - k
  return [0, 1, 2].map((c) => lerp(bone[k][c], bone[k + 1][c], w) + lerp(side[k][c], side[k + 1][c], w) * across + lerp(front[k][c], front[k + 1][c], w) * depth + lerp(along[k][c], along[k + 1][c], w) * ahead) as V3
}
/** Prende o desenho d à cauda, em um ou nos dois flancos; spotted diz, de cada ponto dele, o que at guarda. */
function wrap(d: string, part: TailSkin['part'], solid: boolean, flanks: 1 | 2, spotted: (at: Pt) => number[]): TailSkin {
  const { xy, on, ends } = parse(d)
  const twice = <T>(list: T[]) => Array.from({ length: flanks }, () => list).flat()
  return {
    part,
    p: new Float64Array(xy.length * flanks * 3),
    on: Uint8Array.from(twice([...on])),
    ends: Array.from({ length: flanks }, (_, f) => ends.map((e) => e + f * xy.length)).flat(),
    at: Float64Array.from(twice(xy.map(spotted)).flat()),
    solid,
    loops: ends.length,
    shown: new Uint8Array(ends.length * flanks).fill(1),
  }
}
export const tailed = (d: string, part: Stretch, solid: boolean) =>
  wrap(d, part, solid, solid ? 1 : 2, ([x, y]) => {
    const [u, near] = nearest(x, y, ...SPAN[part])
    const k = Math.min(N - 1, Math.floor(u))
    const axis = (v: V3[], c: number) => lerp(v[k][c], v[k + 1][c], u - k)
    const [ax, ay, sx, sy] = [axis(AT_REST.along, 0), axis(AT_REST.along, 1), axis(AT_REST.side, 0), axis(AT_REST.side, 1)]
    const area = ax * sy - ay * sx
    // O volume desloca o ponto na tela. Corrigir isso também muda a profundidade dele: daí as voltas, em meios passos porque na
    // beirada ela muda depressa.
    let [v, ahead] = [near, 0]
    for (let n = 0; n < 60; n++) {
      const [across, depth] = solid ? [v, 0] : wound(u, ...wrapped(u, v), 0)
      const got = put(AT_REST, u, across, depth, ahead)
      const want = lift(x, y, got[2])
      const [dx, dy] = [want[0] - got[0], want[1] - got[1]]
      ahead += (0.5 * (dx * sy - dy * sx)) / area
      v += (0.5 * (ax * dy - ay * dx)) / area
    }
    return solid ? [u, v, 0, ahead] : [u, ...wrapped(u, v), ahead]
  })
/** Comprimento da espinha, para o que é desenhado direto na cauda. */
const LONG = BONE.slice(1).reduce((sum, b, k) => sum + Math.hypot(...minus(b, BONE[k])), 0)
/**
 * Desenho feito direto na superfície da cauda: x corre ao longo dela, a partir da emenda, e y é a distância à espinha. O do dorso
 * da ponta (tailB) é metade: o espelho completa.
 */
export const laid = (d: string, part: TailSkin['part']) => wrap(d, part, false, part === 'seam' ? 1 : 2, ([x, y]) => {
  const u = (SEAM + x / LONG) * N
  return [u, ...wrapped(u, y), 0]
})
/** Quanto as placas do ventre rolam para baixo com ele de lado. */
const UNDER = (32 * Math.PI) / 180
export function poseTail(f: Frame, whip: (u: number) => Whip): TailPose {
  // Ela só acompanha uma parte do giro do corpo: é o contrapeso, e por inteiro sumiria atrás das pernas.
  const root = mul(turnBy(-0.75 * f.yaw), f.pelvis)
  const bone: V3[] = [apply(f.pelvis, BONE[0])]
  const roll: TailPose['roll'] = { hem: [], rump: [], tailA: [], tailB: [], seam: [] }
  const overs: number[] = []
  const lies: number[] = []
  for (let k = 0; k <= N; k++) {
    const { swing, turn, reach, roll: rolled, open, over, lie, course } = whip(k / N)
    const now = COURSE[Math.min(N - 1, k)]
    const uncurl = k / N > CURL ? open * (STRAIGHT - now) : 0
    const m = mul(root, mul(spin(Y, swing), mul(spin(Z, turn + uncurl + lie * (course - now)), spin(AT_REST.side[k], -reach))))
    if (k > 0) bone.push(plus(bone[k - 1], rotate(m, minus(BONE[k], BONE[k - 1]))))
    roll.tailA.push(((rolled + 180 * (1 - over) * ramp(over, 0, 0.6) * ramp(k / N, TWIST[0], TWIST[1])) * Math.PI) / 180)
    // De lado a coxa avança sobre a cauda, e o ventre é o que se vê na beirada de baixo.
    const under = lerp(roll.tailA[k], UNDER, ramp(f.side, 0.15, 0.7))
    roll.hem.push(under)
    roll.rump.push(under)
    roll.tailB.push(((rolled - 180 * over) * Math.PI) / 180)
    // Ela sai do flanco da raiz e chega ao da ponta que está à vista, o do espelho.
    roll.seam.push(lerp(roll.tailA[k], roll.tailB[k] + Math.PI, ramp(k / N, SEAM - 0.07, SEAM + 0.05)))
    overs.push(over)
    lies.push(lie)
  }
  const pose = around(bone, roll, overs)
  // Estendida no chão, a raiz se afina para dentro do corpo; erguida, a largura dela já fica escondida atrás das pernas.
  pose.side.forEach((s, k) => (pose.side[k] = times(s, 1 - 0.6 * lies[k] * (1 - ramp(k / N, 0, 0.24)))))
  return pose
}
export const STILL_TAIL: Whip = { swing: 0, turn: 0, reach: 0, roll: 0, open: 0, over: 0, lie: 0, course: 0 }
export function sweep(s: TailSkin, pose: TailPose) {
  const { part, p, at, solid, ends, loops, shown } = s
  for (let l = 0, i = 0; l < ends.length; l++) {
    let any = solid
    // O espelho aparece pela beirada de fora ou pela de dentro, conforme o lado para que a cauda rola no meio do traço.
    const half = (i + ends[l]) >> 1
    const far = l < loops ? 0 : mixed(pose.roll[part], at[half * STRIDE]) < 0 ? Math.PI : -Math.PI
    for (; i < ends[l]; i++) {
      const [u, angle, spike, ahead] = [at[i * STRIDE], at[i * STRIDE + 1], at[i * STRIDE + 2], at[i * STRIDE + 3]]
      const rolled = mixed(pose.roll[part], u)
      const middle = mixed(MIDDLE, u)
      const inner = middle - mixed(RADIUS, u)
      // As farpas de dentro da volta se recolhem: na ponta aberta, seriam espinhos virados para baixo.
      const out = part === 'tailB' && angle < inner ? lerp(angle, inner, mixed(pose.over, u)) : angle
      // O contorno é um plano, o dos espinhos: visto de quina ele some, e fica o tubo (tubeOf).
      const [across, depth, seen] = solid ? [middle + (out - middle) * Math.cos(rolled), 0, true] : wound(u, angle, spike, rolled, far)
      p.set(put(pose, u, across, depth, ahead), i * 3)
      any ||= seen
    }
    shown[l] = +any
  }
  return s
}
/** Quanto a beirada da última placa da barriga saiu do lugar que teria se fosse da cauda: o meio dela lá, o quanto andou e o quanto girou. */
type Pull = { at: Pt; by: Pt; turn: number }
export function pullOf(from: Float64Array, to: Float64Array, edge: number[]): Pull {
  const [a, b] = [from, to].map((p) => edge.map((i) => project([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]])))
  const [at, now] = [a, b].map((list) => [0, 1].map((c) => list.reduce((sum, spot) => sum + spot[c], 0) / edge.length) as Pt)
  let [along, across] = [0, 0]
  a.forEach(([x, y], i) => {
    const [ax, ay, bx, by] = [x - at[0], y - at[1], b[i][0] - now[0], b[i][1] - now[1]]
    along += ax * bx + ay * by
    across += ax * by - ay * bx
  })
  return { at, by: [now[0] - at[0], now[1] - at[1]], turn: Math.atan2(across, along) }
}
/** Até que altura a fileira do ventre vai toda com a barriga, e onde ela já é só da cauda: entre as duas, cada placa cede um pouco. */
const [HELD, FREE] = [1.5, 11]
/** Leva a raiz da cauda com a barriga: presa só à própria espinha, a primeira placa dela se desencaixaria da última de cima. */
export function pulled(s: TailSkin, { at, by, turn }: Pull) {
  const [c, n] = [Math.cos(turn) - 1, Math.sin(turn)]
  for (let i = 0; i < s.p.length; i += 3) {
    const k = ramp(s.at[(i / 3) * STRIDE], FREE, HELD)
    if (!k) continue
    const z = s.p[i + 2]
    const [x, y] = project([s.p[i], s.p[i + 1], z])
    const [dx, dy] = [x - at[0], y - at[1]]
    s.p.set(lift(x + k * (by[0] + dx * c - dy * n), y + k * (by[1] + dx * n + dy * c), z), i)
  }
  return s
}
/** Quanto da meia volta já deu o lugar da cauda em que s está. */
export const turned = (s: TailSkin, pose: TailPose) => mixed(pose.over, s.at[0])
/** Os loops from a to do desenho, no flanco que está à vista (ou nos dois, com o dorso ou o ventre virado para nós). */
export function flanksOf(s: TailSkin, draw: typeof outline, from = 0, to = s.loops) {
  let d = ''
  for (let f = 0; f < s.shown.length; f += s.loops) for (let l = from; l < to; l++) if (s.shown[f + l]) d += draw(s, f + l, f + l + 1)
  return d
}
/** Para onde olha o loop l, no flanco à vista: o espelho corre ao contrário. */
export const flankFacing = (s: TailSkin, l: number): V3 => (s.shown[l] ? facing(s, l) : times(facing(s, l + s.loops), -1))
/**
 * O corpo liso, por baixo do contorno: é o que se vê onde os espinhos estão de quina, logo antes e depois, e na emenda da cauda
 * aberta. No resto ele se recolhe, para não tapar os vãos entre os espinhos.
 */
export function tubeOf(pose: TailPose) {
  const edgeOn = pose.roll.tailA.map((a, k) => (k / N < SEAM ? a : pose.roll.tailB[k])).map((a) => ramp(Math.abs(Math.sin(a)), 0.1, 0.6))
  const at = (k: number, side: number) => {
    const full = Math.max(...edgeOn.slice(k - 2, k + 3), Math.abs(k / N - SEAM) < 0.09 ? pose.over[k] : 0)
    return p2(project(put(pose, k, MIDDLE[k] + side * full * RADIUS[k], 0, 0)))
  }
  const heights = Array.from({ length: N - 7 }, (_, k) => k + 8)
  return `M${[...heights.map((k) => at(k, 1)), ...heights.reverse().map((k) => at(k, -1))].join('L')}Z`
}
/** Espinhos que o desenho não tem, no trecho que torce: altura e tamanho. Crescem enquanto a ponta rola, para a crista não falhar. */
const CREST = [[0.545, 6], [0.585, 9], [0.632, 8], [0.668, 12]]
/** Contorno deles, ou a placa que têm no meio (inset maior que 0). */
export function crestOf(pose: TailPose, inset = 0) {
  const grown = pose.over[Math.round(SEAM * N)]
  if (grown < 0.3) return ''
  return CREST.map(([u, size]) => {
    const at = (du: number, out: number) => {
      const h = (u + du) * N
      return p2(project(put(pose, h, mixed(MIDDLE, h) - (mixed(RADIUS, h) + out * size * ramp(grown, 0.3, 1)) * Math.cos(mixed(pose.roll.seam, h)), 0, 0)))
    }
    return `M${at(-0.022 + inset, -0.5)}Q${at(0.02, 0.2 - inset * 8)} ${at(0.068 - inset, 1 - inset * 14)}Q${at(0.042, 0)} ${at(0.034 - inset, -0.5)}Z`
  }).join('')
}
