import { num, pick, poly, pt, type Pt } from './layout'
import { arch, arches, at, DOOR, flank, NICHES, soffit, wall, type Niches } from './temple'

/*
 * O Pandemônio de "Paraíso Perdido": "feito como um templo", de colunas dóricas e porta de bronze, com torres que se curvam como
 * chifres atrás. Fica entre o céu e o penhasco em valor, quase silhueta: só a
 * aresta de cima pega o frio, e a face de baixo do beiral, o clarão do lago.
 */
const TONES = { rim: ['#837d85', '#5f5354'], lit: ['#4d464c', '#4f413e'], face: ['#413a40', '#483936'], side: ['#352f34', '#3d302e'], deep: ['#2a2428', '#2f2321'], soffit: ['#4a3833', '#70402b'], dark: ['#231d20', '#241918'] }
type Tone = keyof typeof TONES
type Plane = [Tone, string]

const BASE = 236
// Bloco com cornija: parede, lado, e o beiral que avança e mostra a face de baixo.
const block = (a0: number, a1: number, b0: number, b1: number, c: number, deep: number, out = 4, lip = 5): Plane[] => [
  ['side', flank(a0, b0, b1, c, c + deep)],
  ['face', wall(a0, a1, b0, b1, c)],
  ['soffit', soffit(a0 - out, a1 + out, b1 - lip, c - out, c)],
  ['side', flank(a0 - out, b1 - lip, b1, c - out, c + deep)],
  ['lit', wall(a0 - out, a1 + out, b1 - lip, b1, c - out)],
  ['rim', wall(a0 - out, a1 + out, b1 - 1.1, b1, c - out)],
]
// Nichos em arco: o vão escuro e o fio de luz na ombreira da direita, que olha para a lava.
const niches = (row: Niches): Plane[] => {
  const [, , b0, b1, c] = row
  return arches(row).flatMap(({ l, r, w }): Plane[] => [
    ['lit', arch(l - w * 0.07, r + w * 0.07, b0, b1, c)], ['deep', arch(l, r, b0, b1, c)],
    ['soffit', poly([at(r, b0, c), at(r, b1 - (r - l) / 2, c), at(r - w * 0.12, b1 - (r - l) / 2, c), at(r - w * 0.12, b0, c)])],
  ])
}

// Torre em chifre: segue a espinha, afina até a ponta e leva anéis de cornija; três faixas de luz ao longo dela.
type Knot = [a: number, b: number, w: number]
const spire = (knots: Knot[], c: number, rings: number): Plane[] => {
  const n = 28
  const spine = Array.from({ length: n + 1 }, (_, i): Knot => {
    const t = (i / n) * (knots.length - 1)
    const k = Math.min(knots.length - 2, Math.floor(t))
    const u = t - k
    const [p, q, r, s] = [-1, 0, 1, 2].map((o) => knots[Math.min(knots.length - 1, Math.max(0, k + o))])
    return p.map((_, m) => 0.5 * (2 * q[m] + (r[m] - p[m]) * u + (2 * p[m] - 5 * q[m] + 4 * r[m] - s[m]) * u * u + (3 * q[m] - p[m] - 3 * r[m] + s[m]) * u ** 3)) as Knot
  })
  const across = (i: number, off: number): Pt => {
    const [[a0, b0], [a1, b1]] = [spine[Math.max(0, i - 1)], spine[Math.min(n, i + 1)]]
    const [x0, y0] = at(a0, b0, c)
    const [x1, y1] = at(a1, b1, c)
    const long = Math.hypot(x1 - x0, y1 - y0)
    const [x, y] = at(spine[i][0], spine[i][1], c)
    const w = spine[i][2] * off
    return [x - ((y1 - y0) / long) * w, y + ((x1 - x0) / long) * w]
  }
  const strip = (from: number, to: number, i0 = 0, i1 = n) => {
    const run = Array.from({ length: i1 - i0 + 1 }, (_, i) => i0 + i)
    return poly([...run.map((i) => across(i, from)), ...run.reverse().map((i) => across(i, to))])
  }
  const bands = Array.from({ length: rings }, (_, k) => Math.round(((k + 0.6) / (rings + 0.6)) * n))
  return [
    ['face', strip(-1, 1)], ['lit', strip(-0.75, -0.2)], ['side', strip(0.3, 1)], ['deep', strip(0.72, 1)],
    ...bands.flatMap((i): Plane[] => [['soffit', strip(-1.28, 1.28, i - 1, i)], ['lit', strip(-1.28, 0.5, i, i + 1)], ['side', strip(0.5, 1.28, i, i + 1)]]),
  ]
}

// Junta planos seguidos do mesmo tom num traço só.
const Planes = ({ of }: { of: Plane[] }) => of.reduce<Plane[]>((all, [tone, d]) => {
  const last = all[all.length - 1]
  if (last?.[0] === tone) last[1] += d
  else all.push([tone, d])
  return all
}, []).map(([tone, d], i) => <path key={i} d={d} fill={`url(#pand-stone-${tone})`} />)

const BACK = [
  ...spire([[34, 330, 9], [31, 372, 8], [29, 408, 6], [38, 440, 1]], 120, 3),
  ...spire([[116, 330, 10], [118, 380, 8.5], [117, 420, 6.5], [108, 452, 1]], 120, 3),
]
const TOWERS = [
  ...spire([[-6, BASE, 12], [-8, 300, 11], [-10, 350, 9.5], [-6, 392, 7], [10, 424, 1]], 46, 4),
  ...spire([[132, BASE, 14], [135, 310, 13], [138, 368, 11], [133, 418, 8], [114, 456, 1]], 46, 5),
]
const KEEP = [
  ...block(-4, 134, 300, 350, 44, 40), ...niches(NICHES[0]),
  ...block(22, 108, 350, 396, 58, 30), ...niches(NICHES[1]),
  ...block(44, 86, 396, 424, 66, 20, 3, 4), ...niches(NICHES[2]),
  ...spire([[50, 424, 5], [46, 440, 4], [52, 458, 0.6]], 66, 1), ...spire([[80, 424, 5], [84, 440, 4], [78, 458, 0.6]], 66, 1), ...spire([[65, 424, 7], [65, 446, 5], [65, 470, 0.6]], 66, 2),
]
// Seis colunas, com o vão do meio mais largo para a porta.
const COLUMNS = [6, 24, 43, 87, 106, 124]
const [FOOT, TOP] = [254, 304]
const column = (a: number): Plane[] => {
  const shaft = (l: number, r: number) => poly([at(a + l * 4.6, TOP), at(a + r * 4.6, TOP), at(a + r * 5.7, FOOT + 18), at(a + r * 6, FOOT), at(a + l * 6, FOOT), at(a + l * 5.7, FOOT + 18)])
  return [
    ['face', shaft(-1, 1)], ['lit', shaft(-0.8, -0.25)], ['side', shaft(0.35, 1)], ['deep', shaft(0.75, 1)],
    ['side', [-0.5, 0.05].map((u) => shaft(u - 0.05, u + 0.05)).join('')],
    ['soffit', poly([at(a - 4.6, TOP), at(a + 4.6, TOP), at(a + 8, TOP + 4), at(a - 8, TOP + 4)])],
    ['lit', wall(a - 8, a + 8, TOP + 4, TOP + 7)],
  ]
}
const PORCH: Plane[] = [
  ['side', flank(-2, BASE, 322, 0, 44)], ['deep', wall(-2, 132, FOOT, 312, DOOR.c + 2)], ['dark', wall(-2, 132, 290, 312, DOOR.c + 1)],
  ...[0, 1, 2].flatMap((k): Plane[] => [['face', wall(-8 + k * 3, 138 - k * 3, BASE + k * 6, BASE + 6 + k * 6, -8 + k * 3)], ['rim', wall(-8 + k * 3, 138 - k * 3, BASE + 5 + k * 6, BASE + 6 + k * 6, -8 + k * 3)]]),
]
const APEX: Pt = [65, 356]
const FRONT: Plane[] = [
  ['soffit', soffit(-4, 134, TOP + 7, -2, 10)], ['face', wall(-4, 134, TOP + 7, 322, -2)], ['rim', wall(-4, 134, TOP + 12.4, TOP + 13.4, -2)],
  // Tríglifos.
  ['side', Array.from({ length: 13 }, (_, k) => wall(-1 + k * 10.7, 3.4 + k * 10.7, TOP + 14, 321, -2.2)).join('')],
  ['side', flank(-4, TOP + 7, 322, -2, 40)],
  ['deep', poly([at(-2, 326, -2), at(132, 326, -2), at(...APEX, -2)])],
  ['soffit', soffit(-10, 140, 322, -8, 0)], ['lit', wall(-10, 140, 322, 326, -8)], ['rim', wall(-10, 140, 325.2, 326.2, -8)],
  // Frontão: as duas águas avançam e mostram a face de baixo.
  ...[-10, 140].flatMap((a): Plane[] => [
    ['soffit', poly([at(a, 326, -8), at(APEX[0], APEX[1] - 1, -8), at(APEX[0], APEX[1] - 5, -1), at(a + (a < 0 ? 9 : -9), 326, -1)])],
    ['lit', poly([at(a, 326, -8), at(a, 330, -8), at(APEX[0], APEX[1] + 4, -8), at(APEX[0], APEX[1] - 0.6, -8)])],
    ['rim', poly([at(a, 329, -8), at(a, 330.4, -8), at(APEX[0], APEX[1] + 4.4, -8), at(APEX[0], APEX[1] + 3, -8)])],
  ]),
]
// Relevo do frontão: asas abertas em volta de uma cabeça de chifres.
const RELIEF = [-1, 1].map((s) => [0, 1, 2, 3].map((k) => poly([at(65 + s * 6, 331 + k * 2.6, -3), at(65 + s * (46 - k * 9), 329 + k * 3.4, -3), at(65 + s * (38 - k * 8), 328 + k * 3.2, -3), at(65 + s * 6, 329 + k * 2.4, -3)])).join('') +
  `M${pt(at(65 + s * 2, 341, -3))}Q${pt(at(65 + s * 11, 342, -3))} ${pt(at(65 + s * 9, 350, -3))}Q${pt(at(65 + s * 7, 345, -3))} ${pt(at(65 + s, 344.5, -3))}Z`).join('') +
  poly([at(60, 343, -3), at(70, 343, -3), at(69, 335, -3), at(65, 329, -3), at(61, 335, -3)])
// Acrotérios em chifre.
const HORNS = [[-9, 330, -1], [139, 330, 1], [61, 359, -1], [69, 359, 1]].map(([a, b, s]) => `M${pt(at(a - 3, b, -8))}Q${pt(at(a + s * 7, b + 5, -8))} ${pt(at(a + s * 5, b + 17, -8))}Q${pt(at(a + s * 12, b + 5, -8))} ${pt(at(a + 3, b, -8))}Z`).join('')

const { a0, a1, b0, b1, c } = DOOR
const LEAVES = [0, 1].map((k) => {
  const [l, r] = [a0 + ((a1 - a0) / 2) * k, a0 + ((a1 - a0) / 2) * (k + 1)]
  return { back: wall(l + 0.3, r - 0.3, b0, b1, c), panels: [0, 1, 2].map((n) => wall(l + 2.2, r - 2.2, b0 + 3 + n * 15, b0 + 14 + n * 15, c)).join('') }
})

// Fiadas de pedra e o escorrido da fuligem debaixo das cornijas.
const joints = (a0: number, a1: number, b0: number, b1: number, c: number, deep: number) => Array.from({ length: Math.floor((b1 - b0) / 5) }, (_, k) => {
  const b = b0 + (k + 1) * 5
  return `M${pt(at(a0, b, c + deep))}L${pt(at(a0, b, c))}L${pt(at(a1, b, c))}` + Array.from({ length: 6 }, (_, i) => `M${pt(at(a0, b, c + deep * pick(k * 7 + i + a0, 0, 1)))}V${num(at(a0, b - 5, c + deep * pick(k * 7 + i + a0, 0, 1))[1])}`).join('')
}).join('')
const JOINTS = joints(-4, 134, 300, 345, 44, 40) + joints(22, 108, 350, 391, 58, 30) + joints(44, 86, 396, 420, 66, 20) + joints(-2, -2, BASE, 312, 0, 44)
const soot = (a0: number, a1: number, b: number, c: number, seed: number) => Array.from({ length: 9 }, (_, i) => {
  const [a, w] = [pick(seed + i, a0, a1), pick(seed + i + 20, 1, 3)]
  return poly([at(a - w, b, c), at(a + w, b, c), at(a + w * 0.2, b - pick(seed + i + 40, 6, 17), c)])
}).join('')
const SOOT = soot(-4, 40, 345, 44, 11) + soot(22, 108, 391, 58, 61) + soot(44, 86, 420, 66, 111)

export function Citadel() {
  return (
    <g>
      <defs>
        <radialGradient id="pand-smoke-back"><stop offset="0" stopColor="#8a8085" stopOpacity={0.42} /><stop offset=".55" stopColor="#7d7377" stopOpacity={0.22} /><stop offset="1" stopColor="#837b80" stopOpacity={0} /></radialGradient>
        <radialGradient id="pand-foot-mist"><stop offset="0" stopColor="#6e4a3f" stopOpacity={0.75} /><stop offset=".5" stopColor="#6e4a3f" stopOpacity={0.35} /><stop offset="1" stopColor="#6e4a3f" stopOpacity={0} /></radialGradient>
        {Object.entries(TONES).map(([tone, [high, low]]) => <linearGradient key={tone} id={`pand-stone-${tone}`} x1="0" y1="10" x2="0" y2="170" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={high} /><stop offset="1" stopColor={low} /></linearGradient>)}
        <linearGradient id="pand-bronze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#33261e" /><stop offset="1" stopColor="#613d24" /></linearGradient>
      </defs>
      <ellipse cx={712} cy={60} rx={170} ry={150} fill="url(#pand-smoke-back)" />
      <g opacity={0.6}><Planes of={BACK} /></g>
      <Planes of={TOWERS} />
      <Planes of={KEEP} />
      <path d={JOINTS} fill="none" stroke="#2a2327" strokeWidth={0.5} opacity={0.4} />
      <path d={SOOT} fill="#2a2327" opacity={0.35} />
      <Planes of={PORCH} />
      <path d={wall(a0 - 4, a1 + 4, b0, b1 + 5, c + 1)} fill="url(#pand-stone-lit)" />
      {LEAVES.map(({ back, panels }) => <g key={back}><path d={back} fill="url(#pand-bronze)" /><path d={panels} fill="#3a281d" /></g>)}
      <Planes of={COLUMNS.flatMap(column)} />
      <Planes of={FRONT} />
      <path d={RELIEF} fill="url(#pand-stone-face)" />
      <path d={HORNS} fill="url(#pand-stone-lit)" />
      <ellipse cx={706} cy={186} rx={130} ry={62} fill="url(#pand-foot-mist)" />
    </g>
  )
}
