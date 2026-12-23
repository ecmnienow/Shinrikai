import { noise, num, useDef, type Pt } from '../../battle/art'
import { crest, HILL, line, pick, W } from './HillsShape'
import { DAWN, NIGHT } from './layout'
import { BANKS, GRASS, HORIZON, LIPS, near, RIPPLES, SHADES, shapes, STUBBLE } from './PaddiesField'
import { Harvest } from './PaddiesHarvest'

/*
 * Arrozais alagados. A água é um espelho: o degradê dela é o céu de cabeça para baixo, o morro do cortejo aparece virado
 * em torno do horizonte (HORIZON) e cada lanterna acesa deixa um risco quente. Tudo o que é reflexo fica recortado pelos
 * tabuleiros; o que se mexe (ondulação, vaga-lumes, névoa) fica fora do recorte.
 */
const flip = (y: number) => 2 * HORIZON - y
const HILL_MIRROR = `${line(crest(HILL, 0, W, 5).map(([x, y], k): Pt => [x, flip(y) + 2 + pick(k + 9700, -0.8, 0.8)]))}V200H0Z`
// Reflexos quentes [x, y, meia-altura, faixa em que a luz se apaga]: as onze lanternas e as janelas da vila.
const LIT = [11, 8, 5, 2, 0]
const GLEAMS = [
  ...Array.from({ length: 11 }, (_, k) => [36 + k * 21.4, flip(HILL(29 + k * 21.4) - 12) + 3, 10, LIT.findIndex((n) => k >= n)]),
  [57, 222, 5, 4], [173, 222.6, 5, 3], [96, 220, 3.4, 3], [133, 219.6, 2.6, 2], [211, 220.4, 2.8, 1],
]
// Tagoto no tsuki, a lua de cada tabuleiro: só à direita, rente ao pé do morro [x, y, escala].
const MOONS = [[489, 220.8, 0.3], [484, 227.6, 0.4], [477, 237.4, 0.52], [469, 252, 0.7], [459, 272, 0.92]]

const FIREFLIES: Pt[] = [[24, 250], [52, 228], [88, 243], [131, 262], [164, 236], [192, 271], [226, 256], [262, 276], [414, 280], [492, 262]]

export function Paddies({ s }: { s: number }) {
  const def = useDef()
  const mirror = (id: string, stops: [number, string][]) => (
    <linearGradient id={def.id(`inari-paddies-${id}`)} gradientUnits="userSpaceOnUse" x1="0" y1="216" x2="0" y2="292">
      {stops.map(([at, color]) => <stop key={at} offset={at} stopColor={color} />)}
    </linearGradient>
  )
  const soft = (id: string, color: string, o: number) => (
    <radialGradient id={def.id(`inari-paddies-${id}`)}>
      <stop offset="0" stopColor={color} stopOpacity={o} />
      <stop offset=".5" stopColor={color} stopOpacity={o * 0.38} />
      <stop offset="1" stopColor={color} stopOpacity={0} />
    </radialGradient>
  )
  return (
    <g>
      <defs>
        {mirror('water', [[0, '#202B50'], [0.24, '#2C3A66'], [0.42, '#4A5B90'], [0.7, '#33437A'], [1, '#202D5A']])}
        {mirror('water-dawn', [[0, '#C08C90'], [0.24, '#E8A98E'], [0.42, '#FFD6A0'], [0.7, '#E2A09A'], [1, '#8F7FA6']])}
        {mirror('aze', [[0, '#1D2746'], [0.5, '#1A2440'], [1, '#172036']])}
        {mirror('aze-dawn', [[0, '#7E7468'], [0.5, '#5E6450'], [1, '#454E3C']])}
        {soft('gleam', '#FFB55A', 0.75)}
        {soft('moonwash', '#A9BCF0', 0.4)}
        {soft('moon', '#FFFBE6', 0.9)}
        {soft('sun', '#FFF0B8', 0.95)}
        {soft('fly', '#E6F59A', 0.8)}
        {soft('mist', '#FFE9D6', 0.8)}
        {soft('vapor', '#8FA2D8', 0.4)}
        {soft('hush', '#0A1024', 0.5)}
        <clipPath id={def.id('inari-paddies-water-clip')}><path d={shapes('w')} /></clipPath>
      </defs>

      <path d={`M0 218.8H${W}V296H0Z`} fill={def.url('inari-paddies-aze')} />
      <path className="inari-dawn" d={`M0 218.8H${W}V296H0Z`} fill={def.url('inari-paddies-aze-dawn')} opacity={DAWN[s]} />

      <path d={shapes('w')} fill={def.url('inari-paddies-water')} />
      <path className="inari-dawn" d={shapes('w')} fill={def.url('inari-paddies-water-dawn')} opacity={DAWN[s]} />
      <path d={shapes('d')} fill="#1F263C" />
      <path className="inari-dawn" d={shapes('d')} fill="#8C7460" opacity={DAWN[s]} />

      <g clipPath={def.url('inari-paddies-water-clip')}>
        <path d={HILL_MIRROR} fill="#121A34" opacity={0.62} />
        <path className="inari-dawn" d={HILL_MIRROR} fill="#7A7274" opacity={DAWN[s] * 0.75} />
        <ellipse className="inari-dawn" cx="540" cy="244" rx="130" ry="52" fill={def.url('inari-paddies-moonwash')} opacity={NIGHT[s] * [1, 0.75, 0.4, 0.25, 0][s]} />
        {GLEAMS.map(([x, y, tall, off], k) => (
          <g key={k} className="inari-vanish" opacity={s < off ? 1 : 0}>
            <ellipse cx={num(x)} cy={num(y)} rx={num(tall * 0.42)} ry={num(tall)} fill={def.url('inari-paddies-gleam')} />
            <path d={[-0.6, -0.25, 0.05, 0.4, 0.7].map((u, j) => `M${num(x - pick(k * 7 + j, 0.5, 1.6))} ${num(y + u * tall)}h${num(pick(k * 7 + j + 3, 1.2, 2.8))}`).join('')} stroke="#FFDC9A" strokeWidth={0.5} strokeLinecap="round" opacity={0.75} />
          </g>
        ))}
        {/* Uma lua em cada tabuleiro; as nuvens que cobrem a de cima apagam as de baixo. */}
        <g className="inari-dawn" opacity={[0.66, 0.5, 0.26, 0.12, 0][s]}>
          {MOONS.map(([x, y, k]) => (
            <g key={y} transform={`translate(${x} ${y}) scale(${k} ${k * 0.62})`}>
              <ellipse rx="16" ry="14" fill={def.url('inari-paddies-moon')} opacity={0.5} />
              <path d="M-7 5C-6 -4 2 -9 8 -6C3 -5 -2 0 -3 7C-5 8 -7 7 -7 5Z" fill="#FFFBEA" />
              <path d="M-9 11h15M-5 15h12M-2 19h6" stroke="#FFFBEA" strokeWidth={1.3} strokeLinecap="round" opacity={0.6} />
            </g>
          ))}
        </g>
        <ellipse className="inari-dawn" cx="318" cy="252" rx="60" ry="50" fill={def.url('inari-paddies-sun')} opacity={DAWN[s]} />
        <path d={SHADES} fill="none" stroke="#0B1226" strokeWidth={1.5} opacity={0.55} />
      </g>

      <g fill="none" strokeLinecap="round">
        <path d={STUBBLE.mirror} stroke="#0D142A" strokeWidth={0.8} opacity={0.4} />
        <path d={STUBBLE.away} stroke="#6F86A0" strokeWidth={0.4} opacity={0.6} />
        <path d={STUBBLE.close} stroke="#1A2A40" strokeWidth={0.7} />
        <path d={STUBBLE.close} stroke="#8AA0AE" strokeWidth={0.32} opacity={0.7} transform="translate(.3 -.2)" />
        <path d={STUBBLE.dry} stroke="#5F6070" strokeWidth={0.5} />
        <path className="inari-dawn" d={STUBBLE.dry} stroke="#C9A468" strokeWidth={0.5} opacity={DAWN[s]} />
        <path className="inari-dawn" d={STUBBLE.close + STUBBLE.away} stroke="#8E9A5C" strokeWidth={0.6} opacity={DAWN[s]} />
        {RIPPLES.map((d, k) => (
          <g key={k} className="inari-ripple" style={{ animationDelay: `${-k * 2.3}s` }}>
            <path className="inari-dawn" d={d} stroke="#A9BCEE" strokeWidth={0.4} opacity={0.34 * NIGHT[s]} />
            <path className="inari-dawn" d={d} stroke="#FFF2D0" strokeWidth={0.5} opacity={0.8 * DAWN[s]} />
          </g>
        ))}
      </g>

      <path d={BANKS} fill="#0C1326" opacity={0.85} />
      <path className="inari-dawn" d={BANKS} fill="#4A4C38" opacity={DAWN[s] * 0.85} />
      <g fill="none" strokeLinecap="round">
        <path d={LIPS} stroke="#7E90C2" strokeWidth={0.45} opacity={0.5} />
        <path d={GRASS} stroke="#131D33" strokeWidth={0.8} />
        <path d={GRASS} stroke="#6D83A6" strokeWidth={0.35} opacity={0.65} transform="translate(.3 -.3)" />
        <path className="inari-dawn" d={GRASS} stroke="#A09A5E" strokeWidth={0.55} opacity={DAWN[s]} />
      </g>

      <Harvest s={s} />

      {[[84, 217, 150, 5], [250, 222, 130, 5]].map(([x, y, rx, ry]) => <ellipse key={x} className="inari-dawn" cx={x} cy={y} rx={rx} ry={ry} fill={def.url('inari-paddies-vapor')} opacity={NIGHT[s] * 0.5} />)}
      {/* Fundo quieto atrás da criatura, para o pelo branco se destacar. */}
      <ellipse className="inari-dawn" cx="380" cy="206" rx="190" ry="100" fill={def.url('inari-paddies-hush')} opacity={NIGHT[s]} />

      <g className="inari-dawn" opacity={DAWN[s]}>
        {[[90, 224, 190, 10], [300, 220, 220, 8], [40, 240, 120, 7], [220, 250, 130, 6]].map(([x, y, rx, ry], k) => (
          <ellipse key={y} className={k % 2 ? 'inari-mist' : undefined} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('inari-paddies-mist')} />
        ))}
      </g>

      <g className="inari-dawn" opacity={NIGHT[s]}>
        <g className="inari-gust-drift">
          {FIREFLIES.map(([x, y], k) => (
            <g key={x} className="inari-firefly" style={{ animationDelay: `${num(-noise(k + 540) * 5)}s` }}>
              <circle cx={x} cy={y} r={num(near(y) * 6 + 1)} fill={def.url('inari-paddies-fly')} />
              <circle cx={x} cy={y} r={0.7} fill="#F6FFC4" />
            </g>
          ))}
        </g>
      </g>
    </g>
  )
}
