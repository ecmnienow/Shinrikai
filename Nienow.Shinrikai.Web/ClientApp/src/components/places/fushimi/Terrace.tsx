import type { ReactNode } from 'react'
import { noise, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { along, drift, lerp, many, range, SHADOW, strip, trace } from './romonDraw'
import { field, GATE, on, p3, PALETTE, SNOW, SNOW_SHADE, STAIR, tuft, type Season } from './layout'
import { FenceWear, FlightLight, Newels, RailFeet, WallShade, wear } from './TerraceWear'

/** O terraço do portão: muro de arrimo de pedra encaixada, cerca tamagaki e a escadaria gasta entre as guardas de pedra. */
const [LEFT, RIGHT] = [GATE.x - STAIR.half, GATE.x + STAIR.half]
const [WEST, EAST] = [-31, 2.4]
const W3 = (x: number, y: number) => p3([x, y, STAIR.z1])
const rect = (x0: number, x1: number, y0: number, y1: number) => poly([W3(x0, y0), W3(x1, y0), W3(x1, y1), W3(x0, y1)])

/*
 * Muro (ishigaki, kirikomi-hagi): pedras aparadas que se encaixam sem argamassa. As fiadas ondulam (field) e as juntas em
 * pé são inclinadas; cada pedra é o polígono entre as quatro juntas, com um chanfro claro em cima e escuro embaixo.
 */
const ROWS = 5
const TOP = GATE.y - 0.12
const bed = (x: number, j: number) => (j === 0 || j === ROWS ? (j * TOP) / ROWS : (j * TOP) / ROWS + (field(x * 0.9, j * 3, 5700) - 0.5) * 0.2)
type Stone = { pts: Pt[]; tone: number; x: number; j: number; w: number }
const STONES = range(0, ROWS - 1, 1).flatMap((j) => {
  const out: Stone[] = []
  for (let x = WEST - noise(5710 + j), k = 0, lean = 0; x < EAST; k++) {
    const w = 0.6 + noise(5720 + j * 50 + k) * 0.95
    const next = (noise(5730 + j * 50 + k) - 0.5) * 0.24
    const [a, b] = [x + 0.025, Math.min(EAST, x + w) - 0.025]
    const corner = (u: number, row: number, dy: number) => W3(u, bed(u, row) + dy)
    const pts = [corner(a - lean, j, 0.03), corner((a + b) / 2, j, 0.02), corner(b - next, j, 0.03), corner(b + next, j + 1, -0.03), corner((a + b) / 2, j + 1, -0.02), corner(a + lean, j + 1, -0.03)]
    out.push({ pts, tone: Math.floor(noise(5740 + j * 50 + k) * 4), x: a, j, w: b - a })
    x += w
    lean = next
  }
  return out
}).filter((c) => c.x + c.w < LEFT + 0.6 || c.x > RIGHT - 0.6)
const tone = (t: number) => many(STONES.filter((c) => c.tone === t), (c) => poly(c.pts))
const WALL = {
  tones: [0, 1, 2, 3].map(tone),
  lit: many(STONES, ({ pts: [a, , , d, e, f] }) => trace([a, f, e, d])),
  dark: many(STONES, ({ pts: [a, b, c, d] }) => trace([a, b, c, d])),
  // Marcas do cinzel e manchas de líquen na face.
  chisel: many(STONES, (c, i) => many([0, 1, 2], (k) => {
    const [u, v] = [c.x + c.w * (0.2 + noise(5750 + i * 3 + k) * 0.6), ((c.j + 0.25 + noise(5760 + i * 3 + k) * 0.5) * TOP) / ROWS]
    return seg(W3(u, v), W3(u + 0.07, v - 0.06))
  })),
  lichen: many(STONES.filter((_, i) => i % 5 === 0), (c, i) => tuft(W3(c.x + c.w * 0.5, ((c.j + 0.55) * TOP) / ROWS), 2.4 + noise(5770 + i) * 2.4, 1.2 + noise(5771 + i), 5780 + i * 5, 7, 0.7)),
  moss: many(STONES.filter((_, i) => noise(5800 + i) < 0.34), (c, i) => tuft(W3(c.x + c.w * noise(5810 + i), bed(c.x, c.j) + 0.04), 3 + noise(5820 + i) * 5, 1.1 + noise(5830 + i) * 0.8, 5840 + i * 5, 8, 0.6)),
}
// Capim que brota nas juntas e no pé do muro.
const blades = (n: number, foot: (i: number) => Pt, h: number, seed: number) => many(range(0, n - 1, 1), (i) => {
  const [x, y] = foot(i)
  return many([-1, 0, 1], (k) => {
    const lean = k * (1 + noise(seed + i * 3 + k)) * 1.1
    const up = h * (0.6 + noise(seed + i * 5 + k) * 0.6)
    return `M${pt([x + k * 0.5, y])}Q${pt([x + lean * 0.4, y - up * 0.6])} ${pt([x + lean, y - up])}`
  })
})
const outside = (t: number) => {
  const [a, b] = [LEFT - 0.6 - WEST, EAST - RIGHT - 0.6]
  return t * (a + b) < a ? WEST + t * (a + b) : RIGHT + 0.6 + t * (a + b) - a
}
const GRASS = {
  foot: blades(70, (i) => W3(outside(noise(5900 + i)), 0), 5, 5910),
  joints: blades(26, (i) => {
    const x = outside(noise(5950 + i))
    return W3(x, bed(x, 1 + Math.floor(noise(5960 + i) * 4)))
  }, 3.6, 5970),
}

function Wall({ s }: { s: Season }) {
  const def = useDef()
  const coping = [...range(WEST, LEFT - 0.5, 1.3), ...range(RIGHT + 0.5, EAST, 1.3)]
  const spans: [number, number][] = [[WEST, LEFT - 0.4], [RIGHT + 0.4, EAST]]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fi-gate-damp')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3E4A2A" stopOpacity="0" />
          <stop offset="1" stopColor={['#3A4A26', '#34461E', '#4A3E22', '#3A424E'][s]} stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <path d={rect(WEST, EAST, 0, GATE.y)} fill={shade(PALETTE.stoneDark[s], 0.66)} />
      {WALL.tones.map((d, t) => <path key={t} d={d} fill={[shade(PALETTE.stone[s], 0.8), shade(PALETTE.stone[s], 0.9), mix(PALETTE.stone[s], PALETTE.barkLight[s], 0.16), PALETTE.stone[s]][t]} />)}
      <g fill="none">
        <path d={WALL.dark} stroke={PALETTE.stoneDark[s]} strokeWidth="0.9" opacity="0.8" />
        <path d={WALL.lit} stroke={PALETTE.stoneLight[s]} strokeWidth="0.8" opacity="0.85" />
        <path d={WALL.chisel} stroke={PALETTE.stoneDark[s]} strokeWidth="0.5" opacity="0.5" />
      </g>
      <path d={WALL.lichen} fill={PALETTE.stoneLight[s]} opacity="0.4" />
      <path d={rect(WEST, EAST, 0, 1)} fill={def.url('fi-gate-damp')} />
      <path d={WALL.moss} fill={PALETTE.moss[s]} opacity={[0.75, 0.85, 0.6, 0.3][s]} />
      <g fill="none" stroke={[mix(PALETTE.moss[s], '#4E7A2C', 0.4), '#4E7E2E', '#A8843A', '#8A8468'][s]} strokeWidth="0.7">
        <path d={GRASS.foot} />
        <path d={GRASS.joints} />
      </g>
      {/* Lajes de borda, com a sombra delas no muro. */}
      <path d={many(spans, ([a, b]) => rect(a, b, TOP - 0.13, TOP))} fill={SHADOW} opacity="0.3" />
      <path d={rect(WEST, EAST, TOP, GATE.y + 0.1)} fill={PALETTE.stoneLight[s]} />
      <path d={rect(WEST, EAST, TOP, TOP + 0.09)} fill={PALETTE.stone[s]} />
      <path d={many(coping, (x) => seg(W3(x, TOP), W3(x, GATE.y + 0.1)))} fill="none" stroke={PALETTE.stoneDark[s]} strokeWidth="0.7" opacity="0.7" />
      <WallShade s={s} />
      <path d={many(spans, ([a, b]) => drift(along(W3(a, GATE.y + 0.08), W3(b, GATE.y + 0.08), Math.round((b - a) * 2)), 2.6, 5990 + a))} fill={SNOW} opacity={on(s, 3)} />
      {s === 3 && <path d={many(spans, ([a, b]) => drift(along(W3(a, 0), W3(b, 0), Math.round(b - a)), 3.4, 6010 + a))} fill={SNOW} />}
    </g>
  )
}

/** Tamagaki: estacas vermelhas de topo preto em bisel, atravessadas por duas travessas, sobre um rodapé de pedra. */
const PICKETS = [...range(WEST, LEFT - 0.5, 0.34), ...range(RIGHT + 0.5, 2.3, 0.34)]
const RAILS: [number, number][] = [[WEST, LEFT - 0.4], [RIGHT + 0.4, EAST]]
const WEAR = wear(PICKETS)
function Fence({ s }: { s: Season }) {
  const [red, light, dark] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s]]
  const y = GATE.y
  const rails = (a: number, b: number) => many(RAILS, ([x0, x1]) => rect(x0, x1, y + 0.7 + a, y + 0.7 + b) + rect(x0, x1, y + 0.25 + a, y + 0.25 + b))
  const caps = many(PICKETS, (x) => poly([W3(x - 0.1, y + 1), W3(x + 0.1, y + 1), W3(x + 0.1, y + 1.08), W3(x, y + 1.17), W3(x - 0.1, y + 1.08)]))
  return (
    <g>
      <path d={many(PICKETS, (x) => rect(x, x + 0.2, y, y + 0.95))} fill={SHADOW} opacity="0.28" />
      <path d={many(PICKETS, (x) => rect(x - 0.09, x + 0.09, y, y + 1.05))} fill={red} />
      <path d={many(PICKETS, (x) => rect(x - 0.09, x - 0.045, y, y + 1.05))} fill={light} />
      <path d={many(PICKETS, (x) => rect(x + 0.03, x + 0.09, y, y + 1.05))} fill={dark} />
      <FenceWear s={s} pickets={WEAR} />
      <path d={rails(-0.05, 0)} fill={SHADOW} opacity="0.4" />
      <path d={rails(0, 0.13)} fill={red} />
      <path d={rails(0.085, 0.13)} fill={light} />
      <path d={rails(0, 0.03)} fill={dark} />
      <path d={many(PICKETS.filter((_, k) => k % 2 === 0), (x) => rect(x - 0.03, x + 0.03, y + 0.74, y + 0.8))} fill={PALETTE.gold[s]} />
      <path d={caps} fill={PALETTE.black[s]} />
      <path d={many(PICKETS, (x) => seg(W3(x - 0.1, y + 1.08), W3(x, y + 1.17)))} fill="none" stroke={mix(PALETTE.black[s], PALETTE.light[s], 0.4)} strokeWidth="0.6" />
      {s === 3 && (
        <g>
          <path d={many(PICKETS, (x, k) => drift([W3(x - 0.11, y + 1.08), W3(x, y + 1.17), W3(x + 0.11, y + 1.08)], 1.9, 6030 + k * 3))} fill={SNOW} />
          <path d={many(RAILS, ([x0, x1]) => rect(x0, x1, y + 0.82, y + 0.87) + rect(x0, x1, y + 0.37, y + 0.41))} fill={SNOW} />
        </g>
      )}
    </g>
  )
}

const STEPS = 15
const HEIGHT = GATE.y / STEPS
const RUN = (STAIR.z1 - STAIR.z0) / STEPS
// Ponto do degrau k: u de -1 a 1 na largura; o meio, onde todos pisam, afunda dois dedos (dip).
const nose = (u: number, k: number, dip = 0.035): Pt => p3([GATE.x + u * STAIR.half, HEIGHT * k - dip * Math.exp(-((u * 2.6) ** 2)), STAIR.z0 + RUN * (k - 1)])
const back = (u: number, k: number) => p3([GATE.x + u * STAIR.half, HEIGHT * k, STAIR.z0 + RUN * k])
const foot = (u: number, k: number) => p3([GATE.x + u * STAIR.half, HEIGHT * (k - 1), STAIR.z0 + RUN * (k - 1)])
const US = samples(16).map((t) => t * 2 - 1)
const KS = range(1, STEPS, 1)
const riser = (k: number, a = -1, b = 1) => {
  const us = [a, ...US.filter((u) => u > a && u < b), b]
  return poly([...us.map((u) => nose(u, k)), ...us.map((u) => foot(u, k)).reverse()])
}
// Pedras de cada degrau, com as juntas desencontradas.
const BLOCKS = KS.flatMap((k) => {
  const cuts = [-1, ...range(0, 3, 1).map((i) => -0.8 + i * 0.45 + noise(6100 + k * 7 + i) * 0.3), 1]
  return cuts.slice(1).map((b, i) => ({ k, a: cuts[i], b, tone: noise(6120 + k * 7 + i) }))
})
const FLIGHT = {
  treads: many(KS, (k) => poly([...US.map((u) => nose(u, k)), ...US.map((u) => back(u, k)).reverse()])),
  risers: many(KS, (k) => riser(k)),
  pale: many(BLOCKS.filter((c) => c.tone > 0.7), (c) => riser(c.k, c.a, c.b)),
  deep: many(BLOCKS.filter((c) => c.tone < 0.28), (c) => riser(c.k, c.a, c.b)),
  joints: many(BLOCKS.filter((c) => c.b < 1), (c) => seg(nose(c.b, c.k), foot(c.b, c.k))),
  noses: many(KS, (k) => trace(US.map((u) => nose(u, k)))),
  creases: many(KS, (k) => trace(US.map((u) => foot(u, k)))),
  // Polimento do meio e lascas nas quinas.
  worn: many(KS, (k) => poly([...US.filter((u) => Math.abs(u) < 0.5).map((u) => nose(u, k)), back(0.36, k), back(-0.36, k)])),
  chips: many(range(0, 21, 1), (i) => {
    const [x, y] = nose(noise(6200 + i) * 1.8 - 0.9, 1 + Math.floor(noise(6230 + i) * STEPS))
    return poly([[x - 1.4, y - 0.3], [x + 1.2, y - 0.3], [x + 0.2, y + 1.3]])
  }),
  moss: many(range(0, 45, 1), (i) => {
    const u = (noise(6300 + i) < 0.5 ? -1 : 1) * (0.99 - noise(6330 + i) ** 2 * 0.12)
    return tuft(foot(u, 1 + Math.floor(noise(6360 + i) * STEPS)), 2 + noise(6390 + i) * 2.6, 0.9 + noise(6420 + i) * 0.5, 6450 + i * 5, 7, 0.6)
  }),
  // A guarda da esquerda deita sombra em diagonal sobre os degraus.
  shade: poly([...KS.map((k) => nose(-1, k, 0)), back(-1, STEPS), back(-0.9, STEPS), ...KS.map((k) => nose(-0.8 - 0.006 * k, k, 0)).reverse(), foot(-0.8, 1), foot(-1, 1)]),
}
const LEAVES = ['#C8321C', '#E8742A', '#F0B23C']
const leafBits = (c: number) => many(range(0, 23, 1), (i) => {
  const u = (noise(6500 + c * 40 + i) < 0.5 ? -1 : 1) * (1 - noise(6540 + c * 40 + i) ** 1.6 * 0.75)
  const [x, y] = foot(u * 0.98, 1 + Math.floor(noise(6580 + c * 40 + i) * STEPS))
  return tuft([x, y - 0.6], 1.5, 0.8, 6600 + c * 90 + i * 7, 5, 1.1)
})
// Neve no degrau: o piso todo com beiço sobre o espelho, e o meio já pisado, com a pedra molhada aparecendo.
const SNOWY = {
  lip: many(KS, (k) => poly([...US.map((u, i): Pt => {
    const [x, y] = nose(u, k)
    return [x, y + 0.7 + 1.5 * noise(6700 + k * 20 + i) * Math.min(1, Math.abs(u) * 1.6)]
  }), ...US.map((u) => back(u, k)).reverse()])),
  trodden: many(KS, (k) => tuft([(nose(0, k)[0] + back(0, k)[0]) / 2 + (noise(6750 + k) - 0.5) * 10, (nose(0, k)[1] + back(0, k)[1]) / 2 + 0.4], 26 + noise(6760 + k) * 12, 1.4, 6770 + k * 11, 13, 0.5)),
  corners: many([-1, 1], (d) => many(KS, (k) => tuft(foot(d * 0.94, k), 6, 2, 6900 + k * 7 + d, 7, 0.4))),
}

/** Corrimão do meio da escada: dois tubos vermelhos sobre balaústres, com remate dourado e a sombra nos degraus. */
const HANDRAILS = [-1.5, 1.5].map((d) => {
  const P = (t: number, h: number): Pt => p3([GATE.x + d, GATE.y * t + h, lerp(STAIR.z0, STAIR.z1, t)])
  const posts = samples(4)
  return {
    top: trace([P(-0.02, 0.93), P(1, 0.95)]),
    mid: trace([P(0, 0.5), P(1, 0.5)]),
    posts: many(posts, (t) => seg(P(t, 0), P(t, 0.95))),
    shadow: many(posts, (t) => {
      const [x, y] = P(t, 0)
      return seg([x, y], [x + 7, y + 1.4])
    }) + trace(posts.map((t): Pt => [P(t, 0)[0] + 7, P(t, 0)[1] + 1.4])),
    caps: posts.map((t) => P(t, 0.99)),
    snow: drift(along(P(0, 0.98), P(1, 0.99), 14), 1.2, 6950),
  }
})
const rail = (key: 'top' | 'mid' | 'posts' | 'shadow' | 'snow') => HANDRAILS.map((h) => h[key]).join('')

function Stairs({ s }: { s: Season }) {
  const [red, light, dark] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s]]
  return (
    <g>
      <path d={FLIGHT.risers} fill={shade(PALETTE.stone[s], 0.84)} />
      <path d={FLIGHT.pale} fill={PALETTE.stoneLight[s]} opacity="0.26" />
      <path d={FLIGHT.deep} fill={PALETTE.stoneDark[s]} opacity="0.26" />
      <path d={FLIGHT.treads} fill={PALETTE.stoneLight[s]} />
      <path d={FLIGHT.worn} fill={mix(PALETTE.stoneLight[s], '#FFFFFF', 0.4)} opacity="0.7" />
      <g fill="none">
        <path d={FLIGHT.creases} stroke={PALETTE.stoneDark[s]} strokeWidth="1" opacity="0.75" />
        <path d={FLIGHT.joints} stroke={PALETTE.stoneDark[s]} strokeWidth="0.6" opacity="0.8" />
        <path d={FLIGHT.noses} stroke={mix(PALETTE.stoneLight[s], '#FFFFFF', 0.35)} strokeWidth="0.7" />
      </g>
      <path d={FLIGHT.chips} fill={PALETTE.stoneDark[s]} opacity="0.5" />
      <path d={FLIGHT.moss} fill={PALETTE.moss[s]} opacity={[0.75, 0.85, 0.5, 0][s]} />
      {s === 2 && LEAVES.map((c, i) => <path key={c} d={leafBits(i)} fill={c} />)}
      {s === 3 && (
        <g>
          <path d={SNOWY.lip} fill={shade(SNOW_SHADE, 0.96)} transform="translate(0 .7)" />
          <path d={SNOWY.lip} fill={SNOW} />
          <path d={SNOWY.trodden} fill={PALETTE.stone[s]} opacity="0.75" />
          <path d={SNOWY.corners} fill={SNOW} />
        </g>
      )}
      <FlightLight s={s} />
      <path d={FLIGHT.shade} fill={SHADOW} opacity="0.24" />
      <g fill="none" strokeLinecap="round">
        <path d={rail('shadow')} stroke={SHADOW} strokeWidth="1.3" opacity="0.3" />
        <path d={rail('mid')} stroke={dark} strokeWidth="1.2" />
        <path d={rail('posts')} stroke={dark} strokeWidth="2" />
        <path d={rail('posts')} stroke={red} strokeWidth="1.2" transform="translate(-.4)" />
        <path d={rail('top')} stroke={dark} strokeWidth="2.6" />
        <path d={rail('top')} stroke={red} strokeWidth="1.9" transform="translate(-.2 -.3)" />
        <path d={rail('top')} stroke={light} strokeWidth="0.7" transform="translate(-.4 -.8)" />
      </g>
      <RailFeet s={s} />
      <path d={many(HANDRAILS.flatMap((h) => h.caps), (p) => tuft(p, 1.5, 1.5, 1, 8, 0))} fill={PALETTE.gold[s]} />
      {s === 3 && <path d={rail('snow')} fill={SNOW} />}
    </g>
  )
}

/** Guarda da escada: a rampa de pedra que acompanha os degraus, com a face de frente, a de dentro e a tampa gasta. */
const FRONT = STAIR.z0 - 0.3
const guard = (x: number, d: number) => {
  const [a, b] = [x - 0.35, x + 0.35]
  const ramp = (u: number, t: number, dy = 0) => p3([u, lerp(0.7, GATE.y + 0.7, t) + dy, lerp(FRONT, STAIR.z1, t)])
  const inner = x < GATE.x ? b : a
  return {
    face: poly([p3([a, 0, FRONT]), p3([b, 0, FRONT]), ramp(b, 0), ramp(a, 0)]),
    side: poly([p3([inner, 0, FRONT]), ramp(inner, 0), ramp(inner, 1), p3([inner, GATE.y, STAIR.z1])]),
    cap: poly([ramp(a - 0.05, 0), ramp(b + 0.05, 0), ramp(b + 0.05, 1), ramp(a - 0.05, 1)]),
    lip: poly([ramp(a - 0.05, 0), ramp(b + 0.05, 0), ramp(b + 0.05, 0, -0.14), ramp(a - 0.05, 0, -0.14)]),
    lit: trace([ramp(a - 0.05, 1), ramp(a - 0.05, 0), ramp(b + 0.05, 0)]),
    joints: many([0.24, 0.5, 0.76], (t) => seg(ramp(a - 0.05, t), ramp(b + 0.05, t))),
    stains: many(range(0, 6, 1), (i) => tuft(ramp(lerp(a, b, noise(7000 + d * 9 + i)), noise(7020 + d * 9 + i)), 1.7, 0.8, 7040 + i * 5, 7, 0.7)),
    snow: poly([ramp(a - 0.02, 0, 0.02), ramp(x, 0, 0.12), ramp(b + 0.02, 0, 0.02), ramp(b + 0.02, 1, 0.06), ramp(x, 1, 0.16), ramp(a - 0.02, 1, 0.06)]),
    snowLip: strip([ramp(a - 0.05, 0), ramp(x, 0, 0.1), ramp(b + 0.05, 0)], 0, 3),
  }
}
const GUARDS = [guard(LEFT, 0), guard(RIGHT, 1)]
function Guards({ s }: { s: Season }) {
  const all = (key: keyof ReturnType<typeof guard>) => GUARDS.map((g) => g[key]).join('')
  return (
    <g>
      <path d={all('side')} fill={shade(PALETTE.stone[s], 0.74)} />
      <path d={all('face')} fill={PALETTE.stone[s]} />
      <path d={all('cap')} fill={PALETTE.stoneLight[s]} />
      <path d={all('lip')} fill={shade(PALETTE.stone[s], 0.88)} />
      <g fill="none">
        <path d={all('joints')} stroke={PALETTE.stoneDark[s]} strokeWidth="0.7" opacity="0.7" />
        <path d={all('lit')} stroke="#FFFFFF" strokeWidth="0.8" opacity="0.5" />
      </g>
      <path d={all('stains')} fill={PALETTE.moss[s]} opacity={[0.5, 0.6, 0.35, 0][s]} />
      <path d={all('snowLip')} fill={SNOW_SHADE} opacity={on(s, 3)} />
      <path d={all('snow')} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

export function Terrace({ s, children }: { s: Season; children: ReactNode }) {
  return (
    <g>
      <Wall s={s} />
      {children}
      <Fence s={s} />
      <Stairs s={s} />
      <Guards s={s} />
      <Newels s={s} />
    </g>
  )
}
