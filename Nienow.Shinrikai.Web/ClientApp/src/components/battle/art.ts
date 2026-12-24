import { createContext, useContext, useId } from 'react'

// Geometria compartilhada pelos desenhos procedurais das criaturas da batalha.

/**
 * Versão sem conteúdo sensível (ArtProps.censored): a criatura a fornece em volta do desenho e cada parte que tem o que
 * esconder a lê, sem a prop descer por todas as camadas.
 */
export const Censored = createContext(false)

/**
 * Prefixo de cada criatura nos ids das defs: quem abre o DefsScope (com useScope) é a raiz dela, e as partes leem com
 * useDef. Com o palco e as miniaturas das criaturas na mesma página, um id repetido resolve para uma cópia só, que pode
 * ser a de outra criatura ou de outro estado: a membrana numa pose e as varetas em outra, o rosto calmo no lugar do
 * ferido.
 */
export const DefsScope = createContext('')
export const scoped = (scope: string) => ({ id: (name: string) => `${scope}${name}`, url: (name: string) => `url(#${scope}${name})` })
export const useDef = () => scoped(useContext(DefsScope))
export const useScope = () => `${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-`

/**
 * Ref dos grupos com key no golpe (key={event?.id}), que remontam a cada golpe para reiniciar as animações dele.
 * Remontadas junto, as que repetem sem fim voltariam ao primeiro quadro (um halo piscando, uma lanterna saltando no
 * balanço); presas ao início da linha do tempo, antes de a tela ser pintada, elas seguem de onde estavam.
 */
export const steadyLoops = (g: SVGGElement | null) =>
  g?.getAnimations({ subtree: true }).forEach((anim) => {
    if (anim.effect?.getTiming().iterations === Infinity) anim.startTime = 0
  })

/** Faixa de dano: 0 (intacto) a 4 (derrotado). */
export const stageOf = (hp: number, max: number) => {
  const ratio = max > 0 ? hp / max : 0
  if (ratio > 0.75) return 0
  if (ratio > 0.5) return 1
  if (ratio > 0.25) return 2
  return ratio > 0 ? 3 : 4
}

export type Pt = [number, number]
// Contorno fechado: ponto inicial e trechos cúbicos [controle, controle, fim].
export type Shape = { start: Pt; segs: Pt[][] }

// Ruído determinístico (0 a 1): texturas saem sempre iguais, sem sortear a cada renderização.
export const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
// O SMIL (chamas, passos) não obedece ao CSS de movimento reduzido; nesse caso o desenho fica no primeiro quadro.
export const STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const num = (n: number) => n.toFixed(1)
// Cor #RRGGBB com cada canal multiplicado por k: escurece (k < 1) mantendo o tom.
export const shade = (hex: string, k: number) => `#${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`
export const pt = ([x, y]: Pt) => `${num(x)} ${num(y)}`

// Contorno irregular e fechado em volta de c: uma elipse girada rot graus, com o raio variando pelo ruído (jag) e
// suavizada pelos meios.
export const blob = ([cx, cy]: Pt, rx: number, ry: number, seed: number, jag = 0.3, rot = 0) => {
  const [cos, sin] = [Math.cos((rot * Math.PI) / 180), Math.sin((rot * Math.PI) / 180)]
  const pts = Array.from({ length: 12 }, (_, i): Pt => {
    const a = (i / 12) * 2 * Math.PI
    const k = 1 - jag / 2 + jag * noise(seed + i)
    const [x, y] = [rx * k * Math.cos(a), ry * k * Math.sin(a)]
    return [cx + x * cos - y * sin, cy + x * sin + y * cos]
  })
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  return `M${pt(mid(pts[11], pts[0]))}${pts.map((p, i) => `Q${pt(p)} ${pt(mid(p, pts[(i + 1) % 12]))}`).join('')}Z`
}

// Ponto da curva de Bézier cúbica c no parâmetro t (fora de 0..1, prolonga a curva).
export const at = (c: Pt[], t: number): Pt => {
  const u = 1 - t
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [w.reduce((sum, k, i) => sum + k * c[i][0], 0), w.reduce((sum, k, i) => sum + k * c[i][1], 0)]
}

// Direção da curva (tangente) e sua perpendicular (normal) em t, ambas unitárias.
export const frame = (c: Pt[], t: number) => {
  const [x1, y1] = at(c, t - 0.01)
  const [x2, y2] = at(c, t + 0.01)
  const len = Math.hypot(x2 - x1, y2 - y1)
  const tx = (x2 - x1) / len
  const ty = (y2 - y1) / len
  return { tx, ty, nx: -ty, ny: tx }
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
// Divide a cúbica em t (de Casteljau) nas duas metades.
const split = ([p0, p1, p2, p3]: Pt[], t: number) => {
  const a = lerp(p0, p1, t)
  const b = lerp(p1, p2, t)
  const c = lerp(p2, p3, t)
  const d = lerp(a, b, t)
  const e = lerp(b, c, t)
  const f = lerp(d, e, t)
  return [[p0, a, d, f], [f, e, c, p3]]
}
// Trecho da cúbica entre t0 e t1, para um contorno seguir exatamente parte de outro.
export const slice = (c: Pt[], t0: number, t1: number) => split(split(c, t1)[0], t0 / t1)[1]

export const pathOf = ({ start, segs }: Shape) => `M${pt(start)}${segs.map(([a, b, c]) => `C${pt(a)} ${pt(b)} ${pt(c)}`).join('')}Z`
// Trecho k do contorno como curva cúbica completa, para os detalhes nascerem exatamente na borda.
export const curveOf = ({ start, segs }: Shape, k: number): Pt[] => [k === 0 ? start : segs[k - 1][2], ...segs[k]]

export const samples = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)
export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]]
export const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1])
// Ângulos em graus, no sentido do SVG (0 para a direita, 90 para baixo).
export const polar = (r: number, deg: number): Pt => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)]
export const angleOf = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
export const wrap = (deg: number) => ((deg + 540) % 360) - 180

// Cotovelo (ou joelho) entre a raiz e a ponta, com ossos de comprimento a e b, dobrando para o lado bend (±1).
export const ik = (root: Pt, end: Pt, a: number, b: number, bend: number): Pt => {
  const d = Math.min(dist(root, end), a + b - 0.01)
  const turn = (Math.acos((a * a + d * d - b * b) / (2 * a * d)) * 180) / Math.PI
  return add(root, polar(a, angleOf(root, end) + bend * turn))
}

/**
 * Franja de pelo ao longo de trechos da borda. band: faixa contínua que começa 1,5 px para dentro (cobre o contorno,
 * sem fresta entre o corpo e o pelo) e termina em mechas baixas e arredondadas, deitadas no sentido lean (+1 ou -1
 * ao longo da curva). wisps: fios finos que passam das mechas e deixam a borda macia em vez de serrilhada. side
 * (+1 ou -1) escolhe o lado de fora na normal da curva.
 */
export function fringe(curves: Pt[][], count: number, size: number, side: number, lean: number, seed: number) {
  const wisps: string[] = []
  const band = curves.map((curve, c) => {
    const off = (t: number, d: number): Pt => {
      const [x, y] = at(curve, t)
      const { nx, ny } = frame(curve, t)
      return [x + side * nx * d, y + side * ny * d]
    }
    const locks = Array.from({ length: count }, (_, k) => {
      const t0 = k / count
      const t1 = (k + 1) / count
      const tip = t0 + (0.5 + lean * 0.7) / count
      const len = size * (0.4 + noise(seed + c * 50 + k) * 0.7)
      const from = t0 + noise(seed + c * 50 + k + 20) / count
      wisps.push(`M${pt(off(from, -1))}Q${pt(off(from + (lean * 0.8) / count, len))} ${pt(off(from + (lean * 1.6) / count, len * 1.35))}`)
      return `Q${pt(off((t0 + tip) / 2, len * 0.85))} ${pt(off(tip, len))}Q${pt(off((tip + t1) / 2, len * 0.7))} ${pt(off(t1, len * 0.35))}`
    }).join('')
    const inner = Array.from({ length: 9 }, (_, k) => `L${pt(off(1 - k / 8, -1.5))}`).join('')
    return `M${pt(off(0, 0))}${locks}${inner}Z`
  }).join('')
  return { band, wisps: wisps.join('') }
}

/**
 * Fios curtos espalhados numa área (depois recortada pela silhueta), no sentido do caimento do pelo: angle(x, y)
 * dá o ângulo em graus, 0 para trás (direita) e 90 para baixo. Parte clareia, parte escurece.
 */
export function furStrokes(x0: number, y0: number, x1: number, y1: number, step: number, angle: (x: number, y: number) => number, seed: number) {
  const light: string[] = []
  const dark: string[] = []
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = seed * 1000 + x * 7.3 + y * 3.1
      const px = x + (noise(i) - 0.5) * step
      const py = y + (noise(i + 1) - 0.5) * step
      const a = ((angle(px, py) + (noise(i + 2) - 0.5) * 14) * Math.PI) / 180
      const len = step * (0.7 + noise(i + 3) * 0.5)
      const dx = Math.cos(a) * len
      const dy = Math.sin(a) * len
      const stroke = `M${num(px)} ${num(py)}q${num(dx / 2 - dy * 0.12)} ${num(dy / 2 + dx * 0.12)} ${num(dx)} ${num(dy)}`
      if (noise(i + 4) < 0.45) light.push(stroke)
      else dark.push(stroke)
    }
  }
  return { light: light.join(''), dark: dark.join('') }
}

// Segmento de membro: cápsula de a até b, com raio r1 na raiz e r2 na ponta.
export const capsule = (a: Pt, b: Pt, r1: number, r2: number) => {
  const d = angleOf(a, b)
  return `M${pt(add(a, polar(r1, d - 90)))}L${pt(add(b, polar(r2, d - 90)))}A${r2} ${r2} 0 0 1 ${pt(add(b, polar(r2, d + 90)))}` +
    `L${pt(add(a, polar(r1, d + 90)))}A${r1} ${r1} 0 0 1 ${pt(add(a, polar(r1, d - 90)))}Z`
}

// Bordas de um membro que afina em curva de a até b (raio r1 a r2): cheio perto da raiz e estreitando até a ponta,
// como o antebraço e a canela do gato até o pulso. A primeira é a do lado d - 90 (atrás, num membro que desce).
export const taperEdges = (a: Pt, b: Pt, r1: number, r2: number) => {
  const d = angleOf(a, b)
  const len = dist(a, b)
  return [-90, 90].map((side) => [
    add(a, polar(r1, d + side)),
    add(a, add(polar(len * 0.4, d), polar(r1, d + side))),
    add(b, add(polar(-len * 0.35, d), polar(r2, d + side))),
    add(b, polar(r2, d + side)),
  ])
}
// Segmento de membro como a cápsula, mas com as bordas de taperEdges.
export const taper = (a: Pt, b: Pt, r1: number, r2: number) => {
  const [back, front] = taperEdges(a, b, r1, r2)
  return `M${pt(back[0])}C${back.slice(1).map(pt).join(' ')}A${r2} ${r2} 0 0 1 ${pt(front[3])}C${pt(front[2])} ${pt(front[1])} ${pt(front[0])}A${r1} ${r1} 0 0 1 ${pt(back[0])}Z`
}

// Elipse como contorno de quatro cúbicas (sentido horário, começando à direita), para franjas e recortes.
export const ellipse = (cx: number, cy: number, rx: number, ry: number): Shape => {
  const k = 0.5523
  return {
    start: [cx + rx, cy],
    segs: [
      [[cx + rx, cy + ry * k], [cx + rx * k, cy + ry], [cx, cy + ry]],
      [[cx - rx * k, cy + ry], [cx - rx, cy + ry * k], [cx - rx, cy]],
      [[cx - rx, cy - ry * k], [cx - rx * k, cy - ry], [cx, cy - ry]],
      [[cx + rx * k, cy - ry], [cx + rx, cy - ry * k], [cx + rx, cy]],
    ],
  }
}

/**
 * Valor por faixa de vida (as cinco de stageOf) interpolado pela fração de vida, para a mudança andar aos poucos dentro
 * da faixa em vez de saltar na troca; a última faixa viva segura o próprio valor e a derrota (f = 0) usa o quinto.
 */
export const glide = (values: number[], f: number) => {
  if (f <= 0) return values[4]
  const p = Math.min(3, (1 - f) * 4)
  const i = Math.floor(p)
  return values[i] + (values[Math.min(3, i + 1)] - values[i]) * (p - i)
}
