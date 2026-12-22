import { blob, noise, num, pt, samples, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { disc, lerp, line, onTrunk, poly, rand, smooth } from './branching'
import { PALETTE, speck, type Season } from './layout'

/** O que veste a casca do cedro: tapetes de musgo com franja e esporos, líquen em rosetas e os escorridos da chuva. */

// Tapete de musgo em (ângulo, altura): alongado pelos sulcos, de beira rasgada; k encolhe o contorno para as camadas de luz.
type Rug = { deg: number; y: number; w: number; h: number; seed: number }
const RUGS: Rug[] = [
  { deg: -70, y: 516, w: 13, h: 34, seed: 11600 }, { deg: -58, y: 622, w: 20, h: 52, seed: 11640 }, { deg: -34, y: 690, w: 16, h: 40, seed: 11680 },
  { deg: -20, y: 606, w: 8, h: 30, seed: 11720 }, { deg: 2, y: 668, w: 17, h: 46, seed: 11760 }, { deg: 34, y: 698, w: 20, h: 32, seed: 11800 },
  { deg: 54, y: 586, w: 14, h: 58, seed: 11840 }, { deg: -44, y: 560, w: 6, h: 18, seed: 11880 }, { deg: 14, y: 560, w: 7, h: 26, seed: 11920 },
]
const rim = ({ deg, y, w, h, seed }: Rug, k: number, n = 44) => Array.from({ length: n }, (_, j): Pt => {
  const a = (j / n) * 2 * Math.PI
  // Lóbulos largos mais o rasgo miúdo: embaixo as línguas escorrem pelos sulcos.
  const lobe = 0.72 + 0.2 * Math.sin(a * 3 + seed) + 0.14 * Math.sin(a * 5 + seed * 2.3) + 0.2 * noise(seed + j)
  const tongue = Math.sin(a) > 0.3 && j % 5 === 0 ? 1.3 : 1
  return onTrunk(deg + Math.cos(a) * w * lobe * k, y + Math.sin(a) * h * lobe * k * tongue, 0.8)
})
const loop = (ps: Pt[]) => `${smooth([...ps, ps[0]])}Z`
const scatter = ({ deg, y, w, h, seed }: Rug, n: number, from: number, lift = 0) => Array.from({ length: n }, (_, j) => {
  const [a, d] = [noise(seed + from + j) * 2 * Math.PI, Math.sqrt(noise(seed + from + j + 0.4)) * 0.82]
  return onTrunk(deg + (Math.cos(a) * d - lift * 0.25) * w, y + (Math.sin(a) * d - lift * 0.3) * h, 0.8)
})
// Raminho de musgo: haste curta com dois pares de folíolos, que dá o pelo do tapete.
const sprig = ([x, y]: Pt, len: number, seed: number) => {
  const lean = rand(-1.3, 0.7, seed)
  const [tx, ty] = [x + lean, y - len]
  return `M${pt([x, y])}L${pt([tx, ty])}` + [0.35, 0.7].map((t) => `M${pt([x + lean * t - len * 0.32, y - len * t - len * 0.26])}L${pt([x + lean * t, y - len * t])}L${pt([x + lean * t + len * 0.32, y - len * t - len * 0.26])}`).join('')
}
const RUG = {
  shadow: RUGS.map((r) => loop(rim(r, 1.03))).join(''),
  bed: RUGS.map((r) => loop(rim(r, 1))).join(''),
  mid: RUGS.map((r) => loop(rim({ ...r, deg: r.deg - r.w * 0.1, y: r.y - r.h * 0.08 }, 0.74))).join(''),
  sun: RUGS.filter(({ deg }) => deg < 20).map((r) => loop(rim({ ...r, deg: r.deg - r.w * 0.22, y: r.y - r.h * 0.2, seed: r.seed + 7 }, 0.42))).join(''),
  // Franja: os fios da beira apontam para fora e caem.
  fringe: RUGS.flatMap((r) => rim(r, 0.96, 88).map((p, j) => {
    const [cx, cy] = onTrunk(r.deg, r.y)
    const d = Math.hypot(p[0] - cx, p[1] - cy)
    const len = rand(1.6, 4, r.seed + j)
    return `M${pt(p)}l${pt([((p[0] - cx) / d) * len, ((p[1] - cy) / d) * len * 0.7 + 1])}`
  })).join(''),
  dark: RUGS.flatMap((r) => scatter(r, 34, 100).map((p, j) => sprig(p, rand(2.6, 4, r.seed + j), r.seed + j))).join(''),
  lit: RUGS.flatMap((r) => scatter(r, 40, 200, 0.5).map((p, j) => sprig(p, rand(2.4, 4, r.seed + j + 40), r.seed + j + 40))).join(''),
  dew: RUGS.flatMap((r) => scatter(r, 7, 300, 0.9)).map(speck).join(''),
}
// Esporófitos: fios avermelhados com a cápsula inclinada na ponta, em tufos na beira de cima.
const SPORES = RUGS.flatMap((r) => rim(r, 0.8).filter((_, j) => j > 24 && j < 42 && noise(r.seed + j + 60) < 0.34).map(([x, y], j) => {
  const [dx, h] = [rand(-2.6, 2, r.seed + j + 70), rand(5, 9, r.seed + j + 80)]
  return { stalk: `M${pt([x, y])}Q${pt([x, y - h * 0.7])} ${pt([x + dx, y - h])}`, pod: `M${pt([x + dx, y - h])}l${pt([dx < 0 ? -1.2 : 1.2, 0.7])}` }
}))

// Líquen crostoso: crostas miúdas que se juntam numa placa só, gasta no meio e esfarelada em volta.
const PATCHES = [[-66, 62, 8], [-57, 82, 5], [-40, 122, 5], [-72, 176, 7], [-60, 190, 4], [-12, 300, 5], [-20, 314, 3.6], [-68, 306, 7], [-52, 392, 5], [6, 140, 4], [22, 246, 3.6], [-30, 500, 4.6], [-76, 440, 6], [30, 420, 3.6]].map(([deg, y, r], k) => {
  const seed = 12000 + k * 60
  const near = (n: number, spread: number, from: number) => Array.from({ length: n }, (_, q) => {
    const [a, d] = [noise(seed + from + q) * 2 * Math.PI, noise(seed + from + q + 0.5) * spread * r]
    return onTrunk(deg + Math.cos(a) * d * 1.4, y + Math.sin(a) * d * 1.7)
  })
  const crusts = near(6, 0.8, 0)
  return {
    crust: crusts.map((p, q) => blob(p, r * rand(0.22, 0.42, seed + q), r * rand(0.3, 0.6, seed + q + 8), seed + q * 5, 0.9)).join(''),
    worn: crusts.slice(0, 4).map((p, q) => blob(p, r * 0.16, r * 0.24, seed + q * 5 + 2, 0.9)).join(''),
    crumbs: near(16, 1.5, 20).map(speck).join(''),
    pale: near(12, 0.9, 40).map(speck).join(''),
  }
})
const LICHEN = (['crust', 'worn', 'crumbs', 'pale'] as const).map((key) => PATCHES.map((p) => p[key]).join(''))

// Escorridos: a água desce das cicatrizes e da corda e escurece a casca em línguas que afinam.
const STAINS = [[-22, 232, 74, 3.4], [-14, 236, 48, 1.8], [30, 352, 60, 3], [-44, 548, 46, 2.6], [-34, 462, 70, 2.6], [-6, 470, 92, 3.2], [20, 464, 54, 2], [-64, 60, 90, 2.6]].map(([deg, y0, len, w], k) => {
  const side = (dir: number) => samples(8).map((t) => onTrunk(deg + 1.6 * Math.sin(t * 5 + k) + dir * w * (1 - t) ** 0.6 * rand(0.7, 1.2, 12500 + k * 9 + t * 8), y0 + len * t))
  return poly([...side(-1), ...side(1).reverse()])
}).join('')

export function MossRugs({ s }: { s: Season }) {
  const [moss, light] = [PALETTE.moss[s], PALETTE.light[s]]
  return (
    <g>
      <path d={RUG.shadow} transform="translate(1.8 2.6)" fill="#120C14" opacity="0.5" />
      <path d={RUG.fringe} stroke={shade(moss, 0.42)} strokeWidth="1.1" />
      <path d={RUG.bed} fill={shade(moss, 0.42)} />
      <path d={RUG.mid} fill={shade(moss, 0.55)} />
      <path d={RUG.sun} fill={shade(moss, 0.7)} />
      <path d={RUG.dark} stroke={shade(moss, 0.3)} strokeWidth="0.7" />
      <path d={RUG.lit} stroke={mix(moss, light, 0.12)} strokeWidth="0.65" />
      <path d={RUG.dew} stroke={mix(moss, light, 0.6)} strokeWidth="1.1" />
      {s !== 3 && <path d={SPORES.map((p) => p.stalk).join('')} stroke={s ? '#8A5A32' : '#A8542E'} strokeWidth="0.5" />}
      {s !== 3 && <path d={SPORES.map((p) => p.pod).join('')} stroke={s ? '#6E4A28' : '#B8AC4A'} strokeWidth="1.5" />}
    </g>
  )
}
export function Lichen({ bark }: { bark: string }) {
  const [crust, worn, crumbs, pale] = LICHEN
  return (
    <g>
      <path d={STAINS} fill="#120C14" opacity="0.34" />
      <path d={crust} transform="translate(0.8 1.1)" fill={shade(bark, 0.3)} opacity="0.7" />
      <path d={crumbs} stroke={mix('#A9BC9E', bark, 0.5)} strokeWidth="1.2" />
      <path d={crust} fill={mix('#A9BC9E', bark, 0.46)} />
      <path d={worn} fill={mix('#7C8874', bark, 0.6)} />
      <path d={pale} stroke={mix('#CEDABE', bark, 0.34)} strokeWidth="0.9" />
    </g>
  )
}

// Bolota de carvalho (kashi) no chão: a noz lustrosa, a cúpula de escamas e o cabinho.
export const acorn = ([x, y]: Pt, k: number, deg: number) => {
  const [c, q] = [Math.cos((deg * Math.PI) / 180) * k, Math.sin((deg * Math.PI) / 180) * k]
  const p = (u: number, v: number): Pt => [x + u * c - v * q, y + u * q + v * c]
  return {
    nut: `M${pt(p(-1, -2))}C${pt(p(3, -2.4))} ${pt(p(5, -1))} ${pt(p(5.6, 0))}C${pt(p(5, 1))} ${pt(p(3, 2.4))} ${pt(p(-1, 2))}Z`,
    cup: `M${pt(p(0.6, -2.6))}Q${pt(p(1.2, 0))} ${pt(p(0.6, 2.6))}Q${pt(p(-3, 2.6))} ${pt(p(-3, 0))}Q${pt(p(-3, -2.6))} ${pt(p(0.6, -2.6))}Z`,
    rings: [-1.6, -0.4].map((u) => line([p(u, -2), p(u + 0.4, 0), p(u, 2)])).join('') + line([p(-3, 0), p(-4.6, 0.6)]),
    shine: line([p(1.8, -1), p(3.8, -0.7)]),
    cast: disc([x + k * 1.6, y + 2.4 * k], 4 * k, 0.4),
  }
}
export const twig = ([x, y]: Pt, len: number, seed: number) => {
  const slope = rand(-0.25, 0.25, seed)
  const at = (t: number, dy = 0): Pt => [x + len * t, y + len * slope * t + dy]
  return line([at(0), at(lerp(0.4, 0.6, noise(seed + 1)), -1), at(1)]) + `M${pt(at(0.45, -0.8))}l${num(len * 0.2)} ${num(-len * 0.14)}`
}
