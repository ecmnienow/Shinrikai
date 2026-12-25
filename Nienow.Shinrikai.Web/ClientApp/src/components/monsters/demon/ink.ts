import { clamp, fix } from '../body/kin'

type Traced = SVGElement & { was?: Record<string, string> }
/** Leva caminho, cor, opacidade e lugar aos traços marcados com data-r; o que não mudou não toca o DOM. */
export function brush(root: Element) {
  const parts = new Map(Array.from(root.querySelectorAll<Traced>('[data-r]'), (el) => [el.dataset.r!, el]))
  const put = (name: string) => (key: string, value: string) => {
    const el = parts.get(key)
    if (!el) return
    const was = (el.was ??= {})
    if (was[name] === value) return
    was[name] = value
    el.setAttribute(name, value)
  }
  const [opacity, display] = [put('opacity'), put('display')]
  return {
    d: put('d'),
    tint: put('fill'),
    line: put('stroke'),
    move: put('transform'),
    fade: (key: string, o: number) => opacity(key, `${fix(clamp(o))}`),
    /** Repinta os grupos na ordem dada, do fundo para a frente. */
    stack: (order: string[]) => {
      const [first] = order
      const parent = parts.get(first)?.parentNode as (ParentNode & Node & { stacked?: string }) | null
      if (!parent || parent.stacked === order.join()) return
      parent.stacked = order.join()
      order.forEach((key) => parent.appendChild(parts.get(key)!))
    },
    /** Fora de cena, o grupo sai da página: mesmo vazio, ele custaria a cada quadro no Firefox. */
    show: (key: string, seen: boolean) => display(key, seen ? 'inline' : 'none'),
  }
}
export type Ink = ReturnType<typeof brush>
