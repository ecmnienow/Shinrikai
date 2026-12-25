import { noise, num, pt, useDef, type Pt } from '../../battle/art'
import { NightLights, NightTint, starField, twinkle, type Pool } from '../night'
import { BACK_LINE, FAR_LINE, GORGE, LEFT_LINE, lineAt, type Season } from './layout'

/**
 * Noite da Senpiro-no-taki (as camadas são as de ../night). O vale não tem luz acesa nenhuma: a lua, que nasce à direita, bate
 * na laje voltada para leste e no pano da queda. O quadro olha para o norte.
 */
const POOLS: Pool[] = [
  [[430, 400], 560, 380, 0.34],
  [[1090, 420], 300, 250, 0.26],
  [[944, 556], 50, 112, 0.7],
  [GORGE.pool, 74, 26, 0.5],
  [[700, 560], 250, 150, 0.46],
  [[480, 320], 130, 100, 0.36],
  [[212, 208], 90, 54, 0.3],
]
export const Tint = () => <NightTint pools={POOLS} />

// Céu livre: acima das duas encostas e fora do galho da direita.
const ridge = (x: number) => Math.min(x < 700 ? lineAt(LEFT_LINE, x) : 999, x > 640 && x < 790 ? lineAt(FAR_LINE, x) : 999, x > 720 ? lineAt(BACK_LINE, x) : 999)
const clear = ([x, y]: Pt) => y < ridge(x) - 14 && x < 990
const STARS = starField(8100, [215, 990], 262, clear)
const MOON: Pt = [936, 92]
// Faixa fraca da Via Láctea do norte, em pontos: aparece nas noites limpas de verão e outono.
const BAND = [0, 1, 2].map((part) => Array.from({ length: 300 }, (_, k): Pt => {
  const [t, w] = [noise(8800 + k * 3 + part * 977), (noise(8801 + k * 3 + part * 977) + noise(8802 + k * 3 + part * 977) - 1) * (70 + 60 * noise(8803 + k * 3))]
  return [400 + t * 330 + w, 250 - t * 270 + w * 0.7]
}).filter(clear).map((p) => `M${pt(p)}h.01`).join(''))
export function Lights({ s }: { s: Season }) {
  const def = useDef()
  return (
    <NightLights s={s} moon={MOON} stars={STARS} lamps={[]}>
      <defs>
        <radialGradient id={def.id('yk-milky')}>
          <stop offset="0" stopColor="#C8D2F4" stopOpacity="0.1" />
          <stop offset="1" stopColor="#C8D2F4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g opacity={[0.3, 1, 0.8, 0][s]}>
        {[[486, 168, 90, 62], [560, 116, 110, 76], [618, 52, 84, 56], [676, 22, 110, 80]].map(([x, y, rx, ry]) => <ellipse key={x} rx={rx} ry={ry} transform={`translate(${x} ${y}) rotate(-40)`} fill={def.url('yk-milky')} />)}
        {BAND.map((d, k) => <path key={k} className={k ? 'place-night-twinkle' : undefined} style={twinkle(k, 4 + k * 2)} d={d} stroke="#DCE4FF" strokeWidth={num(0.7)} opacity="0.6" />)}
      </g>
    </NightLights>
  )
}
