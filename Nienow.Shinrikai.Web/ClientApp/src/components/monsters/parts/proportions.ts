import { num, type Pt } from '../../battle/art'

/**
 * Troca de proporção de uma figura já desenhada: cada ponto do desenho passa por um mapa (warp) e o resultado é gravado no
 * próprio SVG, uma vez, depois da montagem. Serve para ter dois corpos (SD e realista) da mesma figura sem duplicar o
 * desenho: o mapa diz para onde vai cada altura e largura do corpo.
 */

// Interpolação linear numa tabela [entrada, saída] ordenada; fora dela, extend segue com inclinação 1 (senão fica na borda).
export const lerpTable = (table: Pt[], v: number, extend: boolean) => {
  const [first, last] = [table[0], table[table.length - 1]]
  if (v <= first[0]) return extend ? first[1] + v - first[0] : first[1]
  if (v >= last[0]) return extend ? last[1] + v - last[0] : last[1]
  const i = table.findIndex(([x]) => x >= v)
  const [[a, fa], [b, fb]] = [table[i - 1], table[i]]
  return fa + ((fb - fa) * (v - a)) / (b - a)
}

const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 }

// Caminho SVG com cada ponto levado por f, todo em comandos absolutos (H e V viram L; S e T viram C e Q, porque o
// controle espelhado deixa de ser espelho depois do mapa).
export function mapPath(d: string, f: (p: Pt) => Pt) {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []
  const fp = (p: Pt) => f(p).map(num).join(' ')
  let i = 0
  let cmd = ''
  let cur: Pt = [0, 0]
  let start: Pt = [0, 0]
  let ctrl: Pt | null = null
  let out = ''
  const n = () => Number(tokens[i++])
  const point = (rel: boolean): Pt => {
    const [x, y] = [n(), n()]
    return rel ? [cur[0] + x, cur[1] + y] : [x, y]
  }
  const mirror = (): Pt => (ctrl ? [2 * cur[0] - ctrl[0], 2 * cur[1] - ctrl[1]] : cur)
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++]
    const C = cmd.toUpperCase()
    const rel = cmd !== C
    if (C === 'Z') {
      out += 'Z'
      cur = start
      ctrl = null
      continue
    }
    if (C === 'M') {
      cur = start = point(rel)
      out += `M${fp(cur)}`
      cmd = rel ? 'l' : 'L'
      ctrl = null
    } else if (C === 'L' || C === 'H' || C === 'V') {
      cur = C === 'L' ? point(rel) : C === 'H' ? [n() + (rel ? cur[0] : 0), cur[1]] : [cur[0], n() + (rel ? cur[1] : 0)]
      out += `L${fp(cur)}`
      ctrl = null
    } else if (C === 'C' || C === 'S') {
      const a = C === 'C' ? point(rel) : mirror()
      const b = point(rel)
      cur = point(rel)
      out += `C${fp(a)} ${fp(b)} ${fp(cur)}`
      ctrl = b
    } else if (C === 'Q' || C === 'T') {
      ctrl = C === 'Q' ? point(rel) : mirror()
      cur = point(rel)
      out += `Q${fp(ctrl)} ${fp(cur)}`
    } else if (C === 'A') {
      const radii = [n(), n(), n(), n(), n()]
      cur = point(rel)
      out += `A${radii.join(' ')} ${fp(cur)}`
      ctrl = null
    } else {
      i += ARGS[C] ?? 1
    }
  }
  return out
}

// Do sistema do elemento até o da raiz: só os atributos transform, porque as animações do CSS usam rotate, scale e
// translate e não entram aqui (o mapa é do desenho parado).
const toRoot = (el: Element, root: Element) => {
  let m = new DOMMatrix()
  for (let e: Element | null = el; e && e !== root; e = e.parentElement) {
    const own = (e as SVGGraphicsElement).transform?.baseVal.consolidate()
    if (own) m = DOMMatrix.fromMatrix(own.matrix).multiply(m)
  }
  return m
}

/**
 * Aplica o mapa à figura em root: caminhos (e os quadros SMIL de d), elipses, círculos e retângulos, inclusive os dos
 * clipPath. O que casa com skip fica como está; cada .rigid só é deslocado inteiro para onde o mapa leva o centro dele
 * (mãos, lanterna), sem deformar. warpOf dá o mapa de cada elemento, em coordenadas da raiz.
 */
export function reshape(root: SVGGElement, skip: string, warpOf: (el: Element) => (p: Pt) => Pt) {
  const local = (el: Element) => {
    const m = toRoot(el, root)
    const inv = m.inverse()
    const warp = warpOf(el)
    return ([x, y]: Pt): Pt => {
      const g = new DOMPoint(x, y).matrixTransform(m)
      const w = new DOMPoint(...warp([g.x, g.y])).matrixTransform(inv)
      return [w.x, w.y]
    }
  }
  // Cada peça é mapeada uma vez só (data-real), para quem chama poder repetir a cada render e pegar o que montou depois.
  const fresh = (el: Element) => !(el as SVGElement).dataset.real
  const rigid = [...root.querySelectorAll('.rigid')].filter((el) => fresh(el) && !el.parentElement?.closest('.rigid'))
  const moves = rigid.map((el) => {
    const b = (el as SVGGraphicsElement).getBBox()
    const parent = toRoot(el.parentElement!, root)
    const center = new DOMPoint(b.x + b.width / 2, b.y + b.height / 2).matrixTransform(toRoot(el, root))
    const from = center.matrixTransform(parent.inverse())
    const to = new DOMPoint(...warpOf(el)([center.x, center.y])).matrixTransform(parent.inverse())
    return () => {
      el.setAttribute('transform', `translate(${num(to.x - from.x)} ${num(to.y - from.y)}) ${el.getAttribute('transform') ?? ''}`)
      ;(el as SVGElement).dataset.real = '1'
    }
  })
  const parts = [...root.querySelectorAll('path, ellipse, circle, rect')].filter((el) => fresh(el) && !el.closest(`${skip}, .rigid`))
  const edits = parts.map((el) => {
    const f = local(el)
    const attr = (name: string) => Number(el.getAttribute(name) ?? 0)
    if (el.tagName === 'path') {
      const d = mapPath(el.getAttribute('d') ?? '', f)
      const anim = el.querySelector('animate[attributeName="d"]')
      const values = anim?.getAttribute('values')?.split(';').map((v) => mapPath(v, f)).join(';')
      return () => {
        el.setAttribute('d', d)
        if (values) anim?.setAttribute('values', values)
      }
    }
    if (el.tagName === 'rect') {
      const [ax, ay] = f([attr('x'), attr('y')])
      const [bx, by] = f([attr('x') + attr('width'), attr('y') + attr('height')])
      return () => {
        el.setAttribute('x', num(ax))
        el.setAttribute('y', num(ay))
        el.setAttribute('width', num(bx - ax))
        el.setAttribute('height', num(by - ay))
      }
    }
    // Elipse e círculo: o centro vai pelo mapa e a altura acompanha o quanto o mapa estica ali.
    const [cx, cy] = f([attr('cx'), attr('cy')])
    const stretch = f([attr('cx'), attr('cy') + 1])[1] - cy
    return () => {
      el.setAttribute('cx', num(cx))
      el.setAttribute('cy', num(cy))
      if (el.hasAttribute('ry')) el.setAttribute('ry', num(attr('ry') * stretch))
    }
  })
  // Mede tudo antes de gravar: um deslocamento gravado mudaria a medida dos que vêm depois.
  moves.forEach((move) => move())
  edits.forEach((edit, i) => {
    edit()
    ;(parts[i] as SVGElement).dataset.real = '1'
  })
}
