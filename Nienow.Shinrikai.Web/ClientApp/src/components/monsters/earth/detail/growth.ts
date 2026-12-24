import { blob, noise } from '../../../battle/art'
import type { Pen, Pt, Stroke } from '../../../scenes/cavern/brush'
import type { Detail } from '.'

/*
 * Pincéis da couraça e do corpo: o que o tempo faz na pedra (racha, lasca, camada, poro, veio) e o que cresce nela (líquen, musgo,
 * cristal). As manchas são chapadas e de quina viva, como o resto do desenho; a luz vem do alto e um pouco da frente (direita).
 */
type Quad = [a: Pt, b: Pt, c: Pt, d: Pt]
export const paint = (...strokes: Stroke[]): Stroke => (pen) => strokes.forEach((stroke) => stroke(pen))
/** Os mesmos traços com menos força, para as peças que ficam na sombra. */
export const dim = (force: number, ...strokes: Stroke[]): Stroke => (pen) => {
  const before = pen.globalAlpha
  pen.globalAlpha = before * force
  paint(...strokes)(pen)
  pen.globalAlpha = before
}
export const piece = (on: Stroke[], over?: Stroke[]): Detail => ({ on: paint(...on), over: over && paint(...over) })

export const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const reach = (a: Pt, angle: number, long: number): Pt => [a[0] + Math.cos(angle) * long, a[1] + Math.sin(angle) * long]
export const moved = (ring: Pt[], x: number, y: number) => ring.map((p): Pt => [p[0] + x, p[1] + y])
/** Arco de a até c, puxado para b. */
export const bow = (a: Pt, b: Pt, c: Pt, steps = 9) => Array.from({ length: steps + 1 }, (_, i) => mix(mix(a, b, i / steps), mix(b, c, i / steps), i / steps))
/** Ponto na fração t da linha, com a direção do trecho. */
export function along(points: Pt[], t: number): [at: Pt, angle: number] {
  const i = Math.min(points.length - 2, Math.floor(t * (points.length - 1)))
  const [a, b] = [points[i], points[i + 1]]
  return [mix(a, b, t * (points.length - 1) - i), Math.atan2(b[1] - a[1], b[0] - a[0])]
}
export function fill(pen: Pen, color: string, ...rings: Pt[][]) {
  pen.fillStyle = color
  pen.beginPath()
  for (const ring of rings) {
    ring.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)))
    pen.closePath()
  }
  pen.fill()
}
/** Traço repetido em muitas peças (os gomos de um membro, as pregas da barriga): o caminho é montado uma vez e guardado. */
export function etch(color: string, make: () => Pt[][]): Stroke {
  let path: Path2D | undefined
  return (pen) => {
    path ??= make().reduce((all, ring) => {
      ring.forEach(([x, y], i) => (i ? all.lineTo(x, y) : all.moveTo(x, y)))
      all.closePath()
      return all
    }, new Path2D())
    pen.fillStyle = color
    pen.fill(path)
  }
}
/** A mesma peça de detalhe para prefixo:0 até prefixo:(count - 1). */
export const each = (prefix: string, from: number, to: number, detail: Detail) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`${prefix}:${from + i}`, detail]))
/** Parte a linha em trechos curtos e tortos: pedra não racha em curva lisa. */
export const rough = (points: Pt[], amp: number, step = 5) => points.flatMap((p, i): Pt[] => {
  const q = points[i + 1]
  if (!q) return [p]
  const long = Math.hypot(q[0] - p[0], q[1] - p[1])
  const count = Math.max(1, Math.round(long / step))
  return Array.from({ length: count }, (_, k): Pt => {
    const [x, y] = mix(p, q, k / count)
    const off = k ? (noise(p[0] + p[1] * 3 + k) - 0.5) * amp : 0
    return [x - ((q[1] - p[1]) / long) * off, y + ((q[0] - p[0]) / long) * off]
  })
})
/** Contorno de um traço de largura variável: width recebe de 0 (raiz) a 1 (ponta). */
export function ribbon(line: Pt[], width: (t: number) => number, jag = 0.7) {
  const last = line.length - 1
  const side = (s: 1 | -1) => line.map(([x, y], i): Pt => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(last, i + 1)]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const w = (width(i / last) * s * (1 - jag / 2 + jag * noise(x + y * 2 + s))) / 2
    return [x - ((b[1] - a[1]) / long) * w, y + ((b[0] - a[0]) / long) * w]
  })
  return [...side(1), ...side(-1).reverse()]
}
const taper = (width: number) => (t: number) => width * (1 - t) ** 0.7
export const swell = (width: number) => (t: number) => width * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)) ** 0.6

/** Racha que entra pela borda e morre na pedra, com forks ramos: fundo escuro e a beira de baixo acesa. */
export const crack = (width: number, points: Pt[], forks = 0): Stroke => (pen) => {
  const line = rough(points, 3.4)
  const arms = Array.from({ length: forks }, (_, k) => {
    const [at, angle] = along(line, (k + 0.7) / (forks + 0.6))
    const turn = angle + (k % 2 ? -1 : 1) * (0.6 + 0.5 * noise(at[0] + k))
    const mid = reach(at, turn, 3 + 4 * noise(at[1]))
    return rough([at, mid, reach(mid, turn - 0.5 + noise(k + at[0]), 4 + 5 * noise(at[0]))], 2, 3)
  })
  const rings = (k: number) => [ribbon(line, taper(width * k)), ...arms.map((arm) => ribbon(arm, taper(width * 0.6 * k)))]
  fill(pen, '#1a1f1a2e', ribbon(line, taper(width * 3.2)))
  fill(pen, '#e6dfbe60', ...rings(1).map((ring) => moved(ring, 0.2, width * 0.5)))
  fill(pen, '#2c322ad8', ...rings(1.3).map((ring) => moved(ring, -0.1, -width * 0.12)))
  fill(pen, '#10140f', ...rings(0.7))
}
/** Veio de quartzo: faixa clara que engrossa e afina, com o miolo aceso e um fio solto que corre ao lado por um trecho. */
export const vein = (width: number, points: Pt[], tone = '#c9c19d'): Stroke => (pen) => {
  const line = rough(points, 1.3, 5)
  const body = (t: number) => width * (0.4 + 0.9 * noise(points[0][0] + Math.floor(t * 7))) * (1 - t ** 4)
  const strand = Math.floor(line.length * 0.3)
  fill(pen, '#1c211c78', moved(ribbon(line, body), 0, -width * 0.26))
  fill(pen, `${tone}c0`, ribbon(line, body), ribbon(moved(line, 0.5, width * 1.1).slice(strand, strand * 3), swell(width * 0.35)))
  fill(pen, '#ebe4c8a8', moved(ribbon(line.slice(1), (t) => body(t) * 0.42), 0, width * 0.1))
}
/** Quina quebrada: at fica na borda da placa e turn aponta para dentro. O corte é raso e largo, em duas facetas, no tom da própria pedra. */
export const chip = (at: Pt, size: number, turn: number): Stroke => (pen) => {
  const seed = at[0] * 3 + at[1]
  const cut = (k: number) => [-1.7, -0.9, -0.2, 0.5, 1.1, 1.7].map((a, i) => {
    const r = size * k * (0.75 + 0.5 * noise(seed + i))
    return reach(reach(at, turn, Math.cos(a) * r * 0.62), turn + Math.PI / 2, Math.sin(a) * r * 1.25)
  })
  const [arc, heel, lit] = [cut(1), reach(at, turn + Math.PI, size), Math.sin(turn) > 0.3]
  fill(pen, lit ? '#2329215c' : '#dcd4ae2c', [heel, ...arc])
  fill(pen, lit ? '#e2dab84a' : '#e2dab826', [heel, ...arc.slice(noise(seed) < 0.5 ? 2 : 0).slice(0, 4), reach(at, turn, size * 0.12)])
  fill(pen, lit ? '#e6dfbeb0' : '#1f251ec0', ribbon(arc, swell(size * 0.2), 1.3))
  fill(pen, lit ? '#1f251e80' : '#e2dab850', ribbon(cut(0.72).slice(1), swell(size * 0.09), 1.3))
}
/** Folha de pedra que se soltou de uma face: fica o degrau em volta, com sombra em cima e luz embaixo (pontos no sentido horário). */
export const shed = (points: Pt[], tone = '#d9d0aa38'): Stroke => (pen) => {
  const ring = rough([...points, points[0]], 3, 3)
  const lip = ([x, y]: Pt, width: number): Pt => [x, y + width * noise(x * 2 + y) ** 1.3]
  const steps = (down: boolean, width: number) => ring.slice(1).flatMap((q, n) => (q[0] < ring[n][0] === down ? [[ring[n], q, lip(q, width), lip(ring[n], width)]] : []))
  fill(pen, tone, ring)
  fill(pen, tone, ring.map((p) => mix(p, points[0], 0.3)))
  fill(pen, '#e6dfbe80', ...steps(true, 1.6))
  fill(pen, '#1f251ec0', ...steps(false, 2.8))
}
/** Quina gasta: trechos mordidos ao longo de uma aresta, com o miolo claro e a sombra logo abaixo. */
export const nicks = (points: Pt[], size: number): Stroke => (pen) => {
  const line = rough(points, 0.5, 2)
  const bites: Pt[][] = []
  for (let i = 0; i < line.length - 2;) {
    const k = noise(line[i][0] * 2 + line[i][1])
    const top = line.slice(i, i + 3 + Math.floor(k * 5))
    if (k > 0.3 && top.length > 2) bites.push([...top, ...top.slice(1, -1).map((p, n): Pt => [p[0] - 0.3 * size * k, p[1] + size * k ** 2 * (0.3 + noise(p[0] + n))]).reverse()])
    i += top.length + Math.floor(3 * noise(i + points[0][0]))
  }
  fill(pen, '#1a1f1a90', ...bites.map((bite) => moved(bite, 0.15, size * 0.24)))
  fill(pen, '#c9c09bd0', ...bites)
}
/** Camadas de sedimento numa face: de a-b (em cima) a d-c (embaixo), cada uma falhada e com espessura própria. */
export const strata = ([a, b, c, d]: Quad, count: number, force = 1) => dim(force, (pen) => {
  const seed = a[0] + b[1]
  const line = (t: number) => {
    const [from, to] = [mix(a, d, t), mix(b, c, t)]
    const [mx, my] = mix(from, to, 0.5)
    return bow(from, [mx, my + 2 * noise(seed) - 1], to, 14).map(([x, y], i): Pt => [x, y + 0.7 * (noise(seed + i + Math.floor(t * 3)) - 0.5)])
  }
  const [cuts, beds]: Pt[][][] = [[], []]
  for (let i = 1; i < count; i++) {
    const t = (i + (noise(seed + i) - 0.5) * 0.8) / count
    if (i % 2) beds.push([...line(t), ...line(Math.min(1, t + (0.35 + 0.6 * noise(seed + i * 4)) / count)).reverse()])
    const from = noise(seed + i * 5) < 0.6 ? 0 : 3 + Math.floor(noise(seed + i * 6) * 4)
    const to = noise(seed + i * 9) < 0.55 ? 15 : 9 + Math.floor(noise(seed + i * 8) * 5)
    cuts.push(ribbon(line(t).slice(from, to), swell(0.7 + 1.3 * noise(seed + i * 3)), 1))
  }
  fill(pen, '#d6cda62e', ...beds)
  fill(pen, '#ded6b24d', ...cuts.map((cut) => moved(cut, 0.55, 0.75)))
  fill(pen, '#141815a8', ...cuts)
})
/** Poros: furos miúdos com a beira de baixo clara, mais juntos no centro. */
export const pits = (at: Pt, rx: number, ry: number, count: number, size = 1): Stroke => (pen) => {
  const holes = Array.from({ length: count }, (_, i): [Pt, number] => {
    const seed = at[0] + at[1] * 2 + i * 3
    const [angle, far] = [noise(seed) * 6.3, noise(seed + 1) ** 0.8]
    return [[at[0] + Math.cos(angle) * rx * far, at[1] + Math.sin(angle) * ry * far], size * (0.25 + 1.1 * noise(seed + 2) ** 2)]
  })
  const dots = (color: string, grow: number, drop: number) => {
    pen.fillStyle = color
    pen.beginPath()
    for (const [[x, y], r] of holes) {
      pen.moveTo(x + r * grow, y + r * drop)
      pen.ellipse(x, y + r * drop, r * grow, r * grow * 0.74, 0.2, 0, 6.3)
    }
    pen.fill()
  }
  dots('#e2dab860', 1.05, 0.5)
  dots('#32372cc0', 1.12, 0)
  dots('#171b16', 0.7, -0.1)
}
/** Arranhões de garra, paralelos: sulco que abre no meio, com a pedra crua clareada na beira. */
export const claws = (from: Pt, to: Pt, count: number, gap: number, width = 1.5): Stroke => (pen) => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const aside = ([x, y]: Pt, far: number): Pt => [x - ((to[1] - from[1]) / long) * far, y + ((to[0] - from[0]) / long) * far]
  const cuts = Array.from({ length: count }, (_, i) => {
    const side = (i - (count - 1) / 2) * gap
    const [a, b] = [mix(from, to, noise(from[0] + i) * 0.22), mix(from, to, 1 - noise(from[1] + i) * 0.25)]
    return ribbon(bow(aside(a, side), aside(mix(a, b, 0.5), side + gap * 0.8), aside(b, side)), (t) => width * Math.sin(Math.PI * t) ** 0.8, 0.5)
  })
  fill(pen, '#e9e2c480', ...cuts.map((cut) => moved(cut, 0.5, width * 0.5)))
  fill(pen, '#1c211bd8', ...cuts)
}
/** Terra seca acumulada junto da raiz: faixa que afina nas pontas e se desfaz em grãos para o lado de to. */
export const soil = (points: Pt[], to: Pt, tone = '#2b271b'): Stroke => (pen) => {
  const line = rough(points, 1, 1.6)
  const pile = (i: number) => Math.sin((Math.PI * (i + 0.5)) / line.length) ** 0.5 * (0.45 + 0.4 * noise(Math.floor(i / 4) + points[0][0]) + 0.3 * noise(i * 3))
  const edge = (k: number) => [...line, ...line.map(([x, y], i): Pt => [x + to[0] * k * pile(i), y + to[1] * k * pile(i)]).reverse()]
  const grains = line.flatMap(([px, py], i) => [1, 2].map((k): Pt[] => {
    const [far, r] = [pile(i) + 1.1 * noise(i * 5 + k) ** 2, 0.25 + 0.7 * noise(i + k * 7) ** 2]
    const [x, y] = [px + to[0] * far + k, py + to[1] * far]
    return [[x - r, y], [x - r * 0.3, y - r * 0.7], [x + r * 0.9, y - r * 0.4], [x + r * 0.6, y + r * 0.5]]
  }))
  fill(pen, `${tone}70`, edge(1.45))
  fill(pen, `${tone}e0`, edge(1))
  fill(pen, '#1b1710d0', ...grains.filter((_, i) => i % 3))
  fill(pen, '#7a6b4eb0', ...grains.filter((_, i) => i % 3 === 0))
}
/** Líquen seco: placa falhada de lóbulos miúdos, mais claros na borda, que se esfarela para fora. */
export const lichen = (at: Pt, rx: number, ry: number, tone = '#96976c'): Stroke => (pen) => {
  const [seed, size] = [at[0] + at[1], Math.sqrt(rx * ry)]
  const pass = (color: string, count: number, near: number, far: number, wide: number, drop = 0) => {
    const lobes = Array.from({ length: count }, (_, i) => {
      const angle = i * 2.4 + noise(seed + i)
      const [x, y] = reach([0, 0], angle, (near + (far - near) * noise(seed + i * 3)) * (0.55 + 0.75 * noise(seed + Math.floor(((angle % 6.28) / 6.28) * 5))))
      return blob([at[0] + x * rx, at[1] + y * ry + drop * size], size * wide * (0.6 + noise(seed + i * 5)), size * wide * (0.4 + 0.7 * noise(seed + i * 7)), seed + i, 1.1, 50 * noise(seed - i))
    })
    pen.fillStyle = color
    pen.fill(new Path2D(lobes.join('')))
  }
  pass('#1b201768', 16, 0.3, 1, 0.25, 0.06)
  pass(`${tone}8c`, 16, 0.3, 1, 0.25)
  pass('#5f6b3c78', 8, 0, 0.6, 0.2)
  pass('#bfbd9458', 14, 0.5, 1.05, 0.1, -0.05)
  pass(`${tone}68`, 10, 1.1, 1.7, 0.07)
}
/** Musgo curto numa junta virada para cima: três franjas rasgadas, da escura na raiz à clara no alto, com fiapos. */
export const moss = (points: Pt[], height: number): Stroke => (pen) => {
  const line = rough(points, 0.8, 0.9)
  const lump = (i: number, wave: number) => Math.sin(Math.PI * Math.min(1, (i + 1) / line.length)) ** 0.6 * (0.35 + 0.5 * noise(Math.floor(i / wave) + points[0][0]) + 0.3 * noise(i * 3 + wave))
  const fringe = (color: string, high: number, wave: number, from: number, gaps = 0) => {
    const tufts: Pt[][] = line.slice(0, -1).flatMap(([x, y], i) => {
      if (noise(i + wave * 9) < gaps) return []
      const h = height * high * lump(i, wave) * (noise(i * 11 + wave) < 0.25 ? 1.2 : 0.8)
      return [[[x - 1.1, y - height * from], [x - 0.7, y - height * from - h * 0.8], [x + 1.6 * noise(i) - 0.6, y - height * from - h * (0.9 + 0.5 * noise(i * 7))], [x + 0.9, y - height * from - h * 0.7], [x + 1.2, y - height * from]]]
    })
    fill(pen, color, ...tufts)
  }
  fill(pen, '#191d13', ribbon(line, swell(height * 0.7)))
  fringe('#2f3621', 1.05, 5, -0.12)
  fringe('#464d30', 0.78, 4, -0.08, 0.12)
  fringe('#5f6b3c', 0.42, 3, 0.12, 0.35)
  fringe('#8c8f5e', 0.2, 2, 0.42, 0.68)
}
/** Cristal da caverna crescido numa fenda da pedra: prismas curtos em leque em volta de turn, com os cacos miúdos no pé. */
export const crystals = (at: Pt, size: number, count: number, turn: number): Stroke => (pen) => {
  const halo = pen.createRadialGradient(...at, size * 0.2, ...at, size * 2)
  halo.addColorStop(0, '#4fa7ab3c')
  halo.addColorStop(1, '#2f6f7200')
  pen.fillStyle = halo
  pen.fillRect(at[0] - size * 2, at[1] - size * 2, size * 4, size * 4)
  fill(pen, '#141c19c0', ribbon(rough([reach(at, turn + 1.65, size * 1.1), at, reach(at, turn - 1.5, size * 1.2)], 2, 3), (t) => size * 0.4 * Math.sin(Math.PI * t)))
  const prism = (i: number, total: number, tall: number) => {
    // Os de fora primeiro: o do meio, o mais alto, fica na frente.
    const place = (i % 2 ? total - 1 - (i - 1) / 2 : i / 2) / (total - 1) - 0.5
    const lean = turn + place * 1.7 + 0.3 * (noise(at[1] + i * 3) - 0.5)
    const long = size * tall * (0.5 + 0.8 * noise(at[0] + i * 5)) * (1.2 - 0.7 * Math.abs(place))
    const w = size * (0.09 + 0.09 * noise(at[1] + i)) * (0.6 + 0.4 * tall)
    const root = reach(reach(at, turn + Math.PI / 2, place * size * 0.9), lean, -size * 0.08)
    const spot = (far: number, side: number) => reach(reach(root, lean, far), lean + Math.PI / 2, side)
    const [tip, left, keel, right] = [spot(long, w * 0.3), spot(long * 0.76, -w), spot(long * 0.8, w * 0.2), spot(long * 0.66, w)]
    fill(pen, '#113238', [spot(0, -w - 0.35), spot(long * 0.76, -w - 0.35), spot(long + 0.5, w * 0.3), spot(long * 0.66, w + 0.35), spot(0, w + 0.35)])
    fill(pen, '#68a3a4', [spot(0, -w), left, tip, keel, spot(0, w * 0.2)])
    fill(pen, '#2f7a80', [spot(0, w * 0.2), keel, tip, right, spot(0, w)])
    fill(pen, '#bcd9d2', [spot(long * 0.4, -w * 0.75), spot(long * 0.72, -w * 0.8), spot(long * 0.78, -w * 0.3), spot(long * 0.45, -w * 0.45)])
    fill(pen, '#163f45b8', [spot(-0.2, -w), spot(long * 0.24, -w), spot(long * 0.34, w * 0.2), spot(long * 0.2, w), spot(-0.2, w)])
  }
  for (let i = 0; i < count; i++) prism(i, count, 1)
  for (let i = 0; i < count; i++) prism(i + 1, count + 2, 0.4)
}
/** Amonita presa na pedra: a espiral em relevo, com costelas, dentro da cova que a rocha deixou em volta. */
export const ammonite = (at: Pt, size: number, turn = 0): Stroke => (pen) => {
  const coil = (a: number, k: number) => reach(at, turn + a, size * Math.exp(-0.155 * a) * k)
  const arc = (from: number, to: number, k: number) => Array.from({ length: Math.ceil((to - from) / 0.25) + 1 }, (_, i) => coil(from + i * 0.25, k))
  fill(pen, '#0f1310c0', moved(arc(0, 6.4, 1.11), -0.3, -0.5))
  fill(pen, '#e2dab890', moved(arc(0, 6.4, 1.06), 0.5, 0.9))
  fill(pen, '#4b4733', arc(0, 6.4, 1.04))
  for (let a = 0; a < 15; a += 0.36 + a * 0.012) {
    fill(pen, Math.sin(turn + a) < 0.25 ? '#d8cfaa' : '#a39a76', [coil(a, 0.99), coil(a + 0.17, 0.99), coil(a + 0.24, 0.72), coil(a + 0.16, 0.47), coil(a + 0.06, 0.7)])
  }
  fill(pen, '#161812', ribbon(arc(6.3, 19, 1), (t) => size * 0.11 * (1 - t * 0.7), 0.2))
  fill(pen, '#161812b0', ribbon(arc(0, 6.4, 1.03), () => size * 0.07, 0.4))
}
