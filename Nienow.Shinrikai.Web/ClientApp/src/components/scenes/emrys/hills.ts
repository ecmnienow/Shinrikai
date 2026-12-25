import { noise } from '../../battle/art'
import { sheet } from '../../monsters/parts/sheet'
import { clamp, smooth } from '../../monsters/parts/space'

/*
 * Eryri à noite, atrás do dragão: um relevo de verdade, varrido de perto para longe, coluna a coluna. A luz, a sombra e quem tampa
 * quem saem dele, e por isso os três planos são da mesma serra. Tudo se repete em x a cada SPAN unidades.
 */
export const HILLS: [x: number, y: number, width: number, height: number] = [0, 400, 2600, 400]
const [, TOP, SPAN, TALL] = HILLS

type Crest = [x: number, far: number, y: number]
/**
 * Cristas: por onde passam (x, distância de quem olha e altura na tela), até onde desce a encosta, quanto o alto é arredondado, quão
 * fundas são as ravinas e de quanto em quanto sai um esporão para o lado de cá.
 */
interface Range { reach: number; round: number; cut: number; spurs?: number; line: Crest[] }
const RANGES: Range[] = [
  // A ferradura de Yr Wyddfa: os braços do Lliwedd e de Crib Goch vêm para cá, a pirâmide e Garnedd Ugain ficam no fundo.
  { reach: 170, round: 3, cut: 0.8, spurs: 86, line: [[500, 566, 566], [556, 600, 566], [590, 612, 536], [622, 618, 480], [650, 618, 492], [688, 616, 509], [730, 606, 490], [776, 590, 508], [822, 566, 531]] },
  { reach: 150, round: 3, cut: 1, spurs: 66, line: [[150, 420, 654], [222, 446, 616], [300, 470, 590], [362, 486, 560], [398, 494, 545], [428, 500, 524], [451, 506, 534], [476, 512, 519], [506, 530, 548], [530, 552, 572]] },
  { reach: 140, round: 2, cut: 1, spurs: 58, line: [[806, 578, 527], [836, 546, 531], [848, 536, 524], [857, 530, 531], [868, 524, 519], [879, 518, 525], [901, 506, 508], [934, 484, 546], [976, 458, 594], [1044, 430, 636]] },
  // As Glyderau, planalto de ombros largos, e os três dentes de Tryfan.
  { reach: 170, round: 22, cut: 0.8, spurs: 84, line: [[1130, 610, 636], [1200, 612, 580], [1270, 610, 548], [1340, 608, 537], [1400, 606, 541], [1452, 604, 531], [1520, 596, 556], [1590, 582, 582]] },
  { reach: 120, round: 4, cut: 1, spurs: 50, line: [[1590, 582, 582], [1646, 566, 566], [1672, 562, 548], [1688, 562, 551], [1706, 560, 542], [1722, 560, 550], [1740, 558, 549], [1790, 550, 604], [1850, 540, 640]] },
  // Moel Siabod, lombo de baleia, e Moel Hebog fechando a volta.
  { reach: 190, round: 30, cut: 0.6, spurs: 96, line: [[1840, 520, 630], [1930, 526, 584], [2020, 528, 559], [2090, 528, 563], [2190, 520, 598], [2300, 510, 632]] },
  { reach: 170, round: 14, cut: 0.9, spurs: 74, line: [[2320, 560, 622], [2400, 576, 588], [2470, 580, 570], [2530, 578, 560], [2572, 572, 580], [2660, 560, 602], [2740, 548, 630], [2790, 540, 642]] },
  // Encostas do meio, que fecham o vale do lago pelos dois lados.
  { reach: 150, round: 18, cut: 0.5, spurs: 90, line: [[830, 330, 668], [900, 318, 640], [968, 300, 622], [1040, 292, 616], [1120, 290, 632], [1220, 286, 646], [1330, 290, 640], [1430, 300, 652], [1540, 310, 668]] },
  { reach: 150, round: 18, cut: 0.5, spurs: 90, line: [[1660, 330, 670], [1760, 312, 648], [1850, 300, 640], [1940, 306, 656], [2060, 310, 664], [2170, 296, 640], [2260, 286, 622], [2350, 284, 628], [2450, 288, 616], [2540, 292, 624], [2640, 300, 646], [2730, 316, 668], [2800, 330, 682]] },
  // A charneca de perto, baixa e corcoveada.
  { reach: 105, round: 14, cut: 0.5, spurs: 60, line: [[-70, 120, 706], [10, 112, 690], [70, 108, 684], [130, 100, 700], [205, 92, 722]] },
  { reach: 105, round: 14, cut: 0.5, spurs: 64, line: [[720, 84, 726], [800, 98, 706], [874, 110, 690], [930, 108, 696], [1010, 96, 716], [1080, 88, 728]] },
  { reach: 110, round: 16, cut: 0.5, spurs: 70, line: [[1300, 84, 727], [1400, 96, 712], [1480, 112, 694], [1572, 122, 679], [1640, 118, 688], [1720, 104, 710], [1800, 92, 726]] },
  { reach: 105, round: 14, cut: 0.5, spurs: 62, line: [[2200, 92, 722], [2290, 108, 700], [2350, 116, 688], [2420, 112, 698], [2500, 116, 712]] },
]
/** Llyn Dinas: ao pé da ferradura, comprido e raso no vale. Meio, meia largura, margem de lá e quanto desce até a de cá. */
const LAKE = { x: 512, half: 300, y: 681, deep: 9 }
/** Do escuro ao claro: a rocha sem ar na frente. */
const ROCK = [[20, 15, 19], [33, 26, 31], [50, 41, 45], [72, 60, 62], [104, 87, 85]]
/** Cor do ar conforme a altura na tela: em cima a tempestade, embaixo a névoa que o horizonte acende. */
const AIR: [y: number, r: number, g: number, b: number][] = [[400, 66, 58, 62], [540, 78, 66, 67], [630, 98, 75, 73], [700, 128, 86, 76], [800, 170, 100, 74]]

const DEEP = 640
const ROWS = 112
const STEP = DEEP / ROWS
/** Onde o chão do vale cai na tela, a cada distância. */
const floorAt = (far: number) => 655 + 11600 / (far + 80)

const CELLS = 128
const LATTICE = Float32Array.from({ length: CELLS * CELLS }, (_, i) => noise(i * 1.37 + 5))
/** Ruído liso, de 0 a 1, que se repete a cada cells células (potência de 2 até 128). */
export function grain(x: number, y: number, cells = CELLS) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = x - i
  const v = y - j
  const a = i & (cells - 1)
  const b = (i + 1) & (cells - 1)
  const c = (j & (cells - 1)) * CELLS
  const d = ((j + 1) & (cells - 1)) * CELLS
  const s = u * u * (3 - 2 * u)
  const above = LATTICE[a + c] + (LATTICE[b + c] - LATTICE[a + c]) * s
  const below = LATTICE[a + d] + (LATTICE[b + d] - LATTICE[a + d]) * s
  return above + (below - above) * v * v * (3 - 2 * v)
}

const [MESH, LANES] = [4, 6]
const [ACROSS, ALONG] = [SPAN / MESH, Math.ceil(DEEP / LANES) + 3]
/** Contrafortes: descem da crista para quem olha, cada um para o seu lado; são eles que dão face clara e face escura à montanha. */
function spursOf({ spurs = 0, reach, round, cut, line }: Range): Range[] {
  const made: Range[] = []
  let left = spurs * 0.4
  for (let n = 1; n < line.length && spurs; n++) {
    const [x0, z0, y0] = line[n - 1]
    const [x1, z1, y1] = line[n]
    const long = Math.hypot(x1 - x0, z1 - z0)
    for (; left < long; left += spurs * (0.6 + 0.8 * noise(x0 + left))) {
      const t = left / long
      const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]
      const tall = floorAt(z) - y0 - (y1 - y0) * t
      const out = (0.55 + 0.45 * noise(x)) * (40 + tall * 0.7)
      const lean = (noise(x + 3) - 0.5) * 1.3 * out
      const at = (k: number, height: number): Crest => [x + lean * k ** 1.3 + 16 * k * (noise(x + k * 9) - 0.5), z - out * k, floorAt(z - out * k) - tall * height]
      made.push({ reach: Math.min(reach, spurs * 1.05), round: round * 0.3, cut: cut * 0.8, line: [at(0, 0.97), at(0.25, 0.8), at(0.5, 0.56 + 0.12 * noise(x + 5)), at(0.75, 0.38), at(1, 0.14)] })
    }
    left -= long
  }
  return made
}
/** O relevo numa malha larga, e a luz da massa sobre ele; o miúdo entra depois, ponto a ponto. */
function massif() {
  const mesh = new Float32Array(ACROSS * ALONG)
  let run = 0
  for (const { reach, round, cut, line } of RANGES.flatMap((range) => [range, ...spursOf(range)])) {
    for (let n = 1; n < line.length; n++) {
      const [x0, z0, y0] = line[n - 1]
      const [x1, z1, y1] = line[n]
      const h0 = floorAt(z0) - y0
      const rise = floorAt(z1) - y1 - h0
      const [dx, dz] = [x1 - x0, z1 - z0]
      const long = dx * dx + dz * dz
      const length = Math.sqrt(long)
      const last = Math.min(ALONG - 1, Math.floor((Math.max(z0, z1) + reach) / LANES))
      const right = Math.floor((Math.max(x0, x1) + reach) / MESH)
      for (let j = Math.max(0, Math.ceil((Math.min(z0, z1) - reach) / LANES)); j <= last; j++) {
        for (let i = Math.ceil((Math.min(x0, x1) - reach) / MESH); i <= right; i++) {
          const px = i * MESH - x0
          const pz = j * LANES - z0
          const free = (px * dx + pz * dz) / long
          const t = clamp(free)
          const ox = px - dx * t
          const oz = pz - dz * t
          const away = (Math.sqrt(ox * ox + oz * oz + round * round) - round) / reach
          if (away >= 1) continue
          const at = ((i + ACROSS * 2) % ACROSS) + j * ACROSS
          // Côncava, como o gelo a deixou: despenca da crista e se deita no fundo do vale.
          const height = (h0 + rise * t) * (1 - away) * (1 - away)
          if (height <= mesh[at]) continue
          // As ravinas saem de través da crista e serpenteiam para baixo.
          const gully = Math.abs(2 * grain((run + free * length) / 29 + 1.6 * grain(away * 5, run / 31), away * 2 + run) - 1)
          mesh[at] = Math.max(mesh[at], height * (1 - cut * 0.3 * (1 - gully) * Math.min(1, away * 5)))
        }
      }
      run += length
    }
  }
  // Rasa, da esquerda e do alto. Olha longe de propósito: é a face inteira que clareia ou escurece, não a ravina.
  const light = new Float32Array(mesh.length)
  const lean = new Float32Array(mesh.length)
  for (let j = 0; j < ALONG; j++) {
    const [front, back] = [Math.max(0, j - 2), Math.min(ALONG - 1, j + 2)]
    for (let i = 0; i < ACROSS; i++) {
      const row = j * ACROSS
      const dx = (2 * (mesh[((i + 1) % ACROSS) + row] - mesh[((i + ACROSS - 1) % ACROSS) + row]) + mesh[((i + 4) % ACROSS) + row] - mesh[((i + ACROSS - 4) % ACROSS) + row]) / (12 * MESH)
      const dz = (mesh[i + back * ACROSS] - mesh[i + front * ACROSS]) / ((back - front) * LANES)
      lean[i + row] = dx
      light[i + row] = (0.5 + 0.95 * dx + 0.16 * dz) / Math.sqrt(1 + dx * dx + dz * dz * 0.4)
    }
  }
  return { mesh, light, lean }
}

/*
 * A varredura. Uma função por linha, e não um laço só: o navegador só otimiza depressa o que é chamado muitas vezes, e esta pintura
 * acontece uma vez.
 */
type Relief = ReturnType<typeof massif>
/** O relevo já com o miúdo, linha a linha, de perto para longe: altura, luz, ar na frente e para que lado cai. */
const fieldOf = (wide: number) => {
  const [height, lit, air, slope] = Array.from({ length: 4 }, () => new Float32Array(wide * (ROWS + 1)))
  return { height, lit, air, slope }
}
/** O que se vê, ponto a ponto da tela, e até onde cada coluna já foi coberta. */
const viewOf = (wide: number, tall: number) => {
  const [tone, haze, fall] = Array.from({ length: 3 }, () => new Float32Array(wide * tall))
  return { tone, haze, fall, roof: new Float32Array(wide).fill(tall) }
}
type Field = ReturnType<typeof fieldOf>
type View = ReturnType<typeof viewOf>

function carve({ mesh, light, lean }: Relief, { height, lit, air, slope }: Field, row: number, wide: number, unit: number) {
  const z = row * STEP
  const rough = smooth(60, 300, z)
  const far = 0.05 + 0.5 * smooth(60, 600, z)
  for (let i = 0; i < wide; i++) {
    const x = i * unit
    const at = i + row * wide
    const swerve = grain((x * 32) / SPAN, z / 80, 32) - 0.5
    const drift = grain((x * 128) / SPAN, z / 30 + 40) - 0.5
    const gx = (x + swerve * 24 + drift * 9 + SPAN) / MESH
    const gz = clamp(z + swerve * 18 - drift * 12, 0, DEEP) / LANES
    const a = Math.floor(gx)
    const b = Math.floor(gz)
    const u = gx - a
    const v = gz - b
    const p = (a % ACROSS) + b * ACROSS
    const q = ((a + 1) % ACROSS) + b * ACROSS
    const w0 = (1 - u) * (1 - v)
    const w1 = u * (1 - v)
    const w2 = (1 - u) * v
    const w3 = u * v
    const base = mesh[p] * w0 + mesh[q] * w1 + mesh[p + ACROSS] * w2 + mesh[q + ACROSS] * w3
    height[at] = Math.max(0, base + drift * (5 + 7 * rough * Math.min(1, base / 60)))
    lit[at] = light[p] * w0 + light[q] * w1 + light[p + ACROSS] * w2 + light[q + ACROSS] * w3
    slope[at] = lean[p]
    // A névoa se deita no fundo do vale e deixa os morros de fora.
    const pool = 1 - smooth(0, Math.max(9, 20 + 46 * rough + 56 * swerve), height[at])
    air[at] = far + pool * (0.42 + 0.3 * (1 - rough))
  }
}
/** Sombra que uma crista joga na encosta seguinte; dá meia volta antes, porque a serra se repete. */
function shade({ height, lit }: Field, row: number, wide: number, unit: number) {
  const start = row * wide
  let cast = 0
  for (let lap = -Math.round(300 / unit); lap < wide; lap++) {
    const i = (lap + wide) % wide
    const h = height[start + i]
    cast = Math.max(cast - 0.7 * unit, h)
    if (lap < 0) continue
    const near = (height[start + ((i + 1) % wide)] - height[start + ((i + wide - 1) % wide)]) / (2 * unit)
    lit[start + i] = clamp(lit[start + i] + 0.22 * clamp(near, -1, 1)) * (1 - 0.55 * smooth(0, 36, cast - h))
  }
}
/** Põe a linha na tela, por trás das que já estão. */
function raise({ height, lit, air, slope }: Field, { tone, haze, fall, roof }: View, row: number, wide: number, tall: number, unit: number) {
  const floor = floorAt(row * STEP)
  const front = floorAt((row - 1) * STEP)
  for (let i = 0; i < wide; i++) {
    const here = i + row * wide
    const y = (floor - height[here] - TOP) / unit
    if (y >= roof[i]) continue
    // Beira de um plano contra o de trás: divide o ponto entre os dois, senão a crista vira escada.
    const edge = Math.floor(roof[i])
    if (edge < tall) {
      const at = i + edge * wide
      const behind = roof[i] - edge
      tone[at] += (lit[here] - tone[at]) * behind
      haze[at] += (air[here] - haze[at]) * behind
    }
    const nearer = row ? here - wide : here
    const from = (front - height[nearer] - TOP) / unit
    for (let py = Math.floor(y); py < edge; py++) {
      const at = i + py * wide
      const t = from > y ? clamp((py - y) / (from - y)) : 0
      tone[at] = lit[here] + (lit[nearer] - lit[here]) * t
      haze[at] = air[here] + (air[nearer] - air[here]) * t
      fall[at] = slope[here]
    }
    roof[i] = y
  }
}
function survey(wide: number, tall: number, unit: number) {
  const relief = massif()
  const field = fieldOf(wide)
  const view = viewOf(wide, tall)
  for (let row = 0; row <= ROWS; row++) {
    carve(relief, field, row, wide, unit)
    shade(field, row, wide, unit)
    raise(field, view, row, wide, tall, unit)
  }
  return view
}

/** Matacões que o gelo largou: um grande e, às vezes, um lascado dele ao lado. */
const ERRATICS: [x: number, y: number, size: number][] = [
  [986, 648, 7], [1001, 651, 4], [1094, 658, 6], [874, 690, 11], [892, 694, 6], [1562, 682, 13], [1583, 684, 7], [1606, 686, 5], [1834, 664, 6], [2268, 648, 6], [2282, 651, 4], [2356, 691, 12], [2338, 694, 6], [58, 687, 11], [40, 692, 6],
]
/** Pedra arredondada pelo gelo: a massa escura, o alto que pega a luz da esquerda e o pé que some na encosta. */
function erratics(pen: CanvasRenderingContext2D) {
  for (const [x, y, r] of ERRATICS) {
    const outline = Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI * (1 + i / 8)
      const k = 0.82 + 0.3 * noise(x + i * 3)
      return [x + r * k * Math.cos(a), y + r * k * 0.78 * Math.sin(a)]
    })
    const mass = pen.createLinearGradient(x - r * 0.7, y - r * 0.8, x + r * 0.5, y + r * 0.4)
    ;[[0, 'rgba(112,92,90,.95)'], [0.3, 'rgba(78,63,63,.95)'], [0.62, 'rgba(44,34,38,.95)'], [1, 'rgba(60,44,44,0)']].forEach(([at, color]) => mass.addColorStop(Number(at), String(color)))
    pen.fillStyle = mass
    pen.beginPath()
    outline.forEach(([px, py]) => pen.lineTo(px, py))
    pen.lineTo(x + r * 0.7, y + r * 0.4)
    pen.lineTo(x - r * 0.8, y + r * 0.36)
    pen.fill()
  }
}

/** O lago é um fio: a encosta escura espelhada junto da margem de lá e, no meio, o clarão do horizonte. */
function lake(pen: CanvasRenderingContext2D) {
  const { x, half, y, deep } = LAKE
  const shape = new Path2D()
  for (let k = -1; k <= 1; k += 0.02) shape.lineTo(x + half * k, y + 1.6 * grain(k * 6 + 9, 3) * (1 - k * k))
  for (let k = 1; k >= -1; k -= 0.02) shape.lineTo(x + half * k, y + (1 - k * k) ** 0.7 * deep * (0.55 + 0.9 * grain(k * 5 + 40, 8)))
  const across = pen.createLinearGradient(x - half, 0, x + half, 0)
  ;[[0, 0], [0.12, 0.5], [0.4, 0.86], [0.7, 0.8], [0.9, 0.45], [1, 0]].forEach(([at, alpha]) => across.addColorStop(at, `rgba(196,122,94,${alpha})`))
  pen.save()
  pen.fillStyle = across
  pen.fill(shape)
  pen.clip(shape)
  for (let i = 0; i < 46; i++) {
    const at = noise(i * 3 + 1)
    const down = noise(i * 5 + 2)
    const bright = down > 0.3
    pen.fillStyle = bright ? `rgba(240,176,136,${0.1 + 0.24 * noise(i)})` : `rgba(58,40,42,${0.3 + 0.3 * noise(i)})`
    pen.beginPath()
    pen.ellipse(x - half + 2 * half * at, y + deep * down * 1.1, 14 + 60 * noise(i * 7), 0.4 + 0.8 * noise(i * 9), 0, 0, 7)
    pen.fill()
  }
  pen.restore()
}

/** Uma linha da tela: a pedra, na cor da luz, por baixo do ar que há na frente dela. */
function brushRow(data: Uint8ClampedArray, { tone, haze, fall, roof }: View, py: number, wide: number, unit: number) {
  const y = TOP + py * unit
  const n = Math.max(1, AIR.findIndex(([at]) => at >= y))
  const k = (y - AIR[n - 1][0]) / (AIR[n][0] - AIR[n - 1][0])
  const [r, g, b] = [1, 2, 3].map((c) => AIR[n - 1][c] + (AIR[n][c] - AIR[n - 1][c]) * k)
  for (let i = 0; i < wide; i++) {
    const cover = py + 1 - roof[i]
    if (cover <= 0) continue
    const at = i + py * wide
    const turn = (i * unit) / SPAN
    const veil = grain(turn * 16, y / 46, 16)
    const air = Math.min(0.96, haze[at] + 0.5 * smooth(620, 760, y + 110 * (veil - 0.5)))
    const fade = 1 - smooth(706 + 70 * veil, 792, y)
    const o = at * 4
    // Pinceladas que escorrem com a encosta: para a esquerda na face clara, para a direita na escura.
    const side = smooth(-0.35, 0.35, fall[at])
    const right = side < 1 ? grain(turn * 192 - y / 11, y / 34 + turn * 32, 32) : 0
    const left = side > 0 ? grain(turn * 192 + y / 11, y / 34 - turn * 32, 32) : 0
    const fine = side > 0.5 ? grain(turn * 416 + y / 5, y / 15 - turn * 64, 32) : grain(turn * 416 - y / 5, y / 15 + turn * 64, 32)
    const step = clamp(tone[at] + 0.3 * (right * (1 - side) + left * side - 0.5) + 0.34 * (fine - 0.5)) * 3.999
    const m = Math.floor(step)
    const dark = ROCK[m]
    const bright = ROCK[m + 1]
    const mix = (step - m) * (1 - air)
    const rest = 1 - air - mix
    // A própria névoa tem rolos claros e escuros.
    const roll = air > 0.45 ? 60 * (air - 0.45) * (veil + grain(turn * 32 + y / 90, y / 13, 32) - 1) : 0
    data[o] = dark[0] * rest + bright[0] * mix + r * air + roll
    data[o + 1] = dark[1] * rest + bright[1] * mix + g * air + roll * 0.6
    data[o + 2] = dark[2] * rest + bright[2] * mix + b * air + roll * 0.5
    data[o + 3] = 255 * fade * Math.min(1, cover) * (1 - 0.4 * air * air)
  }
}

export function paintHills(pen: CanvasRenderingContext2D) {
  const unit = clamp(2 / pen.getTransform().a, 2, 4)
  const [wide, tall] = [Math.round(SPAN / unit), Math.round(TALL / unit)]
  const view = survey(wide, tall, unit)
  const { image, pen: brush } = sheet(wide, tall)
  const pixels = brush.createImageData(wide, tall)
  for (let py = 0; py < tall; py++) brushRow(pixels.data, view, py, wide, unit)
  brush.putImageData(pixels, 0, 0)
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(image, 0, TOP, SPAN, TALL)
  lake(pen)
  erratics(pen)
}
