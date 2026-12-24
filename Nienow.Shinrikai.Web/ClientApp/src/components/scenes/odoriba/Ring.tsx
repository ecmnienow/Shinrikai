import type { CSSProperties } from 'react'
import { num, shade, useDef, type Pt } from '../../battle/art'
import { MOON, MOONLIGHT, type Scene } from './stage'

// Roda de gatos dançando sob a lua: posição dos pés, escala, atraso do passo e a faixa em que cada um foge.
const RING = [[488, 262, 0.9, 0, 1], [516, 258, 0.78, 0.35, 3], [552, 257, 0.74, 0.7, 2], [584, 260, 0.8, 0.15, 1], [602, 267, 0.95, 0.55, 2], [528, 270, 1, 0.85, 4]]
const LEFT = [6, 4, 2, 1, 0]
// Gatinho dançando de pé, de frente, com os pés na origem: pernas, tronco, cabeça com as orelhas e a cauda em gancho;
// os braços vão à parte (odo-arm), um acenando e o outro descendo, como no neko-odori.
const LEGS = 'M-4.2 0L-3.4 -8H-0.6L-1 0ZM4.2 0L3.4 -8H0.6L1 0Z'
const TORSO = 'M-3.6 -7Q-6 -12 -5 -17Q-4.6 -21.6 -2 -23H2Q4.6 -21.6 5 -17Q6 -12 3.6 -7Z'
const HEAD = 'M-4.2 -23.4Q-5.4 -27 -4.4 -30.2L-5.2 -34.4L-2 -31.4Q0 -32.2 2 -31.4L5.2 -34.4L4.4 -30.2Q5.4 -27 4.2 -23.4Q0 -21 -4.2 -23.4Z'
const BODY = LEGS + TORSO + HEAD
const INNER_EARS = 'M-4.4 -31.2L-4.8 -33.4L-3 -31.8ZM4.4 -31.2L4.8 -33.4L3 -31.8Z'
// Cauda cheia na raiz, em gancho; as listras do tigrado e do saba a atravessam.
const DANCER_TAIL = 'M2.4 -10.4C8 -11.6 11 -13.6 11 -18.4C11 -22 9.6 -23.6 7.6 -24.2Q6.4 -25.4 7.8 -26.2C11.4 -25.8 13.4 -23 13.3 -18.2C13.2 -12 9 -8.2 3 -7.4Z'
const TAIL_STRIPES = 'M6.4 -11.2l1.2 2.8M8.8 -12.8l2.2 1.8M10.2 -15.2l2.6 0.8M10.8 -18l2.4 -0.2M10.4 -21l2.2 -1M9 -23.4l1 -1.8'
const SHOULDER = 3.8
// Braço que afina para o pulso e a pata aberta, com as almofadas para a frente, como na pose do maneki.
const ARM = (side: number) => `M${side * -1.5} 0.6C${side * 0.6} -2.4 ${side * 3} -3.6 ${side * 3.7} -8.4L${side * 5.9} -8C${side * 5.8} -3.8 ${side * 4} 0.6 ${side * 0.4} 2.2Z`
const PAW = 'M-1.9 0.2C-2 -1.5 -1.5 -2.5 -0.9 -2.3Q-0.5 -3 0 -2.9Q0.5 -3 0.9 -2.3C1.5 -2.5 2 -1.5 1.9 0.2C1.7 1.6 -1.7 1.6 -1.9 0.2Z'
const PADS = 'M0 -0.7C0.7 -0.6 1 0.1 0.7 0.5Q0 0.3 -0.7 0.5C-1 0.1 -0.7 -0.6 0 -0.7ZM-1.3 -1.2h.1v.5h-.1ZM-0.4 -1.9h.1v.5h-.1ZM0.5 -1.9h.1v.5h-.1ZM1.3 -1.2h.1v.5h-.1Z'
const CHEEKS = 'M-4.6 -26L-6.4 -25.2L-5 -24.8L-6 -23.4L-4 -23.6L-4.2 -22.2L-2.6 -22.8ZM4.6 -26L6.4 -25.2L5 -24.8L6 -23.4L4 -23.6L4.2 -22.2L2.6 -22.8Z'
// Marcas das pelagens: o rosto e o peito brancos do hachiware (o "V" invertido entre os olhos), as manchas da mike,
// as listras do tigrado e as meias brancas.
const WHITE_FACE = 'M-3.4 -23.6Q-1.4 -26 -0.6 -30.4H0.6Q1.4 -26 3.4 -23.6Q0 -21.8 -3.4 -23.6Z'
const BIB = 'M-2.6 -22Q0 -20 2.6 -22Q3.4 -16 0 -11Q-3.4 -16 -2.6 -22Z'
const SOCKS = 'M-4.2 0L-4 -2.4H-0.8L-1 0ZM4.2 0L4 -2.4H0.8L1 0Z'
const PATCH_ORANGE = 'M-4.8 -17Q-2 -20.6 1 -16Q0 -11.6 -4.4 -11.4ZM-4.2 -30.2Q-2.2 -32.6 -1 -28.2Q-3 -26 -4.8 -27Z'
const PATCH_BLACK = 'M1.6 -22Q4.8 -21.4 4.9 -15.6Q3 -14.6 1.8 -18ZM2.4 -30.6Q4.4 -31.6 4.8 -28.6Q3.4 -27.4 2.2 -28.4Z'
const TABBY = 'M-4.8 -15.4h3M-5 -12.4h3.4M1.6 -15.4h3.2M1.8 -12.4h2.9M-1.2 -30.4l1.2 2l1.2 -2M-4.4 -26.6h1.8M2.6 -26.6h1.8'
const DANCER_EYES: Pt[] = [[-1.7, -26.8], [1.7, -26.8]]
type Coat = { fur: string; ears?: string; patches?: boolean; stripe?: string; face?: boolean; bib?: boolean; socks?: boolean }
// Chatora, kuro, mike, saba, hachiware e shiro, na ordem da roda.
const COATS: Coat[] = [
  { fur: '#C47A3C', stripe: '#7A4018', bib: true },
  { fur: '#1C1816' },
  { fur: '#ECE6DA', ears: '#D89A94', patches: true },
  { fur: '#7E7E7A', stripe: '#34342F' },
  { fur: '#1E1A18', face: true, bib: true, socks: true },
  { fur: '#E6E2DA', ears: '#D89A94' },
]
// Tenugui de cada um, amarrado na cabeça (hokkamuri) com o nó do lado: a cor do pano e o desenho tingido nele.
const CLOTH = 'M-5 -31.6Q0 -35.6 5 -31.6L5.2 -28.4Q0 -30.8 -5.2 -28.4Z'
const CLOTH_KNOT = 'M4.8 -29.4L8 -27.4L7.4 -26L4.6 -27.8Z'
const CLOTH_DOTS: Pt[] = [[-3, -31.2], [-1, -32.8], [1, -31.6], [3, -32.2], [-2.2, -29.8], [2.2, -30]]
const CLOTH_STRIPES = 'M-3 -32.7V-29.4M-1 -33.4V-29.8M1 -33.4V-29.8M3 -32.7V-29.4'
// Dobras do pano puxado para o nó, e a barra dele rente aos olhos.
const CLOTH_FOLDS = 'M5 -29.6Q1.6 -31.4 -2 -31.2M5 -30.2Q2.8 -32.4 0.4 -32.8M-4.8 -29.2Q0 -31.4 4.8 -29.2'
const CLOTH_CROSS = 'M-5 -31.2H5'
type Cloth = { cloth: string; ink: string; kind: 'dots' | 'stripes' | 'plain' | 'check' }
const CLOTHS: Cloth[] = [
  { cloth: '#2E4A7A', ink: '#E8E4D8', kind: 'dots' },
  { cloth: '#E8E4D8', ink: '#3A5A8A', kind: 'stripes' },
  { cloth: '#E8E4D8', ink: '#E8E4D8', kind: 'plain' },
  { cloth: '#A83A2E', ink: '#E8D8C8', kind: 'check' },
  { cloth: '#2E4A7A', ink: '#E8E4D8', kind: 'stripes' },
  { cloth: '#5A6A3A', ink: '#E8E4D8', kind: 'dots' },
]
// Sombra de cada dançarino: a lua está atrás da roda, então ela vem para a frente e abre para os lados a partir da vertical
// da lua, como a da nekomata.
const shadowOf = (x: number) => `matrix(1 0 ${num((MOON[0] - x) * 0.012)} -0.3 0 0)`
// Luar de trás: a beira do alto da cabeça, das orelhas, dos ombros e da cauda.
const RIM = 'M4.8 -18Q5.4 -14.4 4.7 -10.6M-4.7 -18Q-5.2 -15.4 -4.9 -13M-4.8 -33.6L-2.4 -31.4M4.8 -33.6L2.4 -31.4M4.7 -28Q4.9 -26 4.1 -24M8 -25.7C11 -25.2 12.9 -22.6 12.9 -18.6Q12.8 -14.4 10.4 -11.6'
// Pelo: a virilha, a dobra das pernas e o queixo na penumbra, e uns fios soltos na barriga.
const CREASES = 'M0 -8.4V-0.6M-3.6 -22.6Q0 -20.6 3.6 -22.6M-2.6 -9.4Q0 -7.6 2.6 -9.4'
const FLUFF = 'M-3.6 -14l-0.8 1.4M-2.6 -11.6l-0.6 1.4M3.4 -14l0.8 1.4M2.6 -11.6l0.6 1.4M-1 -10.4l-0.2 1.2M1 -10.4l0.2 1.2M-3 -18.6l-0.8 1.2M3 -18.6l0.8 1.2'
const PAWS = 'M-3.4 -0.5V-1.6M-2.4 -0.4V-1.6M2.4 -0.4V-1.6M3.4 -0.5V-1.6'
// Bigodes de cada gatinho, três de cada lado do focinho.
const DANCER_WHISKERS = 'M-1.4 -25.4l-4 -0.8M-1.4 -24.8l-4 0.4M-1.4 -24.4l-3.4 1.4M1.4 -25.4l4 -0.8M1.4 -24.8l4 0.4M1.4 -24.4l3.4 1.4'
// O tenugui que cada gato que fugiu deixou cair no capim, dobrado e torto, ao lado de onde dançava.
const DROPPED = 'M0 0Q4 -2.4 9 -1Q10 1 8 2.4Q3 3 -0.6 1.6Z'
const DROPPED_FOLD = 'M2 -0.8Q4 0.4 7.6 0'

// Um gatinho da roda, com a pelagem e o tenugui dele; os pés na origem.
function Dancer({ coat, cloth, delay, light }: { coat: Coat; cloth: Cloth; delay: number; light: number }) {
  const def = useDef()
  const fur = shade(coat.fur, 0.8)
  const white = shade('#ECE6DA', 0.8)
  return (
    <g>
      <path d={DANCER_TAIL} fill={fur} />
      {coat.stripe && <path d={TAIL_STRIPES} fill="none" stroke={shade(coat.stripe, 0.8)} strokeWidth={1.1} />}
      <path d={CHEEKS} fill={shade(fur, 0.86)} />
      <path d={BODY} fill={fur} />
      <g>
        {coat.patches && (
          <g>
            <path d={PATCH_ORANGE} fill={shade('#C87A36', 0.8)} />
            <path d={PATCH_BLACK} fill={shade('#1E1A18', 0.8)} />
          </g>
        )}
        {coat.stripe && <path d={TABBY} fill="none" stroke={shade(coat.stripe, 0.8)} strokeWidth={0.8} strokeLinecap="round" />}
        {coat.face && <path d={WHITE_FACE} fill={white} />}
        {coat.bib && <path d={BIB} fill={white} />}
        {coat.socks && <path d={SOCKS} fill={white} />}
      </g>
      <path d={INNER_EARS} fill={shade(coat.ears ?? '#8A5A58', 0.7)} />
      <path d={FLUFF} stroke={white} strokeWidth={0.25} strokeLinecap="round" opacity={0.4} />
      <path d={CREASES} fill="none" stroke="#0A1024" strokeWidth={0.6} strokeLinecap="round" opacity={0.35} />
      <path d={PAWS} stroke="#0A1024" strokeWidth={0.25} opacity={0.6} />
      <path d={BODY + DANCER_TAIL} fill={def.url('ring-shade')} />
      <path d={RIM} fill="none" stroke="#E4ECFF" strokeWidth={0.4} strokeLinecap="round" opacity={0.12 + light * 0.4} />
      {DANCER_EYES.map(([x, y]) => <path key={x} d={`M${x - 0.8} ${y}q0.8 -1 1.6 0q-0.8 0.8 -1.6 0Z`} fill="#F0DC6A" />)}
      <path d="M-0.6 -25.2h1.2l-0.6 0.8Z" fill="#C88A84" />
      <path d={DANCER_WHISKERS} fill="none" stroke="#E8E4D8" strokeWidth={0.25} opacity={0.7} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * SHOULDER} -20)`}>
          <g className="odo-arm" style={{ '--d': delay, '--side': side } as CSSProperties}>
            <path d={ARM(side)} fill={fur} stroke={shade(fur, 0.6)} strokeWidth={0.3} />
            {coat.stripe && <path d={`M${side * 1.6} -1.2l${side * 1.6} 1.4M${side * 3} -3.6l${side * 1.9} 0.7`} stroke={shade(coat.stripe, 0.8)} strokeWidth={0.7} strokeLinecap="round" />}
            <g transform={`translate(${side * 4.9} -8.6) rotate(${side * 12})`}>
              <path d={PAW} fill={coat.socks || coat.bib ? white : fur} stroke={shade(fur, 0.6)} strokeWidth={0.25} />
              <path d={PADS} fill="#C08078" stroke="#C08078" strokeWidth={0.35} strokeLinejoin="round" />
              <path d="M-1.4 -2.2Q0 -3.4 1.4 -2.2" fill="none" stroke="#E4ECFF" strokeWidth={0.35} strokeLinecap="round" opacity={0.15 + light * 0.45} />
            </g>
          </g>
        </g>
      ))}
      <path d={CLOTH} fill={shade(cloth.cloth, 0.85)} />
      <g opacity={0.85}>
        {cloth.kind === 'dots' && CLOTH_DOTS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.4" fill={cloth.ink} />)}
        {(cloth.kind === 'stripes' || cloth.kind === 'check') && <path d={CLOTH_STRIPES} stroke={cloth.ink} strokeWidth={0.5} />}
        {cloth.kind === 'check' && <path d={CLOTH_CROSS} stroke={cloth.ink} strokeWidth={0.5} />}
      </g>
      <path d={CLOTH_FOLDS} fill="none" stroke="#0A1024" strokeWidth={0.35} opacity={0.4} />
      <path d="M-4.6 -31.7Q0 -35.2 4.6 -31.7" fill="none" stroke="#E4ECFF" strokeWidth={0.45} strokeLinecap="round" opacity={0.15 + light * 0.5} />
      <g className="odo-knot" style={{ '--d': delay } as CSSProperties}>
        <path d={CLOTH_KNOT} fill={shade(cloth.cloth, 0.85)} />
      </g>
    </g>
  )
}

// A roda de gatos do Odoriba: dançam de pé com o tenugui na cabeça; a cada faixa um ou dois fogem para o mato.
export function Ring({ s }: Scene) {
  const def = useDef()
  return (
    <g>
      <defs>
        {/* O gato dança de costas para a lua: a frente escurece do peito para os pés. */}
        <linearGradient id={def.id('ring-shade')} gradientUnits="userSpaceOnUse" x1="0" y1="-34" x2="0" y2="0">
          <stop offset="0" stopColor="#8EA2D8" stopOpacity={0.12} />
          <stop offset=".4" stopColor="#1A2450" stopOpacity={0.2} />
          <stop offset="1" stopColor="#0A1030" stopOpacity={0.5} />
        </linearGradient>
        <radialGradient id={def.id('ring-contact')}>
          <stop offset="0" stopColor="#04060C" stopOpacity={0.7} />
          <stop offset="1" stopColor="#04060C" stopOpacity={0} />
        </radialGradient>
      </defs>
      {RING.map(([x, y, , , flee], i) => flee < s && (
        <g key={i} transform={`translate(${x + 3} ${y + 1}) rotate(${(i % 3) * 14 - 10})`}>
          <path d={DROPPED} fill="#04060C" opacity={0.4} transform="translate(-0.4 1.2)" />
          <path d={DROPPED} fill={shade(CLOTHS[i].cloth, 0.75)} />
          <path d="M0.4 -0.4Q4 -2.2 8.6 -0.9" fill="none" stroke="#E4ECFF" strokeWidth={0.4} strokeLinecap="round" opacity={0.5} />
          <path d={DROPPED_FOLD} fill="none" stroke="#0E0E12" strokeWidth={0.4} opacity={0.5} />
        </g>
      ))}
      {RING.map(([x, y, k, delay, flee], i) => {
        const gone = i >= LEFT[s]
        if (gone && flee !== s) return null
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
            {/* A sombra fica no chão, sem balançar com ele. */}
            {!gone && (
              <g fill="#060A16">
                <path d={BODY + DANCER_TAIL} transform={shadowOf(x)} opacity={0.12 + MOONLIGHT[s] * 0.3} />
                <ellipse rx="6.4" ry="1.6" fill={def.url('ring-contact')} />
              </g>
            )}
            <g className={gone ? 'odo-flee' : 'odo-dancer'} style={{ '--d': delay } as CSSProperties}>
              <Dancer coat={COATS[i]} cloth={CLOTHS[i]} delay={delay} light={MOONLIGHT[s]} />
            </g>
          </g>
        )
      })}
    </g>
  )
}
