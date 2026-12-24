import { noise, num, useDef, type Pt } from '../../battle/art'
import { ANDON, disc, grain, grainUp } from './house'
import { tone, type Scene } from './stage'

// Diante da loja: o degrau, a pedra de descalçar, a oferenda da lua, a placa de pé e a calha, na luz que o shōji derrama.
const STEP_TOP = 'M-4 285H188L191 288.4H-4Z'
const STEP_FACE = 'M-4 288.4H191V295H-4Z'
const STEP_KNOTS = [[22, 292, 2.4], [146, 291.4, 1.8]].map(([x, y, r]) => disc(x, y, r, r * 0.5) + disc(x, y, r * 0.5, r * 0.22)).join('')
// Clarão do rasgo: por ele a luz sai sem papel que a amacie, e marca o degrau e o chão.
const BEAM = 'M112 285H152C160 294 168 302 172 310Q134 318 90 310C96 302 104 294 112 285Z'
// Pedra de descalçar (kutsunugi-ishi) e os tamancos (geta) do aprendiz, que ficam nela enquanto ele dorme e somem quando ele
// sai a 75%.
const STONE_TOP = 'M98.6 294.6C99.6 291.4 105 290.4 113 290.2C121 290 127.6 291 128.6 294C127 297.4 119 298 112 297.8C105 298 99.6 297.2 98.6 294.6Z'
const STONE_FACE = 'M98.6 294.6C99.6 297.2 105 298 112 297.8C119 298 127 297.4 128.6 294C129.4 296 129.2 298.4 128 299.6C120 301.6 106 301.6 99.4 299.8C98 298.6 97.8 296.4 98.6 294.6Z'
const STONE_PITS = Array.from({ length: 22 }, (_, k) => `M${num(102 + noise(k + 1200) * 23)} ${num(291.6 + noise(k + 1230) * 5)}h.1`).join('')
const GETA = [[106, 292.4], [114.6, 292.2]]
// Oferenda da lua (tsukimi): o suporte de cipreste (sanbō), a pirâmide de dango e o vaso com o susuki. A partir de 50% falta o
// dango de cima: os gatos da roda passaram por ali.
const SANBO = 'M68.4 292.4L70 285H82L83.6 292.4Z'
const SANBO_HOLE = 'M73.6 291.6Q73.4 288 76 287Q78.6 288 78.4 291.6Z'
const SANBO_TRAY = 'M65.6 281.6L66.4 285H85.6L86.4 281.6Z'
const DANGO: Pt[] = [[71.6, 279.8], [76, 280], [80.4, 279.8], [73.8, 276], [78.2, 276], [76, 272.2]]
const VASE = 'M62.6 281.4H66.6C66.2 283.4 70 285.4 69.8 288.4C69.6 290.8 68.6 292.4 67.6 292.8H61.6C60.4 292.2 59.4 290.8 59.4 288.4C59.4 285.4 63 283.4 62.6 281.4Z'
const STEMS: Pt[] = [[-8, -30], [-3, -36], [3, -32], [-12, -22]]
// Espiga do susuki: os fios saem da raque para um lado só, porque o peso os vira.
const PLUMES = STEMS.flatMap(([dx, dy], i) => Array.from({ length: 11 }, (_, k) => {
  const [x, y] = [64.6 + dx * (0.76 + k * 0.026), 282 + dy * (0.8 + k * 0.022)]
  return `M${num(x)} ${num(y)}q${num(dx * 0.05 - 0.6)} ${num(-1.4 + noise(i * 11 + k))} ${num(dx * 0.1 - 2 - noise(i + k * 3) * 1.4)} ${num(1.8 - k * 0.2)}`
})).join('')
// Placa de pé (oki-kanban) com a marca da casa (o 水 no círculo) e "醤油".
const BOARD = 'M176 211H192V291H176Z'
const BOARD_FRAME = 'M174.6 209H193.4V292H174.6ZM177 212.4V289.6H191V212.4Z'
const BOARD_ROOF = 'M171.6 210.4L175 204.4H193L196.4 210.4Z'
const BOARD_FOOT = 'M173 291H195L197 296.4H171Z'
// Calha de bambu partido ao longo do beiral e o cano que desce ao lado da placa até o barril de chuva.
const PIPE_NODES = [200, 220, 240, 260].map((y) => `M198.8 ${y}h2.6`).join('')
const RAIN_BARREL = 'M195.6 283.6H205.4L204.6 296H196.4Z'
// Remo de mexer a salmoura (kai), de cabo comprido e tábua na ponta, encostado na parede.
const KAI = 'M199.6 293L194 198'
const KAI_BLADE = 'M196.4 281L200.8 280.6L204.2 298.4L198 299.2Z'

export function Threshold({ s, lure, dawn }: Scene) {
  const def = useDef()
  const moon = def.url('shop-moonlit')
  const spill = def.url('shop-spill')
  const torn = !lure
  const dango = DANGO.slice(0, s >= 2 && torn ? 5 : 6)
  return (
    <g fill="none">
      <path d="M-4 294.4H194C196 297 190 299.4 178 300C120 303 40 302 -4 300Z" fill="#04060A" opacity={dawn ? 0.3 : 0.5} />
      <path d={disc(ANDON[0], 299, 92, 17)} fill={spill} opacity={dawn ? 0.25 : 0.8} />
      {torn && <path d={BEAM} fill={def.url('shop-beam')} opacity={dawn ? 0.35 : 0.8} />}

      <path d={STEP_TOP} fill={tone(dawn, ['#3A2A20', '#6E5440'])} />
      <path d={STEP_FACE} fill={tone(dawn, ['#1E1510', '#46342A'])} />
      <path d={grain(-2, 285.4, 188, 2.8, 3, 1300) + grain(-2, 289, 190, 5.6, 5, 1320)} stroke={tone(dawn, ['#4A372B', '#7E6048'])} strokeWidth={0.4} />
      <path d={STEP_KNOTS} stroke="#0E0906" strokeWidth={0.5} opacity={0.7} />
      <path d={STEP_TOP} fill={spill} />
      <path d={STEP_FACE} fill={spill} opacity={0.45} />
      <path d="M-4 288.4H191" stroke={tone(dawn, ['#6E4E34', '#A88460'])} strokeWidth={0.5} />
      <path d="M40 288.3H178" stroke="#FFD08A" strokeWidth={0.5} opacity={0.6} />
      <path d="M64 285H172V286H64Z" fill="#FFE2A8" opacity={0.6} />

      <path d="M96.6 299.6C106 303.4 124 303 131 299Z" fill="#030406" opacity={0.55} />
      <path d={STONE_FACE} fill={tone(dawn, ['#33353E', '#6E6860'])} />
      <path d={STONE_TOP} fill={def.url('shop-stone')} />
      <path d={STONE_PITS} stroke="#2E2A2C" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
      <path d="M100 292.8C104 290.8 122 290.4 127.6 292.6" stroke="#FFDCA0" strokeWidth={0.6} opacity={0.8} />
      {s === 0 && GETA.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-.4 1.2H6.6L5.6 1.8H-1Z" fill="#1A120C" opacity={0.5} />
          <path d="M.8 -.2V1.2M5 -.2V1.2" stroke="#3A2616" strokeWidth={0.9} />
          <path d="M-.6 -1.4H6.4V-.2H-.6Z" fill="#8A6238" />
          <path d="M-.6 -1.4H6.4" stroke="#F0C080" strokeWidth={0.4} />
          <path d="M3.4 -1.4Q1.8 -3.2 .8 -1.8M3.4 -1.4Q4.4 -3.2 5.6 -1.8" stroke="#7A2220" strokeWidth={0.6} />
        </g>
      ))}

      {/* Oferenda: o papel aceso atrás dela deixa os dango claros na borda e cinzentos no meio. */}
      <path d="M58 292.6H86.6L90 295.4H56Z" fill="#080506" opacity={0.5} />
      <path d={SANBO} fill={tone(dawn, ['#7E6040', '#C0A070'])} />
      <path d="M68.4 292.4L70 285H72.4L71.4 292.4ZM70 285H82L82.4 286.8H69.6Z" fill="#2A1A0E" opacity={0.45} />
      <path d={SANBO_HOLE} fill="#22150C" />
      <path d={SANBO_TRAY} fill={tone(dawn, ['#A08058', '#DCC090'])} />
      <path d="M65.6 281.7H86.4M85.4 282L84.8 284.8" stroke="#FFE0A8" strokeWidth={0.5} />
      <path d={dango.map(([x, y]) => disc(x, y, 2.3)).join('')} fill={tone(dawn, ['#C2B8AE', '#EEE4D6'])} stroke="#5E5048" strokeWidth={0.25} />
      <path d={dango.map(([x, y]) => `M${x - 1.9} ${num(y + 0.9)}a2.1 2.1 0 0 0 3.8 0q-1.9 .9 -3.8 0Z`).join('')} fill="#6A5E66" opacity={0.6} />
      <path d={dango.map(([x, y]) => `M${x - 1.6} ${num(y - 1.2)}a2 2 0 0 1 3.4 .1`).join('')} stroke="#FFF6E0" strokeWidth={0.7} strokeLinecap="round" />
      <path d={STEMS.map(([dx, dy]) => `M64.6 282Q${num(64.6 + dx * 0.2)} ${num(282 + dy * 0.6)} ${num(64.6 + dx)} ${282 + dy}`).join('')} stroke={tone(dawn, ['#5A5A44', '#8A8458'])} strokeWidth={0.7} />
      <path d="M64.4 280Q58 268 52 274M65 279Q71 266 77 268" stroke={tone(dawn, ['#4A5240', '#7E7E50'])} strokeWidth={0.7} />
      <path d={PLUMES} stroke={tone(dawn, ['#C0BCB4', '#EADCB8'])} strokeWidth={0.5} strokeLinecap="round" />
      <path d={VASE} fill={tone(dawn, ['#3E3632', '#6E5E50'])} />
      <path d="M68 285.4C69.4 287 69.6 290 67.8 292.4" stroke="#FFC070" strokeWidth={0.7} opacity={0.8} />
      <path d="M60 287.6Q64.6 289.4 69.6 287.6M62.8 282.6Q64.6 283.2 66.4 282.6" stroke="#8E8896" strokeWidth={0.4} opacity={0.6} />

      <path d="M170 212H175V296H168Z" fill="#050406" opacity={0.4} />
      <path d={BOARD_FOOT} fill={tone(dawn, ['#241812', '#4E382A'])} />
      <path d="M173 291.2H195" stroke="#0A0605" strokeWidth={0.9} />
      <path d={BOARD} fill={def.url('shop-board')} />
      <path d={grainUp(177, 213, 14, 76, 8, 1360)} stroke={tone(dawn, ['#5E5448', '#B8A078'])} strokeWidth={0.4} opacity={0.6} />
      {/* A lanterna do aprendiz, à esquerda e embaixo, aquece a tábua a partir de 75%. */}
      {s >= 1 && <path d={BOARD} fill={def.url('shop-board-lit')} opacity={dawn ? 0.3 : 1} />}
      <g fill={tone(dawn, ['#15100E', '#2A1E14'])} textAnchor="middle" fontFamily="serif">
        <circle cx="184" cy="222.6" r="5.4" fill="none" stroke={tone(dawn, ['#15100E', '#2A1E14'])} strokeWidth={1} />
        <text x="184" y="225.4" fontSize="7">水</text>
        <text x="184" y="246" fontSize="12">醤</text>
        <text x="184" y="262" fontSize="12">油</text>
      </g>
      <path d="M184 266V286" stroke="#15100E" strokeWidth={0.7} opacity={0.5} />
      <path d={BOARD_FRAME} fillRule="evenodd" fill={tone(dawn, ['#2A1D15', '#5A4230'])} />
      <path d="M177 212.4H191V215.6H177ZM177 212.4H178.2V289.6H177Z" fill="#080506" opacity={0.5} />
      <path d="M193.2 211V291M190.8 214V289.6H179" stroke={moon} strokeWidth={0.5} opacity={0.5} />
      <path d={BOARD_ROOF} fill={tone(dawn, ['#241914', '#4E3A2E'])} stroke="#0A0605" strokeWidth={0.4} />
      <path d="M178 204.6L176 210.2M182 204.6L181 210.2M186 204.6V210.2M190 204.6L191.4 210.2" stroke="#0A0605" strokeWidth={0.4} />
      <path d="M175 204.6H193L196 210" stroke={moon} strokeWidth={0.6} />

      <path d="M-6 186.6H202" stroke="#0A0C08" strokeWidth={2.6} />
      <path d="M-6 186.4H201" stroke={tone(dawn, ['#3A4632', '#6E7A52'])} strokeWidth={1.8} strokeLinecap="round" />
      <path d="M-6 185.7H201" stroke={moon} strokeWidth={0.5} opacity={0.8} />
      <path d="M200 186V284" stroke={tone(dawn, ['#36422E', '#6A764E'])} strokeWidth={2.2} />
      <path d="M200.7 188V284" stroke={moon} strokeWidth={0.4} opacity={0.6} />
      <path d={PIPE_NODES} stroke="#141A10" strokeWidth={0.8} />
      <path d={RAIN_BARREL} fill={tone(dawn, ['#33261C', '#5E4836'])} stroke="#0E0906" strokeWidth={0.4} />
      <path d="M198 284V296M200.4 284V296M202.8 284V296" stroke="#14100C" strokeWidth={0.4} />
      <path d="M195.8 287.4H205.2M196.2 292.6H204.8" stroke="#16100A" strokeWidth={0.9} />
      <path d={disc(200.5, 283.8, 4.9, 1.1)} fill="#120D0A" />
      <path d={disc(200.6, 284, 4, 0.7)} fill={tone(dawn, ['#4A5A80', '#A8A0B8'])} />
      <path d={KAI} stroke="#1A1009" strokeWidth={2.2} strokeLinecap="round" />
      <path d={KAI} stroke={tone(dawn, ['#5A4430', '#8E6C4A'])} strokeWidth={1.4} strokeLinecap="round" />
      <path d={KAI_BLADE} fill={tone(dawn, ['#4E3A28', '#8A684A'])} stroke="#140D08" strokeWidth={0.4} />
      <path d="M198.6 283L200.6 297.4M200.6 281.4L203.8 298" stroke={tone(dawn, ['#8A8490', '#D8C0A0'])} strokeWidth={0.4} opacity={0.6} />
    </g>
  )
}
