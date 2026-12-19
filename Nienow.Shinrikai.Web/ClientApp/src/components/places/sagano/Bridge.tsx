import { blob, dist, noise, num, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { BRIDGE, on, PALETTE, RAIL, RIVER, SNOW, SNOW_SHADE, STATION, TUNNEL_LEFT, TUNNEL_RIGHT, type Season } from './layout'

/**
 * Ponte do Hozugawa, as bocas dos túneis das duas pontas e a estação Torokko Hozukyō. A ponte é uma treliça Warren de
 * banzo superior curvo (camelback), com montantes, pintada de verde-sálvia, 85 m de vão sem pilar no rio: as duas
 * treliças (a de cá e a de lá), o contraventamento de cima, os pórticos de entrada, o tabuleiro visto por baixo
 * (transversinas, longarinas, dormentes) e a passarela de inspeção com guarda-corpo do lado de cá. Ela se apoia nos
 * encontros de tijolo vermelho com cantos de pedra; dos encontros às bocas dos túneis e à estação seguem vigas de alma
 * cheia pretas. As bocas são ferraduras de tijolo com aduelas em cutelo, fiada de pedra, cornija e pilastras. Na
 * estação, sem funcionários, a plataforma do lado de cá com a cobertura, as placas, os bancos e os tanukis de Shigaraki.
 *
 * Bridge fica no grupo que o rio espelha: nada anima. BridgeFront repete por cima do trem o que fica entre ele e quem
 * olha (a treliça de cá e a passarela, a metade de cá das bocas, a plataforma), com as mesmas constantes.
 */

/*
 * Profundidade. Cada plano paralelo à linha (a treliça de cá, a de lá, a passarela, a face dos encontros) é desenhado
 * nas coordenadas do eixo da via e sai por plane(d), com d em metros para o lado de quem olha. Quem olha está abaixo da
 * ponte, perto da água: o plano mais perto sobe e se abre a partir do meio da tela, o mais longe desce e se fecha, e
 * entre os dois aparecem o fundo do tabuleiro e o contraventamento de cima.
 */
const VP: Pt = [640, 450]
const KX = 0.0035
const KY = 0.0095
const P = ([x, y]: Pt, d: number): Pt => [x + (x - VP[0]) * KX * d, y + (y - VP[1]) * KY * d]
const plane = (d: number) => `matrix(${1 + KX * d} 0 0 ${1 + KY * d} ${num(-VP[0] * KX * d)} ${num(-VP[1] * KY * d)})`
// O y do eixo que o plano d leva ao y da tela.
const unplaneY = (y: number, d: number) => (y + VP[1] * KY * d) / (1 + KY * d)
const NEAR = 2.4
const FAR = -2.4
const WALK = 3.4
const ABUT = 4.2

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mix = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const each = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
const shape = (pts: Pt[]) => `${line(pts)}Z`
const rect = (x0: number, y0: number, x1: number, y1: number) => `M${num(x0)} ${num(y0)}H${num(x1)}V${num(y1)}H${num(x0)}Z`
// Cabeça de rebite ou parafuso: um ponto, pintado com traço de ponta redonda.
const dots = (pts: Pt[]) => pts.map((p) => `M${pt(p)}h.01`).join('')
const ring = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`
const unit = (a: Pt, b: Pt): Pt => [(b[0] - a[0]) / dist(a, b), (b[1] - a[1]) / dist(a, b)]
// De c, r px ao longo de u e o px para o lado (a normal de u: para baixo quando u vai para a direita).
const go = (c: Pt, u: Pt, r: number, o = 0): Pt => [c[0] + u[0] * r - u[1] * o, c[1] + u[1] * r + u[0] * o]
const bar = (a: Pt, b: Pt, w: number) => {
  const u = unit(a, b)
  const len = dist(a, b)
  return shape([go(a, u, 0, w / 2), go(a, u, len, w / 2), go(a, u, len, -w / 2), go(a, u, 0, -w / 2)])
}
// Lado de uma barra que o sol pega (+1 ou -1 na normal): ele vem do alto, à direita e de trás de quem olha.
const sunSide = (u: Pt) => Math.sign(-u[1] - u[0]) || 1

// y da polilinha (de x crescente) em x.
function yAt(pts: Pt[], x: number) {
  const k = pts.findIndex((p) => p[0] >= x)
  const i = k < 1 ? (k === 0 ? 0 : pts.length - 2) : k - 1
  const [a, b] = [pts[i], pts[i + 1]]
  return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))
}
// Polilinha deslocada o px para o lado da normal, com as quinas em meia-esquadria.
function offset(pts: Pt[], o: number): Pt[] {
  const normal = (a: Pt, b: Pt): Pt => {
    const [ux, uy] = unit(a, b)
    return [-uy, ux]
  }
  return pts.map(([x, y], i) => {
    const n1 = normal(pts[Math.max(0, i - 1)], pts[Math.max(1, i)])
    const n2 = normal(pts[Math.min(i, pts.length - 2)], pts[Math.min(i + 1, pts.length - 1)])
    const m: Pt = [n1[0] + n2[0], n1[1] + n2[1]]
    const k = o / (m[0] * n1[0] + m[1] * n1[1])
    return [x + m[0] * k, y + m[1] * k]
  })
}
// Pontos a cada ~step px ao longo da polilinha.
const resample = (pts: Pt[], step: number) => pts.slice(1).flatMap((b, s) => {
  const n = Math.max(1, Math.round(dist(pts[s], b) / step))
  return Array.from({ length: n }, (_, k) => mix(pts[s], b, k / n))
}).concat([pts[pts.length - 1]])
// Envoltória convexa (cadeia monótona), para as chapas de ligação.
function hull(pts: Pt[]): Pt[] {
  const sorted = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: Pt[]) => list.reduce<Pt[]>((h, p) => {
    while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop()
    h.push(p)
    return h
  }, [])
  return [...half(sorted).slice(0, -1), ...half([...sorted].reverse()).slice(0, -1)]
}

// Linha d'água em x (o trecho de cima do contorno do rio).
const SURFACE = RIVER.slice(0, 16)
const waterAt = (x: number) => yAt(SURFACE, x)

/*
 * Neve assentada numa borda (a polilinha pts, de x crescente): grossa onde ela é quase plana, rala nas inclinadas, com
 * um beiço que passa um pouco da borda.
 */
const snowAlong = (pts: Pt[], h: number, seed: number) => {
  const r = resample(pts, 2.5)
  const depth = (i: number) => {
    const [a, b] = [r[Math.max(0, i - 1)], r[Math.min(r.length - 1, i + 1)]]
    const slope = Math.abs((b[1] - a[1]) / (b[0] - a[0] || 0.01))
    return h * Math.max(0.12, 1 - slope * 1.1) * (0.7 + 0.6 * noise(seed + i))
  }
  return shape([...r.map(([x, y], i): Pt => [x, y - depth(i)]), ...r.map(([x, y], i): Pt => [x, y + 0.3 + 0.4 * noise(seed + i + 500)]).reverse()])
}
// Pingentes de gelo pendurados numa borda reta, só em parte dela.
const icicles = (x0: number, x1: number, y: number, n: number, len: number, seed: number) => each(n, (i) => {
  if (noise(seed + i) < 0.45) return ''
  const x = lerp(x0, x1, (i + noise(seed + i * 3)) / n)
  const h = len * (0.3 + noise(seed + i * 7) * 0.7)
  return `M${num(x - 0.4)} ${num(y)}L${num(x + 0.05)} ${num(y + h)}L${num(x + 0.4)} ${num(y)}Z`
})
// Folha de bordo caída: estrela de cinco pontas achatada; a pétala de cerejeira é uma gota pequena.
const leaf = ([x, y]: Pt, r: number, rot: number) => shape(Array.from({ length: 10 }, (_, i): Pt => {
  const a = rot + (i * Math.PI) / 5
  const k = i % 2 ? 0.42 : 1
  return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.7]
}))
const petal = (c: Pt, r: number, seed: number) => blob(c, r, r * 0.55, seed, 0.25, noise(seed) * 180)
// Pontos espalhados ao longo de uma borda reta, um pouco acima e abaixo dela.
const along = (x0: number, x1: number, y: number, n: number, seed: number, spread = 0.8) =>
  Array.from({ length: n }, (_, i): Pt => [lerp(x0, x1, noise(seed + i)), y + (noise(seed + i * 3) - 0.6) * spread])
const fallen = (spots: Pt[], r: number, seed: number) => [0, 1, 2].map((tone) =>
  spots.map((c, i) => (i % 3 === tone ? leaf(c, r * (0.7 + noise(seed + i) * 0.6), noise(seed + i * 5) * 6) : '')).join(''))
const petals = (spots: Pt[], r: number, seed: number) => spots.map((c, i) => petal(c, r * (0.7 + noise(seed + i) * 0.5), seed + i)).join('')

// Folha de hera (tsuta): coração de três pontas girado rot rad.
const ivyLeaf = (c: Pt, r: number, rot: number) => {
  const u: Pt = [Math.cos(rot), Math.sin(rot)]
  const p = (dx: number, dy: number) => pt(go(c, u, dx * r, dy * r))
  return `M${p(0, 0.7)}Q${p(-1.2, 0.5)} ${p(-0.8, -0.4)}Q${p(-0.35, -0.45)} ${p(0, -1)}Q${p(0.35, -0.45)} ${p(0.8, -0.4)}Q${p(1.2, 0.5)} ${p(0, 0.7)}Z`
}
/*
 * Hera subindo do pé de um muro, em root: ramos que se abrem para cima até h px e folhas em três tons ao longo deles,
 * mais densas embaixo. No outono ela fica vermelha; no inverno sobram só os ramos.
 */
function ivy(root: Pt, w: number, h: number, seed: number, stems = 7) {
  const tones: string[][] = [[], [], []]
  const vines = Array.from({ length: stems }, (_, k) => {
    const lean = (noise(seed + k) - 0.5) * w
    const top = h * (0.45 + noise(seed + k * 3) * 0.55)
    const pts = samples(12).map((t): Pt => [root[0] + lean * t + Math.sin(t * 7 + k * 2) * 1.6, root[1] - top * t])
    pts.forEach(([x, y], i) => {
      const count = Math.round(4 - i * 0.22)
      for (let j = 0; j < count; j++) {
        const q = seed * 7 + k * 131 + i * 11 + j
        const c: Pt = [x + (noise(q) - 0.5) * 7, y + (noise(q + 1) - 0.5) * 5]
        tones[Math.floor(noise(q + 2) * 3)].push(ivyLeaf(c, 0.9 + noise(q + 3) * 0.7, noise(q + 4) * 1.4 - 0.7))
      }
    })
    return line(pts)
  }).join('')
  return { vines, leaves: tones.map((t) => t.join('')) }
}

// Aparelho de tijolo: fiadas de h px e juntas a cada w px, desencontradas meia peça de uma fiada para a outra, com
// tijolos mais queimados e mais claros salpicados.
function bond(x0: number, x1: number, y0: number, y1: number, h: number, w: number, seed: number) {
  const rows = Math.ceil((y1 - y0) / h)
  const cols = Math.ceil((x1 - x0) / w) + 1
  const brick = (r: number, c: number) => x0 + (c - (r % 2) * 0.5) * w
  const pick = (k: number, rate: number) => each(rows, (r) => each(cols, (c) => {
    if (noise(seed + k * 7717 + r * 57 + c) > rate) return ''
    return rect(Math.max(x0, brick(r, c) + 0.25), y0 + r * h + 0.25, Math.min(x1, brick(r, c) + w - 0.25), y0 + (r + 1) * h - 0.25)
  }))
  return {
    courses: each(rows, (r) => `M${num(x0)} ${num(y0 + r * h)}H${num(x1)}`),
    joints: each(rows, (r) => each(cols, (c) => {
      const x = brick(r, c) + (noise(seed + r * 31 + c) - 0.5) * 0.4
      return x > x0 && x < x1 ? `M${num(x)} ${num(y0 + r * h)}v${num(h)}` : ''
    })),
    dark: pick(1, 0.12),
    light: pick(2, 0.08),
  }
}
// Cantaria: fiadas de h px com blocos de comprimento variado em torno de w, alguns mais claros e outros mais escuros.
function ashlar(x0: number, x1: number, y0: number, y1: number, h: number, w: number, seed: number) {
  const rows = Math.ceil((y1 - y0) / h)
  const joints: string[] = []
  const tones: string[][] = [[], []]
  for (let r = 0; r < rows; r++) {
    let x = x0 + noise(seed + r) * w * 0.6
    for (let c = 0; x < x1; c++) {
      joints.push(`M${num(x)} ${num(y0 + r * h)}v${num(h)}`)
      const next = x + w * (0.6 + noise(seed + r * 37 + c) * 0.9)
      const pick = noise(seed + r * 41 + c + 900)
      if (pick < 0.34) tones[pick < 0.2 ? 0 : 1].push(rect(Math.max(x0, x + 0.3), y0 + r * h + 0.3, Math.min(x1, next - 0.3), y0 + (r + 1) * h - 0.3))
      x = next
    }
  }
  return { courses: each(rows, (r) => `M${num(x0)} ${num(y0 + r * h)}H${num(x1)}`), joints: joints.join(''), pale: tones[0].join(''), dark: tones[1].join('') }
}

// Cores da parte, por estação (primavera, verão, outono, inverno).
// Verde-sálvia da ponte, puxado pela luz de cada estação; o preto das vigas de alma cheia.
const PAINT = ['#6C8C68', '#5F885B', '#728A5C', '#6B8572']
const BLACK = ['#2A2C30', '#25272B', '#2E2B28', '#2E3036']
const BRICK = ['#A0533D', '#99503A', '#A8573B', '#955647']
const MORTAR = ['#BCAE9C', '#B4A894', '#C0AA8E', '#BEBAB6']
const STONE = ['#ADABA2', '#A6A79E', '#B3AB9A', '#B6BABE']
const CONCRETE = ['#BDBAB0', '#B6B6AC', '#C2B9A8', '#C4C8CC']
const RUST = ['#8C4C2A', '#87482A', '#975330', '#80503C']
// Tom da sombra debaixo do tabuleiro e dentro das bocas: frio no inverno, quente no outono.
const UNDER = ['#2A2E34', '#20282C', '#33282A', '#283040']
// Força do sol nas arestas acesas e quanto os musgos e a hera estão vivos.
const LIT = [0.55, 0.75, 0.65, 0.35]
const IVY = ['#86B04C', '#3F7A34', '#C42E1E', '#6A5A4E']
const IVY_DARK = ['#5A8A34', '#2C5E28', '#8E1C14', '#4E423A']
const IVY_LIGHT = ['#B4D870', '#6A9E48', '#EE7A2A', '#857262']
const VINE = ['#6A5A40', '#5A4A34', '#6A4A30', '#4E4038']
const MOSS = PALETTE.moss
const FERN = ['#80B44E', '#4E8A3A', '#AC9A48', '#7C7050']
const FALLEN = ['#B42616', '#DE561C', '#E8A42E']
const PETAL = '#F8DCE2'
const WOOD = ['#8A6A48', '#7E6242', '#8C6644', '#7A6656']
const STRAW = ['#CDA562', '#C49C58', '#D0A45C', '#BCA27A']

/*
 * Treliça. Doze painéis entre os apoios BRIDGE.truss; os nós de cima ficam nos pontos ímpares (1, 3, ..., 11) e os de
 * baixo nos pares, e as diagonais vão em zigue-zague de um a outro, um painel cada. Montantes em todos os pontos: os
 * pendurais sob os nós de cima e os postes que sobem dos nós de baixo até o meio do banzo. Os pórticos de entrada são
 * os montantes inclinados das pontas, do apoio ao nó 1 e do nó 11 ao outro apoio. Tudo em px, na linha do eixo da via.
 */
const [X0, X1] = BRIDGE.truss
const N = 12
const PW = (X1 - X0) / N
const XS = Array.from({ length: N + 1 }, (_, i) => X0 + i * PW)
const MID = (X0 + X1) / 2
// Altura do banzo de cima acima do trilho: parábola de trussEnd (nós 1 e 11) a trussMid (nós 5 e 7).
const rise = (x: number) => {
  const u = Math.max(0, Math.abs(x - MID) - PW) / (MID - X0 - 2 * PW)
  return BRIDGE.trussEnd + (BRIDGE.trussMid - BRIDGE.trussEnd) * (1 - u * u)
}
// Altura do banzo de cima; o de baixo vai de BC0 a BC1, com a linha de trabalho BW no meio.
const CH = 7
const BC0 = RAIL - 6
const BC1 = RAIL + 3
const BW = (BC0 + BC1) / 2
const ODD = [1, 3, 5, 7, 9, 11]
// Linha de trabalho do banzo de cima, do apoio esquerdo ao direito pelos pórticos.
const TOP: Pt[] = [[X0, BW], ...ODD.map((i): Pt => [XS[i], RAIL - rise(XS[i]) + CH / 2]), [X1, BW]]
const chordY = (x: number) => yAt(TOP, x)
const node = (i: number): Pt => (i % 2 ? [XS[i], chordY(XS[i])] : [XS[i], BW])
// Diagonais com a largura: as dos painéis das pontas, mais carregadas, são mais largas.
const DIAGONALS = Array.from({ length: N - 2 }, (_, k): [Pt, Pt, number] => [node(k + 1), node(k + 2), k === 0 || k === N - 3 ? 5.4 : 4.4])
const VERTICALS = XS.slice(1, -1).map((x): [Pt, Pt] => [[x, chordY(x) + CH / 2 - 0.5], [x, BC0 + 0.5]])

// Diagonal treliçada (duas abas ligadas por travessas em zigue-zague): o que passa atrás aparece entre as travessas.
function laced([a, b, w]: [Pt, Pt, number]) {
  const u = unit(a, b)
  const len = dist(a, b)
  const lit = sunSide(u)
  const flange = (o: number) => shape([go(a, u, 0, o), go(a, u, len, o), go(a, u, len, o * (1 - 2.2 / w)), go(a, u, 0, o * (1 - 2.2 / w))])
  const inner = w / 2 - 1
  const n = Math.round((len - 32) / 2.4)
  return {
    flanges: flange(w / 2) + flange(-w / 2),
    lacing: line(samples(n).map((t, k): Pt => go(a, u, 16 + t * (len - 32), k % 2 ? inner : -inner))),
    battens: [13, len - 16].map((r) => shape([go(a, u, r, w / 2), go(a, u, r + 3, w / 2), go(a, u, r + 3, -w / 2), go(a, u, r, -w / 2)])).join(''),
    lit: line([go(a, u, 12, lit * (w / 2 - 0.3)), go(a, u, len - 12, lit * (w / 2 - 0.3))]),
    dark: line([go(a, u, 12, -lit * (w / 2 - 0.3)), go(a, u, len - 12, -lit * (w / 2 - 0.3))]),
    // A neve pega na aba de cima, a que olha para o céu.
    snow: line([go(a, u, 14, -(w / 2 + 0.3)), go(a, u, len - 14, -(w / 2 + 0.3))]),
  }
}
const LACED = DIAGONALS.map(laced)

/*
 * Chapas de ligação (gussets) dos nós: a envoltória de r px de cada barra que chega (direção, alcance, largura), com os
 * rebites em duas fileiras ao longo de cada barra.
 */
type Arm = [Pt, number, number]
const arm = (c: Pt, p: Pt, r: number, w: number): Arm => [unit(c, p), r, w]
function gusset(c: Pt, arms: Arm[]) {
  const plate = hull(arms.flatMap(([u, r, w]) => [go(c, u, 0, w / 2 + 1), go(c, u, 0, -w / 2 - 1), go(c, u, r, w / 2 + 1), go(c, u, r, -w / 2 - 1)]))
  const rivets = arms.flatMap(([u, r, w]) => {
    const rows = w > 4 ? [w / 2 - 1.1, 1.1 - w / 2] : [0]
    return Array.from({ length: Math.floor((r - 3.4) / 2.3) + 1 }, (_, k) => rows.map((o) => go(c, u, 3.4 + k * 2.3, o))).flat()
  })
  return { plate, rivets }
}
function nodeGusset(i: number) {
  const c = node(i)
  const [x, y] = c
  if (i === 0 || i === N) {
    const out = i === 0 ? -1 : 1
    return gusset(c, [arm(c, TOP[i === 0 ? 1 : TOP.length - 2], 20, CH - 2), arm(c, [x - out, y], 16, 7), arm(c, [x + out, y], 7, 7), arm(c, [x, y + 1], 2, 14)])
  }
  if (i % 2) {
    const j = (i + 1) / 2
    const arms = [arm(c, TOP[j - 1], 12, CH - 2), arm(c, TOP[j + 1], 12, CH - 2), arm(c, [x, BC0], 11, 3)]
    if (i > 1) arms.push(arm(c, node(i - 1), 13, 5))
    if (i < N - 1) arms.push(arm(c, node(i + 1), 13, 5))
    return gusset(c, arms)
  }
  return gusset(c, [arm(c, [x - 1, y], 12, 7), arm(c, [x + 1, y], 12, 7), arm(c, node(i - 1), 14, 5), arm(c, node(i + 1), 14, 5), arm(c, [x, y - 1], 11, 3)])
}
// Os pendurais chegam ao banzo de baixo numa chapa pequena; os postes do meio dos painéis, ao banzo de cima.
const smallGusset = (i: number) => {
  const x = XS[i]
  if (i % 2) return gusset([x, BW], [arm([x, BW], [x - 1, BW], 7, 7), arm([x, BW], [x + 1, BW], 7, 7), arm([x, BW], [x, BW - 1], 9, 3)])
  const c: Pt = [x, chordY(x)]
  const j = i / 2
  return gusset(c, [arm(c, TOP[j], 6, CH - 2), arm(c, TOP[j + 1], 6, CH - 2), arm(c, [x, BC0], 8, 3.2)])
}
const GUSSETS = [...XS.map((_, i) => nodeGusset(i)), ...XS.slice(1, -1).map((_, k) => smallGusset(k + 1))]
// Centros das chapas do banzo de cima, para as fileiras de rebites do banzo pularem os trechos cobertos.
const SUBS: Pt[] = XS.filter((_, i) => i % 2 === 0 && i > 0 && i < N).map((x): Pt => [x, chordY(x)])
const CHORD_RIVETS = TOP.slice(1).flatMap((b, s) => {
  const a = TOP[s]
  const u = unit(a, b)
  return Array.from({ length: Math.floor(dist(a, b) / 2.8) }, (_, k) => go(a, u, k * 2.8 + 1.4))
    .filter((p) => TOP.every((q) => dist(p, q) > 13) && SUBS.every((q) => dist(p, q) > 7.5))
    .flatMap((p) => [go(p, u, 0, 1.2 - CH / 2), go(p, u, 0, CH / 2 - 1.2)])
})
const BOTTOM_RIVETS = Array.from({ length: Math.floor((X1 - X0 + 12) / 2.8) }, (_, k) => X0 - 6 + k * 2.8)
  .filter((x) => XS.every((n, i) => Math.abs(x - n) > (i % 2 ? 8 : 13)))
  .flatMap((x): Pt[] => [[x, BC0 + 1.3], [x, BC1 - 1.3]])
const RIVETS = [...GUSSETS.flatMap((g) => g.rivets), ...CHORD_RIVETS, ...BOTTOM_RIVETS]

const UPPER = offset(TOP, -CH / 2)
const LOWER = offset(TOP, CH / 2)
// Ponto qualquer do banzo de cima (entre os nós 1 e 11), para manchas e escorridos.
const onChord = (t: number, o: number): Pt => {
  const x = lerp(XS[1], XS[N - 1], t)
  return [x, chordY(x) + o]
}

const TRUSS = {
  chord: shape([...UPPER, ...LOWER.reverse()]),
  // O banzo é uma caixa: a chapa de cobertura em cima (a aresta acesa) e as cantoneiras de cima e de baixo.
  chordLit: line(offset(TOP, 0.55 - CH / 2)),
  chordAngles: line(offset(TOP, 1.7 - CH / 2)) + line(offset(TOP, CH / 2 - 1.7)),
  // Visto de baixo, aparece a face de baixo do banzo, com as travessas de treliçado dela.
  chordUnder: shape([...offset(TOP.slice(1, -1), CH / 2), ...offset(TOP.slice(1, -1), CH / 2 + 1.3).reverse()]),
  chordLacing: line(resample(TOP.slice(1, -1), 2).map((p, k) => [p[0], p[1] + CH / 2 + (k % 2 ? 1.2 : 0.1)])),
  bottom: rect(X0 - 8, BC0, X1 + 8, BC1),
  bottomLit: `M${X0 - 8} ${BC0 + 0.45}H${X1 + 8}`,
  bottomAngles: `M${X0 - 8} ${BC0 + 2.4}H${X1 + 8}M${X0 - 8} ${BC1 - 2.4}H${X1 + 8}`,
  bottomUnder: rect(X0 - 8, BC1, X1 + 8, BC1 + 1.4),
  // Emendas do banzo de baixo: talas aparafusadas no meio de alguns painéis.
  splices: [2, 5, 8, 11].map((i) => rect(XS[i] - PW / 2 - 4, BC0 + 0.8, XS[i] - PW / 2 + 4, BC1 - 0.8)).join(''),
  spliceBolts: dots([2, 5, 8, 11].flatMap((i) => [-3, -1.5, 1.5, 3].flatMap((dx): Pt[] => [[XS[i] - PW / 2 + dx, BC0 + 2.2], [XS[i] - PW / 2 + dx, BC1 - 2.2]]))),
  verticals: VERTICALS.map(([a, b]) => bar(a, b, 3)).join(''),
  verticalLit: VERTICALS.map(([[x, y0], [, y1]]) => `M${num(x + 1.15)} ${num(y0)}V${num(y1)}`).join(''),
  verticalDark: VERTICALS.map(([[x, y0], [, y1]]) => `M${num(x - 1.2)} ${num(y0)}V${num(y1)}`).join(''),
  // Cantoneiras de reforço que atravessam os montantes a meia altura.
  verticalTies: VERTICALS.map(([[x, y0], [, y1]]) => rect(x - 1.9, lerp(y0, y1, 0.5) - 0.7, x + 1.9, lerp(y0, y1, 0.5) + 0.7)).join(''),
  flanges: LACED.map((m) => m.flanges).join(''),
  lacing: LACED.map((m) => m.lacing).join(''),
  battens: LACED.map((m) => m.battens).join(''),
  diagonalLit: LACED.map((m) => m.lit).join(''),
  diagonalDark: LACED.map((m) => m.dark).join(''),
  gussets: GUSSETS.map((g) => shape(g.plate)).join(''),
  rivets: dots(RIVETS),
  rivetsLit: dots(RIVETS.map(([x, y]): Pt => [x + 0.18, y - 0.2])),
  // A tinta cansada de sol: manchas mais claras e foscas na metade de cima do banzo.
  wear: each(34, (i) => blob(onChord(noise(i + 300), -1.2 + (noise(i + 301) - 0.5) * 2), 2 + noise(i + 302) * 4, 0.7 + noise(i + 303) * 0.7, 310 + i, 0.5)),
  // Ferrugem onde a água para: na aba de baixo do banzo inferior, sob as chapas e nos pés dos montantes.
  rust: [
    ...XS.map((x, i) => blob([x + (noise(i + 400) - 0.5) * 8, BC1 - 1.4], 3 + noise(i + 401) * 5, 1 + noise(i + 402) * 0.8, 410 + i, 0.5)),
    ...ODD.map((i) => blob([XS[i] + (noise(i + 420) - 0.5) * 3, chordY(XS[i]) + 11], 1.4, 2, 430 + i, 0.5)),
    ...Array.from({ length: 16 }, (_, k) => blob(onChord(noise(k + 440), CH / 2 - 1.2), 1.2 + noise(k + 441) * 2, 0.7, 450 + k, 0.5)),
  ].join(''),
  streaks: [
    ...XS.flatMap((x, i) => Array.from({ length: 4 }, (_, k) =>
      `M${num(x + (noise(i * 9 + k + 460) - 0.5) * 18)} ${num(BC0 + 1.5 + noise(i * 9 + k + 470) * 2)}v${num(2.5 + noise(i * 9 + k + 480) * 5)}`)),
    ...Array.from({ length: 46 }, (_, k) => {
      const [x, y] = onChord(noise(k + 490), 1.2 - CH / 2)
      return `M${num(x)} ${num(y)}v${num(1.5 + noise(k + 491) * 3.5)}`
    }),
  ].join(''),
  snowTop: snowAlong(UPPER.slice(0), 2.6, 520),
  snowBottom: snowAlong([[X0 - 8, BC0], [X1 + 8, BC0]], 1.5, 560),
  snowDiagonals: LACED.map((m) => m.snow).join(''),
  // Placa de fabricante no pórtico de cá.
  plate: (() => {
    const u = unit(TOP[0], TOP[1])
    const c = go(TOP[0], u, 22)
    return shape([go(c, u, -2.2, -1.8), go(c, u, 2.2, -1.8), go(c, u, 2.2, 1.8), go(c, u, -2.2, 1.8)])
  })(),
}

function Truss({ s, d, far = false }: { s: Season; d: number; far?: boolean }) {
  const paint = far ? shade(PAINT[s], 0.68) : PAINT[s]
  const light = shade(paint, far ? 1.25 : 1.5)
  const dark = shade(paint, 0.52)
  return (
    <g transform={plane(d)}>
      <path d={TRUSS.lacing} fill="none" stroke={shade(paint, 0.86)} strokeWidth={0.5} />
      <path d={TRUSS.flanges + TRUSS.battens} fill={paint} />
      <path d={TRUSS.diagonalDark} fill="none" stroke={dark} strokeWidth={0.35} />
      <path d={TRUSS.diagonalLit} fill="none" stroke={light} strokeWidth={0.4} opacity={LIT[s]} />
      <path d={TRUSS.verticals} fill={paint} />
      <path d={TRUSS.verticalDark} stroke={dark} strokeWidth={0.5} />
      <path d={TRUSS.verticalLit} stroke={light} strokeWidth={0.45} opacity={LIT[s]} />
      <path d={TRUSS.verticalTies} fill={shade(paint, 0.9)} stroke={dark} strokeWidth={0.2} />
      <path d={TRUSS.chordUnder} fill={shade(paint, 0.42)} />
      <path d={TRUSS.chordLacing} fill="none" stroke={shade(paint, 0.7)} strokeWidth={0.3} />
      <path d={TRUSS.chord} fill={paint} />
      <path d={TRUSS.chordAngles} fill="none" stroke={dark} strokeWidth={0.3} opacity={0.7} />
      <path d={TRUSS.chordLit} fill="none" stroke={light} strokeWidth={0.8} opacity={LIT[s]} />
      <path d={TRUSS.bottomUnder} fill={shade(paint, 0.4)} />
      <path d={TRUSS.bottom} fill={paint} />
      <path d={TRUSS.bottomAngles} stroke={dark} strokeWidth={0.3} opacity={0.7} />
      <path d={TRUSS.bottomLit} stroke={light} strokeWidth={0.7} opacity={LIT[s]} />
      <path d={TRUSS.splices} fill={shade(paint, 1.08)} stroke={dark} strokeWidth={0.2} />
      <path d={TRUSS.spliceBolts} stroke={dark} strokeWidth={0.7} strokeLinecap="round" />
      <path d={TRUSS.wear} fill={light} opacity={0.16} />
      <path d={TRUSS.gussets} fill={shade(paint, 1.07)} stroke={dark} strokeWidth={0.3} />
      <path d={TRUSS.rivets} stroke={dark} strokeWidth={0.75} strokeLinecap="round" />
      <path d={TRUSS.rivetsLit} stroke={light} strokeWidth={0.32} strokeLinecap="round" opacity={0.8 * LIT[s]} />
      <path d={TRUSS.rust} fill={RUST[s]} opacity={far ? 0.3 : 0.42} />
      <path d={TRUSS.streaks} stroke={RUST[s]} strokeWidth={0.4} opacity={0.38} />
      {!far && <path d={TRUSS.plate} fill="#C8C2AE" stroke="#4A4A40" strokeWidth={0.2} />}
      <g opacity={on(s, 3)}>
        <path d={TRUSS.snowTop} fill={SNOW} />
        <path d={TRUSS.snowBottom} fill={SNOW} />
        <path d={TRUSS.snowDiagonals} fill="none" stroke={SNOW} strokeWidth={0.8} strokeLinecap="round" opacity={0.85} />
        <path d={TRUSS.snowTop} fill="none" stroke={SNOW_SHADE} strokeWidth={0.25} opacity={0.6} />
      </g>
    </g>
  )
}

/*
 * Passarela de inspeção do lado de cá, de ponta a ponta da ponte (nas vigas de acesso também): consoles que saem da
 * treliça, a grade do piso com a calha de cabos, rodapé, montantes e dois corrimãos. Fica na frente das rodas do trem.
 */
const [WALK0, WALK1] = [BRIDGE.left, BRIDGE.right]
const WALK_FLOOR = RAIL + 1.6
const RAIL_TOP = RAIL - 7
const POSTS = Array.from({ length: Math.floor((WALK1 - WALK0) / 9.6) + 1 }, (_, k) => WALK0 + k * 9.6)
const WALKWAY = {
  fascia: rect(WALK0, WALK_FLOOR, WALK1, WALK_FLOOR + 2.6),
  fasciaLit: `M${WALK0} ${WALK_FLOOR + 0.3}H${WALK1}`,
  toe: rect(WALK0, WALK_FLOOR - 1.2, WALK1, WALK_FLOOR),
  trough: rect(WALK0, WALK_FLOOR - 2.4, WALK1, WALK_FLOOR - 1.2),
  troughLids: each(Math.floor((WALK1 - WALK0) / 5), (k) => `M${WALK0 + k * 5} ${WALK_FLOOR - 2.4}v1.2`),
  posts: POSTS.map((x) => rect(x - 0.35, RAIL_TOP, x + 0.35, WALK_FLOOR)).join(''),
  rails: `M${WALK0} ${RAIL_TOP + 0.4}H${WALK1}M${WALK0} ${RAIL_TOP + 4.6}H${WALK1}`,
  // Consoles: vistos de frente, cada um é um esquadro sob a borda da passarela.
  brackets: XS.flatMap((x) => [x, x + PW / 2]).filter((x) => x > X0 + 20 && x < X1 - 20).map((x) => shape([[x - 0.5, WALK_FLOOR + 2.6], [x + 0.5, WALK_FLOOR + 2.6], [x + 0.4, WALK_FLOOR + 7.4], [x - 0.4, WALK_FLOOR + 7.4]])).join(''),
  snowRail: snowAlong([[WALK0, RAIL_TOP], [WALK1, RAIL_TOP]], 0.9, 600),
  snowFloor: snowAlong([[WALK0, WALK_FLOOR - 2.4], [WALK1, WALK_FLOOR - 2.4]], 1.4, 640),
  icicles: icicles(X0, X1, WALK_FLOOR + 2.6, 90, 3.2, 680),
  leaves: fallen(along(WALK0, WALK1, WALK_FLOOR - 2.6, 70, 700), 0.8, 710),
  petals: petals(along(WALK0, WALK1, WALK_FLOOR - 2.6, 50, 760), 0.6, 770),
}
// As pontas das transversinas, que pendem do banzo de baixo da treliça de cá com as cantoneiras de ligação.
const BEAM_ENDS = {
  ends: XS.map((x) => rect(x - 2.2, BC1, x + 2.2, BC1 + 8.6)).join(''),
  flange: XS.map((x) => rect(x - 2.6, BC1 + 7.6, x + 2.6, BC1 + 8.8)).join(''),
  knees: XS.map((x) => `M${num(x - 2.2)} ${BC1 + 0.5}L${num(x - 5)} ${BC1}M${num(x + 2.2)} ${BC1 + 0.5}L${num(x + 5)} ${BC1}`).join(''),
  bolts: dots(XS.flatMap((x): Pt[] => [[x - 1, BC1 + 2], [x + 1, BC1 + 2], [x - 1, BC1 + 4.4], [x + 1, BC1 + 4.4]])),
}

function Walkway({ s }: { s: Season }) {
  const paint = PAINT[s]
  const dark = shade(paint, 0.5)
  return (
    <>
      <g transform={plane(NEAR)}>
        <path d={BEAM_ENDS.ends} fill={shade(paint, 0.62)} />
        <path d={BEAM_ENDS.flange} fill={shade(paint, 0.5)} />
        <path d={BEAM_ENDS.knees} stroke={shade(paint, 0.6)} strokeWidth={0.6} />
        <path d={BEAM_ENDS.bolts} stroke={shade(paint, 0.35)} strokeWidth={0.6} strokeLinecap="round" />
      </g>
      <g transform={plane(WALK)}>
        <path d={WALKWAY.brackets} fill={shade(paint, 0.7)} />
        <path d={WALKWAY.trough} fill={shade(CONCRETE[s], 0.75)} />
        <path d={WALKWAY.troughLids} stroke={shade(CONCRETE[s], 0.5)} strokeWidth={0.2} />
        <path d={WALKWAY.toe} fill={shade(paint, 0.85)} />
        <path d={WALKWAY.fascia} fill={paint} />
        <path d={WALKWAY.fasciaLit} stroke={shade(paint, 1.45)} strokeWidth={0.5} opacity={LIT[s]} />
        <path d={WALKWAY.posts} fill={shade(paint, 0.9)} />
        <path d={WALKWAY.rails} stroke={shade(paint, 1.1)} strokeWidth={0.75} />
        <path d={WALKWAY.rails} stroke={dark} strokeWidth={0.25} transform="translate(0 0.35)" />
        <path d={WALKWAY.leaves[0]} fill={FALLEN[0]} opacity={on(s, 2)} />
        <path d={WALKWAY.leaves[1]} fill={FALLEN[1]} opacity={on(s, 2)} />
        <path d={WALKWAY.leaves[2]} fill={FALLEN[2]} opacity={on(s, 2)} />
        <path d={WALKWAY.petals} fill={PETAL} opacity={on(s, 0)} />
        <g opacity={on(s, 3)}>
          <path d={WALKWAY.snowFloor} fill={SNOW} />
          <path d={WALKWAY.snowRail} fill={SNOW} />
          <path d={WALKWAY.icicles} fill="#E6EEF6" opacity={0.85} />
        </g>
      </g>
    </>
  )
}

// A treliça de cá com a passarela: na cena (para o reflexo) e de novo por cima do trem.
const NearSide = ({ s }: { s: Season }) => (
  <>
    <Truss s={s} d={NEAR} />
    <Walkway s={s} />
  </>
)

/*
 * O fundo do tabuleiro, visto de baixo entre as duas treliças: a laje escura, as longarinas sob os trilhos, as
 * transversinas em cada nó com a mesa de baixo, e o contraventamento inferior em X entre elas.
 */
const deckQuad = (x0: number, x1: number, y0: number, y1: number, d: number) => shape([P([x0, y0], d), P([x1, y0], d), P([x1, y1], d), P([x0, y1], d)])
const UNDERSIDE = {
  deck: shape([P([X0 - 8, BC1], NEAR), P([X1 + 8, BC1], NEAR), P([X1 + 8, BC1], FAR), P([X0 - 8, BC1], FAR)]),
  stringerFar: deckQuad(X0, X1, BC1, BC1 + 8, -0.9),
  stringer: deckQuad(X0, X1, BC1, BC1 + 8, 0.9),
  stringerFlange: line([P([X0, BC1 + 7], 0.9), P([X1, BC1 + 7], 0.9)]),
  stringerStiffeners: each(N * 4, (k) => line([P([X0 + (k + 0.5) * PW / 4, BC1 + 0.5], 0.9), P([X0 + (k + 0.5) * PW / 4, BC1 + 7], 0.9)])),
  laterals: each(N, (i) => line([P([XS[i], BC1 + 8.5], NEAR), P([XS[i + 1], BC1 + 8.5], FAR)]) + line([P([XS[i], BC1 + 8.5], FAR), P([XS[i + 1], BC1 + 8.5], NEAR)])),
  // A face da transversina que quem olha vê (a que dá para o meio da tela) e a mesa de baixo.
  beamSides: XS.map((x) => {
    const f = x < VP[0] ? x + 1.8 : x - 1.8
    return shape([P([f, BC1], NEAR), P([f, BC1 + 9.5], NEAR), P([f, BC1 + 9.5], FAR), P([f, BC1], FAR)])
  }).join(''),
  beamFlanges: XS.map((x) => shape([P([x - 2.4, BC1 + 9.5], NEAR), P([x + 2.4, BC1 + 9.5], NEAR), P([x + 2.4, BC1 + 9.5], FAR), P([x - 2.4, BC1 + 9.5], FAR)])).join(''),
  // Canos de dreno que descem das calhas do tabuleiro em alguns nós.
  drains: [3, 6, 9].map((i) => line([P([XS[i] + 6, BC1 + 1], 0.2), P([XS[i] + 6, BC1 + 14], 0.2)])).join(''),
}

/*
 * Contraventamento de cima, visto de baixo entre os dois banzos: as travessas em cada nó de cima, os X entre elas, os
 * esquadros (mãos-francesas) que descem para os pendurais e, nas pontas, o pórtico de entrada: a chapa de travamento
 * entre os dois montantes inclinados.
 */
const portalQuad = (end: 0 | 1, t0: number, t1: number) => {
  const [a, b] = end ? [TOP[TOP.length - 1], TOP[TOP.length - 2]] : [TOP[0], TOP[1]]
  return shape([P(mix(a, b, t0), NEAR), P(mix(a, b, t1), NEAR), P(mix(a, b, t1), FAR), P(mix(a, b, t0), FAR)])
}
const portalLattice = (end: 0 | 1) => {
  const [a, b] = end ? [TOP[TOP.length - 1], TOP[TOP.length - 2]] : [TOP[0], TOP[1]]
  return each(7, (k) => {
    const [t0, t1] = [lerp(0.58, 0.96, k / 7), lerp(0.58, 0.96, (k + 1) / 7)]
    return line([P(mix(a, b, t0), k % 2 ? NEAR : FAR), P(mix(a, b, t1), k % 2 ? FAR : NEAR)])
  })
}
const BRACING = {
  struts: ODD.map((i) => line([P(node(i), NEAR), P(node(i), FAR)])).join(''),
  laterals: ODD.slice(0, -1).map((i) => line([P(node(i), NEAR), P(node(i + 2), FAR)]) + line([P(node(i), FAR), P(node(i + 2), NEAR)])).join(''),
  knees: ODD.slice(1, -1).map((i) => {
    const [x, y] = node(i)
    return line([P([x, y + 13], NEAR), P([x, y + 3], -0.6)]) + line([P([x, y + 13], FAR), P([x, y + 3], 0.6)])
  }).join(''),
  portals: portalQuad(0, 0.58, 0.97) + portalQuad(1, 0.58, 0.97),
  portalBars: [0, 1].map((e) => portalQuad(e as 0 | 1, 0.58, 0.62) + portalQuad(e as 0 | 1, 0.93, 0.97)).join(''),
  portalLattice: portalLattice(0) + portalLattice(1),
}

/*
 * Via: dormentes de madeira com as pontas para fora das longarinas, trilhos e, por dentro deles, os contratrilhos que
 * seguram o trem na ponte se ele descarrilar. Vai de boca a boca; na ponte quase tudo fica atrás do banzo de cá.
 */
const TRACK = [TUNNEL_LEFT.x - 6, TUNNEL_RIGHT.x + 6]
const TIES = Array.from({ length: Math.floor((TRACK[1] - TRACK[0]) / 4.6) }, (_, k) => TRACK[0] + k * 4.6 + noise(k + 800) * 0.6)
const TRACKWORK = {
  ties: TIES.map((x) => rect(x, RAIL + 1.5, x + 2.1, RAIL + 3.4)).join(''),
  tieTops: TIES.map((x) => `M${num(x)} ${RAIL + 1.7}h2.1`).join(''),
  rail: rect(TRACK[0], RAIL, TRACK[1], RAIL + 1.5),
  railHead: `M${TRACK[0]} ${RAIL + 0.25}H${TRACK[1]}`,
  guard: rect(X0 - 20, RAIL + 0.6, X1 + 20, RAIL + 1.5),
  clips: dots(TIES.map((x): Pt => [x + 1, RAIL + 1.3])),
}

function Track({ s }: { s: Season }) {
  const wood = shade(WOOD[s], 0.55)
  return (
    <>
      <g transform={plane(1.2)}>
        <path d={TRACKWORK.ties} fill={wood} />
        <path d={TRACKWORK.tieTops} stroke={shade(wood, 1.5)} strokeWidth={0.3} />
        <path d={TRACKWORK.ties} fill={SNOW} opacity={on(s, 3) * 0.5} />
      </g>
      <g transform={plane(0.35)}>
        <path d={TRACKWORK.guard} fill="#3A3634" />
      </g>
      <g transform={plane(0.53)}>
        <path d={TRACKWORK.rail} fill="#4A4642" />
        <path d={TRACKWORK.railHead} stroke="#C8C6C0" strokeWidth={0.45} opacity={0.8} />
        <path d={TRACKWORK.clips} stroke="#2A2826" strokeWidth={0.6} strokeLinecap="round" />
      </g>
    </>
  )
}

/*
 * Aparelhos de apoio sobre os encontros, um sob cada treliça: o fixo à esquerda (balancim com pino) e o móvel à direita
 * (sobre roletes), com a placa de base chumbada no capeamento.
 */
const bearing = (x: number, rollers: boolean) => [
  rect(x - 6, BC1 + 5.2, x + 6, BC1 + 6.6),
  shape([[x - 4.2, BC1], [x + 4.2, BC1], [x + 3, BC1 + (rollers ? 3 : 5.2)], [x - 3, BC1 + (rollers ? 3 : 5.2)]]),
  rollers ? [-3, 0, 3].map((dx) => ring([x + dx, BC1 + 4.1], 1.1)).join('') : ring([x, BC1 + 2.2], 1.3),
].join('')
const BEARINGS = bearing(X0, false) + bearing(X1, true)

function Bearings({ s }: { s: Season }) {
  return (
    <>
      {[FAR, NEAR].map((d) => (
        <g key={d} transform={plane(d)}>
          <path d={BEARINGS} fill={shade(PAINT[s], d < 0 ? 0.5 : 0.75)} stroke={shade(PAINT[s], 0.35)} strokeWidth={0.3} />
          <path d={BEARINGS} fill={RUST[s]} opacity={0.3} />
        </g>
      ))}
    </>
  )
}

/*
 * Vigas de alma cheia pretas: das pontas da treliça à boca do túnel esquerdo e à estação, apoiadas na rocha por um
 * bloco de pedra e no próprio encontro. Mesas de cima e de baixo, enrijecedores a cada ~40 cm e as fileiras de rebites.
 */
const SPANS: Pt[] = [[BRIDGE.left - 4, X0 - 18], [X1 + 14, STATION.x0 + 34]]
const GIRDER_TOP = RAIL + 3.4
const GIRDER_BOT = RAIL + 10.4
const GIRDERS = {
  web: SPANS.map(([a, b]) => rect(a, GIRDER_TOP, b, GIRDER_BOT)).join(''),
  flanges: SPANS.map(([a, b]) => rect(a - 0.6, GIRDER_TOP, b + 0.6, GIRDER_TOP + 1.2) + rect(a - 0.6, GIRDER_BOT - 1.2, b + 0.6, GIRDER_BOT)).join(''),
  stiffeners: SPANS.map(([a, b]) => each(Math.floor((b - a) / 4) + 1, (k) => rect(a + k * 4 - 0.35, GIRDER_TOP + 1.2, a + k * 4 + 0.35, GIRDER_BOT - 1.2))).join(''),
  lit: SPANS.map(([a, b]) => `M${a} ${GIRDER_TOP + 0.3}H${b}` + each(Math.floor((b - a) / 4) + 1, (k) => `M${num(a + k * 4 + 0.4)} ${GIRDER_TOP + 1.3}V${GIRDER_BOT - 1.3}`)).join(''),
  rivets: dots(SPANS.flatMap(([a, b]) => Array.from({ length: Math.floor((b - a) / 1.6) }, (_, k) => a + 0.8 + k * 1.6).flatMap((x): Pt[] => [[x, GIRDER_TOP + 0.6], [x, GIRDER_BOT - 0.6]]))),
  shoes: SPANS.flatMap(([a, b]) => [a + 2, b - 2]).map((x) => rect(x - 2.4, GIRDER_BOT, x + 2.4, GIRDER_BOT + 1.6)).join(''),
  rust: SPANS.map(([a, b], k) => each(8, (i) => blob([lerp(a, b, noise(k * 40 + i + 820)), GIRDER_BOT - 1.5], 1.5 + noise(i + 830) * 2.5, 0.8, 840 + i, 0.5))).join(''),
  snow: SPANS.map(([a, b], k) => snowAlong([[a - 0.6, GIRDER_TOP], [b + 0.6, GIRDER_TOP]], 1.2, 860 + k * 30)).join(''),
}
// Bloco de pedra na boca esquerda que recebe a ponta da viga de acesso.
const SEAT: Pt = [BRIDGE.left + 2, GIRDER_BOT + 1.6]

function Girders({ s }: { s: Season }) {
  const black = BLACK[s]
  return (
    <g transform={plane(1)}>
      <path d={GIRDERS.web} fill={black} />
      <path d={GIRDERS.stiffeners} fill={shade(black, 1.5)} />
      <path d={GIRDERS.flanges} fill={shade(black, 1.25)} />
      <path d={GIRDERS.lit} stroke={shade(black, 2.6)} strokeWidth={0.35} opacity={LIT[s]} />
      <path d={GIRDERS.rivets} stroke={shade(black, 2.2)} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
      <path d={GIRDERS.rust} fill={RUST[s]} opacity={0.35} />
      <path d={GIRDERS.shoes} fill={shade(black, 1.6)} />
      <path d={GIRDERS.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Encontros de tijolo vermelho-ferrugem em aparelho inglês, com os cantos de pedra cinza (cunhais alternados, compridos
 * e curtos), uma cinta de pedra a meia altura, o capeamento de pedra em cima, onde assentam os apoios, e a fundação de
 * blocos de granito descendo à água, mais larga em dois degraus. As faces têm talude (abrem para baixo). O da direita
 * tem uma passagem em arco para o caminho da margem. Tudo no plano da face da frente (ABUT); a face que dá para o rio
 * sai entre esse plano e o de trás: acesa no da esquerda (olha para o sol), na sombra no da direita.
 */
const ABUT_TOP = BC1 + 6.6
const ABUT_TALL = 170
type Abut = { x: number; arch: boolean; seed: number; river: 1 | -1 }
const ABUTS: Abut[] = [{ x: X0, arch: false, seed: 1200, river: 1 }, { x: X1, arch: true, seed: 1400, river: -1 }]
const halfAt = (y: number) => lerp(30, 38, Math.min(1, (y - ABUT_TOP) / ABUT_TALL))
// Fundo da face em bx: a linha d'água, levada ao plano da face.
const footAt = (bx: number) => unplaneY(waterAt(P([bx, 0], ABUT)[0]), ABUT) + 2
const ARCH_R = 10
const JP = "'Hiragino Kaku Gothic ProN', 'Yu Gothic', 'Meiryo', 'Noto Sans JP', sans-serif"

function abutment({ x, arch, seed, river }: Abut) {
  const [l, r] = [x - 38, x + 38]
  const bottom = (a: number, b: number) => samples(16).map((t): Pt => [lerp(a, b, t), footAt(lerp(a, b, t)) + 2])
  const foot = bottom(r, l)
  const low = Math.min(...foot.map(([, y]) => y))
  const deep = Math.max(...foot.map(([, y]) => y))
  const base = low - 26
  const edge = (k: number, y: number) => x + k * halfAt(y)
  const sideX = edge(river, ABUT_TOP)
  const sideFoot = edge(river, low)
  const shore = (d: number): Pt => {
    const [sx] = P([sideFoot, 0], d)
    return [sx, waterAt(sx) + 2]
  }
  const quoins = [-1, 1].map((k) => each(Math.floor((base - ABUT_TOP - 4) / 5), (i) => {
    const y = ABUT_TOP + 3 + i * 5
    const w = i % 2 ? 5 : 9
    return shape([[edge(k, y), y], [edge(k, y) - k * w, y], [edge(k, y + 5) - k * w, y + 5], [edge(k, y + 5), y + 5]])
  })).join('')
  const belt = (y: number, o: number): Pt[] => [[edge(-1, y) - o, y], [edge(1, y) + o, y]]
  const cx = x + 4
  const top = low - 54
  const archPts = samples(14).map((t): Pt => [cx - ARCH_R * Math.cos(Math.PI * t), top + ARCH_R - ARCH_R * Math.sin(Math.PI * t)])
  // A outra ponta da passagem, vista pela abertura: deslocada para o meio da tela pela profundidade do encontro.
  const [fx, fy] = P([cx, top], -ABUT)
  const [nx, ny] = P([cx, top], ABUT)
  return {
    outline: shape([[x - 30, ABUT_TOP], [x + 30, ABUT_TOP], ...foot]),
    bond: bond(l, r, ABUT_TOP, base, 2.2, 4.6, seed),
    quoins,
    belt: shape([...belt(ABUT_TOP + 52, 1.5), ...belt(ABUT_TOP + 56, 1.5).reverse()]),
    beltLine: line(belt(ABUT_TOP + 52.4, 1.5)),
    beltShadow: line(belt(ABUT_TOP + 56.6, 0)),
    coping: rect(x - 33, ABUT_TOP - 3, x + 33, ABUT_TOP + 2.4),
    copingJoints: each(8, (k) => `M${num(x - 33 + (k + 0.5) * 8.25)} ${ABUT_TOP - 3}v5.4`),
    copingLit: `M${x - 33} ${ABUT_TOP - 2.6}H${x + 33}`,
    drip: `M${x - 31} ${ABUT_TOP + 3}H${x + 31}`,
    footing: shape([[l - 3, base], [r + 3, base], [r + 3, base + 13], [r + 6, base + 13], ...bottom(r + 6, l - 6), [l - 6, base + 13], [l - 3, base + 13]]),
    footingStones: ashlar(l - 6, r + 6, base, deep + 4, 6.5, 12, seed + 50),
    footingSteps: `M${l - 3} ${base}H${r + 3}M${l - 6} ${base + 13}H${r + 6}`,
    // A faixa molhada rente à água, com o limo verde e a marca da cheia.
    wet: shape([[l - 6, low - 9], [r + 6, low - 9], ...bottom(r + 6, l - 6)]),
    algae: `M${l - 6} ${num(low - 5)}H${r + 6}`,
    floodMark: `M${l - 3} ${num(low - 19)}H${r + 3}`,
    side: shape([P([sideX, ABUT_TOP], ABUT), P([sideX, ABUT_TOP], -ABUT), shore(-ABUT), shore(ABUT)]),
    sideCourses: each(Math.floor((low - ABUT_TOP) / 2.2), (i) => {
      const y = ABUT_TOP + i * 2.2
      return line([P([edge(river, y), y], ABUT), P([edge(river, y), y], -ABUT)])
    }),
    sideCoping: shape([P([x + river * 33, ABUT_TOP - 3], ABUT), P([x + river * 33, ABUT_TOP - 3], -ABUT), P([x + river * 33, ABUT_TOP + 2.4], -ABUT), P([x + river * 33, ABUT_TOP + 2.4], ABUT)]),
    // Escorridos de ferrugem descendo dos apoios e o salitre branco que a água tira das juntas.
    rust: each(9, (i) => `M${num(x + (i - 4) * 1.6 + (noise(seed + i) - 0.5) * 1.5)} ${ABUT_TOP + 2}v${num(8 + noise(seed + i * 3) * 34)}`),
    salt: each(14, (i) => `M${num(lerp(x - 34, x + 34, noise(seed + i + 70)))} ${num(i % 3 ? ABUT_TOP + 56.5 : ABUT_TOP + 2.5)}v${num(3 + noise(seed + i + 80) * 12)}`),
    weeps: [-14, 14].map((dx) => rect(x + dx - 1, ABUT_TOP + 84, x + dx + 1, ABUT_TOP + 86)).join(''),
    weepStains: [-14, 14].map((dx) => `M${x + dx} ${ABUT_TOP + 86}v${num(10 + noise(seed + dx) * 14)}`).join(''),
    // Escada de marinheiro de inspeção, da sapata ao capeamento, e a régua de nível d'água pintada na sapata.
    ladder: `M${x - 23} ${ABUT_TOP + 3}V${num(base)}M${x - 21} ${ABUT_TOP + 3}V${num(base)}` + each(Math.floor((base - ABUT_TOP - 4) / 1.6), (i) => `M${x - 23} ${num(ABUT_TOP + 4 + i * 1.6)}h2`),
    ladderHoops: each(Math.floor((base - ABUT_TOP - 30) / 6), (i) => `M${x - 23.4} ${num(ABUT_TOP + 24 + i * 6)}q1.4 1.8 2.8 0`),
    gauge: rect(x + 14, low - 30, x + 17, low + 2),
    gaugeBands: each(16, (i) => (i % 2 ? '' : rect(x + 14, low - 30 + i * 2, x + 17, low - 29 + i * 2))),
    gaugeTicks: each(8, (i) => `M${x + 13.2} ${num(low - 30 + i * 4)}h1`),
    moss: each(18, (i) => blob([lerp(l, r, noise(seed + i + 90)), low - 10 - noise(seed + i + 91) * 16], 1.4 + noise(seed + i + 92) * 2.4, 0.8 + noise(seed + i + 93), seed + i + 94, 0.5))
      + each(8, (i) => blob([lerp(x - 32, x + 32, noise(seed + i + 110)), ABUT_TOP + 51.2], 1 + noise(seed + i + 111) * 2, 0.6, seed + i + 112, 0.4)),
    ivy: ivy([x - river * 34, low - 22], 30, 110, seed + 130, 6),
    opening: arch ? shape([[cx - ARCH_R, deep + 4], ...archPts, [cx + ARCH_R, deep + 4]]) : '',
    archRing: arch ? shape([...archPts, ...offset(archPts, -4).reverse()]) : '',
    archJoints: arch ? each(11, (k) => {
      const a = Math.PI * ((k + 0.5) / 11)
      const p = (rr: number) => `${num(cx - rr * Math.cos(a))} ${num(top + ARCH_R - rr * Math.sin(a))}`
      return `M${p(ARCH_R)}L${p(ARCH_R + 4)}`
    }) : '',
    keystone: shape([[cx - 1.4, top - 5], [cx + 1.4, top - 5], [cx + 1, top + 0.6], [cx - 1, top + 0.6]]),
    through: `translate(${num((fx - nx) / (1 + KX * ABUT))} ${num((fy - ny) / (1 + KY * ABUT))})`,
    snow: snowAlong([[x - 33, ABUT_TOP - 3], [x + 33, ABUT_TOP - 3]], 2.4, seed + 160)
      + snowAlong(belt(ABUT_TOP + 52, 1.5), 1.4, seed + 170)
      + snowAlong([[l - 6, base + 13], [l - 3, base + 13]], 1.2, seed + 180) + snowAlong([[r + 3, base + 13], [r + 6, base + 13]], 1.2, seed + 190),
    leaves: fallen(along(x - 33, x + 33, ABUT_TOP - 3, 16, seed + 200, 0.6), 0.9, seed + 210),
    petals: petals(along(x - 33, x + 33, ABUT_TOP - 3, 12, seed + 220, 0.6), 0.6, seed + 230),
  }
}
const ABUTMENTS = ABUTS.map(abutment)

function Abutment({ k, s }: { k: number; s: Season }) {
  const def = useDef()
  const a = ABUTMENTS[k]
  const { river, x, arch } = ABUTS[k]
  const brick = BRICK[s]
  const stone = STONE[s]
  // A face do rio do encontro esquerdo olha para o sol; a do direito fica na sombra.
  const sideTone = river > 0 ? 1.12 : 0.62
  const clip = `sg-bridge-abut-${k}`
  return (
    <g>
      <path d={a.side} fill={shade(brick, sideTone)} />
      <path d={a.sideCourses} stroke={shade(MORTAR[s], sideTone * 0.8)} strokeWidth={0.3} opacity={0.6} />
      <path d={a.sideCoping} fill={shade(stone, sideTone)} />
      <g transform={plane(ABUT)}>
        <defs>
          <clipPath id={def.id(clip)}><path d={a.outline} /></clipPath>
          <clipPath id={def.id(`${clip}-f`)}><path d={a.footing} /></clipPath>
          <clipPath id={def.id(`${clip}-a`)}><path d={a.opening || 'M0 0'} /></clipPath>
        </defs>
        <path d={a.outline} fill={brick} />
        <g clipPath={def.url(clip)}>
          <path d={a.bond.dark} fill={shade(brick, 0.78)} />
          <path d={a.bond.light} fill={shade(brick, 1.16)} />
          <path d={a.bond.courses + a.bond.joints} stroke={MORTAR[s]} strokeWidth={0.32} opacity={0.55} />
          <path d={a.salt} stroke="#ECE6DA" strokeWidth={0.7} opacity={0.3} />
          <path d={a.rust} stroke={RUST[s]} strokeWidth={0.9} opacity={0.35} />
          <path d={a.weeps} fill="#1E1A18" />
          <path d={a.weepStains} stroke="#3A322C" strokeWidth={1.2} opacity={0.3} />
          <path d={a.quoins} fill={stone} stroke={shade(stone, 0.6)} strokeWidth={0.3} />
          {/* Sombra do tabuleiro, mais funda logo abaixo do capeamento. */}
          <rect x={x - 40} y={ABUT_TOP} width={80} height={14} fill={UNDER[s]} opacity={0.22} />
        </g>
        <path d={a.belt} fill={stone} />
        <path d={a.beltLine} stroke={shade(stone, 1.25)} strokeWidth={0.5} opacity={LIT[s]} />
        <path d={a.beltShadow} stroke={shade(brick, 0.5)} strokeWidth={0.9} opacity={0.6} />
        <path d={a.footing} fill={shade(stone, 0.86)} />
        <g clipPath={def.url(`${clip}-f`)}>
          <path d={a.footingStones.pale} fill={shade(stone, 1.04)} />
          <path d={a.footingStones.courses + a.footingStones.joints} stroke={shade(stone, 0.55)} strokeWidth={0.35} />
          <path d={a.wet} fill="#2A3430" opacity={0.45} />
          <path d={a.algae} stroke={MOSS[s]} strokeWidth={3} opacity={0.4} />
          <path d={a.floodMark} stroke="#6A6458" strokeWidth={1.2} opacity={0.3} />
        </g>
        <path d={a.footingSteps} stroke={shade(stone, 1.25)} strokeWidth={0.5} opacity={LIT[s]} />
        {arch && (
          <>
            <path d={a.gauge} fill="#F2F0EA" />
            <path d={a.gaugeBands} fill="#C8362A" />
            <path d={a.gaugeTicks} stroke="#1E1E1E" strokeWidth={0.3} />
          </>
        )}
        {arch && (
          <>
            <path d={a.opening} fill="#141614" />
            {/* A margem do outro lado da passagem, clara, e a parede de dentro acesa de viés. */}
            <g clipPath={def.url(`${clip}-a`)}>
              <path d={a.opening} transform={a.through} fill={PALETTE.haze[s]} opacity={0.85} />
              <path d={a.opening} transform={a.through} fill={PALETTE.rock[s]} opacity={0.4} />
              <path d={a.opening} transform={`${a.through} translate(0 9)`} fill={PALETTE.water[s]} opacity={0.8} />
              <path d={a.opening} transform="translate(3.4 0)" fill="none" stroke={shade(brick, 0.5)} strokeWidth={5} opacity={0.6} />
            </g>
            <path d={a.archRing} fill={stone} />
            <path d={a.archJoints} stroke={shade(stone, 0.55)} strokeWidth={0.35} />
            <path d={a.keystone} fill={shade(stone, 1.1)} stroke={shade(stone, 0.6)} strokeWidth={0.3} />
          </>
        )}
        <path d={a.moss} fill={MOSS[s]} opacity={0.55} />
        <path d={a.coping} fill={stone} />
        <path d={a.copingJoints} stroke={shade(stone, 0.6)} strokeWidth={0.3} />
        <path d={a.copingLit} stroke={shade(stone, 1.3)} strokeWidth={0.6} opacity={LIT[s]} />
        <path d={a.drip} stroke={UNDER[s]} strokeWidth={1.1} opacity={0.55} />
        {!arch && (
          <g fill="none" stroke="#3A3C3A">
            <path d={a.ladder} strokeWidth={0.35} />
            <path d={a.ladderHoops} strokeWidth={0.3} />
            <path d={a.ladder} stroke={RUST[s]} strokeWidth={0.35} opacity={0.4} transform="translate(0.2 0.8)" />
          </g>
        )}
        <path d={a.ivy.vines} fill="none" stroke={VINE[s]} strokeWidth={0.45} />
        <g opacity={s === 3 ? 0 : 1}>
          <path d={a.ivy.leaves[0]} fill={IVY_DARK[s]} />
          <path d={a.ivy.leaves[1]} fill={IVY[s]} />
          <path d={a.ivy.leaves[2]} fill={IVY_LIGHT[s]} />
        </g>
        {/* Placa com o nome da ponte no encontro de Saga. */}
        {k === 0 && (
          <g>
            <rect x={x - 9} y={ABUT_TOP + 8} width={18} height={4.6} fill="#E8E4D8" stroke="#3A3A34" strokeWidth={0.25} />
            <text x={x} y={ABUT_TOP + 11.6} textAnchor="middle" fontSize={3.2} fontFamily={JP} fill="#1E2430">保津川橋梁</text>
          </g>
        )}
        <g opacity={on(s, 2)}>
          {a.leaves.map((d, i) => <path key={i} d={d} fill={FALLEN[i]} />)}
        </g>
        <path d={a.petals} fill={PETAL} opacity={on(s, 0)} />
        <path d={a.snow} fill={SNOW} opacity={on(s, 3)} />
      </g>
    </g>
  )
}

// Bloco de pedra na rocha, à boca esquerda, que recebe a ponta da viga de acesso.
const SEAT_BLOCK = {
  body: rect(SEAT[0] - 6, SEAT[1], SEAT[0] + 7, SEAT[1] + 30),
  stones: ashlar(SEAT[0] - 6, SEAT[0] + 7, SEAT[1], SEAT[1] + 30, 4.4, 7, 1600),
  rock: blob([SEAT[0], SEAT[1] + 32], 13, 6, 1610, 0.45),
  snow: snowAlong([[SEAT[0] - 6, SEAT[1]], [SEAT[0] + 7, SEAT[1]]], 1.4, 1620),
}
function Seat({ s }: { s: Season }) {
  const stone = STONE[s]
  return (
    <g transform={plane(1.6)}>
      <path d={SEAT_BLOCK.body} fill={shade(stone, 0.9)} />
      <path d={SEAT_BLOCK.stones.courses + SEAT_BLOCK.stones.joints} stroke={shade(stone, 0.55)} strokeWidth={0.35} />
      <path d={`M${SEAT[0] + 6.6} ${SEAT[1]}v30`} stroke={shade(stone, 1.3)} strokeWidth={0.5} opacity={LIT[s]} />
      <path d={SEAT_BLOCK.rock} fill={PALETTE.rock[s]} />
      <path d={SEAT_BLOCK.rock} fill={PALETTE.rockDark[s]} opacity={0.4} transform="translate(0 2)" />
      <path d={SEAT_BLOCK.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Bocas dos túneis. A parede de testa é desenhada como vista de frente, com o meio da abertura no x do túnel e a base
 * na via, e cisalhada um pouco (o lado de cá mais alto), porque quem olha a vê de viés. A abertura é uma ferradura de
 * TUNNEL.width por TUNNEL.height; em volta, duas fiadas de tijolos em cutelo (as aduelas), as ombreiras de pedra até a
 * nascença do arco, a fiada de pedra na nascença, as pilastras, a placa com o nome acima do arco, a cornija e o
 * parapeito. A metade de cá fica na frente do trem que entra ou sai.
 */
const HOLE_W = TUNNEL_LEFT.width / 2
const HOLE_SPRING = TUNNEL_LEFT.height - HOLE_W
const PORTAL_BASE = RAIL + 6
const HOLE_ARCH: Pt[] = samples(28).map((t): Pt => [-HOLE_W * Math.cos(Math.PI * t), -HOLE_SPRING - HOLE_W * Math.sin(Math.PI * t)])
// Os lados da ferradura se fecham um pouco até o chão.
const holeSide = (k: number) => samples(8).map((t): Pt => {
  const [a, c, b] = [[k * HOLE_W, -HOLE_SPRING], [k * (HOLE_W + 1.2), -HOLE_SPRING / 2], [k * (HOLE_W - 3), 0]]
  return [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]
})
const HOLE = [...holeSide(-1).reverse(), ...HOLE_ARCH, ...holeSide(1)]
// Borda da abertura na altura y, do lado k, para as ombreiras.
const jambX = (k: number, y: number) => yAt(holeSide(1).map(([hx, hy]): Pt => [hy, hx]), y) * k
const PORTAL_W = 56
const CORNICE = -84
const radial = (r0: number, r1: number, n: number, shift: number) => each(n, (k) => {
  const a = Math.PI * ((k + shift) / n)
  const p = (r: number) => `${num(-r * Math.cos(a))} ${num(-HOLE_SPRING - r * Math.sin(a))}`
  return `M${p(r0)}L${p(r1)}`
})
const PORTAL = {
  wall: rect(-PORTAL_W, CORNICE, PORTAL_W, 10),
  bond: bond(-PORTAL_W, PORTAL_W, CORNICE, 10, 2.2, 4.8, 1700),
  pilasters: rect(-PORTAL_W - 1, CORNICE, -PORTAL_W + 9, 4) + rect(PORTAL_W - 9, CORNICE, PORTAL_W + 1, 4),
  pilasterStones: [ashlar(-PORTAL_W - 1, -PORTAL_W + 9, CORNICE, 4, 5, 6, 1710), ashlar(PORTAL_W - 9, PORTAL_W + 1, CORNICE, 4, 5, 6, 1720)],
  pilasterLit: `M${-PORTAL_W + 8.7} ${CORNICE}V4M${PORTAL_W + 0.7} ${CORNICE}V4`,
  pilasterDark: `M${-PORTAL_W - 0.7} ${CORNICE}V4M${PORTAL_W - 8.7} ${CORNICE}V4`,
  plinth: rect(-PORTAL_W - 3, 2, PORTAL_W + 3, 10),
  plinthStones: ashlar(-PORTAL_W - 3, PORTAL_W + 3, 2, 10, 4, 10, 1730),
  cornice: rect(-PORTAL_W - 4, CORNICE - 5, PORTAL_W + 4, CORNICE),
  corniceMolding: `M${-PORTAL_W - 4} ${CORNICE - 3.4}H${PORTAL_W + 4}M${-PORTAL_W - 3} ${CORNICE - 1.6}H${PORTAL_W + 3}`,
  dentils: each(30, (k) => rect(-PORTAL_W + 1 + k * 3.7, CORNICE, -PORTAL_W + 2.8 + k * 3.7, CORNICE + 1.6)),
  corniceShadow: `M${-PORTAL_W - 4} ${CORNICE + 0.4}H${PORTAL_W + 4}`,
  parapet: rect(-PORTAL_W + 1, CORNICE - 13, PORTAL_W - 1, CORNICE - 5),
  parapetBond: bond(-PORTAL_W + 1, PORTAL_W - 1, CORNICE - 13, CORNICE - 5, 2, 4.8, 1740),
  coping: rect(-PORTAL_W - 1, CORNICE - 15.5, PORTAL_W + 1, CORNICE - 13),
  string: rect(-PORTAL_W + 9, -HOLE_SPRING - 2.6, -HOLE_W - 7, -HOLE_SPRING + 1.4) + rect(HOLE_W + 7, -HOLE_SPRING - 2.6, PORTAL_W - 9, -HOLE_SPRING + 1.4),
  hole: shape(HOLE),
  holeEdge: line(HOLE),
  ring: shape([...HOLE_ARCH, ...offset(HOLE_ARCH, -7).reverse()]),
  // Tijolos em cutelo: juntas radiais, desencontradas entre a fiada de dentro e a de fora.
  ringJoints: line(offset(HOLE_ARCH, -3.5)) + radial(HOLE_W, HOLE_W + 3.5, 30, 0.5) + radial(HOLE_W + 3.5, HOLE_W + 7, 34, 0),
  // Ombreiras: blocos de pedra alternados, da nascença ao chão.
  jambs: [-1, 1].map((k) => each(7, (i) => {
    const y = -HOLE_SPRING + i * 5.3
    const w = i % 2 ? 4.5 : 7.5
    return shape([[jambX(k, y), y], [jambX(k, y) + k * w, y], [jambX(k, y + 5.3) + k * w, y + 5.3], [jambX(k, y + 5.3), y + 5.3]])
  })).join(''),
  keystone: shape([[-2.6, -HOLE_SPRING - HOLE_W - 9], [2.6, -HOLE_SPRING - HOLE_W - 9], [1.8, -HOLE_SPRING - HOLE_W + 0.5], [-1.8, -HOLE_SPRING - HOLE_W + 0.5]]),
  tablet: rect(-13, CORNICE + 4.5, 13, CORNICE + 14),
  tabletInset: rect(-11.6, CORNICE + 5.8, 11.6, CORNICE + 12.7),
  /*
   * Os quatro caracteres gravados da placa (hengaku), de longe só traços: cada um com um radical estreito à esquerda
   * (um traço em pé e dois curtos) e, à direita, barras deitadas atravessadas por um traço em pé, com uma das pontas
   * caindo em diagonal; o sorteio muda quantas barras e onde.
   */
  glyphs: each(4, (k) => {
    const [x, y] = [-10 + k * 5.6, CORNICE + 6.6]
    const q = 1745 + k * 17
    const bars = 2 + Math.floor(noise(q) * 3)
    const radical = `M${num(x + 0.9)} ${num(y + 0.2)}v${num(4.4 + noise(q + 1) * 0.4)}M${num(x)} ${num(y + 1.4)}l1.6 -.5M${num(x + 0.2)} ${num(y + 3.4)}l1.2 .8`
    const right = each(bars, (j) => `M${num(x + 2.2 + noise(q + 2 + j) * 0.4)} ${num(y + 0.4 + (j * 4) / bars)}h${num(2 + noise(q + 6 + j) * 0.8)}`)
    const stem = `M${num(x + 3.4 + noise(q + 10) * 0.6)} ${num(y)}v${num(3 + noise(q + 11) * 1.8)}`
    const fall = noise(q + 12) < 0.5 ? `M${num(x + 3.6)} ${num(y + 3.2)}l1.3 1.4` : `M${num(x + 3.4)} ${num(y + 3.4)}l-1 1.2`
    return radical + right + stem + fall
  }),
  rails: `M${-HOLE_W} -6H${HOLE_W}M${-HOLE_W} -4.6H${HOLE_W}`,
  ballast: each(60, (i) => blob([lerp(-HOLE_W + 2, HOLE_W - 2, noise(i + 1750)), -2.6 + noise(i + 1751) * 2.4], 0.6, 0.4, 1760 + i, 0.4)),
  // Água que escorre da cornija e do arco, deixando a parede mais escura.
  stains: each(16, (i) => {
    const x = lerp(-PORTAL_W + 10, PORTAL_W - 10, noise(i + 1780))
    if (Math.abs(x) < HOLE_W + 7) return `M${num(x)} ${num(-HOLE_SPRING - Math.sqrt((HOLE_W + 7) ** 2 - x * x) - 1)}v${num(-4 - noise(i + 1781) * 8)}`
    return `M${num(x)} ${CORNICE + 1.6}v${num(14 + noise(i + 1782) * 40)}`
  }),
  moss: each(26, (i) => blob([lerp(-PORTAL_W, PORTAL_W, noise(i + 1790)), 1 - noise(i + 1791) ** 2 * 18], 1.2 + noise(i + 1792) * 2.6, 0.8 + noise(i + 1793) * 1.2, 1800 + i, 0.5))
    + each(10, (i) => blob([lerp(-PORTAL_W, PORTAL_W, noise(i + 1830)), CORNICE + 2 + noise(i + 1831) * 3], 1 + noise(i + 1832) * 2, 0.6, 1840 + i, 0.4)),
  // Samambaias nas juntas, perto do chão e no pé das pilastras.
  ferns: each(9, (i) => {
    const [x, y] = [lerp(-PORTAL_W - 2, PORTAL_W + 2, noise(i + 1850)), 2 - noise(i + 1851) * 8]
    return each(5, (k) => {
      const a = -Math.PI / 2 + (k - 2) * 0.45
      const len = 3 + noise(i * 5 + k + 1860) * 3
      return `M${num(x)} ${num(y)}q${num(Math.cos(a) * len * 0.5)} ${num(Math.sin(a) * len * 0.7)} ${num(Math.cos(a) * len)} ${num(Math.sin(a) * len + 1)}`
    })
  }),
  // A rocha da encosta encostada às bordas da parede de testa e a terra com mato em cima do parapeito.
  rubble: each(22, (i) => {
    const k = i % 2 ? 1 : -1
    return blob([k * (PORTAL_W + 4 + noise(i + 1870) * 8), lerp(CORNICE - 22, 12, noise(i + 1871))], 5 + noise(i + 1872) * 6, 4 + noise(i + 1873) * 5, 1880 + i, 0.45)
  }) + each(8, (i) => blob([lerp(-PORTAL_W - 6, PORTAL_W + 6, noise(i + 1910)), CORNICE - 17 - noise(i + 1911) * 4], 5 + noise(i + 1912) * 6, 2.5 + noise(i + 1913) * 2, 1920 + i, 0.5)),
  tufts: each(30, (i) => {
    const x = lerp(-PORTAL_W - 4, PORTAL_W + 4, noise(i + 1930))
    const y = CORNICE - 16 - noise(i + 1931) * 3
    return `M${num(x)} ${num(y)}l${num(-1 - noise(i + 1932))} ${num(-2 - noise(i + 1933) * 3)}M${num(x)} ${num(y)}l${num(noise(i + 1934) * 0.6)} ${num(-3 - noise(i + 1935) * 2)}M${num(x)} ${num(y)}l${num(1 + noise(i + 1936))} ${num(-2 - noise(i + 1937) * 2)}`
  }),
  snow: snowAlong([[-PORTAL_W - 1, CORNICE - 15.5], [PORTAL_W + 1, CORNICE - 15.5]], 3.2, 1960)
    + snowAlong([[-PORTAL_W - 4, CORNICE - 5], [PORTAL_W + 4, CORNICE - 5]], 1.8, 1980)
    + snowAlong([[-PORTAL_W + 9, -HOLE_SPRING - 2.6], [-HOLE_W - 7, -HOLE_SPRING - 2.6]], 1.2, 2000)
    + snowAlong([[HOLE_W + 7, -HOLE_SPRING - 2.6], [PORTAL_W - 9, -HOLE_SPRING - 2.6]], 1.2, 2010)
    + snowAlong([[-PORTAL_W - 3, 2], [PORTAL_W + 3, 2]], 1.2, 2020),
  icicles: icicles(-PORTAL_W - 3, PORTAL_W + 3, CORNICE + 1.6, 40, 5, 2030) + icicles(-12, 12, -HOLE_SPRING - HOLE_W - 0.2, 10, 4, 2080),
  leaves: fallen([...along(-PORTAL_W - 1, PORTAL_W + 1, CORNICE - 15.5, 18, 2100, 0.6), ...along(-PORTAL_W - 3, PORTAL_W + 3, 2, 20, 2120, 0.8)], 1, 2140),
  petals: petals([...along(-PORTAL_W - 1, PORTAL_W + 1, CORNICE - 15.5, 12, 2160, 0.6), ...along(-PORTAL_W - 3, PORTAL_W + 3, 2, 14, 2180, 0.8)], 0.7, 2200),
}
// Cada boca: o x do túnel e para que lado fica a cena (o lado de lá da face, por onde o trem passa).
const MOUTHS = [{ x: TUNNEL_LEFT.x, inward: 1 }, { x: TUNNEL_RIGHT.x, inward: -1 }]
// A face olha para o meio da cena: a da esquerda pega o sol, que vem da direita; a da direita fica na sombra.
const FACE_LIGHT = [1, 0.74]
const SHEAR = 0.11
const mouthTransform = (k: number) => `translate(${MOUTHS[k].x} ${PORTAL_BASE}) matrix(1 ${SHEAR * MOUTHS[k].inward} 0 1 0 0)`

function PortalArt({ k, s, tag }: { k: number; s: Season; tag: string }) {
  const def = useDef()
  const lit = FACE_LIGHT[k]
  const brick = shade(BRICK[s], lit)
  const stone = shade(STONE[s], lit)
  const mortar = shade(MORTAR[s], lit)
  const grad = `sg-bridge-tunnel-${k}${tag}`
  const fade = `sg-bridge-rails-${k}${tag}`
  return (
    <g>
      <defs>
        <radialGradient id={def.id(grad)} gradientUnits="userSpaceOnUse" cx={0} cy={-26} r={34}>
          <stop offset="0" stopColor="#050505" />
          <stop offset="0.6" stopColor="#0C0B0A" />
          <stop offset="0.9" stopColor={shade(UNDER[s], 0.8)} />
          <stop offset="1" stopColor={shade(BRICK[s], 0.32)} />
        </radialGradient>
        <linearGradient id={def.id(fade)} gradientUnits="userSpaceOnUse" x1={-MOUTHS[k].inward * HOLE_W} y1={0} x2={MOUTHS[k].inward * HOLE_W} y2={0}>
          <stop offset="0" stopColor="#8A8682" stopOpacity={0} />
          <stop offset="1" stopColor="#8A8682" stopOpacity={0.8} />
        </linearGradient>
      </defs>
      <path d={PORTAL.rubble} fill={PALETTE.rock[s]} />
      <path d={PORTAL.rubble} fill={PALETTE.rockDark[s]} opacity={0.35} transform="translate(0.8 1.6)" />
      <path d={PORTAL.wall} fill={brick} />
      <path d={PORTAL.bond.dark} fill={shade(brick, 0.8)} />
      <path d={PORTAL.bond.light} fill={shade(brick, 1.15)} />
      <path d={PORTAL.bond.courses + PORTAL.bond.joints} stroke={mortar} strokeWidth={0.3} opacity={0.5} />
      <path d={PORTAL.stains} stroke="#2A2420" strokeWidth={2.2} opacity={0.18} strokeLinecap="round" />
      <path d={PORTAL.parapet} fill={brick} />
      <path d={PORTAL.parapetBond.courses + PORTAL.parapetBond.joints} stroke={mortar} strokeWidth={0.3} opacity={0.5} />
      <path d={PORTAL.coping} fill={stone} />
      <path d={PORTAL.pilasters} fill={stone} />
      {PORTAL.pilasterStones.map((p, i) => <path key={i} d={p.courses + p.joints} stroke={shade(stone, 0.6)} strokeWidth={0.3} />)}
      <path d={PORTAL.pilasterLit} stroke={shade(stone, 1.3)} strokeWidth={0.6} opacity={LIT[s] * lit} />
      <path d={PORTAL.pilasterDark} stroke={shade(stone, 0.5)} strokeWidth={0.8} />
      <path d={PORTAL.cornice} fill={stone} />
      <path d={PORTAL.corniceMolding} stroke={shade(stone, 0.6)} strokeWidth={0.35} />
      <path d={PORTAL.dentils} fill={shade(stone, 0.8)} />
      <path d={PORTAL.corniceShadow} stroke={UNDER[s]} strokeWidth={1.4} opacity={0.4} />
      <path d={PORTAL.tablet} fill={shade(stone, 1.05)} stroke={shade(stone, 0.55)} strokeWidth={0.4} />
      <path d={PORTAL.tabletInset} fill="none" stroke={shade(stone, 0.65)} strokeWidth={0.3} />
      <path d={PORTAL.glyphs} stroke={shade(stone, 0.38)} strokeWidth={0.55} />
      <path d={PORTAL.string} fill={stone} />
      <path d={PORTAL.plinth} fill={shade(stone, 0.92)} />
      <path d={PORTAL.plinthStones.courses + PORTAL.plinthStones.joints} stroke={shade(stone, 0.55)} strokeWidth={0.3} />
      <path d={PORTAL.hole} fill={def.url(grad)} />
      <path d={PORTAL.ballast} fill="#4A4642" opacity={0.6} />
      <path d={PORTAL.rails} stroke={def.url(fade)} strokeWidth={0.8} />
      <path d={PORTAL.ring} fill={shade(brick, 0.92)} />
      <path d={PORTAL.ringJoints} stroke={mortar} strokeWidth={0.32} opacity={0.75} />
      <path d={PORTAL.jambs} fill={stone} stroke={shade(stone, 0.55)} strokeWidth={0.3} />
      <path d={PORTAL.keystone} fill={shade(stone, 1.05)} stroke={shade(stone, 0.55)} strokeWidth={0.3} />
      {/* A borda de dentro do arco, na sombra da boca. */}
      <path d={PORTAL.holeEdge} fill="none" stroke="#000000" strokeWidth={1.2} opacity={0.35} />
      <path d={PORTAL.moss} fill={MOSS[s]} opacity={0.6} />
      <path d={PORTAL.ferns} fill="none" stroke={FERN[s]} strokeWidth={0.5} opacity={s === 3 ? 0.3 : 0.9} />
      <path d={PORTAL.tufts} stroke={PALETTE.grass[s]} strokeWidth={0.5} />
      <g opacity={on(s, 2)}>
        {PORTAL.leaves.map((d, i) => <path key={i} d={d} fill={FALLEN[i]} />)}
      </g>
      <path d={PORTAL.petals} fill={PETAL} opacity={on(s, 0)} />
      <g opacity={on(s, 3)}>
        <path d={PORTAL.snow} fill={SNOW} />
        <path d={PORTAL.icicles} fill="#E4ECF4" opacity={0.85} />
      </g>
    </g>
  )
}

const Portal = ({ k, s }: { k: number; s: Season }) => (
  <g transform={mouthTransform(k)}>
    <PortalArt k={k} s={s} tag="" />
  </g>
)

/*
 * A metade de cá da boca, por cima do trem, e a sombra da boca que engole a ponta dele: opaca no x do túnel (onde o
 * trem é cortado) e sumindo em 16 px para dentro da cena.
 */
function PortalFront({ k, s }: { k: number; s: Season }) {
  const def = useDef()
  const { inward } = MOUTHS[k]
  const near = `sg-bridge-near-${k}`
  const hole = `sg-bridge-hole-${k}`
  const shadow = `sg-bridge-mouth-${k}`
  return (
    <g transform={mouthTransform(k)}>
      <defs>
        <clipPath id={def.id(near)}><rect x={inward > 0 ? -90 : 0} y={-120} width={90} height={140} /></clipPath>
        <clipPath id={def.id(hole)}><path d={PORTAL.hole} /></clipPath>
        <linearGradient id={def.id(shadow)} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={16 * inward} y2={0}>
          <stop offset="0" stopColor="#070606" />
          <stop offset="0.35" stopColor="#0C0B0A" stopOpacity={0.75} />
          <stop offset="1" stopColor="#0C0B0A" stopOpacity={0} />
        </linearGradient>
      </defs>
      <g clipPath={def.url(near)}>
        <PortalArt k={k} s={s} tag="-f" />
      </g>
      <rect x={inward > 0 ? -1 : -16} y={-HOLE_SPRING - HOLE_W} width={17} height={HOLE_SPRING + HOLE_W} fill={def.url(shadow)} clipPath={def.url(hole)} />
    </g>
  )
}

/*
 * Linha de postes do lado de lá da via: postes de concreto com duas cruzetas e isoladores, e os fios que saem da boca
 * esquerda, descem até a treliça de lá, correm presos aos montantes dela e seguem pela estação até a boca direita.
 */
const POLE_D = -3.6
const POLES = [BRIDGE.left + 46, STATION.x0 + 28, STATION.x0 + 116]
const POLE_TOP = 203
const ARMS: [number, number][] = [[POLE_TOP + 4, 9], [POLE_TOP + 11, 7]]
const insulators = (x: number): Pt[] => ARMS.flatMap(([y, w]) => [-w + 1, -w / 3, w / 3, w - 1].map((dx) => P([x + dx, y - 1.2], POLE_D)))
// Fio de a até b com a barriga de s px no meio.
const sag = (a: Pt, b: Pt, s: number) => `M${pt(a)}Q${num((a[0] + b[0]) / 2)} ${num((a[1] + b[1]) / 2 + 2 * s)} ${pt(b)}`
const portalHook = (k: number, dy: number): Pt => {
  const x = 30 * MOUTHS[k].inward
  return [MOUTHS[k].x + x, PORTAL_BASE + CORNICE + 18 + dy + SHEAR * MOUTHS[k].inward * x]
}
// Os fios presos à treliça de lá, um pouco abaixo do banzo, de montante em montante.
const trussHook = (i: number, dy: number): Pt => P([XS[i], chordY(XS[i]) + 14 + dy], FAR - 0.3)
const POLE_HOOKS = POLES.map(insulators)
const WIRES = [0, 1, 2].map((w) => [
  sag(portalHook(0, w * 2), POLE_HOOKS[0][w], 2.4),
  sag(POLE_HOOKS[0][w + 4], trussHook(1, w * 2), 3),
  ...XS.slice(1, N - 1).map((_, i) => sag(trussHook(i + 1, w * 2), trussHook(i + 2, w * 2), 0.9)),
  sag(trussHook(N - 1, w * 2), POLE_HOOKS[1][w + 4], 2.6),
  sag(POLE_HOOKS[1][w], POLE_HOOKS[2][w], 3.2),
  sag(POLE_HOOKS[2][w], portalHook(1, w * 2), 2.4),
].join('')).join('')
const POLE_ART = {
  shafts: POLES.map((x) => shape([[x - 1.3, 340], [x - 0.9, POLE_TOP], [x + 0.9, POLE_TOP], [x + 1.3, 340]])).join(''),
  lit: POLES.map((x) => `M${x + 0.75} ${POLE_TOP + 1}L${x + 1.05} 340`).join(''),
  arms: POLES.map((x) => ARMS.map(([y, w]) => rect(x - w, y - 0.6, x + w, y + 0.6)).join('')).join(''),
  braces: POLES.map((x) => `M${x - 6} ${POLE_TOP + 4.6}L${x} ${POLE_TOP + 9}L${x + 6} ${POLE_TOP + 4.6}`).join(''),
  steps: dots(POLES.flatMap((x) => Array.from({ length: 14 }, (_, k): Pt => [x + (k % 2 ? 1.6 : -1.6), POLE_TOP + 20 + k * 4.4]))),
  plates: POLES.map((x) => rect(x - 0.9, POLE_TOP + 40, x + 0.9, POLE_TOP + 43)).join(''),
  caps: POLES.map((x) => rect(x - 1.1, POLE_TOP - 1.2, x + 1.1, POLE_TOP)).join(''),
  // Caixa de junção do cabo de sinal no poste da estação.
  box: rect(POLES[1] - 2.4, POLE_TOP + 24, POLES[1] + 2.4, POLE_TOP + 31),
  snow: POLES.map((x, i) => ARMS.map(([y, w], j) => snowAlong([[x - w, y - 0.6], [x + w, y - 0.6]], 0.9, 2300 + i * 10 + j)).join('')).join(''),
}

function Poles({ s }: { s: Season }) {
  const concrete = shade(CONCRETE[s], 0.82)
  return (
    <g>
      <g transform={plane(POLE_D)}>
        <path d={POLE_ART.shafts} fill={concrete} />
        <path d={POLE_ART.lit} stroke={shade(concrete, 1.2)} strokeWidth={0.5} opacity={LIT[s]} />
        <path d={POLE_ART.steps} stroke="#4A4846" strokeWidth={0.6} strokeLinecap="round" />
        <path d={POLE_ART.plates} fill="#F0F0EA" />
        <path d={POLE_ART.caps} fill={shade(concrete, 0.7)} />
        <path d={POLE_ART.box} fill="#8A8E88" stroke="#4A4C48" strokeWidth={0.3} />
        <path d={POLE_ART.braces} fill="none" stroke="#3A3C3E" strokeWidth={0.45} />
        <path d={POLE_ART.arms} fill="#4A4C4E" />
        <path d={POLE_ART.snow} fill={SNOW} opacity={on(s, 3)} />
      </g>
      <path d={dots(POLE_HOOKS.flat())} stroke="#EEEAE2" strokeWidth={1.3} strokeLinecap="round" />
      <path d={WIRES} fill="none" stroke="#2A2A2C" strokeWidth={0.35} opacity={0.8} />
    </g>
  )
}

/*
 * Do lado de lá da via: o sinal de bloco na saída da estação (mastro, cabeça preta com as viseiras, o verde aceso) e a
 * placa de velocidade máxima no acesso esquerdo da ponte.
 */
const SIGNAL_D = -3
const SIGNAL = {
  mast: rect(1099.3, 262, 1100.7, RAIL + 6),
  steps: dots(Array.from({ length: 9 }, (_, k): Pt => [k % 2 ? 1101.2 : 1098.8, 270 + k * 3.6])),
  back: `M1096.6 257.2Q1100 254.6 1103.4 257.2V266.4Q1100 268.4 1096.6 266.4Z`,
  head: rect(1097.8, 256.4, 1102.2, 266.6),
  visors: `M1098.4 258.6q1.6 -1.6 3.2 0M1098.4 263q1.6 -1.6 3.2 0`,
  plate: rect(1098.2, 268, 1101.8, 271.4),
  speedPost: rect(BRIDGE.left + 45.5, RAIL - 20, BRIDGE.left + 46.5, RAIL + 6),
  speedBoard: rect(BRIDGE.left + 42.2, RAIL - 27, BRIDGE.left + 49.8, RAIL - 20),
}

const Signals = ({ s }: { s: Season }) => (
  <g transform={plane(SIGNAL_D)}>
    <path d={SIGNAL.mast + SIGNAL.speedPost} fill="#6A6E6C" />
    <path d={SIGNAL.steps} stroke="#3A3A3A" strokeWidth={0.6} strokeLinecap="round" />
    <path d={SIGNAL.back} fill="#141414" />
    <path d={SIGNAL.head} fill="#222222" />
    <circle cx={1100} cy={259.8} r={2.6} fill="#7CFFB0" opacity={0.25} />
    <circle cx={1100} cy={259.8} r={1.25} fill="#86FFC0" />
    <circle cx={1100} cy={264.2} r={1.25} fill="#4A1A16" />
    <path d={SIGNAL.visors} fill="none" stroke="#0A0A0A" strokeWidth={0.6} />
    <path d={SIGNAL.plate} fill="#F2F2EE" stroke="#2A2A2A" strokeWidth={0.2} />
    <text x={1100} y={270.6} textAnchor="middle" fontSize={2} fontFamily={JP} fill="#1A1A1A">出発</text>
    <path d={SIGNAL.speedBoard} fill="#F6F6F2" stroke="#1A1A1A" strokeWidth={0.35} />
    <text x={BRIDGE.left + 46} y={RAIL - 21.6} textAnchor="middle" fontSize={4.8} fontWeight={700} fontFamily="sans-serif" fill="#1A1A1A">25</text>
    <g opacity={on(s, 3)} fill={SNOW}>
      <path d={snowAlong([[1096.6, 256.6], [1103.4, 256.6]], 1.2, 3380)} />
      <path d={snowAlong([[BRIDGE.left + 42.2, RAIL - 27], [BRIDGE.left + 49.8, RAIL - 27]], 1, 3390)} />
    </g>
  </g>
)

function Underside({ s }: { s: Season }) {
  const paint = shade(PAINT[s], 0.48)
  return (
    <g>
      <path d={UNDERSIDE.deck} fill={UNDER[s]} />
      <path d={UNDERSIDE.laterals} stroke={paint} strokeWidth={0.7} opacity={0.8} />
      <path d={UNDERSIDE.stringerFar} fill={shade(paint, 0.7)} />
      <path d={UNDERSIDE.stringer} fill={paint} />
      <path d={UNDERSIDE.stringerStiffeners} stroke={shade(paint, 0.7)} strokeWidth={0.35} />
      <path d={UNDERSIDE.stringerFlange} stroke={shade(paint, 1.3)} strokeWidth={0.6} opacity={0.6} />
      <path d={UNDERSIDE.beamSides} fill={shade(paint, 0.8)} />
      <path d={UNDERSIDE.beamFlanges} fill={shade(paint, 1.15)} />
      <path d={UNDERSIDE.drains} stroke="#3A3C3A" strokeWidth={0.8} />
      {/* A luz do rio refletida por baixo do tabuleiro, mais forte com o sol do verão. */}
      <path d={UNDERSIDE.deck} fill={PALETTE.waterShallow[s]} opacity={[0.08, 0.14, 0.1, 0.04][s]} />
    </g>
  )
}

function Bracing({ s }: { s: Season }) {
  const paint = shade(PAINT[s], 0.62)
  return (
    <g>
      <path d={BRACING.laterals} stroke={paint} strokeWidth={0.8} />
      <path d={BRACING.knees} stroke={paint} strokeWidth={0.9} />
      <path d={BRACING.struts} stroke={shade(paint, 0.85)} strokeWidth={2.4} />
      <path d={BRACING.portals} fill={shade(paint, 0.75)} opacity={0.35} />
      <path d={BRACING.portalLattice} stroke={paint} strokeWidth={0.7} />
      <path d={BRACING.portalBars} fill={paint} />
    </g>
  )
}

/*
 * Estação Torokko Hozukyō, sem funcionários, entre os dois túneis: a plataforma do lado de cá da via sobre o muro de
 * arrimo de pedra, a borda de concreto, a cerca, a cobertura simples com a placa do nome, os bancos, as luminárias, as
 * lixeiras, a placa de estação (ekimeihyō), o marco quilométrico, a escada que desce para a margem e os tanukis de
 * cerâmica de Shigaraki. Fica entre o trem parado e quem olha: entra também na camada da frente. Coordenadas da tela.
 */
const PLAT = RAIL - 8
const [S0, S1] = [STATION.x0 + 4, STATION.x1 + 4]
const WALL_BOT = PLAT + 54
const WALL_FOOT = samples(24).map((t, i): Pt => [lerp(S1 + 1, S0 - 1, t), WALL_BOT + (noise(i + 2400) - 0.5) * 7])
// Escada: 15 degraus descendo da ponta direita da plataforma para a esquerda, rente ao muro, até o patamar na rocha.
const STEPS = 15
const RUN = 5.4
const STEP = 4
const nosing = (k: number): Pt => [S1 - 6 - k * RUN, PLAT + 2 + k * STEP]
const STAIR_PROFILE = Array.from({ length: STEPS }, (_, k): Pt[] => [nosing(k), [nosing(k)[0] - RUN, nosing(k)[1]]]).flat().concat([nosing(STEPS)])
const RAIL_POSTS = [0, 3, 6, 9, 12, 15].map(nosing)
// Cerca da borda: falta onde ficam os tanukis e na boca da escada.
const LEDGE = [1096, 1123]
const FENCE_RUNS: Pt[] = [[S0 + 2, LEDGE[0]], [LEDGE[1], S1 - 12]]
const CANOPY = [1118, 1228]
const CANOPY_POSTS = [1128, 1172, 1216]
const BENCHES = [[1136, 1158], [1180, 1202]]
const FASCIA = 255
const BOARD = FASCIA - 4
const SOFFIT = 264.5
const STATION_ART = {
  wall: shape([[S0, PLAT + 2], [S1, PLAT + 2], ...WALL_FOOT]),
  stones: ashlar(S0, S1, PLAT + 2.6, WALL_BOT + 5, 4.6, 9, 2500),
  coping: rect(S0 - 1.5, PLAT - 0.6, S1 + 0.5, PLAT + 2.6),
  copingLit: `M${S0 - 1.5} ${PLAT - 0.3}H${S1 + 0.5}`,
  drip: `M${S0} ${PLAT + 3.2}H${S1}`,
  copingJoints: each(Math.floor((S1 - S0) / 12), (k) => `M${S0 + k * 12} ${PLAT - 0.6}v3.2`),
  weeps: each(9, (k) => ring([S0 + 14 + k * 21, PLAT + 36], 0.9)),
  rain: each(34, (i) => `M${num(lerp(S0 + 2, S1 - 2, noise(i + 2560)))} ${PLAT + 3}v${num(6 + noise(i + 2561) ** 2 * 36)}`),
  weepStains: each(9, (k) => `M${S0 + 14 + k * 21} ${PLAT + 37}v${num(4 + noise(k + 2520) * 9)}`),
  moss: each(30, (i) => blob([lerp(S0, S1, noise(i + 2530)), WALL_BOT - 2 - noise(i + 2531) ** 2 * 26], 1.2 + noise(i + 2532) * 2.6, 0.7 + noise(i + 2533) * 1.2, 2540 + i, 0.5)),
  tufts: each(40, (i) => {
    const [x, y] = [lerp(S0, S1, noise(i + 2580)), WALL_BOT - noise(i + 2581) * 3]
    return `M${num(x)} ${num(y)}l${num(-1 - noise(i + 2582))} ${num(-2 - noise(i + 2583) * 3)}M${num(x)} ${num(y)}l${num(0.3 + noise(i + 2584))} ${num(-2.5 - noise(i + 2585) * 3)}`
  }),
  rocks: each(9, (i) => blob([lerp(S0 - 4, S1, noise(i + 2600)), WALL_BOT + 3 + noise(i + 2601) * 4], 6 + noise(i + 2602) * 8, 3 + noise(i + 2603) * 3, 2610 + i, 0.4)),
  // Conduíte de cabos que desce pelo muro até a caixa de passagem.
  conduit: `M${S0 + 6} ${PLAT + 3}V${PLAT + 30}`,
  conduitBox: rect(S0 + 3.6, PLAT + 30, S0 + 8.4, PLAT + 36),
  stair: shape([...STAIR_PROFILE, [nosing(STEPS)[0] + 4, nosing(STEPS)[1] + 2], [nosing(0)[0] + 1, nosing(0)[1] + 7]]),
  stairEdges: line(STAIR_PROFILE),
  stairTreads: each(STEPS, (k) => `M${num(nosing(k)[0] - RUN)} ${num(nosing(k)[1] + 0.5)}h${RUN}`),
  landing: rect(nosing(STEPS)[0] - 12, nosing(STEPS)[1], nosing(STEPS)[0] + 4, nosing(STEPS)[1] + 3.4),
  landingRock: blob([nosing(STEPS)[0] - 4, nosing(STEPS)[1] + 8], 16, 6, 2630, 0.45),
  handrail: line(RAIL_POSTS.map(([x, y]): Pt => [x - 2.7, y - 9]).concat([[nosing(STEPS)[0] - 6, nosing(STEPS)[1] - 9]])) + `M${S1 - 3.3} ${PLAT - 9}H${S1 - 12}`,
  handrailPosts: RAIL_POSTS.map(([x, y]) => `M${num(x - 2.7)} ${num(y - 9)}V${num(y)}`).join(''),
  fencePosts: FENCE_RUNS.map(([a, b]) => each(Math.floor((b - a) / 10) + 1, (k) => rect(a + k * 10 - 0.4, PLAT - 10, a + k * 10 + 0.4, PLAT - 0.6))).join(''),
  fenceRails: FENCE_RUNS.map(([a, b]) => `M${a} ${PLAT - 9.6}H${b}M${a} ${PLAT - 5}H${b}`).join(''),
  canopyPosts: CANOPY_POSTS.map((x) => rect(x - 0.8, SOFFIT, x + 0.8, PLAT - 0.6)).join(''),
  canopyPostLit: CANOPY_POSTS.map((x) => `M${x + 0.5} ${SOFFIT}V${PLAT - 0.6}`).join(''),
  knees: CANOPY_POSTS.map((x) => `M${x} ${SOFFIT + 5}L${x - 5} ${SOFFIT}M${x} ${SOFFIT + 5}L${x + 5} ${SOFFIT}`).join(''),
  soffit: rect(CANOPY[0] + 1, FASCIA + 5, CANOPY[1] - 1, SOFFIT),
  purlins: `M${CANOPY[0] + 1} ${FASCIA + 6.6}H${CANOPY[1] - 1}M${CANOPY[0] + 1} ${FASCIA + 8.2}H${CANOPY[1] - 1}`,
  rafters: each(Math.floor((CANOPY[1] - CANOPY[0]) / 6), (k) => `M${CANOPY[0] + 3 + k * 6} ${FASCIA + 5}v${SOFFIT - FASCIA - 5}`),
  fascia: rect(CANOPY[0], FASCIA, CANOPY[1], FASCIA + 5),
  fasciaLit: `M${CANOPY[0]} ${FASCIA + 0.4}H${CANOPY[1]}`,
  gutter: rect(CANOPY[0] - 0.4, FASCIA + 3.8, CANOPY[1] + 0.4, FASCIA + 5.4),
  downpipe: rect(CANOPY[1] - 2.2, FASCIA + 5.4, CANOPY[1] - 1.2, PLAT - 0.6),
  // Telha ondulada vista pela ponta, acima da testeira.
  corrugation: `M${CANOPY[0]} ${FASCIA}` + each(Math.floor((CANOPY[1] - CANOPY[0]) / 2), () => 'q.5 -.8 1 0q.5 .8 1 0'),
  // A placa fica erguida em dois pés acima da testeira, para a neve do telhado não a cobrir.
  board: rect(1136, BOARD - 12.6, 1210, BOARD),
  boardFrame: rect(1137, BOARD - 11.6, 1209, BOARD - 1),
  boardLegs: `M1142 ${BOARD}V${FASCIA}M1204 ${BOARD}V${FASCIA}`,
  lights: [1150, 1194].map((x) => rect(x - 6, SOFFIT, x + 6, SOFFIT + 1.3)).join(''),
  lightMounts: [1150, 1194].map((x) => `M${x - 4} ${SOFFIT - 1}V${SOFFIT}M${x + 4} ${SOFFIT - 1}V${SOFFIT}`).join(''),
  benchSlats: BENCHES.map(([a, b]) => rect(a, PLAT - 11.6, b, PLAT - 10) + rect(a, PLAT - 9.2, b, PLAT - 7.8)).join(''),
  benchFrame: BENCHES.map(([a, b]) => [a + 1.2, b - 1.2].map((x) => rect(x - 0.45, PLAT - 12.4, x + 0.45, PLAT - 0.6)).join('') + rect(a + 0.4, PLAT - 6.2, b - 0.4, PLAT - 5.2)).join(''),
  bins: rect(1204, PLAT - 7.6, 1208.2, PLAT - 0.6),
  bins2: rect(1208.8, PLAT - 7.6, 1213, PLAT - 0.6),
  binLids: rect(1203.7, PLAT - 8.4, 1213.3, PLAT - 7.4),
  binHoles: ring([1206.1, PLAT - 5.8], 0.8) + ring([1210.9, PLAT - 5.8], 0.8),
  binLabels: rect(1204.6, PLAT - 3.8, 1207.6, PLAT - 2.4) + rect(1209.4, PLAT - 3.8, 1212.4, PLAT - 2.4),
  signPosts: rect(1051.6, 272, 1052.5, PLAT - 0.6) + rect(1081.6, 272, 1082.5, PLAT - 0.6),
  sign: rect(1048, 271.5, 1086, 285),
  signBand: rect(1048, 281.8, 1086, 285),
  lampPost: rect(1089.6, 263.6, 1090.4, PLAT - 0.6),
  lampHood: `M1087.2 264.2h5.6l-1.2 -1.8h-3.2Z`,
  lampGlobe: blob([1090, 265], 1.4, 0.9, 2650, 0.05),
  kmPost: rect(1044.4, PLAT - 9, 1047.2, PLAT - 0.6),
  kmCap: rect(1044.4, PLAT - 9, 1047.2, PLAT - 7.6),
  snow: snowAlong([[S0 - 1.5, PLAT - 0.6], [S1 + 0.5, PLAT - 0.6]], 2.4, 2700)
    + snowAlong([[CANOPY[0] - 1, FASCIA], [CANOPY[1] + 1, FASCIA]], 3.4, 2720)
    + snowAlong([[1136, BOARD - 12.6], [1210, BOARD - 12.6]], 1.6, 2740)
    + FENCE_RUNS.map(([a, b], i) => snowAlong([[a, PLAT - 9.6], [b, PLAT - 9.6]], 0.9, 2760 + i * 20)).join('')
    + BENCHES.map(([a, b], i) => snowAlong([[a, PLAT - 11.6], [b, PLAT - 11.6]], 1.2, 2800 + i * 20)).join('')
    + snowAlong([[1048, 271.5], [1086, 271.5]], 1.3, 2840) + snowAlong([[1087.2, 262.4], [1092.8, 262.4]], 1, 2860)
    + snowAlong([[1203.7, PLAT - 8.4], [1213.3, PLAT - 8.4]], 1, 2870)
    + Array.from({ length: STEPS }, (_, k) => snowAlong([[nosing(k)[0] - RUN, nosing(k)[1]], nosing(k)], 1.1, 2880 + k * 7)).join(''),
  icicles: icicles(CANOPY[0], CANOPY[1], FASCIA + 5.4, 22, 3.4, 2990) + icicles(S0, S1, PLAT + 3.2, 50, 3, 3040),
  leaves: fallen([...along(S0, S1, PLAT - 0.8, 46, 3100, 0.8), ...along(CANOPY[0], CANOPY[1], FASCIA - 0.2, 22, 3150, 0.6),
    ...Array.from({ length: STEPS }, (_, k): Pt => [nosing(k)[0] - noise(k + 3180) * RUN, nosing(k)[1] - 0.3])], 1, 3200),
  petals: petals([...along(S0, S1, PLAT - 0.8, 34, 3250, 0.8), ...along(CANOPY[0], CANOPY[1], FASCIA - 0.2, 16, 3290, 0.6)], 0.7, 3310),
}

/*
 * Tanuki de Shigaraki, de frente, com o pé em (0, 0) e ~12,5 px de altura: chapéu de palha, olhos grandes, barriga
 * clara, a garrafa de saquê (tokkuri) numa mão e a caderneta de fiado (kayoi-chō) na outra, o rabo grosso atrás.
 */
const TANUKI = {
  tail: 'M2.4 -0.6C4.6 -0.8 5.6 -2.6 4.8 -4.2C4.2 -2.8 3.4 -2 2.2 -1.8Z',
  body: 'M-3.6 -0.2C-4.4 -2.6 -4.1 -5.6 -2.7 -6.9C-1.3 -7.8 1.3 -7.8 2.7 -6.9C4.1 -5.6 4.4 -2.6 3.6 -0.2Z',
  feet: 'M-3.2 -0.1a1.3 .6 0 1 0 2.6 0a1.3 .6 0 1 0 -2.6 0ZM.6 -0.1a1.3 .6 0 1 0 2.6 0a1.3 .6 0 1 0 -2.6 0Z',
  belly: 'M0 -6.2C2 -6.2 2.8 -4.4 2.6 -2.8C2.4 -1.4 1.4 -0.6 0 -0.6C-1.4 -0.6 -2.4 -1.4 -2.6 -2.8C-2.8 -4.4 -2 -6.2 0 -6.2Z',
  bellyShade: 'M2.6 -2.8C2.4 -1.4 1.4 -0.6 0 -0.6C-1.4 -0.6 -2.4 -1.4 -2.6 -2.8C-1.6 -1.6 1.6 -1.6 2.6 -2.8Z',
  navel: 'M-.3 -3.1a.3 .3 0 1 0 .6 0a.3 .3 0 1 0 -.6 0Z',
  arms: 'M-2.8 -5.8C-4 -5.4 -4.4 -4.2 -4.1 -3.3L-3.1 -3.5C-3.2 -4.3 -2.9 -4.9 -2.3 -5.2ZM2.8 -5.8C4 -5.4 4.4 -4.2 4.1 -3.3L3.1 -3.5C3.2 -4.3 2.9 -4.9 2.3 -5.2Z',
  head: 'M0 -11.4C1.9 -11.4 3 -10.2 3 -8.8C3 -7.4 1.8 -6.5 0 -6.5C-1.8 -6.5 -3 -7.4 -3 -8.8C-3 -10.2 -1.9 -11.4 0 -11.4Z',
  ears: 'M-2.4 -10.3L-2.7 -11.9L-1.2 -11.1ZM2.4 -10.3L2.7 -11.9L1.2 -11.1Z',
  muzzle: 'M0 -9C1.2 -9 1.8 -8.2 1.6 -7.6C1.3 -7 .6 -6.8 0 -6.8C-.6 -6.8 -1.3 -7 -1.6 -7.6C-1.8 -8.2 -1.2 -9 0 -9Z',
  mask: 'M-2.5 -9.3C-2.1 -10.2 -.8 -10.2 -.4 -9.4C-.6 -8.5 -1.9 -8.3 -2.5 -9.3ZM2.5 -9.3C2.1 -10.2 .8 -10.2 .4 -9.4C.6 -8.5 1.9 -8.3 2.5 -9.3Z',
  eyes: 'M-1.9 -9.4a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0ZM.9 -9.4a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0Z',
  pupils: 'M-1.6 -9.35a.22 .25 0 1 0 .44 0a.22 .25 0 1 0 -.44 0ZM1.16 -9.35a.22 .25 0 1 0 .44 0a.22 .25 0 1 0 -.44 0Z',
  nose: 'M-.5 -8.4h1l-.5 .55Z',
  mouth: 'M-.7 -7.5Q0 -7 .7 -7.5',
  brim: 'M-4.3 -10.9C-3.7 -12 3.7 -12 4.3 -10.9C3.7 -10.2 -3.7 -10.2 -4.3 -10.9Z',
  crown: 'M-2.4 -11.4C-2.3 -13.8 2.3 -13.8 2.4 -11.4Z',
  weave: 'M-3.6 -11.1Q0 -11.8 3.6 -11.1M-2 -12.4Q0 -12.9 2 -12.4M-1.2 -11.4L-.8 -13.4M.4 -11.4L.3 -13.6M1.6 -11.5L1.4 -13',
  band: 'M-2.4 -11.4C-1 -11.9 1 -11.9 2.4 -11.4',
  bottle: 'M-4.8 -1C-5.9 -1.2 -6 -3.1 -5.1 -3.9L-4.9 -4.9H-4.1L-3.9 -3.9C-3 -3.1 -3.1 -1.2 -4.2 -1Z',
  bottleNeck: 'M-4.9 -4.9H-4.1',
  bottleMark: 'M-4.75 -3.1L-5 -2.1M-4.25 -3.1L-3.95 -2.1',
  string: 'M-4.5 -4.9Q-4.2 -5.4 -3.8 -3.6',
  book: 'M3.4 -3.9L5 -4.2L5.2 -1.9L3.6 -1.6Z',
  bookLine: 'M3.9 -3.5L4.7 -3.7M3.95 -3L4.75 -3.2',
  glaze: 'M-2.2 -10.4Q-1.6 -11 -.8 -11M-1.7 -5.4Q-2 -4.2 -1.7 -3.1M-3.5 -5Q-3.9 -3.4 -3.4 -1.6',
  snow: 'M-2.4 -11.6C-2.2 -14.4 2.2 -14.4 2.4 -11.6C1.2 -12.3 -1.2 -12.3 -2.4 -11.6ZM-4.1 -11C-3 -12 3 -12 4.1 -11C2.4 -11.3 -2.4 -11.3 -4.1 -11ZM-3 -6.6C-2 -7.6 2 -7.6 3 -6.6C1.8 -7 -1.8 -7 -3 -6.6Z',
}
// Os tanukis da estação: x, tamanho e o tom do vidrado de cada um.
const TANUKIS: [number, number, string][] = [
  [1099, 0.68, '#6E4C32'], [1110.6, 0.74, '#7A5638'], [1121, 0.64, '#5A4232'], [1104.6, 0.96, '#5C4030'],
  [1116, 1.04, '#4E3A2C'], [1165.6, 0.8, '#6A4A34'], [1223.6, 1.32, '#5A3E2C'],
]

function Tanuki({ x, k, glaze, s }: { x: number; k: number; glaze: string; s: Season }) {
  const dark = shade(glaze, 0.55)
  return (
    <g transform={`translate(${x} ${PLAT - 0.4}) scale(${k})`}>
      <path d={TANUKI.tail} fill={shade(glaze, 0.75)} />
      <path d={TANUKI.body} fill={glaze} />
      <path d={TANUKI.belly} fill="#E8D8B6" />
      <path d={TANUKI.bellyShade} fill="#BCA680" opacity={0.6} />
      <path d={TANUKI.navel} fill="#8A6E4E" />
      <path d={TANUKI.feet} fill={dark} />
      <path d={TANUKI.arms} fill={shade(glaze, 0.85)} />
      <path d={TANUKI.bottle} fill="#EEE4CC" stroke="#8A7A5E" strokeWidth={0.12} />
      <path d={TANUKI.bottleNeck + TANUKI.bottleMark} stroke="#2A2420" strokeWidth={0.22} />
      <path d={TANUKI.string} fill="none" stroke="#5A3A24" strokeWidth={0.15} />
      <path d={TANUKI.book} fill="#E0D2AE" stroke="#6A5636" strokeWidth={0.12} />
      <path d={TANUKI.bookLine} stroke="#3A3028" strokeWidth={0.12} />
      <path d={TANUKI.ears} fill={dark} />
      <path d={TANUKI.head} fill={glaze} />
      <path d={TANUKI.muzzle} fill="#D8C49C" />
      <path d={TANUKI.mask} fill={shade(glaze, 0.4)} />
      <path d={TANUKI.eyes} fill="#F6F2E8" />
      <path d={TANUKI.pupils} fill="#141210" />
      <path d={TANUKI.nose} fill="#1E1814" />
      <path d={TANUKI.mouth} fill="none" stroke="#3A2A1E" strokeWidth={0.15} />
      <path d={TANUKI.glaze} fill="none" stroke="#FFFFFF" strokeWidth={0.28} opacity={0.5} strokeLinecap="round" />
      <path d={TANUKI.crown} fill={STRAW[s]} />
      <path d={TANUKI.brim} fill={shade(STRAW[s], 0.92)} />
      <path d={TANUKI.weave} fill="none" stroke={shade(STRAW[s], 0.6)} strokeWidth={0.12} />
      <path d={TANUKI.band} fill="none" stroke="#8A2A1E" strokeWidth={0.3} />
      <path d={TANUKI.snow} fill={SNOW} opacity={on(s, 3)} />
      <path d={leaf([1.2, -11.6], 0.9, 0.6)} fill={FALLEN[1]} opacity={on(s, 2) * (k > 0.9 ? 1 : 0)} />
      <path d={petal([-1, -11.4], 0.6, 7) + petal([1.6, -10.9], 0.5, 9)} fill={PETAL} opacity={on(s, 0)} />
    </g>
  )
}

/*
 * Furin de vidro pendurado na cobertura no verão, com a tira de papel (tanzaku) que pega o vento. Na camada da frente
 * ele balança; dentro da ponte, que o rio espelha, fica parado.
 */
// Ninho de andorinha (tsubame) de barro, grudado no alto do pilar da direita, com três filhotes de bico amarelo, e a
// mãe pousada na calha: primavera e verão.
const NEST_X = CANOPY_POSTS[2] - 1
const CHICKS = [-1.8, 0, 1.8].map((dx) => NEST_X + dx)
const NEST = {
  cup: `M${NEST_X - 3.2} ${SOFFIT + 1}Q${NEST_X - 3} ${SOFFIT + 5.6} ${NEST_X} ${SOFFIT + 5.8}Q${NEST_X + 3} ${SOFFIT + 5.6} ${NEST_X + 3.2} ${SOFFIT + 1}Z`,
  mud: dots(Array.from({ length: 16 }, (_, i): Pt => [NEST_X - 2.6 + noise(i + 3400) * 5.2, SOFFIT + 1.6 + noise(i + 3401) * 3.6])),
  heads: CHICKS.map((x) => ring([x, SOFFIT + 0.7], 0.8)).join(''),
  beaks: CHICKS.map((x) => `M${num(x - 0.7)} ${SOFFIT + 0.9}l.7 -1.1l.7 1.1Z`).join(''),
  stain: `M${NEST_X - 1} ${PLAT - 0.7}h2.4`,
}
const SWALLOW = {
  body: 'M-2 .2C-1.2 -.8 .6 -1.1 1.6 -.5L2.5 -.6L1.9 0C1.2 .6 -.6 .8 -2 .2Z',
  belly: 'M-1.2 .2C-.4 .6 .8 .5 1.4 0C.6 -.1 -.4 0 -1.2 .2Z',
  tail: 'M-2 .2L-4.4 1.3M-2 .1L-4.2 .6',
}

const Nest = ({ s }: { s: Season }) => (
  <g opacity={on(s, 0, 1)}>
    <path d={NEST.cup} fill="#7A6448" />
    <path d={NEST.mud} stroke="#5A4632" strokeWidth={0.7} strokeLinecap="round" />
    <path d={NEST.heads} fill="#3A3A44" />
    <path d={NEST.beaks} fill="#F2C83A" />
    <path d={NEST.stain} stroke="#ECEAE2" strokeWidth={0.8} opacity={0.7} />
    <g transform={`translate(${CANOPY_POSTS[1] + 14} ${FASCIA + 3.6}) scale(0.95)`}>
      <path d={SWALLOW.tail} stroke="#1E2236" strokeWidth={0.3} />
      <path d={SWALLOW.body} fill="#1E2236" />
      <path d={SWALLOW.belly} fill="#F2EEE6" />
      <circle cx={1.5} cy={-0.25} r={0.35} fill="#B8321E" />
    </g>
  </g>
)

const Furin = ({ s, live }: { s: Season; live: boolean }) => (
  <g transform={`translate(1160 ${SOFFIT})`} opacity={on(s, 1)}>
    <g className={live ? 'sg-bridge-furin' : undefined}>
      <path d="M0 0V3.4" stroke="#3A3A3A" strokeWidth={0.15} />
      <path d="M-1.2 5C-1.2 3.4 1.2 3.4 1.2 5V5.4H-1.2Z" fill="#DCEEF6" opacity={0.85} stroke="#8EB4C8" strokeWidth={0.1} />
      <path d="M-.5 4.6a.5 .35 0 1 0 1 0a.5 .35 0 1 0 -1 0Z" fill="#D8342A" />
      <path d="M0 5.4V6.6" stroke="#5A5A5A" strokeWidth={0.12} />
      <g className={live ? 'sg-bridge-strip' : undefined} transform="translate(0 6.6)">
        <path d="M-.5 0H.5V4.2H-.5Z" fill="#F4E6A8" />
        <path d="M-.2 1.2H.2M-.2 2H.2M-.2 2.8H.2" stroke="#3A3A6A" strokeWidth={0.12} />
      </g>
    </g>
  </g>
)

function Station({ s, live = false }: { s: Season; live?: boolean }) {
  const def = useDef()
  const stone = STONE[s]
  const concrete = CONCRETE[s]
  const steel = '#5E7468'
  const clip = `sg-bridge-wall${live ? '-f' : ''}`
  return (
    <g>
      <defs>
        <clipPath id={def.id(clip)}><path d={STATION_ART.wall} /></clipPath>
      </defs>
      <path d={STATION_ART.rocks} fill={PALETTE.rock[s]} />
      <path d={STATION_ART.rocks} fill={PALETTE.rockDark[s]} opacity={0.35} transform="translate(1 2)" />
      <path d={STATION_ART.wall} fill={shade(stone, 0.8)} />
      <g clipPath={def.url(clip)}>
        <path d={STATION_ART.stones.pale} fill={shade(stone, 0.9)} />
        <path d={STATION_ART.stones.dark} fill={shade(stone, 0.68)} />
        {/* A umidade que sobe da rocha escurece o pé do muro; a chuva escorre da borda em listras. */}
        <rect x={S0} y={WALL_BOT - 22} width={S1 - S0} height={30} fill="#2E3430" opacity={0.16} />
        <rect x={S0} y={WALL_BOT - 10} width={S1 - S0} height={20} fill="#2E3430" opacity={0.14} />
        <path d={STATION_ART.rain} stroke="#3E3A34" strokeWidth={1.8} opacity={0.14} />
        <path d={STATION_ART.stones.courses + STATION_ART.stones.joints} stroke={shade(stone, 0.55)} strokeWidth={0.35} />
        {/* Sombra da borda da plataforma no alto do muro. */}
        <rect x={S0} y={PLAT + 2.6} width={S1 - S0} height={8} fill={UNDER[s]} opacity={0.25} />
        <path d={STATION_ART.weepStains} stroke="#3A342C" strokeWidth={1.4} opacity={0.3} />
        <path d={STATION_ART.moss} fill={MOSS[s]} opacity={0.6} />
      </g>
      <path d={STATION_ART.weeps} fill="#1A1816" />
      <path d={STATION_ART.tufts} stroke={PALETTE.grass[s]} strokeWidth={0.5} />
      <path d={STATION_ART.conduit} stroke="#8A8C88" strokeWidth={1.1} />
      <path d={STATION_ART.conduitBox} fill="#9A9C96" stroke="#5A5C58" strokeWidth={0.3} />
      <path d={STATION_ART.coping} fill={concrete} />
      <path d={STATION_ART.copingJoints} stroke={shade(concrete, 0.6)} strokeWidth={0.3} />
      <path d={STATION_ART.copingLit} stroke={shade(concrete, 1.2)} strokeWidth={0.5} opacity={LIT[s]} />
      <path d={STATION_ART.drip} stroke={UNDER[s]} strokeWidth={1.1} opacity={0.5} />
      {/* A escada que desce para a margem, com o corrimão de tubo. */}
      <path d={STATION_ART.landingRock} fill={PALETTE.rock[s]} />
      <path d={STATION_ART.landing} fill={shade(concrete, 0.9)} />
      <path d={STATION_ART.stair} fill={shade(concrete, 0.82)} />
      <path d={STATION_ART.stairTreads} stroke={shade(concrete, 0.55)} strokeWidth={0.4} />
      <path d={STATION_ART.stairEdges} fill="none" stroke={shade(concrete, 1.15)} strokeWidth={0.4} opacity={LIT[s]} />
      <path d={STATION_ART.handrailPosts} stroke="#B8BCBA" strokeWidth={0.5} />
      <path d={STATION_ART.handrail} fill="none" stroke="#D4D8D6" strokeWidth={0.7} />
      {/* A cobertura: pilares, mãos-francesas, o forro visto por baixo, a testeira com a calha e a placa do nome. */}
      <path d={STATION_ART.canopyPosts} fill={steel} />
      <path d={STATION_ART.canopyPostLit} stroke={shade(steel, 1.5)} strokeWidth={0.4} opacity={LIT[s]} />
      <path d={STATION_ART.knees} stroke={steel} strokeWidth={0.7} />
      <path d={STATION_ART.soffit} fill={shade(UNDER[s], 1.4)} />
      <path d={STATION_ART.rafters + STATION_ART.purlins} stroke={shade(UNDER[s], 0.8)} strokeWidth={0.35} />
      <path d={STATION_ART.lightMounts} stroke="#4A4A48" strokeWidth={0.3} />
      <path d={STATION_ART.lights} fill="#ECECE2" />
      <path d={STATION_ART.corrugation} fill="none" stroke={shade(steel, 0.8)} strokeWidth={0.5} />
      <path d={STATION_ART.fascia} fill="#E4E0D2" />
      <path d={STATION_ART.fasciaLit} stroke="#FFFFFF" strokeWidth={0.5} opacity={LIT[s]} />
      <path d={STATION_ART.gutter} fill="#8E948E" />
      <path d={STATION_ART.downpipe} fill="#8E948E" />
      <path d={STATION_ART.boardLegs} stroke="#4A4A48" strokeWidth={0.6} />
      <path d={STATION_ART.board} fill="#F6F4EC" stroke="#1E2A50" strokeWidth={0.4} />
      <path d={STATION_ART.boardFrame} fill="none" stroke="#1E2A50" strokeWidth={0.2} />
      <text x={1173} y={BOARD - 4.8} textAnchor="middle" fontSize={6.6} fontWeight={700} fontFamily={JP} fill="#1E2A50">トロッコ保津峡</text>
      <text x={1173} y={BOARD - 1.6} textAnchor="middle" fontSize={2.2} fontFamily="sans-serif" letterSpacing={0.4} fill="#1E2A50">TOROKKO HOZUKYO</text>
      <Furin s={s} live={live} />
      <Nest s={s} />
      {/* Placa de estação (ekimeihyō): o nome, a romanização e as vizinhas, Torokko Arashiyama e Torokko Kameoka. */}
      <path d={STATION_ART.signPosts} fill="#6A6E6C" />
      <path d={STATION_ART.sign} fill="#F6F6F2" stroke="#3A3E3C" strokeWidth={0.3} />
      <path d={STATION_ART.signBand} fill="#2F6B4C" />
      <text x={1067} y={277.2} textAnchor="middle" fontSize={4.4} fontWeight={700} fontFamily={JP} fill="#1A1E1C">トロッコ保津峡</text>
      <text x={1067} y={280.6} textAnchor="middle" fontSize={1.8} fontFamily="sans-serif" fill="#2A2E2C">Torokko Hozukyō</text>
      <text x={1049} y={284.1} fontSize={1.5} fontFamily={JP} fill="#F4F4EE">← トロッコ嵐山</text>
      <text x={1085} y={284.1} textAnchor="end" fontSize={1.5} fontFamily={JP} fill="#F4F4EE">トロッコ亀岡 →</text>
      {/* Marco quilométrico, luminária e lixeiras. */}
      <path d={STATION_ART.kmPost} fill="#F2F2EE" stroke="#5A5A58" strokeWidth={0.2} />
      <path d={STATION_ART.kmCap} fill="#2A2A2A" />
      <text x={1045.8} y={PLAT - 3.6} textAnchor="middle" fontSize={2.6} fontWeight={700} fontFamily="sans-serif" fill="#1A1A1A">4</text>
      <path d={STATION_ART.lampPost} fill="#4A5450" />
      <path d={STATION_ART.lampGlobe} fill="#F6F0D8" />
      <path d={STATION_ART.lampHood} fill="#3A4440" />
      <path d={STATION_ART.binLids} fill="#9A9C98" />
      <path d={STATION_ART.bins} fill="#2E5C9A" />
      <path d={STATION_ART.bins2} fill="#3C7A4A" />
      <path d={STATION_ART.binHoles} fill="#141414" />
      <path d={STATION_ART.binLabels} fill="#F2F2EE" />
      {/* Bancos de costas para quem olha, virados para a via. */}
      <path d={STATION_ART.benchFrame} fill="#3A3C3A" />
      <path d={STATION_ART.benchSlats} fill={WOOD[s]} stroke={shade(WOOD[s], 0.6)} strokeWidth={0.2} />
      {TANUKIS.map(([x, k, glaze]) => <Tanuki key={x} x={x} k={k} glaze={glaze} s={s} />)}
      <path d={STATION_ART.fencePosts} fill={steel} />
      <path d={STATION_ART.fenceRails} stroke={steel} strokeWidth={0.7} />
      <path d={STATION_ART.fenceRails} stroke={shade(steel, 1.6)} strokeWidth={0.25} opacity={LIT[s]} transform="translate(0 -0.2)" />
      <g opacity={on(s, 2)}>
        {STATION_ART.leaves.map((d, i) => <path key={i} d={d} fill={FALLEN[i]} />)}
      </g>
      <path d={STATION_ART.petals} fill={PETAL} opacity={on(s, 0)} />
      <g opacity={on(s, 3)}>
        <path d={STATION_ART.snow} fill={SNOW} />
        <path d={STATION_ART.icicles} fill="#E4ECF4" opacity={0.85} />
      </g>
    </g>
  )
}

/** A ponte, os túneis e a estação, na cena que o rio espelha. Nada aqui anima. */
export function Bridge({ s }: { s: Season }) {
  return (
    <g>
      <Portal k={0} s={s} />
      <Portal k={1} s={s} />
      <Poles s={s} />
      <Signals s={s} />
      <Truss s={s} d={FAR} far />
      <Bracing s={s} />
      <Underside s={s} />
      <Track s={s} />
      <Bearings s={s} />
      <NearSide s={s} />
      <Seat s={s} />
      <Girders s={s} />
      <Abutment k={0} s={s} />
      <Abutment k={1} s={s} />
      <Station s={s} />
    </g>
  )
}

/** O que fica entre o trem e quem olha: a treliça de cá com a passarela, a metade de cá das bocas e a plataforma. */
export function BridgeFront({ s }: { s: Season }) {
  return (
    <g>
      <NearSide s={s} />
      <PortalFront k={0} s={s} />
      <PortalFront k={1} s={s} />
      <Station s={s} live />
    </g>
  )
}
