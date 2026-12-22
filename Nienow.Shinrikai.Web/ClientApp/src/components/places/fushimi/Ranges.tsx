import { noise, num, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { contour, relief } from './contour'
import { field, PALETTE, SNOW, type Season } from './layout'

/**
 * As serras de Higashiyama atrás do monte Inari: quatro planos, cada um mais azul e mais apagado que o da frente. À
 * esquerda elas baixam para a bacia de Quioto; à direita emendam com os montes de Yamashina. O modelado de cada uma são
 * curvas de nível da luz no relevo: esporões que descem da cumeada, vales na sombra e os talhões por cima.
 */
type Range = { line: Pt[]; seed: number; rough: number; far: number; spur: number }
const RANGES: Range[] = [
  // Hiei e os montes de Ōhara.
  { line: [[-20, 226], [60, 214], [120, 190], [165, 182], [220, 196], [300, 206], [420, 190], [700, 150], [960, 104], [1060, 74], [1130, 62], [1200, 72], [1300, 58]], seed: 5, rough: 5, far: 0.84, spur: 24 },
  { line: [[-20, 262], [70, 244], [150, 226], [230, 214], [310, 222], [400, 204], [520, 196], [660, 170], [960, 120], [1040, 98], [1110, 84], [1190, 92], [1300, 80]], seed: 21, rough: 7, far: 0.65, spur: 31 },
  { line: [[-20, 276], [60, 271], [130, 254], [205, 247], [270, 232], [350, 219], [440, 206], [560, 190], [700, 160], [980, 122], [1060, 116], [1140, 104], [1220, 114], [1300, 108]], seed: 34, rough: 9, far: 0.52, spur: 36 },
  { line: [[-20, 292], [60, 278], [140, 268], [230, 250], [310, 232], [420, 206], [700, 170], [1000, 124], [1100, 128], [1170, 126], [1300, 128]], seed: 47, rough: 8, far: 0.38, spur: 42 },
]
const BLUE = ['#5F839C', '#457C95', '#826C8A', '#7488A4']

const heightAt = ({ line, seed, rough }: Range, x: number) => {
  const k = Math.max(1, line.findIndex(([px]) => px >= x))
  const [[x0, y0], [x1, y1]] = [line[k - 1], line[k]]
  const t = (1 - Math.cos(((x - x0) / (x1 - x0)) * Math.PI)) / 2
  // Selas e ombros largos, e por cima deles o serrilhado miúdo das copas.
  return y0 + (y1 - y0) * t + (field(x / 28, 0, seed) - 0.5) * rough + (field(x / 9, 0, seed + 3) - 0.5) * rough * 0.34
}
/*
 * Linha das copas: ondas de folhosa com, aqui e ali, um grupo de cedros de pontas desiguais que fura a cumeada. Quanto
 * mais longe a serra, menos se vê disso.
 */
const treeLine = (range: Range) => Array.from({ length: 520 }, (_, k): Pt => {
  const x = -20 + k * 2.5
  const near = 1.15 - range.far
  const cedars = Math.max(0, field(x / 24, 0, range.seed + 8) - 0.56) * 13
  return [x, heightAt(range, x) - near * (field(x / 5, 0, range.seed + 5) * 2.6 + (noise(range.seed + k) > 0.6 ? 1 : 0) * cedars * (0.4 + noise(range.seed + k * 3)))]
})

// Esporões: ondas que descem da cumeada em diagonal, tortas, com um segundo jogo mais fino saindo dos flancos delas.
const saw = (v: number) => (1 - Math.cos(v * Math.PI * 2)) / 2
const ground = ({ seed, spur }: Range, x: number, d: number) => {
  const bend = field(x / 34, d / 30, seed) * 2.4
  const main = saw(x / spur + bend - d / 22) * 1.5 * Math.max(0.12, field(x / 24, d / 13, seed + 61) - 0.12)
  const branch = saw(x / (spur * 0.42) + field(x / 26, d / 30, seed + 11) * 1.3 + d / 17)
  return main + branch * 0.34 * Math.min(1, d / 12) + field(x / 8, d / 7, seed + 17) * 0.16
}
/** Quanto a encosta olha para o sol da esquerda, à profundidade d abaixo da cumeada. */
const lightOn = (range: Range, x: number, d: number) =>
  (ground(range, x + 1.6, d) - ground(range, x - 1.6, d)) * 1.5 + (ground(range, x, d + 4) - ground(range, x, d - 4)) * 0.3 + (field(x / 4, d / 4, range.seed + 23) - 0.5) * 0.3

// As duas janelas por onde se veem as serras; entre elas ficam o portão e o monte Inari.
const WINDOWS = [[-14, 372], [985, 1216]]
// Abaixo disto o ar do vale já apagou o relevo.
const DEEP = 44
const shape = (range: Range, level: number, f: (x: number, d: number) => number) => WINDOWS.map(([x0, x1]) => {
  const top = Math.min(...Array.from({ length: 40 }, (_, k) => heightAt(range, x0 + ((x1 - x0) * k) / 39)))
  const low = Math.max(heightAt(range, x0), heightAt(range, x1)) + 40
  return contour(relief(x0, top - 6, x1, Math.min(top + DEEP + 60, low), 2.7, (x, y) => {
    const d = y - heightAt(range, x)
    return d < 0.3 ? -9 : f(x, d) * Math.min(1, Math.max(0, (DEEP - d) / 26))
  }), level, 6)
}).join('')

const DRAWN = RANGES.map((range) => {
  const crest = treeLine(range)
  const soft = (x: number, d: number) => (field(x / 5, d / 4, range.seed + 41) - 0.5) * 0.12
  return {
    far: range.far,
    body: `M-20 330${crest.map(([x, y]) => `L${num(x)} ${num(y)}`).join('')}V330Z`,
    haze: `M-20 340${Array.from({ length: 66 }, (_, k) => `L${-20 + k * 20} ${num(heightAt(range, -20 + k * 20) + 20 + (field(k / 3, 0, range.seed + 31) - 0.5) * 16)}`).join('')}V340Z`,
    dim: shape(range, 0.14, (x, d) => -lightOn(range, x, d)),
    deep: range.far > 0.8 ? '' : shape(range, 0.36, (x, d) => -lightOn(range, x, d)),
    lit: shape(range, 0.12, (x, d) => lightOn(range, x, d)),
    // Talhões de sugi, de divisa quase reta; e as manchas de caducas ou de corte raso, que mudam com a estação.
    stand: range.far > 0.7 ? '' : shape(range, 0.62, (x, d) => field((x + d * 0.5) / 26, (d - x * 0.16) / 13, range.seed + 53) + soft(x, d)),
    patch: range.far > 0.8 ? '' : shape(range, 0.66, (x, d) => field(x / 15, d / 7, range.seed + 71) + soft(x, d) * 2),
  }
})
const PATCH = ['#EBC3CF', '#8FB86A', '#D8623A', SNOW]
const PATCH_ON = [0.4, 0.2, 0.42, 0.5]

export function Ranges({ s }: { s: Season }) {
  const def = useDef()
  const air = PALETTE.air[s]
  return (
    <g>
      <defs>
        <filter id={def.id('fi-mata-haze')} x="-3%" y="-10%" width="106%" height="120%"><feGaussianBlur stdDeviation="10 6" /></filter>
      </defs>
      {DRAWN.map(({ far, body, haze, dim, deep, lit, stand, patch }, k) => {
        const ink = mix(BLUE[s], air, far)
        // No inverno a face do sol é neve, e a sombra é a mata que a neve não cobriu.
        const sun = s === 3 ? SNOW : mix(mix('#A8C08A', PALETTE.light[s], 0.5), air, far * 0.8)
        const dark = mix(BLUE[s], air, far * 0.72)
        return (
          <g key={k}>
            <path d={body} fill={ink} />
            {stand && <path d={stand} fill={mix(dark, '#24483E', 0.24)} opacity="0.5" />}
            {patch && <path d={patch} fill={mix(PATCH[s], air, far * 0.75)} opacity={num(PATCH_ON[s])} />}
            <path d={dim} fill={dark} opacity="0.3" />
            {deep && <path d={deep} fill={mix(dark, BLUE[s], 0.35)} opacity="0.32" />}
            <path d={lit} fill={sun} opacity={s === 3 ? 0.38 : 0.22} />
            <path d={haze} fill={air} opacity={[0.7, 0.56, 0.6, 0.72][s]} filter={def.url('fi-mata-haze')} />
          </g>
        )
      })}
    </g>
  )
}
