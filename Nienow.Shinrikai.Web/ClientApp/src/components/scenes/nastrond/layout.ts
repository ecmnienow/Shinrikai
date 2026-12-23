import { add, at as along, frame, noise, num, polar, pt, samples, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'

/**
 * Medidas, cores e traços compartilhados pelas partes de Náströnd (Nastrond). A luz é uma só: o clarão doente do veneno
 * no horizonte, à esquerda (GLOW). Quem está longe se lava nela e fica mais claro; quem está perto é escuro, com a
 * beirada acesa do lado esquerdo e de cima. O vermelho é só da carne e do sangue, e some na versão censurada.
 */
// Linha d'água: o rio vai daqui até o fim do quadro; na isca, o corpo some abaixo dela.
export const WATERLINE = 300
export const GLOW: Pt = [214, 258]
export const VENOM = '#6FD86A'
export const VENOM_LIT = '#D3FFC2'

export const FAR = { peak: '#3D5F4D', peakDark: '#294538', near: '#2A473A', nearDark: '#1A3027' }
export const BARK = { deep: '#0A100D', dark: '#16201B', lit: '#58755F', rim: '#A5C79C' }
export const BONE = { deep: '#24261C', dark: '#4C4E3C', body: '#8D8F74', lit: '#C9CBA4', rim: '#F0F2CE' }
export const MUD = { deep: '#050807', body: '#141C18', lit: '#3C5243', rim: '#7FA383' }
export const FLESH = { deep: '#1C0607', body: '#74211B', lit: '#B84A38', rim: '#E89A7C' }
export const BLOOD = { dark: '#3A0608', body: '#6E1012', lit: '#B3261E' }

/** Curva suave que passa por todos os pontos (Catmull-Rom). */
export const curve = (pts: Pt[]) => `M${pt(pts[0])}${pts.slice(1).map((c, i) => {
  const [a, b, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 2] ?? c]
  return `C${num(b[0] + (c[0] - a[0]) / 6)} ${num(b[1] + (c[1] - a[1]) / 6)} ${num(c[0] - (d[0] - b[0]) / 6)} ${num(c[1] - (d[1] - b[1]) / 6)} ${pt(c)}`
}).join('')}`

export type Spine = [x: number, y: number, w: number][]
/**
 * Tubo orgânico ao longo de um eixo com a meia largura em cada ponto (raiz, costela, serpente, tripa). band(a, b) é a faixa
 * entre duas alturas da seção, de -1 (sombra) a 1 (luz): corpo, meia-luz, beirada; grain, veios ao comprido. rough
 * entorta as bordas; loop é para o que atravessa a camada inteira e tem de emendar com a outra cópia.
 */
export const tube = (spine: Spine, seed = 0, rough = 0, loop = false) => {
  const last = spine.length - 1
  const normals = spine.map((p, i): Pt => {
    if (loop && i % last === 0) return [0, 1]
    const [a, b] = [spine[i - 1] ?? p, spine[i + 1] ?? p]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
  })
  // O lado 1 é o que olha para o alto à esquerda, de onde vem a luz.
  const flip = normals.reduce((sum, [x, y]) => sum - x * 0.6 - y * 0.8, 0) < 0 ? -1 : 1
  const rail = (k: number, wobble = rough) => spine.map(([x, y, w], i): Pt => {
    const off = flip * w * (k + (noise(seed + (loop ? i % last : i) * 7 + Math.round(k * 50)) - 0.5) * wobble)
    return [x + normals[i][0] * off, y + normals[i][1] * off]
  })
  const band = (a: number, b: number) => `${curve(rail(a))}L${curve(rail(b).reverse()).slice(1)}Z`
  return { rail, band, body: band(-1, 1), grain: (ks: number[]) => ks.map((k) => curve(rail(k, rough * 1.4 + 0.12))).join('') }
}
/** Faixas prontas de vários tubos do mesmo material, cada uma num traço só; edge é o contorno sem as pontas. */
export const bundle = (spines: Spine[], seed: number, rough: number, grain: number[] = [], loop = false) => {
  const tubes = spines.map((s, k) => tube(s, seed + k * 31, rough, loop))
  const all = (a: number, b: number) => tubes.map((t) => t.band(a, b)).join('')
  return { body: all(-1, 1), edge: tubes.map((t) => curve(t.rail(-1)) + curve(t.rail(1))).join(''), shade: all(-1, -0.25), half: all(0.1, 0.92), lit: all(0.55, 0.95), grain: tubes.map((t) => t.grain(grain)).join('') }
}

/** Radicelas ou fiapos que pendem de cada ponto: comprimento e torção pelo ruído. */
export const danglers = (from: Pt[], len: number, seed: number, sway = 6) => from.map((p, k) => {
  const [l, dx] = [len * pick(seed + k, 0.4, 1.1), (noise(seed + k + 50) - 0.5) * sway]
  return `M${pt(p)}q${num(dx)} ${num(l * 0.4)} ${num(dx * 0.4)} ${num(l * 0.7)}t${num(-dx * 0.7)} ${num(l * 0.3)}`
}).join('')

/** Escorrido de p até len abaixo: nasce arredondado, afina no caminho e junta uma gota na ponta. */
export const ooze = ([x, y]: Pt, len: number, w: number) => {
  const [thin, drop] = [w * 0.34, w * 0.72]
  return `M${num(x - w * 0.9)} ${num(y + 0.5)}C${num(x - w * 0.8)} ${num(y + len * 0.1)} ${num(x - thin)} ${num(y + len * 0.12)} ${num(x - thin)} ${num(y + len * 0.4)}C${num(x - thin)} ${num(y + len * 0.7)} ${num(x - drop)} ${num(y + len * 0.84)} ${num(x - drop)} ${num(y + len)}a${num(drop)} ${num(drop)} 0 0 0 ${num(drop * 2)} 0C${num(x + drop)} ${num(y + len * 0.84)} ${num(x + thin)} ${num(y + len * 0.7)} ${num(x + thin)} ${num(y + len * 0.4)}C${num(x + thin)} ${num(y + len * 0.12)} ${num(x + w * 0.8)} ${num(y + len * 0.1)} ${num(x + w * 0.9)} ${num(y + 0.5)}Q${num(x)} ${num(y - w)} ${num(x - w * 0.9)} ${num(y + 0.5)}Z`
}
export const oozes = (points: Pt[], len: number, w: number, seed: number) =>
  points.map((p, k) => ooze(p, len * pick(seed + k, 0.35, 1.1), w * pick(seed + k + 40, 0.6, 1.1))).join('')

/** Pontos espalhados ao longo de um segmento, com desvio. */
export const scatter = (a: Pt, b: Pt, n: number, seed: number, jitter = 4) =>
  samples(n - 1).map((u, k): Pt => [a[0] + (b[0] - a[0]) * u + (noise(seed + k) - 0.5) * jitter, a[1] + (b[1] - a[1]) * u + (noise(seed + k + 70) - 0.5) * jitter])

/** Crânio de frente em volta de c, com raio r: osso, luz e os buracos (órbitas, nariz, dentes). */
export const skull = (c: Pt, r: number, turn = 0) => {
  const at = (x: number, y: number) => pt(add(c, polar(Math.hypot(x, y) * r, (Math.atan2(y, x) * 180) / Math.PI + turn)))
  return {
    bone: `M${at(-1, 0)}C${at(-1.1, -1.35)} ${at(1.1, -1.35)} ${at(1, 0)}C${at(1, 0.45)} ${at(0.7, 0.55)} ${at(0.62, 0.75)}L${at(0.55, 1.3)}L${at(-0.55, 1.3)}L${at(-0.62, 0.75)}C${at(-0.7, 0.55)} ${at(-1, 0.45)} ${at(-1, 0)}Z`,
    lit: `M${at(-0.86, -0.1)}C${at(-0.9, -1)} ${at(-0.1, -1.15)} ${at(0.3, -0.95)}C${at(-0.2, -0.85)} ${at(-0.6, -0.5)} ${at(-0.86, -0.1)}Z`,
    dark: `M${at(-0.72, 0)}C${at(-0.7, -0.45)} ${at(-0.14, -0.4)} ${at(-0.16, 0.05)}C${at(-0.2, 0.4)} ${at(-0.66, 0.42)} ${at(-0.72, 0)}ZM${at(0.72, 0)}C${at(0.7, -0.45)} ${at(0.14, -0.4)} ${at(0.16, 0.05)}C${at(0.2, 0.4)} ${at(0.66, 0.42)} ${at(0.72, 0)}ZM${at(0, 0.3)}L${at(0.14, 0.6)}L${at(-0.14, 0.6)}Z` +
      [-0.36, -0.12, 0.12, 0.36].map((x) => `M${at(x - 0.03, 0.9)}L${at(x + 0.03, 0.9)}L${at(x + 0.03, 1.3)}L${at(x - 0.03, 1.3)}Z`).join(''),
  }
}
export const skulls = (list: [Pt, number, number][]) => {
  const all = list.map(([c, r, turn]) => skull(c, r, turn))
  return { bone: all.map((s) => s.bone).join(''), lit: all.map((s) => s.lit).join(''), dark: all.map((s) => s.dark).join('') }
}

/** Osso longo com as duas cabeças, do meio c, comprimento len e meia largura w. */
export const longBone = (c: Pt, len: number, deg: number, w: number) => {
  const [a, b] = [add(c, polar(-len / 2, deg)), add(c, polar(len / 2, deg))]
  const side = (p: Pt, k: number) => pt(add(p, polar(k * w, deg + 90)))
  const knob = (p: Pt) => [-1, 1].map((k) => {
    const [x, y] = add(p, polar(k * w * 0.9, deg + 90))
    return `M${num(x - w)} ${num(y)}a${num(w)} ${num(w)} 0 1 0 ${num(w * 2)} 0a${num(w)} ${num(w)} 0 1 0 ${num(-w * 2)} 0Z`
  }).join('')
  return `M${side(a, -0.7)}L${side(b, -0.7)}L${side(b, 0.7)}L${side(a, 0.7)}Z${knob(a)}${knob(b)}`
}

/** Lâmina fincada em p, inclinada: a folha, o fio aceso, a guarda e o cabo. */
export const sword = (p: Pt, len: number, deg: number, w = 1.3) => {
  const [up, side] = [(k: number) => polar(len * k, deg - 90), (k: number) => polar(k * w, deg)]
  const at = (u: number, k: number) => pt(add(add(p, up(u)), side(k)))
  return {
    blade: `M${at(0, -1)}L${at(0.72, -0.9)}L${at(0.72, 0.9)}L${at(0, 1)}Z`,
    edge: `M${at(0, -1)}L${at(0.72, -0.9)}L${at(0.72, -0.3)}L${at(0, -0.3)}Z`,
    hilt: `M${at(0.72, -3.4)}L${at(0.76, -3.4)}L${at(0.76, 3.4)}L${at(0.72, 3.4)}ZM${at(0.76, -0.7)}L${at(0.94, -0.7)}L${at(0.94, 0.7)}L${at(0.76, 0.7)}ZM${at(0.94, -1.5)}L${at(1, -1)}L${at(1, 1)}L${at(0.94, 1.5)}Z`,
  }
}

/**
 * Espinha ao longo da cúbica c: n vértebras de raio r que afinam até k na ponta, cada uma com o corpo, a luz e o espinho, do
 * lado side (com reach de comprimento). Serpente, dragão morto ou o próprio salão.
 */
export const backbone = (c: Pt[], n: number, r: number, reach: number, side = -1, k = 0.5) => {
  const bones = samples(n - 1).map((t) => {
    const [x, y] = along(c, t)
    const { tx, ty, nx, ny } = frame(c, t)
    const s = r * (1 - (1 - k) * t)
    const p = (u: number, v: number) => `${num(x + tx * u * s + nx * v * s * side)} ${num(y + ty * u * s + ny * v * s * side)}`
    return {
      body: `M${p(-0.8, -0.8)}Q${p(0, -0.45)} ${p(0.8, -0.8)}Q${p(0.5, 0)} ${p(0.8, 0.8)}Q${p(0, 0.45)} ${p(-0.8, 0.8)}Q${p(-0.5, 0)} ${p(-0.8, -0.8)}Z`,
      spike: `M${p(-0.45, 0.6)}Q${p(-0.2, reach * 0.5)} ${p(0.55, reach)}Q${p(0.4, reach * 0.4)} ${p(0.5, 0.6)}Z`,
      lit: `M${p(-0.6, 0.55)}Q${p(0, 0.25)} ${p(0.6, 0.55)}`,
    }
  })
  return { body: bones.map((b) => b.body).join(''), spike: bones.map((b) => b.spike).join(''), lit: bones.map((b) => b.lit).join('') }
}
