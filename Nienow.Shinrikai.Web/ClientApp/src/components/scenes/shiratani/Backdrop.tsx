import { noise, samples, useDef, type Pt } from '../../battle/art'
import { bush, tuft } from './growth'
import { DUSK, H, MIST, pick, smooth, soft, W } from './layout'

/*
 * Fundo do vale: o poente que vaza pela copa à esquerda, o chão que sobe como encosta e some na névoa da direita, e os
 * troncos que recuam em três planos, cada um mais lavado que o da frente. Os troncos são uma cor escura só, com
 * opacidade: o ar por trás (quente à esquerda, frio à direita) é que os tinge. Atrás do rosto e do tronco dela
 * (x 320 a 400, y 40 a 200) só passa o plano mais distante.
 */
type Pole = [x: number, half: number, seed: number]
const PLANES: { foot: number; o: number; poles: Pole[] }[] = [
  { foot: 204, o: 0.2, poles: [[16, 4, 1], [58, 3, 2], [104, 5, 3], [166, 4, 4], [232, 3.5, 5], [286, 5, 6], [338, 3, 7], [392, 4, 8], [446, 3, 9], [508, 5, 10], [566, 4, 11], [626, 3.5, 12], [668, 5, 13]] },
  { foot: 214, o: 0.36, poles: [[36, 8, 21], [122, 7, 22], [196, 9, 23], [262, 6, 24], [430, 7, 25], [494, 9, 26], [588, 8, 27], [650, 7, 28]] },
  { foot: 228, o: 0.6, poles: [[146, 15, 31], [232, 12, 32], [452, 13, 33], [522, 17, 34]] },
]
// Fuste de um sugi distante: abre no pé, afina no alto, torto pelo ruído.
const pole = ([x, w, seed]: Pole, foot: number, side = 1) => samples(9).map((u): Pt => {
  const y = -12 + u * (foot + 12)
  return [x + side * w * (0.82 + 0.18 * u + 0.9 * Math.exp((y - foot) / 7)) + Math.sin(y / 31 + seed) * w * 0.22 + (noise(seed * 9 + u * 9) - 0.5) * w * 0.12, y]
})
const trunk = (p: Pole, foot: number) => soft([...pole(p, foot, -1), ...pole(p, foot, 1).reverse()])
// A borda do lado do poente, que o sol baixo pega.
const edge = (p: Pole, foot: number) => soft([...pole(p, foot, -1), ...pole(p, foot, -1).reverse().map(([x, y]): Pt => [x + p[1] * 0.32, y])])
const ART = PLANES.map(({ foot, poles }) => ({ trunks: poles.map((p) => trunk(p, foot)).join(''), lit: poles.map((p) => edge(p, foot)).join('') }))
// Mata baixa ao pé de cada plano, mais rala na névoa da direita.
const UNDER = PLANES.map(({ foot }, k) => samples(16).map((u, i) => bush([u * W + pick(k * 50 + i, -20, 20), foot - 2], pick(k * 50 + i + 20, 12, 22) * (0.7 + k * 0.25), 4 + k * 1.4, 300 + k * 60 + i)))
// O chão do vale, que começa atrás do plano do meio e sobe atrás do toco como encosta.
const RISE: Pt[] = [[-10, 198], [70, 200], [160, 206], [250, 208], [340, 206], [440, 209], [540, 207], [620, 210], [W + 10, 207]]

// Copa que fecha o alto, em nuvens de agulhas: as de trás lavadas, as da frente escuras contra o céu, e a fresta do poente
// aberta à esquerda (x 50 a 220), só com as pontas acesas.
type Cloud = [x: number, y: number, rx: number, ry: number]
const BACK_CLOUDS: Cloud[] = [[230, -2, 50, 22], [330, 8, 44, 18], [440, -4, 56, 24], [540, 10, 46, 18], [640, -2, 50, 24], [20, 0, 40, 20]]
const CLOUDS: Cloud[] = [[-10, 14, 52, 28], [40, -8, 40, 18], [250, -12, 44, 20], [296, 4, 26, 11], [340, -6, 40, 18], [392, 8, 30, 12], [430, -10, 46, 20], [486, 10, 28, 12], [520, -4, 44, 18], [580, 12, 34, 14], [622, -8, 48, 22], [676, 20, 36, 20]]
const clouds = (list: Cloud[], seed: number, k = 1, dx = 0, dy = 0) => list.map(([x, y, rx, ry], i) => tuft([x + dx, y + dy], rx * k, ry * k, seed + i * 11)).join('')

export function Backdrop() {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('shiratani-back-air')}>
          <stop offset="0" stopColor="#F4C78B" />
          <stop offset=".17" stopColor="#D7AC7C" />
          <stop offset=".35" stopColor="#A09D82" />
          <stop offset=".52" stopColor="#869385" />
          <stop offset=".72" stopColor="#95A7A3" />
          <stop offset="1" stopColor="#C2D0D2" />
        </linearGradient>
        <linearGradient id={def.id('shiratani-back-shade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#18221A" stopOpacity={0.8} />
          <stop offset=".2" stopColor="#18221A" stopOpacity={0.3} />
          <stop offset=".42" stopColor="#18221A" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('shiratani-back-sun')} cx={120} cy={10} r={260} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFF4D8" />
          <stop offset=".28" stopColor={DUSK} stopOpacity={0.55} />
          <stop offset="1" stopColor={DUSK} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('shiratani-back-floor')} x1="0" y1="198" x2="0" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7A887A" />
          <stop offset=".14" stopColor="#56653F" />
          <stop offset=".45" stopColor="#30421C" />
          <stop offset="1" stopColor="#16220E" />
        </linearGradient>
        <linearGradient id={def.id('shiratani-back-mist')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={MIST} stopOpacity={0} />
          <stop offset=".7" stopColor={MIST} stopOpacity={0.5} />
          <stop offset="1" stopColor={MIST} stopOpacity={0.62} />
        </linearGradient>
        <linearGradient id={def.id('shiratani-back-glow')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={DUSK} stopOpacity={0} />
          <stop offset=".75" stopColor={DUSK} stopOpacity={0.4} />
          <stop offset="1" stopColor={DUSK} stopOpacity={0.5} />
        </linearGradient>
        {/* A névoa engrossa para a direita: a faixa de cada plano vai do quase nada ao cheio. */}
        <linearGradient id={def.id('shiratani-back-side')}>
          <stop offset="0" stopColor="#fff" stopOpacity={0.15} />
          <stop offset=".45" stopColor="#fff" stopOpacity={0.5} />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={def.id('shiratani-back-veil')} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}><rect width={W} height={H} fill={def.url('shiratani-back-side')} /></mask>
      </defs>

      <rect width={W} height={H} fill={def.url('shiratani-back-air')} />
      <rect width={W} height={H} fill={def.url('shiratani-back-sun')} />
      {PLANES.map(({ foot, o }, k) => (
        <g key={foot}>
          {k === 1 && <path d={`${smooth(RISE)}V${H}H-10Z`} fill={def.url('shiratani-back-floor')} />}
          <path d={ART[k].trunks} fill="#2A2620" opacity={o} />
          <path d={ART[k].lit} fill={DUSK} opacity={o * 0.55} />
          <path d={UNDER[k].map((b) => b.dark).join('')} fill="#28331F" opacity={o * 1.2} />
          <path d={UNDER[k].map((b) => b.lit).join('')} fill="#B8A868" opacity={o * 0.5} />
          {/* Névoa que separa este plano do da frente: rala à esquerda, cheia à direita. */}
          <rect y={foot - 70 + k * 6} width={W} height={84 - k * 6} fill={def.url('shiratani-back-mist')} mask={def.url('shiratani-back-veil')} />
          <rect y={foot - 60} width={260} height={70} fill={def.url('shiratani-back-glow')} opacity={0.6 - k * 0.15} />
        </g>
      ))}
      <rect width={W} height={H} fill={def.url('shiratani-back-shade')} />
      <path d={clouds(BACK_CLOUDS, 800)} fill="#3C4636" opacity={0.75} />
      <path d={clouds(CLOUDS, 900)} fill="#111911" />
      <path d={clouds(CLOUDS.slice(0, 5), 950, 0.7, -6, -4)} fill="#25321F" />
      <path d={clouds(CLOUDS.slice(0, 3), 990, 0.5, -12, 4)} fill="#9C8442" opacity={0.5} />
    </g>
  )
}
