import { useEffect, useRef, type RefObject } from 'react'
import { pt, STILL, type Pt } from '../../../battle/art'
import { FARTHER } from './armor/kit'
import { MIDDLES } from './armor/neck'
import { CHIN, crownFaces, FIT, GUM, headDepth, HINGE, isSkin, jawDepth, napeWall, OCCIPUT, PALATE, skullDepth, SNOUT, SPINES, THROAT, tubeAt, type Tube } from './armor/volume'
import { coat, fronted, matrixIn, node, plated, through, turned, walled, type Leaf, type Matrix, type Pose, type Turned } from './turn'

/*
 * Cabeça que se vira de verdade. De perfil, vale o desenho do React; assim que o giro começa, ele some e entra no lugar a
 * cópia em volume (turn.ts), nas mesmas poses do pescoço e da mandíbula, até a cabeça voltar ao perfil. Pela frente ela passa
 * entre nós e a asa; por trás, entre a asa e o fundo.
 */

/** Quanto do giro da cabeça cada vértebra acompanha, da nuca para trás; as outras ficam como estão. */
export const TWIST = [0.86, 0.62, 0.38, 0.18]
/** Vértebras que acompanham a cabeça na ordem do desenho: de frente, por cima da asa com ela; de costas, por cima da nuca. */
const RAISED = 2
/** Giro em que a cabeça passa por cima da asa: aquele em que menos dela encosta nela. */
const RAISE_AT = 88
/** Giro em que a nuca passa para trás do pescoço. */
const NAPE_AT = -50
/** Camadas do pescoço (LAYERS, no suit) a partir da qual são chapas em volta dele: antes vêm a crina e a mecânica. */
const CLAD = 2

type Part = { source: SVGGraphicsElement; pose: (m: Matrix, head: Matrix, across: Pt, yaw: number) => Pose; holders: SVGGElement[]; leaves: Leaf[]; drawn?: [number, number] }
/** low: o pescoço, atrás do gorjal; high: a cabeça e, com ela, as vértebras que raise leva. */
type Rig = { low: SVGGElement; high: SVGGElement; parts: Part[]; head: SVGGraphicsElement; rays: Ray[]; raise: (where: Place) => void }
type Place = 'low' | 'lifted' | 'hub'
/** Raio de um tiro e o alvo dele, no quadro da cena. */
type Ray = { beam: SVGGElement; to: Pt }

const boxOf = (el: Element) => (el as SVGGraphicsElement).getBBox()
const isSpark = (el: Element) => el.getAttribute('data-sound') === 'spark'

function build(root: SVGGElement, { armored, chin, bare }: Turning): Rig | undefined {
  const find = (sel: string) => root.querySelector<SVGGraphicsElement>(sel)
  const [head, jaw, maw] = [find('[data-solid="head"]'), find('[data-solid="jaw"]'), find('[data-solid="maw"]')]
  if (!head || !jaw) return undefined
  const [low, high] = [node('g'), node('g')]
  const [lifted, hub] = [node('g', {}, high), node('g')]
  const vertebrae: [SVGGElement, number][] = []
  const parts: Part[] = []

  // Vértebras, camada por camada, como no desenho: a crina, a mecânica, as chapas e os soquetes.
  const links = TWIST.map((share, i): Part => {
    const { c, across } = tubeAt(MIDDLES[i], bare(i))
    return {
      source: find(`[data-link="${i}"]`) ?? head,
      pose: (m, _head, _across, yaw) => ({ m, pivot: through(m, c), across: unit([m[0] * across[0] + m[2] * across[1], m[1] * across[0] + m[3] * across[1]]), deg: yaw * share }),
      holders: [],
      leaves: [],
    }
  })
  const layers = Math.max(...[...root.querySelectorAll('[data-link]')].map((el) => Number(el.getAttribute('data-layer')))) + 1
  for (let k = 0; k < layers; k++) {
    for (let i = TWIST.length - 1; i >= 0; i--) {
      const source = find(`[data-link="${i}"][data-layer="${k}"]`)
      if (!source) continue
      const holder = () => {
        const group = node('g', {}, low)
        links[i].holders.push(group)
        vertebrae.push([group, i])
        return group
      }
      if (k < CLAD) {
        // A crina e a mecânica ficam no meio do corpo; vértebras e servos são cheios e se veem de qualquer lado, e o espinho
        // de quina é uma lâmina fina.
        links[i].leaves.push(...coat(source.children, holder(), { skin: () => false, core: k === CLAD - 1 ? tubeAt(MIDDLES[i], true) : { ...tubeAt(MIDDLES[i], true), along: true, least: 0.16 } }))
        continue
      }
      const tube = tubeAt(MIDDLES[i], false)
      if (k === CLAD && !bare(i)) node('path', { fill: 'url(#sango-mid)', d: coreOf(tube) }, holder())
      const back = holder()
      links[i].leaves.push(...hidden(back, coat(source.children, back, { side: -1, tube, bare: true, skip: isSpark }), (turn) => Math.abs(turn.folded) < 2), ...coat(source.children, holder(), { tube }))
    }
  }
  parts.push(...links)

  // Cabeça, do lado de lá para o de cá, com o miolo e o raio no meio.
  const [skull, chops]: Part[] = [head, jaw].map((source) => ({ source, holders: [], leaves: [], pose: (m, top, across, yaw) => ({ m, pivot: through(top, FIT.from), across, deg: yaw, lens: true }) }))
  const layer = (part: Part) => {
    const holder = node('g', {}, high)
    part.holders.push(holder)
    return holder
  }
  const pieces = [...head.children]
  const far = pieces.filter((el) => el.querySelector('[data-far]'))
  const twins = far.map((el) => {
    const { x, y } = boxOf(el)
    return pieces.find((near) => !far.includes(near) && Math.hypot(boxOf(near).x - x + FARTHER[0], boxOf(near).y - y + FARTHER[1]) < 1.5)
  })
  // De frente, o recuo do chifre de lá some e os dois se igualam.
  const offset = (leaves: Leaf[], shift: Pt): Leaf => (turn) => {
    const k = Math.cos((turn.folded * Math.PI) / 180)
    const moved: Turned = { ...turn, warp: (x, y, z) => {
      turn.warp(x + shift[0] + FARTHER[0] * k, y + shift[1] + FARTHER[1] * k, z)
      ;[moved.x, moved.y] = [turn.x, turn.y]
    } }
    leaves.forEach((leaf) => leaf(moved))
  }
  // O miolo vem antes do lado de lá: de frente, é a bochecha de lá que o cobre.
  if (armored) skull.leaves.push(...plated(OCCIPUT, layer(skull)))
  skull.leaves.push(...plated(PALATE, layer(skull)))
  chops.leaves.push(...plated(GUM, layer(chops)))
  const beyond = layer(skull)
  // O chifre de lá escuro se apaga sobre o claro conforme a cabeça vem de frente, quando a luz é a mesma nos dois.
  twins.forEach((el) => el && skull.leaves.push(offset(coat([el], beyond, { depth: headDepth, side: -1, skin: () => false, spines: SPINES, bare: true }), [0, 0])))
  far.forEach((el) => {
    const shaded = node('g', {}, beyond)
    skull.leaves.push(offset(coat([el], shaded, { depth: (x, y) => headDepth(x - FARTHER[0], y - FARTHER[1]), side: -1, skin: () => false, spines: SPINES.map(({ root, dir }) => ({ root: [root[0] + FARTHER[0], root[1] + FARTHER[1]], dir })) }), [-FARTHER[0], -FARTHER[1]]), ({ folded }) => shaded.setAttribute('opacity', `${Math.min(1, Math.max(0, (75 - folded) / 25))}`))
  })
  const passed = (el: Element) => isSpark(el) || far.includes(el) || twins.includes(el)
  skull.leaves.push(...coat(head.children, beyond, { depth: headDepth, side: -1, skin: isSkin, spines: SPINES, flush: skullDepth, bare: true, skip: passed }))
  chops.leaves.push(...coat(jaw.children, layer(chops), { depth: jawDepth, side: -1, bare: true, skip: isSpark }))
  const isRay = (el: Element) => el.hasAttribute('data-ray')
  if (maw) skull.leaves.push(...coat(maw.children, layer(skull), { skin: () => false, skip: isRay }))
  const beams = node('g', {}, high)
  const rays = [...(maw?.children ?? [])].filter(isRay).map((el): Ray => {
    const [x, y] = (el.getAttribute('data-ray') ?? '').split(' ').map(Number)
    const beam = el.cloneNode(true) as SVGGElement
    beams.append(beam)
    return { beam, to: [x, y] }
  })
  const wall = layer(skull)
  skull.leaves.push(...napeWall(armored).flatMap((panel) => walled(panel, wall)))
  const hinge = layer(chops)
  chops.leaves.push(...HINGE.flatMap((panel) => walled(panel, hinge)))
  high.append(hub)
  if (chin) chops.leaves.push(...plated(CHIN, layer(chops)))
  chops.leaves.push(...coat(jaw.children, layer(chops), { depth: jawDepth }))
  const crown = layer(skull)
  skull.leaves.push(...crownFaces(armored).flatMap((face) => plated(face, crown)), ...SNOUT.flatMap((part) => fronted(part, crown)), ...coat(head.children, layer(skull), { depth: headDepth, skin: isSkin, spines: SPINES, flush: skullDepth, skip: (el) => far.includes(el) }))
  root.querySelectorAll('[data-solid="glare"]').forEach((el) => skull.leaves.push(...coat([el], layer(skull), { depth: el.hasAttribute('data-deep') ? headDepth : undefined, skin: () => false })))
  const places = { low, lifted, hub }
  return { low, high, rays, parts: [...parts, skull, chops], head, raise: (where) => vertebrae.forEach(([group, i]) => (i < RAISED ? places[where] : low).append(group)) }
}
/** Miolo de uma vértebra com carcaça, para não se ver através do vão das golas. */
const coreOf = ({ c: [x, y], across: [ax, ay], half }: Tube) => {
  const [w, l] = [half * 0.76, 15]
  return `M${[[-w, -l], [w, -l], [w, l], [-w, l]].map(([v, u]) => pt([x + ax * v - ay * u, y + ay * v + ax * u])).join('L')}Z`
}
const unit = ([x, y]: Pt): Pt => [x / Math.hypot(x, y), y / Math.hypot(x, y)]
/** Grupo que só entra na conta quando o giro o mostra. */
const hidden = (group: SVGGElement, leaves: Leaf[], off: (turn: Turned) => boolean): Leaf[] => [(turn) => {
  const gone = off(turn)
  group.style.display = gone ? 'none' : ''
  if (!gone) leaves.forEach((leaf) => leaf(turn))
}]

/** Graus por segundo no máximo, para a cabeça voltar ao perfil sem salto quando a mira acaba no meio. */
const FASTEST = 420

/** look: o que muda o desenho; enquanto for o mesmo, a cópia feita vale. */
type Turning = { yaw: (t: number) => number; tilt: number; armored: boolean; chin: boolean; bare: (i: number) => boolean; look: string }
/** Liga o giro ao pescoço em root, com o ângulo de cada instante do documento dado por yaw. */
export function useTurning(root: RefObject<SVGGElement | null>, spec: Turning) {
  const live = useRef({ spec, stale: true })
  useEffect(() => {
    const { spec: was, stale } = live.current
    live.current = { spec, stale: stale || was.look !== spec.look }
  })
  useEffect(() => {
    const [el, svg] = [root.current, root.current?.closest<SVGSVGElement>('svg.dragon')]
    if (!el || !svg || STILL) return
    let [frame, rig, yaw, last, place]: [number, Rig | undefined, number, number, Place] = [0, undefined, 0, svg.getCurrentTime(), 'low']
    const rest = () => {
      if (!rig) return
      rig.low.remove()
      rig.high.remove()
      rig = undefined
      place = 'low'
      el.removeAttribute('data-turning')
    }
    const tick = () => {
      frame = requestAnimationFrame(tick)
      const now = svg.getCurrentTime()
      const { yaw: yawAt, tilt } = live.current.spec
      const want = yawAt(now)
      const step = now < last || now - last > 0.4 ? Infinity : FASTEST * (now - last)
      last = now
      yaw += Math.min(step, Math.max(-step, want - yaw))
      if (Math.abs(yaw) < 0.05) return rest()
      if (live.current.stale || !rig) {
        rest()
        rig = build(el, live.current.spec)
        live.current.stale = false
      }
      if (!rig) return
      const find = (from: Element, name: string) => from.querySelector<SVGGElement>(`[data-slot="${name}"]`)
      const [slot, over, scene] = [find(el, 'low'), yaw > RAISE_AT ? find(svg, 'over') : find(el, 'high'), find(svg, 'scene')]
      if (!slot || !over || !scene) return
      if (rig.low.parentNode !== slot) slot.append(rig.low)
      if (rig.high.parentNode !== over) over.append(rig.high)
      const at = yaw > RAISE_AT ? 'lifted' : yaw < NAPE_AT ? 'hub' : 'low'
      if (at !== place) rig.raise(at)
      place = at
      el.setAttribute('data-turning', yaw.toFixed(1))
      const back = (slot.getCTM() as DOMMatrix).inverse()
      const head = matrixIn(rig.head, back)
      const across: Pt = [Math.cos((tilt * Math.PI) / 180), -Math.sin((tilt * Math.PI) / 180)]
      // Lidas todas antes de escrever: intercalar obrigaria o navegador a refazer o layout a cada parte.
      const poses = rig.parts.map(({ source }) => matrixIn(source, back))
      const aim = matrixIn(scene, back)
      rig.parts.forEach((part, i) => {
        const m = poses[i]
        const spec = part.pose(m, head, across, yaw)
        part.holders.forEach((holder) => holder.setAttribute('transform', `matrix(${m.map((v) => v.toFixed(4)).join(' ')})`))
        // Mirando, a cabeça só balança: sem mudar de ângulo, o desenho já feito serve.
        const drawn: [number, number] = [spec.deg, (Math.atan2(m[1], m[0]) * 180) / Math.PI]
        if (part.drawn?.every((v, k) => Math.abs(v - drawn[k]) < 0.1)) return
        part.drawn = drawn
        const turn = turned(spec)
        part.leaves.forEach((leaf) => leaf(turn))
      })
      // O raio vai da garganta, onde o giro a pôs, ao alvo: mede 100 no sistema dele, com a grossura da boca.
      const turn = turned({ m: head, pivot: through(head, FIT.from), across, deg: yaw, lens: true })
      turn.warp(...THROAT, 0)
      const [x, y] = through(head, [turn.x, turn.y])
      rig.rays.forEach(({ beam, to }) => {
        const [tx, ty] = through(aim, to)
        const [dx, dy] = [(tx - x) / 100, (ty - y) / 100]
        const k = FIT.scale / (Math.hypot(dx, dy) || 1)
        beam.setAttribute('transform', `matrix(${[dx, dy, -dy * k, dx * k, x, y].map((v) => v.toFixed(4)).join(' ')})`)
      })
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      rest()
    }
  }, [root])
}
