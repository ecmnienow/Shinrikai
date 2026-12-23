import { num, pt, samples, type Pt, useDef } from '../../battle/art'
import { pick, poly } from '../graveyard/layout'
import { DAWN } from './layout'
import { Fissure, Flame, FoxFire, Glow, type Near, Smoke } from './ShrineKit'
import { bush, MOONLIT, RISING, STONE } from './ShrineShapes'
import { FallenBeam } from './Torii'
import { Toro } from './GuardianToro'
import { FallenRope } from './ToriiRope'

/*
 * Kitsune-zō: as duas raposas de granito do portal, magras, sentadas, de cauda erguida; uma morde a chave do celeiro, a
 * outra a joia. O desenho olha para a direita, com os pés em (0, 0); a da direita é espelhada, então cada beirada tem
 * nome pelo lado do corpo (frente ou costas) e a luz escolhe qual acende.
 */

const TAIL = 'M-8.6 -0.6C-14.6 -2.6 -19.2 -9 -18.6 -18C-18.2 -25 -21.4 -30 -20.2 -37.4C-19.4 -42.4 -17 -46 -13 -48.6C-14 -43.4 -12 -39.6 -11.2 -34C-10.2 -27 -12 -20 -8.4 -11Z'
const TAIL_FLOW = 'M-15.4 -5C-18.4 -12 -15.8 -20 -17.6 -28C-18.6 -33.6 -17.4 -39 -15 -43.6M-13 -4.6C-15.6 -11 -13 -19 -14.4 -27C-15.4 -32.6 -14.8 -37 -13.6 -41M-10.6 -6C-13 -12 -11.4 -19 -12 -25.6'
const BODY = 'M0.8 -45.4C-2.2 -41 -3 -36.4 -3.8 -31.4C-5.4 -25 -9.4 -19.6 -10.8 -12.4C-11.8 -7 -11.4 -3 -10 0H12.6C13 -1.7 11.8 -2.9 10 -3.1L9.2 -3.6C8.7 -9 9 -15 9.5 -20C10.8 -24.2 10.9 -29 9.2 -33C8.4 -35 8.4 -37 9.4 -38.5C12 -37.9 15 -38.1 17.8 -39.3C19.6 -40 21.7 -41.3 22.1 -42.5C21.8 -43.7 19.4 -44 17 -44.8C14.2 -45.8 12.8 -48.2 10.4 -49.9C7 -51.4 3 -49.4 0.8 -45.4Z'
const NEAR_EAR = 'M10.2 -49.4C10.8 -54 10.2 -58.2 8.6 -61.6C5.6 -58.6 3.2 -54.4 2.4 -48C5 -47 8 -47.6 10.2 -49.4Z'
const EAR_HOLLOW = 'M8.8 -50C9.2 -53.4 8.9 -56.4 8.1 -59C6.2 -56.4 5 -53.4 4.6 -49.6C6 -49 7.6 -49.2 8.8 -50Z'
const EAR_STUMP = 'M10.2 -49.4C10.6 -51.6 10.6 -53 10.4 -54.2L8 -52.8L6.6 -54L4.4 -52.2L3 -51.6C2.6 -50.4 2.5 -49.2 2.4 -48C5 -47 8 -47.6 10.2 -49.4Z'
const FAR_EAR = 'M12.2 -48.4C13.4 -52.4 13.6 -56.4 12.8 -60C10.6 -57.4 9.2 -54 8.6 -49.8Z'
// Sombras modeladas: sob o queixo, o vão entre a perna e a coxa, a dobra da barriga e a sola.
const SHADE = 'M9.4 -38.5C12 -37.9 15 -38.1 17.8 -39.3L13.4 -40.8C10.4 -40.6 7.6 -40 5.4 -37C5.6 -34 6.6 -31.6 8.2 -30.6C9 -33 8.2 -36 9.4 -38.5ZM3.6 0C4 -7 3 -13 0.4 -17C1.8 -11 1.8 -5 0.4 0ZM-10 0C-11.4 -3 -11.8 -7 -10.8 -12.4C-9.6 -8 -8 -4 -4.6 -1.4L-3.6 0Z'
const CARVED = 'M-9.8 -13C-6.8 -18.4 0.4 -17.6 2 -10.6C2.6 -7 1.4 -4 -0.6 -3M-4.6 0C-4.8 -2.6 -1.6 -3.6 2.4 -3.1C4.2 -2.8 5 -1.4 4.8 0M3 -23C4.2 -17 5.6 -9 5.4 -3.4M7.2 -2.8V-0.4M9.4 -2.7V-0.4M11.2 -2.2V-0.4M-1.6 -2.8V-0.6M0.8 -3V-0.6M3 -2.8V-0.6M8.8 -39C7 -41.4 6.4 -44 7.2 -46.4M21.4 -41.2C18.8 -40.3 15.6 -40.3 13.2 -41.6M-6.6 -9.6C-4.4 -13.4 -0.6 -11.8 -1.4 -8.8C-2 -6.8 -4.6 -7.2 -4.2 -9'
// Mechas do peito, em fiadas de vírgulas entalhadas.
// Granito gasto: escorridos de chuva e placas onde a face saiu.
const WEATHER = 'M1.6 -44C0.6 -40 0.2 -34 -1.4 -29C-0.4 -29.4 0.8 -33 1.4 -37ZM-8.4 -14C-9 -9 -8.6 -5 -8 -1C-7.4 -5 -7.4 -10 -7 -13.6ZM6.4 -22C6.6 -16 7.2 -10 6.8 -4C6 -10 5.6 -16 5.4 -21ZM-18 -14C-17 -10 -15.4 -7 -13.4 -4.6C-14.4 -8 -15.8 -11 -16.4 -14.6ZM13 -44.4C14 -43.6 15.6 -43 17 -43C15.6 -42 13.6 -42.4 12.4 -43.2Z'
const RUFF = [[6.6, -21], [4.4, -19.4], [7.8, -17.6], [5.8, -15.6]].map(([x, y]) => `M${x} ${y}q1.6 1.2 1 3.4q-0.3 -1.8 -2 -2.4`).join('')
const EYE = 'M11 -45.2C12.2 -46.5 13.7 -46.2 14.7 -44.6C13.2 -44.4 12 -44.4 11 -45.2Z'

// Beiradas que acendem: a frente (focinho, peito, pata) e as costas (nuca, garupa, cauda).
const FRONT = 'M22.1 -42.5C21.8 -43.7 19.4 -44 17 -44.8C14.2 -45.8 12.8 -48.2 10.4 -49.9L9 -48.8C11.6 -46.8 13.4 -44.4 16.6 -43.6C18.8 -43 20.4 -42.9 22.1 -42.5ZM9.2 -33C10.9 -29 10.8 -24.2 9.5 -20C9 -15 8.7 -9 9.2 -3.6L7.4 -3.8C7 -9 7.2 -15 7.8 -20C8.8 -24.4 8.8 -29 7.4 -32.4ZM12.6 0C13 -1.7 11.8 -2.9 10 -3.1L8.2 -2.6C10.4 -2.4 11.4 -1.4 11.2 0ZM2 -10.6C1.2 -15 -2.4 -17.2 -6 -16.2C-3 -15.6 -0.4 -13.8 0.8 -10.4Z'
const BACK = 'M0.8 -45.4C-2.2 -41 -3 -36.4 -3.8 -31.4C-5.4 -25 -9.4 -19.6 -10.8 -12.4L-9 -13.2C-7.6 -19 -3.4 -24.6 -2.2 -31C-1.6 -36 -0.6 -40.4 2.4 -44.2ZM-13 -48.6C-17 -46 -19.4 -42.4 -20.2 -37.4C-21.4 -30 -18.2 -25 -18.6 -18C-19.2 -9 -14.6 -2.6 -8.6 -0.6L-9.6 -2.4C-14 -4.6 -17.4 -10 -16.8 -18C-16.4 -25 -19.4 -30 -18.4 -37C-17.6 -41.6 -15.8 -45 -13 -48.6Z'
const EAR_EDGE = { front: 'M10.2 -49.4C10.8 -54 10.2 -58.2 8.6 -61.6L8.2 -60.2C9.2 -57 9.5 -53.6 8.9 -49.6Z', back: 'M2.4 -48C3.2 -54.4 5.6 -58.6 8.6 -61.6L8.1 -59.4C5.8 -56.6 4.4 -53 3.8 -48Z' }
const SPOTS = [[-1, -27, 2.6, 1.7], [4.4, -44.4, 1.6, 1], [-6.4, -14.4, 2, 1.4], [-17, -21, 1.3, 2.4], [3.2, -8, 1, 2], [-16.6, -36, 1.1, 2]] as const
const lichen = (from: number) => SPOTS.filter((_, i) => i % 2 === from).map(([x, y, rx, ry], i) => bush([x, y], rx, ry, i * 19 + from * 7).dark).join('')
const [LICHEN, OCHRE] = [lichen(0), lichen(1)]

// Babador (yodarekake): pano franzido na gola, com a barra branca e as pontas do laço na nuca.
const BIB = 'M-3 -37.8C0.4 -35.6 5.2 -35 9 -36.8C11.6 -33.4 13 -28.4 12.4 -24.2C11 -24.6 10.2 -22.8 8.6 -23.2C7 -23.6 6.2 -22 4.4 -22.8C3 -23.4 1.8 -24 1 -25.2C-1 -28.6 -2.6 -33 -3 -37.8Z'
const BIB_FOLDS = 'M-0.6 -36.4C0 -32 1.2 -28 3 -23.4L4.8 -22.8C3.4 -27 2.4 -31.6 2 -35.6ZM5.4 -35.8C5.8 -31.6 6.4 -27.4 7.4 -23.2L9 -23.2C8 -27.4 7.2 -31.6 6.8 -36.2Z'
const BIB_LIT = 'M8.4 -36.4C10.4 -33 11.6 -28.6 11.2 -24.4L12.4 -24.2C13 -28.4 11.6 -33.4 9 -36.8ZM3.4 -35.4C3.6 -31.4 4.6 -27 5.8 -22.8L6.6 -23C5.4 -27.4 4.6 -31.4 4.6 -35.5Z'
const BIB_HEM = 'M1 -25.2C1.8 -24 3 -23.4 4.4 -22.8C6.2 -22 7 -23.6 8.6 -23.2C10.2 -22.8 11 -24.6 12.4 -24.2'

const Key = () => (
  <g fill="none" strokeLinecap="round">
    <path d="M13.4 -38.6L28.6 -43.8M25.4 -42.7L26.8 -38.8L29.6 -39.8L28.8 -42" stroke="#4A3614" strokeWidth={2.2} strokeLinejoin="round" />
    <path d="M13.4 -38.6L28.6 -43.8M25.4 -42.7L26.8 -38.8L29.6 -39.8L28.8 -42" stroke="#C39A48" strokeWidth={1.3} strokeLinejoin="round" />
    <circle cx={11.8} cy={-38} r={1.9} stroke="#C39A48" strokeWidth={1.1} />
    <path d="M14 -39.2L28.4 -44.2" stroke="#FFEFC0" strokeWidth={0.4} />
  </g>
)
const Jewel = () => (
  <g>
    <path d="M22.8 -47.4C24.8 -45.4 26.8 -43.6 26.8 -41A4 4 0 0 1 18.8 -41C18.8 -43.6 20.8 -45.4 22.8 -47.4Z" fill="#B99446" />
    <path d="M22.8 -47.4C24.8 -45.4 26.8 -43.6 26.8 -41A4 4 0 0 1 24 -37.2C25.4 -40 25 -43.6 22.8 -47.4Z" fill="#6E5222" />
    <path d="M20 -41.6C20.2 -43.2 21.2 -44.2 22 -45C21.8 -43.4 21.6 -42.2 21.2 -40.6Z" fill="#FFF0C4" />
    <path d="M18.8 -40.4C21 -39 24.6 -39 26.8 -40.4" fill="none" stroke="#6E5222" strokeWidth={0.5} />
  </g>
)

type Fox = { flip: boolean; emblem: 'key' | 'jewel'; s: number }
/** A estátua. O luar e o sol nascente trocam de beirada: na espelhada, o luar bate nas costas. */
function Statue({ flip, emblem, s }: Fox) {
  const def = useDef()
  const maimed = flip && s >= 3
  const [moon, dawn] = flip ? ['back', 'front'] as const : ['front', 'back'] as const
  const rim = { front: FRONT, back: BACK }
  const stone = def.url(`inari-guardian-${moon}`)
  return (
    <g transform={flip ? 'scale(-1 1)' : undefined}>
      <path d={TAIL} fill={stone} />
      <path d={TAIL_FLOW} fill="none" stroke={STONE.deep} strokeWidth={0.7} strokeLinecap="round" />
      <path d={FAR_EAR} fill="#343C55" />
      <path d={BODY} fill={stone} />
      <path d={maimed ? EAR_STUMP : NEAR_EAR} fill={maimed ? STONE.cut : stone} />
      {!maimed && <path d={EAR_HOLLOW} fill="#262C42" />}
      <path d={SHADE} fill={STONE.deep} opacity={0.62} />
      <path d={WEATHER} fill={STONE.deep} opacity={0.26} />
      <path d={LICHEN} fill="#8D9C7E" opacity={0.42} />
      <path d={OCHRE} fill="#B49B62" opacity={0.36} />
      <path d={CARVED + RUFF} fill="none" stroke={STONE.deep} strokeWidth={0.6} strokeLinecap="round" />
      <path d={CARVED} transform="translate(0.35 0.35)" fill="none" stroke="#97A4C6" strokeWidth={0.3} opacity={0.5} />
      <path d={EYE} fill="#12162A" />
      <path d="M11 -45.2C12.2 -46.5 13.7 -46.2 14.7 -44.6M20.6 -43.4L22 -42.6L21 -42" fill="none" stroke="#12162A" strokeWidth={0.6} />
      <path className="inari-dawn" d={TAIL + BODY} fill="#D9A58C" opacity={DAWN[s] * 0.24} />
      <path className="inari-dawn" d={rim[moon] + (maimed ? '' : EAR_EDGE[moon])} fill={MOONLIT} opacity={0.62 * (1 - DAWN[s])} />
      <path className="inari-dawn" d={rim[dawn] + (maimed ? '' : EAR_EDGE[dawn])} fill={RISING} opacity={0.9 * DAWN[s]} />
      <path d="M-3 -37.4l-4.4 3.4l1.2 1l4 -3.2l-2.6 5.8l1.4 0.4l2.4 -6Z" fill="#7E1F22" />
      <path d={BIB} transform="translate(-0.8 1.2)" fill="#0E1122" opacity={0.5} />
      <path d={BIB} fill="#A92C2A" />
      <path d={BIB_FOLDS} fill="#6A171E" />
      <path d={BIB_LIT} fill={flip ? '#B93E36' : '#D8604E'} />
      <path d={BIB_HEM} fill="none" stroke="#C9C4CE" strokeWidth={0.7} />
      {emblem === 'key' ? <Key /> : <Jewel />}
      {s >= 2 && !flip && <Fissure d="M-3.4 -21.6L-0.6 -22.8L0.4 -20L3.4 -19.8L4 -16.6L6.6 -15.4M0.4 -20L-1.6 -17.4L-1.2 -15M-19 -24L-17 -23.2L-15.8 -25.4L-12 -24.6M7 -47.8L8.6 -45L7.8 -42.6L9.6 -40.4" />}
      {maimed && <Fissure d="M5.6 -48.6L6.4 -45.6L5 -43.4L6 -40.6M-10.4 -11L-7.6 -12L-6.4 -9.4L-3.2 -8.8L-2.4 -5.6M-6.4 -9.4L-7.4 -6" />}
    </g>
  )
}

// Pedestal em degraus: cada laje tem o topo no luar, a face na penumbra e a quina lascada.
const SLABS: [number, number, number][] = [[11.6, 0, 3.2], [13.6, 10.6, 2.8], [16.8, 13.4, 3.4]]
const slab = (w: number, y: number, h: number) => `M${-w} ${y}H${w}L${w - 0.3} ${y + h * 0.4}L${w} ${y + h}H${-w}L${-w + 0.4} ${y + h * 0.6}Z`
const Pedestal = ({ s }: { s: number }) => {
  const def = useDef()
  return (
    <g>
      <path d="M-26 18C-14 14.4 14 14.4 19 17.4C10 20 -16 20.6 -26 18Z" fill="#070A16" opacity={0.6} />
      <path d="M-10.4 3.2H10.4V10.6H-10.4Z" fill={def.url('inari-guardian-plinth')} />
      <path d="M-10.4 3.2H10.4V4.6L-10.4 5.6Z" fill={STONE.deep} opacity={0.7} />
      {SLABS.map(([w, y, h]) => (
        <g key={y}>
          <path d={slab(w, y, h)} fill={def.url('inari-guardian-plinth')} />
          <path d={`M${-w} ${y}L${-w + 1.8} ${y - 1.7}H${w - 1.8}L${w} ${y}Z`} fill="#7D8AAE" />
          <path d={`M${-w} ${y}H${w}`} stroke={STONE.lit} strokeWidth={0.5} />
        </g>
      ))}
      <path d="M-8.4 5H8.4V9.8H-8.4Z" fill="none" stroke={STONE.deep} strokeWidth={0.4} />
      <g fontSize="5" fontFamily="serif" fontWeight="700" textAnchor="middle">
        {[['#A3B0D2', 0.35], ['#14182A', 0]].map(([fill, d]) => <text key={fill} x={d} y={9.2 + Number(d)} fill={String(fill)} letterSpacing="2.6">奉納</text>)}
      </g>
      <path d="M-16.8 16.8C-15.6 14.8 -13.6 15.8 -12.4 14.6C-11 13.8 -10 15.8 -8 15.4C-6.4 15.2 -5.6 16.2 -4.6 16.8ZM8 13.4C9.4 12 10.8 13 12 11.8L13.6 12V13.4Z" fill={STONE.moss} />
      <path d="M-15.6 15.6C-14.4 15 -13.4 15.6 -12.2 14.7M9.4 12.8C10.6 12.4 11.4 12.8 12.4 12" fill="none" stroke={STONE.mossLit} strokeWidth={0.6} opacity={0.7} />
      <path className="inari-dawn" d="M-11.6 0H-9.6V3.2H-11.6ZM-10.4 3.2H-8.8V10.6H-10.4ZM-13.6 10.6H-11V13.4H-13.6ZM-16.8 13.4H-13.4V16.8H-16.8Z" fill={RISING} opacity={DAWN[s] * 0.6} />
    </g>
  )
}

// Velas nas lajes do pedestal: lugar, altura e até que faixa de vida seguem acesas.
const CANDLES = [{ x: 556.6, y: 296, h: 6, until: 1 }, { x: 587, y: 299.4, h: 7.4, until: 3 }, { x: 639, y: 299.4, h: 6, until: 0 }, { x: 669, y: 296, h: 7, until: 2 }]
const Candle = ({ x, y, h, until, s }: (typeof CANDLES)[number] & { s: number }) => (
  <g>
    <path d={`M${x - 1} ${y}V${y - h}Q${x} ${y - h - 0.7} ${x + 1} ${y - h}V${y}Z`} fill={s <= until ? '#F0DDBE' : '#8C93AC'} />
    <path d={`M${x - 1} ${y - h}v3q0.6 0.8 0.8 -0.6v-2ZM${x - 1.8} ${y}q1.8 -1.6 3.6 0Z`} fill={s <= until ? '#FFF3DC' : '#A6AEC6'} />
    <path d={`M${x} ${y - h - 0.3}v-1.2`} stroke="#17131C" strokeWidth={0.5} />
    {s <= until && <><Glow at={[x, y - h - 3]} r={19} /><Flame at={[x, y - h - 0.8]} k={0.85} /></>}
    {s === until + 1 && s < 4 && <Smoke at={[x, y - h - 1.4]} />}
  </g>
)

// Oferendas: aburaage empilhado no prato, a garrafinha de saquê e a taça.
const Offerings = () => (
  <g>
    <g transform="translate(596 303)">
      <path d="M-8 1.4C-4 3 5 3 8.4 1.2L7 2.6C3 4 -4 4 -7 2.8Z" fill="#070A16" opacity={0.6} />
      <path d="M-6.4 0C-3 1.6 3.6 1.6 6.6 0L4.6 2.2H-4.2Z" fill="#7C8AB0" />
      <path d="M-6.4 0C-3 -1.2 3.6 -1.2 6.6 0C3.6 1.6 -3 1.6 -6.4 0Z" fill="#B7C3E0" />
      <path d="M-4.6 0L-0.8 -2.4L3.2 -0.4L-0.4 0.8Z M-1.4 -1.6L2.8 -4L5.2 -1.4L1.8 -0.2Z" fill="#A8712E" />
      <path d="M-4.6 0L-0.8 -2.4L3.2 -0.4L-0.2 -0.2Z M-1.4 -1.6L2.8 -4L5.2 -1.4L2 -1Z" fill="#E2AE5A" />
    </g>
    <g transform="translate(629 303)">
      <path d="M-7 1C-4 2.4 4 2.4 6.6 1L-9 2.4Z" fill="#070A16" opacity={0.6} />
      <path d="M-2.6 1V-3C-2.6 -4.6 -1 -5 -1 -6.6L-1.4 -7.6H1.2L0.8 -6.6C0.8 -5 2.4 -4.6 2.4 -3V1Q0 1.8 -2.6 1Z" fill="#A9B4D0" />
      <path d="M0.8 -6.6C0.8 -5 2.4 -4.6 2.4 -3V1L1.2 1.4C1.6 -2 0.6 -4 0 -7Z" fill="#EEF2FF" />
      <path d="M-2.6 -1.6H2.4" stroke="#2C4C9A" strokeWidth={0.6} />
      <path d="M4.4 -0.8H8L7 1.2H5.4Z" fill="#C2473A" />
      <ellipse cx={6.2} cy={-0.8} rx={1.8} ry={0.5} fill="#5E1A1C" />
    </g>
  </g>
)

// Lascas de granito ao pé da raposa que rachou.
const CHIPS = samples(6).map((u, i) => {
  const [x, y, r] = [554 + u * 30 + pick(i + 23, -4, 4), pick(i + 3, 302.6, 309), pick(i + 8, 0.7, 2.1)]
  return poly([[x - r, y], [x - r * 0.4, y - r * 0.8], [x + r * pick(i, 0.3, 0.8), y - r * 0.6], [x + r, y + r * 0.1], [x, y + r * 0.4]])
}).join('')

/** Raposas de pedra, com as velas e as oferendas; a cada faixa de vida uma racha, uma vela apaga, a outra perde a orelha. */
export function Guardians({ s, event }: Near) {
  const def = useDef()
  const stops = (id: string, colors: string[]) => <linearGradient key={id} id={def.id(`inari-guardian-${id}`)}>{colors.map((c, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />)}</linearGradient>
  const lights = CANDLES.filter(({ until }) => s <= until).map(({ x, y, h }): [Pt, number] => [[x, y - h - 0.8], 1])
  return (
    <g>
      <defs>
        {stops('front', ['#3A4056', '#4C5269', '#686F88', '#919AB2'])}
        {stops('back', ['#868FA8', '#626A83', '#4A5068', '#393E54'])}
        {stops('plinth', ['#363B50', '#4B5168', '#6F768F'])}
      </defs>
      <Toro s={s} />
      {([[572, false, 'key'], [654, true, 'jewel']] as const).map(([x, flip, emblem]) => (
        <g key={x} transform={`translate(${x} 284)`}>
          <Pedestal s={s} />
          <g transform="translate(0 -0.8)"><Statue flip={flip} emblem={emblem} s={s} /></g>
        </g>
      ))}
      <Offerings />
      {s >= 2 && <><path d={CHIPS} transform="translate(-0.8 0.7)" fill="#070A16" opacity={0.6} /><path d={CHIPS} fill={STONE.cut} /></>}
      {s >= 3 && (
        <g transform="translate(640 306)">
          <path d="M-7 1.6C-3 3 4 3 6 1.4L-9 2.4Z" fill="#070A16" opacity={0.6} />
          <g className="inari-fallen">
            <path d="M-6 1.4L-3.6 -2.4L-1.6 -2L0 -3L5.8 1.2C2 2.4 -3 2.4 -6 1.4Z" fill={STONE.mid} />
            <path d="M-6 1.4L-3.6 -2.4L-1.6 -2L-2.4 1.8Z" fill="#B4BCD2" />
            <path d="M0 -3L5.8 1.2" stroke={STONE.lit} strokeWidth={0.6} />
          </g>
        </g>
      )}
      {s >= 2 && <FallenRope />}
      {s >= 3 && <FallenBeam />}
      {CANDLES.map((c) => <Candle key={c.x} {...c} s={s} />)}
      <FoxFire event={event} lights={s < 3 ? [...lights, [[540, 267.8], 0.6]] : lights} />
      <path className="inari-dawn" d={`M${pt([586, 301])}L646 306L640 309L584 303Z`} fill="#2A2038" opacity={num(DAWN[s] * 0.3)} />
    </g>
  )
}
