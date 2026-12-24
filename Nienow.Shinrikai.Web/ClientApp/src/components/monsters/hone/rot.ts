import { noise, type Pt } from '../../battle/art'
import { cos, fix, lerp, p2, sin, smooth, type Pen } from '../nure/kin'

/*
 * Pano podre: os buracos que a terra roeu na manga, no espaço do cotovelo (o braço em +x, com o ombro em -44, e +y para baixo). A borda não tem
 * contorno, desfaz-se em fios: os curtos são parte do desenho (fuzz) e os compridos pendem a prumo (rig), como a aba de pano que
 * só está presa por um lado.
 */
/** Borda roída entre os vértices: o rasgo segue a trama e a cada tanto a traça comeu um pouco mais. */
const eaten = (corners: Pt[], seed: number) => corners.flatMap((a, i) => {
  const b = corners[(i + 1) % corners.length]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const steps = Math.max(2, Math.round(long / 0.75))
  const [nx, ny] = [(a[1] - b[1]) / long, (b[0] - a[0]) / long]
  return Array.from({ length: steps }, (_, k): Pt => {
    const n = seed + i * 23 + k
    const bite = (noise(n) - 0.5) * 0.55 + (noise(n + 7) > 0.84 ? 0.8 : 0) + 0.5 * sin((k / steps) * 180) * (noise(seed + i) - 0.4)
    return [lerp(a[0], b[0], k / steps) + nx * bite, lerp(a[1], b[1], k / steps) + ny * bite]
  })
})
type Hole = { edge: Pt[]; /** De que ponto a que ponto da borda a aba ainda está presa. */ flap?: [number, number, length: number] }
const hole = (corners: Pt[], seed: number, flap: Hole['flap']): Hole => ({ edge: eaten(corners, seed), flap })
/** Furo de traça: pequeno, quase redondo. */
const moth = (x: number, y: number, r: number, seed: number): Hole => ({
  edge: Array.from({ length: 8 }, (_, i): Pt => [x + r * (0.7 + 0.5 * noise(seed + i)) * cos(i * 45), y + r * (0.6 + 0.5 * noise(seed + i + 9)) * sin(i * 45)]),
})
/** Por faixa, a 50% e a 25%: o buraco do cotovelo e os furos de traça em volta; depois ele cresce e outro se abre no braço. */
export const HOLES: Hole[][] = [
  [
    hole([[-9.6, -0.4], [-6.8, -2.6], [-3.2, -3], [-1.4, -4.8], [1.8, -4], [3.4, -1.4], [2.2, 1], [3, 3.4], [0, 4.6], [-2.6, 2.6], [-5.4, 3.2], [-7.6, 1]], 40, [0.5, 0.76, 7]),
    moth(-12.4, 1.8, 1, 90), moth(-14.8, -3, 0.6, 120), moth(-17.2, 2.6, 0.5, 150),
  ],
  [
    hole([[-10.4, -1.6], [-7, -3.4], [-4, -3.2], [-1.6, -5.4], [2.2, -4.4], [4, -1], [2.8, 1.4], [3.4, 4], [0, 5.4], [-3, 3.4], [-6, 4.4], [-8.8, 2.2], [-9, 0]], 40, [0.52, 0.76, 8.6]),
    hole([[-25.4, 0.6], [-23, -2.8], [-19.4, -2.2], [-17, -4.6], [-14.2, -3], [-12.6, -0.4], [-14, 2], [-16.4, 1.6], [-18.8, 4.2], [-22.2, 3]], 200, [0.6, 0.82, 8]),
    moth(-11.6, -4.4, 0.8, 260), moth(-10.8, 5, 0.7, 300), moth(-24.6, 4.6, 0.5, 330),
  ],
]

const closed = (edge: Pt[]) => `M${p2(edge[0])}${smooth([...edge, edge[0]])}Z`
/** O que não muda com o braço: o recorte dos buracos, a borda de baixo, que pega luz, os fiapos curtos e os fios da trama que os atravessam. */
const still = (holes: Hole[]) => {
  const fuzz = holes.flatMap(({ edge, flap }, h) => {
    const [cx, cy] = [0, 1].map((k) => edge.reduce((sum, p) => sum + p[k], 0) / edge.length)
    return edge.map(([x, y], i) => {
      const n = h * 50 + i
      if (!flap || noise(n + 380) < 0.5) return ''
      const long = Math.hypot(cx - x, cy - y) || 1
      const reach = 0.2 + 1.3 * noise(n + 400) ** 3
      // As pontas seguem a trama, e não o raio do buraco: ele não vira um ouriço.
      const slant = (noise(n + 430) - 0.5) * 1.5
      return `M${p2([x - ((cx - x) / long) * 0.3, y - ((cy - y) / long) * 0.3])}l${fix(((cx - x) / long) * reach + slant)} ${fix(((cy - y) / long) * reach + slant * 0.5)}`
    })
  }).join('')
  const big = holes.filter(({ flap }) => flap)
  const warp = big.map(({ edge }, h) => [0.14, 0.34, 0.42].map((u, i) => {
    const [a, b] = [edge[Math.floor(u * edge.length)], edge[Math.floor((0.98 - u * 0.86) * edge.length)]]
    return `M${p2(a)}Q${fix((a[0] + b[0]) / 2 + 0.8 * (noise(h * 9 + i) - 0.5))} ${fix((a[1] + b[1]) / 2 + 0.9)} ${p2(b)}`
  }).join('')).join('')
  return { d: holes.map(({ edge }) => closed(edge)).join(''), fuzz, warp }
}
export const RIPS = HOLES.map(still)

/**
 * Fios compridos e abas, na cena: saem da borda, levada pelo cotovelo (giro dir em graus, e flip no braço que aponta à esquerda), e caem a prumo, atrasados com a
 * manga (sway).
 */
export function drawRot(ink: Pen, key: string, holes: Hole[], [ex, ey]: Pt, dir: number, flip: 1 | -1, sway: number, t: number) {
  const place = ([x, y]: Pt): Pt => [ex + x * cos(dir) - y * flip * sin(dir), ey + x * sin(dir) + y * flip * cos(dir)]
  const [threads, flaps, backs, folds]: string[][] = [[], [], [], []]
  holes.forEach(({ edge, flap }, h) => {
    if (!flap) return
    const rim = edge.map(place)
    rim.forEach(([x, y], i) => {
      const n = h * 60 + i
      if (noise(n + 500) < 0.78) return
      const drop = 0.8 + 7 * noise(n + 520) ** 1.6
      const lean = (sway * 0.16 + 0.5 * Math.sin(t * 1.7 + n)) * (drop / 6)
      const kink = (noise(n + 540) - 0.5) * 1.6
      threads.push(`M${fix(x)} ${fix(y)}q${fix(kink)} ${fix(drop * 0.5)} ${fix(lean + kink * 0.4)} ${fix(drop)}`)
    })
    const [from, to, drop] = flap
    const base = rim.slice(Math.floor(from * rim.length), Math.ceil(to * rim.length) + 1).sort((a, b) => a[0] - b[0])
    const [a, b] = [base[0], base[base.length - 1]]
    const swing = sway * 0.22 + 0.6 * Math.sin(t * 1.3 + h * 2)
    // A barra da aba é estreita e desfiada, e a ponta vira.
    const hem = Array.from({ length: 6 }, (_, i): Pt => {
      const u = 1 - i / 5
      return [lerp(a[0] + 0.6, b[0] - 0.8, u) + swing, lerp(a[1], b[1], u) + drop * (0.62 + 0.5 * noise(h * 20 + i + 600))]
    })
    const sides = [`C${fix(b[0] + 0.5)} ${fix(b[1] + drop * 0.35)} ${fix(hem[0][0] + 0.7)} ${fix(hem[0][1] - drop * 0.3)} ${p2(hem[0])}`, `C${fix(hem[5][0] - 0.4)} ${fix(hem[5][1] - drop * 0.3)} ${fix(a[0] - 0.3)} ${fix(a[1] + drop * 0.4)} ${p2(a)}`]
    flaps.push(`M${p2(a)}${smooth(base)}${sides[0]}${smooth(hem)}${sides[1]}Z`)
    folds.push(`M${fix(lerp(a[0], b[0], 0.36))} ${fix(lerp(a[1], b[1], 0.36) + 0.8)}Q${fix(lerp(a[0], b[0], 0.5) + swing * 0.4)} ${fix(lerp(a[1], b[1], 0.5) + drop * 0.5)} ${fix(lerp(a[0], b[0], 0.44) + swing)} ${fix(lerp(a[1], b[1], 0.44) + drop * 0.8)}`)
    // A ponta virada mostra o avesso.
    backs.push(`M${p2(hem[0])}${smooth(hem.slice(0, 3))}L${fix(hem[1][0] - 0.2)} ${fix(hem[1][1] - drop * 0.34)}Z`)
    hem.forEach(([x, y], i) => threads.push(`M${fix(x)} ${fix(y)}q${fix(0.3 * sin(i * 80))} ${fix(1 + noise(i + h * 7) * 1.6)} ${fix(swing * 0.2)} ${fix(1.4 + noise(i + h * 7) * 2.8)}`))
  })
  ink.d(`${key}.threads`, threads.join(''))
  ink.d(`${key}.flap`, flaps.join(''))
  ink.d(`${key}.back`, backs.join(''))
  ink.d(`${key}.fold`, folds.join(''))
}
