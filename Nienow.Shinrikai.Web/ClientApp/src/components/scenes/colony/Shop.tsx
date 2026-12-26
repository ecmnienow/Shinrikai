import type { CSSProperties } from 'react'
import { noise, num } from '../../battle/art'
import { delay, KOMAI, type Scene } from './layout'
import { Column, Flame } from './Skyline'

// Furos de bala no reboco da loja: onde a rajada do mecha passou rente; cada um entra numa fração da vida perdida.
const HOLES: [number, number, number][] = [[122, 62, 0.3], [8, 64, 0.3], [132, 92, 0.4], [18, 98, 0.45], [124, 76, 0.55], [2, 46, 0.6], [116, 102, 0.7], [-4, 88, 0.8]]

// Komodaru: barril de saquê embrulhado em esteira de palha, amarrado com corda e com a marca da casa pintada na frente.
function Taru({ x, y, leak }: { x: number; y: number; leak?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-6 -13Q0 -14.4 6 -13V-1Q0 0.4 -6 -1Z" fill="#C8B07A" stroke="#4A3A22" strokeWidth={0.5} />
      <path d={Array.from({ length: 9 }, (_, k) => `M${-4.8 + k * 1.2} -13.4V-0.6`).join('')} stroke="#A88A50" strokeWidth={0.3} />
      <path d="M-6 -13Q0 -11.6 6 -13" fill="none" stroke="#4A3A22" strokeWidth={0.4} />
      <path d="M-6 -10.6Q0 -9.2 6 -10.6M-6 -3.4Q0 -2 6 -3.4M-6 -10.6L6 -3.4M6 -10.6L-6 -3.4" fill="none" stroke="#6A4A2A" strokeWidth={0.6} />
      <path d="M-2.6 -11.4H2.6V-2.6H-2.6Z" fill="#F4ECDC" stroke="#8A7A5A" strokeWidth={0.3} />
      <text x={0} y={-7.6} fontSize={3.2} fill="#B8281E" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>八</text>
      <text x={0} y={-4.2} fontSize={3.2} fill="#1A1410" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>日</text>
      {leak && (
        <g>
          <circle cx={3.6} cy={-5.4} r={0.7} fill="#1A1008" />
          <path d="M3.6 -5.4L5 -7M3.6 -5.4L5.4 -4.6M3.6 -5.4L2.6 -7" stroke="#4A3A22" strokeWidth={0.3} />
          {[0, 1, 2].map((i) => <circle key={i} className="colony-leak" cx={3.8} cy={-4.6} r={0.45} fill="#E8E0C0" style={delay(i)} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Tanuki de cerâmica de Shigaraki na porta, o amuleto de prosperidade das lojas de saquê: chapéu de palha, barrigão, a
 * garrafa (tokkuri) numa mão e, na outra, o caderno das contas (kayoi-chō), primo do caderno do hitotsume-kozō.
 */
function Tanuki() {
  return (
    <g transform="translate(79 204)">
      <path d="M2.6 -1.6Q6.4 -1.4 5.8 -4.6" fill="none" stroke="#4A3220" strokeWidth={1.6} strokeLinecap="round" />
      <ellipse cx={-1.6} cy={-0.4} rx={1.6} ry={0.6} fill="#4A3220" />
      <ellipse cx={1.6} cy={-0.4} rx={1.6} ry={0.6} fill="#4A3220" />
      <ellipse cx={0} cy={-4.6} rx={4.2} ry={4.4} fill="#6A4A2E" stroke="#2A1A0E" strokeWidth={0.4} />
      <ellipse cx={0} cy={-3.8} rx={3} ry={3.2} fill="#C8A878" />
      <circle cx={0} cy={-10.4} r={2.8} fill="#6A4A2E" stroke="#2A1A0E" strokeWidth={0.4} />
      <path d="M-2 -10.4Q0 -8.4 2 -10.4Q1 -11.6 0 -11Q-1 -11.6 -2 -10.4Z" fill="#E8D8B8" />
      <circle cx={-1} cy={-10.8} r={0.45} fill="#1A1008" />
      <circle cx={1} cy={-10.8} r={0.45} fill="#1A1008" />
      <circle cx={0} cy={-9.6} r={0.4} fill="#1A1008" />
      <ellipse cx={0} cy={-12.8} rx={4.8} ry={1} fill="#C8A868" stroke="#6A5430" strokeWidth={0.3} />
      <path d="M-2.4 -13Q-2 -15.2 0 -15.2Q2 -15.2 2.4 -13Z" fill="#B8985A" stroke="#6A5430" strokeWidth={0.3} />
      <path d="M-5.2 -2.2Q-6 -3.8 -5 -4.8V-6.2H-4.2V-4.8Q-3.2 -3.8 -4 -2.2Z" fill="#D8C8A0" stroke="#6A5A40" strokeWidth={0.3} />
      <text x={-4.6} y={-3} fontSize={1.4} fill="#1A1008" textAnchor="middle" fontFamily="'Noto Serif JP', serif">酒</text>
      <path d="M3 -7L5.6 -7.4L5.8 -4L3.2 -3.6Z" fill="#E8DCC0" stroke="#6A5A40" strokeWidth={0.3} />
      <path d="M3.6 -6.4L5.2 -6.6M3.7 -5.6L5.2 -5.8M3.8 -4.8L5 -5" stroke="#6A5A40" strokeWidth={0.2} />
    </g>
  )
}

/*
 * O gato da loja: dorme enrolado na tampa do barril na noite calma, sobe ao telhado de pelo eriçado e rabo em pé quando o
 * mecha acorda, e de dia volta ao barril, sentado.
 */
function Cat({ pose }: { pose: 'sleep' | 'arched' | 'sit' }) {
  if (pose === 'sleep') {
    return (
      <g transform="translate(8 182.4)">
        <g className="colony-breath">
          <path d="M-5.6 0Q-6 -4.4 -1 -4.8Q4.6 -5 5.6 -1.4Q6 0 5 0Z" fill="#2A2420" />
          <path d="M-1 -4.6Q-0.4 -3.6 -1 -2.6M1.6 -4.6Q2.2 -3.6 1.6 -2.6M3.8 -3.6Q4.2 -2.8 3.6 -2" fill="none" stroke="#14100C" strokeWidth={0.5} />
        </g>
        <path d="M5 -0.4Q2 1 -3 0.6Q-6 0.2 -5.4 -1.4" fill="none" stroke="#2A2420" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M-6.4 -1Q-7.6 -3.4 -5.2 -4Q-3.4 -4.2 -3 -2.2Q-3.4 -0.4 -5.6 -0.4Z" fill="#2A2420" />
        <path d="M-6.6 -3.4L-7 -5.4L-5.6 -4ZM-4.6 -4L-4.2 -5.8L-3.4 -3.8Z" fill="#2A2420" />
        <path d="M-6 -2.2Q-5.5 -1.9 -5 -2.2" fill="none" stroke="#8A7A5A" strokeWidth={0.3} />
      </g>
    )
  }
  if (pose === 'sit') {
    return (
      <g transform="translate(8 182.4)">
        <path d="M3 0Q6 0 6.4 -2.4Q6.6 -4 5.4 -4.6" fill="none" stroke="#2A2420" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M-3 0Q-3.6 -5 -1.4 -7.4Q0.6 -8.6 2.2 -7Q3.6 -4.6 3 0Z" fill="#2A2420" />
        <circle cx={-0.2} cy={-9.4} r={2.2} fill="#2A2420" />
        <path d="M-2 -10.6L-2.4 -12.8L-0.8 -11.4ZM0.6 -11.4L1.6 -13L1.8 -10.8Z" fill="#2A2420" />
        <circle cx={-1} cy={-9.6} r={0.35} fill="#C8D84A" />
        <circle cx={0.8} cy={-9.6} r={0.35} fill="#C8D84A" />
        <path d="M-1.6 -5Q-2.2 -2.4 -1.6 0M0.4 -5Q0 -2.4 0.6 0" fill="none" stroke="#14100C" strokeWidth={0.4} />
        <path d="M-2.2 -8.6L-4 -8.2M-2.2 -8.2L-4 -7.4M1.6 -8.6L3.4 -8.2M1.6 -8.2L3.4 -7.4" stroke="#8A8478" strokeWidth={0.15} />
      </g>
    )
  }
  return (
    <g transform="translate(122 108.8) rotate(3)">
      <path className="colony-tail" d="M-4.8 -4.4Q-8 -8 -6.6 -13Q-6 -14.4 -5 -13.6Q-6 -9 -3.6 -5.6Z" fill="#2A2420" />
      <path d="M-4 0V-3.4M-2.6 0V-3.6M3 0V-3.6M4.4 0V-3.4" stroke="#2A2420" strokeWidth={1} strokeLinecap="round" />
      <path d="M-5 -3Q-4.6 -9 0 -9.4Q4.6 -9 5 -3Q0 -2 -5 -3Z" fill="#2A2420" />
      <path d="M-3.6 -7.6L-3 -9.4L-2.2 -8.4L-1.4 -10L-0.6 -8.8L0.4 -10.2L1 -8.8L2 -9.8L2.4 -8.4L3.4 -9.2" fill="none" stroke="#2A2420" strokeWidth={0.8} />
      <circle cx={6.4} cy={-6.4} r={2.2} fill="#2A2420" />
      <path d="M5.4 -7.8L5.2 -10.2L6.8 -8.4ZM7.4 -8.2L8.4 -10L8.6 -7.6Z" fill="#2A2420" />
      <circle cx={6.6} cy={-6.6} r={0.4} fill="#E8F04A" />
      <circle cx={8} cy={-6.6} r={0.4} fill="#E8F04A" />
      <path d="M6.8 -5.2L7.4 -4.6L8 -5.2" fill="none" stroke="#C8C0B0" strokeWidth={0.3} />
    </g>
  )
}

/*
 * Dentro da loja, pela porta: a prateleira das garrafas de 1,8 litro (isshōbin) e das menores, o balcão com as medidas de
 * madeira (masu) e, na noite calma, o dono atrás do balcão.
 */
function ShopInterior({ lit, keeper, fire, shaken }: { lit: boolean; keeper: boolean; fire: boolean; shaken: boolean }) {
  return (
    <g>
      <rect x={85} y={150} width={46} height={52} fill={fire ? '#FF7A1E' : 'url(#colony-inside)'} fillOpacity={lit ? 0.9 : 0.45} />
      <path d="M86 176.4H130M86 186.4H130" stroke="#3A2614" strokeWidth={1.1} />
      {Array.from({ length: 10 }, (_, k) => 87.4 + k * 4.2).map((x, k) => (
        <path key={x} d={`M${x} 176V170.6Q${x} 169.2 ${x + 0.8} 168.6V166.4H${x + 1.6}V168.6Q${x + 2.4} 169.2 ${x + 2.4} 170.6V176Z`} fill={k % 3 ? '#2A4A22' : '#5A3A1A'} stroke="#100A06" strokeWidth={0.3} />
      ))}
      {Array.from({ length: 10 }, (_, k) => 87.4 + k * 4.2).map((x) => <rect key={x} x={x + 0.4} y={171.4} width={1.6} height={2.4} fill="#E8E0C8" />)}
      {Array.from({ length: 13 }, (_, k) => 87 + k * 3.3).map((x, k) => (
        <path key={x} d={`M${x} 186V182.6Q${x} 181.6 ${x + 0.6} 181.2V179.8H${x + 1.2}V181.2Q${x + 1.8} 181.6 ${x + 1.8} 182.6V186Z`} fill={k % 2 ? '#3A2A5A' : '#5A2A1A'} stroke="#100A06" strokeWidth={0.3} />
      ))}
      {/*
        A TV de tubo na ponta do balcão: na noite calma passa o beisebol da noite; no alarme, a tela azul do aviso de
        emergência com a ordem 避難 (evacuar).
      */}
      <path d="M84.4 194V186.6H93.4V194Z" fill="#2A2A2E" stroke="#0A0A0C" strokeWidth={0.4} />
      <path d="M85.2 187.4H91.2V193.2H85.2Z" fill={keeper ? '#3A8A3A' : shaken ? '#1A3A8A' : '#1A1E22'} />
      {keeper && <path d="M88.2 193.2L85.6 190.6L88.2 188.6L90.8 190.6Z" fill="#B88A5A" />}
      {keeper && <circle cx={88.2} cy={190.6} r={0.4} fill="#F4F4F0" />}
      {shaken && <path d="M85.2 189.2H91.2V191.4H85.2Z" fill="#F4F4F0" />}
      {shaken && <text x={88.2} y={191} fontSize={1.8} fill="#C8281E" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>避難</text>}
      <circle cx={92.3} cy={188.6} r={0.4} fill="#5A5A5E" />
      <circle cx={92.3} cy={190.4} r={0.4} fill="#5A5A5E" />
      <path d="M87 186.6L85.4 183.8M89.6 186.6L91.2 183.8" stroke="#5A5A5E" strokeWidth={0.3} />
      {keeper && (
        <g>
          <path d="M112 194Q112 188.4 116.4 187.6Q120.8 188.4 120.8 194Z" fill="#2A2A3A" />
          <circle cx={116.4} cy={185.4} r={2.2} fill="#C8A080" />
          <path d="M114.2 184.8Q116.4 182.4 118.6 184.8Q118 183.4 116.4 183.2Q114.8 183.4 114.2 184.8Z" fill="#E8E2D4" />
        </g>
      )}
      <path d="M84 194H132V202H84Z" fill="#4A3220" stroke="#100A06" strokeWidth={0.5} />
      <path d="M84 194.6H132" stroke="#8A6A40" strokeWidth={0.6} />
      <path d="M95 192H98.4V194H95ZM99.4 192.4H102V194H99.4ZM122 192H125.4V194H122Z" fill="#C8A868" stroke="#6A4A2A" strokeWidth={0.3} />
      <path d="M104 190.6Q104 189.4 105.4 189.4Q106.8 189.4 106.8 190.6V194H104Z" fill="#E8E2D4" />
      {/* O tranco do mecha derrubou garrafas no balcão, e uma delas quebrou e escorre pela beirada. */}
      {shaken && (
        <g>
          <path d="M108.6 193.6L109 191.8L115 192.4L117 193.2L116.6 194Z" fill="#2A4A22" stroke="#100A06" strokeWidth={0.3} />
          <path d="M96 193.4L101 191.4L102.6 192.6L97.2 194.2Z" fill="#5A2A1A" stroke="#100A06" strokeWidth={0.3} />
          <path d="M126 194H131V194.6Q130 196.4 129.4 199Q128.8 196.4 127 194.6Z" fill="#C8D8E8" fillOpacity={0.5} />
          <path d="M125.4 193.4l1.2 -1.4l0.4 1.2ZM127.6 193.6l1.4 -0.8l-0.2 1Z" fill="#2A4A22" />
        </g>
      )}
    </g>
  )
}

/*
 * Fūrin, o sino de vidro do verão pendurado no beiral da loja, com a tira de papel (tanzaku) que pega o vento dos
 * ventiladores da colônia e faz o badalo bater.
 */
function Furin() {
  return (
    <g className="colony-furin" style={{ transformOrigin: '104px 126px' }}>
      <path d="M104 126V128.4" stroke="#1A1410" strokeWidth={0.3} />
      <path d="M101.8 131.6Q101.8 128.4 104 128.4Q106.2 128.4 106.2 131.6Z" fill="#BFE4FF" fillOpacity={0.6} stroke="#5A8AA8" strokeWidth={0.3} />
      <path d="M102.6 130.4Q103.2 129.6 103.8 130.4Q104.4 129.6 105 130.4" fill="none" stroke="#C8281E" strokeWidth={0.3} />
      <path d="M104 131.6V133.6" stroke="#1A1410" strokeWidth={0.2} />
      <circle cx={104} cy={131.8} r={0.3} fill="#8A9098" />
      <path d="M103.2 133.6H104.8V139H103.2Z" fill="#E8D8A0" stroke="#8A7A4A" strokeWidth={0.2} />
    </g>
  )
}

/*
 * Endai, o banco de madeira na frente da loja onde se bebe olhando a rua, com o pano vermelho (mōsen) por cima. Na noite
 * calma tem a garrafinha e o copo esquecidos; quando o alarme tocou, quem bebia saiu correndo e derrubou o banco.
 */
function Endai({ lure }: { lure: boolean }) {
  if (!lure) {
    return (
      <g>
        <path d="M24 213.6L56 211.4L56.6 213.8L24.6 216Z" fill="#6A4A2A" stroke="#1A1008" strokeWidth={0.4} />
        <path d="M24.4 214.4L55.6 212.2" stroke="#A8281E" strokeWidth={1.2} />
        <path d="M30 213.2L28 206.6M50 211.8L51.4 205.2M28 206.6L29.4 206.2M51.4 205.2L52.8 205.4" stroke="#4A3220" strokeWidth={1} strokeLinecap="round" />
        <path d="M62 214.4L64.8 213.4L65.2 214.4Z" fill="#E8E2D4" />
        <ellipse cx={67.6} cy={214.2} rx={1.6} ry={0.6} fill="#D8D0C0" />
      </g>
    )
  }
  return (
    <g>
      <path d="M24 204.6H58V206.4H24Z" fill="#6A4A2A" stroke="#1A1008" strokeWidth={0.4} />
      <path d="M26 204.2H56V206.2Q41 207.4 26 206.2Z" fill="#A8281E" />
      <path d="M27 206.4V214M55 206.4V214M27 210.6H55" stroke="#4A3220" strokeWidth={1} />
      <path d="M44.4 204.4V201.6Q44.4 200.6 45.2 200.2V199.2H46.2V200.2Q47 200.6 47 201.6V204.4Z" fill="#E8E2D4" stroke="#6A6458" strokeWidth={0.3} />
      <path d="M48.6 204.4L48.2 202.8H50.6L50.2 204.4Z" fill="#E8E2D4" stroke="#6A6458" strokeWidth={0.3} />
      <circle cx={49.4} cy={203} r={0.5} fill="#2A5AA8" />
    </g>
  )
}

/*
 * Fuda, as tabuinhas da carta de saquês penduradas sob o beiral: 純米 (junmai, só arroz), 吟醸 (ginjō, arroz polido),
 * 濁酒 (nigori, turvo), 熱燗 (atsukan, servido quente) e 冷酒 (reishu, servido frio).
 */
const FUDA = ['純米', '吟醸', '濁酒', '熱燗', '冷酒']
function Fuda() {
  return (
    <g>
      <path d="M6 133.4H64" stroke="#3A2614" strokeWidth={0.6} />
      {FUDA.map((name, k) => (
        <g key={name}>
          <path d={`M${10 + k * 11.4} 133.4V134.6M${14.4 + k * 11.4} 133.4V134.6`} stroke="#8A6A3A" strokeWidth={0.3} />
          <path d={`M${8 + k * 11.4} 134.6H${16.4 + k * 11.4}V145H${8 + k * 11.4}Z`} fill="#D8C8A0" stroke="#5A4630" strokeWidth={0.4} />
          {[...name].map((ch, j) => (
            <text key={j} x={12.2 + k * 11.4} y={139 + j * 4.4} fontSize={3.8} fill="#1A1008" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{ch}</text>
          ))}
        </g>
      ))}
    </g>
  )
}

/*
 * O reboco de cima envelhecido: a sombra que o beiral do telhado joga na parede, as manchas de chuva escorrendo de onde a
 * calha transborda, a faixa encardida junto ao telhado de baixo, o remendo antigo de outro tom e as trincas finas. A luz
 * dos holofotes do kanban lava a parede logo abaixo da placa.
 */
const STREAKS = Array.from({ length: 13 }, (_, i) => ({ x: -6 + i * 11.4 + noise(i + 7) * 6, len: 14 + noise(i + 20) * 40, wd: 1.2 + noise(i + 40) * 2.4, o: 0.1 + noise(i + 60) * 0.14 }))
function WallWear({ lit }: { lit: boolean }) {
  return (
    <g>
      {STREAKS.map(({ x, len, wd, o }, i) => {
        const y = 28.6 + (x + 10) * 0.034
        return <path key={i} d={`M${num(x)} ${num(y)}Q${num(x + wd * 0.6)} ${num(y + len * 0.5)} ${num(x + wd * 0.3)} ${num(y + len)}Q${num(x + wd * 0.2)} ${num(y + len * 0.6)} ${num(x - wd * 0.4)} ${num(y + len * 0.4)}Z`} fill="#16171C" fillOpacity={num(o)} />
      })}
      <path d="M-10 28L140 33.3V46L-10 40.4Z" fill="url(#colony-eave)" />
      <path d="M-10 92L140 98V112H-10Z" fill="url(#colony-grime)" />
      {/* O remendo, com a borda viva e o tom mais claro do reboco novo. */}
      <path d="M118 88.4L131.6 87.8L132.2 97.4L118.6 98.2Z" fill="#3E4046" stroke="#2E2F34" strokeWidth={0.3} />
      <path d="M119.4 89.4L130.4 89" stroke="#4E5056" strokeWidth={0.3} />
      <path d="M-4 52l2.6 4l-0.8 3.4l2.4 5M134 40l-2 3.6l0.6 2.8l-2.6 4.4M22 100l3 -2.4l1.6 1.4l2.8 -2.2M112 30.6l1.4 4l-1 2.6" fill="none" stroke="#202126" strokeWidth={0.35} />
      {lit && <ellipse cx={70} cy={51} rx={42} ry={6} fill="url(#colony-warm)" fillOpacity={0.14} />}
    </g>
  )
}

/*
 * Os dois telhados em fiadas: no de cima, visto por baixo, as juntas das telhas correndo paralelas à beira e o brilho frio
 * do céu na aresta; no de baixo, as fiadas atravessando as linhas de água, musgo nas juntas e, com o tranco do mecha,
 * telhas deslocadas mostrando a madeira escura.
 */
const lerp = (a: number, b: number, u: number) => a + (b - a) * u
function Roofs({ shaken }: { shaken: boolean }) {
  return (
    <g>
      <path d={[0.25, 0.5, 0.75].map((u) => `M-10 ${num(lerp(14, 28, u))}L${num(lerp(150, 160, u))} ${num(lerp(22, 34, u))}`).join('')} stroke="#141519" strokeWidth={0.6} />
      <path d="M-10 14.6L150 22.6" stroke="#4A5266" strokeWidth={0.6} strokeOpacity={0.8} />
      <path d={[0.3, 0.55, 0.78].map((u) => `M-10 ${num(lerp(102, 122, u))}L${num(lerp(148, 162, u))} ${num(lerp(110, 128, u))}`).join('')} stroke="#141519" strokeWidth={0.6} />
      <path d="M-10 102.8L148 110.8" stroke="#08090B" strokeWidth={1.2} />
      <path d="M-10 104L148 112" stroke="#3A4254" strokeWidth={0.4} strokeOpacity={0.7} />
      <path d="M8 113.4q1.4 -1 2.6 0q1.2 -0.8 2 0.4M46 116.6q1.6 -1.2 3 0M88 112.2q1.2 -0.8 2.4 0.2q1 -0.6 1.8 0.4M124 120.4q1.4 -1 2.6 0" fill="none" stroke="#2A3A22" strokeWidth={0.8} strokeLinecap="round" />
      {shaken && (
        <g>
          <path d="M54 110.4L60.4 110.8L59.6 116.4L53.4 116Z" fill="#2A1A10" />
          <path d="M54.4 110.2L60.8 109.6L61.6 112.2L55.2 112.8Z" fill="#24272E" stroke="#0A0B0E" strokeWidth={0.3} transform="rotate(-8 58 111)" />
          <path d="M100 117.6l4.4 -0.4l0.4 3l-4.2 0.6Z" fill="#2A1A10" />
        </g>
      )}
    </g>
  )
}

/*
 * O forro do beiral de baixo (nokiura): a faixa escura entre a beira das telhas e a parede, com as pontas dos caibros
 * (taruki) em fila, a face de baixo de cada uma acesa pela lanterna e pela luz que sai da loja.
 */
function Soffit({ lit }: { lit: boolean }) {
  return (
    <g>
      <path d="M-10 122L162 128L162 131.6L-10 125.6Z" fill="#120E0C" />
      <path d={Array.from({ length: 27 }, (_, k) => `M${num(-8.6 + k * 6.4)} ${num(124 + k * 0.22)}h1.6v2.2h-1.6Z`).join('')} fill="#3A2C20" />
      {lit && <path d={Array.from({ length: 27 }, (_, k) => `M${num(-8.6 + k * 6.4)} ${num(126 + k * 0.22)}h1.6`).join('')} stroke="#C8884A" strokeWidth={0.3} strokeOpacity={0.6} />}
      <path d="M-10 125.6L162 131.6" stroke="#08060A" strokeWidth={0.6} />
    </g>
  )
}

/*
 * Pilares e tábuas do térreo: os montantes de cedro nos cantos e entre a treliça e a porta, com o veio, um nó e a aresta
 * da esquerda clareada pela luz da rua; nos vãos, as tábuas verticais (itabari) com as juntas.
 */
const POSTS = [1.4, 76.4, 133.2, 157]
function Posts() {
  return (
    <g>
      <path d={[[-10, 6], [134, 157]].flatMap(([x0, x1]) => Array.from({ length: Math.floor((x1 - x0) / 4) }, (_, k) => `M${x0 + 2 + k * 4} 134V204`)).join('')} stroke="#17120E" strokeWidth={0.4} />
      {POSTS.map((x, i) => (
        <g key={x}>
          <path d={`M${x} 130V214H${x + 3.4}V130Z`} fill="#3A2A1C" stroke="#100A06" strokeWidth={0.4} />
          <path d={`M${x + 0.4} 130V214`} stroke="#6A4E34" strokeWidth={0.5} />
          <path d={`M${x + 1.4} 134Q${x + 2} 150 ${x + 1.2} 166T${x + 1.6} 200M${x + 2.4} 132Q${x + 2.8} 156 ${x + 2.2} 178T${x + 2.6} 212`} fill="none" stroke="#2A1E12" strokeWidth={0.3} />
          <ellipse cx={x + 1.8} cy={150 + i * 9} rx={0.6} ry={1.2} fill="#1E140C" stroke="#4A3422" strokeWidth={0.2} />
          <path d={`M${x - 0.4} 200H${x + 3.8}V204H${x - 0.4}Z`} fill="#2A1E14" />
        </g>
      ))}
    </g>
  )
}

/*
 * A treliça em profundidade: cada ripa contra a luz de dentro ganha a borda acesa, as travessas (nuki) têm a face de cima
 * clara e, atrás das ripas, aparece a grade das portas de papel (shōji) recolhidas.
 */
function LatticeDepth({ fire }: { fire: boolean }) {
  return (
    <g>
      <path d="M6 158H74M6 182H74M17.4 146V196M40 146V196M62.6 146V196" stroke="#5A3A1E" strokeWidth={0.4} strokeOpacity={0.5} />
      <path d={Array.from({ length: 23 }, (_, k) => `M${7.95 + k * 3} 146v50`).join('')} stroke={fire ? '#FFB060' : '#C8884A'} strokeWidth={0.3} strokeOpacity={0.7} />
      <path d="M6 145.6H74M6 169.6H74" stroke="#6A4A2E" strokeWidth={0.4} />
      <path d="M6 196.8H74" stroke="#0A0604" strokeWidth={1} />
    </g>
  )
}

/*
 * Inuyarai, a cerca curva de bambu ao pé da parede das machiya: as varas saem da base, se arqueiam para fora e pousam na
 * calçada, para proteger o rodapé de respingos e de quem encosta. Com o tranco do mecha, uma das varas se soltou.
 */
function Inuyarai({ broken }: { broken: boolean }) {
  return (
    <g>
      <path d="M20 197H74V199H20Z" fill="#2A2014" />
      <path d={Array.from({ length: 19 }, (_, k) => 21 + k * 2.9).filter((_, k) => !broken || k !== 11).map((x) => `M${num(x)} 198Q${num(x + 0.4)} 208 ${num(x + 3.6)} 212.6`).join('')} fill="none" stroke="#7A6A40" strokeWidth={1.1} />
      <path d={Array.from({ length: 19 }, (_, k) => 21 + k * 2.9).map((x) => `M${num(x - 0.3)} 199Q${num(x)} 207 ${num(x + 2.8)} 211.8`).join('')} fill="none" stroke="#A8945A" strokeWidth={0.3} strokeOpacity={0.6} />
      <path d="M20 205.4Q47 205.8 74 205.4M20 209.8Q47 210.6 76 210.4" fill="none" stroke="#4A3A20" strokeWidth={0.6} />
      {broken && <path d="M52.9 198Q51 204 44 212.4" fill="none" stroke="#7A6A40" strokeWidth={1.1} />}
      <path d="M20 213H78" stroke="#0A0806" strokeWidth={0.8} />
    </g>
  )
}

/*
 * As dobras do noren: cada folha ganha dois vales escuros e uma crista clara, a bainha de baixo e as alças (chichi) por
 * onde passa a vara; balança junto com a folha.
 */
const Folds = ({ x0, x1 }: { x0: number; x1: number }) => (
  <g>
    {[0.28, 0.66].map((u) => <path key={u} d={`M${num(lerp(x0, x1, u) - 1.6)} 140V169H${num(lerp(x0, x1, u) + 1.6)}V140Z`} fill="url(#colony-fold)" />)}
    <path d={`M${num(lerp(x0, x1, 0.46))} 140V168.6`} stroke="#4A5A8A" strokeWidth={0.5} strokeOpacity={0.6} />
    <path d={`M${x0} 166.4H${x1}`} stroke="#141E3A" strokeWidth={0.6} />
    <path d={[0.15, 0.5, 0.85].map((u) => `M${num(lerp(x0, x1, u) - 1.4)} 138Q${num(lerp(x0, x1, u))} 134.6 ${num(lerp(x0, x1, u) + 1.4)} 138`).join('')} fill="#20305A" stroke="#0A0B0E" strokeWidth={0.3} />
  </g>
)

/*
 * O sugidama em volume: a bola de folhas de cedro amarradas, com as pontas das agulhas eriçadas, o alto claro e a parte
 * de baixo em sombra, presa ao beiral pela corda e com a plaquinha de madeira. Verde quando o saquê novo sai e marrom
 * quando seca (aqui, queimada pelo fogo da loja).
 */
const NEEDLES = Array.from({ length: 46 }, (_, i) => {
  const a = noise(i + 3) * 360
  const r = 3 + noise(i + 9) * 2.6
  return { a, r, len: 0.8 + noise(i + 15) * 0.8 }
})
function Sugidama({ dry }: { dry: boolean }) {
  const [base, dark, light] = dry ? ['#5A4A2A', '#3A2E18', '#8A7444'] : ['#4A6A30', '#2A3A18', '#7A9A4A']
  return (
    <g>
      <path d="M150 126V136.4M148.6 130.4L150 128.6L151.4 130.4" fill="none" stroke="#1A1410" strokeWidth={0.6} />
      <circle cx={150} cy={142} r={6} fill={base} stroke="#0A0B0E" strokeWidth={0.6} />
      <path d="M144.6 143.6A6 6 0 0 0 155.4 143.6A6.6 4.4 0 0 1 144.6 143.6Z" fill={dark} fillOpacity={0.8} />
      <ellipse cx={148.2} cy={139.6} rx={2.6} ry={1.8} fill={light} fillOpacity={0.45} />
      <path d={NEEDLES.map(({ a, r, len }) => {
        const [x, y] = [150 + Math.cos((a * Math.PI) / 180) * r, 142 + Math.sin((a * Math.PI) / 180) * r]
        return `M${num(x)} ${num(y)}l${num(Math.cos((a * Math.PI) / 180) * len)} ${num(Math.sin((a * Math.PI) / 180) * len)}`
      }).join('')} stroke={dark} strokeWidth={0.35} />
      <path d={NEEDLES.filter((_, i) => i % 3 === 0).map(({ a, r }) => {
        const [x, y] = [150 + Math.cos((a * Math.PI) / 180) * r * 0.7, 142 + Math.sin((a * Math.PI) / 180) * r * 0.7]
        return `M${num(x)} ${num(y)}l0.6 -0.5`
      }).join('')} stroke={light} strokeWidth={0.3} strokeOpacity={0.7} />
      <path d="M150 148V150.6" stroke="#1A1410" strokeWidth={0.3} />
      <path d="M148.8 150.6H151.2V154.6H148.8Z" fill="#C8B088" stroke="#4A3A22" strokeWidth={0.2} />
      <path d="M149.4 151.6H150.6M149.4 152.6H150.6M149.4 153.6H150.2" stroke="#3A2A18" strokeWidth={0.2} />
    </g>
  )
}

/** A loja de saquê da frente, 八日屋 (Yōka-ya), que emoldura a cena pela esquerda. */
/**
 * A empena da loja vista de quina: o reboco em sombra, a faixa de madeira na base e, acima do telhado de baixo, o
 * udatsu, a mureta corta-fogo de reboco com chapéu de telhas que as casas de mercador erguiam entre vizinhos.
 */
function SideWall({ fire }: { fire: boolean }) {
  return (
    <g>
      <path d="M140 24L148 26.4V106L140 112Z" fill="#3A3C42" stroke="#0A0B0E" strokeWidth={0.5} />
      <path d="M140 24L148 26.4V36L140 34Z" fill="#0A0B0E" fillOpacity={0.5} />
      <path d="M140 96L148 95V106L140 112Z" fill="#3A2A1C" stroke="#0A0B0E" strokeWidth={0.4} />
      <path d="M140 100.6L148 99.4M140 105.4L148 102.8M142.6 97V110.6M145.4 96.4V108.4" stroke="#1A120C" strokeWidth={0.3} />
      <path d="M141 50L146.6 51.4M141.6 70.4L147 71" stroke="#2A2C32" strokeWidth={0.3} />
      {fire && <path d="M140 112V70Q144 76 148 66V106Z" fill="#FF8A2A" fillOpacity={0.14} />}
      <path d="M144 112V93H151V114.4Z" fill="#C8C4B8" stroke="#0A0B0E" strokeWidth={0.5} />
      <path d="M144 112V93H146.2V112.6Z" fill="#8A867C" />
      <path d="M142.4 94L147.4 89.4L152.6 94.4L151.4 95.2L147.4 91.6L143.6 95Z" fill="#24272E" stroke="#0A0B0E" strokeWidth={0.4} />
      <path d="M144.4 93.4L145.2 92.6M146.2 91.6L147 91M148.2 91.2L149 92M150 93L150.8 93.8" stroke="#3A3E46" strokeWidth={0.6} />
      <circle cx={147.4} cy={89.6} r={0.8} fill="#2A2D34" stroke="#0A0B0E" strokeWidth={0.3} />
      <path d="M146.8 98L150.4 98.6M146.8 104L150.4 104.8" stroke="#9A968A" strokeWidth={0.3} />
    </g>
  )
}

/**
 * Kusari-doi: a corrente de chuva que desce da calha do telhado de baixo até o chão. O tremor
 * do mecha a solta do gancho e ela pende torta, pingando no ralo junto da parede.
 */
function RainChain({ shaken }: { shaken: boolean }) {
  const links = Array.from({ length: 27 }, (_, k) => [shaken ? 160.4 + k * 0.14 : 161.6, 130.4 + k * 2.8])
  return (
    <g>
      <path d="M158.6 127.6H164V129.4H158.6Z" fill="#5A4A2A" stroke="#0A0B0E" strokeWidth={0.3} />
      {links.map(([x, y], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={k % 2 ? 0.3 : 0.7} ry={1.4} fill="none" stroke="#7A5E34" strokeWidth={0.35} />)}
      <path d={links.map(([x, y]) => `M${num(x + 0.4)} ${num(y - 0.9)}v0.6`).join('')} stroke="#D8B070" strokeWidth={0.2} />
      <ellipse cx={161.8} cy={212.8} rx={2} ry={0.6} fill="#2A3A48" stroke="#1A1B1C" strokeWidth={0.3} />
      <ellipse className="colony-ripple" cx={161.8} cy={212.8} rx={1} ry={0.3} fill="none" stroke="#C8DCF0" strokeWidth={0.2} />
      <circle className="colony-drip" cx={161.8} cy={206} r={0.35} fill="#C8DCF0" style={{ ...delay(0.4), '--d': '6.6px' } as CSSProperties} />
    </g>
  )
}

/*
 * O quarto de cima atrás das ripas do mushiko-mado: a parede do fundo com o tokonoma e o rolo pendurado, a cômoda tansu de
 * ferragens pretas, a viga do teto e a luminária de papel acesa, que é de onde vem a luz que vaza pelas ripas. Com os
 * tremores, o rolo entorta, a luminária pende e uma gaveta escorrega para fora.
 */
function UpperRoom({ lit, shaken }: { lit: boolean; shaken: boolean }) {
  return (
    <g>
      <path d="M29 55H111V64H29Z" fill="#3A342C" />
      <path d="M29 64H111V85H29Z" fill="#4A4034" />
      <path d="M29 64.4H111M29 58H111" stroke="#1A140E" strokeWidth={0.8} />
      <path d="M66 64.4V85M80 64.4V85" stroke="#2A2018" strokeWidth={0.6} />
      <path d="M66.6 66H79.4V85H66.6Z" fill="#3A3228" />
      <g transform={shaken ? 'rotate(9 73 66.4)' : undefined}>
        <path d="M73 65V66.4" stroke="#2A1E14" strokeWidth={0.2} />
        <path d="M70.4 66.6H75.6V78H70.4Z" fill="#D8CCAA" stroke="#5A4A30" strokeWidth={0.3} />
        <path d="M70 66.4H76M70 78.2H76" stroke="#2A1E14" strokeWidth={0.6} />
        <path d="M73 68.4Q72 71 73.6 73.4Q72.4 75.4 73 76.6" fill="none" stroke="#3A3A3A" strokeWidth={0.4} />
      </g>
      <path d="M88 71H106V85H88Z" fill="#5A3A20" stroke="#1A0E06" strokeWidth={0.4} />
      <path d="M88 75.6H106M88 80.2H106M97 71V75.6" stroke="#1A0E06" strokeWidth={0.35} />
      <path d="M91 73.2h2.4M100.6 73.2h2.4M95.8 77.8h2.4M95.8 82.4h2.4" stroke="#0E0A08" strokeWidth={0.8} />
      <g transform={shaken ? 'rotate(-14 44 58)' : undefined}>
        <path d="M44 58V61" stroke="#1A140E" strokeWidth={0.3} />
        <path d="M41.6 61H46.4L47 67H41Z" fill={lit ? '#FFE8B0' : '#C8B890'} stroke="#3A2A1A" strokeWidth={0.3} />
        <path d="M41.4 64H46.8" stroke="#8A7050" strokeWidth={0.2} />
      </g>
      {shaken && (
        <g>
          <path d="M94.6 80.6H104.6L103.4 84.8H93.4Z" fill="#6A4628" stroke="#1A0E06" strokeWidth={0.3} />
          <path d="M93.4 84.8H103.4V85.6H93.4Z" fill="#3A2414" />
          <path d="M97.4 82.6h2.4" stroke="#0E0A08" strokeWidth={0.8} />
          <path d="M95 80.6Q96 79.4 97.6 80.2Q99 79.2 100.4 80.4" fill="none" stroke="#C8C0B0" strokeWidth={0.5} />
        </g>
      )}
      {lit && <circle cx={44} cy={64} r={12} fill="url(#colony-warm)" fillOpacity={0.5} />}
      <path d="M30 85H111" stroke="#6A5A3A" strokeWidth={0.8} />
    </g>
  )
}

/** Hiiragi-iwashi no batente: o raminho de azevinho com a cabeça de sardinha que afasta oni no Setsubun. */
function Hiiragi() {
  return (
    <g>
      <path d="M79 140.4V147.6" stroke="#5A4A30" strokeWidth={0.4} />
      <path d="M79 142Q76.4 141 76 142.8Q77.6 142.4 79 143.2ZM79 143.6Q81.6 142.6 82 144.4Q80.4 144 79 144.8ZM79 145.2Q76.6 144.6 76.4 146.2Q77.8 145.8 79 146.4Z" fill="#1E3A1E" stroke="#0A140A" strokeWidth={0.2} />
      <path d="M78.2 147.6Q79 146.8 79.8 147.6L79.6 150.4Q79 151.2 78.4 150.4Z" fill="#8A8C90" stroke="#2A2C30" strokeWidth={0.2} />
      <circle cx={78.9} cy={148.4} r={0.25} fill="#0A0A0A" />
    </g>
  )
}

export function Shop({ c: { s, lure, w, burning } }: { c: Scene }) {
  return (
    <g>
      {/* Casa da frente: a loja de saquê, com o sugidama, as treliças acesas, o noren e a lanterna. */}
      <g className="colony-shop">
        <path d="M-10 24H140V112H-10Z" fill="url(#colony-plaster)" stroke="#0A0B0E" strokeWidth={0.8} />
        <WallWear lit={!burning(0.75)} />
        <SideWall fire={burning(0.75)} />
        <path d="M28 54H112V86H28Z" fill="#2E3036" stroke="#0A0B0E" strokeWidth={0.6} />
        {!burning(0.75) && <UpperRoom lit={lure} shaken={!lure && s >= 1} />}
        {/* Na noite calma, a filha do dono espia a rua do andar de cima, atrás das ripas. */}
        {lure && <path d="M58 86V80Q58 76.4 61 76Q59.4 74.6 59.6 72.6Q60 70.4 62.2 70.4Q64.4 70.4 64.6 72.6Q64.8 74.6 63.2 76Q66.2 76.4 66.2 80V86Z" fill="#0E0C0A" />}
        <path d={Array.from({ length: 15 }, (_, k) => `M${31 + k * 5.6} 56v28`).join('')} stroke="#4A4C54" strokeWidth={2.2} />
        <rect x={30} y={56} width={80} height={28} className={burning(0.75) ? 'colony-burn' : undefined} fill={burning(0.75) ? '#FF8A2A' : '#FFC870'} opacity={burning(0.75) ? 0.5 : 0.18} />
        {/* Mushiko-mado: duas ripas da janela de cima partidas pela rajada, com as lascas penduradas. */}
        {burning(0.65) && (
          <g>
            <path d="M79.4 62L84 60.6L88.6 63L93.2 61.4V76L88.6 78.4L84 75.6L79.4 77.4Z" fill="#0A0808" />
            <path d="M81.4 56V61.4L80.4 63.4M87 56V60.4L88.2 62.6M81.4 84V78.4L82.6 76.4M87 84V77.6L85.6 75.4" fill="none" stroke="#4A4C54" strokeWidth={2.2} />
            <path d="M82 76.4L83 74M86 62.6L85.4 65" stroke="#6A5A40" strokeWidth={0.5} />
          </g>
        )}
        {/* Kanban de madeira com o nome da casa, 八日屋 (Yōka-ya), em letras douradas; o fogo da loja o chamusca. */}
        <path d="M40 30V36M100 31.6V36" stroke="#2A2C30" strokeWidth={0.6} />
        {/* Dois holofotes de braço iluminam o kanban de cima para baixo. */}
        <path d="M50 30.4L52 34M90 31.4L88 34.8" stroke="#2A2C30" strokeWidth={0.5} />
        <path d="M50.6 33.4L53.4 33.4L52.6 35.4Z" fill="#2A2C30" />
        <path d="M86.6 34.2L89.4 34.2L88.6 36.2Z" fill="#2A2C30" />
        <path d="M32 36H108V50H32Z" fill="#5A3E24" stroke="#1A1008" strokeWidth={0.8} />
        <path d="M33.4 37.4H106.6V48.6H33.4Z" fill="none" stroke="#8A6A3A" strokeWidth={0.5} />
        <path d="M36 40Q50 39 64 40.6T96 40M36 46Q56 47 74 45.6T104 46.4" fill="none" stroke="#4A3018" strokeWidth={0.4} />
        <text x={70} y={46.8} fontSize={10} fill="#E8C878" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700} letterSpacing={6}>八日屋</text>
        {burning(0.75) && <path d="M32 50V42Q40 38 46 44Q52 36 60 42V50Z" fill="#0A0604" fillOpacity={0.7} />}
        {!burning(0.75) && <path d="M52 35.4L44 50H62ZM88 36.2L78 50H96Z" fill="#FFF0C8" fillOpacity={0.12} />}
        {/* Furos de bala no reboco, com o anel de reboco lascado e as trincas. */}
        {HOLES.filter(([, , from]) => burning(from)).map(([x, y]) => (
          <g key={`${x} ${y}`}>
            <circle cx={x} cy={y} r={2.8} fill="#5A5C62" fillOpacity={0.7} />
            <circle cx={x} cy={y} r={1.4} fill="#08090A" />
            <path d={`M${x + 1.6} ${y - 1}l3 -2l1.4 0.6M${x - 1.4} ${y + 1.2}l-2.4 2.6M${x - 1} ${y - 1.4}l-1.4 -3.2`} fill="none" stroke="#14151A" strokeWidth={0.4} />
          </g>
        ))}
        {/* O reboco caiu num pedaço e mostra o komai, a trama de bambu amarrada que segura o barro da parede. */}
        {burning(0.55) && (
          <g>
            <path d={KOMAI} fill="#2A1E14" stroke="#5A5C62" strokeWidth={0.7} />
            <path d="M6 82.6H26M6 85.6H26M6 88.6H26M6 91.6H26M9 79V94M12.6 79V94M16.2 79V94M19.8 79V94M23.4 79V94" stroke="#8A7A4A" strokeWidth={0.6} clipPath="url(#colony-komai)" />
          </g>
        )}
        <path d="M-10 14L150 22L160 34L-10 28Z" fill="#1C1E24" stroke="#0A0B0E" strokeWidth={0.8} />
        {/* Onigawara na ponta do telhado de cima e a linha das telhas da beira. */}
        <path d="M151 22.4Q158 20 160.6 25.6L160 34L154.6 27.4Z" fill="#24272E" stroke="#0A0B0E" strokeWidth={0.5} />
        <path d={Array.from({ length: 24 }, (_, k) => `M${-8 + k * 6.6} ${num(28.4 + k * 0.25)}h1.6`).join('')} stroke="#2C2F36" strokeWidth={1.2} />
        <path d="M-10 102L148 110L162 128L-10 122Z" fill="#1C1E24" stroke="#0A0B0E" strokeWidth={0.8} />
        <path d={Array.from({ length: 27 }, (_, k) => `M${-8 + k * 6} ${102.5 + k * 0.3}L${-10 + k * 6.4} ${122 + k * 0.03}`).join('')} stroke="#2C2F36" strokeWidth={0.7} />
        {Array.from({ length: 27 }, (_, k) => <circle key={k} cx={-10 + k * 6.4} cy={122.6 + k * 0.03} r={1.6} fill="#2A2D34" stroke="#0A0B0E" strokeWidth={0.4} />)}
        <Roofs shaken={!lure && s >= 1} />
        <path d="M-10 122L162 128L162 214H-10Z" fill="#221C18" stroke="#0A0B0E" strokeWidth={0.8} />
        <path d="M-10 132H162M-10 204H162" stroke="#100C0A" strokeWidth={1.4} />
        <Soffit lit={!burning(0.75)} />
        <Posts />
        {/* O casario em chamas do outro lado acende a quina da loja em laranja trêmulo. */}
        {burning(0.62) && <ellipse className="colony-glow" cx={170} cy={168} rx={34} ry={52} fill="url(#colony-warm)" fillOpacity={0.3} />}
        <Fuda />
        {/* Kōshi: a treliça de ripas da frente, com a luz da casa vazando. */}
        <rect x={6} y={146} width={68} height={50} fill={burning(0.75) ? '#FF7A1E' : '#FFB860'} opacity={lure ? 0.75 : 0.5} className={burning(0.75) ? 'colony-burn' : 'colony-lit'} />
        <path d={Array.from({ length: 23 }, (_, k) => `M${7 + k * 3} 146v50`).join('')} stroke="#2A1E16" strokeWidth={1.8} />
        <path d="M6 146H74V196H6ZM6 170H74" fill="none" stroke="#1A120C" strokeWidth={1.4} />
        <LatticeDepth fire={burning(0.75)} />
        <Inuyarai broken={!lure && s >= 1} />
        {/* Noren de duas folhas com o caractere 酒 e o sugidama, a bola de cedro das casas de saquê. */}
        <path d="M84 140H132V202H84Z" fill="#0E0A08" />
        <ShopInterior lit={!burning(0.75)} keeper={lure} fire={burning(0.75)} shaken={!lure && s >= 1} />
        <g className="colony-noren">
          <path d="M84 138H107V170L84 168Z" fill="#20305A" stroke="#0A0B0E" strokeWidth={0.6} />
          <Folds x0={84} x1={107} />
        </g>
        <g className="colony-noren late">
          <path d="M109 138H132V168L109 170Z" fill="#20305A" stroke="#0A0B0E" strokeWidth={0.6} />
          <Folds x0={109} x1={132} />
        </g>
        <text x={108} y={160} fontSize={13} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>酒</text>
        <path d="M82 136H134" stroke="#5A4630" strokeWidth={2} />
        <path d="M82 135.4H134" stroke="#8A6A40" strokeWidth={0.4} />
        <circle cx={82} cy={136} r={1.1} fill="#3A2A18" />
        <circle cx={134} cy={136} r={1.1} fill="#3A2A18" />
        <Sugidama dry={w >= 0.75 && !lure} />
        <Hiiragi />
        <path d="M-2 196Q-2 182 8 182Q18 182 18 196Z" fill="#3A2A1C" stroke="#0A0B0E" strokeWidth={0.6} />
        <path d="M-2 188H18M-2 193H18" stroke="#8A6A3A" strokeWidth={0.8} />
        {/* O barril é o de água contra incêndio (防火用水, bōka yōsui), com o balde vermelho pendurado do lado. */}
        <text x={8} y={192} fontSize={3.4} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>防火用水</text>
        <path d="M18.6 185.4L23.6 185.4L22.8 191H19.4Z" fill="#C8281E" stroke="#2A0806" strokeWidth={0.3} />
        <path d="M18.6 185.4Q21.1 182.6 23.6 185.4" fill="none" stroke="#2A2C30" strokeWidth={0.3} />
        <text x={21.1} y={189.4} fontSize={1.6} fill="#F4ECE0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>消火</text>
        <Tanuki />
        <Taru x={141} y={213.6} />
        <Taru x={154} y={213.6} leak={burning(0.6)} />
        <Taru x={147.5} y={200.4} />
        <Cat pose={lure ? 'sleep' : s === 4 ? 'sit' : 'arched'} />
        <Endai lure={lure} />
        {/* Chōchin: a lanterna de papel que balança no beiral. */}
        <Furin />
        <RainChain shaken={!lure && s >= 1} />
        <g className="colony-lantern" style={{ transformOrigin: '72px 126px' }}>
          <path d="M72 126V132" stroke="#1A1410" strokeWidth={0.6} />
          <ellipse cx={72} cy={139} rx={5} ry={7} fill={lure ? '#FFB050' : '#C86A2A'} stroke="#3A1A0A" strokeWidth={0.6} />
          <path d="M67.4 136H76.6M67 139H77M67.4 142H76.6" stroke="#8A3A12" strokeWidth={0.4} />
          <path d="M69 132H75V133.4H69ZM69 144.6H75V146H69Z" fill="#1A1410" />
          <circle cx={72} cy={139} r={14} fill="url(#colony-warm)" opacity={lure ? 0.5 : 0.25} />
        </g>
        {burning(0.75) && (
          <g>
            {/* A fuligem do fogo de baixo sobe enegrecendo o reboco até o beiral de cima. */}
            <ellipse cx={44} cy={86} rx={22} ry={30} fill="url(#colony-scorch)" />
            <ellipse cx={98} cy={82} rx={18} ry={32} fill="url(#colony-scorch)" />
            <Flame x={40} y={122} k={1.8} i={0} />
            <Flame x={96} y={116} k={1.5} i={0.4} />
            <Flame x={30} y={146} k={1.2} i={0.7} />
            <Column x={60} y={92} n={6} k={1.6} />
          </g>
        )}
      </g>
    </g>
  )
}
