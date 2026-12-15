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
// Lua: centro e raio; mares (centro relativo ao da lua, raio) e crateras.
const MOON: Pt = [560, 56]
const MOON_R = 17
const MARIA: [Pt, number][] = [[[-5, -4], 5], [[4, -6], 3.4], [[3, 4], 4.2], [[-6, 6], 2.6], [[8, -1], 2]]
const CRATERS: [Pt, number][] = [[[-9, 2], 1.4], [[8, 3], 1.1], [[-1, 11], 1.6], [[6, -12], 0.9], [[-11, -6], 0.8], [[1, -2], 0.7]]
// Via Láctea na diagonal do céu, de baixo à esquerda para cima à direita: pó de estrelas miúdas em volta da linha,
// mais largo no meio.
const MILKY = Array.from({ length: 110 }, (_, k): [Pt, number] => {
  const u = noise(k + 10000)
  const spread = (noise(k + 10010) - 0.5) * (16 + 22 * Math.sin(Math.PI * u))
  return [[40 + u * 480 - spread * 0.3, 150 - u * 130 + spread], 0.2 + noise(k + 10020) * 0.35]
})
// Estrelas cadentes: de onde, para onde, duração do ciclo e atraso.
const METEORS: [Pt, Pt, number, number][] = [[[120, 26], [250, 64], 11, 3], [[420, 18], [330, 52], 17, 9]]
// Gord da outra margem (centro da base) e as janelas acesas dele, relativas ao centro.
const GORD: Pt = [186, 186]
const GORD_LIGHTS: Pt[] = [[-14, -4], [-6, -5], [5, -3.5], [13, -5], [19, -4]]
// Beira do lago de cá, fora da paliçada: juncos (x, altura, se é taboa).
const REEDS = Array.from({ length: 64 }, (_, k): [number, number, boolean] => {
  const x = k < 32 ? 2 + k * 6.4 + noise(k + 10100) * 4 : 488 + (k - 32) * 6 + noise(k + 10100) * 4
  return [x, 8 + noise(k + 10110) * 13, noise(k + 10120) < 0.35]
})
// Cais, varal de redes e as casas de dentro da paliçada (x, meia largura).
const PIER = 168
const NET_RACK = 206
const HUTS = [[284, 15], [302, 11], [404, 12], [421, 16]]
// Diante do dragão: a pedra das oferendas, o cavalo sagrado, samambaias e mata-moscas (x, y, tamanho).
const OFFERING: Pt = [70, 307]
const HORSE: Pt = [436, 305]
const FERNS: [Pt, number][] = [[[18, 312], 1], [[158, 315], 0.8], [[286, 311], 0.9], [[512, 313], 1.1], [[618, 317], 0.9]]
const AMANITAS: [Pt, number][] = [[[120, 309], 1], [[127, 311], 0.7], [[566, 312], 0.9], [[300, 317], 0.6], [[24, 318], 0.8]]
// Vaga-lumes da noite calma: onde, duração do voo e atraso.
const FIREFLIES = Array.from({ length: 16 }, (_, k): [Pt, number, number] => [[noise(k + 10400) * W, 252 + noise(k + 10410) * 48], 3 + noise(k + 10420) * 3, -noise(k + 10430) * 5])
// Folhas de carvalho caindo: x de saída, duração da queda e atraso.
const LEAVES = Array.from({ length: 8 }, (_, k): [number, number, number] => [noise(k + 10500) * W, 7 + noise(k + 10510) * 5, -noise(k + 10520) * 12])
const LEAF = 'M0 -3Q1.5 -2.2 1 -1.2Q2.4 -0.8 1.4 0.4Q2.4 1.4 0.7 2.1L0.2 3.6L-0.2 3.6L-0.7 2.1Q-2.4 1.4 -1.4 0.4Q-2.4 -0.8 -1 -1.2Q-1.5 -2.2 0 -3Z'
// Ninfeias no lago, perto da margem de cá: centro, raio da folha e se tem flor.
const LILIES: [Pt, number, boolean][] = [[[60, 238], 3.4, true], [[72, 240], 2.6, false], [[66, 243], 2.2, false], [[520, 236], 3, false], [[532, 239], 3.6, true], [[612, 241], 2.8, false]]
// Peixes pulando no lago: onde a água se abre em anéis, duração do ciclo e atraso.
const SPLASHES: [Pt, number, number][] = [[[300, 214], 7, -1], [[470, 222], 9, -5], [[620, 210], 11, -8]]
// Garça nos juncos (pés na água rasa).
const HERON: Pt = [118, 246]
// Cultistas: a procissão de tochas vai e volta entre x0 e x1 (atraso de cada um); o sacerdote ajoelhado diante da
// pedra das oferendas, o tamborileiro junto à fogueira da direita e a sentinela na paliçada, de torre a torre.
const PROCESSION = { from: 118, to: 300, dur: 34, lags: [0, 3.2, 6.6] }
const PRIEST: Pt = [46, 305]
const DRUMMER: Pt = [616, 305]
// Runas da reza do sacerdote em transe, subindo das mãos para o céu violeta.
const RUNES = ['M0 -3V3M0 -3L2.2 -1M0 -0.6L2.2 1.4', 'M-1.4 -3V3M-1.4 -3L1.6 0L-1.4 3', 'M0 -3V3M-2 -1.4L2 1.4', 'M-2 -3L0 0L2 -3M0 0V3', 'M-1.6 3V-3L1.6 3V-3', 'M-2 3L0 -3L2 3M-1 0H1']
const WALL_WALK = samples(16).map((u): Pt => [276 + u * 150, hill(276 + u * 150) - 23])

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
      {!out && <Glow d={`M${x - 5} ${y - 8}V${y - 21}Q${x} ${y - 25} ${x + 5} ${y - 21}V${y - 8}Z`} calm={calm} />}
      <path d={`M${x - 44} ${y - 34}L${x - 22} ${y - 66}H${x + 22}L${x + 44} ${y - 34}Z`} fill="#140E0B" stroke="#0A0706" strokeWidth={0.6} />
      {samples(10).slice(1, -1).map((u) => <path key={u} d={`M${num(x - 44 + u * 88)} ${y - 34}L${num(x - 22 + u * 44)} ${y - 66}`} stroke="#261C16" strokeWidth={0.5} />)}
      <path d={`M${x - 22} ${y - 66}H${x + 22}`} stroke={TIMBER_LIT} strokeWidth={1.2} />
      {[-1, 1].map((side) => (
        <path key={side} d={`M${x + side * 20} ${y - 66}Q${x + side * 30} ${y - 74} ${x + side * 26} ${y - 84}Q${x + side * 26} ${y - 74} ${x + side * 18} ${y - 68}Z`} fill="#B8AC92" stroke="#5A5040" strokeWidth={0.5} />
      ))}
      {/* Fumaça do fogo de dentro saindo pelo respiro da cumeeira. */}
      <Smoke at={[x + 4, y - 68]} />
    </g>
  )
}

/** Fumaça subindo de at e se desfazendo: rolos em fila que crescem, derivam para trás e somem. */
function Smoke({ at, n = 4, rise = 34, drift = -6, dur = 6, r = 2 }: { at: Pt; n?: number; rise?: number; drift?: number; dur?: number; r?: number }) {
  if (STILL) return null
  return (
    <>
      {Array.from({ length: n }, (_, k) => {
        const begin = `${num((-k * dur) / n)}s`
        return (
          <g key={k} transform={`translate(${pt(at)})`}>
            <circle r={r} fill="#3A3448" opacity={0}>
              <animateTransform attributeName="transform" type="translate" values={`0 0;${num(drift - k * 2)} ${-rise}`} dur={`${dur}s`} begin={begin} repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="scale" additive="sum" values="1;3.5" dur={`${dur}s`} begin={begin} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0.45;0" dur={`${dur}s`} begin={begin} repeatCount="indefinite" />
            </circle>
          </g>
        )
      })}
    </>
  )
}

/**
 * Brilho de fogo dentro de uma abertura (porta, janela), nas duas cores das fogueiras, que trocam devagar quando o
 * dragão acorda; tremendo como a chama que o faz.
 */
function Glow({ d, calm, dur = 1.9 }: { d: string; calm: boolean; dur?: number }) {
  return (
    <>
      {(['o', 'v'] as const).map((tone) => (
        <path key={tone} className="rethra-fade" d={d} fill={`url(#rethra-glow-${tone})`} style={fade((tone === 'o') === calm ? 1 : 0)}>
          {!STILL && <animate attributeName="opacity" values="1;0.7;1;0.85;1" dur={`${dur}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </>
  )
}

/**
 * Casa de pau a pique dentro da paliçada, com a base em (x, y) e meia largura w: a parede baixa de varas trançadas
 * entre esteios, o telhado de palha grossa descendo quase até o chão, com os feixes marcados e a cumeeira amarrada, a
 * porta com a luz do fogo de dentro e a fumaça saindo pela palha.
 */
function Hut({ x, y, w, seed, calm, out }: { x: number; y: number; w: number; seed: number; calm: boolean; out: boolean }) {
  const eave = y - 7
  const ridge = eave - w * 0.95
  const thatch = samples(Math.round(w * 0.9)).slice(1, -1).map((u, k) => {
    const ex = x - w - 2 + u * (2 * w + 4)
    const len = 0.35 + noise(seed + k) * 0.3
    return `M${num(ex)} ${num(eave + 1)}L${num(ex + (x - ex) * len)} ${num(eave + 1 + (ridge - eave) * len)}`
  }).join('')
  const wattle = [2, 4, 6].map((dy) => `M${x - w + 2} ${y - dy}q${num(w / 2)} -0.8 ${w - 2} 0t${w - 2} 0`).join('')
  return (
    <g>
      <path d={`M${x - w + 2} ${y}V${eave}H${x + w - 2}V${y}Z`} fill="#241A14" stroke="#0A0706" strokeWidth={0.4} />
      <path d={wattle} fill="none" stroke="#3A2C20" strokeWidth={0.4} opacity={0.7} />
      {[-1, 1].map((side) => <path key={side} d={`M${x + side * (w - 2)} ${y}V${eave}`} stroke="#120C08" strokeWidth={1.2} />)}
      <path d={`M${x - 2.5} ${y}V${y - 5.5}H${x + 2.5}V${y}Z`} fill="#070505" />
      {!out && <Glow d={`M${x - 2} ${y}V${y - 5}H${x + 2}V${y}Z`} calm={calm} dur={1.6 + noise(seed) * 0.8} />}
      <path d={`M${x - w - 3} ${eave + 1.5}Q${x - w * 0.5} ${num(ridge + w * 0.3)} ${x} ${num(ridge)}Q${x + w * 0.5} ${num(ridge + w * 0.3)} ${x + w + 3} ${eave + 1.5}Q${x} ${eave - 1} ${x - w - 3} ${eave + 1.5}Z`} fill="#1A140E" stroke="#0A0706" strokeWidth={0.5} />
      <path d={thatch} stroke="#3A2C1E" strokeWidth={0.4} opacity={0.8} />
      <path d={`M${x - w - 3} ${eave + 1.5}Q${x} ${eave - 1} ${x + w + 3} ${eave + 1.5}`} fill="none" stroke="#4A3826" strokeWidth={0.6} strokeDasharray="0.6 0.8" />
      <path d={`M${x - 3} ${num(ridge + 1.6)}L${x - 5} ${num(ridge - 2)}M${x + 3} ${num(ridge + 1.6)}L${x + 5} ${num(ridge - 2)}`} stroke="#2A2016" strokeWidth={0.8} strokeLinecap="round" />
      <Smoke at={[x + w * 0.3, ridge + 3]} n={3} rise={22} drift={-4} dur={5 + noise(seed + 9)} r={1.3} />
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
      {/* A copa balança com as rajadas, presa ao tronco; o tronco fica parado. */}
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values={`0 ${x} ${num(y - h * 0.5)};0.9 ${x} ${num(y - h * 0.5)};0 ${x} ${num(y - h * 0.5)};-0.5 ${x} ${num(y - h * 0.5)};0 ${x} ${num(y - h * 0.5)}`} dur={`${num(6 + noise(seed) * 3)}s`} begin={`${num(-noise(seed + 1) * 6)}s`} repeatCount="indefinite" />}
        {crown.map(([c, r], j) => <path key={j} d={blob(c, r, r * 0.72, seed + j * 5, 0.45)} fill={OAK} />)}
        <g className="rethra-fade" style={fade(lit)}>
          {crown.filter((_, j) => j % 2 === 0).map(([[cx, cy], r], j) => <path key={j} d={blob([cx, cy + r * 0.4], r * 0.8, r * 0.3, seed + j * 5 + 2, 0.4)} fill="#4A2A6A" opacity={0.35} />)}
        </g>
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
      {/* Anéis de lama e água que o chafurdar abre em volta. */}
      {!STILL && [0, 1, 2].map((k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <ellipse rx={8} ry={0.8} fill="none" stroke="#6A5C8A" strokeWidth={0.5} opacity={0}>
            <animateTransform attributeName="transform" type="scale" values="1;3.4" dur="3s" begin={`${-k}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.7;0" dur="3s" begin={`${-k}s`} repeatCount="indefinite" />
          </ellipse>
        </g>
      ))}
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values={`0 ${x} ${y};-3 ${x} ${y};2 ${x} ${y};0 ${x} ${y}`} dur="2.4s" repeatCount="indefinite" />}
      <path d={`M${x - 16} ${y}Q${x - 16} ${y - 10} ${x - 6} ${y - 13}Q${x + 2} ${y - 16} ${x + 8} ${y - 12}L${x + 16} ${y - 8}L${x + 18} ${y - 4}L${x + 12} ${y - 2}L${x + 10} ${y}Z`} fill="#0C0A10" />
      <path d={`M${x - 6} ${y - 13}l1 -4l2 3l1 -4l2 4l1 -3l1 3`} fill="none" stroke="#0C0A10" strokeWidth={1.2} />
      <path d={`M${x + 12} ${y - 5}q4 -2 4 -6`} fill="none" stroke="#F2EEE4" strokeWidth={1} strokeLinecap="round" />
      <circle cx={x + 9} cy={y - 9} r={0.6} fill="#E05A3A" />
      <path d={`M${x + 15} ${y - 6}l1.6 -0.4`} stroke="#2A2230" strokeWidth={0.6} strokeLinecap="round" />
      </g>
      {/* Respingos de lama atirados pelo focinho. */}
      {!STILL && [[6, -10], [10, -14], [2, -8]].map(([dx, dy], k) => (
        <circle key={k} cx={x + 16} cy={y - 3} r={0.6} fill="#2A2230" opacity={0}>
          <animateMotion path={`M0 0q${dx / 2} ${dy} ${dx} 2`} dur="1.2s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur="1.2s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
        </circle>
      ))}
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
      {!STILL && <Splashes />}
      {GLITTER.map(([x, y, len], k) => (
        <path key={k} d={`M${num(x - len / 2)} ${num(y)}h${num(len)}`} stroke="#E8E4F4" strokeWidth={0.7} strokeLinecap="round" opacity={0.55}>
          {!STILL && <animate attributeName="opacity" values="0.55;0.1;0.55" dur={`${num(1.4 + noise(k + 9030) * 1.6)}s`} begin={`${num(-noise(k + 9040) * 2)}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}

/**
 * Lua cheia com os mares escuros, as crateras de borda clara do lado de cima e o terminador sombreando a borda de
 * baixo; o halo largo em volta.
 */
function Moon() {
  const [x, y] = MOON
  return (
    <g>
      <circle cx={x} cy={y} r={MOON_R * 3.6} fill="url(#rethra-halo)" />
      <circle cx={x} cy={y} r={MOON_R} fill="url(#rethra-moon)" />
      <clipPath id="rethra-moon-clip"><circle cx={x} cy={y} r={MOON_R} /></clipPath>
      <g clipPath="url(#rethra-moon-clip)">
        {MARIA.map(([[dx, dy], r], k) => <path key={k} d={blob([x + dx, y + dy], r, r * 0.8, 10030 + k * 3, 0.35)} fill="#8A84A0" opacity={0.32} />)}
        {CRATERS.map(([[dx, dy], r], k) => (
          <g key={k}>
            <circle cx={x + dx} cy={y + dy} r={r} fill="#9A94B0" opacity={0.45} />
            <path d={`M${num(x + dx - r)} ${num(y + dy)}a${r} ${r} 0 0 1 ${num(r * 2)} 0`} fill="none" stroke="#FFFFFF" strokeWidth={0.35} opacity={0.6} />
          </g>
        ))}
        <circle cx={x + MOON_R * 0.35} cy={y + MOON_R * 0.45} r={MOON_R * 1.2} fill="none" stroke="#4A4460" strokeWidth={MOON_R * 0.5} opacity={0.22} />
      </g>
    </g>
  )
}

/** Via Láctea: a faixa de névoa clara na diagonal e o pó de estrelas miúdas por cima dela. */
function MilkyWay() {
  return (
    <g>
      <path d={blob([280, 86], 270, 20, 10040, 0.3, -15)} fill="url(#rethra-milky)" />
      <path d={blob([250, 92], 160, 9, 10050, 0.4, -15)} fill="url(#rethra-milky)" opacity={0.7} />
      <path d={blob([300, 80], 90, 4, 10060, 0.5, -15)} fill="#05040A" opacity={0.35} />
      {MILKY.map(([[x, y], r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill="#D8D4EC" opacity={num(0.25 + noise(k + 10070) * 0.45)} />)}
    </g>
  )
}

/** Estrela cadente cruzando o céu de tempos em tempos: risca de from a to num relance e a cauda some. */
function Meteor({ from, to, dur, delay }: { from: Pt; to: Pt; dur: number; delay: number }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1])
  const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
  return (
    <g transform={`translate(${pt(from)}) rotate(${num(angle)})`}>
      <path d="M-26 0H0" stroke="url(#rethra-meteor)" strokeWidth={1.1} strokeLinecap="round" opacity={0}>
        <animateTransform attributeName="transform" type="translate" values={`0 0;${num(len)} 0;${num(len)} 0`} keyTimes="0;0.06;1" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.02;0.06;1" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
      </path>
    </g>
  )
}

/**
 * Gord de outra tribo na margem de lá, meio escondido na mata: o morro, a paliçada miúda com as duas torres, as
 * janelas acesas (laranja na calma, violeta quando a bruxaria o alcança), o reflexo delas tremendo no lago e a fumaça
 * das casas; na derrota as luzes se apagam.
 */
function Gord({ calm, out }: { calm: boolean; out: boolean }) {
  const [x, y] = GORD
  const stakes = samples(26).map((u) => {
    const sx = x - 26 + u * 52
    const top = y - 8 - 2 * Math.sin(Math.PI * u)
    return `M${num(sx - 0.9)} ${y}V${num(top + 1)}L${num(sx)} ${num(top)}L${num(sx + 0.9)} ${num(top + 1)}V${y}Z`
  }).join('')
  const color = calm ? '#FFB038' : '#B05CFF'
  return (
    <g>
      <path d={`M${x - 46} ${y + 8}Q${x - 32} ${y - 1} ${x} ${y - 2}Q${x + 32} ${y - 1} ${x + 46} ${y + 8}Z`} fill={SHORE} />
      <path d={stakes} fill="#08070C" />
      {[-24, 24].map((dx) => (
        <g key={dx}>
          <path d={`M${x + dx - 3} ${y - 1}V${y - 14}H${x + dx + 3}V${y - 1}Z`} fill="#08070C" />
          <path d={`M${x + dx - 4.5} ${y - 14}L${x + dx} ${y - 20}L${x + dx + 4.5} ${y - 14}Z`} fill="#0A0910" />
        </g>
      ))}
      {!out && GORD_LIGHTS.map(([dx, dy], k) => (
        <g key={k}>
          <rect x={x + dx - 0.6} y={y + dy - 0.8} width={1.2} height={1.4} fill={color} />
          <path d={`M${x + dx} ${HORIZON + 3 + k % 2}v${2 + noise(k + 10080) * 3}`} stroke={color} strokeWidth={0.8} opacity={0.35}>
            {!STILL && <animate attributeName="opacity" values="0.35;0.1;0.35" dur={`${num(1.2 + noise(k + 10090) * 1.4)}s`} repeatCount="indefinite" />}
          </path>
        </g>
      ))}
      <Smoke at={[x - 8, y - 9]} n={3} rise={20} drift={-5} dur={7} r={1.2} />
      <Smoke at={[x + 10, y - 9]} n={3} rise={18} drift={-4} dur={8} r={1.1} />
    </g>
  )
}

/**
 * Juncos e taboas na beira de cá do lago, fora da paliçada: tufos de hastes finas curvando, as espigas marrons das
 * taboas com o pavio por cima, e cada tufo balançando no seu ritmo com o vento.
 */
function Reeds() {
  return (
    <g>
      {REEDS.map(([x, h, cattail], k) => {
        const lean = (noise(k + 10130) - 0.5) * 4
        return (
          <g key={k} transform={`translate(${num(x)} ${num(hill(x) + 1)})`}>
            <g>
              {!STILL && <animateTransform attributeName="transform" type="rotate" values={`0;${num(3 + noise(k + 10140) * 4)};0`} dur={`${num(2.6 + noise(k + 10150) * 2)}s`} begin={`${num(-noise(k + 10160) * 3)}s`} repeatCount="indefinite" />}
              <path d={`M0 0Q${num(lean * 0.3)} ${num(-h * 0.5)} ${num(lean)} ${num(-h)}M-1.5 0Q${num(lean * 0.1 - 3)} ${num(-h * 0.4)} ${num(lean * 0.5 - 4)} ${num(-h * 0.7)}M1.5 0Q${num(2 + lean * 0.2)} ${num(-h * 0.3)} ${num(4 + lean * 0.4)} ${num(-h * 0.55)}`} fill="none" stroke={k % 3 ? '#14121C' : '#1E1A28'} strokeWidth={0.6} strokeLinecap="round" />
              {cattail && (
                <>
                  <ellipse cx={num(lean * 0.92)} cy={num(-h * 0.86)} rx={0.9} ry={2.4} fill="#2A1A12" transform={`rotate(${num(lean * 2)} ${num(lean * 0.92)} ${num(-h * 0.86)})`} />
                  <path d={`M${num(lean * 0.95)} ${num(-h * 0.86 - 2.4)}l${num(lean * 0.05)} -2.4`} stroke="#14121C" strokeWidth={0.4} />
                </>
              )}
            </g>
          </g>
        )
      })}
    </g>
  )
}

/**
 * Cais de tábuas sobre estacas, da margem de cá lago adentro (afinando com a distância), com a canoa de tronco
 * escavado amarrada ao lado, o remo atravessado nela e o reflexo das estacas tremendo na água; a canoa sobe e desce
 * com a marola.
 */
function Pier({ x }: { x: number }) {
  const y = hill(x)
  const along = (u: number): Pt => [x + 5 * u, y - 16 * u]
  const half = (u: number) => 7 - 3.5 * u
  const piles = samples(4).map((u) => along(u))
  const [tx, ty] = along(0.75)
  const planks = samples(9).slice(1, -1).map((u) => {
    const [px, py] = along(u)
    return `M${num(px - half(u))} ${num(py)}H${num(px + half(u))}`
  }).join('')
  return (
    <g>
      {piles.map(([px, py], k) => {
        const w = half(k / 4)
        return (
          <g key={k}>
            <path d={`M${num(px - w)} ${num(py)}v${num(6 - k)}M${num(px + w)} ${num(py)}v${num(6 - k)}`} stroke={TIMBER} strokeWidth={1.4 - k * 0.2} />
            <path d={`M${num(px - w)} ${num(py + 6.5 - k)}v3M${num(px + w)} ${num(py + 6.5 - k)}v3`} stroke="#3A3458" strokeWidth={0.6} strokeDasharray="1 1" opacity={0.4}>
              {!STILL && <animate attributeName="stroke-dashoffset" values="0;2" dur="1.4s" repeatCount="indefinite" />}
            </path>
          </g>
        )
      })}
      <g>
        {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;0 0.7;0 0" dur="3.2s" repeatCount="indefinite" />}
        <path d={`M${num(tx - 30)} ${num(ty + 1)}Q${num(tx - 29)} ${num(ty + 5)} ${num(tx - 22)} ${num(ty + 5)}H${num(tx - 10)}Q${num(tx - 5)} ${num(ty + 5)} ${num(tx - 4)} ${num(ty + 1)}Z`} fill="#1A1210" stroke="#0A0706" strokeWidth={0.5} />
        <path d={`M${num(tx - 28)} ${num(ty + 1.6)}H${num(tx - 6)}`} stroke="#3A2A20" strokeWidth={0.6} />
        <path d={`M${num(tx - 24)} ${num(ty - 1)}L${num(tx - 9)} ${num(ty + 3)}`} stroke="#4A3626" strokeWidth={0.7} />
        <ellipse cx={num(tx - 8)} cy={num(ty + 2.4)} rx={2} ry={0.8} fill="#4A3626" transform={`rotate(15 ${num(tx - 8)} ${num(ty + 2.4)})`} />
        <ellipse cx={num(tx - 17)} cy={num(ty + 5.6)} rx={15} ry={0.8} fill="none" stroke="#3A3458" strokeWidth={0.4} opacity={0.5} />
      </g>
      <path d={`M${num(tx - 6)} ${num(ty + 1)}Q${num(tx - 4)} ${num(ty + 3)} ${num(tx - 2)} ${num(ty + 0.5)}`} fill="none" stroke="#5A4A3A" strokeWidth={0.4} />
      <path d={`M${num(x - 8)} ${num(y)}L${num(along(1)[0] - 5)} ${num(along(1)[1])}H${num(along(1)[0] + 5)}L${num(x + 8)} ${num(y)}Z`} fill={TIMBER} stroke="#0A0706" strokeWidth={0.4} />
      <path d={planks} stroke="#0A0706" strokeWidth={0.35} opacity={0.8} />
      <path d={`M${num(x - 8)} ${num(y)}L${num(along(1)[0] - 5)} ${num(along(1)[1])}`} stroke={TIMBER_LIT} strokeWidth={0.5} opacity={0.6} />
    </g>
  )
}

/**
 * Varal de secar redes na margem: dois forcados fincados, a vara por cima e a rede pendurada em losangos, cedendo no
 * meio, com as boias de casca de árvore na barra de baixo.
 */
function NetRack({ x }: { x: number }) {
  const y = hill(x) + 1
  const top = y - 15
  const sag = (u: number) => y - 5 - 3 * Math.sin(Math.PI * u)
  const n = 8
  const foot = (i: number): Pt => [x - 10 + (i / n) * 20, sag(i / n)]
  const head = (i: number): Pt => [x - 10 + (i / n) * 20, top]
  const mesh = Array.from({ length: n }, (_, i) => `M${pt(head(i))}L${pt(foot(i + 1))}M${pt(head(i + 1))}L${pt(foot(i))}`).join('')
  return (
    <g>
      {[-12, 12].map((dx) => <path key={dx} d={`M${x + dx} ${y}V${top}l${dx < 0 ? -2 : 2} -3M${x + dx} ${top}l${dx < 0 ? 2 : -2} -3`} fill="none" stroke={TIMBER} strokeWidth={1} />)}
      <path d={`M${x - 14} ${top}H${x + 14}`} stroke={TIMBER_LIT} strokeWidth={1} />
      <path d={mesh} fill="none" stroke="#2A2632" strokeWidth={0.35} />
      <path d={`M${pt(foot(0))}${samples(n).slice(1).map((u) => `L${pt([x - 10 + u * 20, sag(u)])}`).join('')}`} fill="none" stroke="#3A3440" strokeWidth={0.5} />
      {samples(4).map((u) => <ellipse key={u} cx={num(x - 10 + u * 20)} cy={num(sag(u) + 0.8)} rx={1.2} ry={0.7} fill="#5A4430" />)}
    </g>
  )
}

/**
 * Aterro de terra ao pé da paliçada, como nos gords eslavos: a crista arredondada de terra batida sobre os caixões
 * de toras, com as pontas das toras aparecendo na encosta.
 */
function Rampart() {
  const [x0, x1] = PALISADE
  const along = samples(30).map((u): Pt => [x0 - 10 + u * (x1 - x0 + 20), hill(x0 - 10 + u * (x1 - x0 + 20))])
  const crest = along.map(([x, y], k) => `${k ? 'L' : 'M'}${num(x)} ${num(y - 5 * Math.sin((Math.PI * k) / 30) ** 0.3)}`).join('')
  return (
    <g>
      <path d={`${crest}L${num(x1 + 10)} 330L${num(x0 - 10)} 330Z`} fill="#120E14" />
      <path d={crest} fill="none" stroke="#2A2236" strokeWidth={0.7} opacity={0.8} />
      {along.slice(2, -2).map(([x, y], k) => <circle key={k} cx={num(x + 3)} cy={num(y - 1.2)} r={1} fill="#1E1612" stroke="#0A0706" strokeWidth={0.3} />)}
    </g>
  )
}

/** Coruja no galho do carvalho: o vulto com as orelhas de pena e os olhos âmbar, que piscam de vez em quando. */
function Owl({ at: [x, y] }: { at: Pt }) {
  return (
    <g>
      <path d={`M${x - 4} ${y + 6}Q${x - 5} ${y} ${x - 3.5} ${y - 4}L${x - 3.6} ${y - 7}L${x - 1.6} ${y - 5}H${x + 1.6}L${x + 3.6} ${y - 7}L${x + 3.5} ${y - 4}Q${x + 5} ${y} ${x + 4} ${y + 6}Q${x} ${y + 8} ${x - 4} ${y + 6}Z`} fill="#0E0C14" />
      <path d={`M${x - 7} ${y + 6.5}H${x + 7}`} stroke={OAK} strokeWidth={1.4} strokeLinecap="round" />
      <g transform={`translate(${x} ${y - 2.4})`}>
        <g>
          {!STILL && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.1;1 1;1 1" keyTimes="0;0.9;0.93;0.96;1" dur="5.5s" repeatCount="indefinite" />}
          {[-1.6, 1.6].map((dx) => <circle key={dx} cx={dx} r={1.1} fill="#E8A030" />)}
          {[-1.6, 1.6].map((dx) => <circle key={dx} cx={dx} r={0.45} fill="#0A0606" />)}
        </g>
      </g>
      <path d={`M${x} ${y - 1.4}l-0.5 1.2h1Z`} fill="#4A3A2A" />
    </g>
  )
}

/**
 * O cavalo sagrado de Svarožič, que os sacerdotes conduziam por entre as lanças fincadas para ler a sorte da guerra:
 * preto, de crina longa, parado perto delas, abaixando a cabeça para pastar e sacudindo o rabo; o luar contorna o
 * lombo.
 */
function Horse({ at: [x, y], uneasy }: { at: Pt; uneasy: boolean }) {
  const neck = (a: number) => `${a} ${x - 12} ${y - 26}`
  const leg = (lx: number, knee: number) => `M${lx} ${y - 17}L${lx + knee} ${y - 8}L${lx} ${y - 1.2}`
  return (
    <g>
      {[[x - 9, -1.2], [x + 10, 1.4]].map(([lx, knee]) => <path key={lx} d={leg(lx + 2, knee)} fill="none" stroke="#06050A" strokeWidth={2.1} strokeLinejoin="round" />)}
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values={`0 ${x + 14} ${y - 26};14 ${x + 14} ${y - 26};-8 ${x + 14} ${y - 26};0 ${x + 14} ${y - 26}`} dur="2.4s" repeatCount="indefinite" />}
        <path d={`M${x + 13} ${y - 26}Q${x + 20} ${y - 24} ${x + 19} ${y - 13}Q${x + 18.5} ${y - 9} ${x + 20} ${y - 6}`} fill="none" stroke="#0A0810" strokeWidth={2.6} strokeLinecap="round" />
        <path d={`M${x + 14} ${y - 25}Q${x + 22} ${y - 20} ${x + 21} ${y - 8}`} fill="none" stroke="#1A1622" strokeWidth={0.6} />
      </g>
      <path d={`M${x - 14} ${y - 24}Q${x - 12} ${y - 30} ${x - 4} ${y - 30}Q${x + 8} ${y - 31} ${x + 13} ${y - 27}Q${x + 16} ${y - 22} ${x + 13} ${y - 17}Q${x + 4} ${y - 15} ${x - 4} ${y - 16}Q${x - 12} ${y - 16} ${x - 14} ${y - 20}Z`} fill="#0A0810" />
      <path d={`M${x - 10} ${y - 29.4}Q${x} ${y - 31.6} ${x + 12} ${y - 27.4}`} fill="none" stroke="#5A5478" strokeWidth={0.6} opacity={0.6} />
      {[[x - 10, -1.2], [x + 8, 1.4]].map(([lx, knee], k) => (
        <path key={lx} d={leg(lx, knee)} fill="none" stroke="#0A0810" strokeWidth={2.3} strokeLinejoin="round">
          {/* Inquieto, bate a pata da frente no chão. */}
          {!STILL && uneasy && k === 0 && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;-0.6 -2.4;0 0" keyTimes="0;0.6;0.75;0.85" dur="1.7s" repeatCount="indefinite" />}
        </path>
      ))}
      {[x - 10, x - 8, x + 8, x + 12].map((hx) => <path key={hx} d={`M${hx - 1.4} ${y}h2.8l-0.4 -1.6h-2Z`} fill="#1A1620" />)}
      <g>
        {!STILL && (uneasy
          ? <animateTransform attributeName="transform" type="rotate" values={[0, -14, 2, -9, 0].map(neck).join(';')} keyTimes="0;0.12;0.3;0.45;1" dur="2.8s" repeatCount="indefinite" />
          : <animateTransform attributeName="transform" type="rotate" values={[0, 0, 34, 30, 34, 0].map(neck).join(';')} keyTimes="0;0.3;0.42;0.6;0.75;1" dur="11s" repeatCount="indefinite" />)}
        <path d={`M${x - 11} ${y - 29}L${x - 17} ${y - 41}Q${x - 19} ${y - 44} ${x - 22} ${y - 43}L${x - 28.5} ${y - 35.5}Q${x - 30} ${y - 33} ${x - 27} ${y - 32}L${x - 21} ${y - 35}L${x - 14} ${y - 20}Z`} fill="#0A0810" />
        <path d={`M${x - 19.5} ${y - 42.5}l0.6 -4l1.8 3.6M${x - 21.5} ${y - 42.5}l-0.2 -3.6l1.6 3`} fill="#0A0810" stroke="#0A0810" strokeWidth={0.5} />
        <circle cx={x - 22.4} cy={y - 39.6} r={0.5} fill="#5A5478" />
        <path d={`M${x - 28} ${y - 33.4}l0.8 0.4`} stroke="#3A3448" strokeWidth={0.4} />
        <path d={samples(6).map((u) => `M${num(x - 11 - 7 * u)} ${num(y - 29 - 13 * u)}q2 1 1.6 ${num(4 + 2 * u)}`).join('')} fill="none" stroke="#141020" strokeWidth={0.9} strokeLinecap="round" />
        <path d={`M${x - 18} ${y - 42}q-3 0 -4.5 2.5`} fill="none" stroke="#141020" strokeWidth={0.8} />
      </g>
    </g>
  )
}

/**
 * Corvo empoleirado no chifre do crânio de auroque, virando a cabeça de um lado para o outro; com a bruxaria acesa,
 * o olho reluz violeta. flip o vira para a direita.
 */
function Raven({ at: [x, y], flip, seed, lit }: { at: Pt; flip?: boolean; seed: number; lit: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1.3 : 1.3} 1.3)`}>
      <path d="M-1 1L-1.6 3M1 1L1.4 3" stroke="#1A1620" strokeWidth={0.4} />
      <path d="M-4.6 -1.6Q-3 -4.6 0.8 -4.2Q4 -3.6 5 -1.2L9.4 0.6L8.6 1.4L4 0.6Q1 1.6 -2 1Q-4.4 0.4 -4.6 -1.6Z" fill="#06050A" />
      <path d="M-1 -3.6Q2 -3.4 4 -1" fill="none" stroke="#3A3458" strokeWidth={0.4} opacity={0.7} />
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="0 -3.4 -3;0 -3.4 -3;-26 -3.4 -3;-22 -3.4 -3;14 -3.4 -3;0 -3.4 -3" keyTimes="0;0.35;0.45;0.6;0.75;1" dur={`${num(6 + noise(seed) * 3)}s`} repeatCount="indefinite" />}
        <path d="M-3 -3.2Q-4.6 -6.4 -6.4 -5.6L-9.6 -5L-6.6 -4.2Q-5.8 -2.4 -3.6 -2Z" fill="#06050A" />
        <circle cx={-5.6} cy={-5} r={0.4} fill="#3A3448" />
        <circle className="rethra-fade" cx={-5.6} cy={-5} r={0.5} fill="#D8A8FF" style={fade(lit)} />
      </g>
    </g>
  )
}

/** Samambaia: frondes arqueadas saindo da touceira, com os folíolos alternados afinando para a ponta. */
function Fern({ at: [x, y], k, seed }: { at: Pt; k: number; seed: number }) {
  const fronds = [-150, -120, -95, -70, -40].map((deg, j) => {
    const len = (12 + noise(seed + j) * 6) * k
    const a = (deg * Math.PI) / 180
    const spine = samples(7).map((t): Pt => [x + Math.cos(a) * len * t, y + Math.sin(a) * len * t + len * 0.45 * t * t])
    const leaflets = spine.slice(1, -1).map(([px, py], i) => {
      const side = i % 2 ? 1 : -1
      const size = (1 - i / 7) * 3.6 * k
      return `M${num(px)} ${num(py)}q${num(-Math.sin(a) * size * side * 0.5)} ${num(Math.cos(a) * size * side * 0.5 - size * 0.3)} ${num(-Math.sin(a) * size * side + Math.cos(a) * 1.2)} ${num(Math.cos(a) * size * side + 0.6)}`
    }).join('')
    return `M${pt(spine[0])}${spine.slice(1).map((p) => `L${pt(p)}`).join('')}${leaflets}`
  }).join('')
  return <path d={fronds} fill="none" stroke="#1E2C24" strokeWidth={0.7} strokeLinecap="round" />
}

/** Mata-moscas (Amanita muscaria), o cogumelo dos ritos: o pé claro com o anel e o chapéu vermelho de pintas brancas. */
function Amanita({ at: [x, y], k }: { at: Pt; k: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-1 0Q-1.4 -3 -0.9 -6H0.9Q1.4 -3 1 0Z" fill="#8A8278" />
      <path d="M-1.6 -4Q0 -3.2 1.6 -4L1.2 -4.8H-1.2Z" fill="#A49C90" />
      <path d="M-4.6 -5.6Q-4.2 -10 0 -10.4Q4.2 -10 4.6 -5.6Q0 -6.6 -4.6 -5.6Z" fill="#8A1A14" stroke="#4A0A08" strokeWidth={0.3} />
      <path d="M-3.6 -7.6Q-2 -9.6 0.6 -9.8" fill="none" stroke="#C44A3A" strokeWidth={0.5} opacity={0.6} />
      {[[-2.6, -7], [-0.6, -8.8], [1.6, -7.6], [3, -6.4], [-1, -6.8], [0.6, -9.8]].map(([dx, dy], j) => <circle key={j} cx={dx} cy={dy} r={0.45} fill="#E8E0D0" />)}
    </g>
  )
}

/**
 * Pedra das oferendas diante do ídolo: a laje chata, a tigela de barro com grãos, o chifre de beber deitado (o
 * hidromel que se derramava para o deus), o pão redondo e as penas de galo.
 */
function Offering({ at: [x, y] }: { at: Pt }) {
  return (
    <g>
      <path d={blob([x, y - 2], 13, 3.4, 10300, 0.25)} fill="#2A2630" stroke="#3E3846" strokeWidth={0.5} />
      <path d={`M${x - 12} ${y - 1.6}Q${x} ${y + 1.4} ${x + 12} ${y - 1.6}`} fill="none" stroke="#14121A" strokeWidth={0.8} />
      <path d={`M${x - 9} ${y - 4}Q${x - 9} ${y - 0.6} ${x - 5} ${y - 0.6}Q${x - 1} ${y - 0.6} ${x - 1} ${y - 4}Z`} fill="#5A3826" stroke="#2A1A10" strokeWidth={0.4} />
      <ellipse cx={x - 5} cy={y - 4} rx={4} ry={1} fill="#8A7246" />
      <path d={`M${x - 7} ${y - 4.2}h0.6M${x - 5} ${y - 4.4}h0.6M${x - 3.6} ${y - 3.8}h0.6`} stroke="#C0A060" strokeWidth={0.5} strokeLinecap="round" />
      <path d={`M${x + 1} ${y - 3.4}Q${x + 6} ${y - 1.6} ${x + 10} ${y - 5.6}L${x + 9} ${y - 6.6}Q${x + 6} ${y - 4} ${x + 1.4} ${y - 5}Z`} fill="#C8BCA2" stroke="#5A5040" strokeWidth={0.4} />
      <path d={`M${x + 1.2} ${y - 4.2}l-1.6 1.4`} stroke="#4A2A6A" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
      <path d={blob([x + 6.4, y - 6.6], 2.4, 1.4, 10310, 0.2)} fill="#6A4A2A" />
      <path d={`M${x + 5} ${y - 7}q1.4 -0.6 2.8 0`} fill="none" stroke="#9A7448" strokeWidth={0.4} />
      <path d={`M${x - 11} ${y - 4}q-2 -4 -1 -7M${x - 10} ${y - 4}q-0.4 -4 1.4 -6`} fill="none" stroke="#3A1A14" strokeWidth={0.8} strokeLinecap="round" />
    </g>
  )
}

/** Vaga-lumes da noite calma voando baixo sobre o chão do bosque, piscando verde-amarelo. */
function Fireflies() {
  return (
    <g>
      {FIREFLIES.map(([[x, y], dur, delay], k) => (
        <circle key={k} cx={num(x)} cy={num(y)} r={0.9} fill="#E8F27A" opacity={0}>
          <animateMotion path={`M0 0q${num(6 + noise(k + 10440) * 8)} -6 ${num(12 * (noise(k + 10450) - 0.3))} ${num(-4 - noise(k + 10460) * 6)}t${num(-8 + noise(k + 10470) * 6)} 4`} dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.95;0.2;0.8;0" keyTimes="0;0.15;0.35;0.5;1" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  )
}

/** Folhas de carvalho caindo dos galhos do bosque, rodopiando de um lado para o outro até o chão. */
function Leaves() {
  return (
    <g>
      {LEAVES.map(([x, dur, delay], k) => (
        <path key={k} d={LEAF} fill={k % 2 ? '#2A1E14' : '#3A2614'} opacity={0}>
          <animateMotion path={`M${num(x)} 170q12 25 0 45q-12 25 0 45q12 25 2 45`} rotate="auto" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.1;0.85;1" dur={`${num(dur)}s`} begin={`${num(delay)}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  )
}

/** Ninfeias rente à margem: as folhas redondas com o corte até o centro e, em algumas, a flor branca fechada da noite. */
function Lilies() {
  return (
    <g>
      {LILIES.map(([[x, y], r, flower], k) => (
        <g key={k}>
          <path d={`M${x} ${y}L${num(x + r * 0.9)} ${num(y - r * 0.18)}A${r} ${num(r * 0.36)} 0 1 1 ${num(x + r * 0.95)} ${num(y + r * 0.08)}Z`} fill="#14221C" stroke="#22342A" strokeWidth={0.3} />
          <path d={`M${num(x - r * 0.6)} ${y}H${num(x + r * 0.4)}`} stroke="#1E2E26" strokeWidth={0.25} />
          {flower && (
            <g transform={`translate(${x} ${num(y - r * 0.2)})`}>
              <path d="M-1.6 0Q-1.4 -1.8 0 -2.6Q1.4 -1.8 1.6 0Q0 0.6 -1.6 0Z" fill="#C8C2D8" />
              <path d="M-2.4 0.2Q-2.2 -1 -1 -1.4M2.4 0.2Q2.2 -1 1 -1.4" fill="none" stroke="#A8A2BC" strokeWidth={0.5} />
            </g>
          )}
        </g>
      ))}
    </g>
  )
}

/** Peixe pulando no lago de tempos em tempos: os anéis abrindo na água e sumindo. */
function Splashes() {
  return (
    <g>
      {SPLASHES.map(([[x, y], dur, delay], k) => [0, 0.5].map((lag) => (
        <g key={`${k}${lag}`} transform={`translate(${x} ${y})`}>
          <ellipse rx={2} ry={0.5} fill="none" stroke="#8A84B0" strokeWidth={0.4} opacity={0}>
            <animateTransform attributeName="transform" type="scale" values="1;1;5;5" keyTimes={`0;${num(lag / dur)};${num((lag + 2) / dur)};1`} dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.8;0;0" keyTimes={`0;${num(lag / dur + 0.01)};${num((lag + 2) / dur)};1`} dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
          </ellipse>
        </g>
      )))}
    </g>
  )
}

/**
 * Garça-real pescando na água rasa entre os juncos: as pernas finas, o corpo cinza de asas fechadas, o pescoço em S
 * que de tempos em tempos se estica e mergulha o bico, e o penacho da nuca.
 */
function Heron({ at: [x, y] }: { at: Pt }) {
  return (
    <g>
      <path d={`M${x - 1} ${y}L${x - 0.6} ${y - 9}M${x + 1.4} ${y}L${x + 0.8} ${y - 9}`} stroke="#3A3846" strokeWidth={0.5} />
      <path d={`M${x - 4} ${y - 12}Q${x - 3} ${y - 16} ${x + 1} ${y - 16}Q${x + 5} ${y - 15} ${x + 7} ${y - 10}L${x + 3} ${y - 9.6}Q${x - 2} ${y - 8.4} ${x - 4} ${y - 12}Z`} fill="#2A2836" />
      <path d={`M${x - 2} ${y - 15.4}Q${x + 2} ${y - 15.6} ${x + 5} ${y - 12}`} fill="none" stroke="#5A5874" strokeWidth={0.4} opacity={0.7} />
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values={`0 ${x - 3} ${y - 14};0 ${x - 3} ${y - 14};-50 ${x - 3} ${y - 14};-50 ${x - 3} ${y - 14};0 ${x - 3} ${y - 14}`} keyTimes="0;0.7;0.76;0.82;1" dur="9s" repeatCount="indefinite" />}
        <path d={`M${x - 3} ${y - 14}Q${x - 1} ${y - 18} ${x - 4} ${y - 20}Q${x - 6.5} ${y - 22} ${x - 4.4} ${y - 24.4}`} fill="none" stroke="#2A2836" strokeWidth={1.4} strokeLinecap="round" />
        <path d={`M${x - 4.4} ${y - 24.6}L${x - 9.6} ${y - 23.6}L${x - 4} ${y - 23.4}Z`} fill="#8A7A4A" />
        <path d={`M${x - 3.6} ${y - 25}q2 -0.4 3.4 0.8`} fill="none" stroke="#06050A" strokeWidth={0.4} />
      </g>
    </g>
  )
}

/**
 * Os estandartes sagrados (vexilla) que Thietmar conta guardados no templo e levados para fora só na guerra: com o
 * dragão desperto, as duas lanças com os panos de franja tremulando à porta.
 */
function Vexilla({ at: [x, y] }: { at: Pt }) {
  return (
    <g>
      {[-1, 1].map((side) => {
        const px = x + side * 48
        const cloth = (lift: number) => `M${px} ${y - 58}Q${px + side * 8} ${y - 58 - lift} ${px + side * 16} ${y - 57}L${px + side * 15} ${y - 47}Q${px + side * 8} ${y - 48 + lift} ${px} ${y - 48}Z`
        return (
          <g key={side} className="rethra-omen">
            <path d={`M${px} ${y}V${y - 62}`} stroke={TIMBER_LIT} strokeWidth={0.9} />
            <path d={`M${px} ${y - 62}l-1.2 -1.6l1.2 -4l1.2 4Z`} fill="#8A8A90" />
            <path d={cloth(2)} fill={side < 0 ? '#5A1A1E' : '#1A1A22'} stroke="#0A0706" strokeWidth={0.3}>
              {!STILL && <animate attributeName="d" values={`${cloth(2)};${cloth(-1.5)};${cloth(2)}`} dur={`${side < 0 ? 2.1 : 2.6}s`} repeatCount="indefinite" />}
            </path>
            <path d={`M${px + side * 15} ${y - 47}${`v1.8m${-side * 3} -1.8`.repeat(5)}`} fill="none" stroke="#8A6A3A" strokeWidth={0.4} />
            <circle cx={px + side * 8} cy={y - 53} r={2} fill="none" stroke="#B89A5A" strokeWidth={0.5} opacity={0.8} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Cultista de Rethra, de pé com os pés em (0, 0) e virado para a esquerda: o manto escuro até o chão, o capuz fundo
 * com a sombra do rosto e, com a bruxaria acesa, os olhos reluzindo violeta. Os ritos:
 *  walk: anda com a tocha erguida, o manto abrindo a cada passo e o corpo subindo e descendo;
 *  pray: ajoelhado de mãos juntas, curvando-se e se erguendo devagar;
 *  ecstasy: de pé com os braços erguidos para o dragão, balançando em transe;
 *  drum: bate o tambor de moldura com a baqueta, mais depressa com a bruxaria;
 *  bow: prostrado, de braços estendidos no chão (a derrota do dragão).
 */
type Rite = 'walk' | 'pray' | 'ecstasy' | 'drum' | 'bow'
const ROBE = 'M-4 0L-4.8 -2Q-4.4 -10 -3.6 -15Q-3 -19 0 -19.6Q3 -19 3.6 -15Q4.4 -10 4.8 -2L4 0Z'
// O manto num passo: a barra abre para a frente (esquerda) e para trás.
const ROBE_FORE = 'M-5.6 0L-5.8 -2Q-4.6 -10 -3.6 -15Q-3 -19 0 -19.6Q3 -19 3.6 -15Q4.2 -10 4.2 -2L3.4 0Z'
const ROBE_AFT = 'M-3.4 0L-4.2 -2Q-4.2 -10 -3.6 -15Q-3 -19 0 -19.6Q3 -19 3.6 -15Q4.8 -10 5.8 -2L5.6 0Z'
const KNEEL = 'M-4.4 0Q-5 -1.4 -4.6 -4Q-4 -9 -2.6 -12Q-1.6 -14 1 -14Q3.6 -13.4 4.4 -9Q6.4 -4 7.8 -1L7.6 0Z'
const HOOD = 'M-3.4 -17.4Q-4.2 -23 -0.4 -24.6Q3.6 -24 3.6 -18.6Q2.2 -16.6 0 -16.6Q-2.2 -16.6 -3.4 -17.4Z'
const CLOAK = '#140F18'
const CLOAK_RIM = '#3A2A48'

function Cultist({ rite, calm, lit, seed }: { rite: Rite; calm: boolean; lit: number; seed: number }) {
  const kneel = rite === 'pray' || rite === 'bow'
  const beat = lit > 0 ? 0.34 : 0.6
  // Ajoelhado, o tronco desce e o quadril fica em (1.5, -4), onde o corpo dobra para se curvar.
  const upper = kneel ? 'translate(1.5 5.6)' : undefined
  const bend = rite === 'pray' ? '0;0;26;26;0' : '-4;5;-4'
  const pivot = kneel ? '0 -9.6' : '0 0'
  return (
    <g>
      <ellipse cx={kneel ? 1.6 : 0} rx={kneel ? 8 : 6} ry={1.1} fill="#050406" opacity={0.6} />
      {/* A poça de luz que a tocha joga no chão, tremendo com a chama. */}
      {rite === 'walk' && (
        <ellipse cx={-4} rx={10} ry={1.8} fill={`url(#rethra-glow-${calm ? 'o' : 'v'})`}>
          {!STILL && <animate attributeName="opacity" values="1;0.7;0.95;0.8;1" dur={`${num(0.7 + noise(seed + 5) * 0.4)}s`} repeatCount="indefinite" />}
        </ellipse>
      )}
      {kneel
        ? <path d={KNEEL} fill={CLOAK} />
        : (
          <path d={ROBE} fill={CLOAK}>
            {!STILL && rite === 'walk' && <animate attributeName="d" values={`${ROBE_FORE};${ROBE};${ROBE_AFT};${ROBE};${ROBE_FORE}`} dur="1s" repeatCount="indefinite" />}
          </path>
        )}
      <path d={kneel ? 'M-2.6 -12Q-1.6 -14 1 -14Q3.6 -13.4 4.4 -9' : 'M-3.6 -15Q-3 -19 0 -19.6Q3 -19 3.6 -15Q4.4 -10 4.8 -2'} fill="none" stroke={CLOAK_RIM} strokeWidth={0.4} opacity={0.8} />
      {/* Dobras do pano caindo dos ombros (ajoelhado, do quadril para trás). */}
      <path d={kneel ? 'M0 -12Q2 -7 5.4 -1.6M-2 -10Q-2.4 -5 -3.4 -0.6' : 'M-1.6 -15Q-2.4 -8 -2.8 -1M1.4 -15Q1.8 -8 2.6 -1M0 -13.6Q0 -7 0.3 -1'} fill="none" stroke="#08060A" strokeWidth={0.45} opacity={0.85} />
      {/* A tocha acende a frente do manto, do lado dela. */}
      {rite === 'walk' && <ellipse cx={-4.6} cy={-11} rx={4} ry={9} fill={`url(#rethra-glow-${calm ? 'o' : 'v'})`} opacity={0.6} clipPath="url(#rethra-robe)" />}
      <g transform={upper}>
        <g transform={rite === 'bow' ? `rotate(38 ${pivot})` : undefined}>
          {!STILL && (rite === 'pray' || rite === 'ecstasy') && (
            <animateTransform attributeName="transform" type="rotate" values={bend.split(';').map((a) => `${a} ${pivot}`).join(';')} keyTimes={rite === 'pray' ? '0;0.3;0.5;0.8;1' : undefined} dur={rite === 'pray' ? '5s' : `${num(1.8 + noise(seed) * 0.6)}s`} begin={`${num(-noise(seed + 1) * 3)}s`} repeatCount="indefinite" />
          )}
          {!STILL && rite === 'walk' && <animateTransform attributeName="transform" type="translate" values="0 0;0 -0.5;0 0;0 -0.5;0 0" dur="1s" repeatCount="indefinite" />}
          {rite === 'walk' && (
            <>
              <path d="M-1.6 -16Q-4 -14.4 -5.4 -12.6" fill="none" stroke={CLOAK} strokeWidth={2.2} strokeLinecap="round" />
              <path d="M-5.6 -10.6L-6.8 -24" stroke={TIMBER} strokeWidth={0.7} />
              <circle cx={-5.6} cy={-12} r={0.8} fill="#8A7A6A" />
              <Fire at={[-6.8, -24]} k={0.26} seed={seed + 3} calm={calm} />
            </>
          )}
          {rite === 'pray' && <path d="M-1.6 -16Q-4 -15.4 -5 -17.6" fill="none" stroke={CLOAK} strokeWidth={2.2} strokeLinecap="round" />}
          {rite === 'bow' && <path d="M-1.6 -16Q-4.6 -13.6 -7.6 -11" fill="none" stroke={CLOAK} strokeWidth={2.2} strokeLinecap="round" />}
          {rite === 'ecstasy' && (
            <>
              <path d="M-2 -17Q-4.4 -21 -5.8 -26.4M2 -17Q4.4 -21 5.8 -26.4" fill="none" stroke={CLOAK} strokeWidth={2} strokeLinecap="round" />
              {[-5.9, 5.9].map((hx) => <circle key={hx} cx={hx} cy={-27} r={0.8} fill="#8A7A6A" />)}
              {[-5.9, 5.9].map((hx) => (
                <circle key={hx} className="rethra-fade" cx={hx} cy={-27} r={3.4} fill="url(#rethra-glow-v)" style={fade(lit)}>
                  {!STILL && <animate attributeName="r" values="3.4;4.6;3.4" dur="1.3s" repeatCount="indefinite" />}
                </circle>
              ))}
            </>
          )}
          {rite === 'drum' && (
            <>
              <path d="M-1.4 -16Q-3.6 -15.4 -4.6 -14.6" fill="none" stroke={CLOAK} strokeWidth={2.2} strokeLinecap="round" />
              <ellipse cx={-5.6} cy={-15} rx={1.4} ry={4.6} fill="#8A7456" stroke="#3A2A1A" strokeWidth={0.5} />
              <path d="M-5.2 -18.4L-5.9 -11.6" stroke="#B89A6A" strokeWidth={0.3} opacity={0.6} />
              <g>
                {!STILL && <animateTransform attributeName="transform" type="rotate" values="0 1.4 -16;-24 1.4 -16;6 1.4 -16;0 1.4 -16" keyTimes="0;0.4;0.55;1" dur={`${beat}s`} repeatCount="indefinite" />}
                <path d="M1.4 -16Q0 -13 -2.6 -13.4" fill="none" stroke={CLOAK} strokeWidth={2.2} strokeLinecap="round" />
                <path d="M-2.6 -13.4L-4.4 -16.6" stroke="#6A5440" strokeWidth={0.6} strokeLinecap="round" />
              </g>
            </>
          )}
          <path d={HOOD} fill={CLOAK} stroke={CLOAK_RIM} strokeWidth={0.35} />
          <ellipse cx={-2.2} cy={-20.2} rx={1.3} ry={1.9} fill="#050307" />
          {[-2.7, -1.5].map((ex) => <circle key={ex} className="rethra-fade" cx={ex} cy={-20.6} r={0.32} fill="#D8A8FF" style={fade(lit)} />)}
        </g>
      </g>
    </g>
  )
}

/**
 * Reza do sacerdote em transe: runas violeta saindo das mãos erguidas, subindo e derivando na direção do dragão
 * enquanto crescem e se apagam, uma depois da outra.
 */
function Chant() {
  const [x, y] = PRIEST
  return (
    <g>
      {RUNES.map((d, k) => {
        const dur = 4.2
        const begin = `${num((-k * dur) / RUNES.length)}s`
        const drift = 14 + noise(k + 10900) * 20
        return (
          <g key={k} transform={`translate(${x + 6 - k % 2 * 12} ${y - 28})`}>
            <path d={d} fill="none" stroke="#D8A8FF" strokeWidth={0.7} strokeLinecap="round" opacity={0}>
              <animateTransform attributeName="transform" type="translate" values={`0 0;${num(drift)} -46`} dur={`${dur}s`} begin={begin} repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="scale" additive="sum" values="0.6;1.4" dur={`${dur}s`} begin={begin} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0.95;0.6;0" keyTimes="0;0.2;0.7;1" dur={`${dur}s`} begin={begin} repeatCount="indefinite" />
            </path>
          </g>
        )
      })}
    </g>
  )
}

/** Corvo em voo, batendo as asas e rodando em volta de (x, y) num círculo achatado de raio r, grasnando à bruxaria. */
function RavenFlight({ at: [x, y], r, dur, delay }: { at: Pt; r: number; dur: number; delay: number }) {
  const up = 'M0 0Q-4 -5 -11 -6Q-7 -2 -8 0Q-4 -1 -2 1L-6 2.4L-1 2Q1 2.6 3 1.4Q5 1 6.6 1.6Q5.4 0 3.4 -0.2Q4 -5 9 -6.4Q3 -5 0 0Z'
  const down = 'M0 0Q-4 1.4 -10 5Q-6 4.6 -6.6 6.4Q-3 3 -2 1L-6 2.4L-1 2Q1 2.6 3 1.4Q5 1 6.6 1.6Q5.4 0 3.4 -0.2Q5 2.4 8 6Q3 2 0 0Z'
  return (
    <path d={up} fill="#06050A">
      <animate attributeName="d" values={`${up};${down};${up}`} dur="0.5s" repeatCount="indefinite" />
      <animateMotion path={`M${x + r} ${y}a${r} ${num(r * 0.3)} 0 1 0 ${-2 * r} 0a${r} ${num(r * 0.3)} 0 1 0 ${2 * r} 0`} dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
    </path>
  )
}

/**
 * A procissão de tochas entre o ídolo e a fogueira: os cultistas em fila, um atrás do outro, indo até a ponta, dando
 * meia-volta e voltando; parada quando o movimento está reduzido.
 */
function Procession({ calm, lit }: { calm: boolean; lit: number }) {
  const { from, to, dur, lags } = PROCESSION
  return (
    <g>
      {lags.map((lag, k) => (
        <g key={k} transform={STILL ? `translate(${from + 30 * k} 305)` : undefined}>
          {!STILL && <animateMotion path={`M${from} 305H${to}`} keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" dur={`${dur}s`} begin={`${-lag}s`} repeatCount="indefinite" />}
          <g>
            {!STILL && <animateTransform attributeName="transform" type="scale" values="-1 1;1 1" keyTimes="0;0.5" calcMode="discrete" dur={`${dur}s`} begin={`${-lag}s`} repeatCount="indefinite" />}
            <Cultist rite="walk" calm={calm} lit={lit} seed={10800 + k * 11} />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * Sentinela na paliçada, pequena pela distância, andando de torre a torre pelo adarve com a tocha e voltando; a
 * altura acompanha o morro.
 */
function Sentry({ calm, lit }: { calm: boolean; lit: number }) {
  const walk = `M${pt(WALL_WALK[0])}${WALL_WALK.slice(1).map((p) => `L${pt(p)}`).join('')}`
  return (
    <g transform={STILL ? `translate(${pt(WALL_WALK[4])})` : undefined}>
      {!STILL && <animateMotion path={walk} keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" dur="40s" repeatCount="indefinite" />}
      <g>
        {!STILL && <animateTransform attributeName="transform" type="scale" values="-0.42 0.42;0.42 0.42" keyTimes="0;0.5" calcMode="discrete" dur="40s" repeatCount="indefinite" />}
        <g transform={STILL ? 'scale(0.42)' : undefined}><Cultist rite="walk" calm={calm} lit={lit} seed={10850} /></g>
      </g>
    </g>
  )
}

/**
 * Barqueiro atravessando o lago devagar: a canoa escura, o vulto encapuzado remando (o remo entra e sai da água), a
 * lanterna na proa e o rastro de marola atrás; com a lanterna laranja na calma e violeta com a bruxaria.
 */
function Boat({ calm, out }: { calm: boolean; out: boolean }) {
  const color = calm ? '#FFB038' : '#B05CFF'
  return (
    <g transform={STILL ? 'translate(470 216)' : undefined}>
      {!STILL && <animateMotion path={`M${W + 30} 216H-30`} dur="80s" begin="-22s" repeatCount="indefinite" />}
      <path d="M-9 0Q-8 2.4 -4 2.4H5Q8.6 2.4 9.4 -0.6Z" fill="#08070C" />
      <path d="M9.4 1H22M10 2.2H18" stroke="#3A3458" strokeWidth={0.4} opacity={0.5} />
      <path d="M1 0V-4.6Q1.4 -7 3 -7Q4.6 -7 4.8 -4.6V0Z" fill="#0A0910" />
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="-20 2.6 -3.6;24 2.6 -3.6;-20 2.6 -3.6" dur="2.6s" repeatCount="indefinite" />}
        <path d="M2.6 -3.6L8.6 3.4" stroke="#1A1620" strokeWidth={0.5} />
      </g>
      <path d="M-7.6 0V-4" stroke="#1A1620" strokeWidth={0.4} />
      {!out && (
        <>
          <circle cx={-7.6} cy={-4.6} r={3} fill={`url(#rethra-glow-${calm ? 'o' : 'v'})`} />
          <rect x={-8.2} y={-5.4} width={1.2} height={1.4} fill={color} />
          <path d="M-7.6 2.6v3" stroke={color} strokeWidth={0.7} opacity={0.35} />
        </>
      )}
    </g>
  )
}

function FarLayer({ calm, lit, out }: { calm: boolean; lit: number; out: boolean }) {
  return (
    <g>
      <Gord calm={calm} out={out} />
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
      <Lilies />
      <Heron at={HERON} />
      <Pier x={PIER} />
      <path d={HILL} fill="#0E0B12" />
      <path d={`M0 ${num(hill(0))}${samples(68).slice(1).map((u) => `L${num(u * W)} ${num(hill(u * W))}`).join('')}`} fill="none" stroke="#2A2236" strokeWidth={0.8} opacity={0.7} />
      <Reeds />
      <NetRack x={NET_RACK} />
      {OAKS.map(([x, h, w], k) => <Oak key={k} x={x} y={hill(x) + 2} h={h} w={w} seed={8400 + k * 31} lit={lit} />)}
      <Owl at={[OAKS[3][0] - 9, hill(OAKS[3][0]) - OAKS[3][1] * 0.52]} />
      <Temple at={TEMPLE} calm={calm} out={out} />
      {!calm && !out && <Vexilla at={TEMPLE} />}
      {HUTS.map(([x, w], k) => <Hut key={x} x={x} y={Math.round(hill(x)) - 16} w={w} seed={10200 + k * 13} calm={calm} out={out} />)}
      <path d={stakes} fill={TIMBER} stroke="#0A0706" strokeWidth={0.4} />
      <path d={`M${x0} ${num(hill(x0) - 10)}${samples(20).slice(1).map((u) => `L${num(x0 + u * (x1 - x0))} ${num(hill(x0 + u * (x1 - x0)) - 10)}`).join('')}`} fill="none" stroke="#0A0706" strokeWidth={1.4} opacity={0.8} />
      <Rampart />
      {!out && <Sentry calm={calm} lit={lit} />}
      {TOWERS.map((x, k) => <Tower key={x} x={x} y={Math.round(hill(x))} calm={calm} seed={8500 + k * 7} out={out} />)}
    </g>
  )
}

function NearLayer({ calm, lit, out }: { calm: boolean; lit: number; out: boolean }) {
  return (
    <g>
      {SKULL_POLES.map((x) => <SkullPole key={x} x={x} y={305} />)}
      {lit >= 0.75 && !STILL
        ? SKULL_POLES.slice(0, 2).map((x, k) => <RavenFlight key={x} at={[x + 20, 226 - k * 10]} r={26 + k * 8} dur={6 + k * 2} delay={-k * 2.5} />)
        : (
          <>
            <Raven at={[SKULL_POLES[0] + 12, 252]} seed={10600} lit={lit} />
            <Raven at={[SKULL_POLES[2] - 12, 252]} flip seed={10610} lit={lit} />
          </>
        )}
      {!STILL && !calm && !out && <Chant />}
      {IDOLS.map(([x, h]) => <Idol key={x} x={x} y={305} h={h} />)}
      {SPEARS.map((x, k) => spear(x, 305, k ? -22 : 22))}
      <Horse at={HORSE} uneasy={!calm && !out} />
      <path d={FLOOR} fill="url(#rethra-floor)" />
      {STONES.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, 8600 + k * 7, 0.35)} fill="#1E1A22" stroke="#34303A" strokeWidth={0.5} />)}
      {TUFTS.map(([x, y], k) => <path key={k} d={`M${num(x - 3)} ${num(y)}q1 -5 -1 -8M${num(x)} ${num(y)}q0 -6 2 -9M${num(x + 3)} ${num(y)}q-1 -4 2 -6`} fill="none" stroke={k % 3 ? '#1E1C26' : '#2A2436'} strokeWidth={0.8} strokeLinecap="round" />)}
      <Offering at={OFFERING} />
      <g transform={`translate(${pt(PRIEST)}) scale(-1 1)`}><Cultist rite={out ? 'bow' : calm ? 'pray' : 'ecstasy'} calm={calm} lit={lit} seed={10870} /></g>
      <g transform={`translate(${pt(DRUMMER)})`}><Cultist rite={out ? 'bow' : 'drum'} calm={calm} lit={lit} seed={10880} /></g>
      {!out && <Procession calm={calm} lit={lit} />}
      {FERNS.map(([at, k], j) => <Fern key={j} at={at} k={k} seed={10700 + j * 7} />)}
      {AMANITAS.map(([at, k], j) => <Amanita key={j} at={at} k={k} />)}
      {FIRES.map(([x, k], j) => <Fire key={x} at={[x, 306]} k={k} seed={8700 + j * 11} calm={calm} out={out} />)}
      {!STILL && calm && <Fireflies />}
      {!STILL && <Leaves />}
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
        <radialGradient id="rethra-milky">
          <stop offset="0" stopColor="#B8B0D8" stopOpacity={0.16} />
          <stop offset=".6" stopColor="#8A80B0" stopOpacity={0.07} />
          <stop offset="1" stopColor="#8A80B0" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="rethra-meteor" gradientUnits="userSpaceOnUse" x1={-26} y1={0} x2={0} y2={0}>
          <stop offset="0" stopColor="#E8E4F4" stopOpacity={0} />
          <stop offset="1" stopColor="#FFFFFF" />
        </linearGradient>
        <clipPath id="rethra-robe"><path d={ROBE} /></clipPath>
        <clipPath id="rethra-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#rethra-frame)">
        <rect width={W} height={330} fill="url(#rethra-sky)" />
        <rect className="rethra-fade" width={W} height={HORIZON + 10} fill="url(#rethra-dawn)" style={fade(out ? 1 : 0)} />
        <g className="rethra-fade" style={fade(1 - lit * 0.6 - (out ? 0.7 : 0))}>
          <MilkyWay />
          {samples(30).map((u, k) => (
            <circle key={k} cx={num(u * W)} cy={num(6 + noise(k + 8800) * 150)} r={num(0.4 + noise(k + 8820) * 0.7)} fill="#E8E4F4" opacity={num(0.2 + noise(k + 8840) * 0.5)}>
              {!STILL && TWINKLE.includes(k) && <animate attributeName="opacity" values="0.7;0.1;0.7" dur={`${num(2 + noise(k + 8860) * 2)}s`} repeatCount="indefinite" />}
            </circle>
          ))}
        </g>
        <Moon />
        {!STILL && !out && METEORS.map(([from, to, dur, delay], k) => <Meteor key={k} from={from} to={to} dur={dur} delay={delay} />)}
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
          <FarLayer calm={calm} lit={lit} out={out} />
          {s >= 2 && !calm && !out && <Boar at={[130, 238]} />}
          {/* A névoa do lago vai e volta devagar sobre a água. */}
          {[[100, 226, 120], [420, 230, 150]].map(([x, y, rx], k) => (
            <ellipse key={k} cx={x} cy={y} rx={rx} ry={7} fill="url(#rethra-mist)">
              {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${k ? -18 : 14} 0;0 0`} dur={`${k ? 26 : 21}s`} repeatCount="indefinite" />}
            </ellipse>
          ))}
          <Boat calm={calm} out={out} />
        </Layer>
        <Layer speed={speed} factor={0.3}><MidLayer calm={calm} lit={lit} out={out} /></Layer>
        <Layer speed={speed} factor={0.55}>
          <g fill="url(#rethra-mist)">
            {[[120, 274, 150], [380, 266, 130], [600, 278, 140]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.12} />)}
          </g>
        </Layer>
        <Layer speed={speed} factor={1}>
          <NearLayer calm={calm} lit={lit} out={out} />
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
