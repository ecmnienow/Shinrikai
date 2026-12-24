import type { CSSProperties } from 'react'
import { noise, num, pt, samples, useDef, type Pt } from '../../battle/art'
import { dabs, lump } from '../inari/HillsShape'
import { turf } from './plants'
import { type Scene } from './stage'

// Estrada do Tōkaidō com os pinheiros-negros de tronco torto: x da base, altura e para onde inclinam.
const ROAD = 'M0 240C140 238 300 242 440 239C540 237 620 240 680 238V250C600 252 520 249 440 251C300 253 140 249 0 251Z'
// Sulcos das rodas: tremidos e interrompidos, com a beira de cá pegando luz.
const RUTS = [[242.6, 0], [245.2, 40], [247.6, 80]].map(([y, seed]) => samples(26).filter((_, k) => noise(seed + k) > 0.24).map((u, k) => `M${num(196 + u * 484)} ${num(y + noise(seed + k + 30) * 0.8)}q9 ${num(noise(seed + k + 60) - 0.4)} ${num(12 + noise(seed + k + 90) * 9)} ${num(noise(seed + k + 120) - 0.5)}`).join('')).join('')
// Capim da beira de trás e pedrinhas soltas na terra batida.
const VERGE = turf(() => 241, (x) => 1.2 + noise(Math.floor(x / 9)) * 2.4, 190, 684, 1.7, 1, 1500)
const GRAVEL = Array.from({ length: 60 }, (_, k) => `M${num(196 + noise(k + 1600) * 480)} ${num(241.6 + noise(k + 1660) * 7)}h${num(0.4 + noise(k + 1720))}`).join('')
// Ichirizuka: o montinho de terra que marcava cada ri (uns 4 km) do Tōkaidō, com um enoki plantado em cima para dar
// sombra aos viajantes; a copa, de folhas que amarelam no outono, em quatro maços.
const ICHIRIZUKA = 'M430 240Q437 228 450 227Q463 228 470 240Z'
const ENOKI_TRUNK = 'M448 228Q447 220 444 214M452 228Q453 219 457 211M449 228Q450 222 450 216'
const ENOKI_CROWN = [[440, 214, 9, 6], [461, 206, 10, 7], [450, 209, 14, 9], [446, 201, 9, 5.6], [456, 198, 8, 5]]
const ENOKI = { body: ENOKI_CROWN.map(([x, y, rx, ry], i) => lump(x, y, rx, ry, i * 13 + 500, 0.45)).join(''), lit: ENOKI_CROWN.map(([x, y, rx, ry], i) => dabs(x, y, rx * 0.95, ry * 0.95, 30, i * 17 + 540)).join('') }
// Varais de secar arroz (hazakake) no arrozal colhido atrás da estrada, com os feixes pendurados de cabeça para baixo, e
// o espantalho (kakashi) de chapéu de palha que ficou no campo depois da colheita.
const HAZA = [[486, 40], [540, 34]]
const SHEAVES = HAZA.flatMap(([x, w]) => Array.from({ length: Math.floor(w / 2.4) }, (_, k): Pt => [x + 1.2 + k * 2.4, 226]))
const sheaf = ([x, y]: Pt, w: number, dx = 0) => `M${num(x + dx)} ${y}q${num(-1.6 * w)} 3 ${num(-1 * w)} ${num(6.4 + noise(x) * 1.4)}h${num(2 * w)}Q${num(x + dx + 1.6 * w)} ${y + 3} ${num(x + dx)} ${y}Z`
const KAKASHI = 'M604 238V222M598 226H610M602 226L601 232H607L606 226'
const KAKASHI_HAT = 'M599.6 222Q604 216.6 608.4 222Z'
const STUBBLE = Array.from({ length: 24 }, (_, k): Pt => [480 + k * 6 + noise(k + 1100) * 3, 234 + noise(k + 1130) * 4])
// Coruja (fukurō, "sem sofrimento") empoleirada no primeiro pinheiro, de olho na roda: corpo, disco do rosto e asas.
const OWL_AT: Pt = [340, 184]
const OWL_BODY = 'M-3.4 0Q-4.4 -4 -3 -7.4Q0 -9 3 -7.4Q4.4 -4 3.4 0Q0 1.4 -3.4 0Z'
const OWL_HEAD = 'M-3.4 -7.6Q-3.8 -11.6 0 -12.2Q3.8 -11.6 3.4 -7.6Q0 -6.2 -3.4 -7.6Z'
const OWL_DISC = 'M-2.8 -9.4Q-1.4 -11.4 0 -9.6Q1.4 -11.4 2.8 -9.4Q2.4 -7.4 0 -7.6Q-2.4 -7.4 -2.8 -9.4Z'
const OWL_WINGS = 'M-3.2 -6.4Q-4.4 -2 -2.6 0.6M3.2 -6.4Q4.4 -2 2.6 0.6'
const OWL_BREAST = 'M-1.2 -5.6v1.2M0.8 -5v1.2M-0.4 -3.4v1.2M1.6 -3v1.2M-1.6 -2.4v1.2'
// A 25% a coruja levanta voo do pinheiro, assustada com o sino, e cruza o céu de asas abertas para o lado das colinas.
const OWL_FLIGHT = 'M0 0Q-5 -4 -12 -3Q-8 -1 -6 1Q-3 0.6 0 2Q3 0.6 6 1Q8 -1 12 -3Q5 -4 0 0Z'
const OWL_FLIGHT_BARS = 'M-9 -2.4l1 1.6M-6.4 -2.2l0.8 1.6M6.4 -2.2l-0.8 1.6M9 -2.4l-1 1.6'
// Viajante que sai antes de clarear ("お江戸日本橋七つ立ち": quem pernoitava em Totsuka partia de madrugada): chapéu de
// palha (sandogasa), a trouxa (furoshiki) nas costas, o cajado e a lanterna de papel dobrável (odawara-chōchin).
const TRAVELER = 'M0 0L0.8 -6Q-1 -8 -0.6 -11.4Q0.4 -13 2 -12.4Q3.4 -11 3 -8L3.6 -6L4.4 0H3L2.4 -5H1.4L1.2 0Z'
const KASA = 'M-2.6 -12.2Q1.4 -16.4 5.4 -12.2Z'
const BUNDLE = 'M-1.4 -10.4Q-3.6 -9.6 -3 -7.2Q-1.4 -6.4 0 -7.4Z'
const STAFF = 'M5 -11L7 0.6'
// Vizinho que vem pela estrada com a lanterna a 25%, ver o que é o barulho no campo.
const NEIGHBOR = 'M0 0L0.6 -7Q-1 -9 -0.4 -12Q0.6 -13.6 2.2 -13Q3.6 -11.6 3 -9L3.4 -7L4 0H2.6L2 -5H1.2L1 0Z'
// Vendedor de soba da madrugada (yotaka-soba), que passa a 50% com a banca nas costas pela vara: a caixa do fogareiro
// na frente, o armário das tigelas atrás e a lanterna com "二八" (o preço, 16 mon) pendurada.
const SOBA_MAN = 'M0 0L0.4 -6.6Q-1.4 -8.4 -1 -11.4Q0 -12.8 1.6 -12.4Q3 -11.2 2.6 -8.6L3 -6.4L3.6 0H2.2L1.8 -4.6H1L0.8 0Z'
const SOBA_POLE = 'M-12 -9.6L14 -9'
const SOBA_STALLS = [[-12, 7], [12, 6]]
// Lanterna de pedra comunitária (jōyatō) da entrada da estação, dedicada a Akiba, o deus contra incêndios, acesa a
// noite inteira por turno dos moradores.
const JOYATO = [344, 244]
const JOYATO_BODY = 'M-2.6 0V-12H2.6V0Z'
const JOYATO_BOX = 'M-4 -12V-18H4V-12Z'
const JOYATO_ROOF = 'M-6 -18L0 -23L6 -18Z'
// Cachorro de rua da estação que late para a roda a partir de 50%, de pé na estrada.
const DOG = 'M-5 -9.4L-1.9 -11.2L-1.6 -13.6L0.1 -11.9L1.4 -13.2L2.2 -10.8C3.6 -9.9 5 -9.6 7 -9.6C9 -9.6 10.6 -9.8 11.8 -9.3C11 -10.6 10.6 -12.6 11.6 -13.8C12.9 -15.2 15 -14.6 15 -12.8C15 -11.8 14 -11.4 13.4 -12.2C13.4 -11.2 13.8 -9.6 13.4 -8.2C13.6 -7 12.8 -6 13 -5L14 -2.6L13.7 -0.5L12.6 0L12.3 -2.2L11 -4.3L10.3 -2.2L10.5 -0.4L9.3 0L9 -2.4L9.2 -5C7.4 -4.5 5.6 -4.6 4.3 -5L4 -2.4L4.3 -0.3L3 0L2.7 -2.6L2.4 -4.6L1.3 -2.4L1.6 -0.3L0.3 0L0 -2.8L0.4 -5.8C-0.5 -6.8 -0.8 -7.6 -0.9 -8.2L-3 -7.4L-4.6 -7.7L-2.6 -8.6Z'
// Marco de pedra da bifurcação para Kamakura.
const SIGNPOST = 'M282 262V236Q286 232 290 236V262Z'
const SIGN_TEXT = ['左', 'か', 'ま', 'く', 'ら', '道']
// Jizō de pedra ao lado do marco, protetor dos viajantes, com o babador vermelho (yodarekake), o gorro de pano e a
// pilha de pedrinhas que os passantes deixam; o marco de madeira do ichirizuka diz a légua.
const JIZO = 'M296 262V252Q296 246 300 245Q304 246 304 252V262Z'
const JIZO_HEAD = 'M297.2 246.4Q297 241.6 300 241.2Q303 241.6 302.8 246.4Q300 247.4 297.2 246.4Z'
const JIZO_BIB = 'M296.4 247.4Q300 246.4 303.6 247.4L302.6 252Q300 253.4 297.4 252Z'
const JIZO_CAP = 'M297 243.4Q300 239.4 303 243.4Q300 242.4 297 243.4Z'
const JIZO_STONES = [[294.6, 262, 1.4], [305.4, 262, 1.2], [295.4, 260.4, 0.9], [305, 260.6, 0.8]]
const RI_POST = 'M466 240V228H468V240Z'

export function Road({ dawn }: Scene) {
  const def = useDef()
  return (
    <g>
      <defs>
        {/* Terra batida: clara no meio, onde a lua bate, e escura nas duas beiras. */}
        <linearGradient id={def.id('road-earth')} gradientUnits="userSpaceOnUse" x1="0" y1="239" x2="0" y2="251">
          <stop offset="0" stopColor={dawn ? '#8E7C64' : '#434756'} />
          <stop offset=".4" stopColor={dawn ? '#C2A684' : '#777883'} />
          <stop offset="1" stopColor={dawn ? '#93805F' : '#3F4350'} />
        </linearGradient>
        <linearGradient id={def.id('road-stone')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dawn ? '#A89C94' : '#343C50'} />
          <stop offset=".55" stopColor={dawn ? '#8E8680' : '#58627C'} />
          <stop offset="1" stopColor={dawn ? '#6E6A6A' : '#A6B2CC'} />
        </linearGradient>
        <linearGradient id={def.id('road-mound')} gradientUnits="userSpaceOnUse" x1="436" y1="242" x2="462" y2="226">
          <stop offset="0" stopColor={dawn ? '#3A4030' : '#0E1824'} />
          <stop offset="1" stopColor={dawn ? '#8A8650' : '#33485A'} />
        </linearGradient>
      </defs>
      {/* Estrada do Tōkaidō com os sulcos das rodas e dos cascos, o ichirizuka e o arrozal colhido atrás dela. */}
      <path d={STUBBLE.map(([x, y]) => `M${num(x)} ${num(y)}l-0.6 -2M${num(x + 0.8)} ${num(y)}l0.4 -2.2`).join('')} stroke={dawn ? '#8A7A48' : '#38465A'} strokeWidth={0.4} />
      <path d={HAZA.map(([x, w]) => `M${x} 238V224M${x + w / 2} 238V223M${x + w} 238V224M${x - 2} 226H${x + w + 2}M${x} 224L${x - 3} 238M${x + w} 224L${x + w + 3} 238`).join('')} stroke={dawn ? '#3A2E20' : '#0E121C'} strokeWidth={0.7} />
      <path d={SHEAVES.map((p) => sheaf(p, 1)).join('')} fill={dawn ? '#A88A44' : '#343C4A'} />
      <path d={SHEAVES.map((p) => sheaf(p, 0.45, 0.5)).join('')} fill={dawn ? '#E0C078' : '#6E7A8C'} opacity={0.8} />
      <path d={KAKASHI} fill="none" stroke="#1A1A20" strokeWidth={0.8} />
      <path d="M601 226H607L606.4 232H601.6Z" fill={dawn ? '#6A5A7A' : '#232A40'} />
      <circle cx="604" cy="222.6" r="1.6" fill={dawn ? '#D8CCB0' : '#4A5264'} />
      <path d={KAKASHI_HAT} fill={dawn ? '#B8A070' : '#5A6474'} />
      <path d="M598 226l-1.6 1.6M610 226l1.6 1.6" stroke="#1A1A20" strokeWidth={0.4} />
      <path d={ROAD} fill={def.url('road-earth')} />
      <path d={VERGE} fill={dawn ? '#4E5230' : '#0E1826'} />
      <path d={RUTS} fill="none" stroke={dawn ? '#5E5040' : '#232A40'} strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
      <path d={RUTS} fill="none" stroke={dawn ? '#EAD0A8' : '#A2AECB'} strokeWidth={0.3} strokeLinecap="round" opacity={0.45} transform="translate(0 0.55)" />
      <path d={GRAVEL} stroke={dawn ? '#E8D4B4' : '#A2AECB'} strokeWidth={0.4} strokeLinecap="round" opacity={0.5} />
      <path d={ICHIRIZUKA} fill={def.url('road-mound')} />
      <path d={turf((x) => 240 - 13 * Math.sin(((x - 429) / 42) * Math.PI) ** 0.7, () => 2, 430, 470, 1.3, 0.4, 1800)} fill={dawn ? '#8A8650' : '#33485A'} />
      <path d={ENOKI_TRUNK} fill="none" stroke={dawn ? '#3A2C22' : '#0C111C'} strokeWidth={1.5} strokeLinecap="round" />
      <path d={ENOKI.body} fill={dawn ? '#8A7430' : '#142234'} />
      <path d={ENOKI.lit} fill="none" stroke={dawn ? '#E0BC58' : '#4C6886'} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
      <path d="M339 245.6h9l-14 6.4h-9Z" fill="#060A14" opacity={dawn ? 0.18 : 0.4} />
      <g transform={`translate(${JOYATO[0]} ${JOYATO[1]})`}>
        <path d="M-4.4 0H4.4V1.6H-4.4Z" fill="#3E403E" />
        <path d={JOYATO_BODY} fill={def.url('road-stone')} stroke="#2A2C2A" strokeWidth={0.3} />
        <path d={JOYATO_BOX} fill="#2A2C2A" />
        <path d="M-2.6 -16.6H2.6V-13.4H-2.6Z" fill={dawn ? '#5A5A52' : '#F4B860'} />
        <path d={JOYATO_ROOF} fill={def.url('road-stone')} stroke="#2A2C2A" strokeWidth={0.3} />
        <circle cx="0" cy="-23.6" r="0.8" fill="#6A6E6C" />
        {['秋', '葉'].map((c, i) => <text key={c} x="0" y={-8 + i * 3.6} fontSize="2.6" textAnchor="middle" fill="#1E201E" fontFamily="serif">{c}</text>)}
      </g>
      <path d={RI_POST} fill={dawn ? '#A8987A' : '#4A5268'} />
      {['一', '里'].map((c, i) => <text key={c} x="467" y={232 + i * 3} fontSize="2.4" textAnchor="middle" fill="#1A1612" fontFamily="serif">{c}</text>)}
    </g>
  )
}

/** O marco da bifurcação e o Jizō, na beira de cá da estrada: vão depois do capim, senão ele lhes corta o pé. */
export function Wayside({ dawn }: Scene) {
  const def = useDef()
  const rim = dawn ? '#FFE4C8' : '#C8D6F4'
  return (
    <g>
      <path d="M282 262h8l-13 5h-8ZM296 262h8l-12 4.6h-8Z" fill="#060A14" opacity={dawn ? 0.18 : 0.4} />
      <path d={SIGNPOST} fill={def.url('road-stone')} stroke="#2A2C2A" strokeWidth={0.5} />
      {SIGN_TEXT.map((c, i) => <text key={i} x="286" y={241 + i * 3.8} fontSize="3.6" textAnchor="middle" fill="#1E201E" fontFamily="serif">{c}</text>)}
      <path d={JIZO} fill={def.url('road-stone')} stroke="#2A2C2A" strokeWidth={0.4} />
      <path d={JIZO_HEAD} fill={def.url('road-stone')} stroke="#2A2C2A" strokeWidth={0.4} />
      <path d={JIZO_CAP} fill="#A8342A" />
      <path d={JIZO_BIB} fill="#B83A2E" stroke="#6A1E16" strokeWidth={0.3} />
      <path d="M299 244.6h0.8M301 244.6h0.8M299.8 246h0.6" stroke="#2A2C2A" strokeWidth={0.3} />
      <path d="M300 254V262M298 256Q300 258 302 256" fill="none" stroke="#2A2C2A" strokeWidth={0.3} opacity={0.6} />
      {JIZO_STONES.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.7} fill="#6A6E6C" stroke="#2A2C2A" strokeWidth={0.2} />)}
      {/* Luar na quina direita de cada pedra, e o capim que cresce em volta delas. */}
      <path d="M286.6 233.4Q289.6 234.4 289.7 236.4V261.6M303.7 253V261.6M302.8 243.8Q303 245 302.6 246" fill="none" stroke={rim} strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
      <path d={turf(() => 262.4, () => 3.2, 278, 309, 1.5, 0.6, 1900)} fill={dawn ? '#5E6638' : '#1E303C'} />
    </g>
  )
}

/** Quem passa pela estrada e quem mora nela: a coruja, a chama da lanterna, o vendedor de soba, a vizinha e o cachorro. */
export function RoadLife({ s, dawn }: Scene) {
  const def = useDef()
  return (
    <g>
      {s < 3 && !dawn && (
        <g transform={`translate(${pt(OWL_AT)})`}>
          <path d={OWL_BODY} fill="#3A3026" />
          <path d={OWL_WINGS} fill="none" stroke="#1E1812" strokeWidth={0.6} />
          <path d={OWL_BREAST} stroke="#C8B898" strokeWidth={0.4} opacity={0.6} />
          <path d="M-1.4 0.4v1.6M1.4 0.4v1.6" stroke="#8A7A50" strokeWidth={0.5} />
          <g className="odo-owl-head">
            <path d={OWL_HEAD} fill="#4A3E30" />
            <path d={OWL_DISC} fill="#8A7A62" />
            <circle className="odo-owl-eye" cx="-1.3" cy="-9.2" r="0.8" fill="#E8C860" />
            <circle className="odo-owl-eye" cx="1.3" cy="-9.2" r="0.8" fill="#E8C860" />
            <path d="M0 -8.6l-0.4 1l0.4 0.6l0.4 -0.6Z" fill="#3A2A18" />
          </g>
        </g>
      )}
      {s === 3 && (
        <g className="odo-bat" transform="translate(372 150) rotate(-8)" style={{ '--i': 0 } as CSSProperties}>
          <path d={OWL_FLIGHT} fill="#2A2218" />
          <path d={OWL_FLIGHT_BARS} stroke="#8A7A62" strokeWidth={0.4} />
          <path d="M-1.6 -0.8Q0 -3 1.6 -0.8Q0 0.6 -1.6 -0.8Z" fill="#4A3E30" />
          <circle cx="-0.6" cy="-1.2" r="0.35" fill="#E8C860" />
          <circle cx="0.6" cy="-1.2" r="0.35" fill="#E8C860" />
        </g>
      )}
      {!dawn && <circle className="odo-flame" cx={JOYATO[0]} cy={JOYATO[1] - 15} r="9" fill={def.url('odo-lamp')} />}
      {s === 2 && (
        <g transform="translate(372 247)">
          {SOBA_STALLS.map(([x, w]) => <path key={x} d={`M${x - w / 2} -1V-8H${x + w / 2}V-1Z`} fill="#3A2A1E" stroke="#1A120C" strokeWidth={0.3} />)}
          <path d="M-15 -4.4H-9M9 -5H15M9 -2.6H15" stroke="#5A4430" strokeWidth={0.4} />
          <path d={SOBA_POLE} stroke="#5A4430" strokeWidth={0.8} strokeLinecap="round" />
          <path d={SOBA_MAN} fill="#14100E" />
          <path d="M-2 -12.6Q0.8 -15 3.6 -12.6Z" fill="#14100E" />
          <path d="M-14 -9.4V-11" stroke="#14100E" strokeWidth={0.3} />
          <path d="M-15.4 -11h2.8v-4h-2.8Z" fill="#F0B058" stroke="#5A3A1A" strokeWidth={0.2} />
          <text x="-14" y="-12.2" fontSize="1.8" textAnchor="middle" fill="#3A1E0E" fontFamily="serif">二八</text>
          <circle cx="-14" cy="-13" r="6" fill={def.url('odo-lamp')} />
          {[0, 1].map((i) => <path key={i} className="odo-smoke" d={`M${-13 + i * 2} -8.4q-1 -2.4 0.6 -4.6`} fill="none" stroke="#C8C4B8" strokeWidth={0.4} style={{ '--i': i } as CSSProperties} />)}
        </g>
      )}
      {s === 3 && (
        <g transform="translate(356 246)">
          <path d={NEIGHBOR} fill="#14100E" />
          <path d="M3 -8L6 -5V-2" fill="none" stroke="#14100E" strokeWidth={0.6} />
          <ellipse cx="6" cy="-0.4" rx="1.4" ry="2" fill="#F0B058" />
          <circle cx="6" cy="-0.4" r="7" fill={def.url('odo-lamp')} />
        </g>
      )}
      {dawn && (
        <g transform="translate(560 246)">
          <g className="odo-walk">
            <path d={BUNDLE} fill="#5A4A3A" />
            <path d={TRAVELER} fill="#2A2420" />
            <path d={KASA} fill="#B8A070" stroke="#5A4A2A" strokeWidth={0.3} />
            <path d="M1.4 -14.4L1.4 -12.4" stroke="#5A4A2A" strokeWidth={0.3} />
            <path d={STAFF} stroke="#6A5434" strokeWidth={0.6} strokeLinecap="round" />
            <path d="M-0.6 -5h1.6v2.4h-1.6Z" fill="#E8DCC0" opacity={0.8} />
          </g>
        </g>
      )}
      {(s === 2 || s === 3) && (
        <g transform="translate(409 247)">
          <path d={DOG} fill="#1A1612" />
          <path d="M-1.4 -13L0.2 -11.6M2.4 -10.4C5 -9.2 9 -9.4 11.6 -9M13.4 -14.2Q14.8 -14 14.6 -12.8" fill="none" stroke="#8A9AC0" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
          {[0, 1, 2].map((i) => <path key={i} className="odo-crow" d={`M${-7 - i * 3} ${-11 + i}q-2 2.4 0 5`} fill="none" stroke="#C8C4B8" strokeWidth={0.6} style={{ '--i': i } as CSSProperties} />)}
        </g>
      )}
    </g>
  )
}
