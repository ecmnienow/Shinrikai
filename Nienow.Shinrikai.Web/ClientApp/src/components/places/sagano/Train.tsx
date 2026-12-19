import type { CSSProperties } from 'react'
import { capsule, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { FLIP, H, on, RAIL, RIVER_D, SNOW, SNOW_SHADE, TRAIN, TRAIN_CLIP, TRAIN_LENGTH, TRAIN_LOOP_S, TRAIN_STOP, W, type Season } from './layout'

/**
 * Sagano Torokko, o trem romântico de Sagano, de lado e rumo a Kameoka. Na frente o SK200-1, com a cabine de comando de
 * onde o maquinista conduz quando a locomotiva empurra; atrás dele o SK100-2, o SK100-11 e o SK100-1, vagões fechados,
 * vermelhos em cima, com a faixa amarela de desenho art déco embaixo (cada vagão com o seu); o SK300-1 "The Rich", aberto,
 * sem vidro nenhum; e, na cauda, a DE10 1104, de capôs pretos e cabine vermelha, empurrando. Os vagões saíram de vagões
 * de carga Toki 25000 e rodam nos truques de carga deles.
 *
 * Fica na camada do que se move, que nunca é congelada: uma volta só (sg-train-run) traz o trem da boca do túnel
 * esquerdo, para na estação e o leva para o túnel direito; as rodas giram na mesma linha do tempo e as carrocerias
 * balançam só em movimento. Pelas janelas abertas, dos dois lados do vagão, vê-se a garganta através do trem. A estação
 * muda pouca coisa e só por opacidade (as roupas dos passageiros, os vidros fechados e a neve do inverno, as lâmpadas
 * mais acesas no outono e no inverno); a cor da luz é um véu só por cima.
 */

/*
 * Linha do tempo da volta, com as mesmas frações das keyframes sg-train-run e sg-train-roll no CSS: o trem sai da boca
 * esquerda em velocidade de cruzeiro, freia até parar com a ponta em TRAIN_STOP, espera, arranca e some no túnel direito;
 * o resto da volta ele passa escondido. Freio e arrancada são de aceleração constante (o cubic-bezier do CSS é a parábola
 * exata), então a velocidade não salta em nenhuma emenda. Sai uns 70 px/s, os 25 km/h do trem na escala M.
 */
export const TRAIN_KEYS = [0.29, 0.44, 0.59, 0.72, 0.94]
const [T1, T2, T3, T4, T5] = TRAIN_KEYS.map((k) => k * TRAIN_LOOP_S)
const X0 = TRAIN_CLIP.x0
const X5 = TRAIN_CLIP.x1 + TRAIN_LENGTH
const V_IN = (TRAIN_STOP - X0) / (T1 + (T2 - T1) / 2)
const V_OUT = (X5 - TRAIN_STOP) / ((T4 - T3) / 2 + T5 - T4)
const X1 = X0 + V_IN * T1
const X4 = TRAIN_STOP + (V_OUT * (T4 - T3)) / 2
// Rodas de 860 mm, as mesmas na locomotiva e nos vagões: o giro é a distância andada sobre o raio, sem patinar.
const WHEEL = 4.3
const roll = (x: number) => `${num(((x - X0) / WHEEL) * (180 / Math.PI))}deg`
const RUN = {
  '--loop': `${TRAIN_LOOP_S}s`,
  '--x0': `${X0}px`,
  '--x1': `${num(X1)}px`,
  '--x2': `${TRAIN_STOP}px`,
  '--x4': `${num(X4)}px`,
  '--x5': `${X5}px`,
  '--r1': roll(X1),
  '--r2': roll(TRAIN_STOP),
  '--r4': roll(X4),
  '--r5': roll(X5),
} as CSSProperties

const PITCH = TRAIN.car + TRAIN.gap

const f = num
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const each = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
const shape = (pts: Pt[]) => `${line(pts)}Z`
const box = (x0: number, y0: number, x1: number, y1: number) => `M${f(x0)} ${f(y0)}H${f(x1)}V${f(y1)}H${f(x0)}Z`
const hl = (x0: number, x1: number, y: number) => `M${f(x0)} ${f(y)}H${f(x1)}`
const vl = (x: number, y0: number, y1: number) => `M${f(x)} ${f(y0)}V${f(y1)}`
const oval = (x: number, y: number, rx: number, ry = rx) => `M${f(x - rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`
// Retângulo de cantos arredondados (y0 em cima).
const rbox = (x0: number, y0: number, x1: number, y1: number, r: number) =>
  `M${f(x0 + r)} ${f(y0)}H${f(x1 - r)}Q${f(x1)} ${f(y0)} ${f(x1)} ${f(y0 + r)}V${f(y1 - r)}Q${f(x1)} ${f(y1)} ${f(x1 - r)} ${f(y1)}` +
  `H${f(x0 + r)}Q${f(x0)} ${f(y1)} ${f(x0)} ${f(y1 - r)}V${f(y0 + r)}Q${f(x0)} ${f(y0)} ${f(x0 + r)} ${f(y0)}Z`
// Mola helicoidal vista de lado: zigue-zague de n voltas entre y0 e y1.
const coil = (x: number, y0: number, y1: number, w: number, n: number) =>
  line(Array.from({ length: 2 * n + 1 }, (_, i): Pt => [x + (i % 2 ? w / 2 : -w / 2), lerp(y0, y1, i / (2 * n))]))
const split = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i): Pt => [lerp(a, b, i / n), lerp(a, b, (i + 1) / n)])
// n vãos de largura w centrados em partes iguais de a a b.
const row = (a: number, b: number, n: number, w: number) => split(a, b, n).map(([p, q]): Pt => [(p + q) / 2 - w / 2, (p + q) / 2 + w / 2])
const pick = (n: number, seed: number) => Math.floor(noise(seed) * n)

// Cores do trem. O vermelho dos vagões é mais fechado que o vivo da cabine da DE10.
const RED = '#B6282A'
const RED_LIT = '#D24A3E'
const ROOF_RED = '#8A2C26'
const YELLOW = '#F2A922'
const ORANGE = '#E2601A'
const NAVY = '#1E2A54'
const INK = '#151518'
const IRON = '#1E1E21'
const IRON_LIT = '#4A4A4F'
const STEEL = '#A8A69F'
const CAB_RED = '#C8102E'
const HOOD = '#1F2024'
const HOOD_LIT = '#46484E'
const WHITE = '#F4F2EC'
const RAILING = '#E6E2DA'
const CREAM = '#EADBA8'
const BENCH = '#E6AE3A'
const GLASS = '#DCEAF0'
const BULB = '#FFEBB0'
const FONT = "'Helvetica Neue', Arial, sans-serif"

// Quanto as lâmpadas e os faróis acendem: no verão mal se veem; no fim de tarde dourado e no inverno, bem acesos.
const GLOW = [0.35, 0.16, 0.72, 0.9]
const BEAM = [0.5, 0.35, 0.75, 0.95]
// Véu da cor da luz por cima do trem inteiro (o único elemento que troca de cor na troca de estação).
const TINT = ['#FFE6EC', '#FFF8D8', '#FFB45A', '#B8CCFF']
const TINT_A = [0.07, 0.06, 0.17, 0.13]
// O trem espelhado no rio: a água verde do verão espelha mais, a neve que cai turva.
const MIRROR = [0.42, 0.48, 0.46, 0.34]

/*
 * Vagão fechado, em coordenadas próprias: x = 0 na ponta do engate da direita, y = 0 no topo do trilho, para cima
 * negativo. A caixa vai das cabeceiras E0 a E1; embaixo a faixa amarela (de SKIRT a BELT), o parapeito vermelho, as
 * janelas (de SILL a TOP), a testeira com o rótulo (até BOARD) e o teto em arco baixo até ROOF.
 */
const [E0, E1] = [-132, -4]
const SOLE = -8.6
const SKIRT = -11
const BELT = -19.2
const SILL = -20
const TOP = -29.6
const BOARD = -32.6
const ROOF = -35.8
// Pela janela, olhando de baixo, a do outro lado aparece mais baixa: no alto vê-se o forro e as lâmpadas.
const FAR = -26.8

type Pose = 'sit' | 'lean' | 'photo' | 'wave'
type Deco = (a: number, b: number) => { navy: string; ink: string; ring?: string }
type Spec = {
  name: string
  no: string
  door: Pt
  windows: Pt[]
  plate: number
  panels: Pt[]
  deco: Deco
  special: Record<number, Pose>
  seed: number
  cab?: boolean
}

/*
 * Desenhos art déco da faixa amarela, um por vagão, em azul-marinho e preto dentro de cada painel contornado de laranja:
 * anéis com barras (o SK200-1), divisas, setas e zigurates com raios.
 */
const DY0 = -18.1
const DY1 = -12.3
const DM = (DY0 + DY1) / 2
const rings: Deco = (a, b) => {
  const c = (a + b) / 2
  const bars = (side: number) => [-1.9, 0, 1.9].map((dy, k) => {
    const x0 = c + side * 3.3
    const x1 = side > 0 ? b - 1.1 - (k === 1 ? 0 : 2.6) : a + 1.1 + (k === 1 ? 0 : 2.6)
    return box(x0, DM + dy - 0.3, x1, DM + dy + 0.3)
  }).join('')
  const ends = [-1, 1].map((side) => [-1.9, 1.9].map((dy) => {
    const x = side > 0 ? b - 3.7 : a + 3.7
    return box(x - 0.55, DM + dy - 0.55, x + 0.55, DM + dy + 0.55)
  }).join('')).join('')
  return { navy: bars(1) + bars(-1) + oval(c, DM, 1.15), ink: ends + oval(c, DM, 0.45), ring: oval(c, DM, 2.35) }
}
const chevrons: Deco = (a, b) => {
  const n = Math.round((b - a - 2) / 4.4)
  const w = (b - a - 2) / n
  const v = (i: number) => {
    const x = a + 1 + i * w + w * 0.18
    return shape([[x, DY0], [x + 1.5, DY0], [x + 3.3, DM], [x + 1.5, DY1], [x, DY1], [x + 1.8, DM]])
  }
  const rules = box(a + 1, DY0 - 0.45, b - 1, DY0 - 0.15) + box(a + 1, DY1 + 0.15, b - 1, DY1 + 0.45)
  return { navy: rules + each(n, (i) => (i % 2 ? '' : v(i))), ink: each(n, (i) => (i % 2 ? v(i) : '')) }
}
const arrows: Deco = (a, b) => {
  const span = b - a - 2.2
  const bar = (y: number, len: number, h: number) => {
    const [x0, x1] = [a + 1.1, a + 1.1 + span * len]
    return shape([[x0, y - h / 2], [x1 - 1.7, y - h / 2], [x1 - 1.7, y - h], [x1, y], [x1 - 1.7, y + h], [x1 - 1.7, y + h / 2], [x0, y + h / 2]])
  }
  const tail = (y: number) => box(b - 3.6, y - 0.35, b - 1.1, y + 0.35)
  return {
    navy: bar(DM - 2, 0.62, 0.9) + bar(DM, 0.92, 0.9) + bar(DM + 2, 0.44, 0.9),
    ink: box(a + 1.1, DY0, a + 1.8, DY1) + tail(DM - 2) + tail(DM + 2) + box(b - 1.8, DM - 0.35, b - 1.1, DM + 0.35),
  }
}
const steps: Deco = (a, b) => {
  const c = (a + b) / 2
  const w = b - a - 2.4
  const tiers = [1, 0.62, 0.34, 0.12].map((k, i) => box(c - (w * k) / 2, DY1 - (i + 1) * 1.45, c + (w * k) / 2, DY1 - i * 1.45))
  const ray = (side: number) => shape([[c + side * w * 0.07, DY0 + 0.2], [a + (side > 0 ? w + 1.2 : 1.2), DY0 - 0.2], [a + (side > 0 ? w + 1.2 : 1.2), DY0 + 0.6]])
  return { navy: tiers[0] + tiers[2], ink: tiers[1] + tiers[3] + ray(1) + ray(-1) }
}

const DOOR_LEFT: Pt = [-130.6, -122.4]
const DOOR_RIGHT: Pt = [-13.6, -5.4]
const SPECS: Spec[] = [
  { name: 'SK200-1', no: '1', door: DOOR_LEFT, windows: row(-121, -24.6, 7, 10.6), plate: -15.8, panels: split(-122, -4.8, 4), deco: rings, special: { 2: 'photo', 5: 'lean' }, seed: 11, cab: true },
  { name: 'SK100-2', no: '2', door: DOOR_LEFT, windows: row(-121, -11.2, 8, 10.6), plate: -7.6, panels: split(-122, -4.8, 4), deco: chevrons, special: { 3: 'wave', 6: 'lean' }, seed: 23 },
  { name: 'SK100-11', no: '3', door: DOOR_RIGHT, windows: row(-124.8, -15, 8, 10.6), plate: -128.4, panels: split(-131.2, -14.4, 4), deco: arrows, special: { 1: 'lean', 5: 'photo' }, seed: 37 },
  { name: 'SK100-1', no: '4', door: DOOR_LEFT, windows: row(-121, -11.2, 8, 10.6), plate: -7.6, panels: split(-122, -4.8, 4), deco: steps, special: { 0: 'lean', 4: 'wave' }, seed: 53 },
]

/*
 * Passageiros. Cada um é desenhado em unidades do raio da cabeça (u para a frente, para onde ele olha; v para baixo),
 * de perfil (face ±1, sentado no banco de quatro, de frente para o vizinho) ou de frente (face 0, debruçado na janela,
 * fotografando ou a criança que acena). As roupas mudam com a estação por grupos de opacidade: no verão claras e de
 * manga curta, no inverno casacos, gorros e cachecóis.
 */
type Rider = { x: number; y: number; face: number; pose: Pose; k: number; skin: number; hair: number; long: boolean; cloth: number; rest: boolean; hat: number; seed: number }
const SKIN = ['#EDC9A6', '#DDB08A', '#F4D6BA', '#C9976F']
const HAIR = ['#1B1511', '#2B2019', '#4A3527', '#78726C', '#6E4A30']
const CLOTH = [
  ['#E8B4C2', '#9CC0DE', '#F2E8CC', '#A4BC8C', '#F6F4F0', '#6E86A8'],
  ['#FFFFFF', '#F6E49A', '#8ECDE8', '#F2A296', '#B2DEAA', '#2C3E66'],
  ['#9A4E2C', '#C8A062', '#4E5E3A', '#6E3646', '#34466C', '#C0843C'],
  ['#2A3040', '#5C3C2C', '#6C7076', '#9A1E26', '#E6E2DA', '#2E4A3E'],
]
const SCARF = ['#C8282E', '#E8D8B0', '#2A5A8A', '#8A6A9A', '#D86A2A']
const BEANIE = ['#C83A30', '#2A3A5A', '#E8E0D0', '#3A6A4A', '#D8A030']
const CAP = ['#F2F0EA', '#2A3A6A', '#C83A3A']
const BERET = ['#5A4632', '#2E3A4A', '#7A2A2A']
const STRAW = '#E2C88C'
const COLLAR = '#F4F2EC'
const TROUSERS = ['#3C4352', '#4E4640', '#2E3038', '#6A6258']
const GLOVE = '#3A3A42'

const rider = (x: number, y: number, face: number, pose: Pose, seed: number, k = 1.08): Rider => ({
  x, y, face, pose, k, seed,
  skin: pick(SKIN.length, seed + 1),
  hair: pick(HAIR.length, seed + 2),
  long: k > 0.9 && noise(seed + 3) < 0.4,
  cloth: pick(6, seed + 4),
  rest: noise(seed + 5) < 0.4,
  hat: noise(seed + 6),
})

type Cmd = string | Pt
const R = (rd: Rider) => 1.05 * rd.k
// Contorno em unidades do raio da cabeça de rd, espelhado por m (o lado para onde ele olha).
const trace = (rd: Rider, cmds: Cmd[], m = rd.face || 1) => cmds.map((c) => (typeof c === 'string' ? c : pt([rd.x + c[0] * R(rd) * m, rd.y + c[1] * R(rd)]))).join(' ')
const both = (rd: Rider, cmds: Cmd[]) => trace(rd, cmds, 1) + trace(rd, cmds, -1)
// Oval em unidades da cabeça (u espelhado pelo rosto).
const blot = (rd: Rider, u: number, v: number, rx: number, ry = rx) => oval(rd.x + u * R(rd) * (rd.face || 1), rd.y + v * R(rd), rx * R(rd), ry * R(rd))
// Fundo do tronco em unidades da cabeça: um pouco abaixo do parapeito, escondido por ele.
const bottom = (rd: Rider, sill: number) => (sill + 1.4 - rd.y) / R(rd)

/*
 * Cada parte do corpo sai num caminho à parte da vizinha que a cobre: juntas num caminho só, formas sobrepostas de
 * sentidos opostos (o espelho do perfil inverte o sentido) se anulam e abrem buracos no rosto.
 */
const neckOf = (rd: Rider) => trace(rd, rd.face ? ['M', [-0.5, 0.5], 'L', [0.25, 0.55], 'L', [0.3, 1.5], 'L', [-0.48, 1.5], 'Z'] : ['M', [-0.36, 0.55], 'L', [0.36, 0.55], 'L', [0.4, 1.5], 'L', [-0.4, 1.5], 'Z'])
const skullOf = (rd: Rider) => blot(rd, 0, 0, rd.face ? 0.92 : 0.86, 1)
// Nariz de perfil; de frente, as orelhas.
const featuresOf = (rd: Rider) => rd.face
  ? trace(rd, ['M', [0.82, -0.18], 'L', [1.2, 0.24], 'L', [0.84, 0.5], 'Z'])
  : both(rd, ['M', [0.8, -0.1], 'Q', [1.08, -0.05], [1.02, 0.3], 'Q', [0.95, 0.5], [0.8, 0.42], 'Z'])
const hairOf = (rd: Rider) => {
  if (!rd.face) return trace(rd, ['M', [-0.96, 0.2], 'Q', [-1.1, -1.32], [0, -1.18], 'Q', [1.1, -1.32], [0.96, 0.2], 'Q', [0.75, -0.48], [0, -0.55], 'Q', [-0.75, -0.48], [-0.96, 0.2], 'Z'])
  const nape: Pt[] = rd.long ? [[-0.78, 2.2], [-0.12, 1.5]] : [[-0.7, 0.8], [-0.2, 0.3]]
  return trace(rd, ['M', [0.72, -0.62], 'Q', [0.1, -1.38], [-0.82, -0.78], 'Q', [-1.25, 0.05], nape[0], 'L', nape[1], 'Q', [0.05, -0.38], [0.72, -0.62], 'Z'])
}
// Mechas compridas: dos lados de quem está de frente, a franja de quem está de perfil.
const locksOf = (rd: Rider) => {
  if (!rd.long) return ''
  return rd.face
    ? trace(rd, ['M', [0.72, -0.62], 'Q', [1.0, -0.3], [0.9, 0.05], 'L', [0.55, -0.35], 'Z'])
    : both(rd, ['M', [-0.96, 0], 'Q', [-1.25, 1.2], [-1.05, 2.25], 'L', [-0.62, 1.95], 'Q', [-0.8, 0.9], [-0.7, 0.15], 'Z'])
}
const torsoOf = (rd: Rider, sill: number) => {
  const B = bottom(rd, sill)
  return rd.face
    ? trace(rd, ['M', [-1.6, B], 'L', [-1.6, 2.1], 'Q', [-1.55, 1.3], [-0.6, 1.28], 'L', [0.45, 1.3], 'Q', [1.2, 1.4], [1.25, 2.4], 'L', [1.3, B], 'Z'])
    : trace(rd, ['M', [-2.05, B], 'L', [-2.08, 2.05], 'Q', [-2, 1.32], [-1.05, 1.28], 'L', [1.05, 1.28], 'Q', [2, 1.32], [2.08, 2.05], 'L', [2.05, B], 'Z'])
}
// Volume do braço junto ao corpo, mais escuro que o tronco: de perfil o braço inteiro, de frente as cavas.
const armShade = (rd: Rider, sill: number) => {
  const B = bottom(rd, sill)
  return rd.face
    ? trace(rd, ['M', [-0.95, 1.5], 'Q', [-0.2, 1.38], [0.12, 2.2], 'L', [0.2, B], 'L', [-0.9, B], 'Z'])
    : both(rd, ['M', [-2.08, 2.05], 'Q', [-2, 1.4], [-1.4, 1.32], 'Q', [-1.55, 2.4], [-1.5, B], 'L', [-2.05, B], 'Z'])
}
const scarfOf = (rd: Rider) => rd.face
  ? trace(rd, ['M', [-0.62, 0.92], 'L', [0.55, 1.02], 'L', [0.62, 1.82], 'L', [-0.72, 1.72], 'Z']) + trace(rd, ['M', [0.36, 1.6], 'L', [0.9, 1.7], 'L', [1, 3.5], 'L', [0.48, 3.4], 'Z'])
  : trace(rd, ['M', [-0.95, 1.02], 'Q', [0, 1.62], [0.95, 1.02], 'L', [1.08, 1.78], 'Q', [0, 2.38], [-1.08, 1.78], 'Z']) + trace(rd, ['M', [0.28, 1.9], 'L', [0.86, 1.9], 'L', [0.78, 3.7], 'L', [0.22, 3.6], 'Z'])
const collarOf = (rd: Rider) => rd.face
  ? trace(rd, ['M', [-0.7, 1.15], 'Q', [0, 1.05], [0.6, 1.25], 'L', [0.45, 1.75], 'L', [-0.7, 1.65], 'Z'])
  : trace(rd, ['M', [-1.3, 1.25], 'Q', [0, 2.2], [1.3, 1.25], 'L', [1.1, 1.0], 'Q', [0, 1.7], [-1.1, 1.0], 'Z'])
// Gola de camisa branca (primavera) e o decote da camiseta (verão), só de frente.
const shirtOf = (rd: Rider) => trace(rd, ['M', [-0.62, 1.22], 'L', [0, 1.95], 'L', [0.62, 1.22], 'L', [0.22, 1.3], 'L', [0, 1.62], 'L', [-0.22, 1.3], 'Z'])
const vneckOf = (rd: Rider) => trace(rd, ['M', [-0.46, 1.26], 'Q', [0, 1.95], [0.46, 1.26], 'Z'])
// Chapéus: a copa (gorro, palha, boné), depois a aba, o pompom ou a boina por cima e, por fim, as faixas.
const beanieOf = (rd: Rider) => trace(rd, ['M', [-1.04, -0.15], 'Q', [-1.12, -1.55], [0.05, -1.5], 'Q', [1.12, -1.55], [1.04, -0.15], 'Z'])
const beanieBand = (rd: Rider) => trace(rd, ['M', [-1.07, -0.12], 'L', [1.07, -0.12], 'L', [1.05, -0.62], 'L', [-1.05, -0.62], 'Z'])
const pompom = (rd: Rider) => blot(rd, 0, -1.62, 0.36)
const crownOf = (rd: Rider) => trace(rd, ['M', [-0.92, -0.6], 'Q', [-0.95, -1.75], [0, -1.7], 'Q', [0.95, -1.75], [0.92, -0.6], 'Z'])
const brimOf = (rd: Rider) => blot(rd, rd.face ? 0.25 : 0, -0.6, 2, 0.32)
const strawBand = (rd: Rider) => trace(rd, ['M', [-0.93, -0.62], 'L', [0.93, -0.62], 'L', [0.94, -0.92], 'L', [-0.94, -0.92], 'Z'])
const capOf = (rd: Rider) => trace(rd, ['M', [-1, -0.35], 'Q', [-1.08, -1.5], [0, -1.45], 'Q', [1.08, -1.5], [1, -0.35], 'Z'])
const visorOf = (rd: Rider) => (rd.face ? '' : blot(rd, 0, -0.32, 1.1, 0.26))
const peakOf = (rd: Rider) => (rd.face ? trace(rd, ['M', [0.5, -0.55], 'L', [1.8, -0.45], 'L', [1.65, -0.28], 'L', [0.4, -0.3], 'Z']) : '')
const beretOf = (rd: Rider) => blot(rd, -0.15, -0.95, 1.15, 0.45)

// Antebraço sobre o parapeito: o de perfil apoia um só, para fora; o debruçado de frente, os dois, mãos juntas.
const forearms = (rd: Rider, sill: number) => {
  const { x, k, face } = rd
  const y = sill - 0.55
  if (face) return capsule([x - face * 0.3, y], [x + face * 2.1 * k, y - 0.05], 0.45 * k, 0.4 * k)
  const arm = (side: number) => capsule([x + side * 2 * k, y - 0.1], [x + side * 0.5 * k, y + 0.05], 0.5 * k, 0.42 * k)
  return rd.pose === 'wave' ? arm(-1) : arm(1) + arm(-1)
}
const handsOnSill = (rd: Rider, sill: number) => {
  const { x, k, face } = rd
  const y = sill - 0.5
  if (face) return oval(x + face * 2.5 * k, y, 0.44 * k, 0.36 * k)
  const hand = (side: number) => oval(x + side * 0.3 * k, y + 0.05, 0.46 * k, 0.36 * k)
  return rd.pose === 'wave' ? hand(-1) : hand(-1) + hand(1)
}
// Quem fotografa segura a câmera diante do rosto, cotovelos abertos.
const photoArms = (rd: Rider) => both(rd, ['M', [-2.0, 3.2], 'L', [-1.25, 0.55], 'L', [-0.75, 0.65], 'L', [-1.35, 3.3], 'Z'])
const camera = (rd: Rider) => trace(rd, ['M', [-1.25, -0.5], 'L', [-0.6, -0.5], 'L', [-0.45, -0.8], 'L', [0.25, -0.8], 'L', [0.4, -0.5], 'L', [1.25, -0.5], 'L', [1.25, 0.85], 'L', [-1.25, 0.85], 'Z'])
const lens = (rd: Rider) => blot(rd, 0.1, 0.2, 0.52)
const photoHands = (rd: Rider) => blot(rd, -1.3, 0.3, 0.4, 0.5) + blot(rd, 1.3, 0.3, 0.4, 0.5)
// O braço que acena sai do ombro para cima; anima em volta do ombro (base do braço).
const waveArm = (rd: Rider) => capsule([rd.x + 1.5 * R(rd), rd.y + 1.9 * R(rd)], [rd.x + 2.3 * R(rd), rd.y - 2.2 * R(rd)], 0.42 * R(rd), 0.36 * R(rd))
const waveHand = (rd: Rider) => blot(rd, 2.35, -2.6, 0.42, 0.52)
// Pernas de quem está no The Rich, vistas pela grade de baixo: a coxa no banco e a canela até o piso.
const legsOf = (rd: Rider, seat: number, floor: number) => {
  const { x, face, k } = rd
  if (!face) return capsule([x - 0.75 * k, seat], [x - 0.8 * k, floor - 0.4], 0.62 * k, 0.5 * k) + capsule([x + 0.75 * k, seat], [x + 0.8 * k, floor - 0.4], 0.62 * k, 0.5 * k)
  return capsule([x - face * 0.6, seat], [x + face * 3 * k, seat - 0.1], 0.8 * k, 0.65 * k) + capsule([x + face * 3 * k, seat - 0.1], [x + face * 3.3 * k, floor - 0.5], 0.6 * k, 0.48 * k)
}
const shoesOf = (rd: Rider, floor: number) => {
  const { x, face, k } = rd
  return face ? oval(x + face * 3.75 * k, floor - 0.4, 0.95 * k, 0.42 * k) : oval(x - 0.85 * k, floor - 0.4, 0.55 * k, 0.4 * k) + oval(x + 0.85 * k, floor - 0.4, 0.55 * k, 0.4 * k)
}

type Layers = [string, string][]
type Palette = ReturnType<typeof palette>
// Junta caminhos por cor, na ordem em que cada cor aparece pela primeira vez.
const palette = () => {
  const m = new Map<string, string>()
  return { add: (c: string, d: string) => void (d && m.set(c, (m.get(c) ?? '') + d)), list: (): Layers => [...m] }
}
const layers = (n: number) => Array.from({ length: n }, palette)
const flat = (ps: Palette[]) => ps.flatMap((p) => p.list())
const SEASONS4 = [0, 1, 2, 3] as const

/*
 * Uma leva de passageiros pronta para pintar: heads é comum às estações; under (troncos), over (golas, cachecóis,
 * chapéus, câmeras) e sill (antebraços e mãos no parapeito, por cima da carroceria) vêm um por estação. dim escurece os
 * do fundo, vistos pelo corredor e do outro lado.
 */
function crowd(list: Rider[], sill: number, dim = 1) {
  const tone = (c: string) => (dim === 1 ? c : shade(c, dim))
  const heads = layers(5)
  const under = SEASONS4.map(() => layers(2))
  const over = SEASONS4.map(() => layers(9))
  const sills = SEASONS4.map(() => layers(2))
  list.forEach((rd) => {
    const skin = tone(SKIN[rd.skin])
    const [neck, skull, features, hair, locks] = heads
    neck.add(skin, neckOf(rd))
    skull.add(skin, skullOf(rd))
    features.add(skin, featuresOf(rd))
    hair.add(tone(HAIR[rd.hair]), hairOf(rd))
    locks.add(tone(HAIR[rd.hair]), locksOf(rd))
    SEASONS4.forEach((s) => {
      const cloth = CLOTH[s][rd.cloth]
      const [body, arms] = under[s]
      const [wear, crowns, brims, bands, peaks, gear, camBody, camLens, hands] = over[s]
      body.add(tone(cloth), torsoOf(rd, sill))
      arms.add(tone(shade(cloth, 0.8)), armShade(rd, sill))
      if (s === 0 && !rd.face && rd.cloth !== 4) wear.add(tone(COLLAR), shirtOf(rd))
      if (s === 1 && !rd.face) wear.add(skin, vneckOf(rd))
      if (s === 2 && rd.hat < 0.35) wear.add(tone(shade(cloth, 1.25)), collarOf(rd))
      if (s === 3) wear.add(rd.hat < 0.6 ? tone(SCARF[pick(SCARF.length, rd.seed + 7)]) : tone(shade(cloth, 1.3)), rd.hat < 0.6 ? scarfOf(rd) : collarOf(rd))
      if (s === 3 && rd.hat < 0.5) {
        const c = BEANIE[pick(BEANIE.length, rd.seed + 8)]
        crowns.add(tone(c), beanieOf(rd))
        bands.add(tone(shade(c, 0.78)), beanieBand(rd))
        if (rd.hat < 0.22) brims.add(tone(shade(c, 1.15)), pompom(rd))
      }
      if (s === 1 && rd.hat < 0.28) {
        crowns.add(tone(STRAW), crownOf(rd))
        brims.add(tone(shade(STRAW, 1.06)), brimOf(rd))
        bands.add(tone('#7A3A2A'), strawBand(rd))
      } else if (s === 1 && rd.hat < 0.42) {
        const c = CAP[pick(CAP.length, rd.seed + 9)]
        crowns.add(tone(c), capOf(rd))
        brims.add(tone(c), visorOf(rd))
        peaks.add(tone(c), peakOf(rd))
      }
      if (s === 2 && rd.hat > 0.8) brims.add(tone(BERET[pick(BERET.length, rd.seed + 10)]), beretOf(rd))
      const sleeve = s === 1 ? skin : tone(shade(cloth, 0.9))
      if (rd.pose === 'photo') {
        gear.add(sleeve, photoArms(rd))
        camBody.add(tone('#1C1C20'), camera(rd))
        camLens.add(tone('#3E444C'), lens(rd))
        hands.add(s === 3 && rd.hat < 0.5 ? tone(GLOVE) : skin, photoHands(rd))
      }
      if (rd.pose === 'lean' || rd.pose === 'wave' || (rd.pose === 'sit' && rd.rest)) {
        sills[s][0].add(sleeve, forearms(rd, sill))
        sills[s][1].add(skin, handsOnSill(rd, sill))
      }
    })
  })
  return { heads: flat(heads), under: under.map(flat), over: over.map(flat), sill: sills.map(flat) }
}
type Crowd = ReturnType<typeof crowd>

/*
 * Quem vai em cada janela de vagão fechado: os bancos de quatro põem dois de perfil, frente a frente, um de cada lado da
 * janela; às vezes alguém debruçado, quem fotografa o rio ou a criança ajoelhada no banco, acenando. Atrás, pelo
 * corredor e do outro lado, cabeças mais escuras contra a janela de lá.
 */
function seat(bays: Pt[], sill: number, seed: number, special: Record<number, Pose>) {
  const near: Rider[] = []
  const back: Rider[] = []
  bays.forEach(([a, b], i) => {
    const k = seed + i * 31
    const c = (a + b) / 2
    const r = noise(k)
    const pose = special[i] ?? (r < 0.12 ? undefined : r < 0.7 ? 'sit' : r < 0.86 ? 'lean' : 'photo')
    if (noise(k + 9) < 0.6) back.push(rider(c + (noise(k + 10) - 0.5) * 5, sill - 2.1, pick(3, k + 11) - 1, 'sit', k + 12, 0.9))
    if (pose === 'sit') {
      if (noise(k + 1) < 0.88) near.push(rider(a + 2.6, sill - 3, 1, 'sit', k + 20))
      if (noise(k + 2) < 0.8) near.push(rider(b - 2.6, sill - 3, -1, 'sit', k + 40))
    } else if (pose === 'wave') {
      near.push(rider(a + 2.6, sill - 3, 1, 'sit', k + 20))
      near.push(rider(c + 2, sill - 2.6, 0, 'wave', k + 60, 0.74))
    } else if (pose) near.push(rider(c + (noise(k + 3) - 0.5) * 2, sill - (pose === 'photo' ? 4.4 : 3.3), 0, pose, k + 20, 1.06))
  })
  return { near, back }
}

// Teto em arco baixo visto de lado: reto no meio e arredondado nas pontas; roofAt dá a altura dele em x.
const roofOf = (x0: number, x1: number) => `M${f(x0 - 0.5)} -32.6V-33.8Q${f(x0 - 0.5)} ${ROOF} ${f(x0 + 2.4)} ${ROOF}H${f(x1 - 2.4)}Q${f(x1 + 0.5)} ${ROOF} ${f(x1 + 0.5)} -33.8V-32.6Z`
const roofAt = (x: number, x0: number, x1: number) => ROOF + 2 * Math.max(0, (x0 + 2.4 - x) / 2.9, (x - x1 + 2.4) / 2.9) ** 2
// Respiro redondo (cogumelo) e a chaminé do fogareiro a carvão que aquece o vagão no inverno.
const vent = (x: number) => `M${f(x - 1.5)} ${ROOF}C${f(x - 1.5)} -37.3 ${f(x + 1.5)} -37.3 ${f(x + 1.5)} ${ROOF}Z` + box(x - 1.7, ROOF + 0.15, x + 1.7, ROOF - 0.25)
const stack = (x: number) => box(x - 0.42, -39.2, x + 0.42, ROOF) + box(x - 0.65, -36.6, x + 0.65, ROOF) + shape([[x - 1.6, -39.1], [x - 0.5, -39.9], [x + 0.5, -39.9], [x + 1.6, -39.1], [x + 1.6, -38.8], [x - 1.6, -38.8]])

/*
 * Neve. cap cobre uma borda horizontal com um beiço ondulado que afina nas pontas; roofSnow segue o arco do teto e
 * deixa os respiros furarem a camada.
 */
const cap = (x0: number, x1: number, y: number, h: number, seed: number) => {
  const n = Math.max(3, Math.round((x1 - x0) / 1.3))
  const top = Array.from({ length: n + 1 }, (_, i): Pt => [lerp(x0, x1, i / n), y - h * (0.55 + 0.45 * noise(seed + i)) * Math.min(1, Math.sin((Math.PI * i) / n) * 3)])
  return shape([[x0 - 0.2, y + 0.3], ...top, [x1 + 0.2, y + 0.3]])
}
const roofSnow = (x0: number, x1: number, seed: number) => {
  const n = Math.round((x1 - x0) / 1.2)
  const xs = Array.from({ length: n + 1 }, (_, i) => lerp(x0 - 0.6, x1 + 0.6, i / n))
  const top = xs.map((x, i): Pt => [x, roofAt(x, x0, x1) - (0.7 + 0.55 * noise(seed + i)) * Math.min(1, (Math.min(i, n - i) + 0.4) / 2)])
  return shape([...top, ...xs.map((x): Pt => [x, roofAt(x, x0, x1) + 0.35]).reverse()])
}

/*
 * Truque de carga (TR209) dos vagões: o quadro fundido com a janela do meio, onde a travessa apoia nas molas, as caixas
 * de graxa na frente de cada roda e as rodas de disco, com marcas de desgaste que giram junto.
 */
function bogie(c: number) {
  const ax = [c - 8, c + 8]
  return {
    axles: ax,
    frame: shape([[c - 10.6, -6.6], [c - 10.1, -8.4], [c + 10.1, -8.4], [c + 10.6, -6.6], [c + 9.4, -6.2], [c + 3.8, -7.2], [c - 3.8, -7.2], [c - 9.4, -6.2]]) +
      shape([[ax[0] + 1.5, -2.7], [c - 3.8, -2.0], [c + 3.8, -2.0], [ax[1] - 1.5, -2.7], [ax[1] - 1.5, -3.7], [c + 3.4, -3.2], [c - 3.4, -3.2], [ax[0] + 1.5, -3.7]]) +
      box(c - 4.2, -8.4, c - 3.2, -2.0) + box(c + 3.2, -8.4, c + 4.2, -2.0) +
      ax.map((x) => rbox(x - 1.75, -6.2, x + 1.75, -2.5, 0.45)).join(''),
    bolster: box(c - 3.2, -7.6, c + 3.2, -6.3),
    springs: [-2, 0, 2].map((dx) => coil(c + dx, -6.3, -3.3, 1.3, 3)).join(''),
    lids: ax.map((x) => oval(x, -4.35, 1.05)).join(''),
    bolts: ax.map((x) => [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].map(([dx, dy]) => oval(x + dx, -4.35 + dy, 0.13)).join('')).join(''),
    lit: hl(c - 10, c + 10, -8.2) + ax.map((x) => hl(x - 1.5, x + 1.5, -6.0)).join(''),
    rods: hl(c - 12, c + 12, -1.6) + `M${f(c - 4)} -5.2L${f(ax[0] + 4.6)} -3.2M${f(c + 4)} -5.2L${f(ax[1] - 4.6)} -3.2`,
    shoes: ax.map((x) => `M${f(x - 3.9)} -6.6Q${f(x - 5.1)} -4.3 ${f(x - 3.9)} -2.0`).join(''),
    snow: cap(c - 10.1, c + 10.1, -8.4, 0.7, c) + ax.map((x) => cap(x - 1.7, x + 1.7, -6.2, 0.45, x)).join(''),
  }
}
type Bogie = ReturnType<typeof bogie>

// Marcas no disco da roda (o que se vê girar): desgaste claro e ferrugem, fora do centro.
const WHEEL_MARKS = {
  light: [0, 120, 240].map((a) => oval(2.6 * Math.cos((a * Math.PI) / 180), 2.6 * Math.sin((a * Math.PI) / 180), 0.32, 0.22)).join(''),
  rust: `M-0.4 -3.2Q0.8 -3.5 1.7 -2.8L1.4 -2.4Q0.6 -2.9 -0.3 -2.7Z` + oval(-2.2, 1.6, 0.45, 0.3),
}

/*
 * Estrado e cabeceiras, iguais em todos os vagões: a longarina preta, as travessas, os engates automáticos (o da
 * esquerda vai até o do vizinho, no meio do vão), a mangueira do freio e o cabo de comando pendurados até o vizinho (o
 * maquinista do SK200 comanda a DE10 lá atrás) e as torneiras vermelhas.
 */
const LINK = {
  sole: box(E0, SKIRT, E1, SOLE),
  ends: box(E0 - 0.9, -11.8, E0, -7.6) + box(E1, -11.8, E1 + 0.9, -7.6),
  couplers: box(E1 + 0.9, -9.3, -1.6, -8.1) + shape([[-1.8, -10.2], [0, -10.2], [0, -7], [-1.8, -7]]) +
    box(-138.2, -9.3, E0 - 0.9, -8.1) + shape([[-140, -10.2], [-138.2, -10.2], [-138.2, -7], [-140, -7]]),
  knuckles: hl(-1.2, 0, -8.6) + hl(-140, -138.8, -8.6),
  hose: `M${E0 - 0.6} -8.4C-134.6 -4.4 -137.6 -4.4 -139 -6.6C-140.4 -4.4 -142.8 -4.6 -143.4 -8.4`,
  cable: `M${E0 - 0.4} -12.8C-134.6 -9.6 -141.4 -9.6 -143.6 -12.8`,
  cocks: box(E0 - 1.3, -8.8, E0 - 0.5, -8.1) + box(-144, -8.8, -143.2, -8.1),
}

function Link() {
  return (
    <>
      <path d={LINK.sole} fill={IRON} />
      <path d={LINK.ends} fill={IRON} />
      <path d={LINK.couplers} fill="#2A2A2C" />
      <path d={LINK.knuckles} stroke="#5A5856" strokeWidth={0.25} />
      <path d={LINK.hose} fill="none" stroke="#141414" strokeWidth={0.55} />
      <path d={LINK.cable} fill="none" stroke="#18181A" strokeWidth={0.65} />
      <path d={LINK.cocks} fill="#B02A20" />
    </>
  )
}

// Carroceria dos vagões fechados, pronta para pintar: tudo é calculado uma vez, no módulo.
// Encosto de banco de madeira visto de lado, com o cabeçote arredondado; os bancos ficam aos pares, de frente um para o outro.
const seatBack = (x: number) => `M${f(x - 0.5)} ${SILL}V-24.3Q${f(x - 0.5)} -25.1 ${f(x)} -25.1Q${f(x + 0.5)} -25.1 ${f(x + 0.5)} -24.3V${SILL}Z`
function build(spec: Spec) {
  const { windows, door, seed, special, cab } = spec
  const state = windows.map((_, i) => {
    const r = noise(seed + i * 5.7)
    return special[i] ? 'open' : r < 0.55 ? 'open' : r < 0.8 ? 'upper' : 'closed'
  })
  const { near, back } = seat(windows, SILL, seed, special)
  const cabWin: Pt[] = cab ? [[-21.2, -30.6], [-10.4, -24.6]] : []
  const holes = windows.map(([a, b]) => box(a + 0.7, FAR, b - 0.7, SILL)).join('')
  const pane = (a: number, b: number, y0: number, y1: number) => box(a + 0.5, y0, b - 0.5, y1)
  // Reflexo do céu no vidro: duas faixas inclinadas a partir da borda esquerda da vidraça.
  const glare = (a: number, y0: number, y1: number) => shape([[a + 1.4, y0], [a + 3.4, y0], [a + 1.2 + (y1 - y0) * 0.1, y1], [a + 0.6, y1]]) + shape([[a + 4.2, y0], [a + 4.8, y0], [a + 3.4, y1], [a + 3.0, y1]])
  const glass = windows.map(([a, b], i) => (state[i] === 'closed' ? pane(a, b, TOP + 0.5, SILL - 0.4) : state[i] === 'upper' ? pane(a, b, TOP + 0.5, -25) : '')).join('')
  const glassGlare = windows.map(([a], i) => (state[i] === 'closed' ? glare(a, TOP + 0.5, SILL - 0.4) : state[i] === 'upper' ? glare(a, TOP + 0.5, -25) : '')).join('')
  // No inverno fecham-se os vidros, menos onde alguém está debruçado, fotografando ou acenando.
  const cold = windows.map(([a, b], i) => (state[i] !== 'closed' && !special[i] ? pane(a, b, TOP + 0.5, SILL - 0.4) : '')).join('')
  const coldGlare = windows.map(([a], i) => (state[i] !== 'closed' && !special[i] ? glare(a, TOP + 0.5, SILL - 0.4) : '')).join('')
  const rails = windows.map(([a, b], i) => (state[i] === 'open' ? '' : box(a + 0.5, -25.2, b - 0.5, -24.6))).join('')
  const coldRails = windows.map(([a, b], i) => (state[i] !== 'closed' && !special[i] ? box(a + 0.5, -25.2, b - 0.5, -24.6) : '')).join('')
  const [d0, d1] = door
  const doorLeft = d0 < -60
  const lamps = windows.filter((_, i) => i % 2 === 0).map(([a, b]) => (a + b) / 2)
  const ventsX = [0.16, 0.4, 0.66, 0.9].map((t) => lerp(E0, E1, t))
  const stoveX = lerp(E0, E1, 0.53)
  const plateY = cab ? -20.6 : -21.6
  return {
    spec,
    stoveX,
    inside: windows.map(([a, b]) => box(a, TOP, b, SILL)).join('') + holes,
    farPane: windows.map(([a, b]) => box(a + 0.7, FAR, b - 0.7, FAR + 1.3)).join(''),
    farCold: holes,
    lampCords: lamps.map((x) => vl(x, TOP, -28.9)).join(''),
    // Bagageiro de tela na parede de lá, logo acima das janelas do outro lado.
    rack: windows.map(([a, b]) => hl(a + 0.7, b - 0.7, -27.5)).join(''),
    net: windows.map(([a, b]) => box(a + 0.7, -27.4, b - 0.7, -27)).join(''),
    seatBacks: windows.map(([a, b]) => seatBack(a + 1.2) + seatBack(b - 1.2)).join(''),
    seatLit: windows.map(([a, b]) => vl(a + 0.85, -24.4, SILL) + vl(b - 1.55, -24.4, SILL)).join(''),
    grips: windows.map(([a, b]) => hl(a + 0.8, a + 1.6, -25.3) + hl(b - 1.6, b - 0.8, -25.3)).join(''),
    // Persiana enrolada no alto de cada janela; no verão algumas descem até a metade contra o sol.
    rolls: windows.map(([a, b]) => box(a + 0.5, TOP + 0.3, b - 0.5, TOP + 0.95)).join(''),
    shades: windows.filter((_, i) => !special[i] && noise(seed + i * 3.3) < 0.5).map(([a, b]) => box(a + 0.5, TOP + 0.95, b - 0.5, -26.2)).join(''),
    pulls: windows.filter((_, i) => !special[i] && noise(seed + i * 3.3) < 0.5).map(([a, b]) => hl(a + 0.5, b - 0.5, -26.15)).join(''),
    bulbs: lamps.map((x) => oval(x, -28.55, 0.42)).join(''),
    lamps,
    back: crowd(back, SILL, 0.62),
    near: crowd(near, SILL),
    wavers: near.filter((rd) => rd.pose === 'wave'),
    body: box(E0, BOARD, E1, SILL) + windows.map(([a, b]) => box(a, TOP, b, SILL)).join('') + (cab ? box(cabWin[0][0], cabWin[0][1], cabWin[1][0], cabWin[1][1]) : ''),
    belt: box(E0, SILL, E1, BELT),
    beltLit: hl(E0, E1, SILL + 0.12),
    yellow: box(E0, BELT, E1, SKIRT),
    grime: box(E0, -12.6, E1, SKIRT),
    panels: spec.panels.map(([a, b]) => box(a + 0.35, BELT + 0.5, b - 0.35, SKIRT - 0.5)).join(''),
    deco: spec.panels.map(([a, b]) => spec.deco(a, b)),
    // Rebites da testeira e da barra de baixo e as emendas das chapas nos pilares.
    rivets: each(Math.floor((E1 - E0) / 1.6), (i) => oval(E0 + 0.8 + i * 1.6, BOARD + 0.45, 0.12) + oval(E0 + 0.8 + i * 1.6, SKIRT - 0.3, 0.12)),
    seams: windows.slice(1).filter((_, i) => i % 2 === 0).map(([a]) => vl(a - 1.55, BOARD + 0.3, SILL)).join('') + vl(E0 + 0.4, BOARD, SKIRT) + vl(E1 - 0.4, BOARD, SKIRT),
    head: windows.map(([a, b]) => box(a, TOP, b, TOP + 0.7)).join(''),
    jamb: windows.map(([a]) => box(a, TOP, a + 0.45, SILL)).join(''),
    frames: windows.map(([a, b]) => box(a + 0.25, TOP + 0.25, b - 0.25, SILL - 0.15)).join(''),
    sashes: windows.map(([a, b], i) => (state[i] === 'open' ? box(a + 0.5, SILL - 1, b - 0.5, SILL - 0.35) : '')).join(''),
    sashLit: windows.map(([a, b], i) => (state[i] === 'open' ? hl(a + 0.6, b - 0.6, SILL - 0.9) : '')).join(''),
    glass,
    glassGlare,
    rails,
    cold,
    coldGlare,
    coldRails,
    door: box(d0, -30.2, d1, SKIRT - 0.6),
    doorEdge: box(d0 + 0.3, -29.9, d1 - 0.3, SKIRT - 0.9) + hl(d0 + 0.3, d1 - 0.3, -21.4),
    doorWin: box(d0 + 1.3, -28.8, d1 - 1.3, -23.2),
    doorGlare: glare(d0 + 1.3, -28.8, -23.2),
    handle: doorLeft ? box(d1 - 1.4, -19.2, d1 - 0.95, -16.4) : box(d0 + 0.95, -19.2, d0 + 1.4, -16.4),
    grab: (doorLeft ? vl(d1 + 0.7, -12.6, -27.4) : vl(d0 - 0.7, -12.6, -27.4)) + vl(E0 - 0.45, -12.6, -27.6) + vl(E1 + 0.45, -12.6, -27.6),
    grabTicks: [E0 - 0.45, E1 + 0.45, doorLeft ? d1 + 0.7 : d0 - 0.7].map((x) => hl(x - 0.5, x + 0.5, -13) + hl(x - 0.5, x + 0.5, -27)).join(''),
    step: box(d0 + 0.4, -8.4, d1 - 0.4, -7.5) + vl(d0 + 1, SKIRT, -8.4) + vl(d1 - 1, SKIRT, -8.4),
    stepLit: hl(d0 + 0.4, d1 - 0.4, -8.3),
    label: { x: doorLeft ? -120.6 : -124.4, y: -30.3 },
    plate: { x: spec.plate, y: plateY },
    cabWin,
    roof: roofOf(E0, cab ? -2.1 : E1),
    roofLit: hl(E0 + 2.4, (cab ? -2.1 : E1) - 2.4, ROOF + 0.3),
    gutter: hl(E0 - 0.5, (cab ? -2.1 : E1) + 0.5, -32.8),
    vents: ventsX.map(vent).join('') + stack(stoveX),
    ventLit: ventsX.map((x) => `M${f(x - 0.9)} -36.3Q${f(x)} -36.9 ${f(x + 0.7)} -36.5`).join('') + vl(stoveX + 0.2, -39.4, -36.8),
    gear: rbox(-80, SOLE, -62, -5.9, 1.3) + rbox(-58, SOLE, -52, -6.3, 0.8) + box(-50, SOLE, -46, -6.8),
    gearLit: hl(-79, -63, -8.2) + hl(-57.5, -52.5, -8.2),
    rods: hl(-88, -40, -7.2) + `M-62 -7.2L-58 -6.6`,
    bogies: [bogie(-24), bogie(-112)],
    snow: roofSnow(E0, cab ? -2.1 : E1, seed) + windows.map(([a, b], i) => cap(a + 0.3, b - 0.3, SILL - 0.05, 0.55, seed + i * 9)).join('') +
      cap(d0 + 0.4, d1 - 0.4, -8.4, 0.5, seed + 3) + cap(E1 + 0.9, 0, -10.2, 0.4, seed + 5) + cap(-140, E0 - 0.9, -10.2, 0.4, seed + 6) +
      cap(E0 - 0.9, E0, -11.8, 0.4, seed + 7) + cap(E1, E1 + 0.9, -11.8, 0.4, seed + 8),
  }
}
type CarArt = ReturnType<typeof build>
const CARS = SPECS.map(build)

/*
 * Cabine de comando do SK200-1, na ponta dianteira: a janela lateral do maquinista, ele de quepe e luvas brancas no
 * controlador e, de viés, a face da frente com o para-brisa, o limpador, o farol e a buzina no teto.
 */
const DRIVER = rider(-14.4, -26.4, 1, 'sit', 900)
const CAB = {
  inside: box(-21.2, -30.6, -10.4, -24.6),
  stand: box(-12.2, -26.2, -10.4, -24.6) + box(-11.6, -27.4, -11.1, -26.2),
  uniform: trace(DRIVER, ['M', [-1.6, 4], 'L', [-1.6, 2.1], 'Q', [-1.55, 1.3], [-0.6, 1.28], 'L', [0.45, 1.3], 'Q', [1.2, 1.4], [1.25, 2.4], 'L', [1.3, 4], 'Z']),
  sleeve: trace(DRIVER, ['M', [-0.4, 1.6], 'Q', [0.6, 1.8], [1.6, 2.1], 'L', [2.0, 2.6], 'L', [1.4, 2.8], 'Q', [0.4, 2.5], [-0.5, 2.4], 'Z']),
  glove: oval(-12.0, -23.6, 0.5, 0.4),
  neck: neckOf(DRIVER),
  skull: skullOf(DRIVER),
  nose: featuresOf(DRIVER),
  cap: trace(DRIVER, ['M', [-1.02, -0.3], 'Q', [-1.0, -1.45], [0.1, -1.42], 'Q', [1.0, -1.4], [1.02, -0.4], 'Z']) + trace(DRIVER, ['M', [0.6, -0.45], 'L', [1.65, -0.3], 'L', [1.5, -0.12], 'L', [0.5, -0.2], 'Z']),
  badge: oval(-13.95, -27.4, 0.26),
  frame: box(-20.95, -30.35, -10.65, -24.85),
  glass: box(-20.7, -30.1, -10.9, -25.1),
  glare: shape([[-19.4, -30.1], [-17.4, -30.1], [-19.4, -25.1], [-20.2, -25.1]]) + shape([[-16.2, -30.1], [-15.6, -30.1], [-17.2, -25.1], [-17.6, -25.1]]),
  face: box(E1, BOARD, -1.6, SKIRT),
  faceEdge: vl(E1 + 0.15, BOARD, SKIRT),
  windshield: box(-3.7, -30.4, -1.9, -23.6),
  wiper: 'M-2.1 -23.8L-3.3 -28.8',
  lamp: rbox(-2.7, -32.5, -0.9, -30.9, 0.3),
  lens: oval(-0.95, -31.7, 0.5, 0.62),
  markers: oval(-1.6, -13.4, 0.42),
  skirt: box(E1, SKIRT, -1.6, -8.9),
  horn: shape([[-10, -35.8], [-6, -36.1], [-4.6, -37.2], [-4.4, -36.8], [-4.4, -35.2], [-4.6, -34.9], [-6, -35.6], [-10, -35.4]]),
  hornLit: hl(-9.6, -6.2, -35.9),
  hose: `M${E1 + 0.5} -8.4C-3.8 -5.4 -2.4 -5.2 -2.4 -6.6`,
}

/*
 * SK300-1 "The Rich": corpo amarelo-alaranjado com pilares, friso de cima e cabeceiras vermelhos, sem vidro nenhum. A
 * lateral de baixo é uma grade escura; pelo vão aberto vê-se o forro com as claraboias, as lâmpadas nuas penduradas,
 * os bancos amarelos de madeira e as pessoas quase inteiras.
 */
const R_FRIEZE = -29.8
const R_BELT = -17
const R_RAIL = -15.8
const R_BOTTOM = -12.2
const R_SEAT = -15.6
const R_FLOOR = -11.6
const R_BAYS = split(-125.8, -10.2, 8)
const R_OPEN = R_BAYS.map(([p, q]): Pt => [p + 0.78, q - 0.78])
const R_POSTS = [R_BAYS[0][0], ...R_BAYS.map(([, q]) => q)]
const RICH = (() => {
  const near: Rider[] = []
  const back: Rider[] = []
  const special: Record<number, Pose> = { 2: 'wave', 5: 'photo', 6: 'lean' }
  R_OPEN.forEach(([a, b], i) => {
    const k = 700 + i * 29
    const c = (a + b) / 2
    if (noise(k + 9) < 0.7) back.push(rider(c + (noise(k + 10) - 0.5) * 6, -21.6, pick(3, k + 11) - 1, 'sit', k + 12, 0.9))
    if (special[i] === 'wave') {
      near.push(rider(a + 2.6, -22.9, 1, 'sit', k + 20))
      near.push(rider(c + 2.2, -21.2, 0, 'wave', k + 60, 0.74))
      return
    }
    if (special[i]) {
      near.push(rider(c, special[i] === 'photo' ? -25.4 : -23.6, 0, special[i], k + 20, 1.06))
      return
    }
    if (noise(k + 1) < 0.9) near.push(rider(a + 2.7, -22.9, 1, 'sit', k + 20))
    if (noise(k + 2) < 0.85) near.push(rider(b - 2.7, -22.9, -1, 'sit', k + 40))
  })
  const legs = palette()
  const shoes = palette()
  near.forEach((rd) => {
    const standing = rd.pose === 'photo' || rd.pose === 'lean'
    const floor = rd.pose === 'wave' ? R_SEAT - 0.2 : R_FLOOR
    legs.add(TROUSERS[pick(TROUSERS.length, rd.seed + 13)], standing ? legsOf(rd, R_RAIL, R_FLOOR) : legsOf(rd, rd.pose === 'wave' ? R_SEAT - 0.8 : R_SEAT, floor))
    shoes.add(pick(2, rd.seed + 14) ? '#2A2420' : '#E8E4DC', shoesOf(rd, floor))
  })
  const mesh = R_OPEN.map(([a, b]) => each(Math.floor((b - a) / 0.9), (i) => vl(a + 0.45 + i * 0.9, R_RAIL, R_BOTTOM)) + each(4, (i) => hl(a, b, R_RAIL + 0.75 + i * 0.75))).join('')
  const skylights = R_OPEN.map(([a, b]) => split(a + 0.4, b - 0.4, 3).map(([p, q]) => box(p + 0.3, -29.5, q - 0.3, -28.3)).join('')).join('')
  const lampX = R_OPEN.map(([a, b]) => (a + b) / 2)
  return {
    near: crowd(near, R_BELT),
    back: crowd(back, R_BELT, 0.62),
    wavers: near.filter((rd) => rd.pose === 'wave'),
    legs: legs.list(),
    shoes: shoes.list(),
    ceiling: R_OPEN.map(([a, b]) => box(a, R_FRIEZE, b, -28)).join(''),
    skylights,
    ribs: R_OPEN.map(([a, b]) => each(5, (i) => vl(lerp(a, b, i / 4), R_FRIEZE, -28))).join(''),
    farFrieze: R_OPEN.map(([a, b]) => box(a, -28, b, -26.9)).join(''),
    farPosts: R_POSTS.slice(1, -1).map((x) => box(x - 0.2, -26.9, x + 1, R_BELT)).join(''),
    lampX,
    benches: R_POSTS.map((x, i) => box(x - (i === 0 ? -0.2 : 0.75), -19.6, x + (i === R_POSTS.length - 1 ? -0.2 : 0.75), R_RAIL)).join(''),
    benchLit: R_POSTS.map((x) => hl(x - 0.7, x + 0.7, -19.45)).join(''),
    gloom: R_OPEN.map(([a, b]) => box(a, R_RAIL, b, R_BOTTOM)).join(''),
    seats: R_BAYS.map(([p, q]) => box(p + 0.8, R_SEAT, p + 5.4, R_SEAT + 0.6) + box(q - 5.4, R_SEAT, q - 0.8, R_SEAT + 0.6)).join(''),
    seatLegs: R_BAYS.map(([p, q]) => vl(p + 4.8, R_SEAT + 0.6, R_FLOOR) + vl(q - 4.8, R_SEAT + 0.6, R_FLOOR)).join(''),
    mesh,
    red: box(E0, BOARD, E1, R_FRIEZE) + box(E0, R_FRIEZE, R_OPEN[0][0], SKIRT) + box(R_OPEN[7][1], R_FRIEZE, E1, SKIRT) +
      R_POSTS.slice(1, -1).map((x) => box(x - 0.78, R_FRIEZE, x + 0.78, R_BELT)).join(''),
    redShade: R_POSTS.slice(1, -1).map((x) => box(x + 0.4, R_FRIEZE, x + 0.78, R_BELT)).join('') + box(E0, R_FRIEZE, E0 + 0.5, SKIRT),
    yellow: box(R_OPEN[0][0], R_BELT, R_OPEN[7][1], R_RAIL) + box(R_OPEN[0][0], R_BOTTOM, R_OPEN[7][1], SKIRT) +
      R_POSTS.slice(1, -1).map((x) => box(x - 0.55, R_RAIL, x + 0.55, R_BOTTOM)).join(''),
    trim: hl(R_OPEN[0][0], R_OPEN[7][1], R_BELT + 0.35) + hl(R_OPEN[0][0], R_OPEN[7][1], R_RAIL - 0.3) + hl(R_OPEN[0][0], R_OPEN[7][1], R_BOTTOM + 0.3),
    lit: hl(E0, E1, BOARD + 0.3) + hl(R_OPEN[0][0], R_OPEN[7][1], R_BELT + 0.1),
    rivets: each(Math.floor((E1 - E0) / 1.6), (i) => oval(E0 + 0.8 + i * 1.6, BOARD + 0.5, 0.12) + oval(E0 + 0.8 + i * 1.6, R_FRIEZE - 0.4, 0.12)),
    roof: roofOf(E0, E1),
    roofLit: hl(E0 + 2.4, E1 - 2.4, ROOF + 0.3),
    gutter: hl(E0 - 0.5, E1 + 0.5, -32.8),
    vents: [0.12, 0.88].map((t) => vent(lerp(E0, E1, t))).join(''),
    // Claraboias no teto: bolhas baixas de acrílico entre os respiros.
    bubbles: [0.25, 0.42, 0.58, 0.75].map((t) => {
      const x = lerp(E0, E1, t)
      return `M${f(x - 5.6)} ${ROOF}Q${f(x - 5.6)} -37 ${f(x - 4)} -37H${f(x + 4)}Q${f(x + 5.6)} -37 ${f(x + 5.6)} ${ROOF}Z`
    }).join(''),
    bubbleLit: [0.25, 0.42, 0.58, 0.75].map((t) => hl(lerp(E0, E1, t) - 3.6, lerp(E0, E1, t) + 1.4, -36.6)).join(''),
    grab: vl(E0 - 0.45, -12.6, -27.6) + vl(E1 + 0.45, -12.6, -27.6),
    bogies: [bogie(-24), bogie(-112)],
    snow: roofSnow(E0, E1, 77) + cap(R_OPEN[0][0], R_OPEN[7][1], R_BELT, 0.55, 78) + cap(E1 + 0.9, 0, -10.2, 0.4, 79) + cap(-140, E0 - 0.9, -10.2, 0.4, 80),
  }
})()

/*
 * DE10 1104, em coordenadas próprias (x = 0 no engate que empurra o The Rich, x = -142 na ponta de trás). O capô curto
 * fica para trás, a cabine vermelha fora do centro e o capô longo, com a chaminé logo à frente da cabine e o radiador
 * na ponta, encosta nos vagões. Embaixo o estrado preto com a faixa vermelha, o tanque de combustível e os truques
 * desiguais da DE10: o de três eixos sob a cabine e o capô curto, o de dois sob a ponta do capô longo.
 */
const DECK = -13.2
const DECK_LOW = -10.4
const HOOD_TOP = -29.2
const CAB_TOP = -TRAIN.cabHeight
const SHORT: Pt = [-134.6, -108]
const CABX: Pt = [-108, -82]
const LONG: Pt = [-82, -5.6]
const STACK: Pt = [-76.8, -33.6]
const SHORT_DOORS = [-128.4, -122, -115.4]
const LONG_DOORS = Array.from({ length: 7 }, (_, i) => -75.4 + i * 6.6)
const LOUVERS = [SHORT_DOORS[0] - 5, SHORT_DOORS[1], LONG_DOORS[0], LONG_DOORS[1], LONG_DOORS[4], LONG_DOORS[5]]

function truck(axles: number[]) {
  const [a, z] = [axles[0], axles[axles.length - 1]]
  const mids = axles.slice(1).map((x, i) => (x + axles[i]) / 2)
  return {
    axles,
    frame: shape([[a - 6.2, -8.4], [a - 5.6, -10.2], [z + 5.6, -10.2], [z + 6.2, -8.4], [z + 4.2, -7.8], ...mids.reverse().flatMap((m): Pt[] => [[m + 3, -7.8], [m, -6.8], [m - 3, -7.8]]), [a - 4.2, -7.8]]) +
      axles.map((x) => rbox(x - 1.7, -6.5, x + 1.7, -2.4, 0.4)).join(''),
    springs: axles.map((x) => coil(x - 0.8, -7.9, -6.5, 1.1, 2) + coil(x + 0.8, -7.9, -6.5, 1.1, 2)).join(''),
    equalizers: axles.slice(1).map((x, i) => `M${f(axles[i] + 1.6)} -3.1Q${f((x + axles[i]) / 2)} -0.9 ${f(x - 1.6)} -3.1`).join(''),
    sand: box(a - 6.6, -9.8, a - 4.2, -5.6) + box(z + 4.2, -9.8, z + 6.6, -5.6),
    cylinders: axles.slice(1).map((x, i) => rbox((x + axles[i]) / 2 - 1.6, -9.9, (x + axles[i]) / 2 + 1.6, -8.4, 0.5)).join(''),
    lids: axles.map((x) => oval(x, -4.45, 1.05)).join(''),
    bolts: axles.map((x) => [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].map(([dx, dy]) => oval(x + dx, -4.45 + dy, 0.13)).join('')).join(''),
    lit: hl(a - 5.4, z + 5.4, -10) + axles.map((x) => hl(x - 1.5, x + 1.5, -6.3)).join(''),
    shoes: axles.map((x) => `M${f(x + 3.9)} -6.6Q${f(x + 5.1)} -4.3 ${f(x + 3.9)} -2.0`).join(''),
    snow: cap(a - 5.6, z + 5.6, -10.2, 0.7, a) + axles.map((x) => cap(x - 1.6, x + 1.6, -6.5, 0.4, x)).join(''),
  }
}

const doorsOf = (xs: number[], y0: number, y1: number) => xs.map((x) => vl(x, y0, y1)).join('')
const LOCO = {
  trucks: [truck([-128.6, -112, -95.4]), truck([-33, -15])],
  deck: box(-139.4, DECK, -2.6, DECK_LOW),
  stripe: box(-139.4, -12.75, -2.6, -11.6),
  stripeLit: hl(-139.4, -2.6, -12.65),
  short: shape([[SHORT[0], DECK], [SHORT[0], -26.4], [-131.6, HOOD_TOP], [SHORT[1], HOOD_TOP], [SHORT[1], DECK]]),
  long: shape([[LONG[0], DECK], [LONG[0], HOOD_TOP], [-8.6, HOOD_TOP], [LONG[1], -26.4], [LONG[1], DECK]]),
  hoodLit: line([[SHORT[0] + 0.2, -26.3], [-131.5, HOOD_TOP + 0.25], [SHORT[1], HOOD_TOP + 0.25]]) + line([[LONG[0], HOOD_TOP + 0.25], [-8.7, HOOD_TOP + 0.25], [LONG[1] - 0.2, -26.3]]),
  // Ponta inclinada de cada capô, mais clara: pega a luz de cima.
  slopes: shape([[SHORT[0], -26.4], [-131.6, HOOD_TOP], [-130.9, HOOD_TOP], [SHORT[0] + 0.6, -26.2]]) + shape([[-8.6, HOOD_TOP], [LONG[1], -26.4], [LONG[1] - 0.6, -26.2], [-9.3, HOOD_TOP]]),
  seams: doorsOf(SHORT_DOORS, -13.8, -28.6) + doorsOf(LONG_DOORS, -13.8, -28.6) + doorsOf([-31.6], -13.8, -28.6) + hl(SHORT[0] + 0.4, SHORT[1], -14) + hl(LONG[0], LONG[1] - 0.4, -14),
  seamLit: doorsOf(SHORT_DOORS.map((x) => x + 0.3), -13.8, -28.6) + doorsOf(LONG_DOORS.map((x) => x + 0.3), -13.8, -28.6),
  handles: [...SHORT_DOORS, ...LONG_DOORS, -31.6].map((x) => box(x - 1.35, -22.6, x - 0.9, -20.6)).join(''),
  // Venezianas de entrada de ar no alto das portas e a grade grande do radiador na ponta do capô longo.
  louvers: LOUVERS.map((x) => each(5, (i) => box(x + 1, -27.6 + i * 0.62, x + 5.3, -27.3 + i * 0.62))).join(''),
  louverLit: LOUVERS.map((x) => each(5, (i) => hl(x + 1, x + 5.3, -27.62 + i * 0.62))).join(''),
  radiator: box(-30.6, -27.8, -10, -15.4),
  radiatorSlats: each(37, (i) => vl(-30.2 + i * 0.55, -27.4, -15.8)),
  radiatorFrame: box(-30.6, -27.8, -10, -15.4) + hl(-30.6, -10, -21.6),
  fan: shape([[-28.4, HOOD_TOP], [-27.6, -31.1], [-11.8, -31.1], [-11, HOOD_TOP]]),
  fanGrille: each(14, (i) => vl(-27 + i * 1.1, -31.0, -29.6)),
  stack: box(-78.2, -33, -75.4, HOOD_TOP) + box(-78.6, -33.6, -75, -33),
  stackLit: vl(-77.9, -32.8, -29.4),
  sgStack: box(-121.4, -30.8, -120.2, HOOD_TOP) + box(-121.7, -31.2, -119.9, -30.8),
  // Faróis quadrados em caixa prateada no alto da ponta de cada capô; lanternas vermelhas baixas nas travessas.
  lamps: rbox(-136.1, -31.6, -132.6, -29.2, 0.3) + rbox(-8.4, -31.6, -4.9, -29.2, 0.3),
  lampLenses: box(-136.4, -31.2, -136, -29.6) + box(-5, -31.2, -4.6, -29.6),
  visors: hl(-136.4, -132.6, -31.7) + hl(-8.4, -4.6, -31.7),
  cab: box(CABX[0], CAB_TOP + 0.8, CABX[1], DECK),
  cabEdges: box(CABX[0], CAB_TOP + 0.8, CABX[0] + 0.6, DECK) + box(CABX[1] - 0.6, CAB_TOP + 0.8, CABX[1], DECK),
  cabRoof: `M-108.9 -37.9Q-108.9 ${CAB_TOP - 0.2} -107.4 ${CAB_TOP - 0.2}H-82.6Q-81.1 ${CAB_TOP - 0.2} -81.1 -37.9Z`,
  cabRoofLit: hl(-107.2, -82.8, CAB_TOP + 0.1),
  gutter: hl(-107.6, -82.4, -36.8),
  windows: rbox(-105.8, -35.8, -96.6, -28.4, 0.5) + rbox(-93.4, -35.8, -84.2, -28.4, 0.5),
  sashes: rbox(-105.5, -35.5, -96.9, -28.7, 0.4) + rbox(-93.1, -35.5, -84.5, -28.7, 0.4) + vl(-101.2, -35.5, -28.7),
  winGlare: [-105.8, -93.4].map((x) => shape([[x + 1.2, -35.5], [x + 3.4, -35.5], [x + 1.2, -28.7], [x + 0.4, -28.7]]) + shape([[x + 5, -35.5], [x + 5.6, -35.5], [x + 3.8, -28.7], [x + 3.3, -28.7]])).join(''),
  seat: box(-104.6, -31.2, -102.2, -28.7) + box(-92, -30.4, -88.4, -28.7),
  grabs: vl(-108.7, -14.4, -32.4) + vl(-81.3, -14.4, -32.4),
  grabTicks: [-108.7, -81.3].map((x) => hl(x - 0.5, x + 0.4, -14.8) + hl(x - 0.5, x + 0.4, -31.8)).join(''),
  // Corrimãos brancos ao longo dos capôs e subindo nas pontas, e os guarda-degraus brancos das escadinhas.
  rails: hl(-133.8, -109, -21.6) + hl(-80.8, -6.6, -21.6) + `M-139.4 ${DECK}V-23.6Q-139.4 -24.2 -138.8 -24.2H${SHORT[0]}M-139.4 -18.6H${SHORT[0]}` +
    `M-2.6 ${DECK}V-23.6Q-2.6 -24.2 -3.2 -24.2H${LONG[1]}M-2.6 -18.6H${LONG[1]}`,
  posts: [...[-133.2, -127, -121, -115, -109.6], ...Array.from({ length: 12 }, (_, i) => -80 + i * 6.6)].map((x) => vl(x, -21.6, -20.6)).join(''),
  ladders: box(-139.2, DECK_LOW, -138.7, -4.6) + box(-135.6, DECK_LOW, -135.1, -4.6) + box(-6.5, DECK_LOW, -6, -4.6) + box(-3.1, DECK_LOW, -2.6, -4.6) +
    box(-139.2, -8.2, -135.1, -7.6) + box(-139.2, -5.2, -135.1, -4.6) + box(-6.5, -8.2, -2.6, -7.6) + box(-6.5, -5.2, -2.6, -4.6),
  guards: hl(-139.2, -135.1, -8.15) + hl(-139.2, -135.1, -5.15) + hl(-6.5, -2.6, -8.15) + hl(-6.5, -2.6, -5.15),
  beams: box(-141.2, -14.6, -139.4, -7.2) + box(-2.6, -14.6, -0.8, -7.2),
  couplers: box(-142, -10.2, -140.6, -7) + box(-141.2, -9.3, -140.6, -8.1) + box(-0.8, -9.3, -0.2, -8.1),
  tail: rbox(-142, -13.6, -141, -11.8, 0.3),
  tailOff: rbox(-0.9, -13.6, 0.1, -11.8, 0.3),
  tank: rbox(-86, DECK_LOW, -52, -5, 1.2),
  tankLit: hl(-85, -53, -9.9) + vl(-69, DECK_LOW, -5),
  tankGauge: box(-60, -8.6, -57.6, -7.2),
  tankCap: box(-82.4, -6.2, -80.4, -5.2) + box(-82, -10.6, -80.8, -10.2),
  airTanks: rbox(-50.6, -10.2, -41.4, -7.4, 1.4) + rbox(-50.2, -7.2, -42.2, -5.2, 1),
  airLit: hl(-49.8, -42.2, -9.7),
  plate: { x: -95, y: -24.4 },
  emblem: { x: -95, y: -18.6 },
  snow: cap(-131.6, SHORT[1], HOOD_TOP, 0.9, 401) + cap(SHORT[0], -131.6, -26.6, 0.5, 402) + cap(LONG[0], -28.4, HOOD_TOP, 0.9, 403) + cap(-11, -8.6, HOOD_TOP, 0.8, 404) +
    cap(-27.6, -11.8, -31.1, 0.8, 405) + cap(-108.9, -81.1, CAB_TOP - 0.2, 1.1, 406) + cap(-139.4, SHORT[0], DECK, 0.6, 407) + cap(SHORT[1], CABX[0], DECK, 0.3, 408) +
    cap(LONG[1], -2.6, DECK, 0.6, 409) + cap(-86, -52, DECK_LOW, 0.5, 410) + cap(-139.2, -135.1, -8.2, 0.4, 411) + cap(-6.5, -2.6, -8.2, 0.4, 412) +
    cap(-78.6, -75, -33.6, 0.5, 413) + cap(-105.8, -84.2, -35.9, 0.35, 414),
}

// Baforadas do escape da DE10: cinza-azuladas, cada uma um miolo escuro com o alto mais claro.
const PUFFS = Array.from({ length: 6 }, (_, i) => ({
  dark: oval(STACK[0] + (noise(i + 300) - 0.5) * 0.6, STACK[1] - 1.2, 1.5, 1.2),
  light: oval(STACK[0] - 0.3, STACK[1] - 1.7, 1.1, 0.8),
  delay: -i * 0.3,
}))
// Fumaça fina do fogareiro dos vagões fechados no inverno.
const WISPS = [0, 1, 2].map((i) => ({ d: oval(0, -41.4, 0.9, 0.7), delay: -i * 0.9 }))

/*
 * O trem espelhado no rio: só as massas de cor (sem passageiros nem miúdos), em coordenadas do trem; o reflexo vai sob a
 * máscara de ondas e a água o tinge.
 */
const GHOST = (() => {
  const red: string[] = []
  const dark: string[] = []
  const yellow: string[] = []
  const roof: string[] = []
  const black: string[] = []
  CARS.forEach((car, k) => {
    const o = -k * PITCH
    red.push(box(o + E0, BOARD, o + E1, BELT))
    dark.push(car.spec.windows.map(([a, b]) => box(o + a, TOP, o + b, SILL)).join(''))
    yellow.push(box(o + E0, BELT, o + E1, SKIRT))
    roof.push(box(o + E0 - 0.5, ROOF, o + E1 + 0.5, BOARD))
    black.push(box(o + E0, SKIRT, o + E1, SOLE) + [-24, -112].map((c) => box(o + c - 10.6, -8.4, o + c + 10.6, 0)).join(''))
  })
  const o = -4 * PITCH
  red.push(box(o + E0, BOARD, o + E1, R_FRIEZE) + R_POSTS.map((x) => box(o + x - 0.8, R_FRIEZE, o + x + 0.8, R_BELT)).join(''))
  dark.push(R_OPEN.map(([a, b]) => box(o + a, R_FRIEZE, o + b, R_BELT)).join('') + box(o + E0, R_RAIL, o + E1, R_BOTTOM))
  yellow.push(box(o + E0, R_BELT, o + E1, R_RAIL) + box(o + E0, R_BOTTOM, o + E1, SKIRT))
  roof.push(box(o + E0 - 0.5, ROOF, o + E1 + 0.5, BOARD))
  black.push(box(o + E0, SKIRT, o + E1, SOLE) + [-24, -112].map((c) => box(o + c - 10.6, -8.4, o + c + 10.6, 0)).join(''))
  const l = -5 * PITCH
  black.push(box(l - 139.4, DECK, l - 2.6, DECK_LOW) + box(l + SHORT[0], HOOD_TOP, l + SHORT[1], DECK) + box(l + LONG[0], HOOD_TOP, l + LONG[1], DECK) +
    box(l - 134.6, -10.4, l - 90, 0) + box(l - 86, -10.4, l - 41, -5) + box(l - 40, -10.4, l - 8, 0))
  return { red: red.join(''), dark: dark.join(''), yellow: yellow.join(''), roof: roof.join(''), black: black.join(''), cab: box(l + CABX[0], CAB_TOP, l + CABX[1], DECK), stripe: box(l - 139.4, -12.75, l - 2.6, -11.6) }
})()

// Contorno de cada carro, para o véu da cor da luz.
const VEIL = { car: box(E0 - 0.5, ROOF, E1 + 0.5, SOLE), cab: box(E0 - 0.5, ROOF, -1.6, SOLE), loco: LOCO.short + LOCO.long + LOCO.cab + LOCO.cabRoof + LOCO.deck }

/*
 * Máscara de ondas do reflexo: faixas horizontais irregulares, partidas em lâminas que afinam nas pontas, mais finas e
 * apertadas longe (em cima) e mais largas perto. Fica parada na água enquanto o reflexo passa por ela.
 */
const WAVES = (() => {
  const strong: string[] = []
  const faint: string[] = []
  let y = 630
  for (let i = 0; y < 708; i++) {
    const h = 1 + (y - 630) * 0.035 + noise(i * 3.1) * 1.3
    let x = X0 - 20 - noise(i) * 80
    for (let j = 0; x < TRAIN_CLIP.x1 + 20; j++) {
      const len = 60 + noise(i * 7 + j) * 260
      // Tira de bordas onduladas e pontas redondas.
      const [x1, y0, y1, w] = [x + len, y, y + h, (noise(i * 5 + j * 3) - 0.5) * h * 0.7]
      const d = `M${f(x)} ${f(y0)}C${f(x + len / 3)} ${f(y0 - w)} ${f(x1 - len / 3)} ${f(y0 + w)} ${f(x1)} ${f(y0)}Q${f(x1 + h / 2)} ${f(y + h / 2)} ${f(x1)} ${f(y1)}` +
        `C${f(x1 - len / 3)} ${f(y1 + w)} ${f(x + len / 3)} ${f(y1 - w)} ${f(x)} ${f(y1)}Q${f(x - h / 2)} ${f(y + h / 2)} ${f(x)} ${f(y0)}Z`
      ;(noise(i * 5 + j * 3 + 1) < 0.68 ? strong : faint).push(d)
      x = x1 + 2 + noise(i * 11 + j) * 10
    }
    y += h + 0.15 + noise(i * 13) * 0.8
  }
  return { strong: strong.join(''), faint: faint.join('') }
})()

const sway = (k: number, dy = -0.22, rot = 0.06) => ({ '--dy': `${dy}px`, '--rot': `${k % 2 ? -rot : rot}deg`, animationDelay: `${num(-noise(k + 50) * 0.3)}s` }) as CSSProperties

function Defs() {
  const def = useDef()
  const vertical = (id: string, stops: [number, string, number?][]) => (
    <linearGradient id={def.id(id)} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}
    </linearGradient>
  )
  const radial = (id: string, c: string) => (
    <radialGradient id={def.id(id)}>
      <stop offset="0" stopColor={c} stopOpacity={0.9} />
      <stop offset="0.35" stopColor={c} stopOpacity={0.35} />
      <stop offset="1" stopColor={c} stopOpacity={0} />
    </radialGradient>
  )
  return (
    <defs>
      {/* Sob o beiral do teto a chapa fica na sombra; o meio pega a luz e embaixo volta a escurecer. */}
      {vertical('sg-train-red', [[0, shade(RED, 0.62)], [0.14, shade(RED, 0.9)], [0.45, shade(RED, 1.04)], [1, shade(RED, 0.9)]])}
      {vertical('sg-train-yellow', [[0, shade(YELLOW, 1.04)], [0.6, YELLOW], [1, shade(YELLOW, 0.8)]])}
      {vertical('sg-train-roof', [[0, shade(ROOF_RED, 1.3)], [0.5, ROOF_RED], [1, shade(ROOF_RED, 0.7)]])}
      {vertical('sg-train-hood', [[0, shade(HOOD, 1.7)], [0.08, shade(HOOD, 1.15)], [0.6, HOOD], [1, shade(HOOD, 0.8)]])}
      {vertical('sg-train-cab', [[0, shade(CAB_RED, 0.7)], [0.18, CAB_RED], [0.6, shade(CAB_RED, 1.06)], [1, shade(CAB_RED, 0.86)]])}
      {vertical('sg-train-inside', [[0, '#6C4C36'], [0.3, '#4A3224'], [1, '#22170F']])}
      {vertical('sg-train-glass', [[0, '#4A5A62'], [0.5, '#26323A'], [1, '#1A2228']])}
      {vertical('sg-train-ceiling', [[0, '#5A3E2C'], [1, '#3A281C']])}
      {vertical('sg-train-grime', [[0, '#3A2A1A', 0], [1, '#3A2A1A', 0.35]])}
      {radial('sg-train-bulb', BULB)}
      {radial('sg-train-beam', '#FFF6D8')}
      {radial('sg-train-tail', '#FF3020')}
      {radial('sg-train-smoke', '#8A94A2')}
      <clipPath id={def.id('sg-train-clip')}>
        <rect x={TRAIN_CLIP.x0} y={0} width={TRAIN_CLIP.x1 - TRAIN_CLIP.x0} height={H} />
      </clipPath>
      <clipPath id={def.id('sg-train-water')}>
        <path d={RIVER_D} />
      </clipPath>
      <mask id={def.id('sg-train-waves')} maskUnits="userSpaceOnUse" x={0} y={600} width={W} height={H - 600}>
        <path d={WAVES.strong} fill="#FFFFFF" />
        <path d={WAVES.faint} fill="#FFFFFF" opacity={0.45} />
      </mask>
    </defs>
  )
}

// Camadas já agrupadas por cor.
function Paint({ layers }: { layers: Layers }) {
  return <>{layers.map(([c, d], k) => <path key={k} d={d} fill={c} />)}</>
}
function BySeason({ s, layers }: { s: Season; layers: Layers[] }) {
  return <>{layers.map((l, k) => <g key={k} opacity={on(s, k as Season)}><Paint layers={l} /></g>)}</>
}
function People({ c, s }: { c: Crowd; s: Season }) {
  return (
    <>
      <BySeason s={s} layers={c.under} />
      <Paint layers={c.heads} />
      <BySeason s={s} layers={c.over} />
    </>
  )
}
// Braço da criança que acena, fora da janela; a manga muda de cor com a estação (é um elemento só).
function Wave({ rd, s }: { rd: Rider; s: Season }) {
  return (
    <g className="sg-train-wave" style={{ animationDelay: `${num(-noise(rd.seed) * 0.5)}s` }}>
      <path d={waveArm(rd)} fill={s === 1 ? SKIN[rd.skin] : shade(CLOTH[s][rd.cloth], 0.9)} />
      <path d={waveHand(rd)} fill={s === 3 ? '#C83A30' : SKIN[rd.skin]} />
    </g>
  )
}

function Wheel({ x, y = -WHEEL }: { x: number; y?: number }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)})`}>
      <g className="sg-train-roll">
        <circle r={WHEEL} fill="#262628" />
        <circle r={3.1} fill="#2E2D2E" />
        <path d={WHEEL_MARKS.light} fill="#6A6460" />
        <path d={WHEEL_MARKS.rust} fill="#5A3A2A" opacity={0.7} />
      </g>
      <circle r={WHEEL - 0.3} fill="none" stroke="#4E4C4A" strokeWidth={0.5} />
      {/* Brilho do aro onde ele encosta no trilho: fica parado, a roda gira por dentro. */}
      <path d="M-2.2 3.4Q0 4.4 2.2 3.4" fill="none" stroke={STEEL} strokeWidth={0.35} />
    </g>
  )
}

function Bogies({ list, s }: { list: Bogie[]; s: Season }) {
  return (
    <g>
      {list.map((b, i) => (
        <g key={i}>
          {b.axles.map((x) => <Wheel key={x} x={x} />)}
          <path d={b.shoes} fill="none" stroke="#2C2A28" strokeWidth={0.9} />
          <path d={b.rods} fill="none" stroke="#2A2A2C" strokeWidth={0.35} />
          <path d={b.springs} fill="none" stroke="#5E5A56" strokeWidth={0.4} />
          <path d={b.bolster} fill="#2A2A2C" />
          <path d={b.frame} fill={IRON} />
          <path d={b.lit} fill="none" stroke={IRON_LIT} strokeWidth={0.3} />
          <path d={b.lids} fill="#2E2E31" />
          <path d={b.bolts} fill="#7A7872" />
          <g opacity={on(s, 3)}>
            <path d={b.snow} fill={SNOW} />
          </g>
        </g>
      ))}
    </g>
  )
}

function Lamps({ xs, y, r, s }: { xs: number[]; y: number; r: number; s: Season }) {
  const def = useDef()
  return (
    <g opacity={GLOW[s]}>
      {xs.map((x) => <circle key={x} cx={x} cy={y} r={r} fill={def.url('sg-train-bulb')} />)}
    </g>
  )
}

function Car({ car, k, s }: { car: CarArt; k: number; s: Season }) {
  const def = useDef()
  const { spec } = car
  return (
    <g transform={`translate(${-k * PITCH} 0)`}>
      <Bogies list={car.bogies} s={s} />
      <g className="sg-train-sway" style={sway(k)}>
        <path d={car.inside} fill={def.url('sg-train-inside')} fillRule="evenodd" />
        <path d={car.farPane} fill={GLASS} opacity={0.22} />
        <path d={car.farCold} fill={GLASS} opacity={on(s, 3) * 0.28} />
        <path d={car.lampCords} stroke="#1A1410" strokeWidth={0.18} />
        <path d={car.bulbs} fill={BULB} />
        <Lamps xs={car.lamps} y={-28.5} r={2.2} s={s} />
        <path d={car.net} fill="#3A2A1E" opacity={0.55} />
        <path d={car.rack} stroke="#8A8478" strokeWidth={0.22} />
        <People c={car.back} s={s} />
        <path d={car.seatBacks} fill="#6E4428" />
        <path d={car.seatLit} stroke="#9A6A40" strokeWidth={0.22} />
        <path d={car.grips} stroke={STEEL} strokeWidth={0.3} strokeLinecap="round" />
        <People c={car.near} s={s} />
        <path d={car.shades} fill={CREAM} opacity={on(s, 1) * 0.92} />
        <path d={car.pulls} stroke="#8A6A3A" strokeWidth={0.3} opacity={on(s, 1)} />
        <path d={car.rolls} fill="#D8C898" />
        {spec.cab && (
          <g>
            <path d={CAB.inside} fill={def.url('sg-train-inside')} />
            <path d={CAB.stand} fill="#2A2622" />
            <path d={CAB.uniform} fill="#232A44" />
            <path d={CAB.neck} fill={SKIN[DRIVER.skin]} />
            <path d={CAB.skull} fill={SKIN[DRIVER.skin]} />
            <path d={CAB.nose} fill={SKIN[DRIVER.skin]} />
            <path d={CAB.cap} fill="#1C2238" />
            <path d={CAB.badge} fill="#E0B848" />
            <path d={CAB.sleeve} fill="#2A3250" />
            <path d={CAB.glove} fill={WHITE} />
          </g>
        )}
        <path d={car.body} fill={def.url('sg-train-red')} fillRule="evenodd" />
        <path d={car.head} fill="#000000" opacity={0.35} />
        <path d={car.jamb} fill="#000000" opacity={0.2} />
        <path d={car.seams} stroke={shade(RED, 0.72)} strokeWidth={0.2} />
        <path d={car.belt} fill={shade(RED, 1.08)} />
        <path d={car.beltLit} stroke={RED_LIT} strokeWidth={0.25} />
        <path d={car.yellow} fill={def.url('sg-train-yellow')} />
        {car.deco.map((d, i) => (
          <g key={i}>
            <path d={d.navy} fill={NAVY} />
            <path d={d.ink} fill={INK} />
            {d.ring && <path d={d.ring} fill="none" stroke={NAVY} strokeWidth={0.8} />}
          </g>
        ))}
        <path d={car.panels} fill="none" stroke={ORANGE} strokeWidth={0.45} />
        <path d={car.grime} fill={def.url('sg-train-grime')} />
        <path d={car.rivets} fill={shade(RED, 0.7)} />
        <path d={car.door} fill={def.url('sg-train-red')} />
        <path d={car.doorEdge} fill="none" stroke={shade(RED, 0.6)} strokeWidth={0.3} />
        <path d={car.doorWin} fill={def.url('sg-train-glass')} />
        <path d={car.doorGlare} fill={WHITE} opacity={0.22} />
        <path d={car.handle} fill={STEEL} />
        <path d={car.frames} fill="none" stroke={RED_LIT} strokeWidth={0.42} />
        <path d={car.sashes} fill={shade(RED, 1.1)} />
        <path d={car.sashLit} stroke={RED_LIT} strokeWidth={0.2} />
        <path d={car.glass} fill={GLASS} opacity={0.2} />
        <path d={car.glassGlare} fill={WHITE} opacity={0.22} />
        <path d={car.rails} fill={shade(RED, 1.1)} />
        <g opacity={on(s, 3)}>
          <path d={car.cold} fill={GLASS} opacity={0.24} />
          <path d={car.coldGlare} fill={WHITE} opacity={0.2} />
          <path d={car.coldRails} fill={shade(RED, 1.1)} />
        </g>
        <BySeason s={s} layers={car.near.sill} />
        {car.wavers.map((rd) => <Wave key={rd.seed} rd={rd} s={s} />)}
        <path d={car.grab} stroke={RAILING} strokeWidth={0.32} />
        <path d={car.grabTicks} stroke={RAILING} strokeWidth={0.22} />
        <text x={car.label.x} y={car.label.y} fontSize={1.9} fill={WHITE} fontFamily={FONT} fontWeight={700} textRendering="geometricPrecision">{spec.name}</text>
        <text x={car.plate.x} y={car.plate.y} fontSize={spec.cab ? 4.4 : 6.4} fill={WHITE} fontFamily={FONT} fontWeight={700} textAnchor="middle" textRendering="geometricPrecision">{spec.no}</text>
        {spec.cab && (
          <g>
            <path d={CAB.frame} fill="none" stroke={STEEL} strokeWidth={0.5} />
            <path d={CAB.glass} fill={GLASS} opacity={0.22} />
            <path d={CAB.glare} fill={WHITE} opacity={0.24} />
            <path d={CAB.face} fill={shade(RED, 1.12)} />
            <path d={CAB.faceEdge} stroke={RED_LIT} strokeWidth={0.3} />
            <path d={CAB.windshield} fill={def.url('sg-train-glass')} />
            <path d="M-3.7 -30.4L-2.6 -30.4L-3.7 -27.6Z" fill={WHITE} opacity={0.25} />
            <path d={CAB.wiper} stroke="#111" strokeWidth={0.25} />
            <path d={CAB.skirt} fill={IRON} />
            <path d={CAB.markers} fill="#7A2020" />
            <path d={CAB.lamp} fill={STEEL} />
            <path d={CAB.lens} fill={BULB} />
            <path d={CAB.hose} fill="none" stroke="#141414" strokeWidth={0.5} />
          </g>
        )}
        <path d={car.roof} fill={def.url('sg-train-roof')} />
        <path d={car.roofLit} stroke={shade(ROOF_RED, 1.45)} strokeWidth={0.3} opacity={0.7} />
        <path d={car.gutter} stroke="#3A1410" strokeWidth={0.45} />
        <path d={car.vents} fill="#232222" />
        <path d={car.ventLit} fill="none" stroke="#5A5856" strokeWidth={0.22} />
        {spec.cab && (
          <g>
            <path d={CAB.horn} fill="#2C2C2E" />
            <path d={CAB.hornLit} stroke="#6A6A6C" strokeWidth={0.2} />
          </g>
        )}
        <Link />
        <path d={car.gear} fill="#28282A" />
        <path d={car.gearLit} stroke={IRON_LIT} strokeWidth={0.25} />
        <path d={car.rods} stroke="#2A2A2C" strokeWidth={0.35} />
        <path d={car.step} fill={IRON} stroke={IRON} strokeWidth={0.3} />
        <path d={car.stepLit} stroke={IRON_LIT} strokeWidth={0.25} />
        <g opacity={on(s, 3) * 0.75} transform={`translate(${f(car.stoveX)} 0)`}>
          {WISPS.map((w) => <path key={w.delay} className="sg-train-wisp" d={w.d} fill="#E4E8EC" style={{ animationDelay: `${w.delay}s` }} />)}
        </g>
        <g opacity={on(s, 3)}>
          <path d={car.snow} fill={SNOW_SHADE} transform="translate(0 0.3)" />
          <path d={car.snow} fill={SNOW} />
        </g>
        <Veil d={spec.cab ? VEIL.cab : VEIL.car} s={s} />
      </g>
    </g>
  )
}

function Rich({ s }: { s: Season }) {
  const def = useDef()
  const r = RICH
  return (
    <g transform={`translate(${-4 * PITCH} 0)`}>
      <Bogies list={r.bogies} s={s} />
      <g className="sg-train-sway" style={sway(4)}>
        <path d={r.ceiling} fill={def.url('sg-train-ceiling')} />
        <path d={r.skylights} fill="#E6EEEC" opacity={0.5} />
        <path d={r.ribs} stroke="#2E2018" strokeWidth={0.3} />
        <path d={r.farFrieze} fill="#6A2420" />
        <path d={r.farPosts} fill="#7A2A24" />
        <People c={r.back} s={s} />
        {r.lampX.map((x, i) => (
          <g key={x} className="sg-train-sway" style={{ ...sway(i, 0, 5), transformOrigin: '50% 0' }}>
            <path d={vl(x, -28, -26.5)} stroke="#1A1410" strokeWidth={0.18} />
            <path d={box(x - 0.3, -26.7, x + 0.3, -26.3)} fill="#3A3028" />
            <path d={oval(x, -25.9, 0.5, 0.62)} fill={BULB} />
          </g>
        ))}
        <Lamps xs={r.lampX} y={-25.9} r={2.6} s={s} />
        <path d={r.benches} fill={BENCH} />
        <path d={r.benchLit} stroke={shade(BENCH, 1.2)} strokeWidth={0.25} />
        <path d={r.gloom} fill="#1A1410" opacity={0.55} />
        <path d={r.seats} fill={shade(BENCH, 0.8)} />
        <path d={r.seatLegs} stroke="#2A2018" strokeWidth={0.35} />
        <Paint layers={r.legs} />
        <Paint layers={r.shoes} />
        <People c={r.near} s={s} />
        <path d={r.mesh} stroke="#221E1C" strokeWidth={0.24} opacity={0.9} />
        <path d={r.red} fill={def.url('sg-train-cab')} />
        <path d={r.redShade} fill="#000000" opacity={0.22} />
        <path d={r.yellow} fill={def.url('sg-train-yellow')} />
        <path d={r.trim} stroke={ORANGE} strokeWidth={0.3} />
        <path d={r.lit} stroke={RED_LIT} strokeWidth={0.22} opacity={0.8} />
        <path d={r.rivets} fill={shade(RED, 0.75)} />
        <BySeason s={s} layers={r.near.sill} />
        {r.wavers.map((rd) => <Wave key={rd.seed} rd={rd} s={s} />)}
        <path d={r.grab} stroke={RAILING} strokeWidth={0.32} />
        <text x={-124.4} y={-30.3} fontSize={1.9} fill={WHITE} fontFamily={FONT} fontWeight={700} textRendering="geometricPrecision">SK300-1</text>
        <text x={-68} y={-30.4} fontSize={1.7} fill={CREAM} fontFamily={FONT} fontWeight={700} letterSpacing={0.5} textAnchor="middle" textRendering="geometricPrecision">THE RICH</text>
        <text x={-128.9} y={-20.4} fontSize={5.6} fill={WHITE} fontFamily={FONT} fontWeight={700} textAnchor="middle" textRendering="geometricPrecision">5</text>
        <path d={r.roof} fill={def.url('sg-train-roof')} />
        <path d={r.roofLit} stroke={shade(ROOF_RED, 1.45)} strokeWidth={0.3} opacity={0.7} />
        <path d={r.gutter} stroke="#3A1410" strokeWidth={0.45} />
        <path d={r.bubbles} fill="#CFE0E8" opacity={0.9} />
        <path d={r.bubbleLit} stroke={WHITE} strokeWidth={0.3} opacity={0.8} />
        <path d={r.vents} fill="#232222" />
        <Link />
        <g opacity={on(s, 3)}>
          <path d={r.snow} fill={SNOW_SHADE} transform="translate(0 0.3)" />
          <path d={r.snow} fill={SNOW} />
        </g>
        <Veil d={VEIL.car} s={s} />
      </g>
    </g>
  )
}

function Loco({ s }: { s: Season }) {
  const def = useDef()
  const L = LOCO
  return (
    <g transform={`translate(${-5 * PITCH} 0)`}>
      {L.trucks.map((t, i) => (
        <g key={i}>
          {t.axles.map((x) => <Wheel key={x} x={x} />)}
          <path d={t.shoes} fill="none" stroke="#2C2A28" strokeWidth={0.9} />
          <path d={t.equalizers} fill="none" stroke={IRON} strokeWidth={0.9} />
          <path d={t.springs} fill="none" stroke="#6A6662" strokeWidth={0.4} />
          <path d={t.frame} fill={IRON} />
          <path d={t.sand} fill="#242426" />
          <path d={t.cylinders} fill="#2C2C2E" />
          <path d={t.lit} fill="none" stroke={IRON_LIT} strokeWidth={0.3} />
          <path d={t.lids} fill="#2E2E31" />
          <path d={t.bolts} fill="#7A7872" />
          <g opacity={on(s, 3)}>
            <path d={t.snow} fill={SNOW} />
          </g>
        </g>
      ))}
      <g className="sg-train-sway" style={sway(5, -0.18, 0.05)}>
        <path d={L.tank} fill={def.url('sg-train-hood')} />
        <path d={L.tankLit} stroke={HOOD_LIT} strokeWidth={0.25} />
        <path d={L.tankGauge} fill="#D8D4CA" />
        <path d={L.tankCap} fill="#3A3A3E" />
        <path d={L.airTanks} fill="#26272B" />
        <path d={L.airLit} stroke={HOOD_LIT} strokeWidth={0.3} />
        <path d={L.ladders} fill={IRON} />
        <path d={L.guards} stroke={WHITE} strokeWidth={0.3} />
        <path d={L.beams} fill={IRON} />
        <path d={L.couplers} fill="#2A2A2C" />
        <path d={L.tail} fill="#E02818" />
        <path d={L.tailOff} fill="#5A1A1A" />
        <path d={L.short} fill={def.url('sg-train-hood')} />
        <path d={L.long} fill={def.url('sg-train-hood')} />
        <path d={L.slopes} fill="#FFFFFF" opacity={0.08} />
        <path d={L.radiator} fill="#0C0C0E" />
        <path d={L.radiatorSlats} stroke="#3C3E44" strokeWidth={0.28} />
        <path d={L.radiatorFrame} fill="none" stroke="#2E3034" strokeWidth={0.4} />
        <path d={L.louvers} fill="#0E0E10" />
        <path d={L.louverLit} stroke="#4A4C52" strokeWidth={0.15} />
        <path d={L.seams} stroke="#0A0A0C" strokeWidth={0.3} />
        <path d={L.seamLit} stroke="#3A3C42" strokeWidth={0.18} />
        <path d={L.handles} fill="#9A9A96" />
        <path d={L.hoodLit} fill="none" stroke={HOOD_LIT} strokeWidth={0.35} />
        <path d={L.fan} fill="#26282C" />
        <path d={L.fanGrille} stroke="#0E0E10" strokeWidth={0.3} />
        <path d={L.stack} fill="#141416" />
        <path d={L.stackLit} stroke="#3E4046" strokeWidth={0.25} />
        <path d={L.sgStack} fill="#141416" />
        <path d={L.lamps} fill={STEEL} />
        <path d={L.lampLenses} fill={BULB} opacity={0.8} />
        <path d={L.visors} stroke="#2A2A2C" strokeWidth={0.4} />
        <path d={L.cab} fill={def.url('sg-train-cab')} />
        <path d={L.cabEdges} fill="#000000" opacity={0.18} />
        <path d={L.cabRoof} fill="#3A3A3E" />
        <path d={L.cabRoofLit} stroke="#6A6A70" strokeWidth={0.3} />
        <path d={L.gutter} stroke="#6A0A16" strokeWidth={0.4} />
        <path d={L.windows} fill={def.url('sg-train-glass')} />
        <path d={L.seat} fill="#141618" opacity={0.7} />
        <path d={L.winGlare} fill={WHITE} opacity={0.2} />
        <path d={L.sashes} fill="none" stroke="#C8C8C4" strokeWidth={0.35} />
        <path d={L.windows} fill="none" stroke="#111" strokeWidth={0.3} />
        <text x={L.plate.x} y={L.plate.y} fontSize={2.1} fill={WHITE} fontFamily={FONT} fontWeight={700} textAnchor="middle" textRendering="geometricPrecision">DE10 1104</text>
        <g transform={`translate(${L.emblem.x} ${L.emblem.y})`}>
          <ellipse rx={3.6} ry={2.5} fill={CREAM} stroke="#141414" strokeWidth={0.4} />
          <ellipse rx={3} ry={1.95} fill="none" stroke="#B0903C" strokeWidth={0.2} />
          <path d="M-2 -1.1Q0 -1.7 2 -1.1M-1.5 1.25H1.5" fill="none" stroke="#2A1A10" strokeWidth={0.22} />
          <text y={0.42} fontSize={1.15} fill="#2A1A10" textAnchor="middle" fontFamily="serif" textRendering="geometricPrecision">嵯峨野</text>
        </g>
        <path d={L.grabs} stroke={WHITE} strokeWidth={0.35} />
        <path d={L.grabTicks} stroke={WHITE} strokeWidth={0.22} />
        <path d={L.deck} fill={HOOD} />
        <path d={L.stripe} fill={CAB_RED} />
        <path d={L.stripeLit} stroke="#F05050" strokeWidth={0.18} />
        <path d={L.rails} fill="none" stroke={WHITE} strokeWidth={0.38} />
        <path d={L.posts} stroke={WHITE} strokeWidth={0.28} />
        <g opacity={on(s, 3)}>
          <path d={L.snow} fill={SNOW_SHADE} transform="translate(0 0.3)" />
          <path d={L.snow} fill={SNOW} />
        </g>
        <g className="sg-train-exhaust">
          {PUFFS.map((p) => (
            <g key={p.delay} className="sg-train-puff" style={{ animationDelay: `${p.delay}s` }}>
              <path d={p.dark} fill="#76808E" />
              <path d={p.light} fill="#A8B0BC" />
            </g>
          ))}
        </g>
        <Veil d={VEIL.loco} s={s} />
      </g>
    </g>
  )
}

// Véu da cor da luz da estação sobre o contorno de um carro (um elemento só, que troca de cor por transição).
function Veil({ d, s }: { d: string; s: Season }) {
  return <path d={d} fill={TINT[s]} opacity={TINT_A[s]} />
}

// Faróis acesos: o da frente do SK200-1 e a lanterna vermelha na ponta de trás da DE10.
function Lights({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={BEAM[s]}>
      <circle cx={-0.9} cy={-31.7} r={6.5} fill={def.url('sg-train-beam')} />
      <circle cx={-5 * PITCH - 141.5} cy={-12.7} r={3.2} fill={def.url('sg-train-tail')} />
    </g>
  )
}

function Ghost() {
  return (
    <g transform={`translate(0 ${RAIL})`}>
      <path d={GHOST.black} fill="#1A1A1C" />
      <path d={GHOST.yellow} fill={YELLOW} />
      <path d={GHOST.red} fill={RED} />
      <path d={GHOST.dark} fill="#3A2620" />
      <path d={GHOST.roof} fill={ROOF_RED} />
      <path d={GHOST.cab} fill={CAB_RED} />
      <path d={GHOST.stripe} fill={CAB_RED} />
    </g>
  )
}

export function Train({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <Defs />
      <g clipPath={def.url('sg-train-water')} mask={def.url('sg-train-waves')} opacity={MIRROR[s]}>
        <g transform={FLIP} clipPath={def.url('sg-train-clip')}>
          <g className="sg-train-run" style={RUN}>
            <Ghost />
          </g>
        </g>
      </g>
      <g clipPath={def.url('sg-train-clip')}>
        <g className="sg-train-run" style={RUN}>
          <g transform={`translate(0 ${RAIL})`}>
            <Loco s={s} />
            <Rich s={s} />
            {CARS.map((car, k) => <Car key={car.spec.name} car={car} k={k} s={s} />)}
            <Lights s={s} />
          </g>
        </g>
      </g>
    </g>
  )
}
