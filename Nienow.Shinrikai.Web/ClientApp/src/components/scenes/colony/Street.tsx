import { blob, noise, num, type Pt } from '../../battle/art'
import { BOTTOM, CURB, delay, HOUSES, V, type Scene } from './layout'
import { OdenGuest, Shiba, Watchman } from './People'
import { Flame } from './Skyline'

// Mekago na vara de bambu, encostado na casa da frente: o cesto de muitos olhos que espanta o de um olho só.
const POLE_BASE: Pt = [198, 214]
const POLE_LEN = 128
const WEAVE = Array.from({ length: 5 }, (_, i) => `M${-12 + i * 6} -9L${-9 + i * 6} 9M${-12 + i * 6} 9L${-9 + i * 6} -9`).join('') + 'M-15 -3H15M-14 3H14'

// Calçada diante do casario: a valeta (dobu) com as tampas de concreto junto às casas e as lajes de pedra, com as juntas
// fugindo para o ponto de fuga como as ruas da colônia.
function Paving() {
  const lids = Array.from({ length: 28 }, (_, k) => 163 + k * 12)
  return (
    <g>
      <path d="M162 192H490V214H162Z" fill="url(#colony-paving)" />
      <path d="M162 192H490V196.4H162Z" fill="#0C0D10" />
      <path d={lids.map((x) => `M${x} 192.6h10.6v3.2h-10.6Z`).join('')} fill="#3A3C42" stroke="#121316" strokeWidth={0.4} />
      <path d={lids.map((x) => `M${x + 3.4} 193.6h1v1.4h-1ZM${x + 6.2} 193.6h1v1.4h-1Z`).join('')} fill="#121316" />
      <path d={`${lids.map((x) => `M${x + 3} 196.4L${num(V[0] + (x + 3 - V[0]) * 1.13)} 214`).join('')}M162 202.4H490M162 208.4H490`} stroke="#16171A" strokeWidth={0.5} />
      <path d="M162 196.6H490" stroke="#4A4C52" strokeWidth={0.5} />
      {/* Piso tátil amarelo (tenji burokku), a faixa de blocos com relevo que guia quem não enxerga pela calçada. */}
      <path d="M162 198.6H490V200.6H162Z" fill="#C8A82A" fillOpacity={0.75} />
      <path d={Array.from({ length: 82 }, (_, k) => `M${163 + k * 4} 199.6h1.4`).join('')} stroke="#8A7014" strokeWidth={0.8} strokeDasharray="0.4 0.6" />
    </g>
  )
}

/*
 * Máquina de bebidas (jidōhanbaiki) na calçada: as amostras com as etiquetas azuis das frias (つめた～い) e vermelhas das
 * quentes (あったか～い), os botões acesos, a moedeira e a gaveta de baixo. Com o fio do poste partido, a luz falha.
 */
const CANS = ['#C8281E', '#2A6AC8', '#E8C82A', '#3A8A3A', '#E8E8E8', '#8A4A2A', '#1A1A1A', '#E86A2A', '#6A2A8A', '#2AA8C8']
function Vending({ flicker }: { flicker: boolean }) {
  return (
    <g className={flicker ? 'colony-flicker' : undefined}>
      <ellipse cx={171} cy={212.6} rx={20} ry={2.6} fill="url(#colony-vend)" />
      <path d="M163.6 186H178.4V212.4H163.6Z" fill="#E4E8EC" stroke="#0A0B0E" strokeWidth={0.6} />
      <path d="M177 186.6H178.4V212.4H177Z" fill="#B8BEC6" />
      <path d="M163.6 186H178.4V188H163.6Z" fill="#C8281E" />
      <path d="M165 188.8H176.6V199.8H165Z" fill="#DCEEFF" stroke="#8A9098" strokeWidth={0.3} />
      {CANS.map((c, k) => <rect key={k} x={165.7 + (k % 5) * 2.2} y={k < 5 ? 189.4 : 194.6} width={1.4} height={3} rx={0.4} fill={c} />)}
      <path d="M165.3 192.9H176.3" stroke="#2A6AC8" strokeWidth={0.9} />
      <path d="M165.3 198.1H176.3" stroke="#D82A1E" strokeWidth={0.9} />
      {CANS.map((_, k) => <circle key={k} cx={166.4 + (k % 5) * 2.2} cy={k < 5 ? 193.9 : 199.1} r={0.3} fill="#7AFF8A" />)}
      <path d="M172.4 201H176.4V205.6H172.4Z" fill="#2A2C30" />
      <path d="M173.2 202.2H175.6M174.4 203.4V205" stroke="#8A9098" strokeWidth={0.4} />
      <path d="M165 201.4H171.2V203.4H165Z" fill="#1A1C20" />
      <text x={168.1} y={202.9} fontSize={1.6} fill="#FF5A3A" textAnchor="middle" fontFamily="monospace">120</text>
      <path d="M165 206.4H176.6V210.6H165Z" fill="#1A1C20" stroke="#8A9098" strokeWidth={0.3} />
      <path d="M165.4 207.4H176.2" stroke="#4A4C52" strokeWidth={0.5} />
      <path d="M163.6 212.4H178.4V213.2H163.6Z" fill="#2A2C30" />
      {/* O vidro da vitrine com o reflexo da rua em diagonal, a luz de dentro mais forte no alto e a onda branca da marca. */}
      <path d="M165 188.8H176.6V192H165Z" fill="#FFFFFF" fillOpacity={0.25} />
      <path d="M167 188.8L169.4 188.8L165 196.4V192.4ZM172.4 188.8H173.6L166.6 199.8H165.4Z" fill="#FFFFFF" fillOpacity={0.3} />
      <path d="M164.4 187.2Q167 186.2 169.6 187.2T175 187.2" fill="none" stroke="#F4F4F0" strokeWidth={0.4} />
      <path d="M164 188.4V212" stroke="#FFFFFF" strokeWidth={0.4} strokeOpacity={0.6} />
      <circle cx={174.4} cy={202.4} r={0.5} fill="#7AFF8A" fillOpacity={0.8} />
      <path d="M163.6 208H178.4" stroke="#C8CCD2" strokeWidth={0.3} />
    </g>
  )
}

// Caixa de correio redonda, vermelha, com a boca e a marca 〒.
function PostBox() {
  return (
    <g transform="translate(248 212.4)">
      <path d="M-4 0V-10Q-4 -14 0 -14Q4 -14 4 -10V0Z" fill="#C8281E" stroke="#2A0A08" strokeWidth={0.5} />
      <path d="M-4.6 -10.4H4.6V-9.4H-4.6Z" fill="#8A1A14" />
      <path d="M-2.6 -8H2.6V-7.2H-2.6Z" fill="#1A0A08" />
      <path d="M-2.6 -13Q-1 -13.6 1 -13.4" fill="none" stroke="#FF8A7A" strokeWidth={0.5} strokeOpacity={0.6} />
      <text x={0} y={-2.6} fontSize={3.6} fill="#F4ECE0" textAnchor="middle" fontFamily="sans-serif" fontWeight={700}>〒</text>
      <path d="M-4.4 0H4.4V0.8H-4.4Z" fill="#2A2C30" />
    </g>
  )
}

// Bicicleta de cesto (mamachari) encostada no descanso, com a lanterna no garfo e o cadeado na roda de trás.
function Bicycle() {
  return (
    <g transform="translate(392 212.4)">
      {[-8, 8].map((x) => (
        <g key={x}>
          <circle cx={x} cy={-4} r={4} fill="none" stroke="#1A1B1E" strokeWidth={1} />
          <circle cx={x} cy={-4} r={0.6} fill="#8A9098" />
          <path d={`M${x - 3} -4H${x + 3}M${x} -7V-1M${x - 2.1} -6.1L${x + 2.1} -1.9M${x + 2.1} -6.1L${x - 2.1} -1.9`} stroke="#6A7078" strokeWidth={0.2} />
        </g>
      ))}
      <path d="M-8 -4L-2 -4L4.6 -9.6M-2 -4L-4 -10M-8 -4L-4 -10M-4 -10L4.2 -10.6L8 -4" fill="none" stroke="#C8D0D8" strokeWidth={0.8} />
      <path d="M4.2 -10.6L5.4 -13.6H7.4M-4 -10V-11.4" fill="none" stroke="#C8D0D8" strokeWidth={0.7} />
      <path d="M-5.8 -11.4H-2.2L-2.6 -12.4H-5.4Z" fill="#1A1B1E" />
      <path d="M6.4 -13.4H11V-10H6.8Z" fill="none" stroke="#8A9098" strokeWidth={0.5} />
      <path d="M7 -12.2H10.4M7.2 -11H10.6M8.2 -13.4V-10M9.6 -13.4V-10" stroke="#8A9098" strokeWidth={0.2} />
      <circle cx={8.6} cy={-9.2} r={0.6} fill="#FFF4C8" />
      <path d="M-10.6 -7.6Q-8 -9.4 -5.4 -7.6M5.4 -7.6Q8 -9.4 10.6 -7.6" fill="none" stroke="#C8D0D8" strokeWidth={0.6} />
      <path d="M-2 -4L-3.4 0" stroke="#6A7078" strokeWidth={0.6} />
      <path d="M-9.4 -5.4H-6.6V-3.4H-9.4Z" fill="#C8A82A" />
    </g>
  )
}

/*
 * Poste de iluminação com as lâmpadas em sino, o suzuran-tō (lírio-do-vale) das ruas de comércio, e a luz na calçada.
 * Estilhaçado pelo tiroteio, um dos sinos apaga e os cacos ficam no chão.
 */
function StreetLamp({ broken, moths }: { broken: boolean; moths: boolean }) {
  return (
    <g>
      <ellipse cx={470} cy={212.6} rx={16} ry={2.2} fill="url(#colony-warm)" fillOpacity={broken ? 0.25 : 0.5} />
      <path d="M469.2 213V168H470.8V213Z" fill="#2A2C30" />
      <path d="M468.4 213H471.6V210H468.4Z" fill="#1A1B1E" />
      <path d="M470 168Q470 162 466 162Q462.6 162 462.6 166M470 168Q470 162 474 162Q477.4 162 477.4 166" fill="none" stroke="#2A2C30" strokeWidth={0.9} />
      <path d="M470 160.4Q471.4 162 470 164Q468.6 162 470 160.4Z" fill="#2A2C30" />
      {[462.6, 477.4].map((x, k) => {
        const dark = broken && k === 0
        return (
          <g key={x}>
            <path d={`M${x - 2.2} 170.4Q${x - 2.4} 166.6 ${x} 166.4Q${x + 2.4} 166.6 ${x + 2.2} 170.4L${x + 1.4} 169.6L${x} 170.6L${x - 1.4} 169.6Z`} fill={dark ? '#2A2C30' : '#FFF2C8'} stroke="#1A1B1E" strokeWidth={0.4} />
            {!dark && <circle cx={x} cy={169} r={6} fill="url(#colony-warm)" fillOpacity={0.6} />}
          </g>
        )
      })}
      {broken && <path d="M458 211l1.4 -0.6l0.4 1ZM462 212.4l1 -1l0.6 0.8ZM465.6 211.6l1.6 0.2l-0.8 0.8Z" fill="#E8F0F8" fillOpacity={0.7} />}
      {/* Na noite calma, mariposas rodando em volta dos sinos acesos. */}
      {moths && [[462.6, 3], [462.6, 4.6], [477.4, 3.4], [477.4, 4.2]].map(([x, r], i) => (
        <g key={i} transform={`translate(${x} 168)`}>
          <circle className="colony-moth" cx={r} r={0.35} fill="#E8E0C8" style={delay(i)} />
        </g>
      ))}
    </g>
  )
}

/*
 * Dōsojin, o deus de pedra das encruzilhadas, com o casal entalhado. Na lenda do Kantō, o hitotsume-kozō anota no caderno
 * as faltas de cada casa e o deixa com o dōsojin até voltar em fevereiro; por isso, no dondo-yaki, queima-se a casinha do
 * dōsojin com o caderno junto. O caderno está encostado na pedra, e a oferenda de saquê e bolinho de arroz na frente.
 */
function Dosojin() {
  return (
    <g transform="translate(187 212.4)">
      <path d="M-6.4 0H6.4L5.6 -2.4H-5.6Z" fill="#3A3C40" stroke="#16171A" strokeWidth={0.4} />
      <path d="M-4.6 -2.4V-11Q-4.6 -15.4 0 -15.6Q4.6 -15.4 4.6 -11V-2.4Z" fill="#5A5C58" stroke="#1A1B1A" strokeWidth={0.5} />
      <path d="M-3.4 -3.4V-10.4Q-3.4 -13.8 0 -14Q3.4 -13.8 3.4 -10.4V-3.4Z" fill="#46483F" />
      <circle cx={-1.3} cy={-10.6} r={1.1} fill="#6A6C64" />
      <circle cx={1.3} cy={-10.6} r={1.1} fill="#6A6C64" />
      <path d="M-2.8 -3.6Q-3 -8 -1.3 -9.4Q0 -8 0 -3.6ZM0 -3.6Q0 -8 1.3 -9.4Q3 -8 2.8 -3.6Z" fill="#62645C" stroke="#3A3C36" strokeWidth={0.3} />
      <path d="M-1 -6.6Q0 -7.4 1 -6.6" fill="none" stroke="#3A3C36" strokeWidth={0.5} />
      <path d="M-4.4 -4Q-3.6 -5 -4.2 -6.4M3.8 -12.4Q4.4 -11.4 4.2 -10.2M-3.8 -13Q-3 -14.2 -1.6 -14.8" fill="none" stroke="#3A5A2A" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M-5 -2.4L-4.6 -0.8H-3L-2.6 -2.4Z" fill="#E8E2D4" stroke="#6A6458" strokeWidth={0.2} />
      <path d="M-1.6 -2.4L-0.6 -4.2L0.4 -2.4Z" fill="#F4F0E8" stroke="#8A8478" strokeWidth={0.2} />
      <path d="M-1.2 -2.4H0V-3Z" fill="#1A1C20" />
      <g transform="translate(4.6 -0.4) rotate(-18)">
        <path d="M0 0V-5.4H3.6V0Z" fill="#E8DCC0" stroke="#5A5040" strokeWidth={0.3} />
        <path d="M0.4 0V-5.4" stroke="#5A3A22" strokeWidth={0.5} />
        <path d="M1.2 -4.4H3M1.2 -3.4H3M1.2 -2.4H2.6" stroke="#5A5040" strokeWidth={0.2} />
      </g>
    </g>
  )
}

/*
 * Yatai de oden na calçada: a carrocinha de madeira com o telhadinho, o noren com おでん, a lanterna vermelha
 * (akachōchin), o caldeirão de repartições soltando vapor e, na noite calma, o dono atrás do balcão. Com o alarme ele
 * fugiu, e o vapor continua subindo sozinho.
 */
function Yatai({ owner }: { owner: boolean }) {
  return (
    <g>
      {owner && (
        <g>
          <path d="M213 194Q213 188.6 217 188Q221 188.6 221 194Z" fill="#2A3A4A" />
          <circle cx={217} cy={186} r={1.8} fill="#C8A080" />
        </g>
      )}
      <path d="M204 196H230V208H204Z" fill="#5A3E24" stroke="#1A1008" strokeWidth={0.5} />
      <path d="M204 200H230M204 204H230" stroke="#3A2614" strokeWidth={0.4} />
      <path d="M202 194.4H232V196.2H202Z" fill="#7A5634" stroke="#1A1008" strokeWidth={0.4} />
      <path d="M209 191.4H223V194.4H209Z" fill="#8A9098" stroke="#2A2C30" strokeWidth={0.4} />
      <path d="M212.4 191.4V194.4M216 191.4V194.4M219.6 191.4V194.4" stroke="#2A2C30" strokeWidth={0.3} />
      <path d="M210 191.4Q211 190.4 212 191.4M214 191.4Q215 190.2 216 191.4M220 191.4Q221 190.4 222 191.4" fill="#C8A868" />
      {/*
        O que está no caldo: rodelas de daikon, o ovo cozido escurecido pelo shoyu, o triângulo de konnyaku, o chikuwa
        furado e os espetos de tendões com os palitos para fora; a lâmpada nua sob o telhadinho acende o balcão.
      */}
      <ellipse cx={210.8} cy={191} rx={1} ry={0.5} fill="#E8D8A0" stroke="#A8904A" strokeWidth={0.15} />
      <ellipse cx={213.4} cy={190.9} rx={0.7} ry={0.6} fill="#B8864A" />
      <path d="M216.6 191.4L217.6 189.8L218.6 191.4Z" fill="#6A6A6E" />
      <path d="M220.2 191.2H222.4" stroke="#C89A5A" strokeWidth={0.8} strokeLinecap="round" />
      <circle cx={222.6} cy={191.2} r={0.25} fill="#3A2A14" />
      <path d="M211.6 191L212.4 187.6M219.2 191L219.8 187.4M215 191L214.6 188.2" stroke="#D8C090" strokeWidth={0.2} />
      <path d="M211.8 190.2h0.8M219.3 190h0.8" stroke="#8A5A2A" strokeWidth={0.6} />
      <path d="M204 196.6H230" stroke="#A8845A" strokeWidth={0.3} />
      <path d="M205 199Q212 198.4 218 199.2T229 198.8M205 203Q214 202.2 222 203T229 202.6M205 206.6Q216 206 229 206.8" fill="none" stroke="#4A3018" strokeWidth={0.25} />
      <path d="M224.2 194.4V191.8Q224.2 191 224.8 190.8V189.8H225.6V190.8Q226.2 191 226.2 191.8V194.4Z" fill="#2A4A22" stroke="#100A06" strokeWidth={0.2} />
      <path d="M227.2 194.4L227 193.2H228.6L228.4 194.4Z" fill="#E8E2D4" />
      {owner && <ellipse cx={217} cy={193} rx={13} ry={3} fill="url(#colony-warm)" fillOpacity={0.4} />}
      {[0, 1, 2].map((i) => <circle key={i} className="colony-steam" cx={214 + i * 3} cy={189.4} r={1.6} fill="url(#colony-steam)" style={delay(i * 1.6)} />)}
      <path d="M205 194.4V180M229 194.4V180" stroke="#3A2614" strokeWidth={0.9} />
      <path d="M201 180.6L217 177L233 180.6V182H201Z" fill="#3A2A1A" stroke="#1A1008" strokeWidth={0.4} />
      <path d="M206 182H216.6V187.4H206ZM217.4 182H228V187.4H217.4Z" fill="#1E2E4A" />
      <text x={217} y={186.4} fontSize={3.6} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>おでん</text>
      <path d="M232.4 182V183.4" stroke="#1A1410" strokeWidth={0.4} />
      <ellipse cx={232.4} cy={186} rx={1.8} ry={2.6} fill="#D82A1E" stroke="#5A0A06" strokeWidth={0.3} />
      <path d="M230.8 185H234M230.6 186.4H234.2" stroke="#8A1A10" strokeWidth={0.2} />
      <circle cx={232.4} cy={186} r={6} fill="url(#colony-red)" fillOpacity={0.5} />
      {[208, 226].map((x) => (
        <g key={x}>
          <circle cx={x} cy={209.4} r={3} fill="none" stroke="#3A2614" strokeWidth={0.9} />
          <path d={`M${x - 3} 209.4H${x + 3}M${x} 206.4V212.4`} stroke="#3A2614" strokeWidth={0.4} />
        </g>
      ))}
    </g>
  )
}

// Hidrante vermelho com a placa 消火栓 (shōkasen), de onde a mangueira dos bombeiros puxa a água.
/**
 * Andon de calçada: o luminoso de pé de papel e madeira que os bares e casas de chá deixam na porta. Aceso, joga uma
 * poça de luz no chão molhado; derrubado pela rajada, fica apagado de lado.
 */
function Andon({ x, text, lit, down }: { x: number; text: string; lit: boolean; down: boolean }) {
  return (
    <g transform={`translate(${x} 212.6)${down ? ' rotate(-84)' : ''}`}>
      {!down && <ellipse cx={0} cy={0.4} rx={6} ry={1} fill="url(#colony-contact)" />}
      {lit && <ellipse cx={0} cy={0.2} rx={12} ry={2.6} fill="url(#colony-warm)" fillOpacity={0.5} />}
      <path d="M-3.2 0V-4.2M3.2 0V-4.2" stroke="#2A2C30" strokeWidth={0.7} />
      <path d="M-3.8 -1.2H3.8" stroke="#2A2C30" strokeWidth={0.4} />
      <path d="M-4 -4H4V-15H-4Z" fill={lit ? '#FFF0D0' : '#B8B0A0'} stroke="#1A1B1E" strokeWidth={0.5} />
      <path d="M-4.6 -15.8H4.6V-14.6H-4.6ZM-4.6 -4.6H4.6V-3.4H-4.6Z" fill="#2A2C30" />
      <path d="M-4 -9.6H4" stroke="#8A7A60" strokeWidth={0.2} strokeOpacity={0.6} />
      {[...text].map((ch, k) => <text key={k} x={0} y={num(-11.2 + k * 3.6)} fontSize={3} fill="#8A1A14" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{ch}</text>)}
      {lit && <circle className="colony-lit" cx={0} cy={-9.6} r={9} fill="url(#colony-warm)" fillOpacity={0.45} />}
    </g>
  )
}

/*
 * Vasos na frente das casas, como em todo beco do shitamachi: um buxo redondo, um feixe de folhas de omoto e um
 * pinheirinho podado; o tremor derruba um deles e espalha a terra.
 */
const POTS: [number, number, number][] = [[256.4, 0.9, 0], [261.2, 1.1, 1], [343.6, 1, 2], [348.6, 0.8, 0], [413, 1, 1], [452, 1.2, 2]]
const PLANTS = [
  'M-3 -4.4Q-4.4 -7.6 -1.6 -9Q0 -10.4 1.8 -9Q4.4 -7.6 3 -4.4Z',
  'M-0.4 -4.4Q-3.6 -7 -3.4 -11Q-1.4 -8 -0.2 -5ZM0 -4.4Q-0.6 -9 0.4 -12.4Q1.4 -9 0.4 -4.6ZM0.4 -4.4Q3.6 -7 3.4 -10.4Q1.6 -7.4 0.6 -5Z',
  'M-0.3 -4.4Q-0.6 -6.6 0.4 -8.2Q1.6 -9 2.6 -10M0.4 -8.2Q-1.4 -8.6 -2.4 -9.6',
]
function Pots({ knocked }: { knocked: boolean }) {
  return (
    <g>
      {POTS.map(([x, k, kind], i) => (
        <g key={x} transform={`translate(${x} 212.6) scale(${k})${knocked && i === 1 ? ' rotate(78)' : ''}`}>
          <ellipse cx={0} cy={0.2} rx={3} ry={0.7} fill="url(#colony-contact)" />
          {kind === 2 ? (
            <>
              <path d={PLANTS[2]} fill="none" stroke="#4A3220" strokeWidth={0.6} />
              <path d="M-4.4 -9.4Q-2.4 -11 -0.6 -9.4ZM0.4 -10.4Q2.6 -12.2 4.6 -10.2ZM-1 -7.2Q1 -8.6 3 -7.2Z" fill="#1E3A26" stroke="#0A140C" strokeWidth={0.2} />
            </>
          ) : (
            <path d={PLANTS[kind]} fill={kind ? '#2A4A2A' : '#1E3A22'} stroke="#0A140C" strokeWidth={0.25} />
          )}
          <path d={kind ? 'M-0.6 -9.6Q0 -11 0.6 -10' : 'M-1.8 -8Q0 -9.4 1.8 -8.2'} fill="none" stroke="#8AB8A0" strokeWidth={0.25} strokeOpacity={0.6} />
          <path d="M-2.4 -4.4H2.4L1.8 0H-1.8Z" fill="#8A4A2A" stroke="#2A1208" strokeWidth={0.3} />
          <path d="M-2.6 -4.8H2.6V-3.8H-2.6Z" fill="#A85A32" stroke="#2A1208" strokeWidth={0.2} />
        </g>
      ))}
      {knocked && <path d="M264 212.6Q266 211.4 269 212.4Q267 213.2 264 212.6ZM266.4 211.6l0.6 -0.4l0.2 0.5Z" fill="#3A2A1C" />}
    </g>
  )
}

/**
 * Espelho de curva (kābu mirā) no poste laranja da esquina: o disco convexo mostra a rua encurvada, com o sino do poste
 * aceso, e a tiro ou tremor o vidro racha em teia.
 */
function CurveMirror({ cracked, night }: { cracked: boolean; night: boolean }) {
  return (
    <g>
      <ellipse cx={438} cy={213.2} rx={3} ry={0.7} fill="url(#colony-contact)" />
      <path d="M437.4 213V184H438.6V213Z" fill="#E86A1E" stroke="#3A1A08" strokeWidth={0.2} />
      <path d="M437.6 186V213" stroke="#FFB070" strokeWidth={0.2} strokeOpacity={0.7} />
      <path d="M437.4 196h1.2M437.4 204h1.2" stroke="#3A1A08" strokeWidth={0.4} />
      <path d="M438 184L436 182" stroke="#E86A1E" strokeWidth={0.8} />
      <g transform="translate(434 179.4) rotate(-14)">
        <ellipse rx={5.4} ry={5} fill="#E86A1E" stroke="#3A1A08" strokeWidth={0.3} />
        <ellipse rx={4.6} ry={4.2} fill={night ? '#2A3040' : '#A8C0D8'} />
        <path d="M-4.4 1.4Q0 -0.6 4.4 1.4V2Q0 4.6 -4.4 2Z" fill={night ? '#1A1C22' : '#6A6E74'} />
        <path d="M-3.4 -0.4Q-3.6 -2.6 -1.6 -3.4M2.6 -0.2Q2.8 -2 1.8 -3" fill="none" stroke={night ? '#4A5266' : '#E8F0F8'} strokeWidth={0.3} />
        {night && <circle cx={2.2} cy={-1.4} r={0.5} fill="#FFD890" />}
        {night && <circle cx={-1.4} cy={0.6} r={0.3} fill="#FF5A3A" />}
        <path d="M-3 -2.6Q-1 -3.8 1.2 -3.6" fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeOpacity={0.5} />
        {cracked && <path d="M1 0.4L-2.4 -2.8M1 0.4L3.6 -1.6M1 0.4L2 3.6M1 0.4L-3.4 1.8M-0.6 -1L0.2 -0.2L-0.6 1.2" fill="none" stroke="#E8F0F8" strokeWidth={0.2} />}
      </g>
    </g>
  )
}

function Hydrant({ open }: { open: boolean }) {
  return (
    <g>
      <path d="M239.4 212.4V186" stroke="#8A9098" strokeWidth={0.5} />
      <path d="M236.6 186H242.2V196H236.6Z" fill="#C8281E" stroke="#F4ECE0" strokeWidth={0.3} />
      {['消', '火', '栓'].map((ch, k) => (
        <text key={ch} x={239.4} y={189 + k * 3.1} fontSize={2.6} fill="#F4ECE0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>{ch}</text>
      ))}
      <path d="M235 212.4V206.6Q235 204.4 236.8 204.4Q238.6 204.4 238.6 206.6V212.4Z" fill="#C8281E" stroke="#2A0806" strokeWidth={0.4} />
      <path d="M234.4 207.6H233.2V209.2H234.4ZM239.2 207.6H240.4V209.2H239.2Z" fill="#8A1A14" />
      {/* Com a mangueira ligada, a pressão faz a conexão mal apertada esguichar um leque fino de água. */}
      {open && (
        <g>
          <path d="M233.2 208.4Q229 206 226.6 208.6M233.2 208.4Q229.4 208.4 227.4 211.4" fill="none" stroke="#BFE4FF" strokeWidth={0.4} strokeOpacity={0.6} />
          {[0, 1].map((i) => <circle key={i} className="colony-leak" cx={228} cy={209} r={0.4} fill="#BFE4FF" style={delay(i)} />)}
        </g>
      )}
      <circle cx={236.8} cy={203.8} r={0.6} fill="#8A1A14" />
    </g>
  )
}

/*
 * O asfalto de perto: o agregado claro e escuro aflorando, os remendos de outra época com a borda de piche, as trincas
 * seladas que brilham de molhado, e o brilho frio do chão úmido que cresce para o fundo, onde o ângulo é mais rasante.
 */
const GRAVEL = Array.from({ length: 220 }, (_, i): [number, number, number] => [-8 + noise(i + 300) * 496, CURB + 1 + noise(i + 700) ** 0.8 * 29, i % 3])
const PATCHES = [blob([150, 232], 16, 3.4, 12, 0.25), blob([400, 222], 22, 2.6, 19, 0.2), blob([24, 241], 18, 2.4, 33, 0.25)]
function Asphalt() {
  return (
    <g>
      <rect x={-10} y={CURB} width={500} height={BOTTOM - CURB} fill="url(#colony-wet)" />
      {PATCHES.map((d, i) => <path key={i} d={d} fill="#1A1B1F" stroke="#0A0A0C" strokeWidth={0.6} />)}
      <path d={GRAVEL.filter(([, , k]) => k === 0).map(([x, y]) => `M${num(x)} ${num(y)}h0.3`).join('')} stroke="#4A4C52" strokeWidth={0.5} strokeLinecap="round" />
      <path d={GRAVEL.filter(([, , k]) => k === 1).map(([x, y]) => `M${num(x)} ${num(y)}h0.4`).join('')} stroke="#0C0D10" strokeWidth={0.6} strokeLinecap="round" />
      <path d={GRAVEL.filter(([, , k]) => k === 2).map(([x, y]) => `M${num(x)} ${num(y)}h0.2`).join('')} stroke="#6A6E76" strokeWidth={0.35} strokeLinecap="round" />
      <path d="M-10 219.4Q30 220.4 62 219Q90 218 118 220.6M206 238Q240 236 262 239.4M414 241Q440 239.6 470 242M362 218.6Q380 220 392 218.4" fill="none" stroke="#08090B" strokeWidth={0.9} />
      <path d="M-10 219Q30 220 62 218.6Q90 217.6 118 220.2M206 237.6Q240 235.6 262 239" fill="none" stroke="#5A6070" strokeWidth={0.25} strokeOpacity={0.6} />
    </g>
  )
}

/*
 * O meio-fio de granito entre a calçada e a rua, com a aresta de cima gasta e clara e as juntas dos blocos; na sarjeta,
 * as grelhas de ferro do escoamento (gurēchingu) e a linha branca lateral, apagada onde os pneus passam.
 */
function Curb() {
  return (
    <g>
      <path d={`M162 ${CURB - 0.6}H490V${CURB + 1.4}H162Z`} fill="#3E4046" />
      <path d={`M162 ${CURB - 0.4}H490`} stroke="#6A6E76" strokeWidth={0.4} />
      <path d={`M162 ${CURB + 1.4}H490`} stroke="#08090B" strokeWidth={0.8} />
      <path d={Array.from({ length: 36 }, (_, k) => `M${167 + k * 9.2} ${CURB - 0.6}v2`).join('')} stroke="#24262A" strokeWidth={0.4} />
      {[268, 412].map((x) => (
        <g key={x}>
          <path d={`M${x} ${CURB + 1.4}h14l0.6 2.4h-15.2Z`} fill="#16171A" stroke="#3A3C42" strokeWidth={0.4} />
          <path d={Array.from({ length: 9 }, (_, k) => `M${x + 1 + k * 1.5} ${CURB + 1.8}v1.6`).join('')} stroke="#4A4C52" strokeWidth={0.5} />
        </g>
      ))}
      <path d={`M-10 ${CURB + 3}H8M14 ${CURB + 3}H90M98 ${CURB + 3}H190M206 ${CURB + 3}H360M372 ${CURB + 3}H490`} stroke="#C8C4B8" strokeWidth={0.7} strokeOpacity={0.4} />
    </g>
  )
}

/*
 * Reflexos das luzes no asfalto molhado: cada fonte desce em tiras quebradas pela textura do chão, largas em cima e se
 * estreitando para perto. A lanterna e o balcão aquecem, a máquina de bebidas esfria, o akachōchin avermelha; com o fogo,
 * o casario em chamas se repete tremendo na rua.
 */
const streak = (x: number, wd: number, seed: number, len = 9) =>
  Array.from({ length: len }, (_, k) => {
    const half = (wd / 2) * (1 - k * 0.07) * (0.6 + noise(seed + k) * 0.7)
    const dx = (noise(seed + k + 40) - 0.5) * wd * 0.3
    return `M${num(x + dx - half)} ${num(CURB + 1.4 + k * 2.6)}h${num(half * 2)}v2.3h${num(-half * 2)}Z`
  }).join('')
const NIGHT_LIGHTS: [number, number, string][] = [[40, 50, 'warm'], [72, 8, 'warm'], [108, 34, 'warm'], [171, 10, 'cold'], [232.4, 4, 'red'], [462.6, 5, 'warm'], [477.4, 5, 'warm']]
function Reflections({ lure, fires, broken }: { lure: boolean; fires: number[]; broken: boolean }) {
  return (
    <g>
      <g className="colony-night">
        {NIGHT_LIGHTS.filter(([x]) => !(broken && x === 462.6)).map(([x, wd, tone], i) => (
          <path key={x} d={streak(x, wd, i * 20)} fill={`url(#colony-streak-${tone})`} opacity={lure || tone !== 'warm' ? 1 : 0.7} />
        ))}
        {HOUSES.map(({ x, wd }, i) => <path key={x} d={streak(x + wd * 0.35, wd * 0.3, i * 30 + 200, 5)} fill="url(#colony-streak-warm)" opacity={lure ? 0.45 : 0.25} />)}
      </g>
      {fires.map((x, i) => (
        <g key={x} className="colony-glow" style={delay(i)}>
          <path d={streak(x, 22, i * 50 + 400, 10)} fill="url(#colony-streak-fire)" />
        </g>
      ))}
      {/* De dia, o chão molhado só devolve o céu claro do cilindro. */}
      <g className="colony-day">
        <rect x={-10} y={CURB} width={500} height={BOTTOM - CURB} fill="url(#colony-wet-day)" />
      </g>
    </g>
  )
}

/*
 * A poça grande diante da loja guarda o pé da fachada de cabeça para baixo: a luz da porta com as pernas do balcão, o
 * pilar do canto e os barris, recortados pela borda da água e tremidos por uma brisa; a outra, à direita, guarda os dois
 * sinos do poste. Com o fogo, a primeira avermelha.
 */
function Puddles({ lure, fire, broken, day }: { lure: boolean; fire: boolean; broken: boolean; day: boolean }) {
  return (
    <g>
      <g clipPath="url(#colony-puddle)">
        <ellipse cx={120} cy={226} rx={34} ry={3} fill="#2A3040" />
        <path d="M86 223H132V229H86Z" fill={fire ? '#FF7A1E' : '#FFB860'} fillOpacity={lure ? 0.4 : 0.22} />
        <path d="M94 223H104V226.4H94ZM114 223H124V226.4H114Z" fill="#4A3220" fillOpacity={0.7} />
        <path d="M133.2 223V229H136.6V223Z" fill="#100A06" />
        <path d="M137 223Q141 226 145 223ZM150 223Q154 226 158 223Z" fill="#2A2014" />
        <path d="M86 223.4H132" stroke="#FFE0A0" strokeWidth={0.4} strokeOpacity={0.6} />
        {/* Na noite calma a poça guarda as estrelas do outro lado do cilindro; de manhã, o céu claro da colônia. */}
        {lure && <path d="M136 227.4h0.4M141.2 228.2h0.3M146 226.8h0.4M150.4 228.4h0.3M139 225.6h0.3M95 228.4h0.3M108 228.6h0.4" stroke="#E8EEFF" strokeWidth={0.4} strokeLinecap="round" />}
        {day && <ellipse cx={120} cy={227} rx={34} ry={2.2} fill="#BFD8EE" fillOpacity={0.55} />}
        {day && <path d="M98 227.6Q120 226.8 142 227.8" fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeOpacity={0.8} />}
      </g>
      <path className="colony-ripple" d="M90 225.4Q120 224.4 150 225.6M96 227.4Q120 226.6 144 227.6" fill="none" stroke="#8A98B8" strokeWidth={0.25} strokeOpacity={0.6} />
      <ellipse cx={120} cy={226} rx={34} ry={3} fill="none" stroke="#0C0D10" strokeWidth={0.5} />
      <path d="M90 223.6Q120 222.6 150 223.8" fill="none" stroke="#6A7488" strokeWidth={0.3} strokeOpacity={0.6} />
      <g>
        <ellipse cx={456} cy={226.4} rx={18} ry={2} fill="#2A3040" />
        {!broken && <ellipse cx={462.6} cy={226.2} rx={1.2} ry={1.6} fill="#FFF2C8" fillOpacity={0.7} />}
        <ellipse cx={477.4} cy={226.2} rx={1.2} ry={1.6} fill="#FFF2C8" fillOpacity={0.7} />
        <path d="M444 225.6Q456 225 468 225.8" fill="none" stroke="#6A7488" strokeWidth={0.3} strokeOpacity={0.6} />
      </g>
    </g>
  )
}

/*
 * Poças de luz na calçada e a luz que sai pela porta da loja: o trapézio quente do balcão deitado no chão e na rua, as
 * manchas sob a treliça e sob cada porta acesa do casario, e o vermelho do akachōchin no chão do yatai. Com o fogo, um
 * clarão alaranjado sobe da rua inteira, mais forte quanto mais casas queimam.
 */
function Pools({ lure, fire, w }: { lure: boolean; fire: boolean; w: number }) {
  return (
    <g>
      <g className="colony-night">
        <path d="M84 202H132L150 244H60Z" fill="url(#colony-spill)" opacity={fire ? 0.4 : lure ? 0.85 : 0.6} />
        <ellipse cx={40} cy={214} rx={40} ry={4} fill="url(#colony-warm)" fillOpacity={lure ? 0.4 : 0.25} />
        <ellipse cx={232} cy={212.6} rx={10} ry={1.6} fill="url(#colony-red)" fillOpacity={0.6} />
        {HOUSES.map(({ x, wd }) => <ellipse key={x} cx={num(x + wd * 0.73)} cy={196.6} rx={num(wd * 0.22)} ry={1.6} fill="url(#colony-warm)" fillOpacity={lure ? 0.35 : 0.2} />)}
      </g>
      {!lure && w >= 0.25 && <rect className="colony-glow" x={-10} y={150} width={500} height={94} fill="url(#colony-firewash)" opacity={Math.min(0.9, w * 1.1)} />}
    </g>
  )
}

/*
 * O que ficou na rua quando o alarme tocou: o guarda-chuva de papel aberto de lado, um tamanco (geta) perdido e o
 * folheto de evacuação levado pelo vento contra o meio-fio.
 */
function Dropped() {
  return (
    <g>
      <g transform="translate(84 239) rotate(-14)">
        <path d="M-8 0Q-8 -6 0 -7Q8 -6 8 0Q4 -1.4 0 0Q-4 -1.4 -8 0Z" fill="#B8281E" stroke="#3A0A06" strokeWidth={0.4} />
        <path d="M0 -7L-4.4 -0.8M0 -7L0 0M0 -7L4.4 -0.8M0 -7L-7 -1M0 -7L7 -1" stroke="#6A1A10" strokeWidth={0.25} />
        <path d="M-3 -4.6Q0 -5.4 3 -4.6" fill="none" stroke="#F4ECE0" strokeWidth={0.6} />
        <path d="M0 0L2.6 6" stroke="#8A6A3A" strokeWidth={0.6} />
      </g>
      <g transform="translate(150 240.6) rotate(10)">
        <path d="M-2.6 -0.6H2.6V0.4H-2.6Z" fill="#8A6A3A" />
        <path d="M-1.8 0.4V1.4M1.8 0.4V1.4" stroke="#4A3220" strokeWidth={0.6} />
        <path d="M0 -0.6L-1.4 -1.6M0 -0.6L1.4 -1.6" stroke="#A8281E" strokeWidth={0.4} />
      </g>
      <g transform="translate(452 240.4) rotate(-6)">
        <path d="M-3 -2H3L3.4 2H-2.6Z" fill="#E8E4D8" />
        <path d="M-2 -1H2M-2 0H2.4M-1.8 1H1.6" stroke="#6A6458" strokeWidth={0.25} />
        <path d="M-2.4 -1.6H-0.6V-0.6H-2.4Z" fill="#1E8A4A" />
      </g>
    </g>
  )
}

/** A calçada do casario e tudo o que fica nela: o yatai, o hidrante, a máquina de bebidas e os postes. */
export function Sidewalk({ c: { s, lure, alarm, burning, snapped } }: { c: Scene }) {
  return (
    <g>
      <Paving />
      <Dosojin />
      <Yatai owner={lure} />
      {lure && <OdenGuest />}
      {/* Sem o dono, o yatai ficou como estava: o banquinho tombado, a tigela caída com o caldo esparramado e os hashi. */}
      {!lure && s >= 1 && (
        <g>
          <path d="M218 213.4Q224 212 230 213.6Q224 214.6 218 213.4Z" fill="#8A6A3A" fillOpacity={0.45} />
          <g transform="translate(208 212.6) rotate(-84)">
            <path d="M-0.4 -3.4H5V-2.4H-0.4Z" fill="#8A6A3A" stroke="#2A1A0A" strokeWidth={0.2} />
            <path d="M0.4 -2.4V1.6M4.2 -2.4V1.6" stroke="#6A4A2A" strokeWidth={0.5} />
          </g>
          <path d="M223.6 213.2Q224.4 211.4 226.6 211.6L227.2 213.4Z" fill="#E8E0D0" stroke="#4A4236" strokeWidth={0.2} />
          <path d="M224.2 212.6h2.6" stroke="#3A4A8A" strokeWidth={0.3} />
          <path d="M229 213.2l4.4 -0.6M229.2 213.6l4.2 -0.2" stroke="#C8A868" strokeWidth={0.25} />
          <ellipse cx={221} cy={213.6} rx={0.6} ry={0.35} fill="#E8D8A0" />
        </g>
      )}
      <Hydrant open={!lure && s >= 2 && s < 4} />
      {!alarm && <Shiba />}
      <Vending flicker={snapped} />
      <PostBox />
      <Bicycle />
      <Pots knocked={!lure && s >= 2} />
      <CurveMirror cracked={!lure && s >= 2} night={s < 4} />
      <Andon x={288} text="酒処" lit={lure || (alarm && s < 2)} down={!lure && s >= 2} />
      <Andon x={424} text="甘味" lit={lure} down={false} />
      <StreetLamp broken={burning(0.7)} moths={lure} />
      {/* Cacos de vidro das janelas estouradas, espalhados na calçada. */}
      {burning(0.6) && (
        <path d="M244 204l1.6 -0.8l0.4 1.2ZM252 209.4l1.2 -1.2l0.8 1ZM330 206l1.8 0.2l-0.8 1ZM338 211l1 -1.4l0.8 1.2ZM378 203.6l1.4 -0.6l0.2 1.2ZM386 208.6l1.6 0.4l-1 0.8ZM458 205l1.2 -1l0.6 1.2Z" fill="#E8F0F8" fillOpacity={0.6} />
      )}
      {lure && <Watchman />}
    </g>
  )
}

/** A rua: o asfalto molhado com os reflexos e as poças, o mekago na vara, as marcas no chão e o estrago do mecha. */
export function Road({ c: { s, lure, sealed, w, burning } }: { c: Scene }) {
  const fires = HOUSES.filter(({ burn }) => burning(burn)).map(({ x, wd }) => x + wd / 2)
  return (
    <g>
      {/* Rua de pedra, com a poça que espelha o fogo. */}
      <path d="M-10 214H490V244H-10Z" fill="url(#colony-street)" />
      <path d="M-10 214H490" stroke="#3A3C42" strokeWidth={0.8} />
      <Asphalt />
      <path d={Array.from({ length: 20 }, (_, k) => `M${-4 + k * 26 + (k % 2) * 8} 214l${-4 + k * 0.4} 26`).join('') + 'M-10 226H490'} stroke="#1A1B1E" strokeWidth={0.7} />
      <Curb />
      <Reflections lure={lure} fires={burning(0.75) ? [...fires, 40, 96] : fires} broken={burning(0.7)} />
      <Puddles lure={lure} fire={!lure && w >= 0.25} broken={burning(0.7)} day={s === 4} />
      {!lure && w >= 0.25 && <ellipse className="colony-glow" cx={120} cy={226} rx={30} ry={2.4} fill="#FF8A2A" opacity={0.35} />}
      <Pools lure={lure} fire={burning(0.75)} w={w} />
      {!lure && <Dropped />}

      <g className="colony-mekago" style={{ transformOrigin: `${POLE_BASE[0]}px ${POLE_BASE[1]}px` }}>
        <path d={`M${POLE_BASE[0]} ${POLE_BASE[1]}L${POLE_BASE[0] - 4} ${POLE_BASE[1] - POLE_LEN}`} stroke="#7A8A4A" strokeWidth={2.4} strokeLinecap="round" />
        <path d={[0.2, 0.42, 0.64, 0.86].map((u) => `M${num(POLE_BASE[0] - 4 * u - 1.6)} ${num(POLE_BASE[1] - POLE_LEN * u)}h3.2`).join('')} stroke="#4A5A2A" strokeWidth={0.8} />
        <g transform={`translate(${POLE_BASE[0] - 4} ${POLE_BASE[1] - POLE_LEN - 10})`}>
          <path d="M-15 -8Q0 -12 15 -8L12 8Q0 12 -12 8Z" fill="#6A5A34" opacity={0.35} />
          <path d={WEAVE} stroke="#C8A868" strokeWidth={1.1} />
          <path d="M-15 -8Q0 -12 15 -8M-12 8Q0 12 12 8" fill="none" stroke="#A88A4A" strokeWidth={1.8} />
          <path d="M-15 -8L-12 8M15 -8L12 8" stroke="#A88A4A" strokeWidth={1.2} />
        </g>
      </g>
      {sealed && <ellipse cx={POLE_BASE[0] - 4} cy={POLE_BASE[1] - POLE_LEN - 10} rx={20} ry={14} fill="url(#colony-warm)" opacity={0.18} />}

      {/* 止まれ (tomare, "pare") pintado no asfalto antes do cruzamento, achatado pela perspectiva, e a linha de parada. */}
      <text x={40} y={237} fontSize={9} fill="#E8E4D8" fillOpacity={0.55} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700} transform="translate(40 237) scale(1 0.4) translate(-40 -237)">止まれ</text>
      <path d="M8 230H76" stroke="#E8E4D8" strokeOpacity={0.5} strokeWidth={1.2} />
      {/* Água da mangueira escorrendo pela rua até a sarjeta. */}
      {!lure && s >= 2 && <path d={blob([392, 238], 20, 2.6, 77, 0.4)} fill={s === 4 ? '#9ABCD8' : '#3A4A60'} fillOpacity={0.55} />}
      {s === 4 && <path d="M378 237.6Q392 236.6 406 237.8" fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeOpacity={0.7} />}
      {/* O asfalto rachado em estrela nos pontos onde os pés do mecha caíram com o peso de dezenas de toneladas. */}
      {!lure && s >= 2 && <path d="M282 226l-9 4l-6 -1M282 226l-4 9l2 5M282 226l8 6l9 1M282 226l3 -4M346 228l-10 3l-4 5M346 228l6 8M346 228l10 -1l6 3M346 228l-2 -3" fill="none" stroke="#08090B" strokeWidth={0.7} strokeLinejoin="round" />}
      {/* Telhas que despencaram dos telhados em chamas e focos de fogo na rua. */}
      {burning(0.5) && <path d="M232 205l3 -1.6l1 2l-3 1ZM262 210.4l2.4 0.4l-0.6 1.8l-2.4 -0.6ZM318 204l2.6 -1l0.6 1.6l-2.6 0.8ZM356 211l2 -1.6l1.2 1.4l-2 1.2ZM448 203.6l2.8 0.2l-0.4 1.8l-2.6 -0.4Z" fill="#24272E" stroke="#0A0B0E" strokeWidth={0.3} />}
      {burning(0.7) && [[214, 236], [348, 240]].map(([x, y], i) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={8} ry={1.6} fill="url(#colony-warm)" className="colony-glow" />
          <Flame x={x} y={y} k={0.6} i={i + 0.2} />
        </g>
      ))}
      {/* Tampas de bueiro da colônia na rua, com o desenho do cilindro e das três janelas. */}
      {[[54, 234], [436, 238]].map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={9} ry={2.2} fill="#24262A" stroke="#0E0F12" strokeWidth={0.5} />
          <ellipse cx={x} cy={y} rx={6} ry={1.4} fill="none" stroke="#3A3C42" strokeWidth={0.4} />
          <path d={`M${x - 6} ${y}H${x + 6}M${x - 3} ${y - 1.2}L${x + 3} ${y + 1.2}M${x + 3} ${y - 1.2}L${x - 3} ${y + 1.2}`} stroke="#3A3C42" strokeWidth={0.3} />
          <path d={`M${x - 8.6} ${y - 0.6}Q${x} ${y - 2.6} ${x + 8.6} ${y - 0.6}`} fill="none" stroke="#5A5E68" strokeWidth={0.3} />
          {[0, 1, 2].map((i) => <circle key={i} className="colony-steam" cx={x + (i - 1) * 3} cy={y - 1} r={2.4} fill="url(#colony-steam)" style={delay(i * 1.7 + x / 100)} />)}
        </g>
      ))}
      {/* A máquina de bebidas espelhada na poça da calçada. */}
      <ellipse cx={176} cy={222} rx={12} ry={1.6} fill="#3A4050" fillOpacity={0.6} />
      <path d="M170 221.4H178V222.6H170Z" fill="#DCEEFF" fillOpacity={0.35} />

      {/* A mangueira estendida do hidrante até o carro de bombeiros, cruzando a rua. */}
      {!lure && s >= 2 && <path d="M238.6 208.4Q262 214 300 222Q360 234 404 230L422 228" fill="none" stroke="#C8B87A" strokeWidth={1.1} />}
      {/* A junta da mangueira não aguenta a pressão: um leque de gotas espirra da emenda e molha o chão em volta. */}
      {!lure && s >= 2 && s < 4 && (
        <g>
          <path d="M318.6 224.6h2.4v1.8h-2.4Z" fill="#8A8C90" stroke="#2A2C30" strokeWidth={0.25} transform="rotate(18 319.8 225.5)" />
          <path d="M320 224Q318 219 314 217.6M320 224Q320.6 218.6 323 216M320 224Q323 220.4 327.4 219.6" fill="none" stroke="#C8DCF0" strokeWidth={0.25} strokeDasharray="0.6 0.8" strokeOpacity={0.8} />
          <path d={blob([320, 227.6], 7, 1.2, 91, 0.4)} fill="#4A5A70" fillOpacity={0.45} />
          {[0, 1].map((i) => <circle key={i} className="colony-puff" cx={320} cy={219} r={1.4} fill="url(#colony-steam)" style={delay(i * 1.2)} />)}
        </g>
      )}
      {/* De manhã, a cinza que choveu a noite toda forra o asfalto num véu cinza-claro. */}
      {s === 4 && !lure && <path d={blob([300, 230], 150, 10, 133, 0.35)} fill="#B8B4AE" fillOpacity={0.12} />}
    </g>
  )
}
