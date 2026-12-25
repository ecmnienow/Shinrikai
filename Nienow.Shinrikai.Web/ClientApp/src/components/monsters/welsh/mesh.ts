import type { Limb } from '../parts/gait'
import type { Box } from '../parts/sheet'
import { add, apply, clamp, lerp, mul, smooth, TAU, type Frame, type V3 } from '../parts/space'
import { LEGS, WINGS, type Point, type Wing } from './bones'
import type { Layer } from './layers'
import type { Drawn } from './load'
import { AXIS, LINKS, type LegFrames, type Pose } from './rig'

/*
 * A malha de cada camada: uma grade sobre a figura, com o peso de cada osso em cada ponto. A figura não muda; a cada quadro só os
 * pontos se movem.
 */
type Share = [bone: string, weight: number]
/** Quantos ossos, no máximo, mandam num ponto: numa pata, do quadril aos dedos. */
const MOST = 5
const { hypot, atan2, PI } = Math

const distance = (line: Point[], x: number, y: number) => {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [dx, dy] = [line[i][0] - ax, line[i][1] - ay]
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
    best = Math.min(best, hypot(x - ax - dx * t, y - ay - dy * t))
  }
  return best
}
/** Os dois elos do eixo em volta da posição u. */
const link = (u: number): Share[] => {
  const f = clamp(u) * (LINKS - 1)
  const i = Math.min(LINKS - 2, Math.floor(f))
  return [[`spine.${i}`, 1 - f + i], [`spine.${i + 1}`, f - i]]
}
const nearest = (x: number, y: number) => {
  const far = AXIS.map(([a, b]) => (x - a) ** 2 + (y - b) ** 2)
  return far.indexOf(Math.min(...far)) / (LINKS - 1)
}
/** Descarta os pesos ínfimos e só então normaliza: somando menos que 1, o ponto seria puxado para a origem. */
function blend(...shares: Share[]) {
  const total = shares.reduce((sum, [, w]) => sum + w, 0)
  const kept = shares.filter(([, w]) => w > 0.004 * total)
  const sum = kept.reduce((s, [, w]) => s + w, 0)
  return kept.map(([bone, w]): Share => [bone, w / sum])
}
/**
 * Quanto o ponto segue o osso que vai a b, e não o que vem de a, numa junta: reparte a pele pelo ângulo em volta dela, e não por
 * uma linha, para nada se dobrar sobre si. full: onde b já manda sozinho; no pé é cedo, senão o esporão obedeceria à canela.
 */
function hinge([jx, jy]: readonly number[], [ax, ay]: readonly number[], [bx, by]: readonly number[], full = 0.9) {
  const round = (g: number) => ((g % TAU) + TAU) % TAU
  const from = atan2(ay - jy, ax - jx)
  const wide = round(atan2(by - jy, bx - jx) - from)
  return (x: number, y: number) => {
    const g = round(atan2(y - jy, x - jx) - from)
    return smooth(0.1, full, g <= wide ? g / wide : (TAU - g) / (TAU - wide))
  }
}

type Weigh = (x: number, y: number) => Share[]
const HEAD: Partial<Record<Layer, Weigh>> = {
  // A dobra da nuca vai do pescoço ao crânio aos poucos; a lâmina de cima é uma peça dura, presa no meio do caminho entre os dois.
  nape: (x, y) => {
    const blade = smooth(8, -8, y - lerp(284, 306, clamp((x - 1360) / 180))) * smooth(1590, 1540, x)
    const k = lerp(smooth(1490, 1600, x), 0.55, blade)
    const [fold, root] = [link(nearest(x + 14, y + 22)), link(nearest(1560, 316))]
    return blend(['skull', k], ...fold.map(([bone, w]): Share => [bone, w * (1 - k) * (1 - blade)]), ...root.map(([bone, w]): Share => [bone, w * (1 - k) * blade]))
  },
  skull: () => [['skull', 1]],
  hinge: () => [['hinge', 1]],
  mouth: (_, y) => blend(['skull', 1 - smooth(312, 350, y)], ['jaw', smooth(312, 350, y)]),
  jaw: (x) => blend(['jaw', 1 - 0.55 * smooth(1662, 1632, x)], ['hinge', 0.55 * smooth(1662, 1632, x)]),
}
/** Cada pata é uma pele só, do joelho ou cotovelo até as garras: sem emenda, a junta dobra em vez de mostrar a ponta de um tubo. */
function legWeights(limb: Limb): Weigh {
  const { root, mid, end, ankle, ball } = LEGS[limb]
  const upper = ankle ? hinge(end, mid, ankle) : hinge(mid, root, end)
  const lower = ankle ? hinge(ankle, end, ball, 0.62) : hinge(end, mid, ball, 0.58)
  const [one, two] = ankle ? ['lower', 'shank'] : ['upper', 'lower']
  const claws = (x: number, y: number) => {
    const g = (atan2(y - ball[1], x - ball[0]) * 180) / PI
    const angle = g < -90 ? g + 360 : g
    return smooth(-62, -8, angle) * (1 - smooth(160, 216, angle))
  }
  return (x, y) => {
    const k = upper(x, y)
    const p = k * lower(x, y)
    const d = Math.min(p, claws(x, y))
    const loose = ankle ? 1 : drop(limb, x, y, 0, 0.75)
    return blend([`${limb}.hip`, (1 - k) * (1 - loose)], [`${limb}.${one}`, (1 - k) * loose], [`${limb}.${two}`, k - p], [`${limb}.foot`, p - d], [`${limb}.toes`, d])
  }
}
/** O alto da coxa e do braço fica no tronco e só o de baixo vai com o osso: girando inteira, a coxa lia como um presunto pendurado. */
function drop(limb: Limb, x: number, y: number, from: number, to: number) {
  const { root, mid } = LEGS[limb]
  const [dx, dy] = [mid[0] - root[0], mid[1] - root[1]]
  return smooth(from, to, ((x - root[0]) * dx + (y - root[1]) * dy) / (dx * dx + dy * dy))
}
const thighWeights = (limb: Limb): Weigh => (x, y) => blend([`${limb}.hip`, 1 - drop(limb, x, y, -0.6, 1)], [`${limb}.upper`, drop(limb, x, y, -0.6, 1)])
/** Na asa o peso cai com a distância a cada osso: em cima do osso ele manda sozinho, no meio do pano os dois vizinhos dividem. */
function wingWeights(name: Wing): Weigh {
  const { base, arm, fore, fingers } = WINGS[name]
  const bones: [string, Point[]][] = [['base', base], ['arm', arm], ['fore', fore], ...fingers.map((line, i): [string, Point[]] => [`fingers.${i}`, line])]
  return (x, y) => {
    const near = bones.map(([bone, line]): Share => [`${name}.${bone}`, distance(line, x, y)]).sort((a, b) => a[1] - b[1]).slice(0, 4)
    return blend(...near.map(([bone, far]): Share => [bone, 1 / (far + 5) ** 3]))
  }
}
const WEIGHTS: Partial<Record<Layer, Weigh>> = {
  ...HEAD,
  legN: legWeights('hindN'), legF: legWeights('hindF'), armN: legWeights('foreN'), armF: legWeights('foreF'),
  thighN: thighWeights('hindN'), thighF: thighWeights('hindF'), shoulderN: () => [['foreN.shoulder', 1]],
  wingN: wingWeights('wingN'), wingM: wingWeights('wingM'), wingF: wingWeights('wingF'),
}

export interface Mesh {
  box: Box
  bones: string[]
  /** Por ponto: x, y, z em repouso; quanto é pano solto entre os ossos; distância ao punho, para a onda correr até a franja. */
  points: Float32Array
  /** Por ponto, MOST ossos e os pesos deles. */
  links: Uint16Array
  shares: Float32Array
  triangles: Uint16Array
  /** Lado da asa; 0 no resto do corpo. */
  side: number
  count: number
}
const STRIDE = 5

/** Cobre as células em que a figura tem tinta, e mais uma volta, para a sombra. ink: tinta no ponto, de 0 a 1. */
export function buildMesh({ name, box, cell, step, cols, relief }: Drawn, ink: (x: number, y: number) => number): Mesh {
  const [left, top, width, height] = box
  const [nx, ny] = [Math.ceil(width / cell), Math.ceil(height / cell)]
  const inked = (i: number, j: number) => {
    for (let b = 0; b <= cell; b += 2) for (let a = 0; a <= cell; a += 2) if (ink(left + i * cell + a, top + j * cell + b) > 0.02) return true
    return false
  }
  const full = Array.from({ length: nx * ny }, (_, k) => inked(k % nx, Math.floor(k / nx)))
  const near = (i: number, j: number) => [-1, 0, 1].some((b) => [-1, 0, 1].some((a) => i + a >= 0 && j + b >= 0 && i + a < nx && j + b < ny && full[(j + b) * nx + i + a]))
  const ids = new Map<number, number>()
  const spots: [x: number, y: number, i: number, j: number][] = []
  const triangles: number[] = []
  const spot = (i: number, j: number) => {
    const key = j * (nx + 1) + i
    if (!ids.has(key)) {
      ids.set(key, spots.length)
      spots.push([left + i * cell, top + j * cell, i, j])
    }
    return ids.get(key)!
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!near(i, j)) continue
    const [p, q, r, s] = [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)]
    triangles.push(...((i + j) % 2 ? [p, q, r, p, r, s] : [p, q, s, q, r, s]))
  }
  const beside = spots.map(([, , i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ids.get((j + b) * (nx + 1) + i + a)).filter((k) => k !== undefined))
  const soften = (values: number[], times: number) => {
    for (let n = 0; n < times; n++) {
      const was = values.slice()
      beside.forEach((list, k) => (values[k] = (was[k] + list.reduce((sum, i) => sum + was[i], 0)) / (list.length + 1)))
    }
    return values
  }
  /** Altura do relevo no ponto; fora da figura, a mais próxima que houver. */
  const depth = (x: number, y: number) => {
    const [ci, cj] = [Math.floor((x - left) / step), Math.floor((y - top) / step)]
    for (let r = 0; r < 9; r++) {
      const found: number[] = []
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        const v = i >= 0 && i < cols ? relief[j * cols + i] : null
        if (v != null) found.push(v)
      }
      if (found.length) return found.reduce((a, b) => a + b) / found.length
    }
    return 0
  }
  const wing = name in WINGS ? WINGS[name as Wing] : null
  // Junto da curva do pescoço o ponto do eixo mais perto pula: alisar a posição entre vizinhos evita o rasgo.
  const weights = name === 'body' ? soften(spots.map(([x, y]) => nearest(x, y)), 40).map(link) : spots.map(([x, y]) => WEIGHTS[name]!(x, y))
  // Na asa tombada a altura vira posição na tela: relevo miúdo faria o osso ondular.
  const z = soften(spots.map(([x, y]) => depth(x, y)), wing ? 14 : 2)
  const bones = [...new Set(weights.flatMap((list) => list.map(([bone]) => bone)))]
  const mesh: Mesh = { box, bones, points: new Float32Array(spots.length * STRIDE), links: new Uint16Array(spots.length * MOST), shares: new Float32Array(spots.length * MOST), triangles: new Uint16Array(triangles), side: wing?.side ?? 0, count: spots.length }
  const lines = wing && [wing.base, wing.arm, wing.fore, ...wing.fingers]
  spots.forEach(([x, y], k) => {
    mesh.points.set([x, y, z[k], lines ? smooth(6, 78, Math.min(...lines.map((l) => distance(l, x, y)))) : 0, wing ? hypot(x - wing.wrist[0], y - wing.wrist[1]) : 0], k * STRIDE)
    weights[k].forEach(([bone, w], n) => {
      mesh.links[k * MOST + n] = bones.indexOf(bone)
      mesh.shares[k * MOST + n] = w
    })
  })
  return mesh
}

/** O quadro do osso pelo nome usado nos pesos. */
function boneOf(pose: Pose, name: string): Frame {
  const [owner, part, n] = name.split('.')
  if (owner === 'spine') return pose.spine[Number(part)]
  if (part === undefined) return pose[owner as 'skull' | 'jaw' | 'hinge']
  if (owner in LEGS) return pose.legs[owner as Limb][part as keyof LegFrames] as Frame
  const wing = pose.wings[owner as Wing]
  return part === 'fingers' ? wing.fingers[Number(n)] : wing[part as 'base' | 'arm' | 'fore']
}
/** O osso como matriz 3 por 4, para somar milhares de pontos sem refazer o giro em cada um. */
function matrixOf({ rest, at, q: [x, y, z, w], grow = 0 }: Frame) {
  const k = 1 + grow
  const m = [
    k * (1 - 2 * (y * y + z * z)), k * 2 * (x * y - z * w), k * 2 * (x * z + y * w), at[0],
    k * 2 * (x * y + z * w), k * (1 - 2 * (x * x + z * z)), k * 2 * (y * z - x * w), at[1],
    k * 2 * (x * z - y * w), k * 2 * (y * z + x * w), k * (1 - 2 * (x * x + y * y)), at[2],
  ]
  for (const r of [0, 4, 8]) m[r + 3] -= m[r] * rest[0] + m[r + 1] * rest[1] + m[r + 2] * rest[2]
  return m
}

const DEEP = 4200
/** Pouca perspectiva, que vale 1 na pose do desenho (z0): parado, nada sai do lugar. */
export const project = ([x, y, z]: readonly number[], z0: number): Point => {
  const k = (DEEP - z0) / (DEEP - z)
  return [887 + (x - 887) * k, 440 + (y - 440) * k]
}
/** Onde está agora um ponto do desenho, pela camada a que ele pertence. */
export function carry(pose: Pose, layer: Layer, [x, y]: Point): Point {
  const spot: V3 = [x, y, layer in WINGS ? WINGS[layer as Wing].wrist[2] : 0]
  const sum = (layer === 'body' ? link(nearest(x, y)) : WEIGHTS[layer]!(x, y)).reduce((at, [bone, w]) => add(at, mul(apply(boneOf(pose, bone), spot), w)), [0, 0, 0] as V3)
  return project(sum, spot[2])
}
/** air: o ar que a asa empurra; wind: quanto o pano ondula. */
interface Weather { t: number; air: number; wind: number }

/** Escreve em out, a partir do ponto from, a malha na pose dada: x, y, u, v e luz por ponto. */
export function bendMesh({ box: [left, top, width, height], bones, points, links, shares, side, count }: Mesh, pose: Pose, out: Float32Array, from: number, { t, air, wind }: Weather) {
  const matrices = bones.map((bone) => matrixOf(boneOf(pose, bone)))
  let o = from * 5
  for (let k = 0; k < count; k++) {
    const p = k * STRIDE
    const [px, py, pz, cloth, radius] = [points[p], points[p + 1], points[p + 2], points[p + 3], points[p + 4]]
    let [x, y, z, light] = [0, 0, 0, 1]
    for (let n = k * MOST; n < k * MOST + MOST && shares[n] > 0; n++) {
      const m = matrices[links[n]]
      const w = shares[n]
      x += w * (m[0] * px + m[1] * py + m[2] * pz + m[3])
      y += w * (m[4] * px + m[5] * py + m[6] * pz + m[7])
      z += w * (m[8] * px + m[9] * py + m[10] * pz + m[11])
    }
    if (cloth > 0) {
      // O pano enche para o lado contrário da batida e ondula em direção à franja.
      const wave = Math.sin(t * 3.1 - radius * 0.021 + py * 0.01)
      const loose = cloth * smooth(40, 420, radius)
      y += -26 * air * cloth + loose * wind * (3.2 * wave * cloth + 1.1 * Math.sin(t * 6.7 - radius * 0.05 + px * 0.013))
      x += 5 * air * cloth
      light += cloth * (0.06 * wind * wave - 0.16 * air)
    }
    // Tombada para quem olha, a asa dá as costas para a luz.
    if (side) light -= 0.34 * clamp(((z - pz) * side) / 420)
    const near = (DEEP - pz) / (DEEP - z)
    out[o++] = 887 + (x - 887) * near
    out[o++] = 440 + (y - 440) * near
    out[o++] = (px - left) / width
    out[o++] = (py - top) / height
    out[o++] = light
  }
}
