import { noise, type Pt } from '../../battle/art'
import type { ArmBones } from './arm'
import type { Side } from './clips'
import { at3, clamp, cos, disc, fix, hull, lerp, line, minus, mixPt, p2, pill, ramp, sin, smooth, unit, type Pen, type V3 } from './kin'

/*
 * Ōsode, a manga da corte, presa aos ossos do braço (arm.ts): o tubo veste o braço, o pano pende dele pelo
 * próprio peso e a boca é um laço comprido, aberto do punho à barra. O laço existe em 3D: de lado é uma linha e, com o
 * antebraço vindo para o aluno, se abre e mostra o forro. As sedas de baixo saem dela em degraus.
 */
export type Cut = {
  /** Fração do braço em que ela começa: 0 no ombro, mais embaixo com o quimono caído. */
  from: number
  /** Comprimento do pano, do punho à barra. */
  drop: number
  torn: boolean
  /** Altura da abertura, na manga costurada abaixo do punho (furisode); sem ela, a boca se abre até a barra (ōsode). */
  gape?: number
  /** Sedas que aparecem na boca. */
  layers: number
  /** Fração do antebraço que ela cobre na horizontal. */
  cover?: number
}
// Do alto (0) ao pé (180) do laço, por um lado; mais juntos no alto, onde ele dá a volta no braço erguido.
const HALF = [0, 8, 14, 22, 32, 43, 56, 84, 112, 138, 160, 180]
// Rasgos da barra: onde, da ponta de dentro ao pé da boca, e quanto cada ponta desce (ou o rasgo sobe).
const TEETH: Pt[] = [[0.05, -3], [0.12, 1.5], [0.2, -8], [0.24, -5], [0.33, 3], [0.41, -13], [0.46, -4], [0.5, 0.6], [0.56, -5], [0.68, 2.6], [0.77, -10], [0.83, -2.5], [0.88, 1.6], [0.94, -4]]

/** Quanto do braço a borda do quimono caído cobre. */
const RIM = 17
/** Largura do pano com a boca de quina. */
const LEAST = 32
/**
 * Preenche key.upper, key.fore, key.bag e key.drape (o tubo do ombro ao cotovelo, o do cotovelo à boca, o que pende deles e o
 * volume do pano de quina), key.within (tudo menos o miolo de key.upper, o recorte do contorno de quem se emenda nele), key.gap
 * (tudo menos a boca, o recorte do pano), key.inside, key.lip.k
 * (as sedas da boca), key.rim.k (a borda do quimono caído), key.hem e key.side (a barra e a borda costurada), key.pull, key.valleys, key.ridges, key.shade e as posições key.motif, da
 * estampa, e key.bell, do guizo.
 */
export function drawOsode(ink: Pen, key: string, side: Side, { shoulder, elbow, wrist }: ArmBones, [lx, ly]: Pt, t: number, { from, drop, torn, gape, layers, cover: reach = 0.84 }: Cut) {
  const [s, e, w]: Pt[] = [shoulder, elbow, wrist].map(([x, y]): Pt => [x, y])
  const [fx, fy, fz] = unit(minus(wrist, elbow))
  // Erguido, o antebraço sai despido: a manga larga escorrega até o cotovelo. Caído, ela cobre metade da mão.
  const cover = lerp(reach, 0.38, ramp(-fy, 0.05, 0.9)) + 0.24 * ramp(fy, 0.05, 0.7)
  const cuff = mixPt(e, w, cover)
  const length = drop * (1 - 0.34 * ramp(fy, 0.3, 0.95))
  const [rs, re, rc] = [9.4, 9.6, 8.4]

  // Para onde a boca olha: x na tela e z para o aluno. Com o antebraço a prumo ela cai para o lado de fora do corpo.
  const [hx, hz] = [fx + (side === 'near' ? -0.2 : 0.2), 0.42 * Math.max(0, fz) + 0.08]
  // O 0,2 amansa a virada: ao trocar de lado, a manga balança em vez de saltar, e a boca passa fechada pelo meio.
  const m = hx / Math.hypot(hx, hz, 0.2)
  const open = Math.sqrt(1 - m * m) * ramp(Math.abs(m), 0, 0.5)
  const near = m > 0 ? -1 : 1
  // Erguido, o braço sai por dentro do laço: ele nasce do lado de dentro do antebraço, cruza-o por diante e por trás e pende do lado de fora.
  const raised = ramp(-fy, 0.1, 0.55) * ramp(Math.abs(m), 0, 0.35)
  const girth = rc * Math.abs(fy) * raised
  const sway = (d: number) => 1.1 * Math.sin(t * 1.2 + d * 2.4 + (side === 'near' ? 0 : 2)) * d
  /** Ponto do laço da seda k, a a graus do alto, pelo lado (−1 ou 1) da tela. */
  const loop = (k: number, a: number, lateral: number): Pt => {
    const d = (1 - cos(a)) / 2
    // A borda de cá pende quase reta; a de lá se afasta dela no alto e as duas se fecham em ponta na barra.
    const front = lateral === near
    const wide = open * (front ? lerp(6, 2, raised) : 17) * (1 - 0.05 * k) * 2.26 * (1 - d) ** 0.8 * d ** 0.45 + (rc * Math.abs(fy) - girth) * sin(a) * (1 - d) ** 4
    const fallen = d * (gape ?? length)
    const around = ramp(fallen, 0, 2 * rc * Math.abs(fx) + (front ? 6 : 1))
    // No braço erguido as sedas se empilham ao longo dele; penduradas, ficam lado a lado.
    const piled = raised * (1 - ramp(fallen, 0, 2 * rc * Math.abs(fx) + 10))
    return [
      cuff[0] + lateral * wide + near * girth * (1 - 2 * around) * (1 - d) ** 0.7 + lerp(m * k * 2.3 * (0.45 + 0.55 * Math.min(1, d * 4)), fx * k * 1.15, piled) + m * (gape ? 1.5 : 8) * d + (lx * d + sway(d)) * (gape ? 0.3 : 1),
      cuff[1] - rc * Math.abs(fx) + lerp(-k * 0.2, fy * k * 1.15, piled) + d * ((gape ?? length) - k * 0.5) + ly * d,
    ]
  }
  const half = (k: number, lateral: number) => HALF.map((a) => loop(k, a, lateral))
  const lip = half(0, near)
  const far = half(0, -near)
  const sewn = lip[lip.length - 1]
  const foot: Pt = gape ? [cuff[0] + m * 9 + lx + sway(1), cuff[1] - rc * Math.abs(fx) + length + ly] : sewn

  // O pano atrás da boca: da axila à ponta de dentro e, pela barra, ao pé do laço.
  // Com o braço caído o pano só se solta dele perto do cotovelo; erguido, pende desde a axila.
  const armpit = mixPt(s, e, from ? 0.6 : side === 'near' ? 0.34 : lerp(0.34, 0.8, ramp(e[1] - s[1], 12, 34)))
  const behind = cuff[0] - m * 50
  // A boca é sempre a borda do pano: de quina ele se junta do lado de dentro dela, com LEAST de largura.
  const tail = lerp(behind, armpit[0], 0.35) + lx * 0.8 + sway(0.8)
  const corner: Pt = [foot[0] + near * Math.max(near * (tail - foot[0]), LEAST * ramp(Math.abs(m), 0, 0.2)), lerp(foot[1], armpit[1] + length, 0.45) - 2]
  const across = foot[0] - corner[0]
  // Barra de a até b, com a onda das pregas ou, rasgada, com os dentes.
  const along = (a: Pt, b: Pt) => (u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 2.2 * Math.sin(Math.PI * u) + 1.3 * Math.sin(u * 17 + t * 0.8)]
  const last = gape ? 0.88 : 1
  const teethOf = (at: (u: number) => Pt) => TEETH.filter(([u]) => u < last).map(([u, d]): Pt => [at(u)[0], at(u)[1] + d])
  const edgeOf = (at: (u: number) => Pt) => (torn ? `L${teethOf(at).map(p2).join('L')}L${p2(at(last))}` : smooth([0.14, 0.3, 0.46, 0.62, 0.8, last].map(at)))
  const hem = along(corner, foot)
  // Com o cotovelo para o lado de dentro da boca é dele que o pano pende, e não da axila, que deixaria um vão embaixo do braço.
  // Caído, ele só começa abaixo da borda, para não cobrir as sedas dela.
  const [ex, ey] = mixPt(from ? mixPt(s, e, 0.8) : armpit, [e[0] + near * re * 0.9, e[1] + 1], ramp(near * (e[0] - armpit[0]), 0, 12))
  const inner: Pt[] = [[ex, ey], [lerp(ex, corner[0], 0.6), lerp(ey, corner[1], 0.5)], [corner[0] - across * 0.03, corner[1] - 13], [corner[0] + across * 0.03, corner[1] - 2.6], hem(0.14)]
  // Costurada, a ponta de fora é redonda (tamoto) e a borda sobe fechada até a abertura.
  const flank: Pt[] = gape ? [hem(last), [lerp(corner[0], foot[0], 0.98), foot[1] - 3], [foot[0] + m, foot[1] - 12], [lerp(foot[0], sewn[0], 0.5) + m, lerp(foot[1], sewn[1], 0.55)], sewn] : [sewn]
  ink.d(`${key}.bag`, `${line(inner)}${edgeOf(hem)}${smooth(flank)}${smooth([...lip].reverse())}L${p2(e)}Z`)
  ink.d(`${key}.side`, gape ? line(flank) : '')

  const long = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1
  const [ax, ay]: Pt = [(e[0] - s[0]) / long, (e[1] - s[1]) / long]
  const root = mixPt(s, e, from)
  const [ux, uy] = [w[0] - e[0], w[1] - e[1]].map((v) => v / (Math.hypot(w[0] - e[0], w[1] - e[1]) || 1))
  // No braço erguido o tubo acaba enviesado, como a borda da frente: mais curto do lado de fora.
  const mouth = [near, -near].map((v, i) => at3([cuff[0] - uy * rc * v - ux * girth * i, cuff[1] + ux * rc * v - uy * girth * i], 0.6))
  // Do ombro o tubo nasce redondo; caído no braço, nasce reto, sob a borda da gola.
  const tube = (start: number, slim: number) => hull([1, -1].map((v) => at3([root[0] + ax * start - ay * (rs - slim) * v, root[1] + ay * start + ax * (rs - slim) * v], 0.3)).concat([at3(e, re - slim)]))
  // No instante em que a boca passa de um lado a outro, o pano ainda faz volume em volta do braço, para a manga não virar um risco.
  const bulk = (LEAST / 2) * (1 - ramp(Math.abs(m), 0.04, 0.22))
  const middle = foot[0]
  const skirt = along([middle - bulk, foot[1] - 1], [middle + bulk, foot[1] - 1])
  ink.d(`${key}.drape`, bulk > 0.5 ? `M${p2([e[0] - re, e[1]])}L${p2([middle - bulk - 1, foot[1] - 12])}Q${p2([middle - bulk - 1, foot[1] - 2])} ${p2(skirt(0.14))}${edgeOf(skirt)}Q${p2([middle + bulk + 2, foot[1] - 2])} ${p2([middle + bulk + 1, foot[1] - 12])}L${p2([e[0] + re, e[1]])}Z` : '')
  ink.d(`${key}.upper`, from ? tube(3, 0) : pill(s, e, rs, re))
  ink.d(`${key}.fore`, hull([at3(e, re), ...mouth]))
  // Sobre a borda caída (RIM), o pano da frente mostra o contorno.
  ink.d(`${key}.within`, `M-300 -300H980V630H-300Z${from ? tube(RIM, 0.9) : pill(s, e, rs - 0.9, re - 0.9)}`)
  ink.d(`${key}.gap`, `M-300 -300H980V630H-300Z${line([...lip, ...[...far].reverse()])}Z`)
  ink.d(`${key}.inside`, `${line([...half(layers - 1, near), ...half(layers - 1, -near).reverse()])}Z`)
  ink.d(`${key}.back`, line(half(layers - 1, -near)))
  // De boca para o aluno, o cotovelo ficaria à vista lá dentro: some no escuro do forro.
  ;[7, 5.4].forEach((r, k) => ink.d(`${key}.deep.${k}`, pill(e, mixPt(e, cuff, 0.76 - k * 0.36 - 0.4 * raised), r, r - 1.4)))
  const silks = Array.from({ length: layers }, (_, k) => k)
  silks.forEach((k) => ink.d(`${key}.lip.${k}`, line(half(k, near))))
  ink.d(`${key}.lip.dark`, silks.map((k) => line(half(k + 0.55, near))).join(''))
  ink.d(`${key}.lip.lit`, silks.map((k) => line(half(k - 0.18, near))).join(''))
  if (from) {
    // Borda caída: cada seda dá a volta no braço um pouco abaixo da de cima.
    silks.forEach((k) => {
      const c: Pt = [root[0] + ax * k * 2.4, root[1] + ay * k * 2.4]
      const r = rs + 0.8
      ink.d(`${key}.rim.${k}`, `M${p2([c[0] - ay * r, c[1] + ax * r])}Q${p2([c[0] + ax * 4.4, c[1] + ay * 4.4])} ${p2([c[0] + ay * r, c[1] - ax * r])}`)
    })
  }
  // A barra é uma só, a do pano mais largo dos dois.
  const rim = 2 * bulk > Math.abs(across) ? skirt : hem
  ink.d(`${key}.hem`, `M${p2(rim(torn ? 0 : 0.14))}${edgeOf(rim)}`)
  ink.d(`${key}.fray`, torn ? teethOf(rim).map(([x, y], i) => i % 2 === 0 ? '' : `M${p2([x, y])}q${fix(noise(i) - 0.5)} ${fix(2 + 2 * noise(i + 9))} ${fix(2.4 * noise(i + 20) - 1.2)} ${fix(3 + 4 * noise(i + 30))}`).join('') : '')

  // Pregas: caem do braço e se abrem até a barra; do cotovelo saem as apertadas, e do ombro as que o peso estica.
  const top = (u: number): Pt => (u < 0.5 ? mixPt(armpit, e, u * 2) : mixPt(e, cuff, u * 2 - 1))
  const cloth = (u: number, v: number): Pt => {
    const [a, b] = [top(u), hem(u)]
    return [lerp(a[0], b[0], v ** 0.8), lerp(a[1], b[1], v)]
  }
  const fall = (u: number, v0: number, v1: number, shift: number) => line([0, 0.35, 0.7, 1].map((v) => {
    const [x, y] = cloth(u + 0.02 * Math.sin(v * 5 + u * 9), lerp(v0, v1, v))
    return [x + shift, y]
  }))
  const falls: [number, number, number][] = [[0.14, 0.2, 0.96], [0.32, 0.12, 0.9], [0.5, 0.16, 0.99], [0.67, 0.1, 0.92], [0.84, 0.18, 0.97]]
  const crook = mixPt(e, mixPt(s, w, 0.5), 0.24)
  const pinch = [0.24, 0.46, 0.7].map((u, i) => line([crook, mixPt(crook, cloth(u, 0.26), 0.55), cloth(u + 0.05, 0.36 + 0.06 * i)]))
  const pull = [0.62, 0.05].map((k, j) => line([0.06, 0.36, 0.66 + 0.1 * j].map((u, i): Pt => [lerp(lerp(s[0], e[0], u) - near * ay * rs * k, crook[0], i * 0.42), lerp(lerp(s[1], e[1], u) + near * ax * rs * k, crook[1], i * 0.42)])))
  ink.d(`${key}.valleys`, falls.map(([u, a, b]) => fall(u, a, b, 0)).join('') + pinch.join(''))
  ink.d(`${key}.pull`, from ? '' : pull.join(''))
  ink.d(`${key}.ridges`, falls.map(([u, a, b]) => fall(u, a + 0.04, b, -3)).join(''))
  // O ombro e o alto do antebraço pegam o luar; a sombra fica por dentro da dobra do cotovelo e na ponta de dentro.
  ink.d(`${key}.lit.upper`, line([mixPt(root, e, 0.06), mixPt(root, e, 0.5), mixPt(root, e, 0.9)].map(([x, y]): Pt => [x - 6.4 * Math.abs(ay), y - 6.4 * Math.abs(ax)])))
  ink.d(`${key}.lit`, line([mixPt(e, cuff, 0.2), mixPt(e, cuff, 0.95)].map(([x, y]): Pt => [x - 5 * Math.abs(uy), y - 5 * Math.abs(ux)])))
  ink.d(`${key}.shade`, `${disc(crook[0], crook[1] + 4, 7)}${line([cloth(0, 0.3), cloth(0.16, 0.5), cloth(0.3, 0.8), hem(0.34)])}L${p2([corner[0] - across * 0.1, corner[1] + 6])}Z`)

  const turn = fix(clamp(lx * 0.7 + (fx > 0 ? 1 : -1) * 3 * (1 - Math.abs(fy)), -12, 12))
  ink.move(`${key}.motif`, `translate(${p2(mixPt(mixPt(armpit, cuff, 0.5), e, 0.3))}) rotate(${turn}) scale(${fix(lerp(0.74, 1, clamp(Math.abs(across) / 46)))} 1)`)
  ink.move(`${key}.bell`, `translate(${p2(hem(0.5))}) rotate(${fix(-lx * 1.1)})`)
}

/** Mão que passa na frente da própria manga, dobrada junto do ombro; fora dali as sedas lhe cobrem o pulso. */
export const beforeSleeve = ([x, y]: Pt, [sx, sy]: V3, [ex, ey]: V3) => {
  const u = clamp(((x - sx) * (ex - sx) + (y - sy) * (ey - sy)) / ((ex - sx) ** 2 + (ey - sy) ** 2 || 1))
  return Math.hypot(x - lerp(sx, ex, u), y - lerp(sy, ey, u)) < 15
}
