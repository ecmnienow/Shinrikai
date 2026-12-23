import { add, blob, noise, num, polar, pt, samples, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { FIRE, line, MOSS, pick, poly, ROCK, soft, strip, tufts, type Joren } from './layout'

/*
 * Os terraços de wasabi (山葵田) de Izu, regados pela mesma água da cachoeira: leitos de cascalho com uma lâmina corrente,
 * seguros por muros de pedra seca, a calha de bambu que traz a água e, no alto, a cabana de colmo com o lampião aceso.
 * Ficam atrás do abdome dela, longe e na névoa: massas calmas, com a luz só nas folhas de cima.
 */
type Step = { x: number; y: number; wall: number }
const STEPS: Step[] = [{ x: 578, y: 226, wall: 5 }, { x: 560, y: 236, wall: 6 }, { x: 540, y: 247.6, wall: 7.4 }, { x: 519, y: 261, wall: 9 }]
const END = 686
// Beira de cada degrau, em curva de nível: a ponta esquerda dá a volta e some no barranco.
const edge = ({ x, y }: Step, drop = 0) => samples(22).map((u): Pt => {
  const px = x + u ** 1.25 * (END - x)
  return [px, y + drop + Math.sin((px + y * 3) / 24) * 1.5 - 5 * Math.max(0, 1 - (px - x) / 12) ** 2]
})
const BEDS = STEPS.map((step, k) => {
  const back = k === 0 ? edge({ ...step, x: step.x + 10, y: step.y - 6 }) : edge(STEPS[k - 1], STEPS[k - 1].wall)
  return poly([...edge(step), ...back.reverse()])
})

/** Muro de pedra seca: fiadas de pedras desiguais que se travam; cada uma em um de três valores. */
const drystone = (step: Step, k: number) => {
  const rows = k < 2 ? 2 : 3
  const tall = step.wall / rows
  const face = edge(step)
  const at = (x: number) => (face.find(([px]) => px >= x) ?? face[22])[1]
  const stones = Array.from({ length: rows }, (_, row) => {
    const list: { d: string; top: string; tone: number }[] = []
    for (let x = step.x + (row % 2) * 2, s = 100 + k * 900 + row * 260; x < END; s++) {
      const w = pick(s, 0.9, 2.2) * tall
      const y = at(x + w / 2) + row * tall
      const corner = (cx: number, cy: number, i: number): Pt => [cx + (noise(s + i * 0.13) - 0.5) * tall * 0.34, cy + (noise(s + i * 0.17) - 0.5) * tall * 0.3]
      const shape = [corner(x + 0.2, y + tall * 0.3, 1), corner(x + w * 0.24, y + 0.2, 2), corner(x + w * 0.76, y + 0.1, 3), corner(x + w - 0.2, y + tall * 0.26, 4), corner(x + w - 0.3, y + tall * 0.8, 5), corner(x + w * 0.6, y + tall - 0.1, 6), corner(x + w * 0.2, y + tall - 0.2, 7)]
      list.push({ d: poly(shape), top: line(shape.slice(1, 4)), tone: Math.floor(noise(s + 0.5) * 3) })
      x += w
    }
    return list
  }).flat()
  return { body: poly([...face, ...edge(step, step.wall).reverse()]), tones: [0, 1, 2].map((t) => stones.filter((s) => s.tone === t).map((s) => s.d).join('')), tops: stones.filter((s) => s.tone > 0).map((s) => s.top).join('') }
}
const WALLS = STEPS.map(drystone)

/** Folha de wasabi: coração largo com a ponta para fora e a chanfradura onde o talo entra. */
const heart = (c: Pt, r: number, deg: number) => {
  const p = (len: number, a: number) => add(c, polar(len * r, deg + a))
  return `M${pt(p(0.3, 180))}C${pt(p(1.1, 150))} ${pt(p(1.25, 85))} ${pt(p(0.72, 48))}Q${pt(p(0.8, 20))} ${pt(p(1.15, 0))}Q${pt(p(0.8, -20))} ${pt(p(0.72, -48))}C${pt(p(1.25, -85))} ${pt(p(1.1, -150))} ${pt(p(0.3, 180))}Z`
}
// Touceiras em fileiras: folhas de baixo na sombra, as do meio e as de cima viradas para a lua.
const PLANTS = STEPS.map((step, k) => {
  const [size, depth] = [1.5 + k * 0.5, k === 0 ? 5 : STEPS[k].y - STEPS[k - 1].y - STEPS[k - 1].wall]
  const rows = [0.24, 0.7].map((v, row) => {
    const count = Math.round((END - step.x - 14) / (size * 3.3))
    return Array.from({ length: count }, (_, n) => {
      const s = 5000 + k * 700 + row * 300 + n * 3
      const x = step.x + 12 + row * 3 - v * 4 + ((n + noise(s) * 0.6) / count) * (END - step.x - 14)
      const c: Pt = [x, step.y - depth * (1 - v) + Math.sin((x + step.y * 3) / 24) * 1.5 - size * 0.7]
      const ring = (from: number, reach: number, r: number, part: number) => Array.from({ length: from }, (_, i) => {
        const a = (i / from) * 360 + noise(s + part) * 90
        const [dx, dy] = polar(size * reach, a)
        return heart(add(c, [dx * 1.2, dy * 0.6 - part * size * 0.35]), size * r * pick(s + i + part, 0.8, 1.15), a * 0.6 + 40)
      }).join('')
      return { low: ring(5, 1.1, 0.95, 0), body: ring(4, 0.8, 0.85, 1), top: ring(3, 0.5, 0.62, 2) }
    })
  }).flat()
  return { low: rows.map((r) => r.low).join(''), body: rows.map((r) => r.body).join(''), top: rows.map((r) => r.top).join('') }
})

// Água passando de um leito para o outro por cima do muro.
const SPILLS = STEPS.flatMap((step, k) => [0.16, 0.62].map((u, i): [number, number, number, number] => {
  const x = step.x + (u + noise(6000 + k * 5 + i) * 0.3) * (650 - step.x)
  return [x, step.y + Math.sin((x + step.y * 3) / 24) * 1.5, step.wall, pick(6030 + k * 5 + i, 0.6, 1.5) * (1 + k * 0.4)]
}))
const SPILL_FACES = SPILLS.map(([x, y, h, w]) => `M${num(x - w)} ${num(y - 0.6)}Q${num(x)} ${num(y - 1.2)} ${num(x + w)} ${num(y - 0.6)}L${num(x + w * 1.3)} ${num(y + h)}H${num(x - w * 1.3)}Z`).join('')
const SPILL_THREADS = [0, 1].map((part) => SPILLS.map(([x, y, h, w], k) => [-0.7, -0.1, 0.5].map((f, i) => {
  const from = y + h * pick(6060 + part * 40 + k * 3 + i, -0.05, 0.4)
  return `M${num(x + (f + part * 0.3) * w)} ${num(from)}L${num(x + (f + part * 0.3) * w * 1.3)} ${num(Math.min(y + h, from + h * 0.6))}`
}).join('')).join(''))
const SPILL_FOAM = SPILLS.map(([x, y, h, w], k) => blob([x, y + h + 0.3], w * 1.7, w * 0.36, 6100 + k * 5, 0.5)).join('')
const GLINTS = STEPS.map((step, k) => Array.from({ length: 13 }, (_, n) => {
  const [x, w] = [pick(6200 + k * 40 + n, step.x + 10, 676), pick(6220 + k * 40 + n, 2, 7)]
  return `M${num(x)} ${num(step.y - 1.4 - noise(6240 + k * 40 + n) * (3 + k) + Math.sin((x + step.y * 3) / 24) * 1.5)}h${num(w)}`
}).join('')).join('')

const BANK = `${soft([[494, 270], [520, 254], [540, 238], [562, 224], [586, 216], [620, 212], [660, 213], [690, 210]])}V272H494Z`
const PIPE = strip([[533, 212.6], [545, 215.4], [557, 217.8], [571, 220.6]], 2.4, 2)
const NODES: Pt[] = [[540, 214.4], [549, 216.4], [558, 218.4], [566, 220]]

// Cabana: parede de tábua, porta corrediça de papel e o colmo em três águas, com a cumeeira amarrada.
const [HX, HY] = [603, 214]
const ROOF = `M${HX - 5} ${HY - 7}Q${HX + 1} ${HY - 13} ${HX + 6} ${HY - 19}H${HX + 21}Q${HX + 25} ${HY - 12} ${HX + 31} ${HY - 7}Q${HX + 13} ${HY - 5} ${HX - 5} ${HY - 7}Z`
const THATCH = samples(15).map((u) => `M${num(HX + 6.4 + u * 14)} ${HY - 18.6}L${num(HX - 4 + u * 34)} ${num(HY - 7 + Math.sin(u * Math.PI))}`).join('')

export const WASABI_DEFS = (
  <>
    <linearGradient id="joren-wasabi-water" gradientUnits="userSpaceOnUse" x1="520" y1="0" x2="686" y2="0">
      <stop offset="0" stopColor="#4C5E80" />
      <stop offset=".5" stopColor="#8C9ABC" />
      <stop offset="1" stopColor="#66789C" />
    </linearGradient>
    <linearGradient id="joren-wasabi-bank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3D4A5C" />
      <stop offset="1" stopColor="#1C2730" />
    </linearGradient>
    <radialGradient id="joren-wasabi-lamp">
      <stop offset="0" stopColor={FIRE.body} stopOpacity={0.6} />
      <stop offset=".4" stopColor={FIRE.body} stopOpacity={0.18} />
      <stop offset="1" stopColor={FIRE.body} stopOpacity={0} />
    </radialGradient>
    <linearGradient id="joren-wasabi-haze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#9FA6C6" stopOpacity={0.34} />
      <stop offset="1" stopColor="#9FA6C6" stopOpacity={0.06} />
    </linearGradient>
  </>
)

const Hut = ({ lit }: { lit: boolean }) => (
  <g>
    <path d={`M${HX} ${HY}V${HY - 8}H${HX + 26}V${HY}Z`} fill="#1B1B26" />
    <path d={`M${HX + 19} ${HY}V${HY - 7}H${HX + 26}V${HY}Z`} fill="#3E4258" />
    <path d={`M${HX + 5} ${HY}V${HY - 6}H${HX + 14}V${HY}Z`} fill={lit ? '#F2B25C' : '#6E6C7C'} />
    <path d={`M${HX + 9.5} ${HY}V${HY - 6}M${HX + 5} ${HY - 3}H${HX + 14}M${HX + 7.2} ${HY}V${HY - 6}M${HX + 11.8} ${HY}V${HY - 6}`} stroke="#3A2418" strokeWidth={0.4} />
    <path d={ROOF} fill="#2F3448" />
    <path d={`M${HX + 21} ${HY - 19}Q${HX + 25} ${HY - 12} ${HX + 31} ${HY - 7}Q${HX + 22} ${HY - 6} ${HX + 16} ${HY - 5.6}L${HX + 15} ${HY - 19}Z`} fill="#6C7594" />
    <path d={THATCH} stroke="#161A28" strokeWidth={0.35} opacity={0.7} />
    <path d={`M${HX + 4.6} ${HY - 19}Q${HX + 13} ${HY - 21.6} ${HX + 22.4} ${HY - 19}L${HX + 21.6} ${HY - 17.4}H${HX + 5.4}Z`} fill="#495170" />
    <path d={`M${HX + 8} ${HY - 20.2}l-1.6 -1.8M${HX + 13} ${HY - 20.6}l-1 -2M${HX + 18} ${HY - 20.2}l1.4 -1.8`} stroke="#495170" strokeWidth={0.8} strokeLinecap="round" />
  </g>
)

export function Wasabi({ dawn }: Joren) {
  return (
    <g>
      <Still name={`joren-wasabi-${dawn}`} box={[492, 188, 194, 84]}>
        <path d={BANK} fill="url(#joren-wasabi-bank)" />
        <path d={[[504, 262], [522, 253], [538, 240.5], [556, 229]].map(([x, y], k) => tufts(x, x + 7, y, 2, 5, 71 + k * 9)).join('') + tufts(576, 684, 216, 20, 5, 83)} fill="none" stroke="#6D8480" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
        <Hut lit={!dawn} />
        {STEPS.map(({ y }, k) => (
          <g key={y}>
            <path d={BEDS[k]} fill="url(#joren-wasabi-water)" />
            <path d={WALLS[k].body} fill={ROCK.dark} />
            {WALLS[k].tones.map((d, i) => <path key={i} d={d} fill={['#262D3C', '#343E50', '#465268'][i]} />)}
            <path d={WALLS[k].tops} fill="none" stroke="#8D9DBA" strokeWidth={0.4} opacity={0.6} />
            <path d={PLANTS[k].low} fill="#13241C" />
            <path d={PLANTS[k].body} fill={MOSS.base} />
            <path d={PLANTS[k].top} fill={k > 1 ? MOSS.lit : '#6B8C62'} opacity={0.85} />
          </g>
        ))}
        <path d="M538 214L536 228M541 214.4L543.4 226M561 219L559.6 230M564 219.6L566 229" stroke="#2A2A2C" strokeWidth={1} strokeLinecap="round" />
        <path d={PIPE.body} fill="#4E5A44" />
        <path d={PIPE.lit} fill="#A3B388" />
        <path d={NODES.map(([x, y]) => `M${x} ${num(y - 1.4)}v2.6`).join('')} stroke="#2A3226" strokeWidth={0.6} />
        <path d={BANK} fill="url(#joren-wasabi-haze)" />
      </Still>
      <path d={GLINTS} fill="none" stroke="#E6EFF8" strokeWidth={0.5} strokeLinecap="round" opacity={0.6}>
        {!STILL && <animate attributeName="opacity" values="0.35;0.75;0.35" dur="3.4s" repeatCount="indefinite" />}
        {!STILL && <animateTransform attributeName="transform" type="translate" values="2 0;-2 0.3;2 0" dur="5s" repeatCount="indefinite" />}
      </path>
      <path d={SPILL_FACES + `M570.4 220.4Q573.6 221 574 226H572.4Q572 222.4 570.4 222Z`} fill="#A9C3D6" opacity={0.45} />
      {SPILL_THREADS.map((d, k) => (
        <path key={k} d={d} fill="none" stroke="#FFFFFF" strokeWidth={0.55} strokeLinecap="round" opacity={0.7}>
          {!STILL && <animate attributeName="opacity" values="0.2;0.95;0.2" dur="0.7s" begin={`${-k * 0.35}s`} repeatCount="indefinite" />}
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 -0.8;0 1.2" dur="0.7s" begin={`${-k * 0.35}s`} repeatCount="indefinite" />}
        </path>
      ))}
      <path d={SPILL_FOAM} fill="#F4FAFD" opacity={0.75} />
      {!dawn && (
        <circle cx={HX + 9.5} cy={HY - 3} r={20} fill="url(#joren-wasabi-lamp)">
          {!STILL && <animate attributeName="opacity" values="1;0.75;0.95;0.7;1" dur="4.7s" repeatCount="indefinite" />}
        </circle>
      )}
    </g>
  )
}
