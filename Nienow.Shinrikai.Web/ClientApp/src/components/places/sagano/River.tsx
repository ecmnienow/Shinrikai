import type { CSSProperties } from 'react'
import { blob, noise, num, polar, pt, shade, useDef, type Pt } from '../../battle/art'
import { BOAT_HALF, BOAT_PATH, depth, H, on, PALETTE, RIVER, SNOW, SNOW_SHADE, W, type Season } from './layout'

/**
 * O rio Hozu no fundo da garganta (Hozukyō), visto da margem, rio acima: a água vem do fundo, por baixo da ponte, e
 * desce na direção de quem olha, abrindo-se. RiverSurface é a água em si, pintada antes dos reflexos: o verde-jade dos
 * poços, o turquesa do raso sobre o cascalho, o céu que a água distante devolve e o fundo de pedras visto de perto.
 * River vem por cima dos reflexos, da garganta e da ponte: as ondas que quebram o reflexo, a correnteza, as corredeiras
 * brancas sobre as pedras cinza-claras, os remansos, as praias de cascalho, o que boia em cada estação e os bichos.
 *
 * Os barcos do Hozugawa kudari descem pelo canal de BOAT_PATH: nenhuma pedra nem bicho parado fica dentro dele (só
 * espuma leve e o que a correnteza leva). O sol vem do alto, atrás e à direita de quem olha: as pedras se acendem à
 * direita e no alto e fazem sombra à esquerda.
 */

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Curva suave pelos pontos (curvas Q com controle em cada ponto, passando pelos meios); aberta, começa no primeiro e
// termina no último.
const smooth = (p: Pt[], closed = false) => closed
  ? `M${pt(mid(p[p.length - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % p.length]))}`).join('')}Z`
  : `M${pt(p[0])}${p.slice(1, -1).map((q, i) => `Q${pt(q)} ${pt(i === p.length - 3 ? p[p.length - 1] : mid(q, p[i + 2]))}`).join('')}`
// Elipse pequena como trecho de caminho, para juntar centenas (pedrinhas, pétalas, bolhas) num só d.
const dot = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0`
// Valor da polilinha p em v: by 0 lê y por x (p crescente em x), by 1 lê x por y (p crescente em y); prolonga as pontas.
const along = (p: Pt[], v: number, by: 0 | 1) => {
  const j = p.findIndex((q) => q[by] >= v)
  const i = j < 0 ? p.length - 1 : Math.max(1, j)
  const [a, b] = [p[i - 1], p[i]]
  return a[1 - by] + ((b[1 - by] - a[1 - by]) * (v - a[by])) / (b[by] - a[by] || 1)
}

// A borda de cima da água (as duas margens e a água distante), da esquerda para a direita.
const TOP = RIVER.slice(0, 16)
const surface = (x: number) => along(TOP, x, 0)
const lane = (y: number) => along(BOAT_PATH, y, 1)
const inLane = (x: number, y: number, pad = 0) => Math.abs(x - lane(y)) < BOAT_HALF * depth(y) + pad
/*
 * Praias de cascalho: a da esquerda desce do pé do encontro esquerdo até o canto de baixo; a da direita é a faixa
 * estreita sob a estação. Cada uma é a beira da água, do lado de dentro de RIVER.
 */
const LEFT_EDGE: Pt[] = [[150, 492], [128, 506], [102, 528], [78, 560], [58, 602], [42, 650], [30, 700], [24, 730]]
const RIGHT_EDGE: Pt[] = [[1050, 486], [1088, 490], [1132, 495], [1180, 501], [1228, 510], [1290, 526]]
const onBeach = (x: number, y: number) => x < along(LEFT_EDGE, y, 1) || (x > 1040 && y < along(RIGHT_EDGE, x, 0))
// Ponto na água aberta, pad px abaixo da borda de cima.
const open = (x: number, y: number, pad = 0) => y > surface(x) + pad && !onBeach(x, y) && y < H + 8
// Ponto de fuga do rio: a correnteza parece sair dele e se abrir na direção de quem olha.
const V: Pt = [690, 440]
// Direção rio abaixo (para quem olha) no ponto p.
const downstream = ([x, y]: Pt): Pt => {
  const l = Math.hypot(x - V[0], y - V[1])
  return [(x - V[0]) / l, (y - V[1]) / l]
}

// Cores próprias do rio, por estação (primavera, verão, outono, inverno).
const TURQUOISE = ['#92CCB8', '#7ACEBE', '#9CC4A6', '#A6BEBC']
const TROUGH = ['#123E36', '#0B3A31', '#173A2F', '#22383A']
const BED = ['#6E9284', '#5E9488', '#768C7A', '#7C8A8A']
const GRAVEL = ['#B6B4A8', '#AEAC9E', '#B8B09E', '#BEC2C4']
const SAND = ['#C8C0A4', '#C4BC9C', '#C8B89A', '#CCCCC8']
const WOOD = ['#9A8C78', '#8E806C', '#968470', '#8A8682']
const GLINT = [0.75, 1, 0.85, 0.45]
// Quanto o sol aparece: o verão claro, a primavera enevoada, o inverno de céu fechado.
const SUN = [0.7, 1, 0.85, 0.35]

/*
 * Pedras do leito que furam a água: chert e arenito do grupo Tanba, cinza-claros e lavados pela cheia, os maiores em
 * lajes de alto chato e com os estratos à mostra. white é quanto de água branca embrulha a pedra (0 no poço parado, 1
 * no meio da corredeira).
 */
type Rock = { at: Pt; w: number; h: number; lean: number; flat: number; seed: number; white: number }
const rock = (x: number, wl: number, w: number, h: number, white: number, seed: number, lean = 0, flat = 0.3): Rock => ({ at: [x, wl], w, h, lean, flat, seed, white })
const ROCKS: Rock[] = [
  // Ao fundo, onde a corredeira de cima sai de baixo da ponte.
  rock(430, 473, 9, 3, 0.6, 110, 0.1),
  rock(470, 470.5, 6, 2, 0.6, 120),
  rock(516, 468, 12, 4, 0.8, 130, -0.1),
  rock(566, 466, 8, 2.6, 0.8, 140),
  rock(800, 471, 12, 4, 0.7, 150, 0.15),
  rock(858, 474, 16, 5.5, 0.6, 160, -0.1, 0.5),
  rock(918, 477, 10, 3.4, 0.4, 170),
  // No meio do rio, dos dois lados do canal.
  rock(330, 507, 24, 8, 0.5, 180, 0.1, 0.4),
  rock(790, 501, 24, 8, 0.7, 190, -0.15),
  rock(1004, 519, 30, 10, 0.9, 200, 0.1, 0.5),
  rock(1112, 532, 22, 7, 0.8, 210, -0.1),
  rock(262, 540, 36, 12, 0.3, 220, -0.12, 0.45),
  rock(404, 550, 18, 6, 0.4, 230, 0.2),
  // A laje grande no meio do rio, como a Magoroku-iwa: alto chato, estratos inclinados, a água rasgando dos lados.
  rock(905, 556, 104, 36, 1, 240, -0.08, 0.75),
  rock(1078, 592, 46, 15, 0.5, 250, 0.12, 0.5),
  rock(170, 600, 42, 13, 0.2, 260, -0.1, 0.4),
  rock(800, 610, 30, 10, 0.4, 270, 0.1),
  rock(300, 644, 36, 12, 0.3, 280, -0.2, 0.5),
  rock(962, 656, 54, 18, 0.6, 290, 0.08, 0.55),
  rock(1196, 646, 66, 22, 0.4, 300, -0.1, 0.6),
  rock(116, 690, 64, 20, 0.2, 310, 0.15, 0.5),
]
const BIG = ROCKS[13]
const HERON_ROCK = ROCKS[14]
const DIPPER_ROCK = ROCKS[9]

// Contorno: meia elipse irregular sobre a linha d'água, de alto mais chato quanto maior flat (as lajes de chert), com
// os pontos um tanto fora do lugar para a pedra sair quebrada e não um domo.
const outline = ({ at: [x, wl], w, h, lean, flat, seed }: Rock) => Array.from({ length: 11 }, (_, i): Pt => {
  const a = Math.PI * (1 - (i + (i % 10 ? (noise(seed + i + 5) - 0.5) * 0.5 : 0)) / 10)
  const up = Math.sin(a) ** (1 - flat * 0.75)
  const k = i % 10 ? 0.8 + noise(seed + i) * 0.34 : 1
  return [x + Math.cos(a) * (w / 2) * k + lean * h * up * up, wl - up * h * k]
})
const topOf = (r: Rock) => outline(r)[5]
// Linha que acompanha o contorno mas não sobe além de wl - cut (a faixa molhada, o gelo, o véu d'água).
const band = (p: Pt[], wl: number, cut: number) => `${smooth(p.map(([x, y]): Pt => [x, Math.max(y, wl - cut)]))}Z`

const rockArt = (r: Rock) => {
  const p = outline(r)
  const { at: [x, wl], w, h, lean, seed, white } = r
  const top = p[5]
  const layers = Math.max(1, Math.round(h / 5))
  return {
    body: `${smooth(p)}Z`,
    // O lado esquerdo, de costas para o sol, e a barriga de baixo.
    shade: `${smooth(p.slice(0, 5))}Q${num(x - w * 0.12 + lean * h * 0.3)} ${num(wl - h * 0.45)} ${num(x - w * 0.16)} ${num(wl)}Z`,
    belly: band(p, wl, h * 0.42),
    // Faixa molhada e escura rente à água: a cheia e os respingos mantêm a base sempre úmida.
    wet: band(p, wl, Math.min(h * 0.24, 1.2 + h * 0.16)),
    rim: smooth(p.slice(5, 10)),
    // Faceta da direita, virada para o sol: a pedra quebrada em planos.
    facet: `M${[5, 6, 7].map((j) => pt(mid(p[j], p[j + 1]))).join('L')}L${num(x + w * 0.2 + lean * h * 0.3)} ${num(wl - h * 0.3)}L${num(x + w * 0.04 + lean * h * 0.5)} ${num(wl - h * 0.62)}Z`,
    // O alto chato das lajes pega o sol em cheio.
    cap: blob([top[0] + w * 0.08, top[1] + h * 0.1], w * 0.3 * (0.4 + r.flat), h * 0.08 + 0.4, seed + 3, 0.3),
    // Estratos do chert, finos e inclinados, partidos aqui e ali.
    strata: Array.from({ length: layers }, (_, j) => {
      const t = (j + 0.6) / (layers + 0.4)
      const hw = (w / 2) * Math.sqrt(1 - t * t) * 0.85
      const y = wl - h * t
      const tilt = h * 0.06
      return noise(seed + j + 20) < 0.25 ? '' : `M${num(x - hw + lean * h * t)} ${num(y + tilt)}q${num(hw * 0.6)} ${num(-tilt * 0.4)} ${num(hw * (1.2 + noise(seed + j + 21) * 0.6))} ${num(-tilt * 1.2)}`
    }).join(''),
    cracks: Array.from({ length: Math.max(1, Math.round(w / 28)) }, (_, k) => {
      const cx = x + (noise(seed + k * 5 + 50) - 0.5) * w * 0.6 + lean * h * 0.5
      return `M${num(cx)} ${num(wl - h * (0.55 + noise(seed + k + 51) * 0.35))}q${num((noise(seed + k + 52) - 0.5) * 3)} ${num(h * 0.2)} ${num((noise(seed + k + 53) - 0.5) * 4)} ${num(h * (0.3 + noise(seed + k + 54) * 0.25))}`
    }).join(''),
    grain: Array.from({ length: Math.round((w * h) / 14) + 2 }, (_, k) => {
      const [px, py] = p[1 + Math.floor(noise(seed + k + 90) * 9)]
      const f = noise(seed + k + 91) * 0.9
      return dot([px + (x + lean * h * 0.4 - px) * f, py + (wl - py) * f * 0.9], 0.25 + noise(seed + k + 92) * 0.35, 0.2)
    }).join(''),
    // Liquens claros e manchas de musgo só nas pedras que a água branca não lava.
    lichen: Array.from({ length: Math.round(w / 5) + 1 }, (_, k) => {
      const [px, py] = p[2 + Math.floor(noise(seed + k + 70) * 7)]
      const f = 0.2 + noise(seed + k + 71) * 0.5
      return dot([px + (x - px) * f, py + (wl - h * 0.5 - py) * f], 0.4 + noise(seed + k + 72) * 0.7, 0.3 + noise(seed + k + 73) * 0.3)
    }).join(''),
    moss: white > 0.6 ? '' : [0, 1].map((k) => blob([top[0] + (noise(seed + k + 60) - 0.5) * w * 0.5, top[1] + h * (0.1 + k * 0.12)], w * (0.12 + noise(seed + k + 61) * 0.1), h * 0.07 + 0.4, seed + k + 62, 0.6)).join(''),
    snow: smooth([
      ...p.slice(1, 10).map(([px, py]): Pt => [px, py - 0.8]),
      ...p.slice(1, 10).reverse().map(([px, py], j): Pt => [px, py + 0.6 + Math.min(h * 0.32, 4) * Math.sin((Math.PI * (j + 1)) / 10) ** 2 * (0.6 + noise(seed + j + 40) * 0.6)]),
    ], true),
    // Gelo do respingo: o verniz claro na base e os pingentes que descem até a água.
    ice: band(p, wl, h * (0.2 + white * 0.25)),
    icicles: Array.from({ length: Math.round(w / 4) }, (_, k) => {
      const ix = x - w * 0.42 + ((k + noise(seed + k + 30)) / Math.round(w / 4)) * w * 0.84
      const l = 1 + noise(seed + k + 31) * h * 0.22
      return `M${num(ix - 0.5)} ${num(wl - l - 0.6)}L${num(ix)} ${num(wl + 0.2)}L${num(ix + 0.5)} ${num(wl - l - 0.6)}Z`
    }).join(''),
    // Colar de espuma: a água embrulha as pontas da pedra em línguas brancas rente à tona e passa num fio pela frente.
    collar: [-1, 1].map((side) => {
      const rx = 1 + w * 0.1 * (0.4 + white)
      return blob([x + side * (w * 0.47 + rx * 0.45) + lean * h * 0.1, wl + 0.3], rx, 0.4 + white * 0.7 + h * 0.025, seed + side + 80, 0.5)
    }).join('') + `M${num(x - w * 0.5)} ${num(wl + 0.1)}Q${num(x)} ${num(wl + 0.7 + white * 0.7)} ${num(x + w * 0.5)} ${num(wl + 0.1)}Q${num(x)} ${num(wl + 0.3)} ${num(x - w * 0.5)} ${num(wl + 0.1)}Z`,
    necklace: `M${num(x - w * 0.5)} ${num(wl + 1.2 + h * 0.04)}q${num(w * 0.22)} ${num(0.6 + white * 0.5)} ${num(w * 0.44)} ${num(0.5 + white * 0.4)}M${num(x + w * 0.12)} ${num(wl + 1.4 + white * 0.6 + h * 0.04)}q${num(w * 0.2)} ${num(-0.1)} ${num(w * 0.4)} ${num(-0.9 - white * 0.4)}`,
    // Logo à frente da pedra (rio abaixo) a água é lisa e escura: o buraco que a correnteza cava ao passar por cima.
    hole: dot([x + lean * h * 0.2, wl + 1.4 + h * 0.08], w * 0.34, 0.8 + h * 0.07),
    reflect: `${smooth(p.map(([px, py]): Pt => [px, wl + (wl - py) * 0.36]))}Z`,
    // Sombra na água à esquerda, para onde o sol joga a pedra.
    cast: dot([x - w * 0.5 - h * 0.3, wl + 0.6], w * 0.22 + h * 0.2, 0.8 + h * 0.06),
    // A esteira que a pedra abre rio abaixo: dois rastros de flocos que se abrem e minguam, e o fio da costura entre a
    // água lisa do meio e a encrespada dos lados.
    trail: [-1, 1].map((side) => {
      const l = (h * 0.5 + w * 0.16) * (0.3 + white * 0.5)
      return Array.from({ length: Math.round(l / 2.2) }, (_, j) => {
        const t = (j + noise(seed + side * 7 + j)) / Math.round(l / 2.2)
        const r = (0.3 + h * 0.03 + white * 0.3) * (1 - t * 0.8)
        return dot([x + side * (w * 0.46 + l * 0.7 * t) + (noise(seed + j + 11) - 0.5) * w * 0.12 * t, wl + 1.2 + l * 0.6 * t], r * 1.8, r * 0.7)
      }).join('')
    }).join(''),
    seam: [-1, 1].map((side) => {
      const l = (h * 0.7 + w * 0.2) * (0.3 + white * 0.5)
      return `M${num(x + side * w * 0.44)} ${num(wl + 1.4)}q${num(side * l * 0.3)} ${num(l * 0.15)} ${num(side * l * 0.45)} ${num(l * 0.5)}`
    }).join(''),
    // Pedra baixa que a água cobre por cima: o véu liso sobre a frente e os fios brancos que escorrem por ele.
    veil: white < 0.75 || h > 10 ? '' : band(p.map(([px, py]): Pt => [px, py - 0.4]), wl, h * 0.62),
    pour: white < 0.75 || h > 10 ? '' : Array.from({ length: Math.round(w / 4) }, (_, k) => {
      const [px, py] = p[2 + Math.floor((k / Math.round(w / 4)) * 7)]
      const vx = px + (noise(seed + k + 100) - 0.5) * 3
      return `M${num(vx)} ${num(Math.max(py, wl - h * 0.6) + 0.6)}q${num((vx - x) * 0.04)} ${num(h * 0.3)} ${num((vx - x) * 0.08)} ${num(h * 0.55)}`
    }).join(''),
  }
}
type RockArt = ReturnType<typeof rockArt>
const ROCK_ART = ROCKS.map(rockArt)
const merge = (arts: RockArt[]) => Object.fromEntries(Object.keys(arts[0]).map((k) => [k, arts.map((a) => a[k as keyof RockArt]).join('')])) as RockArt

/*
 * Seixos miúdos que mal furam a água nas corredeiras e no raso: centenas de cabecinhas cinza com o colar branco, todas
 * pintadas juntas.
 */
const PEBBLE_ZONES: [number, number, number, number, number][] = [[420, 970, 465, 490, 30], [940, 1220, 508, 588, 22], [70, 360, 548, 628, 14], [860, 1250, 626, 706, 12]]
const PEBBLES = merge(PEBBLE_ZONES.flatMap(([x0, x1, y0, y1, n], z) => Array.from({ length: n }, (_, k) => {
  const i = 4000 + z * 300 + k * 5
  const y = y0 + noise(i) * (y1 - y0)
  const x = x0 + noise(i + 1) * (x1 - x0)
  const d = depth(y)
  return rock(x, y, (2 + noise(i + 2) * 3.4) * d, (0.5 + noise(i + 3)) * d, 0.5 + noise(i + 4) * 0.5, i, 0, 0.6)
}).filter(({ at: [x, y], w }) => open(x - w, y, 1.5) && open(x + w, y, 1.5) && !inLane(x, y, 10) && !ROCKS.some(({ at: [rx, ry], w: rw }) => Math.abs(rx - x) < rw * 0.7 + w && Math.abs(ry - y) < 8))).map(rockArt))

/*
 * O raso em volta das margens e das pedras, onde o cascalho claro sobe perto da tona e a água fica turquesa; e o canal
 * fundo dos barcos, que escurece no meio do rio.
 */
const SHALLOWS = [
  `M${LEFT_EDGE.map(pt).join('L')}${[...LEFT_EDGE].reverse().map(([x, y], k) => `L${num(x + 16 + depth(y) * 18 + noise(k + 500) * 10)} ${num(y + 2)}`).join('')}Z`,
  `M${RIGHT_EDGE.map(pt).join('L')}${[...RIGHT_EDGE].reverse().map(([x, y], k) => `L${num(x)} ${num(y + 6 + depth(y) * 5 + noise(k + 510) * 4)}`).join('')}Z`,
  ...ROCKS.map(({ at: [x, wl], w, h }) => dot([x, wl + 2 + h * 0.2], w * 0.8 + 4, 2 + h * 0.35)),
].join('')
const GRAVEL_GLOW = [
  `M${LEFT_EDGE.map(pt).join('L')}${[...LEFT_EDGE].reverse().map(([x, y]) => `L${num(x + 7 + depth(y) * 7)} ${num(y + 1)}`).join('')}Z`,
  `M${RIGHT_EDGE.map(pt).join('L')}${[...RIGHT_EDGE].reverse().map(([x, y]) => `L${num(x)} ${num(y + 3 + depth(y) * 2)}`).join('')}Z`,
].join('')
const DEEP_LANE = (() => {
  const ys = Array.from({ length: 14 }, (_, k) => 466 + k * 20)
  const half = (y: number) => BOAT_HALF * depth(y) * 0.62
  return `${smooth(ys.map((y): Pt => [lane(y) - half(y), y]))}${smooth([...ys].reverse().map((y): Pt => [lane(y) + half(y), y])).replace('M', 'L')}Z`
})()

/*
 * Fundo do rio visto através da água perto de quem olha: seixos rolados cinza-esverdeados, alguns com o alto aceso e a
 * sombra deitada rio acima, o cascalho miúdo entre eles, a areia que a correnteza junta atrás das pedras e as manchas de
 * limo. Fica mais nítido de cima para baixo, por uma máscara em degradê; o canal fundo quase não deixa ver nada.
 */
const BED_BANDS: [number, number][] = [[580, 630], [630, 680], [680, 728]]
const bedArt = ([y0, y1]: [number, number], seed: number) => {
  const spots = (n: number, s0: number) => Array.from({ length: n }, (_, k): Pt => [noise(s0 + k * 3) * W, y0 + noise(s0 + k * 3 + 1) * (y1 - y0)]).filter(([x, y]) => open(x, y, 2))
  const stones = spots(Math.round((y1 - y0) * 2.4), seed).map(([x, y], k) => ({ at: [x, y] as Pt, r: (2.2 + depth(y) * 5.4) * (0.45 + noise(seed + k + 41) * 0.9) }))
  return {
    stones: stones.map(({ at, r }, k) => blob(at, r, r * 0.46, seed + k * 5 + 43, 0.35)).join(''),
    lit: stones.map(({ at: [x, y], r }, k) => blob([x + r * 0.2, y - r * 0.18], r * 0.55, r * 0.16, seed + k * 5 + 44, 0.3)).join(''),
    shadow: stones.map(({ at: [x, y], r }) => dot([x - r * 0.4, y - r * 0.32], r * 1.05, r * 0.3)).join(''),
    gravel: spots(Math.round((y1 - y0) * 6), seed + 600).map(([x, y], k) => dot([x, y], 0.4 + depth(y) * 0.5 * noise(seed + k + 601), 0.25 + depth(y) * 0.2)).join(''),
    sand: spots(10, seed + 300).map(([x, y], k) => blob([x, y], (14 + depth(y) * 20) * (0.5 + noise(seed + k + 301)), 1 + depth(y) * 1.4, seed + k * 7 + 302, 0.4)).join(''),
    slime: spots(8, seed + 400).map(([x, y], k) => blob([x, y], (8 + depth(y) * 14) * (0.5 + noise(seed + k + 401)), 0.8 + depth(y), seed + k * 7 + 402, 0.5)).join(''),
  }
}
const RIVERBED = BED_BANDS.map((b, k) => bedArt(b, 20000 + k * 1000))
// Rede de luz que a ondulação projeta no fundo raso nos dias claros.
const CAUSTICS = Array.from({ length: 70 }, (_, k): Pt => [noise(k + 23000) * W, 600 + noise(k + 23001) * 120]).filter(([x, y]) => open(x, y, 2) && !inLane(x, y, -30)).map(([x, y], k) => {
  const s = 0.6 + depth(y) * 0.5
  return `M${num(x)} ${num(y)}l${num((4 + noise(k + 23002) * 5) * s)} ${num(-1 * s)}l${num((4 + noise(k + 23003) * 4) * s)} ${num(1.6 * s)}l${num((-2 - noise(k + 23004) * 3) * s)} ${num(2 * s)}Z`
}).join('')

// Riscas finíssimas e juntas da água distante, rente à borda, onde ela espelha o céu quase inteiro.
const FAR_SHEEN = Array.from({ length: 12 }, (_, r) => Array.from({ length: 30 }, (_, k) => {
  const i = 24000 + r * 40 + k
  const x = 180 + noise(i) * 900
  const y = surface(x) + 1 + r * 1.3 + noise(i + 1) * 0.8
  return open(x, y, 0.5) ? `M${num(x)} ${num(y)}h${num(2 + noise(i + 2) * (4 + r * 1.4))}` : ''
}).join('')).join('')

export function RiverSurface({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g clipPath={def.url('sg-water')}>
      <defs>
        {/* O corpo d'água: a água distante clara, o poço fundo esmeralda no meio, o raso turquesa perto de quem olha. */}
        <linearGradient id={def.id('sg-river-body')} x1="0" y1="456" x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={PALETTE.water[s]} />
          <stop offset="0.16" stopColor={PALETTE.water[s]} />
          <stop offset="0.42" stopColor={PALETTE.waterDeep[s]} />
          <stop offset="0.7" stopColor={PALETTE.water[s]} />
          <stop offset="1" stopColor={PALETTE.waterShallow[s]} />
        </linearGradient>
        {/* A água distante devolve o céu do V da garganta e a névoa do vale, mais clara rente à borda. */}
        <linearGradient id={def.id('sg-river-sky')} x1="0" y1="458" x2="0" y2="540" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={PALETTE.skyLow[s]} stopOpacity={0.9} />
          <stop offset="0.22" stopColor={PALETTE.haze[s]} stopOpacity={0.55} />
          <stop offset="0.6" stopColor={PALETTE.skyTop[s]} stopOpacity={0.12} />
          <stop offset="1" stopColor={PALETTE.skyTop[s]} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('sg-river-pool')} gradientUnits="userSpaceOnUse" cx="600" cy="560" r="420" gradientTransform="matrix(1 0 0 0.22 0 437)">
          <stop offset="0" stopColor={PALETTE.waterDeep[s]} stopOpacity={0.75} />
          <stop offset="0.6" stopColor={PALETTE.waterDeep[s]} stopOpacity={0.3} />
          <stop offset="1" stopColor={PALETTE.waterDeep[s]} stopOpacity={0} />
        </radialGradient>
        {/* O céu claro atrás de quem olha acende a água mais perto, à direita, de onde vem o sol. */}
        <radialGradient id={def.id('sg-river-glare')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.32} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('sg-river-bed-fade')} x1="0" y1="574" x2="0" y2="724" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={1} />
        </linearGradient>
        <mask id={def.id('sg-river-bed-mask')} maskUnits="userSpaceOnUse" x="0" y="570" width={W} height="160">
          <rect y="570" width={W} height="160" fill={def.url('sg-river-bed-fade')} />
        </mask>
        <filter id={def.id('sg-river-soft')} x="-0.1" y="-0.5" width="1.2" height="2">
          <feGaussianBlur stdDeviation="5 2.4" />
        </filter>
        <filter id={def.id('sg-river-bed-soft')} x="-0.05" y="-0.3" width="1.1" height="1.6">
          <feGaussianBlur stdDeviation="0.9 0.5" />
        </filter>
      </defs>
      <rect y={456} width={W} height={H - 456} fill={def.url('sg-river-body')} />
      <rect y={456} width={W} height={H - 456} fill={def.url('sg-river-pool')} />
      <g filter={def.url('sg-river-soft')}>
        <path d={SHALLOWS} fill={TURQUOISE[s]} opacity={0.55} />
        <path d={GRAVEL_GLOW} fill={SAND[s]} opacity={0.4} />
        <path d={DEEP_LANE} fill={PALETTE.waterDeep[s]} opacity={0.4} />
      </g>
      <g mask={def.url('sg-river-bed-mask')}>
        {RIVERBED.map((b, k) => (
          <g key={k} opacity={0.55 + k * 0.15}>
            <path d={b.sand} fill={SAND[s]} opacity={0.35} />
            <path d={b.slime} fill="#4A6A3A" opacity={0.3 - on(s, 3) * 0.15} />
            <path d={b.gravel} fill={shade(BED[s], 1.2)} opacity={0.5} />
            <g filter={def.url('sg-river-bed-soft')}>
              <path d={b.shadow} fill="#0A2A24" opacity={0.4} />
            </g>
            <path d={b.stones} fill={BED[s]} stroke={shade(BED[s], 0.6)} strokeWidth={0.3 + k * 0.2} />
            <path d={b.lit} fill={shade(BED[s], 1.35)} opacity={0.7} />
          </g>
        ))}
        <path d={CAUSTICS} fill="none" stroke="#F4F8E4" strokeWidth={0.5} opacity={SUN[s] * 0.35} />
        <path d={DEEP_LANE} fill={PALETTE.waterDeep[s]} opacity={0.35} filter={def.url('sg-river-soft')} />
      </g>
      <rect y={456} width={W} height={84} fill={def.url('sg-river-sky')} />
      <path d={FAR_SHEEN} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.35} opacity={0.6} />
      <ellipse cx={980} cy={690} rx={360} ry={56} fill={def.url('sg-river-glare')} />
      {/* Verão: a água morna verdeja mais; inverno: fria, de céu fechado, acinzenta. */}
      <rect y={456} width={W} height={H - 456} fill="#1E7A5E" opacity={on(s, 1) * 0.12} />
      <rect y={456} width={W} height={H - 456} fill="#2A3640" opacity={on(s, 3) * 0.22} />
    </g>
  )
}

/*
 * Uma pedra do leito por cima da água: corpo cinza-claro com o volume, a sombra do lado esquerdo, a faixa molhada
 * escura, os estratos e o grão, os liquens e o musgo das que ficam fora da água branca, o colar de espuma e, no inverno,
 * a neve no alto e o gelo do respingo na base.
 */
function Boulder({ art, s, wash = 1 }: { art: RockArt; s: Season; wash?: number }) {
  const def = useDef()
  return (
    <g>
      <path d={art.reflect} fill={shade(PALETTE.rockDark[s], 0.8)} opacity={0.4} />
      <path d={art.hole} fill={TROUGH[s]} opacity={0.35} />
      <path d={art.cast} fill="#0A1A16" opacity={SUN[s] * 0.35} />
      <path d={art.body} fill={PALETTE.rockLight[s]} />
      <path d={art.body} fill={def.url('sg-river-rock-volume')} />
      <path d={art.shade} fill={PALETTE.rock[s]} opacity={0.75} />
      <path d={art.belly} fill={PALETTE.rock[s]} opacity={0.4} />
      <path d={art.strata} fill="none" stroke={shade(PALETTE.rock[s], 0.75)} strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
      <path d={art.cracks} fill="none" stroke={shade(PALETTE.rockDark[s], 0.9)} strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
      <path d={art.grain} fill={shade(PALETTE.rock[s], 0.7)} opacity={0.5} />
      <path d={art.facet} fill={PALETTE.light[s]} opacity={0.16} />
      <path d={art.cap} fill={PALETTE.light[s]} opacity={0.35} />
      <path d={art.rim} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
      <path d={art.lichen} fill="#D8DCC0" opacity={0.5 * wash} />
      <path d={art.moss} fill={PALETTE.moss[s]} opacity={(0.8 - on(s, 3) * 0.4) * wash} />
      <path d={art.wet} fill={PALETTE.rockDark[s]} opacity={0.85} />
      <path d={art.veil} fill={TURQUOISE[s]} opacity={0.45} />
      <path className="sg-river-pour" d={art.pour} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
      <g opacity={on(s, 3)}>
        <path d={art.ice} fill="#DCEAF2" opacity={0.55} />
        <path d={art.icicles} fill="#EEF6FA" opacity={0.9} />
        <path d={art.snow} fill={SNOW} />
        <path d={art.snow} fill="none" stroke={SNOW_SHADE} strokeWidth={0.5} />
      </g>
      <path d={art.collar} fill={PALETTE.foam[s]} opacity={0.45 + wash * 0.45} />
      <path d={art.necklace} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.7 * wash} />
    </g>
  )
}

// Folha de bordo boiando, achatada pela vista rasa: cinco pontas, as de baixo menores, e o recorte entre elas.
const leaf = ([x, y]: Pt, r: number, rot: number, squash = 0.5) => `M${Array.from({ length: 10 }, (_, k) => {
  const [dx, dy] = polar(k % 2 ? r * 0.42 : r * (k === 4 || k === 6 ? 0.7 : 1), rot + k * 36)
  return pt([x + dx, y + dy * squash])
}).join('L')}Z`
const LEAF_COLORS = ['#C8321C', '#E8742A', '#F0B02E']

/*
 * Ondulação por cima do reflexo: traços curvos em fileiras, os escuros devolvendo a mata da garganta e os claros o céu.
 * Ao longe são curtos, finos e juntos; perto, compridos e espaçados. Duas camadas derivam com a brisa.
 */
const ripples = (seed: number, t0: number, t1: number, rows: number, per: number) => Array.from({ length: rows }, (_, r) => {
  const y = 462 + (t0 + (t1 - t0) * ((r + noise(seed + r)) / rows) ** 1.25) * 262
  const d = depth(y)
  const bow = 0.2 + d * 0.7
  return Array.from({ length: per }, (_, k) => {
    const i = seed + r * 53 + k * 7
    const l = (3 + d * 13) * (0.4 + noise(i) * 0.9)
    const x = noise(i + 1) * (W + 40) - 20
    const yy = y + (noise(i + 2) - 0.5) * (2 + d * 4)
    return open(x, yy, 1) && open(x + l, yy, 1) ? `M${num(x)} ${num(yy)}q${num(l / 2)} ${num(noise(i + 3) < 0.5 ? bow : -bow)} ${num(l)} 0` : ''
  }).join('')
}).join('')
const RIPPLES = [
  { dark: ripples(1000, 0, 0.22, 20, 22), light: ripples(1500, 0, 0.22, 16, 18), width: 0.45 },
  { dark: ripples(1100, 0.22, 0.58, 16, 16), light: ripples(1600, 0.22, 0.58, 12, 13), width: 0.8 },
  { dark: ripples(1200, 0.58, 1, 11, 11), light: ripples(1700, 0.58, 1, 9, 9), width: 1.3 },
]
const SHIMMER = [ripples(2000, 0.08, 1, 12, 9), ripples(2500, 0.2, 1, 10, 8)]

function Ripples({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round" opacity={[0.95, 0.9, 1, 0.6][s]}>
      {RIPPLES.map(({ dark, light, width }) => (
        <g key={width} strokeWidth={width}>
          <path d={dark} stroke={TROUGH[s]} opacity={0.3} />
          <path d={light} stroke={PALETTE.skyLow[s]} opacity={0.22} />
        </g>
      ))}
      {SHIMMER.map((d, k) => <path key={k} className={`sg-river-shimmer${k ? ' b' : ''}`} d={d} stroke={PALETTE.haze[s]} strokeWidth={0.7 + k * 0.3} />)}
    </g>
  )
}

/*
 * Onde a ponte e o trem se espelham, a ondulação os corta em fatias: faixas da cor da água atravessam o reflexo, o
 * cavado escuro o risca e as cristas acendem em riscos curtos que cintilam fora de passo, como as ondas quebram o ouro
 * do Kinkaku-ji. Ao longe as faixas são finas e juntas; perto de quem olha, largas.
 */
const slices = (seed: number, y0: number, y1: number, gap: number, lmin: number, lmax: number) => {
  let d = ''
  for (let y = y0 + noise(seed) * 2, r = 0; y < y1; y += gap * (0.6 + depth(y) * 0.5) * (0.7 + noise(seed + r) * 0.6), r++) {
    for (let x = 170 + noise(seed + r * 3) * 40; x < 1030; x += lmax * (0.8 + noise(seed + r * 7 + x)) * 1.8) {
      const l = (lmin + noise(seed + r * 11 + x) * (lmax - lmin)) * (0.6 + depth(y) * 0.25)
      const bow = (noise(seed + r * 13 + x) - 0.5) * (0.6 + depth(y) * 0.5)
      if (open(x, y, 2) && open(x + l, y, 2)) d += `M${num(x)} ${num(y)}q${num(l / 2)} ${num(bow)} ${num(l)} 0`
    }
  }
  return d
}
const CUTS = slices(3000, 594, 704, 4, 12, 46)
const CUT_TROUGHS = slices(3100, 596, 704, 3.4, 5, 22)
const CUT_CRESTS = [0, 1, 2].map((g) => slices(3200 + g * 100, 598, 704, 6, 3, 12))

function Breakers({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={CUTS} stroke={PALETTE.water[s]} strokeWidth={1.4} opacity={0.22} />
      <path d={CUT_TROUGHS} stroke={TROUGH[s]} strokeWidth={0.7} opacity={0.25} />
      {CUT_CRESTS.map((d, g) => (
        <path key={g} className="sg-river-glint" d={d} stroke={PALETTE.skyLow[s]} strokeWidth={0.5} opacity={0.7} style={{ animationDelay: `${-g * 1.3}s` }} />
      ))}
    </g>
  )
}

/*
 * Linhas de correnteza: fios finos, claros e escuros, que seguem a água do fundo para quem olha e se abrem com a
 * perspectiva. Mais da metade corre no canal, onde a água é mais rápida. Três turnos crescem a partir do ponto de fuga e
 * somem, e assim os fios escorregam rio abaixo sem parar, devagar ao longe e depressa perto.
 */
const flow = (seed: number, count: number, lmin: number, lmax: number) => Array.from({ length: count }, (_, k) => {
  const i = seed + k * 4
  const y = 466 + noise(i) ** 1.4 * 240
  const d = depth(y)
  const x = noise(i + 1) < 0.55 ? lane(y) + (noise(i + 2) - 0.5) * BOAT_HALF * d * 1.7 : 60 + noise(i + 2) * 1180
  const [dx, dy] = downstream([x, y])
  const l = (lmin + d * (lmax - lmin) * 0.5) * (0.5 + noise(i + 3))
  const bend = (noise(i + 4) - 0.5) * l * 0.25
  return open(x, y, 2) && open(x + dx * l, y + dy * l, 2) ? `M${num(x)} ${num(y)}q${num(dx * l * 0.5 - dy * bend)} ${num(dy * l * 0.5 + dx * bend)} ${num(dx * l)} ${num(dy * l)}` : ''
}).join('')
const FLOW = [0, 1, 2].map((g) => ({ light: flow(26000 + g * 900, 70, 3, 11), dark: flow(26400 + g * 900, 40, 4, 14) }))
// Bolhas e flocos de espuma que a corredeira solta e o poço leva, em fileiras soltas rio abaixo.
const FLECKS = [0, 1].map((g) => Array.from({ length: 90 }, (_, k) => {
  const i = 27000 + g * 400 + k * 3
  const y = 480 + noise(i) ** 1.2 * 220
  const x = noise(i + 1) < 0.6 ? lane(y) + (noise(i + 2) - 0.5) * BOAT_HALF * depth(y) * 1.4 : 120 + noise(i + 2) * 1080
  return open(x, y, 2) ? dot([x, y], 0.3 + depth(y) * 0.35 * (0.5 + noise(i + 3)), 0.2 + depth(y) * 0.12) : ''
}).join(''))

function Current({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      {FLOW.map(({ light, dark }, g) => (
        <g key={g} className="sg-river-flow" style={{ animationDelay: `${-g * 2.4}s` }}>
          <path d={dark} stroke={TROUGH[s]} strokeWidth={0.7} opacity={0.2} />
          <path d={light} stroke={PALETTE.skyLow[s]} strokeWidth={0.5} opacity={0.28} />
        </g>
      ))}
      {FLECKS.map((d, g) => (
        <path key={g} className="sg-river-flow slow" d={d} fill={PALETTE.foam[s]} stroke="none" opacity={0.6} style={{ animationDelay: `${-g * 6}s` }} />
      ))}
    </g>
  )
}

/*
 * Corredeiras (seza). Em cada fileira a água forma ondas paradas atravessadas na correnteza: a crista acesa, a face
 * turquesa e o cavado escuro logo abaixo; por cima, a espuma em placas compridas e rasgadas que piscam em três turnos,
 * a renda de bolhas em volta delas, os respingos e, por baixo de tudo, a água aerada mais clara e a massa branca e
 * borrada onde ela mais se rasga. Os fios curtos escorrem rio abaixo. No canal dos barcos a corredeira é mais mansa:
 * só espuma leve cruza.
 */
type Zone = { y0: number; y1: number; x0: (y: number) => number; x1: (y: number) => number; power: (x: number, y: number) => number; seed: number }
const rapidArt = ({ y0, y1, x0, x1, power, seed }: Zone) => {
  const art = { crest: '', trough: '', foam: ['', '', ''], lace: '', spray: '', aerated: '', mass: '', runs: ['', ''] }
  for (let y = y0, r = 0; y < y1; y += (1.3 + depth(y) * 2.2) * (0.8 + noise(seed + r) * 0.4), r++) {
    const d = depth(y)
    for (let x = x0(y) + noise(seed + r * 7) * 6, k = 0; x < x1(y); k++) {
      const i = seed + r * 131 + k * 7
      const ww = (4 + d * 6) * (0.6 + noise(i) * 0.8)
      const pw = power(x + ww / 2, y) * (inLane(x + ww / 2, y) ? 0.3 : 1)
      if (pw > 0.06 && open(x, y, 1) && open(x + ww, y, 1)) {
        const hh = (0.3 + d * 0.5) * (0.4 + pw)
        const cx = x + ww / 2 + (noise(i + 11) - 0.5) * ww * 0.6
        if (noise(i + 12) < 0.7) art.crest += `M${num(x)} ${num(y)}q${num(ww / 2)} ${num(-hh)} ${num(ww)} ${num((noise(i + 13) - 0.5) * hh)}`
        if (noise(i + 14) < 0.6) art.trough += `M${num(x - ww * 0.1)} ${num(y + hh * 1.6 + d * 0.5)}q${num(ww * 0.6)} ${num(hh * 0.4)} ${num(ww * 1.2)} 0`
        if (noise(i + 1) < pw) art.foam[k % 3] += blob([cx, y - hh * 0.2], ww * (0.3 + pw * 0.45) * (0.6 + noise(i + 15) * 0.8), (0.3 + d * 0.32) * (0.5 + pw), i + 2, 0.65)
        if (noise(i + 16) < pw) art.lace += [0, 1, 2].map((j) => dot([cx + (noise(i + j + 17) - 0.5) * ww * 1.6, y + (noise(i + j + 20) - 0.3) * hh * 2.4], 0.2 + d * 0.12, 0.15 + d * 0.08)).join('')
        if (noise(i + 3) < pw * 0.35) art.spray += dot([x + ww * noise(i + 4), y - hh - 0.6 - noise(i + 5) * d * 1.6], 0.22 + d * 0.14)
        if (pw > 0.25 && noise(i + 6) < 0.7) art.aerated += blob([cx, y + hh], ww * 1.1, hh * 2 + d * 1.2, i + 7, 0.4)
        if (pw > 0.6 && noise(i + 8) < 0.5) art.mass += blob([cx, y], ww * (0.6 + pw * 0.5), hh * 1.2 + d * 0.8, i + 9, 0.45)
        if (noise(i + 9) < pw * 0.6) {
          const [dx, dy] = downstream([x, y])
          const l = 2 + d * 4
          art.runs[k % 2] += `M${num(cx)} ${num(y + hh)}l${num(dx * l)} ${num(dy * l)}`
        }
      }
      x += ww * (0.85 + noise(i + 10) * 0.5)
    }
  }
  return art
}
// Ondula entre 0 e 1 ao longo de x, para a água branca vir em línguas e não numa faixa reta.
const tongues = (x: number, y: number, seed: number) => 0.45 + 0.55 * Math.sin(x / 23 + noise(seed + Math.round(y / 8)) * 3) ** 2
// As ondas paradas vêm em fileiras: a espuma se junta nas cristas e entre elas a água corre lisa.
const rows = (y: number, y0: number, gap: number) => 0.12 + 0.88 * Math.cos((Math.PI * (y - y0)) / (gap * depth(y))) ** 8
const RAPIDS = [
  // A corredeira de cima, que sai de baixo da ponte, mais forte dos dois lados do canal.
  rapidArt({ y0: 462, y1: 497, x0: () => 404, x1: () => 990, power: (x, y) => 0.95 * Math.max(0, 1 - Math.abs(y - 475) / 24) * tongues(x, y, 30) * rows(y, 466, 6), seed: 30000 }),
  // A soleira de pedra que desce da margem da estação até a laje grande: a água se despeja por cima dela.
  rapidArt({ y0: 508, y1: 594, x0: (y) => 944 + (y - 508) * 0.5, x1: (y) => 1214 - (y - 508) * 0.45, power: (x, y) => (0.98 - (y - 508) / 120) * tongues(x, y, 31) * rows(y, 510, 7), seed: 31000 }),
  // A água que racha nos dois lados da laje grande e se junta de novo à frente dela.
  rapidArt({ y0: 536, y1: 590, x0: () => 820, x1: () => 1000, power: (x, y) => Math.max(0, 1 - Math.abs(Math.abs(x - 905) - 54 + (y - 556) * 0.5) / 24), seed: 32000 }),
  // Marolas miúdas sobre o cascalho raso da praia da esquerda.
  rapidArt({ y0: 546, y1: 630, x0: (y) => along(LEFT_EDGE, y, 1) + 6, x1: (y) => 372 - (y - 546) * 0.6, power: (x, y) => 0.42 * tongues(x, y, 33) * rows(y, 550, 6), seed: 33000 }),
  // A corredeira mais perto, à direita, entre as pedras grandes.
  rapidArt({ y0: 628, y1: 712, x0: () => 872, x1: () => 1262, power: (x, y) => 0.8 * (1 - (y - 628) / 110) * tongues(x, y, 34) * rows(y, 632, 7), seed: 34000 }),
]

function Rapids({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g strokeLinecap="round">
      <g filter={def.url('sg-river-foam-soft')}>
        {RAPIDS.map((r, k) => <path key={k} d={r.aerated} fill={TURQUOISE[s]} opacity={0.55} />)}
        {RAPIDS.map((r, k) => <path key={k} d={r.mass} fill={PALETTE.foam[s]} opacity={0.55} />)}
      </g>
      {RAPIDS.map((r, k) => (
        <g key={k}>
          <path d={r.trough} fill="none" stroke={TROUGH[s]} strokeWidth={0.8} opacity={0.4} />
          <path d={r.crest} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.6} opacity={0.6} />
          <path d={r.lace} fill={PALETTE.foam[s]} opacity={0.75} />
          {r.foam.map((d, g) => <path key={g} className="sg-river-froth" d={d} fill={PALETTE.foam[s]} opacity={0.92} style={{ animationDelay: `${-g * 0.8 - k * 0.3}s` }} />)}
          <path className="sg-river-spray" d={r.spray} fill={PALETTE.foam[s]} opacity={0.8} style={{ animationDelay: `${-k * 0.5}s` }} />
          {r.runs.map((d, g) => <path key={g} className="sg-river-run" d={d} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.5} style={{ animationDelay: `${-g * 0.9}s` }} />)}
        </g>
      ))}
    </g>
  )
}

/*
 * Remansos (yodomi): atrás das pedras e nas reentrâncias das margens a água volta e gira devagar, em braços de espiral
 * achatados pela vista rasa, levando consigo flocos de espuma e, em cada estação, o que a correnteza largou ali.
 */
type Eddy = { at: Pt; r: number; dur: number; dir: 1 | -1 }
const EDDIES: Eddy[] = [
  { at: [906, 594], r: 30, dur: 16, dir: -1 },
  { at: [1084, 616], r: 18, dur: 12, dir: 1 },
  { at: [1206, 532], r: 16, dur: 11, dir: -1 },
  { at: [112, 560], r: 14, dur: 10, dir: 1 },
  { at: [262, 562], r: 14, dur: 10, dir: -1 },
  { at: [176, 504], r: 10, dur: 8, dir: 1 },
  { at: [1030, 498], r: 10, dur: 8, dir: -1 },
  { at: [330, 524], r: 9, dur: 7, dir: 1 },
  { at: [166, 626], r: 18, dur: 13, dir: -1 },
  { at: [962, 690], r: 26, dur: 15, dir: 1 },
]
const spiral = (r: number, seed: number) => [0, 1, 2].map((arm) => smooth(Array.from({ length: 9 }, (_, j): Pt => {
  const t = j / 8
  return polar(r * (0.18 + t * 0.82) * (0.9 + noise(seed + arm * 9 + j) * 0.2), arm * 120 + t * 230)
}))).join('')
const EDDY_ART = EDDIES.map(({ r }, k) => ({
  arms: spiral(r, 28000 + k * 50),
  foam: Array.from({ length: Math.round(r * 0.9) }, (_, j) => {
    const t = noise(28000 + k * 50 + j + 30)
    return dot(polar(r * (0.25 + t * 0.7), j * 47 + t * 230), 0.4 + r * 0.03, 0.3 + r * 0.02)
  }).join(''),
  petals: Array.from({ length: Math.round(r * 1.6) }, (_, j) => dot(polar(r * Math.sqrt(noise(28000 + k * 50 + j + 60)) * 0.9, j * 67), 0.5 + r * 0.03, 0.35 + r * 0.02)).join(''),
  leaves: Array.from({ length: Math.round(r * 0.5) + 1 }, (_, j) => leaf(polar(r * Math.sqrt(noise(28000 + k * 50 + j + 90)) * 0.85, j * 83), 0.9 + r * 0.06, j * 41, 1)).join(''),
  slush: Array.from({ length: Math.round(r * 0.3) + 1 }, (_, j) => blob(polar(r * 0.6 * noise(28000 + k * 50 + j + 120), j * 97), 1 + r * 0.08, 0.8 + r * 0.06, 28000 + k * 50 + j, 0.5)).join(''),
}))

function Eddies({ s }: { s: Season }) {
  return (
    <g>
      {EDDIES.map(({ at: [x, y], dur, dir }, k) => (
        <g key={k} transform={`translate(${x} ${y}) scale(1 0.3)`}>
          {/* O miolo do remanso fica liso e escuro: a água parada espelha a garganta sem quebrar. */}
          <ellipse rx={EDDIES[k].r * 0.75} ry={EDDIES[k].r * 0.7} fill={TROUGH[s]} opacity={0.14} />
          <g className="sg-river-eddy" style={{ animationDuration: `${dur}s`, animationDirection: dir < 0 ? 'reverse' : 'normal' }}>
            <path d={EDDY_ART[k].arms} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.55} vectorEffect="non-scaling-stroke" />
            <path d={EDDY_ART[k].foam} fill={PALETTE.foam[s]} opacity={0.75} />
            <path d={EDDY_ART[k].petals} fill="#F6D4DE" opacity={on(s, 0) * 0.9} />
            <path d={EDDY_ART[k].leaves} fill={LEAF_COLORS[k % 3]} opacity={on(s, 2) * 0.9} />
            <path d={EDDY_ART[k].slush} fill="#E8F0F4" opacity={on(s, 3) * 0.8} />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Os encontros da ponte entram na água: o rio se amontoa contra o tijolo e a pedra, sobe num travesseiro de espuma, se
 * divide nas quinas e deixa rio abaixo a esteira em V e o remansinho.
 */
const ABUTMENTS: Pt[] = [[176, 487], [1026, 481.5]]
const ABUTMENT_ART = ABUTMENTS.map(([x, y], k) => {
  const seed = 29000 + k * 100
  return {
    pillow: blob([x, y + 1.2], 26, 2.6, seed, 0.4),
    caps: [0, 1, 2].map((g) => Array.from({ length: 9 }, (_, j) => blob([x - 24 + ((j + noise(seed + g * 20 + j)) / 9) * 48, y + 0.6 + noise(seed + g * 20 + j + 9) * 2.6], 2 + noise(seed + g * 20 + j + 10) * 2.4, 0.9 + noise(seed + j + g) * 0.8, seed + g * 20 + j, 0.5)).join('')),
    wake: [-1, 1].map((side) => [0, 1, 2].map((j) => `M${num(x + side * (24 + j * 2))} ${num(y + 2 + j)}q${num(side * (6 + j * 3))} ${num(3 + j * 2)} ${num(side * (12 + j * 5))} ${num(8 + j * 4)}`).join('')).join(''),
    seam: `M${num(x - 26)} ${num(y + 0.4)}H${num(x + 26)}`,
  }
})

function Abutments({ s }: { s: Season }) {
  return (
    <g strokeLinecap="round">
      {ABUTMENT_ART.map((a, k) => (
        <g key={k}>
          <path d={a.wake} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.6} strokeDasharray="2 2.6 0.8 3.4" opacity={0.4} />
          <path d={a.seam} stroke="#0E1A16" strokeWidth={1.6} opacity={0.45} />
          <path d={a.pillow} fill={PALETTE.foam[s]} opacity={0.75} />
          {a.caps.map((d, g) => <path key={g} className="sg-river-froth" d={d} fill={PALETTE.foam[s]} style={{ animationDelay: `${-g * 0.7 - k}s` }} />)}
          <g opacity={on(s, 3)}>
            <path d={a.seam} stroke="#E4EEF4" strokeWidth={1.4} transform="translate(0 -1.4)" />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Praias de cascalho (kawara): seixos rolados cinza-claros, do tamanho de um punho aos de uma cabeça, que as cheias
 * empilham nas margens. A beira molhada escurece, a marola lambe o cascalho, a linha de detritos da última cheia
 * (gravetos, folhas, capim seco) corre um pouco acima, e um tronco e galhos ficaram encalhados. Rente ao pé da
 * garganta, o capim que nasce entre as pedras: verde-novo, verde-fundo, as plumas de susuki no outono, seco e com neve
 * no inverno.
 */
const LEFT_BANK: Pt[] = [[150, 490], [100, 510], [40, 542], [-10, 572], [-10, 800]]
const LEFT_BEACH = `M150 490L100 510L40 542L-10 572L-10 730${smooth([...LEFT_EDGE].reverse()).replace('M', 'L')}Z`
const RIGHT_BEACH = `M1040 482L1160 487L1236 495L1290 512L1290 530${smooth([...RIGHT_EDGE].reverse()).replace('M', 'L')}Z`
// Ponto sorteado em cada praia e quão longe da água ele está (0 na beira, 1 no pé da garganta).
type Spot = (i: number) => [Pt, number]
const leftSpot: Spot = (i) => {
  const y = 494 + noise(i) ** 0.8 * 236
  const f = noise(i + 1)
  const [x0, x1] = [along(LEFT_EDGE, y, 1), along(LEFT_BANK, y, 1)]
  return [[x0 + (x1 - x0) * f, y], f]
}
const rightSpot: Spot = (i) => {
  const x = 1046 + noise(i) * 244
  const f = noise(i + 1)
  const [y0, y1] = [along(RIGHT_EDGE, x, 0), surface(x)]
  return [[x, y0 + (y1 - y0) * f], f]
}
const cobbles = (spot: Spot, n: number, seed: number) => {
  const all = Array.from({ length: n }, (_, k) => {
    const [[x, y], f] = spot(seed + k * 3)
    return { at: [x, y] as Pt, r: (0.9 + noise(seed + k * 3 + 2) ** 2 * 3.2) * depth(y) * (1 - f * 0.3), tone: Math.floor(noise(seed + k * 3 + 5) * 3), f }
  }).sort((a, b) => a.at[1] - b.at[1])
  return {
    tones: [0, 1, 2].map((t) => all.filter((c) => c.tone === t).map(({ at, r }, k) => blob(at, r, r * 0.62, seed + t * 999 + k * 7, 0.35)).join('')),
    lit: all.map(({ at: [x, y], r }, k) => blob([x + r * 0.22, y - r * 0.3], r * 0.5, r * 0.2, seed + k * 7 + 1, 0.3)).join(''),
    shadow: all.map(({ at: [x, y], r }) => dot([x - r * 0.4, y + r * 0.34], r * 0.95, r * 0.34)).join(''),
    wet: all.filter((c) => c.f < 0.16).map(({ at, r }, k) => blob(at, r * 1.02, r * 0.64, seed + k * 11, 0.35)).join(''),
    // No inverno, a metade de baixo das pedras graúdas aparece por baixo do manto de neve.
    peek: all.filter((c) => c.r > 3 && c.f > 0.12).map(({ at: [x, y], r }) => `M${num(x - r)} ${num(y)}Q${num(x)} ${num(y + r * 0.9)} ${num(x + r)} ${num(y)}Q${num(x)} ${num(y + r * 0.2)} ${num(x - r)} ${num(y)}Z`).join(''),
  }
}
const COBBLES = [cobbles(leftSpot, 520, 40000), cobbles(rightSpot, 190, 42000)]
const GRIT = [0, 1].map((tone) => [leftSpot, rightSpot].map((spot, b) => Array.from({ length: b ? 260 : 700 }, (_, k) => {
  const [[x, y]] = spot(43000 + tone * 5000 + b * 2000 + k * 3)
  return dot([x, y], 0.3 + depth(y) * 0.3, 0.2 + depth(y) * 0.15)
}).join('')).join(''))
// Faixa molhada e escura da beira e, por cima dela, as marolas que lambem o cascalho.
const WET_EDGE = [
  `M${LEFT_EDGE.map(pt).join('L')}${[...LEFT_EDGE].reverse().map(([x, y], k) => `L${num(x - 3 - depth(y) * 4 - noise(k + 44000) * 3)} ${num(y)}`).join('')}Z`,
  `M${RIGHT_EDGE.map(pt).join('L')}${[...RIGHT_EDGE].reverse().map(([x, y], k) => `L${num(x)} ${num(y - 2 - depth(y) * 1.6 - noise(k + 44100))}`).join('')}Z`,
].join('')
const LAPS = [1.4, 4, 7.4].map((off) => [
  smooth(LEFT_EDGE.map(([x, y]): Pt => [x + off * (0.6 + depth(y) * 0.5), y + off * 0.3])),
  smooth(RIGHT_EDGE.map(([x, y]): Pt => [x, y + off * 0.5 * depth(y)])),
].join(''))
// Detritos da cheia: gravetos atravessados, folhas secas e tufos de capim arrastados, numa linha só.
const strand = (p: Pt[], off: (q: Pt) => Pt, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const t = (k + noise(seed + k)) / n
  const j = Math.min(p.length - 2, Math.floor(t * (p.length - 1)))
  const f = t * (p.length - 1) - j
  const [x, y] = off([p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1] + (p[j + 1][1] - p[j][1]) * f])
  const l = (1.6 + noise(seed + k + 1) * 4) * depth(y)
  const [dx, dy] = polar(l, noise(seed + k + 2) * 180)
  return `M${num(x - dx / 2)} ${num(y - dy / 4)}l${num(dx)} ${num(dy / 2)}`
}).join('')
const STRAND = [
  strand(LEFT_EDGE, ([x, y]) => [x - 10 - depth(y) * 9, y], 70, 44200),
  strand(RIGHT_EDGE, ([x, y]) => [x, y - 4 - depth(y) * 2], 36, 44400),
].join('')
// O tronco encalhado da praia da esquerda: a casca rachada no comprido, o toco de galho, o corte claro com os anéis
// e o emaranhado de raízes na outra ponta. E dois galhos secos, um em cada praia.
const LOG_A: Pt = [36, 562]
const LOG_B: Pt = [86, 539]
const LOG = (() => {
  const [dx, dy] = [LOG_B[0] - LOG_A[0], LOG_B[1] - LOG_A[1]]
  const l = Math.hypot(dx, dy)
  const [nx, ny] = [-dy / l, dx / l]
  const r = (t: number) => 2.4 + (1 - t) * 1.4
  const side = (sgn: number) => Array.from({ length: 9 }, (_, k): Pt => {
    const t = k / 8
    return [LOG_A[0] + dx * t + nx * r(t) * sgn, LOG_A[1] + dy * t + ny * r(t) * sgn + (noise(k + 44600) - 0.5) * 0.4]
  })
  const [top, low] = [side(-1), side(1)]
  return {
    body: `M${top.map(pt).join('L')}L${[...low].reverse().map(pt).join('L')}Z`,
    lit: `M${top.slice(1, -1).map(([x, y]) => pt([x + nx * 0.8, y + ny * 0.8])).join('L')}`,
    bark: Array.from({ length: 7 }, (_, k) => {
      const t0 = noise(k + 44610) * 0.7
      const o = (noise(k + 44620) - 0.5) * 2.6
      return `M${num(LOG_A[0] + dx * t0 + nx * o)} ${num(LOG_A[1] + dy * t0 + ny * o)}l${num(dx * 0.22)} ${num(dy * 0.22)}`
    }).join(''),
    end: dot(LOG_B, 1.3, 2.4),
    rings: `${dot(LOG_B, 0.7, 1.4)}${dot(LOG_B, 0.25, 0.6)}`,
    stub: `M${num(LOG_A[0] + dx * 0.55)} ${num(LOG_A[1] + dy * 0.55 - 2)}l-2 -5l1.2 -0.4l1.8 4.6Z`,
    roots: Array.from({ length: 9 }, (_, k) => {
      const [rx, ry] = polar(4 + noise(k + 44630) * 6, 110 + k * 28)
      return `M${pt(LOG_A)}q${num(rx * 0.6 + (noise(k + 44640) - 0.5) * 3)} ${num(ry * 0.4)} ${num(rx)} ${num(ry * 0.7)}`
    }).join(''),
    shadow: `M${low.map(([x, y]) => pt([x - 1.4, y + 1.6])).join('L')}L${[...low].reverse().map(pt).join('L')}Z`,
  }
})()
const BRANCHES = 'M-6 650Q14 644 40 632M10 646q4 -6 12 -9M24 640q6 2 12 0M31 636l6 -6M1148 493.6Q1170 495 1198 499.6M1166 494.6l6 -3.4M1180 496.6q4 2 9 1.6'
// Capim do pé da garganta, em tufos de folhas finas, e as plumas de susuki do outono.
const TUFT_AT: Pt[] = [...Array.from({ length: 16 }, (_, k): Pt => {
  const y = 500 + k * 13 + noise(k + 44700) * 6
  return [along(LEFT_BANK, y, 1) + 3 + noise(k + 44701) * 6, y]
}).filter(([x]) => x > -6), ...Array.from({ length: 9 }, (_, k): Pt => {
  const x = 1060 + k * 26 + noise(k + 44710) * 10
  return [x, surface(x) + 2]
})]
const TUFTS = TUFT_AT.map(([x, y], k) => {
  const h = (3 + noise(k + 44720) * 3) * depth(y)
  return [-0.7, -0.35, 0, 0.3, 0.65].map((a, j) => `M${num(x)} ${num(y)}q${num(a * h * 0.3)} ${num(-h * 0.6)} ${num(a * h + (noise(k * 5 + j + 44730) - 0.5))} ${num(-h * (0.8 + noise(k * 5 + j + 44740) * 0.3))}`).join('')
}).join('')
const PLUMES = TUFT_AT.filter((_, k) => k % 2 === 0).map(([x, y], k) => {
  const h = (6 + noise(k + 44750) * 3) * depth(y)
  return `M${num(x)} ${num(y)}q${num(h * 0.1)} ${num(-h * 0.6)} ${num(h * 0.24)} ${num(-h)}${[0.7, 0.8, 0.9].map((t) => `M${num(x + h * 0.24 * t)} ${num(y - h * t)}q${num(h * 0.12)} ${num(h * 0.06)} ${num(h * 0.3)} ${num(h * 0.24)}`).join('')}`
}).join('')
// Manto de neve do inverno: cobre a praia até perto da beira molhada, que a água mantém sem neve.
const SNOW_BEACH = [
  `M150 490L100 510L40 542L-10 572L-10 730${smooth([...LEFT_EDGE].reverse().map(([x, y]): Pt => [x - 4 - depth(y) * 4, y])).replace('M', 'L')}Z`,
  `M1040 482L1160 487L1236 495L1290 512L1290 520${smooth([...RIGHT_EDGE].reverse().map(([x, y]): Pt => [x, y - 3 - depth(y) * 2])).replace('M', 'L')}Z`,
].join('')

function Beaches({ s }: { s: Season }) {
  const def = useDef()
  const tones = [GRAVEL[s], shade(GRAVEL[s], 0.86), shade(GRAVEL[s], 1.08)]
  return (
    <g>
      <defs>
        {/* A praia escurece rente à garganta, à sombra da encosta, e clareia na beira, onde o céu bate. */}
        <linearGradient id={def.id('sg-river-beach-left')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1A1E1C" stopOpacity={0.34} />
          <stop offset="0.7" stopColor="#1A1E1C" stopOpacity={0.06} />
          <stop offset="1" stopColor="#1A1E1C" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('sg-river-beach-right')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A1E1C" stopOpacity={0.3} />
          <stop offset="1" stopColor="#1A1E1C" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={LEFT_BEACH} fill={SAND[s]} />
      <path d={RIGHT_BEACH} fill={SAND[s]} />
      <path d={GRIT[0]} fill={shade(GRAVEL[s], 0.7)} opacity={0.7} />
      {COBBLES.map((c, k) => (
        <g key={k}>
          <path d={c.shadow} fill="#2A2C28" opacity={0.3} />
          {c.tones.map((d, t) => <path key={t} d={d} fill={tones[t]} stroke={shade(GRAVEL[s], 0.62)} strokeWidth={0.25} />)}
          <path d={c.lit} fill={PALETTE.light[s]} opacity={0.4} />
          <path d={c.wet} fill={shade(PALETTE.rock[s], 0.62)} opacity={0.55} />
        </g>
      ))}
      <path d={GRIT[1]} fill={shade(GRAVEL[s], 1.15)} opacity={0.6} />
      <path d={LEFT_BEACH} fill={def.url('sg-river-beach-left')} />
      <path d={RIGHT_BEACH} fill={def.url('sg-river-beach-right')} />
      <path d={WET_EDGE} fill="#28302C" opacity={0.3} />
      <path d={STRAND} fill="none" stroke={shade(WOOD[s], 0.6)} strokeWidth={0.6} strokeLinecap="round" opacity={0.75} />
      <path d={LOG.shadow} fill="#1A1C18" opacity={0.35} />
      <path d={LOG.roots} fill="none" stroke={shade(WOOD[s], 0.75)} strokeWidth={0.8} strokeLinecap="round" />
      <path d={LOG.body} fill={WOOD[s]} />
      <path d={LOG.bark} fill="none" stroke={shade(WOOD[s], 0.6)} strokeWidth={0.45} strokeLinecap="round" />
      <path d={LOG.lit} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />
      <path d={LOG.stub} fill={shade(WOOD[s], 0.9)} />
      <path d={LOG.end} fill="#D8C8A8" />
      <path d={LOG.rings} fill="none" stroke="#A89070" strokeWidth={0.3} />
      <path d={BRANCHES} fill="none" stroke={shade(WOOD[s], 0.8)} strokeWidth={1} strokeLinecap="round" />
      <path d={TUFTS} fill="none" stroke={PALETTE.grass[s]} strokeWidth={0.6} strokeLinecap="round" />
      <path d={PLUMES} fill="none" stroke="#E8DCC4" strokeWidth={0.7} strokeLinecap="round" opacity={on(s, 2) * 0.9} />
      <g opacity={on(s, 3)}>
        <path d={SNOW_BEACH} fill={SNOW} />
        {COBBLES.map((c, k) => <path key={k} d={c.peek} fill={shade(GRAVEL[3], 0.62)} opacity={0.7} />)}
        <path d={SNOW_BEACH} fill="none" stroke={SNOW_SHADE} strokeWidth={0.8} />
        <path d={LOG.lit} fill="none" stroke={SNOW} strokeWidth={1.8} strokeLinecap="round" transform="translate(0 -1)" />
      </g>
      {LAPS.map((d, k) => (
        <path key={k} className="sg-river-lap" d={d} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.8 - k * 0.2} strokeLinecap="round" strokeDasharray={`${18 + k * 6} ${4 + k * 5}`} opacity={0.7 - k * 0.18} style={{ animationDelay: `${-k * 1.1}s` }} />
      ))}
    </g>
  )
}

/*
 * O que a correnteza leva, em cada estação: pétalas de yamazakura e de yamabuki na primavera, umas folhas verdes no
 * verão, folhas de bordo no outono e placas de neve encharcada no inverno. Cada turno cresce a partir do ponto de fuga
 * (a coisa desce o rio, se aproxima e cresce) e some perto da borda de baixo.
 */
const floatSpot = (i: number): Pt => {
  const y = 470 + noise(i) ** 1.3 * 210
  return [noise(i + 1) < 0.6 ? lane(y) + (noise(i + 2) - 0.5) * BOAT_HALF * depth(y) * 1.6 : 140 + noise(i + 2) * 1000, y]
}
const floating = (seed: number, n: number, draw: (p: Pt, d: number, i: number) => string) => Array.from({ length: 4 }, (_, g) => Array.from({ length: n }, (_, k) => {
  const i = seed + g * 400 + k * 3
  const p = floatSpot(i)
  return open(p[0], p[1], 3) ? draw(p, depth(p[1]), i) : ''
}).join(''))
const DRIFT = {
  petals: floating(45000, 46, (p, d) => dot(p, 0.5 + d * 0.7, 0.3 + d * 0.3)),
  yamabuki: floating(46000, 10, (p, d, i) => leaf(p, 0.6 + d * 0.6, noise(i) * 360, 0.6)),
  green: floating(47000, 6, (p, d, i) => leaf(p, 0.9 + d * 1.2, noise(i) * 360)),
  leaves: LEAF_COLORS.map((_, c) => floating(48000 + c * 1000, 14, (p, d, i) => leaf(p, 1 + d * 1.5, noise(i) * 360))),
  slush: floating(49000, 10, (p, d, i) => blob(p, 1.4 + d * 2.4 * noise(i + 7), 0.6 + d * 0.8, i, 0.5)),
}

function Drift({ s }: { s: Season }) {
  return (
    <g>
      {[0, 1, 2, 3].map((g) => (
        <g key={g} className="sg-river-drift" style={{ animationDelay: `${-g * 9}s` }}>
          <path d={DRIFT.petals[g]} fill="#F8DCE4" opacity={on(s, 0) * 0.95} />
          <path d={DRIFT.yamabuki[g]} fill="#F2C22A" opacity={on(s, 0)} />
          <path d={DRIFT.green[g]} fill="#6A9A3A" opacity={on(s, 1) * 0.9} />
          {DRIFT.leaves.map((d, c) => <path key={c} d={d[g]} fill={LEAF_COLORS[c]} opacity={on(s, 2)} />)}
          <path d={DRIFT.slush[g]} fill="#E6EEF2" opacity={on(s, 3) * 0.8} />
        </g>
      ))}
    </g>
  )
}

/*
 * O que fica parado nas beiras: as jangadas de pétalas (hanaikada) que a primavera junta rente às praias e atrás das
 * pedras, as folhas de bordo que o outono amontoa na beira e o gelo de beira (shōhyō) do inverno, fino e rachado, nas
 * águas mansas junto ao cascalho.
 */
const edgeBand = (p: Pt[], by: 0 | 1, width: (d: number) => number, n: number, seed: number) => Array.from({ length: n }, (_, k): Pt => {
  const t = (k + noise(seed + k)) / n
  const j = Math.min(p.length - 2, Math.floor(t * (p.length - 1)))
  const f = t * (p.length - 1) - j
  const [x, y] = [p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1] + (p[j + 1][1] - p[j][1]) * f]
  const w = width(depth(y)) * noise(seed + k + 1) ** 1.6
  return by ? [x + w, y + w * 0.1] : [x, y + w]
})
const RIM_SPOTS = [...edgeBand(LEFT_EDGE, 1, (d) => 4 + d * 8, 160, 50000), ...edgeBand(RIGHT_EDGE, 0, (d) => 2 + d * 4, 90, 50500)]
const RIM_PETALS = RIM_SPOTS.map((p) => dot(p, 0.5 + depth(p[1]) * 0.6, 0.3 + depth(p[1]) * 0.25)).join('')
const RIM_LEAVES = LEAF_COLORS.map((_, c) => RIM_SPOTS.filter((_, k) => k % 6 === c * 2).map((p, k) => leaf(p, 1 + depth(p[1]) * 1.4, k * 53)).join(''))
const RAFTS = [...ROCKS.filter((r) => r.white < 0.5).map(({ at: [x, wl], w, h }, k) => blob([x + w * 0.1, wl + 3 + h * 0.2], w * 0.5, 1 + h * 0.1, 50800 + k, 0.5)),
  blob([96, 552], 14, 2.4, 50900, 0.6), blob([66, 600], 16, 3, 50901, 0.6), blob([1150, 505], 22, 1.6, 50902, 0.5)].join('')
const ICE_EDGE = [
  `M${LEFT_EDGE.map(pt).join('L')}${[...LEFT_EDGE].reverse().map(([x, y], k) => `L${num(x + 4 + depth(y) * 9 * (0.5 + noise(k + 51000)))} ${num(y + 1)}`).join('')}Z`,
  `M${RIGHT_EDGE.map(pt).join('L')}${[...RIGHT_EDGE].reverse().map(([x, y], k) => `L${num(x)} ${num(y + 2 + depth(y) * 3 * (0.5 + noise(k + 51100)))}`).join('')}Z`,
].join('')
const ICE_CRACKS = edgeBand(LEFT_EDGE, 1, (d) => 4 + d * 6, 26, 51200).map(([x, y], k) => `M${num(x - 2)} ${num(y)}l${num(3 + noise(k + 51300) * 4)} ${num((noise(k + 51400) - 0.5) * 3)}`).join('')

function Rims({ s }: { s: Season }) {
  return (
    <g>
      <path d={RAFTS} fill="#F6D8E0" opacity={on(s, 0) * 0.7} />
      <path d={RIM_PETALS} fill="#FAE4EA" opacity={on(s, 0) * 0.95} />
      {RIM_LEAVES.map((d, c) => <path key={c} d={d} fill={LEAF_COLORS[c]} opacity={on(s, 2) * 0.95} />)}
      <g opacity={on(s, 3)}>
        <path d={ICE_EDGE} fill="#D6E6EE" opacity={0.6} />
        <path d={ICE_EDGE} fill="none" stroke="#F4FAFC" strokeWidth={0.6} />
        <path d={ICE_CRACKS} fill="none" stroke="#9AB4C4" strokeWidth={0.35} />
      </g>
    </g>
  )
}


/*
 * Linhas de espuma: o que a corredeira de cima solta não se desfaz logo; segue rio abaixo em fios pontilhados que marcam
 * o miolo da correnteza, serpenteando e esgarçando perto de quem olha.
 */
const FOAM_LINES = [-0.55, -0.18, 0.2, 0.5].map((o, j) => Array.from({ length: 80 }, (_, k) => {
  const t = k / 80
  const y = 472 + t ** 1.3 * 240
  const d = depth(y)
  const x = lane(y) + o * BOAT_HALF * d + Math.sin(t * 7 + j * 2) * 5 * d
  return noise(60000 + j * 100 + k) < 0.7 && open(x, y, 2) ? dot([x + (noise(60050 + j * 100 + k) - 0.5) * 2.4 * d, y], 0.3 + d * 0.5, 0.18 + d * 0.18) : ''
}).join('')).join('')

/*
 * Pedras logo abaixo da tona, fora do canal: manchas claras e esverdeadas sob a água, a corcova lisa que a água faz ao
 * passar por cima (o travesseiro, que devolve mais céu) e a ondinha quebrada logo rio abaixo.
 */
const SUNKEN = Array.from({ length: 40 }, (_, k): Pt => [120 + noise(k + 61000) * 1100, 500 + noise(k + 61001) * 180])
  .filter(([x, y]) => open(x, y, 6) && !inLane(x, y, 24) && !ROCKS.some(({ at: [rx, ry], w }) => Math.abs(rx - x) < w + 10 && Math.abs(ry - y) < 16))
  .slice(0, 22).map(([x, y], k) => ({ at: [x, y] as Pt, r: (3 + noise(k + 61002) * 6) * depth(y), seed: 61100 + k * 7 }))
const SUNKEN_ART = {
  body: SUNKEN.map(({ at, r, seed }) => blob(at, r, r * 0.3, seed, 0.4)).join(''),
  pillow: SUNKEN.map(({ at: [x, y], r }) => `M${num(x - r)} ${num(y - r * 0.12)}q${num(r)} ${num(-r * 0.22)} ${num(r * 2)} 0`).join(''),
  ripple: SUNKEN.map(({ at: [x, y], r }) => `M${num(x - r * 0.7)} ${num(y + r * 0.42)}q${num(r * 0.35)} ${num(-r * 0.12)} ${num(r * 0.7)} 0t${num(r * 0.7)} 0`).join(''),
  dark: SUNKEN.map(({ at: [x, y], r }) => `M${num(x - r * 0.6)} ${num(y + r * 0.62)}q${num(r * 0.6)} ${num(r * 0.12)} ${num(r * 1.2)} 0`).join(''),
}

function Sunken({ s }: { s: Season }) {
  return (
    <g strokeLinecap="round">
      <path d={SUNKEN_ART.body} fill={BED[s]} opacity={0.35} />
      <path d={SUNKEN_ART.pillow} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.8} opacity={0.45} />
      <path d={SUNKEN_ART.dark} fill="none" stroke={TROUGH[s]} strokeWidth={0.8} opacity={0.4} />
      <path d={SUNKEN_ART.ripple} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.5} opacity={0.6} />
    </g>
  )
}

/*
 * Logo à frente da laje grande a água que mergulhou por baixo dela volta à tona num borbulhão: anéis claros que nascem
 * do miolo e se abrem, e a espuma que ferve no meio.
 */
const BOIL: Pt = [BIG.at[0] - 6, BIG.at[1] + 12]
const BOIL_FOAM = Array.from({ length: 16 }, (_, k) => {
  const [dx, dy] = polar(9 * Math.sqrt(noise(k + 62000)), k * 67)
  return blob([BOIL[0] + dx * 1.6, BOIL[1] + dy * 0.4], 1 + noise(k + 62001) * 1.6, 0.5 + noise(k + 62002) * 0.5, 62010 + k, 0.5)
}).join('')

function Boil({ s }: { s: Season }) {
  return (
    <g transform={`translate(${BOIL[0]} ${BOIL[1]})`}>
      {[0, 1, 2].map((k) => (
        <ellipse key={k} className="sg-river-boil" rx={26} ry={4.6} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.7} style={{ animationDelay: `${-k * 1.4}s` }} />
      ))}
      <path className="sg-river-froth" d={BOIL_FOAM} transform={`translate(${-BOIL[0]} ${-BOIL[1]})`} fill={PALETTE.foam[s]} opacity={0.85} />
    </g>
  )
}

/*
 * O galho que a cheia prendeu atravessado na frente de uma pedra do meio do rio, com a água se amontoando contra ele e a
 * espuma presa nos raminhos.
 */
const PINNED = (() => {
  const { at: [x, wl], w } = ROCKS[8]
  return {
    wood: `M${num(x - w * 0.9)} ${num(wl - 0.6)}Q${num(x)} ${num(wl + 1.4)} ${num(x + w * 0.8)} ${num(wl - 2.4)}M${num(x - w * 0.5)} ${num(wl)}l-3 -3.4M${num(x + w * 0.3)} ${num(wl - 0.6)}l2.6 -3.6l1.4 0.4M${num(x + w * 0.6)} ${num(wl - 1.6)}l3 1`,
    foam: [-0.7, -0.3, 0.1, 0.5].map((t, k) => blob([x + w * t, wl + 0.8], 1.6 + noise(k + 62100) * 1.4, 0.6, 62110 + k, 0.5)).join(''),
    tip: [x + w * 0.8, wl - 2.4] as Pt,
  }
})()

/*
 * Inverno: a água, mais morna que o ar gelado da manhã, solta um vapor ralo (kearashi) que sobe em fiapos, abre e some.
 * Verão e primavera: na água limpa perto de quem olha, a luz entra em fachos que se abrem para o fundo.
 */
const STEAM = Array.from({ length: 18 }, (_, k): Pt => [noise(k + 63000) * W, 470 + noise(k + 63001) ** 0.9 * 220]).filter(([x, y]) => open(x, y, 4))
const RAY_FROM: Pt = [760, 586]
const RAYS = Array.from({ length: 12 }, (_, k) => {
  const x = 300 + k * 80 + (noise(k + 63100) - 0.5) * 30
  const w = 6 + noise(k + 63101) * 14
  return `M${pt(RAY_FROM)}L${num(x - w)} ${H}L${num(x + w)} ${H}Z`
}).join('')

function Air({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('sg-river-steam')}>
          <stop offset="0" stopColor="#F4F8FA" stopOpacity={0.7} />
          <stop offset="0.6" stopColor="#F4F8FA" stopOpacity={0.3} />
          <stop offset="1" stopColor="#F4F8FA" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('sg-river-ray')} x1="0" y1={RAY_FROM[1]} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0} />
          <stop offset="0.5" stopColor={PALETTE.light[s]} stopOpacity={0.05} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0.12} />
        </linearGradient>
      </defs>
      <path d={RAYS} fill={def.url('sg-river-ray')} opacity={on(s, 0, 1) * SUN[s]} />
      <g opacity={on(s, 3)}>
        {STEAM.map(([x, y], k) => (
          <ellipse key={k} className="sg-river-steam" cx={x} cy={y - 3 * depth(y)} rx={3 + depth(y) * 6} ry={2 + depth(y) * 4} fill={def.url('sg-river-steam')}
            style={{ animationDuration: `${num(7 + noise(k + 63002) * 6)}s`, animationDelay: `${num(-noise(k + 63003) * 12)}s` }} />
        ))}
      </g>
    </g>
  )
}

/*
 * Alfaiates (amenbō) do verão patinando no espelho manso dos remansos das margens, aos trancos, cada um com as covinhas
 * que as patas fazem na tona.
 */
const STRIDERS: Pt[] = [[1196, 524], [1214, 536], [106, 566], [180, 512], [1172, 512]]
const STRIDER = 'M-1.6 0h3.2M-0.6 0l-3 -1.2M-0.6 0l-3 1.2M0.4 0l3.2 -1.6M0.4 0l3.2 1.6M1.2 0l1.4 -0.6M1.2 0l1.4 0.6'
const DIMPLES = [[-3.6, -1.2], [-3.6, 1.2], [3.6, -1.6], [3.6, 1.6]].map(([x, y]) => dot([x, y], 0.6, 0.25)).join('')

function Striders({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 1, 0) * 0.85}>
      {STRIDERS.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) scale(${num(0.5 + depth(y) * 0.2)} ${num(0.2 + depth(y) * 0.1)}) rotate(${k * 70})`}>
          <g className="sg-river-skate" style={{ animationDelay: `${-k * 1.7}s` }}>
            <path d={DIMPLES} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
            <path d={STRIDER} fill="none" stroke="#1E2420" strokeWidth={0.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Martim-pescador (kawasemi), a "joia voadora" do rio: costas turquesa que faíscam, peito laranja, garganta branca e o
 * bico comprido de punhal. Fica na ponta do galho preso, balança a cabeça mirando a água, abana o rabinho e, de tempos
 * em tempos, mergulha de bico e volta ao galho com o anel se abrindo onde ele entrou.
 */
const KINGFISHER: Pt = [PINNED.tip[0] - 0.6, PINNED.tip[1] - 0.3]

function Kingfisher({ s }: { s: Season }) {
  return (
    <g transform={`translate(${KINGFISHER[0]} ${KINGFISHER[1]}) scale(0.62)`}>
      <ellipse className="sg-river-dive-ring" cx={-9} cy={8} rx={4} ry={1.1} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.6} />
      <g className="sg-river-dive">
        <path d="M-0.6 -0.2l-0.3 0.6M0.6 -0.2l0.2 0.6" stroke="#D0503A" strokeWidth={0.5} strokeLinecap="round" />
        <g className="sg-river-wag">
          <path d="M2.6 -2.6L5.8 -1.4L5.4 -0.6L2.4 -1.6Z" fill="#1E5E8A" />
        </g>
        <path d="M-2.6 -3C-2.8 -5.2 -1.4 -6.4 0.6 -6.2C2.4 -6 3.2 -4.6 3 -2.8C2.8 -1.2 1.4 -0.2 -0.2 -0.2C-1.6 -0.2 -2.4 -1.4 -2.6 -3Z" fill="#E07A34" />
        <path d="M-1.6 -6C0 -6.6 2.2 -6.4 3 -4.6C3.4 -3.6 3.2 -2.6 2.8 -2C1.6 -3.2 0 -4.4 -1.6 -6Z" fill="#1A7A9A" />
        <path d="M0.4 -5.6C1.4 -5.4 2.2 -4.6 2.6 -3.6" fill="none" stroke="#7AE0E8" strokeWidth={0.5} strokeLinecap="round" />
        <path d="M0.6 -4.4l0.8 0.8M1.4 -4.8l0.8 0.8" stroke="#3AB4CC" strokeWidth={0.35} strokeLinecap="round" />
        <g className="sg-river-aim">
          <circle cx={-1.2} cy={-7} r={1.9} fill="#1A6A8C" />
          <path d="M-2.6 -7.6C-1.6 -8.6 0 -8.8 0.6 -7.6" fill="none" stroke="#5AC8DC" strokeWidth={0.4} strokeDasharray="0.4 0.4" />
          <path d="M-0.2 -6.8C0.4 -6.6 0.6 -6 0.2 -5.6L-0.8 -6Z" fill="#E07A34" />
          <path d="M-1 -5.8C-0.4 -5.4 0.2 -5.4 0.4 -5.2" fill="none" stroke="#F4F0E4" strokeWidth={0.7} strokeLinecap="round" />
          <circle cx={-1.8} cy={-7.2} r={0.4} fill="#0A0A0A" />
          <path d="M-3 -7.2L-7.6 -6.4L-3 -6.4Z" fill="#1A1A1A" />
        </g>
      </g>
    </g>
  )
}

/*
 * Garça-real (aosagi), a garça cinzenta que pesca o ano todo no Hozu: parada na pedra da margem da estação, de olho na
 * água; de tempos em tempos vira a cabeça ou dá o bote. E a garça-branca pequena (kosagi), de bico preto e dedos
 * amarelos, com as duas plumas da nuca na primavera e no verão, pescando a pé no raso da praia da esquerda: ela remexe o
 * fundo e bica a água muito mais vezes. As duas com o mesmo corpo de Ardea, de frente para a esquerda; a cabeça e o
 * pescoço giram em torno da base do pescoço.
 */
type Wader = { body: string; wing: string; neck: string; crest: string; bill: string; legs: string; feet: string; streak: number }
const AOSAGI: Wader = { body: '#8C949C', wing: '#6C747E', neck: '#E8EAE8', crest: '#1C1E22', bill: '#D8A838', legs: '#9A8656', feet: '#9A8656', streak: 1 }
const KOSAGI: Wader = { body: '#F6F6F2', wing: '#E4E6E2', neck: '#F8F8F4', crest: '#EEEEEA', bill: '#1E1E1C', legs: '#1E1E1C', feet: '#E8C830', streak: 0 }

function Heron({ b, at: [x, y], k, plumes, act, wading = false }: { b: Wader; at: Pt; k: number; plumes: number; act: string; wading?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {wading ? (
        <g fill="none" stroke="#F4F8F8" strokeWidth={0.5}>
          <ellipse className="sg-river-ring" cy={0.3} rx={5} ry={1.2} />
          <ellipse className="sg-river-ring" cy={0.3} rx={5} ry={1.2} style={{ animationDelay: '-1.6s' }} />
          <path d="M-1 0.6l-0.2 2.4M2 0.6l-0.1 2.2" stroke={b.legs} strokeWidth={0.6} opacity={0.3} />
        </g>
      ) : <ellipse cx={0.6} cy={0.4} rx={6} ry={1.1} fill="#1A1E1C" opacity={0.35} />}
      <path d={wading ? 'M-1 0L-0.7 -6.4L-0.3 -12.4M2 0L1.8 -6.2L1.4 -12.2' : 'M-1 0L-0.7 -6.4L-0.3 -12.4M2 0L1.8 -6.2L1.4 -12.2M-1 0h-3.2M-1 0l-2 1M2 0h3M2 0l-1.6 0.9'} fill="none" stroke={b.legs} strokeWidth={0.9} strokeLinecap="round" />
      {!wading && <path d="M-4.2 0h-0.8M5 0h0.6" stroke={b.feet} strokeWidth={0.9} strokeLinecap="round" />}
      <path d="M-1.6 -12.6C-1 -14 1.6 -14 2.4 -12.4Z" fill={b.body} />
      <path d="M-4.8 -19.4C-4.4 -23.8 0.6 -25.4 5.8 -23.4C10.2 -21.6 12.8 -16.8 13.8 -12.6C10.8 -11.4 6.2 -11 2 -11.8C-1.6 -12.6 -4.9 -15.2 -4.8 -19.4Z" fill={b.body} />
      <path d="M-1.2 -22.6C4.4 -24 10 -20.4 13.4 -13.2C9 -13.8 4.4 -15.6 0.4 -18.4Z" fill={b.wing} />
      <path d="M2 -20.4c3 0.4 6 2.4 8.4 5.6M3.4 -18.2c2.6 0.6 5 2 7 4.2M1.4 -21.6c2 -0.2 4 0.4 6 1.6" fill="none" stroke={shade(b.wing, 0.8)} strokeWidth={0.4} />
      <path d="M8.6 -16L14 -12.4L8 -13.6ZM12.6 -13.4l2.2 1.4l-2.6 -0.2Z" fill={b.streak ? '#2A2E34' : b.wing} />
      {/* O dorso pega o sol que vem de trás e da direita de quem olha. */}
      <path d="M0 -23.4C4 -24 8.6 -22 11.4 -17.6" fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.35} />
      <path d="M-4.4 -17.4q-0.8 3.2 0.2 6.4M-3.4 -16.8q-0.4 3 0.6 5.6M-2.4 -16.2q0 2.4 1 4.6" fill="none" stroke={b.neck} strokeWidth={0.5} />
      <path d="M-3.8 -21q1.6 -1.2 3.4 -0.8" fill="none" stroke={b.crest} strokeWidth={1} opacity={b.streak} />
      <g transform="translate(-3.6 -20)">
        <g className={act}>
          <path d="M-1.4 1.2C-3.8 -1 -3.4 -4.6 -1.6 -7C-0.2 -9 -0.8 -10.8 -1.6 -12L1 -13C2.4 -10.8 2.6 -8.2 1.4 -5.8C0.4 -3.8 0.8 -1.6 2.4 0.6Z" fill={b.neck} />
          <path d="M-2.8 -2.4l0.4 1.4M-2.6 -4.8l0.3 1.2M-1.8 -7l0.3 1M-1.2 -9.2l0.2 0.9" fill="none" stroke="#2A2C30" strokeWidth={0.5} opacity={b.streak} />
          <ellipse cx={-0.4} cy={-13.4} rx={2.5} ry={1.9} fill={b.neck} />
          <path d="M-2.4 -14.4C0 -15.4 2.6 -14.8 4.6 -13.6" fill="none" stroke={b.crest} strokeWidth={0.8} opacity={b.streak} />
          <path d="M1.6 -14.2C4.6 -15 8 -13.6 9.8 -11.8M1.6 -13.8C4.2 -14 6.8 -12.8 8.2 -11.2" fill="none" stroke={b.crest} strokeWidth={0.45} opacity={plumes} />
          <path d="M-2.6 -13.9L-10 -13L-2.6 -12.3Z" fill={b.bill} />
          <path d="M-2.6 -13.1L-9 -13" stroke={shade(b.bill, 0.7)} strokeWidth={0.2} />
          <circle cx={-1.5} cy={-13.6} r={0.5} fill="#E8D040" />
          <circle cx={-1.5} cy={-13.6} r={0.22} fill="#101010" />
        </g>
      </g>
    </g>
  )
}

/*
 * Biguá (kawau) na laje grande, de asas abertas ao sol para secar depois de mergulhar, como ficam por longos minutos:
 * preto de reflexo bronzeado, as penas das costas escamadas, a face branca, a pele amarela no bico de gancho, os olhos
 * verdes; no inverno e no começo da primavera, a mancha branca da coxa e a cabeça grisalha da época de cria. De vez em
 * quando sacode as asas.
 */
const CORMORANT_WING = 'M-1.6 -12C-4.6 -15.6 -9.6 -19 -15 -18.4C-14 -16 -13.4 -12.4 -14.6 -8.6C-11 -9.6 -6 -9.8 -1.8 -8.6Z'
const CORMORANT_QUILLS = 'M-14.6 -17.4l-2.4 0.6M-14.2 -15.2l-2.6 0.2M-14 -12.8l-2.4 -0.2M-14.4 -10.4l-2 -0.4'
const CORMORANT_SCALES = 'M-12.4 -16q1.2 1 2.4 0.6M-9.6 -15.8q1.2 1 2.4 0.6M-6.8 -14.6q1.2 1 2.4 0.6M-11.6 -12.8q1.2 1 2.4 0.6M-8.6 -12.4q1.2 1 2.4 0.6M-5.6 -11.6q1.2 1 2.4 0.6'

function Cormorant({ at: [x, y], s }: { at: Pt; s: Season }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.85)`}>
      <ellipse cy={0.4} rx={7} ry={1} fill="#1A1E1C" opacity={0.4} />
      <g className="sg-river-dry">
        {[1, -1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d={CORMORANT_WING} fill="#1E2220" />
            <path d={CORMORANT_QUILLS} stroke="#1E2220" strokeWidth={0.9} strokeLinecap="round" />
            <path d={CORMORANT_SCALES} fill="none" stroke="#6E6648" strokeWidth={0.4} />
          </g>
        ))}
        <path d="M14.6 -17.6C10 -17.8 5 -14.6 1.8 -11.6" fill="none" stroke={PALETTE.light[s]} strokeWidth={0.4} opacity={0.6} />
      </g>
      <path d="M-1 0l-0.6 3.4l1.8 0.2l0.6 -3.6Z" fill="#161816" />
      <path d="M-2.6 0C-3.2 -3.6 -2.8 -9 -0.2 -10.6C2.4 -9 2.8 -3.6 2.2 0Z" fill="#202422" />
      <ellipse cx={1.4} cy={-3} rx={1} ry={0.8} fill="#F2F0EA" opacity={on(s, 3, 0)} />
      <path d="M-1.2 -10C-1.6 -12.6 -0.8 -15 0.8 -15.6C2 -16 2.8 -15.2 2.4 -14.2C1.8 -13 1.2 -12 1.4 -10Z" fill="#202422" />
      <ellipse cx={1.6} cy={-15.6} rx={1.7} ry={1.3} fill="#202422" />
      <path d="M0.4 -16.6l0.6 0.4M0 -15.8l0.6 0.3M0.8 -17l0.4 0.5" stroke="#E8E6DE" strokeWidth={0.3} opacity={on(s, 3, 0)} />
      <path d="M2.8 -16L6.4 -15.4L6.6 -14.8L6.2 -14.9L2.8 -15.2Z" fill="#3A3830" />
      <path d="M2.2 -15.2c0.8 0.6 1.6 0.7 2.4 0.5" fill="none" stroke="#E8B830" strokeWidth={0.6} />
      <path d="M1 -14.6c0.6 0.8 1.4 1.2 2.4 1" fill="none" stroke="#EEEEE6" strokeWidth={0.6} />
      <circle cx={2} cy={-16} r={0.35} fill="#3AA070" />
      <path d="M-1.4 0l-1.6 0.8M1.4 0l1.6 0.8" stroke="#161816" strokeWidth={0.6} strokeLinecap="round" />
    </g>
  )
}

/*
 * Melro-d'água (kawagarasu): bolota marrom-chocolate de rabo curto e arrebitado que vive nas corredeiras. Na pedra do
 * meio da soleira, ele se agacha e sobe sem parar (a mesura que dá nome a ele em várias línguas), pisca a pálpebra
 * branca e, de tempos em tempos, salta na água branca e anda debaixo dela, voltando à pedra.
 */
function Dipper({ at: [x, y], s }: { at: Pt; s: Season }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.9)`}>
      <ellipse className="sg-river-plunge-ring" cx={-12} cy={6.4} rx={5} ry={1.4} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.6} />
      <g className="sg-river-plunge">
        <g className="sg-river-curtsy">
          <path d="M-0.6 -0.6l-0.4 0.8M1.4 -0.6l0.2 0.8" stroke="#C8B8A0" strokeWidth={0.5} strokeLinecap="round" />
          <path d="M-4 -3.2C-4 -5.6 -1.6 -7 1.4 -6.8C3.8 -6.6 5.4 -5 5.6 -3.4L7.6 -5.6L7.2 -3C6 -1.2 3.6 -0.4 0.6 -0.6C-2 -0.8 -4 -1.6 -4 -3.2Z" fill="#3E2E26" />
          <path d="M0 -6.6C2.4 -6.8 4.4 -5.8 5.4 -4.2" fill="none" stroke={PALETTE.light[s]} strokeWidth={0.4} opacity={0.5} />
          <circle cx={-3.4} cy={-5.6} r={2.2} fill="#4A3A30" />
          <path d="M-5.4 -6L-7.2 -5.6L-5.4 -5.2Z" fill="#2A221C" />
          <circle cx={-4.2} cy={-6.1} r={0.4} fill="#0E0A08" />
          <circle className="sg-river-blink" cx={-4.2} cy={-6.1} r={0.5} fill="#F4F2EE" />
        </g>
      </g>
    </g>
  )
}

/*
 * Patos-mandarim (oshidori) no inverno, sempre em casal, no remanso manso atrás da laje grande e no raso da praia da
 * esquerda: o macho com as velas laranja nas costas, a faixa branca larga atrás do olho, as suíças laranja e o bico
 * vermelho; a fêmea cinza-parda de óculos brancos. Derivam devagar, deixando o V da esteira.
 */
const MANDARINS: [number, number, number, number][] = [[848, 598, 1, 1.15], [232, 614, -1, 1.25]]

function Mandarins({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 3)}>
      {MANDARINS.map(([x, y, dir, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${dir * k} ${k})`}>
          <g className="sg-river-float" style={{ '--dx': `${-8 - i * 4}px`, animationDuration: `${24 + i * 7}s`, animationDelay: `${-i * 8}s` } as CSSProperties}>
            <path d="M6 0.4L22 -1.4M6 0.8L22 3.2M17 0.4L30 -0.4M17 1L30 2.6" fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.45} opacity={0.6} />
            <g>
              <ellipse cy={1.1} rx={6.6} ry={1.2} fill="#0E1A14" opacity={0.3} />
              <path d="M-6 0C-6.8 -2 -6 -4 -3 -4.6L3 -4.6C5.6 -4.6 7 -2.6 6.6 0Z" fill="#C8985A" />
              <path d="M-2 -2.6C0 -3 3 -3 5.6 -2.2M-1 -1.4C1 -1.8 3 -1.6 5 -1" fill="none" stroke="#8A6034" strokeWidth={0.3} />
              <path d="M-6 0C-6.8 -2 -6.4 -4 -4.4 -4.6C-3.6 -3 -3.6 -1.4 -4 0Z" fill="#6A3A4C" />
              <path d="M-3.4 -4l0.4 3.4M-2.6 -4.2l0.4 3.4" stroke="#F4F2EC" strokeWidth={0.4} />
              <path d="M-3 -4.1l0.4 3.4" stroke="#1A1614" strokeWidth={0.3} />
              <path d="M-3.6 -4.6C-1 -5.4 3 -5.4 6.4 -3.4L5 -2.4C2 -3.6 -1 -3.8 -3.6 -4.6Z" fill="#4A4434" />
              <path d="M0.6 -4.6C0.4 -7 1.8 -8.6 3.2 -8.4C3 -7 3.2 -5.8 4 -4.4Z" fill="#E07A2A" />
              <path d="M1.4 -5C1.4 -6.4 2.2 -7.6 3 -7.8" fill="none" stroke="#F4B060" strokeWidth={0.3} />
              <path d="M-5 -4.6C-6.6 -5 -7.6 -6.8 -7 -8.6C-6.4 -10.2 -4.2 -10.8 -2.6 -9.8C-1 -9 -0.4 -7.4 -1 -6C-0.8 -4.8 -2 -4.4 -5 -4.6Z" fill="#6A5A3C" />
              <path d="M-2.6 -9.8C-0.6 -9.6 0.6 -8.4 1 -7C-0.4 -7.4 -1.4 -7.6 -1.6 -7.2Z" fill="#3E5A4A" />
              <path d="M-6.2 -8.4C-4.6 -8.8 -2.6 -8.4 -0.8 -7.2C-2.4 -7.6 -4.4 -7.8 -6 -7.8Z" fill="#F4F2EC" />
              <path d="M-6.8 -7.4C-6 -6 -4.6 -5 -3 -4.8C-4.6 -5.6 -5.6 -6.4 -6 -7.4Z" fill="#E89040" />
              <path d="M-7.2 -7.6L-9.4 -7L-7 -6.6Z" fill="#D23A2A" />
              <circle cx={-6} cy={-8.1} r={0.4} fill="#1A1410" />
            </g>
            <g transform="translate(11 1.4) scale(0.92)">
              <ellipse cy={1.1} rx={6.4} ry={1.2} fill="#0E1A14" opacity={0.3} />
              <path d="M-6 0C-7 -2.4 -6 -4.4 -3 -4.8C0 -5.2 4 -4.8 6 -3C6.8 -2 6.8 -1 6.4 0Z" fill="#7A7266" />
              <path d="M-4 -2.4h0.6M-2 -3h0.6M0 -2.2h0.6M2 -3h0.6M1 -1.2h0.6M-1.4 -1h0.6" stroke="#D2C8B4" strokeWidth={0.5} strokeLinecap="round" />
              <path d="M-4.8 -4.4C-6.4 -5 -7.2 -6.6 -6.8 -8.2C-6.2 -9.8 -4.2 -10.2 -2.8 -9.4C-1.4 -8.6 -1 -7 -1.6 -5.6C-2 -4.6 -3.2 -4.2 -4.8 -4.4Z" fill="#8A8478" />
              <circle cx={-5.6} cy={-7.8} r={0.9} fill="none" stroke="#F4F2EC" strokeWidth={0.4} />
              <path d="M-4.8 -7.6C-3.8 -7.4 -2.6 -7.2 -1.8 -6.6" fill="none" stroke="#F4F2EC" strokeWidth={0.4} />
              <path d="M-6.9 -7.4L-9 -6.9L-6.8 -6.4Z" fill="#6A6058" />
              <circle cx={-5.6} cy={-7.8} r={0.35} fill="#1A1410" />
            </g>
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Ayu, o "peixe doce" do Hozu, que sobe o rio no começo do verão: de vez em quando um salta da água num arco curto,
 * prateado, de dorso oliva e a mancha amarela atrás da guelra, e cai de novo; um círculo abre onde ele sai e outro
 * onde ele entra.
 */
const AYU: [number, number, number, number][] = [[540, 566, 14, 9], [702, 642, -18, 13], [430, 606, 16, 11], [610, 520, -12, 8], [800, 660, 20, 14]]

function Ayu({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 1)}>
      {AYU.map(([x, y, dx, dur], k) => {
        const sc = 0.4 + depth(y) * 0.22
        const style = { '--dx': `${dx}px`, '--h': `${num(-8 - depth(y) * 4)}px`, animationDuration: `${dur}s`, animationDelay: `${num(-noise(k + 53000) * dur)}s` } as CSSProperties
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <ellipse className="sg-river-splash" rx={5 * sc * 2} ry={1.4 * sc * 2} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.6} style={style} />
            <ellipse className="sg-river-splash b" cx={dx} rx={5 * sc * 2} ry={1.4 * sc * 2} fill="none" stroke={PALETTE.foam[s]} strokeWidth={0.6} style={style} />
            <g className="sg-river-ayu" style={style}>
              <g transform={`scale(${num(sc * (dx < 0 ? -1 : 1))} ${num(sc)})`}>
                <path d="M7 0C5 -1.8 0 -2.3 -3.4 -1.3L-7 -2.8L-6.2 0L-7 2.8L-3.4 1.3C0 2.3 5 1.8 7 0Z" fill="#C4CEC8" />
                <path d="M6.4 -0.6C4 -1.9 0 -2.1 -3.2 -1.2" fill="none" stroke="#6E7A4A" strokeWidth={0.8} />
                <path d="M-0.6 -1.8l1.2 -1.4l1.2 1.2" fill="#6E7A4A" />
                <circle cx={2.8} cy={-0.3} r={0.6} fill="#E8C840" />
                <circle cx={5.2} cy={-0.4} r={0.35} fill="#101010" />
                <path d="M6 0.8C3 1.4 0 1.4 -2.6 0.9" fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.8} />
              </g>
            </g>
          </g>
        )
      })}
    </g>
  )
}

/*
 * Alvéola-japonesa (seguro-sekirei), preta e branca, na praia sob a estação: corre pelo cascalho atrás de insetos e
 * abana o rabo comprido sem parar.
 */
function Wagtail({ at: [x, y] }: { at: Pt }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.75)`}>
      <path d="M-0.4 0l-0.3 -2M1 0l0.2 -2" stroke="#2A2A28" strokeWidth={0.4} />
      <g transform="translate(3 -3.4)">
        <path className="sg-river-wag" d="M0 0L6 1.4L6 2.2L0 0.8Z" fill="#1A1A1A" />
      </g>
      <path d="M-3 -3.4C-2.6 -5 -0.6 -5.6 1.4 -5.2C3 -4.8 3.6 -3.8 3.4 -3C2.4 -2 0 -1.8 -1.6 -2.2C-2.6 -2.4 -3 -2.8 -3 -3.4Z" fill="#1E1E1E" />
      <path d="M-2.6 -2.8C-1 -2 1.6 -2 3 -2.8C2 -1.8 0 -1.6 -1.6 -1.9Z" fill="#F4F4F0" />
      <path d="M0 -4.6l2.6 0.8" stroke="#F4F4F0" strokeWidth={0.5} />
      <circle cx={-3.2} cy={-5} r={1.5} fill="#1E1E1E" />
      <path d="M-4.6 -5.4C-3.8 -6 -2.6 -6 -2 -5.4" fill="none" stroke="#F4F4F0" strokeWidth={0.5} />
      <path d="M-4.6 -5L-6 -4.8L-4.6 -4.6Z" fill="#1A1A1A" />
    </g>
  )
}

/*
 * Brilhos do sol na água: riscos curtos que acendem em quatro turnos, mais densos à direita (de onde vem a luz) e
 * sobre as corredeiras, e as cintilas em cruz que abrem e fecham onde a crista de uma onda devolve o sol em cheio.
 */
const GLITTER = Array.from({ length: 4 }, (_, g) => Array.from({ length: 26 }, (_, k) => {
  const i = 54000 + g * 300 + k * 3
  const y = 464 + noise(i) ** 1.1 * 250
  const x = 1260 - noise(i + 1) ** 1.6 * 1000
  return open(x, y, 2) ? `M${num(x)} ${num(y)}h${num(1.2 + depth(y) * 3 * noise(i + 2))}` : ''
}).join(''))
const SPARKS = Array.from({ length: 22 }, (_, k): [number, number, number] => {
  const y = 470 + noise(k + 55000) ** 1.2 * 230
  return [260 + noise(k + 55001) ** 0.8 * 960, y, 0.35 + depth(y) * 0.22]
}).filter(([x, y]) => open(x, y, 4))
const spark = (r: number) => `M${num(-r * 6)} 0Q0 ${num(-r * 0.5)} ${num(r * 6)} 0Q0 ${num(r * 0.5)} ${num(-r * 6)} 0ZM0 ${num(-r * 3)}Q${num(r * 0.4)} 0 0 ${num(r * 3)}Q${num(-r * 0.4)} 0 0 ${num(-r * 3)}Z`

function Glints({ s }: { s: Season }) {
  return (
    <g opacity={GLINT[s]}>
      {GLITTER.map((d, k) => <path key={k} className="sg-river-glint" d={d} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.9} strokeLinecap="round" style={{ animationDelay: `${-k * 0.9}s` }} />)}
      {SPARKS.map(([x, y, r], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)})`} opacity={SUN[s]}>
          <path className="sg-river-spark" d={spark(r)} fill="#FFFDF2" style={{ animationDelay: `${num(-noise(k + 55100) * 6)}s`, '--spark': `${num(4 + noise(k + 55101) * 4)}s` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}

// Inverno: os flocos que caem no rio somem ao tocar a água, em quatro turnos.
const MELT = Array.from({ length: 4 }, (_, g) => Array.from({ length: 36 }, (_, k) => {
  const i = 56000 + g * 200 + k * 3
  const y = 468 + noise(i) ** 0.8 * 250
  const x = noise(i + 1) * W
  return open(x, y, 2) ? dot([x, y], 0.4 + depth(y) * 0.5, 0.25 + depth(y) * 0.25) : ''
}).join(''))

function Melt({ s }: { s: Season }) {
  return (
    <g fill={SNOW} opacity={on(s, 3)}>
      {MELT.map((d, k) => <path key={k} className="sg-river-melt" d={d} style={{ animationDelay: `${-k * 1.1}s` }} />)}
    </g>
  )
}

/*
 * A laje grande ganha o que as pedras miúdas não têm: o capim e o musgo nas fendas do alto, que a cheia não arranca, e
 * a linha clara das cheias passadas na face.
 */
const BIG_P = outline(BIG)
const BIG_TUFTS = [3, 4, 6, 7].map((j, k) => {
  const [x, y] = BIG_P[j]
  const [tx, ty] = [x + (BIG.at[0] - x) * 0.08, y + 1.2]
  return [-0.8, -0.3, 0.2, 0.7].map((a) => `M${num(tx)} ${num(ty)}l${num(a * 2.6)} ${num(-2.4 - noise(k * 4 + a * 10 + 57000) * 1.6)}`).join('')
}).join('')
const BIG_FLOODLINE = smooth(BIG_P.slice(1, 10).map(([x, y]): Pt => [x, y + (BIG.at[1] - y) * 0.42]))
const TRAILS = merge(ROCK_ART)
const ORDER = ROCKS.map((r, k) => ({ wl: r.at[1], k })).sort((a, b) => a.wl - b.wl).map(({ k }) => k)

export function River({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('sg-river-rock-volume')} cx="0.66" cy="0.2" r="0.95">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.3} />
          <stop offset="0.45" stopColor={PALETTE.light[s]} stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.32} />
        </radialGradient>
        <filter id={def.id('sg-river-foam-soft')} x="-0.2" y="-0.6" width="1.4" height="2.2">
          <feGaussianBlur stdDeviation="2.2 1.2" />
        </filter>
      </defs>
      <g clipPath={def.url('sg-water')}>
        <Ripples s={s} />
        <Breakers s={s} />
        <Air s={s} />
        <Current s={s} />
        <path d={FOAM_LINES} fill={PALETTE.foam[s]} opacity={0.55} />
        <Sunken s={s} />
        <Rapids s={s} />
        <Drift s={s} />
      </g>
      <Beaches s={s} />
      <Rims s={s} />
      <Abutments s={s} />
      <path d={TRAILS.seam} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} strokeLinecap="round" opacity={0.22} />
      <path d={TRAILS.trail} fill={PALETTE.foam[s]} opacity={0.7} />
      <Boulder art={PEBBLES} s={s} wash={0} />
      {ORDER.map((k) => <Boulder key={k} art={ROCK_ART[k]} s={s} />)}
      <path d={BIG_FLOODLINE} fill="none" stroke={PALETTE.rockLight[s]} strokeWidth={0.8} opacity={0.5} />
      <path d={BIG_TUFTS} fill="none" stroke={PALETTE.grass[s]} strokeWidth={0.5} strokeLinecap="round" opacity={1 - on(s, 3) * 0.6} />
      <Boil s={s} />
      <path d={PINNED.wood} fill="none" stroke={shade(WOOD[s], 0.7)} strokeWidth={1.1} strokeLinecap="round" />
      <path className="sg-river-froth" d={PINNED.foam} fill={PALETTE.foam[s]} />
    </g>
  )
}

/*
 * Os redemoinhos e os insetos d'água têm traços non-scaling-stroke, e no Firefox um só deles tira do compositor todas as
 * animações de movimento do mesmo svg; por isso vão num svg só deles, entre o rio e os bichos que ficam por cima.
 */
export function RiverSwirls({ s }: { s: Season }) {
  return (
    <>
      <Eddies s={s} />
      <Striders s={s} />
    </>
  )
}

export function RiverLife({ s }: { s: Season }) {
  return (
    <g>
      <Kingfisher s={s} />
      <Mandarins s={s} />
      <Ayu s={s} />
      <Cormorant at={BIG_P[6]} s={s} />
      <Dipper at={topOf(DIPPER_ROCK)} s={s} />
      <Heron b={AOSAGI} at={topOf(HERON_ROCK)} k={0.72} plumes={1} act="sg-river-strike" />
      <Heron b={KOSAGI} at={[318, 588]} k={0.55} plumes={on(s, 0, 1)} act="sg-river-peck" wading />
      <Wagtail at={[1214, 503]} />
      <Glints s={s} />
      <Melt s={s} />
    </g>
  )
}
