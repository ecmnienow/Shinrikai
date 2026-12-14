import { TRACE } from './demonicDragonTrace'

// Esqueleto das asas lido no decalque da referência: o braço sobe da raiz (atrás do ombro) até o pulso, de onde saem o
// polegar (a ponta de cima) e os dedos que esticam a membrana até as pontas da borda. Cada ponto do contorno segue os
// ossos mais próximos (pele por pesos), então ao fechar os dedos se juntam pendendo do pulso e a membrana franze entre eles.
type Pt = [number, number]
type Mat = [number, number, number, number, number, number]
// Osso: de onde gira, até onde vai, o pai (-1 = raiz) e o ângulo final, em graus de tela, que o osso aponta com a asa fechada.
type Bone = { from: Pt; to: Pt; parent: number; closed: number }

const LEFT: Bone[] = [
  { from: [245, 196], to: [228, 78], parent: -1, closed: -98 },
  { from: [228, 78], to: [278, 35], parent: 0, closed: -62 },
  { from: [228, 78], to: [150, 152], parent: 0, closed: 112 },
  { from: [150, 152], to: [78, 235], parent: 2, closed: 104 },
  { from: [228, 78], to: [128, 248], parent: 0, closed: 106 },
  { from: [128, 248], to: [70, 420], parent: 4, closed: 100 },
  { from: [228, 78], to: [164, 329], parent: 0, closed: 100 },
  { from: [228, 78], to: [212, 276], parent: 0, closed: 94 },
]
const RIGHT: Bone[] = [
  { from: [396, 196], to: [434, 70], parent: -1, closed: -73 },
  { from: [434, 70], to: [357, 16], parent: 0, closed: -118 },
  { from: [434, 70], to: [528, 126], parent: 0, closed: 68 },
  { from: [528, 126], to: [602, 229], parent: 2, closed: 76 },
  { from: [434, 70], to: [540, 250], parent: 0, closed: 74 },
  { from: [540, 250], to: [612, 412], parent: 4, closed: 80 },
  { from: [434, 70], to: [501, 352], parent: 0, closed: 80 },
  { from: [434, 70], to: [430, 311], parent: 0, closed: 86 },
]

const angle = (b: Bone) => Math.atan2(b.to[1] - b.from[1], b.to[0] - b.from[0])
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const mul = (m: Mat, n: Mat): Mat =>
  [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
const rot = ([x, y]: Pt, a: number): Mat => {
  const c = Math.cos(a), s = Math.sin(a)
  return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]
}
const segDist = ([x, y]: Pt, { from: [ax, ay], to: [bx, by] }: Bone) => {
  const dx = bx - ax, dy = by - ay
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - ax - k * dx, y - ay - k * dy)
}
const parse = (d: string) => d.split('M').filter(Boolean).map((s) => s.replace('Z', '').split('L').map((p) => p.split(' ').map(Number) as Pt))

function rig(bones: Bone[], paths: string[]) {
  // Giro de cada osso relativo ao pai para chegar ao ângulo de asa fechada.
  const total = bones.map((b) => wrap((b.closed * Math.PI) / 180 - angle(b)))
  const turn = total.map((a, i) => (bones[i].parent < 0 ? a : wrap(a - total[bones[i].parent])))
  const skins = paths.map((d) => parse(d).map((loop) => loop.map((p) => {
    const w = bones.map((b) => 1 / (segDist(p, b) + 2) ** 4)
    const sum = w.reduce((a, b) => a + b)
    return { p, w: w.map((v) => v / sum) }
  })))
  const move = (m: Mat, [x, y]: Pt): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
  const f1 = ([x, y]: Pt) => `${x.toFixed(1)} ${y.toFixed(1)}`
  // Osso visível na membrana: um fuso que afina do pulso para a ponta.
  const streak = ([ax, ay]: Pt, [bx, by]: Pt, w0: number, w1: number) => {
    const l = Math.hypot(bx - ax, by - ay) || 1, nx = (ay - by) / l, ny = (bx - ax) / l
    return `M${f1([ax + nx * w0, ay + ny * w0])}L${f1([bx + nx * w1, by + ny * w1])}L${f1([bx - nx * w1, by - ny * w1])}L${f1([ax - nx * w0, ay - ny * w0])}Z`
  }
  return (t: number) => {
    const m: Mat[] = []
    bones.forEach((b, i) => { m[i] = b.parent < 0 ? rot(b.from, turn[i] * t) : mul(m[b.parent], rot(b.from, turn[i] * t)) })
    const shapes = skins.map((loops) => loops.map((loop) => 'M' + loop.map(({ p, w }) => {
      let px = 0, py = 0
      w.forEach((v, i) => {
        const [x, y] = move(m[i], p)
        px += v * x
        py += v * y
      })
      return f1([px, py])
    }).join('L') + 'Z').join(''))
    const ribs = bones.map((b, i) => streak(move(m[i], b.from), move(m[i], b.to), b.parent < 0 || bones[b.parent].parent < 0 ? 2.6 : 1.6, b.parent < 0 ? 2.2 : 0.5)).join('')
    return [...shapes, ribs]
  }
}

/** Contornos [membrana, veias, ossos] de cada asa com a asa fechada na fração t (0 aberta, 1 fechada). */
export const wingPose = { near: rig(LEFT, [TRACE.wingL, TRACE.veinL]), far: rig(RIGHT, [TRACE.wingR, TRACE.veinR]) }
