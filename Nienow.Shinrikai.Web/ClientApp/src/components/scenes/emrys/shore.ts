import { noise } from '../../battle/art'
import { sheet } from '../../monsters/parts/sheet'
import { clamp, smooth } from '../../monsters/parts/space'
import { grain } from './hills'

/*
 * A lagoa de Dinas Emrys: a margem de cá, que a câmera pisa, a de lá e a água entre as duas. A pedra é ardósia, que se parte em
 * lajes finas: cada uma é uma pilha de folhas inclinada, varrida de perto para longe como a serra (hills.ts).
 */
type Pen = CanvasRenderingContext2D
export const SHORE: [x: number, y: number, width: number, height: number] = [420, 770, 1180, 117]
const [LEFT, TOP, WIDE, TALL] = SHORE

/** Laje: meio (x e distância de quem olha), meia largura, meia fundura, giro, quanto sobe para a direita e para o fundo, e grossura. */
type Slab = [x: number, far: number, rx: number, rz: number, turn: number, rise: number, back: number, thick: number]
/** floor é a altura do chão na tela a cada distância; lift, quanto a beira da água sobe nesse x; mud, até onde vai a lama. */
interface Bank { depth: number; floor: (far: number) => number; lift: (x: number) => number; mud: (x: number) => number; slabs: Slab[]; haze: number }

/** Do escuro ao molhado, e a brasa do horizonte nas quinas. */
const SLATE = [[15, 11, 14], [30, 24, 28], [54, 45, 49], [92, 78, 80], [146, 122, 116]]
const EMBER = [214, 108, 52]
const AIR = [132, 90, 80]

const strew = (count: number, seed: number, [x0, x1]: number[], [far0, far1]: number[], [small, large]: number[]): Slab[] => Array.from({ length: count }, (_, i) => {
  const at = (k: number) => noise(seed + i * 11 + k)
  const r = small + (large - small) * at(1) ** 2
  return [x0 + ((x1 - x0) * (i + at(2))) / count, far0 + (far1 - far0) * at(3), r, r * (0.35 + 0.3 * at(4)), (at(5) - 0.5) * 1.1, (at(6) - 0.5) * 0.36, (at(7) - 0.4) * 0.3, 2 + r * (0.08 + 0.12 * at(8))]
})

const DEPTH = 130
/** Fora das lajes, a lama acaba em língua, cada vez mais rasa; sumir por transparência deixaria um borrão sobre a pedra do chão. */
const ends = (x: number) => {
  const ragged = x + 50 * (grain(x / 23, 2) - 0.5)
  return smooth(LEFT, LEFT + 95, ragged) * (1 - smooth(LEFT + WIDE - 95, LEFT + WIDE, ragged))
}
const NEAR: Bank = {
  depth: DEPTH,
  haze: 0,
  floor: (far) => 893 - 60 * (far / DEPTH) ** 0.85,
  lift: (x) => 26 * (1 - smooth(LEFT + 20, LEFT + 230, x) + smooth(LEFT + WIDE - 230, LEFT + WIDE - 20, x)),
  mud: (x) => DEPTH * (0.8 + 0.2 * grain(x / 37, 4)) * ends(x),
  slabs: [
    [470, 98, 60, 32, 0.2, -0.1, 0.12, 12], [562, 66, 72, 28, -0.15, 0.1, 0.1, 9], [512, 22, 80, 22, 0.1, 0.1, 0.1, 14], [668, 104, 50, 17, 0.1, -0.12, 0.1, 7],
    [742, 40, 88, 30, -0.1, 0.09, 0.05, 11], [884, 92, 62, 20, 0.16, 0.1, 0.06, 7], [968, 26, 92, 24, 0.06, -0.08, 0.1, 12], [1098, 76, 74, 24, -0.12, -0.1, 0.08, 9],
    [1206, 30, 84, 26, 0.12, 0.12, 0.08, 13], [1292, 100, 56, 18, -0.1, 0.12, 0.08, 7], [1398, 56, 78, 30, 0.16, -0.12, 0.1, 10], [1490, 100, 62, 30, -0.2, 0.1, 0.12, 12], [1546, 34, 74, 28, 0.1, -0.14, 0.12, 15],
    ...strew(44, 3, [430, 1590], [4, 118], [7, 34]),
  ],
}
const FAR: Bank = {
  depth: 60,
  haze: 0.34,
  floor: (far) => 806 - 14 * (far / 60),
  lift: (x) => 6 * Math.sin(((x - LEFT) / WIDE) * Math.PI),
  mud: (x) => 60 * (1.5 * grain(x / 47, 9) - 0.42),
  slabs: strew(40, 57, [500, 1520], [6, 38], [7, 30]).map(([x, far, rx, rz, turn, rise, back, thick]) => [x, far, rx, rz, turn, rise * 0.4, back, thick * 0.55]),
}

/** Ergue cada laje na malha: seis lados quebrados e a beira gasta. ply é a altura dentro da pilha de folhas, e crown, quanto falta para o alto dela. */
function quarry({ depth, mud, slabs }: Bank, wide: number, unit: number) {
  const height = new Float32Array(wide * (depth + 1))
  const stone = new Uint8Array(height.length)
  const ply = new Float32Array(height.length)
  const crown = new Float32Array(height.length)
  for (let i = 0; i < wide; i++) {
    const x = LEFT + i * unit
    const end = mud(x)
    for (let far = 0; far <= depth; far++) height[i + far * wide] = far > end ? -1 : 4.4 * grain(x / 23, far / 11) + 1.6 * grain(x / 5, far / 4) - 2.6
  }
  slabs.forEach(([cx, cz, rx, rz, turn, rise, back, thick], n) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const sides = Array.from({ length: 6 }, (_, k) => {
      const a = ((k + 0.75 * noise(n * 7 + k)) / 6) * Math.PI * 2
      const reach = 0.74 + 0.3 * noise(n * 13 + k)
      return [Math.cos(a) / reach, Math.sin(a) / reach]
    })
    const across = 1.4 * Math.hypot(rx * cos, rz * sin)
    const along = 1.4 * Math.hypot(rx * sin, rz * cos)
    const [last, right] = [Math.min(depth, cz + along), Math.min(wide - 1, (cx + across - LEFT) / unit)]
    for (let far = Math.max(0, Math.ceil(cz - along)); far <= last; far++) {
      for (let i = Math.max(0, Math.ceil((cx - across - LEFT) / unit)); i <= right; i++) {
        const dx = LEFT + i * unit - cx
        const dz = far - cz
        const u = (dx * cos + dz * sin) / rx
        const v = (dz * cos - dx * sin) / rz
        let edge = 0
        for (let k = 0; k < 6; k++) {
          const out = u * sides[k][0] + v * sides[k][1]
          if (out > edge) edge = out
        }
        if (edge > 1.08) continue
        edge += 0.15 * (grain(dx / 7 + n, dz / 8) - 0.5)
        if (edge >= 1) continue
        const pile = thick * (0.45 + 0.55 * smooth(0, 0.34, 1 - edge))
        const top = pile + rise * dx + back * dz
        const at = i + far * wide
        if (top <= height[at]) continue
        height[at] = top
        stone[at] = n + 1
        ply[at] = pile
        crown[at] = pile / thick
      }
    }
  })
  return { height, stone, ply, crown }
}

function lay(pen: Pen, bank: Bank) {
  const unit = clamp(1 / pen.getTransform().a, 0.75, 2)
  const [wide, tall] = [Math.round(WIDE / unit), Math.round(TALL / unit)]
  const { height, stone, ply, crown } = quarry(bank, wide, unit)
  const { image, pen: brush } = sheet(wide, tall)
  const pixels = brush.createImageData(wide, tall)
  const { data } = pixels
  const floors = Float32Array.from({ length: bank.depth + 1 }, (_, far) => bank.floor(far))
  for (let i = 0; i < wide; i++) {
    const x = LEFT + i * unit
    const sides = smooth(LEFT, LEFT + 34, x) * (1 - smooth(LEFT + WIDE - 34, LEFT + WIDE, x))
    const lift = bank.lift(x) / bank.depth
    let roof = tall
    let last = 0
    for (let far = 0; far <= bank.depth; far++) {
      const at = i + far * wide
      const h = height[at]
      if (h <= -1) continue
      const ground = floors[far] - lift * far
      const y = (ground - h - TOP) / unit
      if (y >= roof) continue
      const under = far ? height[at - wide] : -3
      const wall = smooth(0.5, 1.7, h - under)
      const rock = stone[at] > 0
      const dx = clamp((height[at + (i < wide - 3 ? 3 : 0)] - height[at - (i > 2 ? 3 : 0)]) / (6 * unit), -1, 1)
      const dz = clamp((height[Math.min(at + 3 * wide, height.length - 1)] - height[Math.max(at - 3 * wide, i)]) / 6, -1, 1)
      // Molhada, a pedra deitada devolve o céu; quanto mais longe e mais rasa, mais.
      const sheen = smooth(0.4, 0.85, grain(x / 33 + stone[at] * 3, far / 15 + stone[at])) * (0.4 + 0.6 * (far / bank.depth))
      // E, onde a película é funda, devolve o horizonte em brasa.
      const warm = (rock ? 0.5 * sheen : 0.7 * smooth(-0.8, -2, h)) * smooth(0.3, 0.7, grain(x / 90, far / 40 + 7))
      const top = rock ? 0.36 + 0.5 * dx + 0.3 * dz + 0.4 * sheen + 0.2 * (grain(x / 7, far / 5 + stone[at]) - 0.5) : 0.15 + 0.3 * dx + 0.3 * sheen + 0.14 * (grain(x / 5, far / 6) - 0.5)
      // Quina: onde a beira de uma laje se recorta contra o que está bem atrás dela, a brasa acende.
      const edge = Math.floor(roof)
      const glow = roof < tall ? smooth(6, 16, far - last) * smooth(0.34, 0.74, grain(x / 26, last / 9 + 3)) : 0
      for (let py = edge; glow > 0 && py < Math.min(tall, edge + 5); py++) {
        const o = (i + py * wide) * 4
        const deep = Math.max(0, py + 0.5 - roof) * unit
        for (let c = 0; c < 3; c++) data[o + c] += (EMBER[c] - data[o + c]) * glow * 0.85 * Math.exp(-deep * deep * 0.32)
      }
      for (let py = Math.max(0, Math.floor(y)); py <= edge && py < tall; py++) {
        const o = (i + py * wide) * 4
        // De frente e na beira gasta a laje mostra as folhas; o pé da pilha fica no escuro.
        const up = ply[at] - Math.max(0, py - y) * unit
        // Sem o recuo da linha varrida, folhas vizinhas pulam de altura e a face vira código de barras.
        const seam = (up + floors[0] - ground) / 1.6 + stone[at]
        const leaves = rock ? 1 - crown[at] * crown[at] * (1 - wall) : wall
        const face = 0.18 + 0.16 * dx * (1 - wall) + 0.46 * (grain(x / 60 + stone[at] * 5, seam) - 0.45) + 0.02 * Math.min(6, up - 3)
        const step = clamp(top + (face - top) * Math.min(1, leaves * 1.5)) * 3.999
        const m = Math.floor(step)
        // No ponto da beira, que as duas pedras dividem, entra só a parte da de trás.
        const part = py < edge || roof === tall ? 1 : roof - edge
        for (let c = 0; c < 3; c++) {
          const color = SLATE[m][c] + (SLATE[m + 1][c] - SLATE[m][c]) * (step - m)
          const wet = color + (EMBER[c] - color) * warm * (1 - wall)
          data[o + c] += (wet + (AIR[c] - wet) * bank.haze - data[o + c]) * part
        }
        data[o + 3] = Math.max(data[o + 3], 255 * sides * (py < y ? py + 1 - y : 1))
      }
      last = far
      roof = y
    }
  }
  brush.putImageData(pixels, 0, 0)
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(image, LEFT, TOP, WIDE, TALL)
}

/** Moita de junco: pé, largura do pé, altura da haste mais alta e quantas hastes. */
type Tuft = [x: number, y: number, wide: number, tall: number, stems: number]
const NEAR_TUFTS: Tuft[] = [[482, 836, 30, 62, 90], [546, 858, 20, 46, 46], [1262, 852, 13, 34, 26], [1478, 846, 24, 54, 64], [1552, 832, 34, 59, 96]]
const FAR_TUFTS: Tuft[] = [[640, 799, 12, 20, 30], [1372, 801, 15, 25, 38]]

/** Junco (Juncus effusus): hastes sem folha, que se abrem em arco; a flor sai de lado, um pouco abaixo da ponta. */
function rushes(pen: Pen, tufts: Tuft[], dim: number) {
  pen.lineCap = 'round'
  for (const [x, y, wide, tall, stems] of tufts) {
    const root = pen.createRadialGradient(x, y, 0, x, y, wide * 1.5)
    root.addColorStop(0, 'rgba(12,9,10,.9)')
    root.addColorStop(1, 'rgba(12,9,10,0)')
    pen.save()
    pen.translate(0, y * 0.72)
    pen.scale(1, 0.28)
    pen.fillStyle = root
    pen.fillRect(x - wide * 1.5, y - wide * 1.5, wide * 3, wide * 3)
    pen.restore()
    for (let i = 0; i < stems; i++) {
      const at = (k: number) => noise(x + i * 13 + k)
      const front = i / stems
      const side = at(1) * 2 - 1
      const long = tall * (0.5 + 0.5 * at(2)) * (1 - 0.2 * side * side)
      // O pé é redondo: as hastes da frente nascem mais embaixo, as das beiras no meio.
      const [x0, y0] = [x + side * wide * 0.42, y + (front - 0.45) * wide * 0.5 * Math.sqrt(1 - 0.9 * side * side)]
      const fallen = at(9) > 0.9 ? 1.7 : 1
      const bow = (side * wide * (0.5 + 0.7 * at(3)) + (at(4) - 0.5) * wide * 0.4) * fallen
      const droop = 0.1 * Math.abs(bow) + (fallen > 1 ? long * 0.55 : 0)
      const [cx, cy] = [x0 + bow * 0.24, y0 - long * 0.66]
      const [x1, y1] = [x0 + bow, y0 - long + droop]
      const lit = (0.55 + 0.45 * front) * dim
      const dry = at(5) > 0.8 || fallen > 1
      const color = (k: number) => (dry ? `rgb(${112 * k * lit},${80 * k * lit},${54 * k * lit})` : `rgb(${66 * k * lit},${64 * k * lit},${46 * k * lit})`)
      const stem = new Path2D(`M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`)
      pen.strokeStyle = color(0.42 + 0.5 * at(6))
      pen.lineWidth = tall / 56
      pen.stroke(stem)
      if (at(7) > 0.62) {
        // A brasa do horizonte passa por trás da moita e acende uma beira.
        pen.strokeStyle = `rgba(222,124,66,${0.55 * lit})`
        pen.lineWidth = tall / 140
        pen.stroke(new Path2D(`M${(x0 + cx) / 2} ${(y0 + cy) / 2}Q${cx + 0.4} ${cy} ${x1} ${y1}`))
      }
      if (at(8) > 0.55) bloom(pen, [x0, y0, cx, cy, x1, y1], tall / 56, x + i, `rgb(${92 * lit},${66 * lit},${46 * lit})`)
    }
  }
}
/** O tufinho de flor, já seco e pardo, a quatro quintos da haste. */
function bloom(pen: Pen, [x0, y0, cx, cy, x1, y1]: number[], size: number, seed: number, color: string) {
  const t = 0.8 + 0.08 * noise(seed)
  const on = (a: number, b: number, c: number) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c
  const [x, y] = [on(x0, cx, x1), on(y0, cy, y1)]
  const side = x1 < x0 ? -1 : 1
  pen.fillStyle = color
  pen.beginPath()
  for (let i = 0; i < 6; i++) {
    const [dx, dy] = [side * (0.6 + 2.6 * noise(seed + i * 3)) * size, (1.6 - 3.4 * noise(seed + i * 5)) * size]
    pen.moveTo(x + dx, y + dy)
    pen.arc(x + dx, y + dy, size * (0.5 + 0.45 * noise(seed + i)), 0, 7)
  }
  pen.fill()
}

export function paintShore(pen: CanvasRenderingContext2D) {
  lay(pen, NEAR)
  rushes(pen, NEAR_TUFTS, 1)
}
/** A margem de lá: fica por trás da água, que cobre o pé das lajes. */
export function paintBank(pen: CanvasRenderingContext2D) {
  lay(pen, FAR)
  rushes(pen, FAR_TUFTS, 0.8)
}
