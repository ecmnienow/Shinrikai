import type { CSSProperties } from 'react'
import { blob, capsule, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { M, OTOWA_FLOOR, P, PALETTE, SNOW, SNOW_SHADE, STAIRS, on, type Season } from './layout'

/**
 * Clareira da Otowa-no-taki, a cascata que dá nome ao templo ("água pura"), ao pé do palco. A água da nascente do monte
 * Otowa chega por trás de um muro de pedra e sai por três calhas de pedra (kakei) que avançam por cima do alpendre: três
 * fios caem no tanque, e quem bebe de um deles pede vida longa, sorte no amor ou sucesso nos estudos (só um: beber dos
 * três é ganância). Os visitantes ficam debaixo do alpendre, atrás da água, e estendem a concha de cabo comprido
 * (hishaku) até o fio; as conchas voltam para a prateleira com esterilizador ultravioleta. Em cima do muro, o pequeno
 * santuário de Fudō Myōō, com velas e oferendas. À direita, a escada de pedra que desce do terraço a leste do salão,
 * rente ao palco, com o muro de arrimo; na frente dela a fila entre cordas e a casa de chá Taki-no-ya, com os bancos de
 * feltro vermelho e o guarda-sol nodate-gasa. A clareira tem dois terraços: o da cascata (h = OTOWA_FLOOR) e, um lance
 * abaixo, o caminho que vem do vale Kinunkei.
 *
 * Otowa é a parte parada (pedra, telhados, plantas e o que cada estação deixa: pétalas, musgo vivo, folhas de bordo,
 * neve com a trilha pisada). OtowaLife vai num svg por cima e não é congelada na troca de estação: a água, as bandeiras
 * nobori, o vapor do chá e as pessoas, de trás para a frente; ela repete as peças paradas que passam na frente de gente
 * (corrimão da escada, pilares do alpendre, cordas da fila).
 */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const line = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
const poly = (ps: Pt[]) => `${line(ps)}Z`
const dot = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0`
// Traço de comprimento zero: com a ponta redonda vira um ponto, e centenas cabem num path só.
const fleck = ([x, y]: Pt) => `M${num(x)} ${num(y)}h.01`
const span = (a0: number, a1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a0, a1, i / n))
const pick = <T,>(list: T[], n: number) => list[Math.floor(noise(n) * list.length)]
const tone = (base: string[], k: number) => base.map((c) => shade(c, k))
const SEASON_LIST: Season[] = [0, 1, 2, 3]

// Ponto (w, n) a h metros acima do piso do terraço da cascata; o terraço de baixo fica DROP metros abaixo.
type V3 = [number, number, number]
const F = (w: number, n: number, h = 0) => P(w, n, OTOWA_FLOOR + h)
const DROP = 1.8
const face = (ps: V3[]) => poly(ps.map(([w, n, h]) => F(w, n, h)))
const edge = (ps: V3[]) => line(ps.map(([w, n, h]) => F(w, n, h)))

/*
 * O que se pinta. Ink é um path cuja cor pode ser uma por estação; Fx é um grupo animado em volta do pivô at. sheet()
 * junta num path só o que tem a mesma camada z e o mesmo estilo e devolve tudo na ordem das camadas. Cor começada por @
 * é um gradiente das defs.
 */
type Tone = string | string[]
type Ink = { d: string; fill: Tone; o?: number; stroke?: Tone; w?: number; on?: Season[] }
type Fx = { fx: string; at: Pt; pieces: Piece[]; style?: CSSProperties }
type Piece = Ink | Fx
const sheet = () => {
  const inks = new Map<string, Ink & { z: number }>()
  return {
    put(z: number, d: string, fill: Tone, more: Partial<Ink> = {}) {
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
const pen = (color: Tone, w: number, o = 1, when?: Season[]): Partial<Ink> => ({ stroke: color, w, o, on: when })

// Pedra aparelhada (tampo, face sul, face leste: o sol vem do sul), pedra bruta dos muros, juntas, musgo, madeira, telha.
const CUT: Tone[] = [tone(PALETTE.stone, 1.16), PALETTE.stone, tone(PALETTE.stone, 0.8)]
const RUBBLE: Tone[] = [tone(PALETTE.stone, 1.04), tone(PALETTE.stone, 0.88), tone(PALETTE.stoneDark, 1.3)]
const JOINT = tone(PALETTE.stoneDark, 0.55)
const WET = tone(PALETTE.stoneDark, 0.8)
const MOSS = PALETTE.moss
const MOSS_DARK = tone(PALETTE.moss, 0.6)
const MOSS_LIVE = ['#A8CC5C', '#92D64A', '#A0A850', '#86A06C']
const WOOD: Tone[] = [PALETTE.woodLight, PALETTE.wood, tone(PALETTE.wood, 0.76)]
const WOOD_DARK = PALETTE.woodDark
const TILE = ['#4A4E58', '#40464E', '#4C463E', '#50545C']
const TILE_LIGHT = ['#7A808C', '#6E7680', '#7E766A', '#868C96']
const PLASTER = PALETTE.plaster
const RED = PALETTE.vermilion
const FELT = ['#D2302E', '#D8342C', '#CC2E26', '#C83A3A']
const NOREN = ['#2E3E6E', '#28407A', '#2E3A62', '#34406A']
const STRAW = '#D8C48A'
const METAL = ['#D8DCE0', '#B4BAC2', '#8A929C']
const BRONZE = ['#6E7A62', '#627258', '#6E6E54', '#727C74']
const GLOW = '#FFD98A'
const ICE = '#DCE8F0'
const PETAL = '#F6CFDA'
const FALLEN = ['#C0301A', '#E0641E', '#E8A830']
const SHADOW = PALETTE.shadow

// Bloco reto: as três faces que se veem daqui (leste, sul e o tampo), nos tons [tampo, sul, leste].
const box = (c: Sheet, z: number, [w0, w1]: number[], [n0, n1]: number[], [h0, h1]: number[], [top, south, east]: Tone[]) => {
  c.put(z, face([[w0, n0, h0], [w0, n1, h0], [w0, n1, h1], [w0, n0, h1]]), east)
  c.put(z, face([[w0, n0, h0], [w1, n0, h0], [w1, n0, h1], [w0, n0, h1]]), south)
  c.put(z, face([[w0, n0, h1], [w1, n0, h1], [w1, n1, h1], [w0, n1, h1]]), top)
}

/*
 * Muro de pedra bruta (ishigaki) num plano: at(u, v) leva metros ao longo e para cima até a tela, entre u0 e u1 e entre
 * as alturas lo(u) e hi(u). Fiadas de altura irregular, pedras de largura sorteada e cantos tortos sobre o fundo escuro
 * das juntas; cada pedra ganha luz em cima e sombra embaixo, algumas levam musgo (vivo no verão) e, no inverno, neve
 * pousada no ressalto. aspect alarga as pedras nos planos que fogem (os de w constante, onde 1 m vale menos px).
 */
function masonry(c: Sheet, z: number, at: (u: number, v: number) => Pt, [u0, u1]: number[], lo: (u: number) => number, hi: (u: number) => number, seed: number, course = 0.4, aspect = 1) {
  const us = span(u0, u1, 18)
  c.put(z, poly([...us.map((u) => at(u, lo(u))), ...us.map((u) => at(u, hi(u))).reverse()]), JOINT)
  const top = Math.max(...us.map(hi))
  const [lights, darks, moss, snow]: string[][] = [[], [], [], []]
  for (let row = 0, v = Math.min(...us.map(lo)); v < top; row++) {
    const tall = course * (0.8 + noise(seed + row * 7) * 0.5)
    for (let k = 0, u = u0 - noise(seed + row * 3) * course * aspect; u < u1; k++) {
      const i = seed + row * 131 + k * 17
      const wide = course * aspect * (1 + noise(i) * 1.4)
      const [a, b] = [Math.max(u0, u) + 0.03 * aspect, Math.min(u1, u + wide) - 0.03 * aspect]
      const fit = (x: number, y: number) => Math.min(hi(x) - 0.02, Math.max(lo(x), y))
      const [a0, b0, a1, b1] = [fit(a, v + 0.03), fit(b, v + 0.03), fit(a, v + tall - 0.03), fit(b, v + tall - 0.03)]
      u += wide
      if (b - a < 0.05 || a1 - a0 + b1 - b0 < 0.12) continue
      const j = (q: number) => (noise(i + q) - 0.5) * 0.05
      c.put(z + 0.01, poly([at(a + j(1), a0 + j(2)), at(b + j(3), b0 + j(4)), at(b + j(5), b1 + j(6)), at(a + j(7), a1 + j(8))]), RUBBLE[Math.floor(noise(i + 9) * 3)])
      lights.push(line([at(a, a1), at(b, b1)]))
      darks.push(line([at(a, a0), at(b, b0)]))
      if (noise(i + 10) < 0.3) moss.push(blob(at((a + b) / 2, (a1 + b1) / 2), (b - a) * 4 + 1, 0.9 + noise(i + 11), i, 0.6))
      if (noise(i + 12) < 0.4) snow.push(line([at(a, a1), at(lerp(a, b, 0.4 + noise(i + 13) * 0.6), (a1 + b1) / 2)]))
    }
    v += tall
  }
  c.put(z + 0.02, darks.join(''), 'none', pen(JOINT, 0.5, 0.6))
  c.put(z + 0.03, lights.join(''), 'none', pen(PALETTE.light, 0.4, 0.45))
  c.put(z + 0.04, moss.join(''), MOSS_DARK, { o: 0.75 })
  c.put(z + 0.05, moss.filter((_, k) => k % 2 === 0).join(''), MOSS_LIVE, { o: 0.8, on: [1] })
  c.put(z + 0.06, snow.join(''), 'none', pen(SNOW, 1.1, 0.95, [3]))
}

/*
 * Piso de lajes na altura h, dentro do contorno shape (em w, n): fiadas ao longo de w, lajes de comprimento sorteado em
 * três tons, as juntas e o musgo que cresce nelas. Daqui o piso é visto quase de lado, e cada fiada tem pouco mais de
 * 1 px de altura.
 */
function paving(c: Sheet, z: number, h: number, shape: Pt[], seed: number, row: number, tones: Tone[]) {
  c.put(z, poly(shape.map(([w, n]) => F(w, n, h))), tones[1])
  const ns = shape.map((p) => p[1])
  const [joints, moss]: string[][] = [[], []]
  for (let k = 0, n = Math.max(...ns); n > Math.min(...ns) + row / 2; k++, n -= row) {
    const m = n - row / 2
    const cuts = shape.map((p, i) => [p, shape[(i + 1) % shape.length]]).filter(([p, q]) => (p[1] - m) * (q[1] - m) < 0)
      .map(([p, q]) => lerp(p[0], q[0], (m - p[1]) / (q[1] - p[1]))).sort((a, b) => a - b)
    for (let j = 0; j + 1 < cuts.length; j += 2) {
      joints.push(line([F(cuts[j], n, h), F(cuts[j + 1], n, h)]))
      for (let i = 0, w = cuts[j]; w < cuts[j + 1]; i++) {
        const id = seed + k * 97 + j * 31 + i
        const len = Math.min(cuts[j + 1] - w, row * (1.2 + noise(id) * 1.8))
        const t = noise(id + 0.5)
        if (t < 0.3 || t > 0.72) c.put(z + 0.01, poly([F(w, n, h), F(w + len, n, h), F(w + len, n - row, h), F(w, n - row, h)]), tones[t < 0.3 ? 0 : 2])
        joints.push(line([F(w, n, h), F(w, n - row, h)]))
        if (noise(id + 0.7) < 0.22) moss.push(line([F(w, n - row, h), F(w + len * noise(id + 0.8), n - row, h)]))
        w += len
      }
    }
  }
  c.put(z + 0.02, joints.join(''), 'none', pen(JOINT, 0.35, 0.5))
  c.put(z + 0.03, moss.join(''), 'none', pen(MOSS, 0.7, 0.7))
  c.put(z + 0.04, moss.filter((_, k) => k % 2 === 0).join(''), 'none', pen(MOSS_LIVE, 0.9, 0.9, [1]))
}

/*
 * Moitas, em três tons (sombra, corpo, luz) por estação: satsuki (azaleia, rosa na primavera), dōdan-tsutsuji (vermelho
 * vivo no outono) e aoki (sempre-verde, de bagas vermelhas no inverno). No inverno, uma capa de neve.
 */
const BUSH: Record<string, string[][]> = {
  satsuki: [['#3E6A3A', '#2A5428', '#4A5A30', '#3A4A38'], ['#5E9248', '#3E7434', '#70783A', '#506048'], ['#8CBC5C', '#62983E', '#A09448', '#74846A']],
  dodan: [['#44703A', '#2E5A2C', '#8E2418', '#4A3E38'], ['#6A9A4C', '#44783A', '#C83A1E', '#5E5048'], ['#9CC864', '#6AA046', '#EE6A2A', '#7A6A60']],
  aoki: [['#2E5234', '#244A2C', '#2E4A2E', '#2C4434'], ['#44744A', '#34683C', '#44663E', '#3E5C46'], ['#6A9A62', '#52904E', '#6A8A52', '#5E7E64']],
}
function bush(c: Sheet, z: number, [x, y]: Pt, r: number, seed: number, kind = 'satsuki') {
  const [dark, mid, light] = BUSH[kind]
  c.put(z, blob([x, y - r * 0.55], r, r * 0.7, seed, 0.35), dark)
  c.put(z + 0.01, span(0, 1, 4).map((t, i) => blob([x + (t - 0.5) * r * 1.3, y - r * (0.6 + noise(seed + i) * 0.35)], r * 0.5, r * 0.36, seed + i * 3, 0.5)).join(''), mid)
  const dabs = Array.from({ length: 7 }, (_, i): Pt => [x + (noise(seed + i * 5) - 0.6) * r * 1.4, y - r * (0.7 + noise(seed + i * 7) * 0.45)])
  c.put(z + 0.02, dabs.map((p, i) => blob(p, r * 0.24, r * 0.15, seed + i, 0.6)).join(''), light)
  if (kind === 'satsuki') c.put(z + 0.03, dabs.map(fleck).join('') + dabs.map(([px, py]) => fleck([px + r * 0.3, py + r * 0.25])).join(''), 'none', pen('#F0709E', 1.2, 0.95, [0]))
  if (kind === 'aoki') c.put(z + 0.03, dabs.slice(0, 4).map(fleck).join(''), 'none', pen('#D8342C', 0.8, 0.9, [3]))
  c.put(z + 0.04, blob([x - r * 0.1, y - r * 1.05], r * 0.8, r * 0.3, seed + 40, 0.4), SNOW, { on: [3] })
  c.put(z + 0.05, blob([x + r * 0.2, y - r * 0.85], r * 0.5, r * 0.16, seed + 41, 0.4), SNOW_SHADE, { on: [3], o: 0.7 })
}
// Samambaia (shida): leque de frondes curvas saindo do pé; seca e dourada no outono, murcha no inverno.
const FERN = ['#86BA50', '#4E8A3A', '#B49A48', '#7C7050']
const fern = (c: Sheet, z: number, [x, y]: Pt, r: number, seed: number) =>
  c.put(z, Array.from({ length: 7 }, (_, i) => {
    const a = (-160 + i * 23 + noise(seed + i) * 12) * (Math.PI / 180)
    const [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r * 0.8]
    return `M${num(x)} ${num(y)}q${num(dx * 0.5)} ${num(dy * 1.1)} ${num(dx)} ${num(dy * 0.7)}`
  }).join(''), 'none', pen(FERN, 0.8, 0.95))

// Figuras de frente (lanternas, placas, gente): u para a direita e v para cima, em metros, a partir de base, a k px/m.
type Fig = { at: (u: number, v: number) => Pt; k: number }
const fig = ([x, y]: Pt, k: number): Fig => ({ k, at: (u, v) => [x + u * k, y - v * k] })
const shapeOf = (f: Fig, ps: Pt[]) => poly(ps.map(([u, v]) => f.at(u, v)))
const trace = (f: Fig, ps: Pt[]) => line(ps.map(([u, v]) => f.at(u, v)))
const oval = (f: Fig, u: number, v: number, rx: number, ry = rx) => dot(f.at(u, v), rx * f.k, ry * f.k)
const bone = (f: Fig, p: Pt, q: Pt, r1: number, r2 = r1) => capsule(f.at(p[0], p[1]), f.at(q[0], q[1]), r1 * f.k, r2 * f.k)
// Letras sugeridas: em cada casa, três traços curtos (dois deitados e um em pé) que de longe se leem como kanji.
const glyphs = (at: (u: number, v: number) => Pt, count: number, cell: number, seed: number) =>
  Array.from({ length: count }, (_, k) => {
    const v = -k * cell
    const j = (q: number) => (noise(seed + k * 9 + q) - 0.5) * cell * 0.4
    return line([at(-cell * 0.3, v + cell * 0.22 + j(1) * 0.4), at(cell * 0.3, v + cell * 0.2 + j(2) * 0.4)]) + line([at(j(3), v + cell * 0.36), at(j(4), v - cell * 0.36)]) +
      line([at(-cell * 0.28, v - cell * 0.18 + j(5) * 0.4), at(cell * 0.28, v - cell * 0.24)])
  }).join('')

/*
 * Lanterna de pedra (ishidōrō) do tipo Kasuga, de baixo para cima: kiso (base), sao (fuste, com o anel no meio),
 * chūdai (mesa), hibukuro (câmara do fogo, com a janela acesa), kasa (chapéu de pontas viradas) e hōju (joia).
 */
function lantern(c: Sheet, z: number, base: Pt, k: number, seed: number) {
  const f = fig(base, k)
  const body = [
    [[-0.36, 0], [0.36, 0], [0.3, 0.14], [-0.3, 0.14]], [[-0.13, 0.14], [0.13, 0.14], [0.11, 0.86], [-0.11, 0.86]],
    [[-0.2, 1], [0.2, 1], [0.2, 1.36], [-0.2, 1.36]],
  ] as Pt[][]
  c.put(z, body.map((ps) => shapeOf(f, ps)).join(''), CUT[1])
  c.put(z + 0.01, shapeOf(f, [[-0.15, 0.46], [0.15, 0.46], [0.15, 0.53], [-0.15, 0.53]]) + shapeOf(f, [[-0.3, 0.86], [0.3, 0.86], [0.36, 1], [-0.36, 1]]) +
    shapeOf(f, [[-0.5, 1.4], [-0.46, 1.36], [0.46, 1.36], [0.5, 1.4], [0.56, 1.47], [0.14, 1.62], [-0.14, 1.62], [-0.56, 1.47]]) + oval(f, 0, 1.7, 0.07, 0.09), CUT[0])
  c.put(z + 0.02, shapeOf(f, [[-0.1, 1.06], [0.1, 1.06], [0.1, 1.3], [-0.1, 1.3]]), GLOW, { o: 0.85 })
  c.put(z + 0.02, trace(f, [[0, 1.06], [0, 1.3]]) + trace(f, [[-0.1, 1.18], [0.1, 1.18]]), 'none', pen(JOINT, 0.4, 0.8))
  // O lado leste (à direita) fica na sombra.
  c.put(z + 0.03, shapeOf(f, [[0.05, 0], [0.36, 0], [0.3, 0.14], [0.13, 0.14], [0.11, 0.86], [0.3, 0.86], [0.36, 1], [0.2, 1], [0.2, 1.36], [0.46, 1.36], [0.56, 1.47], [0.14, 1.62], [0.05, 1.62]]), SHADOW, { o: 0.22 })
  c.put(z + 0.04, blob(f.at(-0.2, 1.5), 0.2 * k, 0.07 * k, seed, 0.6) + blob(f.at(-0.15, 0.1), 0.2 * k, 0.05 * k, seed + 1, 0.6) + blob(f.at(-0.05, 0.92), 0.14 * k, 0.04 * k, seed + 2, 0.6), MOSS_DARK, { o: 0.8 })
  c.put(z + 0.05, blob(f.at(-0.2, 1.52), 0.14 * k, 0.05 * k, seed + 3, 0.6), MOSS_LIVE, { on: [1] })
  c.put(z + 0.06, shapeOf(f, [[-0.56, 1.47], [-0.3, 1.6], [-0.12, 1.7], [0, 1.82], [0.12, 1.7], [0.3, 1.6], [0.56, 1.47], [0.3, 1.5], [-0.3, 1.5]]) + shapeOf(f, [[-0.36, 1], [0.36, 1], [0.3, 1.05], [-0.3, 1.05]]), SNOW, { on: [3] })
}

// Placa de madeira com telhadinho (kōsatsu): dois esteios, a tábua com o texto em colunas e a cumeeira.
function board(c: Sheet, z: number, base: Pt, k: number, seed: number, wide = 0.7) {
  const f = fig(base, k)
  c.put(z, trace(f, [[-wide, 0], [-wide, 1.5]]) + trace(f, [[wide, 0], [wide, 1.5]]), 'none', pen(WOOD_DARK, 0.11 * k))
  c.put(z + 0.01, shapeOf(f, [[-wide, 0.75], [wide, 0.75], [wide, 1.42], [-wide, 1.42]]), WOOD[0])
  c.put(z + 0.02, span(-wide + 0.2, wide - 0.2, Math.round(wide * 6)).map((u, i) => glyphs((a, b) => f.at(u + a, 1.3 + b), 3, 0.17, seed + i * 5)).join(''), 'none', pen('#2A2420', 0.35, 0.8))
  c.put(z + 0.03, shapeOf(f, [[-wide - 0.2, 1.46], [0, 1.72], [wide + 0.2, 1.46], [wide + 0.2, 1.4], [0, 1.62], [-wide - 0.2, 1.4]]), WOOD_DARK)
  c.put(z + 0.04, shapeOf(f, [[-wide - 0.2, 1.48], [0, 1.76], [wide + 0.2, 1.48], [0, 1.68]]), SNOW, { on: [3] })
}

// Quadro das tabuinhas votivas (ema-kake): dois esteios, três réguas e as ema penduradas, com o cordão vermelho.
function emaRack(c: Sheet, z: number, base: Pt, seed: number) {
  const f = fig(base, M)
  c.put(z, trace(f, [[-0.8, 0], [-0.8, 1.6]]) + trace(f, [[0.8, 0], [0.8, 1.6]]), 'none', pen(WOOD_DARK, 1.2))
  c.put(z + 0.01, [0.75, 1.1, 1.45].map((v) => trace(f, [[-0.8, v], [0.8, v]])).join(''), 'none', pen(WOOD[1], 0.6))
  const hung = [0.62, 0.97, 1.32].flatMap((v, r) => span(-0.66, 0.66, 7).map((u, i): Pt => [u + (noise(seed + r * 9 + i) - 0.5) * 0.06, v]))
  c.put(z + 0.02, hung.map(([u, v]) => shapeOf(f, [[u - 0.075, v - 0.08], [u + 0.075, v - 0.08], [u + 0.075, v + 0.04], [u, v + 0.1], [u - 0.075, v + 0.04]])).join(''), '#E6CE9A')
  c.put(z + 0.03, hung.filter((_, i) => i % 3 === 0).map(([u, v]) => shapeOf(f, [[u - 0.075, v - 0.08], [u + 0.075, v - 0.08], [u + 0.075, v + 0.04], [u, v + 0.1], [u - 0.075, v + 0.04]])).join(''), '#D2B478')
  c.put(z + 0.04, hung.map(([u, v]) => fleck(f.at(u, v + 0.09))).join(''), 'none', pen(RED, 0.5))
  c.put(z + 0.05, hung.map(([u, v]) => trace(f, [[u - 0.04, v - 0.02], [u + 0.04, v - 0.02]])).join(''), 'none', pen('#3A2E26', 0.25, 0.7))
  c.put(z + 0.06, shapeOf(f, [[-0.95, 1.6], [0, 1.82], [0.95, 1.6], [0.95, 1.54], [0, 1.74], [-0.95, 1.54]]), WOOD_DARK)
  c.put(z + 0.07, shapeOf(f, [[-0.95, 1.62], [0, 1.86], [0.95, 1.62], [0, 1.78]]), SNOW, { on: [3] })
}

// Incensário de bronze (kōro) sobre três pés, com a cinza e os bastões acesos; a fumaça é de OtowaLife.
const KORO = F(-8.6, -11.3)
function censer(c: Sheet, z: number) {
  const f = fig(KORO, M)
  c.put(z, [-0.22, 0, 0.22].map((u) => trace(f, [[u, 0], [u * 0.8, 0.3]])).join(''), 'none', pen(tone(BRONZE, 0.7), 0.9))
  c.put(z + 0.01, shapeOf(f, [[-0.34, 0.62], [-0.3, 0.36], [-0.16, 0.26], [0.16, 0.26], [0.3, 0.36], [0.34, 0.62]]), BRONZE)
  c.put(z + 0.02, shapeOf(f, [[0.08, 0.26], [0.16, 0.26], [0.3, 0.36], [0.34, 0.62], [0.14, 0.62]]), SHADOW, { o: 0.25 })
  c.put(z + 0.03, oval(f, 0, 0.62, 0.34, 0.07), tone(BRONZE, 1.3))
  c.put(z + 0.04, oval(f, 0, 0.62, 0.27, 0.05), '#C8C4BC')
  c.put(z + 0.05, [-0.12, -0.03, 0.05, 0.13].map((u) => trace(f, [[u, 0.62], [u + 0.01, 0.82]])).join(''), 'none', pen('#5A7A4A', 0.3))
  c.put(z + 0.06, [-0.12, -0.03, 0.05, 0.13].map((u) => fleck(f.at(u + 0.01, 0.83))).join(''), 'none', pen('#FF8A3A', 0.6))
  c.put(z + 0.07, [-0.36, 0.36].map((u) => oval(f, u, 0.52, 0.05, 0.07)).join(''), tone(BRONZE, 0.8))
}

/*
 * Bordo novo (momiji) no barranco: tronco fino e torto, e a copa em camadas deitadas, verde-nova na primavera, funda no
 * verão, vermelha e ouro no outono; no inverno ficam os galhos nus com a neve em cima.
 */
function maple(c: Sheet, z: number, [x, y]: Pt, r: number, seed: number) {
  const limbs = [[-0.9, -1.5], [-0.2, -2], [0.6, -1.7], [1.1, -1.2]].map(([dx, dy]): Pt => [x + dx * r, y + dy * r])
  c.put(z, `M${num(x)} ${num(y)}q${num(-r * 0.3)} ${num(-r * 0.6)} ${num(r * 0.1)} ${num(-r * 1.1)}`, 'none', pen(PALETTE.bark, r * 0.2))
  c.put(z, limbs.map((p) => `M${num(x + r * 0.1)} ${num(y - r * 1.1)}Q${num((x + p[0]) / 2)} ${num(p[1] + r * 0.1)} ${pt(p)}`).join(''), 'none', pen(PALETTE.bark, r * 0.09))
  const pads = Array.from({ length: 9 }, (_, i): Pt => [x + (noise(seed + i * 3) - 0.5) * r * 2.6, y - r * (1 + noise(seed + i * 5) * 1.2)])
  c.put(z + 0.01, pads.map((p, i) => blob([p[0], p[1] + r * 0.12], r * 0.62, r * 0.3, seed + i, 0.5)).join(''), tone(PALETTE.maple, 0.7), { on: [0, 1, 2] })
  c.put(z + 0.02, pads.map((p, i) => blob(p, r * 0.58, r * 0.26, seed + i + 20, 0.5)).join(''), PALETTE.maple, { on: [0, 1, 2] })
  c.put(z + 0.03, pads.filter((_, i) => i % 2 === 0).map((p, i) => blob([p[0] - r * 0.15, p[1] - r * 0.1], r * 0.34, r * 0.14, seed + i + 40, 0.5)).join(''), PALETTE.mapleLight, { on: [0, 1, 2] })
  c.put(z + 0.04, pads.filter((_, i) => i % 3 === 1).map((p, i) => blob([p[0] + r * 0.2, p[1]], r * 0.3, r * 0.13, seed + i + 60, 0.5)).join(''), PALETTE.mapleGold, { on: [2] })
  c.put(z + 0.05, limbs.map((p, i) => blob([p[0], p[1] - 1], r * 0.4, r * 0.1, seed + i + 80, 0.4)).join(''), SNOW, { on: [3] })
}

// Mastro da bandeira nobori: bambu fincado, com a travessa de cima, de onde o pano pende (o pano é de OtowaLife).
const NOBORI_H = 2.95
const mast = (c: Sheet, z: number, base: Pt) => {
  const f = fig(base, M)
  c.put(z, trace(f, [[0, 0], [0, NOBORI_H + 0.1]]), 'none', pen('#B8A868', 0.9))
  c.put(z, trace(f, [[-0.03, NOBORI_H], [0.52, NOBORI_H]]), 'none', pen('#8A7A4A', 0.7))
  c.put(z + 0.01, span(0.4, 2.6, 5).map((v) => fleck(f.at(0, v))).join(''), 'none', pen('#6E6238', 1.1))
}
// Pé de cada nobori na tela: um ao lado da cascata, um no canto da casa de chá e três no caminho de baixo.
const NOBORI: Pt[] = [F(4.4, -13.4), F(-12.9, -12.8), F(-3, -22.6, -DROP), F(-4.5, -22.6, -DROP), F(-6, -22.6, -DROP)]

/*
 * Escada de pedra (STAIRS): três lances de 22 degraus com dois patamares, do terraço a leste do salão até a clareira.
 * NODES são os nós do perfil (n, h acima do piso): início e fim de cada lance. Do lado do palco (w1) sobe um parapeito
 * de pedra que acompanha os degraus; do lado de fora (w0), a face do muro de arrimo desce até o barranco e leva o
 * corrimão de madeira.
 */
const TOP = -1 - OTOWA_FLOOR
const LANDING = 0.9
const FLIGHT = (STAIRS.top - STAIRS.bottom - 2 * LANDING) / 3
const PER = 22
const [RISE, RUN] = [TOP / (3 * PER), FLIGHT / PER]
const NODES: Pt[] = [0, 1, 2].flatMap((k): Pt[] => {
  const n = STAIRS.top - k * (FLIGHT + LANDING)
  return [[n, TOP * (1 - k / 3)], [n - FLIGHT, TOP * (1 - (k + 1) / 3)]]
})
// Altura da linha dos focinhos dos degraus em n.
const stairH = (n: number) => {
  if (n >= NODES[0][0]) return TOP
  const k = NODES.findIndex(([m]) => m <= n)
  if (k < 0) return 0
  return lerp(NODES[k - 1][1], NODES[k][1], (NODES[k - 1][0] - n) / (NODES[k - 1][0] - NODES[k][0]))
}
// Barranco do lado de fora da escada: sobe com ela, mais devagar, e o muro de arrimo fica entre os dois.
const bank = (n: number) => Math.max(0, (n - STAIRS.bottom) * 0.6)

function stairs(c: Sheet, z: number) {
  const { w0, w1, top, bottom } = STAIRS
  // Parapeito do lado do palco: a face leste, as pedras acompanhando a subida, e a capa (kasagi) por cima.
  masonry(c, z, (u, v) => F(w1, u, stairH(u) + v), [bottom - 1, top + 1.4], () => -0.15, () => 1, 5100, 0.34, 1.7)
  const us = span(bottom - 1, top + 1.4, 30)
  c.put(z + 0.1, poly([...us.map((u) => F(w1, u, stairH(u) + 1)), ...us.map((u) => F(w1 + 0.35, u, stairH(u) + 1.1)).reverse()]), CUT[0])
  c.put(z + 0.11, line(us.map((u) => F(w1, u, stairH(u) + 1))), 'none', pen(JOINT, 0.5, 0.6))
  c.put(z + 0.12, poly([...us.map((u) => F(w1 + 0.02, u, stairH(u) + 1.04)), ...us.map((u) => F(w1 + 0.35, u, stairH(u) + 1.22)).reverse()]), SNOW, { on: [3] })
  box(c, z + 0.13, [w1 - 0.05, w1 + 0.4], [bottom - 1.4, bottom - 1], [0, 1.25], CUT)
  // Patamar de cima (passa por baixo do terraço) e os dois do meio.
  c.put(z + 0.2, face([[w0, top, TOP], [w1, top, TOP], [w1, top + 1.6, TOP], [w0, top + 1.6, TOP]]), CUT[0])
  const [risers, nosings, snow, trail, moss]: string[][] = [[], [], [], [], []]
  for (const k of [0, 1, 2]) {
    const [n0, h0] = NODES[2 * k]
    for (let j = 0; j < PER; j++) {
      const [n, h, id] = [n0 - j * RUN, h0 - j * RISE, 5300 + k * 100 + j * 3]
      // Cada espelho é feito de dois ou três blocos compridos, em tons diferentes.
      const cuts = [w0, lerp(w0, w1, 0.25 + noise(id) * 0.2), lerp(w0, w1, 0.6 + noise(id + 1) * 0.25), w1]
      cuts.slice(1).forEach((b, i) => c.put(z + 0.3, face([[cuts[i], n, h], [b, n, h], [b, n, h - RISE], [cuts[i], n, h - RISE]]), RUBBLE[Math.floor(noise(id + i + 2) * 3)]))
      risers.push(...cuts.slice(1, 3).map((b) => edge([[b, n, h], [b, n, h - RISE]])))
      c.put(z + 0.31, face([[w0, n, h - RISE], [w1, n, h - RISE], [w1, n - RUN, h - RISE], [w0, n - RUN, h - RISE]]), CUT[0])
      nosings.push(edge([[w0, n - RUN, h - RISE], [w1, n - RUN, h - RISE]]))
      // Neve nos pisos, menos na trilha pisada do meio.
      snow.push(edge([[w0 + 0.05, n - RUN / 2, h - RISE], [w0 + 0.55 + noise(id + 5) * 0.3, n - RUN / 2, h - RISE]]) + edge([[w1 - 0.55 - noise(id + 6) * 0.3, n - RUN / 2, h - RISE], [w1 - 0.05, n - RUN / 2, h - RISE]]))
      trail.push(edge([[w0 + 0.9, n - RUN / 2, h - RISE], [w1 - 0.9, n - RUN / 2, h - RISE]]))
      if (noise(id + 7) < 0.45) moss.push(blob(F(noise(id + 8) < 0.5 ? w1 - 0.2 : w0 + 0.2, n - RUN / 2, h - RISE), 2 + noise(id + 9) * 2, 0.8, id, 0.6))
    }
    const [n1, h1] = NODES[2 * k + 1]
    if (k < 2) {
      c.put(z + 0.31, face([[w0, n1, h1], [w1, n1, h1], [w1, n1 - LANDING, h1], [w0, n1 - LANDING, h1]]), CUT[0])
      c.put(z + 0.36, face([[w0, n1, h1], [w0 + 0.8, n1, h1], [w0 + 0.7, n1 - LANDING, h1], [w0, n1 - LANDING, h1]]) + face([[w1 - 0.8, n1, h1], [w1, n1, h1], [w1, n1 - LANDING, h1], [w1 - 0.7, n1 - LANDING, h1]]), SNOW, { on: [3] })
    }
  }
  c.put(z + 0.32, risers.join(''), 'none', pen(JOINT, 0.4, 0.6))
  c.put(z + 0.33, nosings.join(''), 'none', pen(PALETTE.light, 0.45, 0.5))
  // O gasto do meio dos degraus, mais claro e liso de tanto pé.
  c.put(z + 0.34, poly([...us.filter((u) => u <= top && u >= bottom).map((u) => F(w0 + 1, u, stairH(u))), ...us.filter((u) => u <= top && u >= bottom).map((u) => F(w1 - 1, u, stairH(u))).reverse()]), PALETTE.light, { o: 0.1 })
  c.put(z + 0.35, moss.join(''), MOSS_DARK, { o: 0.8 })
  c.put(z + 0.35, moss.filter((_, k) => k % 2 === 0).join(''), MOSS_LIVE, { on: [1], o: 0.85 })
  c.put(z + 0.36, snow.join(''), 'none', pen(SNOW, 1.5, 1, [3]))
  c.put(z + 0.37, trail.join(''), 'none', pen(WET, 0.9, 0.55, [3]))
  // Muro de arrimo do lado de fora: pedras grandes, da linha dos degraus até o barranco, e a guia de pedra em cima.
  masonry(c, z + 0.5, (u, v) => F(w0, u, v), [bottom, top + 1.6], bank, stairH, 5200, 0.58, 1.9)
  c.put(z + 0.6, poly([...us.map((u) => F(w0, u, bank(u))), ...us.map((u) => F(w0, u, stairH(u))).reverse()]), '@kz-otowa-wall')
  c.put(z + 0.61, line(us.filter((u) => u >= bottom).map((u) => F(w0, u, stairH(u) + 0.02))), 'none', pen(CUT[0], 1.1))
  // Samambaias nas juntas do muro e as moitas do barranco, que escondem o pé dele.
  span(bottom + 1.5, top, 9).forEach((u, i) => fern(c, z + 0.62, F(w0, u, lerp(bank(u), stairH(u), 0.15 + noise(5400 + i) * 0.6)), 3 + noise(5410 + i) * 2, 5420 + i))
  span(bottom + 0.6, top + 1.4, 17).forEach((u, i) => bush(c, z + 0.7 + i * 0.001, F(w0 - 0.5 - noise(5500 + i) * 0.6, u, bank(u) - 0.25), 6 + noise(5510 + i) * 4, 5520 + i * 3, ['satsuki', 'aoki', 'dodan'][i % 3]))
}

// Corrimão de madeira do lado de fora da escada: esteios a cada cinco degraus e duas réguas; passa na frente de quem sobe.
const RAIL = (() => {
  const c = sheet()
  const posts = [0, 1, 2].flatMap((k) => span(NODES[2 * k][0], NODES[2 * k + 1][0], 5))
  const w = STAIRS.w0 + 0.12
  c.put(0, posts.map((n) => edge([[w, n, stairH(n)], [w, n, stairH(n) + 0.98]])).join(''), 'none', pen(WOOD[2], 1.1))
  c.put(1, [0.5, 0.92].map((v) => line(posts.map((n) => F(w, n, stairH(n) + v)))).join(''), 'none', pen(WOOD[1], 0.9))
  c.put(2, line(posts.map((n) => F(w, n, stairH(n) + 0.94))), 'none', pen(WOOD[0], 0.35, 0.8))
  c.put(3, posts.map((n) => fleck(F(w, n, stairH(n) + 1))).join(''), 'none', pen(WOOD[0], 1.4))
  c.put(4, line(posts.map((n) => F(w, n, stairH(n) + 1))), 'none', pen(SNOW, 0.8, 1, [3]))
  return c.take()
})()

/*
 * A cascata. O muro de arrimo (WALL) segura a encosta; à frente dele, a plataforma de pedra (DECK) coberta pelo alpendre
 * de quatro pilares, com o beiral em EAVE; as três calhas (kakei) saem de cima do muro em SPOUTS, passam por cima do
 * telhado e acabam em TIP, além do beiral; os fios caem no tanque (POND), que fica na frente da plataforma. Em cima do
 * muro, no meio, o santuário de Fudō Myōō.
 */
const WALL = { w0: -5.5, w1: 4, n: -10.5, h: 4.1 }
const DECK = { w0: -5, w1: 3.5, n0: -13.2, n1: -10.5, h: 0.5 }
const EAVE = { n: -13.5, h: 3.3, back: 3.8, w0: -5.4, w1: 3.9 }
const SPOUTS = [-3.2, -0.75, 1.7]
const TIP = { n: -13.95, h: 3.9 }
const POND = { w0: -5.4, w1: 3.2, n0: -16.6, n1: -13.2, level: -0.2, rim: 0.3 }
const PILLAR_W = [-4.85, -2, 0.46, 3.35]
const FUDO = -0.75

function cascade(c: Sheet, z: number) {
  const { w0, w1, n, h } = WALL
  // Encosta atrás do muro: moitas e samambaias na crista, que se juntam às copas do vale.
  span(w1 + 0.6, w0 - 0.4, 12).forEach((w, i) => bush(c, z + i * 0.001, F(w, n + 0.9, h + 0.1 + noise(6000 + i) * 0.5), 7 + noise(6010 + i) * 4, 6020 + i * 3, ['aoki', 'dodan', 'satsuki'][i % 3]))
  masonry(c, z + 0.1, (u, v) => F(u, n, v), [w0, w1], () => 0, (u) => h - 0.25 * noise(Math.round(u * 2) + 6100), 6200, 0.46)
  c.put(z + 0.2, face([[w0, n, h - 0.05], [w1, n, h - 0.05], [w1, n + 0.7, h], [w0, n + 0.7, h]]), MOSS_DARK)
  c.put(z + 0.21, span(w0, w1, 22).map((w, i) => blob(F(w, n + 0.3, h), 4 + noise(6300 + i) * 3, 1.3, 6310 + i, 0.6)).join(''), MOSS)
  c.put(z + 0.22, face([[w0, n, h - 0.02], [w1, n, h - 0.02], [w1, n + 0.7, h + 0.08], [w0, n + 0.7, h + 0.08]]), SNOW, { on: [3] })
  span(w0 + 0.4, w1 - 0.4, 9).forEach((w, i) => fern(c, z + 0.23, F(w, n, h - 0.1 - noise(6400 + i) * 2.5), 3 + noise(6410 + i) * 2.5, 6420 + i))

  // Santuário de Fudō Myōō: base de pedra, o corpo de madeira aberto para a frente, com a imagem escura diante da
  // auréola de chamas, e o telhado de cobre que desce para a frente (nagare-zukuri). Na frente, a mesa das oferendas.
  box(c, z + 0.3, [FUDO - 0.8, FUDO + 0.8], [n + 0.05, n + 0.9], [h, h + 0.2], CUT)
  box(c, z + 0.31, [FUDO - 0.62, FUDO + 0.62], [n + 0.15, n + 0.8], [h + 0.2, h + 0.95], WOOD)
  c.put(z + 0.32, face([[FUDO - 0.45, n + 0.15, h + 0.3], [FUDO + 0.45, n + 0.15, h + 0.3], [FUDO + 0.45, n + 0.15, h + 0.9], [FUDO - 0.45, n + 0.15, h + 0.9]]), '#1E1612')
  c.put(z + 0.33, blob(F(FUDO, n + 0.15, h + 0.62), 3.4, 3.6, 6500, 0.5), '#E8622A', { o: 0.9 })
  c.put(z + 0.34, blob(F(FUDO, n + 0.15, h + 0.56), 1.7, 2.7, 6501, 0.2), '#27304A')
  c.put(z + 0.34, edge([[FUDO + 0.2, n + 0.15, h + 0.35], [FUDO + 0.2, n + 0.15, h + 0.85]]), 'none', pen('#C8CCD4', 0.35))
  box(c, z + 0.35, [FUDO - 0.5, FUDO + 0.5], [n - 0.12, n + 0.1], [h + 0.05, h + 0.25], WOOD)
  c.put(z + 0.36, [-0.38, 0.38].map((u) => edge([[FUDO + u, n, h + 0.25], [FUDO + u, n, h + 0.43]])).join(''), 'none', pen('#F4EEE0', 0.6))
  c.put(z + 0.36, [-0.2, 0, 0.2].map((u) => fleck(F(FUDO + u, n, h + 0.29))).join(''), 'none', pen('#F4F4F0', 0.9))
  c.put(z + 0.36, [-0.56, 0.56].map((u) => blob(F(FUDO + u, n + 0.1, h + 0.42), 1.3, 1.8, 6510 + u, 0.5)).join(''), ['#4E8A44', '#3E7A3A', '#4E7A40', '#44704A'])
  c.put(z + 0.37, face([[FUDO - 0.85, n - 0.2, h + 0.95], [FUDO + 0.85, n - 0.2, h + 0.95], [FUDO + 0.85, n + 0.55, h + 1.35], [FUDO - 0.85, n + 0.55, h + 1.35]]), BRONZE)
  c.put(z + 0.38, face([[FUDO - 0.85, n - 0.2, h + 0.95], [FUDO - 0.85, n + 0.9, h + 0.98], [FUDO - 0.85, n + 0.55, h + 1.35]]), tone(BRONZE, 0.7))
  c.put(z + 0.39, edge([[FUDO - 0.85, n - 0.2, h + 0.95], [FUDO + 0.85, n - 0.2, h + 0.95]]), 'none', pen(tone(BRONZE, 0.55), 0.7))
  c.put(z + 0.39, edge([[FUDO - 0.9, n + 0.55, h + 1.37], [FUDO + 0.9, n + 0.55, h + 1.37]]), 'none', pen(tone(BRONZE, 1.3), 0.8))
  c.put(z + 0.4, face([[FUDO - 0.85, n - 0.18, h + 0.99], [FUDO + 0.85, n - 0.18, h + 0.99], [FUDO + 0.85, n + 0.55, h + 1.4], [FUDO - 0.85, n + 0.55, h + 1.4]]), SNOW, { on: [3] })

  // Debaixo do alpendre: a plataforma, os degraus das pontas e o muro do fundo na sombra, escuro para os fios aparecerem.
  box(c, z + 0.5, [DECK.w0, DECK.w1], [DECK.n0, DECK.n1], [-0.3, DECK.h], [CUT[0], WET, CUT[2]])
  box(c, z + 0.5, [DECK.w0 - 0.4, DECK.w0], [DECK.n0 + 0.3, DECK.n1 - 0.3], [0, 0.34], CUT)
  box(c, z + 0.49, [DECK.w0 - 0.8, DECK.w0 - 0.4], [DECK.n0 + 0.3, DECK.n1 - 0.3], [0, 0.17], CUT)
  c.put(z + 0.51, span(DECK.w0, DECK.w1, 9).slice(1, -1).map((w) => edge([[w, DECK.n0, DECK.h], [w, DECK.n1, DECK.h]])).join('') + edge([[DECK.w0, -11.9, DECK.h], [DECK.w1, -11.9, DECK.h]]), 'none', pen(JOINT, 0.35, 0.6))
  c.put(z + 0.52, face([[DECK.w0 - 0.3, n, DECK.h], [DECK.w1 + 0.3, n, DECK.h], [DECK.w1 + 0.3, n, EAVE.back], [DECK.w0 - 0.3, n, EAVE.back]]), SHADOW, { o: 0.72 })
  c.put(z + 0.53, face([[DECK.w0, DECK.n0, DECK.h], [DECK.w1, DECK.n0, DECK.h], [DECK.w1, DECK.n1, DECK.h], [DECK.w0, DECK.n1, DECK.h]]), SHADOW, { o: 0.4 })
  // Lanternas de bronze penduradas (tsuri-dōrō) nas pontas e a tabuleta (hengaku) no meio do fundo.
  c.put(z + 0.54, [DECK.w0 + 0.7, DECK.w1 - 0.7].map((w) => edge([[w, -12.6, 3.2], [w, -12.6, 2.75]])).join(''), 'none', pen('#2A2620', 0.4))
  c.put(z + 0.55, [DECK.w0 + 0.7, DECK.w1 - 0.7].map((w) => dot(F(w, -12.6, 2.55), 1.5, 2.3)).join(''), BRONZE)
  c.put(z + 0.56, [DECK.w0 + 0.7, DECK.w1 - 0.7].map((w) => dot(F(w, -12.6, 2.55), 0.7, 1.2)).join(''), GLOW)
  c.put(z + 0.55, face([[FUDO - 0.8, n, 2.5], [FUDO + 0.8, n, 2.5], [FUDO + 0.8, n, 3], [FUDO - 0.8, n, 3]]), '#3A2A1E')
  c.put(z + 0.56, glyphs((a, b) => F(FUDO + 0.5 + b * 1.6, n, 2.75 + a), 3, 0.32, 6600), 'none', pen('#D8B460', 0.5))

  // Telhado: o pano que desce do muro até o beiral, de telha escura, com as fiadas, as nervuras e a testeira.
  const { n: en, h: eh, back, w0: r0, w1: r1 } = EAVE
  c.put(z + 0.6, face([[r0, en, eh - 0.2], [r0, n, back - 0.2], [r0, n, back], [r0, en, eh]]), tone(TILE, 0.7))
  c.put(z + 0.61, face([[r0, en, eh], [r1, en, eh], [r1, n, back], [r0, n, back]]), TILE)
  c.put(z + 0.62, span(r0, r1, 30).map((w) => edge([[w, en, eh], [w, n, back]])).join(''), 'none', pen(TILE_LIGHT, 0.5, 0.55))
  c.put(z + 0.63, span(0, 1, 5).slice(1, -1).map((t) => edge([[r0, lerp(en, n, t), lerp(eh, back, t)], [r1, lerp(en, n, t), lerp(eh, back, t)]])).join(''), 'none', pen(SHADOW, 0.4, 0.5))
  c.put(z + 0.64, face([[r0, en, eh - 0.22], [r1, en, eh - 0.22], [r1, en, eh], [r0, en, eh]]), tone(TILE, 0.6))
  c.put(z + 0.65, span(r0, r1, 30).map((w) => fleck(F(w, en, eh - 0.08))).join(''), 'none', pen(TILE_LIGHT, 1.3))
  c.put(z + 0.66, span(0, 1, 9).map((t, i) => blob(F(lerp(r0, r1, t), en + 0.4 + noise(6700 + i) * 0.5, eh + 0.12), 3 + noise(6710 + i) * 3, 0.9, 6720 + i, 0.6)).join(''), MOSS_DARK, { o: 0.7 })
  c.put(z + 0.67, face([[r0, en + 0.05, eh + 0.06], [r1, en + 0.05, eh + 0.06], [r1, n, back + 0.08], [r0, n, back + 0.08]]), SNOW, { on: [3] })
  c.put(z + 0.68, face([[r0, en + 0.05, eh + 0.06], [r1, en + 0.05, eh + 0.06], [r1, en + 0.45, eh + 0.12], [r0, en + 0.45, eh + 0.12]]), SNOW_SHADE, { on: [3], o: 0.6 })
  c.put(z + 0.69, span(r0, r1, 26).filter((_, i) => noise(6800 + i) < 0.6).map((w, i) => {
    const [x, y] = F(w, en, eh - 0.22)
    return `M${num(x - 0.8)} ${num(y)}L${num(x)} ${num(y + 2 + noise(6810 + i) * 4)}L${num(x + 0.8)} ${num(y)}Z`
  }).join(''), ICE, { on: [3], o: 0.9 })

  // Viga de pedra no alto do muro, com a corda sagrada (shimenawa) e os papéis (shide), e as três calhas.
  box(c, z + 0.7, [SPOUTS[0] - 0.6, SPOUTS[2] + 0.6], [n - 0.25, n + 0.2], [back + 0.05, back + 0.3], CUT)
  c.put(z + 0.71, `M${pt(F(SPOUTS[0] - 0.5, n - 0.26, back + 0.22))}Q${pt(F(FUDO, n - 0.26, back - 0.02))} ${pt(F(SPOUTS[2] + 0.5, n - 0.26, back + 0.22))}`, 'none', pen(STRAW, 1.3))
  c.put(z + 0.72, [-1.6, -0.5, 0.5, 1.6].map((u) => {
    const [x, y] = F(FUDO + u, n - 0.26, back + 0.1 - Math.abs(u) * 0.02)
    return `M${num(x)} ${num(y)}l-1 1.4l1.6 0.6l-1.2 1.6`
  }).join(''), 'none', pen('#FFFFFF', 0.8))
  SPOUTS.forEach((w, i) => {
    const [a, b, t0, t1] = [w - 0.17, w + 0.17, back + 0.4, TIP.h + 0.16]
    c.put(z + 0.8 + i * 0.01, face([[a, TIP.n, t1 - 0.22], [a, n, t0 - 0.22], [a, n, t0], [a, TIP.n, t1]]), CUT[2])
    c.put(z + 0.8 + i * 0.01, face([[a, TIP.n, t1], [b, TIP.n, t1], [b, n, t0], [a, n, t0]]), CUT[0])
    c.put(z + 0.8 + i * 0.01, face([[a, TIP.n, t1 - 0.24], [b, TIP.n, t1 - 0.24], [b, TIP.n, t1], [a, TIP.n, t1]]), CUT[1])
    // A água correndo no rego da calha e a boca escura e molhada de onde o fio se solta.
    c.put(z + 0.84, edge([[w, n, t0 + 0.01], [w, TIP.n, t1 + 0.01]]), 'none', pen(PALETTE.foam, 1, 0.9))
    c.put(z + 0.85, face([[w - 0.08, TIP.n, t1 - 0.16], [w + 0.08, TIP.n, t1 - 0.16], [w + 0.08, TIP.n, t1], [w - 0.08, TIP.n, t1]]), '#1A2226')
    c.put(z + 0.86, blob(F(w + 0.1, TIP.n + 0.8, t1 + 0.08), 2.4, 0.8, 6900 + i, 0.6), MOSS)
    c.put(z + 0.87, edge([[a, TIP.n + 0.1, t1 + 0.03], [a, n, t0 + 0.03]]) + edge([[b, TIP.n + 0.1, t1 + 0.03], [b, n, t0 + 0.03]]), 'none', pen(SNOW, 0.9, 1, [3]))
  })

  // Tanque: a moldura de pedra, a parede de dentro molhada, a água (mais escura junto da plataforma) e o que boia nela.
  const { w0: p0, w1: p1, n0, n1, level, rim } = POND
  c.put(z + 0.9, face([[p0, n0, rim], [p1, n0, rim], [p1, n1, rim], [p0, n1, rim]]), CUT[0])
  c.put(z + 0.91, face([[p0 + 0.3, n1, level], [p1 - 0.3, n1, level], [p1 - 0.3, n1, DECK.h], [p0 + 0.3, n1, DECK.h]]), WET)
  c.put(z + 0.91, face([[p1 - 0.3, n0 + 0.3, level], [p1 - 0.3, n1, level], [p1 - 0.3, n1, rim], [p1 - 0.3, n0 + 0.3, rim]]), tone(PALETTE.stoneDark, 0.9))
  const water: V3[] = [[p0 + 0.3, n0 + 0.3, level], [p1 - 0.3, n0 + 0.3, level], [p1 - 0.3, n1, level], [p0 + 0.3, n1, level]]
  c.put(z + 0.92, face(water), PALETTE.water)
  c.put(z + 0.93, face(water), '@kz-otowa-water')
  c.put(z + 0.94, Array.from({ length: 26 }, (_, i) => {
    const [w, m] = [lerp(p0 + 0.5, p1 - 1.2, noise(7000 + i)), lerp(n0 + 0.5, n1 - 0.2, noise(7001 + i * 3))]
    return edge([[w, m, level], [w + 0.3 + noise(7002 + i) * 0.6, m, level]])
  }).join(''), 'none', pen(PALETTE.foam, 0.45, 0.55))
  const afloat = Array.from({ length: 34 }, (_, i) => F(lerp(p0 + 0.5, p1 - 0.5, noise(7100 + i * 3)), lerp(n0 + 0.45, n1 - 0.6, noise(7101 + i * 5)), level))
  c.put(z + 0.95, afloat.map((p) => dot(p, 1, 0.5)).join(''), PETAL, { on: [0] })
  FALLEN.forEach((color, t) => c.put(z + 0.95, afloat.filter((_, i) => i % 3 === t).map((p, i) => leaf(p, 1.5 + noise(7200 + i) * 0.8, i)).join(''), color, { on: [2] }))
  c.put(z + 0.95, afloat.slice(0, 8).map((p, i) => blob(p, 3 + noise(7300 + i) * 2, 0.8, 7310 + i, 0.6)).join(''), ICE, { on: [3], o: 0.55 })
  // A borda da frente e a do leste, por cima da água; musgo, samambaias nos cantos e a neve da borda.
  box(c, z + 0.96, [p0, p1], [n0, n0 + 0.3], [0, rim], CUT)
  box(c, z + 0.97, [p0, p0 + 0.3], [n0, n1], [0, rim], CUT)
  c.put(z + 0.98, span(p0, p1, 9).slice(1, -1).map((w) => edge([[w, n0, 0], [w, n0, rim]]) + edge([[w, n0, rim], [w, n0 + 0.3, rim]])).join(''), 'none', pen(JOINT, 0.35, 0.6))
  c.put(z + 0.99, span(p0, p1, 14).map((w, i) => blob(F(w, n0, 0.04 + noise(7400 + i) * 0.2), 2.5 + noise(7410 + i) * 2.5, 0.9, 7420 + i, 0.6)).join(''), MOSS_DARK, { o: 0.85 })
  c.put(z + 0.995, span(p0, p1, 14).filter((_, i) => i % 2 === 0).map((w, i) => blob(F(w, n0, 0.1), 2 + noise(7430 + i) * 2, 0.7, 7440 + i, 0.6)).join(''), MOSS_LIVE, { on: [1] })
  c.put(z + 0.996, face([[p0, n0, rim + 0.03], [p1, n0, rim + 0.03], [p1, n0 + 0.3, rim + 0.06], [p0, n0 + 0.3, rim + 0.06]]) + face([[p0, n0, rim + 0.03], [p0 + 0.3, n0, rim + 0.06], [p0 + 0.3, n1, rim + 0.06], [p0, n1, rim + 0.03]]), SNOW, { on: [3] })
  fern(c, z + 0.997, F(p1 - 0.1, n0, 0.1), 5, 7500)
  fern(c, z + 0.997, F(p0 - 0.1, n0 + 0.6, 0.05), 4, 7501)
  // Ladrão do tanque: a bica do canto leste e a valeta de pedra que leva a água até a beira do terraço.
  c.put(z + 0.998, edge([[p0 - 0.02, n0 + 0.8, rim - 0.1], [p0 - 0.25, n0 + 0.8, 0.02], [p0 - 0.6, n0 + 0.2, 0], [p0 - 1.2, TERRACE, 0]]), 'none', pen(JOINT, 1.3, 0.8))
  c.put(z + 0.999, edge([[p0 - 0.02, n0 + 0.8, rim - 0.1], [p0 - 0.25, n0 + 0.8, 0.02], [p0 - 0.6, n0 + 0.2, 0], [p0 - 1.2, TERRACE, 0]]), 'none', pen(PALETTE.water, 0.6))
}

// Folha de bordo caída: estrela de cinco pontas achatada pela vista rasante.
const leaf = ([x, y]: Pt, r: number, seed: number) =>
  poly(Array.from({ length: 10 }, (_, i): Pt => {
    const [a, rr] = [noise(seed) * 6 + (i * Math.PI) / 5, r * (i % 2 ? 0.42 : 1)]
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.5]
  }))
// O que a estação deixa no chão, nos pontos dados: pétalas de cerejeira, folhas de bordo nas três cores.
function litter(c: Sheet, z: number, spots: Pt[], seed: number) {
  c.put(z, spots.map((p) => dot(p, 0.9, 0.45)).join(''), PETAL, { on: [0], o: 0.95 })
  FALLEN.forEach((color, t) => c.put(z, spots.filter((_, i) => i % 3 === t).map((p, i) => leaf(p, 1.4 + noise(seed + i) * 0.9, seed + i)).join(''), color, { on: [2] }))
}

// Pilares de pedra da frente do alpendre e a viga que eles carregam; passam na frente de quem está na plataforma.
const PILLARS = (() => {
  const c = sheet()
  PILLAR_W.forEach((w, i) => {
    box(c, i, [w - 0.15, w + 0.15], [DECK.n0 + 0.02, DECK.n0 + 0.32], [DECK.h, EAVE.h - 0.4], CUT)
    box(c, i + 0.1, [w - 0.22, w + 0.22], [DECK.n0 - 0.03, DECK.n0 + 0.37], [DECK.h, DECK.h + 0.16], CUT)
    c.put(i + 0.2, blob(F(w, DECK.n0, DECK.h + 0.3), 1.8, 1.4, 7600 + i, 0.6), MOSS_DARK, { o: 0.8 })
  })
  box(c, 5, [DECK.w0 - 0.25, DECK.w1 + 0.25], [DECK.n0 - 0.02, DECK.n0 + 0.34], [EAVE.h - 0.4, EAVE.h - 0.2], CUT)
  return c.take()
})()

// Prateleira das conchas: o armário de inox do esterilizador, com a fresta de luz ultravioleta, e os cabos para fora.
function rack(c: Sheet, z: number) {
  const [w0, w1, n0, n1] = [-6.5, -5.7, -11.7, -11.3]
  box(c, z, [w0, w1], [n0, n1], [0, 1.05], METAL)
  c.put(z + 0.01, face([[w0 + 0.08, n0, 0.55], [w1 - 0.08, n0, 0.55], [w1 - 0.08, n0, 0.95], [w0 + 0.08, n0, 0.95]]), '#2A2440')
  c.put(z + 0.02, edge([[w0 + 0.1, n0, 0.75], [w1 - 0.1, n0, 0.75]]), 'none', pen('#A68CFF', 1.1, 0.95))
  c.put(z + 0.03, blob(F((w0 + w1) / 2, n0, 0.75), 5.5, 3.2, 7700, 0.3), '#B49CFF', { o: 0.28 })
  c.put(z + 0.04, span(w0 + 0.12, w1 - 0.12, 5).map((w, i) => edge([[w, n0 + 0.2, 1.05], [w + (noise(7710 + i) - 0.5) * 0.3, n0 + 0.2, 1.75]])).join(''), 'none', pen(STRAW, 0.6))
  c.put(z + 0.05, span(w0 + 0.12, w1 - 0.12, 5).map((w) => dot(F(w, n0 + 0.2, 1.08), 0.9, 0.6)).join(''), METAL[0])
  c.put(z + 0.06, face([[w0, n0, 1.07], [w1, n0, 1.07], [w1, n1, 1.1], [w0, n1, 1.1]]), SNOW, { on: [3], o: 0.9 })
}

/*
 * Fila: três cordas (QUEUE.ropes) presas a esteios de madeira, entre as quais os visitantes esperam em duas fileiras,
 * e a corda da ponta leste, onde a fila dá a volta. A corda é de cânhamo, com fitas vermelhas no meio de cada vão.
 */
const QUEUE = { ropes: [-14.1, -16.2, -18.4], posts: [-6.6, -8.6, -10.6, -12.6], rows: [-15, -17.4] }
const ropes = (k: number) => {
  const c = sheet()
  const n = QUEUE.ropes[k]
  const posts = QUEUE.posts.slice(0, k === 1 ? 3 : 4)
  const sag = (a: V3, b: V3) => `M${pt(F(...a))}Q${pt(F((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.62))} ${pt(F(...b))}`
  const runs = posts.slice(1).map((w, i) => sag([posts[i], n, 0.85], [w, n, 0.85]))
  if (k === 2) runs.push(sag([-12.6, QUEUE.ropes[0], 0.85], [-12.6, n, 0.85]))
  c.put(0, runs.join(''), 'none', pen(STRAW, 0.7))
  c.put(1, posts.slice(1).map((w, i) => fleck(F((posts[i] + w) / 2, n, 0.72))).join(''), 'none', pen(RED, 1.5))
  c.put(2, posts.map((w) => edge([[w, n, 0], [w, n, 0.92]])).join(''), 'none', pen(WOOD[1], 1.5))
  c.put(3, posts.map((w) => edge([[w - 0.03, n, 0.05], [w - 0.03, n, 0.9]])).join(''), 'none', pen(WOOD[0], 0.5, 0.8))
  c.put(4, posts.map((w) => dot(F(w, n, 0), 1.4, 0.6)).join(''), CUT[2])
  c.put(5, posts.map((w) => fleck(F(w, n, 0.96))).join(''), 'none', pen(SNOW, 1.8, 1, [3]))
  return c.take()
}
const ROPES = [0, 1, 2].map(ropes)

/*
 * Casa de chá Taki-no-ya: casinha de madeira e reboco, de telhado de duas águas com a cumeeira leste-oeste; a frente
 * (sul) é aberta, com o noren índigo, o balcão dos doces, as tiras do cardápio e a lanterna de papel vermelha; a empena
 * leste tem a janela de treliça e a lenha empilhada. Na frente, os bancos (shōgi) forrados de feltro vermelho e o
 * guarda-sol vermelho de cerimônia ao ar livre (nodate-gasa).
 */
const TEA = { w0: -17.5, w1: -13.5, n0: -13, n1: -9.5, eave: 2.4, ridge: 3.5 }
const BENCHES = [[-15.3, -13.7], [-17.2, -15.6]]
const BENCH_N = [-14.9, -14.4]
function teaHouse(c: Sheet, z: number) {
  const { w0, w1, n0, n1, eave, ridge } = TEA
  const mid = (n0 + n1) / 2
  // Empena leste: reboco, lambri de tábuas, esteios, janela de treliça e o pendural da empena.
  c.put(z, face([[w0, n0, 0], [w0, n1, 0], [w0, n1, eave], [w0, mid, ridge - 0.1], [w0, n0, eave]]), tone(PLASTER, 0.86))
  c.put(z + 0.01, face([[w0, n0, 0], [w0, n1, 0], [w0, n1, 0.9], [w0, n0, 0.9]]), WOOD[2])
  c.put(z + 0.02, span(n0, n1, 9).map((n) => edge([[w0, n, 0], [w0, n, 0.9]])).join(''), 'none', pen(WOOD_DARK, 0.35, 0.7))
  c.put(z + 0.03, face([[w0, n0 + 0.7, 1.15], [w0, n1 - 0.9, 1.15], [w0, n1 - 0.9, 1.95], [w0, n0 + 0.7, 1.95]]), '#2A2018')
  c.put(z + 0.04, span(n0 + 0.7, n1 - 0.9, 7).map((n) => edge([[w0, n, 1.15], [w0, n, 1.95]])).join('') + edge([[w0, n0 + 0.7, 1.55], [w0, n1 - 0.9, 1.55]]), 'none', pen(WOOD[0], 0.45))
  c.put(z + 0.05, [n0, n1, mid].map((n) => edge([[w0, n, 0], [w0, n, n === mid ? ridge - 0.15 : eave]])).join('') + edge([[w0, n0, eave], [w0, n1, eave]]) + edge([[w0, n0, 0.9], [w0, n1, 0.9]]), 'none', pen(WOOD_DARK, 0.9))
  // Lenha empilhada e a tina de madeira ao pé da empena.
  box(c, z + 0.06, [w0 - 0.45, w0 - 0.05], [n0 + 0.9, n1 - 1], [0, 0.55], WOOD)
  c.put(z + 0.07, Array.from({ length: 16 }, (_, i) => dot(F(w0 - 0.45, lerp(n0 + 1, n1 - 1.1, (i % 8) / 7), 0.14 + Math.floor(i / 8) * 0.24), 0.7, 0.9)).join(''), WOOD[0])
  c.put(z + 0.08, face([[w0 - 0.45, n0 + 0.9, 0.57], [w0 - 0.05, n0 + 0.9, 0.57], [w0 - 0.05, n1 - 1, 0.6], [w0 - 0.45, n1 - 1, 0.6]]), SNOW, { on: [3] })
  // Frente: o vão escuro da loja com o brilho morno de dentro, prateleiras, potes e as tiras do cardápio (shinagaki).
  c.put(z + 0.1, face([[w0, n0, 0], [w1, n0, 0], [w1, n0, eave], [w0, n0, eave]]), PLASTER)
  c.put(z + 0.11, face([[w0 + 0.3, n0, 0], [w1 - 0.3, n0, 0], [w1 - 0.3, n0, 2.05], [w0 + 0.3, n0, 2.05]]), '#2A1E16')
  c.put(z + 0.12, face([[w0 + 0.3, n0, 0], [w1 - 0.3, n0, 0], [w1 - 0.3, n0, 2.05], [w0 + 0.3, n0, 2.05]]), '@kz-otowa-shop')
  c.put(z + 0.13, [1.15, 1.5].map((h) => edge([[w0 + 0.4, n0, h], [w1 - 1.7, n0, h]])).join(''), 'none', pen(WOOD[0], 0.5, 0.7))
  c.put(z + 0.14, span(w0 + 0.5, w1 - 1.8, 9).map((w, i) => dot(F(w, n0, 1.24 + (i % 2) * 0.35), 0.8, 1)).join(''), ['#D8C8A0', '#C8D8B0', '#D8B890', '#D0D0C8'])
  c.put(z + 0.14, span(w1 - 1.5, w1 - 0.6, 4).map((w) => face([[w, n0, 1], [w + 0.14, n0, 1], [w + 0.14, n0, 1.5], [w, n0, 1.5]])).join(''), '#F2EBDC')
  c.put(z + 0.15, span(w1 - 1.5, w1 - 0.6, 4).map((w, i) => glyphs((a, b) => F(w + 0.07 + a, n0, 1.42 + b), 3, 0.14, 7800 + i)).join(''), 'none', pen('#2A2420', 0.3, 0.8))
  // Balcão com os doces: dango de três cores, potes e a chaleira do amazake.
  box(c, z + 0.2, [w0 + 0.4, w1 - 1.8], [n0 - 0.12, n0 + 0.3], [0, 0.85], WOOD)
  c.put(z + 0.21, span(w0 + 0.6, w1 - 2, 6).map((w, i) => dot(F(w, n0 - 0.02, 0.9), 0.75, 0.6) + dot(F(w + 0.1, n0 - 0.02, 0.9), 0.75, 0.6) + (i % 2 ? '' : dot(F(w + 0.2, n0 - 0.02, 0.9), 0.75, 0.6))).join(''), ['#F2B8C8', '#F4F0E0', '#E8A860', '#F4F0E0'])
  c.put(z + 0.21, span(w0 + 0.65, w1 - 2, 3).map((w) => dot(F(w + 0.3, n0 - 0.02, 0.9), 0.7, 0.55)).join(''), '#9CBC6C')
  c.put(z + 0.22, face([[w0 + 0.9, n0 - 0.12, 0.2], [w0 + 1.6, n0 - 0.12, 0.2], [w0 + 1.6, n0 - 0.12, 0.7], [w0 + 0.9, n0 - 0.12, 0.7]]), '#F2EBDC')
  c.put(z + 0.23, glyphs((a, b) => F(w0 + 1.25 + a, n0 - 0.12, 0.58 + b), 2, 0.2, 7850), 'none', pen(RED, 0.45))
  // Esteios, a verga com a tabuleta da casa e o noren de cinco panos com o brasão branco.
  c.put(z + 0.3, [w0, w1, w1 - 1.75].map((w) => edge([[w, n0, 0], [w, n0, eave]])).join(''), 'none', pen(WOOD_DARK, 1.3))
  c.put(z + 0.31, face([[w0, n0, 2.05], [w1, n0, 2.05], [w1, n0, eave], [w0, n0, eave]]), WOOD[2])
  c.put(z + 0.32, face([[w0 + 1.2, n0 - 0.05, 2.08], [w1 - 1.2, n0 - 0.05, 2.08], [w1 - 1.2, n0 - 0.05, 2.38], [w0 + 1.2, n0 - 0.05, 2.38]]), '#EFE6D2')
  c.put(z + 0.33, glyphs((a, b) => F(w0 + 2.45 + b * 1.5, n0 - 0.05, 2.23 + a), 3, 0.3, 7900), 'none', pen('#1E1A18', 0.5))
  const panes = span(w0 + 0.3, w1 - 0.3, 5)
  c.put(z + 0.34, panes.slice(1).map((b, i) => face([[panes[i] + 0.03, n0 - 0.04, 1.5 + noise(7910 + i) * 0.05], [b - 0.03, n0 - 0.04, 1.5 + noise(7911 + i) * 0.05], [b - 0.03, n0 - 0.04, 2.05], [panes[i] + 0.03, n0 - 0.04, 2.05]])).join(''), NOREN)
  c.put(z + 0.35, panes.slice(1).map((b, i) => dot(F((panes[i] + b) / 2, n0 - 0.04, 1.76), 1.9, 1.9)).join(''), 'none', pen('#F4F0E6', 0.5))
  c.put(z + 0.35, panes.slice(1).map((b, i) => fleck(F((panes[i] + b) / 2, n0 - 0.04, 1.76))).join(''), 'none', pen('#F4F0E6', 1.2))
  // Lanterna de papel (chōchin) vermelha pendurada no canto oeste.
  c.put(z + 0.36, dot(F(w1 + 0.05, n0 - 0.35, 1.72), 2.4, 3.3), RED)
  c.put(z + 0.37, dot(F(w1 + 0.05, n0 - 0.35, 1.72), 1.2, 2.2), '#FF9A5A', { o: 0.6 })
  c.put(z + 0.38, [1.47, 1.97].map((h) => edge([[w1 - 0.1, n0 - 0.35, h], [w1 + 0.2, n0 - 0.35, h]])).join('') + edge([[w1 + 0.05, n0 - 0.35, 1.97], [w1 + 0.05, n0 - 0.35, 2.3]]), 'none', pen('#1E1A18', 0.7))
  // Telhado: a água do sul com as telhas, a cumeeira com a telha de ponta (onigawara) e as tábuas da empena.
  const [e0, e1, es, eh] = [w0 - 0.45, w1 + 0.45, n0 - 0.6, eave - 0.14]
  c.put(z + 0.4, face([[e0, es, eh], [e0, mid, ridge], [e0, n1 + 0.6, eh], [e0, n1 + 0.6, eh - 0.12], [e0, mid, ridge - 0.14], [e0, es, eh - 0.12]]), WOOD_DARK)
  c.put(z + 0.41, face([[e0, es, eh], [e1, es, eh], [e1, mid, ridge], [e0, mid, ridge]]), TILE)
  c.put(z + 0.42, span(e0, e1, 20).map((w) => edge([[w, es, eh], [w, mid, ridge]])).join(''), 'none', pen(TILE_LIGHT, 0.45, 0.55))
  c.put(z + 0.43, span(0, 1, 6).slice(1, -1).map((t) => edge([[e0, lerp(es, mid, t), lerp(eh, ridge, t)], [e1, lerp(es, mid, t), lerp(eh, ridge, t)]])).join(''), 'none', pen(SHADOW, 0.35, 0.5))
  c.put(z + 0.44, edge([[e0, es, eh - 0.05], [e1, es, eh - 0.05]]), 'none', pen(tone(TILE, 0.55), 1.4))
  c.put(z + 0.45, span(e0, e1, 20).map((w) => fleck(F(w, es, eh - 0.05))).join(''), 'none', pen(TILE_LIGHT, 0.9))
  box(c, z + 0.46, [e0 + 0.1, e1 - 0.1], [mid - 0.12, mid + 0.12], [ridge - 0.04, ridge + 0.18], [TILE_LIGHT, TILE, tone(TILE, 0.7)])
  c.put(z + 0.47, blob(F(e0 + 0.05, mid, ridge + 0.2), 1.6, 2, 7950, 0.3), tone(TILE, 0.8))
  c.put(z + 0.48, span(0, 1, 7).map((t, i) => blob(F(lerp(e0, e1, t), es + 0.3 + noise(7960 + i) * 0.5, eh + 0.15), 2.5 + noise(7961 + i) * 2.5, 0.9, 7962 + i, 0.6)).join(''), MOSS_DARK, { o: 0.65 })
  litter(c, z + 0.49, Array.from({ length: 14 }, (_, i) => F(lerp(e0, e1, noise(7970 + i)), lerp(es, mid, noise(7971 + i * 3)), lerp(eh, ridge, noise(7971 + i * 3)) + 0.02)), 7980)
  c.put(z + 0.5, face([[e0, es + 0.04, eh + 0.07], [e1, es + 0.04, eh + 0.07], [e1, mid, ridge + 0.22], [e0, mid, ridge + 0.22]]), SNOW, { on: [3] })
  c.put(z + 0.51, face([[e0, es + 0.04, eh + 0.07], [e1, es + 0.04, eh + 0.07], [e1, es + 0.5, eh + 0.24], [e0, es + 0.5, eh + 0.24]]), SNOW_SHADE, { on: [3], o: 0.6 })
  c.put(z + 0.52, span(e0, e1, 22).filter((_, i) => noise(7990 + i) < 0.55).map((w, i) => {
    const [x, y] = F(w, es, eh - 0.1)
    return `M${num(x - 0.7)} ${num(y)}L${num(x)} ${num(y + 2 + noise(7991 + i) * 3.5)}L${num(x + 0.7)} ${num(y)}Z`
  }).join(''), ICE, { on: [3], o: 0.9 })

  // Guarda-sol nodate-gasa: o cabo de bambu atrás dos bancos e a copa vermelha de varetas, vista um pouco de cima.
  const [uw, un, uh, ur] = [-15.45, -14.1, 2.25, 1.2]
  const rim = span(0, 1, 20).map((t): V3 => [uw + Math.cos(t * 2 * Math.PI) * ur, un + Math.sin(t * 2 * Math.PI) * ur, uh])
  c.put(z + 0.6, edge([[uw, un, 0], [uw, un, uh + 0.4]]), 'none', pen('#B8A868', 1))
  c.put(z + 0.61, face(rim), tone(FELT, 0.6))
  c.put(z + 0.62, rim.slice(1).map((p, i) => face([rim[i], p, [uw, un, uh + 0.45]])).join(''), FELT)
  c.put(z + 0.63, rim.map((p) => edge([p, [uw, un, uh + 0.45]])).join(''), 'none', pen(tone(FELT, 0.65), 0.3, 0.8))
  c.put(z + 0.64, edge(rim.filter(([, n]) => n <= un + 0.2)), 'none', pen('#F4E8D0', 0.5, 0.9))
  c.put(z + 0.65, rim.filter((_, i) => i > 10).map((p, i, list) => (i ? face([list[i - 1], p, [uw, un, uh + 0.52]]) : '')).join(''), SNOW, { on: [3], o: 0.95 })
  // Bancos: o estrado de madeira e o feltro vermelho (himōsen) que pende na frente; a bandeja com o chá e os dango.
  BENCHES.forEach(([b0, b1], i) => {
    c.put(z + 0.7, [b0 + 0.12, b1 - 0.12].map((w) => edge([[w, BENCH_N[0] + 0.05, 0], [w, BENCH_N[0] + 0.05, 0.36]]) + edge([[w, BENCH_N[1] - 0.05, 0], [w, BENCH_N[1] - 0.05, 0.36]])).join(''), 'none', pen(WOOD_DARK, 0.9))
    box(c, z + 0.71, [b0, b1], BENCH_N, [0.34, 0.42], [FELT, tone(FELT, 0.82), tone(FELT, 0.66)])
    c.put(z + 0.72, face([[b0 + 0.1, BENCH_N[0], 0.16], [b1 - 0.1, BENCH_N[0], 0.16], [b1 - 0.1, BENCH_N[0], 0.36], [b0 + 0.1, BENCH_N[0], 0.36]]), tone(FELT, 0.82))
    c.put(z + 0.73, dot(F(lerp(b0, b1, 0.5), -14.65, 0.44), 2.6, 0.9), '#3A2A22')
    c.put(z + 0.74, [-0.12, 0.1].map((u) => dot(F(lerp(b0, b1, 0.5) + u, -14.65, 0.47), 0.7, 0.5)).join(''), i ? '#F4F0E0' : '#9CBC6C')
    c.put(z + 0.75, blob(F(b0 + 0.3, -14.6, 0.45), 3, 0.8, 8000 + i, 0.5), SNOW, { on: [3], o: i ? 0.9 : 0 })
  })
  // Braseiro com a chaleira de ferro (de onde sobe o vapor no inverno) e a placa do cardápio em cavalete.
  box(c, z + 0.8, [KETTLE[0] - 0.25, KETTLE[0] + 0.25], [KETTLE[1] - 0.2, KETTLE[1] + 0.2], [0, 0.45], WOOD)
  c.put(z + 0.81, dot(F(KETTLE[0], KETTLE[1], 0.6), 2.2, 1.7), '#26221E')
  c.put(z + 0.82, `M${pt(F(KETTLE[0] + 0.16, KETTLE[1], 0.62))}q0 -4 ${num(-3.4)} -0.4`, 'none', pen('#26221E', 0.5))
  c.put(z + 0.82, fleck(F(KETTLE[0], KETTLE[1], 0.46)), 'none', pen('#FF8A3A', 1.6, 0.9))
  const sign = fig(F(-12.6, -14.6), M)
  c.put(z + 0.83, shapeOf(sign, [[-0.25, 0], [-0.18, 0.75], [0.18, 0.75], [0.25, 0]]), '#2E3A34')
  c.put(z + 0.84, glyphs((a, b) => sign.at(a, 0.58 + b), 3, 0.17, 8010), 'none', pen('#F4F0E0', 0.3, 0.9))
}
// Chaleira do braseiro (w, n), ao lado do balcão.
const KETTLE: Pt = [-14.4, -13.45]

/*
 * Os dois terraços. O de cima (FLOOR_A, em w, n) vai do pé do muro e da escada até a beira TERRACE, onde o muro de
 * arrimo desce DROP metros até o caminho de baixo (FLOOR_B), que sai do quadro por baixo; uma escada curta (STEP_W) liga
 * os dois. Os contornos passam um pouco da zona da clareira: as moitas das bordas e as copas dos vizinhos cobrem.
 */
const TERRACE = -19.2
const FLOOR_A: Pt[] = [[6.5, -10], [-1.5, -10], [-1.5, -6], [-6, -6], [-9, -7.5], [-16, -7.5], [-23, TERRACE], [1.05, TERRACE]]
const FLOOR_B: Pt[] = [[1.05, TERRACE], [-23, TERRACE], [-25.4, -23.2], [-8.67, -35.5]]
const STEP_W = [-10.4, -8.2]
const [STEP_RISE, STEP_RUN, STEP_COUNT] = [DROP / 10, 0.27, 10]
// Sorteia pontos de um piso: x de tela entre x0 e x1 na fiada n.
const strew = (count: number, seed: number, [n0, n1]: number[], [x0, x1]: number[], h = 0) =>
  Array.from({ length: count }, (_, i) => {
    const n = lerp(n0, n1, noise(seed + i * 3))
    return F((790 + 6.2 * n - lerp(x0, x1, noise(seed + i * 5))) / 10.4, n, h)
  })
// Trilhas pisadas na neve do terraço de cima (em w, n): do pé da escada à fila, à plataforma, à casa de chá e à descida.
const TRAILS: Pt[][] = [
  [[-3.5, -6.3], [-5.6, -8.5], [-6.2, -12.6], [-6.4, -15], [-12.3, -15.2], [-12.4, -17.5], [-7, -17.4]],
  [[-6.2, -12.6], [-5.4, -12.3]], [[-6.4, -15], [-9.3, -18.9]], [[-12.4, -15.4], [-14.5, -15.4], [-17, -15.6]], [[2, -17.9], [-5, -17.6], [-6.6, -17.5]],
]

const SCENE = (() => {
  const c = sheet()
  // Fundo da clareira: a terra escura debaixo das árvores e as moitas que fazem a borda de cima, contra as copas do vale.
  c.put(0, poly([[656, 566], [912, 562], [912, 672], [656, 652]]), ['#3A4A34', '#2C4028', '#44402C', '#4A4E48'])
  span(660, 908, 22).forEach((x, i) => bush(c, 0.1 + i * 0.001, [x, 574 + noise(100 + i) * 6], 9 + noise(110 + i) * 5, 120 + i * 3, ['aoki', 'satsuki', 'dodan'][i % 3]))
  span(820, 906, 9).forEach((x, i) => bush(c, 0.2 + i * 0.001, [x + noise(150 + i) * 6, 590 + (i % 3) * 9], 8 + noise(160 + i) * 4, 170 + i * 3, ['dodan', 'satsuki', 'aoki'][i % 3]))

  // Piso de lajes do terraço de cima, com o que a estação deixa nele, as poças e a neve com as trilhas.
  paving(c, 1, 0, FLOOR_A, 200, 0.6, CUT)
  c.put(1.1, poly(FLOOR_A.map(([w, n]) => F(w, n))), '@kz-otowa-floor')
  const puddles = [F(-4.6, -17.2), F(-9.5, -12.4), F(-1.2, -18.1), F(-13.2, -16.6), F(-8.2, -22, -DROP), F(-3.2, -25, -DROP)]
  c.put(1.2, puddles.map((p, i) => blob(p, 5 + noise(210 + i) * 4, 1 + noise(211 + i) * 0.5, 212 + i, 0.5)).join(''), WET, { o: 0.6 })
  c.put(1.21, puddles.map((p, i) => blob(p, 3.6 + noise(210 + i) * 3, 0.7, 213 + i, 0.5)).join(''), PALETTE.skyLow, { o: 0.75, on: [0, 1, 2] })
  c.put(1.21, puddles.map((p, i) => blob(p, 4 + noise(210 + i) * 3, 0.8, 213 + i, 0.5)).join(''), ICE, { on: [3] })
  litter(c, 1.3, strew(130, 220, [-7.8, TERRACE + 0.2], [668, 900]), 230)
  c.put(1.4, poly(FLOOR_A.map(([w, n]) => F(w, n))), SNOW, { on: [3], o: 0.92 })
  c.put(1.41, strew(26, 240, [-8, TERRACE + 0.4], [670, 900]).map((p, i) => blob(p, 6 + noise(241 + i) * 8, 1 + noise(242 + i), 243 + i, 0.5)).join(''), SNOW_SHADE, { on: [3], o: 0.55 })
  c.put(1.42, TRAILS.map((t) => line(t.map(([w, n]) => F(w, n)))).join(''), 'none', pen(WET, 2.6, 0.35, [3]))
  c.put(1.43, TRAILS.map((t) => line(t.map(([w, n]) => F(w, n)))).join(''), 'none', pen(tone(PALETTE.stone, 1.05), 1.3, 0.6, [3]))

  stairs(c, 2)
  cascade(c, 6)
  rack(c, 12)
  lantern(c, 13, F(POND.w0 - 0.7, POND.n0 + 0.2), M, 300)
  lantern(c, 13.2, F(POND.w1 + 0.9, POND.n0 + 1.2), M, 310)
  board(c, 14, F(-7.4, -9.2), M, 320)
  emaRack(c, 14.2, F(-10.6, -9.4), 350)
  censer(c, 14.3)
  maple(c, 14.4, [884, 600], 11, 360)
  maple(c, 14.41, [668, 600], 9, 370)
  mast(c, 14.5, NOBORI[0])
  teaHouse(c, 15)
  mast(c, 16.9, NOBORI[1])
  bush(c, 17, F(-18.6, -14.6), 7, 330, 'satsuki')
  bush(c, 17.1, F(-19.8, -16.4), 8, 340, 'dodan')

  // Muro de arrimo entre os terraços: a face sul de pedra bruta, a capa de pedra na beira e samambaias no pé.
  masonry(c, 18, (u, v) => F(u, TERRACE, v - DROP), [-23.5, 1.3], () => 0, () => DROP, 400, 0.44)
  c.put(18.1, face([[-23.5, TERRACE, 0], [1.3, TERRACE, 0], [1.3, TERRACE + 0.35, 0], [-23.5, TERRACE + 0.35, 0]]), CUT[0])
  c.put(18.11, edge([[-23.5, TERRACE, -0.02], [1.3, TERRACE, -0.02]]), 'none', pen(JOINT, 0.5, 0.6))
  c.put(18.12, face([[-23.5, TERRACE, 0.03], [1.3, TERRACE, 0.03], [1.3, TERRACE + 0.35, 0.06], [-23.5, TERRACE + 0.35, 0.06]]), SNOW, { on: [3] })
  c.put(18.13, face([[-23.5, TERRACE, -DROP], [1.3, TERRACE, -DROP], [1.3, TERRACE, 0], [-23.5, TERRACE, 0]]), '@kz-otowa-wall')
  paving(c, 19, -DROP, FLOOR_B, 500, 0.9, [tone(PALETTE.stone, 1.08), tone(PALETTE.stone, 0.94), tone(PALETTE.stone, 0.76)])
  litter(c, 19.3, strew(90, 520, [TERRACE - 0.4, -31], [664, 900], -DROP), 530)
  c.put(19.4, poly(FLOOR_B.map(([w, n]) => F(w, n, -DROP))), SNOW, { on: [3], o: 0.92 })
  c.put(19.41, line([[-1.5, -23.4], [-12, -23.4], [-24, -22.6]].map(([w, n]) => F(w, n, -DROP))) + line([[-9.3, -22], [-9.6, -23.4]].map(([w, n]) => F(w, n, -DROP))), 'none', pen(WET, 2.8, 0.35, [3]))
  c.put(19.42, line([[-1.5, -23.4], [-12, -23.4], [-24, -22.6]].map(([w, n]) => F(w, n, -DROP))), 'none', pen(tone(PALETTE.stone, 1.05), 1.4, 0.6, [3]))
  span(-22, 0.5, 15).forEach((w, i) => fern(c, 19.5, F(w + noise(540 + i), TERRACE - 0.1, -DROP + 0.05), 3.5 + noise(541 + i) * 2.5, 542 + i))
  // Escada entre os terraços: dez degraus de pedra saindo do muro, com a neve nos pisos e a trilha no meio.
  for (let k = 0; k < STEP_COUNT; k++) {
    box(c, 20 + k * 0.01, STEP_W, [TERRACE - (k + 1) * STEP_RUN, TERRACE - k * STEP_RUN], [-DROP, -(k + 1) * STEP_RISE], CUT)
    c.put(20.2, edge([[STEP_W[0] + 0.05, TERRACE - (k + 0.5) * STEP_RUN, -(k + 1) * STEP_RISE], [STEP_W[0] + 0.6, TERRACE - (k + 0.5) * STEP_RUN, -(k + 1) * STEP_RISE]]) +
      edge([[STEP_W[1] - 0.6, TERRACE - (k + 0.5) * STEP_RUN, -(k + 1) * STEP_RISE], [STEP_W[1] - 0.05, TERRACE - (k + 0.5) * STEP_RUN, -(k + 1) * STEP_RISE]]), 'none', pen(SNOW, 1.5, 1, [3]))
  }
  // No caminho de baixo: a lanterna grande, o marco de pedra com o nome da cascata gravado, mastros e a seta do percurso.
  lantern(c, 21, F(-1.8, -20.6, -DROP), M * 1.25, 600)
  lantern(c, 21.1, F(-11.4, -20, -DROP), M, 610)
  const marker = fig(F(-7, -20.2, -DROP), M)
  c.put(21.2, shapeOf(marker, [[-0.32, 0], [0.32, 0], [0.26, 0.16], [-0.26, 0.16]]) + shapeOf(marker, [[-0.2, 0.16], [0.2, 0.16], [0.17, 1.55], [0, 1.68], [-0.17, 1.55]]), CUT[1])
  c.put(21.21, shapeOf(marker, [[0.06, 0.16], [0.2, 0.16], [0.17, 1.55], [0, 1.68], [0.06, 1.6]]), SHADOW, { o: 0.22 })
  c.put(21.22, glyphs((a, b) => marker.at(a - 0.04, 1.36 + b), 4, 0.27, 620), 'none', pen(JOINT, 0.45, 0.85))
  c.put(21.23, blob(marker.at(-0.1, 0.12), 3.4, 1, 621, 0.6), MOSS_DARK)
  c.put(21.24, shapeOf(marker, [[-0.18, 1.56], [0, 1.72], [0.18, 1.56], [0, 1.62]]), SNOW, { on: [3] })
  NOBORI.slice(2).forEach((p, i) => mast(c, 21.3 + i * 0.01, p))
  board(c, 21.5, F(-13.6, -19.9, -DROP), M * 0.8, 630, 0.4)
  // Moitas das bordas da esquerda e de baixo, por onde a clareira se junta ao vale e ao primeiro plano.
  span(586, 706, 11).forEach((y, i) => bush(c, 22 + i * 0.001, [662 + noise(700 + i) * 8, y], 9 + noise(710 + i) * 5, 720 + i * 3, ['satsuki', 'aoki', 'dodan'][i % 3]))
  span(690, 906, 15).forEach((x, i) => bush(c, 22.1 + i * 0.001, [x, 716 + noise(750 + i) * 4], 8 + noise(760 + i) * 5, 770 + i * 3, ['aoki', 'satsuki', 'dodan'][i % 3]))
  return c.take()
})()

const hue = (t: Tone | undefined, s: Season, url: (name: string) => string) => (Array.isArray(t) ? t[s] : t?.startsWith('@') ? url(t.slice(1)) : t)
function Paint({ ink: { d, fill, o = 1, stroke, w, on: when }, s }: { ink: Ink; s: Season }) {
  const def = useDef()
  return <path d={d} fill={hue(fill, s, def.url)} stroke={hue(stroke, s, def.url)} strokeWidth={w} opacity={o * (when ? on(s, ...when) : 1)} />
}
function Pieces({ list, s }: { list: Piece[]; s: Season }) {
  return (
    <>
      {list.map((p, i) =>
        'fx' in p ? (
          <g key={i} transform={`translate(${pt(p.at)})`}>
            <g className={p.fx ? `kz-otowa-${p.fx}` : undefined} style={p.style}>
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

export function Otowa({ s }: { s: Season }) {
  const def = useDef()
  const [x, y] = F(0, POND.n1, POND.level)
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <defs>
        {/* Sombra das árvores no fundo do terraço, que clareia para a beira. */}
        <linearGradient id={def.id('kz-otowa-floor')} gradientUnits="userSpaceOnUse" x1={0} y1={596} x2={0} y2={660}>
          <stop offset={0} stopColor={SHADOW[s]} stopOpacity={0.42} />
          <stop offset={1} stopColor={SHADOW[s]} stopOpacity={0} />
        </linearGradient>
        {/* Muros de arrimo: mais escuros e úmidos para o pé. */}
        <linearGradient id={def.id('kz-otowa-wall')} x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor={PALETTE.light[s]} stopOpacity={0.12} />
          <stop offset={1} stopColor={SHADOW[s]} stopOpacity={0.4} />
        </linearGradient>
        {/* Tanque: fundo escuro junto da plataforma (onde os fios caem) e o céu refletido na frente. */}
        <linearGradient id={def.id('kz-otowa-water')} gradientUnits="userSpaceOnUse" x1={x} y1={y - 2} x2={x - 18} y2={y + 12}>
          <stop offset={0} stopColor="#0E2428" stopOpacity={0.85} />
          <stop offset={0.6} stopColor="#16343A" stopOpacity={0.45} />
          <stop offset={1} stopColor={PALETTE.skyLow[s]} stopOpacity={0.3} />
        </linearGradient>
        <radialGradient id={def.id('kz-otowa-shop')} cx={0.5} cy={0.35} r={0.6}>
          <stop offset={0} stopColor={GLOW} stopOpacity={0.5} />
          <stop offset={1} stopColor={GLOW} stopOpacity={0} />
        </radialGradient>
      </defs>
      {SCENE.map((ink, i) => <Paint key={i} ink={ink} s={s} />)}
      {[PILLARS, RAIL, ...ROPES].map((list, k) => <Pieces key={k} list={list} s={s} />)}
    </g>
  )
}

/*
 * Gente. Cada figura é desenhada de frente em metros (pés em base), com a cabeça, o cabelo ou o chapéu, o tronco, os
 * braços, as pernas e o que carrega; face diz para onde olha (f para cá, b de costas, l e r de perfil). Tipos: kimono
 * (quimono alugado, de obi largo e mangas compridas), haori (homem de quimono escuro), boy e girl (uniforme escolar:
 * gakuran e marinheiro), tour (turista) e kid (criança). A roupa troca de cor com a estação, e algumas peças só existem
 * numa delas: manga curta e bermuda, chapéu de palha e guarda-sol no verão; casaco comprido, cachecol, gorro, estola e
 * o guarda-chuva de papel (wagasa) no inverno.
 */
type Kind = 'kimono' | 'haori' | 'boy' | 'girl' | 'tour' | 'kid'
type Who = { kind: Kind; face: 'f' | 'b' | 'l' | 'r'; n: number; size?: number; pose?: string; bag?: 'pack' | 'tote'; cover?: boolean; gait?: 'knee' | 'stride'; aim?: Pt }
const SKIN = ['#F2D4B6', '#EAC29E', '#DDAE86', '#CC9870', '#F0CCA8']
const HAIR = ['#1A1614', '#241C18', '#2E221A', '#1A1614', '#3A2A1E']
const HAIR_ANY = [...HAIR, '#6A4A30', '#C8A860', '#B6B2AA', '#8A4A2A']
const WEAR: Record<Kind, string[][]> = {
  kimono: [
    ['#F2B8C8', '#C6DCA6', '#D8C6EA', '#F6E6C0', '#A8D0E0'], ['#F4F4EC', '#2E4A8A', '#A8D4EA', '#F6E890', '#E8F0F4'],
    ['#B8322A', '#D09A2E', '#D8703A', '#6E3A6A', '#6E7A3A'], ['#A8242E', '#2A3A6A', '#5A2E6A', '#2E5A46', '#C8A040'],
  ],
  haori: [['#5E6A7E', '#6E6A5E', '#44506A'], ['#C8CCD0', '#8A9AA8', '#E0DCCC'], ['#4E463E', '#5A4E6A', '#3E4A44'], ['#2A2E3A', '#3A3632', '#34404E']],
  boy: [['#1E1E24'], ['#F4F4F0'], ['#1E1E24'], ['#2A3048', '#3A3A40', '#8A7250']],
  girl: [['#232A48'], ['#F6F6F2'], ['#232A48'], ['#2A3048', '#B89A6A', '#6A6E78']],
  tour: [
    ['#F2C6CE', '#B6CCE6', '#F2ECDC', '#C6D8A6', '#5E7498', '#DCC6A2', '#FFFFFF'], ['#FFFFFF', '#F4DE7A', '#8AC4EA', '#F28E7C', '#2E4068', '#A8DABC', '#E86A8A'],
    ['#C8922E', '#7E3A30', '#6C6A3C', '#C8A27C', '#4A4A54', '#A0522E', '#3E5A48'], ['#2A2A30', '#3A4668', '#8E2A2E', '#8A8A88', '#DCD0B8', '#4C5C48', '#C8C2B4'],
  ],
  kid: [['#F4D84A', '#F28E9C', '#8AC8EA'], ['#FFFFFF', '#F4A83A', '#7ADABC'], ['#D8522E', '#E8B43A', '#5A8A6A'], ['#E8483A', '#3A6AC8', '#F4C83A']],
}
const OBI = [['#D8B24A', '#E8E0D0', '#7AA86A'], ['#D84A4A', '#F4D05A', '#3A5A9A'], ['#2E2A3A', '#D8C07A', '#8A2E2A'], ['#E0C060', '#F0E8DC', '#8A1E2A']]
const MOTIF = ['#FFFFFF', '#F6D878', '#F6B8C8', '#B8E0F0']
const PANTS = ['#2A3048', '#3A3A40', '#5E5648', '#C8BCA0', '#1E2230', '#44506A']
const SHOES = ['#F4F4F0', '#2A2A2E', '#6A4A30', '#C83A3A']
const SCARF = ['#C8302E', '#E8E2D4', '#3E5070', '#B89A5A', '#4E7A5A']
const BAGS = ['#2E3A5A', '#8A2E2A', '#3A3A3A', '#C8A040', '#4E6A4A', '#D8D0C0']
const PARASOL = ['#F6F4EE', '#2E3A60', '#EAA4B4', '#E8D8A8']
const WAGASA = ['#B8242A', '#5A2E7A', '#2A3A6A', '#C86A1E']
// Camadas de uma figura.
const L = { hairBack: 0, bagBack: 1, leg: 2, arm: 3, body: 4, detail: 5, obi: 6, bag: 7, child: 7.5, raised: 8, neck: 9, scarf: 9.5, head: 10, hair: 11, hat: 12, prop: 13, cover: 14 }
// Cotovelo e mão de cada pose, relativos ao ombro (u para fora do corpo, v para cima).
const ARM: Record<string, (sd: number) => Pt[]> = {
  rest: () => [[0.03, -0.25], [0.01, -0.47]],
  robe: () => [[0.02, -0.24], [-0.13, -0.36]],
  lap: () => [[0.02, -0.25], [-0.1, -0.4]],
  photo: () => [[0.04, -0.1], [-0.1, 0.28]],
  point: (sd) => (sd > 0 ? [[0.14, 0.06], [0.27, 0.22]] : ARM.rest(sd)),
  carry: (sd) => (sd > 0 ? [[0.07, -0.22], [-0.09, -0.2]] : ARM.rest(sd)),
  hold: () => [[0.04, -0.2], [-0.03, -0.06]],
  wave: () => [[0.12, -0.06], [0.16, 0.26]],
  sip: () => [[0.04, -0.22], [-0.09, -0.02]],
}

function person(base: Pt, { kind, face, n, size = 1, pose, bag, cover, gait, aim }: Who): Piece[] {
  const c = sheet()
  const f = fig(base, M * size * (0.95 + noise(n) * 0.09))
  const side = face === 'l' ? -1 : face === 'r' ? 1 : 0
  const [back, slim] = [face === 'b', side ? 0.7 : 1]
  const robe = kind === 'kimono' || kind === 'haori'
  const hip = pose === 'sit' || pose === 'sip' ? 0.44 : 0.84
  const [sh, hv] = [hip + 0.5, hip + 0.7]
  const X = (u: number) => u * slim + side * 0.02
  const T = (ps: Pt[]) => shapeOf(f, ps.map(([u, v]): Pt => [X(u), v]))
  const skin = pick(SKIN, n + 1)
  const hair = pick(kind === 'tour' || kind === 'kid' ? HAIR_ANY : HAIR, n + 2)
  const wear = SEASON_LIST.map((s) => pick(WEAR[kind][s], n + 3 + s * 7))
  const fold = tone(wear, 0.72)
  const pants = kind === 'boy' ? '#1E1E24' : pick(PANTS, n + 5)
  const fxs: Fx[] = []

  // Pernas: calça (bermuda no verão), saia e meias da colegial, ou só os pés de tabi e zōri saindo da barra do quimono.
  const legs = [-1, 1].map((sd): Piece[] => {
    const u = X(sd * 0.075)
    const foot: Pt = [u, 0.07]
    const shoe: Ink = { d: oval(f, u + side * 0.03, 0.035, 0.065, 0.04), fill: robe ? '#F4F0E8' : kind === 'girl' ? '#4A2E22' : pick(SHOES, n + 7) }
    if (robe) return [shoe]
    if (kind === 'girl') {
      return [
        { d: bone(f, [u, Math.max(0.2, hip - 0.3)], foot, 0.05, 0.042), fill: skin }, { d: bone(f, [u, 0.3], foot, 0.046, 0.044), fill: ['#F4F4F0', '#F4F4F0', '#232A48', '#232A48'] },
        { d: bone(f, [u, Math.max(0.2, hip - 0.3)], foot, 0.052, 0.044), fill: '#2A2A34', on: [3] }, shoe,
      ]
    }
    const bare: Ink[] = (kind === 'tour' || kind === 'kid') && noise(n + 9) < 0.6 ? [{ d: bone(f, [u, lerp(0.07, hip, 0.5)], foot, 0.05, 0.042), fill: skin, on: [1] }] : []
    return [{ d: bone(f, [u, hip], foot, 0.064, 0.05), fill: pants }, ...bare, shoe]
  })
  const walk = legs.flatMap((pieces, i): Piece[] => (gait && !robe ? [{ fx: gait, at: f.at(X((i * 2 - 1) * 0.075), hip), pieces, style: { animationDelay: `${num(-i * 0.5 - noise(n))}s` } }] : pieces))

  // Tronco e o que cada roupa tem.
  if (robe) {
    c.put(L.body, T([[-0.155, hip + 0.05], [-0.125, 0.07], [0.125, 0.07], [0.155, hip + 0.05]]), wear)
    c.put(L.detail, trace(f, [[X(0.03), hip], [X(-0.05), 0.09]]), 'none', pen(fold, 0.3))
    c.put(L.detail, T([[-0.125, 0.07], [0.125, 0.07], [0.125, 0.11], [-0.125, 0.11]]), kind === 'kimono' ? '#F4E8E0' : fold)
    if (kind === 'kimono') c.put(L.detail, Array.from({ length: 7 }, (_, i) => fleck(f.at(X((noise(n + 20 + i) - 0.5) * 0.22), lerp(0.15, sh - 0.1, noise(n + 30 + i))))).join(''), 'none', pen(pick(MOTIF, n + 6), 0.8, 0.9))
  }
  if (kind === 'girl') {
    c.put(L.body, T([[-0.15, hip + 0.02], [-0.2, hip - 0.36], [0.2, hip - 0.36], [0.15, hip + 0.02]]), '#232A48')
    c.put(L.detail, [-0.1, 0, 0.1].map((u) => trace(f, [[X(u * 0.8), hip - 0.02], [X(u * 1.3), hip - 0.35]])).join(''), 'none', pen('#141A30', 0.3))
  }
  c.put(L.body, T([[-0.15, hip - 0.04], [-0.17, hip + 0.3], [-0.19, sh], [-0.1, sh + 0.08], [0.1, sh + 0.08], [0.19, sh], [0.17, hip + 0.3], [0.15, hip - 0.04]]), wear)
  c.put(L.detail, T([[0.06, hip - 0.04], [0.15, hip - 0.04], [0.17, hip + 0.3], [0.19, sh], [0.1, sh + 0.08]]), '#000000', { o: 0.14 })
  if (!robe) c.put(L.body, T([[-0.17, hip - 0.24], [0.17, hip - 0.24], [0.18, hip + 0.1], [-0.18, hip + 0.1]]), wear, { on: [3] })
  if (kind === 'kimono') {
    const obi = SEASON_LIST.map((s) => pick(OBI[s], n + 11 + s))
    c.put(L.obi, T([[-0.165, hip + 0.14], [0.165, hip + 0.14], [0.17, hip + 0.3], [-0.17, hip + 0.3]]), obi)
    if (back) c.put(L.obi, T([[-0.11, hip + 0.1], [0.11, hip + 0.1], [0.11, hip + 0.38], [-0.11, hip + 0.38]]), tone(obi, 1.12))
    else c.put(L.obi, trace(f, [[X(-0.16), hip + 0.22], [X(0.16), hip + 0.22]]), 'none', pen(tone(obi, 0.7), 0.3))
  }
  if (robe && !back) {
    c.put(L.detail, T([[-0.06, sh + 0.08], [0.06, sh + 0.08], [0, sh - 0.12]]), '#F8F4EC')
    c.put(L.detail, trace(f, [[X(-0.07), sh + 0.08], [X(0.02), sh - 0.14], [X(0.02), hip + 0.3]]), 'none', pen(fold, 0.35))
  }
  if (kind === 'haori') {
    // Haori aberto sobre o quimono: a faixa do meio mais clara, o cordão branco (himo) e o obi baixo.
    if (!back) c.put(L.detail, T([[-0.045, sh + 0.02], [0.045, sh + 0.02], [0.04, hip - 0.02], [-0.04, hip - 0.02]]), tone(wear, 1.35))
    if (!back) c.put(L.obi, fleck(f.at(X(0), hip + 0.3)), 'none', pen('#F4F0E6', 0.9))
    c.put(L.obi, trace(f, [[X(-0.15), hip + 0.03], [X(0.15), hip + 0.03]]), 'none', pen('#1E1A18', 0.6, 0.8))
  }
  if (kind === 'boy' && !back) {
    c.put(L.detail, span(hip + 0.02, sh, 4).map((v) => fleck(f.at(X(0), v))).join(''), 'none', pen('#D8B450', 0.6, 1, [0, 2]))
    c.put(L.detail, T([[-0.05, sh + 0.08], [0.05, sh + 0.08], [0, sh - 0.04]]), '#FFFFFF', { on: [1] })
  }
  if (kind === 'girl') {
    // Gola de marinheiro, branca sobre a blusa azul e azul sobre a blusa branca do verão, e o lenço vermelho.
    const collar = ['#E8E8EE', '#232A48', '#E8E8EE', '#E8E8EE']
    if (back) c.put(L.detail, T([[-0.13, sh + 0.07], [0.13, sh + 0.07], [0.13, sh - 0.13], [-0.13, sh - 0.13]]), collar, { on: [0, 1, 2] })
    else {
      c.put(L.detail, T([[-0.1, sh + 0.08], [0, sh - 0.16], [0.1, sh + 0.08], [0.05, sh + 0.08], [0, sh - 0.06], [-0.05, sh + 0.08]]), collar, { on: [0, 1, 2] })
      c.put(L.obi, fleck(f.at(X(0), sh - 0.17)), 'none', pen('#C8302E', 1, 1, [0, 1, 2]))
    }
  }
  if ((kind === 'tour' || kind === 'kid') && !back) c.put(L.detail, trace(f, [[X(0), sh + 0.06], [X(0), hip - 0.02]]), 'none', pen(fold, 0.3, 0.9, [0, 2, 3]))

  // Braços. O que estende a concha, acena ou leva a xícara à boca vai num grupo que gira no ombro.
  const moving = pose === 'reach' ? -1 : pose === 'wave' || pose === 'sip' ? 1 : 0
  const arm = (to: Sheet, sd: number, name: string, when?: Season[]) => {
    const S: Pt = [X(sd * 0.19), sh - 0.01]
    const cup: Pt = aim ? [(aim[0] - base[0]) / f.k, (base[1] - aim[1]) / f.k] : [0, 0]
    const reach = name === 'reach'
    const H: Pt = reach ? [lerp(S[0], cup[0], 0.42), lerp(S[1], cup[1], 0.42)] : [X(sd * (0.19 + ARM[name](sd)[1][0])), sh - 0.01 + ARM[name](sd)[1][1]]
    const E: Pt = reach ? [lerp(S[0], H[0], 0.5), lerp(S[1], H[1], 0.5) - 0.03] : [X(sd * (0.19 + ARM[name](sd)[0][0])), sh - 0.01 + ARM[name](sd)[0][1]]
    const z = H[1] > sh - 0.22 ? L.raised : L.arm
    to.put(z, bone(f, S, E, 0.052, 0.046) + bone(f, E, H, 0.046, 0.04), wear, { on: when })
    if (robe) to.put(z, shapeOf(f, [S, E, H, [H[0], H[1] - 0.2], [E[0] + sd * 0.02, E[1] - 0.26]]), wear, { on: when })
    else to.put(z + 0.1, bone(f, [lerp(S[0], E[0], 0.6), lerp(S[1], E[1], 0.6)], H, 0.04, 0.034), skin, { on: (when ?? [1]).filter((s) => s === 1) })
    to.put(z + 0.2, oval(f, H[0], H[1], 0.04), skin, { on: when })
    if (reach) {
      // Concha (hishaku) de cabo comprido: o cabo de madeira, o copo de metal e o brilho da água nele.
      to.put(L.prop, line([f.at(H[0] + 0.06, H[1] + 0.02), f.at(cup[0], cup[1])]), 'none', pen('#E8D8A8', 0.75))
      to.put(L.prop + 0.1, oval(f, cup[0], cup[1], 0.075, 0.06), METAL[1])
      to.put(L.prop + 0.2, oval(f, cup[0], cup[1] + 0.02, 0.055, 0.03), '#F4FAFC')
    }
    if (name === 'sip') to.put(L.prop, oval(f, H[0], H[1] + 0.03, 0.04, 0.035), '#F4F0E6')
    if (name === 'photo' && sd > 0) to.put(L.prop, shapeOf(f, [[X(-0.045), H[1] - 0.02], [X(0.045), H[1] - 0.02], [X(0.045), H[1] + 0.12], [X(-0.045), H[1] + 0.12]]), '#1E2026')
    return S
  }
  const calm = pose && ARM[pose] && !moving ? pose : robe ? 'robe' : hip < 0.5 ? 'lap' : 'rest'
  for (const sd of side ? [side] : [-1, 1]) {
    if (sd === moving || (side && moving)) {
      const a = sheet()
      const S = arm(a, sd, pose!)
      fxs.push({ fx: pose!, at: f.at(S[0], S[1]), pieces: a.take(), style: { animationDelay: `${num(-noise(n + 13) * 5)}s` } })
    } else if (cover && sd === 1) {
      arm(c, sd, 'hold', [1, 3])
      arm(c, sd, calm, [0, 2])
    } else arm(c, sd, calm)
  }
  if (kind === 'kimono' && !pose && !back) {
    // Bolsinha de cordão (kinchaku) nas mãos.
    c.put(L.prop, oval(f, X(0), sh - 0.5, 0.055, 0.065), pick(BAGS, n + 15))
    c.put(L.prop, trace(f, [[X(0), sh - 0.44], [X(0), sh - 0.38]]), 'none', pen('#F4E8D0', 0.35))
  }

  // Cabeça: pescoço, rosto, cabelo (coque com enfeite no quimono, comprido ou curto nos outros), olhos.
  c.put(L.neck, bone(f, [X(0), sh + 0.04], [X(0), sh + 0.1], 0.04), skin)
  c.put(L.head, oval(f, X(0) + side * 0.015, hv, 0.095, 0.105), skin)
  const long = kind === 'girl' || (kind === 'tour' && noise(n + 17) < 0.45)
  if (back) c.put(L.hair, oval(f, X(0), hv + 0.012, 0.102, 0.112), hair)
  else if (side) c.put(L.hair, oval(f, -side * 0.035, hv + 0.025, 0.09, 0.095) + oval(f, -side * 0.02, hv + 0.07, 0.1, 0.06), hair)
  else c.put(L.hair, shapeOf(f, [[-0.1, hv - 0.01], [-0.102, hv + 0.06], [-0.06, hv + 0.115], [0.06, hv + 0.115], [0.102, hv + 0.06], [0.1, hv - 0.01], [0.07, hv + 0.05], [0, hv + 0.065], [-0.07, hv + 0.05]]), hair)
  if (long) c.put(back ? L.hair : L.hairBack, T([[-0.105, hv + 0.02], [-0.115, sh - 0.14], [0.115, sh - 0.14], [0.105, hv + 0.02]]), hair)
  if (kind === 'kimono') {
    c.put(L.hair, oval(f, X(0) - side * 0.06, hv + 0.12, 0.06, 0.048), hair)
    c.put(L.hat, fleck(f.at(X(0.05) - side * 0.06, hv + 0.13)), 'none', pen(pick(['#E8483A', '#F6D050', '#F4A8C0', '#FFFFFF'], n + 19), 0.9))
  }
  if (!back) c.put(L.hair, (side ? [side * 0.06] : [-0.04, 0.04]).map((u) => fleck(f.at(u, hv - 0.005))).join(''), 'none', pen('#1E1814', 0.3, 0.85))

  // Chapéus: de palha ou boné no verão, gorro de lã com pompom no inverno; a criança leva o boné amarelo da escola.
  const roll = noise(n + 23)
  if (!robe && kind !== 'boy' && kind !== 'girl') {
    if (roll < 0.4) {
      c.put(L.hat, oval(f, X(0), hv + 0.07, 0.175, 0.05), '#E2C688', { on: [1] })
      c.put(L.hat + 0.1, oval(f, X(0), hv + 0.105, 0.092, 0.06), '#EBD196', { on: [1] })
      c.put(L.hat + 0.2, trace(f, [[X(-0.09), hv + 0.085], [X(0.09), hv + 0.085]]), 'none', pen(pick(['#9A2E2A', '#2A3A5A', '#1E1E1E'], n + 25), 0.4, 1, [1]))
    } else if (roll < 0.65 || kind === 'kid') {
      const cap = kind === 'kid' ? '#F4D84A' : pick(['#2E4068', '#FFFFFF', '#C83A3A', '#3E6A4A'], n + 27)
      c.put(L.hat, oval(f, X(0), hv + 0.075, 0.098, 0.062), cap, { on: kind === 'kid' ? [0, 1, 2] : [1] })
      if (!back) c.put(L.hat + 0.1, oval(f, X(0) + side * 0.07, hv + 0.035, 0.085, 0.024), shade(cap, 0.8), { on: kind === 'kid' ? [0, 1, 2] : [1] })
    }
    if (roll > 0.35) {
      const cap = pick(['#C83A3A', '#ECE6D8', '#3A4A6A', '#5E7A4A', '#D8A040'], n + 29)
      c.put(L.hat, shapeOf(f, [[X(-0.1), hv + 0.02], [X(-0.098), hv + 0.09], [X(-0.05), hv + 0.14], [X(0.05), hv + 0.14], [X(0.098), hv + 0.09], [X(0.1), hv + 0.02]]), cap, { on: [3] })
      c.put(L.hat + 0.1, T([[-0.104, hv + 0.015], [0.104, hv + 0.015], [0.102, hv + 0.05], [-0.102, hv + 0.05]]), shade(cap, 0.84), { on: [3] })
      c.put(L.hat + 0.2, oval(f, X(0), hv + 0.155, 0.032), shade(cap, 1.1), { on: [3] })
    }
  }
  // Agasalho do pescoço: cachecol com a ponta caída (no outono só alguns); no quimono de mulher, a estola branca felpuda.
  if (kind === 'kimono') c.put(L.scarf, blob(f.at(X(0), sh + 0.03), 0.21 * f.k * slim, 0.075 * f.k, n, 0.3), '#F6F2EA', { on: [3] })
  else {
    const scarf = pick(SCARF, n + 31)
    const when: Season[] = noise(n + 33) < 0.35 ? [2, 3] : [3]
    c.put(L.scarf, oval(f, X(0), sh + 0.075, 0.115 * slim, 0.05), scarf, { on: when })
    if (!back) c.put(L.scarf, T([[0.02, sh + 0.06], [0.085, sh + 0.06], [0.095, sh - 0.2], [0.04, sh - 0.2]]), shade(scarf, 0.88), { on: when })
  }

  // Mochila (nas costas de quem está de costas, só as alças de frente) ou bolsa a tiracolo.
  if (bag === 'pack') {
    const color = pick(BAGS, n + 35)
    if (back) {
      c.put(L.bag, T([[-0.12, hip + 0.08], [0.12, hip + 0.08], [0.13, sh - 0.06], [0.09, sh + 0.02], [-0.09, sh + 0.02], [-0.13, sh - 0.06]]), color)
      c.put(L.bag + 0.1, T([[-0.08, hip + 0.12], [0.08, hip + 0.12], [0.08, hip + 0.27], [-0.08, hip + 0.27]]), shade(color, 0.8))
    } else if (side) c.put(L.bagBack, blob(f.at(-side * 0.13, hip + 0.3), 0.09 * f.k, 0.2 * f.k, n, 0.2), color)
    else {
      c.put(L.bagBack, T([[-0.2, hip + 0.1], [0.2, hip + 0.1], [0.2, sh - 0.04], [-0.2, sh - 0.04]]), color)
      c.put(L.bag, [-0.1, 0.1].map((u) => trace(f, [[u, sh + 0.06], [u * 1.2, hip + 0.22]])).join(''), 'none', pen(shade(color, 0.8), 0.45))
    }
  }
  if (bag === 'tote') {
    const color = kind === 'boy' || kind === 'girl' ? '#232A48' : pick(BAGS, n + 37)
    const sd = side || -1
    c.put(L.bag, shapeOf(f, [[sd * 0.15, hip - 0.14], [sd * 0.29, hip - 0.14], [sd * 0.29, hip + 0.05], [sd * 0.15, hip + 0.05]]), color)
    if (!back) c.put(L.bag, trace(f, [[sd * 0.22, hip + 0.05], [X(-sd * 0.12), sh + 0.04]]), 'none', pen(shade(color, 0.85), 0.35))
  }
  // Criança de colo, sentada no braço: a cabecinha no ombro e o macacão.
  if (pose === 'carry') {
    const romper = SEASON_LIST.map((s) => pick(WEAR.kid[s], n + 41 + s))
    c.put(L.child, blob(f.at(0.15, sh - 0.17), 0.1 * f.k, 0.15 * f.k, n + 43, 0.2), romper)
    c.put(L.child + 0.1, oval(f, 0.17, sh + 0.05, 0.07, 0.075), skin)
    c.put(L.child + 0.2, oval(f, 0.18, sh + 0.085, 0.072, 0.05), hair)
    c.put(L.child + 0.2, oval(f, 0.18, sh + 0.095, 0.078, 0.05), '#F4F0E0', { on: [1, 3] })
  }
  // Guarda-sol de pano no verão; no inverno o wagasa de papel oleado, com o anel branco (janome) e a neve em cima.
  if (cover) {
    const [u0, v0] = [0.12 + side * 0.04, hv + 0.3]
    const dome = (r: number) => `M${pt(f.at(u0 - r, v0))}Q${pt(f.at(u0 - r * 0.6, v0 + r * 0.72))} ${pt(f.at(u0, v0 + r * 0.74))}Q${pt(f.at(u0 + r * 0.6, v0 + r * 0.72))} ${pt(f.at(u0 + r, v0))}Q${pt(f.at(u0, v0 - r * 0.16))} ${pt(f.at(u0 - r, v0))}Z`
    const ribs = (r: number) => span(-0.75, 0.75, 4).map((t) => trace(f, [[u0, v0 + r * 0.74], [u0 + r * t, v0 - r * 0.08 * (1 - Math.abs(t))]])).join('')
    const [sun, rain] = [pick(PARASOL, n + 45), pick(WAGASA, n + 47)]
    c.put(L.cover, trace(f, [[u0, sh - 0.07], [u0, v0 + 0.3]]), 'none', pen('#3A2E26', 0.4, 1, [1, 3]))
    c.put(L.cover + 0.1, dome(0.42), sun, { on: [1] })
    c.put(L.cover + 0.2, ribs(0.42), 'none', pen(shade(sun, 0.78), 0.3, 0.9, [1]))
    c.put(L.cover + 0.1, dome(0.5), rain, { on: [3] })
    c.put(L.cover + 0.2, ribs(0.5), 'none', pen(shade(rain, 0.7), 0.3, 0.9, [3]))
    c.put(L.cover + 0.3, `M${pt(f.at(u0 - 0.33, v0 + 0.16))}Q${pt(f.at(u0, v0 + 0.36))} ${pt(f.at(u0 + 0.33, v0 + 0.16))}`, 'none', pen('#F6F0E4', 0.9, 0.9, [3]))
    c.put(L.cover + 0.4, blob(f.at(u0 - 0.04, v0 + 0.33), 0.22 * f.k, 0.06 * f.k, n + 49, 0.4), SNOW, { on: [3] })
  }
  return [...walk, ...c.take(), ...fxs]
}

/*
 * Elenco, de trás para a frente: quem sobe e desce a escada, os três da plataforma (um por fio), as duas fileiras da
 * fila, os fregueses da casa de chá e quem passa no caminho de baixo.
 */
const sec = (t: number) => `${num(t)}s`
const idle = (base: Pt, who: Who): Fx => ({ fx: 'idle', at: base, pieces: person(base, who), style: { animationDelay: sec(-noise(who.n) * 6), animationDuration: sec(3.4 + noise(who.n + 1) * 3) } })
// Pontos por onde passa quem anda na escada, na faixa w: os nós do perfil e a saída para o piso, como variáveis de CSS.
const lane = (w: number, rest: number) => {
  const stops = [...NODES.map(([n, h]) => F(w, n, h)), F(w - 1.4, STAIRS.bottom - 1.9)].map(([x, y]) => `${num(x)}px ${num(y)}px`)
  return { ...Object.fromEntries(stops.map((p, i) => [`--a${i}`, p])), '--rest': stops[rest] } as CSSProperties
}
const climber = (who: Who, up: boolean, k: number, count: number): Fx => ({
  fx: 'climb',
  at: [0, 0],
  style: { ...lane(up ? -2.8 : -4.1, 1 + (k % 4)), animationDuration: sec(up ? 56 : 44), animationDelay: sec(-((k + noise(who.n) * 0.6) / count) * (up ? 56 : 44)), animationDirection: up ? 'reverse' : 'normal' },
  pieces: [{ fx: 'step', at: [0, 0], pieces: person([0, 0], { ...who, face: up ? 'b' : 'f', gait: 'knee' }), style: { animationDelay: sec(-noise(who.n + 3)) } }],
})
const UP: Who[] = [
  { kind: 'tour', face: 'b', n: 901, bag: 'pack' }, { kind: 'kimono', face: 'b', n: 902 },
]
const DOWN: Who[] = [
  { kind: 'girl', face: 'f', n: 911, bag: 'tote' }, { kind: 'haori', face: 'f', n: 914 },
]
const CLIMBERS = [...UP.map((who, k) => climber(who, true, k, UP.length)), ...DOWN.map((who, k) => climber(who, false, k, DOWN.length))]

// Na plataforma: cada um atrás do seu fio, com a concha estendida até ele; mais um à espera na ponta dos degraus.
const DECK_CAST: Fx[] = [
  idle(F(DECK.w0 + 0.45, -12.5, DECK.h), { kind: 'girl', face: 'l', n: 920 }),
  ...([{ kind: 'kimono', face: 'f', n: 921 }, { kind: 'boy', face: 'f', n: 922 }, { kind: 'tour', face: 'f', n: 923, bag: 'pack' }] as Who[])
    .map((who, i): Fx => ({ fx: '', at: [0, 0], pieces: person(F(SPOUTS[i] - 0.3, -12.75, DECK.h), { ...who, pose: 'reach', aim: F(SPOUTS[i], TIP.n, 1.72) }) })),
]
// Fila: a primeira fileira anda para a plataforma (a oeste, à esquerda); a segunda vem atrás dela, depois da volta.
const ROWS: Who[][] = [
  [{ kind: 'kimono', face: 'l', n: 931 }, { kind: 'haori', face: 'l', n: 933 }, { kind: 'girl', face: 'l', n: 934, bag: 'tote' }, { kind: 'tour', face: 'b', n: 937, bag: 'pack', pose: 'photo' }],
  [{ kind: 'tour', face: 'f', n: 941, pose: 'carry' }, { kind: 'kid', face: 'f', n: 942, size: 0.64, pose: 'wave' }],
]
const QUEUE_CAST = ROWS.map((row, k) => row.map((who, i) => idle(F(-7 - i * 0.8 - (k ? 0.3 : 0), QUEUE.rows[k] + (noise(who.n + 5) - 0.5) * 0.5), who)))
// Casa de chá: dois sentados no banco (um leva a xícara à boca) e um freguês de pé no balcão.
const TEA_CAST: Fx[] = [
  idle(F(-16, -13.4), { kind: 'tour', face: 'b', n: 961, bag: 'pack' }),
  { fx: '', at: [0, 0], pieces: person(F(-14.9, -14.95), { kind: 'kimono', face: 'f', n: 962, pose: 'sip' }) },
  { fx: '', at: [0, 0], pieces: person(F(-14.15, -14.95), { kind: 'haori', face: 'f', n: 963, pose: 'sit' }) },
]
// Caminho de baixo: vão e vêm ao longo do muro, de perfil.
const stroller = (who: Who, n: number, k: number, time: number): Fx => {
  const ends = [F(0.5, n, -DROP), F(-22.5, n, -DROP)].map(([x, y]) => `${num(x)}px ${num(y)}px`)
  const right = who.face === 'r'
  return {
    fx: 'stroll',
    at: [0, 0],
    style: { '--p0': ends[right ? 0 : 1], '--p1': ends[right ? 1 : 0], '--rest': `${num(F(-4 - k * 4.5, n, -DROP)[0])}px ${num(F(-4 - k * 4.5, n, -DROP)[1])}px`, animationDuration: sec(time), animationDelay: sec(-noise(who.n) * time) } as CSSProperties,
    pieces: [{ fx: 'step', at: [0, 0], pieces: person([0, 0], { ...who, gait: 'stride' }), style: { animationDelay: sec(-noise(who.n + 3)) } }],
  }
}
const STROLLERS = [
  stroller({ kind: 'kimono', face: 'r', n: 971, cover: true }, -23.2, 0, 62), stroller({ kind: 'haori', face: 'r', n: 972 }, -23.6, 0.2, 62), stroller({ kind: 'tour', face: 'l', n: 973, bag: 'pack' }, -24.4, 1, 48),
]

// Pano da nobori: vermelho, com a faixa de cima mais escura, as presilhas do mastro e as letras brancas em coluna.
const flag = (base: Pt, seed: number): Fx => {
  const [f, c] = [fig(base, M), sheet()]
  c.put(0, shapeOf(f, [[0.05, 0.5], [0.5, 0.5], [0.5, NOBORI_H - 0.04], [0.05, NOBORI_H - 0.04]]), RED)
  c.put(1, shapeOf(f, [[0.05, NOBORI_H - 0.42], [0.5, NOBORI_H - 0.42], [0.5, NOBORI_H - 0.04], [0.05, NOBORI_H - 0.04]]), PALETTE.vermilionDark)
  c.put(2, shapeOf(f, [[0.3, 0.5], [0.5, 0.5], [0.5, NOBORI_H - 0.04], [0.36, NOBORI_H - 0.04]]), '#000000', { o: 0.12 })
  c.put(3, glyphs((a, b) => f.at(0.27 + a, NOBORI_H - 0.66 + b), 6, 0.34, seed), 'none', pen('#FFFFFF', 0.7))
  c.put(4, span(0.6, NOBORI_H - 0.1, 6).map((v) => fleck(f.at(0.04, v))).join('') + [0.2, 0.4].map((u) => fleck(f.at(u, NOBORI_H - 0.03))).join(''), 'none', pen('#F4F0E6', 0.9))
  return { fx: 'flag', at: f.at(0, NOBORI_H), pieces: c.take(), style: { animationDelay: sec(-noise(seed) * 3), animationDuration: sec(2 + noise(seed + 1) * 1.2) } }
}
const FLAGS = NOBORI.map((p, i) => flag(p, 980 + i * 7))

const vars = (v: Record<string, string>) => v as CSSProperties
/*
 * Os três fios da cascata, o que mais importa aqui: cada um é uma coluna branca grossa (núcleo opaco e borda
 * translúcida) da boca da calha até o tanque, lida de longe contra a sombra do alpendre; por ela escorrem traços mais
 * claros, e no pé ficam a espuma, os respingos que saltam e os anéis que se abrem na água.
 */
function Falls({ s }: { s: Season }) {
  return (
    <>
      {SPOUTS.map((w, i) => {
        const [top, end] = [F(w, TIP.n, TIP.h - 0.04), F(w, TIP.n, POND.level)]
        const drop = end[1] - top[1]
        return (
          <g key={i} transform={`translate(${pt(top)})`} fill="none">
            <path d={`M0 0V${num(drop)}`} stroke={PALETTE.foam[s]} strokeWidth={5.2} opacity={0.3} />
            <path d={`M0 0V${num(drop)}`} stroke={PALETTE.foam[s]} strokeWidth={3.2} opacity={0.55} />
            <path className="kz-otowa-stream" d={`M0 0q0.5 ${num(drop / 4)} 0 ${num(drop / 2)}t0 ${num(drop / 2)}`} stroke="#FFFFFF" strokeWidth={1.9} style={{ animationDelay: sec(-i * 0.23) }} />
            {[0, 1, 2, 3, 4].map((k) => (
              <path key={k} className="kz-otowa-drop" d={`M${num((k % 3) - 1)} 0v7`} stroke="#FFFFFF" strokeWidth={1.1} style={vars({ '--fall': `${num(drop - 8)}px`, animationDelay: sec(-k * 0.19 - i * 0.07) })} />
            ))}
            <g transform={`translate(0 ${num(drop)})`}>
              {[0, 1].map((k) => <path key={k} className="kz-otowa-ring" d={dot([0, 0], 5.5, 1.5)} stroke={PALETTE.foam[s]} strokeWidth={0.7} style={{ animationDelay: sec(-k * 1.3 - i * 0.4) }} />)}
              <path className="kz-otowa-splash" d={blob([0, -0.6], 4.6, 2, 990 + i, 0.5)} fill={PALETTE.foam[s]} style={{ animationDelay: sec(-i * 0.3) }} />
              <path className="kz-otowa-splash" d={blob([0.6, -2], 2.6, 1.8, 993 + i, 0.5)} fill="#FFFFFF" style={{ animationDelay: sec(-i * 0.3 - 0.35) }} />
              {[0, 1, 2, 3, 4].map((k) => (
                <path key={k} className="kz-otowa-spray" d="M0 0h.01" stroke="#FFFFFF" strokeWidth={1.2} style={vars({ '--d': `${num((k - 2) * 3.2)}px ${num(-4 - noise(995 + i * 5 + k) * 5)}px`, animationDelay: sec(-k * 0.21 - i * 0.1) })} />
              ))}
            </g>
          </g>
        )
      })}
    </>
  )
}

/*
 * Pardais (suzume) ciscando as migalhas de dango no piso, perto dos bancos e no caminho de baixo: corpo castanho, a
 * barriga clara, o boné ruivo e a mancha preta da face; cada um dá pulinhos e bica o chão no seu tempo.
 */
const SPARROWS: Pt[] = [F(-13.2, -16.4), F(-14.6, -17), F(-16.2, -16.2), F(-3.4, -17.8), F(-5.4, -21.4, -DROP), F(-14.8, -21, -DROP)]
function Sparrow({ at: [x, y], k }: { at: Pt; k: number }) {
  const flip = k % 2 ? -1 : 1
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${flip} 1)`}>
      <g className="kz-otowa-hop" style={{ animationDelay: sec(-noise(1000 + k) * 4), animationDuration: sec(3 + noise(1010 + k) * 2) }}>
        <path d="M-1.6 -0.6l-1.6 -0.5l1.4 1Z" fill="#5E4630" />
        <path d={dot([0, -1], 1.6, 1.1)} fill="#8A6A48" />
        <path d={dot([0.2, -0.6], 1.2, 0.7)} fill="#E6DCC8" />
        <path d="M-0.4 -1.2l-1 0.5M0.2 -1.4l-0.8 0.7" stroke="#3A2A1E" strokeWidth={0.3} fill="none" />
        <g className="kz-otowa-peck" style={{ animationDelay: sec(-noise(1020 + k) * 3) }}>
          <path d={dot([1.3, -1.8], 0.95)} fill="#9A5A38" />
          <path d={dot([1.5, -1.6], 0.5)} fill="#EDE4D2" />
          <path d="M1.5 -1.5h.01" stroke="#1E1814" strokeWidth={0.5} />
          <path d="M2.1 -1.9l0.9 0.3l-0.9 0.3Z" fill="#3A3028" />
        </g>
        <path d="M-0.2 0v0.6M0.5 0v0.6" stroke="#6A4A3A" strokeWidth={0.25} fill="none" />
      </g>
    </g>
  )
}

// Vapor: novelos que sobem e se desfazem, da chaleira do braseiro e das xícaras de quem está no banco.
const STEAM: Pt[] = [F(KETTLE[0], KETTLE[1], 0.8), F(-14.9, -14.95, 1.25), F(-14.15, -14.95, 1.05)]
// Chamas das duas velas do santuário de Fudō.
const FLAMES: Pt[] = [-0.38, 0.38].map((u) => F(FUDO + u, WALL.n, WALL.h + 0.47))

export function OtowaLife({ s }: { s: Season }) {
  return (
    <g className="kz-otowa-life" strokeLinecap="round" strokeLinejoin="round">
      <g className="place-day"><Pieces list={CLIMBERS} s={s} /></g>
      <Pieces list={RAIL} s={s} />
      {FLAMES.map((p, i) => <path key={i} className="kz-otowa-flame" transform={`translate(${pt(p)})`} d="M0 0q-1 -1.4 0 -2.8q1 1.4 0 2.8Z" fill="#FFD060" style={{ animationDelay: sec(-i * 0.4) }} />)}
      <g className="place-day"><Pieces list={DECK_CAST} s={s} /></g>
      <Pieces list={PILLARS} s={s} />
      <Falls s={s} />
      <Pieces list={[FLAGS[0], ...ROPES[0]]} s={s} />
      <g className="place-day"><Pieces list={QUEUE_CAST[0]} s={s} /></g>
      <Pieces list={ROPES[1]} s={s} />
      <g className="place-day"><Pieces list={QUEUE_CAST[1]} s={s} /></g>
      <Pieces list={[...ROPES[2], FLAGS[1]]} s={s} />
      <g className="place-day"><Pieces list={TEA_CAST} s={s} /></g>
      <g opacity={on(s, 3)}>
        {STEAM.flatMap((p, i) => [0, 1, 2].map((k) => (
          <g key={`${i}-${k}`} transform={`translate(${pt(p)})`}>
            <path className="kz-otowa-steam" d={blob([0, 0], i ? 1.2 : 2.2, i ? 1 : 1.8, 996 + i + k, 0.5)} fill="#FFFFFF" style={{ animationDelay: sec(-k * 1.6 - i * 0.7) }} />
          </g>
        )))}
      </g>
      {/* Fumaça do incenso, que sobe em fio o ano inteiro. */}
      {[0, 1, 2].map((k) => (
        <g key={k} transform={`translate(${num(KORO[0])} ${num(KORO[1] - 10.5)})`}>
          <path className="kz-otowa-steam" d={blob([0, 0], 1.1, 1.5, 998 + k, 0.5)} fill="#E8E6EE" style={{ animationDelay: sec(-k * 1.6) }} />
        </g>
      ))}
      <Pieces list={FLAGS.slice(2)} s={s} />
      <g className="place-day">
        {SPARROWS.map((p, k) => <Sparrow key={k} at={p} k={k} />)}
        <Pieces list={STROLLERS} s={s} />
      </g>
    </g>
  )
}
