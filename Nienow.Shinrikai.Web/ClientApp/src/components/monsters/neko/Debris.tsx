import type { CSSProperties } from 'react'
import { blob, noise, num, useDef, type Pt } from '../../battle/art'
import { blade } from '../kitsune/fur'
import { FUR, INDIGO } from './coat'

/*
 * O que gruda nela, o que ela arranca e o que cai: sementes e carrapichos do campo de outono, a folha do enoki, a água
 * e o orvalho no pelo, o papel e as ripas do shōji que ela atravessa e o tenugui que voa do varal para a cabeça dela.
 */
const vars = (dx: number, dy: number, turn = 0, i = 0) => ({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${turn}deg`, '--i': i }) as CSSProperties

// Semente de susuki: o grão pontudo com o tufo de seda aberto em leque. Onde, giro e em que faixa aparece.
const SEEDS = [[364, 188, -30, 2], [372, 208, 10, 2], [346, 238, 40, 2], [358, 170, -60, 3], [330, 236, 20, 3], [369, 230, 70, 3]]
const GRAIN = 'M0 -0.2C1 -1.2 2.8 -1.4 4 -0.7C2.8 0.1 1 0.4 0 -0.2Z'
const SILK = Array.from({ length: 9 }, (_, k) => blade(3.6, -0.7, -44 + k * 11, 4.4 + noise(k + 20) * 1.6, 0.16, 0.1)).join('')
// Carrapicho de onamomi (Xanthium): o fruto em ovo, coberto de ganchos que se prendem no fio, com o lado de baixo escuro.
const BURRS: Pt[] = [[352, 200], [338, 252], [366, 244], [326, 214], [373, 197], [340, 261], [360, 226], [334, 190], [357, 254], [350, 182]]
const BURR = 'M0 -2.6C1.5 -2.4 2 -0.9 1.9 0.5C1.8 1.9 1 2.7 0 2.7C-1 2.7 -1.8 1.9 -1.9 0.5C-2 -0.9 -1.5 -2.4 0 -2.6Z'
const HOOKS = Array.from({ length: 15 }, (_, k) => {
  const a = (k / 15) * 2 * Math.PI
  const [x, y] = [Math.cos(a) * 1.7, Math.sin(a) * 2.4]
  return `M${num(x)} ${num(y)}q${num(Math.cos(a) * 1)} ${num(Math.sin(a) * 1)} ${num(Math.cos(a + 0.5) * 1.3)} ${num(Math.sin(a + 0.5) * 1.3)}`
}).join('')
const SPINES = [[-0.8, -1.2], [0.5, -1.4], [-0.2, -0.2], [1, 0.2], [-1, 0.8], [0.4, 1.2]].map(([x, y]) => `M${x} ${y}l.4 -.5`).join('')

export const Stuck = ({ s, lost }: { s: number; lost: number }) => (
  <>
    {SEEDS.filter(([, , , from]) => s >= from).map(([x, y, turn]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
        <path d={SILK} fill="#EFE6D0" opacity={0.85} />
        <path d={GRAIN} fill="#A8864C" stroke="#5E4622" strokeWidth={0.2} />
      </g>
    ))}
    {/* Um a mais a cada ponto de vida perdido rolando no campo; o pelo em volta fica repuxado. */}
    {BURRS.slice(0, Math.floor(lost * 12)).map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${num(noise(i + 960) * 180)}) scale(.86)`}>
        <ellipse cx="0.5" cy="0.7" rx="2.8" ry="3.4" fill="#120A06" opacity={0.4} />
        <path d={HOOKS} fill="none" stroke="#8E7C42" strokeWidth={0.3} strokeLinecap="round" />
        <path d={BURR} fill="#6E5C2E" />
        <path d="M-1.8 0.7C-1 1.5 1 1.5 1.9 0.5C1.8 1.9 1 2.7 0 2.7C-1 2.7 -1.7 2 -1.8 0.7Z" fill="#3E3218" opacity={0.7} />
        <path d={SPINES} stroke="#C8B46C" strokeWidth={0.3} strokeLinecap="round" />
      </g>
    ))}
  </>
)

// Folha amarela do enoki do ichirizuka: assimétrica na base, serrilhada só da metade para cima, com três nervuras fortes.
const LEAF = 'M0.2 5C-1.6 4.4 -2.9 2.6 -3 0.6L-3.4 -0.4L-2.9 -0.8L-3.1 -1.9L-2.5 -2.2L-2.4 -3.4L-1.7 -3.6L-1.2 -5L0 -6.8L0.9 -5.2L1.5 -4L2.3 -3.6L2.4 -2.6L3 -2.1L2.9 -1L3.3 -0.4C3.4 2 2 4.4 0.2 5Z'
const VEINS = 'M0.3 7.6Q0.4 2 0 -5.6M0.2 4.2Q-1.6 2.2 -2.2 -0.6M0.2 4.2Q1.9 2.4 2.4 -0.8M0.1 1L-1.7 -1.6M0.1 1L1.8 -1.6M0 -1.6L-1.2 -3.4M0 -1.6L1.2 -3.4'
export const Leaf = ({ dry }: { dry: boolean }) => (
  <>
    <path d={LEAF} fill={dry ? '#8E6C30' : '#CFA244'} stroke="#5A4018" strokeWidth={0.25} />
    <path d="M0.2 5C-1.6 4.4 -2.9 2.6 -3 0.6L-2.5 -2.2L0 -6.8Z" fill="#6E4E1C" opacity={0.35} />
    <path d={blob([1.4, 0.4], 0.8, 0.6, 5, 0.6) + blob([-1, -2.4], 0.5, 0.7, 9, 0.6)} fill="#5E3A14" opacity={0.6} />
    <path d={VEINS} fill="none" stroke="#5A4018" strokeWidth={0.28} strokeLinecap="round" opacity={0.8} />
  </>
)

// Gota pousada no pelo: escura do lado da luz, clara do outro, com o ponto de brilho, como toda gota de verdade.
const Bead = ({ at: [x, y], r }: { at: Pt; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r})`}>
    <ellipse cx="0.2" cy="0.5" rx="1.1" ry="0.9" fill="#0E1420" opacity={0.35} />
    <circle r="1" fill="#BCD6F0" opacity={0.75} />
    <path d="M-0.7 0.3A0.8 0.8 0 0 0 0.7 0.3A1 1 0 0 1 -0.7 0.3Z" fill="#FFFFFF" />
    <circle cx="-0.35" cy="-0.4" r="0.26" fill="#FFFFFF" />
  </g>
)
const WET: Pt[] = [[305, 175], [299, 195], [311, 211], [337, 167], [343, 195], [327, 225]]
const DEW: [number, number, number][] = [[300, 170, 1.2], [312, 196, 1], [326, 184, 1.4], [346, 214, 1.1], [336, 236, 1.3], [318, 224, 0.9], [360, 196, 1]]
/** Molhada pela concha enquanto luta; caída ao amanhecer, é o orvalho que pousa nela. */
export const Beads = ({ s, lost }: { s: number; lost: number }) => (
  <>
    {s >= 1 && WET.slice(0, Math.ceil(lost * 8)).map((p) => <Bead key={p[0]} at={p} r={0.9} />)}
    {s === 4 && DEW.map(([x, y, r]) => <Bead key={x} at={[x, y]} r={r} />)}
  </>
)

// O papel do shōji sai em pedaços de borda fibrosa, uns de frente e outros dobrados, e as ripas da grade (kumiko)
// partidas em lasca, mais pesadas, caem perto. De onde sai, deslocamento e giro de cada um.
const PAPERS = [[130, 240, -40, -30, 200], [138, 250, 30, -50, -160], [124, 262, -50, 10, 120], [146, 236, 60, -20, -220], [134, 270, 40, 30, 90], [120, 248, -30, -60, 260], [142, 258, 70, 10, -120], [128, 230, 16, -44, 300], [150, 266, 52, 26, -80]]
const SHEETS = PAPERS.map((_, k) => blob([0, 0], 4 + noise(k + 30) * 4, 2.6 + noise(k + 50) * 2.6, k * 17 + 3, 0.9, noise(k) * 90))
const FIBRES = PAPERS.map((_, k) => Array.from({ length: 6 }, (__, i) => blade((noise(k * 7 + i) - 0.5) * 8, (noise(k * 7 + i + 30) - 0.5) * 5, noise(k * 7 + i + 60) * 360, 2.4, 0.2)).join(''))
const LATHS = [[128, 232, -26, 50, 160], [140, 244, 34, 48, -120], [122, 256, -36, 36, 80], [148, 262, 44, 30, -200], [134, 226, 10, 56, 240]]
const LATH = 'M-6 -0.9L5 -1L6.6 -0.4L4.6 0L7.4 0.6L-5.4 0.9L-7 0.3L-5.6 -0.1Z'
export const Burst = () => (
  <>
    {PAPERS.map(([x, y, dx, dy, turn], i) => (
      <g key={i} transform={`translate(${x} ${y})`}>
        <g className="neko-scrap" style={vars(dx, dy, turn, i)}>
          <path d={FIBRES[i]} fill="#FFF4D4" />
          <path d={SHEETS[i]} fill={i % 3 ? '#F6E6BC' : '#D8BC84'} />
          <path d={i % 2 ? 'M-3 -1.4L3.4 0.8L1.6 2.6Z' : 'M-2.6 1.2L2.8 -1.8L3 0.6Z'} fill="#B08A50" opacity={0.45} />
        </g>
      </g>
    ))}
    {LATHS.map(([x, y, dx, dy, turn], i) => (
      <g key={i} transform={`translate(${x} ${y})`}>
        <g className="neko-scrap" style={vars(dx, dy, turn, i)}>
          <path d={LATH} fill="#4A2E16" />
          <path d="M-5.6 -0.8L5 -0.9L4.6 -0.4L-5 -0.3Z" fill="#B08650" />
        </g>
      </g>
    ))}
  </>
)

// O tenugui do patrão no ar, embolado pelo vento da corrida dela, com as bolinhas do shibori e as pontas desfiadas.
const FLYING = 'M261 228C266 225 273 230 281 226.6C279 236 283 243 279.6 251C281.6 256 280 259 281 263C275 260.6 269 265.6 262 262.4C264.6 255 260 249 262.6 241C260.6 236 262.8 232 261 228Z'
const BILLOWS = 'M266 227.4C264.6 238 268.6 248 266 263C270 262 268.6 250 270.4 243C269 238 270.6 232 269 228ZM276.6 228C274.6 238 279 246 275.6 261.4C279 258 278 249 279.6 244C277.6 238 279.6 232 279 227.4Z'
const DOTS = Array.from({ length: 13 }, (_, k): Pt => [264 + noise(k + 140) * 14, 231 + noise(k + 160) * 28])
export const FlyingCloth = () => (
  <g className="neko-cloth-fly">
    <path d={FLYING} fill={INDIGO[0]} stroke="#14203A" strokeWidth={0.4} />
    <path d={DOTS.map(([x, y]) => `M${num(x)} ${num(y)}h.1`).join('')} stroke="#E4E2DA" strokeWidth={1.7} strokeLinecap="round" opacity={0.8} />
    <circle cx="271" cy="245" r="4.4" fill="none" stroke="#E8E4D8" strokeWidth={0.8} />
    <text x="271" y="247.2" fontSize="5.6" textAnchor="middle" fill="#E8E4D8" fontFamily="serif">水</text>
    <path d={BILLOWS} fill="#0C1630" opacity={0.45} />
    <path d="M262 262.4l-1.6 2.8M265.6 263l-.6 3M269.4 263l.2 2.8M273.4 261.8l.8 2.6M277.4 261.8l1.2 2.6M281 263l1.8 2" fill="none" stroke={INDIGO[0]} strokeWidth={0.5} strokeLinecap="round" />
  </g>
)

// Ao cair de faixa ela reage uma vez: molhada, sacode a cabeça e espirra água; o tenugui rasga e um retalho cai com
// tufos de pelo; as caudas desabam no chão, e na derrota o corpo inteiro, levantando poeira.
const SHAKEN = Array.from({ length: 18 }, (_, k) => {
  const [a, r] = [(k / 18) * 2 * Math.PI, 26 + noise(k + 900) * 24]
  return { x: 300 + Math.cos(a) * 18, y: 112 + Math.sin(a) * 16, dx: Math.cos(a) * r, dy: Math.sin(a) * r - 6, turn: (a * 180) / Math.PI, size: 0.8 + noise(k + 920) }
})
const DROP = 'M2.6 0C1.4 -1 -0.4 -1.2 -1.2 -0.6C-1.9 -0.2 -1.9 0.2 -1.2 0.6C-0.4 1.2 1.4 1 2.6 0Z'
const RAG = 'M332 130C334.4 131.4 337 130.6 339 131.6C338.2 133.6 338.8 135.6 337.4 137.4C335 136.6 333 137 331 135.6C332 133.8 331.4 131.8 332 130Z'
const TUFTS: [number, number, number][] = [[320, 160, -140], [346, 176, 100], [310, 196, -60], [332, 206, 170]]
const TUFT = Array.from({ length: 8 }, (_, k) => blade(0, 0, 40 + k * 14, 5 + noise(k + 940) * 4, 0.5, 0.2)).join('')
const LANDINGS = { 3: [[448, 296], [480, 298], [414, 292], [326, 300], [352, 300]], 4: [[310, 300], [350, 302], [392, 302], [436, 300], [470, 300]] }

export function Tumble({ s }: { s: number }) {
  const dust = useDef().url('neko-dust')
  return (
    <>
      {s === 1 && SHAKEN.map(({ x, y, dx, dy, turn, size }, i) => (
        <g key={i} className="neko-shake-drop" style={vars(dx, dy)}><path d={DROP} fill="#D8ECFA" transform={`translate(${num(x)} ${num(y)}) rotate(${num(turn)}) scale(${num(size)})`} /></g>
      ))}
      {s === 2 && (
        <>
          <g className="neko-rag">
            <path d={RAG} fill={INDIGO[0]} stroke="#14203A" strokeWidth={0.3} />
            <path d="M334 132.4h.1M336.4 134.8h.1" stroke="#E4E2DA" strokeWidth={1.2} strokeLinecap="round" />
            <path d="M337.4 137.4l.8 1.8M335 136.8l0 2M332.6 136.4l-.8 1.8M331 135.6l-1.6 1" fill="none" stroke={INDIGO[0]} strokeWidth={0.4} strokeLinecap="round" />
          </g>
          {TUFTS.map(([x, y, turn], i) => <g key={i} transform={`translate(${x} ${y})`}><path className="neko-fall-tuft" d={TUFT} fill={FUR[i % 3]} style={vars(0, 0, turn, i)} /></g>)}
        </>
      )}
      {(s === 3 || s === 4) && LANDINGS[s].map(([x, y], i) => <ellipse key={i} className="neko-tail-dust" cx={x} cy={y} rx={s === 4 ? 16 : 12} ry={s === 4 ? 5 : 4} fill={dust} style={vars(0, 0, 0, i)} />)}
    </>
  )
}
