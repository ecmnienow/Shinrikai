import type { Pt } from '../../battle/art'
import type { ArmBones } from '../nure/arm'
import type { Side } from '../nure/clips'
import { clamp, cos, fix, hull, lerp, mixPt, p2, pill, ramp, sin, smooth, type Disc, type Pen } from '../nure/kin'

/*
 * Manga de furisode, na cena, presa aos ossos do braço: o tubo do ombro ao cotovelo, o do cotovelo à boca e a bolsa comprida,
 * que pende do antebraço até perto do joelho. A mão dela fica ora à esquerda, ora à direita do cotovelo: a boca da bolsa vai para o
 * lado dela (facing, com sinal). Com o antebraço a prumo o pano está de quina e igual dos dois lados, e a troca não aparece.
 */
const R = 7.4
const DROP = 82
/** Largura do pano quando a bolsa está de quina. */
const EDGE_ON = 25

const line = (points: Pt[]) => `M${p2(points[0])}${smooth(points)}`
const dot = ([x, y]: Pt, r: number): Disc => [[x, y, 0], r]
/** Maior dos dois, com a troca de um para o outro arredondada em k. */
const soft = (a: number, b: number, k = 8) => (a + b + Math.hypot(a - b, k)) / 2

export type Drape = {
  /** Fração do antebraço coberta. */
  cover: number
  /** Quanto a manga desceu do ombro com a gola, de 0 a 1. */
  slip: number
  /** Quanto a barra se afasta do prumo: o atraso do pano em relação ao pulso. */
  sway: Pt
}

/** Preenche key.*, na ordem em que Arms.tsx pinta. */
export function drawSleeve(ink: Pen, key: string, side: Side, { shoulder, elbow, wrist }: ArmBones, t: number, { cover, slip, sway: [lx, ly] }: Drape) {
  const out = side === 'near' ? -1 : 1
  const [e, w]: Pt[] = [[elbow[0], elbow[1]], [wrist[0], wrist[1]]]
  // O ombro do quimono cai um pouco abaixo da junta.
  const s = mixPt([shoulder[0] + out * 0.8, shoulder[1] + 3.8], e, 0.36 * slip)
  const c = mixPt(e, w, cover)
  const [ul, fl] = [Math.hypot(e[0] - s[0], e[1] - s[1]) || 1, Math.hypot(w[0] - e[0], w[1] - e[1]) || 1]
  const [ux, uy, fx, fy] = [(e[0] - s[0]) / ul, (e[1] - s[1]) / ul, (w[0] - e[0]) / fl, (w[1] - e[1]) / fl]
  // O 4 deixa a boca do lado de fora do corpo enquanto o antebraço oscila perto do prumo.
  const ahead = w[0] - e[0] + out * 4
  const facing = ahead / Math.hypot(ahead, 7)
  const [face, open] = [facing < 0 ? -1 : 1, Math.abs(facing)]
  const off = ([x, y]: Pt, across: number, along = 0): Pt => [x - fy * across + fx * along, y + fx * across + fy * along]
  const upper = (u: number, across: number): Pt => [lerp(s[0], e[0], u) - uy * across * R, lerp(s[1], e[1], u) + ux * across * R]

  // Ombro: redondo sob o quimono e, caído no braço, de borda reta.
  const brim = [upper(0, 1), upper(0, -1)]
  ink.d(`${key}.tube`, slip > 0.05 ? hull([...brim.map((p) => dot(p, 0.4)), dot(e, R * 0.92)]) : pill(s, e, R, R * 0.92))
  const mouth = [off(c, R * 0.86), off(c, -R * 0.86)]
  ink.d(`${key}.fore`, hull([dot(e, R * 0.92), ...mouth.map((p) => dot(p, 0.4))]))
  ink.d(`${key}.sides`, `M${p2(off(e, R * 0.92, 1))}L${p2(mouth[0])}M${p2(off(e, -R * 0.92, 1))}L${p2(mouth[1])}`)
  // Contorno só na silhueta: o arco do ombro até a do quimono, a borda de fora e a de dentro da axila para baixo.
  const outer = side === 'near' ? 1 : -1
  const from = (Math.atan2(uy, ux) * 180) / Math.PI + 90 * outer
  const sweep = ((((side === 'near' ? 262 : -82) - from) * outer) % 360 + 360) % 360
  const arc = slip > 0.05 || sweep > 200 ? [] : Array.from({ length: 7 }, (_, i): Pt => {
    const a = from + (outer * sweep * (6 - i)) / 6
    return [s[0] + R * cos(a), s[1] + R * sin(a)]
  })
  ink.d(`${key}.edge`, `${line([...arc, upper(0, outer), upper(0.5, outer * 0.96), upper(1, outer * 0.92)])}M${p2(upper(slip > 0.05 ? 0 : 0.4, -outer))}L${p2(upper(1, -outer * 0.92))}`)
  const rim = (k: number) => {
    const [a, b, m] = [upper(k / ul, 1.06), upper(k / ul, -1.06), upper((k + 3) / ul, 0)]
    return `M${p2(a)}Q${p2(m)} ${p2(b)}`
  }
  ink.d(`${key}.rim`, slip > 0.05 ? rim(1.4) : '')
  ink.d(`${key}.rim.juban`, slip > 0.05 ? rim(-0.6) : '')

  // Bolsa: u vai da mão (0) ao corpo (1), e v, do braço (0) à barra (1).
  const low: Pt = [c[0] + face * lerp(R * 0.8, -2 * Math.abs(fy), open), c[1] + R * 0.8 * Math.abs(fx)]
  const pit = mixPt(s, e, 0.4)
  const inner = lerp(e[0] - face * R * 0.8, -face * soft(-face * pit[0] + 2, -face * e[0] + R * 0.8), open)
  const wide = -face * lerp(EDGE_ON, soft(Math.abs(inner - low[0]), 30), open)
  const mid = (low[0] + inner) / 2
  // De braço esticado o pano se junta no meio da queda e a barra faz barriga, mais curta do lado do corpo; pendurado do cotovelo, já cai franzido.
  const slack = ramp(Math.abs(wide), 30, 44)
  const floor = (u: number) => lerp(e[1], lerp(low[1] * 0.4 + e[1] * 0.6, e[1] * 0.75 + pit[1] * 0.25, u), open) + DROP + slack * (4.5 * sin(180 * u) - 9 * u)
  const hangs = (u: number): Pt => (u < 0.5 ? mixPt(low, [e[0], e[1] + R * 0.4], u * 2) : mixPt([e[0], e[1] + R * 0.4], [inner, lerp(e[1], pit[1], open * ramp(Math.abs(e[0] - pit[0]), 8, 24)) + R * 0.5], u * 2 - 1))
  const bag = (u: number, v: number): Pt => {
    const [x, y] = hangs(u)
    const k = v ** 1.5
    const wave = 0.7 * Math.sin(t * 1.3 + u * 3.4) + 0.4 * Math.sin(t * 2.1 + u * 7)
    const gather = 1 - slack * (0.24 * sin(180 * v) + 0.1 * v)
    return [lerp(x, mid + (u - 0.5) * wide, Math.min(1, v * 1.6)) * gather + mid * (1 - gather) + (lx + wave) * k, lerp(y, floor(u) + (ly + 1.1 * Math.sin(u * 15 + t * 0.8) + 0.6 * Math.sin(u * 31 + 1)) * k, v)]
  }
  // Canto de fora bem arredondado (tamoto) e o de dentro mais fechado, a não ser de quina.
  const hem = [bag(0, 0.82), bag(0.035, 0.915), bag(0.11, 0.975), bag(0.24, 1), bag(0.42, 1), bag(0.6, 1), bag(0.78, 1), bag(lerp(0.89, 0.925, open), lerp(0.975, 0.985, open)), bag(lerp(0.965, 0.99, open), lerp(0.915, 0.94, open))]
  const front = [low, bag(0, 0.2), bag(0, 0.45), bag(0, 0.68), hem[0]]
  const back = [hem[8], bag(1, 0.7), bag(1, 0.4), bag(1, 0.16), bag(1, 0)]
  ink.d(`${key}.bag`, `${line(front)}${smooth(hem)}${smooth(back)}L${p2(e)}Z`)
  ink.d(`${key}.lining`, line([...front.slice(1), hem[1]]))
  ink.fade(`${key}.lining`, ramp(open, 0.1, 0.4))
  ink.d(`${key}.within`, `${line(front)}${smooth([hem[0], [hem[0][0] - facing * -3.4, hem[0][1] - 9], [front[2][0] + facing * 3.6, front[2][1]], [front[1][0] + facing * 3, front[1][1]], low])}Z`)

  // O punho do juban, que sai da boca por cima do antebraço.
  const [near, tip] = [Math.max(0.02, cover - 0.1), cover + 0.13].map((k) => mixPt(e, w, k))
  ink.d(`${key}.cuff`, hull([off(near, 4.9), off(near, -4.9), off(tip, 4.4), off(tip, -4.4)].map((p) => dot(p, 0.3))))
  ink.d(`${key}.cuff.end`, `M${p2(off(tip, 4.4))}Q${p2(off(tip, 0, 1.5))} ${p2(off(tip, -4.4))}`)
  ink.d(`${key}.mouth`, `M${p2(mouth[0])}Q${p2(off(c, 0, 2.2))} ${p2(mouth[1])}`)

  // Dobras: caem do braço e abrem até a barra; as apertadas saem do cotovelo.
  const wedge = (a: number, b: number, v0: number, width: number) => {
    const [p, m, q] = [bag(a, v0), bag((a + b) / 2, 0.5), bag(b, 0.99)]
    return `M${p2(p)}Q${p2(m)} ${p2(q)}L${fix(q[0] + width)} ${fix(q[1])}Q${fix(m[0] + width * 0.4)} ${fix(m[1])} ${p2(p)}Z`
  }
  const FALLS: [number, number, number][] = [[0.14, 0.16, 3.4], [0.36, 0.32, 4.4], [0.5, 0.54, 5], [0.62, 0.76, 4], [0.86, 0.92, 3]]
  ink.d(`${key}.shade`, FALLS.map(([a, b, k]) => wedge(a, b, 0.03, k)).join(''))
  ink.d(`${key}.light`, FALLS.map(([a, b, k]) => wedge(a + 0.05, b + 0.08, 0.08, k * 0.4)).join(''))
  ink.d(`${key}.creases`, line([upper(0.2, -0.4), upper(0.55, 0.1), upper(0.9, 0.5)]) + line([off(e, -R * 0.5, 1), off(mixPt(e, c, 0.5), -R * 0.1), off(c, R * 0.3, -1)]))
  const under = ux < 0 ? -1 : 1
  ink.d(`${key}.under`, `${line([upper(0.1, under), upper(0.5, under), upper(1, under)])}${smooth([upper(1, under), upper(0.5, under * 0.4), upper(0.1, under)])}Z`)

  // A estampa é pintada numa caixa de 36 por 62, com a barra em y = 0: o rig a deita no pano como ele estiver.
  // Ela não vira com a boca: espelhada de um quadro para o outro, saltaria.
  const [b0, b1, high, foot] = [bag(0.1, 1), bag(0.9, 1), bag(0.5, 0.25), bag(0.5, 1)]
  const run = (face * out) / 29
  ink.move(`${key}.paint`, `matrix(${[(b0[0] - b1[0]) * run, (b0[1] - b1[1]) * run, (foot[0] - high[0]) / 61, (foot[1] - high[1]) / 61].map((v) => Math.round(clamp(v, -1.6, 1.6) * 1000) / 1000).join(' ')} ${p2(foot)})`)
}
