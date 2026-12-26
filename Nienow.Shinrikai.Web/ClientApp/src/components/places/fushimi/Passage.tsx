import { samples, shade, useDef, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { box, draw, drift, along, lerp, line, local, many, R, range, trace } from './romonDraw'
import { on, PALETTE, SNOW, type Season } from './layout'
import { oval } from './Trees'

/**
 * O vão do meio em profundidade: o olho está à direita do eixo e na altura do piso, então se vê a parede da esquerda
 * com a folha da porta aberta, o forro por baixo e, pela saída, o gehaiden do outro lado do pátio de cima.
 */
const HALF = 1.48
const FLOOR = 0.34
const CEIL = 3.98
const REAR = 48.9
const near = (x: number, y: number) => R(x, y)
const rear = (x: number, y: number) => R(x, y, REAR)
const at = (x: number, y: number, k: number) => R(x, y, lerp(46, REAR, k))
const wallQuad = (k0: number, k1: number, y0: number, y1: number) => poly([at(-HALF, y0, k0), at(-HALF, y0, k1), at(-HALF, y1, k1), at(-HALF, y1, k0)])
const TUNNEL = {
  wall: wallQuad(0, 1, FLOOR, CEIL),
  door: wallQuad(0.14, 0.94, FLOOR + 0.06, 3.5),
  panels: many([[0.5, 1.25], [1.4, 2.3], [2.45, 3.35]], ([a, b]) => wallQuad(0.24, 0.5, a, b) + wallQuad(0.58, 0.84, a, b)),
  straps: many([1.32, 2.38], (y) => wallQuad(0.14, 0.94, y - 0.05, y + 0.05)),
  studs: many([1.32, 2.38], (y) => many([0.24, 0.54, 0.84], (k) => oval(at(-HALF, y, k), 0.7, 1))),
  ceiling: poly([near(-HALF, CEIL), near(HALF, CEIL), rear(HALF, CEIL), rear(-HALF, CEIL)]),
  joists: many(samples(12), (t) => seg(near(lerp(-HALF, HALF, t), CEIL), rear(lerp(-HALF, HALF, t), CEIL))),
  rearBeam: poly([rear(-HALF, 3.62), rear(HALF, 3.62), rear(HALF, CEIL), rear(-HALF, CEIL)]),
  rearBeamLight: seg(rear(-HALF, 3.66), rear(HALF, 3.66)),
  rearPost: poly([rear(-HALF, FLOOR), rear(-HALF + 0.24, FLOOR), rear(-HALF + 0.24, 3.62), rear(-HALF, 3.62)]),
}

// Gehaiden, já em tela de R: base, colunas, cortina e o telhado visto de baixo, com as lanternas no beiral.
const POSTS = [-0.76, 0.76, 1.56]
const HALL_EAVE = along(R(-1.5, 2.84), R(1.6, 2.84), 12)
export const LANTERN_XS = [-0.5, 0, 0.5]
function Gehaiden({ s }: { s: Season }) {
  const def = useDef()
  const [red, light, dark, gold] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s], PALETTE.gold[s]]
  // Cortina roxa recolhida ao meio por cordões, com as flores brancas do santuário.
  const curtain = draw(local(0, 2.5), 'M', [-1.5, 0], 'L', [1.5, 0], 'L', [1.5, -0.24], 'Q', [1.1, -0.3], [0.76, -0.12], 'Q', [0.4, -0.42], [0, -0.3], 'Q', [-0.4, -0.42], [-0.76, -0.12], 'Q', [-1.1, -0.3], [-1.5, -0.24], 'Z')
  return (
    <g>
      <path d={box(-1.5, 1.6, 0.3, 4)} fill={mix(PALETTE.air[s], PALETTE.light[s], 0.4)} />
      <path d={poly([R(-1.5, 3.02), R(1.6, 3.02), R(1.6, 4), R(-1.5, 4)])} fill={PALETTE.bark[s]} />
      <path d={many([3.16, 3.3, 3.44, 3.58], (y) => line(-1.5, y, 1.6, y))} fill="none" stroke={PALETTE.barkDark[s]} strokeWidth="0.6" opacity="0.6" />
      <path d={box(-1.5, 1.6, 2.86, 3.04)} fill={PALETTE.barkDark[s]} />
      <path d={drift(along(R(-1.5, 3.02), R(1.6, 3.02), 12), 6, 5210)} fill={SNOW} opacity={on(s, 3)} />
      <path d={box(-1.5, 1.6, 0.98, 2.6)} fill={def.url('fi-gate-inside')} />
      {/* Lá dentro, as persianas douradas e o espelho sobre o altar. */}
      <path d={box(-0.6, 0.6, 1.36, 2.3)} fill={shade(gold, 0.62)} />
      <path d={many(range(1.42, 2.26, 0.084), (y) => line(-0.6, y, 0.6, y))} fill="none" stroke="#3A2010" strokeWidth="0.45" opacity="0.7" />
      <path d={box(-0.6, -0.54, 1.36, 2.3) + box(0.54, 0.6, 1.36, 2.3) + box(-0.03, 0.03, 1.36, 2.3)} fill="#5E2A5A" />
      <path d={box(-0.28, 0.28, 1.1, 1.3) + box(-0.2, 0.2, 1.3, 1.38)} fill="#8E5A2C" />
      <path d={oval(R(0, 1.58), 3, 3)} fill={gold} />
      <path d={oval(R(-0.02, 1.6), 1.9, 1.9)} fill="#FFF8E0" />
      <path d={curtain} fill="#5C3A70" />
      <path d={many([-1.1, -0.38, 0.38, 1.1], (x) => oval(R(x, 2.36), 1.1, 1.1))} fill="#F2ECDD" />
      <path d={many(POSTS, (x) => box(x - 0.1, x + 0.1, 0.94, 2.72))} fill={red} />
      <path d={many(POSTS, (x) => box(x - 0.07, x - 0.02, 0.94, 2.72))} fill={light} />
      <path d={many(POSTS, (x) => box(x + 0.04, x + 0.1, 0.94, 2.72))} fill={dark} />
      <path d={box(-1.5, 1.6, 2.52, 2.68)} fill={red} />
      <path d={many(POSTS, (x) => box(x - 0.13, x + 0.13, 2.54, 2.66))} fill={gold} />
      <path d={box(-1.5, 1.6, 2.68, 2.88)} fill={shade(dark, 0.7)} />
      <path d={many(range(-1.45, 1.55, 0.15), (x) => box(x - 0.035, x + 0.035, 2.76, 2.85))} fill={gold} />
      <path d={trace(HALL_EAVE)} fill="none" stroke={red} strokeWidth="1" />
      {/* Varanda e a escada do gehaiden. */}
      <path d={box(-1.5, 1.6, 0.86, 1)} fill={mix(PALETTE.trunk[s], light, 0.35)} />
      <path d={box(-1.5, 1.6, 0.3, 0.86)} fill="#2A1614" />
      <path d={many(range(-1.3, 1.5, 0.35), (x) => box(x - 0.04, x + 0.04, 0.3, 0.86))} fill={dark} />
      <path d={many([-1, 1], (d) => line(d * 0.72, 1.34, d * 1.6, 1.34) + line(d * 0.72, 1.18, d * 1.6, 1.18) + line(d * 0.72, 1, d * 0.72, 1.42))} fill="none" stroke={red} strokeWidth="0.9" />
      <path d={many([0, 1, 2, 3], (k) => box(-0.62, 0.62, 0.34 + k * 0.14, 0.44 + k * 0.14))} fill={mix(PALETTE.trunk[s], PALETTE.light[s], 0.4)} />
      <path d={many([0, 1, 2, 3], (k) => line(-0.62, 0.34 + k * 0.14, 0.62, 0.34 + k * 0.14))} fill="none" stroke="#2A1614" strokeWidth="0.7" />
    </g>
  )
}

/** Lanterna pendente de bronze (tsuri-dōrō): argola, chapéu, corpo de treliça aceso e o pingente. */
const hung = ([x, y]: Pt) => {
  const f = local(x, y)
  return {
    chain: draw(f, 'M', [0, 0.27], 'L', [0, 0.66]),
    metal: draw(f, 'M', [-0.17, 0.12], 'Q', [-0.06, 0.16], [-0.04, 0.27], 'L', [0.04, 0.27], 'Q', [0.06, 0.16], [0.17, 0.12], 'Z') + draw(f, 'M', [-0.13, -0.15], 'L', [0.13, -0.15], 'L', [0.07, -0.23], 'L', [-0.07, -0.23], 'Z'),
    glow: draw(f, 'M', [-0.11, 0.12], 'L', [0.11, 0.12], 'L', [0.1, -0.15], 'L', [-0.1, -0.15], 'Z'),
    grid: draw(f, 'M', [-0.04, 0.12], 'L', [-0.04, -0.15], 'M', [0.04, 0.12], 'L', [0.04, -0.15], 'M', [-0.1, 0], 'L', [0.1, 0]),
  }
}
export const lanterns = (at: Pt[]) => {
  const all = at.map(hung)
  const part = (key: keyof ReturnType<typeof hung>) => all.map((h) => h[key]).join('')
  return { chain: part('chain'), metal: part('metal'), glow: part('glow'), grid: part('grid') }
}
const HUNG = lanterns(LANTERN_XS.map((x): Pt => [x, 2.2]))
export const HungLanterns = ({ s, lamps }: { s: Season; lamps: ReturnType<typeof lanterns> }) => (
  <g>
    <path d={lamps.chain} fill="none" stroke="#1E1410" strokeWidth="0.6" />
    <path d={lamps.glow} fill="#FFE2A0" />
    <path d={lamps.grid} fill="none" stroke="#8A5A24" strokeWidth="0.5" />
    <path d={lamps.metal} fill="#4A3A24" stroke={PALETTE.gold[s]} strokeWidth="0.4" />
  </g>
)

export function Passage({ s }: { s: Season }) {
  const def = useDef()
  const [red, dark, gold] = [PALETTE.vermilion[s], PALETTE.vermilionDark[s], PALETTE.gold[s]]
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-gate-lamp')}>
          <stop offset="0" stopColor="#FFD27A" />
          <stop offset="1" stopColor="#FFC060" stopOpacity="0" />
        </radialGradient>
        <clipPath id={def.id('fi-gate-opening')}>
          <path d={box(-HALF - 0.05, HALF + 0.05, FLOOR, CEIL)} />
        </clipPath>
      </defs>
      <g clipPath={def.url('fi-gate-opening')}>
        <Gehaiden s={s} />
        <g>
          {LANTERN_XS.map((x) => <path key={x} d={oval(R(x, 2.2), 11, 12)} fill={def.url('fi-gate-lamp')} opacity={[0.45, 0.4, 0.75, 0.7][s]} />)}
          <HungLanterns s={s} lamps={HUNG} />
        </g>
        <path d={TUNNEL.wall} fill={shade(dark, 0.62)} />
        <path d={TUNNEL.door} fill={shade(red, 0.5)} />
        <path d={TUNNEL.panels} fill={shade(dark, 0.4)} />
        <path d={TUNNEL.straps} fill={shade(gold, 0.75)} />
        <path d={TUNNEL.studs} fill="#FFE8A8" />
        <path d={TUNNEL.rearPost} fill={shade(red, 0.62)} />
        <path d={TUNNEL.rearBeam} fill={shade(red, 0.56)} />
        <path d={TUNNEL.rearBeamLight} stroke={shade(red, 0.9)} strokeWidth="0.9" />
        <path d={TUNNEL.ceiling} fill="#2A100E" />
        <path d={TUNNEL.joists} fill="none" stroke={shade(red, 0.55)} strokeWidth="1.2" />
        {/* Claridade do pátio de cima que entra pela saída e lambe o piso. */}
        <path d={box(-HALF, HALF, FLOOR, FLOOR + 0.07)} fill={PALETTE.light[s]} opacity="0.5" />
        <path d={box(-HALF, HALF, 3, CEIL)} fill={def.url('fi-gate-under')} />
      </g>
    </g>
  )
}

/*
 * Shimenawa de palha: grossa no meio e fina nas amarras, torcida para a esquerda, com as borlas (shimenoko) e as tiras
 * de papel (shide) dobradas em ziguezague.
 */
const ropeAt = (t: number): Pt => R(lerp(-1.72, 1.72, t), 3.92 - 0.46 * (1 - (2 * t - 1) ** 2))
// A última volta da palha passa um pouco da ponta (t > 1), onde o seno fica negativo.
const thick = (t: number) => 1.5 + 2 * Math.max(0, Math.sin(Math.PI * t)) ** 0.8
const edgeOf = (d: number) => samples(28).map((t): Pt => [ropeAt(t)[0], ropeAt(t)[1] + d * thick(t)])
const strands = (from: number, to: number) => many(samples(24).slice(0, -1), (t) => {
  const [a, b] = [t + 0.012, t + 0.05]
  const p = (u: number, k: number): Pt => [ropeAt(u)[0], ropeAt(u)[1] + k * thick(u)]
  return seg(p(lerp(a, b, (from + 1) / 2), from), p(lerp(a, b, (to + 1) / 2), to))
})
const TASSELS = [0.2, 0.4, 0.6, 0.8]
const tassel = (t: number) => {
  const [x, y] = [ropeAt(t)[0], ropeAt(t)[1] + thick(t) - 0.6]
  return poly([[x - 0.8, y], [x + 0.8, y], [x + 1.9, y + 8], [x + 0.6, y + 7.4], [x - 0.3, y + 8.2], [x - 1.8, y + 7.6]])
}
const ROPE = {
  body: poly([...edgeOf(-1), ...edgeOf(1).reverse()]),
  shade: poly([...edgeOf(0.25), ...edgeOf(1).reverse()]),
  groove: strands(-0.95, 0.95),
  glint: strands(-0.8, 0.1),
  tassels: many(TASSELS, tassel),
  straws: many(TASSELS, (t) => many([-1, 0, 1], (k) => {
    const [x, y] = ropeAt(t)
    return seg([x + k * 0.4, y + 3.5], [x + k * 1.1, y + 10])
  })),
  binds: many(TASSELS, (t) => seg([ropeAt(t)[0] - 1.1, ropeAt(t)[1] + thick(t) + 0.8], [ropeAt(t)[0] + 1.1, ropeAt(t)[1] + thick(t) + 0.8])),
}
// Cada shide são três folhas em losango, uma saindo do canto da outra.
const SHIDE = [0.3, 0.5, 0.7].map((t) => shide(ropeAt(t), thick(t)))
function shide([x, y]: Pt, r: number) {
  const leaf = (dx: number, dy: number, w: number) => poly([[x + dx, y + r + dy], [x + dx + w, y + r + dy + 1.4], [x + dx + w - 0.7, y + r + dy + 5], [x + dx - 0.7, y + r + dy + 3.6]])
  return { front: leaf(-1.2, 0, 3.2) + leaf(-1.2, 7, 3.2), back: leaf(0.8, 3.6, 3.2) }
}

export function Shimenawa({ s }: { s: Season }) {
  const straw = ['#D8B868', '#CDB05C', '#E2B45A', '#C8B07A'][s]
  return (
    <g>
      <path d={ROPE.body} fill="#1C0C0A" opacity="0.4" transform="translate(1.4 2.6)" />
      <path d={SHIDE.map((p) => p.back).join('')} fill="#C4CAD8" />
      <path d={SHIDE.map((p) => p.front).join('')} fill="#FFFFFF" />
      <path d={ROPE.tassels} fill={straw} />
      <path d={ROPE.straws} fill="none" stroke={shade(straw, 0.66)} strokeWidth="0.45" />
      <path d={ROPE.body} fill={straw} />
      <path d={ROPE.shade} fill={shade(straw, 0.62)} opacity="0.7" />
      <g fill="none" strokeLinecap="round">
        <path d={ROPE.groove} stroke={shade(straw, 0.5)} strokeWidth="0.75" />
        <path d={ROPE.glint} stroke={mix(straw, '#FFFFFF', 0.45)} strokeWidth="0.6" transform="translate(1.1 0)" />
        <path d={ROPE.binds} stroke="#A83A24" strokeWidth="0.9" />
      </g>
      {s === 3 && <path d={drift(edgeOf(-1).slice(4, -4), 1.3, 5230)} fill={SNOW} />}
    </g>
  )
}
