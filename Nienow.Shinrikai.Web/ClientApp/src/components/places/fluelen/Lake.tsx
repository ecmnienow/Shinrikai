import { blob, noise, num, shade, useDef, type Pt } from '../../battle/art'
import { H, inLake, LAKE_D, PALETTE, SNOW, W, WATER, type Season } from './layout'
import { Ripples, Shore } from './Water'

/**
 * Urnersee: a água do degelo (o pó de rocha que os rios trazem do Gotthard), clara e leitosa junto da margem de lá e
 * funda e escura para cá. O reflexo é o grupo das montanhas espelhado em torno de WATER: inteiro rente à margem de lá,
 * onde a água abriga do vento, e cortado em faixas cada vez mais largas e ralas para cá, até se desfazer. Por cima, as
 * faixas compridas de vento (escuras, encrespadas) e de calmaria (claras, da cor do céu da estação), o clarão do sol, que
 * está fora do quadro, no alto à esquerda, as rugas e, na margem de lá, o delta do Reuss com as ilhas de cascalho e o
 * caniçal. A orla de cá é Shore, em Water.tsx.
 *
 * A vida do lago fica em LakeLife.tsx, numa camada própria.
 */

// Cores da água por estação: o leite de geleira da primavera, o esmeralda do verão, o verde fundo do outono e o chumbo
// do inverno; da margem de lá (MILK) ao fundo do primeiro plano (ABYSS).
const MILK = ['#B4DAD4', '#8ED6CE', '#B9C9B4', '#AEB9C0']
const BODY = ['#63B2B4', '#22A09C', '#3E8C8A', '#5C7886']
const ABYSS = ['#2E7C86', '#0E626C', '#1C545C', '#30495A']
// O céu de cada estação na água: azul lavado, azul limpo, o ouro da tarde de outono e o teto de chumbo.
const SKY = ['#DDEAF0', '#C2E4F2', '#F4D9A0', '#C6CDD6']
// Quanto o lago espelha as montanhas: quase um espelho no outono do föhn parado, turvo no leite da primavera e na neve.
const MIRROR = [0.5, 0.56, 0.72, 0.42]
// Quanto o sol aparece na água.
const SUN = [0.55, 0.9, 0.8, 0.2]
// Visto do alto da encosta, o reflexo sai mais curto do que a montanha.
const FLIP = `matrix(1 0 0 -0.8 0 ${1.8 * WATER})`

/*
 * Fatias do reflexo, para a máscara: fileiras de traços horizontais que deixam o reflexo passar. Ao longe as fileiras são
 * finas, juntas e quase contínuas; para cá engrossam, se espaçam e se partem em pedaços cada vez mais curtos.
 */
const REACH = 230
const ZONES = [{ y0: 14, y1: 60, gap: 2.2, width: 1.5 }, { y0: 60, y1: 120, gap: 4.4, width: 2.6 }, { y0: 120, y1: REACH, gap: 8, width: 4 }]
const STRIPS = ZONES.map(({ y0, y1, gap }, z) => {
  let d = ''
  for (let y = WATER + y0, r = z * 100; y < WATER + y1; y += gap * (0.8 + noise(r) * 0.5), r++) {
    const t = (y - WATER) / REACH
    for (let x = 430 + noise(r * 7 + 1) * 60, i = r * 61; x < W; i++) {
      const l = (16 + (1 - t) * 200) * (0.3 + noise(i))
      d += `M${num(x)} ${num(y)}h${num(l)}`
      x += l + (6 + t * 190) * (0.3 + noise(i + 0.5))
    }
  }
  return d
})

/*
 * Faixas de vento e de calmaria: manchas muito compridas, achatadas pela distância e largas para perto de quem olha. Onde
 * a rajada encrespa, a água escurece; onde não pega, fica lisa e devolve o céu.
 */
const lanes = (l: [number, number, number, number][], seed: number) => l.map(([x, y, rx, ry], i) => blob([x, y], rx, ry, seed + i * 13, 0.35, 1.5)).join('')
const GUSTS = lanes([[720, 387, 150, 2], [1090, 394, 210, 2.6], [880, 410, 250, 4], [1190, 434, 190, 6], [770, 450, 170, 6], [1040, 492, 290, 10], [860, 548, 200, 13], [1170, 590, 250, 18], [1030, 668, 300, 24]], 6400)
const CALMS = lanes([[920, 380, 280, 1.6], [640, 399, 130, 2.6], [1130, 412, 230, 3.4], [960, 444, 250, 5], [690, 478, 100, 5], [1180, 510, 190, 8], [930, 610, 210, 11], [1140, 712, 240, 16]], 6600)
// A água leitosa do Reuss entrando pelo delta e se abrindo em leque para o largo; mais forte no degelo da primavera.
const PLUME = lanes([[590, 382, 90, 5], [690, 392, 140, 7], [800, 406, 150, 8], [640, 410, 80, 7]], 6700)
const SILT = [0.6, 0.3, 0.14, 0.12]

// Delta do Reuss: as ilhas de cascalho, crescentes deitados com a beira molhada e os troncos que o rio deixou, e o caniçal.
const ISLANDS: [Pt, number, number][] = [[[548, 378], 14, 2.2], [[578, 382], 10, 1.8], [[530, 384], 8, 1.6], [[606, 377], 7, 1.4]]
const ISLANDS_D = ISLANDS.map(([c, rx, ry], i) => blob(c, rx, ry, 7360 + i * 5, 0.3)).join('')
const ISLAND_WET = ISLANDS.map(([[x, y], rx, ry]) => `M${num(x - rx)} ${num(y + ry * 0.5)}q${num(rx)} ${num(ry * 0.8)} ${num(rx * 2)} 0`).join('')
const DRIFTWOOD = ISLANDS.map(([[x, y], rx], i) => `M${num(x - rx * 0.4)} ${num(y - 0.6)}l${num(3 + noise(i + 7320) * 3)} ${num(-0.6)}`).join('')
const REEDS = Array.from({ length: 150 }, (_, i): Pt => [468 + noise(i + 7330) * 104, WATER + 1 + noise(i + 7331) ** 2 * 12]).filter((p) => p[1] < WATER + 4 || inLake(p))
  .map(([x, y], i) => `M${num(x)} ${num(y)}l${num((noise(i + 7332) - 0.5) * 1.8)} ${num(-2.4 - noise(i + 7333) * 3.6)}`).join('')
const REED = ['#8AA24E', '#7C9C46', '#B89A56', '#C4B48E']

// Névoa rente à água nas manhãs de inverno, encostada na margem de lá.
const MIST = lanes([[700, WATER + 3, 150, 5], [900, WATER - 1, 210, 6], [1130, WATER + 4, 190, 7], [1010, WATER + 15, 260, 5], [780, WATER + 22, 170, 4]], 6800)

export function Lake({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <clipPath id={def.id('fl-lake')}>
          <path d={LAKE_D} />
        </clipPath>
        <linearGradient id={def.id('fl-lake-body')} x1="0" y1={WATER} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={MILK[s]} />
          <stop offset="0.1" stopColor={MILK[s]} />
          <stop offset="0.36" stopColor={BODY[s]} />
          <stop offset="0.8" stopColor={ABYSS[s]} />
          <stop offset="1" stopColor={shade(ABYSS[s], 0.82)} />
        </linearGradient>
        {/* O céu da estação na água distante, que o olhar rasante devolve quase inteiro. */}
        <linearGradient id={def.id('fl-lake-sky')} x1="0" y1={WATER} x2="0" y2={WATER + 170} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={SKY[s]} stopOpacity="0.75" />
          <stop offset="0.3" stopColor={SKY[s]} stopOpacity="0.4" />
          <stop offset="1" stopColor={SKY[s]} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={def.id('fl-lake-fade')} x1="0" y1={WATER} x2="0" y2={WATER + REACH} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.3" stopColor="#FFFFFF" stopOpacity="0.5" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={def.id('fl-lake-near')} x1="0" y1={WATER} x2="0" y2={WATER + 44} gradientUnits="userSpaceOnUse">
          <stop offset="0.3" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <mask id={def.id('fl-lake-mask')} maskUnits="userSpaceOnUse" x="430" y={WATER} width={W - 430} height={H - WATER}>
          <rect x="430" y={WATER} width={W - 430} height="44" fill={def.url('fl-lake-near')} />
          {STRIPS.map((d, z) => <path key={z} d={d} stroke={def.url('fl-lake-fade')} strokeWidth={ZONES[z].width} strokeLinecap="round" />)}
        </mask>
        {/* Só desloca de lado, fileira a fileira: as beiras do reflexo saem em dentes, como a ondulação as quebra. */}
        <filter id={def.id('fl-lake-break')} filterUnits="userSpaceOnUse" x="430" y={WATER} width={W - 430} height={H - WATER} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.16" numOctaves={2} seed={4} />
          <feColorMatrix values="1 0 0 0 0  0 0 0 0 0.5  0 0 1 0 0  0 0 0 0 1" />
          <feDisplacementMap in="SourceGraphic" scale={26} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="3 1.1" />
        </filter>
        <filter id={def.id('fl-lake-soft')} filterUnits="userSpaceOnUse" x="400" y={WATER - 30} width={W - 400} height={H - WATER + 40}>
          <feGaussianBlur stdDeviation="10 1.8" />
        </filter>
        <linearGradient id={def.id('fl-lake-contact')} x1="0" y1={WATER} x2="0" y2={WATER + 12} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={shade(ABYSS[s], 0.6)} stopOpacity="0.6" />
          <stop offset="1" stopColor={shade(ABYSS[s], 0.6)} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={def.id('fl-lake-glare')}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={SUN[s] * 0.6} />
          <stop offset="0.5" stopColor={PALETTE.light[s]} stopOpacity={SUN[s] * 0.22} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath={def.url('fl-lake')}>
        <path d={LAKE_D} fill={def.url('fl-lake-body')} />
        <rect x="430" y={WATER} width={W - 430} height="170" fill={def.url('fl-lake-sky')} />
        <g mask={def.url('fl-lake-mask')}>
          <g filter={def.url('fl-lake-break')} opacity={MIRROR[s]}>
            <use href={`#${def.id('fl-mountains')}`} transform={FLIP} />
          </g>
        </g>
        <g filter={def.url('fl-lake-soft')}>
          <path d={PLUME} fill={MILK[s]} opacity={SILT[s]} />
          <path d={GUSTS} fill={ABYSS[s]} opacity={s === 2 ? 0.2 : 0.3} />
          <path d={CALMS} fill={SKY[s]} opacity={s === 2 ? 0.4 : 0.26} />
        </g>
        <ellipse cx="610" cy="404" rx="250" ry="34" fill={def.url('fl-lake-glare')} />
        <ellipse cx="650" cy="446" rx="130" ry="70" fill={def.url('fl-lake-glare')} opacity={0.7} />
        <Ripples s={s} sky={SKY[s]} />
        {/* A sombra fria que a margem de lá deita na água, rente a ela. */}
        <rect x="430" y={WATER} width={W - 430} height="12" fill={def.url('fl-lake-contact')} />
        <path d={ISLAND_WET} stroke={shade(ABYSS[s], 0.7)} strokeWidth={1.2} fill="none" opacity={0.5} />
        <path d={ISLANDS_D} fill={s === 3 ? SNOW : '#D8D0BC'} />
        <path d={DRIFTWOOD} stroke="#8A7A66" strokeWidth={0.6} />
        <Shore s={s} deep={ABYSS[s]} />
      </g>
      <path d={REEDS} stroke={REED[s]} strokeWidth={0.7} strokeLinecap="round" />
      {s === 3 && <path d={MIST} fill="#F2F6FA" opacity={0.6} filter={def.url('fl-lake-soft')} />}
    </g>
  )
}
