import { noise, num, samples, type Pt } from '../../battle/art'
import { lerp, line, pick, poly, tufts } from './HillsShape'

/*
 * Os arrozais em perspectiva: o horizonte deles fica em HORIZON e todo talude que vai para o fundo aponta para VANISH.
 * Um ponto do chão é (m, y): y é a altura na tela e m, a inclinação da reta que passa por ele e pelo ponto de fuga.
 */
export const HORIZON = 204
export const VANISH = 330
export const ground = (m: number, y: number): Pt => [VANISH + (y - HORIZON) * m, y]
// Tamanho aparente de uma coisa no chão em y: 1 na beira da estrada.
export const near = (y: number) => (y - HORIZON) / 88

// w alagado com a soqueira rebrotando, d drenado (onde ficam os varais), g o arroz maduro ainda de pé.
export type Kind = 'w' | 'd' | 'g'
type Row = { y: [number, number]; splits: number[]; kinds: string }
// Do fundo para a frente: os tabuleiros crescem, e os taludes não se alinham de uma fila para a outra.
const ROWS: Row[] = [
  { y: [218.4, 223], splits: [-26, -17.4, -12.6, -7.8, -3.4, 1.6, 6.4, 10.8, 16.8, 26], kinds: 'wgwwwwwwd' },
  { y: [223, 231], splits: [-19, -11.2, -7.4, -3.9, -0.4, 4.2, 8.4, 13.4, 19], kinds: 'wwdwwwww' },
  { y: [231, 243.4], splits: [-13, -7.6, -4.3, -1.5, 1.4, 5.1, 9, 13], kinds: 'wgwwwww' },
  { y: [243.4, 262], splits: [-9, -5.3, -2.7, -0.2, 2, 4.6, 9], kinds: 'wdwwww' },
  { y: [262, 294], splits: [-6, -3, -1, 0.9, 2.5, 6], kinds: 'wwwww' },
]

export type Field = { kind: Kind; m: [number, number]; y: [number, number]; shape: string; front: Pt[]; back: Pt[]; seed: number }
const field = (kind: Kind, m0: number, m1: number, y0: number, y1: number, seed: number): Field => {
  // O talude tem largura constante no chão; a beira de cá é mais larga porque se vê a face dele.
  const [a, b] = [y0 + near(y0) * 1.2, y1 - near(y1) * 5]
  const edge = (from: number, to: number, y: number, k: number) => samples(7).map((u): Pt => {
    const [x, gy] = ground(lerp(from + 0.034, to - 0.034, u), y)
    return [x, gy + pick(seed + k + u * 7, -0.9, 0.9) * near(y) * 1.2 + Math.sin(u * 3 + seed) * near(y) * 1.4]
  })
  const [back, front] = [edge(m0, m1, a, 0), edge(m0, m1, b, 20)]
  return { kind, m: [m0, m1], y: [a, b], shape: poly([...back, ...front.slice().reverse()]), front, back, seed }
}
export const FIELDS = ROWS.flatMap(({ y, splits, kinds }, r) => [...kinds].map((kind, k) => field(kind as Kind, splits[k], splits[k + 1], y[0], y[1], 8100 + r * 200 + k * 31)))
export const shapes = (kind: Kind) => FIELDS.filter((f) => f.kind === kind).map((f) => f.shape).join('')

// A criatura fica em x 230 a 540: ali a lavoura é só água e uma ou outra touceira.
const calm = (x: number) => x > 226 && x < 500
/** Pés de arroz em fileiras que correm para o ponto de fuga, de passo step entre as fileiras. */
const hills = ({ m, y, seed }: Field, step: number): Pt[] => {
  const lines = Math.floor((m[1] - m[0] - 0.12) / step)
  const depth = Math.floor(Math.log((y[1] - HORIZON) / (y[0] - HORIZON)) / 0.07)
  return Array.from({ length: lines * depth }, (_, k) => {
    const [i, j] = [k % lines, Math.floor(k / lines)]
    const gy = HORIZON + (y[0] - HORIZON + 0.4) * Math.exp((j + 0.6) * 0.07)
    const [x, py] = ground(m[0] + 0.09 + (i + 0.5) * step + pick(seed + k, -0.018, 0.018), gy)
    return [x, py + pick(seed + k + 50, -0.2, 0.2)] as Pt
  }).filter(([x], k) => x > -4 && x < 560 && noise(seed + k + 90) > (calm(x) ? 0.6 : 0.1))
}
const planted = (kind: Kind, from: number, to: number) => FIELDS.filter((f) => f.kind === kind && f.y[0] >= from && f.y[0] < to).flatMap((f) => hills(f, f.y[0] < 232 ? 0.42 : 0.16))
const bunch = (pts: Pt[], seed: number) => tufts(pts, ([, y]) => near(y) * 3.7, seed)
// O pé e o reflexo dele: a mesma mecha virada para baixo, que a água apaga antes da ponta.
const mirrored = (pts: Pt[]) => pts.map(([x, y]) => `M${num(x)} ${num(y + near(y) * 0.6)}l${num(near(y) * 0.5)} ${num(near(y) * 2.6)}`).join('')
const [CLOSE, AWAY] = [planted('w', 243, 300), planted('w', 0, 243)]
export const STUBBLE = { close: bunch(CLOSE, 8600), away: bunch(AWAY, 8700), mirror: mirrored([...CLOSE, ...AWAY]), dry: bunch(planted('d', 0, 300), 8800) }

/** Taludes: a face voltada para cá, o fio de luar na quina e o capim da beira. */
export const BANKS = FIELDS.map(({ front, seed }) => poly([...front, ...front.map(([x, y], k): Pt => [x, y + near(y) * pick(seed + k + 300, 3.2, 4.8)]).reverse()])).join('')
export const LIPS = FIELDS.map(({ front }) => line(front)).join('')
export const SHADES = FIELDS.filter((f) => f.kind === 'w').map(({ back }) => line(back.map(([x, y]): Pt => [x, y + near(y) * 0.9]))).join('')
const beside = FIELDS.flatMap(({ front, seed }) => front.slice(0, -1).flatMap(([x, y], k) => [0, 0.2, 0.4, 0.6, 0.8].map((u): Pt => [lerp(x, front[k + 1][0], u) + pick(seed + k * 5 + u * 9, -1, 1), lerp(y, front[k + 1][1], u) + near(y) * 0.8])))
  .filter(([x], k) => x > -2 && x < 520 && noise(k + 8900) > (calm(x) ? 0.7 : 0.3))
export const GRASS = tufts(beside, ([x, y]) => near(y) * (3 + noise(x) * 4), 9000)

/** Ondulação: riscos deitados dentro dos tabuleiros, mais compridos perto. Três grupos, para correrem desencontrados. */
export const RIPPLES = [0, 1, 2].map((g) => FIELDS.filter((f) => f.kind === 'w').flatMap(({ m, y, seed }) => Array.from({ length: 5 }, (_, k) => {
  const gy = lerp(y[0] + 1, y[1] - 1, noise(seed + g * 70 + k + 400))
  const [x] = ground(lerp(m[0] + 0.4, m[1] - 0.4, noise(seed + g * 70 + k + 450)), gy)
  const w = near(gy) * pick(seed + g * 70 + k + 500, 5, 13)
  return Math.abs(m[1] - m[0]) * (gy - HORIZON) > w * 2 && x < 520 ? `M${num(x - w / 2)} ${num(gy)}q${num(w / 2)} ${num(near(gy) * 0.7)} ${num(w)} 0` : ''
})).join(''))
