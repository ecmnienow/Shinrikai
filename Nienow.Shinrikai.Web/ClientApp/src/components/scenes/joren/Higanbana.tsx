import { add, angleOf, at, noise, num, polar, pt, samples, type Pt } from '../../battle/art'
import { MAPLE, pick, poly, strip, tufts, type Joren } from './layout'
import { light, moonward } from './near'

/*
 * Higanbana, o lírio-aranha do equinócio, que se planta em volta dos túmulos: haste nua, sem folha, e no alto uma roda de
 * flores de tépalas finas que se dobram para trás, com os estames compridos em arco. Três moitas; a cada faixa mais hastes
 * são pisoteadas e tombam em volta do pé (classe .joro-lily, no Jorogumo.css), murchas, com as pétalas soltas no chão.
 */

/** Tépala: lança estreita que sai reta, ondula e volta sobre si; o miolo mais aceso do lado da luz. */
const tepal = (from: Pt, deg: number, len: number, curl: number, seed: number) => {
  const bend = add(from, polar(len, deg + curl * 0.16))
  const c: Pt[] = [from, add(from, polar(len * 0.6, deg - curl * 0.1)), add(bend, polar(len * 0.3, deg)), add(bend, polar(len * 0.42, deg + curl))]
  const ripple = (t: number, side: number) => {
    const p = at(c, t)
    const [a, b] = [at(c, t - 0.02), at(c, t + 0.02)]
    const d = angleOf(a, b)
    return add(p, polar(side * len * 0.058 * Math.sin(Math.PI * (0.16 + t * 0.8)) * (1 + 0.4 * Math.sin(t * 24 + seed + side)), d + 90))
  }
  const ts = [0.12, 0.28, 0.44, 0.6, 0.76, 0.9]
  return { body: poly([from, ...ts.map((t) => ripple(t, 1)), c[3], ...ts.map((t) => ripple(t, -1)).reverse()]), vein: `M${pt(at(c, 0.14))}Q${pt(at(c, 0.62))} ${pt(at(c, 0.94))}` }
}

type Head = { back: string; front: string; lit: string; stamens: string; anthers: string }
/** A umbela: florzinhas em roda a partir do alto da haste, as de trás escuras; cada uma com tépalas e estames. */
const umbel = (r: number, florets: number, seed: number, side: number): Head => {
  const head: Head = { back: '', front: '', lit: '', stamens: '', anthers: '' }
  samples(florets - 1).forEach((u, n) => {
    const dir = -192 + u * 204 + (noise(seed + n) - 0.5) * 16
    const base = polar(r * 0.16, dir)
    // As do meio vêm de frente (encurtadas); as da beirada, de lado.
    const front = n % 2 === 1
    ;[-56, -26, 4, 32, 60].forEach((d, k) => {
      const t = tepal(base, dir + d * (front ? 1.25 : 0.9), r * pick(seed + n * 9 + k, 0.72, 0.98) * (front ? 0.78 : 1), (d < 0 ? -1 : 1) * pick(seed + n * 9 + k + 40, 95, 150), seed + n + k)
      head[front ? 'front' : 'back'] += t.body
      if (Math.sign(Math.cos(((dir + d) * Math.PI) / 180)) === side && k % 2 === 0) head.lit += t.vein
    })
    ;[-30, -4, 22].forEach((d, k) => {
      const reach = r * pick(seed + n * 7 + k + 80, 1.35, 1.75)
      const a = dir + d
      // O estame sai com a flor e o peso da curva o leva para cima.
      const tip = add(add(base, polar(reach, a)), [0, -reach * 0.2])
      head.stamens += `M${pt(base)}Q${pt(add(add(base, polar(reach * 0.72, a)), [0, reach * 0.18]))} ${pt(tip)}`
      head.anthers += `M${pt(add(tip, [-0.5, 0.2]))}l1 -.5`
    })
  })
  return head
}

type Stem = { x: number; y: number; h: number; r: number; lean: number; breaks: number; seed: number; bud?: boolean }
// breaks: a faixa de dano em que a haste é pisoteada. A moita da direita cai primeiro, depois a pequena, e a da esquerda por último.
const STEMS: Stem[] = ([
  { x: 618, y: 299, h: 33, r: 7.6, lean: -4, breaks: 2 }, { x: 640, y: 304, h: 42, r: 9, lean: 3, breaks: 3 }, { x: 629, y: 302, h: 24, r: 5, lean: -1, breaks: 2, bud: true }, { x: 654, y: 303, h: 30, r: 7.4, lean: 6, breaks: 4 },
  { x: 538, y: 278, h: 19, r: 4.6, lean: -2, breaks: 3 }, { x: 545, y: 279, h: 23, r: 5, lean: 2, breaks: 2 }, { x: 551, y: 278, h: 15, r: 4, lean: 3, breaks: 3 },
  { x: 70, y: 303, h: 34, r: 8, lean: -5, breaks: 4 }, { x: 84, y: 307, h: 46, r: 9.6, lean: -2, breaks: 3 }, { x: 98, y: 305, h: 38, r: 8.6, lean: 2, breaks: 4 }, { x: 92, y: 308, h: 22, r: 5, lean: 1, breaks: 4, bud: true }, { x: 112, y: 302, h: 30, r: 7.4, lean: 6, breaks: 2 }, { x: 121, y: 304, h: 19, r: 4.6, lean: 5, breaks: 3, bud: true },
] satisfies Omit<Stem, 'seed'>[]).map((s, k) => ({ ...s, seed: 100 + k * 61 }))

const BLOOMS = STEMS.map(({ x, y, h, r, lean, seed, bud }) => {
  const top: Pt = [x + lean, y - h]
  const stalk = strip([[x, y + 0.6], [x - lean * 0.4, y - h * 0.4], [x + lean * 0.6, y - h * 0.75], top], r * 0.2, r * 0.13)
  return { top, stalk, head: bud ? null : umbel(r, 6, seed, moonward(x)) }
})
/** Botão: a espata aberta e as flores ainda fechadas, em fuso, com a ponta vermelha. */
const Bud = ({ r, rim }: { r: number; rim: string }) => (
  <g>
    <path d={[-58, -112, -152, -88, -30].map((a, k) => {
      const [m, z] = [polar(r * 0.7, a), polar(r * pick(k + 60, 1.1, 1.5), a)]
      return `M0 0Q${pt(add(m, polar(r * 0.26, a - 90)))} ${pt(z)}Q${pt(add(m, polar(r * 0.26, a + 90)))} 0 0Z`
    }).join('')} fill={MAPLE.base} />
    <path d={[-58, -88, -30].map((a) => `M0 0L${pt(polar(r * 1.1, a))}`).join('')} stroke="#F0563E" strokeWidth={0.5} />
    <path d={`M0 0.8Q${num(-r * 0.5)} ${num(-r * 0.1)} ${num(-r * 0.62)} ${num(-r * 0.7)}Q${num(-r * 0.1)} ${num(-r * 0.4)} 0 0.8Q${num(r * 0.5)} 0 ${num(r * 0.7)} ${num(-r * 0.5)}Q${num(r * 0.1)} ${num(-r * 0.3)} 0 0.8Z`} fill="#6C6A4A" stroke={rim} strokeWidth={0.25} />
  </g>
)

// Pétalas soltas em volta da haste tombada, do lado para onde ela caiu.
const PETALS = STEMS.map(({ x, y, r, seed, lean }) => {
  const dir = lean < 0 ? -1 : 1
  return Array.from({ length: 6 }, (_, k) => {
    const from: Pt = [x + dir * pick(seed + k, 2, 40), y + pick(seed + k + 10, -2, 5)]
    const [a, len] = [noise(seed + k + 20) * 360, r * pick(seed + k + 30, 0.3, 0.6)]
    const [x1, y1] = polar(len, a)
    return `M${pt(from)}q${num(x1 * 0.5 - y1 * 0.3)} ${num((y1 * 0.5 + x1 * 0.3) * 0.5)} ${num(x1)} ${num(y1 * 0.4)}q${num(-x1 * 0.4 - y1 * 0.1)} ${num((-y1 * 0.4) * 0.5)} ${num(-x1)} ${num(-y1 * 0.4)}Z`
  }).join('')
})
// Capim no pé de cada haste, para ela não sair do nada.
const FEET = STEMS.map(({ x, y, h, seed }) => tufts(x - h * 0.16, x + h * 0.16, y + 1.4, 3, h * 0.2 + 1.4, seed + 900)).join('')

export const Higanbana = ({ s, dawn }: Joren) => {
  const { rim } = light(dawn)
  return (
    <g>
      {STEMS.map(({ x, breaks }, k) => s >= breaks && <path key={x} className="joro-petals" d={PETALS[k]} fill={MAPLE.base} />)}
      {STEMS.map(({ x, y, r, lean, breaks }, k) => {
        const [{ top, stalk, head }, crushed] = [BLOOMS[k], s >= breaks]
        return (
          <g key={x} className="joro-lily" style={{ transformOrigin: `${x}px ${y}px`, rotate: crushed ? `${(lean < 0 ? -1 : 1) * (84 + (k % 3) * 5)}deg` : '0deg' }}>
            <path d={stalk.body} fill={crushed ? '#3E3B26' : '#2C4630'} />
            <path d={stalk.lit} fill={crushed ? '#6E6644' : dawn ? '#C9B070' : '#8FB08C'} />
            <g transform={`translate(${pt(top)})`}>
              {head == null ? <Bud r={r} rim={rim} /> : (
                <>
                  <circle r={r * 0.16} fill={crushed ? '#33301F' : '#4A3A28'} />
                  <path d={head.back} fill={crushed ? '#4A1018' : '#A3142A'} />
                  <path d={head.stamens} fill="none" stroke={crushed ? '#6E2028' : '#E2354A'} strokeWidth={r * 0.045} />
                  <path d={head.front} fill={crushed ? '#6A1620' : '#CE1B32'} />
                  <path d={head.lit} fill="none" stroke={crushed ? '#8A3038' : dawn ? '#FFB27A' : '#FF7C86'} strokeWidth={r * 0.05} strokeLinecap="round" />
                  <path d={head.anthers} stroke={crushed ? '#7A5A3A' : '#F2C98A'} strokeWidth={r * 0.08} />
                </>
              )}
            </g>
          </g>
        )
      })}
      <path d={FEET} fill="none" stroke={dawn ? '#4A4A2C' : '#22342B'} strokeWidth={0.8} strokeLinecap="round" />
    </g>
  )
}
export const LILY_DEFS = null
