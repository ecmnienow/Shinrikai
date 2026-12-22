import type { CSSProperties } from 'react'
import { noise, num, pt, useDef, type Pt } from '../../battle/art'
import { add } from '../fluelen/draw'
import { GLOW, NightLights, NightTint, starField, twinkle, type Pool } from '../night'
import { eaveLamps } from './Corridor'
import { LANTERNS } from './Court'
import { GATE, p3, px, ridge, speck, STAIR, type P3, type Season } from './layout'
import { FESTIVAL, gatePoint } from './Romon'
import { MOONS } from './NightClouds'
import { LAMPS, MOUTH, NEAR_LANTERN } from './Torii'

/**
 * Noite do Fushimi Inari, aberto a noite toda: o portão iluminado, as lanternas do pátio e as da trilha monte acima. A luz
 * nunca cai sobre o galho, a raposa da frente nem o tronco do cedro, que ficam em silhueta.
 */
// Sem a lanterna da esquerda, que fica atrás do focinho da raposa da frente.
const TORO: Pt[] = [...LANTERNS.filter(([x]) => x > -15), NEAR_LANTERN].map((p) => add(p3(p), [0, -px(p[2]) * 1.66]))
// As da trilha que o pilar e o kasagi do primeiro portal escondem não têm brilho próprio, só a poça no que está atrás.
const SEEN = LAMPS.filter(([x, y]) => !(x > 828 && y > 260) && !(x > 766 && y > 246 && y < 346))
const TRAIL_POOLS = LAMPS.filter((_, k) => k % 2 === 0).map(([x, y], k): Pool => [[x + 12 - k * 3, y + 8 - k * 2], 74 - k * 17, 58 - k * 15, 0.62 - k * 0.1])
const BAYS = [-10.2, -8, -5.8].map((x) => gatePoint(x, 2, 43))
const POOLS: Pool[] = [
  [gatePoint(0, 5), 250, 150, 0.85],
  [gatePoint(0, 11), 190, 90, 0.5],
  ...BAYS.map((p): Pool => [p, 62, 44, 0.42]),
  // A luz do portão escorre pela escadaria e morre nas lajes.
  [p3([GATE.x, 1, STAIR.z0]), 130, 44, 0.5],
  [p3([GATE.x, 0, 27]), 170, 34, 0.34],
  // Luar no meio do pátio.
  [[420, 610], 260, 70, 0.2],
  [MOUTH, 170, 230, 0.72],
  [add(MOUTH, [-190, -40]), 110, 170, 0.6],
  [add(MOUTH, [-20, 210]), 130, 60, 0.4],
  ...TRAIL_POOLS,
  ...TORO.map((p, k): Pool => [p, 28 + k * 5, 26 + k * 5, k === TORO.length - 1 ? 0.62 : 0.3]),
  // O chão ao pé de cada lanterna de pedra.
  ...TORO.map(([x, y], k): Pool => [[x, y + 46 + k * 9], 40 + k * 6, 14, 0.22]),
]
export const Tint = () => <NightTint pools={POOLS} />

// Céu livre: abaixo do galho da esquerda, acima da cumeada e fora do telhado do portão e dos ramos do cedro.
const clear = ([x, y]: Pt) => y < ridge(x) - 14 && !(x > 330 && x < 640 && y > 130)
const STARS = starField(10400, [410, 965], 175, clear)
// No verão a segunda cabeça do cúmulo-nimbo cobre as estrelas à direita da lua.
const SUMMER_STARS = STARS.filter(([x, y]) => y < 44 + Math.abs(x - 560) * 0.68)
const EAVES: Pt[] = [-3.2, 0, 3.2].map((x) => gatePoint(x, 5.6))
const MILKY = Array.from({ length: 320 }, (_, k): Pt => {
  const t = noise(k + 12000)
  const off = (noise(k + 12400) + noise(k + 12800) - 1) * 46
  return [640 + t * 330 + off * 0.4, 132 - t * 128 + off]
}).filter((p) => clear(p) && p[1] > 2)

/** O céu da noite de cada estação: a coroa e as nuvens finas na lua, a Via Láctea do verão, a estrela cadente do outono. */
function NightSky({ s }: { s: Season }) {
  const def = useDef()
  const [x, y] = MOONS[s]
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-corona')}>
          <stop offset="0.2" stopColor="#FFF6DC" stopOpacity="0.32" />
          <stop offset="0.5" stopColor="#E8D8B8" stopOpacity="0.12" />
          <stop offset="0.72" stopColor="#D89A7C" stopOpacity="0.16" />
          <stop offset="0.84" stopColor="#8FA8D8" stopOpacity="0.1" />
          <stop offset="1" stopColor="#8FA8D8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fi-moonlit')} cx="0.5" cy="0.42">
          <stop offset="0" stopColor="#AEBBDC" stopOpacity="0.42" />
          <stop offset="0.5" stopColor="#6A78A6" stopOpacity="0.26" />
          <stop offset="1" stopColor="#4A5688" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fi-milky')}>
          <stop offset="0" stopColor="#A9B8EC" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#8FA2DC" stopOpacity="0.09" />
          <stop offset="1" stopColor="#8FA2DC" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={def.id('fi-meteor')}>
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#BFD0FF" stopOpacity="0" />
        </linearGradient>
      </defs>
      {s === 1 && (
        <g>
          <ellipse transform="rotate(-21 800 68)" cx="800" cy="68" rx="190" ry="30" fill={def.url('fi-milky')} />
          <ellipse transform="rotate(-24 850 52)" cx="850" cy="52" rx="110" ry="17" fill={def.url('fi-milky')} />
          {[0, 1].map((p) => <path key={p} d={MILKY.filter((_, k) => k % 2 === p).map(speck).join('')} stroke={p ? '#FFF0E0' : '#C8D6FF'} strokeWidth={p ? 0.7 : 1} opacity={p ? 0.6 : 0.42} />)}
        </g>
      )}
      {(s === 0 || s === 2) && <circle cx={x} cy={y} r={s === 0 ? 62 : 54} fill={def.url('fi-corona')} />}
      {WISPS[s].length > 0 && (
        <g className="fi-night-cloud">
          {WISPS[s].map(([wx, wy, rx, ry], k) => <ellipse key={k} cx={wx} cy={wy} rx={rx} ry={ry} fill={def.url('fi-moonlit')} />)}
        </g>
      )}
      {s === 2 && (
        <g transform="translate(900 6) rotate(152)">
          <g className="fi-night-meteor"><path d="M0 0L-64 -0.9V0.9Z" transform="scale(-1 1)" fill={def.url('fi-meteor')} /></g>
        </g>
      )}
    </g>
  )
}
const WISPS: number[][][] = [
  [[530, 92, 130, 20], [630, 70, 120, 17], [470, 74, 90, 14], [710, 92, 110, 17]],
  [],
  [],
  [[540, 74, 170, 26], [640, 96, 150, 20], [470, 104, 120, 18], [760, 58, 160, 24], [600, 46, 150, 20], [840, 78, 120, 16]],
]

/** Luz no chão: o reflexo quente nas pisadas da escadaria, nas lajes e na trilha de dentro do túnel. */
const streak = (c: P3, half: number, depth: number) => {
  const [l, r, f, b] = [p3([c[0] - half, c[1], c[2]]), p3([c[0] + half, c[1], c[2]]), p3([c[0], c[1], c[2] - depth]), p3([c[0], c[1], c[2] + depth])]
  return { cx: num((l[0] + r[0]) / 2), cy: num((f[1] + b[1]) / 2), rx: num((r[0] - l[0]) / 2), ry: num(Math.max(2, (f[1] - b[1]) / 2)) }
}
const STEPS = Array.from({ length: 7 }, (_, k) => streak([GATE.x, (GATE.y * k) / 6, STAIR.z0 + ((STAIR.z1 - STAIR.z0) * k) / 6], 3.6 - (6 - k) * 0.12, 0.4))
const SLABS = [[34, 3.6, 0.55], [30.5, 4, 0.42], [26.5, 4.6, 0.3], [22.5, 5.2, 0.18]]

function GroundLight({ s }: { s: Season }) {
  const def = useDef()
  const wet = [1, 1.1, 0.9, 1.35][s]
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-moon-floor')}>
          <stop offset="0" stopColor="#C4D4FF" stopOpacity="0.4" />
          <stop offset="0.6" stopColor="#A8BCF0" stopOpacity="0.14" />
          <stop offset="1" stopColor="#A8BCF0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="420" cy="606" rx="270" ry="66" fill={def.url('fi-moon-floor')} opacity={[0.3, 0.42, 0.55, 0.8][s]} />
      <ellipse {...streak([GATE.x, 0.4, 37.4], 5.4, 5.6)} fill={def.url(GLOW)} opacity={num(0.5 * wet)} />
      {STEPS.map((e, k) => <ellipse key={k} {...e} fill={def.url(GLOW)} opacity={num((0.42 + k * 0.05) * wet)} />)}
      {SLABS.map(([z, half, o]) => <ellipse key={z} {...streak([GATE.x, 0, z], half, 1.1)} fill={def.url(GLOW)} opacity={num(o * wet)} />)}
      {s === 3 && (
        <g stroke="#EAF2FF">
          {[0, 1, 2].map((g) => <path key={g} className="place-night-twinkle" style={twinkle(g, 2.6 + g)} d={SPARKS.filter((_, k) => k % 3 === g).map(speck).join('')} strokeWidth={1.2 + g * 0.3} />)}
        </g>
      )}
    </g>
  )
}
// Cristais que faíscam na neve do pátio.
const SPARKS = Array.from({ length: 66 }, (_, k): Pt => p3([-17 + noise(k + 12500) * 16, 0, 9.5 + noise(k + 12600) * 22]))

/** Bruma acesa por baixo: a do pé do monte, a que sai da boca do túnel e a que fica no pátio nas noites frias. */
const BANKS: [number, number, number, number, number][] = [[690, 236, 150, 22, 0.5], [900, 196, 180, 20, 0.3], [520, 470, 190, 15, 0.4], [330, 500, 170, 13, 0.3], [760, 268, 90, 20, 0.6]]
function GlowMist({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={[0.8, 0.45, 1, 0.9][s]}>
      <defs>
        <radialGradient id={def.id('fi-glowmist')}>
          <stop offset="0" stopColor="#F2C49A" stopOpacity="0.34" />
          <stop offset="0.5" stopColor="#B4A2B8" stopOpacity="0.16" />
          <stop offset="1" stopColor="#8A94C4" stopOpacity="0" />
        </radialGradient>
      </defs>
      {BANKS.map(([x, y, rx, ry, o], k) => (
        <g key={k} opacity={o}>
          <ellipse className="fi-night-mist" style={{ '--dx': `${k % 2 ? -26 : 30}px`, animationDuration: `${17 + k * 4}s`, animationDelay: `${-k * 7}s` } as CSSProperties} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('fi-glowmist')} />
        </g>
      ))}
    </g>
  )
}

/**
 * Neve acesa: os flocos que passam pelo halo das lanternas, da boca do túnel e do portão. Cada um só existe enquanto
 * cruza a luz: acende ao entrar e apaga ao sair.
 */
const near = (p: Pt, seed: number, n: number, spread: Pt, r: number) => Array.from({ length: n }, (_, k) => ({
  at: [p[0] + (noise(seed + k * 5) - 0.5) * 2 * spread[0], p[1] - spread[1] * (0.4 + noise(seed + k * 5 + 1) * 0.8)] as Pt,
  fall: spread[1] * (1.1 + noise(seed + k * 5 + 2) * 0.6), dx: (noise(seed + k * 5 + 3) - 0.3) * 22,
  dur: 3.2 + noise(seed + k * 5 + 4) * 3, r: r * (0.6 + noise(seed + k * 5 + 6) * 0.7),
}))
const LIT_SNOW = [
  ...near(TORO[TORO.length - 1], 13000, 10, [42, 34], 1.7), ...TORO.slice(0, -1).flatMap((p, k) => near(p, 13100 + k * 60, 3, [22, 20], 1.1)),
  ...near(gatePoint(0, 2), 13300, 12, [120, 66], 1.3), ...near(add(MOUTH, [-20, -10]), 13500, 11, [92, 120], 1.8),
]
const LitSnow = () => (
  <g>
    {LIT_SNOW.map((f, k) => (
      <g key={k} transform={`translate(${pt(f.at)})`}>
        <circle className="fi-night-flake" style={{ '--dx': `${num(f.dx)}px`, '--dy': `${num(f.fall)}px`, animationDuration: `${num(f.dur)}s`, animationDelay: `${num(-noise(k + 13700) * 6)}s` } as CSSProperties} r={num(f.r)} fill="#FFEBC4" />
      </g>
    ))}
  </g>
)

/** Vaga-lumes (genji-botaru) no mato entre o pátio e o túnel: cada um sobe devagar e acende no compasso lento da espécie. */
const FIREFLIES = Array.from({ length: 13 }, (_, k) => ({
  at: [628 + noise(k + 12700) * 176, 420 + noise(k + 12720) * 236] as Pt,
  dx: (noise(k + 12740) - 0.5) * 70,
  dy: -18 - noise(k + 12760) * 40,
  dur: 7 + noise(k + 12780) * 6,
  r: 6 + noise(k + 12800) * 4,
}))
function Fireflies() {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-firefly')}>
          <stop offset="0" stopColor="#F6FFC8" />
          <stop offset="0.16" stopColor="#D2F26A" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#A8DC48" stopOpacity="0.24" />
          <stop offset="1" stopColor="#A8DC48" stopOpacity="0" />
        </radialGradient>
      </defs>
      {FIREFLIES.map((f, k) => (
        <g key={k} transform={`translate(${pt(f.at)})`}>
          <g className="fi-night-roam" style={{ '--dx': `${num(f.dx)}px`, '--dy': `${num(f.dy)}px`, animationDuration: `${num(f.dur)}s`, animationDelay: `${-k}s` } as CSSProperties}>
            <circle className="fi-night-pulse" style={{ animationDelay: `${num(-k * 0.29)}s` }} r={num(f.r)} fill={def.url('fi-firefly')} />
          </g>
        </g>
      ))}
    </g>
  )
}

/** Lanternas do festival de verão (Motomiya-sai): papel aceso por dentro, mais claro no bojo, e o reflexo no beiral. */
function FestivalGlow() {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-paper')}>
          <stop offset="0" stopColor="#FFF2C4" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#FFB45C" stopOpacity="0.42" />
          <stop offset="1" stopColor="#FF7A34" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[0, 1].map((row) => (
        <g key={row} className="place-night-twinkle" style={twinkle(row, 5.4)}>
          {FESTIVAL.filter(([x], k) => k % 2 === row && x > 216).map(([x, y], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx="14" ry="17" fill={def.url('fi-paper')} opacity="0.7" />)}
        </g>
      ))}
    </g>
  )
}

// Halo em volta de cada lanterna de pedra, na medida da distância.
const halo = (k: number) => 12 + k * 7

export function Lights({ s }: { s: Season }) {
  const def = useDef()
  const [mx, my] = MOUTH
  // Do beiral, só as lanternas que a árvore da esquerda e o mato da trilha não encobrem.
  const lamps = [...SEEN, ...TORO, ...[-0.5, 0, 0.5].map((x) => gatePoint(x, 2.2)), ...eaveLamps(s).filter(([x]) => x > 225 && x < 612)]
  return (
    <NightLights s={s} moon={MOONS[s]} stars={s === 1 ? SUMMER_STARS : STARS} lamps={lamps}>
      <NightSky s={s} />
      <GroundLight s={s} />
      <GlowMist s={s} />
      {EAVES.map(([x, y], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx="34" ry="20" fill={def.url(GLOW)} opacity="0.55" />)}
      {BAYS.map(([x, y], k) => <ellipse key={k} cx={num(x)} cy={num(y - 8)} rx="44" ry="22" fill={def.url(GLOW)} opacity="0.3" />)}
      {/* Boca do túnel: a luz de dentro, a que escorre pelos degraus e a que lambe a face interna dos primeiros pilares. */}
      <ellipse className="place-night-twinkle" style={twinkle(0, 7)} cx={num(mx)} cy={num(my - 60)} rx="130" ry="170" fill={def.url(GLOW)} opacity="0.35" />
      <ellipse cx={num(mx - 40)} cy={num(my + 90)} rx="92" ry="60" fill={def.url(GLOW)} opacity="0.3" />
      {SEEN.map(([x, y], k) => <ellipse key={k} cx={num(x + 5)} cy={num(y + 2)} rx={num(Math.max(8, 30 - k * 1.6))} ry={num(Math.max(6, 20 - k))} fill={def.url(GLOW)} opacity="0.42" />)}
      {TORO.map(([x, y], k) => (
        <g key={k} className="place-night-twinkle" style={twinkle(k, 4.6 + k * 0.7)}>
          <circle cx={num(x)} cy={num(y)} r={halo(k)} fill={def.url(GLOW)} opacity="0.7" />
          <ellipse cx={num(x)} cy={num(y + 46 + k * 9)} rx={26 + k * 6} ry="7" fill={def.url(GLOW)} opacity="0.4" />
        </g>
      ))}
      {s === 1 && <FestivalGlow />}
      {s === 1 && <Fireflies />}
      {s === 3 && <LitSnow />}
    </NightLights>
  )
}
