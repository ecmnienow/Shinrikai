import type { CSSProperties } from 'react'
import { capsule, noise, num, pt, shade, type Pt } from '../../battle/art'
import { AXIS_N, AXIS_W, M, on, P, PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'

/**
 * Visitantes do Kiyomizu-dera, poucos, para não disputar com a paisagem: alguns debruçados no guarda-corpo do palco
 * (butai) olhando o vale Kinunkei e a cidade, amigas de quimono alugado nas lojas da Kiyomizu-zaka, dois alunos de
 * excursão, um monge, mochileiros, os fiéis no raidō à sombra do beiral e quem vai e vem do Okunoin pelo terraço.
 *
 * Cada pessoa é uma figura pequena (12 px por metro: um adulto tem uns 20 px) desenhada de frente, de costas ou de
 * lado, em metros a partir dos pés. A roupa troca com a estação por cor (o mesmo path com um tom por estação: manga
 * curta é o antebraço na cor da pele) e os acessórios por opacidade (chapéu de palha e uchiwa no verão, cachecol e
 * gorro no frio, guarda-chuva e wagasa com neve no inverno); parte da gente some no inverno e há mais no outono, a alta
 * temporada. Esta camada nunca é congelada na troca de estação: tudo muda pela transição de CSS da camada.
 *
 * Ordem de pintura: no palco, pelo n (quem está mais ao norte fica atrás). Na projeção paralela, duas pessoas só se
 * cobrem quando caem no mesmo x, e aí a de n maior é também a de w maior; por isso quem anda ao longo de w (n fixo)
 * mantém a ordem com todos, e no palco ninguém anda ao longo de n. No terraço, onde só se anda ao longo de n, a ordem
 * é pelo w.
 */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mix = (p: Pt, q: Pt, t: number): Pt => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]
const mid = (p: Pt, q: Pt) => mix(p, q, 0.5)
const line = (p: Pt[]) => `M${p.map(pt).join('L')}`
const shape = (p: Pt[]) => `${line(p)}Z`
// Contorno fechado suave pelos pontos (curvas Q com controle em cada um, passando pelos meios).
const smooth = (p: Pt[]) => `M${pt(mid(p[p.length - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % p.length]))}`).join('')}Z`
const dot = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0`
const span = (a0: number, a1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a0, a1, i / n))
const pick = <T,>(list: T[], n: number) => list[Math.floor(noise(n) * list.length)]
const SEASON_LIST: Season[] = [0, 1, 2, 3]
const SIDES = [-1, 1]

/*
 * O que se pinta. Tone é uma cor ou quatro (uma por estação: a camada faz a transição do fill). Ink é um path; Fx é
 * um grupo com animação própria girando ou andando em volta de at (o pivô), que pode existir só em algumas estações.
 * sheet() junta num path só o que tem a mesma camada z e o mesmo estilo; k escurece tudo (quem está à sombra do beiral).
 */
type Tone = string | string[]
type Ink = { d: string; fill: Tone; o?: number; stroke?: Tone; w?: number; on?: Season[]; cls?: string; style?: CSSProperties }
type Fx = { fx: string; at: Pt; pieces: Piece[]; style?: CSSProperties; on?: Season[] }
type Piece = Ink | Fx
const dimmed = (t: Tone, k: number): Tone => (t === 'none' || k === 1 ? t : typeof t === 'string' ? shade(t, k) : t.map((c) => shade(c, k)))
const sheet = (k = 1) => {
  const inks = new Map<string, Ink & { z: number }>()
  return {
    put(z: number, d: string, fill: Tone, more: Partial<Ink> = {}) {
      if (!d) return
      const key = [z, fill, more.o, more.stroke, more.w, more.on, more.cls].join('|')
      const ink = inks.get(key)
      if (ink) ink.d += d
      else inks.set(key, { z, d, fill: dimmed(fill, k), ...more, stroke: more.stroke && dimmed(more.stroke, k) })
    },
    take: (): Ink[] => [...inks.values()].sort((p, q) => p.z - q.z),
  }
}
type Sheet = ReturnType<typeof sheet>
const pen = (color: Tone, w: number, o = 1, when?: Season[]): Partial<Ink> => ({ stroke: color, w: Math.max(0.2, Math.round(w * 20) / 20), o, on: when })
const vars = (v: Record<string, string>) => v as CSSProperties
const secs = (t: number) => `${t.toFixed(2)}s`

/*
 * Figura: u para a direita e v para cima, em metros, a partir dos pés (base), com k px por metro. flip espelha (as
 * figuras de lado são desenhadas olhando para +u; as que olham para a esquerda têm flip -1) e tilt inclina o corpo
 * inteiro para a frente (quem se debruça no guarda-corpo, o idoso curvado).
 */
type Fig = { at: (u: number, v: number) => Pt; k: number; flip: number }
const fig = ([x, y]: Pt, k: number, flip = 1, tilt = 0): Fig => {
  const [ts, tc] = [Math.sin(tilt), Math.cos(tilt)]
  return { k, flip, at: (u, v) => [x + (u * tc + v * ts) * flip * k, y - (v * tc - u * ts) * k] }
}
const outline = (f: Fig, p: Pt[]) => smooth(p.map(([u, v]) => f.at(u, v)))
const poly = (f: Fig, p: Pt[]) => shape(p.map(([u, v]) => f.at(u, v)))
const trace = (f: Fig, p: Pt[]) => line(p.map(([u, v]) => f.at(u, v)))
const oval = (f: Fig, u: number, v: number, rx: number, ry = rx) => dot(f.at(u, v), rx * f.k, ry * f.k)
const px = (r: number, k: number) => Math.round(r * k * 100) / 100
const bone = (f: Fig, p: Pt, q: Pt, r1: number, r2 = r1) => capsule(f.at(p[0], p[1]), f.at(q[0], q[1]), px(r1, f.k), px(r2, f.k))

// Pele, cabelo (o dos estrangeiros, mais claro; o dos idosos, grisalho) e as roupas por estação.
const SKIN = ['#F2D4B6', '#EAC29E', '#DDAE86', '#F0CCA8', '#E8BE98', '#F4DCC4']
const HAIR = ['#1A1614', '#241C18', '#1A1614', '#3A2A1E', '#241C18', '#4A3424']
const FAIR = ['#C8A060', '#A8683A', '#D8BC84', '#6A4A30', '#B4502E']
const GRAY = ['#B6B2AA', '#D8D4CC', '#8E8A84', '#E6E2DA']
const WEAR = [
  ['#F2C6CE', '#B6CCE6', '#F2ECDC', '#C6D8A6', '#7E94B8', '#DCC6A2', '#FFFFFF', '#E6D4EA', '#F4DCA8', '#A8D0C4'],
  ['#FFFFFF', '#F4DE7A', '#8AC4EA', '#F28E7C', '#3E5488', '#A8DABC', '#F6F0E2', '#E86A8A', '#F2F2F2', '#FFB45A'],
  ['#C8922E', '#7E3A30', '#6C6A3C', '#C8A27C', '#4A4A54', '#E6DAC4', '#A0522E', '#3E5A48', '#8A5A3A', '#B4442E'],
  ['#2A2A30', '#3A4668', '#8E2A2E', '#8A8A88', '#DCD0B8', '#4C5C48', '#5E4636', '#C8C2B4', '#1E2A44', '#6A3A52'],
]
const PANTS = [
  ['#5E7498', '#DCC6A2', '#3A4660', '#EDE6D6', '#8A8E7A', '#C8B89A'],
  ['#E8DCC0', '#5E7498', '#FFFFFF', '#3A4660', '#A8B48A', '#D8C8A8'],
  ['#3A4660', '#5E4A3A', '#2E2E34', '#6A6A4A', '#8A7458', '#4A4A54'],
  ['#2A2A30', '#3A4660', '#4A4238', '#1E2430', '#54545C', '#3A3430'],
]
const SKIRT = [
  ['#F6E6EA', '#C8D8EE', '#E8DCC0', '#F2C6CE', '#D8E6C8'],
  ['#FFFFFF', '#F6E28A', '#A8D4EE', '#F4B0A4', '#E8E0F2'],
  ['#8E3A30', '#C8A050', '#5E5A3A', '#3A3A44', '#A8623A'],
  ['#3A3A44', '#5E2E3A', '#2E3A54', '#6A6460', '#4A3A30'],
]
const SHOES = ['#F4F2EC', '#2A2A2E', '#6A4A34', '#C8302E', '#3A4668', '#E8E0D0', '#1E1E22']
const INNER = ['#FFFFFF', '#F2F0EA', '#E8E4DA', '#3A3A40', '#D8E4F0']
const SCARF = ['#B8402E', '#E0B860', '#C8302E', '#E8E2D4', '#3E5070', '#B89A5A', '#6A8A5A', '#D87A9A']
const BEANIE = ['#C83A3A', '#ECE6D8', '#3A4A6A', '#5E7A4A', '#D8A040', '#8A4A7A']
const CAPS = ['#2E4068', '#FFFFFF', '#C83A3A', '#3E6A4A', '#1E1E22', '#E8A030']
const BAGS = ['#3A3A40', '#8A5A3A', '#C8302E', '#2E4068', '#E8DCC0', '#5E7A4A', '#D8A8B4', '#1E1E22']
const UMBRELLA = ['#2E3A60', '#C8302E', '#1E1E22', '#E8DCC0', '#5E7A4A', '#8A4A7A', '#F2C24A']
const HIGASA = ['#F6F4EE', '#F2E6D0', '#2A2A30', '#EAC8D0', '#E4EEF4']
// Wagasa (guarda-chuva de papel oleado e bambu): o vermelho-vivo dos templos, roxo, azul-marinho.
const WAGASA = ['#C8302A', '#6A2E6A', '#2E3A60', '#C8302A', '#A8622A']
const UCHIWA = ['#F2EEE4', '#E4F0F4', '#FCE8D8', '#D8ECD8', '#F4D8DC']

/*
 * Quimonos de aluguel: tons claros e flores na primavera, yukata de índigo e branco no verão, tons fundos no outono,
 * escuros no inverno (com a estola branca por cima). Um motivo (flores miúdas) e um obi por estação.
 */
const KIMONO = [
  ['#F6C8D4', '#CFE0F2', '#F4E6B8', '#D8C8EA', '#C4E2CC', '#FBE4E0', '#F8D0B8'],
  ['#2E3E78', '#F6F4EC', '#4A68A8', '#F4F0E4', '#1E2C54', '#E8F0F4', '#F2D8E0'],
  ['#8E2A30', '#C8862A', '#5A3A5E', '#3E5A40', '#A8482A', '#70202A', '#2E3E5E'],
  ['#3A2E4E', '#7A2630', '#2E4254', '#54463A', '#5E2E46', '#28384A', '#1E3A34'],
]
const KIMONO_MEN = [
  ['#5E6A84', '#7A8478', '#8A7A6A', '#4A5468'],
  ['#3A4A78', '#E8E6DC', '#5A6A6A', '#2E3654'],
  ['#4A3A30', '#3E4A44', '#5E4A2E', '#3A3440'],
  ['#2E2E36', '#3A3430', '#28343E', '#3E3A44'],
]
const MOTIF = [
  ['#FFFFFF', '#E87A98', '#F6E28A', '#B490D8'],
  ['#F6F4EC', '#2E3E78', '#E86A7A', '#F2C24A', '#6AB4D8'],
  ['#F0B040', '#F6E2C0', '#E05A2A', '#F2D8A0'],
  ['#E8E2D4', '#D8A8B4', '#C8B070', '#F2F0EC'],
]
const OBI = [
  ['#E8607A', '#F2C24A', '#7AAE6A', '#B88ACA', '#F6F0E0'],
  ['#E8404A', '#F2D04A', '#F29AB0', '#7AC4C0', '#F6F4EC'],
  ['#D8A82E', '#2E4A3A', '#E8DCC0', '#A82E2E', '#3A2E4E'],
  ['#C8A040', '#E8E0D0', '#8E2A30', '#B8B4C8', '#D8B4A0'],
]
const HAORI = ['#4A5468', '#3A3E48', '#5E4A3A', '#2E2E36']
const tones = (lists: string[][], n: number) => lists.map((list, s) => pick(list, n + s * 11))
// Manga curta e bermuda no verão: o antebraço e a canela ficam na cor da pele.
const bare = (t: string[], skin: string) => [t[0], skin, t[2], t[3]]

/*
 * Peças de uma figura, na ordem em que são pintadas: as pernas (cada uma num grupo próprio em quem anda), o que fica
 * atrás do corpo (cabelo comprido, a mochila de quem está de frente), o braço de trás, o corpo, o braço da frente, a
 * cabeça e o que vai por cima de tudo (guarda-chuva). moves são os gestos: grupos animados em volta de um pivô.
 */
const parts = (k: number) => ({ legs: [sheet(k), sheet(k)], back: sheet(k), far: sheet(k), body: sheet(k), arm: sheet(k), head: sheet(k), top: sheet(k) })
type Move = { fx: string; at: Pt; style?: CSSProperties; ink: Sheet; under: boolean }
type Ctx = {
  f: Fig; c: ReturnType<typeof parts>; n: number; skin: string; hair: string; side: boolean; back: boolean; walking: boolean; dim: number
  moves: Move[]; pace: number
}
const move = (x: Ctx, fx: string, at: Pt, style?: CSSProperties, under = false) => {
  const ink = sheet(x.dim)
  x.moves.push({ fx, at, style, ink, under })
  return ink
}
// Lado da figura que fica à direita na tela (o sol vem da esquerda de quem olha: é o lado da sombra).
const lee = (f: Fig) => f.flip

// Pernas: coxa, canela (que pode ser pele ou meia-calça), meia e sapato. De lado, a perna de trás sai mais escura.
function legs({ f, c, side }: Ctx, thigh: Tone, shin: Tone, shoe: Tone, sock?: Tone) {
  SIDES.forEach((d, i) => {
    const [hip, knee, foot]: Pt[] = side ? [[d * 0.012, 0.9], [d * 0.02, 0.48], [d * 0.035, 0.065]] : [[d * 0.075, 0.9], [d * 0.08, 0.48], [d * 0.088, 0.065]]
    const k = side && i === 0 ? 0.82 : 1
    c.legs[i].put(0, bone(f, hip, knee, 0.076, 0.06), dimmed(thigh, k))
    c.legs[i].put(0, bone(f, knee, foot, 0.057, 0.042), dimmed(shin, k))
    if (sock) c.legs[i].put(1, bone(f, mix(knee, foot, 0.62), foot, 0.049, 0.044), dimmed(sock, k))
    c.legs[i].put(2, oval(f, foot[0] + (side ? 0.05 : d * 0.012), 0.034, side ? 0.09 : 0.056, 0.036), dimmed(shoe, k))
  })
}
// Pés de quem está de quimono: tabi brancos e zōri com a tira (hanao) colorida, só a ponta fora da barra.
function zori({ f, c, side }: Ctx, strap: Tone, sole = '#3A2E26') {
  SIDES.forEach((d, i) => {
    const u = side ? d * 0.03 + 0.05 : d * 0.062
    c.legs[i].put(0, oval(f, u, 0.022, side ? 0.085 : 0.05, 0.02), sole)
    c.legs[i].put(1, oval(f, u - (side ? 0.01 : 0), 0.055, side ? 0.07 : 0.045, 0.036), '#F6F4F0')
    c.legs[i].put(2, trace(f, side ? [[u - 0.04, 0.06], [u + 0.03, 0.05]] : [[u - 0.03, 0.045], [u, 0.07], [u + 0.03, 0.045]]), 'none', pen(strap, 0.014 * f.k))
  })
}

const TORSO_F = (g: number): Pt[] => [
  [-0.14 * g, 0.84], [-0.135 * g, 1.06], [-0.19 * g, 1.28], [-0.175 * g, 1.37], [-0.05, 1.425],
  [0.05, 1.425], [0.175 * g, 1.37], [0.19 * g, 1.28], [0.135 * g, 1.06], [0.14 * g, 0.84],
]
const TORSO_S = (g: number): Pt[] => [[-0.1 * g, 0.84], [-0.115 * g, 1.15], [-0.1 * g, 1.34], [-0.02, 1.425], [0.05, 1.42], [0.105 * g, 1.3], [0.12 * g, 1.12], [0.105 * g, 0.84]]
// Sombra do lado oposto ao sol e um fio de luz no ombro do lado do sol.
function relief({ f, c, side }: Ctx, z: number, v0 = 0.86, when?: Season[]) {
  const [r, w] = [lee(f), side ? 0.11 : 0.18]
  c.body.put(z, outline(f, [[r * w * 0.35, v0], [r * w * 0.45, 1.2], [r * w * 0.5, 1.38], [r * w, 1.3], [r * w * 0.85, 1.06], [r * w * 0.82, v0]]), '#000000', { o: 0.15, on: when })
  c.body.put(z, outline(f, [[-r * w * 0.5, 1.4], [-r * w * 0.98, 1.35], [-r * w * 1.02, 1.24], [-r * w * 0.75, 1.3]]), '#FFFFFF', { o: 0.2, on: when })
}

/*
 * Cabeça: pescoço, rosto e o cabelo de cada corte. De frente o cabelo é a franja e os lados; de costas cobre a cabeça
 * toda; de lado cobre o alto e a nuca e deixa o rosto, com o nariz e o olho. O coque das moças de quimono leva o
 * kanzashi (o grampo de flor com pingentes).
 */
type Cut = 'short' | 'crop' | 'bob' | 'long' | 'tail' | 'bun' | 'bald'
function head({ f, c, side, back, skin, hair, n }: Ctx, cut: Cut) {
  const [h, u, dark] = [c.head, side ? 0.012 : 0, shade(hair, 0.7)]
  h.put(0, bone(f, [0, 1.38], [u, 1.47], 0.042, 0.04), shade(skin, 0.86))
  h.put(1, oval(f, u, 1.535, 0.098, 0.113), skin)
  if (!back) {
    // Sombra do queixo no pescoço, a orelha e o rosto.
    h.put(0.5, oval(f, u + (side ? 0.01 : 0), 1.44, 0.07, 0.022), '#000000', { o: 0.18 })
    h.put(2, side ? oval(f, 0.108, 1.522, 0.017, 0.014) + oval(f, -0.005, 1.53, 0.02, 0.028) : oval(f, -0.1, 1.53, 0.014, 0.024) + oval(f, 0.1, 1.53, 0.014, 0.024), shade(skin, 0.94))
    h.put(6, side ? oval(f, 0.066, 1.546, 0.012, 0.013) : oval(f, -0.038, 1.54, 0.012, 0.013) + oval(f, 0.038, 1.54, 0.012, 0.013), '#2A2220', { o: 0.85 })
    if (!side) h.put(6, oval(f, -0.055, 1.5, 0.022, 0.012) + oval(f, 0.055, 1.5, 0.022, 0.012), '#E8847A', { o: 0.3 })
    h.put(6, side ? trace(f, [[0.07, 1.487], [0.098, 1.484]]) : trace(f, [[-0.02, 1.482], [0, 1.476], [0.02, 1.482]]), 'none', pen('#8A4A40', 0.008 * f.k, 0.8))
  }
  if (cut === 'bald') {
    // Cabeça raspada: a sombra azulada do cabelo rente.
    h.put(3, outline(f, side ? [[0.07, 1.6], [0, 1.648], [-0.08, 1.6], [-0.09, 1.53], [-0.03, 1.57]] : [[-0.092, 1.56], [-0.06, 1.63], [0, 1.648], [0.06, 1.63], [0.092, 1.56], [0, 1.6]]), '#5A6470', { o: 0.24 })
    if (back) h.put(3, oval(f, 0, 1.53, 0.09, 0.1), '#5A6470', { o: 0.18 })
    return
  }
  const long = cut === 'long' || cut === 'tail'
  if (side) {
    h.put(4, outline(f, [[0.085, 1.6], [0.03, 1.662], [-0.06, 1.656], [-0.112, 1.59], [-0.116, 1.5], [-0.08, cut === 'short' || cut === 'crop' ? 1.46 : 1.43], [-0.035, 1.5], [-0.02, 1.57], [0.05, 1.6]]), hair)
    if (cut === 'bob') h.put(4, bone(f, [-0.08, 1.52], [-0.07, 1.415], 0.045, 0.04), hair)
    if (cut === 'long') h.put(4, outline(f, [[-0.04, 1.56], [-0.125, 1.52], [-0.135, 1.3], [-0.1, 1.17], [-0.06, 1.2], [-0.05, 1.4]]), hair)
    if (cut === 'tail') h.put(4, bone(f, [-0.1, 1.59], [-0.17, 1.5], 0.035, 0.03) + bone(f, [-0.17, 1.5], [-0.16, 1.3], 0.03, 0.012) + oval(f, -0.115, 1.58, 0.02), hair)
    if (cut === 'bun') {
      h.put(4, oval(f, -0.105, 1.63, 0.058, 0.05), hair)
      h.put(5, oval(f, -0.11, 1.645, 0.03, 0.02), '#FFFFFF', { o: 0.14 })
    }
    h.put(5, trace(f, [[-0.09, 1.6], [-0.02, 1.64], [0.05, 1.625]]), 'none', pen('#FFFFFF', 0.012 * f.k, 0.16))
  } else if (back) {
    h.put(4, oval(f, 0, 1.54, 0.105, 0.12), hair)
    if (cut === 'bob') h.put(4, poly(f, [[-0.108, 1.55], [-0.115, 1.43], [0.115, 1.43], [0.108, 1.55]]), hair)
    if (cut === 'long') h.put(4, outline(f, [[-0.1, 1.58], [-0.125, 1.36], [-0.1, 1.17], [0, 1.14], [0.1, 1.17], [0.125, 1.36], [0.1, 1.58]]), hair)
    if (cut === 'tail') h.put(4, bone(f, [0, 1.58], [0.015, 1.4], 0.04, 0.03) + bone(f, [0.015, 1.4], [0.02, 1.24], 0.03, 0.01), hair)
    if (cut === 'tail') h.put(5, oval(f, 0, 1.585, 0.028, 0.018), pick(SCARF, n + 3))
    if (cut === 'bun') h.put(4, oval(f, 0, 1.635, 0.062, 0.055), hair)
    h.put(5, trace(f, [[-0.06, 1.6], [0, 1.63], [0.06, 1.6]]) + (long ? trace(f, [[-0.04, 1.45], [-0.045, 1.25]]) + trace(f, [[0.045, 1.46], [0.05, 1.27]]) : ''), 'none', pen(dark, 0.012 * f.k, 0.7))
  } else {
    if (cut === 'long') c.back.put(0, outline(f, [[-0.115, 1.6], [-0.15, 1.34], [-0.11, 1.18], [0.11, 1.18], [0.15, 1.34], [0.115, 1.6]]), hair)
    if (cut === 'tail') c.back.put(0, bone(f, [0.07, 1.6], [0.14, 1.42], 0.04, 0.015), hair)
    if (cut === 'bun') h.put(0.8, oval(f, 0, 1.665, 0.06, 0.045), hair)
    h.put(4, outline(f, cut === 'crop'
      ? [[-0.1, 1.56], [-0.095, 1.62], [-0.05, 1.66], [0.05, 1.66], [0.095, 1.62], [0.1, 1.56], [0.06, 1.6], [-0.06, 1.6]]
      : [[-0.108, 1.5], [-0.106, 1.61], [-0.05, 1.666], [0.05, 1.666], [0.106, 1.61], [0.108, 1.5], [0.086, 1.572], [0.03, 1.6], [-0.05, 1.584], [-0.09, 1.55]]), hair)
    if (cut === 'bob' || long) h.put(4, bone(f, [-0.102, 1.56], [-0.106, 1.43], 0.028, 0.024) + bone(f, [0.102, 1.56], [0.106, 1.43], 0.028, 0.024), hair)
    h.put(5, trace(f, [[-0.07, 1.62], [0, 1.645], [0.06, 1.625]]), 'none', pen('#FFFFFF', 0.012 * f.k, 0.16))
  }
}
// Kanzashi no coque: a flor de seda (tsumami), duas folhas e os pingentes (bira-bira).
function kanzashi({ f, c, side, back, n }: Ctx) {
  const [u, v] = side ? [-0.07, 1.665] : back ? [0.05, 1.655] : [0.075, 1.65]
  const color = pick(['#E8607A', '#F2C24A', '#FFFFFF', '#B88ACA', '#E8404A'], n + 41)
  c.head.put(7, SIDES.map((d) => oval(f, u + d * 0.022, v, 0.02, 0.017)).join('') + oval(f, u, v + 0.02, 0.019) + oval(f, u, v - 0.018, 0.017), color)
  c.head.put(7.1, oval(f, u, v, 0.01), '#F6E28A')
  c.head.put(7, trace(f, [[u + 0.012, v - 0.02], [u + 0.02, v - 0.085]]) + trace(f, [[u - 0.012, v - 0.02], [u - 0.012, v - 0.07]]), 'none', pen('#E8D8A0', 0.008 * f.k, 0.9))
}

/*
 * Chapéus: de palha e boné no verão, chapéu de pano na primavera, boina no outono, gorro de lã no frio; o boné amarelo
 * dos alunos do primário (para os carros verem as crianças), o chapéu da guia e a boina de caça dos avôs.
 */
type Hat = 'straw' | 'cap' | 'bucket' | 'beret' | 'beanie' | 'hunting'
function hat({ f, c, side, back }: Ctx, kind: Hat, color: string, when?: Season[]) {
  const [h, more, u] = [c.head, { on: when }, side ? 0.012 : 0]
  const dome = (r: number, top: number, base = 1.595): Pt[] => [[u - r, base - 0.01], [u - r, base + (top - base) * 0.6], [u - r * 0.5, top], [u + r * 0.5, top], [u + r, base + (top - base) * 0.6], [u + r, base - 0.01], [u, base - 0.012]]
  if (kind === 'straw') {
    h.put(8, oval(f, u, 1.608, 0.215, 0.055), color, more)
    h.put(8.1, oval(f, u, 1.6, 0.16, 0.03), shade(color, 0.86), more)
    h.put(8.2, outline(f, dome(0.1, 1.7, 1.61)), shade(color, 1.04), more)
    h.put(8.3, poly(f, [[u - 0.103, 1.61], [u + 0.103, 1.61], [u + 0.1, 1.64], [u - 0.1, 1.64]]), '#7A2E2A', more)
    h.put(8.4, trace(f, [[u - 0.2, 1.61], [u + 0.2, 1.61]]) + trace(f, [[u - 0.07, 1.675], [u + 0.07, 1.675]]), 'none', pen(shade(color, 0.8), 0.008 * f.k, 0.7, when))
  }
  if (kind === 'cap' || kind === 'hunting') {
    const low = kind === 'hunting' ? 1.665 : 1.69
    h.put(8, outline(f, dome(0.105, low)), color, more)
    // A aba: de frente, uma meia-lua sobre a testa; de lado, sai para a frente; de costas, não aparece.
    if (side) h.put(8.1, bone(f, [0.08, 1.6], [0.2, 1.585], 0.02, 0.012), shade(color, 0.8), more)
    else if (!back) h.put(8.1, oval(f, 0, 1.592, 0.085, 0.024), shade(color, 0.8), more)
    if (kind !== 'hunting') h.put(8.2, trace(f, [[u - 0.05, 1.615], [u - 0.04, 1.68]]) + trace(f, [[u + 0.05, 1.615], [u + 0.04, 1.68]]) + oval(f, u, 1.692, 0.012), 'none', pen(shade(color, 0.82), 0.007 * f.k, 0.8, when))
  }
  if (kind === 'bucket') {
    h.put(8, poly(f, [[u - 0.15, 1.58], [u - 0.1, 1.63], [u + 0.1, 1.63], [u + 0.15, 1.58]]), shade(color, 0.9), more)
    h.put(8.1, outline(f, dome(0.098, 1.685, 1.62)), color, more)
  }
  if (kind === 'beret') h.put(8, oval(f, u - 0.02, 1.64, 0.115, 0.048) + oval(f, u - 0.02, 1.69, 0.012), color, more)
  if (kind === 'beanie') {
    h.put(8, outline(f, dome(0.104, 1.7, 1.58)), color, more)
    h.put(8.1, poly(f, [[u - 0.107, 1.572], [u + 0.107, 1.572], [u + 0.105, 1.612], [u - 0.105, 1.612]]), shade(color, 0.84), more)
    h.put(8.2, span(-0.08, 0.08, 4).map((t) => trace(f, [[u + t, 1.575], [u + t, 1.61]])).join(''), 'none', pen(shade(color, 0.68), 0.008 * f.k, 0.8, when))
    h.put(8.2, oval(f, u, 1.715, 0.034), shade(color, 1.1), more)
  }
}
// Cachecol: a volta no pescoço e a ponta caída no peito (ou nas costas).
function scarf({ f, c, side }: Ctx, color: string, when: Season[]) {
  const [r, more] = [lee(f), { on: when }]
  c.head.put(0.9, outline(f, side ? [[-0.07, 1.4], [-0.06, 1.47], [0.05, 1.47], [0.085, 1.4], [0, 1.37]] : [[-0.11, 1.4], [-0.09, 1.475], [0, 1.455], [0.09, 1.475], [0.11, 1.4], [0, 1.37]]), color, more)
  c.head.put(0.95, poly(f, side ? [[0.03, 1.4], [0.085, 1.4], [0.09, 1.14], [0.045, 1.15]] : [[r * 0.03, 1.4], [r * 0.09, 1.4], [r * 0.1, 1.13], [r * 0.05, 1.14]]), shade(color, 0.88), more)
  c.head.put(0.97, trace(f, side ? [[0.045, 1.18], [0.09, 1.18]] : [[r * 0.05, 1.18], [r * 0.1, 1.18]]), 'none', pen(shade(color, 1.2), 0.012 * f.k, 0.7, when))
}

/*
 * Braços (ombro, cotovelo, mão) de cada gesto. De frente e de costas é o braço direito (o esquerdo fica caído, ou
 * espelha quando o gesto é das duas mãos); de lado é o braço de cá (o de lá fica caído, mais escuro, atrás do corpo).
 */
type Arm = [Pt, Pt, Pt]
type Pose =
  | 'rest' | 'lean' | 'phone' | 'selfie' | 'camera' | 'point' | 'wave' | 'peace' | 'pray' | 'clasp' | 'rope' | 'toss' | 'cane' | 'fan' | 'shade'
  | 'map' | 'treat'
const ARMS_F: Record<Pose, Arm> = {
  rest: [[0.19, 1.34], [0.225, 1.1], [0.21, 0.87]],
  lean: [[0.19, 1.34], [0.27, 1.13], [0.13, 1.07]],
  phone: [[0.19, 1.34], [0.3, 1.24], [0.2, 1.5]],
  selfie: [[0.19, 1.34], [0.36, 1.38], [0.52, 1.56]],
  camera: [[0.19, 1.34], [0.25, 1.24], [0.08, 1.5]],
  point: [[0.19, 1.34], [0.36, 1.4], [0.55, 1.5]],
  wave: [[0.19, 1.34], [0.33, 1.42], [0.37, 1.7]],
  peace: [[0.19, 1.34], [0.31, 1.2], [0.25, 1.46]],
  pray: [[0.19, 1.34], [0.2, 1.14], [0.025, 1.25]],
  clasp: [[0.19, 1.34], [0.215, 1.08], [0.035, 0.96]],
  rope: [[0.19, 1.34], [0.21, 1.56], [0.1, 1.8]],
  toss: [[0.19, 1.34], [0.3, 1.3], [0.36, 1.5]],
  cane: [[0.19, 1.34], [0.24, 1.1], [0.27, 0.9]],
  fan: [[0.19, 1.34], [0.27, 1.13], [0.15, 1.28]],
  shade: [[0.19, 1.34], [0.25, 1.13], [0.17, 1.32]],
  map: [[0.19, 1.34], [0.23, 1.1], [0.09, 1.13]],
  treat: [[0.19, 1.34], [0.26, 1.13], [0.14, 1.33]],
}
const ARMS_S: Record<Pose, Arm> = {
  rest: [[0, 1.34], [-0.02, 1.1], [0.03, 0.87]],
  lean: [[0, 1.34], [0.14, 1.15], [0.3, 1.09]],
  phone: [[0, 1.34], [0.16, 1.3], [0.3, 1.5]],
  selfie: [[0, 1.34], [0.2, 1.4], [0.4, 1.55]],
  camera: [[0, 1.34], [0.15, 1.3], [0.13, 1.5]],
  point: [[0, 1.34], [0.2, 1.4], [0.43, 1.5]],
  wave: [[0, 1.34], [0.14, 1.45], [0.2, 1.72]],
  peace: [[0, 1.34], [0.13, 1.22], [0.17, 1.47]],
  pray: [[0, 1.34], [0.08, 1.14], [0.21, 1.27]],
  clasp: [[0, 1.34], [0.03, 1.08], [0.12, 0.97]],
  rope: [[0, 1.34], [0.1, 1.56], [0.17, 1.8]],
  toss: [[0, 1.34], [0.16, 1.3], [0.34, 1.34]],
  cane: [[0, 1.34], [0.08, 1.1], [0.2, 0.92]],
  fan: [[0, 1.34], [0.1, 1.12], [0.2, 1.28]],
  shade: [[0, 1.34], [0.08, 1.12], [0.14, 1.3]],
  map: [[0, 1.34], [0.06, 1.12], [0.2, 1.18]],
  treat: [[0, 1.34], [0.09, 1.13], [0.2, 1.32]],
}
const BOTH = new Set<Pose>(['camera', 'pray', 'clasp', 'lean', 'map'])
// Gestos feitos à frente do corpo: em quem está de costas, o braço fica escondido atrás dele.
const FRONTAL = new Set<Pose>(['camera', 'pray', 'clasp', 'lean', 'map', 'phone', 'fan', 'treat', 'toss'])
// Gestos em que o braço sobe e desce de tempos em tempos (ergue o celular, a câmera, joga a moeda).
const RAISE = new Set<Pose>(['phone', 'camera', 'toss', 'point'])

/*
 * Pinta os dois braços no gesto e devolve a mão e a folha onde entra o que ela segura (que se mexe junto). drop é a
 * queda da manga do quimono (sode), pendurada do antebraço. Quem anda balança os braços soltos, um contra o outro.
 */
function arms(x: Ctx, pose: Pose, sleeve: Tone, fore: Tone, when?: Season[], drop = 0, g = 1) {
  const { f, c, side, back, skin, n } = x
  const table = side ? ARMS_S : ARMS_F
  const [main, more] = [table[pose], { on: when }]
  const limb = (s: Sheet, [S, E, H]: Arm, k = 1, upper = true, lower = true) => {
    if (upper) s.put(0, bone(f, S, E, 0.05 * g, 0.044 * g), dimmed(sleeve, k), more)
    if (!lower) return
    if (drop > 0) s.put(-0.1, poly(f, [[E[0], E[1] + 0.045], [H[0], H[1] + 0.04], [lerp(E[0], H[0], 0.85), Math.min(E[1], H[1]) - drop], [E[0] - 0.01, Math.min(E[1], H[1]) - drop * 0.92]]), dimmed(sleeve, k), more)
    s.put(0, bone(f, E, mix(E, H, 0.86), 0.042 * g, 0.035 * g), dimmed(fore, k), more)
    s.put(0.1, oval(f, H[0], H[1], 0.036), shade(skin, k), more)
  }
  const swing = (delay: number, under: boolean) => move(x, 'step', f.at(main[0][0], main[0][1]), vars({ '--swing': '20deg', '--pace': secs(x.pace), '--delay': secs(delay * x.pace) }), under)
  const loose = x.walking && pose === 'rest'
  const other: Arm = BOTH.has(pose) ? main : table.rest
  if (side) limb(loose ? swing(0, true) : c.far, other.map(([u, v]): Pt => [u + (BOTH.has(pose) ? 0.04 : -0.02), v]) as Arm, 0.82)
  else limb(back && BOTH.has(pose) ? c.far : c.arm, other.map(([u, v]): Pt => [-u, v]) as Arm)
  const hidden = back && FRONTAL.has(pose)
  let ink = hidden ? c.far : c.arm
  if (pose === 'wave') {
    // O antebraço que acena vai num grupo que gira no cotovelo.
    limb(c.arm, main, 1, true, false)
    ink = move(x, 'wave', f.at(main[1][0], main[1][1]), vars({ '--delay': secs(-noise(n + 81) * 2) }))
    limb(ink, main, 1, false)
  } else {
    if (loose && side) ink = swing(-1, false)
    else if (pose === 'rope') ink = move(x, 'pull', f.at(main[0][0], main[0][1]))
    else if (RAISE.has(pose) && !hidden) {
      ink = move(x, 'raise', f.at(main[0][0], main[0][1]), vars({ '--swing': `${f.flip * (pose === 'point' ? 18 : 42)}deg`, '--dur': secs(7 + noise(n + 85) * 8), '--delay': secs(-noise(n + 86) * 14) }))
    }
    limb(ink, main)
  }
  return { hand: main[2], ink, hidden }
}

/*
 * Guarda-chuva visto um pouco de cima: a cúpula em gomos, as varetas, o cabo até a mão e, no inverno, a neve assentada
 * no alto. higasa é a sombrinha de verão; vinyl, o guarda-chuva transparente das lojas de conveniência; wagasa, o de
 * papel oleado e bambu, com o anel claro (janome, "olho de cobra") e muitas varetas.
 */
type Canopy = 'higasa' | 'kasa' | 'vinyl' | 'wagasa'
function canopy(s: Sheet, f: Fig, hand: Pt, kind: Canopy, color: Tone, when: Season[], snow: boolean) {
  const [u0, R, rim, top] = [hand[0] - 0.05, kind === 'wagasa' ? 0.64 : kind === 'higasa' ? 0.46 : 0.52, 1.84, kind === 'wagasa' ? 2.04 : 2.1]
  const [h, more, n] = [top - rim, { on: when }, kind === 'wagasa' ? 14 : 8]
  const rimAt = (t: number): Pt => [u0 + Math.cos(Math.PI * t) * R, rim - Math.sin(Math.PI * t) * 0.09]
  const ribs = span(0, 1, n)
  const apex: Pt = [u0, top]
  const dome = `M${pt(f.at(...rimAt(1)))}Q${pt(f.at(u0 - R * 0.92, top + 0.04))} ${pt(f.at(...apex))}Q${pt(f.at(u0 + R * 0.92, top + 0.04))} ${pt(f.at(...rimAt(0)))}` +
    `${ribs.slice(1).map((t, i) => `Q${pt(f.at(...mix(mid(rimAt(ribs[i]), rimAt(t)), apex, kind === 'wagasa' ? 0.03 : 0.12)))} ${pt(f.at(...rimAt(t)))}`).join('')}Z`
  const dark = kind === 'wagasa' ? '#3A2A1E' : kind === 'vinyl' ? '#FFFFFF' : '#2A2A30'
  s.put(0, trace(f, [hand, [u0, top + 0.07]]), 'none', pen(kind === 'wagasa' ? '#6A4A2E' : kind === 'vinyl' ? '#F2F2F2' : '#3A3A40', 0.016 * f.k, 1, when))
  s.put(0, trace(f, [[hand[0], hand[1] - 0.06], hand]), 'none', pen(kind === 'wagasa' ? '#3A2A1E' : '#1E1E22', 0.028 * f.k, 1, when))
  s.put(1, dome, color, kind === 'vinyl' ? { o: 0.42, on: when } : more)
  // O lado da sombra da cúpula e o brilho do lado do sol.
  s.put(2, `M${pt(f.at(...apex))}Q${pt(f.at(u0 + lee(f) * R * 0.92, top + 0.04))} ${pt(f.at(...rimAt(lee(f) > 0 ? 0 : 1)))}L${pt(f.at(...rimAt(0.5)))}Z`, '#000000', { o: kind === 'vinyl' ? 0.06 : 0.16, on: when })
  s.put(2, outline(f, [[u0 - lee(f) * R * 0.2, top - 0.02], [u0 - lee(f) * R * 0.62, rim + h * 0.62], [u0 - lee(f) * R * 0.7, rim + h * 0.3], [u0 - lee(f) * R * 0.42, rim + h * 0.56]]), '#FFFFFF', { o: 0.22, on: when })
  s.put(3, ribs.map((t) => trace(f, [apex, rimAt(t)])).join(''), 'none', pen(kind === 'wagasa' || kind === 'vinyl' ? dark : shade(typeof color === 'string' ? color : color[3], 0.7), 0.007 * f.k, kind === 'wagasa' ? 0.5 : 0.7, when))
  if (kind === 'wagasa') {
    s.put(3.5, `M${pt(f.at(u0 - R * 0.6, rim + h * 0.5))}Q${pt(f.at(u0, rim + h * 0.24))} ${pt(f.at(u0 + R * 0.6, rim + h * 0.5))}`, 'none', pen('#F2E8D0', 0.05 * f.k, 0.85, when))
    s.put(4, oval(f, u0, top + 0.012, 0.045, 0.028), dark, more)
  }
  if (kind === 'vinyl') s.put(3.5, `M${pt(f.at(...rimAt(1)))}${ribs.slice(1).map((t) => `L${pt(f.at(...rimAt(1 - t)))}`).join('')}`, 'none', pen('#FFFFFF', 0.012 * f.k, 0.9, when))
  s.put(4, bone(f, [u0, top], [u0, top + 0.075], 0.012, 0.006), dark, more)
  if (!snow) return
  s.put(5, outline(f, [[u0 - R * 0.72, rim + h * 0.4], [u0 - R * 0.5, rim + h * 0.86], [u0, top + 0.04], [u0 + R * 0.5, rim + h * 0.86], [u0 + R * 0.72, rim + h * 0.4], [u0 + R * 0.36, rim + h * 0.52], [u0, rim + h * 0.4], [u0 - R * 0.36, rim + h * 0.54]]), SNOW, { on: [3] })
  s.put(5.1, outline(f, [[u0 + lee(f) * R * 0.1, rim + h * 0.46], [u0 + lee(f) * R * 0.4, rim + h * 0.56], [u0 + lee(f) * R * 0.7, rim + h * 0.42], [u0 + lee(f) * R * 0.5, rim + h * 0.8]]), SNOW_SHADE, { o: 0.7, on: [3] })
}

/*
 * Elenco. Cada pessoa tem o lugar (w, n, h, em metros na projeção do salão), o tipo, a vista (F de frente, B de
 * costas, L e R de lado olhando para a esquerda e para a direita da tela) e o gesto, que pode trocar no verão (leque,
 * sombrinha) e no inverno (guarda-chuva). go é o deslocamento (dw, dn) de quem anda: vaivém, ou só de ida (oneWay),
 * sumindo na ponta e voltando ao começo, como o fluxo de verdade, que entra pelo oeste e sai pelo leste.
 */
type Kind = 'casual' | 'elder' | 'hiker' | 'child' | 'gakuran' | 'sailor' | 'kimono' | 'monk'
type View = 'F' | 'B' | 'L' | 'R'
type Cast = {
  w: number; n: number; h?: number; kind: Kind; view: View; pose: Pose; seed: number
  tall?: number; fem?: boolean; on?: Season[]; dim?: number; summer?: Pose; winter?: Pose
  go?: Pt; dur?: number; delay?: number; oneWay?: boolean; pace?: number; idle?: string; hat?: boolean
}
type Kit = { shade: Canopy }
const ALL: Season[] = [0, 1, 2, 3]

// O que a mão segura em cada gesto; when é a estação em que o gesto vale (undefined: sempre).
function prop(x: Ctx, pose: Pose, H: Pt, ink: Sheet, when: Season[] | undefined, hidden: boolean, kit: Kit) {
  const { f, c, side, back, n } = x
  const more = { on: when }
  const box = (u0: number, v0: number, u1: number, v1: number) => poly(f, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])
  if (pose === 'phone' || pose === 'selfie') {
    // Celular erguido; no pau de selfie, na ponta da haste.
    const T: Pt = pose === 'selfie' ? [H[0] + (side ? 0.36 : 0.24), H[1] + 0.3] : [H[0], H[1] + 0.02]
    const half = side && pose === 'phone' ? 0.012 : 0.03
    if (pose === 'selfie') ink.put(1, trace(f, [H, T]), 'none', pen('#4A4A52', 0.014 * f.k, 1, when))
    ink.put(2, box(T[0] - half, T[1], T[0] + half, T[1] + 0.125), pick(['#1E1E22', '#F2F2F2', '#E8A0B0', '#2E4068', '#D8C8A0'], n + 91), more)
    if (back || pose === 'selfie') ink.put(2.1, box(T[0] - half * 0.75, T[1] + 0.012, T[0] + half * 0.75, T[1] + 0.112), '#BFD8F0', more)
    else if (!side) ink.put(2.1, oval(f, T[0] - 0.012, T[1] + 0.1, 0.008), '#0E0E12', more)
  }
  if (pose === 'camera' && !hidden) {
    // Câmera no rosto: o corpo, a objetiva e, de vez em quando, o flash.
    const lens: Pt = side ? [H[0] + 0.15, 1.535] : [0, 1.53]
    if (side) {
      ink.put(2, box(H[0] - 0.02, 1.488, H[0] + 0.075, 1.585) + box(H[0], 1.585, H[0] + 0.045, 1.61), '#22242A', more)
      ink.put(2, bone(f, [H[0] + 0.075, 1.535], [H[0] + 0.14, 1.535], 0.034, 0.038), '#3A3C44', more)
    } else {
      ink.put(2, box(-0.078, 1.483, 0.078, 1.578) + box(-0.03, 1.578, 0.03, 1.6), '#22242A', more)
      ink.put(2.1, oval(f, 0, 1.53, 0.042), '#3A3C44', more)
      ink.put(2.2, oval(f, 0, 1.53, 0.025), '#5A7A9A', more)
      ink.put(2.3, oval(f, -0.008, 1.538, 0.008), '#FFFFFF', { o: 0.8, on: when })
    }
    const [lx, ly] = f.at(lens[0], lens[1] + (side ? 0.06 : 0.07))
    c.top.put(9, `M${num(lx - 2.6)} ${num(ly)}L${num(lx - 0.4)} ${num(ly - 0.4)}L${num(lx)} ${num(ly - 2.6)}L${num(lx + 0.4)} ${num(ly - 0.4)}L${num(lx + 2.6)} ${num(ly)}L${num(lx + 0.4)} ${num(ly + 0.4)}L${num(lx)} ${num(ly + 2.6)}L${num(lx - 0.4)} ${num(ly + 0.4)}Z`, '#FFFFFF', { cls: 'flash', style: vars({ '--dur': secs(9 + noise(n + 93) * 9), '--delay': secs(-noise(n + 94) * 12) }) })
  }
  if (pose === 'point') ink.put(0.2, bone(f, H, side ? [H[0] + 0.07, H[1] + 0.022] : [H[0] + 0.065, H[1] + 0.03], 0.013, 0.009), x.skin, more)
  if (pose === 'peace') ink.put(0.2, trace(f, [H, [H[0] - 0.025, H[1] + 0.075]]) + trace(f, [H, [H[0] + 0.03, H[1] + 0.075]]), 'none', pen(x.skin, 0.02 * f.k, 1, when))
  if (pose === 'cane') {
    ink.put(-0.2, trace(f, [[H[0], H[1] + 0.01], [H[0] + 0.07, 0.01]]), 'none', pen('#6A4A2E', 0.024 * f.k, 1, when))
    ink.put(0.2, bone(f, [H[0] - 0.045, H[1] + 0.022], [H[0] + 0.03, H[1] + 0.03], 0.016), '#4A3220', more)
    ink.put(-0.2, oval(f, H[0] + 0.07, 0.012, 0.018, 0.012), '#1E1E22', more)
  }
  if (pose === 'fan') {
    // Uchiwa: o leque redondo de papel e bambu, abanando no pulso.
    const [fan, color] = [move(x, 'fan', f.at(H[0], H[1]), vars({ '--delay': secs(-noise(n + 95)) })), pick(UCHIWA, n + 96)]
    fan.put(0, trace(f, [H, [H[0] + 0.02, H[1] + 0.1]]), 'none', pen('#C8A86A', 0.014 * f.k, 1, when))
    fan.put(1, oval(f, H[0] + 0.04, H[1] + 0.2, 0.1, 0.108), color, more)
    fan.put(2, span(-0.07, 0.07, 4).map((t) => trace(f, [[H[0] + 0.025, H[1] + 0.1], [H[0] + 0.04 + t, H[1] + 0.29 - Math.abs(t) * 0.5]])).join(''), 'none', pen('#C8A86A', 0.005 * f.k, 0.6, when))
    fan.put(3, oval(f, H[0] + 0.04, H[1] + 0.21, 0.04, 0.045), pick(['#E8607A', '#4A8ACA', '#E8404A', '#6AAE7A', '#F2A040'], n + 97), { o: 0.85, on: when })
  }
  if (pose === 'shade') {
    const kind: Canopy = when == null ? 'wagasa' : when.includes(3) ? kit.shade : 'higasa'
    const umbrella = kind === 'wagasa' ? pick(WAGASA, n + 98) : kind === 'vinyl' ? '#FFFFFF' : pick(UMBRELLA, n + 98)
    canopy(c.top, f, H, kind, kind === 'higasa' ? pick(HIGASA, n + 99) : ['#FFFFFF', pick(HIGASA, n + 99), umbrella, umbrella], when ?? ALL, when == null || when.includes(3))
  }
  if (pose === 'map') {
    // Mapa do recinto aberto nas duas mãos: as dobras e as manchas de cor.
    const [u0, u1, v0, v1] = side ? [H[0] - 0.01, H[0] + 0.12, H[1] - 0.03, H[1] + 0.14] : [-0.11, 0.11, 1.09, 1.25]
    const sheetOf = hidden ? c.far : c.arm
    sheetOf.put(1, box(u0, v0, u1, v1), '#F4F2EA', more)
    sheetOf.put(1.1, trace(f, [[lerp(u0, u1, 0.5), v0], [lerp(u0, u1, 0.5), v1]]) + trace(f, [[u0, lerp(v0, v1, 0.5)], [u1, lerp(v0, v1, 0.5)]]), 'none', pen('#B8B4A8', 0.006 * f.k, 0.9, when))
    sheetOf.put(1.1, oval(f, lerp(u0, u1, 0.3), lerp(v0, v1, 0.7), 0.02, 0.016) + oval(f, lerp(u0, u1, 0.7), lerp(v0, v1, 0.3), 0.024, 0.014), '#8AB87A', more)
    sheetOf.put(1.1, oval(f, lerp(u0, u1, 0.68), lerp(v0, v1, 0.72), 0.016, 0.012), '#D8604A', more)
  }
  if (pose === 'treat') {
    // O que se come ou se leva na mão em cada estação: dango de hanami, sorvete de matcha, folha de bordo, lata quente.
    const [u, v] = H
    const seasons = when ?? ALL
    if (seasons.includes(0)) {
      ink.put(1, trace(f, [[u, v - 0.02], [u, v + 0.17]]), 'none', pen('#C8A86A', 0.008 * f.k, 1, [0]))
      ink.put(1.1, oval(f, u, v + 0.075, 0.023), '#F2A8B8', { on: [0] })
      ink.put(1.1, oval(f, u, v + 0.118, 0.023), '#F8F4EC', { on: [0] })
      ink.put(1.1, oval(f, u, v + 0.161, 0.023), '#9AC47A', { on: [0] })
    }
    if (seasons.includes(1)) {
      ink.put(1, poly(f, [[u - 0.028, v + 0.065], [u + 0.028, v + 0.065], [u, v - 0.03]]), '#D8A862', { on: [1] })
      ink.put(1.1, oval(f, u, v + 0.08, 0.034, 0.024) + oval(f, u, v + 0.112, 0.026, 0.02) + oval(f, u + 0.004, v + 0.14, 0.015, 0.017), pick(['#8AB45A', '#F6F0E0', '#8AB45A', '#E8B4C4'], n + 101), { on: [1] })
    }
    if (seasons.includes(2)) {
      ink.put(1, trace(f, [[u, v], [u + 0.01, v + 0.06]]), 'none', pen('#8A4A2A', 0.006 * f.k, 1, [2]))
      ink.put(1.1, [-70, -35, 0, 35, 70].map((a) => bone(f, [u + 0.01, v + 0.07], [u + 0.01 + Math.sin((a * Math.PI) / 180) * 0.06, v + 0.07 + Math.cos((a * Math.PI) / 180) * 0.065], 0.014, 0.003)).join(''), pick(['#D8402A', '#E8782A', '#C82E2E', '#F0A828'], n + 102), { on: [2] })
    }
    if (seasons.includes(3)) {
      ink.put(1, box(u - 0.022, v - 0.03, u + 0.022, v + 0.065), pick(['#C83A3A', '#3A5A8A', '#D8B040'], n + 103), { on: [3] })
      ink.put(1.1, box(u - 0.022, v + 0.05, u + 0.022, v + 0.065), '#D8D8D4', { on: [3] })
    }
  }
  if (pose === 'rope') {
    /*
     * Waniguchi ("boca de crocodilo"): o gongo chato de bronze dourado pendurado do beiral, com a fenda embaixo, e a
     * corda grossa trançada de vermelho e branco (kane-no-o) que bate nele; a corda balança presa no alto.
     */
    const [u, top] = [H[0] + 0.015, 4.05]
    const rope = move(x, 'rope', f.at(u, top), undefined, true)
    rope.put(0, trace(f, [[u, top], [u, 0.98]]), 'none', pen('#C8402E', 0.05 * f.k))
    rope.put(1, span(1.05, top - 0.1, 22).map((v) => trace(f, [[u - 0.024, v - 0.03], [u + 0.024, v + 0.03]])).join(''), 'none', pen('#F4EEE0', 0.018 * f.k, 0.95))
    rope.put(2, bone(f, [u, 1.0], [u, 0.86], 0.036, 0.05), '#C8402E')
    rope.put(3, span(-0.04, 0.04, 4).map((t) => trace(f, [[u + t * 0.6, 0.86], [u + t, 0.72]])).join(''), 'none', pen('#E8D8B0', 0.012 * f.k))
    c.back.put(0, trace(f, [[u - 0.16, top + 0.56], [u - 0.1, top + 0.4]]) + trace(f, [[u + 0.16, top + 0.56], [u + 0.1, top + 0.4]]), 'none', pen('#3A2E22', 0.02 * f.k))
    c.back.put(1, oval(f, u, top + 0.24, 0.27, 0.25), '#B8923A')
    c.back.put(2, oval(f, u - 0.03, top + 0.27, 0.19, 0.17), '#D8B458')
    c.back.put(3, oval(f, u - 0.03, top + 0.27, 0.11, 0.1), '#B8923A')
    c.back.put(4, oval(f, u - 0.03, top + 0.27, 0.045, 0.04), '#E8CC78')
    c.back.put(4, trace(f, [[u - 0.2, top + 0.1], [u, top + 0.03], [u + 0.2, top + 0.1]]), 'none', pen('#3A2A16', 0.03 * f.k, 0.9))
    c.back.put(4, oval(f, u - 0.24, top + 0.14, 0.035) + oval(f, u + 0.24, top + 0.14, 0.035), '#8A6A2A')
  }
  if (pose === 'toss') ink.put(0.3, oval(f, H[0] + 0.05, H[1] + 0.05, 0.014), '#E8D060', more)
}

// Pinta os braços no gesto de cada estação (juntando as estações de mesmo gesto) com o que a mão leva.
function gestures(x: Ctx, p: Cast, sleeve: Tone, fore: Tone, kit: Kit, drop = 0, g = 1) {
  const poses: Pose[] = [p.pose, p.summer ?? p.pose, p.pose, p.winter ?? p.pose]
  const groups = new Map<Pose, Season[]>()
  SEASON_LIST.forEach((s) => groups.set(poses[s], [...(groups.get(poses[s]) ?? []), s]))
  groups.forEach((seasons, pose) => {
    const when = groups.size > 1 ? seasons : undefined
    const { hand, ink, hidden } = arms(x, pose, sleeve, fore, when, drop, g)
    prop(x, pose, hand, ink, when, hidden, kit)
  })
}

/*
 * Bolsas: mochila (a grande dos mochileiros leva o rolo do isolante em cima e a garrafa do lado), sacola de ombro,
 * bolsa a tiracolo, a sacola de papel das lojas de lembranças e a câmera pendurada no pescoço.
 */
type Bag = 'pack' | 'bigpack' | 'tote' | 'sling' | 'paper' | 'neckcam' | 'none'
function bag({ f, c, side, back, n }: Ctx, kind: Bag, color: string) {
  const [r, dark] = [lee(f), shade(color, 0.72)]
  if (kind === 'pack' || kind === 'bigpack') {
    const [top, deep] = kind === 'bigpack' ? [1.5, 0.3] : [1.37, 0.24]
    if (side) {
      c.body.put(5, outline(f, [[-0.08, top], [-deep + 0.03, top - 0.03], [-deep, 1.15], [-deep + 0.02, 0.95], [-0.08, 0.93]]), color)
      c.body.put(5.1, outline(f, [[-deep + 0.02, 1.2], [-deep - 0.03, 1.15], [-deep - 0.02, 0.98], [-deep + 0.04, 0.97]]), dark)
      c.body.put(5.1, trace(f, [[-0.07, top - 0.02], [0.05, 1.37], [0.06, 1.12], [-0.06, 0.98]]), 'none', pen(dark, 0.022 * f.k))
      if (kind === 'bigpack') {
        c.body.put(5.2, bone(f, [-0.1, top + 0.045], [-deep + 0.04, top + 0.03], 0.05), '#8AA4C4')
        c.body.put(5.3, trace(f, [[-0.16, top + 0.09], [-0.16, top - 0.02]]) + trace(f, [[-0.21, top + 0.08], [-0.21, top - 0.03]]), 'none', pen('#2A2A30', 0.01 * f.k))
      }
    } else if (back) {
      c.body.put(5, outline(f, [[-0.15, 0.95], [-0.17, 1.2], [-0.15, top], [0.15, top], [0.17, 1.2], [0.15, 0.95]]), color)
      c.body.put(5.1, outline(f, [[-0.11, 0.98], [-0.12, 1.16], [0.12, 1.16], [0.11, 0.98]]), dark)
      c.body.put(5.2, trace(f, [[-0.1, 1.24], [0.1, 1.24]]) + trace(f, [[-0.03, top], [0, top + 0.04], [0.03, top]]), 'none', pen(shade(color, 0.55), 0.01 * f.k))
      c.body.put(5.2, oval(f, r * 0.1, 1.3, 0.02), '#F2C24A')
      if (kind === 'bigpack') {
        c.body.put(5.3, bone(f, [-0.19, top + 0.04], [0.19, top + 0.04], 0.052), '#8AA4C4')
        c.body.put(5.4, trace(f, [[-0.09, top + 0.09], [-0.09, top - 0.01]]) + trace(f, [[0.09, top + 0.09], [0.09, top - 0.01]]), 'none', pen('#2A2A30', 0.01 * f.k))
        c.body.put(5.3, bone(f, [r * 0.2, 1.0], [r * 0.2, 1.16], 0.03), '#D8E8F0')
      }
    } else {
      c.body.put(5, trace(f, [[-0.1, 1.41], [-0.135, 1.1]]) + trace(f, [[0.1, 1.41], [0.135, 1.1]]), 'none', pen(color, 0.03 * f.k))
      if (kind === 'bigpack') c.back.put(1, outline(f, [[-0.2, 1.0], [-0.22, 1.4], [-0.12, 1.56], [0.12, 1.56], [0.22, 1.4], [0.2, 1.0]]), color)
      if (kind === 'bigpack') c.body.put(5, trace(f, [[-0.13, 1.02], [0.13, 1.02]]) + trace(f, [[-0.12, 1.26], [0.12, 1.26]]), 'none', pen(dark, 0.02 * f.k))
    }
  }
  if (kind === 'tote') {
    if (side) {
      c.body.put(5, trace(f, [[0.0, 1.39], [0.02, 1.02]]), 'none', pen(dark, 0.016 * f.k))
      c.body.put(5.1, outline(f, [[-0.09, 0.78], [-0.08, 1.03], [0.11, 1.03], [0.12, 0.78]]), color)
      c.body.put(5.2, trace(f, [[-0.07, 0.99], [0.1, 0.99]]), 'none', pen(dark, 0.008 * f.k))
    } else {
      c.arm.put(2, trace(f, [[r * 0.165, 1.39], [r * 0.2, 1.0]]), 'none', pen(dark, 0.016 * f.k))
      c.arm.put(2.1, outline(f, [[r * 0.11, 0.76], [r * 0.12, 1.01], [r * 0.28, 1.01], [r * 0.29, 0.76]]), color)
      c.arm.put(2.2, oval(f, r * 0.2, 0.88, 0.03), shade(color, 1.18), { o: 0.8 })
    }
  }
  if (kind === 'sling') {
    if (!side) c.body.put(5, trace(f, [[-r * 0.14, 1.4], [r * 0.15, 1.0]]), 'none', pen(dark, 0.018 * f.k))
    c.body.put(5.1, outline(f, side ? [[0.03, 0.93], [0.03, 1.06], [0.15, 1.06], [0.15, 0.93]] : [[r * 0.08, 0.91], [r * 0.08, 1.04], [r * 0.22, 1.04], [r * 0.22, 0.91]]), color)
    c.body.put(5.2, trace(f, side ? [[0.04, 1.02], [0.14, 1.02]] : [[r * 0.09, 1.0], [r * 0.21, 1.0]]), 'none', pen(dark, 0.008 * f.k))
  }
  if (kind === 'paper') {
    // Sacola de papel das lojas da Sannen-zaka, pendurada da mão caída.
    const [u, v] = side ? [0.03, 0.87] : [-0.21, 0.87]
    const paper = pick(['#F4EEDC', '#E8D8C0', '#F2D8DC', '#D8E4D8'], n + 111)
    c.arm.put(2, trace(f, [[u - 0.03, v - 0.07], [u, v], [u + 0.03, v - 0.07]]), 'none', pen('#8A7A5A', 0.007 * f.k))
    c.arm.put(2.1, poly(f, [[u - 0.075, v - 0.27], [u + 0.075, v - 0.27], [u + 0.07, v - 0.06], [u - 0.07, v - 0.06]]), paper)
    c.arm.put(2.2, oval(f, u, v - 0.16, 0.03), pick(['#C8302E', '#3A5A8A', '#5E7A4A', '#B8862E'], n + 112))
    c.arm.put(2.2, poly(f, [[u + lee(f) * 0.03, v - 0.27], [u + lee(f) * 0.075, v - 0.27], [u + lee(f) * 0.07, v - 0.06], [u + lee(f) * 0.03, v - 0.06]]), '#000000', { o: 0.1 })
  }
  if (kind === 'neckcam' && !side && !back) {
    c.body.put(5, trace(f, [[-0.07, 1.42], [-0.05, 1.2]]) + trace(f, [[0.07, 1.42], [0.05, 1.2]]), 'none', pen('#1E1E22', 0.012 * f.k))
    c.body.put(5.1, poly(f, [[-0.065, 1.12], [0.065, 1.12], [0.065, 1.21], [-0.065, 1.21]]), '#22242A')
    c.body.put(5.2, oval(f, 0, 1.165, 0.034), '#4A4C56')
    c.body.put(5.3, oval(f, 0, 1.165, 0.018), '#6A8AAA')
  }
}

const flat = (color: string) => [color, color, color, color]
const NAVY = '#232A48'
const COAT_F: Pt[] = [[-0.17, 0.6], [-0.165, 1.06], [-0.215, 1.28], [-0.19, 1.385], [-0.05, 1.43], [0.05, 1.43], [0.19, 1.385], [0.215, 1.28], [0.165, 1.06], [0.17, 0.6], [0, 0.585]]
const COAT_S: Pt[] = [[-0.12, 0.6], [-0.135, 1.15], [-0.115, 1.35], [-0.02, 1.43], [0.05, 1.425], [0.12, 1.3], [0.14, 1.1], [0.125, 0.6], [0, 0.585]]

/*
 * Roupa ocidental: turistas, avôs, mochileiros, crianças, os alunos (gakuran de gola alta e botões dourados, que no
 * verão vira camisa branca; sailor fuku azul-marinho de gola de marinheiro e lenço vermelho; os do primário de boné
 * amarelo) e a guia de uniforme. Primavera de jaqueta leve aberta, verão de camiseta e bermuda, outono de malha ou
 * sobretudo, inverno de casacão (acolchoado ou de lã), cachecol, gorro e máscara.
 */
function western(x: Ctx, p: Cast) {
  const { f, c, n, skin, side, back } = x
  const { kind } = p
  const uniform = kind === 'gakuran' || kind === 'sailor'
  const kid = kind === 'child'
  const fem = p.fem ?? (kind === 'sailor' || (kind !== 'gakuran' && noise(n + 2) < 0.52))
  const top = kind === 'gakuran' ? ['#1E1E24', '#F6F6F2', '#1E1E24', '#1E1E24'] : kind === 'sailor' ? [NAVY, '#F6F6F2', NAVY, NAVY] : tones(WEAR, n + 5)
  const skirt = fem && (kind === 'sailor' || (kind !== 'hiker' && noise(n + 9) < 0.42))
  const bottom = kind === 'gakuran' ? flat('#1E1E24') : kind === 'sailor' ? flat(NAVY) : tones(skirt ? SKIRT : PANTS, n + 7)
  const shorts = !skirt && !uniform && noise(n + 13) < (kid || kind === 'hiker' ? 0.85 : 0.3)
  const tights = kind === 'sailor' || kid ? flat(skin) : [skin, skin, '#4A4044', '#2A2A30']
  const shin = skirt ? tights : shorts ? bare(bottom, skin) : bottom
  const shoe = kind === 'gakuran' ? '#F4F2EC' : kind === 'sailor' ? '#4A3024' : kind === 'hiker' ? '#6A4A34' : pick(SHOES, n + 17)
  legs(x, skirt ? shin : bottom, shin, shoe, kind === 'sailor' ? '#F6F6F2' : kind === 'hiker' ? '#C8C2B4' : undefined)
  if (skirt) {
    // Saia: pregueada até o joelho nos uniformes, mais curta ou até a canela nas outras.
    const len = uniform || kid ? 0.5 : noise(n + 19) < 0.5 ? 0.52 : 0.3
    const [w0, w1] = side ? [0.115, 0.165] : [0.148, 0.21]
    c.body.put(1, poly(f, [[-w0, 1.0], [-w1, len], [w1, len], [w0, 1.0]]), bottom)
    c.body.put(1.1, span(-0.7, 0.7, 4).map((t) => trace(f, [[w0 * t, 0.96], [w1 * t, len + 0.01]])).join(''), 'none', pen(dimmed(bottom, 0.76), 0.008 * f.k, 0.8))
    c.body.put(1.1, poly(f, [[lee(f) * w0 * 0.4, 1.0], [lee(f) * w1 * 0.45, len], [lee(f) * w1, len], [lee(f) * w0, 1.0]]), '#000000', { o: 0.13 })
  }
  c.body.put(2, outline(f, side ? TORSO_S(1) : TORSO_F(1)), top)
  relief(x, 3)
  // Casacão: no inverno; uns já vestem o sobretudo no outono. Os alunos, o casaco azul-marinho da escola.
  const cold: Season[] = noise(n + 21) < 0.3 && !uniform ? [2, 3] : [3]
  const coat = uniform ? flat('#2A2E44') : top
  const quilted = !uniform && noise(n + 23) < 0.5
  if (!uniform || noise(n + 25) < 0.7) {
    c.body.put(6, outline(f, side ? COAT_S : COAT_F), coat, { on: cold })
    const [wide, low] = [side ? 0.12 : 0.17, 0.6]
    c.body.put(6.1, outline(f, [[lee(f) * wide * 0.35, low], [lee(f) * wide * 0.45, 1.2], [lee(f) * wide * 0.55, 1.39], [lee(f) * wide * 1.2, 1.3], [lee(f) * wide * 0.95, 1.06], [lee(f) * wide, low]]), '#000000', { o: 0.16, on: cold })
    if (quilted) c.body.put(6.2, [0.72, 0.86, 1.0, 1.14, 1.27].map((v) => trace(f, [[-wide * 0.98, v], [0, v - 0.015], [wide * 0.98, v]])).join(''), 'none', pen(dimmed(coat, 0.7), 0.01 * f.k, 0.85, cold))
    else if (!back) c.body.put(6.2, trace(f, [[side ? 0.1 : 0.01, 1.38], [side ? 0.12 : 0.01, 0.62]]) + [0.8, 0.98, 1.16].map((v) => oval(f, side ? 0.1 : 0.04, v, 0.012)).join(''), 'none', pen(dimmed(coat, 0.62), 0.01 * f.k, 0.9, cold))
    if (!quilted && noise(n + 27) < 0.5) c.body.put(6.2, poly(f, [[-wide * 0.97, 1.01], [wide * 0.97, 1.01], [wide * 0.97, 1.05], [-wide * 0.97, 1.05]]), dimmed(coat, 0.7), { on: cold })
    // Gola de pelo ou capuz caído nas costas.
    if (noise(n + 29) < 0.4) c.body.put(6.3, outline(f, side ? [[-0.12, 1.3], [-0.1, 1.44], [0.02, 1.45], [-0.02, 1.36]] : back ? [[-0.15, 1.3], [-0.13, 1.44], [0.13, 1.44], [0.15, 1.3], [0, 1.25]] : [[-0.14, 1.36], [-0.09, 1.45], [0, 1.4], [0.09, 1.45], [0.14, 1.36], [0, 1.37]]), quilted ? '#E8DCC8' : dimmed(coat, 0.8), { on: cold })
  }
  const mild = ([0, 2] as Season[]).filter((s) => !cold.includes(s))
  if (kind === 'gakuran') {
    // Gola alta fechada com o friso branco e os cinco botões dourados; no verão, a camisa branca de bolso.
    if (!back) c.body.put(4, span(0.92, 1.34, 4).map((v) => oval(f, side ? 0.1 : 0, v, 0.014)).join(''), ['#D8B040', '#D8D8D4', '#D8B040', '#D8B040'])
    c.body.put(4, trace(f, side ? [[-0.03, 1.425], [0.055, 1.42]] : [[-0.055, 1.428], [0.055, 1.428]]), 'none', pen(['#F6F6F2', '#C8C8C4', '#F6F6F2', '#F6F6F2'], 0.014 * f.k))
    if (!back && !side) c.body.put(4, poly(f, [[0.06, 1.22], [0.13, 1.22], [0.13, 1.29], [0.06, 1.29]]), '#000000', { o: 0.1, on: [1] })
  } else if (kind === 'sailor') {
    // Gola de marinheiro com os frisos brancos e o lenço vermelho amarrado na frente.
    const flap: Pt[] = side ? [[-0.1, 1.41], [-0.115, 1.22], [0, 1.25], [0.05, 1.42]] : back ? [[-0.155, 1.41], [0.155, 1.41], [0.15, 1.2], [-0.15, 1.2]] : [[-0.125, 1.4], [0, 1.17], [0.125, 1.4], [0.06, 1.425], [0, 1.3], [-0.06, 1.425]]
    c.body.put(4, poly(f, flap), NAVY)
    c.body.put(4.1, side ? trace(f, [[-0.1, 1.25], [0, 1.28]]) : back ? trace(f, [[-0.13, 1.39], [-0.13, 1.23], [0.13, 1.23], [0.13, 1.39]]) : trace(f, [[-0.105, 1.39], [0, 1.2], [0.105, 1.39]]), 'none', pen('#F6F6F2', 0.009 * f.k, 0.95))
    if (!back) c.body.put(4.2, poly(f, side ? [[0.05, 1.3], [0.11, 1.26], [0.09, 1.12]] : [[-0.04, 1.2], [0.04, 1.2], [0, 1.06]]), '#C8302E')
  } else {
    if (!back && noise(n + 31) < 0.6 && mild.length > 0) {
      // Jaqueta leve aberta: a camisa de dentro e as lapelas.
      c.body.put(4, poly(f, side ? [[0.045, 1.42], [0.105, 1.3], [0.115, 0.86], [0.07, 0.86]] : [[-0.05, 1.425], [0.05, 1.425], [0.03, 0.85], [-0.03, 0.85]]), pick(INNER, n + 33), { on: mild })
      c.body.put(4.1, side ? trace(f, [[0.045, 1.42], [0.07, 0.86]]) : trace(f, [[-0.055, 1.42], [-0.03, 0.86]]) + trace(f, [[0.055, 1.42], [0.03, 0.86]]), 'none', pen(dimmed(top, 0.72), 0.012 * f.k, 0.9, mild))
    } else if (noise(n + 35) < 0.5 && mild.length > 0) {
      // Malha: a barra e os punhos canelados, e a gola redonda.
      c.body.put(4, poly(f, side ? [[-0.1, 0.84], [0.105, 0.84], [0.107, 0.9], [-0.102, 0.9]] : [[-0.14, 0.84], [0.14, 0.84], [0.142, 0.9], [-0.142, 0.9]]) + oval(f, side ? 0.02 : 0, 1.42, 0.06, 0.018), dimmed(top, 0.84), { on: mild })
    }
    // Camiseta de verão: o decote e, em algumas, a estampa no peito.
    if (!back) c.body.put(4, oval(f, side ? 0.03 : 0, 1.415, side ? 0.04 : 0.052, 0.024), skin, { on: [1] })
    if (!back && !side && noise(n + 37) < 0.45) c.body.put(4, noise(n + 38) < 0.5 ? oval(f, 0, 1.2, 0.055, 0.05) : poly(f, [[-0.07, 1.14], [0.07, 1.14], [0.07, 1.24], [-0.07, 1.24]]), pick(['#E8404A', '#2E4068', '#F2C24A', '#3E8A5A', '#1E1E22', '#FFFFFF'], n + 39), { o: 0.8, on: [1] })
    if (noise(n + 40) < 0.25) c.body.put(4, span(0.9, 1.34, 5).map((v) => trace(f, side ? [[-0.1, v], [0.11, v]] : [[-0.16, v], [0.16, v]])).join(''), 'none', pen('#2E4068', 0.02 * f.k, 0.55, [1]))
  }
  gestures(x, p, top, bare(top, skin), { shade: noise(n + 43) < 0.45 ? 'vinyl' : 'kasa' })
  head(x, kind === 'gakuran' ? 'crop' : kid && !fem ? 'crop' : fem ? pick<Cut>(kind === 'sailor' ? ['bob', 'tail', 'tail', 'long'] : ['bob', 'long', 'tail', 'long', 'bob', 'bun'], n + 45) : pick<Cut>(['short', 'short', 'crop'], n + 45))
  // Chapéus de cada estação e os que não saem da cabeça (a boina do avô, o boné do mochileiro).
  const roll = noise(n + 47)
  if (kind === 'elder' && (p.hat ?? roll < 0.6)) hat(x, fem ? 'bucket' : 'hunting', pick(['#8A7A66', '#5E5A54', '#C8B89A', '#4A5468'], n + 49), [0, 1, 2])
  else if (kind === 'hiker' && roll < 0.7) hat(x, 'cap', pick(CAPS, n + 49), [0, 1, 2])
  else if (!uniform) {
    if (roll < 0.42) hat(x, fem ? 'straw' : 'cap', fem ? pick(['#E2C688', '#EBD6A0', '#D8B878'], n + 49) : pick(CAPS, n + 49), [1])
    else if (roll < 0.52) hat(x, 'bucket', pick(['#E8DCC0', '#B6CCE6', '#F2C6CE'], n + 49), [0])
    else if (roll < 0.64) hat(x, 'beret', pick(['#7E3A30', '#2A2A30', '#C8922E'], n + 49), [2])
  }
  if (noise(n + 51) < 0.5) hat(x, 'beanie', pick(BEANIE, n + 53), [3])
  if (noise(n + 55) < (uniform ? 0.5 : 0.62)) scarf(x, pick(SCARF, n + 57), noise(n + 59) < 0.4 ? [2, 3] : [3])
  // Máscara branca: no inverno e na primavera do pólen de cedro.
  if (!back && noise(n + 61) < 0.22) c.head.put(6.5, side ? poly(f, [[0.02, 1.5], [0.105, 1.52], [0.1, 1.455], [0.03, 1.45]]) : outline(f, [[-0.075, 1.515], [0.075, 1.515], [0.06, 1.455], [-0.06, 1.455]]), '#F8F8F6', { on: noise(n + 63) < 0.5 ? [0, 3] : [3] })
  // Óculos escuros no verão.
  if (!back && !kid && noise(n + 65) < 0.2) c.head.put(6.6, side ? oval(f, 0.07, 1.545, 0.028, 0.02) + trace(f, [[0.05, 1.548], [-0.01, 1.55]]) : oval(f, -0.04, 1.54, 0.03, 0.021) + oval(f, 0.04, 1.54, 0.03, 0.021) + trace(f, [[-0.012, 1.544], [0.012, 1.544]]), '#1A1C20', { on: [1] })
  const carry: Bag = kind === 'hiker' ? 'bigpack' : kind === 'gakuran' ? 'pack' : kind === 'sailor' ? 'tote' : kind === 'child' ? 'none' : pick<Bag>(['pack', 'tote', 'sling', 'paper', 'neckcam', 'none', 'tote', 'pack'], n + 67)
  bag(x, carry, kind === 'gakuran' ? '#EDE8DC' : kind === 'sailor' ? NAVY : kind === 'hiker' ? pick(['#C8502E', '#3E6A8A', '#5E7A3A', '#8A2E3A'], n + 69) : pick(BAGS, n + 69))
}

/*
 * Quimono: o tubo até o tornozelo, a gola branca (han-eri) cruzada, as mangas pendentes, o obi (com o nó otaiko nas
 * costas; no yukata de verão, o laço bunko), a bolsinha kinchaku e os zōri. Os homens levam o obi estreito baixo e o
 * haori por cima (menos no verão). No inverno elas vestem a estola branca.
 */
function kimono(x: Ctx, p: Cast) {
  const { f, c, n, side, back, skin } = x
  const fem = p.fem ?? true
  const cloth = tones(fem ? KIMONO : KIMONO_MEN, n + 5)
  const [motif, obi, r] = [tones(MOTIF, n + 7), fem ? tones(OBI, n + 9) : flat(pick(['#2A2A30', '#4A3A2E', '#3A4660', '#6A5A3A'], n + 9)), lee(f)]
  const haori = pick(HAORI, n + 13)
  zori(x, fem ? pick(['#C8302E', '#E8607A', '#F2C24A', '#3A4668'], n + 11) : '#1E1E22')
  const [w0, w1] = side ? [0.105, 0.122] : [0.128, 0.16]
  c.body.put(0, side
    ? outline(f, [[-0.1, 0.085], [-0.105, 0.2], [-0.125, 0.6], [-0.115, 1.12], [-0.1, 1.34], [-0.02, 1.425], [0.05, 1.42], [0.105, 1.3], [0.115, 1.1], [0.122, 0.6], [0.108, 0.2], [0.105, 0.085]])
    : outline(f, [[-w0, 0.085], [-0.135, 0.2], [-w1, 0.62], [-0.15, 1.06], [-0.19, 1.28], [-0.175, 1.37], [-0.05, 1.425], [0.05, 1.425], [0.175, 1.37], [0.19, 1.28], [0.15, 1.06], [w1, 0.62], [0.135, 0.2], [w0, 0.085]]), cloth)
  // A sobreposição da frente (okumi) e a barra.
  if (!back) c.body.put(1, trace(f, side ? [[0.09, 1.0], [0.07, 0.1]] : [[0.02, 1.0], [-r * 0.05, 0.1]]), 'none', pen(dimmed(cloth, 0.72), 0.01 * f.k, 0.8))
  c.body.put(1, trace(f, [[-w0, 0.1], [w0, 0.1]]), 'none', pen(dimmed(cloth, 0.78), 0.014 * f.k, 0.8))
  // Motivo: flores miúdas espalhadas da barra para cima (mais juntas embaixo), cada uma com o miolo.
  const spots = Array.from({ length: fem ? 11 : 0 }, (_, i): Pt => {
    const v = 0.16 + noise(n + 120 + i * 3) ** 1.6 * 1.1
    return [(noise(n + 121 + i * 5) * 2 - 1) * (v > 1 ? 0.13 : w1 * 0.8), v > 0.98 && v < 1.22 ? v - 0.3 : v]
  })
  c.body.put(1.2, spots.map(([u, v]) => SIDES.map((d) => oval(f, u + d * 0.016, v, 0.016, 0.014)).join('') + oval(f, u, v + 0.016, 0.015) + oval(f, u, v - 0.016, 0.015)).join(''), motif, { o: 0.9 })
  c.body.put(1.3, spots.map(([u, v]) => oval(f, u, v, 0.007)).join(''), dimmed(motif, 0.7))
  // Listras finas (shima) no quimono dos homens.
  if (!fem) c.body.put(1.2, span(-0.8, 0.8, 6).map((t) => trace(f, [[w0 * t, 0.12], [w1 * t * 0.9, 0.9]])).join(''), 'none', pen(dimmed(cloth, 0.8), 0.007 * f.k, 0.6))
  relief(x, 2, 0.12)
  // Gola: o han-eri branco cruzado, esquerda sobre direita; de costas, a nuca à mostra (emon).
  if (back) {
    c.body.put(3, oval(f, 0, 1.415, 0.06, 0.03), skin)
    c.body.put(3.1, trace(f, [[-0.065, 1.425], [0, 1.39], [0.065, 1.425]]), 'none', pen('#F8F6F0', 0.016 * f.k))
  } else {
    c.body.put(3, poly(f, side ? [[0.02, 1.43], [0.06, 1.42], [0.1, 1.24]] : [[-0.06, 1.43], [0.06, 1.43], [0.005, 1.2]]), skin)
    c.body.put(3.1, side ? trace(f, [[0.02, 1.43], [0.1, 1.22]]) : trace(f, [[-0.065, 1.43], [0.015, 1.2]]) + trace(f, [[0.065, 1.43], [-0.005, 1.25]]), 'none', pen('#F8F6F0', 0.02 * f.k))
  }
  if (fem) {
    // Obi largo com o cordão (obijime) e o lenço (obiage) por cima.
    const band = side ? 0.118 : 0.156
    c.body.put(4, poly(f, [[-band, 1.0], [band, 1.0], [band * 1.02, 1.21], [-band * 1.02, 1.21]]), obi)
    c.body.put(4.1, poly(f, [[-band, 1.2], [band, 1.2], [band, 1.235], [-band, 1.235]]), dimmed(motif, 1.05), { o: 0.85, on: [0, 2, 3] })
    c.body.put(4.2, trace(f, [[-band, 1.1], [band, 1.1]]), 'none', pen(dimmed(cloth, 0.9), 0.012 * f.k, 1, [0, 2, 3]))
    c.body.put(4.2, poly(f, [[r * band * 0.35, 1.0], [r * band, 1.0], [r * band, 1.21], [r * band * 0.4, 1.21]]), '#000000', { o: 0.14 })
    if (!back && !side) c.body.put(4.3, oval(f, 0, 1.1, 0.016), '#F2E2B0', { on: [0, 2, 3] })
    if (back) {
      c.body.put(4.4, outline(f, [[-0.115, 0.99], [-0.12, 1.28], [0.12, 1.28], [0.115, 0.99]]), dimmed(obi, 1.1), { on: [0, 2, 3] })
      c.body.put(4.5, poly(f, [[-0.085, 0.93], [0.085, 0.93], [0.09, 1.0], [-0.09, 1.0]]), dimmed(obi, 0.86), { on: [0, 2, 3] })
      c.body.put(4.5, trace(f, [[-0.11, 1.12], [0.11, 1.12]]), 'none', pen(dimmed(cloth, 0.9), 0.012 * f.k, 1, [0, 2, 3]))
      // Laço bunko do yukata: as duas asas e o nó.
      c.body.put(4.4, oval(f, -0.1, 1.2, 0.1, 0.065) + oval(f, 0.1, 1.2, 0.1, 0.065) + poly(f, [[-0.07, 1.14], [-0.02, 1.14], [-0.04, 0.96], [-0.1, 0.98]]), dimmed(obi, 1.08), { on: [1] })
      c.body.put(4.5, oval(f, 0, 1.2, 0.035, 0.05), dimmed(obi, 0.8), { on: [1] })
    }
    if (side) {
      c.body.put(4.4, outline(f, [[-0.1, 1.0], [-0.21, 1.03], [-0.215, 1.27], [-0.1, 1.25]]), dimmed(obi, 1.1), { on: [0, 2, 3] })
      c.body.put(4.4, outline(f, [[-0.1, 1.1], [-0.2, 1.08], [-0.24, 1.2], [-0.2, 1.3], [-0.1, 1.24]]) + poly(f, [[-0.12, 1.1], [-0.17, 1.1], [-0.19, 0.95], [-0.13, 0.96]]), dimmed(obi, 1.08), { on: [1] })
    }
    // Estola branca de inverno sobre os ombros.
    c.head.put(0.7, outline(f, side ? [[-0.125, 1.28], [-0.07, 1.44], [0.07, 1.44], [0.135, 1.28], [0, 1.2]] : [[-0.22, 1.28], [-0.14, 1.44], [0, 1.4], [0.14, 1.44], [0.22, 1.28], [0.1, 1.22], [0, back ? 1.2 : 1.16], [-0.1, 1.22]]), '#F4F0EA', { on: [3] })
    c.head.put(0.75, outline(f, side ? [[0, 1.24], [0.1, 1.3], [0.06, 1.4]] : [[r * 0.04, 1.2], [r * 0.2, 1.28], [r * 0.13, 1.42]]), '#C8C4C0', { o: 0.5, on: [3] })
  } else {
    // Obi estreito (kaku-obi) baixo, com o nó nas costas, e o haori aberto com o cordão branco.
    const band = side ? 0.118 : 0.152
    c.body.put(4, poly(f, [[-band, 0.93], [band, 0.93], [band, 0.995], [-band, 0.995]]), obi)
    if (back) c.body.put(4.1, poly(f, [[-0.05, 0.95], [0.03, 0.9], [0.06, 1.02], [-0.02, 1.05]]), dimmed(obi, 1.2))
    const cool: Season[] = [0, 2, 3]
    if (side) c.body.put(5, outline(f, [[-0.115, 0.56], [-0.13, 1.15], [-0.11, 1.35], [-0.02, 1.43], [0.03, 1.42], [0.05, 1.1], [0.04, 0.56]]), haori, { on: cool })
    else if (back) c.body.put(5, outline(f, [[-0.17, 0.56], [-0.165, 1.06], [-0.2, 1.28], [-0.18, 1.38], [-0.05, 1.43], [0.05, 1.43], [0.18, 1.38], [0.2, 1.28], [0.165, 1.06], [0.17, 0.56]]), haori, { on: cool })
    else {
      c.body.put(5, SIDES.map((d) => outline(f, [[d * 0.17, 0.56], [d * 0.165, 1.06], [d * 0.2, 1.28], [d * 0.18, 1.38], [d * 0.06, 1.43], [d * 0.05, 1.1], [d * 0.07, 0.56]])).join(''), haori, { on: cool })
      c.body.put(5.1, trace(f, [[-0.055, 1.16], [0, 1.12], [0.055, 1.16]]) + oval(f, 0, 1.11, 0.018), 'none', pen('#F4F0E8', 0.012 * f.k, 1, cool))
    }
    if (back) c.body.put(5.1, oval(f, 0, 1.3, 0.02), '#F4F0E8', { on: cool })
  }
  const sleeve = fem ? cloth : [haori, cloth[1], haori, haori]
  gestures(x, p, sleeve, sleeve, { shade: 'wagasa' }, fem ? 0.3 + noise(n + 15) * 0.16 : 0.24)
  head(x, fem ? 'bun' : 'short')
  if (fem) kanzashi(x)
  if (!fem && noise(n + 55) < 0.5) scarf(x, pick(SCARF, n + 57), [3])
  if (!fem) return
  // Kinchaku: a bolsinha de pano franzida pelo cordão, pendurada da mão.
  const [u, v] = BOTH.has(p.pose) ? (side ? ARMS_S : ARMS_F)[p.pose][2] : side ? [0.03, 0.87] : [-0.21, 0.87]
  const pouch = pick(['#C8302E', '#3A4668', '#E8C050', '#6A2E6A', '#F2C6CE', '#3E6A4A'], n + 17)
  c.arm.put(2, trace(f, [[u, v], [u, v - 0.1]]), 'none', pen('#E8D8B0', 0.008 * f.k))
  c.arm.put(2.1, outline(f, [[u - 0.03, v - 0.09], [u - 0.07, v - 0.17], [u - 0.055, v - 0.25], [u + 0.055, v - 0.25], [u + 0.07, v - 0.17], [u + 0.03, v - 0.09]]), pouch)
  c.arm.put(2.2, trace(f, [[u - 0.035, v - 0.115], [u + 0.035, v - 0.115]]), 'none', pen('#E8D8B0', 0.01 * f.k))
  c.arm.put(2.2, oval(f, u - 0.02, v - 0.19, 0.014) + oval(f, u + 0.025, v - 0.2, 0.012), '#FFFFFF', { o: 0.7 })
}

/*
 * Monge: o koromo preto de mangas muito largas sobre o quimono branco, a kesa (o manto de retalhos em tiras) caída do
 * ombro esquerdo, a cabeça raspada, o rosário (juzu) na mão e, na chuva e na neve, o chapéu trançado de peregrino
 * (ajirogasa).
 */
function monk(x: Ctx, p: Cast) {
  const { f, c, n, side, back } = x
  const [robe, kesa, r] = ['#1E1C22', pick(['#B8862E', '#6A3A7A', '#8A5A2E', '#C8A040'], n + 5), lee(f)]
  zori(x, '#F4F0E8', '#C8B080')
  const [w0, w1] = side ? [0.13, 0.14] : [0.17, 0.19]
  c.body.put(0, poly(f, [[-w0 * 0.9, 0.08], [w0 * 0.9, 0.08], [w0, 0.3], [-w0, 0.3]]), '#F4F0EA')
  c.body.put(1, side
    ? outline(f, [[-w0, 0.17], [-w1, 0.6], [-0.12, 1.12], [-0.1, 1.34], [-0.02, 1.425], [0.05, 1.42], [0.105, 1.3], [0.12, 1.1], [w1, 0.6], [w0, 0.17], [0, 0.16]])
    : outline(f, [[-w0, 0.17], [-w1, 0.62], [-0.155, 1.06], [-0.19, 1.28], [-0.175, 1.37], [-0.05, 1.425], [0.05, 1.425], [0.175, 1.37], [0.19, 1.28], [0.155, 1.06], [w1, 0.62], [w0, 0.17], [0, 0.16]]), robe)
  // Dobras do koromo e a gola branca do quimono de baixo.
  c.body.put(2, span(-0.7, 0.7, 5).map((t) => trace(f, [[w0 * t * 0.8, 0.95], [w1 * t, 0.22]])).join(''), 'none', pen('#4A4852', 0.008 * f.k, 0.7))
  if (!back) c.body.put(3, side ? trace(f, [[0.02, 1.43], [0.1, 1.22]]) : trace(f, [[-0.065, 1.43], [0.015, 1.2]]) + trace(f, [[0.065, 1.43], [-0.005, 1.25]]), 'none', pen('#F8F6F0', 0.022 * f.k))
  // Kesa: do ombro esquerdo, atravessada no peito até debaixo do braço direito, com as tiras costuradas.
  const drape: Pt[] = side ? [[-0.11, 1.34], [-0.02, 1.43], [0.06, 1.4], [0.125, 1.1], [0.135, 0.62], [-0.135, 0.62], [-0.125, 1.0]] : [[r * 0.19, 1.36], [r * 0.05, 1.43], [-r * 0.165, 1.0], [-r * 0.18, 0.6], [r * 0.18, 0.6], [r * 0.165, 1.02]]
  c.body.put(4, poly(f, drape), kesa)
  c.body.put(4.1, span(-0.6, 0.6, 3).map((t) => trace(f, [[w0 * t, 0.62], [w0 * t + (side ? 0 : r * 0.04), side ? 1.3 : 1.1 + r * t * 0.25]])).join('') + trace(f, [[-w0, 0.86], [w0, 0.86]]), 'none', pen(shade(kesa, 0.66), 0.008 * f.k, 0.85))
  c.body.put(4.2, trace(f, [[-w0 * 1.03, 0.61], [w0 * 1.03, 0.61]]), 'none', pen(shade(kesa, 1.25), 0.012 * f.k, 0.8))
  relief(x, 5, 0.3)
  gestures(x, p, robe, robe, { shade: 'wagasa' }, 0.44, 1.12)
  head(x, 'bald')
  // Juzu: as contas de madeira em volta da mão e a borla.
  const [u, v] = (side ? ARMS_S : ARMS_F)[p.pose][2]
  if (!back) c.arm.put(3, Array.from({ length: 9 }, (_, i) => oval(f, u + Math.cos(i * 0.7) * 0.045, v - 0.02 + Math.sin(i * 0.7) * 0.055, 0.011)).join(''), '#6A3A2A')
  if (!back) c.arm.put(3, trace(f, [[u, v - 0.07], [u, v - 0.15]]), 'none', pen('#8A2E3A', 0.014 * f.k))
  if (!p.hat) return
  // Ajirogasa: o cone baixo de bambu trançado, com a neve em cima no inverno.
  const h0 = side ? 0.012 : 0
  const wet: Season[] = [1, 3]
  c.head.put(9, oval(f, h0, 1.6, 0.31, 0.05), '#A88A52', { on: wet })
  c.head.put(9.1, poly(f, [[h0 - 0.31, 1.605], [h0 - 0.04, 1.775], [h0 + 0.04, 1.775], [h0 + 0.31, 1.605]]), '#C8A86A', { on: wet })
  c.head.put(9.2, poly(f, [[h0 + r * 0.31, 1.605], [h0 + r * 0.04, 1.775], [h0, 1.775], [h0 + r * 0.08, 1.6]]), '#000000', { o: 0.16, on: wet })
  c.head.put(9.3, span(-0.26, 0.26, 8).map((t) => trace(f, [[h0 + t, 1.61], [h0 + t * 0.14, 1.77]])).join('') + trace(f, [[h0 - 0.2, 1.67], [h0 + 0.2, 1.67]]) + trace(f, [[h0 - 0.1, 1.73], [h0 + 0.1, 1.73]]), 'none', pen('#8A6A3A', 0.006 * f.k, 0.7, wet))
  c.head.put(9.4, outline(f, [[h0 - 0.2, 1.67], [h0 - 0.05, 1.79], [h0 + 0.05, 1.79], [h0 + 0.2, 1.67], [h0 + 0.08, 1.7], [h0 - 0.06, 1.68]]), SNOW, { on: [3] })
}

// Altura (m) de cada tipo e quanto varia, o balanço das pernas ao andar (graus) e o tempo de cada passo (s).
const TALL: Record<Kind, [number, number]> = { casual: [1.55, 0.22], elder: [1.48, 0.12], hiker: [1.76, 0.14], child: [1.02, 0.2], gakuran: [1.56, 0.14], sailor: [1.5, 0.1], kimono: [1.54, 0.1], monk: [1.66, 0.06] }
const STRIDE: Partial<Record<Kind, [number, number]>> = { kimono: [9, 0.4], monk: [9, 0.62], elder: [12, 0.62], child: [30, 0.24] }
const PAINT: Partial<Record<Kind, (x: Ctx, p: Cast) => void>> = { kimono, monk }

/*
 * Monta uma pessoa: a figura pintada nas peças, depois os grupos. Parada: o corpo inteiro num balanço leve em volta dos
 * pés, com a cabeça virando de vez em quando; quem reza dobra o tronco na cintura. Andando: o grupo que leva a figura
 * de uma ponta à outra (com a sombra), o que a espelha na volta, o sobe-e-desce do passo, e cada perna girando no
 * quadril, uma contra a outra. Devolve também a sombra de quem está parado, para irem todas num path só.
 */
function build(p: Cast) {
  const [base, n, walking] = [P(p.w, p.n, p.h ?? 0), p.seed, p.go != null]
  const to: Pt = p.go ? [p.go[0] * AXIS_W[0] + p.go[1] * AXIS_N[0], p.go[0] * AXIS_W[1] + p.go[1] * AXIS_N[1]] : [0, 0]
  const view: View = walking ? (to[0] > 0 ? 'R' : 'L') : p.view
  const side = view === 'L' || view === 'R'
  const k = (M * (p.tall ?? TALL[p.kind][0] + noise(n + 1) * TALL[p.kind][1])) / 1.65
  const tilt = !side ? 0 : p.pose === 'lean' ? 0.12 : p.kind === 'elder' ? 0.08 : p.pose === 'pray' ? 0.05 : 0
  const f = fig(base, k, view === 'L' ? -1 : view === 'R' ? 1 : noise(n + 3) < 0.5 ? -1 : 1, tilt)
  const dim = p.dim ?? 1
  const [amp, pace] = STRIDE[p.kind] ?? [22, 0.5]
  const x: Ctx = {
    f, c: parts(dim), n, side, back: view === 'B', walking, dim, moves: [], pace: p.pace ?? pace,
    skin: pick(p.kind === 'hiker' ? ['#F4D8C4', '#F0C8A8', '#C89468', '#8A5A3A', '#F6DCCC'] : SKIN, n + 4),
    hair: p.kind === 'elder' ? pick(GRAY, n + 6) : p.kind === 'hiker' ? pick(FAIR, n + 6) : pick(HAIR, n + 6),
  }
  const paint = PAINT[p.kind] ?? western
  paint(x, p)
  const shadow = dot([base[0] + 0.3 * k, base[1] - 0.05 * k], 0.46 * k, 0.15 * k)
  const { c } = x
  const fxOf = ({ fx, at, style, ink }: Move): Fx => ({ fx, at, style, pieces: ink.take() })
  const step = (i: number) => vars({ '--swing': `${amp}deg`, '--pace': secs(x.pace), '--delay': secs(i ? -x.pace : 0) })
  const legPieces: Piece[] = walking ? c.legs.map((leg, i): Fx => ({ fx: 'step', at: f.at(0, 0.9), style: step(i), pieces: leg.take() })) : c.legs.flatMap((leg) => leg.take())
  // A cabeça vira de vez em quando (um passo curto para o lado); no inverno, o bafo sai da boca de alguns.
  const headPieces: Piece[] = !walking && noise(n + 79) < 0.45
    ? [{ fx: 'look', at: f.at(0, 1.45), style: vars({ '--dx': `${num((noise(n + 80) < 0.5 ? -1 : 1) * 0.045 * k)}px`, '--dur': secs(7 + noise(n + 81) * 9), '--delay': secs(-noise(n + 82) * 14) }), pieces: c.head.take() }]
    : c.head.take()
  const [bx, by] = f.at(side ? 0.2 : 0.06, 1.5)
  const breath: Piece[] = view !== 'B' && noise(n + 89) < 0.4
    ? [{ fx: '', at: [bx, by], on: [3], pieces: [{ d: dot([bx, by], 0.09 * k, 0.06 * k), fill: '#FFFFFF', cls: 'breath', style: vars({ '--dx': `${num(f.flip * (side ? 2.5 : 0.6))}px`, '--delay': secs(-noise(n + 90) * 4) }) }] }]
    : []
  const upper: Piece[] = [
    ...c.back.take(), ...c.far.take(), ...x.moves.filter((m) => m.under).map(fxOf), ...c.body.take(), ...c.arm.take(), ...headPieces,
    ...x.moves.filter((m) => !m.under).map(fxOf), ...c.top.take(), ...breath,
  ]
  const hip = f.at(0, 0.9)
  const body: Piece[] = walking
    ? [...legPieces, { fx: 'bob', at: hip, style: vars({ '--pace': secs(x.pace) }), pieces: upper }]
    : p.pose === 'pray'
      ? [...legPieces, { fx: 'bow', at: hip, style: vars({ '--swing': `${f.flip * 26}deg`, '--dur': secs(8 + noise(n + 77) * 5), '--delay': secs(-noise(n + 78) * 12) }), pieces: upper }]
      : [...legPieces, ...upper]
  const when = p.on ?? (noise(n + 71) < 0.32 ? [0, 1, 2] : noise(n + 73) < 0.1 ? [0, 2, 3] : noise(n + 75) < 0.1 ? [1, 2, 3] : undefined)
  if (!walking) {
    const idle = p.idle ?? (p.pose !== 'pray' && noise(n + 76) < 0.6 ? 'sway' : '')
    const sway = vars({ '--swing': `${num(0.7 + noise(n + 74) * 1.3)}deg`, '--dur': secs(2.6 + noise(n + 72) * 3.4), '--delay': secs(-noise(n + 70) * 6) })
    return { shadow: dim < 1 ? '' : shadow, when, fig: { fx: idle, at: base, style: sway, pieces: body, on: when } as Fx }
  }
  const run = vars({ '--to': `${num(to[0])}px ${num(to[1])}px`, '--dur': secs(p.dur ?? 30), '--delay': secs(p.delay ?? -noise(n + 68) * (p.dur ?? 30)) })
  const cast: Piece[] = dim < 1 ? [] : [{ d: shadow, fill: PALETTE.shadow, o: 0.4 }]
  return { shadow: '', when, fig: { fx: p.oneWay ? 'pass' : 'walk', at: base, style: run, on: when, pieces: [...cast, ...(p.oneWay ? body : [{ fx: 'turn', at: base, style: run, pieces: body }])] } as Fx }
}

/*
 * Quem está parado sem gesto próprio ganha um na estação: no verão o uchiwa, a sombrinha ou o sorvete; no inverno, o
 * guarda-chuva aberto. A semente sai do lugar, para cada um ser sempre o mesmo.
 */
const PLAIN = new Set<Kind>(['casual', 'elder', 'hiker', 'kimono'])
const who = (w: number, n: number, kind: Kind, view: View, pose: Pose = 'rest', more: Partial<Cast> = {}): Cast => {
  const seed = Math.round(w * 97 + n * 331 + (more.h ?? 0) * 13)
  const free = (pose === 'rest' || pose === 'clasp') && more.go == null && PLAIN.has(kind)
  const [hot, cold] = [noise(seed + 201), noise(seed + 203)]
  return { w, n, kind, view, pose, seed, summer: !free ? undefined : hot < 0.24 ? 'fan' : hot < 0.36 ? 'shade' : hot < 0.5 ? 'treat' : undefined, winter: free && cold < 0.34 ? 'shade' : undefined, ...more }
}
const WARM: Season[] = [0, 1, 2]
const PEAK: Season[] = [2]
const NOT_WINTER = { on: WARM }

// Guarda-corpo sul (n perto de 0,8): uns poucos debruçados, olhando o vale e a cidade a oeste.
const RAIL_SOUTH: Cast[] = [
  who(11.3, 0.8, 'casual', 'L', 'point', { fem: false, on: ALL }),
  who(12.0, 0.9, 'casual', 'L', 'lean', { fem: true, winter: 'shade', on: ALL }),
  who(14.8, 0.85, 'kimono', 'L', 'lean', { summer: 'fan', on: ALL }),
  who(15.5, 0.8, 'kimono', 'L', 'phone', { on: ALL }),
  who(18.2, 0.85, 'child', 'L', 'point', NOT_WINTER),
  who(18.8, 0.8, 'casual', 'L', 'lean', { fem: true, on: ALL }),
  who(24.4, 0.85, 'elder', 'L', 'lean', { on: ALL }),
]
// Guarda-corpo leste (w perto de 9,9), de frente para o Okunoin: uma acena, outro fotografa; e o canto oeste.
const RAIL_SIDES: Cast[] = [
  who(9.85, 3.3, 'casual', 'F', 'wave', { fem: true, on: ALL }),
  who(10.0, 5.6, 'casual', 'R', 'camera', { fem: false, on: ALL }),
  who(26.2, 3.2, 'hiker', 'L', 'lean', { on: PEAK }),
]
// Quem atravessa o palco (sempre ao longo de w): o fluxo do oeste para o leste, o monge devagar, a criança correndo.
const STROLL: Cast[] = [
  who(25.8, 2.3, 'hiker', 'R', 'rest', { go: [-15.6, 0], dur: 27, delay: -11, oneWay: true, on: ALL }),
  who(12, 4.2, 'monk', 'L', 'clasp', { go: [12, 0], dur: 76, delay: -9, hat: true, on: ALL }),
  who(10.8, 4.7, 'child', 'L', 'rest', { go: [7.4, 0], dur: 9, delay: -2, on: WARM }),
  who(25.6, 5.9, 'kimono', 'R', 'clasp', { go: [-15, 0], dur: 48, delay: -22, oneWay: true, on: ALL, winter: 'shade' }),
  who(25.2, 6.25, 'kimono', 'R', 'clasp', { go: [-15, 0], dur: 48, delay: -22, oneWay: true, on: ALL }),
]
// Parados no meio do palco: mochileiros com o mapa, amigas de quimono na selfie, dois alunos de excursão (shūgaku-ryokō).
const LOOSE: Cast[] = [
  who(16.6, 2.9, 'hiker', 'F', 'map', { on: ALL }),
  who(17.3, 2.8, 'hiker', 'L', 'point', { on: ALL }),
  who(10.9, 7.4, 'kimono', 'F', 'peace', { on: ALL }),
  who(11.5, 7.6, 'kimono', 'F', 'selfie', { on: ALL }),
  who(21.6, 7.3, 'sailor', 'F', 'peace', { on: ALL }),
  who(22.3, 7.4, 'gakuran', 'F', 'rest', { on: WARM }),
]
/*
 * Raidō, o corredor de fora do salão, à sombra do beiral (tudo mais escuro, sem sombra no piso): os fiéis de mãos
 * postas diante da caixa de oferendas se curvam, um joga a moeda, outro puxa a corda do waniguchi.
 */
const SHADE = 0.66
const RAIDO: Cast[] = ([
  who(16.9, 11.4, 'casual', 'R', 'pray', { on: ALL }),
  who(17.7, 11.3, 'kimono', 'R', 'pray', { on: ALL }),
  who(19.5, 11.5, 'casual', 'R', 'rope', { fem: false, on: ALL, idle: '' }),
  who(18.1, 10.6, 'elder', 'R', 'toss', { fem: true, on: ALL }),
] as Cast[]).map((p) => ({ ...p, dim: SHADE, winter: undefined, summer: p.summer === 'shade' ? undefined : p.summer }))
// Terraço a leste do salão (h = -1): o caminho do Okunoin, ao longo de n; um para e fotografa o palco.
const TERRACE: Cast[] = ([
  who(-2.0, 2, 'casual', 'R', 'rest', { go: [0, 24], dur: 52, delay: -5, on: ALL }),
  who(-3.3, 25, 'kimono', 'L', 'clasp', { go: [0, -23], dur: 66, delay: -20, on: ALL }),
  who(-3.7, 25.4, 'kimono', 'L', 'clasp', { fem: false, go: [0, -23], dur: 66, delay: -20, on: ALL }),
  who(-5.8, 12, 'casual', 'L', 'camera', { fem: false, on: ALL }),
] as Cast[]).map((p) => ({ ...p, h: -1 }))

/*
 * Fumaça do incensário (jōkōro) diante do salão: fiapos que sobem, abrem e somem, cada um com seu tempo. Os fiéis
 * puxam a fumaça com a mão para a cabeça; no inverno ela aparece mais contra o ar frio.
 */
const CENSER = P(18, 9.5, 1.25)
const SMOKE: Ink[] = Array.from({ length: 11 }, (_, i) => {
  const [x, bend, rise] = [CENSER[0] + (noise(i * 7 + 1) - 0.5) * 6, (noise(i * 7 + 2) - 0.5) * 7, 10 + noise(i * 7 + 3) * 10]
  return {
    d: `M${num(x)} ${num(CENSER[1])}q${num(bend)} ${num(-rise * 0.25)} ${num(bend * 0.3)} ${num(-rise * 0.5)}t${num(-bend * 0.7)} ${num(-rise * 0.5)}`,
    fill: 'none', stroke: ['#F2EEEA', '#F6F6F2', '#F4EADC', '#FFFFFF'], w: Math.round((0.4 + noise(i * 7 + 4) * 0.6) * 10) / 10, cls: 'smoke',
    style: vars({ '--dur': secs(4.5 + noise(i * 7 + 5) * 4), '--delay': secs(-noise(i * 7 + 6) * 9), '--dx': `${num((noise(i * 7 + 8) - 0.3) * 12)}px` }),
  }
})

// De trás para a frente: o palco e o raidō pelo n (e pelo w no empate), com a fumaça no lugar dela; depois o terraço, pelo w.
const STAGE_CAST = [...RAIL_SOUTH, ...RAIL_SIDES, ...STROLL, ...LOOSE, ...RAIDO].sort((p, q) => q.n - p.n || q.w - p.w)
const BUILT = [...STAGE_CAST.filter((p) => p.n >= 9.5), null, ...STAGE_CAST.filter((p) => p.n < 9.5), ...[...TERRACE].sort((p, q) => q.w - p.w)].map((p) => p && build(p))
// Sombras de quem está parado: um path por conjunto de estações em que a pessoa aparece.
const SHADOWS = [...BUILT.reduce((map, b) => (b?.shadow ? map.set(String(b.when ?? ALL), { d: (map.get(String(b.when ?? ALL))?.d ?? '') + b.shadow, when: b.when ?? ALL }) : map), new Map<string, { d: string; when: Season[] }>()).values()]
const CROWD: Piece[] = BUILT.flatMap((b): Piece[] => (b ? [b.fig] : SMOKE))
const SHADOW_O = [0.42, 0.52, 0.44, 0.2]

const Paint = ({ ink: { d, fill, o = 1, stroke, w, on: when, cls, style }, s }: { ink: Ink; s: Season }) => (
  <path className={cls && `kz-people-${cls}`} style={style} d={d} fill={typeof fill === 'string' ? fill : fill[s]} stroke={stroke == null || typeof stroke === 'string' ? stroke : stroke[s]} strokeWidth={w} opacity={cls ? undefined : o * (when ? on(s, ...when) : 1)} />
)

function Pieces({ list, s }: { list: Piece[]; s: Season }) {
  return (
    <>
      {list.map((p, i) =>
        'fx' in p ? (
          <g key={i} transform={`translate(${pt(p.at)})`} opacity={p.on && on(s, ...p.on)}>
            <g className={p.fx ? `kz-people-${p.fx}` : undefined} style={p.style}>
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

export function StagePeople({ s }: { s: Season }) {
  return (
    <g className="kz-people" strokeLinecap="round" strokeLinejoin="round">
      {SHADOWS.map(({ d, when }) => <path key={String(when)} d={d} fill={PALETTE.shadow[s]} opacity={SHADOW_O[s] * on(s, ...when)} />)}
      <Pieces list={CROWD} s={s} />
    </g>
  )
}
