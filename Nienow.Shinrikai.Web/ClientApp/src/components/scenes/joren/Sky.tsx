import { noise, num, pt, samples, STILL, at, frame, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { MOON, pick, poly, SKY, SUN, W, type Joren } from './layout'

/*
 * O céu do fim de setembro: índigo no alto e malva sobre a serra, a lua crescente com a parte escura acesa pela luz da
 * Terra, as nuvens em fios de outono (巻雲) que passam por ela e três gansos chegando do norte, o motivo antigo da lua com
 * gansos (月に雁). Na derrota clareia: o sol sai no colo da serra e as nuvens pegam cor por baixo.
 */
const R = 15
const STARS = Array.from({ length: 130 }, (_, k): Pt => [noise(k + 910) * W, 4 + noise(k + 1130) ** 1.5 * 118]).filter(([x, y]) => Math.hypot(x - MOON[0], y - MOON[1]) > 30)
const dots = (from: number, to: number) => STARS.slice(from, to).map((p) => `M${pt(p)}h.01`).join('')
// As que piscam, soltas: posição, raio e período.
const TWINKLE: [number, number, number, number][] = [[262, 22, 1.4, 3.3], [318, 66, 1, 4.6], [404, 16, 1.2, 3.9], [556, 28, 1.5, 5.2], [596, 74, 1, 4.1], [648, 18, 1.3, 3.6]]
const spark = (r: number) => `M0 ${-r * 2.4}Q0 0 ${r * 2.4} 0Q0 0 0 ${r * 2.4}Q0 0 ${-r * 2.4} 0Q0 0 0 ${-r * 2.4}Z`

/** Fio de nuvem ao longo da cúbica c: some nas duas pontas e tem meia largura w no miolo. */
const wisp = (c: Pt[], w: number, seed: number) => {
  const side = (s: number) => samples(16).map((t, k): Pt => {
    const [x, y] = at(c, t)
    const { nx, ny } = frame(c, t)
    const r = s * w * Math.sin(Math.PI * t) ** 1.4 * pick(seed + k + s, 0.6, 1.2)
    return [x + nx * r, y + ny * r]
  })
  return poly([...side(1), ...side(-1).reverse()])
}
// Nuvem de fios: todos no sentido do vento, com a ponta da frente erguida em gancho.
const cirrus = ([x, y]: Pt, len: number, tall: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const [dx, dy] = [(noise(seed + k) - 0.5) * len * 0.5, (noise(seed + k + 40) - 0.5) * tall]
  const l = len * pick(seed + k + 80, 0.45, 1)
  const hook = pick(seed + k + 120, 0.05, 0.16) * l
  return wisp([[x + dx - l / 2, y + dy + hook * 0.5], [x + dx - l * 0.1, y + dy + hook * 0.2], [x + dx + l * 0.3, y + dy - hook * 0.2], [x + dx + l / 2, y + dy - hook * 1.4]], pick(seed + k + 160, 0.7, 4.2), seed + k * 9)
}).join('')
// Cada nuvem: os fios e se a lua a acende.
const CLOUDS: [string, boolean][] = [
  [cirrus([478, 50], 260, 22, 17, 1300), true],
  [cirrus([322, 30], 240, 24, 15, 1600), false],
  [cirrus([376, 88], 300, 16, 14, 1900), false],
  [cirrus([610, 86], 200, 14, 12, 2200), true],
]

// Ganso em voo: corpo com o pescoço esticado e as duas asas, que batem fora de compasso.
const GOOSE = 'M-11 -0.4C-8.6 -1.4 -6 -1.2 -4 -1.4C-1 -2 3 -1.4 6.4 0C4 1.4 0 2 -3 1.2C-5 0.6 -8 0.6 -10.4 0.4Z'
const GOOSE_WINGS = ['M-2.6 -0.8C-1 -5 2 -8.6 6.6 -10.6C6 -6.6 4.6 -3 2.6 -0.6Z', 'M-2 -0.4C-2.6 -4.4 -1.6 -7.4 0.6 -10C1.8 -6.6 2 -3.4 1.4 -0.4Z']
const GEESE: [number, number, number, number][] = [[0, 0, 0.62, 0.9], [15, -6, 0.54, 1], [19, 7, 0.5, 0.84]]
const Geese = ({ fill }: { fill: string }) => (
  <g transform="translate(442 74)" fill={fill}>
    {!STILL && <animateTransform attributeName="transform" type="translate" values="720 96;560 72;240 58;-60 82;-60 82" keyTimes="0;0.24;0.62;0.9;1" dur="52s" begin="-15s" repeatCount="indefinite" />}
    {GEESE.map(([x, y, k, dur]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
        {GOOSE_WINGS.map((d, i) => (
          <path key={i} d={d} opacity={i ? 0.7 : 1}>
            {!STILL && <animateTransform attributeName="transform" type="scale" values="1 1;1.1 -0.55;1 1" dur={`${dur}s`} begin={`${-x * 0.03 - i * 0.05}s`} repeatCount="indefinite" />}
          </path>
        ))}
        <path d={GOOSE} />
      </g>
    ))}
  </g>
)

export const SKY_DEFS = (
  <>
    <linearGradient id="joren-sky-night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={SKY.top} />
      <stop offset=".3" stopColor={SKY.mid} />
      <stop offset=".58" stopColor={SKY.low} />
      <stop offset="1" stopColor="#A99ABA" />
    </linearGradient>
    <linearGradient id="joren-sky-day" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3E5488" />
      <stop offset=".2" stopColor="#7C83AE" />
      <stop offset=".36" stopColor="#D39CA4" />
      <stop offset=".5" stopColor="#F6C48C" />
      <stop offset="1" stopColor="#FBE0AE" />
    </linearGradient>
    <radialGradient id="joren-sky-halo">
      <stop offset="0" stopColor="#F3E6C8" stopOpacity={0.5} />
      <stop offset=".14" stopColor="#D9CFD2" stopOpacity={0.3} />
      <stop offset=".45" stopColor="#8E93C4" stopOpacity={0.16} />
      <stop offset="1" stopColor="#8E93C4" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="joren-sky-crescent" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stopColor="#FFFBEA" />
      <stop offset="1" stopColor={SKY.moon} />
    </linearGradient>
    <radialGradient id="joren-sky-sun">
      <stop offset="0" stopColor="#FFF9DE" />
      <stop offset=".1" stopColor="#FFEFB4" stopOpacity={0.95} />
      <stop offset=".3" stopColor="#FFC777" stopOpacity={0.55} />
      <stop offset="1" stopColor="#F79A6A" stopOpacity={0} />
    </radialGradient>
    <filter id="joren-sky-soft" filterUnits="userSpaceOnUse" x="130" y="-10" width="600" height="140"><feGaussianBlur stdDeviation="1.3 0.7" /></filter>
    <mask id="joren-sky-phase">
      <circle cx={MOON[0]} cy={MOON[1]} r={R} fill="#fff" />
      <circle cx={MOON[0] + 6.4} cy={MOON[1] - 4.6} r={13.4} fill="#000" />
    </mask>
  </>
)

const Night = () => (
  <Still name="joren-sky" box={[0, 0, W, 262]}>
    <rect width={W} height={262} fill="url(#joren-sky-night)" />
    <g fill="none" stroke={SKY.star} strokeLinecap="round">
      <path d={dots(0, 78)} strokeWidth={0.6} opacity={0.4} />
      <path d={dots(78, 108)} strokeWidth={1} opacity={0.6} />
      <path d={dots(108, 130)} strokeWidth={1.4} opacity={0.8} />
    </g>
    <circle cx={MOON[0]} cy={MOON[1]} r={150} fill="url(#joren-sky-halo)" />
    <circle cx={MOON[0]} cy={MOON[1]} r={R} fill="#4A5084" opacity={0.55} />
    <circle cx={MOON[0]} cy={MOON[1]} r={R} fill="url(#joren-sky-crescent)" mask="url(#joren-sky-phase)" />
    <path d={[[-10.6, 4, 1.9], [-7.4, 9, 1.5], [-2, 12.4, 1.3], [-12.6, -2, 1.2]].map(([x, y, r]) => `M${num(MOON[0] + x - r)} ${MOON[1] + y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`).join('')} fill="#D9C9A6" opacity={0.3} mask="url(#joren-sky-phase)" />
  </Still>
)

// A deriva é do grupo inteiro: assim o desfoque dos fios fica gravado na imagem e não custa nada por quadro.
const Clouds = ({ dawn }: { dawn: boolean }) => (
  <g>
    {!STILL && <animateTransform attributeName="transform" type="translate" values="-46 0;46 0;-46 0" dur="130s" repeatCount="indefinite" />}
    <Still name={`joren-clouds-${dawn}`} box={[130, 0, 600, 122]}>
      <g filter="url(#joren-sky-soft)">
        {CLOUDS.map(([d, lit]) => <path key={d} d={d} fill={dawn ? (lit ? '#FFE2B4' : '#F2A79A') : (lit ? SKY.cloudLit : '#7A80AE')} opacity={dawn ? 0.42 : 0.3} />)}
      </g>
    </Still>
  </g>
)

export function Sky({ dawn }: Joren) {
  return (
    <g>
      <Night />
      {!dawn && TWINKLE.map(([x, y, r, dur]) => (
        <path key={x} d={spark(r)} transform={`translate(${x} ${y})`} fill={SKY.star} opacity={0.8}>
          {!STILL && <animate attributeName="opacity" values="0.95;0.25;0.95" dur={`${dur}s`} repeatCount="indefinite" />}
        </path>
      ))}
      {dawn && (
        <g className="joren-dawn">
          <rect width={W} height={262} fill="url(#joren-sky-day)" />
          <circle cx={SUN[0]} cy={SUN[1]} r={190} fill="url(#joren-sky-sun)" />
          <circle cx={SUN[0]} cy={SUN[1]} r={15} fill="#FFFBE6" />
        </g>
      )}
      <Clouds dawn={dawn} />
      <Geese fill={dawn ? '#5A4658' : '#171B38'} />
    </g>
  )
}
