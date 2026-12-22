import { blob, noise, num, shade, useDef, type Pt } from '../../battle/art'
import { H, inLake, LAKE_D, SNOW, W, WATER, type Season } from './layout'
import { Ripples, Shore } from './Water'

/**
 * Urnersee: a água do degelo, turquesa funda e saturada. Mais escura ao longe e sob o Gitschen, onde a encosta e a mata
 * se espelham numa faixa escura e alongada rente à margem de lá, e mais clara e esverdeada no raso da margem de cá (Shore,
 * em Water.tsx). O reflexo é o grupo das montanhas espelhado e encurtado em torno de WATER, quebrado pela ondulação e
 * apagando para cá, por baixo de uma sombra azul-esverdeada própria do lago, que garante o valor escuro seja qual for o
 * desenho da montanha. Por cima, as faixas compridas de vento (escuras, encrespadas) e de calmaria (claras), o brilho
 * contido do sol, que está fora do quadro, no alto à esquerda, as rugas e, na margem de lá, o delta do Reuss com as ilhas
 * de cascalho e o caniçal.
 *
 * A vida do lago fica em LakeLife.tsx, numa camada própria.
 */

// Cores da água por estação (mais leitosa no degelo da primavera, esmeralda no verão, funda no outono, chumbo-azulada no
// inverno): sob a margem de lá (FAR), no largo (BODY) e no pé do quadro (NEAR).
const FAR = ['#286C7A', '#14606E', '#185A68', '#2A5060']
const BODY = ['#389CA8', '#1C92A2', '#218892', '#3A7686']
const NEAR = ['#35909C', '#188292', '#1C7A86', '#33687A']
// A encosta escura espelhada rente à margem de lá.
const REFLECT = ['#1C4C50', '#123E44', '#173C42', '#243E4C']
// Faixas de calmaria e cristas das rugas: o turquesa claro que a água lisa devolve.
const SHEEN = ['#A4DADE', '#84D6DE', '#8CD0DA', '#9EBAC8']
// Quanto o lago espelha as montanhas e quanto o sol aparece na água.
const MIRROR = [0.4, 0.45, 0.5, 0.36]
const SUN = [0.16, 0.24, 0.2, 0.06]
// Visto do alto da encosta, o reflexo sai bem mais curto do que a montanha.
const FLIP = `matrix(1 0 0 -0.5 0 ${1.5 * WATER})`
const REACH = 150

/*
 * Faixas de vento e de calmaria: manchas muito compridas, achatadas pela distância e largas para perto de quem olha. Onde
 * a rajada encrespa, a água escurece; onde não pega, fica lisa e clara.
 */
const lanes = (l: [number, number, number, number][], seed: number) => l.map(([x, y, rx, ry], i) => blob([x, y], rx, ry, seed + i * 13, 0.35, 1.5)).join('')
const GUSTS = lanes([[1090, 398, 210, 2.6], [880, 416, 250, 4], [1190, 438, 190, 6], [770, 456, 170, 6], [1040, 496, 290, 10], [860, 552, 200, 13], [1170, 594, 250, 18], [1030, 672, 300, 24]], 6400)
const CALMS = lanes([[1130, 420, 230, 3], [960, 446, 250, 4.4], [690, 478, 100, 4.4], [1180, 514, 190, 7], [930, 612, 210, 9], [1140, 708, 240, 13]], 6600)
// A sombra da encosta na água: mais funda e mais comprida debaixo do Gitschen, rala para o lado do delta.
const SHADOWS = lanes([[930, WATER + 10, 400, 14], [1090, WATER + 30, 280, 12], [820, WATER + 28, 200, 9], [1010, WATER + 52, 240, 8], [660, WATER + 8, 130, 6]], 6500)
// A água leitosa do Reuss entrando pelo delta e se abrindo em leque para o largo; mais forte no degelo da primavera.
const PLUME = lanes([[590, 382, 90, 5], [690, 392, 140, 7], [800, 406, 150, 8], [640, 410, 80, 7]], 6700)
const SILT = [0.4, 0.2, 0.1, 0.1]

// Delta do Reuss: as ilhas de cascalho, crescentes deitados com a beira molhada e os troncos que o rio deixou, e o caniçal.
const ISLANDS: [Pt, number, number][] = [[[548, 378], 14, 2.2], [[578, 382], 10, 1.8], [[530, 384], 8, 1.6], [[606, 377], 7, 1.4]]
const ISLANDS_D = ISLANDS.map(([c, rx, ry], i) => blob(c, rx, ry, 7360 + i * 5, 0.3)).join('')
const ISLAND_WET = ISLANDS.map(([[x, y], rx, ry]) => `M${num(x - rx)} ${num(y + ry * 0.5)}q${num(rx)} ${num(ry * 0.8)} ${num(rx * 2)} 0`).join('')
const DRIFTWOOD = ISLANDS.map(([[x, y], rx], i) => `M${num(x - rx * 0.4)} ${num(y - 0.6)}l${num(3 + noise(i + 7320) * 3)} ${num(-0.6)}`).join('')
const REEDS = Array.from({ length: 150 }, (_, i): Pt => [468 + noise(i + 7330) * 104, WATER + 1 + noise(i + 7331) ** 2 * 12]).filter((p) => p[1] < WATER + 4 || inLake(p))
  .map(([x, y], i) => `M${num(x)} ${num(y)}l${num((noise(i + 7332) - 0.5) * 1.8)} ${num(-2.4 - noise(i + 7333) * 3.6)}`).join('')
const REED = ['#8AA24E', '#7C9C46', '#B89A56', '#C4B48E']

// Névoa rente à água nas manhãs de inverno, encostada na margem de lá.
const MIST = lanes([[700, WATER + 3, 150, 4], [900, WATER - 1, 210, 5], [1130, WATER + 4, 190, 5], [1010, WATER + 13, 260, 4]], 6800)

export function Lake({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <clipPath id={def.id('fl-lake')}>
          <path d={LAKE_D} />
        </clipPath>
        <linearGradient id={def.id('fl-lake-body')} x1="0" y1={WATER} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={FAR[s]} />
          <stop offset="0.3" stopColor={BODY[s]} />
          <stop offset="1" stopColor={NEAR[s]} />
        </linearGradient>
        <linearGradient id={def.id('fl-lake-fade')} x1="0" y1={WATER} x2="0" y2={WATER + REACH} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.35" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <mask id={def.id('fl-lake-mask')} maskUnits="userSpaceOnUse" x="430" y={WATER} width={W - 430} height={REACH}>
          <rect x="430" y={WATER} width={W - 430} height={REACH} fill={def.url('fl-lake-fade')} />
        </mask>
        {/* Só desloca de lado, fileira a fileira: as beiras do reflexo saem em dentes, como a ondulação as quebra. */}
        <filter id={def.id('fl-lake-break')} filterUnits="userSpaceOnUse" x="430" y={WATER} width={W - 430} height={REACH} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.16" numOctaves={2} seed={4} />
          <feColorMatrix values="1 0 0 0 0  0 0 0 0 0.5  0 0 1 0 0  0 0 0 0 1" />
          <feDisplacementMap in="SourceGraphic" scale={26} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="4 1.2" />
        </filter>
        <filter id={def.id('fl-lake-soft')} filterUnits="userSpaceOnUse" x="400" y={WATER - 30} width={W - 400} height={H - WATER + 40}>
          <feGaussianBlur stdDeviation="10 1.8" />
        </filter>
        <linearGradient id={def.id('fl-lake-shadow')} x1="0" y1={WATER} x2="0" y2={WATER + 70} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={REFLECT[s]} stopOpacity="0.85" />
          <stop offset="0.3" stopColor={REFLECT[s]} stopOpacity="0.4" />
          <stop offset="1" stopColor={REFLECT[s]} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={def.id('fl-lake-glare')}>
          <stop offset="0" stopColor="#F0FCFA" stopOpacity={SUN[s]} />
          <stop offset="1" stopColor="#F0FCFA" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath={def.url('fl-lake')}>
        <path d={LAKE_D} fill={def.url('fl-lake-body')} />
        <g mask={def.url('fl-lake-mask')}>
          <g filter={def.url('fl-lake-break')} opacity={MIRROR[s]}>
            <use href={`#${def.id('fl-mountains')}`} transform={FLIP} />
          </g>
        </g>
        <rect x="560" y={WATER} width={W - 560} height="70" fill={def.url('fl-lake-shadow')} />
        <g filter={def.url('fl-lake-soft')}>
          <path d={SHADOWS} fill={REFLECT[s]} opacity={0.6} />
          <path d={PLUME} fill={SHEEN[s]} opacity={SILT[s]} />
          <path d={GUSTS} fill={FAR[s]} opacity={0.28} />
          <path d={CALMS} fill={SHEEN[s]} opacity={0.2} />
        </g>
        <ellipse cx="620" cy="410" rx="220" ry="30" fill={def.url('fl-lake-glare')} />
        <Ripples s={s} sky={SHEEN[s]} />
        <path d={ISLAND_WET} stroke={shade(FAR[s], 0.7)} strokeWidth={1.2} fill="none" opacity={0.5} />
        <path d={ISLANDS_D} fill={s === 3 ? SNOW : '#D8D0BC'} />
        <path d={DRIFTWOOD} stroke="#8A7A66" strokeWidth={0.6} />
        <Shore s={s} deep={FAR[s]} />
      </g>
      <path d={REEDS} stroke={REED[s]} strokeWidth={0.7} strokeLinecap="round" />
      {s === 3 && <path d={MIST} fill="#EEF4FA" opacity={0.3} filter={def.url('fl-lake-soft')} />}
    </g>
  )
}
