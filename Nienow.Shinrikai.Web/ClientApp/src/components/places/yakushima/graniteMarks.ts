import { type Pt } from '../../battle/art'
import { at, clamp, depthIn, ease, grain2, hash, sample, trail, wave } from './graniteField'
import { descend, type Relief } from './graniteRelief'
import type { Crown } from './grove'

/**
 * O que se vê de perto na laje, por cima dos tons: fendas nos vincos, com o lábio de baixo aceso; bordas das folhas de
 * esfoliação; fios que o escorrer da água deixou; o granulado onde a luz rasa pega; capim e musgo que se seguram nas
 * fendas. Cada conjunto da mesma cor sai num caminho só.
 */
// Em décimos de px, como trail.
const ten = (n: number) => Math.round(n * 10)
const between = (lo: number, hi: number, t: number) => lo + (hi - lo) * t

// Pontos sorteados numa malha de passo step, só os de dentro da laje.
const scatter = ({ mask, slab }: Relief, step: number, seed: number, inset = 1.5) => {
  const out: { p: Pt; r: (n: number) => number }[] = []
  if (!step) return out
  for (let y = mask.y0, n = 0; y < mask.y0 + mask.ny * mask.g; y += step) {
    for (let x = mask.x0; x < mask.x0 + mask.nx * mask.g; x += step, n++) {
      const id = (slab.seed + seed) * 100003 + n * 17
      const [px, py] = [x + step * hash(id + 1), y + step * hash(id + 2)]
      if (at(mask, px, py) <= inset || (slab.veil && depthIn(slab.veil, px, py) > 0)) continue
      out.push({ p: [px, py], r: (k) => hash(id + k) })
    }
  }
  return out
}
const side = (p: Pt[], k: number): Pt => {
  const [[ax, ay], [bx, by]] = [p[Math.max(0, k - 1)], p[Math.min(p.length - 1, k + 1)]]
  const len = Math.hypot(bx - ax, by - ay) || 1
  return [(by - ay) / len, (ax - bx) / len]
}
// Risco cheio ao longo de p, com a meia largura half(t): afina nas pontas e varia no meio.
const sliver = (p: Pt[], half: (t: number, k: number) => number) => {
  const edge = (sign: number) => p.map(([x, y], k): Pt => {
    const [nx, ny] = side(p, k)
    const w = sign * half(k / (p.length - 1), k)
    return [x + nx * w, y + ny * w]
  })
  return trail([...edge(1), ...edge(-1).reverse().slice(1, -1)])
}
const shift = (p: Pt[], d: number) => p.map(([x, y], k): Pt => {
  const [nx, ny] = side(p, k)
  return [x + nx * d, y + ny * d]
})
const inside = ({ mask }: Relief, p: Pt[], inset = 0.5) => {
  const out = p.findIndex((q) => sample(mask, q) < inset)
  return out < 0 ? p : p.slice(0, out)
}

/** Fendas no fundo dos vincos: o traço escuro e o lábio aceso logo abaixo dele. */
export const cracks = (r: Relief, long = 190) => {
  const [dark, lip]: string[][] = [[], []]
  scatter(r, r.slab.wear.crack, 1).forEach(({ p: [x, y], r: pick }, n) => {
    const a = (r.slab.dir(x, y) * Math.PI) / 180
    // Desce para o vinco mais perto: o ponto mais escuro na travessa.
    const across = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((d): Pt => [x + d * Math.sin(a), y - d * Math.cos(a)])
    const start = across.reduce((low, q) => (sample(r.light, q) < sample(r.light, low) ? q : low))
    const p = inside(r, descend(r.slab, start, long * between(0.2, 1, pick(3) ** 1.5), 4, 6))
    const w = between(0.16, 0.85, pick(4) ** 2.6)
    // A fenda abre e fecha: traços desiguais na mesma linha, com vãos.
    for (let k = 0, from = 0; k <= p.length; k++) {
      if (k < p.length && grain2(k / 3.6, n, r.slab.seed + 40) > 0.5) continue
      const dash = p.slice(from, k)
      from = k + 1
      if (dash.length < 3) continue
      dark.push(sliver(dash, (t, i) => w * Math.sin(Math.PI * clamp(t * 0.94 + 0.03)) ** 0.7 * (0.5 + hash(n * 31 + k + i)) + 0.05))
      if (dash.length > 4 && sample(r.light, dash[1]) > 0.46) lip.push(trail(shift(dash.slice(1, -1), -w - 0.45), false))
    }
  })
  return { dark: dark.join(''), lip: lip.join('') }
}

/** Borda de uma folha de esfoliação por p: a aresta acesa em cima, o traço escuro e a sombra que cai para baixo. */
const sheetEdge = (r: Relief, p: Pt[], w: number, seed: number) => {
  const swell = (t: number) => Math.sin(Math.PI * clamp(t * 0.94 + 0.03)) ** 0.7
  const lip = (t: number, k: number) => Math.min(0.55, w * 0.7) * swell(t) * hash(seed + 90 + k) ** 1.5
  return {
    cast: sliver(shift(p, -w * 1.7), (t, k) => w * 2.2 * swell(t) * (0.7 + 0.6 * hash(seed + k))),
    dark: sliver(p, (t, k) => w * swell(t) * (0.5 + 0.9 * hash(seed + 50 + k)) + 0.08),
    arris: sample(r.light, p[2]) > 0.42 ? sliver(shift(p, w * 0.9 + 0.3), lip) : '',
  }
}
// Quatro pontos por trecho da polilinha.
const smooth = (p: Pt[]) => {
  const steps = p.slice(1).flatMap(([x, y], k) => [0, 0.25, 0.5, 0.75].map((t): Pt => [p[k][0] + (x - p[k][0]) * t, p[k][1] + (y - p[k][1]) * t]))
  return [...steps, p[p.length - 1]]
}
const byHand = (r: Relief) => (r.slab.sheets ?? []).map(([p, w], k) => sheetEdge(r, smooth(p), w, k * 71))
const bySeed = (r: Relief, long: number) => scatter(r, r.slab.wear.sheet, 2, 3).flatMap(({ p: [x, y], r: pick }, n) => {
  const [skew, bend, len] = [between(-26, -10, pick(3)), between(4, 26, pick(4)), long * between(0.35, 1, pick(5))]
  const line: Pt[] = [[x, y]]
  for (let k = 0; k < len / 4; k++) {
    const t = (k * 4) / len
    const a = ((r.slab.dir(x, y) + skew + bend * t + 16 * wave(k / 2.5, n, 9)) * Math.PI) / 180
    x += 4 * Math.cos(a)
    y += 4 * Math.sin(a)
    line.push([x, y])
  }
  const p = inside(r, line, 1.5)
  return p.length < 5 || pick(6) < 0.3 ? [] : [sheetEdge(r, p, between(0.45, 1.05, pick(7)), n * 97)]
})
export const sheets = (r: Relief) => [...byHand(r), ...bySeed(r, 60)]

/** Fios claros e escuros no sentido da descida, soltos dos vincos. */
export const threads = (r: Relief) => {
  const [light, dark]: string[][] = [[], []]
  scatter(r, r.slab.wear.thread, 3).forEach(({ p, r: pick }) => {
    // Nas calhas molhadas a rocha é lisa: fio nenhum.
    if (sample(r.light, p) < 0.34) return
    const line = inside(r, descend(r.slab, p, between(14, 70, pick(3) ** 1.6), 7, 4))
    if (line.length > 2) (sample(r.light, p) + 0.4 * (pick(4) - 0.5) > 0.62 ? light : dark).push(trail(line, false))
  })
  return { light: light.join(''), dark: dark.join('') }
}

/** Granulado: lascas em grumos no alto das lombadas, onde a luz passa rasa (a claridade cai logo adiante). */
export const grain = (r: Relief) => {
  const [light, dark]: string[][] = [[], []]
  scatter(r, r.slab.wear.grain, 4).forEach(({ p: [x, y], r: pick }) => {
    // Do mais barato ao mais caro: quase todos os sorteados caem já no primeiro teste.
    const clump = ease(-0.08, 0.16, wave(x / 15, y / 15, r.slab.seed))
    if (pick(3) > clump * 1.1) return
    const lit = sample(r.light, [x, y])
    const graze = ease(0.03, 0.16, lit - sample(r.light, [x - 2.6, y + 2.6]))
    if (pick(3) > ease(0.4, 0.75, lit) * (0.1 + graze) * clump) return
    // Lasca de três pontas, mais comprida na descida.
    const a = ((r.slab.dir(x, y) + 60 * (pick(4) - 0.5)) * Math.PI) / 180
    const len = between(0.8, 2.8, pick(5) ** 2)
    const w = between(0.35, 0.9, pick(7)) * (pick(8) < 0.5 ? 1 : -1)
    const [dx, dy, t] = [Math.cos(a), Math.sin(a), pick(9)]
    ;(pick(6) < 0.5 ? light : dark).push(trail([[x, y], [x + len * dx, y + len * dy], [x + w * dy + len * t * dx, y - w * dx + len * t * dy]]))
  })
  return { light: light.join(''), dark: dark.join('') }
}

/** Copas miúdas que comem a borda de uma laje distante: aos grupos, muitas embaixo e poucas em cima. */
export const fringe = (r: Relief, size: number): Crown[] => r.rim.flatMap((loop, l) => {
  const out: Crown[] = []
  let [left, gone] = [0, 0]
  loop.forEach(([x, y], k) => {
    const [bx, by] = loop[(k + 1) % loop.length]
    const len = Math.hypot(bx - x, by - y)
    left -= len
    gone += len
    if (left > 0) return
    const id = r.slab.seed * 977 + l * 5003 + k * 31
    const rad = size * between(0.6, 1.3, hash(id))
    left = rad * between(0.5, 1.2, hash(id + 1))
    const below = sample(r.mask, [x, y + 2.5]) < 0
    if (grain2(gone / 13, l, r.slab.seed + 90) < (below ? 0.36 : 0.62)) return
    const lift = below ? between(-0.7, 0.6, hash(id + 5)) : between(-0.9, 0.1, hash(id + 5))
    out.push({ x: x + size * 1.4 * (hash(id + 3) - 0.5), y: y + rad * lift, r: rad, tone: hash(id + 6) * 1.1 - 0.4 })
  })
  return out
})

/** Touceira de capim em p: folhas que saem juntas e caem para os lados, em três tons (sombra, corpo, ponta). */
const tuft = ([x, y]: Pt, size: number, seed: number, into: string[][]) => {
  const n = 5 + Math.round(size * 1.3)
  for (let k = 0; k < n; k++) {
    const r = (i: number) => hash(seed * 131 + k * 7 + i)
    const lean = (k / (n - 1) - 0.5) * 2 + (r(1) - 0.5) * 0.7
    const h = size * between(0.55, 1.2, r(2)) * (1 - 0.35 * Math.abs(lean))
    const [bx, w] = [x + lean * size * 0.5, 0.18 + size * 0.05]
    const [tx, ty] = [lean * size * 0.75, -h]
    const rise = `q${ten(tx * 0.2)} ${ten(ty * 0.7)} ${ten(tx)} ${ten(ty)}`
    const fall = `q${ten(w - tx * 0.5)} ${ten(-ty * 0.35)} ${ten(2 * w - tx)} ${ten(-ty)}`
    into[r(3) < 0.35 ? 0 : lean > -0.2 && r(4) > 0.45 ? 2 : 1].push(`M${ten(bx - w)} ${ten(y + r(5) * size * 0.2)}${rise}${fall}z`)
  }
}
/** Tapete de capim ao longo de p: a base fecha por baixo e as pontas saem desiguais para cima, tombadas para o vale. */
const turf = (p: Pt[], h: number, seed: number, thick = 1) => {
  const tips = p.flatMap(([x, y], k): Pt[] => {
    const r = (i: number) => hash(seed * 211 + k * 5 + i)
    const tall = h * (0.25 + r(1)) * Math.min(1, (k + 1) / 3, (p.length - k) / 3)
    return [[x + tall * between(-0.35, 0.6, r(2)), y - tall], [x + 0.6 * (r(3) - 0.2), y - tall * 0.3]]
  })
  return trail([...tips, ...p.map(([x, y], k): Pt => [x, y + thick * (0.4 + hash(seed * 17 + k))]).reverse()])
}
/** Musgo que forra a fenda ao longo de p: tapete baixo, largo onde junta terra. */
const lining = (p: Pt[], w: number, seed: number) =>
  sliver(p, (t, k) => w * Math.sin(Math.PI * clamp(t * 0.94 + 0.03)) ** 0.5 * (0.25 + 1.1 * hash(seed * 13 + k)))

/**
 * Verde da laje, em três tons (sombra, corpo, luz): o capim que orla a rocha onde ela encontra a mata, em trechos que falham,
 * e o musgo das fendas marcadas, com touceiras por cima. bare diz onde a borda fica nua.
 */
export const greens = (r: Relief, bare: (p: Pt) => boolean) => {
  const into: string[][] = [[], [], []]
  const { seed } = r.slab
  const mat = (p: Pt[], h: number, id: number) => {
    if (p.length < 4) return
    into[0].push(turf(p, h, id, 1.6))
    into[1].push(turf(p.map(([x, y]): Pt => [x + 0.3, y + 0.5]), h * 0.75, id + 1, 0.5))
    if (hash(id) > 0.4) into[2].push(turf(p.slice(1, -1).map(([x, y]): Pt => [x + 0.6, y - h * 0.15]), h * 0.55, id + 2, 0.2))
  }
  r.rim.forEach((loop, l) => {
    let [run, gone, id]: [Pt[], number, number] = [[], 0, seed * 100 + l * 40]
    loop.forEach(([x, y], k) => {
      const [bx, by] = loop[(k + 1) % loop.length]
      const len = Math.hypot(bx - x, by - y)
      for (let s = 0; s < len; s += 1.9, gone += 1.9) {
        const p: Pt = [x + ((bx - x) * s) / len, y + ((by - y) * s) / len]
        if (grain2(gone / 15, l, seed + 60) > (r.slab.grow ? 0.74 : 0.56) && !bare(p)) {
          run.push(p)
          continue
        }
        mat(run, between(1.4, 5.5, hash(id) ** 1.5), ++id)
        run = []
      }
    })
    mat(run, 3, ++id)
  })
  r.slab.moss?.forEach(([line, w], k) => {
    const p = smooth(line)
    into[0].push(lining(p, w * 1.25, seed + k))
    into[1].push(lining(shift(p, w * 0.35), w * 0.7, seed + k + 50))
    p.forEach(([x, y], n) => {
      if (hash(seed * 7 + k * 91 + n) > 0.45) tuft([x, y + w * 0.4], w * between(0.9, 2.1, hash(seed + k * 57 + n)), seed * 3 + k * 40 + n, into)
    })
  })
  return into.map((d) => d.join(''))
}

/** Película de água nas calhas: fios largos que espelham o céu e, no meio deles, brilhos curtos. */
export const sheen = (r: Relief) => {
  const [film, glint]: string[][] = [[], []]
  scatter(r, 6, 6).forEach(({ p, r: pick }) => {
    const wet = sample(r.wet, p)
    if (wet < 0.24 || pick(3) > wet * 1.2) return
    const line = inside(r, descend(r.slab, p, between(8, 46, pick(4) ** 2), 5, 3))
    if (line.length < 3) return
    const short = line.length < 7 && pick(6) < 0.45
    const w = short ? 0.28 : between(0.2, 0.8, pick(5) ** 2)
    ;(short ? glint : film).push(sliver(line, (t) => w * Math.sin(Math.PI * clamp(t * 0.96 + 0.02)) + 0.04))
  })
  return { film: film.join(''), glint: glint.join('') }
}
