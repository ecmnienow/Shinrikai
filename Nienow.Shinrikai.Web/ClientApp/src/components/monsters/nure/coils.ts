import { noise, type Pt } from '../../battle/art'
import { fallen, type Mood } from './gestures'
import { clamp, disc, fix, lerp, mixPt, p2, ramp, ring, smooth, type Pen } from '../body/kin'

/*
 * Corpo de serpente da Nure-onna: um tubo ao longo de uma espinha, refeito a cada quadro. Tudo nele é medido em estações
 * de comprimento igual (STEP) e na volta do tubo (de -1 na crista do dorso a 1 na borda do ventre), então as escamas têm
 * sempre o mesmo tamanho e acompanham a curva, e a luz do alto escorrega pelo tubo conforme ele vira.
 */
const STEP = 5.4
// De onde vem a luz (a nuvem clara sobre o mar), e a borda de trás das placas do ventre.
const LIGHT: Pt = [-0.36, -0.93]

// Em pé: desce da cintura, faz a volta da frente no chão e a de trás, e a cauda sobe à esquerda. A volta de trás é
// desenhada antes, atrás do resto.
const FRONT: Pt[] = [[362, 199], [360, 226], [334, 258], [338, 288], [392, 300], [468, 300], [530, 288], [548, 268]]
const FRONT_HALF = [26.5, 30, 28, 26, 25, 23, 21, 19]
const BACK_HALF = [21, 19, 17, 15, 13, 11, 9, 6, 1.6]
const backSpine = (t: number, amp: number, pace: number): Pt[] => {
  const w = (n: number, late: number) => amp * Math.sin((2 * Math.PI * n * t) / pace - late)
  return [
    [530, 288], [548, 268], [512, 252], [446, 248], [380, 250], [316, 256],
    [274 + 2 * w(1, 0.4), 248 + 0.8 * w(1, 0)],
    [254 + 6 * w(1, 1.2), 228 + 2.4 * w(2, 0.6)],
    [262 + 13 * w(1, 2.4) + 3 * w(2, 1.8), 204 + 5 * w(1, 3.6)],
  ]
}
// Derrotada, a serpente se estica deitada para a direita a partir da cintura caída (que começa 7 para dentro do quadril
// tombado, com a largura dele, e sai perpendicular à borda), e a volta de trás afrouxa no chão.
const FRONT_DEAD: Pt[] = [[369, 257], [400, 255], [434, 266], [474, 278], [516, 280], [556, 282], [590, 284], [616, 286]]
const BACK_DEAD: Pt[] = [[590, 284], [616, 286], [604, 266], [560, 262], [510, 262], [460, 262], [420, 262], [394, 258], [376, 252]]

/** Espinha suave pelos pontos, reamostrada em passos iguais, com a meia largura de cada estação. */
function resample(spine: Pt[], halves: number[]) {
  const dense: [Pt, number][] = []
  for (let i = 0; i < spine.length - 1; i++) {
    const [a, b, c, e] = [spine[Math.max(0, i - 1)], spine[i], spine[i + 1], spine[Math.min(spine.length - 1, i + 2)]]
    for (let k = 0; k < 14; k++) {
      const u = k / 14
      const [u2, u3] = [u * u, u * u * u]
      const at = (d: 0 | 1) => 0.5 * (2 * b[d] + (c[d] - a[d]) * u + (2 * a[d] - 5 * b[d] + 4 * c[d] - e[d]) * u2 + (3 * b[d] - a[d] - 3 * c[d] + e[d]) * u3)
      dense.push([[at(0), at(1)], lerp(halves[i], halves[i + 1], u)])
    }
  }
  dense.push([spine[spine.length - 1], halves[halves.length - 1]])
  const [points, widths]: [Pt[], number[]] = [[dense[0][0]], [dense[0][1]]]
  let left = STEP
  for (let i = 1; i < dense.length; i++) {
    const [[from, w0], [to, w1]] = [dense[i - 1], dense[i]]
    const len = Math.hypot(to[0] - from[0], to[1] - from[1])
    let done = 0
    while (len - done >= left) {
      done += left
      points.push(mixPt(from, to, done / len))
      widths.push(lerp(w0, w1, done / len))
      left = STEP
    }
    left -= len - done
  }
  points.push(dense[dense.length - 1][0])
  widths.push(dense[dense.length - 1][1])
  return { points, widths }
}

type CoilOptions = {
  /** Lado do ventre na tela, no sentido da espinha. */
  side: 1 | -1
  /** Onda de contração que desce pelo corpo (fração da largura) e a fase dela. */
  pulse: number
  phase: number
  /** O ventre nasce no meio da cintura e só depois vira para o chão. */
  waist?: boolean
  /** Estação a partir da qual a cauda tem a nadadeira da crista. */
  crest?: number
  /** Onde as escamas foram arrancadas: estação, volta do tubo e tamanho. */
  bare?: [k: number, v: number, r: number][]
  t: number
}
export function coil(spine: Pt[], halves: number[], { side, pulse, phase, waist, crest, bare = [], t }: CoilOptions) {
  const { points, widths } = resample(spine, halves)
  const n = points.length
  const normals = points.map((_, k): Pt => {
    const [a, b] = [points[Math.max(0, k - 1)], points[Math.min(n - 1, k + 1)]]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
  })
  // Perto da cintura o corpo não pulsa: ali ele é o quadril dela.
  const half = widths.map((w, k) => w * (1 + pulse * ramp(k, 3, 14) * Math.sin(k * 0.42 - phase)))
  /** Ponto na estação k (aceita fração) e na volta v do tubo. */
  const at = (k: number, v: number): Pt => {
    const x = clamp(k, 0, n - 1)
    const i = Math.min(n - 2, Math.floor(x))
    const u = x - i
    const w = lerp(half[i], half[i + 1], u) * v * side
    return [lerp(points[i][0], points[i + 1][0], u) + lerp(normals[i][0], normals[i + 1][0], u) * w, lerp(points[i][1], points[i + 1][1], u) + lerp(normals[i][1], normals[i + 1][1], u) * w]
  }
  const edge = (v: number | ((k: number) => number), from = 0, to = n - 1) => {
    const count = Math.max(2, Math.round((to - from) / 1.5) + 1)
    return Array.from({ length: count }, (_, i) => {
      const k = lerp(from, to, i / (count - 1))
      return at(k, typeof v === 'number' ? v : v(k))
    })
  }
  const band = (a: number | ((k: number) => number), b: number | ((k: number) => number), from = 0, to = n - 1) => {
    const [first, second] = [edge(a, from, to), edge(b, from, to).reverse()]
    return `M${p2(first[0])}${smooth(first)}L${p2(second[0])}${smooth(second)}Z`
  }
  const line = (p: Pt[]) => `M${p2(p[0])}${smooth(p)}`

  // O ventre: na cintura fica de frente, uma coluna estreita no meio da barriga, e vai para a borda de baixo nas voltas.
  const open = (k: number) => (waist ? ramp(k, 0, 9) : 1)
  const inner = (k: number) => lerp(-0.3, 0.22, open(k))
  const outer = (k: number) => lerp(0.4, 0.985, open(k))
  let [scutes, scuteLight, dark, light, saddles, rims, spots] = ['', '', '', '', '', '', '']
  for (let k = 1; k < n - 2; k += 1.15) {
    const [a, b] = [inner(k), outer(k)]
    // Cada placa do ventre tem a borda de trás curva, que pisa sobre a seguinte.
    const cut = (shift: number) => `M${p2(at(k + shift, a))}Q${p2(at(k + 0.75 + shift, lerp(a, b, 0.5)))} ${p2(at(k + shift, b))}`
    scutes += cut(0)
    scuteLight += cut(0.24)
  }

  // Escamas do dorso em fileiras desencontradas: maiores junto do ventre, miúdas na crista.
  const ROWS = waist ? [-0.9, -0.7, -0.5, -0.3, -0.1, 0.1, 0.5, 0.7, 0.9] : [-0.9, -0.7, -0.5, -0.3, -0.1, 0.1]
  for (let k = 0; k < n - 2; k++) {
    const w = half[Math.round(k)]
    ROWS.forEach((v, r) => {
      const [c, dv] = [k + (r % 2) * 0.5, w < 7 ? 0.17 : 0.115]
      // Na cintura, com o ventre de frente, há escamas também do outro lado dele.
      if ((v > inner(k) - 0.06 && v < outer(k) + 0.1) || v > 0.95 || (w < 7 && r % 2)) return
      const [a, tip, b] = [at(c, v - dv), at(c + 0.86, v), at(c, v + dv)]
      dark += `M${p2(a)}Q${p2(at(c + 0.62, v - dv * 0.8))} ${p2(tip)}Q${p2(at(c + 0.62, v + dv * 0.8))} ${p2(b)}`
      if (noise(k * 1.7 + r * 3.1) > 0.4) light += `M${p2(at(c + 0.12, v - dv * 0.5))}L${p2(at(c + 0.56, v - dv * 0.35))}`
    })
  }
  // Selas escuras da crista, em losango de borda clara, com uma mancha menor no intervalo.
  for (let k = waist ? 5 : 2; k < n - 4; k += 5.2) {
    const j = 0.5 * (noise(k * 2.3) - 0.5)
    const s = [at(k - 1.7, -0.97), at(k - 1.3 + j, -0.5), at(k + j, -0.12 + 0.12 * noise(k)), at(k + 1.4 + j, -0.46), at(k + 1.8, -0.97)]
    const d = `M${p2(s[0])}Q${p2(s[1])} ${p2(s[2])}Q${p2(s[3])} ${p2(s[4])}Z`
    saddles += d
    rims += `M${p2(s[0])}Q${p2(s[1])} ${p2(s[2])}Q${p2(s[3])} ${p2(s[4])}`
    const c = at(k + 2.6, 0.02)
    if (half[Math.min(n - 1, Math.round(k + 2.6))] > 6) spots += `M${p2(at(k + 2, 0.02))}Q${p2(at(k + 2.6, -0.16))} ${p2(at(k + 3.2, 0.02))}Q${p2(at(k + 2.6, 0.18))} ${p2(at(k + 2, 0.02))}Z${half[0] > 25 ? disc(c[0], c[1], 0.4) : ''}`
  }

  let [raw, rawLine, lifted] = ['', '', '']
  bare.forEach(([k, v, r], i) => {
    const hole = Array.from({ length: 9 }, (_, j): Pt => {
      const a = (j / 9) * 2 * Math.PI
      const reach = 0.78 + 0.4 * noise(i * 13 + j)
      return at(k + Math.cos(a) * r * 0.75 * reach, v + Math.sin(a) * r * 0.13 * reach)
    })
    raw += `M${p2(hole[0])}${smooth([...hole, hole[0]])}Z`
    // Bainhas vazias onde as escamas estavam presas.
    for (let j = 0; j < 5; j++) rawLine += `M${p2(at(k - 0.9 + j * 0.42, v - 0.05 * r + 0.05 * (j % 2)))}Q${p2(at(k - 0.6 + j * 0.42, v))} ${p2(at(k - 0.9 + j * 0.42, v + 0.05 * r))}`
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.4) / 6) * 2 * Math.PI
      const [ck, cv] = [k + Math.cos(a) * r * 0.86, v + Math.sin(a) * r * 0.15]
      const flap = 0.5 + 0.35 * Math.sin(t * 2.4 + j * 1.7 + i)
      const [p, q, tip] = [at(ck, cv - 0.07), at(ck, cv + 0.07), at(ck + 0.9, cv + 0.05 * Math.sin(a) * flap)]
      lifted += `M${p2(p)}Q${fix(tip[0])} ${fix(tip[1] - 1.6 * flap)} ${p2(tip)}Q${fix(mixPt(q, tip, 0.6)[0])} ${fix(mixPt(q, tip, 0.6)[1] + 0.4)} ${p2(q)}Z`
    }
  })

  // Luz: o brilho molhado corre onde o tubo olha para o alto, e a sombra fica do lado oposto, com o chão por baixo.
  const facing = (k: number) => {
    const m = normals[Math.min(n - 1, Math.round(k))]
    return (m[0] * LIGHT[0] + m[1] * LIGHT[1]) * side
  }
  const spec = edge((k) => facing(k) * 0.6)
  let glints = ''
  for (let k = 2; k < n - 3; k += 2) {
    const shine = Math.sin(t * 1.1 + k * 2.4) * noise(k + 0.5)
    if (shine > 0.25) glints += `M${p2(at(k, facing(k) * 0.66))}L${p2(at(k + 0.5 + shine, facing(k) * 0.66))}`
  }
  const fins = { skin: '', rays: '' }
  if (crest !== undefined) {
    const tips: Pt[] = []
    for (let k = crest; k <= n - 1.5; k += 1.6) {
      const u = (k - crest) / (n - 1.5 - crest)
      const [root, over] = [at(k, -0.95), at(k + 1.5, -0.95)]
      const m = normals[Math.min(n - 1, Math.round(k))]
      const h = 7.5 * Math.sin(Math.PI * clamp(0.12 + 0.88 * u)) ** 0.8 * (0.86 + 0.14 * Math.sin(t * 2.2 - k * 0.7))
      const tip: Pt = [over[0] - m[0] * side * h, over[1] - m[1] * side * h]
      tips.push(tip)
      fins.rays += `M${p2(root)}L${p2(tip)}`
    }
    const base = edge(-0.95, crest, n - 1).reverse()
    fins.skin = tips.length > 2 ? `M${p2(at(crest - 0.6, -0.95))}${tips.map((p, i) => (i ? `Q${p2(mixPt(mixPt(tips[i - 1], p, 0.5), at(crest + i * 1.6 - 0.8, -0.95), 0.28))} ${p2(p)}` : `L${p2(p)}`)).join('')}L${p2(base[0])}${smooth(base)}Z` : ''
  }
  return {
    body: band(1, -1),
    belly: band(inner, outer),
    // Sombra do ventre junto da borda, e a linha clara onde as placas encontram as escamas.
    under: band((k) => lerp(inner(k), outer(k), 0.62), outer),
    seam: line(edge(inner)),
    scutes, scuteLight, dark, light, saddles, rims, spots, raw, rawLine, lifted,
    shadow: band((k) => -facing(k), (k) => -facing(k) * 0.4),
    deep: band((k) => -facing(k), (k) => -facing(k) * 0.72),
    spec: line(spec),
    glints,
    crest: fins.skin,
    rays: fins.rays,
    sides: line(edge(1)) + line(edge(-1)),
  }
}

const BARE: [number, number, number][] = [[24, -0.42, 2.2], [42, -0.5, 1.9], [54, -0.3, 1.7], [12, -0.55, 1.8]]
const AMPLITUDE = [1, 0.9, 0.8, 0.4, 0]
const PACE = [6.4, 6, 5.4, 9, 9]
/** Pinta as duas voltas, cada uma na vez dela (turns): a da frente muda pouco e não precisa de todos os quadros. */
export function drawSerpent(ink: Pen, mood: Mood, t: number, turns: { tail: boolean; coils: boolean }) {
  const { s, marks } = mood
  const p = s === 4 ? fallen(t, marks) : 0
  const amp = AMPLITUDE[s] * (1 - p)
  const put = (key: string, parts: Record<string, string>) => Object.entries(parts).forEach(([name, d]) => ink.d(`${key}.${name}`, d))
  if (turns.tail && ink.has('coil.back.body')) {
    // O bote e o golpe correm pela cauda, da volta de trás à ponta.
    const lash = 20 * ring(t - marks.attack, 1.5, 2.6) - 15 * ring(t - marks.hit - 0.16, 1.7, 2.8)
    const live = backSpine(t, amp, PACE[s]).map(([x, y], i): Pt => (i < 6 ? [x, y] : [x + lash * ((i - 5) / 3) ** 1.5, y - Math.abs(lash) * 0.18 * (i - 5)]))
    put('coil.back', coil(p ? live.map((q, i) => mixPt(q, BACK_DEAD[i], p)) : live, BACK_HALF, { side: -1, pulse: 0.02 * amp, phase: t * 1.5 - 6, crest: 62, t }))
  }
  if (turns.coils && ink.has('coil.front.body')) {
    put('coil.front', coil(p ? FRONT.map((q, i) => mixPt(q, FRONT_DEAD[i], p)) : FRONT, FRONT_HALF, { side: 1, pulse: 0.026 * amp, phase: t * 1.5, waist: true, bare: BARE.slice(0, mood.lure ? 0 : [0, 1, 2, 4, 4][s]), t }))
  }
}
/** Sombra da serpente sob a água da poça, na isca. */
export const SUNKEN = coil([[362, 262], [372, 280], [420, 290], [480, 290], [520, 280], [500, 268], [440, 266]], [26, 25, 23, 20, 16, 12, 8], { side: 1, pulse: 0, phase: 0, t: 0 })

/*
 * Emenda da cintura: a pele não acaba numa borda. As escamas nascem soltas nos flancos, mais altas no osso do quadril,
 * juntam-se em fileiras conforme descem e fecham sobre a barriga, onde começam as placas do ventre. A cada faixa a
 * serpente sobe mais pela mulher.
 */
const RISE = [0, 6, 14, 24, 24]
// Contorno do quadril [altura, x] de cada lado, para nenhuma escama sair dele.
const NEAR_HIP: Pt[] = [[150, 334], [179, 338], [190, 337.6], [206, 335], [222, 332]]
const FAR_HIP: Pt[] = [[150, 391], [179, 387], [190, 386.6], [206, 390.5], [222, 391]]
const edgeAt = (y: number, hip: Pt[]) => {
  const i = Math.max(1, hip.findIndex(([h]) => h >= y))
  const [[y0, x0], [y1, x1]] = [hip[i - 1], hip[i]]
  return lerp(x0, x1, clamp((y - y0) / (y1 - y0)))
}
type HipScale = { d: string; o: number }
export function hipScales(s: number): { solid: string; loose: HipScale[]; lights: string; plates: HipScale[] } {
  const [loose, solid, lights]: [HipScale[], string[], string[]] = [[], [], []]
  for (let r = -3; r < 15; r++) {
    const y = 208 - r * 3.5
    for (let c = 0; c < 17; c++) {
      const x = 330 + c * 4.1 + (r % 2) * 2.05
      const flank = Math.abs(x - 361) / 27
      // Altura até onde as escamas chegam nesta coluna: baixa no umbigo, alta nos flancos.
      const top = 203 - (3 + RISE[s] * 0.35) - (13 + RISE[s]) * clamp(flank) ** 1.7
      const depth = (y - top) / 11
      if (depth < -0.15 + 0.35 * noise(r * 17 + c)) continue
      if (x < edgeAt(y, NEAR_HIP) + 0.8 || x > edgeAt(y, FAR_HIP) - 0.8) continue
      const k = clamp(depth + 0.25, 0.35, 1)
      const [w, h] = [2.5 * (0.6 + 0.4 * k), 3.6 * (0.6 + 0.4 * k)]
      const d = `M${fix(x - w)} ${fix(y - h * 0.4)}Q${fix(x - w * 0.9)} ${fix(y + h * 0.5)} ${fix(x)} ${fix(y + h * 0.75)}Q${fix(x + w * 0.9)} ${fix(y + h * 0.5)} ${fix(x + w)} ${fix(y - h * 0.4)}Q${fix(x)} ${fix(y - h * 0.95)} ${fix(x - w)} ${fix(y - h * 0.4)}Z`
      // Abaixo da cintura elas se desmancham sobre as da serpente, para a pele e o tubo não se encontrarem numa linha.
      if (y > 207) loose.push({ d, o: fix(clamp((221 - y) / 14, 0.1, 0.9)) })
      else if (depth > 0.95) solid.push(d)
      else loose.push({ d, o: fix(clamp(depth + 0.3, 0.16, 0.95)) })
      if (noise(r * 5 + c * 3) > 0.35) lights.push(`M${fix(x - w * 0.6)} ${fix(y - h * 0.35)}Q${fix(x - w * 0.1)} ${fix(y - h * 0.7)} ${fix(x + w * 0.45)} ${fix(y - h * 0.42)}`)
    }
  }
  const plates = Array.from({ length: 7 + Math.round(RISE[s] / 4) }, (_, i): HipScale => {
    const y = 214.4 - i * 3.7
    const w = 10.6 * (1 - Math.max(0, i - 2) / (7 + RISE[s] / 3))
    const x = 359.4 + Math.min(i, 5) * 0.6
    return { d: `M${fix(x - w)} ${fix(y - 2.4)}Q${fix(x)} ${fix(y - 1.2)} ${fix(x + w)} ${fix(y - 2.4)}L${fix(x + w * 1.03)} ${fix(y + 0.7)}Q${fix(x)} ${fix(y + 2.6)} ${fix(x - w * 1.03)} ${fix(y + 0.7)}Z`, o: fix(i < 2 ? 0.35 + 0.3 * i : clamp(1.15 - (i - 2) / (5 + RISE[s] / 4), 0.2, 1)) }
  })
  return { solid: solid.join(''), loose, lights: lights.join(''), plates }
}
/** Escamas avulsas que brilham na pele dela: na lateral do pescoço, no ombro e na têmpora, mais a cada faixa. */
const PATCHES: { at: Pt; r: [number, number]; from: number }[] = [
  { at: [388.6, 146], r: [3.6, 11], from: 1 },
  { at: [335.4, 150], r: [3.4, 10], from: 2 },
  { at: [381, 126], r: [9, 3.4], from: 2 },
  { at: [357.6, 109], r: [2.6, 7], from: 3 },
  { at: [342, 127], r: [8, 3], from: 3 },
]
export const skinScales = (s: number) => PATCHES.filter((p) => s >= p.from).flatMap(({ at: [cx, cy], r: [rx, ry] }) =>
  Array.from({ length: 9 }, (_, r) => Array.from({ length: 7 }, (_, c): Pt => [cx - rx + (c + (r % 2) * 0.5) * 2.7, cy - ry + r * 2.5]))
    .flat()
    .filter(([x, y]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.55 + 0.5 * noise(x * 3 + y))
    .map(([x, y]) => `M${fix(x - 1.25)} ${fix(y - 0.5)}Q${fix(x)} ${fix(y + 1.9)} ${fix(x + 1.25)} ${fix(y - 0.5)}`)).join('')
