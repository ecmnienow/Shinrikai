import type { Pt } from '../../battle/art'

/*
 * Base dos rigs das personagens femininas e do dragão demoníaco: vetores em 3D, trilhas de quadros-chave e a ponte entre a pose calculada e o desenho.
 * Tudo é função pura do tempo do svg (getCurrentTime): congelar o relógio congela a pose, e a miniatura sai sempre igual.
 * x vai para a direita, y para baixo e z para fora da tela, na direção do aluno.
 */
export type V3 = [number, number, number]

export const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const size = (a: V3) => Math.hypot(a[0], a[1], a[2])
export const unit = (a: V3): V3 => times(a, 1 / (size(a) || 1))
export const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
/** Combinação de eixos: x·X + y·Y + z·Z a partir de o. */
export const inFrame = (o: V3, [x, y, z]: V3, [ex, ey, ez]: [V3, V3, V3]): V3 => [
  o[0] + x * ex[0] + y * ey[0] + z * ez[0],
  o[1] + x * ex[1] + y * ey[1] + z * ez[1],
  o[2] + x * ex[2] + y * ey[2] + z * ez[2],
]

export const sin = (deg: number) => Math.sin((deg * Math.PI) / 180)
export const cos = (deg: number) => Math.cos((deg * Math.PI) / 180)
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const mixPt = (a: Pt, b: Pt, u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
/** Rampa suave de 0 a 1 entre a e b. */
export const ramp = (x: number, a: number, b: number) => {
  const u = clamp((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
/** Sobe entre a e b, fica em 1 e desce entre c e d. */
export const plateau = (x: number, a: number, b: number, c: number, d: number) => ramp(x, a, b) - ramp(x, c, d)
/** Resposta a um tranco em t = 0: arranca, passa do ponto e assenta, com hz oscilações por segundo. */
export const ring = (t: number, hz: number, decay: number) => (t <= 0 ? 0 : Math.exp(-decay * t) * Math.sin(2 * Math.PI * hz * t))
/** Vaivém sem repetição visível: três senoides de períodos que não casam. */
export const drift = (t: number, seed: number) => (Math.sin(t * 0.83 + seed * 2.4) + 0.6 * Math.sin(t * 1.37 + seed * 5.1) + 0.35 * Math.sin(t * 2.29 + seed * 1.7)) / 1.95

// Duas casas: num dedo de três unidades de largura, uma casa só faria a junta tremer de quadro em quadro.
export const fix = (n: number) => Math.round(n * 100) / 100
export const flat = ([x, y]: Pt | V3): Pt => [x, y]
export const p2 = (p: Pt | V3) => `${fix(p[0])} ${fix(p[1])}`

/** Um path de coordenadas absolutas partido em comandos e pontos, pronto para ser redesenhado noutra forma. */
type Cut = { cmd: string; points: Pt[] }[]
export function cut(d: string): Cut {
  let y = 0
  return [...d.matchAll(/([MLCQHZ])([^MLCQHZ]*)/g)].map(([, cmd, rest]) => {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    // Traço horizontal vira reta comum: deformado, ele pode deixar de ser horizontal.
    if (cmd === 'H') return { cmd: 'L', points: [[n[0], y] as Pt] }
    const points = Array.from({ length: n.length / 2 }, (_, i): Pt => [n[i * 2], n[i * 2 + 1]])
    if (points.length > 0) y = points[points.length - 1][1]
    return { cmd, points }
  })
}
export const redraw = (parts: Cut, warp: (p: Pt) => Pt) => parts.map(({ cmd, points }) => cmd + points.map((p) => p2(warp(p))).join(' ')).join('')

/**
 * Trilha de quadros-chave [tempo, ...canais], cúbica e sem ultrapassar os valores (PCHIP): dois quadros iguais seguram a
 * pose parada, e um quadro no meio de um movimento é atravessado sem freada. Com cycle, o último quadro repete o primeiro
 * e a volta também é contínua.
 */
export function track(keys: number[][], cycle?: number) {
  const [n, m] = [keys.length, keys[0].length - 1]
  const at = (i: number, c: number) => keys[i][c + 1]
  const slope = (i: number, c: number) => (at(i + 1, c) - at(i, c)) / (keys[i + 1][0] - keys[i][0])
  const tangents = keys.map((_, i) => Array.from({ length: m }, (_, c) => {
    if ((i === 0 || i === n - 1) && !cycle) return 0
    const [before, after] = [slope(i === 0 ? n - 2 : i - 1, c), slope(i === n - 1 ? 0 : i, c)]
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  }))
  return (time: number) => {
    const t = cycle ? ((time % cycle) + cycle) % cycle : clamp(time, keys[0][0], keys[n - 1][0])
    let i = 0
    while (i < n - 2 && keys[i + 1][0] <= t) i++
    const h = keys[i + 1][0] - keys[i][0]
    const u = (t - keys[i][0]) / h
    const [u2, u3] = [u * u, u * u * u]
    return Array.from({ length: m }, (_, c) =>
      (2 * u3 - 3 * u2 + 1) * at(i, c) + (u3 - 2 * u2 + u) * h * tangents[i][c] + (3 * u2 - 2 * u3) * at(i + 1, c) + (u3 - u2) * h * tangents[i + 1][c])
  }
}

/** Curva suave (Catmull-Rom em cúbicas) pelos pontos, sem o M inicial, para emendar em outro traço. */
export const smooth = (p: Pt[]) => {
  let d = ''
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]
    d += `C${fix(b[0] + (c[0] - a[0]) / 6)} ${fix(b[1] + (c[1] - a[1]) / 6)} ${fix(c[0] - (e[0] - b[0]) / 6)} ${fix(c[1] - (e[1] - b[1]) / 6)} ${p2(c)}`
  }
  return d
}
/** Traço suave por todos os pontos. */
export const line = (points: Pt[]) => `M${p2(points[0])}${smooth(points)}`
/** Volume redondo de um trecho do corpo: o centro e o raio. */
export type Disc = [center: V3, r: number]
/** Disco num ponto da tela. */
export const at3 = ([x, y]: Pt, r: number): Disc => [[x, y, 0], r]
/** Cápsula de a a b, com raio ra na raiz e rb na ponta; o sentido do contorno é sempre o mesmo, então várias num path só se unem. */
export const pill = (a: Pt | V3, b: Pt | V3, ra: number, rb: number) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy) || 1
  const [nx, ny] = [dy / len, -dx / len]
  return `M${fix(a[0] + nx * ra)} ${fix(a[1] + ny * ra)}L${fix(b[0] + nx * rb)} ${fix(b[1] + ny * rb)}A${fix(rb)} ${fix(rb)} 0 0 1 ${fix(b[0] - nx * rb)} ${fix(b[1] - ny * rb)}` +
    `L${fix(a[0] - nx * ra)} ${fix(a[1] - ny * ra)}A${fix(ra)} ${fix(ra)} 0 0 1 ${fix(a[0] + nx * ra)} ${fix(a[1] + ny * ra)}Z`
}
const CIRCLE = Array.from({ length: 12 }, (_, i): Pt => [cos(i * 30), sin(i * 30)])
/** Contorno liso em volta de vários discos, como um elástico esticado por fora deles, no mesmo sentido de pill. */
export const hull = (discs: Disc[]) => {
  const rim = discs.flatMap(([c, r]) => CIRCLE.map(([x, y]): Pt => [c[0] + r * x, c[1] + r * y]))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (points: Pt[]) => {
    const edge: Pt[] = []
    for (const p of points) {
      while (edge.length > 1) {
        const [a, b] = [edge[edge.length - 2], edge[edge.length - 1]]
        if ((b[0] - a[0]) * (p[1] - a[1]) > (b[1] - a[1]) * (p[0] - a[0])) break
        edge.pop()
      }
      edge.push(p)
    }
    return edge.slice(0, -1)
  }
  return `M${[...half(rim), ...half(rim.reverse())].map(p2).join('L')}Z`
}
export const disc = (x: number, y: number, r: number) => `M${fix(x - r)} ${fix(y)}a${fix(r)} ${fix(r)} 0 1 1 ${fix(r * 2)} 0a${fix(r)} ${fix(r)} 0 1 1 ${fix(-r * 2)} 0Z`

/**
 * Leva a pose aos elementos marcados com data-r dentro de root. O mesmo nome pode estar em mais de um elemento (o
 * reflexo na poça repete o braço), e um valor que não mudou não toca o DOM.
 */
export function pen(root: Element) {
  const parts = new Map<string, { els: (SVGElement & { last?: Record<string, string> })[] }>()
  root.querySelectorAll<SVGElement>('[data-r]').forEach((el) => {
    const key = el.dataset.r!
    parts.set(key, { els: [...(parts.get(key)?.els ?? []), el] })
  })
  const put = (key: string, name: string, value: string, write: (el: SVGElement) => void) =>
    parts.get(key)?.els.forEach((el) => {
      if (el.last?.[name] === value) return
      el.last = { ...el.last, [name]: value }
      write(el)
    })
  return {
    has: (key: string) => parts.has(key),
    d: (key: string, d: string) => put(key, 'd', d, (el) => el.setAttribute('d', d)),
    fade: (key: string, o: number) => {
      const value = `${fix(clamp(o))}`
      put(key, 'o', value, (el) => el.setAttribute('opacity', value))
    },
    move: (key: string, transform: string) => put(key, 't', transform, (el) => el.setAttribute('transform', transform)),
    turn: (key: string, deg: number, drop = 0) => {
      const [rotate, translate] = [`${fix(deg)}deg`, `0 ${fix(drop)}px`]
      put(key, 'r', rotate + translate, (el) => Object.assign(el.style, { rotate, translate }))
    },
  }
}
export type Pen = ReturnType<typeof pen>
