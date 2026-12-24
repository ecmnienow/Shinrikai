import type { CSSProperties } from 'react'
import { noise, num, samples, useDef } from '../../battle/art'
import { type Scene } from './stage'

// Casas da estação de Totsuka na beira da estrada, atrás do varal: x, largura, altura da parede, altura do telhado e
// se a cumeeira é de frente (tsumairi) ou de lado (hirairi). As de chaminé de fumaça (kemuridashi) mostram onde fica o
// fogão; a janela de cada uma acende quando a estação acorda.
const HOUSES = [[198, 22, 10, 7, 0], [220, 16, 12, 9, 1], [246, 26, 9, 6, 0], [272, 16, 11, 8, 1], [290, 24, 10, 7, 0], [314, 20, 9, 6, 1]]
const VENTS = [0, 2, 4]
// Quantas janelas da estação estão acesas em cada faixa (a isca é antes de qualquer barulho).
const TOWN_LIT = [0, 1, 3, 6, 0]
// Totsuka era o primeiro pernoite de quem saía de Edo, cheia de hospedarias (hatago): a da terceira casa tem as
// lanternas do beiral e o andon de pé à porta com "御宿" (hospedagem); as portas de correr de madeira (amado) ficam
// fechadas à noite e se abrem no amanhecer.
const HATAGO = 2
const HATAGO_LAMPS = [252, 266]
const AMADO = (x: number, w: number, top: number) => Array.from({ length: Math.floor(w / 4) }, (_, k) => `M${x + 1 + k * 4} ${top + 7}V239`).join('')
// Vizinho que espia pela janela entreaberta a partir de 25%: cabeça e ombro em silhueta contra a luz.
const PEEKER = 'M0 0Q-0.6 -3 1.4 -3.6Q3.4 -3.4 3 -0.6L4 1.6H-1Z'
// Torre de vigia de incêndio (hinomi-yagura) da estação, com a escada, o telhadinho e o sino de alarme (hanshō).
const YAGURA_LEGS = 'M231 240L234 190M243 240L240 190'
const YAGURA_BRACES = 'M232 228L242 216M242 228L232 216M233 214L241 202M241 214L233 202'
const YAGURA_LADDER = 'M236 240V190M238.6 240V190' + Array.from({ length: 10 }, (_, k) => `M236 ${237 - k * 5}H238.6`).join('')
const YAGURA_ROOF = 'M229 186L237 178.6L245 186Z'
const HANSHO = 'M235.4 186.4Q237 185 238.6 186.4V189.6H235.4Z'
// O vigia (bannin) que sobe na torre a 25% para ver de onde vem o barulho, e o martelo do sino pendurado.
const BANNIN = 'M239.6 190L240 184.6Q239 183.6 239.4 182Q240.4 180.8 241.6 181.6Q242.4 183 241.6 184.4L242.2 190Z'
const HAMMER = 'M233 186.4L234.6 190M232.4 189.6h2.6'
// Plaquinhas dos grupos de romeiros (kō) penduradas no beiral da hospedagem que os acolhe, como no Totsuka do
// Tōkaidō de Hiroshige.
const KO_BOARDS = [0, 1, 2, 3, 4]

// Contornos de cada casa: a parede, o telhado, a água dele que a lua acende (a de cá da cumeeira) e as fiadas de palha.
const BUILT = HOUSES.map(([x, w, h, rh, front]) => {
  const [top, ridge, mid] = [240 - h, 240 - h - rh, x + w / 2]
  return {
    x, w, top, ridge,
    wall: `M${x} ${top}H${x + w}V240H${x}Z`,
    eave: `M${x} ${top}H${x + w}V${top + 2}H${x}Z`,
    roof: front ? `M${x - 2} ${top}L${mid} ${ridge}L${x + w + 2} ${top}Z` : `M${x - 2} ${top}H${x + w + 2}L${x + w - 2} ${ridge}H${x + 2}Z`,
    slope: front ? `M${mid} ${ridge}L${x + w + 2} ${top}L${x + w - 1} ${top}L${mid - 1.6} ${ridge + 1.6}Z` : `M${x + 2} ${ridge}H${x + w - 2}L${x + w - 1} ${ridge + 2}H${x + 1}Z`,
    straw: samples(Math.floor(w / 1.6)).map((u, k) => `M${num(front ? mid + (u - 0.5) * 2 : x + 2 + u * (w - 4))} ${num(ridge + 1.4)}L${num(x - 1 + u * (w + 2))} ${num(top - 0.4 - noise(k + x) * 1.6)}`).join(''),
  }
})
const all = (part: 'wall' | 'eave' | 'roof' | 'slope' | 'straw') => BUILT.map((b) => b[part]).join('')
const windowOf = ({ x, w, top }: (typeof BUILT)[number]) => `M${num(x + w * 0.3)} ${top + 3}h${num(w * 0.34)}v3.4h${num(-w * 0.34)}Z`

/** As casas da estação e a torre, dormindo. */
export function Town({ dawn }: Scene) {
  const def = useDef()
  const wood = dawn ? '#2E2420' : '#0F131F'
  const hatago = BUILT[HATAGO]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('town-wall')} gradientUnits="userSpaceOnUse" x1="0" y1="228" x2="0" y2="240">
          <stop offset="0" stopColor={dawn ? '#4A3A32' : '#161B2A'} />
          <stop offset="1" stopColor={dawn ? '#6E5A4C' : '#232B40'} />
        </linearGradient>
        <linearGradient id={def.id('town-roof')} gradientUnits="userSpaceOnUse" x1="0" y1="218" x2="0" y2="233">
          <stop offset="0" stopColor={dawn ? '#8A7468' : '#4A5676'} />
          <stop offset="1" stopColor={dawn ? '#4A3E3C' : '#1C2338'} />
        </linearGradient>
      </defs>
      <g fill="none" stroke={wood} strokeLinecap="round">
        <path d={YAGURA_LEGS} strokeWidth={1.6} />
        <path d={YAGURA_BRACES} strokeWidth={0.7} />
        <path d={YAGURA_LADDER} strokeWidth={0.6} />
        {/* O luar na perna e na aba da direita da torre. */}
        <path d="M243.5 240L240.6 191M242 216l-1.6 -2M237.4 179L244.6 185.6" stroke={dawn ? '#E0A884' : '#8496C4'} strokeWidth={0.4} opacity={0.7} />
      </g>
      <path d={`M230 190H245V192H230Z${YAGURA_ROOF}`} fill={wood} />
      <path d="M237 178.6L245 186H241.4L236.4 179.4Z" fill={dawn ? '#8A6A5C' : '#33405F'} />
      <path d={HANSHO} fill={dawn ? '#6A6048' : '#3A4356'} stroke={dawn ? '#C8B080' : '#8A98B4'} strokeWidth={0.3} />
      <path d={HAMMER} stroke={wood} strokeWidth={0.5} />
      <path d={all('wall')} fill={def.url('town-wall')} />
      <path d={BUILT.map(({ x, w, top }) => AMADO(x, w, top)).join('')} stroke={dawn ? '#1A1210' : '#0B0E18'} strokeWidth={dawn ? 2.4 : 0.5} />
      <path d={all('eave')} fill="#04060C" opacity={0.5} />
      <path d={all('roof')} fill={def.url('town-roof')} />
      <path d={all('straw')} stroke={dawn ? '#2E2624' : '#0E1322'} strokeWidth={0.3} opacity={0.6} />
      <path d={all('slope')} fill={dawn ? '#E8B898' : '#8E9ECA'} opacity={0.42} />
      <path d={VENTS.map((i) => `M${num(BUILT[i].x + BUILT[i].w * 0.6)} ${BUILT[i].ridge - 2}h3v2.4h-3Z`).join('')} fill={dawn ? '#5A4A44' : '#2A3450'} />
      <path d={BUILT.map(windowOf).join('')} fill={dawn ? '#1E1614' : '#080A12'} />
      <path d={HATAGO_LAMPS.map((x) => `M${x} ${hatago.top}v1.4`).join('')} stroke="#141010" strokeWidth={0.4} />
      {HATAGO_LAMPS.map((x) => <ellipse key={x} cx={x} cy={hatago.top + 3.2} rx="1.6" ry="2.2" fill={dawn ? '#C8B898' : '#F4B860'} />)}
      <path d={KO_BOARDS.map((k) => `M${num(hatago.x + 1.6 + k * 2)} ${num(hatago.top + 0.6)}h1.4v2.6h-1.4Z`).join('')} fill="#B8A87C" opacity={dawn ? 0.9 : 0.5} />
      <path d={`M${hatago.x + 10} 233.4h3.4v6.6h-3.4Z`} fill={dawn ? '#D8CCB0' : '#F0D8A0'} stroke="#2A1E14" strokeWidth={0.3} />
      {['御', '宿'].map((c, k) => <text key={c} x={hatago.x + 11.7} y={236.2 + k * 2.6} fontSize="2.2" textAnchor="middle" fill="#2A1E14" fontFamily="serif">{c}</text>)}
    </g>
  )
}

/** A estação acordando janela por janela com o barulho da roda, e a fumaça das cozinhas no amanhecer. */
export function TownLife({ s, lure, dawn }: Scene) {
  const def = useDef()
  const lit = BUILT.slice(0, lure ? 0 : TOWN_LIT[s])
  const [hatago, peeking] = [BUILT[HATAGO], BUILT[1]]
  return (
    <g>
      {s === 3 && <path d={BANNIN} fill="#14100E" />}
      {/* O vigia bate o sino em toques espaçados (o aviso de que não é fogo perto), e o som sai em ondas. */}
      {s === 3 && [0, 1, 2].map((i) => (
        <path key={i} className="odo-crow" d={`M${231.4 - i * 2.4} ${185 - i}q-2 3 0 6M${242.6 + i * 2.4} ${185 - i}q2 3 0 6`} fill="none" stroke="#E8DCC0" strokeWidth={0.4} style={{ '--i': i } as CSSProperties} />
      ))}
      {!dawn && HATAGO_LAMPS.map((x) => <circle key={x} cx={x} cy={hatago.top + 3.2} r="6" fill={def.url('odo-lamp')} />)}
      {lit.map((b) => (
        <g key={b.x}>
          <path className="odo-window" d={windowOf(b)} fill="#FFC468" />
          <circle cx={b.x + b.w * 0.47} cy={b.top + 4.6} r="8" fill={def.url('odo-lamp')} />
          {/* A luz da janela no chão da estrada. */}
          <ellipse cx={b.x + b.w * 0.44} cy="243" rx={b.w * 0.34} ry="1.6" fill="#FFB050" opacity={0.14} />
        </g>
      ))}
      {s === 3 && <path d={PEEKER} transform={`translate(${num(peeking.x + peeking.w * 0.36)} ${num(peeking.top + 6.4)}) scale(0.9)`} fill="#120E0C" />}
      {dawn && VENTS.map((i) => (
        <path key={i} className="odo-smoke" d={`M${num(BUILT[i].x + BUILT[i].w * 0.6 + 1.5)} ${BUILT[i].ridge - 3}q-3 -6 1 -12q4 -6 0 -14`} fill="none" stroke="#C8C0B8" strokeWidth={2.4} strokeLinecap="round" opacity={0.5} style={{ '--i': i } as CSSProperties} />
      ))}
    </g>
  )
}
