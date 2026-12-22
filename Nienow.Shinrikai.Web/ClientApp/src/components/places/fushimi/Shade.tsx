import { at, blob, noise, polar, pt, useDef, type Pt } from '../../battle/art'
import { limb } from '../kinkakuji/trees'
import { face, GATE, p3, PALETTE, px, type P3, type Season } from './layout'

/** Luz e sombra largas sobre o calçamento: a copa da esquerda, o beiral do Rōmon e o sol rasante do outono. */
// Orla da copa no chão, em planta (x, z): a massa vem inteira das árvores da esquerda e se desfaz em ramos e folhas.
const RIM: Pt[] = [[-14.6, 37], [-13, 32], [-10.4, 29], [-11.2, 25.6], [-8, 22.6], [-7.2, 20], [-8.4, 17.6], [-6, 15], [-4.6, 13], [-5.2, 11.2], [-3.4, 9.6], [-3.9, 8], [-3.2, 6]]
const edge = (t: number, k = 0): Pt => {
  const i = Math.min(RIM.length - 2, Math.floor(t * (RIM.length - 1)))
  const [[ax, az], [bx, bz], u] = [RIM[i], RIM[i + 1], t * (RIM.length - 1) - i]
  return [ax + (bx - ax) * u + (noise(k + 18400) - 0.5) * 0.9, az + (bz - az) * u]
}
const floor = ([x, z]: Pt) => pt(p3([x, 0, z]))
const N = 64
// Cada recorte é uma ponta de ramagem: avança, vira e volta, sem repetir o tamanho.
const mass = (out: number) => `M-40 482L${floor(edge(0))}${Array.from({ length: N }, (_, k) => {
  const [a, b] = [edge(k / N, k), edge((k + 1) / N, k + 1)]
  const reach = (0.25 + noise(k + 18500) * 0.95) * (0.5 + 12 / (a[1] + 6)) + out
  return `Q${floor([a[0] + reach, a[1] - 0.1])} ${floor([(a[0] + b[0]) / 2 + reach * 0.45, (a[1] + b[1]) / 2])}T${floor(b)}`
}).join('')}L-40 760Z`

// Folha deitada no chão: lente de duas curvas, em metros.
const leaf = ([x, z]: Pt, len: number, deg: number) => {
  const p = (u: number, v: number) => {
    const [[ax, az], [bx, bz]] = [polar(u * len, deg), polar(v * len, deg + 90)]
    return floor([x + ax + bx, z + az + bz])
  }
  return `M${p(0, 0)}Q${p(0.5, 0.36)} ${p(1, 0)}Q${p(0.5, -0.36)} ${p(0, 0)}Z`
}
// Ramos que passam da orla, com as folhas dos dois lados, e folhas soltas em volta deles.
const BOUGHS = Array.from({ length: 13 }, (_, k): Pt[] => {
  const [x, z] = edge(0.05 + k * 0.074, k * 3)
  const [reach, dip] = [1.6 + noise(k + 18600) * 2.4, 0.3 + noise(k + 18601) * 1.1]
  return [[x - 1.6, z + dip * 0.6], [x + reach * 0.2, z + dip * 0.2], [x + reach * 0.65, z - dip * 0.1], [x + reach, z - dip]]
})
const TWIGS = BOUGHS.map((c, k) => limb(c.map(([x, z]) => p3([x, 0, z])), px(c[0][1]) * (0.035 + noise(k + 18602) * 0.025), 0.3)).join('')
const FOLIAGE = BOUGHS.flatMap((c, k) => Array.from({ length: 20 }, (_, i) => {
  const [u, side] = [0.35 + (i / 20) * 0.68, i % 2 ? 1 : -1]
  const [x, z] = at(c, Math.min(1, u))
  return leaf([x + (noise(k * 30 + i + 18700) - 0.5) * 0.24, z + side * noise(k * 30 + i + 18701) * 0.34], 0.26 + noise(k * 30 + i + 18702) * 0.26, 90 + side * (30 + noise(k * 30 + i + 18703) * 70))
})).join('')
const STRAY = Array.from({ length: 90 }, (_, k) => {
  const [x, z] = edge(noise(k + 18800), k)
  return leaf([x + 0.5 + noise(k + 18801) ** 2 * 2.2, z], 0.18 + noise(k + 18802) * 0.2, noise(k + 18803) * 360)
}).join('')

// Réstias: o sol passa pelos vãos da copa em bandos de gotas que se alinham com o raio, mais densos perto da orla.
const FLECKS = Array.from({ length: 26 }, (_, g) => {
  const [rx, z] = edge(0.02 + (g / 26) * 0.96, g)
  const x = rx - 0.7 - noise(g + 18900) ** 1.4 * 6.5
  return Array.from({ length: 9 }, (_, i) => {
    const [u, v, r] = [noise(g * 12 + i + 19000), noise(g * 12 + i + 19001) - 0.5, noise(g * 12 + i + 19002)]
    const [cx, cz] = [x + (u - 0.5) * 2.6, z + v * 0.9 - (u - 0.5) * 0.5]
    const w = (0.07 + r * r * 0.26) * px(cz)
    return blob(p3([cx, 0, cz]), w, Math.max(0.5, w * 1.9 / cz), 19100 + g * 130 + i * 13, 0.55)
  }).join('')
}).join('')

// Beiral do portão: a ponta arrebitada cai no pátio à direita da escadaria.
const eave = (d: number) => {
  const p = (x: number, z: number) => pt(p3([GATE.x + x, 0, z]))
  return `M${p(-0.6 + d, 36.9)}L${p(9.6, 36.9)}L${p(9.8 - d, 33.4 + d)}Q${p(8.4 - d, 31.6 + d)} ${p(7 - d, 32.6 + d)}Q${p(3, 34 + d * 0.6)} ${p(-0.6 + d, 36.9)}Z`
}
// Feixes entre as copas: correm da esquerda para a direita, quase rentes ao chão.
const beam = (z: number, w: number): P3[] => [[-17, 0, z + w], [-17, 0, z], [1.4, 0, z - 2.6], [1.4, 0, z - 2.6 + w * 1.7]]
const RAYS = [[30, 1.5], [25.4, 1.3], [20.6, 1.1], [16.6, 0.8], [13.2, 0.6]].map(([z, w]) => face(beam(z, w))).join('')

export function Shade({ s }: { s: Season }) {
  const def = useDef()
  const ink = ['#48507C', '#2C3E68', '#4A4274', '#5E6C94'][s]
  const k = [0.8, 0.9, 1, 0.4][s]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fi-court-rays')}>
          <stop offset="0" stopColor="#FFC060" stopOpacity="0.1" />
          <stop offset="0.35" stopColor="#FFDC92" stopOpacity="0.8" />
          <stop offset="1" stopColor="#FFE6B0" stopOpacity="0" />
        </linearGradient>
        {/* Mais densa ao pé das árvores, rala na ponta dos ramos. */}
        <linearGradient id={def.id('fi-court-canopy')} gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="780" y2="0">
          <stop offset="0" stopColor={ink} />
          <stop offset="1" stopColor={ink} stopOpacity="0.72" />
        </linearGradient>
      </defs>
      {s < 3 && (
        <g fill={def.url('fi-court-canopy')}>
          <path d={mass(0.5) + FLECKS} fillRule="evenodd" opacity={0.13 * k} />
          <g opacity={0.27 * k}>
            <path d={mass(0) + FLECKS} fillRule="evenodd" />
            <path d={TWIGS + FOLIAGE + STRAY} />
          </g>
          <path d={FLECKS} fill={PALETTE.light[s]} opacity="0.26" />
        </g>
      )}
      {s === 2 && <path d={RAYS} fill={def.url('fi-court-rays')} opacity="0.75" />}
      <path d={eave(0)} fill={ink} opacity={0.24 * k} />
      <path d={eave(0.35)} fill={ink} opacity={0.2 * k} />
    </g>
  )
}
