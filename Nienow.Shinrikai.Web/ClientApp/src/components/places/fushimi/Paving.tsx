import { blob, noise, num, pt, shade } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { face, field, GATE, p3, PALETTE, px, SNOW, SNOW_SHADE, speck, STAIR, W, type P3, type Season } from './layout'
import { Puddles } from './Reflection'
import { stoneTones } from './stone'

/** O calçamento de granito: lajes com cor, desgaste e quinas próprias, e o que a estação deixa por cima. */
const EDGE = 1.5
type Slab = { p: P3[]; tone: number; z: number; x: number; w: number; d: number; seed: number }
// Largura de cada laje na fiada: três lajes grandes no caminho do portão, entre as guias, e as dos lados sem medida certa.
const PATH = 2.4
const row = (j: number) => {
  const step = (x: number, stop: number, dir: number, k: number): number[] => (dir * (stop - x) <= 0 ? [x] : [x, ...step(x + dir * (1.05 + noise(j * 41 + k * 7 + 21000) * 1.35), stop, dir, k + 1)])
  const wobble = (k: number) => (noise(j * 9 + k + 21500) - 0.5) * 0.7
  const [l, r] = [GATE.x - PATH, GATE.x + PATH]
  return [step(l - 0.16, -27, -1, 0).reverse(), [l, l + 1.6 + wobble(0), l + 3.2 + wobble(1), r], step(r + 0.16, EDGE, 1, 20)]
}
const SLABS = Array.from({ length: 54 }, (_, j) => row(j).flatMap((cuts, part) => cuts.slice(1).map((right, i): Slab => {
  const seed = j * 40 + part * 14 + i + 500
  const z0 = 6.2 + j * 0.7 + (j ** 1.2) * 0.02
  const z1 = Math.min(STAIR.z1, z0 + 0.688 + (j ** 0.2) * 0.02)
  // Junta de 1 a 3 cm; uma ou outra se abriu.
  const gap = 0.006 + noise(seed + 0.3) ** 3 * 0.022
  const [x0, x1] = [cuts[i] + gap, Math.min(EDGE, right - gap)]
  // Quinas lascadas numa laje em cada cinco: o canto vira um corte.
  const cut = noise(seed + 0.7) < 0.2 ? 0.05 + noise(seed + 0.8) * 0.13 : 0
  const p: P3[] = cut
    ? [[x0, 0, z0], [x1 - cut * 1.4, 0, z0], [x1, 0, z0 + cut], [x1, 0, z1], [x0, 0, z1]]
    : [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]]
  // A cor varia por laje e, mais de leve, em manchas largas.
  const tone = Math.min(5, Math.floor((noise(seed + 0.5) * 0.7 + field(x0 / 5, z0 / 4, 520) * 0.3) * 6.6))
  return { p, tone, z: (z0 + z1) / 2, x: (x0 + x1) / 2, w: x1 - x0, d: z1 - z0, seed }
}))).flat().filter((c) => c.w > 0.1 && c.p[0][2] < STAIR.z1)
const TONES = [0, 1, 2, 3, 4, 5].map((t) => SLABS.filter((c) => c.tone === t).map((c) => face(c.p)).join(''))

// Mancha pousada no chão, com o achatamento da perspectiva.
const patch = ([x, , z]: P3, rx: number, rz: number, seed: number, jag = 0.5) => {
  const [c, u] = [p3([x, 0, z]), px(z)]
  return blob(c, rx * u, (rz * u * 2.6) / z, seed, jag)
}
const seg = (a: P3, b: P3) => `M${pt(p3(a))}L${pt(p3(b))}`
const NEAR = SLABS.filter((c) => c.z < 25)
// Aresta do lado do sol acesa, a de cá e a da direita na sombra da junta.
const LIT_EDGES = NEAR.map(({ p }) => seg(p[p.length - 1], p[p.length - 2]) + seg(p[0], p[p.length - 1])).join('')
const DARK_EDGES = NEAR.map(({ p }) => seg(p[0], p[1])).join('')
// Na junta em pé a sombra não corre a altura toda: a argamassa enche um pedaço e a sujeira risca o resto.
const JOINTS = NEAR.map(({ p, seed }) => {
  const [a, b, t] = [p[p.length - 3], p[p.length - 2], noise(seed + 21700) * 0.5]
  const z = (k: number) => a[2] + (b[2] - a[2]) * k
  return seg([a[0], 0, z(t)], [a[0], 0, z(t + 0.35 + noise(seed + 21701) * 0.3)])
}).join('')
// Guias do caminho: pedras compridas e estreitas, assentadas de topo.
const BORDER = [-PATH - 0.16, PATH].flatMap((x, side) => Array.from({ length: 26 }, (_, k) => {
  const z = 6.6 + k * 1.17
  const [l, r, z0, z1] = [GATE.x + x + 0.012, GATE.x + x + 0.148, z + 0.015, Math.min(STAIR.z0, z + 1.15)]
  return { d: face([[l, 0, z0], [r, 0, z0], [r, 0, z1], [l, 0, z1]]), lit: seg([l, 0, z0], [l, 0, z1]), dark: seg([r, 0, z0], [r, 0, z1]), tone: Math.floor(noise(k + side * 40 + 21800) * 3) }
}))
// Veios claros de quartzo que atravessam a laje e morrem na junta, com um fio que se solta.
const VEINS = NEAR.filter((c) => c.z < 20 && noise(c.seed + 22000) < 0.17).map(({ x, z, w, d, seed }) => {
  const p = (u: number, v: number) => pt(p3([x + u * w, 0, z + v * d]))
  const [a, b, bow] = [noise(seed + 22001) * 0.5 - 0.45, noise(seed + 22002) * 0.5 - 0.05, noise(seed + 22003) * 0.3 - 0.15]
  return `M${p(a, -0.5)}C${p(a + bow, -0.2)} ${p(b - bow, 0.1)} ${p(b, 0.5)}M${p((a + b) / 2, 0)}Q${p((a + b) / 2 + 0.12, 0.1)} ${p((a + b) / 2 + 0.24, 0.06 + bow)}`
}).join('')
// Ferrugem que sangra dos minerais e a poeira clara encostada na junta.
const RUST = NEAR.filter((c) => noise(c.seed + 22100) < 0.09).map((c) => patch([c.x + (noise(c.seed + 22101) - 0.5) * c.w * 0.5, 0, c.z], c.w * 0.16, c.d * 0.2, c.seed + 22102, 0.9)).join('')
const DUST = NEAR.filter((c) => noise(c.seed + 22200) < 0.3).map(({ p, w, seed }) => patch([p[0][0] + w * (0.25 + noise(seed + 22201) * 0.5), 0, p[0][2] + 0.05], w * 0.22, 0.035, seed + 22202, 0.7)).join('')
// O meio da laje, polido pelos pés, clareia; outras guardam mancha de água.
const WORN = SLABS.filter((c) => c.z < 30 && noise(c.seed + 2) < 0.5).map((c) => patch([c.x, 0, c.z], c.w * 0.36, c.d * 0.34, c.seed)).join('')
const STAINS = SLABS.filter((c) => c.z < 30 && noise(c.seed + 3) < 0.16).map((c) => patch([c.x + noise(c.seed + 4) - 0.5, 0, c.z], c.w * (0.2 + noise(c.seed + 5) * 0.3), c.d * 0.4, c.seed + 9, 0.8)).join('')
const CRACKS = NEAR.filter((c) => c.z < 15 && noise(c.seed + 6) < 0.1).map(({ x, z, w, d, seed }) => {
  const side = noise(seed + 7) < 0.5 ? 1 : -1
  return `M${[-0.5, -0.2, 0.05, 0.3, 0.5].map((t, k) => pt(p3([x + side * w * (t * 0.5 + (noise(seed + k + 8) - 0.5) * 0.12), 0, z + d * t]))).join('L')}`
}).join('')
const scatter = (n: number, seed: number, z0: number, z1: number) => Array.from({ length: n }, (_, k) => speck(p3([-14 + noise(k + seed) * 15, 0, z0 + noise(k + seed + 0.5) ** 1.5 * (z1 - z0)]))).join('')
const GRAIN = [scatter(620, 5600, 6.6, 15), scatter(460, 6300, 6.6, 15), scatter(380, 6900, 13, 30)]
// Musgo nas juntas, mais perto do canteiro e da cerca viva, onde ninguém pisa.
const JOINT_MOSS = NEAR.filter((c) => noise(c.seed + 11) < (c.x < -9 || c.x > -1.4 ? 0.62 : 0.13)).map((c) => {
  const [a, b] = [c.p[0], c.p[1]]
  return [0, 1, 2].map((k) => patch([a[0] + (b[0] - a[0]) * (noise(c.seed + 12) * 0.7 + k * 0.13), 0, a[2]], 0.09 + noise(c.seed + k + 13) * 0.14, 0.035 + noise(c.seed + k + 16) * 0.04, c.seed + k * 13, 0.9)).join('')
}).join('')

// No inverno a copa está nua: só a sombra dos galhos.
const BRANCH_SHADE = Array.from({ length: 13 }, (_, k) => {
  const [x, z, a] = [-16.5 + noise(k + 7700) * 3, 17 + k * 1.1, 0.5 + noise(k + 7701) * 0.6]
  const node = (t: number): P3 => [x + t * 5.6, 0, z - t * a * 3 + Math.sin(t * 5 + k) * 0.4]
  return `M${[0, 0.25, 0.5, 0.75, 1].map((t) => pt(p3(node(t)))).join('L')}` + [0.35, 0.6, 0.8].map((t, i) => {
    const [bx, , bz] = node(t)
    return seg([bx, 0, bz], [bx + 1.3, 0, bz + (i % 2 ? 1.1 : -1.2)])
  }).join('')
}).join('')

// Folhas (ou pétalas) assentadas: juntam-se nas juntas e do lado das árvores.
function litter(n: number, seed: number, r: number) {
  return Array.from({ length: n }, (_, k) => {
    const c = SLABS[Math.floor(noise(k + seed) * SLABS.length)]
    const drift = noise(k + seed + 0.2) ** 2.4
    const p: P3 = [-17 + drift * 17 + noise(k + seed + 0.6) * 1.6, 0, c.p[0][2] + (noise(k + seed + 0.4) < 0.6 ? 0.04 : noise(k + seed + 0.8) * 0.6)]
    const [[x, y], u] = [p3(p), Math.max(1.3, px(p[2]) * r)]
    const a = noise(k + seed + 0.9) * 6
    return `M${num(x - u * Math.cos(a))} ${num(y - u * 0.4 * Math.sin(a))}Q${num(x)} ${num(y - u * 0.7)} ${num(x + u * Math.cos(a))} ${num(y + u * 0.4 * Math.sin(a))}Q${num(x)} ${num(y + u * 0.3)} ${num(x - u * Math.cos(a))} ${num(y - u * 0.4 * Math.sin(a))}Z`
  }).join('')
}

/** Verão: a água do uchimizu, que se joga no calçamento para refrescar e seca pelas beiradas. */
const SPLASHES = Array.from({ length: 9 }, (_, k): [P3, number, number] => [[-6.4 + (k % 3) * 1.5 + noise(k + 8900), 0, 22.4 + Math.floor(k / 3) * 1.9], 0.7 + noise(k + 8901) * 0.5, 0.6])
const WET = SPLASHES.map(([c, rx, rz], k) => patch(c, rx, rz, 9000 + k * 13, 0.9)).join('')
const DROPS = Array.from({ length: 50 }, (_, k) => patch([-7 + noise(k + 9200) * 5.4, 0, 21 + noise(k + 9201) * 7], 0.05 + noise(k + 9202) * 0.08, 0.1, 9300 + k * 13, 0.3)).join('')

/** Inverno: neve pisada, varrida pela miko no eixo do portão, com a borda derretendo sobre o granito molhado. */
const CLEARED = { half: 2.5, near: 14 }
const bank = (side: number, extra: number) => Array.from({ length: 34 }, (_, k): P3 => {
  const z = STAIR.z0 - 0.4 - ((STAIR.z0 - CLEARED.near) * k) / 33
  return [GATE.x + side * (CLEARED.half + extra) + (noise(k * 1.7 + side * 40 + 9700) - 0.5) * 1.1 + (field(k / 5, side, 9750) - 0.5) * 1.8, 0, z]
})
const snowField = (extra: number) => {
  const right = bank(1, extra).map((p) => pt(p3(p)))
  const left = bank(-1, extra).map((p) => pt(p3(p)))
  return `M${pt(p3([EDGE, 0, STAIR.z0 - 0.3]))}L${right.join('L')}L${pt(p3([GATE.x + 1, 0, 12.6 + extra]))}L-20 ${num(p3([0, 0, 12 + extra])[1])}L-20 740L900 740L${pt(p3([EDGE, 0, 10]))}ZM-20 484L${left.join('L')}L-20 ${num(p3([0, 0, 14.4 - extra])[1])}Z`
}
const THAW: [P3, number, number][] = Array.from({ length: 16 }, (_, k) => [[-6.4 + noise(k + 9800) * 6.6, 0, 9 + noise(k + 9801) ** 1.3 * 22], 0.25 + noise(k + 9802) * 0.6, 0.25 + noise(k + 9803) * 0.35])
const thaw = (k: number) => THAW.map(([c, rx, rz], i) => patch(c, rx * k, rz * k, 9900 + i * 13, 0.8)).join('')
type Track = { from: P3; to: P3; n: number; size: number; gap: number }
const TRACKS: Track[] = [
  { from: [-1.2, 0, 9], to: [-6.6, 0, 27], n: 34, size: 0.15, gap: 0.13 },
  { from: [-5.2, 0, 8.6], to: [-3.4, 0, 26], n: 30, size: 0.13, gap: 0.11 },
  { from: [-0.9, 0, 17.4], to: [-3.6, 0, 11], n: 40, size: 0.045, gap: 0.05 },
]
const prints = (dx: number, dz: number, k: number) => TRACKS.flatMap(({ from, to, n, size, gap }, i) => Array.from({ length: n }, (_, j) => {
  const t = j / (n - 1)
  const side = j % 2 ? 1 : -1
  return patch([from[0] + (to[0] - from[0]) * t + Math.sin(t * 5 + i) * 0.5 + side * gap + dx * size, 0, from[2] + (to[2] - from[2]) * t + dz * size], size * 0.5 * k, size * 1.1 * k, 10200 + i * 500 + j * 13, 0.25)
})).join('')
// Leiva que a vassoura deixa na beira do caminho limpo.
const RIDGE = [1, -1].flatMap((side) => bank(side, 0.14).map(([x, , z], k) => ({ c: [x, 0, z] as P3, r: 0.32 + noise(k + side * 30 + 11600) * 0.3, seed: 11700 + k * 13 + side * 700 }))).sort((a, b) => b.c[2] - a.c[2])
const ridge = (k: number, dx: number, up: number) => RIDGE.map(({ c: [x, , z], r, seed }) => blob(p3([x + dx, up * r, z]), r * k * px(z), r * k * 0.3 * px(z), seed, 0.4)).join('')
const SNOW_DUNES = Array.from({ length: 40 }, (_, k) => patch([-14 + noise(k + 11000) * 15, 0, 8 + noise(k + 11001) ** 1.4 * 28], 0.7 + noise(k + 11002) * 1.3, 0.2 + noise(k + 11003) * 0.3, 11100 + k * 13, 0.6)).join('')
const Snow = ({ s }: { s: Season }) => (
  <g>
    <path d={face([[GATE.x - 4, 0, 36.8], [GATE.x + 4, 0, 36.8], [GATE.x + 4, 0, 12], [GATE.x - 4, 0, 12]])} fill={PALETTE.stoneDark[s]} opacity="0.3" />
    <path d={snowField(-0.3) + thaw(1)} fillRule="evenodd" fill={PALETTE.stoneDark[s]} opacity="0.35" />
    <path d={snowField(-0.12) + thaw(0.9)} fillRule="evenodd" fill={SNOW_SHADE} />
    <path d={snowField(0) + thaw(1.04)} fillRule="evenodd" fill={SNOW} />
    <path d={LIT_EDGES} fill="none" stroke={SNOW_SHADE} strokeWidth="1.4" opacity="0.4" />
    <path d={SNOW_DUNES} fill={SNOW_SHADE} opacity="0.34" />
    <path d={ridge(1, 0.12, 0)} fill={mix(SNOW_SHADE, '#7E90B4', 0.3)} />
    <path d={ridge(0.96, 0, 0.12)} fill={SNOW_SHADE} />
    <path d={ridge(0.72, -0.08, 0.22)} fill={SNOW} />
    <path d={prints(0, 0, 1)} fill={mix(SNOW_SHADE, '#7E90B4', 0.45)} />
    <path d={prints(0.12, -0.3, 0.72)} fill={SNOW_SHADE} />
    <path d={BRANCH_SHADE} fill="none" stroke="#6E7EA4" strokeWidth="2.6" strokeLinecap="round" opacity="0.22" />
  </g>
)

export function Paving({ s }: { s: Season }) {
  const t = stoneTones(s)
  const base = PALETTE.gravel[s]
  const hue = [t.shade, t.half, t.base, t.lit, mix(PALETTE.moss[s], base, 0.7), mix(t.shade, base, 0.6)]
  const near = s === 2 ? ['#A62E18', '#D8521E', '#EE9A34', '#C87A2A'] : []
  return (
    <g strokeLinecap="round">
      <path d={`M0 482H${W}V720H0Z`} fill={mix(shade(base, 0.8), t.shade, 0.55)} />
      {TONES.map((d, k) => <path key={hue[k] + k} d={d} fill={mix(shade(base, [0.9, 0.95, 1, 1.05, 0.97, 0.92][k]), hue[k], 0.22)} />)}
      {/* Faixa do meio (o caminho do portão), de lajes mais claras e gastas, com as guias dos lados. */}
      <path d={face([[GATE.x - 2.4, 0, STAIR.z0], [GATE.x + 2.4, 0, STAIR.z0], [GATE.x + 2.4, 0, 8], [GATE.x - 2.4, 0, 8]])} fill={t.lit} opacity="0.3" />
      <path d={face([[GATE.x - 0.9, 0, STAIR.z0], [GATE.x + 0.9, 0, STAIR.z0], [GATE.x + 1.1, 0, 8], [GATE.x - 1.1, 0, 8]])} fill={t.lit} opacity="0.2" />
      {[t.half, mix(t.half, t.shade, 0.5), mix(t.base, t.half, 0.5)].map((ink, k) => <path key={ink} d={BORDER.filter((b) => b.tone === k).map((b) => b.d).join('')} fill={ink} />)}
      <path d={BORDER.map((b) => b.lit).join('')} fill="none" stroke={t.lit} strokeWidth="1" opacity="0.8" />
      <path d={BORDER.map((b) => b.dark).join('')} fill="none" stroke={t.pit} strokeWidth="0.9" opacity="0.5" />
      <path d={WORN} fill={t.lit} opacity="0.3" />
      <path d={STAINS} fill={t.deep} opacity="0.13" />
      <path d={RUST} fill="#A8683C" opacity="0.14" />
      <path d={DUST} fill={mix(base, t.lit, 0.6)} opacity="0.6" />
      <path d={VEINS} fill="none" stroke={mix(t.lit, '#FFFFFF', 0.4)} strokeWidth="1.5" opacity="0.6" />
      <path d={JOINTS} fill="none" stroke={t.pit} strokeWidth="1.1" opacity="0.5" />
      <path d={LIT_EDGES} fill="none" stroke={t.lit} strokeWidth="1" opacity="0.55" />
      <path d={DARK_EDGES} fill="none" stroke={t.pit} strokeWidth="0.9" opacity="0.4" />
      <path d={GRAIN[0]} stroke={t.deep} strokeWidth="1.3" opacity="0.36" />
      <path d={GRAIN[1]} stroke={t.lit} strokeWidth="1.4" opacity="0.8" />
      <path d={GRAIN[2]} stroke={t.deep} strokeWidth="0.9" opacity="0.32" />
      <path d={CRACKS} fill="none" stroke={t.lit} strokeWidth="1.2" opacity="0.7" transform="translate(0.8 0.9)" />
      <path d={CRACKS} fill="none" stroke={t.pit} strokeWidth="1" opacity="0.75" />
      <path d={JOINT_MOSS} fill={mix(PALETTE.moss[s], t.deep, 0.35)} opacity={s === 3 ? 0.3 : 0.8} />
      {s === 1 && (
        <g>
          <path d={WET + DROPS} fill={t.deep} opacity="0.26" />
          <path d={SPLASHES.map(([[x, y, z], rx, rz], k) => patch([x + 0.1, y, z], rx * 0.6, rz * 0.5, 9000 + k * 13, 0.9)).join('')} fill={mix('#A8CCE8', t.deep, 0.35)} opacity="0.3" />
        </g>
      )}
      {s === 0 && <Puddles s={s} />}
      {s === 0 && ['#F6C6D4', '#FFE6EC'].map((ink, k) => <path key={ink} d={litter(170, 8100 + k * 400, 0.05)} fill={ink} opacity="0.95" />)}
      {near.map((ink, k) => <path key={ink} d={litter(150, 8100 + k * 400, 0.09)} fill={ink} />)}
      {/* Outono: a quina de cada laje apanha o sol baixo. */}
      {s === 2 && <path d={LIT_EDGES} fill="none" stroke="#FFE2A0" strokeWidth="1.3" opacity="0.7" />}
      {s === 3 && <Snow s={s} />}
    </g>
  )
}
