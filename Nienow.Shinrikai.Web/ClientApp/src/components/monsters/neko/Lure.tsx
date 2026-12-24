import type { CSSProperties, ReactNode } from 'react'
import type { ArtProps } from '../../battle/creatures'
import { curveOf, pathOf, samples, steadyLoops, useDef, type Pt, type Shape } from '../../battle/art'
import { edgeFur } from '../kitsune/fur'
import { back } from './coat'
import { closed, limb } from './limb'
import { Morph } from './Morph'
import { tail, TAIL_FRAMES } from './Tails'

/*
 * Isca (lenda em lore.ts): o shōji da loja aceso pelo andon e, nele, a sombra da gata de pé com as duas caudas. A
 * silhueta é montada de peças que as poses dividem (tronco, cabeça, patas, caudas), com a franja do pelo na borda; os
 * pés ficam no chão do cômodo (y 282).
 */
const SHADE = '#3A1A08'
const WOOD = '#5A3214'
// A silhueta e a franja do trecho from a to dela. Vão em caminhos separados: num só, os sentidos opostos se anulam e abrem buracos.
const furry = (shape: Shape, from: number, to: number, size: number, seed: number) => [pathOf(shape), edgeFur(Array.from({ length: to - from }, (_, k) => back(curveOf(shape, from + k))), 5, size, 1, seed, 0.9).fill]
// Tronco de pé: o peito cheio, a barriga que pende, a garupa e os dois pés compridos.
const STANDING = closed([[118, 206], [114, 216], [112.6, 228], [113.6, 242], [117, 255], [114.6, 266], [116.6, 275], [110, 280], [111.4, 283.6], [125, 283.6], [127, 275], [128.6, 268], [131, 275], [129.4, 283.6], [142, 283.6], [139.6, 275], [143, 262], [142.4, 244], [138.4, 226], [133.6, 211], [126, 203]])
const BODY = furry(STANDING, 14, 20, 2.2, 501)
// Cabeça de perfil para a esquerda, com a origem no pescoço: focinho curto, bochecha de gato velho e as orelhas em pé.
const SKULL = closed([[7, 1], [10.6, -6], [9, -14], [3, -18.4], [-4, -17.6], [-9, -13.6], [-12, -9.4], [-15.4, -7.4], [-15.6, -4.6], [-13.4, -2], [-9.6, 1.6], [-4, 5.6], [2, 6]])
const HEAD = [...furry(SKULL, 9, 13, 2.4, 502), 'M1.4 -16C2 -23 5 -28.4 9.6 -31.6C12 -25.6 12 -18.6 9 -11.6ZM-9.4 -13C-10.4 -20 -9.6 -26 -7.4 -30C-3 -27.4 -0.4 -22 0 -16Z']
// Orelha de gato é fina: contra a lamparina a luz atravessa, e a sombra clareia avermelhada.
const EAR_GLOW = 'M4.2 -17.6C5 -22 6.8 -25.6 9.2 -28C10.2 -24 10 -20 8.4 -15.6ZM-7.6 -15.4C-8.4 -20 -8 -24 -6.8 -26.8C-4.2 -24.4 -2.8 -21 -2.4 -17.6Z'
const WHISKERS = 'M-13 -5.4Q-19 -8.4 -24.6 -8.4M-13 -4.4Q-19.4 -5 -25 -2.8M-12.4 -3.4Q-18 -1.4 -21.6 2.6'
const EYE = 'M-11 -10.4q3 -2.2 6 0q-3 1.8 -6 0Z'
// O tenugui na contraluz: com as orelhas furando o pano, ele só aparece no volume da nuca e nas pontas do nó sob o queixo.
const HOOD = 'M-9.6 -13.6C-4 -20 5 -21 10.6 -16C15 -11 16.4 -3.6 13.6 4L9.4 1.6C7.6 5.6 2.6 8.4 -2.4 7.4C3.6 2.4 6.6 -3.6 5.6 -9Z'
const HOOD_ENDS = 'M-3.6 3.4C-6 9 -9.6 13 -15 16.4L-12.6 18.4C-6.6 15 -3 10.4 -1 4.6ZM-0.6 4.6C-0.8 11 -2.6 16 -5.4 20.6L-2.4 21.6C0.8 16.4 2.2 11 1.8 5Z'

/** Pata da frente do ombro à ponta, com o punho mais fino que a mão. */
const paw = (shoulder: Pt, elbow: Pt, hand: Pt) => [
  pathOf(limb(shoulder, elbow, [[-0.2, 1.6, 1.6], [0.1, 3.4, 3.4], [0.6, 2.8, 2.8], [1.1, 2.4, 2.4], [1.24, 1, 1]])),
  pathOf(limb(elbow, hand, [[-0.16, 1.4, 1.4], [0.1, 2.5, 2.5], [0.62, 1.8, 1.8], [0.86, 2.7, 2.7], [1.08, 2.4, 2.4], [1.2, 1, 1]])),
]
const TALONS = 'M75.4 199.6L71 198.6M74.8 202L70.4 202.4M77 210.6L72.6 210M76.6 213L72.4 213.8'

// Nas quatro patas: o lombo comprido de gato que se esgueira, as patas da frente estendidas.
const CREEPING = closed([[150, 246], [140, 242], [126, 243.4], [112, 240.4], [100, 243], [94, 251], [93.4, 262], [90, 272], [88.6, 283], [97, 283], [98.6, 274], [106, 265.6], [120, 266.4], [133, 266], [137, 274], [139, 283], [147, 283], [146.4, 272], [151, 262], [155, 253]])
const FAR_LEGS = [pathOf(limb([106, 260], [111, 283], [[-0.1, 4, 4], [0.5, 2.8, 2.8], [1, 2.8, 2.8]])), pathOf(limb([142, 260], [131, 283], [[-0.1, 4, 4], [0.5, 2.6, 2.6], [1, 2.8, 2.8]]))]
const FOURS = [...furry(CREEPING, 0, 5, 2.2, 503), ...FAR_LEGS]

const films = (bases: Pt[][], wave: number, w0: number, w1: number) => bases.map((base, k) => samples(TAIL_FRAMES).map((u) => tail(base, wave, u + k * 0.5, w0, w1).body()))
const TAILS = films([[[136, 256], [160, 248], [158, 218], [150, 206]], [[137, 260], [170, 260], [172, 230], [166, 220]]], 0.5, 2.8, 2.2)
const FOURS_TAILS = films([[[98, 254], [82, 246], [86, 222], [96, 212]], [[98, 258], [78, 254], [74, 232], [80, 222]]], 0.6, 2.2, 1.8)

// O andon: a caixa de papel com as costelas de madeira, a porta corrediça por onde se põe o óleo, os pés e, em cima, o
// prato com o pavio de medula de junco deitado na borda. O povo queimava óleo de sardinha, barato e fumacento: é por
// isso que os gatos o lambiam (daí a fama do bakeneko), e a fumaça escura sobe da chama.
const ANDON = 'M83 238.6H109V241H107.4V284H109V287H105.6V284H86.4V287H83V284H84.6V241H83ZM86.8 241V247H95V241ZM97 241V247H105.2V241ZM86.8 249V258H95V249ZM86.8 260V269H95V260ZM86.8 271V282H95V271ZM97 271V282H105.2V271ZM98.4 250.4V267.6H104V250.4Z'
const STAND = 'M88 238.6V231H89.4V238.6ZM102.6 238.6V231H104V238.6ZM88 232.6H104V234H88Z'
const DISH = 'M87.4 232.4C90 236.6 102 236.6 104.6 232.4Z'
const WICK = 'M90 233.6L98 232.4'
const FLAME = 'M89.4 233C87 230.6 87.6 227.4 89.6 224C90 226 92 227.6 91.6 230.4C91.4 232 90.6 233 89.4 233Z'
const SMOKE = ['M89.4 224q-2 -4 0 -8q2 -4 0 -8q-2 -4 0 -7', 'M89.8 223q2 -4 0 -8q-2 -4 0 -8']
const OIL = [[95, 238], [97, 242]]
const RACK = 'M64.6 282V200H60V196.6H100V200H68V282H72V285H60V282Z'
const TOWEL = 'M75.6 198.4H94.4C94 206 95 214 94 221.6C91 223.6 88 221.8 85 223C82 224.2 79 223 76 222C76.4 214 75.2 206 75.6 198.4Z'
const TOWEL_FOLDS = 'M80 199C80.6 207 79.4 214 80.4 222.4M88.6 199C88 208 89.6 214 88.8 222'
const SPLINTERS = [[70, 212], [72, 222], [69, 232]]
export const MOTH = 'M0 -0.8C-1.6 -3.8 -4.8 -3.8 -5 -1.8C-4.8 -0.2 -3 0.5 -1.6 0.4C-3.2 1.2 -3 2.9 -1.8 2.9C-0.7 2.7 0 1.6 0 0.6C0 1.6 0.7 2.7 1.8 2.9C3 2.9 3.2 1.2 1.6 0.4C3 0.5 4.8 -0.2 5 -1.8C4.8 -3.8 1.6 -3.8 0 -0.8Z'
export const MOTH_BODY = 'M0 -1.6V2M0 -1.6Q-0.8 -3 -1.8 -3.4M0 -1.6Q0.8 -3 1.8 -3.4'

// A amiga do lado de fora: só o vulto e os olhos acesos no escuro, rente ao chão, quando ela ergue a cabeça e escuta. Na
// lenda de Totsuka os gatos chamavam a gata da loja, que não podia faltar à dança.
const FRIEND = 'M154.6 302C154 297.4 155.6 294.4 157.4 293.4L157.8 289.2L160.6 291.8Q163 291 165.2 291.8L168.2 289L168.6 293.4C170.6 294.6 174 296.4 175.4 302Z'
const FRIEND_TAIL = 'M173 300Q179 296 177 289Q176 285.6 178.6 283.4'
const FRIEND_EYES = 'M158.6 296.4Q160 295.2 161.4 296.4Q160 297.4 158.6 296.4ZM164 296.2Q165.4 295 166.8 296.2Q165.4 297.2 164 296.2Z'
const FRIEND_WHISKERS = 'M158 297.6l-5 -1.4M158 298.4l-5 .8M167.4 297.6l5 -1.4M167.4 298.4l5 .8'

const Ink = ({ of }: { of: string[] }) => <>{of.map((d, i) => <path key={i} d={d} fill={SHADE} />)}</>

function Head({ at: [x, y], turn, flip = 1, hood, children }: { at: Pt; turn: number; flip?: number; hood?: boolean; children?: ReactNode }) {
  const def = useDef()
  return (
    <g transform={`translate(${x} ${y}) scale(${flip} 1) rotate(${turn})`}>
      <Ink of={hood ? [...HEAD, HOOD, HOOD_ENDS] : HEAD} />
      <path d={EAR_GLOW} fill="#9A5A28" opacity={0.7} />
      <path d={WHISKERS} fill="none" stroke={SHADE} strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
      <path className="neko-shadow-eye" d={EYE} fill="#E8FF80" filter={def.url('neko-glow')} />
      {children}
    </g>
  )
}

/**
 * A sombra conta a lenda em sete poses (lambe o óleo, afia as unhas no poste, lava a cara, escuta a amiga, puxa o tenugui
 * do cabide, dança com ele e, vista, sai nas quatro patas). Também reage à batalha: no golpe se encolhe e a chama se
 * abaixa; no ataque cresce no papel, como a sombra do bakeneko no teatro, e volta.
 */
export function Lure({ entry, event }: { entry: 'still' | 'wake' | 'sleep'; event: ArtProps['event'] }) {
  const def = useDef()
  const body = <Ink of={BODY} />
  return (
    <g className={`neko-lure ${entry}`}>
      <radialGradient id={def.id('lure-glow')}>
        <stop offset="0" stopColor="#FFF4D0" stopOpacity={0.9} />
        <stop offset=".4" stopColor="#FFE8B0" stopOpacity={0.4} />
        <stop offset="1" stopColor="#FFE8B0" stopOpacity={0} />
      </radialGradient>
      {/* O papel do shōji entre o noren e o peitoril: a sombra fica nele (e não passa por cima do noren, que pende do
          lado de fora). A escala vai num grupo sem classe: o transform-origin do CSS também valeria para o atributo. */}
      <clipPath id={def.id('neko-paper')}><path d="M64 212H172V284H64Z" /></clipPath>
      <g clipPath={def.url('neko-paper')}>
        <g transform="translate(126 284) scale(.7) translate(-126 -284)">
          <g className="neko-shadow" opacity={0.78}>
            <path d={ANDON} fill={WOOD} fillRule="evenodd" opacity={0.55} />
            <path d={STAND + DISH} fill={WOOD} opacity={0.6} />
            <path d={WICK} stroke={WOOD} strokeWidth={0.8} opacity={0.6} />
            <path d={RACK} fill="#4A2410" opacity={0.7} />
            <g className="neko-rack-towel" opacity={0.75}>
              <path d={TOWEL} fill="#4A2410" />
              <path d={TOWEL_FOLDS} fill="none" stroke="#2A1206" strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
            </g>
            <g key={event?.id} ref={steadyLoops} className={event?.kind}>
              {/* A chama treme, e a claridade no papel treme junto. */}
              <circle className="neko-flicker" cx="90" cy="234" r="64" fill={def.url('lure-glow')} />
              <path className="neko-flicker" d={FLAME} fill="#FFF0C0" />
              {SMOKE.map((d, i) => <path key={i} className="neko-smoke" d={d} fill="none" stroke="#3A2A1A" strokeWidth={0.8} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />)}
              {/* A mariposa ronda a chama, e a sombra dela, ampliada, bate no papel. */}
              <g className="neko-moth" style={{ transformOrigin: '92px 230px' }}>
                <g transform="translate(100 226) scale(.6)"><path d={MOTH} fill="#D8C8A8" /><path d={MOTH_BODY} fill="none" stroke="#8A7A5A" strokeWidth={0.7} /></g>
              </g>
              <g className="neko-moth" style={{ transformOrigin: '92px 200px' }}>
                <g transform="translate(118 190) scale(2.4)" opacity={0.3}><path d={MOTH} fill={SHADE} /><path d={MOTH_BODY} fill="none" stroke={SHADE} strokeWidth={0.6} /></g>
              </g>
              <g className="neko-loom">
                <g className="neko-loom-flicker">
                  <g className="neko-shadow-tails">{TAILS.map((frames, i) => <Morph key={i} frames={frames} dur={2.2} fill={SHADE} />)}</g>
                  <g className="neko-shadow-a">
                    <g className="neko-lick">
                      {body}
                      <Ink of={[pathOf(limb([126, 212], [114, 219], [[-0.3, 4, 6], [0, 8, 9], [0.6, 7, 8], [1.2, 4, 5]])), ...paw([117, 228], [109.6, 238], [106, 246])]} />
                      <Head at={[113.6, 221]} turn={-46}>
                        <path className="neko-shadow-tongue" d="M-14.4 -4.4C-17 -4.4 -18.6 -3 -19.6 -0.6C-17.8 -1.4 -16 -2.2 -13.6 -2.8Z" fill={SHADE} />
                      </Head>
                      {OIL.map(([x, y], i) => <circle key={i} className="neko-oil" cx={x} cy={y} r="0.9" fill={SHADE} style={{ '--i': i } as CSSProperties} />)}
                    </g>
                  </g>
                  <g className="neko-shadow-b">
                    {body}
                    <Ink of={[...paw([118, 219], [110.6, 229], [113, 238]), ...paw([124, 222], [118, 232], [121, 241])]} />
                    <Head at={[123, 215]} turn={6} />
                  </g>
                  <g className="neko-shadow-e">
                    {body}
                    <Ink of={paw([124, 224], [118, 234], [121, 242])} />
                    <Head at={[117, 217]} turn={-26} />
                    <g className="neko-shadow-wash"><Ink of={paw([118, 224], [107, 229], [104.6, 215])} /></g>
                  </g>
                  <g className="neko-shadow-g">
                    <g transform="translate(-4 0) rotate(-7 120 282)">
                      {body}
                      {[paw([118, 217], [98, 212], [78, 201]), paw([120, 224], [100, 221], [80, 212])].map((of, i) => <g key={i} className="neko-shadow-claw" style={{ '--i': i } as CSSProperties}><Ink of={of} /></g>)}
                      <path d={TALONS} fill="none" stroke={SHADE} strokeWidth={0.8} strokeLinecap="round" />
                      <Head at={[121, 214]} turn={14} />
                    </g>
                    {SPLINTERS.map(([x, y], i) => <path key={i} className="neko-shadow-splinter" d={`M${x} ${y}l2.6 .8l-2 .8Z`} fill={SHADE} style={{ '--i': i } as CSSProperties} />)}
                  </g>
                  <g className="neko-shadow-c">
                    {body}
                    <Ink of={[...paw([118, 217], [106, 211], [95.6, 198]), ...paw([124, 222], [118, 232], [121, 241])]} />
                    <Head at={[121, 214]} turn={16} />
                  </g>
                  <g className="neko-shadow-d">
                    <g className="neko-shadow-hop">
                      {body}
                      <Ink of={paw([130, 218], [139, 220], [143.6, 209])} />
                      <g className="neko-shadow-wave"><Ink of={paw([118, 219], [106, 222], [98, 206])} /></g>
                      <Head at={[123, 216]} turn={4} hood />
                    </g>
                  </g>
                  <g className="neko-shadow-f">
                    <g className="neko-shadow-leave">
                      {FOURS_TAILS.map((frames, i) => <Morph key={i} frames={frames} dur={1.4} fill={SHADE} />)}
                      <Ink of={FOURS} />
                      <Head at={[154, 247]} turn={-8} flip={-1} />
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
      <g className="neko-friend">
        <path className="neko-friend-tail" d={FRIEND_TAIL} fill="none" stroke="#14100C" strokeWidth={2.4} strokeLinecap="round" />
        <path d={FRIEND} fill="#14100C" />
        <path d={FRIEND_WHISKERS} fill="none" stroke="#5A4A3A" strokeWidth={0.3} strokeLinecap="round" />
        <path d={FRIEND_EYES} fill="#C8FF80" filter={def.url('neko-glow')} />
        <path className="neko-friend-blink" d={FRIEND_EYES} fill="#D8FF90" />
      </g>
    </g>
  )
}
