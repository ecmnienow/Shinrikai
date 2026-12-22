import type { SVGProps } from 'react'
import { noise, useDef } from '../../battle/art'
import { MPX, SNOW, SNOW_SHADE, type Season } from './layout'
import { AM, axis, DIR, each, FLOOR, GRIME, HALF, type Kit, type P3, type Paint, ROOF, shapes } from './trainKit'

/*
 * Peças comuns aos veículos dos trens: o caminho que some quando o módulo não tem nada dele, as ferragens, os vidros
 * com o céu de cada estação, a sombra no lastro, os truques e os passageiros nas janelas.
 */
export const P = ({ d, ...rest }: SVGProps<SVGPathElement> & { d: string }) => (d ? <path d={d} {...rest} /> : null)

export const IRON = '#232528'
export const IRON_LIT = '#4A4D52'
export const STEEL = '#9A9C9E'
export const WHEEL = '#3A3C40'
export const RIM = '#B8B6B0'
export const GLASS = '#26303C'
export const GLASS_LIT = '#8EB0C8'
export const RUST = '#6A4A34'

/*
 * Degradês das caixas, dos tetos e dos vidros, com a luz do alto: claro junto ao teto, fundo junto à saia. São um por
 * cor para o trem inteiro (o eixo vem de axis), então trocar o fill chapado por eles não custa nó nenhum. shade é a
 * mesma luz em preto e branco transparentes, para pôr por cima de uma caixa de outra cor (contêineres, vagões).
 */
const SIDE = axis([0, -HALF, 0.85], [0, -HALF, ROOF])
const RAMPS = {
  red: { at: SIDE, stops: [[0, '#980A14'], [0.3, '#CC121C'], [0.75, '#E21A22'], [1, '#F2483C']] },
  white: { at: SIDE, stops: [[0, '#BCC5CE'], [0.25, '#E4E8EA'], [0.7, '#FAFAF7'], [1, '#FFFFFF']] },
  copper: { at: SIDE, stops: [[0, '#7A4222'], [0.35, '#A8623A'], [0.8, '#C07A48'], [1, '#DCA070']] },
  shade: { at: SIDE, stops: [[0, '#000000', 0.3], [0.5, '#000000', 0], [0.5, '#FFFFFF', 0], [1, '#FFFFFF', 0.24]] },
  roof: { at: axis([0, -HALF, ROOF], [0, HALF, ROOF]), stops: [[0, '#B2B7BB'], [0.3, '#CCD0D3'], [1, '#858A8F']] },
  glass: { at: axis([0, -HALF, 1.9], [0, -HALF, 3.3]), stops: [[0, '#131920'], [0.55, '#212B38'], [1, '#3E516A']] },
} satisfies Record<Paint, { at: ReturnType<typeof axis>; stops: [number, string, number?][] }>

export function Paints() {
  const { id } = useDef()
  return (
    <defs>
      {Object.entries(RAMPS).map(([name, { at, stops }]) => (
        <linearGradient key={name} id={id(`fl-train-${name}`)} gradientUnits="userSpaceOnUse" {...at}>
          {stops.map(([offset, ink, opacity], i) => <stop key={i} offset={offset} stopColor={ink} stopOpacity={opacity} />)}
        </linearGradient>
      ))}
    </defs>
  )
}

/*
 * Sombra no lastro: a penumbra larga e, por baixo da caixa, a sombra de contato, que é o que assenta o trem na linha.
 * O sol vem do alto à esquerda e joga a sombra para o lado do lago, atrás do trem; do lado de cá só aparece a beirada.
 * Na neve ela fica azulada.
 */
export function Shadow({ k, len, s }: { k: Kit; len: number; s: Season }) {
  const { top } = shapes(k)
  return (
    <g fill={s === 3 ? '#2E4470' : '#0C120E'}>
      <P d={top(-1.5, len + 1.5, 0, -HALF - 0.8, HALF + 1.8)} opacity={s === 3 ? 0.2 : 0.22} />
      <P d={top(-0.5, len + 0.5, 0, -HALF - 0.2, HALF + 0.9)} opacity={s === 3 ? 0.3 : 0.4} />
    </g>
  )
}

/*
 * Truque de dois eixos visto da face de cá, com a frente em a e 15 px (2,8 m) entre os eixos de fora: longarina de
 * ponta inclinada, rodas com aro claro, cubo e furos, caixas de eixo com a tampa, molas primárias em
 * espiral e os amortecedores inclinados. O de locomotiva (motor) leva o motor de tração entre os eixos, as sapatas de
 * freio nas rodas e, no da frente (lead), o limpa-trilhos; o de carro (brake) leva os discos de freio
 * por dentro, a bolsa de ar da suspensão e a viga do pivô. No inverno a neve se junta em cima da longarina e nas caixas.
 */
export function Bogie({ k, a, s, kind, lead = false }: { k: Kit; a: number; s: Season; kind: 'motor' | 'brake' | 'freight'; lead?: boolean }) {
  const { face, ring, coil, post, rule, top } = shapes(k)
  const axles = [a + 3.6, a + 11.4]
  const side = -HALF + 0.12
  const frame = k.poly([
    [a, side, 0.7], [a + 1.4, side, 0.95], [a + 13.6, side, 0.95], [a + 15, side, 0.7], [a + 13.6, side, 0.52],
    [a + 9.6, side, 0.6], [a + 5.4, side, 0.6], [a + 1.4, side, 0.52],
  ])
  const wheels = axles.map((c) => ring(c, 0.46, 0.46, -HALF + 0.08)).join('')
  // A sombra do truque no lastro, mais escura que a da caixa, e o brilho do trilho sob cada roda.
  const ground = top(a - 0.5, a + 15.5, 0.01, -HALF - 0.05, HALF + 0.4) + axles.map((c) => top(c - 2.6, c + 2.6, 0.012, -HALF + 0.05, -HALF + 0.3)).join('')
  const glint = axles.map((c) => k.line([[c - 1.6, -0.72, 0.02], [c + 1.6, -0.72, 0.02]])).join('')
  return (
    <g>
      <P d={ground} fill="#000000" opacity={s === 3 ? 0.22 : 0.34} />
      <P d={glint} stroke="#F4F0E8" strokeWidth={0.35} opacity={s === 1 ? 0.7 : 0.45} />
      <P d={face(a + 0.6, a + 14.4, 0.15, FLOOR - 0.05, -HALF + 0.45)} fill={IRON} />
      {/* As rodas do lado de lá, entrevistas por baixo do estrado. */}
      <P d={axles.map((c) => ring(c + 0.6, 0.46, 0.44, HALF - 0.1)).join('')} fill="#1A1B1E" />
      {kind === 'brake' && <P d={axles.map((c) => ring(c + 1.8, 0.46, 0.3, -HALF + 0.35, 10)).join('')} fill="#5A5048" />}
      {kind === 'brake' && <P d={axles.map((c) => ring(c + 1.8, 0.46, 0.18, -HALF + 0.34, 8)).join('')} fill="#3A3430" />}
      {kind === 'motor' && <P d={face(a + 5, a + 10, 0.3, 0.92, -HALF + 0.4)} fill="#2C2E32" />}
      {kind === 'motor' && <P d={ring(a + 7.5, 0.62, 0.24, -HALF + 0.38, 12)} fill="#3C3E42" />}
      {kind === 'motor' && <P d={each(5, (i) => post(a + 5.6 + i * 0.9, 0.36, 0.86, -HALF + 0.37))} stroke="#1E2024" strokeWidth={0.3} />}
      <P d={wheels} fill={WHEEL} />
      <P d={wheels} fill="none" stroke={RIM} strokeWidth={0.5} />
      <P d={axles.map((c) => ring(c, 0.46, 0.3, -HALF + 0.06, 10)).join('')} fill="#2C2E32" />
      {axles.map((c) => <Spin key={c} k={k} at={[c, -HALF + 0.05, 0.46]} r={0.46} />)}
      {/* Pó de freio no aro, mais escuro embaixo. */}
      <P d={axles.map((c) => k.poly([[c - 2.2, -HALF + 0.04, 0.32], [c + 2.2, -HALF + 0.04, 0.32], [c + 1.4, -HALF + 0.04, 0.08], [c - 1.4, -HALF + 0.04, 0.08]])).join('')} fill={RUST} opacity={GRIME[s]} />
      {(kind === 'motor' || kind === 'freight') && (
        <P d={axles.map((c) => face(c - 3, c - 2.3, 0.3, 0.78, -HALF + 0.02) + face(c + 2.3, c + 3, 0.3, 0.78, -HALF + 0.02)).join('')} fill="#2A2C30" />
      )}
      <P d={frame} fill={kind === 'freight' ? '#2A2622' : '#2E3034'} />
      <P d={rule(a + 1.4, a + 13.6, 0.93, side - 0.01)} stroke={IRON_LIT} strokeWidth={0.4} />
      <P d={rule(a + 5.4, a + 9.6, 0.62, side - 0.01)} stroke="#1A1B1E" strokeWidth={0.35} />
      {/* Caixas de eixo: o corpo, a tampa e os parafusos. */}
      <P d={axles.map((c) => face(c - 0.9, c + 0.9, 0.36, 0.58, side - 0.02)).join('')} fill={kind === 'freight' ? '#3A3632' : '#C8A040'} />
      <P d={axles.map((c) => ring(c, 0.47, 0.08, side - 0.03, 8)).join('')} fill="#5A5048" />
      <P d={axles.map((c) => coil(c, 0.6, 0.94, 1.2, kind === 'freight' ? 2 : 3)).join('')} stroke="#5E6064" strokeWidth={0.45} fill="none" />
      {/* Amortecedores verticais ao lado das molas. */}
      <P d={axles.map((c) => k.line([[c + 1.4, side - 0.03, 0.56], [c + 1.9, side - 0.03, 0.92]])).join('')} stroke="#1E2024" strokeWidth={0.6} />
      <P d={axles.map((c) => k.line([[c + 1.5, side - 0.04, 0.62], [c + 1.7, side - 0.04, 0.76]])).join('')} stroke="#C8A040" strokeWidth={0.35} />
      {kind === 'brake' && (
        <g>
          <P d={face(a + 5.6, a + 9.4, 0.98, 1.12, side - 0.03)} fill="#3A3C40" />
          <P d={ring(a + 7.5, 1.02, 0.12, side - 0.04, 10)} fill="#1E1E20" />
          <P d={k.line([[a + 1.4, side - 0.03, 0.76], [a + 5.2, side - 0.03, 1.0]])} stroke="#6A6C70" strokeWidth={0.5} />
          {/* Bolsa de ar da suspensão secundária, sobre a viga do pivô. */}
          <P d={face(a + 6.2, a + 8.8, 0.92, 1.0, side - 0.05)} fill="#141416" />
          <P d={rule(a + 6.3, a + 8.7, 0.96, side - 0.06)} stroke="#3A3A3E" strokeWidth={0.3} />
        </g>
      )}
      {kind === 'motor' && (
        <g>
          <P d={face(a + 6, a + 9, 0.62, 0.9, side - 0.03)} fill="#3E4044" />
          <P d={post(a + 7.5, 0.1, 0.3, side - 0.04)} stroke={STEEL} strokeWidth={0.4} />
          <P d={face(a + 0.5, a + 2, 0.82, 0.98, side - 0.04)} fill="#4A4C50" />
        </g>
      )}
      {lead && <P d={face(a - 0.6, a + 0.4, 0.06, 0.5, side - 0.04)} fill="#1A1A1C" />}
      {kind === 'freight' && (
        <g>
          <P d={face(a + 6.4, a + 8.6, 0.6, 0.98, side - 0.03)} fill="#2A2622" />
          <P d={axles.map((c) => face(c - 2.6, c - 2, 0.3, 0.7, side - 0.04) + face(c + 2, c + 2.6, 0.3, 0.7, side - 0.04)).join('')} fill="#4A3C30" />
        </g>
      )}
      {s === 3 && <P d={face(a + 1.4, a + 13.6, 0.95, 1.04, side - 0.02) + axles.map((c) => face(c - 1, c + 1, 0.58, 0.66, side - 0.03)).join('')} fill={SNOW} opacity={0.9} />}
      {s === 3 && <P d={axles.map((c) => face(c - 2.4, c + 2.4, 0.04, 0.16, -HALF + 0.02)).join('')} fill={SNOW_SHADE} opacity={0.7} />}
      <Spray k={k} a={a} s={s} />
    </g>
  )
}

/*
 * Roda girando: os quatro furos do disco e a marca clara do aro rodam num círculo unitário que uma matriz leva ao
 * plano da roda, então a roda vista de viés continua elíptica enquanto gira (fl-train-wheel; o sentido vem de --spin,
 * posto pelo trem conforme ele vem ou vai). Fica no trecho em que cai o centro.
 */
const HOLES = Array.from({ length: 4 }, (_, i) => {
  const [x, y] = [Math.cos(i * 1.57 + 0.4) * 0.4, Math.sin(i * 1.57 + 0.4) * 0.4]
  return `M${(x + 0.09).toFixed(2)} ${y.toFixed(2)}A0.09 0.09 0 1 0 ${(x - 0.09).toFixed(2)} ${y.toFixed(2)}A0.09 0.09 0 1 0 ${(x + 0.09).toFixed(2)} ${y.toFixed(2)}Z`
}).join('')

function Spin({ k, at, r }: { k: Kit; at: P3; r: number }) {
  const c = k.at(at)
  if (c == null) return null
  return (
    <g transform={`matrix(${(r * AM * DIR[0]).toFixed(3)} ${(r * AM * DIR[1]).toFixed(3)} 0 ${(-r * MPX).toFixed(3)} ${c[0].toFixed(1)} ${c[1].toFixed(1)})`}>
      <g className="fl-train-wheel">
        <path d={HOLES} fill={IRON_LIT} />
        <path d="M0.72 0L0.95 0" stroke="#D8D4C8" strokeWidth={0.08} />
      </g>
    </g>
  )
}

/*
 * O que o truque levanta do lastro: na primavera, borrifos das poças da chuva; no verão, poeira clara do lastro seco;
 * no inverno, a poeira de neve em nuvens baixas em volta das rodas.
 * É desenho parado: vai com o trem.
 */
function Spray({ k, a, s }: { k: Kit; a: number; s: Season }) {
  const { lid, ring } = shapes(k)
  if (s === 3) {
    return (
      <g>
        <P d={each(5, (i) => lid(a - 1 + i * 4.2, -HALF - 0.2 - noise(a + i) * 0.4, 0.12 + noise(a + i + 9) * 0.15, 0.35 + noise(a + i + 20) * 0.25, 9))} fill={SNOW} opacity={0.55} />
        <P d={each(4, (i) => ring(a + 1 + i * 4.4, 0.3 + noise(a + i + 30) * 0.2, 0.18 + noise(a + i + 40) * 0.1, -HALF - 0.3, 9))} fill="#FFFFFF" opacity={0.45} />
      </g>
    )
  }
  if (s === 0) {
    return (
      <g>
        <P d={each(6, (i) => k.line([[a + i * 3, -HALF - 0.1, 0.05], [a + i * 3 + 0.8, -HALF - 0.35 - noise(a + i) * 0.3, 0.25 + noise(a + i + 3) * 0.2]]))} stroke="#DCEAF4" strokeWidth={0.3} opacity={0.6} />
        <P d={each(3, (i) => lid(a + 2 + i * 5, -HALF - 0.4, 0.03, 0.4, 8))} fill="#8AA8BC" opacity={0.25} />
      </g>
    )
  }
  if (s === 1) return <P d={each(4, (i) => lid(a + i * 4.4, -HALF - 0.3 - noise(a + i) * 0.3, 0.1, 0.3 + noise(a + i + 6) * 0.2, 9))} fill="#D8CCB0" opacity={0.3} />
  return null
}

/*
 * Passageiros: cabeça e ombros em algumas janelas, sorteados por carro; a roupa muda com a estação (casacos escuros no
 * inverno, camisas claras no verão). bays dá os vãos [a0, a1] e sill, a altura do peitoril. Um caminho por cor para o
 * carro inteiro: de perto leem-se as pessoas, de longe só um salpico quente atrás do vidro.
 */
const COATS = [
  ['#3A6A9A', '#C85A6A', '#6A8A4A', '#E0C060', '#8A7AB0'],
  ['#F0F0EA', '#E86A4A', '#4AA0C8', '#F2C81E', '#8ACA6A'],
  ['#8A4A2A', '#6A6A3A', '#2E3E5A', '#A8603A', '#4A3A30'],
  ['#2A2A30', '#5A1E22', '#1E2A3E', '#3A3A34', '#6A6A70'],
]

export function Riders({ k, bays, sill, seed, s }: { k: Kit; bays: [number, number][]; sill: number; seed: number; s: Season }) {
  const { face, ring } = shapes(k)
  const people = Array.from({ length: bays.length * 2 }, (_, i) => i).filter((i) => noise(seed + i) < 0.5).map((i) => {
    const [a0, a1] = bays[Math.floor(i / 2)]
    return { a: a0 + (a1 - a0) * (i % 2 ? 0.72 : 0.28) + (noise(seed + i + 50) - 0.5) * 2, up: sill + 0.3 + noise(seed + i + 90) * 0.14, n: Math.floor(noise(seed + i + 130) * 5) }
  })
  return (
    <g>
      {COATS[s].map((ink, n) => <P key={n} d={people.filter((p) => p.n === n).map((p) => face(p.a - 1.1, p.a + 1.1, sill, p.up - 0.04, -HALF - 0.005)).join('')} fill={ink} opacity={0.7} />)}
      <P d={people.map((p) => ring(p.a, p.up + 0.2, 0.15, -HALF - 0.007, 8)).join('')} fill="#D0A47C" opacity={0.8} />
      <P d={people.map((p) => face(p.a - 0.8, p.a + 0.8, p.up + 0.24, p.up + 0.38, -HALF - 0.009)).join('')} fill="#2A1E18" opacity={0.85} />
    </g>
  )
}

// Neve no teto em placas, com a borda que pinga em gelo pela calha do lado de cá.
export function RoofSnow({ k, spans, up, seed }: { k: Kit; spans: [number, number][]; up: number; seed: number }) {
  const { top, face, post } = shapes(k)
  return (
    <g>
      <P d={spans.map(([a0, a1]) => top(a0, a1, up + 0.03, -HALF + 0.12, HALF - 0.15)).join('')} fill={SNOW} opacity={0.88} />
      <P d={spans.map(([a0, a1]) => face(a0, a1, up - 0.06, up + 0.03, -HALF + 0.1)).join('')} fill={SNOW_SHADE} opacity={0.75} />
      <P d={spans.map(([a0, a1], j) => each(Math.round((a1 - a0) / 6), (i) => post(a0 + 2 + i * 6 + noise(seed + j * 30 + i) * 3, up - 0.06 - noise(seed + j * 30 + i + 9) * 0.3, up - 0.06, -HALF - 0.01))).join('')} stroke="#E4F0FA" strokeWidth={0.4} />
    </g>
  )
}

/*
 * Faísca no arco do pantógrafo, quando o fio está molhado de chuva ou com gelo: um clarão azulado curto que pisca de
 * tempos em tempos (fl-train-spark). head é o ponto de contato.
 */
// Sem estação (à noite) a faísca aparece sempre: no escuro se vê até a do tempo seco.
export function Spark({ k, head, s }: { k: Kit; head: P3; s?: Season }) {
  const c = k.at(head)
  if (c == null || s === 1 || s === 2) return null
  return (
    <g className="fl-train-spark" style={{ animationDelay: `${(-noise(head[0]) * 3).toFixed(2)}s` }}>
      <circle cx={c[0]} cy={c[1]} r={2.2} fill="#B8D8FF" opacity={0.5} />
      <circle cx={c[0]} cy={c[1]} r={0.9} fill="#FFFFFF" />
      <path d={`M${c[0] - 2.4} ${c[1]}L${c[0] + 2.4} ${c[1]}M${c[0]} ${c[1] - 2}L${c[0]} ${c[1] + 1.6}`} stroke="#E8F4FF" strokeWidth={0.35} />
    </g>
  )
}

/*
 * O lago e o Gitschen refletidos nos vidros da face de cá, de u0 a u1: a água turquesa embaixo e a montanha
 * cinza-azulada em cunha, deslocadas por janela (seed) porque cada vidro pega um pedaço da paisagem. bays são os vidros.
 */
const MIRROR_LAKE = ['#5EB4BC', '#4CB4C4', '#5AA8B4', '#7A9EAE']
const MIRROR_ROCK = ['#8A98AA', '#8E9AA8', '#8A96A8', '#C8D2DE']
export function Mirror({ k, bays, u0, u1, seed, s }: { k: Kit; bays: [number, number][]; u0: number; u1: number; seed: number; s: Season }) {
  const w = ([a0, a1]: [number, number], x: number, u: number): P3 => [a0 + (a1 - a0) * x, -HALF - 0.015, u0 + (u1 - u0) * u]
  const peak = (i: number) => 0.2 + noise(seed + i) * 0.6
  return (
    <g>
      <P d={bays.map((b) => k.poly([w(b, 0, 0), w(b, 1, 0), w(b, 1, 0.3), w(b, 0, 0.38)])).join('')} fill={MIRROR_LAKE[s]} opacity={0.22} />
      <P d={bays.map((b, i) => k.poly([w(b, 0, 0.38), w(b, 1, 0.3), w(b, 1, 0.42), w(b, Math.min(1, peak(i) + 0.35), 0.75), w(b, peak(i), 0.95), w(b, Math.max(0, peak(i) - 0.4), 0.6), w(b, 0, 0.5)])).join('')} fill={MIRROR_ROCK[s]} opacity={0.24} />
    </g>
  )
}

/*
 * O revisor, de pé no corredor com o uniforme azul-escuro, o quepe e a máquina de bilhetes, conferindo o bilhete do
 * passageiro sentado ao lado. Vai num só ponto do trem, entre os vãos a e a + 2.
 */
export function Conductor({ k, a, sill }: { k: Kit; a: number; sill: number }) {
  const { face, ring } = shapes(k)
  const side = -HALF + 0.2
  const head = sill + 0.85
  const w = (x: number, u: number): P3 => [a + x, side - 0.01, head + u]
  return (
    <g opacity={0.85}>
      <P d={face(a - 0.7, a + 0.7, sill, head - 0.1, side)} fill="#1E2A44" />
      <P d={face(a - 0.12, a + 0.12, sill + 0.2, head - 0.12, side - 0.005)} fill="#D8DCE4" />
      <P d={face(a + 0.3, a + 0.5, head - 0.4, head - 0.32, side - 0.006)} fill="#C8202A" />
      <P d={ring(a, head + 0.08, 0.16, side - 0.007, 8)} fill="#E0B890" />
      <P d={k.poly([w(-0.95, 0.18), w(0.95, 0.18), w(0.85, 0.3), w(-0.75, 0.32)])} fill="#141C30" />
      <P d={k.poly([w(-0.95, 0.18), w(-1.5, 0.15), w(-0.9, 0.22)])} fill="#0A0E18" />
      <P d={face(a - 0.5, a + 0.5, head + 0.23, head + 0.26, side - 0.008)} fill="#C8A040" />
      {/* O braço estendido com a máquina, a tela acesa e o bilhete na mão do passageiro. */}
      <P d={k.line([w(0.5, -0.45), w(1.6, -0.55)])} stroke="#1E2A44" strokeWidth={0.45} />
      <P d={face(a + 1.5, a + 2.1, head - 0.68, head - 0.45, side - 0.009)} fill="#2A2C30" />
      <P d={face(a + 1.6, a + 2.0, head - 0.6, head - 0.5, side - 0.01)} fill="#8AE0B8" />
      <P d={face(a + 2.4, a + 2.8, head - 0.75, head - 0.62, side - 0.01)} fill="#F4F0E4" />
    </g>
  )
}

// Ponto de uma placa da cabeceira: u de 0 (embaixo) a 1 (em cima) e v de -1 a 1 de lado a lado.
export type Plate = (u: number, v: number) => P3

/*
 * O tempo no para-brisa, por cima do vidro e por baixo dos limpadores: na primavera, a chuva que o vento do trem
 * empurra para cima em riscos inclinados, com gotas paradas e o leque limpo do limpador; no verão, os insetos
 * esmagados e o pó na borda de baixo; no outono, a névoa nos cantos e uma folha molhada presa; no inverno, a crosta de
 * gelo nas bordas, flocos grudados e o leque raspado pelo limpador.
 */
export function Weather({ k, at, s, seed }: { k: Kit; at: Plate; s: Season; seed: number }) {
  const quad = (u0: number, u1: number, v0: number, v1: number) => k.poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)])
  const dots = (n: number, r: number, from = 0.05, to = 0.9) =>
    Array.from({ length: n }, (_, i) => {
      const [u, v] = [from + noise(seed + i * 2) * (to - from), -0.92 + noise(seed + i * 2 + 1) * 1.84]
      return quad(u, u + r, v, v + r * 0.6)
    }).join('')
  // Leque do limpador: o arco que ele varre a partir do pé, à esquerda.
  const fan = k.poly([at(0.03, -0.55), at(0.62, -0.95), at(0.78, -0.4), at(0.62, 0.15), at(0.03, -0.45)])
  if (s === 0)
    return (
      <g>
        <P d={each(14, (i) => k.line([at(0.08 + noise(seed + i) * 0.8, -0.9 + noise(seed + i + 40) * 1.8), at(0.16 + noise(seed + i) * 0.8, -0.86 + noise(seed + i + 40) * 1.8)]))} stroke="#C8D8E8" strokeWidth={0.22} opacity={0.6} />
        <P d={dots(18, 0.025)} fill="#DCE8F4" opacity={0.7} />
        <P d={fan} fill="#FFFFFF" opacity={0.06} />
        <P d={k.line([at(0.03, -0.5), at(0.6, -0.95), at(0.78, -0.4), at(0.62, 0.15)])} stroke="#8A9AAA" strokeWidth={0.2} fill="none" opacity={0.5} />
      </g>
    )
  if (s === 1)
    return (
      <g>
        <P d={dots(12, 0.018)} fill="#2A2418" opacity={0.75} />
        <P d={dots(5, 0.03, 0.1, 0.5)} fill="#C8B040" opacity={0.5} />
        <P d={quad(0, 0.07, -1, 1)} fill="#B8A888" opacity={0.35} />
        <P d={fan} fill="#000000" opacity={0.05} />
      </g>
    )
  if (s === 2)
    return (
      <g>
        <P d={k.poly([at(0, -1), at(0.3, -1), at(0, -0.6)]) + k.poly([at(1, 1), at(0.7, 1), at(1, 0.55)]) + k.poly([at(0, 1), at(0.22, 1), at(0, 0.7)])} fill="#E8ECEE" opacity={0.3} />
        <P d={k.poly([at(0.08, 0.72), at(0.16, 0.82), at(0.12, 0.96), at(0.04, 0.88)])} fill="#B85A1E" opacity={0.9} />
        <P d={k.line([at(0.05, 0.86), at(0.14, 0.86)])} stroke="#6A2A0A" strokeWidth={0.2} />
        <P d={dots(8, 0.02)} fill="#DCE4E8" opacity={0.5} />
      </g>
    )
  return (
    <g>
      <P d={k.poly([at(0, -1), at(1, -1), at(1, -0.82), at(0.2, -0.88), at(0, -0.8)]) + k.poly([at(0, 1), at(1, 1), at(1, 0.82), at(0.25, 0.86), at(0, 0.8)])} fill="#E4EEF6" opacity={0.75} />
      <P d={k.poly([at(0, -0.8), at(0.14, -0.6), at(0.1, 0.2), at(0.16, 0.8), at(0, 0.8)])} fill="#E4EEF6" opacity={0.6} />
      <P d={k.poly([at(0.9, -0.82), at(1, -0.82), at(1, 0.82), at(0.92, 0.82), at(0.86, 0)])} fill="#E4EEF6" opacity={0.55} />
      <P d={dots(16, 0.03)} fill="#FFFFFF" opacity={0.85} />
      <P d={k.line([at(0.03, -0.5), at(0.6, -0.95), at(0.78, -0.4), at(0.62, 0.15)])} stroke="#F4F8FC" strokeWidth={0.35} fill="none" opacity={0.7} />
    </g>
  )
}

/*
 * Sujeira da cabeceira de baixo, a que bate de frente com a linha: lama em leque da primavera e do outono, insetos no
 * verão e o sal da estrada esbranquiçado no inverno, sempre mais forte embaixo e nas quinas.
 */
export function FrontDirt({ k, at, s, seed }: { k: Kit; at: Plate; s: Season; seed: number }) {
  const ink = ['#5A4A34', '#2A2418', '#4A3A24', '#E8ECEE'][s]
  const splat = Array.from({ length: s === 1 ? 14 : 9 }, (_, i) => {
    const [u, v] = [noise(seed + i * 3) ** 2 * 0.7, -0.95 + noise(seed + i * 3 + 1) * 1.9]
    const r = 0.02 + noise(seed + i * 3 + 2) * (s === 1 ? 0.015 : 0.05)
    return k.poly([at(u, v), at(u + r, v + r * 0.4), at(u + r * 0.5, v + r), at(u - r * 0.3, v + r * 0.5)])
  }).join('')
  // Fora do inverno é só um véu: a cabeceira tem de continuar da cor dela.
  const f = s === 3 ? 1 : 0.4
  return (
    <g>
      <P d={k.poly([at(0, -1), at(0.18, -1), at(0.1, -0.4), at(0.14, 0.4), at(0.18, 1), at(0, 1)])} fill={ink} opacity={0.45 * f} />
      <P d={k.poly([at(0, -1), at(0.45, -1), at(0.2, -0.8)]) + k.poly([at(0, 1), at(0.45, 1), at(0.2, 0.8)])} fill={ink} opacity={0.22 * f} />
      <P d={splat} fill={ink} opacity={0.55 * f} />
    </g>
  )
}

/* ------------------------------------------------------------ Noite ------------------------------------------------------------ */

export const WARM = '#FFD58A'
export const COLD = '#D4EAFF'

// Ponto de luz com o halo em três discos (borda macia sem gradiente) e o miolo claro.
export function Glow({ k, at, r, ink, core = '#FFFFFF' }: { k: Kit; at: P3; r: number; ink: string; core?: string }) {
  const c = k.at(at)
  if (c == null) return null
  return (
    <g>
      <circle cx={c[0]} cy={c[1]} r={r} fill={ink} opacity={0.18} />
      <circle cx={c[0]} cy={c[1]} r={r * 0.55} fill={ink} opacity={0.3} />
      <circle cx={c[0]} cy={c[1]} r={r * 0.25} fill={ink} opacity={0.55} />
      <circle cx={c[0]} cy={c[1]} r={Math.max(0.5, r * 0.09)} fill={core} />
    </g>
  )
}

/*
 * Faróis no escuro: o leque no lastro, mais forte que de dia, os dormentes e os trilhos pegando a luz em riscos, e o
 * halo grande de cada farol. Vai no trecho da frente, que alcança 30 px adiante da cabeceira.
 */
export function Headlamps({ k, lamps }: { k: Kit; lamps: P3[] }) {
  return (
    <g>
      <P d={k.poly([[-2.5, -1.1, 0.02], [-2.5, 1.1, 0.02], [-16, 2.3, 0.02], [-16, -2.3, 0.02]])} fill="#FFF4D8" opacity={0.42} />
      <P d={k.poly([[-16, -2.3, 0.02], [-16, 2.3, 0.02], [-30, 3.3, 0.02], [-30, -3.3, 0.02]])} fill="#FFF4D8" opacity={0.2} />
      <P d={each(8, (i) => k.line([[-4 - i * 3.3, -1.25, 0.04], [-4 - i * 3.3, 1.25, 0.04]]))} stroke="#FFF4D8" strokeWidth={0.6} opacity={0.3} />
      <P d={k.line([[-2, -0.72, 0.18], [-29, -0.72, 0.18]]) + k.line([[-2, 0.72, 0.18], [-29, 0.72, 0.18]])} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.8} />
      {lamps.map((p, i) => <Glow key={i} k={k} at={p} r={10} ink="#FFF4D8" />)}
    </g>
  )
}

/*
 * Janelas acesas de a0 a a1 e de u0 a u1, com a luz que cai delas no lastro e no talude do lado de cá. Uma ou outra
 * mais fraca (cortina baixada, lugar vazio), sorteada por seed.
 */
export function LitBays({ k, bays, u0, u1, ink, seed }: { k: Kit; bays: [number, number][]; u0: number; u1: number; ink: string; seed: number }) {
  const { face, top } = shapes(k)
  const dim = bays.filter((_, i) => noise(seed + i) < 0.2)
  return (
    <g>
      <P d={bays.map(([a0, a1]) => top(a0 + 1, a1, 0.01, -HALF - 2.6, -HALF - 0.2)).join('')} fill={ink} opacity={0.12} />
      <P d={bays.map(([a0, a1]) => face(a0, a1, u0, u1, -HALF - 0.01)).join('')} fill={ink} opacity={0.85} />
      <P d={dim.map(([a0, a1]) => face(a0, a1, u0, u1, -HALF - 0.02)).join('')} fill="#000000" opacity={0.35} />
      <P d={bays.map(([a0, a1]) => face(a0, a1, u1 - 0.12, u1, -HALF - 0.02)).join('')} fill="#FFFFFF" opacity={0.5} />
    </g>
  )
}
