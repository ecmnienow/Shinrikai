import { add, noise, num, polar, pt, samples, type Pt } from '../../battle/art'
import { ABDOMEN, pick, setae, smooth } from './look'

/**
 * Superfície do abdome, no sistema dele. u vai da cintura (-1) às fieiras (1) e v dá a volta do dorso (-1) ao ventre (1),
 * já com o encurtamento da curvatura: tudo o que é pintado em (u, v) acompanha o volume. limp é o abdome murcho da
 * derrota, sem a hemolinfa que o mantinha teso, deitado no chão.
 */
const half = (u: number) => ABDOMEN.ry * (u < 0 ? Math.sqrt(1 - Math.min(1, -u) ** 2.6) : (1 - Math.min(1, u) ** 1.75) ** 0.72)
export const DENTS: [u: number, width: number, depth: number][] = [[-0.52, 0.16, 7], [-0.1, 0.2, 11], [0.34, 0.15, 6.5]]
const dent = (u: number) => DENTS.reduce((sum, [at, width, depth]) => sum + depth * Math.exp(-(((u - at) / width) ** 2)), 0)
export const skin = (u: number, v: number, limp = false): Pt => {
  const turn = (v * Math.PI) / 2
  const bulge = (5 + 7 * u) * Math.cos(turn) * (1 - Math.abs(u) ** 4)
  const y = Math.sin(turn) * half(u)
  if (!limp) return [ABDOMEN.rx * u + bulge, 2.6 * u + y]
  const top = Math.max(0, -Math.sin(turn))
  return [ABDOMEN.rx * u + bulge, 3 + (y > 0 ? y * 0.7 : y * 0.8 + dent(u) * top)]
}
export const PLACE = [
  { x: ABDOMEN.x, y: ABDOMEN.y, tilt: ABDOMEN.tilt },
  { x: ABDOMEN.x - 2, y: ABDOMEN.y + 10, tilt: -1 },
]
export const toStage = ([x, y]: Pt, limp = false): Pt => {
  const { x: cx, y: cy, tilt } = PLACE[limp ? 1 : 0]
  const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)]
  return [cx + x * cos - y * sin, cy + x * sin + y * cos]
}
// Passos mais curtos nas pontas, onde a silhueta fecha.
export const outline = (limp: boolean) => {
  const us = samples(16).map((t) => -Math.cos(Math.PI * t))
  return smooth([...us.map((u) => skin(u, -1, limp)), ...us.slice(1, -1).reverse().map((u) => skin(u, 1, limp))], true)
}
/** Quanto falta, na vertical do chão, do ponto p até a borda de baixo do abdome. */
export const toEdge = (p: Pt, limp: boolean) => {
  const down = polar(1, 90 - PLACE[limp ? 1 : 0].tilt)
  const inside = ([x, y]: Pt) => {
    const u = Math.min(1, Math.max(-1, x / ABDOMEN.rx))
    return y < skin(u, 1, limp)[1]
  }
  let len = 0
  while (len < 120 && inside(add(p, [down[0] * len, down[1] * len]))) len += 1
  return len
}

/** Faixa do dorso: atravessa de um lado ao outro com a borda ondulada e se parte em dedos no flanco. */
const band = (u: number, width: number, end: number, seed: number, limp: boolean) => {
  const edge = (side: number) => samples(9).map((t) => {
    const v = -1.02 + t * (end + 1.02)
    const wave = (noise(seed + side * 7 + t * 40) - 0.5) * 0.034 + Math.sin(t * 5 + seed) * 0.008
    return skin(u + side * width * (1 - t ** 3 * 0.55) + wave, v, limp)
  })
  return smooth([...edge(-1), ...edge(1).reverse()], true)
}
export const BANDS: [u: number, width: number, end: number][] = [[-0.72, 0.055, 0.2], [-0.42, 0.07, 0.3], [-0.09, 0.075, 0.26], [0.24, 0.066, 0.32], [0.53, 0.05, 0.22], [0.75, 0.034, 0.1]]
const inBand = (u: number) => BANDS.some(([at, width]) => Math.abs(u - at) < width * 1.15)

/** Risco ou gota do flanco: alongado no sentido do corpo, de grossura desigual e com a ponta fina para um dos lados. */
const streak = (u: number, v: number, len: number, thick: number, seed: number, limp: boolean) => {
  const drift = pick(seed + 1, -0.024, 0.034)
  const head = noise(seed + 2) < 0.5
  // De um lado a cabeça redonda da gota, do outro o rabo que se estica até a próxima.
  const belly = [0.1, 0.32, 0.58, 0.82].map((t, i) => [t, thick * pick(seed + 3 + i, 0.72, 1.08) * (head ? [0.75, 1, 0.62, 0.3] : [0.3, 0.62, 1, 0.75])[i]])
  const on = (t: number, off: number) => skin(u + len * t, v + drift * t + Math.sin(t * 4 + seed) * thick * 0.22 + off, limp)
  return smooth([on(0, 0), ...belly.map(([t, h]) => on(t, -h)), on(1, 0), ...[...belly].reverse().map(([t, h]) => on(t, h))], true)
}
/** Fileiras do reticulado, do dorso ao ventre: comprimento e grossura das manchas e quanto falta em cada uma. */
const ROWS: [v: number, len: number, thick: number, gaps: number][] = [
  [0.255, 0.19, 0.046, 0.02], [0.34, 0.17, 0.04, 0.05], [0.415, 0.15, 0.034, 0.08], [0.48, 0.135, 0.03, 0.12], [0.54, 0.118, 0.026, 0.17],
  [0.595, 0.1, 0.022, 0.24], [0.65, 0.086, 0.019, 0.32], [0.705, 0.07, 0.016, 0.42], [0.76, 0.058, 0.0135, 0.5], [0.82, 0.046, 0.011, 0.6],
]
const reticle = (limp: boolean) => ROWS.flatMap(([v, len, thick, gaps], row) => {
  const list: { row: number; teal: boolean; d: string }[] = []
  let u = -0.95 + noise(row + 3300) * 0.05
  for (let i = 0; u < 0.93; i++) {
    const seed = 3400 + row * 131 + i * 17
    const size = len * pick(seed, 0.45, 1.35)
    const at = v + pick(seed + 7, -0.022, 0.022)
    if (noise(seed + 8) > gaps) list.push({ row, teal: row < 3 && inBand(u + size / 2) && noise(seed + 9) < 0.7, d: streak(u, at, size, thick, seed, limp) })
    // Ramo que desce até a fileira de baixo e fecha a malha.
    if (row < 5 && noise(seed + 10) < 0.34) list.push({ row, teal: false, d: smooth([skin(u + size * 0.34, at + 0.01, limp), skin(u + size * 0.56, at + 0.012, limp), skin(u + size * 0.72, at + 0.05, limp), skin(u + size * 0.96, at + 0.078, limp), skin(u + size * 0.6, at + 0.066, limp)], true) })
    // As manchas se encostam: a próxima começa antes de esta acabar.
    u += size * pick(seed + 11, 0.86, 1.06)
  }
  return list
})

/** Tira que acompanha a silhueta, do dorso (side -1) ou do ventre (1), e afina nas pontas. */
export const crescent = (side: number, u0: number, u1: number, off: number, depth: number, limp: boolean) => {
  const ts = samples(18)
  const at = (t: number, v: number) => skin(u0 + (u1 - u0) * t, side * v, limp)
  return smooth([...ts.map((t) => at(t, off)), ...[...ts].reverse().map((t) => at(t, off - depth * Math.sin(Math.PI * t) ** 0.7))], true)
}

/** Todo o desenho parado do abdome, teso ou murcho. */
export const abdomenArt = (limp: boolean) => {
  const net = reticle(limp)
  // Pelo aveludado, deitado para trás: claro onde o luar bate e escuro no resto.
  const fur = Array.from({ length: 620 }, (_, i) => {
    const [u, v] = [pick(7000 + i, -0.94, 0.9), pick(7700 + i, -0.97, 0.9)]
    const p = skin(u, v, limp)
    const [dx, dy] = polar(pick(8400 + i, 2, 3.8), 8 + v * 26 + (noise(9100 + i) - 0.5) * 24)
    return { lit: u * 0.5 - v * 0.8 + noise(9800 + i) * 0.7 > 0.55, d: `M${pt(p)}q${num(dx * 0.5 - dy * 0.12)} ${num(dy * 0.5 - 0.5)} ${num(dx)} ${num(dy)}` }
  })
  const flankTop = samples(24).map((t) => skin(-0.98 + t * 1.94, 0.235 + (noise(6000 + t * 24) - 0.5) * 0.06, limp))
  const flankLow = samples(24).map((t) => skin(0.96 - t * 1.94, 1.02, limp))
  return {
    outline: outline(limp),
    bands: BANDS.map(([u, width, end], k) => band(u, width, end, 40 + k * 17, limp)).join(''),
    veins: BANDS.map(([u, width, end], k) => band(u - 0.004, width * 0.42, end - 0.16, 60 + k * 17, limp)).join(''),
    flank: smooth([...flankTop, ...flankLow], true),
    // Em três tons: vivo junto ao dorso e quase apagado no ventre.
    yellow: [0, 1, 2].map((tone) => net.filter(({ row, teal }) => !teal && Math.min(2, Math.floor(row / 3)) === tone).map(({ d }) => d).join('')),
    teal: net.filter(({ teal }) => teal).map(({ d }) => d).join(''),
    furLit: fur.filter(({ lit }) => lit).map(({ d }) => d).join(''),
    furDark: fur.filter(({ lit }) => !lit).map(({ d }) => d).join(''),
    fringe: setae(120, 9900, (t) => skin(-0.95 + t * 1.87, -0.99, limp), (t) => -58 + t * 74, 1.6, 3.4),
    beard: setae(90, 9930, (t) => skin(-0.9 + t * 1.8, 0.985, limp), (t) => 96 - t * 60, 1.4, 3),
    rim: crescent(-1, -0.62, 0.97, 0.995, 0.13, limp),
    sheen: crescent(-1, -0.3, 0.86, 0.8, 0.3, limp),
    bounce: crescent(1, -0.8, 0.9, 0.99, 0.12, limp),
  }
}

// Pregas do abdome murcho: descem dos três afundados do dorso e se abrem pelo flanco, largas em cima e sumindo embaixo.
export const FOLDS = DENTS.flatMap(([u], k) => [-0.12, 0.015, 0.13].map((du, i) => {
  const seed = 5200 + k * 20 + i
  const reach = pick(seed + 3, 0.6, 1.5)
  const at = (t: number, off: number) => skin(u + du * (0.25 + t * 1.3) + Math.sin(t * 4 + seed) * 0.016 + off * (1 - t) ** 0.8, -0.97 + t * reach, true)
  const strip = (a: number, b: number) => smooth([...samples(6).map((t) => at(t, a)), ...samples(6).reverse().map((t) => at(t, b))], true)
  return { crease: strip(-0.009, 0.012), lit: strip(0.012, 0.034) }
}))
