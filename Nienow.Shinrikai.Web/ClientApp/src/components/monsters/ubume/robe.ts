import { noise, type Pt } from '../../battle/art'
import type { ArmBones } from '../nure/arm'
import type { Side } from '../nure/clips'
import { clamp, fix, hull, lerp, mixPt, p2, pill, ramp, smooth, type Disc, type Pen } from '../nure/kin'
import { cut, redraw } from '../nure/torso'

/*
 * Roupa da ubume, no espaço do tronco: o corpete segue a deformação dos ombros, a saia não balança com o tronco (os pés
 * estão firmes no leito) e a correnteza a puxa rio abaixo, e as mangas pendem dos ossos do braço pelo próprio peso.
 */
const HEM = 306
const line = (points: Pt[]) => `M${p2(points[0])}${smooth(points)}`
const ring = (points: Pt[]) => `${line(points)}Z`

// Corpete aberto em V na gola. As duas golas trocam de ordem: a viva fecha a da esquerda dela por cima (a que vem do
// ombro de lá); a morta, a da direita, como se veste defunto.
const BODICE = 'M350.8 115.6C346 119 338 121.4 332.4 125.8C328.4 129.4 326.6 135.6 327 142C327.6 152 329.2 162 331.4 171C333 178 335 184 335.4 192H388.6C389 184 390.2 178 391.6 170C393.4 160 395 150 395 142C395 135.6 393.4 129.6 389.2 126C383.4 121.6 376.6 119 371.6 115.6L363 149Z'
const NEAR_OVER = 'M349.6 113.6C351 126 357.4 139 366 151C370 157 374 164 377.6 171.6'
const FAR_OVER = 'M372.6 113.6C371.4 126 366 139 358 151C351 161.6 343.6 174 338.4 188'
const NEAR_UNDER = 'M349.6 113.6C350.6 125 355 136.4 361.6 146.4'
const FAR_UNDER = 'M372.6 113.6C371.8 125 368.6 136.4 363.6 146.4'
const SHAPES = {
  'robe.skin': BODICE,
  'robe.edge': BODICE.slice(0, BODICE.indexOf('H388.6')) + BODICE.slice(BODICE.indexOf('H388.6')).replace('H388.6', 'M388.6 192').replace('L363 149Z', ''),
  // Dobras do pano molhado: da ponta do ombro à faixa, do lado de fora do busto à cintura e as que se juntam sob a faixa.
  'robe.folds': 'M334.6 130C338 142 343 154 350 164M331 150C335 159 339 168 342 178M390.6 131C388 143 385.6 153 382 162M393 152C390 162 387 171 384 180M352.6 166C353.8 171 354.6 175 354.8 180M370 168C369.4 173 369.2 177 369.4 182',
  'robe.soft': 'M330.4 143C334 152 340 160 347.6 166M392.6 143C390 152 386.6 160 380 166M345 172C350 175 355 177 360 179',
  'robe.lights': 'M337.6 131.4C341 142 345 151 350.6 159M334 157C337 165 339.6 172 341.4 180M386.6 131C384.6 141 382.4 150 379.6 157M376 167C375.2 172 374.8 177 374.8 181',
} as const
const CUTS = Object.entries(SHAPES).map(([key, d]) => [key, cut(d)] as const)
// Libertada, a gola de viva acaba sob o cordão da mortalha, que é mais alto que o obi.
const FAR_SHORT = 'M372.6 113.6C371.4 126 366 139 358 151C353.6 157.6 349.6 164.6 346.4 171.6'
const COLLARS = { near: { over: cut(NEAR_OVER), under: cut(FAR_UNDER) }, far: { over: cut(FAR_OVER), under: cut(NEAR_UNDER) }, freed: { over: cut(FAR_SHORT), under: cut(NEAR_UNDER) } }

export function drawBodice(ink: Pen, warp: (p: Pt) => Pt, over: keyof typeof COLLARS) {
  CUTS.forEach(([key, parts]) => ink.d(key, redraw(parts, warp)))
  ink.d('collar.over', redraw(COLLARS[over].over, warp))
  ink.d('collar.under', redraw(COLLARS[over].under, warp))
}

const EDGES: { near: Pt[]; far: Pt[] } = {
  near: [[335, 188], [329.6, 204], [325.8, 219], [325, 236], [327.4, 254], [330.6, 272], [332, 289], [333, HEM]],
  far: [[389, 188], [395.6, 204], [399.4, 219], [400.6, 236], [399.2, 254], [398.8, 272], [402, 289], [407, HEM]],
}
/** Quanto a água arrasta um ponto do pano: nada no quadril, tudo na barra. */
const tow = ([x, y]: Pt, t: number): Pt => {
  const u = ramp(y, 206, HEM)
  return [x + u * (2.4 * Math.sin(t * 1.5 - y * 0.05) + 1.2 * Math.sin(t * 2.7 - y * 0.09 + 1)), y]
}
/** Ponto do pano: u vai do lado de cá (0) ao de lá (1) e v, da cintura (0) à barra (1). */
const on = (u: number, v: number): Pt => {
  const k = clamp(v) * 6.999
  const i = Math.floor(k)
  return mixPt(mixPt(EDGES.near[i], EDGES.near[i + 1], k - i), mixPt(EDGES.far[i], EDGES.far[i + 1], k - i), u)
}
type Fold = [u: number, v: number][]
// Dobras: as que saem da faixa e atravessam o quadril e as que caem retas até a água.
const CREASES: Fold[] = [
  [[0.2, 0.04], [0.34, 0.16], [0.5, 0.3], [0.58, 0.46]], [[0.12, 0.05], [0.2, 0.24], [0.3, 0.42], [0.33, 0.58]], [[0.86, 0.04], [0.84, 0.16], [0.88, 0.28], [0.95, 0.4]],
  [[0.1, 0.09], [0.1, 0.3], [0.14, 0.6], [0.11, 1]], [[0.7, 0.4], [0.74, 0.62], [0.72, 0.82], [0.76, 1]], [[0.88, 0.4], [0.9, 0.6], [0.87, 0.8], [0.92, 1]],
  [[0.26, 0.6], [0.28, 0.74], [0.25, 0.88], [0.29, 1]], [[0.6, 0.66], [0.62, 0.8], [0.6, 1]],
]
const LIGHTS: Fold[] = [[[0.2, 0.3], [0.22, 0.46], [0.22, 0.62], [0.2, 0.8]], [[0.72, 0.24], [0.76, 0.4], [0.78, 0.56], [0.8, 0.74]], [[0.28, 0.06], [0.44, 0.17], [0.6, 0.3]]]
/** Borda de fora da saia, que cai da faixa até a água por cima da perna de cá. */
const LAP: Fold = [[0.3, 0.02], [0.34, 0.26], [0.42, 0.5], [0.45, 0.74], [0.42, 1]]
// Fios de sangue que saem do ventre e se abrem pelo pano.
const RUNS: { path: Fold; w: number }[] = [
  { path: [[0.5, 0.2], [0.48, 0.34], [0.52, 0.48], [0.47, 0.66], [0.5, 0.98]], w: 2.6 },
  { path: [[0.42, 0.18], [0.36, 0.32], [0.33, 0.5], [0.3, 0.72], [0.32, 0.98]], w: 1.8 },
  { path: [[0.6, 0.18], [0.66, 0.34], [0.65, 0.54], [0.7, 0.76], [0.68, 0.98]], w: 2 },
  { path: [[0.34, 0.16], [0.22, 0.34], [0.2, 0.56], [0.17, 0.84]], w: 1.2 },
  { path: [[0.7, 0.16], [0.82, 0.36], [0.84, 0.6], [0.87, 0.88]], w: 1.3 },
]
// Manchas empapadas, da mais larga à mais funda: [meia largura na cintura, meia largura na barra, até onde desce].
const STAINS: [number, number, number][] = [[0.46, 0.53, 1], [0.38, 0.47, 1], [0.22, 0.33, 0.94]]

/** Cruzetas do kasuri, que seguem o pano em vez de um padrão parado por baixo dele. */
const crosses = (at: (u: number, v: number) => Pt, cols: number, rows: number, seed: number) => {
  let d = ''
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const [x, y] = at((i + 0.5 + (j % 2) * 0.5) / (cols + 0.5), (j + 0.5) / rows)
    const r = 1 + 0.25 * noise(seed + i * 3 + j * 7)
    d += `M${fix(x - r)} ${fix(y)}h${fix(2 * r)}M${fix(x)} ${fix(y - r)}v${fix(2 * r)}`
  }
  return d
}
/** Ponto do corpete para o kasuri, na mesma grade da saia. */
const onBodice = (u: number, v: number): Pt => [lerp(lerp(331, 337.6, v), lerp(392, 386, v), u), 130 + 54 * v]

export function drawSkirt(ink: Pen, t: number, soak: number) {
  const at = ([u, v]: [number, number]) => tow(on(u, v), t)
  const trace = (folds: Fold[]) => folds.map((f) => line(f.map(at))).join('')
  const [near, far] = [EDGES.near.map((p) => tow(p, t)), EDGES.far.map((p) => tow(p, t)).reverse()]
  ink.d('skirt.skin', `M${p2(near[0])}${smooth(near)}L${p2(far[0])}${smooth(far)}Z`)
  ink.d('skirt.edge', `${line(near)}${line(far)}`)
  ink.d('skirt.folds', trace(CREASES))
  ink.d('skirt.lights', trace(LIGHTS))
  ink.d('skirt.lap', trace([LAP]))
  if (ink.has('skirt.motif')) ink.d('skirt.motif', crosses((u, v) => at([u, 0.06 + 0.9 * v]), 6, 11, 5))
  // Na libertação a mancha clareia inteira enquanto se estreita.
  ink.fade('stain', soak * 3)
  if (soak <= 0.01) return
  STAINS.forEach(([top, low, depth], k) => {
    const side = (dir: 1 | -1) => Array.from({ length: 9 }, (_, i): Pt => {
      const v = (i / 8) * depth
      const rag = 0.022 * Math.sin(i * 1.9 + k * 1.7 + dir) + 0.012 * Math.sin(i * 4.3 + k)
      return at([clamp(0.5 + dir * (lerp(top, low, v) * (0.45 + 0.55 * soak) + rag)), v])
    })
    const back = side(-1).reverse()
    const right = side(1)
    const [wide, high] = [(right[0][0] - back[8][0]) / 2, 15 - k * 3]
    const cap: Pt[] = [back[8], [363 - wide * 0.62, 188 - high * 0.72], [363, 188 - high], [363 + wide * 0.62, 188 - high * 0.72], right[0]]
    ink.d(`stain.${k}`, `${line(right)}L${p2(back[0])}${smooth(back)}${smooth(cap)}Z`)
  })
  ink.d('stain.runs', RUNS.map(({ path }) => line(path.map(at))).join(''))
  // Sangue vivo que ainda desce: um trecho brilhante anda por cada fio.
  ink.d('stain.fresh', RUNS.map(({ path }, i) => {
    const pts = path.map(at)
    const head = (t * (0.16 + 0.03 * i) + i * 0.37) % 1.3
    const spot = (u: number) => {
      const k = Math.min(pts.length - 1.001, Math.max(0, u) * (pts.length - 1))
      return mixPt(pts[Math.floor(k)], pts[Math.floor(k) + 1], k - Math.floor(k))
    }
    return head > 1 ? '' : line([0.16, 0.11, 0.06, 0].map((back) => spot(head - back)))
  }).join(''))
}
export const drawMotif = (ink: Pen, warp: (p: Pt) => Pt) => {
  if (ink.has('robe.motif')) ink.d('robe.motif', crosses((u, v) => warp(onBodice(u, v)), 6, 6, 40))
}

/** Área com sinal: as peças da manga vão num path só e têm de girar para o mesmo lado, senão uma fura a outra. */
const area = (p: Pt[]) => p.reduce((sum, [x, y], i) => sum + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)
const sameTurn = (p: Pt[]) => (area(p) > 0 ? p : [...p].reverse())
/** Pregas da manga: de que ponto do braço saem (0 no ombro, 1 no punho) e até onde descem na bolsa. */
const PLEATS: [number, number][] = [[0.42, 0.5], [0.58, 0.85], [0.74, 0.95], [0.9, 0.8]]
type Cut = { cover: number; drop: number; motif: boolean; torn: boolean }
/**
 * Manga de um braço: o tubo em volta dos ossos até a fração cover do antebraço e a bolsa que pende dele. lag é o atraso
 * do pano em relação ao pulso. torn: rasgada no cotovelo, sobra só o ombro, com as tiras penduradas.
 */
export function drawSleeve(ink: Pen, side: Side, { shoulder, elbow, wrist }: ArmBones, [lx, ly]: Pt, t: number, { cover, drop, motif, torn }: Cut) {
  const [s, e, w]: Pt[] = [shoulder, elbow, wrist].map(([x, y]): Pt => [x, y])
  const cuff = torn ? mixPt(s, e, 0.8) : mixPt(e, w, cover)
  const out = side === 'near' ? -1 : 1
  const fall = (depth: number, u: number): Pt => [lx * u * depth + out * 0.8 * Math.sin(t * 1.3 + u * 3), drop * depth + ly * u * depth]
  /** Ponto do braço na manga: 0 no ombro, 0,5 no cotovelo, 1 no punho. */
  const arm = (u: number): Pt => (torn ? mixPt(s, cuff, u) : u < 0.5 ? mixPt(s, e, u * 2) : mixPt(e, cuff, u * 2 - 1))
  const hang = (u: number, depth: number): Pt => {
    const [x, y] = arm(u)
    const [dx, dy] = fall(depth, u)
    // A bolsa tem largura própria: com o braço de pé ou de frente, ela não encolhe com ele.
    const spread = (u - 0.68) * 26 * depth * clamp(1 - Math.abs(arm(1)[0] - arm(0.4)[0]) / 30)
    return [x + dx + Math.sign(cuff[0] - s[0] || out) * spread, y + dy]
  }
  const long = Math.hypot(cuff[0] - e[0], cuff[1] - e[1]) || 1
  const [fx, fy] = [(cuff[0] - e[0]) / long, (cuff[1] - e[1]) / long]
  // O punho acaba reto, numa boca, e não numa ponta redonda.
  const mouth = [1, -1].map((v): Pt => [cuff[0] - fy * 7 * v, cuff[1] + fx * 7 * v])
  const at3 = ([x, y]: Pt, r: number): Disc => [[x, y, 0], r]
  const tube = torn ? pill(s, cuff, 8.6, 8) : pill(s, e, 8.6, 8.2) + hull([at3(e, 8.2), at3(mouth[0], 0.6), at3(mouth[1], 0.6)])
  if (torn) {
    // Tiras desiguais que sobraram do rasgo.
    let tips = ''
    const rags = [0.1, 0.35, 0.6, 0.85].map((v, i) => {
      const n = noise(i * 5.3 + out)
      const root: Pt = [cuff[0] + (v - 0.5) * 14, cuff[1] + 3]
      const tip: Pt = [root[0] + lx * 0.5 + 2 * Math.sin(t * 1.7 + i * 2), root[1] + 9 + 15 * n]
      const half = mixPt(root, tip, 0.45 + 0.2 * noise(i * 2.9))
      tips += ring([[half[0] - 1.9, half[1]], [half[0] + 1.9, half[1] - 1.4], tip])
      return ring(sameTurn([[root[0] - 2.6, root[1] - 5], [root[0] + 2.6, root[1] - 5], [root[0] + 1.6, (root[1] + tip[1]) / 2], tip, [root[0] - 2, (root[1] + tip[1]) / 2 - 1]]))
    }).join('')
    ink.d(`${side}.sleeve`, tube + rags)
    ink.d(`${side}.sleeve.inner`, '')
    ink.d(`${side}.sleeve.cuff`, '')
    ink.d(`${side}.sleeve.folds`, line([arm(0.1), mixPt(arm(0.5), hang(0.5, 0.1), 1), hang(0.95, 0.12)]))
    ink.d(`${side}.sleeve.lights`, line([[s[0] + out * 5, s[1] - 4], [mixPt(s, cuff, 0.5)[0] + out * 6, mixPt(s, cuff, 0.5)[1]], [cuff[0] + out * 6, cuff[1]]]))
    ink.d(`${side}.sleeve.stain`, tips)
    ink.d(`${side}.sleeve.shade`, '')
    return
  }
  const bottom = [1, 0.86, 0.7, 0.54, 0.4].map((u, i) => hang(u, [1, 1.03, 1, 0.92, 0.7][i]))
  // Contorno convexo: com o braço erguido os cantos da bolsa se cruzariam, e o cruzamento abriria um furo.
  ink.d(`${side}.sleeve`, tube + hull([arm(0.34), arm(0.5), arm(1), ...bottom].map((p) => at3(p, 0.8))))
  // Boca da manga: o avesso escuro entre o punho e a ponta da bolsa.
  const [top, low]: Pt[] = [[cuff[0] + fy * 7 * Math.sign(-fx || 1), cuff[1] - Math.abs(fx) * 7], hang(1, 1)]
  const lip = mixPt(top, low, 0.45)
  ink.d(`${side}.sleeve.inner`, `M${p2(top)}Q${p2([lip[0] + fx * 6, lip[1] + fy * 6])} ${p2(low)}Q${p2([lip[0] - fx * 3, lip[1] - fy * 3])} ${p2(top)}Z`)
  ink.d(`${side}.sleeve.cuff`, `M${p2(top)}Q${p2([lip[0] + fx * 1.6, lip[1] + fy * 1.6])} ${p2(low)}`)
  ink.d(`${side}.sleeve.folds`, PLEATS.map(([u, d], i) => line([hang(u, 0.08), hang(u + 0.02 * (i % 2 ? 1 : -1), d * 0.5), hang(u + 0.03, d)])).join('') + line([arm(0.06), hang(0.26, 0.04), hang(0.46, 0.14)]))
  ink.d(`${side}.sleeve.lights`, [0.5, 0.66, 0.82].map((u) => line([hang(u, 0.1), hang(u + 0.02, 0.45), hang(u + 0.01, 0.78)])).join(''))
  // Sombra da bolsa: o terço de baixo, onde a água junta.
  ink.d(`${side}.sleeve.shade`, `${line([hang(1, 0.62), hang(0.8, 0.7), hang(0.6, 0.62), hang(0.42, 0.4)])}L${p2(bottom[4])}${smooth([...bottom].reverse())}Z`)
  if (motif) {
    const across = (u: number, v: number): Pt => {
      const [[ax, ay], [bx, by]] = u < 0.5 ? [s, e] : [e, cuff]
      const len = Math.hypot(bx - ax, by - ay) || 1
      const [x, y] = arm(u)
      return [x - ((by - ay) / len) * v, y + ((bx - ax) / len) * v]
    }
    ink.d(`${side}.sleeve.motif`, crosses((u, v) => hang(0.4 + 0.54 * u, 0.34 + 0.6 * v), 2, 3, 70) + crosses((u, v) => across(0.1 + 0.86 * u, 11 * (v - 0.5)), 6, 2, 90))
  }
  // Sangue que sobe do punho e da ponta da bolsa pelo pano.
  const rag = (u: number, i: number) => hang(u, 0.42 + 0.3 * noise(i * 3.7 + out * 2) + 0.3 * (1 - u))
  ink.d(`${side}.sleeve.stain`, `${line([hang(1, 0.06), ...[0.92, 0.84, 0.76, 0.68, 0.6, 0.52].map(rag)])}L${p2(bottom[3])}${smooth([...bottom].slice(0, 4).reverse())}Z`)
}
