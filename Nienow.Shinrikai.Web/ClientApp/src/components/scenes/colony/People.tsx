import type { CSSProperties } from 'react'
import { delay } from './layout'

// Quem foge: um de lanterna, uma de quimono com a trouxa, um menino, uma mãe com o bebê nas costas (onbu) e um velho de
// bengala, mais devagar. Em ordem de y, com a escala crescendo para a frente, para o mais perto passar por cima.
const RUNNERS: { y: number; k: number; dur: number; coat: string; lantern?: boolean; bundle?: boolean; baby?: boolean; cane?: boolean }[] = [
  { y: 234, k: 1.25, dur: 6.4, coat: '#2A3A4A' },
  { y: 235, k: 1.3, dur: 15, coat: '#3A3430', cane: true },
  { y: 236.5, k: 1.35, dur: 7, coat: '#3A2A4A', lantern: true },
  { y: 238, k: 1.42, dur: 8.6, coat: '#6A2A2A', bundle: true },
  { y: 239.5, k: 1.5, dur: 9.4, coat: '#4A5A3A', baby: true },
]

/*
 * Carro de bombeiros da colônia, que chega quando o fogo pega: escada no teto, giroflex no alto da cabine, 消防 (shōbō,
 * "bombeiros") no baú e um bombeiro com a mangueira apontada para a casa que queima atrás do mecha.
 */
export function FireEngine({ spray, ladder, rest }: { spray: boolean; ladder: boolean; rest: boolean }) {
  return (
    <g className="colony-truck">
      <path d="M404 222L366 214V232Z" fill="url(#colony-warm)" fillOpacity={0.35} />
      <path d="M424 214H478V231H424Z" fill="#B8221A" stroke="#2A0806" strokeWidth={0.6} />
      <path d="M404 231V220Q404 214.6 409.4 212.6L413.6 206H424V231Z" fill="#C8281E" stroke="#2A0806" strokeWidth={0.6} />
      <path d="M410.8 213L414.6 207.2H422.4V213.6Z" fill="#8AB8D8" fillOpacity={0.75} stroke="#2A0806" strokeWidth={0.4} />
      <path d="M415.6 215H422.4V221H415.6Z" fill="#8AB8D8" fillOpacity={0.5} stroke="#2A0806" strokeWidth={0.3} />
      <path d="M422.4 222H421" stroke="#E8E2D4" strokeWidth={0.6} />
      <path d="M404 224.6H478" stroke="#F4ECE0" strokeWidth={1.1} />
      <path d="M432 215.4V223.4M444 215.4V223.4M456 215.4V223.4M468 215.4V223.4" stroke="#7A1610" strokeWidth={0.5} />
      <path d="M433.4 219H435M445.4 219H447M457.4 219H459" stroke="#E8E2D4" strokeWidth={0.6} />
      <text x={452} y={230} fontSize={4.4} fill="#F4ECE0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>消防</text>
      {/* A escada aérea: deitada no teto e, com o fogo alto, erguida contra a casa com um bombeiro no topo. */}
      <g className="colony-ladder" style={{ transformOrigin: '474px 211px', rotate: ladder ? '38deg' : '0deg' }}>
        <path d="M426 212.6H476M426 209.8H476" stroke="#C8CCD4" strokeWidth={0.7} />
        <path d={Array.from({ length: 17 }, (_, k) => `M${427 + k * 3} 209.8V212.6`).join('')} stroke="#C8CCD4" strokeWidth={0.5} />
        {ladder && (
          <g transform="translate(428 209.8) rotate(-38)">
            <path d="M-1 0L-1.2 -4M1 0L1.2 -4" stroke="#14100C" strokeWidth={0.9} />
            <path d="M-1.6 -4H1.6L1.2 -8.4H-1.2Z" fill="#2A3048" />
            <path d="M-1.5 -6H1.5" stroke="#E8E070" strokeWidth={0.4} />
            <circle cx={0} cy={-9.6} r={1.2} fill="#C8A080" />
            <path d="M-1.4 -10Q0 -11.8 1.4 -10Z" fill="#C8CCD4" />
          </g>
        )}
      </g>
      <path d="M428 214V212.6M474 214V212.6" stroke="#5A5E66" strokeWidth={1} />
      <circle cx={472} cy={227.6} r={2} fill="#6A6E76" stroke="#2A2C30" strokeWidth={0.4} />
      <circle cx={472} cy={227.6} r={0.8} fill="#2A2C30" />
      <path d="M402.6 226H406V231.4H402.6Z" fill="#8A9098" />
      <circle cx={404.8} cy={221.6} r={1} fill="#FFF4C8" />
      <path d="M407 229H412V231H407Z" fill="#F4ECE0" />
      <path d="M416 205H421V206.2H416Z" fill="#2A2C30" />
      <circle cx={418.5} cy={204.2} r={1.3} fill="#FF3A2A" />
      <circle className="colony-beacon" cx={418.5} cy={204.2} r={6} fill="url(#colony-red)" />
      {[414, 466].map((x) => (
        <g key={x}>
          <path d={`M${x - 5.4} 231Q${x - 5.4} 225.4 ${x} 225.4Q${x + 5.4} 225.4 ${x + 5.4} 231`} fill="#7A1610" />
          <circle cx={x} cy={231} r={4} fill="#121316" />
          <circle cx={x} cy={231} r={1.8} fill="#8A9098" />
          <circle cx={x} cy={231} r={0.6} fill="#2A2C30" />
        </g>
      ))}
      {/*
        De manhã o fogo da rua já está sob controle: o bombeiro tirou o capacete, sentou no estribo com a toalha no pescoço e
        a garrafa d'água, e a mangueira ficou enrolada no chão.
      */}
      {rest && (
        <g>
          <path d="M398 233.6m-4 0a4 1.4 0 1 0 8 0a4 1.4 0 1 0 -8 0m1.4 0a2.6 0.9 0 1 0 5.2 0a2.6 0.9 0 1 0 -5.2 0" fill="none" stroke="#C8B87A" strokeWidth={0.9} />
          <path d="M402 233.6Q414 234 420 230" fill="none" stroke="#C8B87A" strokeWidth={1.2} />
          <g transform="translate(409 231)">
            <path d="M-2 -1L-3.4 2.6M1 -1L-0.4 2.6" stroke="#1A1E2A" strokeWidth={1.4} strokeLinecap="round" />
            <path d="M-4.4 2.4H-2.6V3.4H-4.4ZM-1.4 2.4H0.4V3.4H-1.4Z" fill="#0A0B0E" />
            <path d="M-2.8 -1.4H2V-8.6H-2.4Z" fill="#2A3048" stroke="#0A0B0E" strokeWidth={0.3} />
            <path d="M-2.6 -3.4H2M-2.5 -6H2" stroke="#E8E070" strokeWidth={0.5} />
            <path d="M-2.2 -8.6Q-0.2 -7 1.8 -8.6V-6.8Q-0.2 -5.6 -2.2 -6.8Z" fill="#F4F4F0" />
            <circle cx={-0.2} cy={-10.2} r={1.4} fill="#C8A080" />
            <path d="M-1.6 -10.8Q-0.2 -12.2 1.2 -10.8Q-0.2 -11.2 -1.6 -10.8Z" fill="#1A1410" />
            <path d="M-2 -7.6L-4.2 -6L-3.4 -9" fill="none" stroke="#2A3048" strokeWidth={1} strokeLinecap="round" />
            <path d="M-3.8 -9.2H-2.8V-12H-3.8Z" fill="#8AC8E8" fillOpacity={0.8} />
          </g>
          <path d="M414.4 233.4Q414.4 231.2 416.6 231.2Q418.8 231.2 418.8 233.4Z" fill="#C8CCD4" stroke="#4A4E56" strokeWidth={0.3} />
        </g>
      )}
      {/* O bombeiro: capacete com a aba de nuca, casaco de faixas refletivas, botas, e a mangueira que vem do carro. */}
      {!rest && (
        <g>
          <path d="M393 221Q396 232 404 233Q414 234 420 230" fill="none" stroke="#C8B87A" strokeWidth={1.2} />
          <g transform="translate(397 234)">
            <path d="M-1.6 -6L-2.4 0H-0.6L0 -5L0.6 0H2.4L1.6 -6Z" fill="#1A1E2A" />
            <path d="M-2.8 -0.6H-0.4V0.4H-2.8ZM0.4 -0.6H2.8V0.4H0.4Z" fill="#0A0B0E" />
            <path d="M-2.6 -6.2L-2.4 -13H2.4L2.6 -6.2Z" fill="#2A3048" stroke="#0A0B0E" strokeWidth={0.3} />
            <path d="M-2.5 -8.4H2.5M-2.5 -11H2.5" stroke="#E8E070" strokeWidth={0.5} />
            <circle cx={-0.2} cy={-14.4} r={1.4} fill="#C8A080" />
            <path d="M-2 -15Q-2 -17.4 0 -17.4Q2 -17.4 2 -15H2.6V-14.4H-2.6Z" fill="#C8CCD4" stroke="#4A4E56" strokeWidth={0.3} />
            <path d="M1.4 -14.6V-12.4L2.4 -12.8V-14.6Z" fill="#6A6E76" />
            <path d="M-2 -12L-4 -10L-5.6 -12.4M-1.4 -12L-3.6 -13.2L-5.4 -13.6" fill="none" stroke="#2A3048" strokeWidth={1.1} strokeLinecap="round" />
          </g>
          <path d="M390.6 219.8L393.4 221.4L392.6 222.6L389.8 221Z" fill="#8A9098" />
        </g>
      )}
      {spray && !rest && (
        <g>
          <path d="M391 220Q378 176 384 160" fill="none" stroke="#BFE4FF" strokeWidth={1.4} strokeOpacity={0.55} />
          <path d="M391 220Q376 178 382 158M391 220Q380 176 386 162" fill="none" stroke="#E8F4FF" strokeWidth={0.5} strokeOpacity={0.5} />
          {[0, 1, 2].map((i) => <circle key={i} className="colony-water" cx={391} cy={220} r={0.7} fill="#E8F4FF" style={delay(i)} />)}
          {[0, 1, 2].map((i) => <circle key={i} className="colony-splash" cx={384 + i * 2 - 2} cy={160 + i} r={3} fill="url(#colony-steam)" style={delay(i)} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Drone da guarnição, que paira sobre a rua durante o alarme: quatro rotores (dois à vista, borrados de tanto girar), as
 * luzes de posição piscando e o holofote varrendo a calçada.
 */
export function Drone({ hit }: { hit: boolean }) {
  return (
    <g transform="translate(212 44)">
      <g className={hit ? 'colony-drone hit' : 'colony-drone'}>
        <path d="M0 2L-26 170H26Z" fill="url(#colony-cone)" />
        <ellipse cx={0} cy={170} rx={26} ry={3} fill="#F0F6FF" fillOpacity={0.12} />
        <path d="M-6 -1.4H6" stroke="#2A2C30" strokeWidth={0.8} />
        <path d="M-6 -1.4V-2.6M6 -1.4V-2.6" stroke="#2A2C30" strokeWidth={0.6} />
        <ellipse className="colony-rotor" cx={-6} cy={-2.8} rx={3} ry={0.5} fill="#8A9098" fillOpacity={0.6} />
        <ellipse className="colony-rotor" cx={6} cy={-2.8} rx={3} ry={0.5} fill="#8A9098" fillOpacity={0.6} />
        <path d="M-4.4 0Q0 -2.6 4.4 0Q0 1.8 -4.4 0Z" fill="#1E2026" stroke="#0A0B0E" strokeWidth={0.4} />
        <path d="M-1.4 1L-1 2.6H1L1.4 1Z" fill="#2A2C30" />
        <circle cx={0} cy={2.2} r={0.6} fill="#BFE4FF" />
        <circle className="colony-blink" cx={-4.6} cy={0} r={0.5} fill="#FF3A2A" style={delay(0)} />
        <circle className="colony-blink" cx={4.6} cy={0} r={0.5} fill="#3AFF6A" style={delay(1)} />
        {/* Atingido por estilhaço, perde um rotor, pende para o lado e solta fumaça. */}
        {hit && (
          <g>
            <path d="M6 -1.4L8.6 0.4M8 -2.6L9.6 -0.6" stroke="#FFC870" strokeWidth={0.4} className="colony-spark" />
            {[0, 1, 2].map((i) => <circle key={i} className="colony-puff" cx={5} cy={-2} r={1.6} fill="url(#colony-smoke)" style={delay(i)} />)}
          </g>
        )}
      </g>
    </g>
  )
}

/*
 * Na noite calma passa o vigia do fogo (hi no yōjin), batendo as duas tábuas (hyōshigi) e com a lanterna marcada 火
 * ("fogo"), a ronda que lembra às casas de apagar os braseiros no inverno.
 */
export function Watchman() {
  return (
    <g transform="translate(0 212.4)">
      <g className="colony-watch">
        <g transform="scale(1.2)">
          <g className="colony-legs"><path d="M-1 -6L-3 0M1 -6L2.6 0" stroke="#14100C" strokeWidth={1.4} strokeLinecap="round" /></g>
          <path d="M-3.2 -5.6L3.2 -5.6L2.4 -14L-2.4 -14Z" fill="#1E2A44" stroke="#0A0806" strokeWidth={0.4} />
          <path d="M-0.6 -14L0.4 -5.6" stroke="#E8E2D4" strokeWidth={0.5} />
          <path d="M-3 -8H3" stroke="#0A0806" strokeWidth={0.8} />
          <circle cx={-0.4} cy={-15.8} r={1.8} fill="#C8A080" />
          <path d="M-2.2 -16.4Q-0.4 -18.4 1.4 -16.4Z" fill="#1A1410" />
          <path d="M-2 -12L-5 -9.6" stroke="#1E2A44" strokeWidth={1.3} strokeLinecap="round" />
          <path d="M-5 -9.6V-8" stroke="#1A1410" strokeWidth={0.4} />
          <ellipse cx={-5} cy={-6} rx={1.6} ry={2.2} fill="#FFC870" stroke="#8A3A12" strokeWidth={0.3} />
          <text x={-5} y={-5.2} fontSize={2} fill="#8A1A0A" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>火</text>
          <circle cx={-5} cy={-6} r={8} fill="url(#colony-warm)" fillOpacity={0.4} />
          <path d="M1.8 -12L3.6 -10.4" stroke="#1E2A44" strokeWidth={1.3} strokeLinecap="round" />
          <path d="M3 -12.6L4.6 -9.4M4 -12.8L5.6 -9.6" stroke="#C8A868" strokeWidth={0.8} />
        </g>
      </g>
    </g>
  )
}

/*
 * Caminhonete kei (kei-tora) largada no meio da rua quando o alarme tocou: a porta aberta, o pisca-alerta ligado e a carga
 * de verduras do mercado ainda na caçamba.
 */
export function KeiTruck() {
  return (
    <g>
      <path d="M170 234V222H186V234Z" fill="#E8ECF0" stroke="#2A2C30" strokeWidth={0.5} />
      <path d="M186 234V216.4Q186 214 188.4 214H196Q198.6 214 199 216.4L200.4 224V234Z" fill="#F4F6F8" stroke="#2A2C30" strokeWidth={0.5} />
      <path d="M189 216.4H196.4L198 223H189Z" fill="#6A8AA8" fillOpacity={0.8} stroke="#2A2C30" strokeWidth={0.3} />
      <path d="M186.4 223.6L181 220.6V231.6L186.4 233.4Z" fill="#E0E4E8" stroke="#2A2C30" strokeWidth={0.4} />
      <path d="M182 221.6L185.6 223.4V227L182 225.4Z" fill="#6A8AA8" fillOpacity={0.6} />
      <path d="M170 225.6H186M174 222V234M178 222V234M182 222V225.6" stroke="#8A9098" strokeWidth={0.4} />
      {[[172.6, 219.6, '#5A9A3A'], [176.4, 219, '#E8E0C8'], [180.2, 219.8, '#C85A2A'], [183.6, 219.4, '#5A9A3A']].map(([x, y, c]) => (
        <ellipse key={x} cx={x} cy={y} rx={2.2} ry={1.6} fill={c as string} stroke="#2A2C30" strokeWidth={0.2} />
      ))}
      {[176, 195].map((x) => (
        <g key={x}>
          <circle cx={x} cy={234.6} r={2.6} fill="#121316" />
          <circle cx={x} cy={234.6} r={1.1} fill="#8A9098" />
        </g>
      ))}
      <circle className="colony-blink" cx={199.8} cy={226.6} r={0.8} fill="#FFB030" style={delay(0)} />
      <circle className="colony-blink" cx={170.4} cy={226.6} r={0.8} fill="#FFB030" style={delay(0)} />
      <circle className="colony-blink" cx={199.8} cy={226.6} r={4} fill="url(#colony-warm)" style={delay(0)} />
      <circle cx={199.6} cy={229} r={0.7} fill="#FFF4C8" />
    </g>
  )
}

/*
 * O entregador de soba (demae) na noite calma, pedalando a bicicleta com a pilha de bandejas equilibrada numa mão: o
 * pedido de alguém que ficou acordado até tarde.
 */
function Demae() {
  return (
    <g className="colony-demae">
      <g transform="translate(0 236)">
        {[-5, 5].map((x) => (
          <g key={x}>
            <circle cx={x} cy={-3} r={3} fill="none" stroke="#1A1C20" strokeWidth={0.6} />
            <circle cx={x} cy={-3} r={0.5} fill="#1A1C20" />
          </g>
        ))}
        <path d="M-5 -3L-1 -8L3 -3H-5M-1 -8L4 -8.6L5 -3M-1 -8L-1.6 -9.4M3.4 -9.4L4 -8.6" fill="none" stroke="#2A2C30" strokeWidth={0.6} />
        <path d="M-2.6 -9.4H-0.4" stroke="#1A1410" strokeWidth={0.8} />
        <path d="M-1.6 -9.6L-0.6 -15.4H2L2.6 -10.6Z" fill="#E8E2D4" stroke="#4A4E56" strokeWidth={0.3} />
        <path d="M-1.4 -9.4L0.2 -6.4L-0.6 -3.6M0.6 -9.6L2.4 -7L2.2 -4" fill="none" stroke="#2A2A3A" strokeWidth={0.9} strokeLinecap="round" />
        <circle cx={0.8} cy={-16.8} r={1.4} fill="#C8A080" />
        <path d="M-0.6 -17.4H2.2" stroke="#F4F4F0" strokeWidth={0.8} />
        <path d="M1.4 -14.6L3.4 -12.4L3.8 -9.6" fill="none" stroke="#E8E2D4" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M-0.6 -14.6L-3 -16.6L-3.4 -18.6" fill="none" stroke="#E8E2D4" strokeWidth={0.8} strokeLinecap="round" />
        {[0, 1, 2, 3].map((k) => <path key={k} d={`M-6.6 ${-19.6 - k * 1.6}H-0.4V${-18.2 - k * 1.6}H-6.6Z`} fill={k % 2 ? '#2A1A14' : '#5A2A1E'} stroke="#1A0E0A" strokeWidth={0.2} />)}
        <path d="M-6 -26.4H-1" stroke="#2A1A14" strokeWidth={0.6} />
      </g>
    </g>
  )
}

// Pardais (suzume) ciscando os grãos de arroz que caíram da bandeja do takidashi.
export function Sparrow({ x, y, i }: { x: number; y: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-1.6 -0.4Q-2 -2.4 0 -2.6Q1.8 -2.6 2 -1.2L3.4 -1.8L2.4 -0.2Q1 0.4 -1.6 -0.4Z" fill="#7A5A3A" />
      <path d="M-0.4 -2.2Q1 -2 1.6 -0.8" fill="none" stroke="#3A2A1A" strokeWidth={0.3} />
      <path d="M-0.6 -0.2V0.8M0.4 -0.2V0.8" stroke="#3A2A1A" strokeWidth={0.2} />
      <g className="colony-peck" style={{ ...delay(i), transformOrigin: '-1px -1.6px' }}>
        <circle cx={-1.6} cy={-2} r={0.9} fill="#6A4A2A" />
        <path d="M-2.4 -2.4Q-1.6 -3 -0.8 -2.4" fill="none" stroke="#3A2A1A" strokeWidth={0.4} />
        <circle cx={-1.8} cy={-1.6} r={0.3} fill="#1A1410" />
        <path d="M-2.4 -2L-3.2 -1.8L-2.4 -1.6Z" fill="#2A2420" />
      </g>
    </g>
  )
}

/*
 * Shiba do vizinho: na noite calma dorme enrolado na calçada, preso pela guia ao cano da calha; com o alarme arrebenta a
 * guia e fica latindo no meio do cruzamento, rabo enrolado para cima.
 */
export function Shiba({ alarm }: { alarm?: boolean }) {
  if (!alarm) {
    return (
      <g transform="translate(438 212.4)">
        <path d="M-1 -12Q-2 -6 -0.4 -2.6" fill="none" stroke="#A82A1E" strokeWidth={0.3} />
        <path d="M-5 0Q-5.4 -3.6 -1.6 -3.8Q2.4 -4 4 -2Q5 -0.6 4.4 0Z" fill="#C87A3A" />
        <path d="M-4.4 0Q-3 -1.4 0 -1.2Q3 -1 4.4 0Z" fill="#F4E8D8" />
        <path d="M2.4 -2.6Q4.6 -3.6 5.6 -2Q5.8 -0.6 4.2 -0.4" fill="#C87A3A" />
        <path d="M3.4 -3.2L3.8 -4.6L4.6 -3.2Z" fill="#A85A2A" />
        <path d="M4.2 -1.8Q4.8 -1.6 5.2 -1.9" fill="none" stroke="#2A1A10" strokeWidth={0.2} />
        <path d="M-4.6 -1.4Q-3 -3 -1 -2.4" fill="none" stroke="#F4E8D8" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M-1.4 -3.4L-0.6 -2.6" stroke="#A82A1E" strokeWidth={0.5} />
      </g>
    )
  }
  return (
    <g transform="translate(16 228)">
      <path d="M2.6 -5.6Q0 -2 -7 0" fill="none" stroke="#A82A1E" strokeWidth={0.3} />
      <path d="M-3.4 0V-3.4M-2 0V-3.4M2 0V-3.4M3.2 0V-3.4" stroke="#C87A3A" strokeWidth={0.8} />
      <path d="M-4 -3Q-4.2 -5.8 -1 -6H2.4Q4 -6 4 -3.6Q2 -2.6 -4 -3Z" fill="#C87A3A" />
      <path d="M-2.6 -3.2Q0 -2.6 3.4 -3.4" fill="none" stroke="#F4E8D8" strokeWidth={0.6} />
      <path d="M-4 -5.4Q-6.4 -6.6 -5.4 -8.4Q-4 -8.8 -4 -7Q-4.8 -6.2 -3.6 -5.8" fill="#C87A3A" stroke="#F4E8D8" strokeWidth={0.3} />
      <path d="M2.2 -5.8Q2.4 -8.4 4.6 -8.6Q6.2 -8.4 6.8 -7.2L7.2 -6.6Q6.4 -5.8 5.2 -6.2Q4.2 -5 2.6 -5Z" fill="#C87A3A" />
      <path d="M5.4 -6.4Q6.2 -6 7 -6.4" fill="none" stroke="#F4E8D8" strokeWidth={0.4} />
      <path d="M3 -8.2L3.2 -9.8L4.2 -8.6ZM4.4 -8.6L5 -10L5.6 -8.4Z" fill="#A85A2A" />
      <circle cx={5.2} cy={-7.6} r={0.25} fill="#1A1008" />
      <path d="M6.6 -6.2L7.2 -5.4" stroke="#C83A3A" strokeWidth={0.4} />
      <path d="M2.2 -5.6L2.8 -4.8" stroke="#A82A1E" strokeWidth={0.5} />
      {[0, 1].map((i) => <path key={i} className="colony-wave" d="M8.6 -9Q9.6 -7.4 8.6 -5.8M10 -9.6Q11.4 -7.4 10 -5.2" fill="none" stroke="#E8ECF0" strokeWidth={0.3} style={delay(i)} />)}
    </g>
  )
}

/*
 * Freguês do yatai na noite calma, sentado no banquinho de costas para a rua: o assalariado de gravata frouxa com o copo
 * de saquê quente.
 */
export function OdenGuest() {
  return (
    <g transform="translate(224 212.4)">
      <path d="M-2.6 -5H2.6V-4.2H-2.6ZM-2 -4.2L-2.6 0M2 -4.2L2.6 0" stroke="#5A3E24" strokeWidth={0.6} fill="#5A3E24" />
      <path d="M-1.6 -5.4L-0.4 -2.2V0M1 -5.4L1.8 -2.6V0" fill="none" stroke="#2A2C36" strokeWidth={1} strokeLinecap="round" />
      <path d="M-2.6 -5L-2.2 -12.4H2.2L2.6 -5Z" fill="#3A3E4A" stroke="#0A0B0E" strokeWidth={0.3} />
      <path d="M-0.2 -12.4L0.4 -9.6L-0.2 -8.8" fill="none" stroke="#A82A2A" strokeWidth={0.4} />
      <circle cx={0} cy={-14} r={1.6} fill="#2A2420" />
      <path d="M-2 -11.4L-4.4 -12.6L-5.6 -13.8" fill="none" stroke="#3A3E4A" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M-6.4 -14.6H-5V-13.4H-6.4Z" fill="#E8E2D4" />
      <path d="M2 -11.4L1 -9" stroke="#3A3E4A" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M2.6 -3.6H6.4V-0.4Q4.5 0.6 2.6 -0.4Z" fill="#2A2A2A" />
    </g>
  )
}

/*
 * Guarda de trânsito no meio da rua durante o alarme, de capacete e colete refletivo, girando o bastão de luz vermelha
 * (yūdōtō) para mandar todo mundo para o abrigo.
 */
export function Officer() {
  return (
    <g transform="translate(112 228) scale(1.35)">
      <path d="M-1 -6L-1.6 0M1 -6L1.6 0" stroke="#14182A" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M-2.8 -5.6L2.8 -5.6L2.2 -14L-2.2 -14Z" fill="#1E2A4A" stroke="#0A0806" strokeWidth={0.4} />
      <path d="M-2.4 -13.4L-0.6 -6M2.4 -13.4L0.6 -6M-2.6 -9.4H2.6" stroke="#E8F04A" strokeWidth={0.6} />
      <circle cx={0} cy={-15.8} r={1.8} fill="#C8A080" />
      <path d="M-2.2 -16.2Q0 -19.4 2.2 -16.2H2.8V-15.6H-2.2Z" fill="#E8ECF0" stroke="#5A5E66" strokeWidth={0.3} />
      <path d="M-2.4 -13L-4.6 -9.4" stroke="#1E2A4A" strokeWidth={1.1} strokeLinecap="round" />
      <g className="colony-baton" style={{ transformOrigin: '2.4px -13px' }}>
        <path d="M2.4 -13L5.4 -16" stroke="#1E2A4A" strokeWidth={1.1} strokeLinecap="round" />
        <path d="M5.4 -16L8.6 -19.6" stroke="#FF3A2A" strokeWidth={1} strokeLinecap="round" />
        <circle cx={7} cy={-17.8} r={3.4} fill="url(#colony-red)" />
      </g>
    </g>
  )
}

/*
 * Na manhã seguinte, a associação do bairro (chōnaikai) monta o takidashi na rua: a mesa dobrável com o panelão de
 * tonjiru no fogareiro, as bolas de arroz na bandeja e a faixa 炊き出し. Um bombeiro de folga segura a tigela.
 */
export function Takidashi() {
  return (
    <g>
      <path d="M92 214V200M132 214V200" stroke="#5A5E66" strokeWidth={0.6} />
      <path d="M92 200.4H132V205H92Z" fill="#F4F0E8" stroke="#8A8478" strokeWidth={0.3} />
      <text x={112} y={204} fontSize={3.6} fill="#A8281E" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>炊き出し</text>
      <path d="M94 222H130V223.4H94Z" fill="#C8C4BC" stroke="#4A4C52" strokeWidth={0.4} />
      <path d="M96 223.4L94 230M128 223.4L130 230M96 223.4L130 230M128 223.4L94 230" stroke="#4A4C52" strokeWidth={0.4} />
      <path d="M100 222V219H108V222Z" fill="#3A3C42" />
      <path d="M98.6 219Q98.6 213.6 104 213.4Q109.4 213.6 109.4 219Z" fill="#8A9098" stroke="#2A2C30" strokeWidth={0.4} />
      <path d="M98 219H110" stroke="#2A2C30" strokeWidth={0.6} />
      <path d="M101.6 220.2Q104 219.4 106.4 220.2" stroke="#3A8AFF" strokeWidth={0.6} />
      {[0, 1, 2].map((i) => <circle key={i} className="colony-steam" cx={102 + i * 2} cy={212} r={2.2} fill="url(#colony-steam)" style={delay(i * 1.4)} />)}
      <path d="M113 222V221.2H127V222Z" fill="#8A6A3A" />
      {[115, 118.4, 121.8, 125.2].map((x) => (
        <g key={x}>
          <path d={`M${x - 1.4} 221.2L${x} 218.8L${x + 1.4} 221.2Z`} fill="#F4F0E8" stroke="#A8A498" strokeWidth={0.2} />
          <path d={`M${x - 0.8} 221.2V220.2H${x + 0.8}V221.2Z`} fill="#1A2A1A" />
        </g>
      ))}
      <g transform="translate(86 230) scale(-1.3 1.3)">
        <path d="M-1 -6L-1.6 0M1 -6L1.4 0" stroke="#14182A" strokeWidth={1.3} strokeLinecap="round" />
        <path d="M-2.8 -5.6L2.8 -5.6L2.2 -14L-2.2 -14Z" fill="#2A3048" stroke="#0A0806" strokeWidth={0.4} />
        <path d="M-2.6 -7.6H2.6" stroke="#E8E070" strokeWidth={0.5} />
        <circle cx={0} cy={-15.8} r={1.8} fill="#C8A080" />
        <path d="M-1.8 -16.4Q0 -18.4 1.8 -16.4Q0 -17 -1.8 -16.4Z" fill="#1A1410" />
        <path d="M-2.2 -16.6H2.2" stroke="#F4F4F0" strokeWidth={0.6} />
        <path d="M-2.2 -12.6L-4 -10.4L-6 -11" stroke="#2A3048" strokeWidth={1} strokeLinecap="round" fill="none" />
        <path d="M-7.8 -11.6H-4.8Q-5 -9.6 -6.3 -9.6Q-7.6 -9.6 -7.8 -11.6Z" fill="#6A2A1E" />
      </g>
    </g>
  )
}

/*
 * De dia, a rua volta: o dono da loja varre os cacos, uma mãe segura o filho pela mão e o menino aponta o mecha caído.
 */
export function Neighbours() {
  return (
    <g>
      <g transform="translate(58 214) scale(1.3)">
        <path d="M-1 -6L-1.6 0M1 -6L1.4 0" stroke="#14100C" strokeWidth={1.3} strokeLinecap="round" />
        <path d="M-2.8 -5.6L2.8 -5.6L2.2 -14L-2.2 -14Z" fill="#3A3A4A" stroke="#0A0806" strokeWidth={0.4} />
        <path d="M-2.6 -10H2.6V-9.2H-2.6Z" fill="#1A1A22" />
        <path d="M-2.4 -14.6L2.4 -14.6L2 -9L-2 -9Z" fill="#E8E2D4" fillOpacity={0.9} />
        <circle cx={-0.6} cy={-15.8} r={1.8} fill="#C8A080" />
        <path d="M-2.4 -16.4Q-0.6 -18 1.2 -16.4L1 -17.2Q-0.6 -18.4 -2.2 -17.2Z" fill="#8A8A8A" />
        <g className="colony-sweep" style={{ transformOrigin: "-2px -12px" }}>
          <path d="M-2 -12L-5 -6M-1.2 -11L-4.4 -5.4" stroke="#3A3A4A" strokeWidth={1} strokeLinecap="round" />
          <path d="M-3 -14L-8 0" stroke="#8A6A3A" strokeWidth={0.6} />
          <path d="M-8 0L-10 0.4L-9.6 -1.6L-7.4 -2.6Z" fill="#B8985A" />
        </g>
      </g>
      <g transform="translate(26 214) scale(1.3)">
        <path d="M-1 -5L-1.4 0M1 -5L1.2 0" stroke="#14100C" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M-3 -4.6L3 -4.6L2 -14L-2 -14Z" fill="#6A3A4A" stroke="#0A0806" strokeWidth={0.4} />
        <path d="M-2.2 -10.2H2.2V-8.8H-2.2Z" fill="#C8A84A" />
        <circle cx={0} cy={-15.8} r={1.8} fill="#C8A080" />
        <path d="M-1.8 -16.2Q0 -18.6 1.8 -16.2Q1.4 -14.6 1.8 -14Q2.6 -15.4 1.6 -17.6Q0 -18.8 -1.6 -17.6Q-2.6 -15.4 -1.8 -14Z" fill="#1A1410" />
        <path d="M2 -12L4.4 -8" stroke="#6A3A4A" strokeWidth={1.1} strokeLinecap="round" />
      </g>
      <g transform="translate(33 214)">
        <path d="M-0.8 -5L-1.2 0M0.8 -5L1 0" stroke="#14100C" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M-2 -4.6L2 -4.6L1.6 -11L-1.6 -11Z" fill="#2A5A8A" stroke="#0A0806" strokeWidth={0.4} />
        <circle cx={0} cy={-12.8} r={1.8} fill="#C8A080" />
        <path d="M-1.8 -13Q0 -15.4 1.8 -13Q1.8 -14.8 0 -15Q-1.8 -14.8 -1.8 -13Z" fill="#1A1410" />
        <path d="M-1.6 -9L-3.4 -7.4" stroke="#2A5A8A" strokeWidth={1} strokeLinecap="round" />
        <path d="M1.4 -9.6L5.6 -12.4" stroke="#2A5A8A" strokeWidth={1} strokeLinecap="round" />
        <circle cx={5.8} cy={-12.6} r={0.5} fill="#C8A080" />
      </g>
    </g>
  )
}

/**
 * Quem passa no meio-fio de cá, desenhado por cima do mecha: o entregador na noite calma e, no alarme, os colonos fugindo
 * para o abrigo para onde o guarda acena, na faixa mais perto da rua, onde nenhum pé, viatura ou destroço os cobre.
 */
export const Passersby = ({ s, lure }: { s: number; lure: boolean }) => (
  <g>
    {lure && <Demae />}
    {!lure && s <= 2 && RUNNERS.map(({ y, k, dur, coat, lantern, bundle, baby, cane }, i) => (
      <g key={i} className="colony-runner" style={{ ...delay(i), '--dur': `${dur}s` } as CSSProperties}>
        <g transform={`translate(0 ${y}) scale(${k})`}>
          <g className="colony-legs"><path d="M-1 -6L-4 0M1 -6L3 0" stroke="#14100C" strokeWidth={1.6} strokeLinecap="round" /></g>
          <path d="M-3 -6L3 -6L2 -14L-2 -14Z" fill={coat} stroke="#0A0806" strokeWidth={0.4} />
          <circle cx={-0.6} cy={-16} r={2} fill="#2A1E16" />
          <path d="M-1 -12L-5 -9" stroke={coat} strokeWidth={1.4} strokeLinecap="round" />
          {lantern && <ellipse cx={-6} cy={-8} rx={1.4} ry={2} fill="#FFB050" />}
          {bundle && <path d="M1 -14L5 -13L5 -8L1 -9Z" fill="#6A5A3A" stroke="#0A0806" strokeWidth={0.3} />}
          {baby && (
            <g>
              <path d="M1.6 -14.4Q5 -14 4.6 -9.6L2 -9Z" fill="#C8A86A" stroke="#0A0806" strokeWidth={0.3} />
              <circle cx={3.4} cy={-15} r={1.3} fill="#2A1E16" />
              <path d="M-2 -13.6L3 -9.6" stroke="#8A2A2A" strokeWidth={0.6} />
            </g>
          )}
          {cane && <path d="M-4.6 -9L-6.4 0" stroke="#8A6A3A" strokeWidth={0.6} />}
        </g>
      </g>
    ))}
  </g>
)
