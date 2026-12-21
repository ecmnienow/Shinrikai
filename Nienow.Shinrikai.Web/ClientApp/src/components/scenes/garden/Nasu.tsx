import { blob, noise, num, samples, useDef, type Pt } from '../../battle/art'
import { MOUNTAINS } from './layout'

/*
 * Nasu num dia encoberto: a luz vem difusa de cima e um pouco da esquerda, então os planos de cima clareiam, os lados
 * da direita e as bases escurecem, e as sombras são só manchas macias de contato, sem direção. A pedra da Tamamo fica
 * em x 312..472 (y 209..302), as roupas caídas à esquerda dela e as caudas à direita até x ~585; a placa em x ~562.
 * Por isso o caminho de tábuas chega pela frente à esquerda e os Senbon Jizō ficam no canto esquerdo.
 */

// Cordilheira de Nasu ao longe (Asahi-dake e Sanbonyari), clareada pela névoa.
const FAR_RIDGE = 'M0 196C40 180 70 186 100 170C130 156 160 164 190 150C214 140 236 148 260 160C300 176 330 168 360 174V330H0Z'
// Chausu-dake: o cone, o domo de lava no cume, os sulcos de erosão (com o lado esquerdo aceso) e os leques de cascalho.
const VOLCANO = 'M236 226C262 224 284 220 300 214L392 132Q414 112 438 114Q462 116 480 132L590 204L680 214V330H236Z'
const RIM = 'M392 132Q414 112 438 114Q462 116 480 132L470 140Q450 128 430 128Q410 130 398 140Z'
const DOME = 'M408 118C410 110 418 104 428 103C436 100 446 102 452 107C458 110 462 114 462 118C450 115 440 116 430 115C420 115 414 117 408 118Z'
const DOME_LIT = 'M410 115C412 109 419 105 428 104C434 102 441 103 446 105C438 106 430 108 424 112C419 113 414 114 410 115Z'
const GULLIES = 'M404 136L380 176L356 206M424 128L414 170L404 214M450 128L462 168L478 210M470 136L506 172L540 200'
const SCREE = 'M344 214Q356 200 368 214Z M396 218Q404 204 414 218Z M470 214Q478 200 490 216Z M530 208Q540 194 552 210Z'
// Estratos de cinza e lava: faixas que contornam o cone, ora claras, ora escuras (y, espessura, clara?).
const STRATA: [number, number, boolean][] = [[142, 3, true], [150, 2, false], [160, 4, true], [170, 2.4, false], [181, 3.4, true], [192, 2, false], [200, 4, true]]
// A borda ondula (ruído) e a espessura varia, como camadas de verdade, não listras.
const stratum = ([y, h]: [number, number, boolean]) => {
  const top = samples(8).map((u, i): Pt => [236 + u * 444, y + Math.sin(u * Math.PI) * 6 + (noise(y + i) - 0.5) * 3])
  const bottom = top.map(([x, yy], i): Pt => [x, yy + h * (0.4 + noise(y + i + 40) * 1.2)]).reverse()
  return `M${top.concat(bottom).map(([x, yy]) => `${num(x)} ${num(yy)}`).join('L')}Z`
}
// Pluma do cume, levada para leste: bolotas cada vez maiores e mais ralas.
const PLUME: [number, number, number, number, number][] = [[440, 98, 14, 9, 0.8], [458, 84, 20, 12, 0.65], [484, 70, 28, 14, 0.5], [518, 58, 36, 16, 0.38], [560, 48, 46, 16, 0.26], [610, 40, 56, 15, 0.16]]

const NASU_GROUND = 'M0 250C80 244 160 256 260 250C360 244 460 254 560 248C620 244 660 250 680 248V330H0Z'
// Cascalho vulcânico: grãos miúdos ao longe e maiores perto, cada um com o alto claro.
const GRAVEL = Array.from({ length: 260 }, (_, k): [number, number, number] => {
  const y = 252 + noise(k + 3000) ** 0.7 * 78
  return [noise(k + 3100) * 680, y, 0.3 + ((y - 250) / 80) * 1.1 * (0.6 + noise(k + 3200) * 0.6)]
})
const GRAVEL_DARK = GRAVEL.map(([x, y, r]) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * 0.55)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r * 0.55)} 0 1 0 ${num(-r * 2)} 0Z`).join('')
const GRAVEL_LIT = GRAVEL.map(([x, y, r]) => `M${num(x - r * 0.7)} ${num(y - r * 0.15)}q${num(r * 0.6)} ${num(-r * 0.5)} ${num(r * 1.2)} ${num(-r * 0.2)}`).join('')

// Rochas de lava (x, y, rx, ry, semente): corpo, topo claro deslocado para cima e à esquerda, e crosta de enxofre?
const BOULDERS: [number, number, number, number, number, boolean][] = [
  [230, 296, 20, 9, 3300, false], [618, 300, 22, 10, 3310, true], [24, 300, 18, 8, 3320, true], [660, 318, 22, 9, 3330, false],
  [520, 320, 15, 6, 3340, true], [86, 316, 12, 5, 3350, false], [292, 322, 10, 4, 3360, false], [596, 268, 10, 4, 3370, false],
]
// Crostas de enxofre (x, y, raio): borda esverdeada, miolo amarelo-vivo, mancha de ferro e os cristais.
const SULFUR: [number, number, number][] = [[96, 286, 22], [248, 300, 30], [530, 292, 26], [620, 310, 18], [182, 312, 16]]
const crystals = ([x, y, r]: [number, number, number]) => samples(Math.round(r / 2)).map((u, i) => {
  const cx = x - r * 0.6 + u * r * 1.2
  const cy = y + (noise(i + x) - 0.5) * r * 0.16
  return `M${num(cx)} ${num(cy)}l${num(-0.6 - noise(i + y) * 0.6)} ${num(-1.2 - noise(i + x + y) * 1.4)}l1.2 0.4Z`
}).join('')
// Fumarolas: o cone baixo de crosta em volta da boca, e o vapor em camadas.
const VENTS: [number, number][] = [[92, 300], [548, 300], [436, 112], [650, 282]]

// Caminho de tábuas (mokudō): as duas vigas em perspectiva, as tábuas atravessadas e os pés.
const WALK_LEFT: [Pt, Pt] = [[120, 330], [234, 306]]
const WALK_RIGHT: [Pt, Pt] = [[196, 330], [270, 306]]
const lerp = ([a, b]: [Pt, Pt], t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const WALK = `M${WALK_LEFT[0].join(' ')}L${WALK_LEFT[1].join(' ')}L${WALK_RIGHT[1].join(' ')}L${WALK_RIGHT[0].join(' ')}Z`
// Tábuas mais juntas ao longe (t ao quadrado na direção da pedra).
const PLANKS = samples(16).map((u) => 1 - (1 - u) ** 1.4)
const PLANK_GAPS = PLANKS.slice(1, -1).map((t) => `M${lerp(WALK_LEFT, t).map(num).join(' ')}L${lerp(WALK_RIGHT, t).map(num).join(' ')}`).join('')
const PLANK_LIT = PLANKS.slice(1, -1).map((t) => {
  const [a, b] = [lerp(WALK_LEFT, t + 0.008), lerp(WALK_RIGHT, t + 0.008)]
  return `M${num(a[0])} ${num(a[1] - 0.5)}L${num(b[0])} ${num(b[1] - 0.5)}`
}).join('')
const WALK_EDGE = `M${WALK_LEFT[0].join(' ')}L${WALK_LEFT[1].join(' ')}V308L${WALK_LEFT[0][0]} 333ZM${WALK_RIGHT[0].join(' ')}L${WALK_RIGHT[1].join(' ')}V308L${WALK_RIGHT[0][0]} 333Z`

// Senbon Jizō: a fileira da frente (x, y, escala) e a de trás, menor e apagada pela névoa.
const JIZO: [number, number, number][] = [[18, 262, 0.8], [40, 266, 0.9], [62, 262, 0.8], [86, 270, 1], [110, 266, 0.85], [134, 274, 1.05], [160, 270, 0.9], [188, 280, 1.1]]
const JIZO_BACK = samples(11).map((u, i): [number, number, number] => [8 + u * 196, 254 + noise(i + 3500) * 2, 0.5 + noise(i + 3600) * 0.1])
// Jizō: corpo de pedra com o manto, as mãos juntas em prece, a cabeça raspada de orelhas compridas e olhos fechados.
const JIZO_BODY = 'M-7 0C-8 -10 -7.4 -18 -4 -21C-2 -22 2 -22 4 -21C7.4 -18 8 -10 7 0Z'
const JIZO_SHADE = 'M2 -21C5 -19 7.6 -12 7 0H2.4C4 -6 4.6 -14 2 -21Z'
const JIZO_ROBE = 'M-5.6 -6C-3 -4.6 3 -4.6 5.6 -6M-6.6 -2C-3 -0.6 3 -0.6 6.6 -2M-2.4 -12C-2.8 -8 -3.6 -5 -5 -2M2.4 -12C2.8 -8 3.6 -5 5 -2'
const JIZO_HANDS = 'M-1.6 -10.6C-1.8 -12.6 -0.8 -14.6 0 -15.2C0.8 -14.6 1.8 -12.6 1.6 -10.6C0.6 -10 -0.6 -10 -1.6 -10.6Z'
const JIZO_HEAD = 'M-5.2 -26C-5.2 -30 -2.8 -31.6 0 -31.6C2.8 -31.6 5.2 -30 5.2 -26C5.2 -22.6 2.8 -20.6 0 -20.6C-2.8 -20.6 -5.2 -22.6 -5.2 -26Z'
const JIZO_EARS = 'M-5.2 -27C-6.6 -26.6 -6.6 -23.4 -5.4 -22.6M5.2 -27C6.6 -26.6 6.6 -23.4 5.4 -22.6'
const JIZO_FACE = 'M-3 -25.6Q-2 -24.8 -1 -25.6M1 -25.6Q2 -24.8 3 -25.6M-1.2 -22.8Q0 -22 1.2 -22.8M0 -25V-23.8'
// Babador vermelho com a bainha dobrada e a dobra do pano; gorro de tricô com o canelado e a barra virada.
const BIB = 'M-5.6 -20.4C-3.4 -19.6 3.4 -19.6 5.6 -20.4L4.8 -17C3 -14 1.4 -12 0 -10.6C-1.4 -12 -3 -14 -4.8 -17Z'
const BIB_FOLD = 'M-5.4 -19.2C-3 -18.4 3 -18.4 5.4 -19.2'
const BIB_SHADE = 'M0.6 -17.8C2 -15.6 2.4 -13.4 0 -10.6C1.4 -12 3 -14 4.8 -17L5.2 -18.6Z'
const CAP = 'M-5.6 -27.4C-5.6 -32 -3 -34.4 0 -34.4C3 -34.4 5.6 -32 5.6 -27.4Z'
const CAP_BAND = 'M-5.8 -28.8H5.8V-27H-5.8Z'
const CAP_RIBS = [-4, -2.4, -0.8, 0.8, 2.4, 4].map((x) => `M${x} -28.6V-27.2`).join('') + 'M-3.6 -31.4Q0 -33 3.6 -31.4'
const PEDESTAL = 'M-8.4 0H8.4V3.4H-8.4Z'
const LICHEN = 'M-6 -3C-5 -4.4 -3.4 -4 -3 -2.6C-4 -2 -5.4 -2 -6 -3Z M4 -9C4.8 -10 6 -9.6 6.2 -8.4C5.4 -8 4.4 -8 4 -9Z'
// Oferendas na frente de alguns: o copinho de água, as moedas de um iene e o montinho de pedras empilhadas.
const OFFERINGS = 'M-3.6 4.6H-1V7H-3.6Z M1.4 6.6a1 0.4 0 1 0 2 0a1 0.4 0 1 0 -2 0Z M3 5.6a0.9 0.36 0 1 0 1.8 0a0.9 0.36 0 1 0 -1.8 0Z'

// Cata-ventos de plástico (x, y, cor da frente, cor do avesso): quatro pás que se dobram até o pino do meio.
const PINWHEELS: [number, number, string, string][] = [[52, 246, '#E25B5B', '#F4A8A0'], [124, 252, '#E7C64A', '#F8E8A8'], [176, 258, '#5B8FE2', '#A8C6F4'], [28, 244, '#5BC08A', '#B4E6C8'], [98, 250, '#C06ADA', '#E6B8F0']]
const rotated = (pts: Pt[], deg: number) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return 'M' + pts.map(([x, y]) => `${num(x * c - y * s)} ${num(x * s + y * c)}`).join('L') + 'Z'
}
const BLADE_FRONT: Pt[] = [[0, 0], [6.4, -0.6], [6.2, 2.6]]
const BLADE_BACK: Pt[] = [[0, 0], [6.2, 2.6], [1.6, 4.4]]
const PINWHEEL_FRONT = [0, 90, 180, 270].map((a) => rotated(BLADE_FRONT, a)).join('')
const PINWHEEL_BACK = [0, 90, 180, 270].map((a) => rotated(BLADE_BACK, a)).join('')

// Shide: tiras de papel em zigue-zague penduradas na corda.
const SHIDE = [320, 365, 415, 460].map((x) => `M${x} 285l-3 4l3 3l-3 4l3 3`)

/** Derrotada, o palácio some e fica a planície vulcânica de Nasu com a Sesshō-seki. */
export function Nasu() {
  const def = useDef()
  return (
    <g className="nasu">
      <defs>
        <radialGradient id={def.id('nasu-steam')}>
          <stop offset="0" stopColor="#E9E4C8" stopOpacity={0.55} />
          <stop offset="1" stopColor="#E9E4C8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nasu-plume')}>
          <stop offset="0" stopColor="#ECE8DC" stopOpacity={0.7} />
          <stop offset=".6" stopColor="#D4CEC0" stopOpacity={0.3} />
          <stop offset="1" stopColor="#D4CEC0" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('nasu-ground')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#948A7A" />
          <stop offset=".4" stopColor="#7A7062" />
          <stop offset="1" stopColor="#4E473E" />
        </linearGradient>
        <linearGradient id={def.id('nasu-volcano')} x1="0" y1="0" x2="1" y2=".4">
          <stop offset="0" stopColor="#857869" />
          <stop offset=".45" stopColor="#6A5E52" />
          <stop offset="1" stopColor="#4A423A" />
        </linearGradient>
        <linearGradient id={def.id('nasu-mist')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A49C90" stopOpacity={0} />
          <stop offset=".5" stopColor="#A49C90" stopOpacity={0.55} />
          <stop offset="1" stopColor="#A49C90" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('nasu-sulfur')}>
          <stop offset="0" stopColor="#FFF08A" />
          <stop offset=".5" stopColor="#E6CC3A" />
          <stop offset="1" stopColor="#B8A848" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('nasu-wood')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A88E6A" />
          <stop offset="1" stopColor="#6E5A40" />
        </linearGradient>
        <linearGradient id={def.id('nasu-stone')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A6A29A" />
          <stop offset=".55" stopColor="#8E8A84" />
          <stop offset="1" stopColor="#6E6A64" />
        </linearGradient>
        <clipPath id={def.id('nasu-cone')}><path d={VOLCANO} /></clipPath>
      </defs>

      {/* Os planos de trás, cada vez mais claros e frios, e a névoa entre eles. */}
      <path d={FAR_RIDGE} fill="#7A7680" opacity={0.55} />
      <path d={MOUNTAINS} fill="#5A5458" opacity={0.75} />
      <rect x="0" y="176" width="680" height="34" fill={def.url('nasu-mist')} />

      <path d={VOLCANO} fill={def.url('nasu-volcano')} />
      <g clipPath={def.url('nasu-cone')}>
        {STRATA.map((band) => <path key={band[0]} d={stratum(band)} fill={band[2] ? '#9A8C7A' : '#3E3630'} opacity={band[2] ? 0.16 : 0.14} />)}
        {/* O flanco direito, de costas para a claridade, fica na sombra. */}
        <path d="M480 132L590 204L680 214V240H520Q500 190 470 140Z" fill="#2E2822" opacity={0.25} />
      </g>
      <path d={GULLIES} fill="none" stroke="#3E3832" strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
      <path d={GULLIES} fill="none" stroke="#A89A88" strokeWidth={0.6} strokeLinecap="round" opacity={0.45} transform="translate(-1.2 0)" />
      <path d={SCREE} fill="#9A8E7E" opacity={0.3} />
      <path d={RIM} fill="#7A6C5E" />
      <path d="M394 136Q412 118 436 117Q458 117 476 134" fill="none" stroke="#B0A28E" strokeWidth={0.9} opacity={0.6} />
      <path d={DOME} fill="#5E5248" />
      <path d={DOME_LIT} fill="#8A7C6C" opacity={0.5} />
      <path d="M418 110L422 114M432 106L434 112M444 108L442 113" stroke="#2E2822" strokeWidth={0.6} />
      {PLUME.map(([x, y, rx, ry, o]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('nasu-plume')} opacity={o} />)}
      <ellipse cx="470" cy="212" rx="250" ry="14" fill={def.url('nasu-plume')} opacity={0.75} />

      <path d={NASU_GROUND} fill={def.url('nasu-ground')} />
      <path d="M0 250C80 244 160 256 260 250C360 244 460 254 560 248C620 244 660 250 680 248" fill="none" stroke="#B4AA98" strokeWidth={0.8} opacity={0.5} />
      <path d={GRAVEL_DARK} fill="#4A443C" opacity={0.55} />
      <path d={GRAVEL_LIT} fill="none" stroke="#C4BAA8" strokeWidth={0.4} opacity={0.6} />

      {SULFUR.map(([x, y, r], k) => (
        <g key={x}>
          <path d={blob([x + 1, y + 0.6], r * 1.1, r * 0.26, 3400 + k, 0.35)} fill="#8A6A3A" opacity={0.35} />
          <path d={blob([x, y], r, r * 0.22, 3420 + k, 0.3)} fill="#C8C068" opacity={0.6} />
          <path d={blob([x - r * 0.15, y - 0.6], r * 0.66, r * 0.14, 3440 + k, 0.3)} fill={def.url('nasu-sulfur')} />
          <path d={crystals([x, y, r])} fill="#FFF6B0" opacity={0.85} />
        </g>
      ))}

      {BOULDERS.map(([x, y, rx, ry, seed, crust]) => (
        <g key={seed}>
          <ellipse cx={x + 2} cy={y + ry * 0.7} rx={rx * 1.1} ry={ry * 0.35} fill="#2A2420" opacity={0.35} />
          <path d={blob([x, y], rx, ry, seed, 0.35)} fill="#4A423C" />
          <path d={blob([x - rx * 0.18, y - ry * 0.3], rx * 0.72, ry * 0.55, seed + 5, 0.3)} fill="#7A6E62" />
          <path d={blob([x - rx * 0.3, y - ry * 0.5], rx * 0.36, ry * 0.25, seed + 9, 0.3)} fill="#A09482" opacity={0.7} />
          {/* Buracos de gás da lava, poros escuros na face. */}
          <path d={samples(4).map((u, i) => `M${num(x - rx * 0.5 + u * rx)} ${num(y + (noise(seed + i) - 0.3) * ry * 0.6)}h0.9`).join('')} stroke="#2A2420" strokeWidth={0.9} strokeLinecap="round" />
          {crust && <path d={blob([x + rx * 0.2, y + ry * 0.55], rx * 0.6, ry * 0.2, seed + 13, 0.4)} fill="#E2D050" opacity={0.75} />}
        </g>
      ))}

      {VENTS.map(([x, y], k) => (
        <g key={x}>
          {k !== 2 && (
            <g>
              <path d={`M${x - 9} ${y + 2}Q${x - 4} ${y - 4} ${x - 1.6} ${y - 1}H${x + 1.6}Q${x + 4} ${y - 4} ${x + 9} ${y + 2}Z`} fill="#C8B456" />
              <path d={`M${x - 8} ${y + 1.4}Q${x - 4} ${y - 3.4} ${x - 1.6} ${y - 1}`} fill="none" stroke="#FFF2A0" strokeWidth={0.7} />
              <ellipse cx={x} cy={y - 0.8} rx="1.8" ry="0.7" fill="#2A2018" />
            </g>
          )}
          <ellipse cx={x + 8} cy={y - 24} rx="16" ry="10" fill={def.url('nasu-plume')} opacity={0.35} />
          {[0, 1, 2].map((n) => <circle key={n} className="nasu-steam" cx={x} cy={y} r="14" fill={def.url('nasu-steam')} style={{ animationDelay: `${-n * 1.6 - k}s` }} />)}
        </g>
      ))}

      {/* Mokudō: o caminho de tábuas que chega à pedra pela frente. */}
      <path d={WALK_EDGE} fill="#4A3C2C" />
      <path d={WALK} fill={def.url('nasu-wood')} />
      <path d={PLANK_GAPS} stroke="#4A3C2C" strokeWidth={0.6} />
      <path d={PLANK_LIT} stroke="#D4C2A0" strokeWidth={0.4} opacity={0.6} />
      <path d={`M${WALK_LEFT[0].join(' ')}L${WALK_LEFT[1].join(' ')}`} stroke="#C8B490" strokeWidth={0.7} />
      <path d="M132 330V334M166 323V330M190 318V322M212 311V314" stroke="#3A2E22" strokeWidth={1.6} />

      {/* Senbon Jizō: a fileira de trás na névoa e a da frente com babador e gorro vermelhos. */}
      {JIZO_BACK.map(([x, y, k]) => (
        <g key={x} transform={`translate(${num(x)} ${num(y)}) scale(${num(k)})`} opacity={0.55}>
          <path d={JIZO_BODY} fill="#8E8A84" />
          <path d={JIZO_HEAD} fill="#9A968E" />
          <path d={CAP} fill="#B03040" />
          <path d={BIB} fill="#B03040" />
        </g>
      ))}
      {JIZO.map(([x, y, k], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <ellipse cx="1" cy="3.6" rx="10" ry="1.6" fill="#2A2420" opacity={0.35} />
          <path d={PEDESTAL} fill="#7A766E" />
          <path d="M-8.4 0H8.4" stroke="#B0ACA2" strokeWidth={0.5} />
          <path d={JIZO_BODY} fill={def.url('nasu-stone')} stroke="#5A5650" strokeWidth={0.5} />
          <path d={JIZO_SHADE} fill="#4A4640" opacity={0.25} />
          <path d={JIZO_ROBE} fill="none" stroke="#5A5650" strokeWidth={0.4} opacity={0.7} />
          <path d={JIZO_HANDS} fill="#9E9A92" stroke="#5A5650" strokeWidth={0.35} />
          <path d={LICHEN} fill={i % 2 ? '#8A9A6A' : '#B4B08A'} opacity={0.6} />
          <path d={BIB} fill="#C8243A" />
          <path d={BIB_SHADE} fill="#7A1020" opacity={0.45} />
          <path d={BIB_FOLD} fill="none" stroke="#E86A78" strokeWidth={0.6} />
          <path d={JIZO_HEAD} fill={def.url('nasu-stone')} stroke="#5A5650" strokeWidth={0.5} />
          <path d={JIZO_EARS} fill="none" stroke="#5A5650" strokeWidth={0.5} />
          <path d={JIZO_FACE} fill="none" stroke="#4A4640" strokeWidth={0.45} strokeLinecap="round" />
          <path d={CAP} fill="#C8243A" />
          <path d={CAP_BAND} fill="#A81A2E" />
          <path d={CAP_RIBS} fill="none" stroke="#7A1020" strokeWidth={0.35} />
          <path d="M-4.6 -30C-3 -32.6 1 -33.6 3 -32.6" fill="none" stroke="#F07A86" strokeWidth={0.6} opacity={0.7} />
          {i % 3 === 0 && <circle cy="-34.8" r="1.4" fill="#E84A5A" />}
          {i % 2 === 1 && <path d={OFFERINGS} fill="#C8C2B4" stroke="#6E6A60" strokeWidth={0.3} />}
        </g>
      ))}
      {PINWHEELS.map(([x, y, front, back]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 0V26" stroke="#E4DCCB" strokeWidth={1} />
          <path d="M-0.4 0V26" stroke="#8A8270" strokeWidth={0.3} />
          <g className="nasu-pinwheel">
            <path d={PINWHEEL_BACK} fill={back} />
            <path d={PINWHEEL_FRONT} fill={front} />
            <circle r="1" fill="#F4F0E6" stroke="#8A8270" strokeWidth={0.3} />
          </g>
        </g>
      ))}

      {/* A cerca baixa de corda em volta da pedra, com os shide. */}
      <path d="M300 300V280M340 300V278M440 300V278M480 300V280" stroke="#6E5A40" strokeWidth={3} />
      <path d="M299 280V300M339 278V300M439 278V300M479 280V300" stroke="#A88E6A" strokeWidth={0.8} />
      <path d="M300 283Q320 288 340 281Q390 288 440 281Q460 288 480 283" fill="none" stroke="#C9B27A" strokeWidth={1.6} />
      <path d="M300 283Q320 288 340 281Q390 288 440 281Q460 288 480 283" fill="none" stroke="#7A6A44" strokeWidth={0.5} strokeDasharray="1.4 1.4" />
      {SHIDE.map((d, k) => <path key={d} className="garden-shide" d={d} fill="none" stroke="#F4F1EA" strokeWidth={1.4} strokeLinejoin="bevel" style={{ animationDelay: `${-k * 0.6}s` }} />)}

      {/* Placa do lugar: tábua com moldura sob o telhadinho, de pé em dois esteios. */}
      <ellipse cx="563" cy="303" rx="14" ry="2" fill="#2A2420" opacity={0.35} />
      <path d="M551 302V212M573 302V212" stroke="#5A4834" strokeWidth={2.6} />
      <path d="M550.4 302V212" stroke="#A88E6A" strokeWidth={0.6} />
      <rect x="552" y="216" width="20" height="54" fill="#C4A87C" />
      <path d="M555 218V268M560 217V270M566 217V269M570 218V268" stroke="#9C845C" strokeWidth={0.35} opacity={0.6} />
      <rect x="552" y="216" width="20" height="54" fill="none" stroke="#6E5A40" strokeWidth={1.2} />
      <path d="M546 214L562 204L578 214L576 215.6L562 206.6L548 215.6Z" fill="#4A3C2C" />
      <path d="M546 214L562 204" stroke="#8A7454" strokeWidth={0.7} />
      <path d="M560.6 203.6H563.4V206H560.6Z" fill="#3A2E22" />
      <text x="562" y="222" fill="#2A2018" fontSize="11" writingMode="vertical-rl" textAnchor="start" fontFamily="serif">殺生石</text>
      <rect x="555" y="276" width="14" height="10" fill="#B89C70" stroke="#6E5A40" strokeWidth={0.6} />
      <text x="562" y="283.6" fill="#3A2E22" fontSize="5" textAnchor="middle" fontFamily="serif">史跡</text>
    </g>
  )
}
