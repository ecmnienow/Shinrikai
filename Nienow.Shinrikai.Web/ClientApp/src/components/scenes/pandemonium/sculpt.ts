import { bands, outlines } from './contour'
import type { Field, Grid } from './planes'
import type { Spot } from './relief'

/*
 * Peças soltas do chão (chifres de basalto, crânio, marco) em volume: cada osso é um tubo de nós (x, y, altura, raio), unido
 * aos outros com um vinco macio ou cavado neles, e tudo recebe a mesma luz.
 */
export type Knot = [x: number, y: number, z: number, r: number]
export interface Bone { at: Knot[]; dig?: boolean; k?: number; tall?: number; rings?: number }
/** Altura de cada ponto e quanto ele está para dentro da silhueta (negativo fora dela). */
export interface Shape { grid: Grid; z: Field; mask: Field }

export function sculpt(grid: Grid, bones: Bone[], rough: (x: number, y: number) => number): Shape {
  const { x: x0, y: y0, nx, ny, step } = grid
  const [z, mask] = [new Float32Array(nx * ny).fill(-60), new Float32Array(nx * ny).fill(-60)]
  for (const { at, dig, k = 5, tall = 1, rings = 0 } of bones) {
    // Além de um tanto do raio o osso já não encosta em nada.
    const reach = 1.35
    const span = (n: 0 | 1, grow: number) => [Math.min(...at.map((p) => p[n] - p[3] * grow)), Math.max(...at.map((p) => p[n] + p[3] * grow))]
    const [[left, right], [top, bottom]] = [span(0, reach), span(1, reach * tall)]
    const tube = (at[1] ? at.slice(1) : at).map((b, n) => ({ x: at[n][0], y: at[n][1], z: at[n][2], r: at[n][3], dx: b[0] - at[n][0], dy: (b[1] - at[n][1]) / tall, dz: b[2] - at[n][2], dr: b[3] - at[n][3] }))
    const [firstRow, firstCol] = [Math.max(0, Math.floor((top - y0) / step)), Math.max(0, Math.floor((left - x0) / step))]
    const [lastRow, lastCol] = [Math.min(ny, (bottom - y0) / step), Math.min(nx, (right - x0) / step)]
    for (let row = firstRow; row < lastRow; row++) {
      for (let col = firstCol; col < lastCol; col++) {
        const i = row * nx + col
        let q = 9
        let r = 1
        let high = 0
        for (let n = 0; n < tube.length; n++) {
          const s = tube[n]
          const px = x0 + col * step - s.x
          const py = (y0 + row * step - s.y) / tall
          const u = Math.min(1, Math.max(0, (px * s.dx + py * s.dy) / (s.dx * s.dx + s.dy * s.dy || 1)))
          const ring = rings ? 1 - 0.1 * Math.abs(Math.sin((n + u) * rings * Math.PI)) ** 3 : 1
          const radius = (s.r + s.dr * u) * ring
          const d = Math.sqrt((px - s.dx * u) ** 2 + (py - s.dy * u) ** 2) / radius
          if (d < q) {
            q = d
            r = radius
            high = s.z + s.dz * u
          }
        }
        if (q > reach) continue
        // Além do raio o tubo cai a pique, para o vinco macio ter onde encostar.
        const dome = r * (q < 1 ? Math.sqrt(1 - q * q) : (1 - q) * 3)
        const face = dig ? high - dome : high + dome
        const blend = Math.max(k - Math.abs(z[i] - face), 0) / k
        if (dig) {
          z[i] = Math.min(z[i], face) - (blend * blend * k) / 4
        } else {
          z[i] = Math.max(z[i], face) + (blend * blend * k) / 4
          mask[i] = Math.max(mask[i], (1 - q) * r)
        }
      }
    }
  }
  for (let i = 0; i < z.length; i++) {
    if (mask[i] > -3) z[i] += rough(x0 + (i % nx) * step, y0 + Math.floor(i / nx) * step)
  }
  return { grid, z, mask }
}

/** Média em volta de cada ponto, com a janela andando em vez de somada de novo. */
function blur({ nx, ny }: Grid, z: Field, r: number): Field {
  const pass = (from: Field, lines: number, along: number, line: number, hop: number) => {
    const out = new Float32Array(from.length)
    for (let l = 0; l < lines; l++) {
      const at = (n: number) => from[l * line + Math.min(along - 1, Math.max(0, n)) * hop]
      let sum = 0
      for (let n = -r; n <= r; n++) sum += at(n)
      for (let n = 0; n < along; n++) {
        out[l * line + n * hop] = sum / (2 * r + 1)
        sum += at(n + r + 1) - at(n - r)
      }
    }
    return out
  }
  return pass(pass(z, ny, nx, nx, 1), nx, ny, 1, nx)
}

/** Luz de um ponto sobre a peça, que cai com a distância; soft é a penumbra da sombra que ela faz em si mesma, e 0 a dispensa. */
function lamp({ grid: { x, y, nx, step }, z, mask }: Shape, [lx, ly, lz]: Spot, reach: number, soft: number): Field {
  const out = new Float32Array(z.length)
  for (let i = nx + 1; i < z.length - nx - 1; i++) {
    if (mask[i] <= 0) continue
    const c = i % nx
    const r = (i / nx) | 0
    const dx = lx - x - c * step
    const dy = ly - y - r * step
    const dz = lz - z[i]
    const sx = (z[i - 1] - z[i + 1]) / (2 * step)
    const sy = (z[i - nx] - z[i + nx]) / (2 * step)
    const far = dx * dx + dy * dy + dz * dz
    const facing = (sx * dx + sy * dy + dz) / Math.sqrt((sx * sx + sy * sy + 1) * far)
    if (facing <= 0) continue
    let open = 1
    const flat = Math.sqrt(dx * dx + dy * dy)
    for (let k = 1.6; soft && open > 0 && k < 20 && k * step < flat; k *= 1.7) {
      const col = Math.round(c + (dx * k) / flat)
      const row = Math.round(r + (dy * k) / flat)
      if (col < 0 || col >= nx || row < 0 || row * nx >= z.length) break
      open = Math.min(open, 1 - (z[row * nx + col] - z[i] - (dz * k * step) / flat) / soft)
    }
    out[i] = (facing * Math.max(0, open)) / (1 + far / (reach * reach))
  }
  return out
}

/** Se a peça tapa o ponto; cada uma tem a sua grade. */
const covers = ({ grid: { x: x0, y: y0, nx, step }, mask }: Shape, x: number, y: number) => {
  const col = Math.round((x - x0) / step)
  return col >= 0 && col < nx && y >= y0 && mask[Math.round((y - y0) / step) * nx + col] > 0
}
const EMBER = [0.12, 0.24, 0.38, 0.54, 0.72]
/** Luz fria do alto em planos e a quente, da lava, em manchas; bright vale para a peça toda e under são as que passam na frente dela. */
export function shine(shape: Shape, scale: string[], n: number, warm: Spot, reach: number, { bright = 1, under = [], shadow = true }: { bright?: number; under?: Shape[]; shadow?: boolean } = {}) {
  const { grid, z, mask } = shape
  const around = shadow ? blur(grid, z, 5) : z
  const cold = lamp(shape, [330, -260, 330], 900, shadow ? 10 : 0)
  const hot = lamp(shape, warm, reach, shadow ? 5 : 0)
  for (let i = 0; i < z.length; i++) {
    if (mask[i] <= 0) {
      cold[i] = hot[i] = Math.max(-1, mask[i])
      continue
    }
    const hollow = Math.min(1, Math.max(0, 1 - (around[i] - z[i]) / 12))
    cold[i] = Math.min(0.999, Math.max(0.004, (cold[i] * 0.95 + 0.06) * (0.2 + 0.8 * hollow) * bright))
    hot[i] *= hollow
    if (hot[i] > 0 && under.some((front) => covers(front, grid.x + (i % grid.nx) * grid.step, grid.y + Math.floor(i / grid.nx) * grid.step))) hot[i] = -1
  }
  return { cool: bands(grid, cold, scale, n), warm: outlines(grid, hot, EMBER) }
}
