import type { Pt } from '../../../battle/art'
import type { Depth, Face, Panel, Spine, Tube } from './armor/volume'

/*
 * Giro de um desenho de perfil no espaço: copia do DOM as marcas de uma parte, dá a cada ponto a profundidade dele
 * (armor/volume) e, a cada quadro, projeta tudo no ângulo pedido. O que é traço tem o caminho refeito ponto a ponto; o que
 * tem vida própria (olho, rebites, faíscas, raio) vai como cartão, na inclinação da superfície ali.
 */
const NS = 'http://www.w3.org/2000/svg'
export const node = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) => {
  const el = document.createElementNS(NS, tag)
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, `${v}`))
  parent?.append(el)
  return el
}

/** Matriz [a b c d e f] do sistema da parte para o do quadro do pescoço. */
export type Matrix = [number, number, number, number, number, number]
export const matrixIn = (el: SVGGraphicsElement, frame: DOMMatrix): Matrix => {
  const { a, b, c, d, e, f } = frame.multiply(el.getCTM() as DOMMatrix)
  return [a, b, c, d, e, f]
}
export const through = ([a, b, c, d, e, f]: Matrix, [x, y]: Pt): Pt => [a * x + c * y + e, b * x + d * y + f]

/**
 * Pose de uma parte: onde ela está (m), o ponto e o sentido (across, para as costas) em volta de que gira, e quanto (deg:
 * 0 de perfil para a esquerda, 90 de frente, -90 de costas, 180 e -180 para a direita). lens: a cabeça que vem para a frente
 * cresce e desce, vista um pouco de cima; a que vai para o fundo encolhe e sobe.
 */
export type Pose = { m: Matrix; pivot: Pt; across: Pt; deg: number; lens?: boolean }
/**
 * O giro pronto para usar: warp projeta um ponto e deixa o resultado em x e y (são milhares por quadro: nada de alocar um
 * par para cada). Além de 90° ele é o espelho (flipped) do ângulo que falta para 180: assim a frente é sempre a do desenho.
 */
export type Turned = { folded: number; flipped: boolean; across: Pt; warp: (x: number, y: number, z: number) => void; x: number; y: number }
export type Leaf = (turn: Turned) => void
const CAMERA = 520
/** Quanto o que está mais perto desce no quadro. */
export const OVERHEAD = 0.17
const radians = (deg: number) => (deg * Math.PI) / 180
export const turned = ({ m: [a, b, c, d, e, f], pivot, across: [bx, by], deg, lens }: Pose): Turned => {
  const flipped = Math.abs(deg) > 90
  const folded = flipped ? Math.sign(deg) * 180 - deg : deg
  const [cos, sin] = [Math.cos(radians(folded)), Math.sin(radians(folded))]
  const depth = Math.hypot(a, b) * sin
  const det = a * d - b * c
  const [ex, ey] = [e - pivot[0], f - pivot[1]]
  const turn: Turned = {
    folded,
    flipped,
    across: [(d * bx - c * by) / det, (a * by - b * bx) / det],
    warp: (x, y, z) => {
      const [qx, qy] = [a * x + c * y + ex, b * x + d * y + ey]
      const back = qx * bx + qy * by
      // De frente, as lâminas da nuca não encolhem: só o que vem para nós muda.
      const near = lens ? (sin > 0 ? Math.max(0, -back * sin) : -back * sin) : 0
      const grow = CAMERA / (CAMERA - near)
      const side = (back * cos + z * depth) * (flipped ? -grow : grow)
      const drop = (qy * bx - qx * by + near * OVERHEAD) * grow
      const [px, py] = [side * bx - drop * by - ex, side * by + drop * bx - ey]
      turn.x = (d * px - c * py) / det
      turn.y = (a * py - b * px) / det
    },
    x: 0,
    y: 0,
  }
  return turn
}

/**
 * Como a cópia de uma parte se comporta: depth e side, a profundidade de cada ponto e o lado; skin, onde ela some de costas;
 * spines, as lâminas, que não são chatas; least, a parte da largura que um desenho chato conserva de quina, em volta de c, com along; tube, o roliço do pescoço, no lugar de depth; core, o miolo do pescoço, que é cheio: cada
 * peça se desloca com o giro, mas não afina, em volta do meio dela ou, se vai de ponta a ponta (along), do eixo c; bare, só o que se nota: sem riscos finos nem rebites; skip, o que fica de fora; flush, a
 * profundidade das sobrechapas (data-flat), que não são lâminas.
 */
export type Coat = { depth?: Depth; side?: 1 | -1; skin?: (x: number, y: number) => boolean; spines?: Spine[]; tube?: Tube; core?: { across: Pt; c: Pt; along?: boolean; least?: number }; bare?: boolean; skip?: (el: Element) => boolean; flush?: Depth }
const FLAT: Depth = () => 0
/** Quanto da largura uma peça do miolo conserva quando fica de quina. */
const LEAST = 0.7
const centerOf = (ps: Pt[]): Pt => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]

/** Põe os pontos no lugar: devolve, para um giro, a função que projeta o ponto i. */
const follow = (ps: Pt[], { depth = FLAT, side = 1, tube, core }: Coat, blades: (Spine | undefined)[] = []) => {
  if (core) {
    const [ax, ay] = core.across
    const c = core.along ? core.c : centerOf(ps)
    const vs = ps.map(([x, y]) => (x - c[0]) * ax + (y - c[1]) * ay)
    return (turn: Turned) => {
      const spread = Math.max(0, (core.least ?? LEAST) / Math.max(0.001, Math.cos(radians(turn.folded))) - 1)
      return (i: number) => turn.warp(ps[i][0] + ax * vs[i] * spread, ps[i][1] + ay * vs[i] * spread, 0)
    }
  }
  if (tube) {
    // Num tubo, o que passa da borda visível para nela: a chapa que o abraça vira o pedaço dela que se vê.
    const { c, across: [ax, ay], half, flat } = tube
    const vs = ps.map(([x, y]) => (x - c[0]) * ax + (y - c[1]) * ay)
    return (turn: Turned) => {
      const [cos, sin] = [Math.cos(radians(turn.folded)), Math.sin(radians(turn.folded))]
      // De perfil, a folga deixa passar a tinta, que contorna as chapas por fora.
      const edge = ((half * cos) / Math.hypot(cos, flat * sin)) * (1 + 0.16 * cos ** 4) * side * Math.sign(sin || 1)
      return (i: number) => {
        const v = sin < 0 ? Math.max(vs[i], edge) : Math.min(vs[i], edge)
        turn.warp(ps[i][0] + ax * (v - vs[i]), ps[i][1] + ay * (v - vs[i]), side * flat * Math.sqrt(Math.max(0, half * half - v * v)))
      }
    }
  }
  const zs = ps.map(([x, y]) => depth(x, y) * side)
  const plain = (turn: Turned) => (i: number) => turn.warp(ps[i][0], ps[i][1], zs[i])
  if (!blades.some(Boolean)) return plain
  // Numa lâmina, roliça, só o eixo gira: a largura continua atravessada a ele, ou de certos ângulos ela viraria um fio.
  const stems = ps.map(([x, y], i) => {
    const { root: [rx, ry], dir: [dx, dy] } = blades[i] ?? { root: [x, y], dir: [1, 0] }
    const along = (x - rx) * dx + (y - ry) * dy
    const on = (u: number): [number, number, number] => [rx + dx * u, ry + dy * u, depth(rx + dx * u, ry + dy * u) * side]
    return { from: on(along), to: on(along + 2), width: (y - ry) * dx - (x - rx) * dy, k: Math.min(1, along / 14) }
  })
  return (turn: Turned) => {
    // De frente, nem fio nem inteira: pela metade, ou a sombra dela vira uma mancha atrás da testa.
    const slim = 1 - 0.5 * Math.sin(radians(turn.folded)) ** 2
    return (i: number) => {
      const { from, to, width, k } = stems[i]
      turn.warp(ps[i][0], ps[i][1], zs[i])
      if (k <= 0) return
      const [x, y] = [turn.x, turn.y]
      turn.warp(...from)
      const [px, py] = [turn.x, turn.y]
      turn.warp(...to)
      const [tx, ty] = [turn.x - px, turn.y - py]
      const w = ((turn.flipped ? -width : width) * slim) / (Math.hypot(tx, ty) || 1)
      turn.x = x + (px - ty * w - x) * k
      turn.y = y + (py + tx * w - y) * k
    }
  }
}
/** A lâmina em que um ponto está: a mais próxima, se ele passa da raiz de alguma e não é da pele da cabeça. */
const bladeAt = ({ spines = [], skin = () => false }: Coat, [x, y]: Pt) => skin(x, y) ? undefined : spines
  .map((spine) => ({ spine, along: (x - spine.root[0]) * spine.dir[0] + (y - spine.root[1]) * spine.dir[1], across: Math.abs((y - spine.root[1]) * spine.dir[0] - (x - spine.root[0]) * spine.dir[1]) }))
  .filter(({ along, across }) => along > 0 && across < 14)
  .sort((a, b) => a.across - b.across)[0]?.spine
/** Se a superfície em c está virada para nós: a do lado de cá segue no sentido do desenho; a do de lá, no contrário. */
const facing = ([x, y]: Pt, spec: Coat) => {
  const [ux, uy] = spec.tube?.across ?? [1, 0]
  const pair = follow([[x, y], [x + ux * 0.6, y + uy * 0.6]], spec)
  return (turn: Turned) => {
    const put = pair(turn)
    put(0)
    const from = turn.x * turn.across[0] + turn.y * turn.across[1]
    put(1)
    // No tubo, o que já está quase de quina vira pontilhado na borda: fica de fora.
    return (turn.x * turn.across[0] + turn.y * turn.across[1] - from) * (turn.flipped ? -1 : 1) * (spec.side ?? 1) > (spec.tube ? 0.15 : 0.001)
  }
}

const show = (el: SVGElement, on: boolean) => {
  if ((el.style.display === 'none') === on) el.style.display = on ? '' : 'none'
}
/** Os caminhos vão em inteiros, com o traço ampliado e um scale fixo: escrever e ler milhares de decimais por quadro pesa. */
const UNIT = 16
const TOKEN = /[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g
const SIZE: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0 }
/**
 * Caminho em pontos absolutos e comandos (a letra antes do ponto, se há), ou nada se tem arco ou comando fora da lista; as
 * retas mais longas que fine viram várias.
 */
const parsed = (d: string, fine = Infinity) => {
  const [ps, ops]: [Pt[], string[]] = [[], []]
  const tokens = d.match(TOKEN) ?? []
  let [op, x, y, x0, y0, close] = ['', 0, 0, 0, 0, '']
  const push = (letter: string, p: Pt) => {
    ps.push(p)
    ops.push(close + letter)
    close = ''
  }
  const straight = (tx: number, ty: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / fine))
    for (let k = 1; k <= n; k++) push('L', [x + ((tx - x) * k) / n, y + ((ty - y) * k) / n])
  }
  for (let i = 0; i < tokens.length;) {
    if (/[a-zA-Z]/.test(tokens[i])) op = tokens[i++]
    const kind = op.toUpperCase()
    if (!(kind in SIZE)) return undefined
    const [dx, dy] = op === kind ? [0, 0] : [x, y]
    const raw = tokens.slice(i, i + SIZE[kind]).map(Number)
    i += SIZE[kind]
    if (kind === 'Z') {
      if (fine < Infinity) straight(x0, y0)
      close = 'Z'
      ;[x, y] = [x0, y0]
      continue
    }
    const to = kind === 'H' ? [raw[0] + dx, y] : kind === 'V' ? [x, raw[0] + dy] : raw.map((v, k) => v + (k % 2 ? dy : dx))
    const [tx, ty] = to.slice(-2)
    if (SIZE[kind] < 3 && kind !== 'M') straight(tx, ty)
    else for (let k = 0; k < to.length; k += 2) push(k ? ' ' : kind, [to[k], to[k + 1]])
    ;[x, y] = [tx, ty]
    if (kind === 'M') {
      ;[x0, y0] = [x, y]
      op = op === 'M' ? 'L' : 'l'
    }
  }
  return { ps, ops, close }
}

// Como shade (marks.ts) a devolve.
const INK = '#17171c'
/** Meio de um elemento, no sistema de fora dele: getBBox não conta o transform do próprio. */
const middleOf = (el: SVGGraphicsElement): Pt => {
  const own = el.getAttribute('data-at')?.split(' ').map(Number)
  if (own) return [own[0], own[1]]
  if (el.tagName === 'circle') return [Number(el.getAttribute('cx')), Number(el.getAttribute('cy'))]
  const { x, y, width, height } = el.getBBox()
  const c: Pt = [x + width / 2, y + height / 2]
  // Sem consolidate(), que reescreve o original.
  const list = el.transform.baseVal
  const { a, b, c: skew, d, e, f } = Array.from({ length: list.numberOfItems }, (_, i) => list.getItem(i).matrix).reduce((m, t) => m.multiply(t), new DOMMatrix())
  return through([a, b, skew, d, e, f], c)
}
// Rebite, furo e led são pilhas de círculos e riscos no mesmo ponto: um cartão só.
const startOf = (el: Element): Pt => {
  const [x, y] = el.tagName === 'circle' ? [el.getAttribute('cx'), el.getAttribute('cy')] : el.getAttribute('d')?.match(TOKEN)?.slice(1) ?? []
  return [Number(x), Number(y)]
}
const pileOf = (list: Element[], i: number) => {
  const [x, y] = startOf(list[i])
  const end = list.findIndex((el, k) => k > i && !(/circle|path/.test(el.tagName) && Math.hypot(startOf(el)[0] - x, startOf(el)[1] - y) < 2.6))
  return list.slice(i, end < 0 ? undefined : end)
}

/** Copia para into as marcas em list e devolve o que as move. */
export const coat = (list: Iterable<Element>, into: Element, spec: Coat): Leaf[] => {
  const { skin = () => true, skip = () => false, spines = [], tube, core, bare } = spec
  const leaves: Leaf[] = []
  // Numa peça que é uma lâmina só, todos os traços seguem o eixo dela.
  let own: Spine | undefined
  const card = (els: Element[], c: Pt, parent: Element, slim = 0) => {
    const holder = node('g', {}, parent)
    els.forEach((el) => {
      const copy = el.cloneNode(true) as Element
      // O som do original já conta; a cópia não anuncia de novo.
      ;[copy, ...copy.querySelectorAll('[data-sound]')].forEach((e) => e.removeAttribute('data-sound'))
      holder.append(copy)
    })
    const front = facing(c, spec)
    // A presa se vê de frente mesmo de quina; de costas, a cabeça a esconde.
    const seen = slim ? (turn: Turned) => turn.folded > -8 || front(turn) : skin(...c) && !core ? front : () => true
    // Em volta do meio, que no miolo é o ponto fixo da peça.
    const corners = follow([[c[0] - 0.5, c[1] - 0.5], [c[0] + 0.5, c[1] - 0.5], [c[0] - 0.5, c[1] + 0.5], [c[0] + 0.5, c[1] + 0.5]], spec, Array(4).fill(own ?? bladeAt(spec, c)))
    leaves.push((turn) => {
      const on = seen(turn)
      show(holder, on)
      if (!on) return
      const put = corners(turn)
      const [p, q, r, s] = [0, 1, 2, 3].map((i): Pt => {
        put(i)
        return [turn.x, turn.y]
      })
      let [ax, ay] = [q[0] - p[0], q[1] - p[1]]
      const [bx, by] = [r[0] - p[0], r[1] - p[1]]
      const [mx, my] = centerOf([p, q, r, s])
      // Presa: de frente não some, só estreita.
      const wide = Math.hypot(ax, ay)
      if (wide < slim) [ax, ay] = wide < 0.01 ? [slim, 0] : [(ax * slim) / wide, (ay * slim) / wide]
      holder.setAttribute('transform', `matrix(${[ax, ay, bx, by, mx - ax * c[0] - bx * c[1], my - ay * c[0] - by * c[1]].map((v) => v.toFixed(3)).join(' ')})`)
    })
  }
  const trace = (el: SVGPathElement, { ps, ops, close }: { ps: Pt[]; ops: string[]; close: string }, parent: Element) => {
    const path = el.cloneNode(true) as SVGPathElement
    if (el.getAttribute('stroke') !== 'none') {
      const { strokeWidth, strokeDasharray } = getComputedStyle(el)
      path.setAttribute('stroke-width', `${parseFloat(strokeWidth) * UNIT}`)
      if (strokeDasharray !== 'none') path.setAttribute('stroke-dasharray', strokeDasharray.split(',').map((v) => parseFloat(v) * UNIT).join(' '))
    }
    path.querySelectorAll('[attributeName="stroke-dashoffset"], [attributeName="stroke-width"]').forEach((anim) => anim.setAttribute('values', (anim.getAttribute('values') ?? '').split(';').map((v) => Number(v) * UNIT).join(';')))
    path.setAttribute('transform', `scale(${1 / UNIT})`)
    parent.append(path)
    const c = centerOf(ps)
    const inky = el.getAttribute('fill') === INK
    const front = facing(c, spec)
    // A tinta é o fundo e o contorno do volume: só de costas ela some com a pele, ou cobriria a nuca. No tubo ficam todas as
    // chapas, que param na borda.
    const lasting = inky ? (turn: Turned) => turn.folded > -40 || front(turn) : front
    const seen = skin(...c) && !core && !(tube && (inky || el.getAttribute('fill') !== 'none')) ? lasting : () => true
    // A tinta contorna várias lâminas: cada ponto segue a sua.
    const points = follow(ps, spec, ps.map(inky && !own ? (p) => bladeAt(spec, p) : () => own ?? bladeAt(spec, c)))
    // A tinta que dá a volta no tubo é o forro das golas: de frente elas não se fecham na garganta, e ele aparece em aço.
    const girdle = tube && inky ? ps.map(([x, y]) => (x - tube.c[0]) * tube.across[0] + (y - tube.c[1]) * tube.across[1]) : []
    const lining = tube && Math.max(...girdle) - Math.min(...girdle) > tube.half * 1.7 ? node('path', { fill: 'url(#sango-mid)', transform: `scale(${1 / UNIT})` }, parent) : undefined
    leaves.push((turn) => {
      const on = seen(turn)
      show(path, on)
      if (!on) return
      const put = points(turn)
      let d = ''
      for (let i = 0; i < ps.length; i++) {
        put(i)
        d += `${ops[i]}${Math.round(turn.x * UNIT)} ${Math.round(turn.y * UNIT)}`
      }
      path.setAttribute('d', d + close)
      lining?.setAttribute('d', d + close)
      lining?.setAttribute('opacity', `${Math.sin(radians(turn.folded)) ** 2}`)
    })
  }
  const walk = (els: Element[], parent: Element, top = false) => {
    for (let i = 0; i < els.length; i++) {
      const el = els[i]
      if (skip(el) || !(el instanceof SVGGraphicsElement)) continue
      if (top) own = spines.length ? bladeAt(spec, middleOf(el)) : undefined
      const slim = Number(el.getAttribute('data-slim') ?? 0)
      const moving = el.hasAttribute('transform') || !!el.querySelector(':scope > animateTransform, :scope > animateMotion') || el.classList.contains('cyber-eye')
      if (el.tagName === 'circle' && !moving) {
        const pile = pileOf(els, i)
        i += pile.length - 1
        if (!bare) card(pile, middleOf(el), parent)
      } else if (el.tagName === 'g' && !moving && !slim && spec.flush && el.hasAttribute('data-flat')) leaves.push(...coat(el.children, parent, { ...spec, depth: spec.flush, flush: undefined, spines: [], skin: () => true }))
      else if (el.tagName === 'g' && !moving && !slim) {
        const group = el.cloneNode(false) as Element
        group.removeAttribute('data-sound')
        parent.append(group)
        group.append(...[...el.children].filter((child) => child.tagName === 'animate').map((child) => child.cloneNode(true)))
        walk([...el.children], group)
      } else {
        const cmds = el instanceof SVGPathElement && !moving ? parsed(el.getAttribute('d') ?? '', tube && 7) : undefined
        if (!cmds) card([el], middleOf(el), parent, slim)
        else if (!bare || el.getAttribute('fill') !== 'none' || Number(el.getAttribute('stroke-width')) > 0.4) trace(el as SVGPathElement, cmds, parent)
      }
    }
  }
  walk([...list], into, true)
  return leaves
}

/** Área de um contorno, com o sinal do sentido dele. */
const areaOf = (ps: Pt[]) => ps.reduce((s, [x, y], k) => s + x * ps[(k + 1) % ps.length][1] - y * ps[(k + 1) % ps.length][0], 0)
/** As duas metades de cada trecho de uma face, do trecho mais fundo ao mais próximo. */
export const plated = ({ line, depth, ridge = 0, fill, ink, glow, always, late }: Face, into: Element): Leaf[] => {
  const at = (turn: Turned, [x, y]: Pt, z: number): Pt => {
    turn.warp(x, y, z)
    return [turn.x, turn.y]
  }
  const path = (ps: Pt[]) => `M${ps.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`
  // De perfil a crista não aparece: cresce com o giro. A linha do dorso vem da nuca para o bico: para fora é à direita dela.
  const spineOf = (folded: number) => line.map(([x, y], i): Pt => {
    const rise = ridge * Math.min(1, Math.abs(folded) / 20)
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    return [x - ((q[1] - p[1]) / len) * rise, y + ((q[0] - p[0]) / len) * rise]
  })
  const leaves = line.slice(1).flatMap((_, i) => [-1, 1].map((side): Leaf => {
    const quad = node('path', ink ? { stroke: ink, 'stroke-width': 0.5, 'stroke-linejoin': 'round' } : {}, into)
    let lit: boolean | undefined
    return (turn) => {
      // A metade acesa é sempre a mesma na tela, também quando o giro passa pela frente.
      const now = side > 0 !== turn.flipped
      if (lit !== now) quad.setAttribute('fill', fill[now ? 0 : 1])
      lit = now
      const spine = spineOf(turn.folded)
      const ps = [at(turn, line[i], depth(...line[i]) * side), at(turn, line[i + 1], depth(...line[i + 1]) * side), at(turn, spine[i + 1], 0), at(turn, spine[i], 0)]
      const area = areaOf(ps)
      // De costas, a testa e o focinho ficam atrás da nuca.
      const hidden = turn.folded < 0 && area * side * (turn.flipped ? -1 : 1) < 0
      // De costas, o que sobra do focinho por cima da nuca é um fiapo solto.
      const on = always || (Math.abs(area) > (turn.folded < -60 ? 60 : 1.5) && !hidden)
      show(quad, on)
      if (on) quad.setAttribute('d', `${path(ps)}Z`)
    }
  }))
  if (late) leaves.push(({ folded }) => into.setAttribute('opacity', `${Math.min(1, Math.abs(folded) / 20)}`))
  if (!glow) return leaves
  const wire = node('path', { fill: 'none', stroke: glow, 'stroke-width': 1.1, 'stroke-linecap': 'round' }, into)
  return [...leaves, (turn) => {
    show(wire, turn.folded > 8)
    wire.setAttribute('d', path(spineOf(turn.folded).map((p) => at(turn, p, 0))))
  }]
}

/** Contorno solto no espaço e o par dele do outro lado, que só aparecem de frente. */
export const fronted = ({ fill, ps }: { fill: string; ps: [number, number, number][] }, into: Element): Leaf[] => [-1, 1].map((side): Leaf => {
  const path = node('path', { fill, stroke: '#121318', 'stroke-width': 0.4, 'stroke-linejoin': 'round' }, into)
  return (turn) => {
    show(path, turn.folded > 25)
    if (turn.folded > 25) path.setAttribute('d', `M${ps.map(([x, y, z]) => {
      turn.warp(x, y, z * side)
      return `${turn.x.toFixed(1)} ${turn.y.toFixed(1)}`
    }).join('L')}Z`)
  }
})

/** Chapa solta no espaço e o par dela do outro lado: cada uma aparece enquanto o lado de fora, o que se vê de costas, está virado para nós. */
export const walled = ({ ps, line, ...attrs }: Panel, into: Element): Leaf[] => {
  const outward = Math.sign(areaOf(ps.map(([, y, z]) => [-z, y])))
  return [-1, 1].map((side): Leaf => {
    const path = node('path', { 'stroke-linejoin': 'round', ...attrs }, into)
    return (turn) => {
      const flat = ps.map(([x, y, z]): Pt => {
        turn.warp(x, y, z * side)
        return [turn.x, turn.y]
      })
      const on = areaOf(flat) * side * outward * (turn.flipped ? -1 : 1) > 0.4
      show(path, on)
      if (on) path.setAttribute('d', `M${flat.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${line ? '' : 'Z'}`)
    }
  })
}
