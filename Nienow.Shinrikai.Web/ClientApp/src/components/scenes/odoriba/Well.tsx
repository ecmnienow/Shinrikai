import { blob, samples, useDef, type Pt } from '../../battle/art'
import { MOONLIGHT, type Scene } from './stage'

// Poço de balancim (hanetsurube) onde a casa lava os tenugui: a borda de tábuas com a armação em "井" (igeta), o poste
// de forquilha, a vara que pende do pivô com a pedra de contrapeso numa ponta e o balde (tsurube) na outra, erguido,
// e a tina (tarai) de lavar, com a lua refletida na água. A lua vem de trás, à direita: o alto e o lado direito de cada
// madeira acendem, a face de cá fica na penumbra e a sombra cai para a frente e para a esquerda.
const CURB = 'M398 287V273Q410 270 422 273V287Q410 290.6 398 287Z'
const MOUTH = 'M399.6 272.5Q410 269.4 420.4 272.5Q410 275 399.6 272.5Z'
const LIP = 'M398 273Q410 276.4 422 273'
const STAVES = 'M402 274.4V287.8M406 275V288.6M410.4 275.2V288.8M414.6 275V288.5M418.6 274.4V287.7'
const HOOPS = 'M398 278Q410 280.8 422 278M398 284Q410 287 422 284'
const IGETA = 'M393 271H427M393 274.4H427M400.6 267.4V278M419.4 267.4V278'
const POST = 'M436 291L433.4 230L429 222.4L431 221.2L434.4 226.6L437.4 220.6L439.4 221.6L436.4 230L438.8 291Z'
const POST_LIT = 'M438.4 290.6L436 230L438.8 222'
const GRAIN = 'M436.6 286Q436 270 435.4 256M437.4 274Q436.8 258 435 238M434.8 248l0.8 5'
const BEAM = 'M401.4 204.2L461.6 243L460.4 245.2L400.8 205.8Z'
const BEAM_LIT = 'M401.6 204.3L461.4 243'
const ROPE = 'M402 205V256'
const LASHING = 'M432.4 224.6l5 2.4M432 226l5 2.4M432.8 228.2l3.6 1.8'
const TSURUBE = 'M398.2 256H405.8L404.8 264.4H399.2Z'
const WEIGHT: Pt = [462, 249]
const TARAI = [440, 295, 13, 3.4]
const SHADOWS = 'M398 287Q410 291 422 287L408 296Q394 297 382 293ZM436 291h3L424 303h-3ZM427 297.4Q440 302 453 297.4L444 303Q428 304 418 300Z'

export function Well({ s, dawn }: Scene) {
  const def = useDef()
  const [tx, ty, trx, try_] = TARAI
  const [dark, mid, lit] = dawn ? ['#3E3024', '#6E563C', '#E0B888'] : ['#131722', '#2C2F3C', '#93A3C4']
  const shine = dawn ? 0.8 : 0.3 + MOONLIGHT[s] * 0.6
  return (
    <g fill="none" strokeLinecap="round">
      <defs>
        <linearGradient id={def.id('well-wood')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dark} />
          <stop offset=".6" stopColor={mid} />
          <stop offset=".92" stopColor={dawn ? '#9A7C58' : '#4E566E'} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
        <linearGradient id={def.id('well-water')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dawn ? '#7E90A8' : '#141C34'} />
          <stop offset="1" stopColor={dawn ? '#E8C4B0' : '#46588A'} />
        </linearGradient>
      </defs>
      <path d={SHADOWS} fill="#050912" opacity={dawn ? 0.24 : 0.5} />
      <path d={ROPE} stroke={dawn ? '#8A7450' : '#5A6076'} strokeWidth={0.5} />
      <path d={POST} fill={def.url('well-wood')} />
      <path d={GRAIN} stroke={dark} strokeWidth={0.4} />
      <path d={POST_LIT} stroke={lit} strokeWidth={0.5} opacity={shine * 0.8} />
      <path d={BEAM} fill={mid} />
      <path d={BEAM_LIT} stroke={lit} strokeWidth={0.6} opacity={shine} />
      <path d={LASHING} stroke={dawn ? '#B89C68' : '#6A7088'} strokeWidth={0.6} />
      <path d={blob(WEIGHT, 5, 4, 700, 0.3)} fill={dawn ? '#8A827C' : '#3A4258'} />
      <path d={blob([WEIGHT[0] + 0.8, WEIGHT[1] - 1.2], 3.4, 2.2, 700, 0.3)} fill={lit} opacity={shine * 0.5} />
      <path d={`M${WEIGHT[0] - 1} ${WEIGHT[1] - 4}L461 244M${WEIGHT[0] - 3} ${WEIGHT[1] - 2.6}q3 2 6 0.2`} stroke={dawn ? '#8A7450' : '#5A6076'} strokeWidth={0.6} />
      <path d={TSURUBE} fill={def.url('well-wood')} />
      <path d="M398.6 258.6H405.4M399 262H405M400.6 256.4V264M403.2 256.4V264" stroke={dark} strokeWidth={0.35} />
      <path d="M398.2 256H405.8" stroke={lit} strokeWidth={0.5} opacity={shine} />
      <path d={CURB} fill={def.url('well-wood')} />
      <path d={STAVES} stroke={dark} strokeWidth={0.4} />
      <path d={HOOPS} stroke={dark} strokeWidth={1} />
      <path d={HOOPS} stroke={lit} strokeWidth={0.3} opacity={shine * 0.5} transform="translate(0 -0.6)" />
      <path d={MOUTH} fill="#04060C" />
      <path d={LIP} stroke={lit} strokeWidth={0.4} opacity={shine * 0.6} />
      <path d={IGETA} stroke={dark} strokeWidth={2.2} strokeLinecap="square" transform="translate(0 0.7)" />
      <path d={IGETA} stroke={mid} strokeWidth={1.8} strokeLinecap="square" />
      <path d={IGETA} stroke={lit} strokeWidth={0.5} opacity={shine} transform="translate(0.2 -0.8)" />
      {/* Musgo na madeira que nunca seca, e o capim que cresce no pé do poço. */}
      <path d={blob([401, 286.4], 3, 1.6, 720, 0.6) + blob([417, 287.6], 4, 1.4, 740, 0.6)} fill={dawn ? '#6E7A3C' : '#26403E'} opacity={0.8} />
      <path d={samples(15).map((u, k) => `M${396 + u * 28} ${289 + Math.sin(u * 3.1) * 1.4}q${(k % 3) - 1} -2 ${((k * 7) % 5) - 2} ${-3 - (k % 4)}`).join('')} stroke={dawn ? '#7E8240' : '#3C5662'} strokeWidth={0.45} />
      {/* Tina com a água da lavagem. */}
      <path d={`M${tx - trx} ${ty}V${ty + 2.4}Q${tx} ${ty + 6.6} ${tx + trx} ${ty + 2.4}V${ty}Z`} fill={def.url('well-wood')} />
      <ellipse cx={tx} cy={ty} rx={trx} ry={try_} fill={mid} />
      <ellipse cx={tx} cy={ty - 0.1} rx={trx - 1.4} ry={try_ - 0.8} fill={def.url('well-water')} />
      <path d={`M${tx - trx + 0.6} ${ty - 1}Q${tx} ${ty - 5.2} ${tx + trx - 0.6} ${ty - 1}`} stroke={lit} strokeWidth={0.4} opacity={shine} />
      <path d={`M${tx - trx} ${ty + 1.6}Q${tx} ${ty + 5.4} ${tx + trx} ${ty + 1.6}`} stroke={dark} strokeWidth={0.6} />
      <path d={`M${tx - 9} ${ty + 0.4}q4 1 8 0.6M${tx - 6} ${ty - 1}q3 0.6 6 0.2`} stroke={lit} strokeWidth={0.25} opacity={shine * 0.6} />
    </g>
  )
}

/** A lua na tina: treme quando a roda se assusta. */
export const Ripple = () => (
  <g>
    <ellipse className="odo-ripple" cx={TARAI[0] + 3} cy={TARAI[1] - 0.2} rx="2.6" ry="0.7" fill="#FFF6DC" opacity={0.8} />
    <path className="odo-ripple" d={`M${TARAI[0] - 1} ${TARAI[1] + 0.9}h8M${TARAI[0] + 1} ${TARAI[1] + 1.7}h4`} stroke="#F4ECD0" strokeWidth={0.3} strokeLinecap="round" />
  </g>
)
