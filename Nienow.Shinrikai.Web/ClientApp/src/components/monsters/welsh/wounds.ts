import { noise } from '../../battle/art'
import { sheet, type Sprite } from '../parts/sheet'
import { clamp, lerp, RAD } from '../parts/space'
import type { Point } from './bones'
import type { Snap, Wound } from './damage'

/*
 * As feridas são pintadas na própria folha da camada, na pose de repouso: a malha as leva junto quando o corpo se dobra. A brasa
 * vai numa folha à parte, que o palco soma por cima e faz pulsar.
 */
type Pen = CanvasRenderingContext2D
const between = (seed: number, a: number, b: number) => lerp(a, b, noise(seed))

/** Fuso rasgado ao longo do eixo x, com meia largura wide: afina nas pontas e a borda falha onde a escama saiu; em intervalos iguais lia como zíper. */
function furrow(pen: Pen, length: number, wide: number, seed: number, teeth = 1) {
  const side = (sign: number) => Array.from({ length: 13 }, (_, i): Point => {
    const n = seed + sign * 40 + i
    const u = clamp((i + between(n, -0.42, 0.42) * teeth) / 12)
    const swell = Math.sin(Math.PI * u ** 0.75) ** 0.8 * (1 + teeth * between(n * 1.7, -0.42, 0.5))
    return [(u - 0.5) * length, sign * wide * swell + Math.sin(u * 3 + seed) * length * 0.03]
  })
  pen.beginPath()
  ;[...side(-1), ...side(1).reverse()].forEach((p) => pen.lineTo(...p))
  pen.closePath()
}
/** Os três riscos, do meio para os lados, cada um menor e um pouco fora de esquadro. */
function claws(pen: Pen, size: number, seed: number, draw: (length: number, seed: number) => void) {
  ;[0, -1, 1].forEach((n) => {
    pen.save()
    pen.translate(between(seed + n, -0.1, 0.1) * size + n * 0.05 * size, n * 0.23 * size)
    pen.rotate(n * 0.05)
    draw(size * (1 - 0.18 * Math.abs(n)), seed + n * 7)
    pen.restore()
  })
}
const fill = (pen: Pen, color: string) => {
  pen.fillStyle = color
  pen.fill()
}

/** Cor da escama, da quina iluminada e da sombra dela, no vermelho e no ouro. */
const HIDES = { red: ['#7d1a34', '#d0697c', '#2c0712'], gold: ['#94611a', '#eebf63', '#3b2008'] }
/**
 * O risco de uma garra, de fora para dentro: a mancha queimada, a quina da couraça partida, que pega luz de um lado só, o fundo
 * escuro, a carne em fiapos e, na folha da brasa, um veio aceso e falhado lá no fundo.
 */
function rake(pen: Pen, glow: Pen, size: number, seed: number, gold: boolean) {
  const [scale, light, dark] = HIDES[gold ? 'gold' : 'red']
  claws(pen, size, seed, (length, s) => {
    const wide = length * 0.078
    for (const [grow, alpha] of [[2.5, 0.16], [1.9, 0.24], [1.45, 0.4]]) {
      pen.globalAlpha = alpha
      furrow(pen, length * (1 + (grow - 1) * 0.12), wide * grow, s, 0.3)
      fill(pen, '#1a0307')
    }
    pen.globalAlpha = 1
    // Escamas soltas, ainda presas por uma ponta, atravessadas na borda.
    for (let n = 0; n < 4; n++) {
      pen.save()
      pen.translate(between(s + n * 5, -0.4, 0.4) * length, (n % 2 ? 1 : -1) * wide * between(s + n * 9, 0.9, 1.5))
      pen.rotate(between(s + n * 3, -0.9, 0.9) + (n % 2 ? 0.5 : -0.5))
      const r = length * between(s + n * 7, 0.05, 0.1)
      for (const [grow, color] of [[1.22, '#120206'], [1, dark], [0.84, scale]] as const) {
        pen.beginPath()
        pen.moveTo(-1.5 * r * grow, 0.1 * r * grow)
        pen.quadraticCurveTo(-0.6 * r, -0.8 * r * grow, 0.9 * r * grow, -0.55 * r * grow)
        pen.lineTo(1.1 * r * grow, 0.3 * r * grow)
        pen.quadraticCurveTo(-0.2 * r, 0.7 * r * grow, -1.5 * r * grow, 0.1 * r * grow)
        fill(pen, color)
      }
      pen.strokeStyle = light
      pen.lineWidth = r * 0.12
      pen.beginPath()
      pen.moveTo(-1.2 * r, 0)
      pen.quadraticCurveTo(-0.55 * r, -0.62 * r, 0.7 * r, -0.44 * r)
      pen.stroke()
      pen.restore()
    }
    pen.save()
    pen.translate(length * 0.008, wide * 0.16)
    pen.globalAlpha = 0.6
    furrow(pen, length, wide * 1.1, s)
    fill(pen, light)
    pen.restore()
    furrow(pen, length, wide * 1.06, s)
    fill(pen, '#0d0205')
    pen.save()
    pen.clip()
    pen.lineWidth = length * 0.013
    for (let n = 0; n < 30; n++) {
      const x = (n / 29 - 0.5) * length
      const from = n % 2 ? 1 : -1
      pen.strokeStyle = ['#4d0a12', '#7c1519', '#a42c22'][n % 3]
      pen.beginPath()
      pen.moveTo(x, from * wide * 1.3)
      pen.quadraticCurveTo(x + length * 0.02, from * wide * 0.5, x + length * between(s + n, 0.01, 0.05), from * wide * between(s + n * 2, -0.25, 0.45))
      pen.stroke()
    }
    pen.restore()
  })
  claws(glow, size, seed, (length, s) => {
    for (const [wide, alpha, color] of [[0.082, 0.34, '#b3260a'], [0.046, 0.7, '#e8481a'], [0.018, 1, '#ffc070']] as const) {
      glow.globalAlpha = alpha
      furrow(glow, length * 0.84, length * wide, s + 2, 1.4)
      fill(glow, color)
    }
    glow.globalAlpha = 1
  })
}
/** Contorno de pano que cedeu: curvo onde esticou, com um bico só aqui e ali; em estrela lia como explosão de gibi. */
function ragged(pen: Pen, rx: number, ry: number, seed: number) {
  const points = Array.from({ length: 13 }, (_, i): Point => {
    const a = ((i + between(seed + i * 3, -0.3, 0.3)) / 13) * 2 * Math.PI
    const r = noise(seed + i) > 0.72 ? between(seed + i * 5, 1.15, 1.4) : between(seed + i * 5, 0.76, 1)
    return [Math.cos(a) * rx * r, Math.sin(a) * ry * r]
  })
  pen.beginPath()
  points.forEach(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length]
    if (i === 0) pen.moveTo(x, y)
    // A borda cede para dentro entre dois pontos presos.
    pen.quadraticCurveTo(((x + nx) / 2) * 0.9, ((y + ny) / 2) * 0.9, nx, ny)
  })
  pen.closePath()
}
/** Abre o pano de verdade: a borda chamuscada fica, o miolo sai da folha e deixa ver o que está atrás. */
function open(pen: Pen, trace: (grow: number) => void) {
  trace(1.22)
  fill(pen, '#3a0f0a')
  trace(1.1)
  fill(pen, '#c9703a')
  trace(1.05)
  fill(pen, '#1a0605')
  pen.globalCompositeOperation = 'destination-out'
  trace(1)
  fill(pen, '#000')
  pen.globalCompositeOperation = 'source-atop'
}
const rip = (pen: Pen, size: number, seed: number) => claws(pen, size, seed, (length, s) => open(pen, (grow) => furrow(pen, length * lerp(1, grow, 0.3), length * 0.068 * grow ** 1.6, s)))
function hole(pen: Pen, size: number, seed: number) {
  open(pen, (grow) => ragged(pen, size * grow, size * 0.62 * grow, seed))
  // Tiras que ficaram presas na borda de cima.
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * size * 0.36
    pen.globalCompositeOperation = 'source-over'
    pen.beginPath()
    pen.moveTo(x - size * 0.09, -size * 0.6)
    pen.quadraticCurveTo(x + size * 0.04, -size * 0.2, x + size * between(seed + i, -0.12, 0.12), size * between(seed + i * 5, -0.1, 0.34))
    pen.quadraticCurveTo(x + size * 0.12, -size * 0.25, x + size * 0.1, -size * 0.6)
    fill(pen, i % 2 ? '#8a4428' : '#6b2f1e')
  }
  pen.globalCompositeOperation = 'source-atop'
}

const trace = (pen: Pen, points: Point[]) => {
  pen.beginPath()
  points.forEach((p) => pen.lineTo(...p))
  pen.closePath()
}
/** O miolo à mostra na boca da quebra: uma faixa entre a fratura e uma cópia dela recuada para dentro. */
function core(pen: Pen, { line, corners }: Snap, inward: 1 | -1) {
  const [a, b] = [line[0], line[line.length - 1]]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const side = inward * Math.sign((b[0] - a[0]) * (corners[0][1] - a[1]) - (b[1] - a[1]) * (corners[0][0] - a[0]))
  const back = ([x, y]: Point, depth: number): Point => [x - ((b[1] - a[1]) / long) * depth * side, y + ((b[0] - a[0]) / long) * depth * side]
  for (const [depth, color] of [[7, '#2a0f0a'], [5.4, '#8a5a3c'], [3.4, '#caa074'], [1.2, '#f0d9ac']] as const) {
    trace(pen, [...line, ...line.map((p, i) => back(p, depth * (0.75 + 0.25 * (i % 3)))).reverse()])
    fill(pen, color)
  }
}
/** Pinta a ferida n (o número dela dá o sorteio) na folha da camada e na folha da brasa. */
export function wound(pen: Pen, glow: Pen, spec: Wound, n: number) {
  const seed = n * 37 + 11
  pen.globalCompositeOperation = 'source-atop'
  if (spec.kind === 'snap') {
    pen.globalCompositeOperation = 'destination-out'
    trace(pen, [...spec.line, ...spec.corners])
    fill(pen, '#000')
    pen.globalCompositeOperation = 'source-atop'
    core(pen, spec, 1)
    return
  }
  for (const p of [pen, glow]) {
    p.save()
    p.translate(...spec.at)
    p.rotate(spec.turn * RAD)
  }
  if (spec.kind === 'rake') rake(pen, glow, spec.size, seed, spec.gold ?? false)
  else if (spec.kind === 'rip') rip(pen, spec.size, seed)
  else hole(pen, spec.size, seed)
  pen.restore()
  glow.restore()
}

/** O pedaço que a fratura solta, recortado da folha inteira da camada, com o miolo à mostra. */
export function shardOf({ image, box: [left, top, width] }: Sprite, spec: Snap): Sprite {
  const xs = [...spec.line, ...spec.corners].map((p) => p[0])
  const ys = [...spec.line, ...spec.corners].map((p) => p[1])
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y]
  const res = image.width / width
  const cut = sheet(w * res, h * res)
  cut.pen.setTransform(res, 0, 0, res, -x * res, -y * res)
  trace(cut.pen, [...spec.line, ...spec.corners])
  cut.pen.clip()
  cut.pen.drawImage(image, left, top, width, image.height / res)
  cut.pen.globalCompositeOperation = 'source-atop'
  core(cut.pen, spec, -1)
  return { image: cut.image, box: [x, y, w, h] }
}
