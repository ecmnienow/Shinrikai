import type { CSSProperties } from 'react'
import { angleOf, blob, capsule, ik, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { BOAT_PATH, depth, on, RIVER_D, SNOW, type Season } from './layout'

/**
 * Barcos do Hozugawa kudari, a descida do Hozu de Kameoka a Arashiyama: casco de tábuas de sugi sem pintura, uns 12 m,
 * de fundo chato e proa quadrada erguida, com os passageiros sentados em fileiras nos bancos atravessados e três
 * barqueiros de happi azul-marinho: na proa um rema com o remo amarrado à borda, logo atrás outro afasta o barco das
 * pedras com a vara de bambu, e na popa o terceiro governa com o remo-leme comprido. No inverno o barco leva a cobertura
 * de vinil transparente dos barcos de kotatsu, com o fogareiro e o cano fumegando.
 *
 * Os barcos vêm do fundo da garganta, saindo de trás da curva do rio, passam por baixo da ponte e descem para quem olha
 * até sair por baixo. O desenho é um só, em perspectiva, e no caminho só muda de escala (pela profundidade da água em
 * cada ponto) e de achatamento; ao fundo, pequeno, entra uma versão sem os detalhes miúdos. Os gestos dos barqueiros e
 * dos passageiros têm ciclos próprios. Esta camada não é congelada na troca de estação: roupas, chapéus, a cobertura e a
 * neve mudam por opacidade, com a transição de CSS da camada.
 */

/*
 * Câmera do desenho: o barco é visto como quando passa a 40 m de quem olha, de 14 m de altura (um pouco mais de cima que
 * a vista real, para mostrar o miolo: as fileiras, os bancos, o fundo), com a proa virada 12° para a esquerda. a corre
 * ao longo do barco (popa em -6 m, proa em +6 m), b atravessa (+ a boreste, à esquerda de quem olha, já que a proa vem
 * para cá) e h é a altura acima da água. 50 px por metro no meio do barco; a proa sai uns 30% maior que a popa.
 */
const D = 40
const EYE = 14
const SIDE = -4
const SCALE = 50
const F = SCALE * D
const [SIN, COS] = [Math.sin((12 * Math.PI) / 180), Math.cos((12 * Math.PI) / 180)]
const away = (a: number, b: number) => D - a * COS + b * SIN
const P = (a: number, b: number, h: number): Pt => {
  const z = away(a, b)
  return [(F * (SIDE - a * SIN - b * COS)) / z - (F * SIDE) / D, (F * (EYE - h)) / z - (F * EYE) / D]
}
// px por metro no ponto (a, b), para o que é desenhado de frente (gente, varas).
const K = (a: number, b: number) => F / away(a, b)
type V3 = [number, number, number]
const P3 = ([a, b, h]: V3) => P(a, b, h)

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const mix = (p: Pt, q: Pt, t: number): Pt => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]
const mid = (p: Pt, q: Pt) => mix(p, q, 0.5)
const along = (p: V3, q: V3, t: number): V3 => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)]
const line = (p: Pt[]) => `M${p.map(pt).join('L')}`
const shape = (p: Pt[]) => `${line(p)}Z`
// Contorno fechado suave pelos pontos (curvas Q com controle em cada um, passando pelos meios).
const smooth = (p: Pt[]) => `M${pt(mid(p[p.length - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % p.length]))}`).join('')}Z`
const dot = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0`
const span = (a0: number, a1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a0, a1, i / n))
const pick = <T,>(list: T[], n: number) => list[Math.floor(noise(n) * list.length)]
const SEASON_LIST: Season[] = [0, 1, 2, 3]

/*
 * O que se pinta: Ink é um path; Fx é um grupo com animação própria girando ou andando em volta de at (o pivô).
 * sheet() junta num path só o que tem a mesma camada z e o mesmo estilo, e devolve tudo na ordem das camadas: uma
 * fileira inteira de passageiros vira uns poucos paths.
 */
type Ink = { d: string; fill: string; o?: number; stroke?: string; w?: number; on?: Season[] }
type Fx = { fx: string; at: Pt; pieces: Piece[]; style?: CSSProperties }
type Piece = Ink | Fx
const sheet = () => {
  const inks = new Map<string, Ink & { z: number }>()
  return {
    put(z: number, d: string, fill: string, more: Partial<Ink> = {}) {
      if (!d) return
      const key = [z, fill, more.o, more.stroke, more.w, more.on].join('|')
      const ink = inks.get(key)
      if (ink) ink.d += d
      else inks.set(key, { z, d, fill, ...more })
    },
    take: (): Ink[] => [...inks.values()].sort((p, q) => p.z - q.z),
  }
}
type Sheet = ReturnType<typeof sheet>
const stroke = (color: string, w: number, o = 1, when?: Season[]): Partial<Ink> => ({ stroke: color, w: Math.round(w * 20) / 20, o, on: when })

// Madeira do casco (sugi sem pintura, clara e um pouco acinzentada pelo tempo), ferragens e o rio.
const WOOD = '#CDA872'
const WOOD_LIGHT = '#E6CB96'
const WOOD_SHADE = '#A6824F'
const WOOD_DARK = '#6A4E30'
const INSIDE = '#BC9762'
const FLOOR_WOOD = '#8E6E45'
const CAP = '#DDC290'
const IRON = '#3A3532'
const ROPE = '#CDBE92'
const OAR = '#C9A66C'
const BAMBOO = '#BCAA62'
const FOAM = '#F2F7F4'
const DEEP = '#0C221E'

/*
 * Casco: a meia boca half(a) (1,1 m no meio, estreitando na popa e mais na proa), o tosamento sheer(a) (a borda sobe na
 * proa até 1 m), o fundo keel(a) (22 cm de calado; à frente sobe até sair da água, a proa erguida) e rake(a), o pé da
 * tábua da proa, que recua. hull(a, f) é o ponto do costado na fração f da altura, do fundo (0) à borda (1): o costado
 * abre um pouco para cima.
 */
const half = (a: number) => (a > 1.5 ? 1.1 - 0.5 * ((a - 1.5) / 4.5) ** 1.6 : a < -3 ? 1.1 - 0.25 * ((-3 - a) / 3) ** 1.6 : 1.1)
const sheer = (a: number) => 0.62 + (a > 2 ? 0.4 * ((a - 2) / 4) ** 2 : 0) + (a < -3.5 ? 0.15 * ((-3.5 - a) / 2.5) ** 2 : 0)
const keel = (a: number) => -0.22 + (a > 3 ? 0.62 * ((a - 3) / 3) ** 1.5 : 0) + (a < -4 ? 0.06 * (-4 - a) : 0)
const rake = (a: number) => a - 0.22 * clamp(a - 5)
const hullH = (a: number, f: number) => lerp(keel(lerp(rake(a), a, f)), sheer(lerp(rake(a), a, f)), f)
const hull = (a: number, f: number, side = -1, h = 1): Pt => {
  const x = lerp(rake(a), a, f)
  return P(x, side * (half(x) - 0.14 * (1 - f)), h * hullH(a, f))
}
// Fração da altura em que o costado sai da água (0 onde o fundo já está fora, na proa).
const wet = (a: number) => clamp(-keel(a) / (sheer(a) - keel(a)))
const FLOOR = 0.04
// Altura do assento: bancos baixos, quase no fundo, e os passageiros aparecem do peito para cima acima da borda.
const SEAT = 0.16
const inner = (a: number) => half(a) - 0.1
const deck = (a: number) => sheer(a) - 0.08
const BOW_DECK = 3.9
const STERN_DECK = -5

/*
 * O que a estação deixa no barco e na água: pétalas de cerejeira na primavera e folhas de bordo no outono, caídas nos
 * estrados e no fundo ou boiando junto ao costado. A folha é uma estrela de cinco pontas achatada pela vista de cima.
 */
const PETAL = '#F2C4CF'
const LEAVES = ['#C8402A', '#D9682B', '#B23A2E']
const leaf = ([x, y]: Pt, r: number, turn: number) =>
  shape(Array.from({ length: 10 }, (_, i): Pt => {
    const [ang, rr] = [turn + (i * Math.PI) / 5, r * (i % 2 ? 0.42 : 1)]
    return [x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.6]
  }))
const scatter = (n: number, a0: number, a1: number, seed: number, h: (a: number) => number): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const a = lerp(a0, a1, noise(seed + i * 3))
    return [a, (noise(seed + i * 5) * 2 - 1) * (inner(a) - 0.1), h(a)]
  })
const fallen = (spots: V3[], seed: number): Ink[] =>
  spots.flatMap(([a, b, h], i) => {
    const [p, k, n] = [P(a, b, h + 0.005), K(a, b), noise(seed + i * 7)]
    return [
      { d: dot(p, (0.05 + n * 0.03) * k, (0.025 + n * 0.015) * k), fill: PETAL, on: [0] as Season[] },
      { d: leaf(p, (0.07 + n * 0.04) * k, n * 6), fill: LEAVES[i % 3], on: [2] as Season[] },
    ]
  })

// Fileiras de passageiros (a de cada uma) e os quatro lugares de cada banco, de boreste a bombordo (de trás para a frente).
const ROWS = [-4.35, -3.3, -2.25, -1.2, -0.15, 0.9, 1.95, 2.95]
const SEATS = [0.78, 0.27, -0.27, -0.78]

// Costado de bombordo, o de fora que se vê, entre a0 e a1: tábuas, pregos, a cinta e a borda.
function portWall(c: Sheet, a0: number, a1: number, lite: boolean) {
  const xs = span(a0, a1, Math.max(2, Math.ceil((a1 - a0) * 4)))
  c.put(0, shape([...xs.map((a) => hull(a, 1)), ...[...xs].reverse().map((a) => hull(a, wet(a)))]), WOOD)
  // Sombra da cinta e a cinta (a tábua grossa sob a borda), mais clara ao sol.
  c.put(1, shape([...xs.map((a) => hull(a, 0.84)), ...[...xs].reverse().map((a) => hull(a, 0.76))]), WOOD_SHADE, { o: 0.55 })
  c.put(2, shape([...xs.map((a) => P(a, -(half(a) + 0.03), sheer(a) - 0.01)), ...[...xs].reverse().map((a) => hull(a, 0.84))]), WOOD_LIGHT)
  c.put(4, shape([...xs.map((a) => P(a, -(half(a) + 0.03), sheer(a) + 0.01)), ...[...xs].reverse().map((a) => P(a, -(half(a) - 0.07), sheer(a) + 0.01))]), CAP)
  if (lite) return
  // Emendas das tábuas e, nelas, as grampas de ferro (kasugai) e as cavilhas de madeira da cinta.
  const seams = [0.2, 0.4, 0.6].map((f) => {
    const run = xs.filter((a) => f > wet(a) + 0.02)
    return run.length > 1 ? line(run.map((a) => hull(a, f))) : ''
  }).join('')
  c.put(3, seams, 'none', stroke(WOOD_DARK, 0.9, 0.7))
  c.put(3, line(xs.map((a) => hull(a, 0.76))), 'none', stroke(WOOD_DARK, 1, 0.8))
  const nails = [0.2, 0.4, 0.6].flatMap((f) => span(a0, a1, Math.ceil((a1 - a0) / 0.42)).filter((a) => f - 0.05 > wet(a)).map((a) => line([hull(a, f - 0.04), hull(a, f + 0.04)]))).join('')
  c.put(3, nails, 'none', stroke(IRON, 0.9, 0.75))
  const plugs = span(a0, a1, Math.ceil((a1 - a0) / 0.6)).map((a) => dot(hull(a, 0.8 + 0.02), 0.9, 0.6)).join('')
  c.put(3, plugs, WOOD_SHADE, { o: 0.8 })
  // Veios: riscos claros e escuros ao longo de cada tábua.
  const grain = span(0, 1, 9).map((t, i) => {
    const f = 0.27 + (i % 3) * 0.2 + noise(i * 7 + a0) * 0.08
    const run = xs.filter((a) => f > wet(a) + 0.03)
    return run.length > 1 ? line(run.map((a, j) => hull(a, f + Math.sin(j * 1.7 + t * 9) * 0.01))) : ''
  })
  c.put(1, grain.filter((_, i) => i % 2 === 0).join(''), 'none', stroke(WOOD_LIGHT, 0.7, 0.5))
  c.put(1, grain.filter((_, i) => i % 2 === 1).join(''), 'none', stroke(WOOD_SHADE, 0.6, 0.45))
}

/*
 * Figuras de frente (gente, chapéus, sombrinhas): u para a direita e v para cima, em metros, a partir de base, na escala
 * k do ponto onde estão; tilt inclina a figura inteira (o barqueiro da vara deitado sobre ela).
 */
type Fig = { at: (u: number, v: number) => Pt; k: number; base: Pt; tilt: number }
const fig = (base: Pt, k: number, tilt = 0): Fig => {
  const [ts, tc] = [Math.sin(tilt), Math.cos(tilt)]
  return { base, k, tilt, at: (u, v) => [base[0] + (u * tc + v * ts) * k, base[1] - (v * tc - u * ts) * k] }
}
const outline = (f: Fig, p: Pt[]) => smooth(p.map(([u, v]) => f.at(u, v)))
const poly = (f: Fig, p: Pt[]) => shape(p.map(([u, v]) => f.at(u, v)))
const trace = (f: Fig, p: Pt[]) => line(p.map(([u, v]) => f.at(u, v)))
const oval = (f: Fig, u: number, v: number, rx: number, ry = rx) => dot(f.at(u, v), rx * f.k, ry * f.k)
const bone = (f: Fig, p: Pt, q: Pt, r1: number, r2 = r1) => capsule(f.at(p[0], p[1]), f.at(q[0], q[1]), r1 * f.k, r2 * f.k)
const stand = (p: V3, tilt = 0) => fig(P3(p), K(p[0], p[1]), tilt)
// De volta da tela para as coordenadas da figura, para levar a mão até o remo ou a vara.
const local = ({ base, k, tilt }: Fig, [x, y]: Pt): Pt => {
  const [dx, dy, ts, tc] = [(x - base[0]) / k, (base[1] - y) / k, Math.sin(tilt), Math.cos(tilt)]
  return [dx * tc - dy * ts, dx * ts + dy * tc]
}

/*
 * Passageiros. Cada fileira é uma string de quatro lugares, de boreste a bombordo: '.' vazio (fica a almofada), r
 * sentado olhando o rio, o idoso de cabelo branco, k criança, p apontando a ponte e o trem, w acenando para o trem (o
 * aceno entre barco e trem é tradição na ponte do Hozu), B virado para trás fotografando com o celular, c com a câmera
 * no rosto, f com o leque (uchiwa) no verão e h com a sombrinha no verão.
 */
const CAST_A = ['rorB', 'w.rr', 'rhcr', 'r.Bp', 'frkr', 'rw.r', 'o.hr', '..c.']
const CAST_B = ['r.r.', '.wr.', 'r..B', '.rr.', 'h..r', '.p..', 'r.o.', '....']
type Seat = { a: number; b: number; mark: string; n: number }
const SKIN = ['#F2D4B6', '#EAC29E', '#DDAE86', '#CC9870', '#F0CCA8']
const HAIR = ['#1A1614', '#241C18', '#3A2A1E', '#56402C', '#1A1614', '#6A4A30']
const GRAY_HAIR = '#B6B2AA'
// Roupas por estação: cores claras e jaquetas leves na primavera, camisetas no verão, tons de outono e casacos no inverno.
const WEAR = [
  ['#F2C6CE', '#B6CCE6', '#F2ECDC', '#C6D8A6', '#5E7498', '#DCC6A2', '#FFFFFF', '#E6D4EA'],
  ['#FFFFFF', '#F4DE7A', '#8AC4EA', '#F28E7C', '#2E4068', '#A8DABC', '#F6F0E2', '#E86A8A'],
  ['#C8922E', '#7E3A30', '#6C6A3C', '#C8A27C', '#4A4A54', '#E6DAC4', '#A0522E', '#3E5A48'],
  ['#2A2A30', '#3A4668', '#8E2A2E', '#8A8A88', '#DCD0B8', '#4C5C48', '#5E4636', '#C8C2B4'],
]
const INNER = ['#FFFFFF', '#F2F0EA', '#E8E4DA', '#3A3A40']
const SCARF = [['#F4E4E8', '#E8F0F6'], [], ['#B8402E', '#E0B860', '#6A3A2E', '#C8B89A'], ['#C8302E', '#E8E2D4', '#3E5070', '#B89A5A']]
const BEANIE = ['#C83A3A', '#ECE6D8', '#3A4A6A', '#5E7A4A', '#D8A040']
const PARASOL = ['#F6F4EE', '#2E3A60', '#EAA4B4', '#E8D8A8']
const FAN = ['#F2EEE4', '#E4F0F4', '#FCE8D8']

// Braços (ombro, cotovelo, mão) de cada pose, do lado esquerdo e do direito da figura de frente.
type Arm = [Pt, Pt, Pt]
const REST: Arm[] = [[[-0.19, 0.48], [-0.225, 0.27], [-0.1, 0.14]], [[0.19, 0.48], [0.225, 0.27], [0.1, 0.14]]]
const ARMS: Record<string, Arm[]> = {
  rest: REST,
  point: [REST[0], [[0.19, 0.48], [0.3, 0.69], [0.37, 0.93]]],
  wave: [REST[0], [[0.19, 0.48], [0.32, 0.64], [0.34, 0.9]]],
  photo: [[[-0.19, 0.48], [-0.24, 0.73], [-0.06, 0.94]], [[0.19, 0.48], [0.24, 0.73], [0.06, 0.94]]],
  camera: [[[-0.19, 0.48], [-0.22, 0.37], [-0.08, 0.66]], [[0.19, 0.48], [0.22, 0.37], [0.08, 0.66]]],
  fan: [REST[0], [[0.19, 0.48], [0.25, 0.33], [0.15, 0.58]]],
  parasol: [REST[0], [[0.19, 0.48], [0.235, 0.3], [0.1, 0.42]]],
}
const POSE: Record<string, string> = { r: 'rest', o: 'rest', k: 'rest', p: 'point', w: 'wave', B: 'photo', c: 'camera', f: 'fan', h: 'parasol' }
const torso = (g: number): Pt[] => [
  [-0.15 * g, 0.02], [-0.185 * g, 0.28], [-0.205 * g, 0.45], [-0.16 * g, 0.53], [-0.05, 0.565],
  [0.05, 0.565], [0.16 * g, 0.53], [0.205 * g, 0.45], [0.185 * g, 0.28], [0.15 * g, 0.02],
]
// Camadas dentro de uma fileira.
const L = { parasol: 0, bench: 1, cushion: 2, hairBack: 3, arm: 4, body: 5, shade: 6, light: 7, armBack: 7.5, skin: 8, collar: 8.5, hair: 9, face: 10, hat: 11, scarf: 12, blanket: 13, raised: 14, hand: 15, prop: 16 }

function seated(c: Sheet, fxs: Fx[], { a, b, mark, n }: Seat, lite: boolean) {
  const back = mark === 'B'
  const f = fig(P(a, b, SEAT), K(a, b) * (mark === 'k' ? 0.72 : 0.88 + noise(n) * 0.1))
  const skin = pick(SKIN, n + 1)
  const hair = mark === 'o' ? GRAY_HAIR : pick(HAIR, n + 2)
  const style = mark === 'o' ? 4 : mark === 'k' ? 0 : Math.floor(noise(n + 3) * 4)
  const wave: Piece[] = []
  SEASON_LIST.forEach((s) => {
    const when = [s]
    const wear = pick(WEAR[s], n + 5 + s * 11)
    const kind = s === 1 ? 'tee' : s === 3 ? 'coat' : noise(n + 7 + s) < 0.5 ? 'jacket' : 'knit'
    const g = kind === 'coat' ? 1.12 : kind === 'knit' ? 1.04 : 1
    const pose = (mark === 'f' || mark === 'h') && s !== 1 ? 'rest' : POSE[mark]
    ARMS[pose].forEach(([S, E, H], side) => {
      const up = H[1] > 0.3
      const z = up ? (back ? L.armBack : L.raised) : L.arm
      const sleeve = kind === 'tee' ? bone(f, S, mix(S, E, 0.45), 0.058 * g, 0.054 * g) : bone(f, S, E, 0.055 * g, 0.048 * g)
      const fore = kind === 'tee' ? bone(f, mix(S, E, 0.4), E, 0.042, 0.04) + bone(f, E, H, 0.04, 0.032) : bone(f, E, mix(E, H, 0.86), 0.048 * g, 0.042 * g)
      c.put(z, sleeve, wear, { on: when })
      // O antebraço que acena vai num grupo que gira no cotovelo.
      if (pose === 'wave' && side === 1) {
        wave.push({ d: fore, fill: kind === 'tee' ? skin : wear, on: when }, { d: oval(f, H[0], H[1] + 0.015, 0.04, 0.05), fill: skin, on: when })
        return
      }
      c.put(z, fore, kind === 'tee' ? skin : wear, { on: when })
      c.put(up ? (back ? L.armBack : L.hand) : L.arm, oval(f, H[0], H[1], 0.036), skin, { on: when })
      if (pose === 'point' && side === 1) c.put(L.hand, bone(f, H, [H[0] + 0.025, H[1] + 0.075], 0.012), skin, { on: when })
    })
    c.put(L.body, outline(f, torso(g)), wear, { on: when })
    c.put(L.shade, outline(f, [[-0.15 * g, 0.02], [-0.19 * g, 0.3], [-0.2 * g, 0.46], [-0.14 * g, 0.52], [-0.09, 0.3], [-0.07, 0.02]]), '#000000', { o: 0.16, on: when })
    if (!back) c.put(L.light, outline(f, [[0.08, 0.5], [0.17 * g, 0.5], [0.2 * g, 0.42], [0.15 * g, 0.36]]), '#FFFFFF', { o: 0.16, on: when })
    if (kind === 'jacket' && !back) {
      c.put(L.light, poly(f, [[-0.06, 0.56], [0.06, 0.56], [0.012, 0.3], [-0.012, 0.3]]), pick(INNER, n + 13), { on: when })
      if (!lite) c.put(L.light, trace(f, [[-0.065, 0.56], [-0.015, 0.3], [-0.02, 0.04]]) + trace(f, [[0.065, 0.56], [0.015, 0.3]]), 'none', stroke(shade(wear, 0.72), 0.03 * f.k, 1, when))
    }
    if (kind === 'knit' && !lite) c.put(L.light, poly(f, [[-0.15 * g, 0.02], [0.15 * g, 0.02], [0.155 * g, 0.07], [-0.155 * g, 0.07]]) + oval(f, 0, 0.555, 0.065, 0.02), shade(wear, 0.86), { on: when })
    if (kind === 'coat') {
      c.put(L.collar, outline(f, [[-0.1, 0.52], [-0.085, 0.62], [0, 0.6], [0.085, 0.62], [0.1, 0.52], [0, 0.5]]), shade(wear, 0.82), { on: when })
      // Casaco acolchoado: os gomos atravessados.
      if (!lite && noise(n + 17) < 0.55) {
        c.put(L.light, [0.12, 0.25, 0.38].map((v) => trace(f, [[-0.19 * g, v], [0, v - 0.02], [0.19 * g, v]])).join(''), 'none', stroke(shade(wear, 0.74), 0.014 * f.k, 0.9, when))
      }
      if (!lite && !back) c.put(L.light, trace(f, [[0, 0.5], [0, 0.04]]), 'none', stroke(shade(wear, 0.6), 0.012 * f.k, 0.9, when))
    }
    if (kind === 'tee' && !back) c.put(L.light, oval(f, 0, 0.535, 0.05, 0.03), skin, { on: when })
    // Lenço no pescoço: claro na primavera, quente no outono e no inverno.
    const scarf = SCARF[s].length > 0 && noise(n + 19 + s) < [0.15, 0, 0.35, 0.6][s] ? pick(SCARF[s], n + 23 + s) : null
    if (scarf) {
      c.put(L.scarf, outline(f, [[-0.105, 0.5], [-0.095, 0.585], [0, 0.605], [0.095, 0.585], [0.105, 0.5], [0, 0.525]]), scarf, { on: when })
      if (!back) c.put(L.scarf, poly(f, [[0.02, 0.52], [0.075, 0.52], [0.085, 0.33], [0.04, 0.34]]), shade(scarf, 0.9), { on: when })
    }
    // Chapéus: de palha e bonés no verão, chapéu de pano na primavera, boina no outono, gorro de lã no inverno.
    const roll = noise(n + 29 + s)
    const hat = s === 1 ? (mark === 'k' || roll < 0.16 ? 'cap' : roll < 0.42 && mark !== 'h' ? 'straw' : '') : s === 0 ? (roll < 0.14 ? 'bucket' : '') : s === 2 ? (roll < 0.2 ? 'beret' : '') : roll < 0.55 ? 'beanie' : ''
    if (hat === 'straw') {
      c.put(L.hat, oval(f, 0, 0.79, 0.19, 0.078), '#E2C688', { on: when })
      if (!lite) c.put(L.hat, trace(f, [[-0.16, 0.79], [0.16, 0.79]]) + trace(f, [[-0.12, 0.75], [0.12, 0.75]]), 'none', stroke('#C8A866', 0.008 * f.k, 0.8, when))
      c.put(L.hat + 0.1, oval(f, 0, 0.805, 0.09, 0.034), pick(['#9A2E2A', '#2A3A5A', '#1E1E1E'], n + 31), { on: when })
      c.put(L.hat + 0.2, oval(f, 0, 0.83, 0.086, 0.042), '#EBD196', { on: when })
    }
    if (hat === 'cap') {
      const cap = pick(['#2E4068', '#FFFFFF', '#C83A3A', '#3E6A4A'], n + 37)
      c.put(L.hat, oval(f, 0, 0.785, 0.088, 0.062), cap, { on: when })
      if (!back) c.put(L.hat + 0.1, oval(f, 0, 0.748, 0.078, 0.028), shade(cap, 0.8), { on: when })
    }
    if (hat === 'bucket') {
      const cap = pick(['#E8DCC0', '#B6CCE6', '#F2C6CE'], n + 41)
      c.put(L.hat, oval(f, 0, 0.775, 0.125, 0.052), shade(cap, 0.92), { on: when })
      c.put(L.hat + 0.1, oval(f, 0, 0.805, 0.087, 0.05), cap, { on: when })
    }
    if (hat === 'beret') c.put(L.hat, oval(f, 0.015, 0.812, 0.1, 0.044) + oval(f, 0.02, 0.85, 0.012), pick(['#7E3A30', '#2A2A30', '#C8922E'], n + 43), { on: when })
    if (hat === 'beanie') {
      const cap = pick(BEANIE, n + 47)
      c.put(L.hat, outline(f, [[-0.09, 0.735], [-0.088, 0.8], [-0.045, 0.85], [0.045, 0.85], [0.088, 0.8], [0.09, 0.735]]), cap, { on: when })
      c.put(L.hat + 0.1, poly(f, [[-0.092, 0.732], [0.092, 0.732], [0.09, 0.765], [-0.09, 0.765]]), shade(cap, 0.85), { on: when })
      if (noise(n + 53) < 0.6) c.put(L.hat + 0.2, oval(f, 0, 0.865, 0.032), shade(cap, 1.08), { on: when })
    }
    if (s === 1 && !back && !lite && noise(n + 59) < 0.14) c.put(L.face + 0.3, oval(f, -0.032, 0.707, 0.03, 0.021) + oval(f, 0.032, 0.707, 0.03, 0.021) + bone(f, [-0.01, 0.712], [0.01, 0.712], 0.005), '#1A1C20', { on: when })
    // Sombrinha (higasa) inclinada para trás sobre o ombro: o pano visto de cima, em gomos, e o cabo até a mão.
    if (pose === 'parasol') {
      const color = pick(PARASOL, n + 61)
      const top = f.at(0.13, 1.14)
      const rim = span(0, 1, 8).map((t): Pt => {
        const ang = Math.PI * (1.05 + t * 2)
        return f.at(0.1 + Math.cos(ang) * 0.46, 1.05 + Math.sin(ang) * 0.23)
      })
      const scallops = `M${pt(rim[0])}${rim.slice(1).map((q, i) => `Q${pt(mix(mid(rim[i], q), top, -0.12))} ${pt(q)}`).join('')}Z`
      c.put(L.parasol, scallops, color, { on: when })
      c.put(L.parasol + 0.1, rim.slice(0, 8).filter((_, i) => i % 2 === 0).map((q, i) => shape([top, q, rim[i * 2 + 1]])).join(''), shade(color, 0.88), { on: when })
      if (!lite) c.put(L.parasol + 0.2, rim.map((q) => line([top, q])).join(''), 'none', stroke(shade(color, 0.7), 0.008 * f.k, 0.8, when))
      c.put(L.raised, bone(f, [0.1, 0.42], [0.118, 0.62], 0.011), '#3A2E26', { on: when })
    }
    if (pose === 'fan') {
      const fan = f.at(0.15, 0.58)
      fxs.push({
        fx: 'fan',
        at: fan,
        style: { animationDelay: `${-noise(n) * 0.8}s` },
        pieces: [
          { d: bone(f, [0.15, 0.58], [0.17, 0.66], 0.01), fill: '#6A4A2A', on: when },
          { d: oval(f, 0.18, 0.75, 0.075, 0.088), fill: pick(FAN, n + 67), on: when },
          { d: trace(f, [[0.12, 0.72], [0.18, 0.76], [0.24, 0.72]]), fill: 'none', stroke: '#3A6AA8', w: 0.012 * f.k, on: when },
        ],
      })
    }
  })
  if (wave.length > 0) fxs.push({ fx: 'wave', at: f.at(0.32, 0.64), pieces: wave, style: { animationDelay: `${-noise(n + 2) * 0.9}s` } })
  // Cabeça (de frente ou de costas), pescoço e cabelo, iguais o ano inteiro.
  c.put(L.skin, poly(f, [[-0.033, 0.52], [0.033, 0.52], [0.032, 0.64], [-0.032, 0.64]]), skin)
  if (back) {
    if (style === 1 || style === 3) c.put(L.hair, outline(f, [[-0.09, 0.76], [-0.11, 0.6], [-0.1, 0.44], [0, 0.42], [0.1, 0.44], [0.11, 0.6], [0.09, 0.76], [0, 0.82]]), hair)
    c.put(L.hair, oval(f, 0, 0.71, 0.082, 0.098), hair)
    if (style === 2) c.put(L.hair, oval(f, 0, 0.79, 0.042), hair)
    if (!lite) c.put(L.face, trace(f, [[-0.05, 0.77], [-0.02, 0.69], [-0.03, 0.62]]) + trace(f, [[0.04, 0.78], [0.03, 0.7]]), 'none', stroke(shade(hair, 1.5), 0.008 * f.k, 0.6))
  } else {
    if (style === 1) c.put(L.hairBack, outline(f, [[-0.09, 0.76], [-0.115, 0.6], [-0.12, 0.44], [-0.06, 0.42], [0.06, 0.42], [0.12, 0.44], [0.115, 0.6], [0.09, 0.76], [0, 0.83]]), hair)
    c.put(L.hair, style === 3 ? outline(f, [[-0.098, 0.63], [-0.104, 0.75], [-0.06, 0.825], [0.06, 0.825], [0.104, 0.75], [0.098, 0.63]]) : oval(f, 0, 0.735, 0.084, 0.088), hair)
    if (style === 2) c.put(L.hair, oval(f, 0.0, 0.835, 0.042), hair)
    c.put(L.face, oval(f, 0, 0.695, 0.072, 0.083) + oval(f, -0.073, 0.7, 0.016, 0.022) + oval(f, 0.073, 0.7, 0.016, 0.022), skin)
    if (style === 4) c.put(L.face + 0.05, oval(f, 0, 0.765, 0.05, 0.03), shade(skin, 1.03))
    if (style === 1 || style === 3) c.put(L.face + 0.1, outline(f, [[-0.076, 0.765], [-0.07, 0.735], [-0.02, 0.752], [0.03, 0.748], [0.072, 0.732], [0.076, 0.765], [0, 0.795]]), hair)
    if (!lite) {
      c.put(L.face + 0.2, oval(f, -0.027, 0.708, 0.009) + oval(f, 0.027, 0.708, 0.009), '#2A1E18')
      c.put(L.face + 0.2, oval(f, 0.004, 0.676, 0.01, 0.006), shade(skin, 0.86))
      c.put(L.face + 0.2, oval(f, -0.042, 0.68, 0.014, 0.01) + oval(f, 0.042, 0.68, 0.014, 0.01), '#E89A88', { o: 0.35 })
    }
  }
  // O que cada um segura o ano inteiro: o celular erguido para a ponte, a câmera no rosto.
  if (mark === 'B') {
    const phone = pick(['#25272C', '#E8E4DC', '#E8A8B8'], n + 71)
    c.put(L.armBack + 0.1, poly(f, [[-0.04, 0.9], [0.04, 0.9], [0.04, 1.03], [-0.04, 1.03]]), phone)
    if (!lite) c.put(L.armBack + 0.2, oval(f, -0.022, 1.012, 0.009), '#0C0C0E')
  }
  if (mark === 'c') {
    c.put(L.prop, poly(f, [[-0.088, 0.642], [0.088, 0.642], [0.088, 0.735], [0.03, 0.735], [0.02, 0.755], [-0.03, 0.755], [-0.04, 0.735], [-0.088, 0.735]]), '#1E1F22')
    c.put(L.prop + 0.1, oval(f, 0.02, 0.69, 0.034), '#4A4D52')
    c.put(L.prop + 0.2, oval(f, 0.02, 0.69, 0.02), '#0C0D10')
    if (!lite) c.put(L.prop + 0.3, oval(f, 0.012, 0.698, 0.006), '#FFFFFF', { o: 0.8 })
  }
}

/*
 * Barqueiros de pé: calça cinza-clara, tabi de borracha escuros, happi azul-marinho de gola escura com letras brancas,
 * a faixa vermelha na cintura e a toalha amarrada na testa. De costas aparece o 保 (de Hozu) branco no happi.
 */
const HAPPI = '#1F2B4E'
const HAPPI_DARK = '#121A30'
const SASH = '#C3272B'
const PANTS = '#C8CAC4'
const TABI = '#1B1F2C'
const TAN = '#C48C60'
const TOWEL = '#F0EEE6'
const WINTER_SLEEVE = '#2C303C'
// 保 em traços, numa caixa de 0 a 1 (x para a direita, y para baixo).
const HO: Pt[][] = [
  [[0.24, 0.02], [0.04, 0.4]], [[0.15, 0.22], [0.15, 1]],
  [[0.42, 0.08], [0.9, 0.08], [0.9, 0.38], [0.42, 0.38], [0.42, 0.08]],
  [[0.34, 0.56], [0.98, 0.56]], [[0.66, 0.42], [0.66, 1]], [[0.64, 0.6], [0.36, 0.94]], [[0.68, 0.6], [0.98, 0.92]],
]

function boatman(c: Sheet, f: Fig, back: boolean, lite: boolean) {
  ;[-1, 1].forEach((side) => {
    c.put(0, outline(f, [[side * 0.03, 0.86], [side * 0.215, 0.84], [side * 0.205, 0.5], [side * 0.19, 0.12], [side * 0.1, 0.08], [side * 0.085, 0.48], [side * 0.05, 0.72]]), PANTS)
    c.put(1, oval(f, side * 0.145, 0.045, 0.072, 0.042) + poly(f, [[side * 0.1, 0.04], [side * 0.19, 0.04], [side * 0.19, 0.16], [side * 0.1, 0.16]]), TABI)
  })
  c.put(1, outline(f, [[-0.2, 0.84], [-0.2, 0.5], [-0.19, 0.14], [-0.15, 0.14], [-0.16, 0.5], [-0.15, 0.8]]), '#000000', { o: 0.14 })
  c.put(1, trace(f, [[0, 0.84], [-0.02, 0.7]]), 'none', stroke('#8E908C', 0.012 * f.k))
  c.put(2, poly(f, [[-0.25, 0.7], [-0.245, 1.1], [-0.235, 1.34], [-0.2, 1.43], [-0.075, 1.47], [0.075, 1.47], [0.2, 1.43], [0.235, 1.34], [0.245, 1.1], [0.25, 0.7]]), HAPPI)
  c.put(3, poly(f, [[-0.25, 0.7], [-0.245, 1.1], [-0.235, 1.34], [-0.2, 1.43], [-0.16, 1.4], [-0.18, 1.0], [-0.2, 0.7]]), '#000000', { o: 0.22 })
  c.put(3, poly(f, [[0.2, 1.43], [0.235, 1.34], [0.245, 1.1], [0.21, 1.1], [0.2, 1.35]]), '#FFFFFF', { o: 0.1 })
  if (back) {
    if (!lite) c.put(4, HO.map((stroke3) => trace(f, stroke3.map(([x, y]): Pt => [-0.14 + x * 0.28, 1.34 - y * 0.4]))).join(''), 'none', stroke('#F4F4F0', 0.034 * f.k))
    c.put(4, poly(f, [[-0.07, 1.47], [0.07, 1.47], [0.06, 1.42], [-0.06, 1.42]]), HAPPI_DARK)
  } else {
    c.put(4, poly(f, [[-0.075, 1.465], [0.075, 1.465], [0.022, 1.0], [-0.022, 1.0]]), HAPPI_DARK)
    c.put(4, trace(f, [[-0.088, 1.47], [-0.03, 1.0], [-0.035, 0.7]]) + trace(f, [[0.088, 1.47], [0.03, 1.0], [0.035, 0.7]]), 'none', stroke('#0C1224', 0.055 * f.k))
    if (!lite) {
      const marks = [0.15, 0.3, 0.45, 0.62, 0.8].map((t) => {
        const [u, v] = [lerp(0.083, 0.03, t), lerp(1.43, 1.02, t)]
        return trace(f, [[-u - 0.008, v], [-u + 0.008, v - 0.002]]) + trace(f, [[u - 0.008, v - 0.002], [u + 0.008, v]])
      }).join('')
      c.put(5, marks, 'none', stroke('#E8ECF2', 0.014 * f.k))
    }
  }
  // Motivo branco da barra do happi.
  if (!lite) c.put(5, span(-0.23, 0.23, 9).map((u) => poly(f, [[u - 0.012, 0.73], [u + 0.012, 0.73], [u + 0.012, 0.76], [u - 0.012, 0.76]])).join(''), '#E8ECF2', { o: 0.85 })
  c.put(6, poly(f, [[-0.252, 0.885], [0.252, 0.885], [0.252, 0.97], [-0.252, 0.97]]), SASH)
  c.put(6.1, trace(f, [[-0.25, 0.885], [0.25, 0.885]]), 'none', stroke('#000000', 0.012 * f.k, 0.3))
  c.put(6.2, oval(f, 0.17, 0.93, 0.04, 0.035) + bone(f, [0.17, 0.92], [0.2, 0.79], 0.022, 0.018) + bone(f, [0.16, 0.92], [0.13, 0.8], 0.02, 0.016), shade(SASH, 0.86))
  c.put(7, poly(f, [[-0.04, 1.42], [0.04, 1.42], [0.04, 1.52], [-0.04, 1.52]]), TAN)
  if (back) {
    c.put(8, oval(f, 0, 1.6, 0.086, 0.1) + oval(f, -0.085, 1.58, 0.016, 0.022) + oval(f, 0.085, 1.58, 0.016, 0.022), '#16120F')
    c.put(9, poly(f, [[-0.087, 1.625], [0.087, 1.625], [0.085, 1.665], [-0.085, 1.665]]) + bone(f, [0.0, 1.64], [-0.03, 1.52], 0.014) + bone(f, [0.0, 1.64], [0.035, 1.53], 0.014), TOWEL)
  } else {
    c.put(8, oval(f, 0, 1.625, 0.088, 0.085), '#16120F')
    c.put(9, oval(f, 0, 1.582, 0.076, 0.09) + oval(f, -0.077, 1.585, 0.016, 0.022) + oval(f, 0.077, 1.585, 0.016, 0.022), TAN)
    c.put(10, poly(f, [[-0.084, 1.63], [0.084, 1.63], [0.082, 1.672], [-0.082, 1.672]]) + oval(f, -0.088, 1.655, 0.026, 0.022) + bone(f, [-0.09, 1.65], [-0.13, 1.6], 0.012), TOWEL)
    if (!lite) {
      c.put(11, oval(f, -0.028, 1.585, 0.009) + oval(f, 0.028, 1.585, 0.009), '#1E1612')
      c.put(11, trace(f, [[-0.02, 1.53], [0.02, 1.53]]), 'none', stroke('#7A4A34', 0.008 * f.k))
      c.put(11, trace(f, [[-0.075, 1.65], [0.075, 1.65]]), 'none', stroke('#2E4C8A', 0.01 * f.k, 0.7))
    }
  }
}

// Braço de barqueiro: manga larga do happi, antebraço nu (de manga escura no inverno) e a mão.
function boatArm(f: Fig, S: Pt, H: Pt, bend: number): Ink[] {
  const E = ik(S, H, 0.3, 0.29, bend)
  return [
    { d: bone(f, S, mix(S, E, 1.08), 0.08, 0.075), fill: HAPPI },
    { d: bone(f, mix(S, E, 0.5), mix(S, E, 1.06), 0.05, 0.04), fill: '#000000', o: 0.18 },
    { d: bone(f, E, H, 0.048, 0.038), fill: TAN, on: [0, 1, 2] },
    { d: bone(f, E, H, 0.052, 0.042), fill: WINTER_SLEEVE, on: [3] },
    { d: oval(f, H[0], H[1], 0.048), fill: TAN },
  ]
}

// Remo ou vara de p0 a p1, de raio r0 a r1 (m); a pá alarga até blade nos últimos (1 - from) dele.
function oar(p0: V3, p1: V3, r0: number, r1: number, blade: number, from: number, color: string): Ink[] {
  const [q0, q1, qb] = [P3(p0), P3(p1), P3(along(p0, p1, from))]
  const [k0, k1] = [K(p0[0], p0[1]), K(p1[0], p1[1])]
  return [
    { d: capsule(q0, qb, r0 * k0, r1 * k1), fill: color },
    { d: blade > 0 ? capsule(qb, q1, r1 * k1, blade * k1) : '', fill: shade(color, 0.92) },
    { d: line([mix(q0, qb, 0.05), mix(q0, qb, 0.95)]), fill: 'none', stroke: '#FFFFFF', w: 0.8, o: 0.35 },
  ]
}

// Vara de bambu, com os nós escuros.
function pole(p0: V3, p1: V3, lite: boolean): Ink[] {
  const knots = lite ? '' : span(0.06, 0.96, 12).map((t) => {
    const [a, b, h] = along(p0, p1, t)
    const q = P(a, b, h)
    const r = 0.03 * K(a, b)
    const ang = angleOf(P3(p0), P3(p1)) + 90
    const [dx, dy] = [Math.cos((ang * Math.PI) / 180) * r, Math.sin((ang * Math.PI) / 180) * r]
    return line([[q[0] - dx, q[1] - dy], [q[0] + dx, q[1] + dy]])
  }).join('')
  return [
    ...oar(p0, p1, 0.024, 0.032, 0, 1, BAMBOO),
    { d: knots, fill: 'none', stroke: '#6E6232', w: 1.3, o: 0.9 },
  ]
}

// Onde ficam os pés dos barqueiros: o do leme no estrado da popa, o da vara no fundo, a boreste, o do remo na proa.
const HELMSMAN: V3 = [-5.45, 0.18, deck(-5.45)]
const POLEMAN: V3 = [2.85, 0.74, FLOOR]
const PUSHER: V3 = [2.95, 0.74, FLOOR]
const ROWER: V3 = [4.5, -0.4, deck(4.5)]
// Remo-leme da popa (kaji) e remo da proa (kai): o punho, a ponta da pá na água e o apoio na borda (pivô).
const HELM_HANDLE: V3 = [-5.05, -0.22, 1.45]
const HELM_TIP: V3 = [-9.2, -2.3, -0.06]
const HELM_PIVOT = along(HELM_HANDLE, HELM_TIP, 0.2)
const KAI_HANDLE: V3 = [4.8, -0.25, 1.75]
const KAI_TIP: V3 = [5.55, -2.0, -0.06]
const KAI_PIVOT = along(KAI_HANDLE, KAI_TIP, 0.314)
// A vara: em descanso, de pé ao lado do barqueiro; no empurrão, cravada numa pedra do leito, para fora de boreste.
const POLE_REST: [V3, V3] = [[3.1, 0.9, 0.05], [2.35, 1.0, 4.45]]
const POLE_PLANT: V3 = [3.75, 2.5, -0.1]
const POLE_GRIP: V3 = [3.15, 1.06, 1.38]
const POLE_TOP = along(POLE_PLANT, POLE_GRIP, 2)

/*
 * Cobertura de inverno (barco de kotatsu): armação de tubos finos com arcos, teto abaulado e laterais de vinil
 * transparente, da última fileira até a frente dos passageiros; o cano do fogareiro sai do teto.
 */
const COVER = { back: -4.95, front: 2.75, eave: 1.48, ridge: 1.74 }
const POSTS = [-4.95, -3.05, -1.15, 0.8, 2.75]
const VINYL = '#D6E6EE'
const FRAME = '#4A4E54'
const coverW = (a: number) => half(a) - 0.05
const roof = (a: number, t: number) => P(a, t * coverW(a), COVER.eave + (COVER.ridge - COVER.eave) * (1 - t * t))
const arch = (a: number, t0 = -1, t1 = 1) => span(t0, t1, 10).map((t) => roof(a, t))
const eave = (t: number, a0 = COVER.back, a1 = COVER.front) => span(a0, a1, 12).map((a) => roof(a, t))
const gunwale = (side: number, a0 = COVER.back, a1 = COVER.front) => span(a0, a1, 12).map((a) => P(a, side * coverW(a), sheer(a)))
const post = (a: number, side: number) => line([P(a, side * coverW(a), sheer(a)), roof(a, side)])

function coverFar(c: Sheet) {
  const when: Season[] = [3]
  c.put(0, shape([...arch(COVER.back), P(COVER.back, -coverW(COVER.back), sheer(COVER.back)), P(COVER.back, coverW(COVER.back), sheer(COVER.back))]), VINYL, { o: 0.16, on: when })
  c.put(0, shape([...eave(1), ...gunwale(1).reverse()]), VINYL, { o: 0.14, on: when })
  c.put(1, line(arch(COVER.back)) + line(eave(1)), 'none', stroke(FRAME, 1.1, 1, when))
}

function coverNear(c: Sheet, lite: boolean) {
  const when: Season[] = [3]
  c.put(0, shape([...eave(-1), ...gunwale(-1).reverse()]), VINYL, { o: 0.14, on: when })
  c.put(0, shape([...arch(COVER.front), P(COVER.front, coverW(COVER.front), sheer(COVER.front)), P(COVER.front, -coverW(COVER.front), sheer(COVER.front))]), VINYL, { o: 0.1, on: when })
  c.put(1, shape([...eave(-1), ...arch(COVER.front), ...eave(1).reverse(), ...arch(COVER.back).reverse()]), VINYL, { o: 0.24, on: when })
  c.put(2, [...POSTS.map((a) => line(arch(a))), line(eave(-1)), line(eave(0)), line(arch(COVER.front)), post(COVER.front, 1)].join(''), 'none', stroke(FRAME, 1.1, 1, when))
  // Brilho do vinil: faixas claras na frente e no teto.
  c.put(3, [0.2, 0.45].map((t) => line([mix(roof(COVER.front, -0.9), roof(COVER.back, -0.9), t), mix(roof(COVER.front, 0.2), roof(COVER.back, 0.2), t + 0.12)])).join('') +
    line([mix(P(COVER.front, -0.7, 0.9), P(COVER.front, -0.7, 1.4), 0), P(COVER.front, -0.2, 1.5)]), 'none', stroke('#FFFFFF', 2.2, 0.35, when))
  if (!lite) c.put(3, span(COVER.back + 0.5, COVER.front - 0.3, 6).map((a) => line([P(a, -coverW(a), sheer(a) + 0.04), P(a + 0.06, -coverW(a), COVER.eave - 0.04)])).join(''), 'none', stroke('#FFFFFF', 0.8, 0.3, when))
  // Neve no teto em placas soltas perto da cumeeira: o vinil aquecido derrete o resto, e os passageiros continuam à vista.
  const snow = Array.from({ length: 11 }, (_, i) => {
    const [a, t] = [lerp(COVER.back + 0.3, COVER.front - 0.4, noise(i * 7 + 2)), (noise(i * 3) - 0.5) * 0.9]
    const k = K(a, 0)
    return blob(roof(a, t), (0.12 + noise(i * 5) * 0.22) * k, (0.05 + noise(i * 11) * 0.06) * k, 600 + i, 0.45)
  }).join('')
  c.put(4, snow, SNOW, { on: when, o: 0.92 })
  c.put(5, line(eave(-0.5, COVER.back + 0.6, COVER.front - 0.9)), 'none', stroke(SNOW, 1.6, 0.7, when))
  // Cano do fogareiro do kotatsu.
  const [ca, cb] = [-1.7, 0.42]
  const base = COVER.eave + (COVER.ridge - COVER.eave) * (1 - (cb / coverW(ca)) ** 2)
  c.put(6, capsule(P(ca, cb, base), P(ca, cb, base + 0.42), 0.05 * K(ca, cb), 0.05 * K(ca, cb)), '#2A2A2C', { on: when })
  c.put(7, dot(P(ca, cb, base + 0.45), 0.1 * K(ca, cb), 0.04 * K(ca, cb)), '#3A3A3E', { on: when })
}
const CHIMNEY = P(-1.7, 0.42, 2.18)

// Monta o barco, de trás para a frente (a ordem de pintura), com os passageiros das fileiras.
// Bafo no frio: três nuvenzinhas que saem da boca do barqueiro, crescem e somem.
const breath = (f: Fig, delay: number): Fx => ({
  fx: 'breath',
  at: f.at(0.04, 1.53),
  pieces: [[0.08, 1.53, 0.035], [0.17, 1.51, 0.05], [0.28, 1.5, 0.07]].map(([u, v, r], j) => ({ d: dot(f.at(u, v), r * f.k, r * 0.75 * f.k), fill: '#F4F6F6', o: 0.6 - j * 0.15, on: [3] as Season[] })),
  style: { animationDelay: `${delay}s` },
})

function build(rows: string[], seed: number, lite: boolean): Piece[] {
  const out: Piece[] = []
  const flush = (c: Sheet) => out.push(...c.take())
  const helm = (pieces: Piece[]): Fx => ({ fx: 'helm', at: P3(HELM_PIVOT), pieces, style: { '--swing': '5deg' } as CSSProperties })

  // Remo-leme: a parte de fora, atrás da popa, antes do casco.
  out.push(helm(oar(HELM_PIVOT, HELM_TIP, 0.045, 0.04, 0.13, 0.62, OAR)))
  // Popa e o lado de dentro de boreste.
  const back = sheet()
  const xs = span(-5.98, 5.98, 40)
  back.put(0, shape([...xs.map((a) => P(a, half(a), sheer(a))), ...[...xs].reverse().map((a) => P(a, inner(a), FLOOR))]), INSIDE)
  back.put(1, shape([...span(STERN_DECK, BOW_DECK, 20).map((a) => P(a, inner(a), FLOOR)), ...span(BOW_DECK, STERN_DECK, 20).map((a) => P(a, -inner(a), FLOOR))]), FLOOR_WOOD)
  if (!lite) {
    // Cavernas (as costelas por dentro) e as tábuas do fundo.
    back.put(2, span(STERN_DECK, BOW_DECK, 15).map((a) => capsule(P(a, inner(a), FLOOR), P(a, half(a) - 0.04, sheer(a) - 0.03), 0.9, 0.9)).join(''), WOOD_SHADE)
    back.put(2, [-0.6, -0.2, 0.2, 0.6].map((t) => line(span(STERN_DECK, BOW_DECK, 10).map((a) => P(a, t * inner(a), FLOOR)))).join(''), 'none', stroke(WOOD_DARK, 0.7, 0.6))
    back.put(2, line(xs.map((a) => P(a, half(a) - 0.06, lerp(FLOOR, sheer(a), 0.5)))), 'none', stroke(WOOD_DARK, 0.8, 0.5))
  }
  if (!lite) {
    // Remo de reserva deitado no fundo junto ao costado de boreste, e a cuia de tirar água atrás do primeiro banco.
    const [r0, r1] = [P(-4.7, inner(-4.7) - 0.14, FLOOR + 0.04), P(2.2, inner(2.2) - 0.14, FLOOR + 0.04)]
    back.put(2.5, capsule(r0, r1, 0.035 * K(-4.7, 0.9), 0.035 * K(2.2, 0.9)), OAR)
    back.put(2.5, blob(mix(r1, P(3.2, inner(3.2) - 0.16, FLOOR + 0.04), 0.5), 0.5 * K(2.7, 0.9), 0.09 * K(2.7, 0.9), 41, 0.1), OAR)
    back.put(2.6, dot(P(-4.75, -0.35, FLOOR + 0.05), 0.13 * K(-4.75, -0.35), 0.07 * K(-4.75, -0.35)), '#6E5233')
    back.put(2.6, capsule(P(-4.75, -0.22, FLOOR + 0.06), P(-4.62, 0.12, FLOOR + 0.08), 1, 1), '#6E5233')
  }
  back.put(3, shape([...xs.map((a) => P(a, half(a) + 0.03, sheer(a) + 0.01)), ...[...xs].reverse().map((a) => P(a, half(a) - 0.07, sheer(a) + 0.01))]), CAP)
  // Estrado da popa, onde fica o barqueiro do leme, e a tábua de trás.
  const sd = span(-5.98, STERN_DECK, 4)
  back.put(4, shape([...sd.map((a) => P(a, inner(a) + 0.04, deck(a))), ...[...sd].reverse().map((a) => P(a, -inner(a) - 0.04, deck(a)))]), WOOD)
  back.put(5, shape([P(STERN_DECK, inner(STERN_DECK), deck(STERN_DECK)), P(STERN_DECK, -inner(STERN_DECK), deck(STERN_DECK)), P(STERN_DECK, -inner(STERN_DECK), FLOOR), P(STERN_DECK, inner(STERN_DECK), FLOOR)]), WOOD_SHADE)
  back.put(6, shape([P(-6, half(-6) + 0.03, sheer(-6) + 0.02), P(-6, -half(-6) - 0.03, sheer(-6) + 0.02), P(-5.9, -half(-6) - 0.02, sheer(-6) + 0.02), P(-5.9, half(-6) + 0.02, sheer(-6) + 0.02)]), CAP)
  if (!lite) back.put(6, [-5.75, -5.5, -5.25].map((a) => line([P(a, inner(a) + 0.04, deck(a)), P(a, -inner(a) - 0.04, deck(a))])).join(''), 'none', stroke(WOOD_DARK, 0.7, 0.6))
  // Forquilha do leme na quina de bombordo.
  back.put(7, capsule(P(-5.97, -0.72, sheer(-6)), P3(HELM_PIVOT), 0.04 * K(-6, -0.7), 0.035 * K(-6, -0.7)), WOOD_DARK)
  flush(back)
  if (!lite) out.push(...fallen([...scatter(7, -5.9, STERN_DECK, seed + 1, deck), ...scatter(9, STERN_DECK, BOW_DECK, seed + 2, () => FLOOR)], seed))

  // Barqueiro do leme, de frente, com o cabo do remo ao lado.
  const helmsman = stand(HELMSMAN)
  out.push(helm(oar(HELM_HANDLE, HELM_PIVOT, 0.04, 0.045, 0, 1, OAR)))
  const hm = sheet()
  boatman(hm, helmsman, false, lite)
  out.push(lite ? { fx: '', at: helmsman.base, pieces: hm.take() } : { fx: 'helm-lean', at: helmsman.base, pieces: hm.take() })
  if (!lite) out.push(breath(helmsman, 0))
  const grip = [local(helmsman, P3(HELM_HANDLE)), local(helmsman, P3(along(HELM_HANDLE, HELM_TIP, 0.08)))]
  out.push(helm([...boatArm(helmsman, [-0.2, 1.38], grip[1], -1), ...boatArm(helmsman, [0.2, 1.38], grip[0], 1)]))

  const far = sheet()
  coverFar(far)
  flush(far)

  // Fileiras, da popa para a proa: os postes de boreste da cobertura, o banco, os passageiros e o costado de bombordo.
  const cast = rows.map((row, r) => [...row].flatMap((mark, i): Seat[] => (mark === '.' ? [] : [{ a: ROWS[r], b: SEATS[i], mark, n: seed + r * 17 + i * 5 }])))
  let edge = -6
  ROWS.forEach((a, r) => {
    const next = a + 0.5
    const c = sheet()
    const fxs: Fx[] = []
    POSTS.filter((p) => p > edge && p <= next).forEach((p) => c.put(-1, post(p, 1), 'none', stroke(FRAME, 1.1, 1, [3])))
    const bench = span(-1, 1, 6)
    c.put(L.bench, shape([...bench.map((t) => P(a - 0.12, t * inner(a), SEAT - 0.02)), ...[...bench].reverse().map((t) => P(a + 0.12, t * inner(a), SEAT - 0.02))]), WOOD_LIGHT)
    c.put(L.bench, shape([...bench.map((t) => P(a + 0.12, t * inner(a), SEAT - 0.02)), ...[...bench].reverse().map((t) => P(a + 0.12, t * inner(a), SEAT - 0.08))]), WOOD_SHADE)
    SEATS.forEach((b, i) => {
      if (rows[r][i] === '.') c.put(L.cushion, smooth([P(a - 0.2, b - 0.2, SEAT), P(a - 0.2, b + 0.2, SEAT), P(a + 0.2, b + 0.2, SEAT + 0.01), P(a + 0.2, b - 0.2, SEAT + 0.01)]), '#34477A')
    })
    cast[r].forEach((seat) => seated(c, fxs, seat, lite))
    // Mantas xadrez sobre o kotatsu, nos colos da fileira, no inverno.
    if (cast[r].length > 0) {
      const bs = cast[r].map(({ b }) => b)
      const [b0, b1] = [Math.max(...bs) + 0.22, Math.min(...bs) - 0.22]
      const blanket = shape([P(a + 0.1, b0, SEAT + 0.24), P(a + 0.1, b1, SEAT + 0.24), P(a + 0.55, b1, SEAT + 0.2), P(a + 0.55, b0, SEAT + 0.2)])
      c.put(L.blanket, blanket, '#A8323A', { on: [3] })
      if (!lite) c.put(L.blanket + 0.1, span(0.15, 0.85, 4).map((t) => line([P(a + 0.1, lerp(b0, b1, t), SEAT + 0.24), P(a + 0.55, lerp(b0, b1, t), SEAT + 0.2)])).join('') + line([P(a + 0.33, b0, SEAT + 0.22), P(a + 0.33, b1, SEAT + 0.22)]), 'none', stroke('#2A2A40', 1.1, 0.7, [3]))
    }
    out.push(...c.take(), ...fxs)
    const wall = sheet()
    portWall(wall, edge - 0.05, next, lite)
    POSTS.filter((p) => p > edge && p <= next).forEach((p) => wall.put(5, post(p, -1), 'none', stroke(FRAME, 1.1, 1, [3])))
    out.push(...wall.take())
    edge = next
  })

  const cover = sheet()
  coverNear(cover, lite)
  flush(cover)
  if (!lite) out.push({ fx: 'steam', at: CHIMNEY, pieces: [0, 1, 2].map((i) => ({ d: blob([CHIMNEY[0] + i * 3, CHIMNEY[1] - 6 - i * 9], 5 + i * 3, 4 + i * 2, 900 + i, 0.4), fill: '#F4F4F2', o: 0.5 - i * 0.12, on: [3] as Season[] })) })

  // Barqueiro da vara: em descanso, de frente, com a vara de pé; de vez em quando vira, crava a vara no leito e empurra.
  const restMan = stand(POLEMAN)
  const rest = sheet()
  boatman(rest, restMan, false, lite)
  const restHands = [0.216, 0.318].map((t) => local(restMan, P3(along(...POLE_REST, t))))
  const restPieces: Piece[] = [...rest.take(), ...(lite ? [] : [breath(restMan, -1.3)]), ...pole(...POLE_REST, lite), ...boatArm(restMan, [-0.2, 1.38], restHands[1], -1), ...boatArm(restMan, [0.2, 1.38], restHands[0], 1)]
  out.push(lite ? { fx: '', at: restMan.base, pieces: restPieces } : { fx: 'pole-rest', at: restMan.base, pieces: restPieces })
  const pushMan = stand(PUSHER, -0.22)
  if (!lite) {
    // De costas, inclinado para a vara: os braços e a vara ficam atrás do corpo, na frente dele.
    const push = sheet()
    boatman(push, pushMan, true, lite)
    const pushHands = [0.45, 0.6].map((t) => local(pushMan, P3(along(POLE_PLANT, POLE_TOP, t))))
    const [pa, pb] = POLE_PLANT
    out.push({
      fx: 'pole-push',
      at: pushMan.base,
      pieces: [
        { fx: 'pole-ring', at: P3(POLE_PLANT), pieces: [{ d: dot(P3(POLE_PLANT), 0.5 * K(pa, pb), 0.16 * K(pa, pb)), fill: 'none', stroke: FOAM, w: 1.6 }] },
        { fx: 'pole-turn', at: P3(POLE_PLANT), pieces: [...pole(POLE_PLANT, POLE_TOP, lite), ...boatArm(pushMan, [-0.2, 1.38], pushHands[0], 1), ...boatArm(pushMan, [0.2, 1.38], pushHands[1], -1)] },
        { fx: 'pole-step', at: pushMan.base, pieces: push.take() },
      ],
    })
  }

  // Proa: o estrado erguido com a corda enrolada e o balde, e o barqueiro do remo.
  const bow = sheet()
  const bd = span(BOW_DECK, 5.98, 8)
  bow.put(0, shape([...bd.map((a) => P(a, half(a) - 0.06, deck(a))), ...[...bd].reverse().map((a) => P(a, -(half(a) - 0.06), deck(a)))]), WOOD)
  if (!lite) {
    bow.put(1, span(BOW_DECK + 0.25, 5.8, 6).map((a) => line([P(a, half(a) - 0.06, deck(a)), P(a, -(half(a) - 0.06), deck(a))])).join(''), 'none', stroke(WOOD_DARK, 0.7, 0.55))
    bow.put(2, [0.17, 0.135, 0.1, 0.065].map((r) => dot(P(5.25, 0.3, deck(5.25) + 0.03), r * K(5.25, 0.3), r * 0.42 * K(5.25, 0.3))).join(''), 'none', stroke('#A89668', 1.4))
    bow.put(2, line([P(5.25, 0.47, deck(5.25) + 0.03), P(5.9, 0.4, sheer(5.9)), P(6.05, 0.3, sheer(6) - 0.2)]), 'none', stroke(ROPE, 1.8))
    bow.put(3, dot(P(4.25, -0.42, deck(4.25) + 0.1), 0.13 * K(4.25, -0.42), 0.06 * K(4.25, -0.42)), '#8A6A42')
    bow.put(3, shape([P(4.12, -0.42, deck(4.12)), P(4.38, -0.42, deck(4.38)), P(4.36, -0.42, deck(4.36) + 0.1), P(4.14, -0.42, deck(4.14) + 0.1)]), '#9C7A4E')
  }
  // Neve no estrado da proa e na borda, no inverno.
  bow.put(4, smooth([P(4.4, 0.6, deck(4.4) + 0.01), P(5.6, 0.4, deck(5.6) + 0.01), P(5.7, -0.35, deck(5.7) + 0.01), P(4.6, -0.75, deck(4.6) + 0.01), P(4.1, -0.2, deck(4.1) + 0.01)]), SNOW, { on: [3], o: 0.85 })
  flush(bow)
  if (!lite) out.push(...fallen(scatter(8, BOW_DECK, 5.8, seed + 3, deck), seed + 50))
  const tail = sheet()
  portWall(tail, edge - 0.05, 6, lite)
  flush(tail)

  const rower = stand(ROWER)
  const rw = sheet()
  boatman(rw, rower, false, lite)
  const kai = (pieces: Piece[], amp: number): Fx => ({ fx: 'row', at: P3(KAI_PIVOT), pieces, style: { '--swing': `${amp}deg` } as CSSProperties })
  out.push(lite ? { fx: '', at: rower.base, pieces: rw.take() } : { fx: 'lean', at: rower.base, pieces: rw.take() })
  if (!lite) out.push(breath(rower, -2.4))
  out.push(kai([...oar(KAI_HANDLE, KAI_TIP, 0.035, 0.04, 0.09, 0.7, OAR), { d: dot(P3(KAI_PIVOT), 0.06 * K(KAI_PIVOT[0], KAI_PIVOT[1]), 0.04 * K(KAI_PIVOT[0], KAI_PIVOT[1])), fill: 'none', stroke: ROPE, w: 1.6 }], 8))
  const kaiHands = [0.03, 0.12].map((t) => local(rower, P3(along(KAI_HANDLE, KAI_TIP, t))))
  out.push(kai([...boatArm(rower, [-0.2, 1.38], kaiHands[0], -1), ...boatArm(rower, [0.2, 1.38], kaiHands[1], 1)], 5))
  // Tolete do remo, cravado na borda de bombordo.
  const pin = sheet()
  const [ta, tb, th] = KAI_PIVOT
  pin.put(0, capsule(P(ta, tb, sheer(ta)), P(ta, tb, th + 0.06), 0.025 * K(ta, tb), 0.02 * K(ta, tb)), WOOD_DARK)

  // Tábua da proa (todate), quadrada e inclinada, com a tampa grossa por cima e as ferragens nas quinas.
  pin.put(1, shape([hull(6, 1, -1), hull(6, 1, 1), hull(6, 0, 1), hull(6, 0, -1)]), WOOD_SHADE)
  if (!lite) pin.put(2, [0.25, 0.5, 0.75].map((t) => line([hull(6, t, -1), hull(6, t, 1)])).join(''), 'none', stroke(WOOD_DARK, 0.9, 0.7))
  const capTop = sheer(6) + 0.06
  pin.put(3, shape([P(6.05, -(half(6) + 0.04), capTop), P(6.05, half(6) + 0.04, capTop), P(6.05, half(6) + 0.04, sheer(6) - 0.03), P(6.05, -(half(6) + 0.04), sheer(6) - 0.03)]), WOOD)
  pin.put(4, shape([P(6.05, -(half(6) + 0.04), capTop), P(6.05, half(6) + 0.04, capTop), P(5.8, half(5.8) + 0.03, capTop), P(5.8, -(half(5.8) + 0.03), capTop)]), WOOD_LIGHT)
  pin.put(5, [-1, 1].map((side) => line([P(6.06, side * (half(6) - 0.02), sheer(6) - 0.03), hull(6, 0.4, side * 0.96), hull(6, 0.4, side * 0.75)])).join(''), 'none', stroke(IRON, 1.8, 0.85))
  if (!lite) pin.put(5, [-1, 1].flatMap((side) => [0.85, 0.6].map((t) => dot(hull(6, t, side * 0.93), 0.9))).join(''), '#8A8078')
  pin.put(6, dot(P(6.08, 0, sheer(6) - 0.18), 0.06 * K(6, 0), 0.07 * K(6, 0)), 'none', stroke(IRON, 1.6))
  pin.put(7, shape([P(6.05, -(half(6) + 0.04), capTop + 0.005), P(6.05, half(6) + 0.04, capTop + 0.005), P(5.85, half(5.85) + 0.03, capTop + 0.005), P(5.85, -(half(5.85) + 0.03), capTop + 0.005)]), SNOW, { on: [3], o: 0.9 })
  flush(pin)
  return out
}

/*
 * A água em volta do casco, numa camada que não balança com ele: o reflexo escuro do costado e da gente (cortado em
 * faixas pela correnteza), a linha de contato, o bigode de espuma da proa, a água que lambe o costado e corre para trás,
 * o V da esteira abrindo, a espuma da popa e da pá do leme, o respingo do remo e o anel da vara.
 */
function water(rows: string[], lite: boolean) {
  const xs = span(-5.95, 6, 30)
  const mirror = (a: number, f: number) => hull(a, f, -1, -1)
  const people = rows.flatMap((row, r) => [...row].map((mark, i) => (mark === '.' ? '' : dot(P(ROWS[r], SEATS[i], -0.95), 0.2 * K(ROWS[r], SEATS[i]), 0.32 * K(ROWS[r], SEATS[i]))))).join('')
  const men = [HELMSMAN, POLEMAN, ROWER].map(([a, b, h]) => capsule(P(a, b, -h - 0.3), P(a, b, -h - 1.5), 0.2 * K(a, b), 0.12 * K(a, b))).join('')
  const reflection = [
    shape([...xs.map((a) => mirror(a, 1)), ...[...xs].reverse().map((a) => mirror(a, wet(a)))]) + shape([mirror(6, 1), hull(6, 1, 1, -1), hull(6, 0, 1, -1), mirror(6, 0)]),
    people + men,
  ]
  const marks: Piece[] = []
  const waterline = span(-5.9, 4.5, 24).map((a) => P(rake(a), -(half(rake(a)) - 0.14 * (1 - wet(a)) + 0.02), 0))
  const bowLine = span(-1, 1, 6).map((t) => P(4.5, t * (half(4.5) - 0.1), 0))
  marks.push({ d: line([...[...bowLine].reverse(), ...waterline.reverse()]), fill: 'none', stroke: DEEP, w: 2.2, o: 0.5 })
  // Bigode da proa: a espuma que abre dos dois lados do pé da proa.
  const whisker = [-1, 1].map((side) => smooth([P(4.7, side * 0.3, 0), P(4.4, side * 1.05, 0), P(3.4, side * 1.4, 0), P(2.2, side * 1.32, 0), P(3.2, side * 1.18, 0), P(4.1, side * 0.75, 0)])).join('')
  marks.push({ fx: lite ? '' : 'foam', at: P(4.6, 0, 0), pieces: [{ d: whisker, fill: FOAM, o: 0.85 }, { d: blob(P(4.75, 0, 0), 0.75 * K(4.7, 0), 0.2 * K(4.7, 0), 77, 0.4), fill: FOAM, o: 0.9 }] })
  // O V da esteira: os dois braços fixos, fracos, e as cristas que correm por eles e abrem.
  const arm = (side: number, t: number, out = 0): Pt => P(lerp(3.6, -8, t), side * (lerp(1.2, 3.4, t) + out), 0)
  const feather = [-1].map((side) => span(0, 0.9, 12).map((t, i) => line([arm(side, t, (i % 3) * 0.06), arm(side, t + 0.045, (i % 3) * 0.06 + 0.04)]))).join('')
  marks.push({ d: feather, fill: 'none', stroke: FOAM, w: 1.3, o: 0.3 })
  if (lite) return { reflection, marks }
  marks.push({ d: [-1, 1].map((side) => span(0.1, 0.7, 6).map((t) => line([arm(side, t, -0.35), arm(side, t + 0.04, -0.33)]))).join(''), fill: 'none', stroke: FOAM, w: 1, o: 0.2 })
  ;[-1, 1].forEach((side) => {
    span(0, 0.72, 6).forEach((t, i) => {
      const [p, q] = [arm(side, t), arm(side, t + 0.13)]
      marks.push({
        fx: 'wake',
        at: p,
        pieces: [{ d: `M${pt(arm(side, t, -0.3))}Q${pt(arm(side, t + 0.03, 0))} ${pt(arm(side, t + 0.02, 0.32))}`, fill: 'none', stroke: FOAM, w: 1.4, o: 0.55 }],
        style: { '--d': `${num(q[0] - p[0])}px ${num(q[1] - p[1])}px`, animationDelay: `${-i * 0.53 - (side + 1) * 0.27}s` } as CSSProperties,
      })
    })
  })
  // A água que lambe o costado de bombordo e corre para a popa.
  span(3.6, -4.6, 7).forEach((a, i) => {
    const [p, q] = [P(a, -(half(a) + 0.1), 0), P(a - 1.3, -(half(a - 1.3) + 0.12), 0)]
    marks.push({ fx: 'wash', at: p, pieces: [{ d: line([p, mix(p, q, 0.45)]), fill: 'none', stroke: FOAM, w: 1.6, o: 0.9 }], style: { '--d': `${num(q[0] - p[0])}px ${num(q[1] - p[1])}px`, animationDelay: `${-i * 0.23}s` } as CSSProperties })
  })
  // Pétalas e folhas boiando, que passam pelo costado de bombordo (a correnteza é a mesma, o barco é que anda mais).
  span(4.4, -4.4, 8).forEach((a, i) => {
    const b = -(half(a) + 0.4 + noise(i * 9 + 3) * 1.8)
    const [p, q, k] = [P(a, b, 0), P(a - 2.6, b - 0.2, 0), K(a, b)]
    marks.push({
      fx: 'drift',
      at: p,
      pieces: [{ d: dot(p, 0.06 * k, 0.03 * k), fill: PETAL, on: [0] }, { d: leaf(p, 0.09 * k, i * 1.3), fill: LEAVES[i % 3], on: [2] }],
      style: { '--d': `${num(q[0] - p[0])}px ${num(q[1] - p[1])}px`, animationDelay: `${-i * 0.75}s` } as CSSProperties,
    })
  })
  // Reflexos do sol de verão que piscam na água em volta.
  ;[[2.6, -2.7], [-0.8, -3.3], [-4.4, -2.5], [0.6, 2.8], [-3.2, 3.1], [-6.8, -1.6]].forEach(([a, b], i) => {
    const [[x, y], k] = [P(a, b, 0), K(a, b)]
    const d = shape([[x - 0.28 * k, y], [x, y - 0.045 * k], [x + 0.28 * k, y], [x, y + 0.045 * k]])
    marks.push({ fx: 'glint', at: [x, y], pieces: [{ d, fill: '#FFFFFF', o: 0.9, on: [1] }], style: { animationDelay: `${-i * 0.7}s` } })
  })
  // Espuma da popa e da pá do leme, o respingo do remo da proa e as ondinhas da vara cravada.
  const churn = [P(-6.2, 0.7, 0), P(-6.3, -0.8, 0), P3(HELM_TIP), P3(along(HELM_HANDLE, HELM_TIP, 0.85))]
  churn.forEach((p, i) => marks.push({ fx: 'churn', at: p, pieces: [{ d: blob(p, 9 + (i % 2) * 5, 3.5, 300 + i, 0.5), fill: FOAM, o: 0.8 }, { d: blob([p[0] + 6, p[1] - 2], 5, 2, 310 + i, 0.5), fill: FOAM, o: 0.6 }], style: { animationDelay: `${-i * 0.7}s` } }))
  const splash = P3(KAI_TIP)
  marks.push({ fx: 'splash', at: splash, pieces: [{ d: blob(splash, 12, 4, 400, 0.5), fill: FOAM, o: 0.85 }, { d: [-1, 0, 1].map((k) => dot([splash[0] + k * 6, splash[1] - 6 - Math.abs(k) * -2], 1.6)).join(''), fill: FOAM, o: 0.9 }] })
  return { reflection, marks }
}

/*
 * Movimento: o barco desce o BOAT_PATH da layout (prolongado para trás, de onde sai da curva, e para baixo, até sumir),
 * do fundo para quem olha. A distância z (m) cai com a velocidade baixando de 4 para 2 m/s (a correnteza é mais lenta
 * no remanso perto de quem olha), e o y vem da mesma perspectiva do depth() da layout (z = 110 / depth); por isso o barco
 * anda pouco na tela enquanto está longe e cresce depressa ao chegar. A escala é a do depth, e a altura é achatada ao
 * fundo, onde a vista é mais rasante.
 */
const RUN_S = 66
// Pontos da volta, em % do ciclo: os mesmos de sg-boat-run no Sagano.css. Depois de 60% o barco está fora da tela.
const STOPS = [0, 3, 8, 14, 20, 26, 32, 37, 41, 45, 48, 51, 54, 57, 60]
const PATH: Pt[] = [[703, 460.5], ...BOAT_PATH, [121, 1230]]
const TAU = 57
const zAt = (t: number) => 14 + Math.max(0, 4 * Math.exp(-t / TAU) - 2) * TAU
const segment = (y: number) => Math.max(1, PATH.findIndex(([, py]) => py >= y))
const xAt = (y: number) => {
  const i = segment(y)
  const [[x0, y0], [x1, y1]] = [PATH[i - 1], PATH[i]]
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
}
const AXIS = angleOf(P(-6, 0, 0), P(6, 0, 0))
const run = (t: number, lane: number) => {
  const y = 366 + 12100 / zAt(t)
  const k = depth(y) / (SCALE / 10)
  const flat = y < 600 ? lerp(0.72, 1, clamp((y - 470) / 130)) : lerp(1, 1.08, clamp((y - 600) / 160))
  const i = segment(y)
  return {
    p: `${num(xAt(y) + lane * 10 * depth(y))}px ${num(y)}px`,
    k: `${k.toFixed(3)} ${(k * flat).toFixed(3)}`,
    r: `${num((angleOf(PATH[i - 1], PATH[i]) - AXIS) * 0.5)}deg`,
  }
}
const runVars = (lane: number, delay: number) => {
  const rest = run(27, lane)
  return Object.fromEntries([
    ...STOPS.flatMap((p, i) => {
      const { p: at, k, r } = run((p / 100) * RUN_S, lane)
      return [[`--p${i}`, at], [`--k${i}`, k], [`--r${i}`, r]]
    }),
    ['--rest-p', rest.p], ['--rest-k', rest.k], ['--rest-r', rest.r], ['--delay', `${delay}s`],
  ]) as CSSProperties
}

/*
 * Dois barcos no mesmo ciclo: o cheio (A) e, 13 s atrás, um menor, de grupo pequeno (B), que aparece bem ao fundo
 * enquanto o primeiro chega; depois dos dois, uns 13 s sem barco. B vem sempre atrás, então é pintado antes.
 */
const BOATS = [
  { near: build(CAST_B, 400, false), lite: build(CAST_B, 400, true), water: water(CAST_B, false), waterLite: water(CAST_B, true), vars: runVars(1.2, -7), extra: 'sg-boat-b' },
  { near: build(CAST_A, 100, false), lite: build(CAST_A, 100, true), water: water(CAST_A, false), waterLite: water(CAST_A, true), vars: runVars(0, -20), extra: '' },
]

// Retalhos de faixas onduladas que cortam o reflexo, como a correnteza o quebra: compridos no meio, picados nas pontas.
const STRIPES = (() => {
  let y = -120
  const out: string[] = []
  for (let i = 0; y < 300; i++) {
    const h = 2 + noise(i * 3 + 1) * 4
    let x = -240 + noise(i * 11) * 30
    for (let j = 0; x < 240; j++) {
      const len = 14 + noise(i * 31 + j) * 60
      const wob = (noise(i * 5 + j) - 0.5) * 3
      out.push(`M${num(x)} ${num(y)}Q${num(x + len / 2)} ${num(y + wob)} ${num(x + len)} ${num(y)}V${num(y + h)}Q${num(x + len / 2)} ${num(y + h - wob)} ${num(x)} ${num(y + h)}Z`)
      x += len + 3 + noise(i * 37 + j) * 9
    }
    y += h + 1 + noise(i * 7) * 2
  }
  return out.join('')
})()

const Paint = ({ ink: { d, fill, o = 1, stroke: color, w, on: when }, s }: { ink: Ink; s: Season }) => (
  <path d={d} fill={fill} stroke={color} strokeWidth={w} opacity={o * (when ? on(s, ...when) : 1)} />
)

function Pieces({ list, s }: { list: Piece[]; s: Season }) {
  return (
    <>
      {list.map((p, i) =>
        'fx' in p ? (
          <g key={i} transform={`translate(${pt(p.at)})`}>
            <g className={p.fx ? `sg-boat-${p.fx}` : undefined} style={p.style}>
              <g transform={`translate(${num(-p.at[0])} ${num(-p.at[1])})`}>
                <Pieces list={p.pieces} s={s} />
              </g>
            </g>
          </g>
        ) : (
          <Paint key={i} ink={p} s={s} />
        ),
      )}
    </>
  )
}

function Water({ w: { reflection, marks }, s, clip }: { w: ReturnType<typeof water>; s: Season; clip: string }) {
  return (
    <>
      <g clipPath={clip} opacity={0.22}>
        <path d={reflection[0]} fill="#3A2E22" />
        <path d={reflection[1]} fill={DEEP} opacity={0.7} />
      </g>
      <Pieces list={marks} s={s} />
    </>
  )
}

export function Boats({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g className="sg-boat" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <clipPath id={def.id('sg-boat-river')}>
          <path d={RIVER_D} />
        </clipPath>
        {/* O casco pode passar acima da linha d'água do fundo, mas some atrás da curva da margem direita, de onde sai. */}
        <clipPath id={def.id('sg-boat-hull')}>
          <path d={RIVER_D} />
          <path d="M150 380H712V470H150Z" />
        </clipPath>
        <clipPath id={def.id('sg-boat-stripes')}>
          <path d={STRIPES} />
        </clipPath>
      </defs>
      {BOATS.map(({ near, lite, water: wet, waterLite, vars, extra }, i) => (
        <g key={i} className={extra} style={vars}>
          <g clipPath={def.url('sg-boat-river')}>
            <g className="sg-boat-run">
              <g className="sg-boat-far">
                <Water w={waterLite} s={s} clip={def.url('sg-boat-stripes')} />
              </g>
              <g className="sg-boat-near">
                <Water w={wet} s={s} clip={def.url('sg-boat-stripes')} />
              </g>
            </g>
          </g>
          <g clipPath={def.url('sg-boat-hull')}>
            <g className="sg-boat-run">
              <g className="sg-boat-far">
                <Pieces list={lite} s={s} />
              </g>
              <g className="sg-boat-near">
                <g className="sg-boat-bob">
                  <Pieces list={near} s={s} />
                </g>
              </g>
            </g>
          </g>
        </g>
      ))}
    </g>
  )
}
