import type { CSSProperties } from 'react'
import { blob, noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { StillFlame } from './Flames'

/*
 * Hoshi no tama, a joia em que a kitsune guarda parte da alma: flutua diante do peito dela, com uma raposa enrolada
 * dormindo na luz. Cada golpe abre uma trinca (d vem de damageOf), a luz vaza por elas e vai baixando; na derrota ela cai,
 * parte-se em duas cascas e é dali que a alma sobe para o santuário.
 */
const SPOT: Pt = [282, 260]
const FALLEN: Pt = [200, 301]
const R = 11.5

// Trinca: caminha da borda (graus) para dentro em passos quebrados e solta um galho no meio do caminho.
type Crack = { from: number; edge: number; aim: number; reach: number; seed: number }
const CRACKS: Crack[] = [
  { from: 3, edge: -62, aim: 118, reach: 8, seed: 6001 },
  { from: 4, edge: 12, aim: 196, reach: 9, seed: 6011 },
  { from: 5, edge: 150, aim: -24, reach: 8, seed: 6021 },
  { from: 6, edge: -118, aim: 54, reach: 11, seed: 6031 },
  { from: 7, edge: 74, aim: -96, reach: 10, seed: 6041 },
  { from: 8, edge: -20, aim: 168, reach: 13, seed: 6051 },
  { from: 9, edge: 196, aim: 22, reach: 12, seed: 6061 },
  { from: 10, edge: 108, aim: -70, reach: 14, seed: 6071 },
  { from: 11, edge: -88, aim: 86, reach: 19, seed: 6081 },
]
const crackPath = ({ edge, aim, reach, seed }: Crack) => {
  const steps = 5
  let [x, y] = polar(R - 0.3, edge)
  let main = `M${pt([x, y])}`
  let branch = ''
  for (let k = 0; k < steps; k++) {
    const turn = aim + (noise(seed + k) - 0.5) * 76
    const [dx, dy] = polar(reach / steps, turn)
    x += dx
    y += dy
    main += `L${pt([x, y])}`
    if (k === 1 || k === 3) {
      const [bx, by] = polar(reach * 0.2, turn + (k === 1 ? 58 : -52))
      branch += `M${pt([x, y])}l${pt([bx, by])}l${pt(polar(reach * 0.12, turn + (noise(seed + k + 9) - 0.5) * 90))}`
    }
  }
  return main + branch
}
const DRAWN = CRACKS.map((c) => ({ from: c.from, d: crackPath(c) }))

// Luz que escapa pelas trincas nos últimos degraus, em leques finos.
const SHAFTS = [-62, 12, 150, 196, 74, 108].map((deg, k) => {
  const [a, b] = [polar(R, deg - 3), polar(R, deg + 3)]
  const far = R + 13 + 8 * noise(6100 + k)
  return `M${pt(a)}L${pt(polar(far, deg - 7))}L${pt(polar(far, deg + 7))}L${pt(b)}Z`
})

// Coroa de fogo da joia flamejante (kaen hōju): três labaredas largas que nascem dos ombros da esfera e se curvam para
// cima, a do meio mais alta.
const CROWN = [
  'M-10.6 -3C-14.4 -8.4 -12.6 -14.4 -7.4 -18.4C-8.8 -14.4 -7.2 -12.6 -5 -11.4C-6.6 -8.6 -8.4 -5.8 -10.6 -3Z',
  'M10.6 -3C14.8 -7.6 14 -14.6 8.6 -20C9.4 -15.4 7.6 -13 5 -11.4C6.6 -8.6 8.4 -5.8 10.6 -3Z',
  'M-6.4 -8.6C-8.6 -15 -4 -19.6 -1.8 -27.4C0.4 -22.6 1 -20.4 3.2 -23.6C4.4 -18 8 -14.6 6.4 -8.6C2.4 -11 -2.4 -11 -6.4 -8.6Z',
]

// Raposa enrolada em volta de si, com o focinho sob a cauda.
const SLEEPER = {
  body: 'M-6.4 1.6C-6.8 -2.4 -3.6 -5.6 0.6 -5.6C4.6 -5.6 7 -2.6 6.6 0.8C6.2 4 3 6 -0.4 5.8C-3.4 5.6 -6 4 -6.4 1.6Z',
  tail: 'M6.4 0.4C6.8 4 3.4 6.8 -0.6 6.6C-3.8 6.4 -6.4 4.4 -6 2.2C-4 4 -1.6 4.4 0.8 3.8C3.2 3.2 5 2 6.4 0.4Z',
  head: 'M-7 3.4C-6 2.4 -5.2 0.6 -3.8 -0.8L-4.2 -4L-2.2 -2.2L-0.8 -4.6L0 -1.6C1.2 -0.4 1.2 1.2 0.2 2.2C-1.4 3.4 -3.6 3 -5.2 3.8C-6 4.2 -7.2 4.2 -7 3.4Z',
  lids: 'M-3.2 0.6Q-2.2 1.5 -1.2 0.7M-6.9 3.5L-6.3 3.4',
}
// Poeira de estrelas dentro da esfera, em dois braços.
const DUST = Array.from({ length: 26 }, (_, k) => {
  const t = k / 26
  const [x, y] = polar(2.4 + 7 * t, (k % 2) * 180 + 200 * t + 26 * noise(6140 + k))
  return `M${pt([x, y])}h0.01`
}).join('')

export function JewelDefs() {
  const def = useDef()
  return (
    <>
      <radialGradient id={def.id('kitsune-pearl')} cx=".62" cy=".3" r=".82">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".28" stopColor="#E2F4FF" />
        <stop offset=".62" stopColor="#8CC6F6" />
        <stop offset=".88" stopColor="#3C76C4" />
        <stop offset="1" stopColor="#1E3C80" />
      </radialGradient>
      {/* A esfera se apaga por dentro: este véu escuro cobre a luz conforme ela perde a força. */}
      <radialGradient id={def.id('kitsune-pearl-dim')} cx=".6" cy=".34" r=".8">
        <stop offset="0" stopColor="#6A7A9A" stopOpacity={0.4} />
        <stop offset="1" stopColor="#101A38" stopOpacity={0.9} />
      </radialGradient>
      <radialGradient id={def.id('kitsune-pearl-core')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
        <stop offset=".5" stopColor="#DDF2FF" stopOpacity={0.5} />
        <stop offset="1" stopColor="#9CD2FF" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kitsune-shaft')} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={R + 20}>
        <stop offset=".34" stopColor="#E8F6FF" stopOpacity={0.6} />
        <stop offset="1" stopColor="#9CD2FF" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kitsune-shell')} cx=".66" cy=".2" r=".95">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".34" stopColor="#D8EAFB" />
        <stop offset=".75" stopColor="#8FB2DC" />
        <stop offset="1" stopColor="#4C6CA4" />
      </radialGradient>
    </>
  )
}

function Sphere({ d }: { d: number }) {
  const def = useDef()
  const worn = Math.min(1, Math.max(0, d - 2) / 10)
  return (
    <>
      <g className="kitsune-jewel-crown" opacity={1 - worn * 0.75}>
        {CROWN.map((flame, k) => <path key={k} d={flame} fill={def.url('kitsune-flame-0')} />)}
        <path d={CROWN[2]} fill={def.url('kitsune-flame-1')} transform="translate(0 -3) scale(.66)" />
      </g>
      <circle r={R} fill={def.url('kitsune-pearl')} />
      <circle className="kitsune-jewel-core" r={R * 0.86} fill={def.url('kitsune-pearl-core')} />
      <g className="kitsune-jewel-dust">
        <path d={DUST} stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.85} />
        <path d="M-7 -3C-4 -8 4 -8.4 7.6 -3.6M7 3.4C4 8.2 -4 8.6 -7.6 3.8" fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.4} />
      </g>
      <g className="kitsune-jewel-sleeper">
        <path d={SLEEPER.body} fill="#3E78C2" opacity={0.75} />
        <path d={SLEEPER.tail} fill="#FFFFFF" opacity={0.9} />
        <path d={SLEEPER.head} fill="#E8F6FF" stroke="#3E78C2" strokeWidth={0.3} />
        <path d={SLEEPER.lids} fill="none" stroke="#24508E" strokeWidth={0.4} strokeLinecap="round" />
      </g>
      <circle r={R} fill={def.url('kitsune-pearl-dim')} opacity={worn * 0.8} />
      {DRAWN.filter((c) => d >= c.from).map((c) => (
        <g key={c.from} fill="none" strokeLinecap="round" strokeLinejoin="round" className={d === c.from ? 'kitsune-jewel-crack' : undefined}>
          <path d={c.d} stroke="#DFF3FF" strokeWidth={1.1} opacity={0.5} />
          <path d={c.d} stroke="#14264F" strokeWidth={0.42} />
          <path d={c.d} stroke="#FFFFFF" strokeWidth={0.24} transform="translate(.3 .3)" opacity={0.8} />
        </g>
      ))}
      {/* Lasca que falta na borda, com a espessura da casca à mostra. */}
      {d >= 9 && <path d="M7.4 -8.8L10.4 -5.2L8.2 -4L5.6 -6.4L6 -8.6Z" fill="#101A38" stroke="#BFE6FF" strokeWidth={0.4} />}
      {d >= 9 && <g className="kitsune-jewel-shafts">{SHAFTS.map((s) => <path key={s} d={s} fill={def.url('kitsune-shaft')} />)}</g>}
      <path d="M3.4 -8.8C6.4 -7.8 8.6 -5.2 9 -2.2" fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" opacity={0.95 - worn * 0.4} />
      <ellipse cx="4.4" cy="-6" rx="2.2" ry="1.3" fill="#FFFFFF" opacity={0.85 - worn * 0.4} transform="rotate(34 4.4 -6)" />
      <path d="M-9.4 3.6C-7.8 7.2 -4.6 9.6 -0.8 10.1" fill="none" stroke="#BFE6FF" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
      <circle r={R} fill="none" stroke="#1E3C80" strokeWidth={0.4} opacity={0.7} />
    </>
  )
}

// Cacos pela estrada: o que lascou nos golpes e, no fim, o resto da casca.
const SHARDS = Array.from({ length: 15 }, (_, k) => {
  const at: Pt = [-26 + 54 * noise(6200 + k), 1 + 7 * noise(6230 + k)]
  const r = 1 + 1.8 * noise(6260 + k)
  const turn = 360 * noise(6290 + k)
  const corner = (deg: number, m: number): Pt => {
    const [x, y] = polar(r * m, turn + deg)
    return [at[0] + x, at[1] + y * 0.5]
  }
  return { d: `M${pt(corner(0, 1.2))}L${pt(corner(110, 0.9))}L${pt(corner(205, 1.1))}L${pt(corner(290, 0.5))}Z`, edge: `M${pt(corner(0, 1.2))}L${pt(corner(110, 0.9))}` }
})
const Shards = ({ from, to }: { from: number; to: number }) => (
  <>
    {SHARDS.slice(from, to).map((s) => (
      <g key={s.d}>
        <path d={s.d} fill="#5E8CC4" stroke="#20386A" strokeWidth={0.25} />
        <path d={s.edge} stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.85} />
      </g>
    ))}
  </>
)

function BrokenShells() {
  const def = useDef()
  return (
    <g className="kitsune-jewel-fall">
      <path d={blob([2, 4], 27, 3.6, 6330, 0.3)} fill="#0E0A10" opacity={0.3} />
      <Shards from={0} to={8} />
      {/* A metade emborcada: a calota da pérola, com a borda quebrada apoiada na terra. */}
      <g transform="translate(-11 2) rotate(-8)">
        <path d="M-10.8 2.6C-12.4 -10.4 12.4 -10.8 10.8 2.2L8.6 0.6L6.8 2.8L4 1.2L1.6 3.4L-1 1.4L-3.8 3.4L-6.4 1.4L-8.4 3.2Z" fill={def.url('kitsune-shell')} stroke="#2C4C86" strokeWidth={0.4} />
        <path d="M2 -6.6L0.4 -3.6L2.6 -1.6L1.4 1.4M0.4 -3.6L-3.4 -2.4L-5 0.4" fill="none" stroke="#2C4C86" strokeWidth={0.45} strokeLinejoin="round" />
        <path d="M3.4 -6.2C6.8 -5.2 8.8 -3 9.4 -0.4" fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
      </g>
      {/* A metade virada para cima: a tigela com o fundo ainda morno da luz que saiu dali. */}
      <g transform="translate(12 -1) rotate(14)">
        <path d="M-10.6 -2.4C-10.4 9.6 10.4 9.6 10.6 -2.4L7.6 -4.8L5 -2.6L1.8 -5.2L-1.4 -2.8L-4.6 -5L-7.4 -2.8Z" fill={def.url('kitsune-shell')} stroke="#2C4C86" strokeWidth={0.4} />
        <path d="M-10.6 -2.4L-7.4 -2.8L-4.6 -5L-1.4 -2.8L1.8 -5.2L5 -2.6L7.6 -4.8L10.6 -2.4C8 2 -8 2 -10.6 -2.4Z" fill="#24406E" />
        <ellipse cy="-1.6" rx="6.6" ry="1.9" fill={def.url('kitsune-pearl-core')} opacity={0.8} />
        <path d="M-8.4 2.4C-5.6 6 1 7 5 5.2" fill="none" stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
        <path d="M5 -2.4L4 1L6.2 3.4" fill="none" stroke="#2C4C86" strokeWidth={0.45} />
      </g>
      <g transform="translate(0 2)"><Shards from={8} to={15} /></g>
    </g>
  )
}

/** A joia inteira, flutuando; hit e act são o número e o nome do golpe, que a faz tremer ou sair da frente da patada; ao cair (s 4), as cascas partidas ficam na estrada, à frente do focinho. */
export function Jewel({ s, d, hit, act }: { s: number; d: number; hit?: number; act?: string }) {
  const def = useDef()
  if (s === 4) {
    return (
      <g transform={`translate(${pt(FALLEN)})`}>
        <BrokenShells />
      </g>
    )
  }
  const light = 1 - Math.min(1, Math.max(0, d - 2) / 10) * 0.7
  return (
    <>
      <ellipse cx={SPOT[0]} cy="301" rx="44" ry="6" fill={def.url('kitsune-flame-glow')} opacity={light} />
      <g transform={`translate(${SPOT[0]} 299)`}><Shards from={0} to={Math.max(0, Math.min(7, d - 7))} /></g>
      <g transform={`translate(${pt(SPOT)})`}>
        <g className="kitsune-jewel">
          <circle r="42" fill={def.url('kitsune-flame-glow')} opacity={light * 0.8} />
          <circle className="kitsune-glow" r="25" fill={def.url('kitsune-flame-glow')} opacity={light} />
          <g key={hit} className={act}>
            <g className="kitsune-jewel-shake"><Sphere d={d} /></g>
            {/* Três faíscas que a circundam: apagam-se uma a cada faixa. */}
            {[0, 1, 2].slice(s).map((k) => (
              <g key={k} transform={`rotate(${k * 60 - 50}) scale(1 .42)`}>
                <g className="kitsune-jewel-mote" style={{ animationDuration: `${3.4 + k * 1.3}s` }}>
                  <circle cx={R + 6 + k * 2} r="3.4" fill={def.url('kitsune-pearl-core')} />
                  <circle cx={R + 6 + k * 2} r="0.9" fill="#FFFFFF" />
                </g>
              </g>
            ))}
            <circle className="kitsune-jewel-ring" r={R} fill="none" stroke="#DFF3FF" strokeWidth={1.4} />
            {SHARDS.slice(0, 7).map((shard, k) => (
              <path
                key={shard.d}
                className="kitsune-jewel-chip"
                d="M-1.2 0.8L0.4 -1.4L1.4 0.6Z"
                fill="#CFEBFF"
                style={{ '--dx': `${num(polar(26 + k * 3, -150 + k * 44)[0])}px`, '--dy': `${num(polar(26, -150 + k * 44)[1])}px` } as CSSProperties}
              />
            ))}
          </g>
        </g>
      </g>
    </>
  )
}

// Raposa miúda correndo dentro da chama: é a alma dela que volta ao santuário.
const SPIRIT = 'M-9 3C-7 0 -4 -1 -1 -1C2 -1.4 4 -2.6 5.4 -4.4L5.6 -7L7.2 -5.2L8.6 -7L8.8 -4.4L11.4 -2.8C10.4 -1.6 8.6 -1.4 7.4 -0.8C6 0.6 5 2 3.4 2.8L6.6 6L5 6L1 3.6C-1 3.8 -3 3.6 -4.6 3L-6.4 6.4L-7.8 6.4L-6.8 2.8C-9 4.6 -12 5.4 -14.4 4.4C-12.6 4.4 -10.6 4 -9 3Z'
const TRAIL = [0.35, 0.7, 1.05, 1.4, 1.75]

/** Derrotada, a alma sai da joia partida num kitsunebi e sobe até o santuário, no alto do morro, com um rastro de brasas. */
export function Soul() {
  const def = useDef()
  return (
    <g transform={`translate(${FALLEN[0]} ${FALLEN[1] - 12}) scale(.6)`}>
      {TRAIL.map((delay, k) => (
        <circle key={delay} className="kitsune-soul" cy={6 + k * 3} r={num(3.4 - k * 0.5)} fill="#BFE4FF" style={{ animationDelay: `${1.6 + delay}s` }} />
      ))}
      <g className="kitsune-soul" style={{ animationDelay: '1.6s' }}>
        <circle cy="2" r="50" fill={def.url('kitsune-flame-glow')} opacity={0.7} />
        <StillFlame />
        <path d={SPIRIT} fill="#FFFFFF" transform="translate(0 6) scale(.8)" />
      </g>
    </g>
  )
}
