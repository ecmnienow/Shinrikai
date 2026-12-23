import { useEffect, type RefObject } from 'react'

/*
 * Pré-renderização do que está parado num lugar. Enquanto qualquer coisa anima num svg, o navegador percorre de novo a
 * lista de pintura dele inteira a cada quadro (no Firefox, até a dos svgs vizinhos), e o custo vem do número de
 * elementos vivos, não do que mudou: no Kinkaku-ji, 10 mil dos 12 mil nós nunca se mexem. Cada trecho de irmãos parados
 * é então desenhado uma vez num svg à parte, que entra como <image> no lugar deles, e os originais ficam com
 * data-baked (display: none no places.css). A imagem continua vetorial: o navegador a redesenha no tamanho da tela, sem
 * perda na tela cheia.
 *
 * Só no Firefox: o Chrome já pinta só o que mudou e, com as imagens, redesenha cada uma inteira a cada ladrilho repintado
 * (o Kinkaku-ji no inverno caía de 60 para 43 quadros/s).
 *
 * Parado é o que não tem animação nem transição de CSS, nem SMIL, em si ou abaixo. Quando o React mexe num trecho (a
 * troca de estação), a imagem sai na hora, o desenho vivo volta e o trecho é refeito depois de SETTLE_MS de sossego.
 */
const GECKO = navigator.userAgent.includes('Gecko/')
const MIN_NODES = 40
const MAX_DEPTH = 2
const SETTLE_MS = 300
// Folga em volta da caixa do trecho, em px de tela, para as pontas de traço que passam dela.
const PAD = 12
const SVG_NS = 'http://www.w3.org/2000/svg'
const SMIL = /^(animate|animateTransform|animateMotion|set)$/
const NEUTRAL = /^(defs|style|title|desc|metadata)$/
// Não cabem numa imagem svg: recurso externo e html.
const FOREIGN = 'foreignObject, image:not([href^="data:"])'
const SPILLS = '[filter], [marker-start], [marker-mid], [marker-end]'
const INHERITED = ['color', 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin',
  'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'clip-rule', 'paint-order', 'visibility', 'shape-rendering', 'text-rendering',
  'color-interpolation-filters', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'letter-spacing', 'word-spacing',
  'text-anchor', 'dominant-baseline', 'direction', 'writing-mode', 'marker-start', 'marker-mid', 'marker-end']
const OWN = ['opacity', 'display', 'mix-blend-mode', 'isolation', 'transform', 'transform-origin', 'transform-box', 'translate', 'rotate', 'scale',
  'filter', 'clip-path', 'mask', 'vector-effect', 'stop-color', 'stop-opacity', 'flood-color', 'flood-opacity', 'lighting-color']

type Run = { parent: Element; nodes: Element[]; image: SVGImageElement }

const sizeOf = (e: Element) => e.querySelectorAll('*').length + 1
const styleOf = (e: Element, props: string[]) => {
  const computed = getComputedStyle(e)
  return props.map((p) => `${p}:${computed.getPropertyValue(p)}`).join(';').replace(/url\("?[^")#]*#([^")]+)"?\)/g, 'url(#$1)')
}

/**
 * Seletores das regras da página cujo alvo não tem classe (".x > *", ".x path"): quem casa com um deles recebe o estilo
 * calculado, como quem tem class ou style, porque dentro da imagem a folha de estilo da página não existe.
 */
function classless() {
  const found: string[] = []
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) found.push(...rule.selectorText.split(/,(?![^(]*\))/).filter((s) => s.trim() !== '*' && !/[.#][^\s>+~]*$/.test(s.trim().replace(/::?[\w-]+(\([^)]*\))?$/g, ''))))
      else if (rule instanceof CSSMediaRule || rule instanceof CSSSupportsRule) visit(rule.cssRules)
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules)
    } catch {
      // Folha de outra origem: não é das nossas.
    }
  }
  return found.filter((s) => {
    try {
      document.querySelector(s)
      return true
    } catch {
      return false
    }
  }).join(',')
}

/** Os trechos parados de cada svg da raiz viram imagem, e voltam a ser refeitos sempre que o desenho muda. */
export function useBake(root: RefObject<HTMLElement>) {
  useEffect(() => {
    const box = root.current
    if (box == null || !GECKO) return
    const runs = new Map<Element, Run>()
    const images = new WeakSet<Node>()
    let version = 0
    let timer = 0
    let generic: string | null = null

    const unbake = (run: Run, taken = false) => {
      run.nodes.forEach((n) => {
        n.removeAttribute('data-baked')
        runs.delete(n)
      })
      if (!taken) run.image.remove()
      // A cópia que some na troca de estação (freeze) ainda usa a imagem.
      setTimeout(() => URL.revokeObjectURL(run.image.href.baseVal), 30000)
    }

    const observer = new MutationObserver((records) => {
      let changed = false
      for (const r of records) {
        // A imagem levada para a cópia que some (freeze): o trecho volta a aparecer vivo.
        const taken = [...new Set(runs.values())].filter((run) => [...r.removedNodes].includes(run.image))
        taken.forEach((run) => unbake(run, true))
        if (r.attributeName === 'data-baked' || images.has(r.target) || [...r.addedNodes, ...r.removedNodes].some((n) => images.has(n))) continue
        changed = true
        for (let e: Node | null = r.target; e != null && e !== box; e = e.parentNode) {
          const run = runs.get(e as Element)
          if (run) unbake(run)
        }
        if (r.type === 'childList') new Set(runs.values()).forEach((run) => run.parent === r.target && unbake(run))
      }
      if (changed) schedule()
    })

    // Uma imagem só com o trecho: as defs que ele usa de fora vão junto e o estilo que vinha da página fica gravado.
    const render = (svg: SVGSVGElement, parent: Element, nodes: Element[]) => {
      const refs = new Map<string, Element>()
      const collect = (text: string) => {
        for (const [, id] of text.matchAll(/url\(["']?#([^)"']+)["']?\)/g)) add(id)
      }
      const add = (id: string) => {
        const target = document.getElementById(id)
        if (target == null || refs.has(id) || nodes.some((n) => n.contains(target))) return
        refs.set(id, target)
        scan(target)
      }
      const styled = new Map<Element, string>()
      const scan = (top: Element) => {
        const all = [top, ...top.querySelectorAll('*')]
        const reached = new Set<Element>(generic ? top.querySelectorAll(generic) : [])
        for (const e of all) {
          for (const a of e.attributes) {
            if (a.name !== 'href' && a.name !== 'xlink:href') collect(a.value)
            else if (a.value.startsWith('#')) add(a.value.slice(1))
          }
          if (e.hasAttribute('class') || e.hasAttribute('style') || reached.has(e)) {
            styled.set(e, styleOf(e, [...INHERITED, ...OWN]))
            collect(styled.get(e)!)
          }
        }
      }
      nodes.forEach(scan)
      const xml = new XMLSerializer()
      const write = (top: Element) => {
        const copy = top.cloneNode(true) as Element
        const [from, to] = [[top, ...top.querySelectorAll('*')], [copy, ...copy.querySelectorAll('*')]]
        from.forEach((e, k) => {
          to[k].removeAttribute('data-baked')
          if (styled.has(e)) to[k].setAttribute('style', styled.get(e)!)
        })
        return xml.serializeToString(copy)
      }
      const inherit = (e: Element, body: string) => `<g style="${styleOf(e, INHERITED).replace(/"/g, "'")}">${body}</g>`
      const outside = [...refs.values()].filter((t) => ![...refs.values()].some((o) => o !== t && o.contains(t)))
      const body = inherit(parent, nodes.map(write).join(''))
      const defs = outside.map((t) => inherit(t.parentElement!, write(t))).join('')

      /*
       * Caixa do trecho em px inteiros do aparelho (com filtro ou marcador, que passam da caixa, a tela inteira do svg). A
       * imagem é montada nesse espaço de px, e a matriz a leva de volta para o espaço do pai: só assim, com a caixa inteira
       * nas unidades dela e alinhada à grade da tela, ela sai idêntica ao desenho vivo, pixel a pixel.
       */
      const ratio = devicePixelRatio
      const view = svg.getBoundingClientRect()
      const spills = nodes.some((n) => n.matches(SPILLS) || n.querySelector(SPILLS)) || [...styled.values()].some((s) => !/;filter:none;/.test(s))
      const rects = spills ? [view] : nodes.map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0 || r.height > 0)
      const [x0, y0] = [Math.floor(Math.max(view.left, Math.min(...rects.map((r) => r.left)) - PAD) * ratio), Math.floor(Math.max(view.top, Math.min(...rects.map((r) => r.top)) - PAD) * ratio)]
      const [width, height] = [Math.ceil(Math.min(view.right, Math.max(...rects.map((r) => r.right)) + PAD) * ratio) - x0, Math.ceil(Math.min(view.bottom, Math.max(...rects.map((r) => r.bottom)) + PAD) * ratio) - y0]
      const local = (parent as SVGGraphicsElement).getScreenCTM()
      if (local == null || !(width > 0 && height > 0)) return null
      const toPixels = new DOMMatrix().scale(ratio).translate(-x0 / ratio, -y0 / ratio).multiply(local)
      const matrix = (m: DOMMatrix) => `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`

      const source = `<svg xmlns="${SVG_NS}" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}"><defs>${defs}</defs><g transform="${matrix(toPixels)}">${body}</g></svg>`
      const image = document.createElementNS(SVG_NS, 'image')
      Object.entries({ width, height, transform: matrix(toPixels.inverse()), 'data-bake': '', href: URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' })) })
        .forEach(([name, value]) => image.setAttribute(name, String(value)))
      images.add(image)
      return image
    }

    /*
     * Quem cada elemento precisa ter junto para poder sumir: um degradê, máscara, recorte ou alvo de <use> dentro dele que
     * é usado por alguém de fora. Escondido, o alvo de um <use> não é desenhado, e no Firefox as defs de um grupo com
     * display: none deixam de valer para quem as usa.
     */
    const users = () => {
      const needs = new Map<Element, Element[]>()
      const need = (id: string, user: Element) => {
        for (let e = document.getElementById(id); e != null && e !== box && !e.contains(user); e = e.parentElement) needs.set(e, [...(needs.get(e) ?? []), user])
      }
      for (const e of box.querySelectorAll(':scope > svg:not(.place-leaving) *')) {
        for (const a of e.attributes) {
          if (a.name !== 'href' && a.name !== 'xlink:href') for (const [, id] of a.value.matchAll(/url\(["']?#([^)"']+)["']?\)/g)) need(id, e)
          else if (a.value.startsWith('#')) need(a.value.slice(1), e)
        }
      }
      return needs
    }

    // Trechos de irmãos parados, descendo só por grupos simples: dentro de um grupo com filtro, máscara, recorte ou
    // transformação pela própria caixa, a imagem mudaria a caixa de que eles dependem.
    const plan = (svg: SVGSVGElement, needs: Map<Element, Element[]>) => {
      const animated = new Set(svg.getAnimations({ subtree: true }).map((a) => (a.effect as KeyframeEffect | null)?.target))
      const moves = new Map<Element, boolean>()
      const moving = (e: Element): boolean => {
        if (!moves.has(e)) moves.set(e, animated.has(e) || SMIL.test(e.tagName) || e.matches(FOREIGN) || [...e.children].filter(moving).length > 0)
        return moves.get(e)!
      }
      const found: { parent: Element; nodes: Element[] }[] = []
      const plain = (g: Element) => {
        const style = getComputedStyle(g)
        return g.tagName === 'g' && !animated.has(g) && style.filter === 'none' && style.clipPath === 'none' && style.mask.startsWith('none')
          && (style.transform === 'none' || style.transformBox === 'view-box')
      }
      const walk = (parent: Element, depth: number) => {
        const descend = (child: Element) => depth < MAX_DEPTH && plain(child) && walk(child, depth + 1)
        // O trecho se parte em quem tem algo usado de fora dele, que fica à vista (e pode ter trechos por dentro).
        const close = (run: Element[]) => {
          const k = run.findIndex((n) => needs.get(n)?.some((user) => !run.some((m) => m.contains(user))))
          if (k >= 0) {
            close(run.slice(0, k))
            descend(run[k])
            close(run.slice(k + 1))
          } else if (run.reduce((n, e) => n + sizeOf(e), 0) >= MIN_NODES) found.push({ parent, nodes: run })
        }
        let run: Element[] = []
        for (const child of parent.children) {
          if (NEUTRAL.test(child.tagName) || images.has(child)) continue
          if (!runs.has(child) && !moving(child)) {
            run.push(child)
            continue
          }
          close(run)
          run = []
          if (!runs.has(child)) descend(child)
        }
        close(run)
      }
      walk(svg, 0)
      return found
    }

    const bake = async () => {
      const mine = ++version
      generic ??= classless()
      const needs = users()
      for (const svg of box.querySelectorAll<SVGSVGElement>(':scope > svg:not(.place-leaving)')) {
        for (const { parent, nodes } of plan(svg, needs)) {
          const image = render(svg, parent, nodes)
          if (image == null) continue
          // Entra invisível para carregar e só troca de lugar com o desenho vivo quando estiver pronta.
          image.style.visibility = 'hidden'
          parent.insertBefore(image, nodes[0])
          await new Promise((done) => {
            image.addEventListener('load', done)
            image.addEventListener('error', done)
          })
          if (mine !== version || !image.isConnected || nodes.some((n) => !n.isConnected)) {
            image.remove()
            return
          }
          const run = { parent, nodes, image }
          nodes.forEach((n) => {
            n.setAttribute('data-baked', '')
            runs.set(n, run)
          })
          image.style.visibility = ''
          await new Promise((next) => setTimeout(next))
          if (mine !== version) return
        }
      }
    }
    const schedule = () => {
      version++
      clearTimeout(timer)
      timer = window.setTimeout(bake, SETTLE_MS)
    }

    // Noutro tamanho de tela a grade de px é outra: o desenho vivo volta e as imagens são refeitas.
    const resized = () => {
      new Set(runs.values()).forEach((run) => unbake(run))
      schedule()
    }
    const sizes = new ResizeObserver(resized)
    sizes.observe(box)
    window.addEventListener('resize', resized)
    observer.observe(box, { subtree: true, childList: true, attributes: true, characterData: true })
    // Uma animação que termina (a entrada do clima) pode deixar mais um trecho parado.
    const events = ['animationend', 'animationcancel', 'transitionend', 'transitioncancel']
    events.forEach((name) => box.addEventListener(name, schedule))
    schedule()
    return () => {
      observer.disconnect()
      sizes.disconnect()
      window.removeEventListener('resize', resized)
      events.forEach((name) => box.removeEventListener(name, schedule))
      clearTimeout(timer)
      version++
      new Set(runs.values()).forEach((run) => unbake(run))
    }
  }, [root])
}
