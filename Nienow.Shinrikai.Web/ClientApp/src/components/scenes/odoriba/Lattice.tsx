import { num, useDef } from '../../battle/art'
import { disc, grain, grainUp } from './house'
import { tone, type Scene } from './stage'

// Fachada térrea da Mizumoto-ya: a treliça (kōshi) com a loja acesa por trás, a cerca de bambu curvo, os esteios e a verga.
const KOSHI = Array.from({ length: 14 }, (_, k) => 6 + k * 4)
const slats = (dx: number) => KOSHI.map((x) => `M${x + dx} 190V287`).join('')
const NUKI = 'M5 211H61M5 239H61M5 263H61'
// Prateleiras vistas pela treliça: os jarros de empréstimo (kayoi-tokkuri) com o rótulo da casa, que o freguês levava cheios
// de shoyu e devolvia vazios, e a balança de vara (sao-bakari) pendurada.
const JARS = [[10, 226], [20, 226], [30, 226], [42, 226], [52, 226], [14, 252], [26, 252], [38, 252], [50, 252]]
const JAR = JARS.map(([x, y]) => `M${x - 1.2} ${y - 11.6}h2.4v1.6q.2 1.4 2 3.6q1.4 2 .8 4.8q-.4 1.6 -4 1.6q-3.6 0 -4 -1.6q-.6 -2.8 .8 -4.8q1.8 -2.2 2 -3.6Z`).join('')
const JAR_LABELS = JARS.map(([x, y]) => `M${x - 2.2} ${y - 6}h4.4v3.8h-4.4Z`).join('')
const SCALE = 'M8 267H40M24 262V267M10 267V273M38 267l2 6M6 273H14L12 275H8Z'
// Caixa das portas de correr (tobukuro) no canto, onde os amado dormem de dia.
const TOBUKURO = 'M0 190H5V286H0Z'
const TOBUKURO_SEAMS = [206, 222, 238, 254, 270].map((y) => `M0 ${y}H5`).join('')
// Inuyarai: a cerca de bambu curvo ao pé da fachada, que afasta cães e respingos da estrada.
const SPLITS = Array.from({ length: 23 }, (_, k) => 3 + k * 2.4)
const bamboo = (dx: number) => SPLITS.map((x) => `M${num(x + dx)} 267.4V291.6`).join('')
const BAMBOO_NODES = SPLITS.map((x, k) => `M${num(x - 1)} ${270.4 + ((k * 7) % 5) * 1.3}h2M${num(x - 1)} ${282.6 + ((k * 4) % 5) * 1.3}h2`).join('')
const TIES = [8, 22, 36, 50].flatMap((x) => [268.6, 279.6].map((y) => `M${x - 1} ${y - 1.6}l2 3.2M${x + 1} ${y - 1.6}l-2 3.2`)).join('')
// Esteios de cedro e a verga por cima do vão.
const POSTS = 'M60.4 188H64.4V288H60.4ZM171.6 188H176V288H171.6Z'
const LINTEL = 'M0 184H186V190.4H0Z'
const SIDE = 'M176 188H186V288H176Z'

export function Lattice({ s, lure, dawn }: Scene) {
  const def = useDef()
  const lamp = s >= 2 && !lure && !dawn
  return (
    <g fill="none">
      <path d="M0 184H186V292H0Z" fill="#140D0A" />
      <path d="M5 188H61V288H5Z" fill={def.url('shop-inside')} />
      <path d="M5 226H61M5 252H61" stroke="#20120A" strokeWidth={1.8} />
      <path d="M5 224.9H61M5 250.9H61" stroke="#E8A858" strokeWidth={0.4} opacity={0.5} />
      <path d={JAR} fill="#2A180E" />
      <path d={JAR_LABELS} fill="#C8A468" opacity={0.4} />
      <path d={SCALE} fill="#4A3018" stroke="#1A0E08" strokeWidth={0.7} />
      <path d="M36 273h4v3h-4Z" fill="#2A2A2E" />
      <path d={NUKI} stroke="#1A100A" strokeWidth={1.4} />

      {/* Cada ripa: a quina que a luz de dentro raspa, à direita, a face escura e o fio frio da noite do lado de cá. */}
      <path d={slats(0.5)} stroke={def.url('shop-lattice-lit')} strokeWidth={2.4} />
      <path d={slats(0)} stroke={tone(dawn, ['#1C130F', '#3A281E'])} strokeWidth={2.3} />
      <path d={slats(-0.7)} stroke={tone(dawn, ['#3A3440', '#6E5648'])} strokeWidth={0.4} opacity={0.8} />
      {lamp && <path d={slats(0)} stroke={def.url('shop-eave-glow')} strokeWidth={2.3} />}
      <path d="M5 188H61V200H5Z" fill={def.url('shop-eave-shade')} />

      <path d={TOBUKURO} fill={tone(dawn, ['#1E1510', '#3E2C20'])} />
      <path d={grainUp(0, 192, 5, 92, 4, 1000)} stroke={tone(dawn, ['#33261E', '#5E4634'])} strokeWidth={0.4} />
      <path d={TOBUKURO_SEAMS + 'M5 190V286'} stroke="#0A0605" strokeWidth={0.6} />

      <path d={SIDE} fill={tone(dawn, ['#1E1612', '#40302A'])} />
      <path d={grainUp(176, 190, 10, 96, 6, 1040)} stroke={tone(dawn, ['#362A26', '#6A5040'])} strokeWidth={0.4} />
      <path d={POSTS} fill={tone(dawn, ['#241812', '#4A3426'])} />
      <path d={grainUp(60.6, 190, 3.6, 96, 3, 1080) + grainUp(171.8, 190, 4, 96, 3, 1120)} stroke={tone(dawn, ['#48342A', '#7A5A42'])} strokeWidth={0.4} />
      {/* O papel aceso raspa a face interna dos dois esteios; a lua, a quina de fora do da direita. */}
      <path d="M64 192V286M172 192V286" stroke="#FFB860" strokeWidth={0.8} opacity={0.75} />
      <path d="M175.7 192V286M185.7 192V286" stroke={def.url('shop-moonlit')} strokeWidth={0.5} opacity={0.5} />

      <path d={bamboo(0)} stroke={def.url('shop-inuyarai')} strokeWidth={2.2} />
      <path d={bamboo(-1.2)} stroke="#0E0A06" strokeWidth={0.6} />
      <path d={bamboo(0.3)} stroke={tone(dawn, ['#9A94A0', '#E8D8B0'])} strokeWidth={0.4} opacity={0.35} />
      <path d={BAMBOO_NODES} stroke="#1E160C" strokeWidth={0.5} />
      <path d="M1.6 268.6H58.4M1.6 279.6H59.4" stroke="#2A1E12" strokeWidth={1.8} />
      <path d="M1.6 268H58.4M1.6 279H59.4" stroke={tone(dawn, ['#7A7060', '#C8B080'])} strokeWidth={0.5} />
      <path d={TIES} stroke="#120C08" strokeWidth={0.6} />
      <path d="M57.4 266.6C58.4 276 60 285 63.6 292H57.4Z" fill="#1A120A" />
      <path d="M57.4 266.6C58.4 276 60 285 63.6 292" stroke={tone(dawn, ['#8A7A58', '#D8C088'])} strokeWidth={0.8} />

      <path d={LINTEL} fill={tone(dawn, ['#1C130F', '#3A2A20'])} />
      <path d={grain(2, 185, 182, 5, 5, 1160)} stroke={tone(dawn, ['#33261F', '#5E4636'])} strokeWidth={0.4} />
      <path d="M0 184H186V187H0Z" fill="#050406" opacity={0.6} />
      <path d="M66 190.2H170" stroke="#FFB860" strokeWidth={0.5} opacity={0.6} />
      <path d={disc(62.4, 187.6, 0.9) + disc(173.8, 187.6, 0.9)} fill="#4A4652" />
    </g>
  )
}
