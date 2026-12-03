import { noise, type Pt } from './art'
import { stageOf, type DragonEvent } from './Dragon'

// O desenho é montado como texto uma vez só (ruído fixo); os ids levam o prefixo dd- para não colidir com outras criaturas.
const f1 = (n: number) => n.toFixed(1)
const D = Math.PI / 180
const dir = (a: number): Pt => [Math.cos(a * D), Math.sin(a * D)]
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const off = (p: Pt, v: Pt, k: number) => `${f1(p[0] + v[0] * k)} ${f1(p[1] + v[1] * k)}`
const q = (a: Pt, b: Pt, c: Pt, t: number): Pt => [0, 1].map((k) => (1 - t) * (1 - t) * a[k] + 2 * (1 - t) * t * b[k] + t * t * c[k]) as Pt
const qd = (a: Pt, b: Pt, c: Pt, t: number): Pt => [0, 1].map((k) => 2 * (1 - t) * (b[k] - a[k]) + 2 * t * (c[k] - b[k])) as Pt
// Pontos e tangentes ao longo de uma cadeia de curvas quadráticas.
const along = (segs: Pt[][], n: number) => Array.from({ length: n }, (_, i) => {
  const u = (i / (n - 1)) * segs.length
  const k = Math.min(segs.length - 1, Math.floor(u))
  const [a, b, c] = segs[k]
  const d = qd(a, b, c, u - k)
  const l = Math.hypot(d[0], d[1])
  return { p: q(a, b, c, u - k), t: [d[0] / l, d[1] / l] as Pt }
})

// Peça escamada: o contorno, a trama de escamas por cima (overlay) e, se seam, as frestas de lava que pulsam onde o mask esquenta.
const scaly = (p: string, d: string, attrs: string, seam = false) =>
  `<path d="${d}" ${attrs}/><path d="${d}" fill="url(#dd-${p})" style="mix-blend-mode:overlay"/>` +
  (seam ? `<path class="dd-glow" d="${d}" fill="url(#dd-${p}g)" mask="url(#dd-heat)" style="mix-blend-mode:screen"/>` : '')
const lava = (d: string, w: number, attrs = '') =>
  `<g class="dd-glow" fill="none" stroke-linecap="round" ${attrs}><path d="${d}" stroke="#E8380C" stroke-width="${w}" opacity=".45"/><path d="${d}" stroke="#FF9A1F" stroke-width="${w / 3.2}"/></g>`

const bone = (p0: Pt, a: number, len: number, w0: number, w1: number, fill: string) => {
  const d = dir(a)
  const n: Pt = [-d[1], d[0]]
  const p1: Pt = [p0[0] + d[0] * len, p0[1] + d[1] * len]
  const mid: Pt = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]
  return {
    p1,
    s: `<path d="M${off(p0, n, w0 / 2)} L${off(p1, n, w1 / 2)} Q${off(p1, d, w1 * 0.5)} ${off(p1, n, -w1 / 2)} L${off(p0, n, -w0 / 2)} Q${off(p0, d, -w0 * 0.5)} ${off(p0, n, w0 / 2)}Z" fill="${fill}" stroke="#08080a" stroke-width="1.2"/>` +
      `<path d="M${off(p0, n, w0 * 0.3)} L${off(p1, n, w1 * 0.3)}" stroke="#a6acb8" stroke-width=".9" opacity=".55" stroke-linecap="round"/>` +
      `<path d="M${off(mid, n, w0 * 0.42)} Q${off([mid[0] + d[0] * 2, mid[1] + d[1] * 2], n, 0)} ${off(mid, n, -w0 * 0.42)}" fill="none" stroke="#08080a" stroke-width=".8" opacity=".75"/>`,
  }
}
const knuckle = ([x, y]: Pt, w: number, fill: string) =>
  `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(w * 0.56)}" ry="${f1(w * 0.5)}" fill="${fill}" stroke="#08080a" stroke-width="1"/>` +
  `<path d="M${f1(x - w * 0.3)} ${f1(y - w * 0.15)} Q${f1(x)} ${f1(y - w * 0.45)} ${f1(x + w * 0.3)} ${f1(y - w * 0.15)}" fill="none" stroke="#b0b5bf" stroke-width=".8" opacity=".7"/>`
const talon = (p: Pt, a: number, hw: number, len: number, curl: number) => {
  const d = dir(a)
  const n: Pt = [-d[1], d[0]]
  const e = dir(a + curl)
  const tip = `${f1(p[0] + d[0] * len * 0.6 + e[0] * len * 0.5)} ${f1(p[1] + d[1] * len * 0.6 + e[1] * len * 0.5)}`
  const c: Pt = [p[0] + d[0] * len * 0.55, p[1] + d[1] * len * 0.55]
  return `<path d="M${off(p, n, hw)} Q${off(c, n, hw * 0.55)} ${tip} Q${off(c, n, -hw * 0.25)} ${off(p, n, -hw)}Z" fill="url(#dd-horn)" stroke="#2C2C2A" stroke-width=".9"/>` +
    `<path d="M${off(p, n, hw * 0.4)} Q${off(c, n, hw * 0.3)} ${tip}" fill="none" stroke="#fff" stroke-width=".7" opacity=".6"/>`
}
// Dedo articulado: falanges que afinam e dobram bend graus a cada junta, terminando em garra.
const finger = (base: Pt, a: number, lens: number[], w: number, bend: number, fill: string, clawK = 2.1, curlK = 2.4) => {
  const ws = [w, w * 0.86, w * 0.74, w * 0.62]
  const bones: string[] = []
  const joints: string[] = []
  let p = base
  let ang = a
  lens.forEach((l, i) => {
    const b = bone(p, ang, l, ws[i], ws[i + 1], fill)
    bones.push(b.s)
    if (i) joints.push(knuckle(p, ws[i] * 1.05, fill))
    p = b.p1
    ang += bend
  })
  return talon(p, ang, ws[lens.length] * 0.55, w * clawK, bend * curlK) + bones.reverse().join('') + joints.join('')
}
const FINGERS: [Pt, number, number[], number, number][] = [[[-18, -30], -118, [13, 10, 8], 7.5, 10], [[-5, -34], -100, [17, 13, 10], 8.5, 8], [[9, -36], -84, [20, 15, 11], 9, 3], [[22, -34], -66, [18, 14, 10], 8.5, -9]]
const hand = (fill: string) =>
  finger([15, -8], -24, [15, 11], 9.5, -18, fill) +
  `<path d="M-13 4 Q-19 -14 -23 -30 Q-4 -41 26 -35 Q23 -16 14 4Z" fill="${fill}" stroke="#08080a" stroke-width="1.6"/>` +
  FINGERS.map(([b]) => `<path d="M${f1(b[0] * 0.35)} 0 Q${f1(b[0] * 0.75)} ${f1(b[1] * 0.5)} ${b[0]} ${b[1] + 3}" fill="none" stroke="#08080a" stroke-width="1"/>`).join('') +
  FINGERS.map(([b, a, l, w, bend]) => finger(b, a, l, w, bend, fill)).join('') +
  FINGERS.map(([b, , , w]) => knuckle(b, w * 1.25, fill)).join('')

// Perna de quem está à esquerda; a de lá é a mesma espelhada.
const leg = (fill: string) =>
  scaly('scL', 'M302 392 Q250 388 226 436 Q210 474 222 508 Q240 528 266 518 Q300 500 318 458 Q330 420 302 392Z', `fill="${fill}" stroke="#08080a" stroke-width="2.5"`, true) +
  `<path d="M236 418 Q262 400 296 400" fill="none" stroke="#9aa0ad" stroke-width="1.5" opacity=".5"/>` +
  `<path d="M290 404 Q262 436 250 500" fill="none" stroke="#08080a" stroke-width="1.6"/><path d="M294 404 Q268 434 256 494" fill="none" stroke="#9aa0ad" stroke-width=".9" opacity=".5"/>` +
  `<path d="M232 444 Q226 476 234 504" fill="none" stroke="#08080a" stroke-width="1.4"/><path d="M306 420 Q300 452 286 480" fill="none" stroke="#08080a" stroke-width="1.2" opacity=".8"/>` +
  `<path d="M272 486 Q292 478 294 498 Q284 514 268 510Z" fill="${fill}" stroke="#08080a" stroke-width="1.4"/><path d="M275 488 Q288 482 291 494" fill="none" stroke="#b0b5bf" stroke-width="1" opacity=".6"/>` +
  lava('M262 420 L276 434 L268 450 L280 464', 4) +
  scaly('sc', 'M228 518 Q204 532 206 556 Q210 568 220 574 Q218 546 236 526Z', `fill="${fill}" stroke="#08080a" stroke-width="1.8"`) +
  `<path d="M222 528 Q210 542 212 560" fill="none" stroke="#9aa0ad" stroke-width=".9" opacity=".5"/>` +
  scaly('sc', 'M232 506 Q260 506 266 524 Q256 552 236 580 L208 574 Q218 544 228 518Z', `fill="${fill}" stroke="#08080a" stroke-width="2.4"`) +
  `<path d="M244 528 L260 530 M238 544 L254 548 M230 560 L246 564" stroke="#08080a" stroke-width="1.3"/><path d="M245 526 L259 528 M239 542 L253 546" stroke="#9aa0ad" stroke-width=".7" opacity=".5"/>` +
  `<ellipse cx="246" cy="514" rx="13" ry="10" fill="${fill}" stroke="#08080a" stroke-width="1.8"/><path d="M237 510 Q246 503 256 508" fill="none" stroke="#b0b5bf" stroke-width="1.2" opacity=".6"/>` +
  `<path d="M236 510 L210 500 L232 522Z" fill="#2b2d33" stroke="#08080a"/><path d="M234 512 L214 502" stroke="#9aa0ad" stroke-width=".8" opacity=".6"/>` +
  scaly('sc', 'M210 572 Q226 570 234 578 L240 600 L214 604 Q210 590 210 572Z', `fill="${fill}" stroke="#08080a" stroke-width="2.2"`) +
  `<path d="M219 582 L223 600 M228 581 L232 599" stroke="#08080a" stroke-width="1"/>` +
  `<ellipse cx="220" cy="578" rx="11" ry="8.5" fill="${fill}" stroke="#08080a" stroke-width="1.6"/><path d="M212 576 L186 582 L212 588Z" fill="#2b2d33" stroke="#08080a"/>` +
  finger([212, 594], 196, [5, 4], 7, -14, fill, 1.3) +
  finger([210, 606], 124, [6, 5, 4], 9, -8, fill, 1.3, 2) + finger([224, 608], 96, [7, 5, 4], 9.5, 5, fill, 1.3, 2) + finger([238, 606], 66, [6, 5, 4], 9, 9, fill, 1.3, 2) +
  `<path d="M204 598 Q224 590 246 598 Q250 606 244 612 L210 612 Q200 606 204 598Z" fill="${fill}" stroke="#08080a" stroke-width="1.8"/>` +
  [[210, 606, 9], [224, 608, 9.5], [238, 606, 9]].map(([x, y, w]) => knuckle([x, y], w * 1.2, fill)).join('')

// Trama de escamas: discos sobrepostos com quilha; a versão hot só tem as frestas acesas.
const tile = (id: string, s: number, rot: number, hot: boolean) => {
  const r = s / 2
  const body = [[r, s], [0, r], [s, r], [r, 0]].map(([x, y]) => hot
    ? `<circle cx="${x}" cy="${y}" r="${r * 1.04}" fill="#000" stroke="#FF6A12" stroke-width="${s * 0.11}"/>`
    : `<circle cx="${x}" cy="${y}" r="${r * 1.04}" fill="url(#dd-scg)" stroke="#161616" stroke-width="${s * 0.055}"/><path d="M${x} ${y + r * 0.22} L${x} ${y + r * 0.86}" stroke="#c8c8c8" stroke-width="${s * 0.06}" stroke-linecap="round"/><path d="M${x + s * 0.05} ${y + r * 0.3} L${x + s * 0.05} ${y + r * 0.84}" stroke="#5a5a5a" stroke-width="${s * 0.04}"/>`).join('')
  return `<pattern id="dd-${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})">${body}</pattern>`
}
const TILES: [string, number, number][] = [['sc', 12, 0], ['scL', 15, 0], ['scA', 14, 29], ['scF', 13, 17], ['scB', 12, -27], ['scG', 11, -16], ['scN', 10, 0], ['scS', 6, 90], ['scT', 10, -55]]

// Mecha longa ondulada que termina num cacho simples.
const wavy = (a: Pt, b: Pt, c: Pt, w: number, fill: string, phase: number) => {
  const N = 44
  const pts = along([[a, b, c]], N).map(({ p: [x, y], t: [tx, ty] }, i) => {
    const o = Math.sin((i / (N - 1)) * Math.PI * 5 + phase) * 7 * (0.2 + (0.8 * i) / (N - 1))
    return [x + ty * o, y - tx * o] as Pt
  })
  let [x, y] = pts[N - 1]
  let ang = Math.atan2(y - pts[N - 2][1], x - pts[N - 2][0])
  const side = Math.cos(Math.PI * 5 + phase) > 0 ? 1 : -1
  for (let k = 1; k <= 13; k++) {
    ang += side * 0.34
    x += Math.cos(ang) * w * 0.24 * (1 - k / 17)
    y += Math.sin(ang) * w * 0.24 * (1 - k / 17)
    pts.push([x, y])
  }
  const M = pts.length
  const edge = (f: number) => pts.map(([px, py], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)]
    const [bx, by] = pts[Math.min(M - 1, i + 1)]
    const l = Math.hypot(bx - ax, by - ay) || 1
    const hw = ((w * (1 - (0.88 * i) / (M - 1))) / 2) * f
    return `${f1(px + ((by - ay) / l) * hw)} ${f1(py - ((bx - ax) / l) * hw)}`
  })
  return `<path d="M${edge(1).join(' L')} L${edge(-1).reverse().join(' L')}Z" fill="url(#dd-${fill})" stroke="#2c2e35" stroke-width=".8" stroke-linejoin="round"/>` +
    [[0.55, '#ffffff', 0.55, 1.1], [0.15, '#ffffff', 0.3, 0.8], [-0.3, '#4f535e', 0.55, 0.9], [-0.65, '#3a3d47', 0.45, 0.8]]
      .map(([f, col, op, sw]) => `<path d="M${edge(f as number).join(' L')}" fill="none" stroke="${col}" stroke-width="${sw}" opacity="${op}" stroke-linecap="round"/>`).join('')
}
const HAIR_BACK: [Pt, Pt, Pt, number, string, number][] = [
  [[336, 142], [316, 230], [300, 390], 18, 'silverD', 1], [[360, 110], [346, 200], [338, 340], 18, 'silverD', 2.2],
  [[386, 128], [428, 210], [420, 380], 18, 'silverD', 0.4], [[380, 114], [440, 160], [444, 334], 18, 'silver', 2.8],
  [[370, 102], [450, 120], [470, 280], 16, 'silver', 1.6], [[340, 128], [292, 190], [278, 372], 20, 'silver', 3.4],
  [[344, 114], [296, 150], [258, 336], 20, 'silver', 0.9], [[352, 106], [288, 118], [242, 278], 18, 'silver', 2],
]

const cuff = (x: number, y: number, rot: number, s: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><rect x="-20" y="-10" width="40" height="20" rx="3" fill="url(#dd-iron)" stroke="#08080a" stroke-width="1.6"/>` +
  `<path d="M-18 -7 L18 -7" stroke="#d3d7de" stroke-width="1.1" opacity=".7"/><path d="M-20 1 L20 1" stroke="#08080a" stroke-width="1.2"/>` +
  [-14, -5, 4, 13].map((rx) => `<circle cx="${rx}" cy="-3" r="1.6" fill="#c8ccd3" stroke="#08080a" stroke-width=".5"/><circle cx="${rx}" cy="6" r="1.4" fill="#7a808c"/>`).join('') +
  `<path d="M-20 4 L-14 10 M16 -10 L20 -4" stroke="#FF6A12" stroke-width="1" opacity=".6"/></g>`
// Corrente pendurada no pulso, com o último elo partido.
const chain = (x: number, y: number, cnt: number) => {
  const end = y + 5 + cnt * 9
  return `<g class="dd-chain" style="transform-origin:${x}px ${y}px">` +
    Array.from({ length: cnt }, (_, k) => {
      const cy = y + 5 + k * 9
      return k % 2 === 0
        ? `<ellipse cx="${x}" cy="${cy}" rx="4" ry="6.5" fill="none" stroke="#08080a" stroke-width="4.2"/><ellipse cx="${x}" cy="${cy}" rx="4" ry="6.5" fill="none" stroke="url(#dd-iron)" stroke-width="2.6"/>`
        : `<rect x="${x - 1.6}" y="${cy - 6.5}" width="3.2" height="13" rx="1.6" fill="url(#dd-iron)" stroke="#08080a" stroke-width=".9"/>`
    }).join('') +
    `<path d="M${x + 3} ${end - 5} A4 6.5 0 1 0 ${x + 2} ${end + 5}" fill="none" stroke="#08080a" stroke-width="4.2"/><path d="M${x + 3} ${end - 5} A4 6.5 0 1 0 ${x + 2} ${end + 5}" fill="none" stroke="url(#dd-iron)" stroke-width="2.6"/>` +
    `<path d="M${x + 2} ${end - 6} L${x + 5} ${end - 3}" stroke="#FF9A1F" stroke-width="1.2" opacity=".8"/></g>`
}

const spikes = (segs: Pt[][], cnt: number, len: (u: number) => number, sweep: number) =>
  along(segs, cnt).map(({ p: [x, y], t: [tx, ty] }, i) => {
    const L = len(i / (cnt - 1))
    const w = L * 0.3
    const [bx, by] = [x - ty * 3, y + tx * 3]
    const [ex, ey] = [bx + ty * L - tx * L * sweep, by - tx * L - ty * L * sweep]
    return `<path d="M${bx - tx * w} ${by - ty * w} L${ex} ${ey} L${bx + tx * w} ${by + ty * w}Z" fill="#2b2d33" stroke="#08080a" stroke-width="1.2"/><path d="M${bx + tx * w * 0.6} ${by + ty * w * 0.6} L${ex} ${ey}" stroke="#9aa0ad" stroke-width=".8" opacity=".6"/>`
  }).join('')

const PECS = ([
  ['M284 212 Q324 204 344 222 Q348 252 330 266 Q302 270 284 254 Q276 232 284 212Z', [[340, 230], [338, 246], [332, 258]], [286, 222]],
  ['M352 222 Q386 208 408 216 Q408 248 388 262 Q362 268 352 252Z', [[356, 232], [358, 246], [364, 256]], [404, 222]],
] as [string, Pt[], Pt][]).map(([d, from, to]) =>
  `<path d="${d}" fill="url(#dd-plate)" stroke="#08080a" stroke-width="2"/>` +
  from.map(([x, y], i) => `<path d="M${x} ${y} Q${(x + to[0]) / 2} ${(y + to[1]) / 2 + 6} ${to[0]} ${to[1] + i * 8}" fill="none" stroke="#1a1714" stroke-width=".9" opacity=".6"/>`).join('')).join('') +
  lava('M347 220 L350 236 L345 250 L349 266', 4)

// Peitoral seguido de quatro fileiras de gomos, separados pela linha alba.
const ABS = [[300, 394, 272], [298, 390, 300], [298, 384, 328], [300, 380, 356]].map(([l, r, y], i) =>
  [[l + 4, 342], [346, r - 6]].map(([a, b]) => {
    const c = (a + b) / 2
    return `<path d="M${a} ${y} Q${c} ${y - 4} ${b} ${y} L${b - 2} ${y + 24} Q${c} ${y + 27} ${a + 2} ${y + 24}Z" fill="url(#dd-plate)" stroke="#08080a" stroke-width="1.6"/>` +
      `<path d="M${a + 4} ${y + 2} Q${c} ${y - 2} ${b - 4} ${y + 2}" fill="none" stroke="#b8b0a5" stroke-width="1" opacity=".6"/>`
  }).join('') + (i % 2 === 0 ? `<path class="dd-glow" d="M${l + 6} ${y + 26} Q344 ${y + 29} ${r - 8} ${y + 26}" fill="none" stroke="#FF6A12" stroke-width="2" opacity=".85"/>` : '')).join('') +
  `<path class="dd-glow" d="M344 272 L344 382" stroke="#FF9A1F" stroke-width="1.3" opacity=".8"/>`

const SHOULDER = [[258, 204, 6], [272, 198, 6.5], [287, 202, 5.5], [262, 217, 5.5], [276, 213, 6], [291, 215, 5], [268, 230, 5], [282, 228, 4.5]].map(([x, y, r]) =>
  `<path d="M${x - r} ${y} L${x - r * 0.5} ${y - r * 0.8} L${x + r * 0.5} ${y - r * 0.8} L${x + r} ${y} L${x + r * 0.5} ${y + r * 0.8} L${x - r * 0.5} ${y + r * 0.8}Z" fill="#3c3f47" stroke="#08080a" stroke-width="1.2"/>` +
  `<path d="M${x - r * 0.8} ${y - r * 0.15} L${x - r * 0.45} ${y - r * 0.7} L${x + r * 0.45} ${y - r * 0.7}" fill="none" stroke="#a0a6b2" stroke-width=".9" opacity=".7"/>`).join('')

const THROAT = (() => {
  const F = along([[[408, 206], [402, 190], [388, 182]]], 6).map((o) => o.p.map(f1).join(' '))
  const I = along([[[388, 208], [384, 190], [372, 172]]], 6).map((o) => o.p.map(f1).join(' '))
  return Array.from({ length: 5 }, (_, i) =>
    `<path d="M${F[i]} L${F[i + 1]} L${I[i + 1]} L${I[i]}Z" fill="url(#dd-plate)" stroke="#08080a" stroke-width="1.4"/><path d="M${F[i + 1]} L${I[i + 1]}" stroke="#a8a197" stroke-width="1" opacity=".6"/>` +
    (i % 2 ? '' : `<path class="dd-glow" d="M${F[i]} L${I[i]}" stroke="#FF6A12" stroke-width="1.8" opacity=".8"/>`)).join('')
})()

// Face de baixo da mandíbula, que aparece com a cabeça erguida: mesma pele escamada, mais escura, com as dobras do
// ventre atravessando de lado a lado.
const JAW_TOP: Pt[][] = [[[4, 30], [30, 26], [60, 20]], [[60, 20], [80, 18], [100, 16]], [[100, 16], [116, 14], [119, 6]]]
const JAW_BOTTOM: Pt[][] = [[[-2, 44], [28, 38], [60, 32]], [[60, 32], [100, 28], [112, 20]], [[112, 20], [121, 12], [119, 6]]]
const UNDER = (() => {
  const T = along(JAW_TOP, 16)
  const B = along(JAW_BOTTOM, 16)
  const xy = (p: Pt) => `${f1(p[0])} ${f1(p[1])}`
  return scaly('scS', 'M4 30 Q30 26 60 20 L100 16 Q116 14 119 6 Q121 12 112 20 Q100 28 60 32 Q28 38 -2 44 Q-4 36 4 30Z', 'fill="url(#dd-far)" stroke="#08080a" stroke-width="2"') +
    T.slice(1, -1).map((o, i) => `<path d="M${xy(o.p)} Q${xy(lerp(o.p, B[i + 1].p, 0.5).map((v, k) => v + o.t[k] * 2) as Pt)} ${xy(B[i + 1].p)}" fill="none" stroke="#08080a" stroke-width=".9" opacity=".6"/>`).join('') +
    `<path d="M4 30 Q30 26 60 20 L100 16 Q116 14 119 6" fill="none" stroke="#8d93a0" stroke-width="1.3" opacity=".6"/>`
})()

// Boca cerrada: a lava vaza entre os dentes encaixados e escorre pela mandíbula.
const SEAM = 'M7 16 Q30 9 60 5.5 L104 3.5 L119 4'
const MOUTH =
  `<path class="dd-glow" d="${SEAM}" fill="none" stroke="#E8380C" stroke-width="5" opacity=".55"/><path d="${SEAM}" fill="none" stroke="#FF9A1F" stroke-width="2"/><path d="${SEAM}" fill="none" stroke="#FFE08A" stroke-width=".8"/>` +
  [[18, 13], [40, 8], [58, 6], [76, 5], [94, 4], [110, 3.6]].map(([x, y]) => `<ellipse class="dd-glow" cx="${x}" cy="${y}" rx="3.2" ry="2.2" fill="#FFE08A" opacity=".9"/>`).join('') +
  `<g fill="#F1EFE8" stroke="#5f5e5a" stroke-width=".5">` +
  [[24, 12, 9], [46, 7, 8], [66, 5, 10], [86, 4, 8], [102, 3.6, 7]].map(([x, y, l]) => `<path d="M${x - 3} ${y - 1} L${x} ${y + l} L${x + 3} ${y - 1}Z"/>`).join('') +
  [[34, 10, 7], [56, 6, 7], [76, 5, 6], [94, 4, 6], [112, 4, 5]].map(([x, y, l]) => `<path d="M${x - 2.6} ${y + 1.5} L${x} ${y - l} L${x + 2.6} ${y + 1.5}Z"/>`).join('') + `</g>` +
  // Escorridos no sentido da gravidade: com a cabeça girada -48°, "para baixo" aponta para a nuca e para fora da boca.
  [[34, 10, 22, 0], [56, 6, 15, -0.9], [78, 5, 26, -1.6], [100, 4, 13, -0.4]].map(([x, y, L, del]) => {
    const d = `M${x} ${y} Q${f1(x - L * 0.37 + 1.5)} ${f1(y + L * 0.33 + 1.5)} ${f1(x - L * 0.74)} ${f1(y + L * 0.67)}`
    return `<path d="${d}" fill="none" stroke="#E8380C" stroke-width="4.4" opacity=".55" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#FF9A1F" stroke-width="2.4" stroke-linecap="round"/><path class="dd-ooze" style="animation-delay:${del}s" d="${d}" fill="none" stroke="#FFE08A" stroke-width="1.6" stroke-linecap="round"/>` +
      `<ellipse class="dd-glow" cx="${f1(x - L * 0.74)}" cy="${f1(y + L * 0.67 + 1)}" rx="2" ry="2.6" fill="#FF9A1F"/>`
  }).join('')

const WING =
  `<path d="M286 216 L222 150 L190 72 L130 10 Q116 56 60 60 Q86 112 24 152 Q80 204 40 262 Q150 240 268 302 Z" fill="url(#dd-mem)" stroke="#08080a" stroke-width="2.5" stroke-linejoin="round"/>` +
  `<path d="M190 72 Q150 40 130 10 M190 72 Q120 70 60 60 M190 72 Q100 120 24 152 M190 72 Q110 180 40 262" fill="none" stroke="#2c2e35" stroke-width="1.4"/>` +
  `<path d="M150 40 Q110 90 86 118 M160 110 Q120 170 96 210" fill="none" stroke="#2c2e35" stroke-width="1"/>` +
  `<path d="M190 72 Q158 38 130 10 M190 72 Q124 62 60 60 M190 72 Q96 104 24 152 M190 72 Q104 164 40 262" fill="none" stroke="#454852" stroke-width="4" stroke-linecap="round"/>` +
  `<path d="M190 72 Q158 38 130 10 M190 72 Q124 62 60 60 M190 72 Q96 104 24 152 M190 72 Q104 164 40 262" fill="none" stroke="#17181c" stroke-width="4" stroke-dasharray="1 5"/>` +
  `<path d="M286 216 Q244 196 222 150 Q204 112 190 72" fill="none" stroke="#4a4d57" stroke-width="11" stroke-linecap="round"/>` +
  `<path d="M286 216 Q244 196 222 150 Q204 112 190 72" fill="none" stroke="#18191d" stroke-width="11" stroke-dasharray="1.4 5.5"/>` +
  `<path d="M286 210 Q246 190 224 146 Q206 108 192 70" fill="none" stroke="#8d93a0" stroke-width="1.5" opacity=".55" stroke-linecap="round" stroke-dasharray="4 3"/>` +
  `<g fill="url(#dd-horn)" stroke="#2C2C2A" stroke-width="1"><path d="M130 10 L124 -2 L138 8Z"/><path d="M60 60 L44 56 L58 68Z"/><path d="M24 152 L8 150 L22 160Z"/><path d="M40 262 L28 274 L44 266Z"/><path d="M190 72 Q176 52 186 40 Q186 56 198 66Z"/></g>` +
  `<g fill="#2b2d33" stroke="#08080a"><path d="M250 186 L240 168 L258 180Z"/><path d="M232 160 L218 146 L238 150Z"/><path d="M210 118 L196 108 L214 108Z"/></g>`

const DEFS = `<defs>
<radialGradient id="dd-beam" cx="55%" cy="0%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".22" stop-color="#E6F1FB" stop-opacity=".5"/><stop offset="1" stop-color="#E6F1FB" stop-opacity="0"/></radialGradient>
<radialGradient id="dd-lava" cx="50%" cy="100%" r="80%"><stop offset="0" stop-color="#FF7A2A" stop-opacity=".95"/><stop offset=".3" stop-color="#E8380C" stop-opacity=".75"/><stop offset=".65" stop-color="#791F1F" stop-opacity=".4"/><stop offset="1" stop-color="#791F1F" stop-opacity="0"/></radialGradient>
<linearGradient id="dd-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#666a76"/><stop offset=".35" stop-color="#34363d"/><stop offset="1" stop-color="#16161a"/></linearGradient>
<linearGradient id="dd-skinD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#454852"/><stop offset=".5" stop-color="#24252b"/><stop offset="1" stop-color="#101013"/></linearGradient>
<radialGradient id="dd-smoke"><stop offset="0" stop-color="#5c403a" stop-opacity=".9"/><stop offset=".6" stop-color="#3a2a28" stop-opacity=".6"/><stop offset="1" stop-color="#2a2020" stop-opacity="0"/></radialGradient>
<radialGradient id="dd-smokeHot"><stop offset="0" stop-color="#FFC060" stop-opacity=".6"/><stop offset=".3" stop-color="#FF7A1E" stop-opacity=".55"/><stop offset=".6" stop-color="#A8300C" stop-opacity=".45"/><stop offset="1" stop-color="#3a120a" stop-opacity="0"/></radialGradient>
<radialGradient id="dd-smokeBack"><stop offset="0" stop-color="#5e6169" stop-opacity=".8"/><stop offset=".6" stop-color="#45474e" stop-opacity=".5"/><stop offset="1" stop-color="#34363c" stop-opacity="0"/></radialGradient>
<linearGradient id="dd-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2210" stop-opacity="0"/><stop offset=".4" stop-color="#6a2a12" stop-opacity=".75"/><stop offset=".8" stop-color="#3a140a" stop-opacity=".95"/><stop offset="1" stop-color="#C2410C" stop-opacity="1"/></linearGradient>
<linearGradient id="dd-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#30323a"/><stop offset="1" stop-color="#0d0d10"/></linearGradient>
<linearGradient id="dd-mem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d46"/><stop offset=".6" stop-color="#1c1d22"/><stop offset="1" stop-color="#0f0f12"/></linearGradient>
<linearGradient id="dd-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a746d"/><stop offset="1" stop-color="#2b2724"/></linearGradient>
<linearGradient id="dd-horn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9d6cc"/><stop offset="1" stop-color="#5f5e5a"/></linearGradient>
<linearGradient id="dd-iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3a8b2"/><stop offset=".45" stop-color="#4a4d56"/><stop offset="1" stop-color="#1a1b1f"/></linearGradient>
<linearGradient id="dd-silver" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="400"><stop offset="0" stop-color="#f4f5f8"/><stop offset=".35" stop-color="#cfd3db"/><stop offset=".75" stop-color="#959ba8"/><stop offset="1" stop-color="#626774"/></linearGradient>
<linearGradient id="dd-silverD" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="400"><stop offset="0" stop-color="#bfc3cb"/><stop offset=".5" stop-color="#868c99"/><stop offset="1" stop-color="#474a54"/></linearGradient>
<radialGradient id="dd-scg" cx=".5" cy=".18" r=".85"><stop offset="0" stop-color="#b0b0b0"/><stop offset=".42" stop-color="#9a9a9a"/><stop offset=".68" stop-color="#767676"/><stop offset=".88" stop-color="#454545"/><stop offset="1" stop-color="#1e1e1e"/></radialGradient>
<radialGradient id="dd-hot"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#888"/><stop offset="1" stop-color="#000"/></radialGradient>
<mask id="dd-heat" maskUnits="userSpaceOnUse" x="-200" y="-200" width="1100" height="1100"><ellipse cx="346" cy="240" rx="18" ry="32" fill="url(#dd-hot)"/><ellipse cx="340" cy="320" rx="44" ry="56" fill="url(#dd-hot)"/><ellipse cx="270" cy="442" rx="28" ry="32" fill="url(#dd-hot)"/><ellipse cx="356" cy="176" rx="22" ry="26" fill="url(#dd-hot)"/></mask>
<g id="dd-wing">${WING}</g>
${TILES.map(([id, s, rot]) => tile(id, s, rot, false) + tile(`${id}g`, s, rot, true)).join('')}
</defs>`

// Cabeça assentada no meio do pescoço, erguida e voltada um pouco para a frente: aparecem as duas mandíbulas e a papada.
const HEAD = `<g class="dd-head" transform="translate(352 150) rotate(-56) scale(1.12 1.04)">
<path d="M18 -30 Q-12 -70 -46 -74 Q-18 -62 12 -20Z" fill="#5f5e5a" stroke="#2C2C2A" stroke-width="1.5"/>
${UNDER}
${scaly('scS', 'M6 16 Q40 8 60 6 L102 4 Q114 3 119 6 Q116 14 100 16 L60 20 Q30 26 4 30 Q-2 24 6 16Z', 'fill="url(#dd-skinD)" stroke="#08080a" stroke-width="2.2" stroke-linejoin="round"')}
<path d="M10 26 Q40 20 62 17 L100 13" fill="none" stroke="#7b808c" stroke-width="1" opacity=".6"/>
${scaly('scS', 'M0 -18 Q10 -34 36 -32 L72 -26 Q102 -21 120 -12 L126 -5 Q122 2 104 3 L60 5 Q30 9 6 17 Q-10 6 0 -18Z', 'fill="url(#dd-skin)" stroke="#08080a" stroke-width="2.5" stroke-linejoin="round"')}
${MOUTH}
<path d="M14 -28 Q40 -36 72 -28 Q100 -22 118 -12" fill="none" stroke="#9aa0ad" stroke-width="1.8" opacity=".7" stroke-linecap="round"/>
<path d="M24 -32 L64 -36 L70 -26 L34 -22Z" fill="url(#dd-skinD)" stroke="#08080a" stroke-width="1.5"/>
<path d="M30 -34 L22 -48 L38 -36Z M46 -36 L42 -52 L54 -36Z M60 -36 L60 -50 L68 -34Z" fill="#2b2d33" stroke="#08080a"/>
<path d="M40 -22 L64 -24 L60 -18 L44 -16Z" fill="#0a0a0c"/>
<g class="dd-glow dd-eye"><ellipse cx="52" cy="-20" rx="14" ry="6" fill="#FF6A12" opacity=".35"/><path d="M44 -19 L62 -22 L58 -18 L46 -16Z" fill="#FF9A1F"/><path d="M52 -22 L52 -17" stroke="#3a0e0e" stroke-width="1.2"/></g>
<path d="M110 -10 L118 -8 L114 -4Z" fill="#0a0a0c"/>
<path d="M104 -18 L112 -32 L114 -16Z" fill="#2b2d33" stroke="#08080a"/>
${wavy([40, -30], [6, -50], [-44, -34], 14, 'silver', 0)}${wavy([26, -26], [-4, -42], [-36, -22], 12, 'silver', 1.5)}
<path d="M10 -24 Q-24 -56 -56 -54 Q-34 -46 4 -8Z" fill="url(#dd-horn)" stroke="#2C2C2A" stroke-width="1.5"/>
<path d="M-8 -38 L-4 -30 M-22 -46 L-18 -38 M-36 -50 L-34 -42" stroke="#5f5e5a" stroke-width="1.2"/>
</g>`

const DROPS = [[403, 146, 1.4, 0, 74], [418, 116, 1.7, -0.6, 104], [391, 176, 1.1, -1.1, 44]].map(([x, y, t, del, h]) =>
  `<ellipse class="dd-drop" cx="${x}" cy="${y}" rx="2.8" ry="4" fill="#FF9A1F" style="--t:${t}s;--h:${h}px;animation-delay:${del}s"/>`).join('')
const EMBERS = Array.from({ length: 44 }, (_, i) =>
  `<circle class="dd-ember" cx="${f1(30 + noise(i) * 620)}" cy="${f1(560 + noise(i + 100) * 70)}" r="${f1(1 + noise(i + 200) * 2.2)}" fill="${noise(i + 300) < 0.5 ? '#FF6A12' : '#FF7A2A'}" ` +
  `style="--dx:${f1(noise(i + 400) * 60 - 30)}px;animation-duration:${f1(3 + noise(i + 500) * 4)}s;animation-delay:${f1(-noise(i + 600) * 7)}s"/>`).join('')

const BODY = `${DEFS}
<g class="dd-wing far"><use href="#dd-wing" transform="translate(623 6) scale(-0.78 0.88)" opacity=".9"/></g>
<g class="dd-wing near"><use href="#dd-wing" transform="translate(24 -6) scale(.95)"/></g>
${spikes([[[340, 414], [430, 452], [500, 520]], [[500, 520], [550, 580], [620, 590]]], 10, (u) => 15 - u * 8, -0.4)}
<g class="dd-hair">${HAIR_BACK.map(([a, b, c, w, f, ph]) => wavy(a, b, c, w, f, ph)).join('')}</g>
${scaly('scT', 'M330 410 Q430 450 500 520 Q550 580 620 590 Q650 590 648 566 L640 578 Q620 588 586 576 Q530 556 478 500 Q420 448 336 432Z', 'fill="url(#dd-skinD)" stroke="#08080a" stroke-width="2.5"')}
<path d="M640 576 L664 550 L656 572 L674 584Z" fill="#2b2d33" stroke="#08080a" stroke-width="2"/>
<g transform="translate(680 0) scale(-1 1)">${leg('url(#dd-far)')}</g>
${scaly('scB', 'M398 210 Q438 218 458 262 Q470 292 464 310 Q448 322 430 306 Q422 274 400 250Z', 'fill="url(#dd-far)" stroke="#08080a" stroke-width="2.5"')}
<path d="M418 236 Q446 246 452 278 Q448 298 434 300 Q422 282 414 258Z" fill="url(#dd-far)" stroke="#08080a" stroke-width="1.6"/>
<path d="M422 244 Q440 252 446 274" fill="none" stroke="#6b707b" stroke-width="1.2" opacity=".6"/>
${scaly('scG', 'M440 316 Q438 350 452 380 Q462 398 466 414 L488 410 Q490 384 480 356 Q472 330 462 310Z', 'fill="url(#dd-far)" stroke="#08080a" stroke-width="2.5"')}
<path d="M450 330 Q458 366 474 404 M486 372 L498 370 M488 392 L500 392" fill="none" stroke="#08080a" stroke-width="1.2"/>
<g transform="translate(478 420) rotate(165) scale(-.86 .86)">${hand('url(#dd-far)')}</g>
${chain(490, 412, 4)}${cuff(477, 410, -16, 0.7)}
<ellipse cx="450" cy="312" rx="8" ry="6.5" fill="url(#dd-far)" stroke="#08080a" stroke-width="1.4"/>
<path d="M458 306 L484 312 L458 322Z" fill="#1e1f24" stroke="#08080a"/>
${scaly('sc', 'M268 200 Q340 180 414 196 Q424 236 404 270 Q388 320 378 360 Q372 400 380 420 Q340 440 300 424 Q296 396 292 360 Q282 316 270 268 Q252 236 268 200Z', 'fill="url(#dd-skin)" stroke="#08080a" stroke-width="3"', true)}
<path d="M414 196 Q424 236 404 270 Q388 320 378 360 Q372 400 380 420 Q366 380 372 350 Q384 300 398 262 Q414 232 406 200Z" fill="#000" opacity=".35"/>
<path d="M276 286 L292 298 M280 306 L294 316 M284 326 L296 334" stroke="#08080a" stroke-width="1.6"/>
${PECS}${ABS}
<path d="M300 390 Q314 408 334 426 M382 390 Q370 408 352 426" fill="none" stroke="#08080a" stroke-width="1.8"/>
${scaly('scL', 'M268 206 Q296 180 326 164 L334 206Z', 'fill="url(#dd-skin)" stroke="#08080a" stroke-width="2.5"')}
<path d="M396 170 Q412 186 420 204 L398 206Z" fill="url(#dd-far)" stroke="#08080a" stroke-width="2"/>
${scaly('scN', 'M314 208 Q312 172 332 142 L352 128 Q376 152 390 184 Q406 192 410 208Z', 'fill="url(#dd-skin)" stroke="#08080a" stroke-width="3"', true)}
${lava('M344 162 L354 176 L348 190 L356 202', 4)}
${THROAT}
${leg('url(#dd-skin)')}
${scaly('scA', 'M260 218 Q216 236 200 288 Q192 322 208 344 Q228 356 246 340 Q266 316 274 290 Q288 254 294 230Z', 'fill="url(#dd-skin)" stroke="#08080a" stroke-width="2.5"')}
<path d="M232 258 Q266 248 272 284 Q270 318 244 330 Q224 322 222 298 Q222 270 232 258Z" fill="url(#dd-skin)" stroke="#08080a" stroke-width="1.8"/>
<path d="M236 262 Q262 256 266 282" fill="none" stroke="#b0b5bf" stroke-width="1.6" opacity=".6"/>
<path d="M212 268 Q204 300 212 330" fill="none" stroke="#08080a" stroke-width="1.6"/>
<path d="M214 266 Q207 296 214 326" fill="none" stroke="#8d93a0" stroke-width=".9" opacity=".5"/>
<path d="M222 300 Q218 318 226 334" fill="none" stroke="#08080a" stroke-width="1.1" opacity=".8"/>
${lava('M240 324 Q250 300 254 284 Q258 270 268 262', 3.4)}
${scaly('scF', 'M200 336 Q174 362 172 398 Q172 420 176 440 L200 442 Q206 412 220 384 Q232 360 230 340Z', 'fill="url(#dd-skinD)" stroke="#08080a" stroke-width="2.5"')}
<path d="M206 352 Q190 384 188 426" fill="none" stroke="#08080a" stroke-width="1.5"/>
<path d="M212 350 Q198 382 194 422" fill="none" stroke="#8d93a0" stroke-width="1" opacity=".5"/>
<path d="M224 352 Q214 376 206 404" fill="none" stroke="#08080a" stroke-width="1.1" opacity=".7"/>
<path d="M174 380 L160 376 M172 400 L158 400 M174 420 L160 422" stroke="#08080a" stroke-width="1.1"/>
${lava('M218 360 Q206 390 196 432', 3.4)}
<g transform="translate(188 448) rotate(195) scale(1.1)">${hand('url(#dd-skinD)')}</g>
${chain(172, 440, 5)}${cuff(188, 438, 17, 0.85)}${chain(204, 444, 2)}
<ellipse cx="212" cy="344" rx="11" ry="8.5" fill="url(#dd-skin)" stroke="#08080a" stroke-width="1.8"/>
<path d="M204 340 Q210 335 218 337" fill="none" stroke="#b0b5bf" stroke-width="1.2" opacity=".6"/>
<path d="M204 338 L176 342 L204 354Z" fill="#2b2d33" stroke="#08080a"/>
${scaly('scL', 'M246 242 Q228 198 272 186 Q306 188 312 214 Q298 244 266 254Z', 'fill="url(#dd-skin)" stroke="#08080a" stroke-width="2.5"')}
${SHOULDER}
<path d="M254 212 Q266 194 292 194" fill="none" stroke="#9aa0ad" stroke-width="1.5" opacity=".6"/>
<g fill="#2b2d33" stroke="#08080a"><path d="M258 200 L232 178 L270 194Z"/><path d="M276 192 L266 160 L292 190Z"/><path d="M294 194 L298 166 L306 198Z"/></g>
<g class="dd-hair front">${wavy([338, 150], [288, 188], [284, 336], 16, 'silver', 1.2)}${wavy([392, 148], [422, 192], [414, 302], 12, 'silverD', 2.6)}</g>
${HEAD}
<g class="dd-lava-drops">${DROPS}<g class="dd-glow"><ellipse cx="404" cy="218" rx="10" ry="3" fill="#FF6A12" opacity=".6"/><ellipse cx="404" cy="218" rx="4" ry="1.4" fill="#FFE08A"/></g></g>`

const puffs = (count: number, seed: number, x: [number, number], y: [number, number], r: [number, number], fill: (i: number) => string, slow = 1) =>
  Array.from({ length: count }, (_, i) =>
    `<circle class="dd-smoke" cx="${f1(x[0] + noise(seed + i) * (x[1] - x[0]))}" cy="${f1(y[0] + noise(seed + 100 + i) * (y[1] - y[0]))}" r="${f1(r[0] + noise(seed + 200 + i) * (r[1] - r[0]))}" fill="url(#dd-${fill(i)})" ` +
    `style="--dx:${f1(noise(seed + 300 + i) * 40 - 20)}px;animation-duration:${f1((7 + noise(seed + 400 + i) * 7) * slow)}s;animation-delay:${f1(-noise(seed + 500 + i) * 14)}s"/>`).join('')
// Fumaça cinza atrás do dragão, por todo o fundo, mais densa embaixo.
const BACK_SMOKE = puffs(26, 2000, [0, 680], [60, 380], [70, 130], () => 'smokeBack', 1.6) + puffs(24, 3000, [0, 680], [360, 560], [60, 120], () => 'smokeBack', 1.4)
// Fumaça da frente incandescente: brasa no miolo das baforadas, iluminada pela lava, sobre um véu que esquenta até o chão.
const SMOKE = `<rect y="490" width="680" height="150" fill="url(#dd-haze)"/>` + puffs(36, 700, [40, 640], [525, 640], [50, 95], (i) => (i % 3 ? 'smokeHot' : 'smoke'))
const SCENE = `<rect width="680" height="640" rx="12" fill="#22242a"/>
<ellipse cx="374" cy="0" rx="320" ry="320" fill="url(#dd-beam)"/>
<g fill="#3a3d45" opacity=".5"><ellipse cx="60" cy="320" rx="150" ry="70"/><ellipse cx="630" cy="300" rx="140" ry="80"/><ellipse cx="610" cy="500" rx="170" ry="60"/><ellipse cx="80" cy="520" rx="160" ry="55"/></g>
<g opacity=".75">${BACK_SMOKE}</g>
<rect class="dd-pool" y="400" width="680" height="240" fill="url(#dd-lava)"/>
<ellipse cx="340" cy="630" rx="200" ry="13" fill="#0b0b0d" opacity=".55"/>`
// Fumaça densa que cobre as pernas: um véu contínuo embaixo e baforadas por cima, as mais baixas avermelhadas pela lava.
const FOREGROUND = `<g class="dd-front-smoke">${SMOKE}</g><g fill="#4a4d56" opacity=".3"><ellipse cx="190" cy="636" rx="150" ry="16"/><ellipse cx="500" cy="638" rx="160" ry="14"/></g><g class="dd-embers">${EMBERS}</g>`

/**
 * Dragão demoníaco humanoide: de pé e de peito aberto, cabelos prateados, correntes partidas nos pulsos e lava
 * vazando pelas frestas das escamas e entre os dentes. Por faixa de dano a lava esfria e as asas param e caem (ver
 * index.css); derrotado, ele tomba apagado.
 */
export function DemonicDragon({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  return (
    <svg className={`demon s${s}`} viewBox="0 0 680 640" role="img" aria-label={`Dragão demoníaco com ${hp} de ${max} pontos de vida`}>
      <g dangerouslySetInnerHTML={{ __html: SCENE }} />
      <g key={`${s}-${event?.id}`} className={event?.kind}>
        <g className="dd-body" dangerouslySetInnerHTML={{ __html: BODY }} />
      </g>
      <g dangerouslySetInnerHTML={{ __html: FOREGROUND }} />
    </svg>
  )
}
