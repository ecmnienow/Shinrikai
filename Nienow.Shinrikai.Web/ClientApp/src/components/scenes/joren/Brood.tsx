import { num, STILL, type Pt } from '../../battle/art'
import { FIRE, type Joren } from './layout'
import { light, moonward } from './near'

/*
 * Os filhotes que cospem fogo: Toriyama Sekien os pôs em volta da jorōgumo no Gazu Hyakki Yagyō. Na isca só se vê a luz, e
 * parecem vaga-lumes rondando o poço (que em setembro já não existem); quando ela se revela, a chama mostra a aranha que a
 * segura na boca, pendurada pelo fio. Com o dano, mais filhotes descem dos cedros e andam pelo chão e pelos troncos.
 */

// Pendurada de cabeça para baixo, como a jorō na teia: as patas de trás seguram o fio e as da frente ficam livres.
const LEGS = 'M1.3 0.7L4.2 3.4L6.4 7.4L6 10.8M1.7 0.1L5.6 0.8L8.6 4L9.2 7.4M1.7 -0.6L4.8 -1.8L7.2 0.2L8 2.2M1.3 -1.1L4.4 -5.4L3.4 -10L0.3 -13M-1.3 0.7L-4 3.8L-5.4 8.2L-4.6 11.4M-1.7 0.1L-5.6 1.2L-8.2 4.8L-8.4 8M-1.7 -0.6L-4.8 -2L-7.4 -0.4L-8.4 1.4M-1.3 -1.1L-4.2 -5.8L-2.8 -10.6L-0.2 -14.4'
const JOINTS = 'M3.4 2.6L4.2 3.4M5.7 6L6.2 7M4.6 0.6L5.6 0.8M7.7 3L8.4 3.8M3.5 -4.1L4.4 -5.4M3.7 -8.6L3.4 -10M-3.2 2.9L-4 3.8M-5 6.9L-5.3 7.9M-4.6 0.9L-5.6 1.2M-7.5 3.8L-8.1 4.6M-3.4 -4.6L-4.2 -5.8M-3.2 -9.2L-2.8 -10.6'
const SPIDER = (
  <g id="joren-brood-spider">
    <path d={LEGS} fill="none" stroke="#0D1018" strokeWidth={0.8} strokeLinejoin="round" strokeLinecap="round" />
    <path d={JOINTS} stroke="#D9AE3A" strokeWidth={0.75} />
    <path d="M0 -10.4C2.4 -10 3.5 -7.6 3.2 -4.8C2.9 -2.6 1.6 -1 0 -1C-1.6 -1 -2.9 -2.6 -3.2 -4.8C-3.5 -7.6 -2.4 -10 0 -10.4Z" fill="#C79A2E" />
    <path d="M0 -10.4C2.4 -10 3.5 -7.6 3.2 -4.8C2.9 -2.6 1.6 -1 0 -1C1.5 -3 1.9 -7.4 0 -10.4Z" fill="#F2D568" />
    <path d="M-2.9 -7.8Q0 -6.6 2.9 -7.8L3.2 -6.6Q0 -5.3 -3.2 -6.6ZM-3.2 -4.8Q0 -3.5 3.2 -4.8L2.8 -3.4Q0 -2.2 -2.8 -3.4Z" fill="#23384A" />
    <path d="M-1.7 -9.9Q0 -8.4 1.7 -9.9Q0.9 -10.5 0 -10.6Q-0.9 -10.5 -1.7 -9.9Z" fill="#B3202C" />
    <path d="M0 -1.8C1.6 -1.8 2.2 -0.6 1.9 0.8C1.6 2 0.8 2.5 0 2.5C-0.8 2.5 -1.6 2 -1.9 0.8C-2.2 -0.6 -1.6 -1.8 0 -1.8Z" fill="#1A2030" />
    <path d="M0.6 -1.5C1.8 -1.2 2 0 1.7 1" fill="none" stroke="#8FA2C6" strokeWidth={0.4} />
    <path d="M-0.8 2.2L-0.5 3.5M0.8 2.2L0.5 3.5" stroke="#0D1018" strokeWidth={0.6} strokeLinecap="round" />
    <path d="M-0.7 1.5h.01M0.7 1.5h.01M-1.2 0.9h.01M1.2 0.9h.01" stroke="#FFC46A" strokeWidth={0.55} strokeLinecap="round" />
  </g>
)

// De perfil, andando: o abdome erguido atrás, os joelhos acima do corpo. As patas vão em dois jogos que se alternam.
const GAIT = ['M1.4 -4L4.4 -8L6.8 0M-0.4 -4.2L-2 -8.8L-4.6 0M2.2 -4.2L6.6 -7.2L10 -0.4M-1 -4L-5.4 -8.4L-9 -0.2', 'M0.8 -4L2.6 -8.8L4 0M-0.8 -4L-3.8 -8.6L-7 0M1.8 -4L5.8 -8L8.6 0M0.2 -4.2L0.4 -8.6L-1 0']
const Walker = ({ dur }: { dur: number }) => (
  <g>
    {GAIT.map((d, k) => (
      <path key={k} d={d} fill="none" stroke={k ? '#5D6B8C' : '#2C3448'} strokeWidth={0.8} strokeLinejoin="round" strokeLinecap="round">
        {!STILL && <animateTransform attributeName="transform" type="skewX" values={k ? '-9;9;-9' : '9;-9;9'} dur={`${dur}s`} repeatCount="indefinite" />}
      </path>
    ))}
    <path d="M-0.4 -4.6C-1.6 -8 -5 -9.4 -7.6 -8C-9.8 -6.6 -9.4 -3.8 -7 -3C-4.6 -2.2 -1.8 -2.8 -0.4 -4.6Z" fill="#C79A2E" />
    <path d="M-0.4 -4.6C-1.6 -8 -5 -9.4 -7.6 -8C-5.4 -7.6 -2.6 -6.6 -0.4 -4.6Z" fill="#F2D568" />
    <path d="M-6.4 -8.6Q-5 -6 -6 -2.8L-4.8 -2.6Q-3.6 -5.8 -5 -8.8ZM-3.4 -8Q-2 -5.8 -3 -2.7L-1.9 -3.2Q-1 -5.6 -2.3 -7.2Z" fill="#23384A" />
    <path d="M-7.6 -8C-9.8 -6.6 -9.4 -3.8 -7 -3Q-8.4 -5.4 -7.6 -8Z" fill="#B3202C" />
    <path d="M-0.8 -4.6C-0.4 -6 2 -6 3 -4.8C3.6 -3.8 2.8 -2.8 1.4 -2.8C0 -2.8 -1 -3.4 -0.8 -4.6Z" fill="#1A2030" stroke="#8FA2C6" strokeWidth={0.25} />
    <path d="M2.6 -4.7h.01M2.2 -5.1h.01" stroke="#FFC46A" strokeWidth={0.6} strokeLinecap="round" />
  </g>
)

/** O halo da chama vai atrás da aranha, que se recorta nele. */
const Halo = () => <circle r={15} fill="url(#joren-brood-glow)" />
/** A chama na boca: três línguas que sobem. (0, 0) é a boca. */
const Flame = ({ k, blow = false }: { k: number; blow?: boolean }) => (
  <g>
    {!STILL && <animateTransform attributeName="transform" type="scale" values={blow ? '0.4 0.4;1.1 1.1;0.8 0.8;1.1 1;0.4 0.4' : '1 1;0.84 1.2;1.12 0.86;0.92 1.1;1 1'} dur={`${num((blow ? 2.6 : 0.8) + (k % 5) * 0.13)}s`} repeatCount="indefinite" />}
    <path d="M-0.4 -0.4C-2.4 0.2 -3.4 2 -2.8 3.8C-2.4 5.2 -1 6 0.2 6C2 6 3.4 4.6 3.3 2.8C3.2 1.4 4 0.4 4.4 -1.4C3.2 -0.8 2.4 -0.4 1.9 0.6C1.8 -0.8 1.4 -2 0.4 -3C0.6 -1.8 0.3 -0.9 -0.4 -0.4Z" fill={FIRE.rim} />
    <path d="M-0.2 0.8C-1.6 1.4 -2.2 2.6 -1.8 3.8C-1.4 5 -0.6 5.4 0.2 5.4C1.6 5.4 2.6 4.4 2.5 3C2.4 2.2 2.8 1.6 3 0.6C2.2 1 1.8 1.4 1.5 2C1.4 1 1 0 0.4 -0.8C0.5 0 0.3 0.5 -0.2 0.8Z" fill={FIRE.body} />
    <path d="M0.2 2.2C-0.8 2.8 -1 3.6 -0.8 4.2C-0.5 4.9 0 5 0.3 5C1.1 5 1.6 4.4 1.5 3.6C1.4 3 0.8 2.8 0.2 2.2Z" fill={FIRE.core} />
  </g>
)

const LEN = 66
/** Fio, balanço e aranha; o fio some no escuro antes de chegar ao galho. */
const FIRES: [x: number, y: number, k: number, sway: number][] = [
  [152, 214, 0.86, 2.4], [58, 186, 0.8, 3], [206, 178, 0.92, 2], [10, 178, 0.7, 3.4], [176, 132, 0.7, 2.8], [574, 188, 0.86, 2.2], [76, 236, 0.74, 3], [214, 236, 0.8, 2.6],
  [622, 214, 0.76, 3], [30, 150, 0.66, 2.4], [146, 172, 0.68, 3.2], [672, 192, 0.7, 2.4], [556, 232, 0.66, 3], [190, 206, 0.62, 2.6],
]
const Fire = ({ at: [x, y, k, sway], n, state: { lure, dawn, fires } }: { at: (typeof FIRES)[number]; n: number; state: Joren }) => {
  const [dx, dy] = [moonward(x) * (10 + (n * 7) % 9), -6 - (n * 5) % 11]
  return (
    <g transform={`translate(${x} ${y - LEN})`}>
      {/* Apagada, ela sobe pelo fio e some. */}
      <g style={{ opacity: n < fires ? 1 : 0, translate: n < fires ? '0 0' : '0 -46px', transition: 'opacity 0.9s, translate 1.2s ease-in' }}>
        {!STILL && n % 2 === 0 && !dawn && <animateTransform attributeName="transform" type="rotate" values={`${-sway};${sway};${-sway}`} keyTimes="0;0.5;1" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" dur={`${num(4.4 + n * 0.37)}s`} repeatCount="indefinite" />}
        <g transform={`translate(0 ${LEN}) scale(${k})`}>
          <g style={{ opacity: lure ? 0 : 1, transition: 'opacity 1.4s 0.5s' }}>
            <g transform="translate(0 4)"><Halo /></g>
            <path d={`M0 -10V${num(-LEN / k)}`} stroke="url(#joren-brood-thread)" strokeWidth={0.5} />
            <use href="#joren-brood-spider" />
          </g>
          <g>
            {!STILL && lure && <animateTransform attributeName="transform" type="translate" values={`0 0;${dx} ${dy};${num(dx * 0.3)} ${dy * 2};${-dx} ${num(dy * 0.6)};0 0`} dur={`${11 + (n * 3) % 7}s`} repeatCount="indefinite" />}
            <g transform="translate(0 3.4)">
              {lure ? (
                <g>
                  {!STILL && <animate attributeName="opacity" values="1;0.9;0.25;0.2;0.85;1" dur={`${num(3.6 + (n % 5) * 0.7)}s`} begin={`${-n * 0.8}s`} repeatCount="indefinite" />}
                  <circle r={15} fill="url(#joren-brood-lure)" />
                  <circle r={1.7} fill="#FFF8D2" />
                </g>
              ) : <Flame k={n} />}
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

/** Filhotes maiores, na ordem em que aparecem: os que descem pelo fio e os que andam ([de, até] no plano dado por turn). */
type Hatchling = { at: Pt; size: number; drop: number } | { at: Pt; size: number; walk: number; turn: number }
const HATCHLINGS: Hatchling[] = [
  { at: [604, 196], size: 1.2, drop: 34 }, { at: [262, 311], size: 1.1, walk: 74, turn: 0 }, { at: [40, 196], size: 1.1, drop: 40 }, { at: [592, 262], size: 0.95, walk: 52, turn: -88 },
  { at: [628, 226], size: 1, drop: 48 }, { at: [560, 309], size: 1.2, walk: -66, turn: 0 }, { at: [212, 150], size: 1, drop: 30 },
]
const Hatch = ({ spec, n }: { spec: Hatchling; n: number }) => {
  const [x, y] = spec.at
  if ('drop' in spec) {
    return (
      <g transform={`translate(${x} ${y})`}>
        <g>
          {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 ${-spec.drop};0 0;0 -3;0 0;0 ${-spec.drop}`} keyTimes="0;0.4;0.52;0.7;1" calcMode="spline" keySplines=".3 0 .3 1;.4 0 .6 1;.4 0 .6 1;.6 0 .8 1" dur={`${7 + n}s`} repeatCount="indefinite" />}
          <path d="M0 -12V-90" stroke="url(#joren-brood-thread)" strokeWidth={0.5} />
          <g transform={`scale(${spec.size})`}>
            <g transform="translate(0 4)"><Halo /></g>
            <use href="#joren-brood-spider" />
            <g transform="translate(0 3.4)"><Flame k={n} blow /></g>
          </g>
        </g>
      </g>
    )
  }
  const dir = Math.sign(spec.walk)
  const len = Math.abs(spec.walk)
  return (
    <g transform={`translate(${x} ${y}) rotate(${spec.turn}) scale(${dir * spec.size} ${spec.size})`}>
      <g>
        {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${num(len * 0.55)} 0;${num(len * 0.55)} 0;${len} 0;${len} 0;0 0`} keyTimes="0;0.24;0.36;0.58;0.7;1" dur={`${12 + n}s`} repeatCount="indefinite" />}
        <ellipse cx={-1} cy={0.6} rx={9} ry={1.4} fill="#04060A" opacity={0.5} />
        <g transform="translate(6 -5)"><Halo /></g>
        <Walker dur={0.42} />
        <g transform="translate(4.6 -5) rotate(48)"><Flame k={n} blow /></g>
      </g>
    </g>
  )
}

export const Brood = (state: Joren) => (
  <g>
    {FIRES.map((f, n) => <Fire key={n} at={f} n={n} state={state} />)}
    {/* Ao amanhecer todos fogem de uma vez, em vez de sumirem. */}
    <g className={state.dawn ? 'joren-scatter' : undefined}>
      {HATCHLINGS.slice(0, state.dawn ? HATCHLINGS.length : state.brood).map((spec, n) => <Hatch key={n} spec={spec} n={n} />)}
    </g>
  </g>
)

export const BROOD_DEFS = (
  <>
    {SPIDER}
    <radialGradient id="joren-brood-glow">
      <stop offset="0" stopColor={FIRE.core} stopOpacity={0.85} />
      <stop offset=".22" stopColor={FIRE.body} stopOpacity={0.42} />
      <stop offset="1" stopColor={FIRE.body} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="joren-brood-lure">
      <stop offset="0" stopColor="#FFF1A8" stopOpacity={0.95} />
      <stop offset=".24" stopColor="#F2C95A" stopOpacity={0.45} />
      <stop offset="1" stopColor="#E8A83C" stopOpacity={0} />
    </radialGradient>
    {/* No espaço do desenho: um fio reto não tem largura, e o degradê pela caixa dele não apareceria. */}
    <linearGradient id="joren-brood-thread" gradientUnits="userSpaceOnUse" x1="0" y1="-10" x2="0" y2="-88">
      <stop offset="0" stopColor={light(false).silk} stopOpacity={0.9} />
      <stop offset="1" stopColor={light(false).silk} stopOpacity={0} />
    </linearGradient>
  </>
)
