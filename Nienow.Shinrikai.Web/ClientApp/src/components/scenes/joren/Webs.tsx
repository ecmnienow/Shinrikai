import { add, num, polar, pt, steadyLoops, type Pt } from '../../battle/art'
import type { DragonEvent } from '../../monsters/Dragon'
import { Still } from '../Still'
import { orb, pick, type Joren } from './layout'
import { light, moonward, thread } from './near'

/*
 * As teias que ela deixou pela clareira: entre os dois cedros, nos paredões e no canto do cedro grande. A cada faixa uma se
 * rasga, na ordem da lista (torn), e no ataque dela todas tremem (.joren-attack .joren-web, no JorenFalls.css).
 */
type Web = { c: Pt; r: number; seed: number; anchors: Pt[]; prey?: [number, number, number] }
const WEBS: Web[] = [
  { c: [612, 150], r: 17, seed: 614, anchors: [[598, 118], [633, 122], [597, 178], [634, 184], [600, 150]], prey: [5, 6, 30] },
  { c: [190, 70], r: 18, seed: 190, anchors: [[166, 44], [205, 42], [168, 98], [206, 100]] },
  { c: [44, 104], r: 18, seed: 44, anchors: [[20, 76], [68, 80], [18, 128], [72, 130]], prey: [-6, 5, -20] },
  { c: [668, 228], r: 14, seed: 664, anchors: [[660, 204], [684, 208], [661, 252], [684, 250]] },
]
const SPOKES = 18
// Rasgada, sobra um leque preso ao alto; o resto cai em fios do centro e em farrapos que pendem dos raios.
const SPUN = WEBS.map(({ c, r, seed, anchors }, k) => {
  const make = (kept?: (j: number) => boolean) => {
    const [outer, inner] = [orb(c, r, seed, SPOKES, kept), orb(c, r * 0.945, seed, SPOKES, kept)]
    return { rays: outer.rays, rings: outer.rings + inner.rings, dew: outer.rings, loose: outer.loose }
  }
  const first = 9 + (k % 3)
  const rags = [0, 1, 2, 3, 4].map((n) => {
    const p = add(c, polar(r * pick(seed + n, 0.4, 1), 190 + n * 34))
    return `M${pt(p)}q${num(pick(seed + n + 9, -3, 3))} ${num(r * 0.3)} ${num(pick(seed + n + 19, -2, 2))} ${num(r * pick(seed + n + 29, 0.4, 0.9))}`
  }).join('')
  return {
    whole: make(),
    torn: make((j) => j % SPOKES >= first && j % SPOKES <= first + 6),
    rags,
    frame: anchors.map((a) => thread(add(c, [(a[0] - c[0]) * 0.3, (a[1] - c[1]) * 0.3]), a, 1.4)).join('') + thread(add(anchors[0], [(c[0] - anchors[0][0]) * 0.3, (c[1] - anchors[0][1]) * 0.3]), add(anchors[1], [(c[0] - anchors[1][0]) * 0.3, (c[1] - anchors[1][1]) * 0.3]), 2),
    snapped: anchors.slice(2).map((a, n) => `M${pt(a)}q${num(moonward(a[0]) * -1.4)} 6 ${num(pick(seed + n + 60, -3, 3))} ${num(pick(seed + n + 70, 9, 17))}`).join(''),
  }
})


/** A presa embrulhada: uma mariposa que ainda mostra a ponta da asa e as antenas. */
const Prey = ({ at: [x, y, turn], rim }: { at: [number, number, number]; rim: string }) => (
  <g transform={`translate(${num(x)} ${num(y)}) rotate(${turn})`}>
    <path d="M0.8 -1.6L5.6 -3.8Q6 -0.8 3.6 1L1 1Z" fill="#6E5A58" />
    <path d="M1 -1.2L5 -3M1.2 -0.2L4.8 -1.2" stroke="#B9A294" strokeWidth={0.3} />
    <path d="M-1.9 -2.4C-1.4 -4.2 1.4 -4.2 1.9 -2.4C2.6 0 1.8 3.4 0 4.6C-1.8 3.4 -2.6 0 -1.9 -2.4Z" fill="#8F8C9C" />
    <path d="M0.4 -3.7C1.4 -3.6 1.8 -2.8 1.9 -2.4C2.6 0 1.8 3.4 0 4.6C1 2 1.2 -1.4 0.4 -3.7Z" fill="#EDE6D2" />
    <path d="M-2 -2L2.1 -1M-2.2 -0.2L2.2 0.9M-1.9 1.6L1.8 2.4M-1.4 3.2L1.2 3.4M2 -2.2L-2.1 0.8" stroke="#55536A" strokeWidth={0.35} />
    <path d="M-0.6 -3.9Q-1.6 -5.6 -2.8 -5.4M0.4 -3.9Q1 -5.6 2.2 -6" fill="none" stroke={rim} strokeWidth={0.3} />
  </g>
)

export function Webs({ torn, dawn, event }: Joren & { event: DragonEvent | null }) {
  const { rim, silk } = light(dawn)
  return (
    <g key={event?.id} ref={steadyLoops} className={event ? `joren-${event.kind}` : undefined}>
      <g className="joren-web">
        <Still name={`joren-webs-${torn}-${dawn}`} box={[10, 36, 674, 226]}>
          {WEBS.map(({ c: [x, y], prey }, k) => {
            const [{ whole, torn: ripped, rags, frame, snapped }, broken] = [SPUN[k], k < torn]
            const web = broken ? ripped : whole
            return (
              <g key={x} fill="none" stroke={silk} strokeLinecap="round">
                <path d={broken ? snapped : frame} strokeWidth={0.45} opacity={0.6} />
                <path d={web.rings} strokeWidth={0.32} opacity={dawn ? 0.85 : 0.62} />
                <path d={web.rays} strokeWidth={0.42} opacity={0.85} />
                {broken && <path d={web.loose + rags} strokeWidth={0.4} opacity={0.75} />}
                {/* Orvalho: traço de comprimento zero com ponta redonda vira uma fileira de gotas sobre o fio. */}
                <path d={web.dew} stroke={dawn ? '#FFF6E0' : '#E6EEFC'} strokeWidth={dawn ? 0.9 : 0.7} strokeDasharray="0 3.1" opacity={dawn ? 1 : 0.75} />
                {/* Na alvorada o orvalho desce pelos fios rasgados e cada gota pega o sol. */}
                {dawn && <path d={web.loose + rags + snapped} stroke="#FFFBEA" strokeWidth={1.1} strokeDasharray="0 2.7" />}
                {prey && !broken && <g stroke="none"><Prey at={[x + prey[0], y + prey[1], prey[2]]} rim={rim} /></g>}
              </g>
            )
          })}
        </Still>
        {WEBS.map(({ c: [x, y], r }, k) => (
          <g key={x} className="joro-dew" style={{ animationDelay: `${-k * 0.8}s` }}>
            <path d={`M${num(x + r * 0.3)} ${num(y - r * 0.5 - 2.6)}l0.5 2.1l2.1 0.5l-2.1 0.5l-0.5 2.1l-0.5 -2.1l-2.1 -0.5l2.1 -0.5Z`} fill={dawn ? '#FFF0C8' : '#FFFDF2'} />
          </g>
        ))}
      </g>
    </g>
  )
}
export const WEB_DEFS = null
