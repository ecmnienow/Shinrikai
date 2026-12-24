import { noise, num, type Pt } from '../../battle/art'
import { hair } from '../kitsune/fur'

/*
 * Bigodes: grossos na raiz e finos como fio na ponta, saindo do coxim do focinho; os de cá para a frente e os de lá mais
 * curtos. Estão na ordem em que se quebram na briga, um a cada dois pontos de vida: o fio dobra onde partiu e a ponta cai.
 */
type Whisker = { root: Pt; bow: Pt; tip: Pt; at: number; droop: Pt; far?: boolean }
const SET: Whisker[] = [
  { root: [275, 125], bow: [262, 130], tip: [251, 138], at: 0.52, droop: [-4, 8] },
  { root: [273, 119], bow: [256, 114], tip: [240, 116], at: 0.48, droop: [-4, 5] },
  { root: [269, 120], bow: [259, 120], tip: [250, 123], at: 0.5, droop: [-1, 3], far: true },
  { root: [276, 127], bow: [268, 134], tip: [262, 142], at: 0.45, droop: [1, 5] },
  { root: [274, 122], bow: [258, 122], tip: [243, 127], at: 0.48, droop: [-2, 5] },
  { root: [269, 117], bow: [258, 112], tip: [248, 112], at: 0.52, droop: [-3, 4], far: true },
]
export const WHISKERS = SET.length
const on = ({ root, bow, tip }: Whisker, t: number): Pt => [0, 1].map((k) => (1 - t) ** 2 * root[k] + 2 * t * (1 - t) * bow[k] + t * t * tip[k]) as Pt
const DRAWN = SET.map((w) => {
  const [x, y] = on(w, w.at)
  const width = w.far ? 0.55 : 0.75
  const mid = on(w, w.at / 2)
  return {
    whole: hair(w.root, w.bow, w.tip, width),
    snapped: hair(w.root, [mid[0] * 2 - (w.root[0] + x) / 2, mid[1] * 2 - (w.root[1] + y) / 2], [x, y], width) + hair([x, y], [x + w.droop[0] * 0.3, y + w.droop[1] * 0.6], [x + w.droop[0], y + w.droop[1]], width * 0.6),
    rest: hair([x, y], on(w, (w.at + 1) / 2), w.tip, width * 0.7),
  }
})
// As raízes em três fileiras no coxim, cada uma com o seu fio fino: as de cima saem retas, as de baixo caem.
const DOTS: Pt[] = [[273, 117.6], [276.4, 117], [279.8, 117.4], [274, 121], [277.4, 120.8], [280.8, 121.4], [275.6, 124.4], [279, 124.6], [282, 125.4]]
const FINE = DOTS.map(([x, y], i) => {
  const row = Math.floor(i / 3)
  return hair([x, y], [x - 14, y - 2 + row * 2], [x - 26 - noise(i + 700) * 8, y - 2 + row * 5 + noise(i + 720) * 3], 0.42)
}).join('')
const BROW = hair([286, 100], [281.6, 92], [277.4, 84.6], 0.55) + hair([290, 99], [287, 90], [285.6, 82.4], 0.55) + hair([293, 98.6], [291.6, 91], [292, 85.6], 0.45)
// Orvalho da madrugada nos bigodes, na derrota ao amanhecer.
const DEW = [[257.6, 116.1, 0.7], [262.4, 129, 0.6], [261, 123, 0.7], [260, 113.8, 0.5]]

export const Roots = () => (
  <>
    <path d={DOTS.map(([x, y]) => `M${x} ${y}h.1`).join('')} stroke="#4A382A" strokeWidth={0.9} strokeLinecap="round" opacity={0.75} />
    <path d={DOTS.map(([x, y]) => `M${num(x + 0.4)} ${num(y - 0.5)}h.1`).join('')} stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
  </>
)
export const Brows = () => <path d={BROW} fill="#F4F0E6" opacity={0.85} />

/** broken são os já partidos; falling, a ponta que acabou de quebrar na luta e cai girando. */
export const Whiskers = ({ broken, falling, dew }: { broken: number; falling: boolean; dew: boolean }) => (
  <>
    <path d={FINE} fill="#F4F0E6" opacity={0.6} />
    {DRAWN.map((d, i) => <path key={i} d={i < broken ? d.snapped : d.whole} fill={SET[i].far ? '#D8D2C4' : '#FBF8F0'} opacity={SET[i].far ? 0.7 : 0.95} />)}
    {falling && <path key={broken} className="neko-whisker-fall" d={DRAWN[broken - 1].rest} fill="#F4F0E6" />}
    {dew && DEW.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#E0F0FF" opacity={0.8} />)}
  </>
)
/** As pontas partidas que ficam no chão, na derrota. */
export const Fallen = ({ broken }: { broken: number }) => (
  <>{DRAWN.slice(0, broken).map((d, i) => <path key={i} d={d.rest} fill="#F4F0E6" opacity={0.8} transform={`translate(${-4 + i * 9} ${170 - i}) rotate(${-8 + i * 5} 255 120)`} />)}</>
)
