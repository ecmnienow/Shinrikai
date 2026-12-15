import type { CSSProperties } from 'react'
import { blob, noise, num, pt, samples, STILL, type Pt } from './art'
import { Layer } from './Graveyard'

/**
 * Rethra (Riedegost), o santuário dos rédaros às margens do lago, como Thietmar de Merseburg o descreve (Crônica, VI,
 * 23–25): a fortaleza de três portões no meio de uma grande floresta, o templo de madeira assentado sobre chifres de
 * animais, com as paredes de fora entalhadas de figuras de deuses, e o lago de onde, antes de uma guerra longa, sai um
 * javali de presas brancas para chafurdar na lama. Diante dele, no bosque sagrado, ídolos de madeira, crânios de auroque
 * em estacas, as lanças cruzadas fincadas no chão por onde se leva o cavalo sagrado para tirar a sorte, e as fogueiras
 * dos sacerdotes. É ali que o Zirnitra, o dragão negro da feitiçaria, anda. Desperto, a bruxaria dele tinge de violeta
 * o céu e as fogueiras, cada vez mais à medida que se machuca, e a partir de 50% o javali agourento aparece no lago;
 * derrotado, a magia se desfaz, as fogueiras viram brasa e a aurora clareia o céu. Calmo (calm, na isca do ídolo), as
 * fogueiras ardem laranja e a noite é só de lua. As camadas correm em parallax (Layer).
 */
const W = 680
const HORIZON = 200
const SHORE = '#0C0A12'
const TIMBER = '#1E1612'
const TIMBER_LIT = '#3A2A20'
const OAK = '#0A0910'
const GROUND = '#100D12'

// Brilho da bruxaria no céu e nas nuvens, por faixa; na derrota some.
const SORCERY = [0.4, 0.55, 0.75, 0.95, 0]
// Fagulhas violeta subindo das fogueiras, por faixa.
const WISPS_BY = [6, 9, 12, 16, 0]

// Margem de cá do lago, onde fica a fortaleza: ondula com período W, para as duas cópias emendarem.
const hill = (x: number) => 248 - 5 * Math.sin((2 * Math.PI * x) / W + 0.6) - 3 * Math.sin((6 * Math.PI * x) / W)
const HILL = `M0 330${samples(68).map((u) => `L${num(u * W)} ${num(hill(u * W))}`).join('')}L${W} 330Z`
// Mata da outra margem: copas redondas de carvalho e pontas de pinheiro, com as pontas na mesma altura.
const FAR_TREES = samples(46).map((u, k): [number, number, boolean] => [u * W, 8 + noise(k + 8000) * 12, noise(k + 8010) < 0.3])
const FAR_SHORE = `M0 ${HORIZON + 2}${FAR_TREES.map(([x, h, pine]) => pine
  ? `L${num(x - 4)} ${num(HORIZON - h * 0.3)}L${num(x)} ${num(HORIZON - h * 1.5)}L${num(x + 4)} ${num(HORIZON - h * 0.3)}`
  : `Q${num(x - 6)} ${num(HORIZON - h * 1.4)} ${num(x)} ${num(HORIZON - h)}Q${num(x + 6)} ${num(HORIZON - h * 1.3)} ${num(x + 7)} ${num(HORIZON - h * 0.6)}`).join('')}L${W} ${HORIZON + 2}Z`
// Chão do bosque, diante do dragão: a linha de cima com as pontas na mesma altura.
const FLOOR = `M0 330L0 304${samples(34).slice(1, -1).map((u, k) => `L${num(u * W)} ${num(303 + (noise(k + 8100) - 0.5) * 4)}`).join('')}L${W} 304L${W} 330Z`

// Fortaleza: paliçada de x a x, torres dos portões (x) e o templo no meio.
const PALISADE: [number, number] = [226, 476]
const TOWERS = [262, 440]
const TEMPLE: Pt = [352, 222]
// Carvalhos do bosque em volta da fortaleza (x, altura, largura da copa).
const OAKS = [[54, 74, 46], [146, 60, 36], [536, 66, 40], [628, 80, 50]]
// Diante do dragão: ídolos de madeira (x, altura), estacas com crânio de auroque (x), fogueiras (x, tamanho) e as
// duas lanças cruzadas (x).
const IDOLS = [[96, 64], [468, 56]]
const SKULL_POLES = [30, 318, 652]
const FIRES = [[196, 1.1], [590, 1]]
const SPEARS = [390, 412]
const STONES: [Pt, number, number][] = [[[140, 316], 8, 3.4], [[262, 320], 6, 2.8], [[540, 318], 9, 3.6], [[640, 322], 7, 3]]
const TUFTS = samples(44).slice(1).map((u, k): Pt => [u * W - 6 + noise(k + 8200) * 9, 306 + noise(k + 8210) * 18])
// Fagulhas: de qual fogueira, deriva, subida, duração e atraso.
const WISPS = Array.from({ length: 16 }, (_, k) => [k % 2, -14 + noise(k + 8300) * 28, 70 + noise(k + 8310) * 90, 2.6 + noise(k + 8320) * 2.4, noise(k + 8330) * 4])

const fade = (opacity: number): CSSProperties => ({ opacity })
// Marolas do lago: x, y, comprimento; as do rastro da lua (perto de x 565) brilham mais.
const RIPPLES = samples(40).map((u, k): [number, number, number] => [noise(k + 9000) * W, HORIZON + 3 + u * u * 46, 6 + u * 18 + noise(k + 9010) * 8])
const GLITTER = samples(14).map((u, k): [number, number, number] => [565 + (noise(k + 9020) - 0.5) * (8 + u * 30), HORIZON + 3 + u * 44, 3 + u * 9])
// Morcegos em volta da lua quando a bruxaria acorda: centro e raio da volta, duração e atraso.
const BATS = [[560, 70, 46, 7, 0], [548, 60, 30, 5.2, -2], [580, 84, 60, 9, -4]]
// Estrelas que piscam.
const TWINKLE = [3, 8, 14, 19, 25]

// Língua de fogo com a base em (0, 0): sobe h, de meia largura w, com a ponta torta para lean.
const tongue = (h: number, w: number, lean: number) =>
  `M${num(-w)} 0C${num(-w)} ${num(-h * 0.4)} ${num(lean * 0.5 - w * 0.3)} ${num(-h * 0.7)} ${num(lean)} ${num(-h)}C${num(lean * 0.5 + w * 0.5)} ${num(-h * 0.6)} ${num(w)} ${num(-h * 0.35)} ${num(w)} 0Z`

/**
 * Fogo de três línguas tremendo, nas duas cores: a laranja dos sacerdotes (calma) e a violeta da bruxaria; uma some e a
 * outra aparece aos poucos (rethra-fade) quando o dragão acorda ou volta a ser ídolo. out deixa só as brasas.
 */
function Fire({ at, k = 1, seed, calm, out }: { at: Pt; k?: number; seed: number; calm: boolean; out?: boolean }) {
  return (
    <g transform={`translate(${pt(at)}) scale(${num(k)})`}>
      <ellipse cy={-1} rx={10} ry={2.6} fill="url(#rethra-embers)" />
      {!out && (['o', 'v'] as const).map((tone) => (
        <g key={tone} className="rethra-fade" style={fade((tone === 'o') === calm ? 1 : 0)}>
          <ellipse cy={-6} rx={18} ry={12} fill={`url(#rethra-glow-${tone})`} />
          {[[16, 5.5], [11, 3.6], [6, 2]].map(([h, w], j) => [-1, 1].map((side) => (
            <path key={`${j}${side}`} d={tongue(h * (side < 0 ? 0.85 : 1), w, (noise(seed + j) - 0.5) * 6 + side)} fill={`url(#rethra-fire-${tone}-${j})`} transform={`translate(${side * (3 - j)} 0)`}>
              {!STILL && <animateTransform attributeName="transform" type="scale" additive="sum" values={`1 1;${num(1.1 - j * 0.05)} 0.8;0.9 ${num(1.2 + noise(seed + j) * 0.2)};1 1`} dur={`${num(0.35 + noise(seed + j + 10) * 0.3)}s`} begin={`${num(noise(seed + j + side) * 0.4)}s`} repeatCount="indefinite" />}
            </path>
          )))}
        </g>
      ))}
      {/* Pedras em volta da fogueira, as da frente por cima da base do fogo. */}
      {[-9, -4, 2, 7].map((x, j) => <path key={j} d={blob([x, 0.5], 3.2, 1.8, seed + 20 + j, 0.4)} fill="#24202A" stroke="#3A3440" strokeWidth={0.4} />)}
    </g>
  )
}

/** Tocha numa haste: a chama pequena nas duas cores, como as fogueiras. */
function Torch({ at, calm, seed, out }: { at: Pt; calm: boolean; seed: number; out?: boolean }) {
  return (
    <g>
      <path d={`M${pt(at)}v10`} stroke={TIMBER} strokeWidth={1.2} />
      <Fire at={at} k={0.32} seed={seed} calm={calm} out={out} />
    </g>
  )
}

/**
 * Torre de portão da paliçada, com a base em (x, y): esteios de toras, a passagem escura com a porta de tábuas
 * entreaberta, a galeria com o parapeito e o telhado de quatro águas coberto de tabuinhas; no alto, o estandarte de
 * pano dos rédaros.
 */
function Tower({ x, y, calm, seed, out }: { x: number; y: number; calm: boolean; seed: number; out: boolean }) {
  return (
    <g>
      <path d={`M${x - 13} ${y}V${y - 34}H${x + 13}V${y}Z`} fill={TIMBER} stroke="#0A0706" strokeWidth={0.6} />
      {[-9, -3, 3, 9].map((dx) => <path key={dx} d={`M${x + dx} ${y}V${y - 34}`} stroke="#0A0706" strokeWidth={0.4} opacity={0.7} />)}
      <path d={`M${x - 6} ${y}V${y - 13}Q${x} ${y - 18} ${x + 6} ${y - 13}V${y}Z`} fill="#050406" />
      <path d={`M${x - 6} ${y}V${y - 13}L${x - 2} ${y - 14}V${y}Z`} fill={TIMBER_LIT} opacity={0.6} />
      <path d={`M${x - 16} ${y - 34}H${x + 16}V${y - 38}H${x - 16}Z`} fill={TIMBER_LIT} />
      {[-12, -6, 0, 6, 12].map((dx) => <path key={dx} d={`M${x + dx} ${y - 38}V${y - 44}`} stroke={TIMBER} strokeWidth={1.4} />)}
      <path d={`M${x - 18} ${y - 44}L${x} ${y - 60}L${x + 18} ${y - 44}Z`} fill="#16100D" stroke="#0A0706" strokeWidth={0.6} />
      {samples(6).slice(1, -1).map((u) => <path key={u} d={`M${num(x - 18 + u * 36)} ${y - 44}L${x} ${y - 60}`} stroke="#2A201A" strokeWidth={0.4} />)}
      <path d={`M${x} ${y - 60}V${y - 78}`} stroke={TIMBER} strokeWidth={0.9} />
      <path d={`M${x} ${y - 78}Q${x + 8} ${y - 76} ${x + 14} ${y - 78}L${x + 10} ${y - 72}L${x + 15} ${y - 67}Q${x + 8} ${y - 70} ${x} ${y - 69}Z`} fill="#4A1C22">
        {!STILL && <animate attributeName="d" values={`M${x} ${y - 78}Q${x + 8} ${y - 76} ${x + 14} ${y - 78}L${x + 10} ${y - 72}L${x + 15} ${y - 67}Q${x + 8} ${y - 70} ${x} ${y - 69}Z;M${x} ${y - 78}Q${x + 8} ${y - 79} ${x + 14} ${y - 76}L${x + 11} ${y - 71}L${x + 14} ${y - 65}Q${x + 8} ${y - 68} ${x} ${y - 69}Z;M${x} ${y - 78}Q${x + 8} ${y - 76} ${x + 14} ${y - 78}L${x + 10} ${y - 72}L${x + 15} ${y - 67}Q${x + 8} ${y - 70} ${x} ${y - 69}Z`} dur={`${num(2.2 + noise(seed) * 0.8)}s`} repeatCount="indefinite" />}
      </path>
      <Torch at={[x - 16, y - 40]} calm={calm} seed={seed + 1} out={out} />
      <Torch at={[x + 16, y - 40]} calm={calm} seed={seed + 2} out={out} />
    </g>
  )
}

/**
 * Templo de Rethra, com a base em (x, y): o alicerce de chifres de bichos diversos (de auroque, de cervo, de bode),
 * as paredes de tábuas entalhadas com figuras de deuses (cabeça, braços, o corpo de colunas), a porta com o brilho do
 * fogo de dentro, o telhado alto de tabuinhas e, nas pontas da cumeeira, chifres entalhados.
 */
function Temple({ at: [x, y], calm, out }: { at: Pt; calm: boolean; out: boolean }) {
  const horns = samples(12).map((u, k) => {
    const hx = x - 40 + u * 80
    const turn = k % 3 === 0 ? -1 : 1
    return k % 4 === 1
      ? `M${num(hx)} ${y}l${turn * 2} -6l${turn * 3} -2m${-turn * 3} 2l${turn * 1} -5`
      : `M${num(hx - 2)} ${y}Q${num(hx + turn * 6)} ${y - 4} ${num(hx + turn * 5)} ${y - 9}Q${num(hx + turn * 2)} ${y - 4} ${num(hx + 2)} ${y}Z`
  }).join('')
  const figures = [-26, -13, 13, 26].map((dx) => {
    const fx = x + dx
    return `M${fx} ${y - 30}a2.6 2.6 0 1 0 0.1 0ZM${fx - 3} ${y - 25}h6v12h-6ZM${fx - 6} ${y - 24}l3 4M${fx + 6} ${y - 24}l-3 4M${fx - 2} ${y - 13}v4M${fx + 2} ${y - 13}v4`
  }).join('')
  return (
    <g>
      <path d={horns} fill="#B8AC92" stroke="#5A5040" strokeWidth={0.5} />
      <path d={`M${x - 36} ${y - 8}V${y - 36}H${x + 36}V${y - 8}Z`} fill={TIMBER} stroke="#0A0706" strokeWidth={0.6} />
      {samples(12).slice(1, -1).map((u) => <path key={u} d={`M${num(x - 36 + u * 72)} ${y - 8}V${y - 36}`} stroke="#0A0706" strokeWidth={0.35} opacity={0.6} />)}
      <path d={figures} fill="none" stroke="#4A3A2E" strokeWidth={0.8} strokeLinecap="round" />
      <path d={`M${x - 6} ${y - 8}V${y - 22}Q${x} ${y - 27} ${x + 6} ${y - 22}V${y - 8}Z`} fill="#0A0606" />
      {!out && (['o', 'v'] as const).map((tone) => (
        <path key={tone} className="rethra-fade" d={`M${x - 5} ${y - 8}V${y - 21}Q${x} ${y - 25} ${x + 5} ${y - 21}V${y - 8}Z`} fill={`url(#rethra-glow-${tone})`} style={fade((tone === 'o') === calm ? 1 : 0)}>
          {!STILL && <animate attributeName="opacity" values="1;0.7;1;0.85;1" dur="1.9s" repeatCount="indefinite" />}
        </path>
      ))}
      <path d={`M${x - 44} ${y - 34}L${x - 22} ${y - 66}H${x + 22}L${x + 44} ${y - 34}Z`} fill="#140E0B" stroke="#0A0706" strokeWidth={0.6} />
      {samples(10).slice(1, -1).map((u) => <path key={u} d={`M${num(x - 44 + u * 88)} ${y - 34}L${num(x - 22 + u * 44)} ${y - 66}`} stroke="#261C16" strokeWidth={0.5} />)}
      <path d={`M${x - 22} ${y - 66}H${x + 22}`} stroke={TIMBER_LIT} strokeWidth={1.2} />
      {[-1, 1].map((side) => (
        <path key={side} d={`M${x + side * 20} ${y - 66}Q${x + side * 30} ${y - 74} ${x + side * 26} ${y - 84}Q${x + side * 26} ${y - 74} ${x + side * 18} ${y - 68}Z`} fill="#B8AC92" stroke="#5A5040" strokeWidth={0.5} />
      ))}
      {/* Fumaça do fogo de dentro saindo pelo respiro da cumeeira, subindo e se desfazendo. */}
      {!STILL && [0, 1, 2, 3].map((k) => (
        <g key={k} transform={`translate(${x + 4} ${y - 68})`}>
          <circle r={2} fill="#3A3448" opacity={0}>
            <animateTransform attributeName="transform" type="translate" values={`0 0;${num(-6 - k * 2)} -34`} dur="6s" begin={`${-k * 1.5}s`} repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="scale" additive="sum" values="1;3.5" dur="6s" begin={`${-k * 1.5}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.45;0" dur="6s" begin={`${-k * 1.5}s`} repeatCount="indefinite" />
          </circle>
        </g>
      ))}
    </g>
  )
}

/**
 * Carvalho velho do bosque sagrado, com a base em (x, y): tronco grosso e torto com as raízes, os galhos abrindo e a
 * copa larga de folhas em tufos, escura contra o céu e iluminada de baixo pelo violeta da bruxaria (lit).
 */
function Oak({ x, y, h, w, seed, lit }: { x: number; y: number; h: number; w: number; seed: number; lit: number }) {
  const crown = samples(9).map((u, j): [Pt, number] => [[x + (u - 0.5) * w * 1.6 + (noise(seed + j) - 0.5) * 8, y - h * (0.62 + 0.3 * Math.sin(Math.PI * u)) + (noise(seed + j + 9) - 0.5) * 8], w * (0.32 + noise(seed + j + 18) * 0.2)])
  return (
    <g>
      <path d={`M${x - 7} ${y}Q${x - 4} ${y - h * 0.3} ${x - 5} ${y - h * 0.55}L${x - w * 0.5} ${y - h * 0.75}L${x - 2} ${y - h * 0.6}L${x + 2} ${y - h * 0.8}L${x + 3} ${y - h * 0.58}L${x + w * 0.45} ${y - h * 0.72}L${x + 5} ${y - h * 0.5}Q${x + 4} ${y - h * 0.25} ${x + 8} ${y}Z`} fill={OAK} />
      <path d={`M${x - 7} ${y}q-6 1 -10 3M${x + 8} ${y}q6 1 9 3`} stroke={OAK} strokeWidth={2.4} strokeLinecap="round" />
      {crown.map(([c, r], j) => <path key={j} d={blob(c, r, r * 0.72, seed + j * 5, 0.45)} fill={OAK} />)}
      <g className="rethra-fade" style={fade(lit)}>
        {crown.filter((_, j) => j % 2 === 0).map(([[cx, cy], r], j) => <path key={j} d={blob([cx, cy + r * 0.4], r * 0.8, r * 0.3, seed + j * 5 + 2, 0.4)} fill="#4A2A6A" opacity={0.35} />)}
      </g>
    </g>
  )
}

/**
 * Ídolo de madeira do bosque, com a base em (x, y): um poste entalhado, o rosto de bigode e olhos fundos sob o
 * chapéu redondo, os braços colados ao corpo segurando o chifre de beber, e o nome do deus riscado na base, como os
 * que Thietmar viu no templo.
 */
function Idol({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <g>
      <path d={`M${x - 6} ${y}V${y - h + 12}Q${x} ${y - h + 8} ${x + 6} ${y - h + 12}V${y}Z`} fill="#2A1F18" stroke="#0E0A08" strokeWidth={0.6} />
      <path d={`M${x - 8} ${y - h + 12}Q${x} ${y - h} ${x + 8} ${y - h + 12}Z`} fill="#1E1612" stroke="#0E0A08" strokeWidth={0.5} />
      <path d={`M${x - 3.5} ${y - h + 17}h2.4M${x + 1.1} ${y - h + 17}h2.4`} stroke="#060404" strokeWidth={1.4} strokeLinecap="round" />
      <path d={`M${x} ${y - h + 18}v4M${x - 4} ${y - h + 24}q4 -2 8 0`} fill="none" stroke="#0E0A08" strokeWidth={0.7} />
      <path d={`M${x - 6} ${y - h + 30}q3 6 6 4q3 -2 5 -8`} fill="none" stroke="#4A3A2E" strokeWidth={0.9} />
      <path d={`M${x + 5} ${y - h + 26}q3 4 1 9l-2 -1q1 -4 -1 -7Z`} fill="#8A7A62" />
      {samples(4).slice(1, -1).map((u) => <path key={u} d={`M${x - 6} ${num(y - (h - 36) * u)}h12`} stroke="#0E0A08" strokeWidth={0.4} opacity={0.6} />)}
      <path d={`M${x - 3} ${y - 8}l1 -3l1 3l1 -3M${x + 1} ${y - 8}v-4l2 2`} fill="none" stroke="#5A4A3A" strokeWidth={0.5} />
    </g>
  )
}

// Crânio de auroque espetado numa estaca, com a base em (x, y): os chifres largos curvando para a frente e para cima.
function SkullPole({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y}V${y - 40}`} stroke={TIMBER} strokeWidth={2} />
      <path d={`M${x - 5} ${y - 42}Q${x} ${y - 47} ${x + 5} ${y - 42}L${x + 3} ${y - 32}Q${x} ${y - 29} ${x - 3} ${y - 32}Z`} fill="#C8BCA2" stroke="#5A5040" strokeWidth={0.5} />
      <path d={`M${x - 2.6} ${y - 39}h1.6M${x + 1} ${y - 39}h1.6M${x - 1} ${y - 33}h2`} stroke="#1A1612" strokeWidth={1.2} strokeLinecap="round" />
      {[-1, 1].map((side) => <path key={side} d={`M${x + side * 4} ${y - 43}Q${x + side * 14} ${y - 44} ${x + side * 15} ${y - 54}Q${x + side * 12} ${y - 47} ${x + side * 3} ${y - 45}Z`} fill="#B8AC92" stroke="#5A5040" strokeWidth={0.5} />)}
    </g>
  )
}

// Lança fincada no chão, inclinada lean graus, com a base em (x, y).
const spear = (x: number, y: number, lean: number) => (
  <g key={`${x}${lean}`} transform={`rotate(${lean} ${x} ${y})`}>
    <path d={`M${x} ${y}V${y - 44}`} stroke="#3A2A1E" strokeWidth={1.3} />
    <path d={`M${x} ${y - 44}l-2 -2l2 -9l2 9Z`} fill="#8A8A90" stroke="#3A3A40" strokeWidth={0.4} />
  </g>
)

/**
 * Javali agourento de Thietmar, saindo da água na beira do lago com as presas brancas (a partir de 50%); com
 * rethra-omen, aparece devagar e volta a afundar.
 */
function Boar({ at: [x, y] }: { at: Pt }) {
  return (
    <g className="rethra-omen">
      <path d={`M${x - 16} ${y}Q${x - 16} ${y - 10} ${x - 6} ${y - 13}Q${x + 2} ${y - 16} ${x + 8} ${y - 12}L${x + 16} ${y - 8}L${x + 18} ${y - 4}L${x + 12} ${y - 2}L${x + 10} ${y}Z`} fill="#0C0A10" />
      <path d={`M${x - 6} ${y - 13}l1 -4l2 3l1 -4l2 4l1 -3l1 3`} fill="none" stroke="#0C0A10" strokeWidth={1.2} />
      <path d={`M${x + 12} ${y - 5}q4 -2 4 -6`} fill="none" stroke="#F2EEE4" strokeWidth={1} strokeLinecap="round" />
      <circle cx={x + 9} cy={y - 9} r={0.6} fill="#E05A3A" />
      <ellipse cx={x} cy={y} rx={22} ry={1.6} fill="none" stroke="#9A8CC0" strokeWidth={0.5} opacity={0.5} />
    </g>
  )
}

/** Morcego batendo as asas e rodando em volta de (x, y), num círculo achatado de raio r. */
function Bat({ at: [x, y], r, dur, delay }: { at: Pt; r: number; dur: number; delay: number }) {
  const up = 'M0 0Q-3 -4 -7 -5Q-5 -2 -6 0Q-3 -1 0 1Q3 -1 6 0Q5 -2 7 -5Q3 -4 0 0Z'
  const down = 'M0 0Q-3 1 -7 4Q-4 3 -5 5Q-2 2 0 1Q2 2 5 5Q4 3 7 4Q3 1 0 0Z'
  return (
    <path d={up} fill="#06050A">
      <animate attributeName="d" values={`${up};${down};${up}`} dur="0.28s" repeatCount="indefinite" />
      <animateMotion path={`M${x + r} ${y}a${r} ${num(r * 0.35)} 0 1 0 ${-2 * r} 0a${r} ${num(r * 0.35)} 0 1 0 ${2 * r} 0`} dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
    </path>
  )
}

/**
 * O lago: marolas escuras e claras rente à água, o rastro da lua partido em lascas de luz que tremem e, com a
 * bruxaria acesa, o violeta do céu refletido.
 */
function Lake({ lit }: { lit: number }) {
  return (
    <g>
      <rect y={HORIZON} width={W} height={60} fill="url(#rethra-lake)" />
      <rect className="rethra-fade" y={HORIZON} width={W} height={30} fill="url(#rethra-lake-lit)" style={fade(lit)} />
      <path d={`M548 ${HORIZON + 2}h24l10 44h-44Z`} fill="url(#rethra-glitter)" opacity={0.2} />
      <path d={RIPPLES.map(([x, y, len]) => `M${num(x)} ${num(y)}h${num(len)}`).join('')} stroke="#050409" strokeWidth={0.8} opacity={0.7} />
      <path d={RIPPLES.map(([x, y, len]) => `M${num(x + 2)} ${num(y - 0.8)}h${num(len * 0.6)}`).join('')} stroke="#3A3458" strokeWidth={0.5} opacity={0.5} />
      {GLITTER.map(([x, y, len], k) => (
        <path key={k} d={`M${num(x - len / 2)} ${num(y)}h${num(len)}`} stroke="#E8E4F4" strokeWidth={0.7} strokeLinecap="round" opacity={0.55}>
          {!STILL && <animate attributeName="opacity" values="0.55;0.1;0.55" dur={`${num(1.4 + noise(k + 9030) * 1.6)}s`} begin={`${num(-noise(k + 9040) * 2)}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}

function FarLayer({ lit }: { lit: number }) {
  return (
    <g>
      <path d={FAR_SHORE} fill={SHORE} />
      <path className="rethra-fade" d={`M0 ${HORIZON + 1}H${W}`} stroke="#6A4A9A" strokeWidth={0.8} style={fade(lit * 0.6)} />
    </g>
  )
}

function MidLayer({ calm, lit, out }: { calm: boolean; lit: number; out: boolean }) {
  const [x0, x1] = PALISADE
  const stakes = samples(Math.round((x1 - x0) / 5)).map((u) => {
    const x = x0 + u * (x1 - x0)
    const y = hill(x)
    const top = y - 24 - noise(x) * 3
    return `M${num(x - 2.4)} ${num(y)}V${num(top + 3)}L${num(x)} ${num(top)}L${num(x + 2.4)} ${num(top + 3)}V${num(y)}Z`
  }).join('')
  return (
    <g>
      <path d={HILL} fill="#0E0B12" />
      <path d={`M0 ${num(hill(0))}${samples(68).slice(1).map((u) => `L${num(u * W)} ${num(hill(u * W))}`).join('')}`} fill="none" stroke="#2A2236" strokeWidth={0.8} opacity={0.7} />
      {OAKS.map(([x, h, w], k) => <Oak key={k} x={x} y={hill(x) + 2} h={h} w={w} seed={8400 + k * 31} lit={lit} />)}
      <Temple at={TEMPLE} calm={calm} out={out} />
      <path d={stakes} fill={TIMBER} stroke="#0A0706" strokeWidth={0.4} />
      <path d={`M${x0} ${num(hill(x0) - 10)}${samples(20).slice(1).map((u) => `L${num(x0 + u * (x1 - x0))} ${num(hill(x0 + u * (x1 - x0)) - 10)}`).join('')}`} fill="none" stroke="#0A0706" strokeWidth={1.4} opacity={0.8} />
      {TOWERS.map((x, k) => <Tower key={x} x={x} y={Math.round(hill(x))} calm={calm} seed={8500 + k * 7} out={out} />)}
    </g>
  )
}

function NearLayer({ calm, out }: { calm: boolean; out: boolean }) {
  return (
    <g>
      {SKULL_POLES.map((x) => <SkullPole key={x} x={x} y={305} />)}
      {IDOLS.map(([x, h]) => <Idol key={x} x={x} y={305} h={h} />)}
      {SPEARS.map((x, k) => spear(x, 305, k ? -22 : 22))}
      <path d={FLOOR} fill="url(#rethra-floor)" />
      {STONES.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, 8600 + k * 7, 0.35)} fill="#1E1A22" stroke="#34303A" strokeWidth={0.5} />)}
      {TUFTS.map(([x, y], k) => <path key={k} d={`M${num(x - 3)} ${num(y)}q1 -5 -1 -8M${num(x)} ${num(y)}q0 -6 2 -9M${num(x + 3)} ${num(y)}q-1 -4 2 -6`} fill="none" stroke={k % 3 ? '#1E1C26' : '#2A2436'} strokeWidth={0.8} strokeLinecap="round" />)}
      {FIRES.map(([x, k], j) => <Fire key={x} at={[x, 306]} k={k} seed={8700 + j * 11} calm={calm} out={out} />)}
    </g>
  )
}

export function Rethra({ s, speed, calm = false }: { s: number; speed: number; calm?: boolean }) {
  const lit = calm ? 0 : SORCERY[s]
  const out = s === 4 && !calm
  return (
    <svg overflow="hidden">
      <defs>
        <linearGradient id="rethra-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#05040A" />
          <stop offset=".6" stopColor="#100C1E" />
          <stop offset="1" stopColor="#221A34" />
        </linearGradient>
        <linearGradient id="rethra-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A4A6A" stopOpacity={0} />
          <stop offset=".6" stopColor="#8A6A7A" stopOpacity={0.5} />
          <stop offset="1" stopColor="#E0A070" stopOpacity={0.8} />
        </linearGradient>
        <radialGradient id="rethra-sorcery" cx=".5" cy=".75" r=".7">
          <stop offset="0" stopColor="#9A3CE0" stopOpacity={0.55} />
          <stop offset=".5" stopColor="#5A1A8A" stopOpacity={0.25} />
          <stop offset="1" stopColor="#2A0A48" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="rethra-moon" cx=".4" cy=".35">
          <stop offset="0" stopColor="#EEEAF6" />
          <stop offset="1" stopColor="#A8A2BC" />
        </radialGradient>
        <radialGradient id="rethra-halo">
          <stop offset=".3" stopColor="#C8C0E0" stopOpacity={0.2} />
          <stop offset="1" stopColor="#C8C0E0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="rethra-cloud">
          <stop offset=".4" stopColor="#08060C" stopOpacity={0.85} />
          <stop offset="1" stopColor="#08060C" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="rethra-cloudlit" cx=".5" cy=".9" r=".7">
          <stop offset="0" stopColor="#8A3CD0" stopOpacity={0.5} />
          <stop offset="1" stopColor="#8A3CD0" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="rethra-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A1630" />
          <stop offset="1" stopColor="#07060E" />
        </linearGradient>
        <linearGradient id="rethra-lake-lit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A2AC0" stopOpacity={0.35} />
          <stop offset="1" stopColor="#7A2AC0" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="rethra-glitter" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="rethra-mist">
          <stop offset="0" stopColor="#7A6A9A" stopOpacity={0.24} />
          <stop offset="1" stopColor="#7A6A9A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="rethra-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E1824" />
          <stop offset=".3" stopColor={GROUND} />
          <stop offset="1" stopColor="#050406" />
        </linearGradient>
        <radialGradient id="rethra-embers">
          <stop offset="0" stopColor="#FF8A3A" stopOpacity={0.85} />
          <stop offset=".6" stopColor="#8C2A0E" stopOpacity={0.5} />
          <stop offset="1" stopColor="#2A0A04" stopOpacity={0} />
        </radialGradient>
        {[['o', '#FFB038'], ['v', '#B05CFF']].map(([tone, c]) => (
          <radialGradient key={tone} id={`rethra-glow-${tone}`}>
            <stop offset="0" stopColor={c} stopOpacity={0.55} />
            <stop offset="1" stopColor={c} stopOpacity={0} />
          </radialGradient>
        ))}
        {[['o', [['#C8300E', '#FF7A1E'], ['#FF7A1E', '#FFB038'], ['#FFB038', '#FFF4C2']]], ['v', [['#3A0A68', '#7A1FD0'], ['#7A1FD0', '#B05CFF'], ['#C07CFF', '#F4E2FF']]]].map(([tone, layers]) =>
          (layers as string[][]).map(([tip, base], k) => (
            <linearGradient key={`${tone}${k}`} id={`rethra-fire-${tone}-${k}`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor={base} />
              <stop offset=".55" stopColor={tip} stopOpacity={0.9} />
              <stop offset="1" stopColor={tip} stopOpacity={0} />
            </linearGradient>
          )))}
        <clipPath id="rethra-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#rethra-frame)">
        <rect width={W} height={330} fill="url(#rethra-sky)" />
        <rect className="rethra-fade" width={W} height={HORIZON + 10} fill="url(#rethra-dawn)" style={fade(out ? 1 : 0)} />
        <g className="rethra-fade" style={fade(1 - lit * 0.6 - (out ? 0.7 : 0))}>
          {samples(30).map((u, k) => (
            <circle key={k} cx={num(u * W)} cy={num(6 + noise(k + 8800) * 150)} r={num(0.4 + noise(k + 8820) * 0.7)} fill="#E8E4F4" opacity={num(0.2 + noise(k + 8840) * 0.5)}>
              {!STILL && TWINKLE.includes(k) && <animate attributeName="opacity" values="0.7;0.1;0.7" dur={`${num(2 + noise(k + 8860) * 2)}s`} repeatCount="indefinite" />}
            </circle>
          ))}
        </g>
        <circle cx={560} cy={56} r={62} fill="url(#rethra-halo)" />
        <circle cx={560} cy={56} r={17} fill="url(#rethra-moon)" />
        <path d="M553 44a12 12 0 1 0 16 18a15 15 0 0 1 -16 -18Z" fill="#8A84A0" opacity={0.25} />
        <ellipse className="rethra-fade" cx={340} cy={HORIZON - 10} rx={420} ry={190} fill="url(#rethra-sorcery)" style={fade(lit)}>
          {!STILL && <animate attributeName="opacity" values="1;0.75;1" dur="3.4s" repeatCount="indefinite" />}
        </ellipse>
        <Layer speed={speed} factor={0.04}>
          <g>
            {[[90, 44, 90], [280, 74, 120], [450, 30, 80], [640, 66, 100]].map(([x, y, rx], k) => (
              <g key={k}>
                <path d={blob([x, y], rx, rx * 0.13, 8900 + k * 7, 0.35)} fill="url(#rethra-cloud)" opacity={0.85} />
                <path className="rethra-fade" d={blob([x, y + 3], rx * 0.9, rx * 0.1, 8920 + k * 7, 0.35)} fill="url(#rethra-cloudlit)" style={fade(lit)} />
              </g>
            ))}
          </g>
        </Layer>
        {!STILL && !calm && !out && s >= 1 && BATS.map(([x, y, r, dur, delay], k) => <Bat key={k} at={[x, y]} r={r} dur={dur} delay={delay} />)}
        <Lake lit={lit} />
        <Layer speed={speed} factor={0.1}>
          <FarLayer lit={lit} />
          {s >= 2 && !calm && !out && <Boar at={[130, 238]} />}
          {[[100, 226, 120], [420, 230, 150]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={7} fill="url(#rethra-mist)" />)}
        </Layer>
        <Layer speed={speed} factor={0.3}><MidLayer calm={calm} lit={lit} out={out} /></Layer>
        <Layer speed={speed} factor={0.55}>
          <g fill="url(#rethra-mist)">
            {[[120, 274, 150], [380, 266, 130], [600, 278, 140]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.12} />)}
          </g>
        </Layer>
        <Layer speed={speed} factor={1}>
          <NearLayer calm={calm} out={out} />
          {!STILL && !calm && WISPS.slice(0, WISPS_BY[s]).map(([from, dx, dy, dur, delay], k) => (
            <circle key={k} cx={FIRES[from][0]} cy={296} r={num(0.8 + noise(k + 8340) * 0.8)} fill="#D8A8FF" opacity={0}>
              <animateMotion path={`M0 0q${num(dx * 0.3)} ${num(-dy * 0.5)} ${num(dx)} ${num(-dy)}`} dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0.7;0" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </Layer>
      </g>
    </svg>
  )
}
