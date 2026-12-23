import type { CSSProperties } from 'react'
import { at, blob, frame, noise, num, pt, type Pt } from '../../battle/art'
import { BLOOD } from './coat'
import { blade, join } from './fur'
import { BODY, FACE, FORELEG, LAID_FORELEG, LAID_THIGH, NECK, THIGH, type Gash } from './gashes'

/*
 * Ferimentos em doze degraus: d vem de damageOf. Cada degrau abre um corte ou piora outro,
 * e a cura os desfaz na mesma ordem. O sangue segue o caimento do pelo e escorre para um lado só.
 */
const CLOT = '#3A0A0C'
const FLESH = '#C46A60'
const STAIN = '#9C362F'
const WET = '#F4B8B0'

// Risco de garra ao longo da curva: entra fundo no começo, afina até sumir e tem a borda rasgada. from e to cortam a curva e
// off o desloca para o lado, para os dedos vizinhos correrem juntos.
const claw = (curve: Pt[], w: number, seed: number, off = 0, from = 0, to = 1) => {
  const side = (k: number) => Array.from({ length: 13 }, (_, i): Pt => {
    const u = i / 12
    const t = from + (to - from) * u
    const [x, y] = at(curve, t)
    const { nx, ny } = frame(curve, t)
    const h = off + w * Math.min(1, u * 5) * (1 - u) ** 0.7 * k * (0.45 + 1.1 * noise(seed + i * 3 + k * 7))
    return [x + nx * h, y + ny * h]
  })
  return `M${side(1).map(pt).join('L')}L${side(-1).reverse().map(pt).join('L')}Z`
}

/** Golpe de garra no pelo: a mancha que o empapa, três riscos (o do meio mais fundo), o coágulo e o sangue que desce fio a fio. */
const gash = ({ curve, w, fall, run, seed }: Gash) => {
  const matted = Array.from({ length: 46 }, (_, k) => {
    const [x, y] = at(curve, noise(seed + k) * 1.08)
    return blade(x + (noise(seed + k + 40) - 0.5) * w * 5, y + (noise(seed + k + 80) - 0.3) * w * 2.4, fall + (noise(seed + k + 120) - 0.5) * 44, 4 + w * 3.4 * noise(seed + k + 160), 0.95)
  }).join('')
  const lash = Array.from({ length: 9 }, (_, k) => {
    const t = 0.1 + (k / 9) * 0.8
    const [x, y] = at(curve, t)
    const { nx, ny } = frame(curve, t)
    return blade(x + nx * w * 1.5, y + ny * w * 1.5, fall + (noise(seed + k + 200) - 0.5) * 40, w * 1.9, 0.6)
  }).join('')
  // O sangue não corre em linha limpa: empapa mecha por mecha, cada vez mais fino.
  const trickle = run && Array.from({ length: 22 }, (_, k) => {
    const u = k / 22
    const [x, y] = at(curve, 0.35 + 0.5 * noise(seed + k + 330))
    const spread = (1 - u) * w * 1.6
    return blade(x + run[0] * u + (noise(seed + k + 360) - 0.5) * spread, y + run[1] * u, 90 - run[0] * 3 + (noise(seed + k + 390) - 0.5) * 26, 4.5 + 3 * noise(seed + k + 420), 1.5 - u * 0.7)
  }).join('')
  return {
    matted, lash, trickle,
    raw: claw(curve, w * 0.95, seed + 1),
    flesh: join(claw(curve, w * 0.62, seed + 2), claw(curve, w * 0.4, seed + 3, w * 1.9, 0.12, 0.92), claw(curve, w * 0.34, seed + 4, -w * 1.8, 0.2, 0.84)),
    clot: claw(curve, w * 0.3, seed + 5, 0, 0.04, 0.8),
  }
}

const drawn = (list: Gash[]) => list.map((g) => ({ from: g.from, art: gash(g) }))
const DRAWN = {
  body: drawn(BODY),
  neck: drawn(NECK),
  face: drawn(FACE),
  foreleg: drawn(FORELEG),
  thigh: drawn(THIGH),
  laidForeleg: drawn(LAID_FORELEG),
  laidThigh: drawn(LAID_THIGH),
}

export function Wounds({ part, d, fur }: { part: keyof typeof DRAWN; d: number; fur: string }) {
  return (
    <>
      {DRAWN[part].filter(({ from }) => d >= from).map(({ from, art }) => (
        <g key={art.raw} className={d === from ? 'kitsune-wound' : undefined}>
          <path d={art.matted} fill={STAIN} opacity={Math.min(0.72, 0.4 + (d - from) * 0.05)} />
          {art.trickle && <path d={art.trickle} fill={BLOOD} opacity={0.8} />}
          <path d={art.raw} fill={FLESH} opacity={0.6} />
          <path d={art.flesh} fill={BLOOD} />
          <path d={art.clot} fill={CLOT} />
          <path d={art.lash} fill={fur} opacity={0.85} />
        </g>
      ))}
    </>
  )
}

// Raspão: a pele crua onde o pelo saiu, com os riscos finos no sentido do arrasto.
const SCRAPE = {
  raw: Array.from({ length: 44 }, (_, k) => blade(388 + 40 * noise(2420 + k), 178 + 17 * noise(2470 + k), 26 + 12 * noise(2520 + k), 8 + 8 * noise(2570 + k), 2.2)).join(''),
  lines: Array.from({ length: 24 }, (_, k) => blade(386 + 40 * noise(2620 + k), 176 + 20 * noise(2670 + k), 28 + 8 * noise(2720 + k), 12 + 10 * noise(2770 + k), 0.5)).join(''),
}
// Pelo grudado de sangue e lama: a barriga e o peito escurecem nos últimos degraus.
const MIRE = join(
  Array.from({ length: 60 }, (_, k) => {
    // A barriga sobe para trás: o y desce um décimo do que o x anda.
    const along = 90 * noise(2820 + k)
    return blade(316 + along, 228 + 14 * noise(2890 + k) - 0.1 * along, 40 + 60 * noise(2960 + k), 8 + 9 * noise(3030 + k), 1.7)
  }).join(''),
  Array.from({ length: 26 }, (_, k) => blade(306 + 14 * noise(3100 + k), 196 + 34 * noise(3140 + k), 84 + 30 * noise(3180 + k), 8 + 9 * noise(3220 + k), 1.6)).join(''),
)

export function BodyWounds({ d, fur }: { d: number; fur: string }) {
  return (
    <>
      {d >= 8 && (
        <g className={d === 8 ? 'kitsune-wound' : undefined}>
          <path d={SCRAPE.raw} fill="#C9857A" opacity={0.5} />
          <path d={SCRAPE.lines} fill="#8E2A24" opacity={0.7} />
        </g>
      )}
      {d >= 9 && <path d={MIRE} fill="#5A3A34" opacity={0.18 + (d - 9) * 0.09} />}
      <Wounds part="body" d={d} fur={fur} />
    </>
  )
}

/** Nos degraus finais o sangue sai também do focinho. */
export function FaceWounds({ d, fur }: { d: number; fur: string }) {
  return (
    <>
      <Wounds part="face" d={d} fur={fur} />
      {d >= 10 && (
        <g className={d === 10 ? 'kitsune-wound' : undefined}>
          <path d="M224 131.4C223.4 134 223.8 137 225.4 139.4C226.2 143 225.4 146 226.6 149C228 149.4 228.6 147.6 228 145.4C227.6 142.6 228 140.4 227 138C226 135.6 226.2 133.4 226.4 131.6Z" fill={BLOOD} />
          <path d="M225 133C224.8 136 226 138.4 226.6 141.4" fill="none" stroke={WET} strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
        </g>
      )}
    </>
  )
}

// Pingos: caem da barriga e da coxa até a estrada; a poça cresce nos últimos degraus.
const DRIPS: { from: number; x: number; y: number; fall: number; pace: number }[] = [
  { from: 6, x: 499, y: 236, fall: 65, pace: 3.4 },
  { from: 7, x: 331, y: 240, fall: 61, pace: 4.1 },
  { from: 9, x: 388, y: 236, fall: 66, pace: 2.7 },
  { from: 11, x: 352, y: 244, fall: 59, pace: 2.1 },
]
const POOLS: { from: number; at: Pt; rx: number; seed: number }[] = [
  { from: 6, at: [500, 303], rx: 7, seed: 3301 }, { from: 7, at: [331, 303], rx: 7, seed: 3321 }, { from: 9, at: [388, 304], rx: 15, seed: 3341 },
  { from: 11, at: [354, 305], rx: 26, seed: 3361 }, { from: 12, at: [404, 308], rx: 64, seed: 3381 },
]

// O céu no filme de sangue: um fio curvo no alto da poça.
const shineOf = ([x, y]: Pt, rx: number) => `M${pt([x - rx * 0.4, y - 0.8])}Q${pt([x, y - 1.6 - rx * 0.03])} ${pt([x + rx * 0.5, y - 0.7])}`

export function BloodOnRoad({ d }: { d: number }) {
  return (
    <g>
      {POOLS.filter((p) => d >= p.from).map(({ at: c, rx, seed }) => (
        <g key={seed} className="kitsune-pool">
          <path d={blob(c, rx, rx * 0.16 + 0.6, seed, 0.5)} fill="#4A1210" opacity={0.85} />
          <path d={blob([c[0] + rx * 0.1, c[1] - 0.3], rx * 0.6, rx * 0.07 + 0.3, seed + 7, 0.5)} fill="#8E2822" opacity={0.7} />
          <path d={shineOf(c, rx)} fill="none" stroke="#C8D4F0" strokeWidth={0.5} strokeLinecap="round" opacity={0.5} />
        </g>
      ))}
      {d < 12 && DRIPS.filter((p) => d >= p.from).map(({ x, y, fall, pace }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className="kitsune-drip" d="M0 -3.4C0.8 -1.6 1.5 -0.6 1.5 0.4C1.5 1.6 0.8 2.2 0 2.2C-0.8 2.2 -1.5 1.6 -1.5 0.4C-1.5 -0.6 -0.8 -1.6 0 -3.4Z" fill={BLOOD} style={{ '--fall': `${fall}px`, '--pace': `${pace}s` } as CSSProperties} />
        </g>
      ))}
    </g>
  )
}

// Golpe recebido: tufos de pelo que voam do lombo e, quando já há ferida, um leque de fios e gotas de sangue para trás.
const TUFTS: Pt[] = [[-40, -34], [-16, -52], [8, -60], [30, -48], [50, -30], [-56, -12], [62, -10], [0, -30], [-28, -20], [20, -72], [44, -56], [-48, -58]]
const TUFT_SHAPES = TUFTS.map((_, k) => Array.from({ length: 6 }, (_, j) => {
  const i = 3400 + k * 9 + j
  return blade((noise(i) - 0.5) * 5, (noise(i + 100) - 0.5) * 4, -20 + 50 * noise(i + 200), 5 + 5 * noise(i + 300), 0.9)
}).join(''))
const SPRAY = Array.from({ length: 16 }, (_, k) => {
  const a = -58 + 52 * noise(3800 + k)
  const reach = 26 + 44 * noise(3830 + k)
  return {
    d: blade(0, 0, a, 4 + 6 * noise(3860 + k), 1.2 + noise(3890 + k)),
    dx: Math.cos((a * Math.PI) / 180) * reach,
    dy: Math.sin((a * Math.PI) / 180) * reach + 8,
    delay: noise(3920 + k) * 0.1,
  }
})

// Onde o corte deste degrau abriu; nos que só ferem a cabeça ou as patas, o golpe passa pelo flanco.
const SLASH: Pt[][] = [-7, 0, 7].map((off, k): Pt[] => [[-26 + k * 3, -24 + off], [-8, -16 + off], [12, 2 + off], [24 - k * 4, 26 + off]])
const slashAt = (d: number) => at((BODY.find((g) => g.from === d) ?? BODY[2]).curve, 0.5)

// Lâmina fina ao longo da curva, com as duas pontas em agulha.
const sliver = (curve: Pt[], w: number) => {
  const side = (k: number) => Array.from({ length: 13 }, (_, i): Pt => {
    const t = i / 12
    const [[x, y], { nx, ny }] = [at(curve, t), frame(curve, t)]
    const h = k * w * Math.sin(Math.PI * t)
    return [x + nx * h, y + ny * h]
  })
  return `M${side(1).map(pt).join('L')}L${side(-1).reverse().map(pt).join('L')}Z`
}

/** Três riscos de luz que cruzam o corpo no instante do golpe. */
export const Slash = ({ d }: { d: number }) => (
  <g transform={`translate(${pt(slashAt(d))})`}>
    {SLASH.map((curve, k) => (
      <g key={k} className="kitsune-slash" style={{ '--i': k } as CSSProperties}>
        <path d={sliver(curve, 2.6 - k * 0.4)} fill="#7FC4FF" opacity={0.5} />
        <path d={sliver(curve, 1.1 - k * 0.2)} fill="#FFFFFF" />
      </g>
    ))}
  </g>
)

export function HitBurst({ d, fur }: { d: number; fur: string }) {
  return (
    <g transform="translate(430 168)">
      <g className="kitsune-tufts" fill={fur}>
        {TUFTS.map(([dx, dy], k) => <path key={k} d={TUFT_SHAPES[k]} style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />)}
      </g>
      {d >= 3 && (
        <g className="kitsune-spray" fill={BLOOD}>
          {SPRAY.map(({ d: drop, dx, dy, delay }, k) => (
            <path
              key={k}
              d={drop}
              style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, animationDelay: `${delay.toFixed(2)}s` } as CSSProperties}
            />
          ))}
        </g>
      )}
    </g>
  )
}
