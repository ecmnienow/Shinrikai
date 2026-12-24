import { noise } from '../../../battle/art'
import { sheet, type Box, type Sprite } from '../sheet'

/*
 * Rocha em relevo: cada formação ergue a altura da folha e a luz sai da inclinação, em poucos tons, como no resto da caverna. É
 * esculpida uma vez só, com um pixel por unidade da cena; a caverna que muda de resolução reaproveita a folha. Os laços por pixel
 * evitam vetores e fechos: com eles, assar custava o triplo.
 */
/** Ponto do eixo de uma peça torneada: onde passa, o raio e quanto se adianta para quem olha. */
export type Knot = [x: number, y: number, r: number, out?: number]
export interface Skin {
  /** Do mais escuro ao mais claro. */
  ramp: string[]
  /** Anéis de crescimento, de través: de quanto em quanto e a fundura. */
  rings?: [pitch: number, depth: number]
  /** Quanto a água que escorre brilha e quanto a luz dos cristais pega no lado direito. */
  wet?: number
  rim?: number
  /** Quanto o grão da pedra quebra a beira dos tons. */
  rough?: number
}
export interface Chisel {
  /** Torneado de cima para baixo: coluna, estalactite, escorrido. traced: os pontos já trazem a curva, e suavizar entre eles faria degraus. */
  turn: (knots: Knot[], how?: { flat?: number; base?: number; wobble?: number; sway?: number; seed?: number; traced?: boolean }) => void
  /** Altura ponto a ponto, para o que não é torneado; 0 é vazio. */
  field: (shape: (x: number, y: number) => number) => void
  dome: (center: [number, number], rx: number, ry: number, tall: number, base?: number) => void
  /** Pedra quebrada: um topo quase plano cercado de faces, cada uma caindo para um lado. */
  block: (center: [number, number], rx: number, ry: number, tall: number, base?: number, seed?: number) => void
}

const CELLS = 64
const LATTICE = Float32Array.from({ length: CELLS * CELLS }, (_, i) => noise(i * 1.37 + 5))
/** Ruído liso, de 0 a 1, com uma célula por unidade. */
export function grain(x: number, y: number) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = x - i
  const v = y - j
  const a = i & (CELLS - 1)
  const b = (i + 1) & (CELLS - 1)
  const c = (j & (CELLS - 1)) * CELLS
  const d = ((j + 1) & (CELLS - 1)) * CELLS
  const s = u * u * (3 - 2 * u)
  const above = LATTICE[a + c] + (LATTICE[b + c] - LATTICE[a + c]) * s
  const below = LATTICE[a + d] + (LATTICE[b + d] - LATTICE[a + d]) * s
  return above + (below - above) * v * v * (3 - 2 * v)
}

/** Rampa em 256 passos, sem ler de volta uma folha pintada: isso faria a placa de vídeo esperar. */
function toneTable(ramp: string[]) {
  const stops = ramp.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
  return Uint8ClampedArray.from({ length: 1024 }, (_, i) => {
    const at = ((i >> 2) / 255) * (stops.length - 1)
    const k = Math.min(stops.length - 2, Math.floor(at))
    const channel = i & 3
    return channel === 3 ? 255 : stops[k][channel] + (stops[k + 1][channel] - stops[k][channel]) * (at - k)
  })
}

const TONES = 7
/** Até onde se olha em volta para sentir a massa, e não só a estria. */
const BROAD = 9

/** Quanto a inclinação dx, dy, medida em reach pixels para cada lado, encara a luz: a do alto, à esquerda, e a dos cristais, à direita. */
const daylight = (dx: number, dy: number, reach: number) => Math.max(0, (0.46 * dx + 0.6 * dy + 1.3 * reach) / Math.sqrt(dx * dx + dy * dy + 4 * reach * reach))
const gemlight = (dx: number, dy: number) => Math.max(0, (-0.9 * dx - 0.16 * dy + 0.8) / Math.sqrt(dx * dx + dy * dy + 4) - 0.6)

export function sculpt([left, top, w, h]: Box, { ramp, rings, wet = 0, rim = 0, rough = 0.22 }: Skin, carve: (chisel: Chisel) => void): Sprite {
  // Moldura vazia em volta: a luz olha BROAD pixels além da borda.
  const wide = w + BROAD * 2
  const height = new Float32Array(wide * (h + BROAD * 2))
  const cover = new Float32Array(height.length)
  const origin = BROAD + BROAD * wide
  const raise = (i: number, z: number, edge: number) => {
    if (z > height[i]) height[i] = z
    if (edge > cover[i]) cover[i] = edge
  }
  carve({
    turn(knots, { flat = 0.8, base = 0, wobble = 0.12, sway = 0, seed = 0, traced = false } = {}) {
      let k = 0
      const end = Math.min(h, knots[knots.length - 1][1] - top)
      for (let y = Math.max(0, Math.round(knots[0][1] - top)); y < end; y++) {
        while (k < knots.length - 2 && knots[k + 1][1] < y + top) k++
        const [x0, y0, r0, z0 = 0] = knots[k]
        const [x1, y1, r1, z1 = 0] = knots[k + 1]
        const t = Math.max(0, Math.min(1, (y + top - y0) / (y1 - y0)))
        const s = traced ? t : t * t * (3 - 2 * t)
        const r = (r0 + (r1 - r0) * s) * (1 - wobble / 2 + wobble * grain(seed + 3.7, (y + top) / 9 + seed))
        const c = x0 + (x1 - x0) * s - left + r * sway * (grain((y + top) / 38, seed + 9.1) - 0.5)
        const lift = base + z0 + (z1 - z0) * s
        const last = Math.min(w - 1, c + r)
        for (let x = Math.max(0, Math.ceil(c - r)); x <= last; x++) {
          const u = (x - c) / r
          raise(origin + x + y * wide, lift + r * flat * Math.sqrt(1 - u * u), r - Math.abs(x - c) + 0.3)
        }
      }
    },
    field(shape) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const z = shape(x + left, y + top)
          if (z > 0) raise(origin + x + y * wide, z, z)
        }
      }
    },
    dome([cx, cy], rx, ry, tall, base = 0) {
      const bottom = Math.min(h - 1, cy - top + ry)
      const right = Math.min(w - 1, cx - left + rx)
      for (let y = Math.max(0, Math.ceil(cy - top - ry)); y <= bottom; y++) {
        for (let x = Math.max(0, Math.ceil(cx - left - rx)); x <= right; x++) {
          const u = (x + left - cx) / rx
          const v = (y + top - cy) / ry
          const d = u * u + v * v
          if (d < 1) raise(origin + x + y * wide, base + tall * Math.sqrt(1 - d), (1 - Math.sqrt(d)) * Math.min(rx, ry) + 0.3)
        }
      }
    },
    block([cx, cy], rx, ry, tall, base = 0, seed = 0) {
      const faces = Array.from({ length: 6 }, (_, i) => {
        const a = ((i + 0.7 * noise(i * 5 + seed)) / 6) * Math.PI * 2
        return [Math.cos(a), Math.sin(a), 0.72 + 0.34 * noise(i * 7 + seed)]
      })
      const bottom = Math.min(h - 1, cy - top + ry)
      const right = Math.min(w - 1, cx - left + rx)
      for (let y = Math.max(0, Math.ceil(cy - top - ry)); y <= bottom; y++) {
        for (let x = Math.max(0, Math.ceil(cx - left - rx)); x <= right; x++) {
          const u = (x + left - cx) / rx
          const v = (y + top - cy) / ry
          let far = 0
          for (const [a, b, reach] of faces) far = Math.max(far, (u * a + v * b) / reach)
          if (far < 1) raise(origin + x + y * wide, base + tall * Math.min(1 - 0.12 * (u + v), (1 - far) * 2.1), (1 - far) * Math.min(rx, ry) + 0.3)
        }
      }
    },
  })
  if (rings) {
    for (let i = 0; i < height.length; i++) {
      if (cover[i] > 0) height[i] += rings[1] * grain(((i % wide) - BROAD + left) / 26, (Math.floor(i / wide) - BROAD + top) / rings[0])
    }
  }
  const { image, pen } = sheet(w, h)
  const pixels = pen.createImageData(w, h)
  const { data } = pixels
  const tones = toneTable(ramp)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = origin + x + y * wide
      if (cover[i] === 0) continue
      const dx = height[i + 1] - height[i - 1]
      const dy = height[i + wide] - height[i - wide]
      const west = height[i - BROAD]
      const east = height[i + BROAD]
      const north = height[i - BROAD * wide]
      const south = height[i + BROAD * wide]
      const pit = Math.max(-1, Math.min(0.5, (4 * height[i] - west - east - north - south) / 70))
      const speck = grain((x + left) / 11, (y + top) / 17) * 0.6 + grain((x + left) / 3.1, (y + top) / 5.3) * 0.4
      const lit = daylight(dx, dy, 1)
      const mass = daylight(east - west, south - north, BROAD)
      const tone = Math.max(0, Math.min(0.999, 0.42 * lit + 0.46 * mass - 0.02 + 0.34 * pit + rough * (speck - 0.5))) * TONES
      const step = Math.floor(tone)
      const k = Math.min(255, Math.round(((step + Math.max(0, (tone - step - 0.72) / 0.28)) / TONES) * 255)) * 4
      const shine = wet * Math.max(0, lit * 0.6 + mass * 0.4 - 0.84) * 6 * (speck > 0.52 ? 1 : 0.2)
      const edge = rim * gemlight(dx, dy) * 1.8
      const o = (x + y * w) * 4
      data[o] = tones[k] + 120 * shine + 16 * edge
      data[o + 1] = tones[k + 1] + 132 * shine + 62 * edge
      data[o + 2] = tones[k + 2] + 122 * shine + 66 * edge
      data[o + 3] = Math.min(1, cover[i]) * 255
    }
  }
  pen.putImageData(pixels, 0, 0)
  return { image, box: [left, top, w, h] }
}

/** Guarda a primeira feitura: o que não depende da resolução é esculpido uma vez só. */
export function once<T>(make: () => T) {
  let made: T | undefined
  return () => (made ??= make())
}
