import { shade, useDef, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { Brackets, brackets } from './Brackets'
import { Beam, Columns, Materials, Plates, Renji } from './Carpentry'
import { Corridor } from './Corridor'
import { Festival } from './Festival'
import { ALCOVE, along, box, draw, drift, flower, line, local, many, POSTS, R, range, SHADOW, UPPER } from './romonDraw'
import { Honden } from './Honden'
import { GATE, on, PALETTE, SNOW, type Season } from './layout'
import { DoorDetail, GatePatina, RailPatina } from './Patina'
import { Passage, Shimenawa } from './Passage'
import { RomonRoof } from './RomonRoof'
import { Terrace } from './Terrace'
import { oval } from './Trees'
import { Alcove } from './Zuijin'

/**
 * O Rōmon, o portão de dois andares que Toyotomi Hideyoshi doou em 1589, de telhado irimoya de casca de hinoki, com os
 * corredores (kairō) dos dois lados e o terraço de pedra com a escadaria. Tudo em metros, a partir do eixo do portão e do
 * piso do terraço.
 */
const BAYS = [-ALCOVE, 0, ALCOVE]
const LOWER_SET = brackets({ xs: [...POSTS, ...BAYS], y: 5.14, h: 0.86, w: 1.34, reach: 5.3 })
const UPPER_SET = brackets({ xs: [...UPPER, -2.85, 0, 2.85], y: 8.56, h: 0.72, w: 1.36, reach: 5.1 })

/** Kaerumata: a escora em pernas de rã entre as duas vigas, com o entalhe pintado (peônias aos lados, a joia no meio). */
const frog = (x: number) => {
  const f = local(x, 4.34)
  return {
    legs: draw(f, 'M', [-0.72, 0], 'C', [-0.5, 0.02], [-0.42, 0.18], [-0.3, 0.32], 'Q', [-0.2, 0.46], [0, 0.46], 'Q', [0.2, 0.46], [0.3, 0.32], 'C', [0.42, 0.18], [0.5, 0.02], [0.72, 0], 'Z'),
    field: draw(f, 'M', [-0.44, 0.04], 'Q', [-0.32, 0.12], [-0.22, 0.28], 'Q', [-0.12, 0.38], [0, 0.38], 'Q', [0.12, 0.38], [0.22, 0.28], 'Q', [0.32, 0.12], [0.44, 0.04], 'Z'),
    leaves: many([-1, 1], (d) => draw(f, 'M', [d * 0.05, 0.12], 'Q', [d * 0.18, 0.26], [d * 0.34, 0.07], 'Q', [d * 0.2, 0.05], [d * 0.05, 0.12], 'Z')),
  }
}
const FROGS = BAYS.map(frog)
const frogs = (key: keyof ReturnType<typeof frog>) => FROGS.map((p) => p[key]).join('')
const JEWEL = draw(local(0, 4.4), 'M', [0, 0.32], 'C', [0.05, 0.22], [0.14, 0.18], [0.13, 0.09], 'C', [0.12, -0.02], [-0.12, -0.02], [-0.13, 0.09], 'C', [-0.14, 0.18], [-0.05, 0.22], [0, 0.32], 'Z')
function Kaerumata({ s }: { s: Season }) {
  const green = PALETTE.renji[s]
  return (
    <g>
      <path d={frogs('legs')} fill={SHADOW} opacity="0.3" transform="translate(1.4 1)" />
      <path d={frogs('legs')} fill={green} />
      <path d={frogs('legs')} fill="none" stroke={PALETTE.gold[s]} strokeWidth="0.7" />
      <path d={frogs('field')} fill="#27406A" />
      <path d={frogs('leaves')} fill={mix(green, '#D8F0A0', 0.4)} />
      <path d={many([-ALCOVE, ALCOVE], (x) => flower(R(x, 4.55), 3, 6))} fill="#F2B8C0" />
      <path d={many([-ALCOVE, ALCOVE], (x) => flower(R(x, 4.55), 1.5, 5))} fill="#C8485C" />
      <path d={JEWEL} fill={PALETTE.gold[s]} />
      <path d={oval(R(-0.03, 4.5), 0.7, 0.9)} fill="#FFF8DC" />
    </g>
  )
}

/** Cabeça de viga (kibana) que passa do pilar da quina, entalhada em tromba. */
const NOSES = many([-1, 1], (d) => many([4.0, 4.88], (y) => draw(local(d * 4.86, y, 1, d), 'M', [0, 0], 'L', [0.2, 0], 'Q', [0.3, -0.04], [0.42, 0.08], 'Q', [0.6, 0.12], [0.56, 0.28], 'Q', [0.44, 0.22], [0.36, 0.3], 'L', [0, 0.3], 'Z')))
const NOSE_LINES = many([-1, 1], (d) => many([4.0, 4.88], (y) => draw(local(d * 4.86, y, 1, d), 'M', [0.18, 0.06], 'Q', [0.32, 0.06], [0.34, 0.16], 'Q', [0.3, 0.22], [0.25, 0.16])))

/*
 * Flanco direito: o portão está à esquerda do olho, então a parede de leste aparece numa fresta, na sombra, com o pilar
 * dos fundos e as vigas fugindo para trás.
 */
const REAR = 51
const flank = (x: number, y0: number, y1: number, z0 = GATE.z) => poly([R(x, y0, z0), R(x, y0, REAR), R(x, y1, REAR), R(x, y1, z0)])
function Flank({ s }: { s: Season }) {
  const [red, dark] = [PALETTE.vermilion[s], PALETTE.vermilionDark[s]]
  return (
    <g>
      {/* Emenda com os corredores, na sombra do portão. */}
      <path d={many([-1, 1], (d) => box(d * 5.1 - 0.4, d * 5.1 + 0.4, 0, 3.7))} fill={mix(PALETTE.plaster[s], SHADOW, 0.46)} />
      <path d={many([-1, 1], (d) => many([[0, 1.12], [2.92, 3.12], [3.5, 3.7]], ([a, b]) => box(d * 5.1 - 0.4, d * 5.1 + 0.4, a, b)))} fill={shade(red, 0.6)} />
      <path d={many([-1, 1], (d) => many([-0.25, 0, 0.25], (x) => line(d * 5.1 + x, 0, d * 5.1 + x, 0.94)))} fill="none" stroke={shade(dark, 0.6)} strokeWidth="0.6" />
      <path d={flank(4.87, 0.34, 5.16)} fill={mix(PALETTE.plaster[s], SHADOW, 0.58)} />
      <path d={flank(4.37, 6.3, 9.2)} fill={mix(PALETTE.plaster[s], SHADOW, 0.66)} />
      <path d={flank(4.87, 0.34, 1.32) + flank(4.87, 3.98, 4.32) + flank(4.87, 4.86, 5.16) + flank(4.37, 8.28, 8.56) + flank(4.37, 6.72, 6.88)} fill={shade(red, 0.56)} />
      <path d={flank(4.87, 0.34, 5.16, 49.9) + flank(4.37, 6.3, 8.6, 50)} fill={shade(red, 0.68)} />
    </g>
  )
}

function Ground({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      {/* Base de granito (kidan) com a laje de borda. */}
      <path d={box(-5.6, 5.6, -0.1, 0.34)} fill={PALETTE.stone[s]} />
      <path d={many(range(-4.9, 4.9, 1.4), (x) => line(x, -0.1, x, 0.24))} fill="none" stroke={PALETTE.stoneDark[s]} strokeWidth="0.6" />
      <path d={box(-5.66, 5.66, 0.22, 0.34)} fill={PALETTE.stoneLight[s]} />
      <path d={line(-5.6, 0.2, 5.6, 0.2)} stroke={PALETTE.stoneDark[s]} strokeWidth="0.8" opacity="0.7" />
      <path d={box(-4.6, 4.6, 0.34, 5)} fill={PALETTE.plaster[s]} />
      <Passage s={s} />
      <Alcove s={s} k={0} />
      <Alcove s={s} k={1} />
      <path d={NOSES} fill={PALETTE.vermilion[s]} />
      <path d={NOSE_LINES} fill="none" stroke={PALETTE.plaster[s]} strokeWidth="0.7" />
      <Columns s={s} xs={POSTS} y0={0.34} y1={5.1} r={0.27} foot />
      <Beam s={s} x0={-5} x1={5} y={3.98} h={0.34} />
      <Beam s={s} x0={-5.1} x1={5.1} y={4.86} h={0.3} />
      <Plates xs={POSTS} y={4} w={0.31} h={0.3} />
      <Plates xs={POSTS} y={4.88} w={0.2} h={0.26} />
      <Kaerumata s={s} />
      <path d={box(-5, 5, 5.16, 6.05)} fill={mix(PALETTE.plaster[s], SHADOW, 0.34)} />
      <Brackets s={s} b={LOWER_SET} dim={0.26} />
      {/* A varanda faz sombra do lado do sol para o outro: a borda dela desce mais no verão. */}
      <path d={box(-4.87, 4.87, 3.7, 5.16)} fill={def.url('fi-gate-under')} />
      <path d={draw(R, 'M', [-4.87, 5.16], 'L', [4.87, 5.16], 'L', [4.87, [4.6, 4.35, 4.95, 5][s]], 'L', [-4.5, [4.6, 4.35, 4.95, 5][s]], 'L', [-4.87, [4.8, 4.55, 5.1, 5.1][s]], 'Z')} fill={SHADOW} opacity="0.2" />
    </g>
  )
}

/** Folha de porta sangarado: montantes e travessas salientes, almofadas, dobradiças compridas, cravos e a argola. */
const LEAVES = [-1.1, -0.37, 0.37, 1.1]
const DOOR = {
  leaf: many(LEAVES, (x) => box(x - 0.345, x + 0.345, 6.38, 8.2)),
  seams: many([-1.465, -0.735, 0, 0.735, 1.465], (x) => line(x, 6.38, x, 8.2)),
  sunk: many(LEAVES, (x) => box(x - 0.24, x + 0.24, 7.42, 8.06) + box(x - 0.24, x - 0.03, 6.78, 7.22) + box(x + 0.03, x + 0.24, 6.78, 7.22) + box(x - 0.24, x + 0.24, 6.46, 6.62)),
  sunkLight: many(LEAVES, (x) => line(x - 0.24, 7.42, x + 0.24, 7.42) + line(x + 0.24, 7.42, x + 0.24, 8.06) + line(x - 0.24, 6.78, x + 0.24, 6.78)),
  grille: many(LEAVES, (x) => many([-0.16, -0.08, 0, 0.08, 0.16], (k) => line(x + k, 7.44, x + k, 8.04))),
  hinges: many([-1, 1], (d) => many([7.32, 6.7], (y) => many([1.44, 0.72], (x) => draw(local(d * x, y, 1, -d), 'M', [0, -0.05], 'L', [0.26, -0.05], 'L', [0.34, 0], 'L', [0.26, 0.05], 'L', [0, 0.05], 'Z')))),
  studs: many(LEAVES, (x) => many([-0.29, 0.29], (k) => many([6.7, 7.32, 8.12], (y) => oval(R(x + k, y), 0.75, 0.75)))),
  rings: many([-0.1, 0.1], (x) => oval(R(x, 7.3), 1.3, 1.5)),
}
function Doors({ s }: { s: Season }) {
  const [red, dark, gold] = [PALETTE.vermilion[s], PALETTE.vermilionDark[s], PALETTE.gold[s]]
  return (
    <g>
      <path d={box(-1.55, 1.55, 6.3, 8.3)} fill={dark} />
      <path d={DOOR.leaf} fill={red} />
      <path d={DOOR.sunk} fill={shade(dark, 0.85)} />
      <g fill="none">
        <path d={DOOR.grille} stroke={red} strokeWidth="0.6" />
        <path d={DOOR.sunkLight} stroke={PALETTE.vermilionLight[s]} strokeWidth="0.6" />
        <path d={DOOR.seams} stroke={shade(dark, 0.5)} strokeWidth="1" />
      </g>
      <path d={DOOR.hinges} fill={gold} />
      <path d={DOOR.studs} fill={mix(gold, '#FFFFFF', 0.3)} />
      <DoorDetail s={s} />
      <path d={DOOR.rings} fill="none" stroke={gold} strokeWidth="0.8" />
    </g>
  )
}

function Upstairs({ s }: { s: Season }) {
  const def = useDef()
  // Até onde a sombra do beiral desce na parede: sol a pino no verão, rasante no outono e no inverno.
  const reach = [7.35, 6.9, 7.95, 8.05][s]
  return (
    <g>
      <path d={box(-4.2, 4.2, 6.3, 8.6)} fill={PALETTE.plaster[s]} />
      <Doors s={s} />
      {[-1, 1].map((d) => <Renji key={d} s={s} x0={d * 2.85 - 0.98} x1={d * 2.85 + 0.98} y0={6.95} y1={8.14} />)}
      <Beam s={s} x0={-4.2} x1={-1.55} y={6.72} h={0.16} />
      <Beam s={s} x0={1.55} x1={4.2} y={6.72} h={0.16} />
      <Columns s={s} xs={UPPER} y0={6.3} y1={8.6} r={0.22} />
      <Beam s={s} x0={-4.55} x1={4.55} y={8.28} h={0.28} />
      <Plates xs={UPPER} y={8.29} w={0.25} h={0.26} />
      <path d={box(-4.4, 4.4, 8.56, 9.5)} fill={mix(PALETTE.plaster[s], SHADOW, 0.42)} />
      <Brackets s={s} b={UPPER_SET} dim={0.34} />
      <path d={box(-4.37, 4.37, 7, 8.56)} fill={def.url('fi-gate-under')} />
      <path d={draw(R, 'M', [-4.37, 8.56], 'L', [4.37, 8.56], 'L', [4.37, reach], 'L', [-3.9, reach], 'L', [-4.37, reach + 0.3], 'Z')} fill={SHADOW} opacity="0.24" />
    </g>
  )
}

/*
 * Varanda com o guarda-corpo kōran: três corrimãos, o de cima roliço e de pontas erguidas além da quina (hane-kōran), as
 * escoras e os pilaretes de giboshi, o remate em botão de lótus.
 */
const RAIL_POSTS = [-5.55, -1.9, 1.9, 5.55]
const STRUTS = range(-4.8, 4.8, 0.8).filter((x) => RAIL_POSTS.every((p) => Math.abs(p - x) > 0.3))
const topRail = (dy: number) => draw(R, 'M', [-6.2, 7.24 + dy], 'Q', [-5.9, 7.06 + dy], [-5.5, 7.05 + dy], 'L', [5.5, 7.05 + dy], 'Q', [5.9, 7.06 + dy], [6.2, 7.24 + dy])
const GIBOSHI = many(RAIL_POSTS, (x) => draw(local(x, 7.16), 'M', [-0.1, 0], 'L', [0.1, 0], 'L', [0.09, 0.06], 'C', [0.18, 0.14], [0.1, 0.26], [0, 0.36], 'C', [-0.1, 0.26], [-0.18, 0.14], [-0.09, 0.06], 'Z'))
const FLOOR_EDGE = along(R(-5.95, 6.3), R(5.95, 6.3), 30)
function Veranda({ s }: { s: Season }) {
  const def = useDef()
  const [red, light, dark, gold] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s], PALETTE.gold[s]]
  const joists = range(-5.7, 5.7, 0.38)
  return (
    <g>
      {/* Piso visto de baixo: o forro na sombra e as pontas dos barrotes. */}
      <path d={draw(R, 'M', [-5.3, 5.9], 'L', [5.3, 5.9], 'L', [5.92, 6.1], 'L', [-5.92, 6.1], 'Z')} fill={shade(dark, 0.6)} />
      <path d={many(joists, (x) => box(x - 0.07, x + 0.07, 5.98, 6.1))} fill={mix(gold, PALETTE.plaster[s], 0.45)} />
      <path d={box(-5.95, 5.95, 6.1, 6.3)} fill={red} />
      <path d={box(-5.98, 5.98, 6.23, 6.3)} fill={light} />
      <path d={line(-5.95, 6.11, 5.95, 6.11)} stroke={dark} strokeWidth="0.9" />
      <path d={many([-5.8, -1.9, 1.9, 5.8], (x) => box(x - 0.15, x + 0.15, 6.1, 6.3))} fill={gold} />
      {/* Sombra do guarda-corpo na parede de trás. */}
      <path d={box(-4.2, 4.2, 6.86, 6.94) + box(-4.2, 4.2, 6.56, 6.62) + many(STRUTS.filter((x) => Math.abs(x) < 4), (x) => box(x + 0.12, x + 0.22, 6.3, 6.9))} fill={SHADOW} opacity="0.22" />
      <path d={box(-5.6, 5.6, 6.3, 6.42) + box(-5.7, 5.7, 6.68, 6.76)} fill={red} />
      <path d={line(-5.6, 6.41, 5.6, 6.41) + line(-5.7, 6.755, 5.7, 6.755)} fill="none" stroke={light} strokeWidth="0.7" />
      <path d={many(STRUTS, (x) => box(x - 0.045, x + 0.045, 6.4, 7) + box(x - 0.09, x + 0.09, 6.9, 7))} fill={red} />
      <path d={many(STRUTS, (x) => line(x + 0.04, 6.42, x + 0.04, 6.9))} fill="none" stroke={dark} strokeWidth="0.7" />
      <path d={topRail(-0.03)} fill="none" stroke={dark} strokeWidth="2.6" strokeLinecap="round" />
      <path d={topRail(0)} fill="none" stroke={red} strokeWidth="2.2" strokeLinecap="round" />
      <path d={topRail(0.03)} fill="none" stroke={light} strokeWidth="0.8" strokeLinecap="round" />
      <path d={many([-1, 1], (d) => seg(R(d * 6.12, 7.17), R(d * 6.23, 7.26)))} fill="none" stroke={gold} strokeWidth="2.8" strokeLinecap="round" />
      {RAIL_POSTS.map((x) => <path key={x} d={box(x - 0.1, x + 0.1, 6.3, 7.18)} fill={def.url('fi-gate-round')} />)}
      <path d={many(RAIL_POSTS, (x) => box(x - 0.115, x + 0.115, 7.06, 7.18) + box(x - 0.115, x + 0.115, 6.3, 6.4))} fill={gold} />
      <RailPatina s={s} />
      <path d={GIBOSHI} fill={gold} stroke={shade(gold, 0.55)} strokeWidth="0.4" />
      <path d={many(RAIL_POSTS, (x) => oval(R(x - 0.04, 7.32), 0.7, 1.1))} fill="#FFF6D0" />
      <g opacity={on(s, 3)}>
        <path d={drift(FLOOR_EDGE, 1.8, 5300)} fill={SNOW} />
        <path d={drift(along(R(-5.6, 7.1), R(5.6, 7.1), 44), 1.5, 5340)} fill={SNOW} />
        <path d={many(RAIL_POSTS, (x) => drift([R(x - 0.1, 7.42), R(x, 7.5), R(x + 0.1, 7.42)], 1.4, 5390 + x))} fill={SNOW} />
      </g>
    </g>
  )
}

export const FESTIVAL: Pt[] = range(-12.6, -6.2, 0.8).flatMap((x) => [R(x, 1.75, 43), R(x, 2.75, 43)])
export const gatePoint = R

export function Romon({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <Materials s={s} />
      <Honden s={s} />
      <Terrace s={s}>
        <Corridor s={s} x0={-19} x1={-5.4} />
        <Corridor s={s} x0={5.4} x1={11} />
        <Flank s={s} />
        <Ground s={s} />
        <Upstairs s={s} />
        <GatePatina s={s} />
        <Veranda s={s} />
        <Shimenawa s={s} />
        <path d={box(-4.87, 4.87, 0.34, 5.16)} fill={def.url('fi-gate-sun')} />
        <path d={box(-4.37, 4.37, 6.3, 8.6)} fill={def.url('fi-gate-sun')} />
        <RomonRoof s={s} />
        {s === 1 && <Festival s={s} spots={FESTIVAL} />}
      </Terrace>
    </g>
  )
}
