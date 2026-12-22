import { noise, samples, shade, useDef, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { GATE, p3, PALETTE, SNOW, STAIR, tuft, type Season } from './layout'
import { lerp, many, range, SHADOW, trace } from './romonDraw'

/** Uso e luz do terraço: o que o tempo fez na cerca, no muro e nos degraus, e as sombras que as peças jogam umas nas outras. */
const [LEFT, RIGHT] = [GATE.x - STAIR.half, GATE.x + STAIR.half]
const W3 = (x: number, y: number) => p3([x, y, STAIR.z1])
const Y = GATE.y

/** Desgaste da tamagaki: tinta lascada até a madeira, pé escurecido pela chuva, ferrugem dos pregos e o rodapé de pedra. */
const chip = (x: number, y: number, seed: number) => {
  const [w, h] = [0.03 + noise(seed) * 0.05, 0.06 + noise(seed + 1) * 0.12]
  return poly([W3(x - w, y), W3(x - w * 0.3, y + h * 0.5), W3(x + w * 0.2, y + h), W3(x + w, y + h * 0.3), W3(x + w * 0.4, y - h * 0.5)])
}
export const wear = (pickets: number[]) => ({
  chips: many(pickets.filter((_, i) => noise(7100 + i) < 0.55), (x, i) => chip(x + (noise(7110 + i) - 0.5) * 0.06, Y + 0.12 + noise(7120 + i) * 0.1, 7130 + i) + (i % 4 ? '' : chip(x, Y + 0.5 + noise(7140 + i) * 0.1, 7150 + i))),
  // Cada estaca desbota num tom; estas são as repintadas há mais tempo.
  faded: many(pickets.filter((_, i) => noise(7160 + i) < 0.3), (x) => poly([W3(x - 0.09, Y), W3(x + 0.03, Y), W3(x + 0.03, Y + 1), W3(x - 0.09, Y + 1)])),
  feet: many(pickets, (x, i) => poly([W3(x - 0.09, Y), W3(x + 0.09, Y), W3(x + 0.09, Y + 0.1 + noise(7170 + i) * 0.08), W3(x, Y + 0.08 + noise(7180 + i) * 0.1), W3(x - 0.09, Y + 0.07 + noise(7190 + i) * 0.08)])),
  rust: many(pickets.filter((_, i) => i % 2 === 0), (x, i) => seg(W3(x + 0.01, Y + 0.72), W3(x + 0.01, Y + 0.62 - noise(7200 + i) * 0.1))),
  moss: many(pickets.filter((_, i) => noise(7210 + i) < 0.4), (x, i) => tuft(W3(x + 0.14, Y + 0.1), 2 + noise(7220 + i) * 1.6, 0.9, 7230 + i * 4, 7, 0.6)),
})
export const FenceWear = ({ s, pickets }: { s: Season; pickets: ReturnType<typeof wear> }) => (
  <g>
    <path d={pickets.faded} fill={mix(PALETTE.vermilionLight[s], PALETTE.plaster[s], 0.3)} opacity="0.35" />
    <path d={pickets.feet} fill={shade(PALETTE.vermilionDark[s], 0.7)} opacity="0.55" />
    <path d={pickets.chips} fill={mix(PALETTE.trunk[s], PALETTE.stoneLight[s], 0.45)} />
    <path d={pickets.rust} fill="none" stroke="#5A2414" strokeWidth="0.7" opacity="0.6" />
    {s !== 3 && <path d={pickets.moss} fill={PALETTE.moss[s]} opacity="0.75" />}
  </g>
)

/*
 * Sombras no muro: a das árvores da esquerda, em manchas de copa, a da guarda da direita, que cai em cunha para o lado
 * oposto ao sol, e o escorrido escuro que desce das juntas da laje de borda.
 */
const WALL = {
  canopy: many(range(0, 25, 1), (i) => tuft(W3(-30 + noise(7300 + i) * 12.5, 0.2 + noise(7330 + i) * 1.9), 8 + noise(7360 + i) * 11, 3 + noise(7390 + i) * 4, 7420 + i * 7, 11, 0.6)),
  wedge: poly([W3(RIGHT + 0.35, 0), W3(RIGHT + 0.35, Y), W3(RIGHT + 0.7, Y), W3(RIGHT + 1.5, 0)]),
  runs: many([...range(-29.7, LEFT - 1, 1.3), ...range(RIGHT + 1.8, 2, 1.3)], (x, i) => {
    const h = 0.4 + noise(7500 + i) * 1.1
    return poly([W3(x - 0.05, Y - 0.12), W3(x + 0.08, Y - 0.12), W3(x + 0.05, Y - 0.12 - h * 0.6), W3(x + 0.01, Y - 0.12 - h)])
  }),
}
export const WallShade = ({ s }: { s: Season }) => (
  <g>
    <path d={WALL.runs} fill={shade(PALETTE.stoneDark[s], 0.7)} opacity="0.26" />
    <path d={WALL.canopy} fill={SHADOW} opacity={[0.16, 0.24, 0.18, 0.05][s]} />
    <path d={WALL.wedge} fill={SHADOW} opacity="0.26" />
  </g>
)

// Ponto na rampa da escada: u de -1 a 1 na largura e t do pé (0) ao alto (1).
const flight = (u: number, t: number) => p3([GATE.x + u * STAIR.half, Y * t, lerp(STAIR.z0, STAIR.z1, t)])
const STEPS = 15
const face = (u: number, k: number, h: number) => p3([GATE.x + u * STAIR.half, (Y * (k - 1 + h)) / STEPS, lerp(STAIR.z0, STAIR.z1, (k - 1) / STEPS)])
const RAMP = {
  whole: poly([flight(-1, 0), flight(1, 0), flight(1, 1), flight(-1, 1)]),
  // Clarão do sol na metade direita da escada, que a guarda da esquerda não cobre.
  pool: poly([flight(-0.62, 0), flight(0.8, 0), flight(0.5, 1), flight(-0.86, 1)]),
  // Rachas que atravessam o espelho e as manchas de chuva escorridas do focinho de cada degrau.
  cracks: many(range(0, 6, 1), (i) => {
    const [u, k] = [noise(7600 + i) * 1.8 - 0.9, 1 + Math.floor(noise(7620 + i) * STEPS)]
    return trace([face(u, k, 0.98), face(u + 0.004, k, 0.5), face(u + 0.012, k, 0.02)])
  }),
  drips: many(range(0, 69, 1), (i) => {
    const [u, k, w] = [noise(7640 + i) * 1.96 - 0.98, 1 + (i % STEPS), 0.008 + noise(7720 + i) * 0.02]
    return poly([face(u, k, 0.94), face(u + w, k, 0.94), face(u + w * 0.6, k, 0.3 + noise(7800 + i) * 0.3)])
  }),
  grime: many(range(1, STEPS, 1), (k) => many([-1, 1], (d) => poly([face(d, k, 0), face(d * 0.72, k, 0), face(d * 0.9, k, 0.4), face(d, k, 0.75)]))),
  // Luz que escapa do piso polido, um traço quebrado em cada focinho.
  polish: many(range(1, STEPS, 1), (k) => {
    const u = -0.34 + noise(7900 + k) * 0.2
    return seg(face(u, k, 0.99), face(u + 0.26 + noise(7920 + k) * 0.2, k, 0.99))
  }),
}
export function FlightLight({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fi-gate-flight')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SHADOW} stopOpacity="0.34" />
          <stop offset="0.3" stopColor={SHADOW} stopOpacity="0.14" />
          <stop offset="0.65" stopColor={PALETTE.light[s]} stopOpacity="0.04" />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={def.id('fi-gate-pool')}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={[0.26, 0.24, 0.42, 0.14][s]} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity="0" />
        </linearGradient>
      </defs>
      {s !== 3 && (
        <g>
          <path d={RAMP.grime} fill={PALETTE.stoneDark[s]} opacity="0.32" />
          <path d={RAMP.drips} fill={PALETTE.stoneDark[s]} opacity="0.4" />
        </g>
      )}
      <path d={RAMP.cracks} fill="none" stroke={shade(PALETTE.stoneDark[s], 0.7)} strokeWidth="0.45" opacity="0.7" />
      <path d={RAMP.polish} fill="none" stroke="#FFFFFF" strokeWidth="0.7" opacity="0.7" />
      <path d={RAMP.whole} fill={def.url('fi-gate-flight')} opacity={s === 3 ? 0.4 : 1} />
      <path d={RAMP.pool} fill={def.url('fi-gate-pool')} />
    </g>
  )
}

/** Soquetes dos corrimãos: a sapata de pedra chumbada no degrau e o colar de metal em que o balaústre entra. */
const FEET = [-1.5, 1.5].flatMap((d) => samples(4).map((t): Pt => p3([GATE.x + d, Y * t, lerp(STAIR.z0, STAIR.z1, t)])))
const block = (w: number, h: number, dy = 0) => many(FEET, ([x, y]) => poly([[x - w, y - dy], [x + w, y - dy], [x + w * 0.82, y - dy - h], [x - w * 0.82, y - dy - h]]))
const SOCKETS = { shadow: many(FEET, ([x, y]) => poly([[x, y - 0.4], [x + 7, y + 0.6], [x + 5, y + 1.5], [x - 2.5, y + 0.8]])), stone: block(3, 2.2, -1.2), top: block(2.5, 0.5, 0.9), collar: block(1.6, 2.4, 1.3) }
export const RailFeet = ({ s }: { s: Season }) => (
  <g>
    <path d={SOCKETS.shadow} fill={SHADOW} opacity="0.3" />
    <path d={SOCKETS.stone} fill={PALETTE.stone[s]} stroke={PALETTE.stoneDark[s]} strokeWidth="0.4" />
    <path d={SOCKETS.top} fill={PALETTE.stoneLight[s]} />
    <path d={SOCKETS.collar} fill={PALETTE.gold[s]} stroke={shade(PALETTE.gold[s], 0.5)} strokeWidth="0.35" />
  </g>
)

/*
 * Pé das guardas de pedra: o pilarete (oyabashira) de remate chanfrado, sobre um soco mais largo, com a junta, o musgo
 * do canto e a sombra que ele deita no pátio.
 */
const newel = (x: number, seed: number) => {
  const z = STAIR.z0 - 0.5
  const f = (u: number, v: number) => p3([x + u, v, z])
  const q = (a: number, b: number, lo: number, hi: number, top = 0) => poly([f(a, lo), f(b, lo), f(b - top, hi), f(a + top, hi)])
  return {
    shadow: poly([p3([x - 0.4, 0, z]), p3([x + 0.5, 0, z]), p3([x + 2.1, 0, z - 0.6]), p3([x + 1.2, 0, z - 0.75])]),
    socle: q(-0.55, 0.55, 0, 0.2),
    socleTop: q(-0.55, 0.55, 0.16, 0.2),
    shaft: q(-0.42, 0.42, 0.2, 0.92),
    panel: q(-0.28, 0.28, 0.32, 0.78),
    dark: q(0.24, 0.42, 0.2, 0.92) + q(-0.42, 0.42, 0.84, 0.92),
    lit: trace([f(-0.4, 0.22), f(-0.4, 0.9)]) + trace([f(-0.28, 0.32), f(0.28, 0.32), f(0.28, 0.78)]),
    sunk: trace([f(-0.28, 0.32), f(-0.28, 0.78), f(0.28, 0.78)]),
    cap: q(-0.52, 0.52, 0.92, 1.06) + q(-0.52, 0.52, 1.06, 1.24, 0.3),
    capLight: q(-0.52, 0.52, 1.02, 1.06) + poly([f(-0.52, 1.06), f(-0.1, 1.06), f(-0.12, 1.24), f(-0.22, 1.24)]),
    moss: many(range(0, 4, 1), (i) => tuft(f(-0.5 + noise(seed + i), i % 2 ? 0.2 : 0.02), 3 + noise(seed + i * 3) * 3, 1, seed + i * 5, 7, 0.6)) + tuft(f(0.2, 1.08), 3.4, 1, seed + 60, 7, 0.7),
    snow: poly([f(-0.54, 1.04), f(-0.3, 1.22), f(-0.2, 1.38), f(0.1, 1.42), f(0.3, 1.26), f(0.54, 1.04), f(0.3, 1.1), f(0, 1.06), f(-0.3, 1.12)]) + q(-0.56, 0.56, 0.18, 0.28, 0.08),
  }
}
const NEWELS = [newel(LEFT, 7950), newel(RIGHT, 7980)]
const newels = (key: keyof ReturnType<typeof newel>) => NEWELS.map((n) => n[key]).join('')
export const Newels = ({ s }: { s: Season }) => (
  <g>
    <path d={newels('shadow')} fill={SHADOW} opacity="0.24" />
    <path d={newels('socle') + newels('shaft') + newels('cap')} fill={PALETTE.stone[s]} />
    <path d={newels('panel')} fill={shade(PALETTE.stone[s], 0.9)} />
    <path d={newels('dark')} fill={PALETTE.stoneDark[s]} opacity="0.4" />
    <path d={newels('socleTop') + newels('capLight')} fill={PALETTE.stoneLight[s]} />
    <g fill="none">
      <path d={newels('sunk')} stroke={PALETTE.stoneDark[s]} strokeWidth="0.6" />
      <path d={newels('lit')} stroke={PALETTE.stoneLight[s]} strokeWidth="0.7" />
    </g>
    {s === 3 ? <path d={newels('snow')} fill={SNOW} /> : <path d={newels('moss')} fill={PALETTE.moss[s]} opacity="0.7" />}
  </g>
)
