import { num, type Pt } from '../../battle/art'
import type { ArmBones } from './arm'
import { at3, clamp, fix, flat, hull, lerp, line, mixPt, p2, pill, ramp, smooth, type Pen } from './kin'

/*
 * Manga comprida de quimono presa aos ossos do braço (arm.ts): um tubo largo do ombro ao cotovelo e a bolsa que pende do
 * antebraço e do cotovelo pelo próprio peso. O antebraço sai pela boca, no alto da borda do lado da mão, e a boca passa de um lado
 * ao outro da bolsa sem salto quando ele cruza a vertical. O prumo é sempre o y: com o corpo deitado, quem chama gira os ossos e
 * desfaz o giro no grupo do pano. O tecido, a pintura e as barras são de cada personagem.
 */
const R = 9
/** Caixa em que se pinta a manga, levada para cima do pano por key.paint: o meio, a barra, a largura e a altura. */
export const ART = { mid: 284, floor: 224, width: 58, drop: 70 }

/** Maior dos dois, com a troca de um para o outro arredondada em k. */
const soft = (a: number, b: number, k = 6) => (a + b + Math.hypot(a - b, k)) / 2

/** Dobra: sombra em cunha que nasce fina em a e abre até a barra em b, com barriga bow para o lado. */
export const pleat = ([x0, y0]: Pt, [x1, y1]: Pt, w0: number, w1: number, bow = 0) => {
  const [mx, my] = [(x0 + x1) / 2 + bow, (y0 + y1) / 2]
  return `M${num(x0)} ${num(y0)}Q${num(mx)} ${num(my)} ${num(x1)} ${num(y1)}L${num(x1 + w1)} ${num(y1)}Q${num(mx + (w0 + w1) * 0.42)} ${num(my)} ${num(x0 + w0)} ${num(y0)}Z`
}

/** Atraso do pano em relação ao pulso, medido entre a pose de agora e a de um instante atrás. */
export const lagOf = ([x, y]: Pt, [px, py]: Pt): Pt => [clamp(0.6 * (px - x), -16, 16), clamp(0.35 * (py - y), -8, 8)]

/** Peso que pende do pulso: chega depois dele e passa do ponto antes de parar. hz é o vaivém e decay, o quanto ele amortece. */
export function pendulum(at: (t: number) => Pt, t: number, hz: number, decay: number): Pt {
  const [x, y] = at(t)
  let [dx, dy, total] = [0, 0, 0]
  for (let i = 1; i <= 8; i++) {
    const age = i * 0.12
    const weight = Math.exp(-decay * age) * Math.sin(2 * Math.PI * hz * age)
    const [px, py] = at(t - age)
    dx += weight * (px - x)
    dy += weight * (py - y)
    total += weight
  }
  return [fix(dx / total), fix(dy / total)]
}

/** Desvio de cada ponto da bolsa: u da esquerda (0) à direita (1) e v do braço (0) à barra (1). */
export type Sway = (u: number, v: number) => Pt
type Drape = {
  /** 1 no braço de cá e -1 no de lá: de que lado do braço fica a axila. */
  inner: 1 | -1
  /** Fração do antebraço coberta e comprimento da bolsa. */
  cover: number
  drop: number
  /** Quanto a barra se afasta do prumo, o atraso do pano em relação ao pulso mais o vento, ou o desvio ponto a ponto. */
  sway: Pt | Sway
  /** Lugares do estampado, na caixa da pintura: cada key.spot.* fica preso ao pano e gira com ele, sem deformar. */
  spots?: Pt[]
}

/** Preenche as peças key.*: o tubo e a bolsa, a boca (lip, inside, juban, cast), a barra, as dobras, o relevo do braço (relief) e a pintura. */
export function drawSleeve(ink: Pen, key: string, { shoulder, elbow, wrist }: ArmBones, t: number, { inner, cover, drop, sway, spots = [] }: Drape) {
  const [e, w] = [elbow, wrist].map(flat)
  const c = mixPt(e, w, cover)
  const long = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1
  const [fx, fy] = [(w[0] - e[0]) / long, (w[1] - e[1]) / long]
  // De que lado a mão sai (dir), a passagem suave de um para o outro (0 à esquerda, 1 à direita) e o quanto ela já se definiu.
  const dir = fx < 0 ? -1 : 1
  const hand = ramp(fx, -0.2, 0.2)
  const sided = Math.abs(2 * hand - 1)
  const off = ([x, y]: Pt, across: number, along: number): Pt => [x + dir * fy * across + fx * along, y - dir * fx * across + fy * along]
  const [top, low] = [off(c, R * (0.9 + 0.05 * sided), -sided), off(c, R * (0.05 * sided - 0.9), sided)]
  // Com o cotovelo para dentro, o ombro do pano recua para a borda do tronco: no osso, ele sobraria por fora como uma bola.
  const tuck = clamp((1.4 * inner * (e[0] - shoulder[0])) / Math.hypot(e[0] - shoulder[0], e[1] - shoulder[1]))
  const s: Pt = [shoulder[0] + 3.6 * inner * tuck, shoulder[1] + tuck]
  const span = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1
  const [ux, uy] = [(e[0] - s[0]) / span, (e[1] - s[1]) / span]
  const pit = mixPt(s, e, 0.36)
  // Do lado da mão a bolsa começa no punho e, do outro, na axila ou no cotovelo, o que estiver mais para fora; na passagem, em todos.
  // No cotovelo a queda sai tangente à borda de fora do braço de cima, para os dois contornos serem um só.
  const slant = (out: number) => clamp(out * ux) * ramp(uy, 0, 0.5)
  const reach = (out: number) => soft(out * e[0] + R * 0.87 * Math.sqrt(1 - slant(out) ** 2), out * pit[0] + 2)
  const side = (out: number, own: number) => out * (own > 0.5 ? lerp(soft(out * top[0], reach(out)), out * low[0], sided) : lerp(soft(out * top[0], reach(out)), reach(out), sided))
  const [left, right] = [side(-1, 1 - hand), side(1, hand)]
  const wide = soft(right - left, 38, 10)
  const mid = (left + right) / 2
  const body = (out: number) => lerp(pit[1] + R * 0.6, e[1] - R * 0.9 * slant(out), clamp((out * (e[0] - pit[0]) + 8) / 6))
  const [yl, yr] = [lerp(low[1], body(-1), hand), lerp(body(1), low[1], hand)]
  const [fl, fr] = [low[1] * 0.45 + e[1] * 0.55, e[1] * 0.6 + pit[1] * 0.4]
  const ue = clamp((e[0] - left) / (right - left), 0.2, 0.8)
  const joint: Pt = [e[0], e[1] + R * 0.5]
  /** Ponto da bolsa: u da esquerda (0) à direita (1) e v do braço (0) à barra (1). */
  const from = (u: number): Pt => (u < ue ? mixPt([left, yl], joint, u / ue) : mixPt(joint, [right, yr], (u - ue) / (1 - ue)))
  const floor = (u: number) => lerp(lerp(fl, fr, hand), lerp(fr, fl, hand), u) + drop
  const swing: Sway = typeof sway === 'function' ? sway : (u, v) => {
    const k = v ** 1.5
    const wave = 0.8 * Math.sin(t * 1.3 + u * 3.4) + 0.5 * Math.sin(t * 2.1 + u * 7)
    return [(sway[0] + wave) * k, (sway[1] + 0.7 * Math.sin(u * 23 + t * 0.8)) * k * v]
  }
  const bag = (u: number, v: number): Pt => {
    const [x, y] = from(u)
    const [dx, dy] = swing(u, v)
    return [lerp(x, mid + (u - 0.5) * wide, Math.min(1, v * 1.6)) + dx, lerp(y, floor(u), v) + dy]
  }
  // Canto redondo (tamoto) do lado da mão e quase vivo do outro.
  const [cl, cr] = [lerp(1, 0.2, hand), lerp(0.2, 1, hand)]
  const hem = [bag(0, 1 - 0.16 * cl), bag(0.015, 1 - 0.07 * cl), bag(0.07, 1 - 0.015 * cl), bag(0.2, 1), bag(0.4, 1), bag(0.6, 1), bag(0.8, 1), bag(0.93, 1 - 0.015 * cr), bag(0.985, 1 - 0.07 * cr), bag(1, 1 - 0.16 * cr)]
  // A borda do pano do lado da mão é a própria boca: entre as duas, o avesso apareceria por fora.
  const slit = bag(dir < 0 ? 0 : 1, 0.36 * clamp(Math.abs(fx) / 0.2))
  const [sx, sy] = mixPt(low, slit, 0.3)
  const mouth = (bulge: number): Pt[] => [top, off(c, R * 0.3, bulge * 0.8), off(c, -R * 0.45, bulge * 0.8), [sx + dir * bulge * 0.3, sy], slit]
  const falls = (u: number) => [0, 0.18, 0.42, 0.7].map((v) => bag(u, v))
  const back = [...hem].reverse()
  const sheet = dir < 0
    ? smooth([...falls(1), back[0]]) + smooth(back) + smooth([hem[0], bag(0, 0.64), ...mouth(1.6).reverse()])
    : smooth([...mouth(1.6), bag(1, 0.64), back[0]]) + smooth(back) + smooth([hem[0], ...falls(0).reverse()])
  ink.d(`${key}.tube`, pill(s, e, R, R * 0.92))
  // No sentido do hull: ao contrário dele, um furaria o outro.
  ink.d(`${key}.bag`, `${hull([at3(e, R * 0.92), at3(top, 0.5), at3(off(c, -R * 0.45, 1), 0.5)])}M${p2(e)}L${p2(dir < 0 ? bag(1, 0) : top)}${sheet}Z`)
  // Tudo menos o tubo: o recorte (evenodd) do contorno da bolsa, que não pode riscar o braço de onde ela sai.
  ink.d(`${key}.outside`, `M-900 -900H1500V1500H-900Z${pill(s, e, R, R * 0.92)}`)
  // Sombra do antebraço no braço de cima, quando ele se dobra para o lado do corpo e cruza na frente dele: em cunha, morre no cotovelo.
  const crook = off(e, R * 0.92, 0)
  ink.d(`${key}.crook`, `M${p2(top)}L${p2(crook)}Q${p2(off(mixPt(top, crook, 0.4), 2.8, 0))} ${p2(off(top, 2.4, 0))}Z`)
  ink.fade(`${key}.crook`, 0.3 * clamp((inner * fx) / 0.3))
  ink.d(`${key}.lip`, line(mouth(1.6)))
  ink.d(`${key}.inside`, `${line(mouth(7))}L${p2([sx, sy])}L${p2(c)}Z`)
  ink.d(`${key}.juban`, line(mouth(5)))
  ink.d(`${key}.cast`, `M${p2(off(c, R * 0.6, 3))}Q${p2(off(c, 0, 4.6))} ${p2(off(c, -R * 0.6, 3.4))}`)
  ink.d(`${key}.hem`, line(hem))

  // Dobras em cunha que nascem onde o braço sustenta o pano, quase todas no cotovelo, e abrem até a barra.
  const folds: [number, number, number, number][] = [[0.1, 0.12, 4, -2], [lerp(0.1, ue, 0.6), 0.3, 5, -2], [ue * 0.96, 0.5, 6, 1], [lerp(ue, 0.8, 0.2), 0.7, 5, 2], [0.8, 0.88, 4, 2]]
  const wedge = (a: number, b: number, w0: number, w1: number, bow: number, v0 = 0.02) => pleat(bag(a, v0), bag(b, 1), w0, w1, bow)
  ink.d(`${key}.shade`, folds.map(([a, b, w1, bow]) => wedge(a, b, 0.6, w1, bow)).join(''))
  ink.d(`${key}.deep`, folds.map(([a, b, w1, bow]) => wedge(a, b, 0.2, w1 * 0.36, bow * 0.8, 0.3)).join(''))
  ink.d(`${key}.light`, folds.map(([a, b, w1, bow]) => pleat(bag(a + 0.03, 0.06), [bag(b, 1)[0] + w1 + 0.8, bag(b, 1)[1]], 0.4, w1 * 0.3, bow)).join(''))

  // Tubo do braço: a costura do ombro, a sombra por baixo, a luz por cima e o pano que se junta na dobra do cotovelo. De frente para
  // quem olha, ele encurta até virar um disco, e o relevo se amontoaria nele.
  ink.fade(`${key}.relief`, ramp(span, 22, 36))
  const arm = (u: number, across: number): Pt => [lerp(s[0], e[0], u) + uy * inner * across * R, lerp(s[1], e[1], u) - ux * inner * across * R]
  ink.fade(`${key}.seam`, 0.55 * (1 - 0.7 * tuck))
  ink.d(`${key}.seam`, `M${p2(arm(0.14, -0.94))}Q${p2(arm(0.24, 0))} ${p2(arm(0.1, 0.94))}`)
  ink.d(`${key}.under`, `${line([arm(0.02, 1.1), arm(0.35, 1.1), arm(0.7, 1.05), arm(1, 0.8)])}${smooth([arm(1, 0.8), arm(0.7, 0.5), arm(0.35, 0.36), arm(0.02, 1.1)])}Z`)
  ink.d(`${key}.over`, line([arm(0.18, -0.7), arm(0.45, -0.66), arm(0.75, -0.62), arm(0.95, -0.6)]))
  ink.d(`${key}.creases`, line([arm(0.2, -0.5), arm(0.5, 0.05), arm(0.82, 0.5)]) + line([arm(0.46, -0.7), arm(0.7, -0.2), arm(0.94, 0.16)]))

  // A pintura segue a barra: o meio dela, a inclinação e o quanto a bolsa saiu do prumo. Os farrapos (rags) encurtam com a bolsa.
  const [b0, b1, up, foot] = [bag(0.1, 1), bag(0.9, 1), bag(0.5, 0.3), bag(0.5, 1)]
  const [k, slope] = [clamp(wide / ART.width, 0.8, 1.1), (b1[1] - b0[1]) / (b1[0] - b0[0])]
  const lean = (foot[0] - up[0]) / (foot[1] - up[1] || 1)
  const over = (q: number) => `matrix(${[k, k * slope, lean * q, q, foot[0] - k * ART.mid - lean * q * ART.floor, foot[1] - k * slope * ART.mid - q * ART.floor].map((v) => Math.round(v * 1000) / 1000).join(' ')})`
  ink.move(`${key}.paint`, over(1))
  ink.move(`${key}.rags`, over(Math.min(1, drop / ART.drop)))
  spots.forEach(([x, y], i) => {
    const u = 0.5 + (x - ART.mid) / ART.width
    const tall = bag(u, 1)[1] - from(u)[1]
    const v = Math.max(0, 1 - (ART.floor - y) / tall)
    const [o, r, d] = [bag(u, v), bag(u + 0.12, v), bag(u, v + 0.12)]
    const spin = (Math.atan2(r[1] - o[1], r[0] - o[0]) + Math.atan2(o[0] - d[0], d[1] - o[1])) / 2
    ink.move(`${key}.spot.${i}`, `translate(${p2(o)}) rotate(${fix((spin * 180) / Math.PI)})`)
    // Na bolsa curta o que ficaria acima do braço não aparece.
    ink.fade(`${key}.spot.${i}`, ramp(v, 0.1, 0.24))
  })
}
