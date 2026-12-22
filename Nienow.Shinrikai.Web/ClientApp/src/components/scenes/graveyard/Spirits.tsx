import { num, samples, STILL } from '../../battle/art'
import { crack, DIRT, GLOW, pick, W, WIDE, type Yard } from './layout'

/*
 * O que não é pedra: os fogos-fátuos, as almas que saem dos túmulos à medida que o dragão se fere (a dele vaza e as
 * acorda), as mãos de osso que rompem a terra perto do fim e a névoa rasteira em duas alturas. Derrotado, as almas se
 * soltam e sobem para o céu que clareia.
 */

// Fogos-fátuos: posição, raio e período.
const WISPS: [number, number, number, number][] = [[156, 240, 2.4, 4.2], [330, 228, 1.8, 5.1], [476, 214, 2.2, 3.7], [590, 246, 2, 4.6], [770, 232, 2.3, 5.4], [946, 240, 1.7, 4], [1120, 226, 2.4, 4.9], [1310, 244, 2, 3.9]]
const FLAME = 'M0 2.4C-2.4 1.6 -2.2 -1.4 -0.8 -3C-0.6 -4.6 0.4 -6 1.6 -7C1.2 -5 2.6 -3.4 2.4 -0.8C2.2 1.4 1.4 2.4 0 2.4Z'
const Wisp = ({ x, y, r, dur }: { x: number; y: number; r: number; dur: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g>
      {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;4 -6;-3 -11;-5 -4;0 0" dur={`${dur}s`} repeatCount="indefinite" />}
      <circle r={r * 5} fill="url(#graveyard-wisp)">
        {!STILL && <animate attributeName="opacity" values="0.9;0.45;1;0.9" dur={`${dur * 0.8}s`} repeatCount="indefinite" />}
      </circle>
      <path d={FLAME} transform={`scale(${num(r * 0.55)})`} fill={GLOW} />
      <circle cy={-0.4} r={r * 0.55} fill="#EFFFE4" />
    </g>
  </g>
)

// Alma: capuz, ombros e a cauda que se desfaz; duas poses que o vento alterna.
const SHROUD = [
  'M0 -34C-8 -34 -9 -26 -9 -20C-14 -16 -13 -8 -12 -2C-13 6 -9 12 -11 20C-7 16 -6 22 -4 27C-2 20 1 22 3 30C4 21 7 20 9 23C8 14 12 8 11 0C12 -8 13 -16 9 -20C9 -26 8 -34 0 -34Z',
  'M0 -34C-8 -34 -9 -26 -9 -20C-13 -16 -14 -8 -13 -2C-11 6 -12 12 -8 21C-6 15 -3 20 -5 28C0 21 2 21 6 28C5 20 9 18 11 20C10 13 11 8 12 0C13 -8 12 -16 9 -20C9 -26 8 -34 0 -34Z',
]
const Ghost = ({ x, y, k, i, freed }: { x: number; y: number; k: number; i: number; freed: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <g className={freed ? 'graveyard-freed' : 'graveyard-ghost'} style={{ animationDelay: `${freed ? i * 0.35 : 0}s` }}>
      <g>
        {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;2 -5;-1 -8;0 0" dur={`${4.6 + (i % 3) * 0.7}s`} repeatCount="indefinite" />}
        <ellipse cy={-6} rx={27} ry={40} fill="url(#graveyard-wisp)" opacity={0.6} />
        <path d={SHROUD[0]} fill="url(#graveyard-ghost)">
          {!STILL && <animate attributeName="d" values={[...SHROUD, SHROUD[0]].join(';')} dur={`${2.6 + (i % 3) * 0.4}s`} repeatCount="indefinite" />}
        </path>
        <path d="M-6 -20C-7 -29 -4 -32 0 -32C4 -32 7 -29 6 -20C4 -14 -4 -14 -6 -20Z" fill="#0C2A16" opacity={0.5} />
        {/* Rosto: serena ao ser libertada, aflita enquanto está presa. */}
        {freed
          ? <path d="M-4 -23Q-2.6 -21.6 -1.2 -23M1.2 -23Q2.6 -21.6 4 -23M-1.4 -18.6Q0 -17.6 1.4 -18.6" fill="none" stroke="#EFFFE4" strokeWidth={0.9} strokeLinecap="round" />
          : <path d="M-3.8 -23a1.5 2 0 1 0 3 0a1.5 2 0 1 0 -3 0M0.8 -23a1.5 2 0 1 0 3 0a1.5 2 0 1 0 -3 0M-1.3 -17.6a1.3 2 0 1 0 2.6 0a1.3 2 0 1 0 -2.6 0" fill="#EFFFE4" />}
        <path d="M-8.6 -18C-13 -10 -15 -8 -18 -8.6M-18 -8.6l-2.6 -1M-18 -8.6l-2.8 .8M-18 -8.6l-1.8 2.2M8.6 -18C12 -8 14 -5 17 -5M17 -5l2.6 -.8M17 -5l2.6 1M17 -5l1.4 2.2" fill="none" stroke="#B8FFB4" strokeWidth={1.3} strokeLinecap="round" opacity={0.6} />
        <path d="M-7 -8C-8 0 -6 8 -8 15M-2 -10C-3 0 0 10 -2 20M4 -10C3 -2 6 6 4 18" fill="none" stroke="#DFFFD8" strokeWidth={0.7} opacity={0.4} />
      </g>
    </g>
  </g>
)
// Em cada tela, as almas saem na ordem; x, y e escala.
const HAUNTS: [number, number, number][] = [[250, 252, 0.7], [560, 250, 0.8], [116, 254, 0.62], [420, 248, 0.68], [654, 252, 0.6]]

/** Fogos-fátuos e almas: ficam atrás das pedras da frente. */
export const Spirits = ({ ghosts, dawn }: Yard) => (
  <g>
    {!dawn && WISPS.map(([x, y, r, dur]) => <Wisp key={x} x={x} y={y} r={r} dur={dur} />)}
    {[0, WIDE / 2].flatMap((dx) => HAUNTS.slice(0, ghosts).map(([x, y, k], i) => <Ghost key={`${dx}-${i}`} x={x + dx} y={y} k={k} i={i} freed={dawn} />))}
  </g>
)

// Mão de osso que rompe a terra: os dois ossos do antebraço, o carpo e os dedos crispados.
const FINGERS: [number, number, number, number, number][] = [[-3.6, -17, -7.6, -21, -6.4], [-1.6, -18, -3.4, -24, -1], [0.4, -18, 1, -25, 3.4], [2.2, -17.4, 5, -22.6, 7], [3, -15, 7.6, -16.6, 8.6]]
const HAND = FINGERS.map(([x, y, mx, my, tx]) => `M${x} ${y}L${mx} ${my}L${tx} ${my + (tx > 8 ? -3 : 3.4)}`).join('')
const KNUCKLES = FINGERS.map(([x, y, mx, my]) => `M${x} ${y}h.01M${mx} ${my}h.01`).join('')
const Hand = ({ x, y, k, turn, i }: { x: number; y: number; k: number; turn: number; i: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="graveyard-hand" style={{ animationDelay: `${i * 0.22}s` }}>
      <g transform={`rotate(${turn}) scale(${k})`}>
        {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values="-4;5;-2;-4" dur={`${2.3 + (i % 3) * 0.5}s`} repeatCount="indefinite" />}
        <path d="M-1.8 4L-1.4 -13M1.8 4L1.2 -13" stroke={DIRT.bone} strokeWidth={1.7} strokeLinecap="round" />
        <path d="M-2.3 4L-1.9 -12" stroke={DIRT.boneLit} strokeWidth={0.5} />
        <path d="M-3 -13C-3 -16 3 -16 2.8 -13L1.6 -12H-1.8Z" fill={DIRT.bone} stroke={DIRT.boneDark} strokeWidth={0.4} />
        <path d={HAND} fill="none" stroke={DIRT.bone} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        <path d={KNUCKLES} stroke={DIRT.boneLit} strokeWidth={1.9} strokeLinecap="round" />
      </g>
    </g>
    <path d="M-9 3C-7 -2 -3 -1 0 -2.4C3 -1 7 -2 9 3Z" fill="#1A241C" />
    <path d="M-9 3C-7 -2 -3 -1 0 -2.4" fill="none" stroke="#6C8568" strokeWidth={0.6} />
  </g>
)
const GRASPS: [number, number, number, number][] = [[60, 303, 1, -12], [186, 306, 0.9, 10], [318, 302, 0.8, -6], [470, 305, 1, 14], [586, 302, 0.9, -14], [668, 306, 0.85, 8]]
export const Hands = () => (
  <g>{[0, WIDE / 2].flatMap((dx) => GRASPS.filter(([x]) => x + dx < WIDE - 16).map(([x, y, k, turn], i) => <Hand key={`${dx}-${i}`} x={x + dx} y={y} k={k} turn={turn} i={i} />))}</g>
)

// Névoa: lençóis elípticos que se sobrepõem; y, espessura e semente mudam a cada altura.
const fog = (y: number, thick: number, seed: number) => samples(8).slice(0, -1).map((u, k) => {
  const rx = pick(seed + k, 80, 150)
  const x = 90 + u * 560
  return { x, y: y + pick(seed + k + 20, -7, 7), rx: Math.min(rx, x, W - x), ry: rx * thick }
})
const bank = (list: ReturnType<typeof fog>) => <g fill="url(#graveyard-fog)">{list.map(({ x, y, rx, ry }, k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} />)}</g>
export const HIGH_FOG = bank(fog(258, 0.13, 40))
export const LOW_FOG = bank(fog(294, 0.1, 90))

/*
 * Fendas por onde a alma vaza no chão do ossário: cada faixa de dano abre mais uma leva, com o brilho verde na borda e
 * as centelhas que sobem dela.
 */
const RIFTS = Array.from({ length: 12 }, (_, k): { x: number; y: number; d: string } => {
  const [x, y] = [46 + k * 110 + pick(k + 5, -18, 18), 312 + (k % 3) * 5]
  return { x, y, d: crack([x, y], k % 2 ? 176 : 6, pick(k + 25, 26, 42), k * 9 + 4) + crack([x, y], k % 2 ? 22 : 160, pick(k + 45, 14, 26), k * 9 + 60) }
})
export const Rifts = ({ s, dawn }: Yard) => dawn ? null : (
  <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    {RIFTS.filter((_, k) => k % 3 < s).map(({ x, y, d }, k) => (
      <g key={x} className="graveyard-rift">
        <ellipse cx={x} cy={y} rx={34} ry={8} fill="url(#graveyard-wisp)" opacity={0.7} />
        <path d={d} stroke="#1E7A3A" strokeWidth={2.2} opacity={0.7} />
        <path d={d} stroke="#A8FFAE" strokeWidth={0.8}>
          {!STILL && <animate attributeName="opacity" values="1;0.5;1" dur={`${2.2 + (k % 3) * 0.5}s`} repeatCount="indefinite" />}
        </path>
        {!STILL && [-10, 2, 13].map((dx, i) => (
          <circle key={dx} cx={x + dx} cy={y} r={0.9} fill="#D9FFD0" opacity={0}>
            <animate attributeName="cy" values={`${y};${y - 34 - i * 6}`} dur={`${2.6 + i * 0.5}s`} begin={`${-(k * 0.7 + i)}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.9;0" dur={`${2.6 + i * 0.5}s`} begin={`${-(k * 0.7 + i)}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    ))}
  </g>
)

// Folhas que o vento carrega: atraso, altura, escala e duração da travessia.
const DRIFT: [number, number, number, number][] = [[0, 150, 1, 13], [4, 206, 0.8, 11], [7.5, 92, 0.9, 15], [2.2, 246, 1.2, 9.5], [9, 178, 0.7, 12], [5.6, 268, 1.1, 8.8]]
/** Folhas mortas levadas pelo vento, da direita para a esquerda, girando; param de cair quando o dia clareia. */
export const Drift = () => STILL ? null : (
  <g fill="#4A4A2C">
    {DRIFT.map(([begin, y, k, dur], i) => (
      <g key={i} transform="translate(-40 0)">
        <animateTransform attributeName="transform" type="translate" values={`720 ${y - 40};500 ${y};330 ${y - 22};140 ${y + 16};-40 ${y - 8}`} dur={`${dur}s`} begin={`${-begin}s`} repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0;200;150;420;360" dur={`${2.6 + k}s`} repeatCount="indefinite" />
          <path d="M-4 0Q0 -2.8 4.4 0Q0 2.6 -4 0Z" transform={`scale(${k})`} />
          <path d="M-5.4 0.4L4 0" stroke="#8D8A5C" strokeWidth={0.4} />
        </g>
      </g>
    ))}
  </g>
)

export const SPIRIT_DEFS = (
  <>
    <radialGradient id="graveyard-wisp">
      <stop offset="0" stopColor={GLOW} stopOpacity={0.5} />
      <stop offset="1" stopColor={GLOW} stopOpacity={0} />
    </radialGradient>
    <linearGradient id="graveyard-ghost" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#D9FFD0" stopOpacity={0.75} />
      <stop offset=".55" stopColor="#7CE08C" stopOpacity={0.42} />
      <stop offset="1" stopColor="#3DA85A" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="graveyard-fog">
      <stop offset="0" stopColor="#B4CFB0" stopOpacity={0.26} />
      <stop offset=".6" stopColor="#B4CFB0" stopOpacity={0.1} />
      <stop offset="1" stopColor="#B4CFB0" stopOpacity={0} />
    </radialGradient>
  </>
)
