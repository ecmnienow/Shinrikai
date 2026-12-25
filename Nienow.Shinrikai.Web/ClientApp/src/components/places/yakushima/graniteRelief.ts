import { type Pt } from '../../battle/art'
import { at, clamp, depthIn, derive, ease, field, grain2, hash, loops, stream, trail, wave, type Field } from './graniteField'

/**
 * Relevo de uma laje. A rocha é um campo de alturas: lombadas largas com vincos no meio, em oitavas, que correm no sentido
 * da descida e se abrem, fecham e somem; degraus de esfoliação que cruzam a descida em ângulo raso; e as calhas desenhadas
 * à mão. O céu aberto, no alto e à direita, ilumina o campo, e o que se pinta são as curvas de nível dessa luz.
 */
// Calha: eixo, meia largura no começo e no fim, quanto afunda e quanto escurece de molhada.
export type Gutter = { p: Pt[]; w: [number, number]; deep?: number; wet?: number }
// Escorrido: onde nasce, quanto desce e a meia largura ao nascer.
export type Seep = [x: number, y: number, len: number, w: number]
// Bossa de rocha: centro, raios, giro em graus e altura.
export type Dome = [x: number, y: number, rx: number, ry: number, turn: number, h: number]
export type Slab = {
  poly: Pt[]
  seed: number
  dir: (x: number, y: number) => number
  // Largura (px) da maior lombada e relevo geral.
  rib: number
  bold: number
  // Passo da grade e quanto a borda ondula.
  g: number
  edge: number
  // Quanto a rocha segue por baixo da mata em volta (px), e o alcance da sombra que essa mata deita, da borda de cima e da esquerda.
  grow?: (x: number, y: number) => number
  brink?: (x: number, y: number) => number
  // Degraus e reentrâncias da borda (px) e força dos fios finos dentro dela (1 = a da laje grande).
  broken?: number
  hair?: number
  // Claridade própria do trecho: positivo clareia.
  tone: (x: number, y: number) => number
  gutters?: Gutter[]
  // Lombadas à mão: a calha ao contrário, que sobe e pega luz.
  ribs?: Gutter[]
  seeps?: Seep[]
  // Rocha em massas em vez de lombadas compridas: as bossas e os blocos soltos em cima delas.
  domes?: Dome[]
  blocks?: Pt[][]
  // Copas que crescem por cima dela: centro e raio.
  crowns?: [number, number, number][]
  // Folhas de esfoliação grandes (aresta e meia largura) e fendas forradas de musgo.
  sheets?: [Pt[], number][]
  moss?: [Pt[], number][]
  // Trecho que a moita do primeiro plano cobre: nele só vão os tons.
  veil?: Pt[]
  // Passo das miudezas, em px (0 = não tem): fendas, folhas, fios e granulado.
  wear: { crack: number; sheet: number; thread: number; grain: number }
  // Mata por cima da laje, que joga sombra nela, e mata em volta (alcance da sombra, px).
  bush?: Pt[][]
  shade: number
  sun?: Pt
  // Tons que se pintam (índices de LEVELS); de longe bastam alguns.
  levels?: number[]
}

export const LEVELS = [0.05, 0.15, 0.25, 0.36, 0.47, 0.58, 0.69, 0.8, 0.9]
const rad = (deg: number) => (deg * Math.PI) / 180

/** Linha de fluxo a partir de p: um ponto a cada step px, com o desvio lento do ruído. */
export const descend = ({ dir, seed }: Slab, [x, y]: Pt, len: number, step = 4, sway = 5) => {
  const p: Pt[] = [[x, y]]
  for (let k = 0; k < len / step; k++) {
    const a = rad(dir(x, y) + sway * 2 * wave(k * step * 0.03, y * 0.05, seed + 71))
    x += step * Math.cos(a)
    y += step * Math.sin(a)
    p.push([x, y])
  }
  return p
}

// Percorre as células da grade a menos de reach de (cx, cy).
const around = (F: Field, cx: number, cy: number, reach: number, visit: (n: number, x: number, y: number) => void) => {
  const x1 = Math.min(F.nx - 1, (cx + reach - F.x0) / F.g)
  const y1 = Math.min(F.ny - 1, (cy + reach - F.y0) / F.g)
  for (let j = Math.max(0, Math.ceil((cy - reach - F.y0) / F.g)); j <= y1; j++) {
    for (let i = Math.max(0, Math.ceil((cx - reach - F.x0) / F.g)); i <= x1; i++) visit(j * F.nx + i, F.x0 + i * F.g, F.y0 + j * F.g)
  }
}
/*
 * Carimba uma calha na grade: o fundo chato, as paredes nas bordas da largura, a ponta que afina e some. deep e wet são a
 * força dela em cada campo; onde duas se cruzam vale a maior.
 */
const carve = (F: Field, cut: Float32Array, wet: Float32Array, { p, w }: Gutter, deep: number, damp: number, seed: number) => {
  const total = p.slice(1).reduce((sum, [x, y], k) => sum + Math.hypot(x - p[k][0], y - p[k][1]), 0)
  let run = 0
  p.slice(1).forEach(([bx, by], k) => {
    const [ax, ay] = p[k]
    const len = Math.hypot(bx - ax, by - ay)
    for (let s = 0, r = 0; s < len; s += Math.max(F.g, r * 0.3)) {
      const t = (run + s) / total
      r = (w[0] + (w[1] - w[0]) * t) * (0.65 + 0.7 * grain2((run + s) / 23, 3, seed)) * ease(-0.04, 0.22, t) * ease(1.02, 0.7, t) + 0.5
      const fade = ease(0, 0.05, t) * ease(1.02, 0.6, t)
      const drift = 1.6 * wave((run + s) / 17, 9, seed)
      const cx = ax + ((bx - ax) * s - drift * (by - ay)) / len
      const cy = ay + ((by - ay) * s + drift * (bx - ax)) / len
      around(F, cx, cy, r * 1.4, (n, x, y) => {
        const v = fade * ease(1.4, 0.5, Math.hypot(x - cx, y - cy) / r)
        if (v * deep > cut[n]) cut[n] = v * deep
        if (v * damp > wet[n]) wet[n] = v * damp
      })
    }
    run += len
  })
}
// Distância à borda medida numa grade grossa e lida por interpolação: o contorno tem dezenas de lados, a grade, milhares de pontos.
const distance = (F: Field, poly: Pt[], g = 4) => field(F.x0, F.y0, F.x0 + F.nx * F.g + g, F.y0 + F.ny * F.g + g, g, (x, y) => depthIn(poly, x, y))

export function relief(slab: Slab) {
  const { poly, seed, dir, rib, bold, g, edge, tone, shade, grow, brink, broken = 0, hair = 1, sun = [0.6, -0.5] } = slab
  const { gutters = [], ribs = [], seeps = [], domes, blocks = [], bush = [], levels: used = LEVELS.map((_, k) => k) } = slab
  const [xs, ys] = [poly.map(([x]) => x), poly.map(([, y]) => y)]
  const pad = 6 + Math.max(0, ...poly.map(([x, y]) => grow?.(x, y) ?? 0))
  const frame = field(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad, g, () => 0)
  const shape = distance(frame, poly)
  const base = derive(frame, (_v, _k, x, y) => at(shape, x, y) + (grow?.(x, y) ?? 0))
  // A descida é suave: mede numa grade grossa e interpola.
  const coarse = field(frame.x0, frame.y0, frame.x0 + frame.nx * g + 5, frame.y0 + frame.ny * g + 5, 5, () => 0)
  const [across, along] = stream(coarse, dir).map((f) => derive(base, (d, _k, x, y) => (d < -14 ? 0 : at(f, x, y))).v)
  // Borda: a do polígono, comida em dedos compridos no sentido da descida (nas massas, em dentadas redondas).
  const mask = derive(base, (d, k, x, y) => {
    if (Math.abs(d) > 14) return d
    const [u, v] = [across[k], along[k]]
    const fingers = domes ? 3.4 * wave(x / 7, y / 6, seed + 1) : 2.2 * wave(u / 9, v / 34, seed + 1) + 1.1 * wave(u / 3.2, v / 11, seed + 2)
    const rim = d + edge * (fingers + 1.6 * wave(x / 24, y / 24, seed + 12))
    if (!broken) return rim
    // Blocos que faltam na borda: patamares de ruído nas direções da descida, recuados ou salientes por inteiro.
    const notch = (w: number) => ease(0.38, 0.62, grain2(u / w, v / (w * 1.6), seed + w)) - 0.5
    return rim + broken * (1.3 * notch(13) + 0.6 * notch(6))
  })

  const layer = () => new Float32Array(base.v.length)
  const [cut, wet, rise, dry] = [layer(), layer(), layer(), layer()]
  gutters.forEach((it, k) => carve(base, cut, wet, it, (it.deep ?? 1) * Math.min(it.w[0], it.w[1] + 2), it.wet ?? 0.5, seed + 200 + k))
  ribs.forEach((it, k) => carve(base, rise, dry, it, (it.deep ?? 0.6) * it.w[0], it.wet ?? 0.1, seed + 250 + k))
  seeps.forEach(([x, y, len, w], k) => carve(base, cut, wet, { p: descend(slab, [x, y], len), w: [w, w * 0.25] }, 0, 0.4, seed + 300 + k))
  for (let k = 0; k < wet.length; k++) {
    cut[k] -= rise[k]
    wet[k] -= dry[k]
  }

  const boulders = blocks.map((b) => distance(frame, b, 1.5))
  // Cada bossa é um bloco de cinco faces, de rumo e caimento desiguais, com os cantos gastos.
  const lumps = domes?.map(([cx, cy, rx, ry, turn, h], n) => {
    const faces = Array.from({ length: 5 }, (_, i): Pt => {
      const a = ((i + 0.7 * hash(seed * 41 + n * 7 + i)) / 5) * 2 * Math.PI
      const k = 0.55 + 0.75 * hash(seed * 43 + n * 11 + i)
      return [k * Math.cos(a), k * Math.sin(a)]
    })
    return { cx, cy, rx, ry, h, faces, c: Math.cos(rad(turn)), s: Math.sin(rad(turn)) }
  }) ?? []
  // Massas: a maior bossa em cada ponto, com o vinco escuro onde duas se encostam, e a rocha áspera por cima.
  const massive = (x: number, y: number, k: number) => {
    let top = 0
    let next = 0
    for (const { cx, cy, c, s, rx, ry, h, faces } of lumps) {
      const u = ((x - cx) * c + (y - cy) * s) / rx
      const v = ((y - cy) * c - (x - cx) * s) / ry
      let drop = 0
      for (const [fx, fy] of faces) drop = Math.max(drop, u * fx + v * fy)
      const lump = h * (1.25 - 0.85 * drop - 0.18 * (u * u + v * v))
      if (lump > top) {
        next = top
        top = lump
      } else next = Math.max(next, lump)
    }
    wet[k] += 0.24 * ease(0.8, 0, top - next)
    const slabs = boulders.reduce((sum, b) => {
      const d = at(b, x, y)
      if (d <= 0 && at(b, x + 1.2, y - 2) > 0) wet[k] += 0.3
      return sum + 1.5 * clamp(d, 0, 2.2)
    }, 0)
    return top + slabs + 2.4 * wave(x / 10, y / 8, seed + 3) + 0.8 * wave(x / 3.6, y / 2.8, seed + 4)
  }
  const ridged = (k: number) => {
    const v = along[k]
    const slow = wave(across[k] / (rib * 2), v / (rib * 3.4), seed + 3)
    const quick = grain2(across[k] / (rib * 0.7), v / (rib * 1.4), seed + 4) - 0.5
    const u = across[k] + rib * (0.55 * slow + 0.25 * quick)
    let h = 0
    for (let o = 0, size = rib; o < 3 && size > 2.2 * g; o++, size *= 0.46) {
      const gate = ease(0.22, 0.6, grain2(u / (size * 2.3), v / (size * 6), seed + 20 + o))
      // Lombada redonda com vinco: o módulo do ruído, aceso só onde a porta deixa.
      if (gate) h += size * [0.34, 0.5, 0.62][o] * gate * Math.sqrt(Math.abs(2 * grain2(u / size, v / (size * (13 + 4 * o)), seed + 10 + o) - 1) + 0.02)
    }
    // Folhas de esfoliação: dente de serra que cruza a descida em ângulo raso, só em manchas.
    const patch = ease(0.5, 0.75, grain2(u / 30, v / 60, seed + 6))
    if (!patch) return h
    const q = (u * 0.97 + v * 0.24) / (rib * 0.8) + 1.6 * wave(u / 40, v / 90, seed + 5)
    const leaf = q - Math.floor(q)
    return h + rib * 0.09 * patch * (leaf < 0.12 ? leaf / 0.12 : (1 - leaf) / 0.88)
  }
  const height = derive(mask, (d, k, x, y) => (d < -4 ? 0 : bold * (domes ? massive(x, y, k) : ridged(k)) - 1.05 * cut[k]))

  const groves = bush.map((b) => distance(frame, b))
  const thick = derive(base, (d, _k, x, y) => groves.reduce((m, f) => Math.min(m, -at(f, x, y)), d))
  const light = derive(height, (h, k, x, y) => {
    if (mask.v[k] < -2 * g) return -1
    const hx = (h - (k % base.nx ? height.v[k - 1] : h) + ((k + 1) % base.nx ? height.v[k + 1] - h : 0)) / (2 * g)
    const hy = (h - (height.v[k - base.nx] ?? h) + ((height.v[k + base.nx] ?? h) - h)) / (2 * g)
    // A mata de cima fecha o céu: sombra que esmaece para dentro da laje. thick é distância: longe da borda nem procura.
    let roof = 0
    for (let s = 1.5; s <= shade && !roof && thick.v[k] < shade; s += 2) {
      if (at(thick, x + s * 0.3, y - s * 0.95) < 0) roof = 1 - s / (shade + 1.5)
    }
    // Debaixo das ilhas de mata a rocha só escurece o bastante para o que aparece entre as copas.
    if (thick.v[k] < 0 && mask.v[k] > 0) roof = 0.55
    const lit = (0.62 - sun[0] * hx - sun[1] * hy) / Math.hypot(hx, hy, 1)
    const [u, v] = [across[k], along[k]]
    const fine = domes ? 0 : 0.14 * hair * (grain2(u / 1.8, v / 9, seed + 9) - 0.5)
    const damp = wet[k] && wet[k] * (0.75 + 0.6 * grain2(u / 2.3, v / 26, seed + 7))
    // Onde a rocha some debaixo da mata a sombra entra por ela, larga e desigual; o lado de baixo fica aberto.
    let under = 0
    const reach = brink ? brink(x, y) * (0.45 + 1.2 * grain2(x / 24, y / 18, seed + 14)) : 0
    if (base.v[k] < reach) {
      const facing = (at(shape, x + 5, y) - at(shape, x - 5, y)) * 0.05 + (at(shape, x, y + 5) - at(shape, x, y - 5)) * 0.09
      under = 0.62 * ease(0, 0.9, facing) * ease(reach, 0, base.v[k])
    }
    // Rente à borda nua a rocha vira para baixo; onde ela segue sob a mata não há borda.
    // Ali ela só escurece, para o que sobra entre duas copas ler como o chão da mata, e não como lasca acesa.
    const buried = clamp((grow?.(x, y) ?? 0) / 4)
    const rimmed = mask.v[k] < 5 ? 0.12 * ease(5, 0, mask.v[k]) * (1 - buried) : 0
    if (buried && base.v[k] < 18) under += 0.5 * buried * ease(9 + 9 * grain2(x / 13, y / 11, seed + 15), 3, base.v[k])
    const broad = tone(x, y) + 0.16 * wave(u / 60, v / 90, seed + 8)
    return 0.56 + 1.05 * (lit - 0.62) + broad + fine - damp - under - 0.42 * roof ** 1.4 - rimmed
  })
  const levels = used.map((n) => [n + 1, loops(mask, light, LEVELS[n]).map((p) => trail(p)).join('')] as const)
  const rim = loops(mask, undefined, 0, 24, 0.12)
  // O fundo escuro para antes da borda: rente a ela, sobraria um filete em volta, como a espessura de uma chapa.
  const floor = grow ? loops(mask, undefined, 1.2, 24) : rim
  const draw = (list: Pt[][]) => list.map((p) => trail(p)).join('')
  return { slab, mask, light, wet: { ...base, v: wet }, rim, outline: draw(rim), floor: draw(floor), levels }
}
export type Relief = ReturnType<typeof relief>
