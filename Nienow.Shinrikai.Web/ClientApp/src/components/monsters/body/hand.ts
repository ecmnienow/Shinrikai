import type { Pt } from '../../battle/art'
import type { ArmBones } from './arm'
import type { Side } from './clips'
import { clamp, cos, cross, disc, dot, drift, flat, hull, inFrame, minus, mix3, p2, pill, plus, sin, smooth, times, track, unit, type Disc, type Pen, type V3 } from './kin'

/*
 * Mão articulada em 3D. O esqueleto fica no espaço da mão (x do pulso para os dedos, y para o lado do polegar e z para
 * fora da palma), cada junta dobra no eixo dela e só o resultado é projetado na tela: um dedo que se fecha encurta, passa
 * na frente da palma ou some atrás dela sem nenhum desenho pronto por pose. A ordem de pintura sai da profundidade: as
 * seis partes (palma, quatro dedos e polegar) ocupam seis vagas iguais no svg, da mais funda para a mais perto.
 */

/** Dobra de cada dedo em graus: a base (MCP), a do meio (PIP), a da ponta (DIP) e a abertura para o lado do polegar. */
type Finger = [mcp: number, pip: number, dip: number, spread: number]
/** Polegar: o rumo dele a partir do eixo da mão, o quanto sai para fora da palma e as dobras das duas juntas. */
type Thumb = [out: number, lift: number, mcp: number, ip: number]
export type Grip = [index: Finger, middle: Finger, ring: Finger, pinky: Finger, thumb: Thumb]

// Poses-chave. Dedo de mulher nunca dobra igual ao vizinho: a dobra cresce do indicador ao mínimo no repouso, e o mínimo
// se afasta quando a mão se abre.
export const GRIPS = {
  // Solta, no fim de um movimento: a cascata natural dos dedos.
  rest: [[14, 20, 10, 3], [22, 26, 14, 0], [28, 31, 17, -2], [32, 34, 18, -6], [40, 18, 14, 14]],
  // Aberta para o aluno, sem força.
  open: [[2, 8, 4, 8], [6, 11, 6, 2], [9, 14, 7, -5], [12, 18, 9, -14], [60, 14, 6, 2]],
  // Leque de dança: dedos juntos e arqueados para trás, o mínimo erguido.
  fan: [[-6, 10, 4, 2], [2, 14, 7, 0], [7, 18, 9, -2], [-8, 14, 6, -10], [30, 26, 16, 16]],
  // Concha que segura a água: dedos colados e o polegar fechando a borda.
  cup: [[26, 26, 14, 0], [30, 27, 15, 0], [32, 28, 16, 0], [36, 30, 18, 1], [24, 30, 12, 14]],
  // A concha se abre e deixa a água cair pelas pontas.
  spill: [[10, 14, 8, 5], [12, 14, 8, 1], [14, 16, 9, -4], [17, 20, 10, -9], [46, 24, 8, 6]],
  // Dedos de pente: abertos, com as pontas curvadas para dentro do cabelo.
  comb: [[20, 32, 20, 9], [26, 34, 22, 3], [28, 35, 22, -4], [26, 34, 22, -12], [58, 22, 10, 14]],
  // Pega a mecha entre o polegar e o indicador, com os outros dedos soltos.
  pinch: [[46, 50, 24, 0], [38, 40, 20, -1], [24, 32, 16, -5], [10, 24, 12, -12], [22, 40, 14, 22]],
  // Punho em volta da mecha e, apertado, torcendo a água dela.
  hold: [[62, 74, 40, 0], [66, 78, 42, 0], [70, 80, 44, 0], [74, 82, 46, 0], [44, 42, 56, 34]],
  wring: [[78, 94, 56, 0], [82, 98, 58, 0], [86, 100, 60, 1], [90, 102, 62, 2], [40, 44, 66, 48]],
  // Sacode a água dos dedos: esticados num estalo.
  flick: [[-12, 4, 2, 7], [-14, 4, 2, 1], [-13, 5, 2, -6], [-12, 7, 3, -14], [58, 6, 0, -4]],
  // Chamado à japonesa (temaneki): palma para baixo, os quatro dedos caem juntos e sobem.
  call: [[2, 8, 4, 3], [4, 9, 5, 0], [6, 11, 6, -2], [8, 14, 8, -6], [34, 20, 10, 10]],
  fold: [[66, 44, 22, 1], [70, 46, 24, 0], [72, 48, 25, -1], [70, 50, 26, -3], [34, 26, 22, 16]],
  // Ponta do indicador e do médio encostadas (no rosto, na têmpora), o resto recolhido em curva.
  touch: [[6, 18, 10, 2], [12, 24, 14, 0], [30, 42, 24, -3], [38, 48, 28, -7], [30, 28, 16, 18]],
  // Espalmada numa superfície (o quadril, a ferida, a rocha).
  press: [[12, 14, 6, 6], [15, 15, 7, 1], [17, 17, 8, -4], [20, 20, 10, -11], [52, 8, 6, 4]],
  // Alisa a pele: dedos juntos e de leve curvados por ela, o polegar recolhido por baixo da mão, no lado da palma. Rente
  // ao indicador mas sem descer, ele passaria por cima do dorso, que é pintado atrás dele.
  stroke: [[10, 18, 10, 2], [14, 20, 11, 0], [18, 22, 12, -2], [22, 24, 13, -5], [18, 44, 14, 10]],
  // Aperta a ferida: as pontas afundam e o polegar trava.
  clutch: [[30, 46, 26, 4], [34, 48, 28, 0], [36, 50, 30, -4], [38, 52, 32, -9], [44, 22, 18, 26]],
  // Garra: a base esticada para trás e as duas últimas juntas em gancho.
  claw: [[-8, 54, 40, 10], [-4, 58, 42, 3], [-4, 58, 42, -5], [-8, 54, 40, -15], [64, 20, -4, 40]],
  // Bote: tudo aberto ao máximo antes de fechar.
  splay: [[-18, 14, 12, 14], [-16, 16, 14, 4], [-16, 16, 14, -7], [-18, 14, 12, -20], [78, 14, -8, 12]],
  // Espasmo do golpe: os dedos se encolhem tortos, cada um para um lado.
  spasm: [[34, 62, 30, 9], [12, 78, 44, 3], [44, 52, 20, -6], [8, 40, 28, -18], [56, 30, 8, 48]],
  // Cabeça de serpente, vista de perfil: os quatro dedos juntos fazem o crânio e o polegar, a queixada; e a boca aberta.
  snake: [[38, 6, 6, 0], [40, 8, 7, 0], [41, 9, 8, 0], [44, 12, 9, 1], [22, 46, 12, 4]],
  gape: [[2, 10, 8, 1], [3, 12, 9, 0], [4, 13, 10, 0], [7, 16, 11, 0], [44, 48, -4, 6]],
  // Indicador apontado (para o bebê, ou nos lábios pedindo segredo), os outros recolhidos sob o polegar.
  point: [[2, 5, 3, 1], [58, 72, 38, 0], [62, 76, 40, 0], [66, 78, 42, -2], [34, 38, 30, 28]],
  // Indicador esticado que enrola um fio, com os outros recolhidos em escada.
  twirl: [[24, 22, 16, 4], [46, 48, 26, 0], [56, 58, 32, -3], [60, 60, 34, -7], [34, 34, 22, 20]],
  // Garras passando umas nas outras: o polegar corre pelas pontas dobradas.
  whet: [[36, 52, 38, 2], [40, 56, 40, 0], [44, 58, 40, -2], [48, 58, 40, -5], [30, 48, 30, 34]],
  // Súplica: a mão se abre para cima, sem forças para esticar os dedos.
  plead: [[16, 24, 14, 6], [20, 28, 16, 1], [24, 32, 18, -5], [28, 36, 20, -12], [54, 22, 10, 16]],
  // Sem vida, caída de palma para cima.
  limp: [[20, 30, 16, 4], [27, 36, 19, 1], [31, 40, 21, -3], [30, 38, 20, -8], [44, 22, 12, 18]],
} satisfies Record<string, Grip>
export type GripName = keyof typeof GRIPS

// Cada dedo chega um pouco depois do anterior, começando pelo mínimo: a mão fecha em onda, não como uma pinça.
const DELAY = [0.12, 0.08, 0.04, 0, 0.06]
/** Trilha de poses da mão [tempo, pose], com os dedos em onda. */
export function gripTrack(keys: [number, GripName][], cycle?: number) {
  const rows = DELAY.map((_, i) => track(keys.map(([t, name]) => [t, ...GRIPS[name][i]]), cycle))
  return (t: number) => rows.map((row, i) => row(t - DELAY[i])) as Grip
}
/** Mão largada, sem ninguém nela. */
export const LIMP = gripTrack([[0, 'limp'], [1, 'limp']])(0)
export const mixGrip = (a: Grip, b: Grip, u: number) => a.map((row, i) => row.map((v, k) => v + (b[i][k] - v) * u)) as Grip
/**
 * O que a mão faz sozinha por cima da pose: respira dedo a dedo, tamborila (drum) e treme de esforço (shake), sempre na
 * base do dedo, que arrasta as outras duas juntas.
 */
export const alive = (g: Grip, t: number, seed: number, { calm = 1, drum = 0, shake = 0 }) =>
  g.map(([a, b, c, d], i) => {
    const tap = drum * Math.max(0, Math.sin(t * 5.2 - (3 - i) * 0.85)) ** 3
    const tremor = shake * Math.sin(t * 47 + i * 2.1 + seed) * (0.6 + 0.4 * Math.sin(t * 3.1 + i))
    const breath = calm * 3.2 * drift(t * 1.2, seed + i * 1.9)
    return i === 4 ? [a + breath * 0.8, b + breath * 0.5, c + tremor, d + tremor] : [a + breath - 15 * tap + tremor, b + breath * 1.3 + 9 * tap, c + breath * 0.8 + 4 * tap, d]
  }) as Grip

// Comprimento de cada dedo, do indicador ao mínimo, e a parte de cada falange nele.
const FINGER_LENGTHS = [9.6, 10.6, 10, 7.8]
const PHALANGES = [0.45, 0.32, 0.23]
// Tamanho da mão: do pulso à ponta do médio dá 27, sete décimos do antebraço; dedos finos e compridos.
const GROW = 1.42
// Nós dos dedos (MCP) no espaço da mão: o arco do metacarpo sobe no médio e cai para o mínimo.
const KNUCKLES: V3[] = [[11.3, 3.6, -0.1], [11.9, 1.2, -0.55], [11.3, -1.3, -0.4], [10.1, -3.6, 0.2]]
const THUMB_ROOT: V3 = [2.4, 2.5, 0.9]
const THUMB_BONES = [6.2, 4.9, 3.8]
// Raio do dedo na base, nas duas juntas e na ponta.
const GIRTH = [[1.46, 1.27, 1.05, 0.68], [1.5, 1.3, 1.08, 0.7], [1.45, 1.25, 1.03, 0.67], [1.25, 1.07, 0.89, 0.58], [2.15, 1.6, 1.36, 0.8]]

/** Dedo já no espaço da cena: as quatro juntas, o rumo e o dorso de cada falange e o eixo de lado. */
type Bones = { joints: V3[]; dirs: V3[]; backs: V3[]; side: V3; girth: number[] }
export type HandPose = {
  wrist: V3
  /** Rumo do antebraço que chega ao pulso, para a pele dele emendar na mão. */
  from: V3
  axes: [V3, V3, V3]
  fingers: Bones[]
}

/** Referências do giro do antebraço: a palma virada para o corpo (polegar para cima) e a palma virada para o ombro. */
function forearm({ elbow, wrist, axis, out }: ArmBones, side: Side): [neutral: V3, supine: V3] {
  const fore = unit(minus(wrist, elbow))
  const inner = times(out, -1)
  return [times(unit(cross(out, axis)), side === 'near' ? 1 : -1), unit(minus(inner, times(fore, dot(inner, fore))))]
}
/**
 * Para onde a palma olha com o giro turn (ver ArmKey). Medido no próprio braço, e não na tela, ele acompanha o antebraço
 * quando este troca de rumo: a mão que penteava lá no alto desce sem virar a palma para fora.
 */
export function palmAt(bones: ArmBones, side: Side, turn: number): V3 {
  const [neutral, supine] = forearm(bones, side)
  return plus(times(neutral, cos(turn)), times(supine, sin(turn)))
}
/** O contrário, para um giro dado na tela: 0 com a palma para o aluno, 90 para baixo com o antebraço à esquerda, 180 de costas. */
export function turnOnScreen(bones: ArmBones, side: Side, roll: number) {
  const [neutral, supine] = forearm(bones, side)
  const fore = unit(minus(bones.wrist, bones.elbow))
  const facing = unit(plus([0, 0, 1], times(fore, -fore[2])))
  const palm = plus(times(facing, cos(roll)), times(cross(fore, facing), sin(roll)))
  return (Math.atan2(dot(palm, supine), dot(palm, neutral)) * 180) / Math.PI
}

/**
 * Eixos da mão a partir do rumo do antebraço e da palma: flex dobra o pulso para ela e tilt o inclina para o lado do
 * polegar. side é 1 na mão direita (a de cá) e -1 na esquerda.
 */
export function handAxes(fore: V3, palm: V3, flex: number, tilt: number, side: 1 | -1): [V3, V3, V3] {
  const thumb = times(cross(palm, fore), side)
  const x = plus(times(fore, cos(flex)), times(palm, sin(flex)))
  const z = plus(times(palm, cos(flex)), times(fore, -sin(flex)))
  return [plus(times(x, cos(tilt)), times(thumb, sin(tilt))), plus(times(thumb, cos(tilt)), times(x, -sin(tilt))), z]
}

export function handPose(wrist: V3, fore: V3, axes: [V3, V3, V3], grip: Grip): HandPose {
  const [x, y, z] = axes
  const chain = (root: V3, lens: number[], turns: number[], ray: V3, palm: V3, girth: number[]): Bones => {
    let bend = 0
    const joints = [root]
    const dirs: V3[] = []
    const backs: V3[] = []
    lens.forEach((len, k) => {
      bend += turns[k]
      const dir = plus(times(ray, cos(bend)), times(palm, sin(bend)))
      dirs.push(dir)
      backs.push(plus(times(ray, sin(bend)), times(palm, -cos(bend))))
      joints.push(plus(joints[k], times(dir, len)))
    })
    return { joints, dirs, backs, side: unit(cross(ray, palm)), girth }
  }
  const fingers = KNUCKLES.map((root, i) => {
    const [mcp, pip, dip, spread] = grip[i]
    // Ao fechar, os dedos perdem a abertura e convergem para a base do polegar.
    const s = spread * cos(clamp(mcp, 0, 90)) + (i - 1.2) * 3.4 * sin(clamp(mcp, 0, 90))
    const ray = plus(times(x, cos(s)), times(y, sin(s)))
    return chain(inFrame(wrist, root, axes), PHALANGES.map((k) => k * FINGER_LENGTHS[i] * GROW), [mcp, pip, dip], ray, z, GIRTH[i])
  })
  // O polegar dobra no plano dele, que cruza a palma: o rumo de saída faz as vezes do raio, e o lado do mínimo, o da palma.
  const [out, lift, mcp, ip] = grip[4]
  const ray = unit(plus(plus(times(x, cos(out) * cos(lift)), times(y, sin(out) * cos(lift))), times(z, sin(lift))))
  const inward = unit(plus(plus(times(x, sin(out)), times(y, -cos(out))), times(z, 0.35)))
  const curl = unit(plus(inward, times(ray, -dot(inward, ray))))
  fingers.push(chain(inFrame(wrist, THUMB_ROOT, axes), THUMB_BONES, [0, mcp, ip], ray, curl, GIRTH[4]))
  return { wrist, from: fore, axes, fingers }
}

export const palmOf = ({ wrist, axes }: HandPose, x = 6.5, y = 0, z = 2.4): V3 => inFrame(wrist, [x, y, z], axes)
export const tipOf = ({ fingers }: HandPose, i: number) => fingers[i].joints[3]

/** Lado (±1) da normal do segmento a→b que fica na sombra da luz light. */
const shadeSide = (a: Pt | V3, b: Pt | V3, light: Pt) => ((b[1] - a[1]) * light[0] - (b[0] - a[0]) * light[1] > 0 ? -1 : 1)
const beside = (p: Pt | V3, a: Pt | V3, b: Pt | V3, d: number): Pt => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [p[0] + ((b[1] - a[1]) / len) * d, p[1] - ((b[0] - a[0]) / len) * d]
}

/** Falange em que o dedo se solta da palma: a primeira, ou a segunda no polegar, cujo metacarpo é da palma. */
const rootOf = (thumb: boolean) => (thumb ? 1 : 0)
/** Carne do dedo solto da palma: cheia nas juntas e na polpa, mais fina no meio de cada falange. */
function flesh({ joints, girth }: Bones, thumb: boolean): Disc[] {
  const root = rootOf(thumb)
  const discs: Disc[] = [[mix3(joints[root], joints[root + 1], 0.3), girth[root]]]
  for (let k = root; k < 3; k++) {
    const pad = k === 2
    discs.push([mix3(joints[k], joints[k + 1], pad ? 0.5 : 0.62), pad ? girth[2] * 0.96 : (girth[k] + girth[k + 1]) * 0.47], [joints[k + 1], girth[k + 1]])
  }
  return discs
}

/** Linha que corre pelo dedo do lado da sombra (k > 0) ou da luz (k < 0), a k raios do eixo; bow a afasta do eixo no meio. */
function along(discs: Disc[], light: Pt, k: number, bow = 0): Pt[] {
  const last = discs.length - 1
  const side = shadeSide(discs[0][0], discs[last][0], light)
  return discs.map(([c, r], i) => beside(c, discs[Math.max(0, i - 1)][0], discs[Math.min(last, i + 1)][0], side * r * (k + bow * Math.sin((Math.PI * i) / last))))
}
/** Sombra em crescente na borda escura do dedo, que nasce e morre em ponta. */
const crescent = (discs: Disc[], light: Pt) => {
  const [rim, inner] = [along(discs, light, 0.95), along(discs, light, 0.95, -0.85).reverse()]
  return `M${p2(rim[0])}${smooth(rim)}L${p2(inner[0])}${smooth(inner)}Z`
}

/** Dobras das juntas: duas rugas no nó, vistas pelo dorso, ou o vinco fundo do lado da palma. */
function creases({ joints, dirs, backs, side, girth }: Bones, thumb: boolean) {
  return (thumb ? [2] : [1, 2]).map((k) => {
    const back = unit(plus(backs[k - 1], backs[k]))
    const seen = back[2] > 0
    const top = plus(joints[k], times(back, seen ? girth[k] : -girth[k]))
    const arc = (shift: number, w: number) => {
      const c = plus(top, times(dirs[k], shift))
      return `M${p2(plus(c, times(side, girth[k] * w)))}Q${p2(plus(c, times(dirs[k], seen ? 0.55 : -0.4)))} ${p2(plus(c, times(side, -girth[k] * w)))}`
    }
    return seen ? arc(-0.45, 0.6) + arc(0.35, 0.5) : arc(0, 0.75)
  }).join('')
}

/**
 * Unha no dorso da última falange, que encurta e some quando o dedo vira; claw a estica numa garra curva que passa da
 * ponta do dedo e aparece por qualquer lado.
 */
function nail({ joints, dirs, backs, side, girth }: Bones, claw: number) {
  const [dir, back, r] = [dirs[2], backs[2], girth[3]]
  const tip = joints[3]
  const w = r * 0.92
  const bed = plus(mix3(joints[2], tip, 0.72), times(back, r * 0.85))
  const at = (u: number, v: number) => plus(bed, plus(times(dir, u), times(side, v * w)))
  const plate = back[2] > 0.08
    ? `M${p2(at(-1.5, 0))}Q${p2(at(-1.5, 1))} ${p2(at(-0.2, 1))}Q${p2(at(1.5, 0.95))} ${p2(at(1.75, 0))}Q${p2(at(1.5, -0.95))} ${p2(at(-0.2, -1))}Q${p2(at(-1.5, -1))} ${p2(at(-1.5, 0))}Z`
    : ''
  if (claw <= 0) return plate
  const point = plus(plus(tip, times(dir, 1 + claw * 4)), times(back, -claw * 1.5))
  const root = plus(tip, times(dir, -0.7))
  const [a, b] = [beside(root, root, point, w), beside(root, root, point, -w)]
  const belly = plus(plus(tip, times(dir, claw * 2.2)), times(back, claw * 0.4))
  return `${plate}M${p2(a)}Q${p2(beside(belly, root, point, w * 0.7))} ${p2(point)}Q${p2(beside(belly, root, point, -w * 0.4))} ${p2(b)}Z`
}

/** Risco de luz na unha, só com ela virada para quem olha. */
const gloss = ({ joints, dirs, backs, side, girth }: Bones) => {
  if (backs[2][2] < 0.25) return ''
  const c = plus(plus(mix3(joints[2], joints[3], 0.74), times(backs[2], girth[3])), times(side, girth[3] * 0.3))
  return `M${p2(plus(c, times(dirs[2], -0.8)))}L${p2(plus(c, times(dirs[2], 0.7)))}`
}

// Linhas da palma (do coração, da cabeça e da vida), no plano dela, e os tendões do dorso, do pulso a cada nó.
const PALM_LINES: V3[][] = [
  [[8.2, -4.6, 1.5], [9, -1.6, 1.9], [9.8, 0.6, 1.8], [11, 2, 1.5]],
  [[8.6, 4.2, 1.4], [7.6, 1.6, 1.9], [6.4, -0.8, 2], [4.8, -3, 1.7]],
  [[8.8, 4.2, 1.4], [6.8, 2, 2], [4.4, 1, 2.1], [1.4, 1.2, 1.8]],
]
const TENDONS: V3[][] = KNUCKLES.map(([x, y, z]) => [[x * 0.3, y * 0.52, -2], [x * 0.6, y * 0.75, -2.1], [x * 0.92, y, z - 1.7]])

// Volumes da palma no espaço da mão: o pulso, a base do polegar e o monte do mínimo. Os nós completam o contorno.
const PALM: Disc[] = [[[0, 0, 0], 2.45], [[3, 1.5, 0.2], 2.3], [[3.4, -2, 0.4], 2.4], [[7.6, -3.2, 0.4], 2]]
// Bordas de sombra da palma, do lado do mínimo e do lado do polegar.
const PALM_SHADES: V3[][] = [
  [[2, -4, 0], [5.6, -4.8, 0], [9.8, -5, 0], [8.4, -3.7, 0], [5.4, -3.2, 0]],
  [[2.6, 3.4, 0], [6.4, 4.2, 0], [10.8, 4.8, 0], [9.2, 3.5, 0], [5.6, 2.6, 0]],
]

function palmParts({ wrist, axes, fingers, from }: HandPose, light: Pt) {
  const at = (v: V3) => inFrame(wrist, v, axes)
  const knuckles = fingers.slice(0, 4).map((f) => f.joints[0])
  const seen = axes[2][2]
  const line = (points: V3[]) => {
    const q = points.map((v) => flat(at(v)))
    return `M${p2(q[0])}${smooth(q)}`
  }
  const thumb = fingers[4].joints
  const body = PALM.map(([c, r]): Disc => [at(c), r])
  const heads = knuckles.map((k, i): Disc => [k, GIRTH[i][0] + 0.2])
  const rim = PALM_SHADES[shadeSide(at([1.5, -3.2, 0]), at([9.4, -4, 0]), light) > 0 ? 0 : 1]
  return {
    z: (knuckles[0][2] + knuckles[3][2] + wrist[2]) / 3,
    skin: [
      hull([...body, ...heads]),
      // O metacarpo do polegar e a pele que o liga ao indicador.
      pill(thumb[0], thumb[1], 2, GIRTH[4][1] + 0.1),
      hull([[mix3(thumb[0], thumb[1], 0.72), 1.5], [mix3(knuckles[0], wrist, 0.22), 1.5], [at([4.6, 1.6, 0]), 1.6]]),
      // Raiz de cada dedo, até onde ele se solta dos vizinhos.
      ...fingers.map(({ joints, girth }, i) => {
        const root = rootOf(i === 4)
        return pill(joints[root], mix3(joints[root], joints[root + 1], 0.3), girth[root] + (i === 4 ? 0 : 0.2), girth[root])
      }),
    ].join(''),
    // A sombra da palma para antes do pulso: mais atrás, cairia no próprio antebraço.
    cast: hull([[at([5.4, 0, 0]), 2.6], body[3], ...heads]),
    // A pele do antebraço passa por cima do contorno do pulso.
    patch: pill(plus(wrist, times(from, -0.9)), at([2.6, 0, 0]), 2.45, 2.5),
    shade: `${line([...rim, rim[0]])}Z`,
    // Luz no alto dos nós, só pelo dorso.
    lit: seen > 0 ? '' : knuckles.map((k, i) => {
      const [a, b] = [plus(k, times(axes[2], -1.6)), fingers[i].dirs[0]]
      return `M${p2(plus(a, times(b, -1)))}L${p2(plus(a, times(b, 0.7)))}`
    }).join(''),
    line: seen > 0 ? PALM_LINES.map(line).join('') : TENDONS.map(line).join(''),
    lineFade: seen > 0 ? 0.5 * clamp(seen * 1.5) : 0.16 * clamp(-seen * 1.4),
    nail: '',
  }
}

/** Membranas entre os dedos, da base até pouco antes da junta do meio, com a borda livre afundada; esticam com o leque. */
const webs = ({ fingers }: HandPose) =>
  [[4, 0], [0, 1], [1, 2], [2, 3]].map(([a, b]) => {
    const [fa, fb] = [fingers[a].joints, fingers[b].joints]
    const [ta, tb] = [mix3(fa[1], fa[a === 4 ? 2 : 1], 0.6), mix3(fb[0], fb[1], 0.86)]
    const sag = mix3(mix3(ta, tb, 0.5), mix3(fa[a === 4 ? 1 : 0], fb[0], 0.5), 0.42)
    return `M${p2(fa[a === 4 ? 1 : 0])}L${p2(ta)}Q${p2(sag)} ${p2(tb)}L${p2(fb[0])}Z`
  }).join('')

/**
 * Dobra do pulso, do lado para onde ele dobra: a palma, ou o dorso quando ele vira para trás. Do outro lado a pele estica,
 * então ela some quando esse lado está de costas para quem olha.
 */
function wristFold({ wrist, axes: [x, y, z], from }: HandPose) {
  const inner = dot(from, z) < 0 ? 1 : -1
  if (inner * z[2] <= 0) return ''
  const c = plus(wrist, times(z, inner * 1.6))
  const line = (s: number, w: number) => `M${p2(plus(plus(c, times(from, s)), times(y, w)))}Q${p2(plus(c, times(x, s + 0.8)))} ${p2(plus(plus(c, times(from, s)), times(y, -w)))}`
  return line(-0.4, 2.3) + line(-1.7, 1.9)
}

/** Achatamento do pulso: mais fino de perfil, como a mão que o segue. */
export const slim = ({ axes }: HandPose) => 0.86 + 0.18 * Math.abs(axes[2][2])

/** Pinta a mão nas vagas key.0 a key.5, da mais funda para a mais próxima, e devolve a da palma. */
export function drawHand(ink: Pen, key: string, hand: HandPose, light: Pt, claw: number) {
  const palm = palmParts(hand, light)
  const parts = hand.fingers.map((f, i) => {
    const thumb = i === 4
    const root = rootOf(thumb)
    const [a, b] = [f.joints[root], f.joints[root + 1]]
    const discs = flesh(f, thumb)
    return {
      // Dedo pouco dobrado passa por cima do dorso; só fechado atrás da palma é que ela o cobre.
      z: (f.joints[1][2] + f.joints[2][2] + f.joints[3][2]) / 3 + 3.4,
      skin: discs.slice(1).map(([c, r], k) => pill(discs[k][0], c, discs[k][1], r)).join(''),
      patch: pill(plus(a, times(f.dirs[root], -0.6)), mix3(a, b, 0.52), f.girth[root], f.girth[root] - 0.3),
      // A sombra nasce já na palma, para não começar num corte.
      shade: crescent([[mix3(f.joints[0], a, 0.4), f.girth[root]], ...discs], light),
      lit: `M${along(discs.slice(0, -1), light, -0.5).map(p2).join('L')}${gloss(f)}`,
      line: creases(f, thumb),
      lineFade: 0.5,
      nail: nail(f, claw),
    }
  })
  const order = [palm, ...parts].sort((a, b) => a.z - b.z)
  // A emenda do dedo com a palma fica sob um remendo de pele, pintado com a que estiver na frente das duas: sem ele, o
  // contorno de uma riscaria a outra.
  const above = order.slice(order.indexOf(palm) + 1)
  parts.filter((part) => !above.includes(part)).forEach((part) => {
    palm.patch += part.patch
    part.patch = ''
  })
  order.forEach((part, k) => {
    ink.d(`${key}.${k}.skin`, part.skin)
    ink.d(`${key}.${k}.patch`, part.patch)
    ink.d(`${key}.${k}.shade`, part.shade)
    ink.d(`${key}.${k}.lit`, part.lit)
    ink.d(`${key}.${k}.line`, part.line)
    ink.fade(`${key}.${k}.line`, part.lineFade)
    ink.d(`${key}.${k}.nail`, part.nail)
  })
  // Sombra que a mão deita onde encosta: a silhueta dela, um pouco para baixo.
  ink.d(`${key}.cast`, palm.cast + parts.map(({ skin }) => skin).join(''))
  if (ink.has(`${key}.web`)) ink.d(`${key}.web`, webs(hand))
  ink.d(`${key}.fold`, wristFold(hand))
  // Mais funda quanto mais o pulso dobra, e rasa de perfil, para não saltar quando troca de lado.
  ink.fade(`${key}.fold`, 0.4 * clamp(Math.abs(dot(hand.from, hand.axes[2])) * 6) * clamp(Math.abs(hand.axes[2][2]) * 3))
  // Pontas coradas, só dos dedos que não estão atrás da palma.
  ink.d(`${key}.tips`, hand.fingers.filter((_, i) => above.includes(parts[i])).map(({ joints: j }) => {
    const [x, y] = mix3(j[2], j[3], 0.8)
    return disc(x, y, 1)
  }).join(''))
  return order.indexOf(palm)
}
/**
 * A mesma mão em duas camadas, para o que ela segura passar no meio: as vagas que over escolhe vão para side.grip, pintado
 * depois do objeto, e o resto fica em side.hand. As peças sem vaga (sombra, membrana, dobra) chegam com slot NaN.
 */
export function drawSplitHand(ink: Pen, side: Side, hand: HandPose, light: Pt, claw: number, over: (slot: number, palm: number, tips: boolean) => boolean) {
  const paths: Record<string, string> = {}
  const palm = drawHand({ ...ink, d: (key, d) => { paths[key] = d }, fade: (key, o) => [key, key.replace('.hand', '.grip')].forEach((name) => ink.fade(name, o)) }, `${side}.hand`, hand, light, claw)
  Object.entries(paths).forEach(([key, d]) => {
    const [front, grip] = [over(Number(key.split('.')[2]), palm, key.endsWith('.tips')), key.replace('.hand', '.grip')]
    ink.d(front ? grip : key, d)
    ink.d(front ? key : grip, '')
  })
}

/** Poça de água na concha da mão: uma elipse deitada na palma, que gira e achata com ela. */
export const cupped = (hand: HandPose) => {
  const at = (x: number, y: number) => palmOf(hand, x, y, 2.6)
  return `M${p2(at(4, 0))}Q${p2(at(4.4, 3))} ${p2(at(8.4, 2.8))}Q${p2(at(12.6, 2.4))} ${p2(at(12.8, -0.2))}Q${p2(at(12, -3))} ${p2(at(8, -2.8))}Q${p2(at(4.4, -2.8))} ${p2(at(4, 0))}Z`
}
/** Água que ainda corre pelos dedos abertos: um fio do nó à ponta de cada um. */
export const rivulets = ({ fingers }: HandPose) =>
  fingers.slice(0, 4).map(({ joints }) => `M${p2(joints[0])}${smooth(joints.map(flat))}`).join('')
/** Mechas presas no punho fechado, que saem do lado do polegar e do lado do mínimo. */
export const fistEnds = (hand: HandPose): [Pt, Pt] => [flat(palmOf(hand, 8.6, 4.4, 3.4)), flat(palmOf(hand, 8, -5, 3))]
