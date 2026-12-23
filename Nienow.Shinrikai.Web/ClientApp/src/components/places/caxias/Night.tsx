import type { CSSProperties } from 'react'
import { noise, num, useDef, type Pt } from '../../battle/art'
import { GLOW, NightLights, NightTint, starField, twinkle, type Pool } from '../night'
import { Owl } from './Birds'
import { CHURCH_DOOR, CHURCH_WINDOWS, housePanes, lampTop, OCULUS, TOWER_WINDOWS } from './built'
import { at, disc, lerp, line, poly } from './draw'
import { g3, HOUSES, LAMPS, px, road, type Season } from './layout'
import { FLUE } from './yard/oven'

/** Noite no parque: os lampiões da Rua Grande, a igrejinha e as janelas acesas, e o céu do hemisfério sul. */
const GLOBES = LAMPS.map((p): Pt => [lampTop(p)[0], lampTop(p)[1] - px(p[1]) * 0.12])
// Vidraça e o quanto dela some atrás de flor, sebe, lanterna e lambrequim (esquerda, embaixo, em cima). A empena da casa do
// meio fica atrás da árvore, e a última casa sai do quadro.
type Trim = [number, number, number]
const [near, middle, last] = HOUSES.map(housePanes)
const PANES: [Pt[], Trim][] = [
  ...CHURCH_WINDOWS.map((q): [Pt[], Trim] => [q, [0, 0, 0]]), [near[0], [0, 0.16, 0]], [near[1], [0, 0.14, 0]], [middle[0], [0, 0.16, 0]], [middle[1], [0, 0.28, 0]],
  [last[0], [0.08, 0.05, 0.08]], [last[1], [0, 0.05, 0.08]],
]
/** Ponto da vidraça: u da esquerda para a direita, v de baixo para cima. */
const pane = ([a, b, c, d]: Pt[], u: number, v: number) => lerp(lerp(a, b, u), lerp(d, c, u), v)
const GLASS = PANES.map(([q, [l, b, t]]) => poly([pane(q, l, b), pane(q, 1, b), pane(q, 1, 1 - t), pane(q, l, 1 - t)])).join('') + disc(OCULUS, 8.5)
// Cortinas: cada lado cai da ponta de cima e se recolhe embaixo.
const CURTAINS = PANES.map(([q, [l, b, t]]) => poly([pane(q, l, 1 - t), pane(q, 0.42, 1 - t), pane(q, 0.12, b), pane(q, l, b)]) + poly([pane(q, 1, 1 - t), pane(q, 0.58, 1 - t), pane(q, 0.88, b), pane(q, 1, b)])).join('')
const MULLIONS = PANES.map(([q, [l, b, t]]) => line([pane(q, 0.5, b), pane(q, 0.5, 1 - t)]) + line([pane(q, l, 0.5), pane(q, 1, 0.5)])).join('') + `M${at([OCULUS[0] - 8, OCULUS[1]])}h16M${at([OCULUS[0], OCULUS[1] - 8])}v16`
// Luz entre as ripas da veneziana do campanário.
const SLITS = TOWER_WINDOWS.flatMap((q) => [0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((v) => line([pane(q, 0.04, v), pane(q, 0.96, v)]))).join('')
// O esteio e as mãos-francesas da varanda, contra a janela acesa.
const PORCH = 'M1088 376V357M1070 339.5Q1084 342 1086.5 357M1106 339.5Q1092 342 1089.5 357'
const FACADES = HOUSES.map((h) => g3(h.at[0] - 2.4, h.at[1] - 2.6, 1.6))
const POOLS: Pool[] = [
  [CHURCH_DOOR, 150, 120, 0.62], [OCULUS, 70, 60, 0.4],
  ...FACADES.map((p, k): Pool => [p, 80 + k * 28, 44 + k * 10, 0.5]),
  ...GLOBES.map((p, k): Pool => [p, 74 + k * 26, 62 + k * 22, 0.7]),
  ...LAMPS.map((p, k): Pool => [g3(...p), 110 + k * 44, 22 + k * 11, 0.62]),
]
// Boca do forno de pão, aceso no outono e no inverno.
const OVEN: Pt = [FLUE[0] - 27, FLUE[1] + 68]
export const Tint = ({ s }: { s: Season }) => <NightTint pools={s > 1 ? [...POOLS, [OVEN, 58, 40, 0.66]] : POOLS} />

const MOON: Pt = [502, 52]
// Céu livre: entre a grimpa e o campanário, e entre ele e a araucária grande.
const clear = ([x, y]: Pt) => Math.hypot(x - MOON[0], y - MOON[1]) > 30 && Math.hypot(x - 413, y - 178) > 34 && ((x > 480 && x < 542) || (x > 404 && x <= 480 && y > 44) || (x > 318 && x <= 400 && y > 108) || (x > 592 && x < 626 && y < 86) || (x > 900 && y < 30))
const STARS = [...starField(10460, [318, 640], 178, clear), ...starField(10900, [900, 1270], 60, clear).filter((_, k) => k % 5 === 0)]
/** Cruzeiro do Sul, com as duas guardas à esquerda: ponto e brilho. */
const CRUX: [Pt, number][] = [[[452, 116], 2.7], [[466, 166], 3.3], [[435, 146], 3], [[477, 136], 2.4], [[467, 149], 1.4], [[350, 160], 3.4], [[374, 153], 3]]
// A noite de geada é limpa, então a lua e as estrelas do inverno são as do verão, e não as veladas de neve.
const SKY: Season[] = [0, 1, 2, 1]

const FIREFLIES = Array.from({ length: 16 }, (_, k) => {
  const v = (i: number) => noise(k * 7 + i + 8300)
  const z = 11 + v(0) * 20
  return { p: g3((v(1) - 0.72) * z * 0.62, z, 0.3 + v(2) * 1.1), dx: (v(3) - 0.5) * 70, dy: -8 - v(4) * 30, dur: 7 + v(5) * 7, lag: -v(6) * 12, r: Math.max(1.1, px(z) * 0.02) }
})
/** Luz dos lampiões no calçamento, na altura de cada um. */
const GLEAM = LAMPS.slice(1).map(([, z]) => ({ p: g3(...road((z - 8.6) / 35.6)), k: px(z) }))

export function Lights({ s }: { s: Season }) {
  const { url } = useDef()
  return (
    <NightLights s={SKY[s]} moon={MOON} stars={STARS} lamps={GLOBES}>
      {s > 1 && CRUX.map(([p, w], k) => <path key={k} className="place-night-twinkle" style={twinkle(k, 4 + (k % 3))} d={`M${at(p)}h.01`} stroke={k === 1 ? '#FFE2C0' : '#F2F6FF'} strokeWidth={w} />)}
      <path d={GLASS} fill="#FFC873" />
      <path d={CURTAINS} fill="#E8924A" opacity="0.75" />
      <path d={MULLIONS} stroke="#6A4A2C" strokeWidth="1.3" />
      <path d={SLITS} stroke="#FFC873" strokeWidth="0.9" opacity="0.85" />
      <path d={PORCH} stroke="#57505A" strokeWidth="3.6" />
      {[CHURCH_DOOR, ...FACADES].map((p, k) => <ellipse key={k} cx={num(p[0])} cy={num(p[1])} rx={k ? 60 : 76} ry={k ? 34 : 60} fill={url(GLOW)} opacity="0.5" />)}
      {GLOBES.map((p, k) => <circle key={k} cx={num(p[0])} cy={num(p[1])} r={24 + k * 9} fill={url(GLOW)} />)}
      <path d={GLOBES.map((p) => `M${at(p)}h.01`).join('')} stroke="#FFF6DC" strokeWidth="6" />
      {GLEAM.map(({ p, k }) => <ellipse key={k} cx={num(p[0])} cy={num(p[1])} rx={num(k * 1.5)} ry={num(k * 0.34)} fill={url(GLOW)} opacity="0.5" />)}
      {s > 1 && (
        <g className="place-night-twinkle" style={twinkle(1, 1.3)}>
          <ellipse cx={num(OVEN[0])} cy={num(OVEN[1])} rx="34" ry="22" fill={url(GLOW)} />
        </g>
      )}
      {/* Onde a gralha pousa de dia. */}
      <g transform="translate(131 104) scale(0.95)"><Owl /></g>
      {s < 2 && FIREFLIES.map((f, k) => (
        <g key={k} transform={`translate(${at(f.p)})`}>
          <g className="cx-roam" style={{ '--dx': `${num(f.dx)}px`, '--dy': `${num(f.dy)}px`, animationDuration: `${num(f.dur)}s`, animationDelay: `${num(f.lag)}s` } as CSSProperties}>
            <g className="cx-pulse" style={{ animationDelay: `${num(f.lag * 0.7)}s` }}><circle r={num(f.r * 4)} fill={url(GLOW)} /><circle r={num(f.r)} fill="#E8FF9A" /></g>
          </g>
        </g>
      ))}
    </NightLights>
  )
}
