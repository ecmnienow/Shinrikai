import type { Pt } from '../../battle/art'
import type { Side } from './clips'
import { clamp, cross, disc, dot, fix, lerp, minus, mixPt, p2, plus, ramp, size, smooth, times, unit, type Pen, type V3 } from './kin'

/*
 * Braço de mulher em volta de dois ossos em 3D: o ombro e o pulso são dados, e o cotovelo sai da distância entre eles e
 * do lado para onde aponta (pole). A silhueta não é um tubo: o deltoide cobre o ombro, o bíceps engrossa quando o braço
 * dobra, o tríceps cai do lado de fora, o antebraço é cheio perto do cotovelo e afina até o pulso.
 */
// Medidos na figura: caído, o cotovelo chega à cintura e o pulso à altura do púbis.
const UPPER_ARM = 46
const FOREARM = 38.5

/** out é para onde o cotovelo aponta, na perpendicular da linha do ombro ao pulso (axis). */
export type ArmBones = { shoulder: V3; elbow: V3; wrist: V3; axis: V3; out: V3 }
function reach(shoulder: V3, target: V3, pole: V3): ArmBones {
  const line = minus(target, shoulder)
  const d = clamp(size(line), 8, UPPER_ARM + FOREARM - 0.4)
  const axis = unit(line)
  const along = (UPPER_ARM ** 2 - FOREARM ** 2 + d * d) / (2 * d)
  const out = unit(minus(pole, times(axis, dot(pole, axis))))
  const elbow = plus(shoulder, plus(times(axis, along), times(out, Math.sqrt(Math.max(0, UPPER_ARM ** 2 - along ** 2)))))
  return { shoulder, elbow, wrist: plus(shoulder, times(axis, d)), axis, out }
}

const SHOULDERS: Record<Side, V3> = { near: [332, 136, 0], far: [389, 137, 0] }
/**
 * Quanto cada ombro sai do lugar com o braço: para cima e para dentro quando o cotovelo passa da altura dele, para fora
 * quando o braço se estica, e um pouco para baixo com o braço caído.
 */
function shrug(side: Side, { shoulder, elbow }: ArmBones, target: V3): Pt {
  const out = side === 'near' ? -1 : 1
  const up = -unit(minus(elbow, shoulder))[1]
  const lift = ramp(up, -0.35, 0.95)
  const stretch = ramp(size(minus(target, shoulder)), 66, 85)
  return [out * (2.2 * stretch - 2.4 * lift), -6.4 * lift + 1.1 * ramp(-up, 0.4, 1)]
}
export const shoulderAt = (side: Side, [x, y]: Pt): V3 => plus(SHOULDERS[side], [x, y, 0])
/** Ossos do braço para um pulso e um rumo do cotovelo; o ombro acompanha, e o cotovelo é refeito do lugar novo dele. */
export function posture(side: Side, wrist: V3, pole: V3) {
  const shift = shrug(side, reach(SHOULDERS[side], wrist, pole), wrist)
  return { ...reach(shoulderAt(side, shift), wrist, pole), shift }
}

// Perfil dos dois segmentos: [fração do osso, raio, quanto o músculo de dentro (flexor) e o de fora (extensor) somam].
type Station = [t: number, r: number, inner: number, outer: number]
const UPPER: Station[] = [[0, 6.7, 0, 0.1], [0.14, 6.6, 0, 0.55], [0.32, 5.7, 0.45, 0.5], [0.5, 5.15, 0.95, 0.35], [0.68, 4.85, 0.75, 0.2], [0.86, 4.6, 0.15, 0.1], [1, 4.55, 0, 0.2]]
const LOWER: Station[] = [[0, 4.5, 0.1, 0.3], [0.12, 4.8, 0.5, 0.2], [0.28, 4.75, 0.6, 0.35], [0.46, 4.25, 0.35, 0.3], [0.64, 3.6, 0.1, 0.15], [0.82, 2.98, 0, 0], [1, 2.75, 0, 0.1]]

type Edge = { in: Pt[]; out: Pt[]; axis: Pt[]; r: number[] }
/** Bordas de um segmento: in é a do lado para onde o braço dobra, e side diz de que lado da tela ela está. */
function edges(a: V3, b: V3, profile: Station[], side: number, flex: number, wrist = 1): Edge {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy) || 1
  const [nx, ny] = [(dy / len) * Math.sign(side || 1), (-dx / len) * Math.sign(side || 1)]
  // Quase reto, não há lado de dentro: os músculos se dividem pelos dois e a troca de lado não dá salto.
  const lean = Math.abs(side)
  const out: Edge = { in: [], out: [], axis: [], r: [] }
  profile.forEach(([t, base, inner, outer]) => {
    const r = base * lerp(1, wrist, ramp(t, 0.55, 1))
    const [i, o] = [inner * (0.6 + 0.9 * flex), outer]
    const [ri, ro] = [r + lerp((i + o) / 2, i, lean), r + lerp((i + o) / 2, o, lean)]
    const c: Pt = [a[0] + dx * t, a[1] + dy * t]
    out.in.push([c[0] + nx * ri, c[1] + ny * ri])
    out.out.push([c[0] - nx * ro, c[1] - ny * ro])
    out.axis.push(c)
    out.r.push((ri + ro) / 2)
  })
  return out
}
// Contorno sempre no mesmo sentido, seja qual for o lado da dobra: num path só, os trechos se unem sem furo.
const closed = (e: Edge, side: number) => {
  const [first, second] = side >= 0 ? [e.in, e.out] : [e.out, e.in]
  const back = [...second].reverse()
  const [r0, r1] = [e.r[0], e.r[e.r.length - 1]]
  return `M${p2(first[0])}${smooth(first)}A${fix(r1)} ${fix(r1)} 0 0 1 ${p2(back[0])}${smooth(back)}A${fix(r0)} ${fix(r0)} 0 0 1 ${p2(first[0])}Z`
}
const line = (points: Pt[]) => `M${p2(points[0])}${smooth(points)}`
/** Faixa entre a borda e uma linha para dentro dela (k é a fração do raio): a sombra em crescente que dá volume. */
const crescent = (rim: Pt[], axis: Pt[], k: number) => {
  const inner = rim.map((p, i) => mixPt(p, axis[i], k * Math.sin((Math.PI * (i + 0.7)) / (rim.length + 0.4)))).reverse()
  return `M${p2(rim[0])}${smooth(rim)}L${p2(inner[0])}${smooth(inner)}Z`
}

/** Escamas que sobem do pulso pelo antebraço, em fileiras desencontradas que diminuem até sumir (rise, de 0 a 1). */
function armScales(e: Edge, rise: number) {
  let d = ''
  for (let i = 0; i < 13; i++) {
    const t = 0.98 - i * 0.062
    if (t < 1 - rise * 0.85) break
    const f = t * (e.axis.length - 1)
    const k = Math.min(e.axis.length - 2, Math.floor(f))
    const [rim, mid] = [mixPt(e.out[k], e.out[k + 1], f - k), mixPt(e.axis[k], e.axis[k + 1], f - k)]
    const dir: Pt = [e.axis[k + 1][0] - e.axis[k][0], e.axis[k + 1][1] - e.axis[k][1]]
    const len = Math.hypot(...dir) || 1
    const [ux, uy] = [dir[0] / len, dir[1] / len]
    const w = 1.25 * (1 - 0.5 * i / 13)
    for (let row = 0; row < 3; row++) {
      const c = mixPt(rim, mid, 0.18 + row * 0.42 + (i % 2) * 0.2)
      d += `M${fix(c[0] - uy * w)} ${fix(c[1] + ux * w)}Q${fix(c[0] + ux * w * 1.7)} ${fix(c[1] + uy * w * 1.7)} ${fix(c[0] + uy * w)} ${fix(c[1] - ux * w)}`
    }
  }
  return d
}

/** Nadadeira do antebraço: raios presos à borda de fora, com a membrana entre eles; open a ergue e a recolhe. */
function fin(e: Edge, open: number) {
  const at = (t: number): [Pt, Pt] => {
    const f = t * (e.out.length - 1)
    const k = Math.min(e.out.length - 2, Math.floor(f))
    const [rim, mid] = [mixPt(e.out[k], e.out[k + 1], f - k), mixPt(e.axis[k], e.axis[k + 1], f - k)]
    const len = Math.hypot(rim[0] - mid[0], rim[1] - mid[1]) || 1
    return [rim, [(rim[0] - mid[0]) / len, (rim[1] - mid[1]) / len]]
  }
  const [a, b] = [e.axis[0], e.axis[e.axis.length - 1]]
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const back: Pt = [(a[0] - b[0]) / len, (a[1] - b[1]) / len]
  const rays = [0.2, 0.32, 0.44, 0.56, 0.68].map((t, i) => {
    const [root, n] = at(t)
    const h = [3.4, 6.2, 7.4, 6.4, 3.8][i] * (0.35 + 0.65 * open)
    const sweep = h * (1.1 - 0.7 * open)
    return [root, [root[0] + n[0] * h + back[0] * sweep, root[1] + n[1] * h + back[1] * sweep] as Pt]
  })
  const [start] = at(0.1)
  const [end] = at(0.8)
  const rim = rays.map(([, tip], i) => {
    const next = rays[i + 1]?.[1] ?? end
    const sag = mixPt(mixPt(tip, next, 0.5), mixPt(rays[i][0], rays[i + 1]?.[0] ?? end, 0.5), 0.3)
    return `Q${p2(sag)} ${p2(next)}`
  }).join('')
  return { skin: `M${p2(start)}L${p2(rays[0][1])}${rim}Z`, rays: rays.map(([root, tip]) => `M${p2(root)}L${p2(tip)}`).join('') }
}

/** Veias azuladas da face interna do antebraço: uma comprida que se bifurca perto do pulso. */
const veins = (e: Edge) => {
  const at = (i: number, k: number) => mixPt(e.axis[i], e.in[i], k)
  return line([at(1, 0.5), at(2, 0.2), at(3, 0.45), at(4, 0.15), at(5, 0.35)]) + line([at(3, 0.45), at(4, 0.6), at(6, 0.5)]) + line([at(2, 0.2), at(3, -0.2), at(4, -0.25)])
}

type ArmLook = {
  /** Luz (direção de onde vem, na tela), achatamento do pulso (mais fino de perfil) e o quanto as escamas subiram. */
  light: Pt
  wrist: number
  scales: number
  fin: number
}
/**
 * Pinta o braço: key.upper e key.fore são a pele (o antebraço também sozinho, em key.front, para passar na frente do
 * tronco), e o resto é volume e anatomia por cima dela.
 */
export function drawArm(ink: Pen, key: string, { shoulder, elbow, wrist }: ArmBones, look: ArmLook) {
  const [u, f] = [unit(minus(elbow, shoulder)), unit(minus(wrist, elbow))]
  const turn = cross(u, f)[2]
  // Positivo quando o antebraço dobra para o lado direito de quem desce do ombro; perto de zero, braço reto na tela.
  const side = -clamp(turn * 3.2, -1, 1)
  const flex = clamp((1 - dot(u, f)) / 1.5)
  const [up, low] = [edges(shoulder, elbow, UPPER, side, flex), edges(elbow, wrist, LOWER, side, flex, look.wrist)]
  const [skinUp, skinLow] = [closed(up, side), closed(low, side)]
  // Olécrano: o osso do cotovelo, que salta do lado de fora quando o braço dobra.
  const bump = plus(elbow, times(unit(minus(u, f)), 0.9 + 1.5 * flex))
  const joint = disc(elbow[0], elbow[1], 4.6) + disc(bump[0], bump[1], 3.7)
  ink.d(`${key}.skin`, skinUp + joint + skinLow)
  ink.d(`${key}.front`, skinLow + disc(elbow[0], elbow[1], 4.4))
  ink.d(`${key}.rims`, line(low.in.slice(1)) + line(low.out.slice(1)))

  const dark = (e: Edge, a: V3, b: V3) => {
    const [i0, o0] = [e.in[3], e.out[3]]
    const lit = (i0[0] - o0[0]) * look.light[0] + (i0[1] - o0[1]) * look.light[1] > 0
    return { shade: lit ? e.out : e.in, lit: lit ? e.in : e.out, short: Math.hypot(b[0] - a[0], b[1] - a[1]) }
  }
  const [du, dl] = [dark(up, shoulder, elbow), dark(low, elbow, wrist)]
  ink.d(`${key}.shade`, crescent(du.shade, up.axis, 0.62) + crescent(dl.shade, low.axis, 0.62))
  ink.d(`${key}.core`, crescent(du.shade, up.axis, 0.95) + crescent(dl.shade, low.axis, 1.05))
  ink.d(`${key}.foreshade`, crescent(dl.shade, low.axis, 0.62) + crescent(dl.shade, low.axis, 1.05))
  ink.d(`${key}.lit`, line(du.lit.slice(1, -1).map((p, i) => mixPt(p, up.axis[i + 1], 0.3))))
  ink.d(`${key}.forelit`, line(dl.lit.slice(1, -1).map((p, i) => mixPt(p, low.axis[i + 1], 0.3))))

  // Anatomia: o sulco entre o deltoide e o bíceps, a dobra do cotovelo, a covinha do osso e os tendões do pulso.
  const fold = (k: number, w: number) => {
    const c = plus(elbow, times(unit(minus(f, u)), k))
    const across = unit(plus(u, f))
    return `M${p2(plus(c, times(across, -w)))}Q${p2(plus(c, times(unit(minus(f, u)), -1.1)))} ${p2(plus(c, times(across, w)))}`
  }
  ink.d(`${key}.lines`, [
    line([up.out[1], mixPt(up.out[2], up.axis[2], 0.55), mixPt(up.axis[3], up.out[3], 0.12)]),
    line([mixPt(up.in[2], up.axis[2], 0.7), mixPt(up.in[4], up.axis[4], 0.55), mixPt(up.in[5], up.axis[5], 0.7)]),
    fold(3.1, 2.6 * flex + 0.6), fold(4.2, 1.6 * flex),
    line([mixPt(low.in[1], low.axis[1], 0.6), mixPt(low.in[3], low.axis[3], 0.8), mixPt(low.in[4], low.axis[4], 1)]),
    line([mixPt(low.axis[4], low.in[4], 0.3), mixPt(low.axis[6], low.in[6], 0.35)]),
    line([mixPt(low.axis[4], low.in[4], 0.62), mixPt(low.axis[6], low.in[6], 0.62)]),
  ].join(''))
  ink.d(`${key}.dimple`, `M${p2(plus(bump, times(u, -1.4)))}Q${p2(plus(bump, times(unit(minus(u, f)), 1.1)))} ${p2(plus(bump, times(f, 1.4)))}`)
  ink.d(`${key}.veins`, veins(low))
  ink.d(`${key}.scales`, armScales(low, look.scales))
  const crest = look.fin > 0 ? fin(low, look.fin) : { skin: '', rays: '' }
  ink.d(`${key}.fin`, crest.skin)
  ink.d(`${key}.rays`, crest.rays)

  // Gotas paradas na pele, que seguem o membro.
  const bead = (e: Edge, i: number, k: number, r: number) => {
    const [x, y] = mixPt(e.axis[i], k > 0 ? e.in[i] : e.out[i], Math.abs(k))
    return [disc(x, y, r), disc(x - r * 0.3, y - r * 0.4, r * 0.34)]
  }
  const beads = [bead(up, 2, 0.4, 0.8), bead(up, 4, -0.35, 0.7), bead(low, 1, -0.45, 0.75), bead(low, 3, 0.3, 0.65), bead(low, 5, -0.3, 0.55), bead(up, 5, 0.5, 0.5)]
  ink.d(`${key}.beads`, beads.map(([b]) => b).join(''))
  ink.d(`${key}.glints`, beads.map(([, g]) => g).join(''))
}
