import { noise, num, pt, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { billow, bole, isBare, layer, LEAF, marks, mass, ramify, twig, type Habit, type Limb, type Mark, type Species } from './leafage'
import { BARK, inks } from './Forest'
import { airy, PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'
import { DRAW } from './species'
import { face, fringe, lenticels, loose } from './sprigs'

/**
 * As árvores inteiras dos lados do pátio. Nas folhosas a copa nasce da ramagem: cada massa de folhas fica na ponta de
 * um galho, e é daí que saem os vãos de céu entre elas e as pernadas à vista por baixo.
 */
type Lobe = { at: Pt; rx: number; ry: number; seed: number; tilt: number }
type Port = Habit & { bole: number; stems: number[]; girth: number; lobe: [number, number]; mark: Mark; flat: boolean; leaves: number }
const PORT: Partial<Record<Species, Port>> = {
  // Kashi: tronco curto, copa cheia e alta.
  kashi: { bole: 0.24, stems: [-112, -84, -62], girth: 0.032, fork: [3, 4, 3], spread: 84, level: 0.05, ratio: 0.7, wander: 0.22, lobe: [0.08, 0.066], mark: 'dash', flat: false, leaves: 26 },
  shii: { bole: 0.24, stems: [-120, -92, -58], girth: 0.036, fork: [3, 3, 2], spread: 88, level: 0.1, ratio: 0.7, wander: 0.24, lobe: [0.1, 0.075], mark: 'dash', flat: false, leaves: 26 },
  konara: { bole: 0.3, stems: [-104, -76], girth: 0.028, fork: [3, 3, 2], spread: 70, level: 0.02, ratio: 0.74, wander: 0.26, lobe: [0.09, 0.08], mark: 'dash', flat: false, leaves: 22 },
  // Yamazakura: forquilha baixa e galhos longos que se deitam.
  sakura: { bole: 0.25, stems: [-128, -92, -56], girth: 0.03, fork: [3, 4, 3], spread: 104, level: 0.22, ratio: 0.72, wander: 0.4, lobe: [0.076, 0.05], mark: 'dot', flat: false, leaves: 30 },
  // Iroha-momiji: vários troncos finos e a folhagem em camadas.
  maple: { bole: 0.2, stems: [-126, -98, -58], girth: 0.022, fork: [3, 4, 3], spread: 92, level: 0.3, ratio: 0.76, wander: 0.36, lobe: [0.088, 0.024], mark: 'star', flat: true, leaves: 40 },
}

/** Massas da copa em andares, de trás (alto) para a frente (baixo): cada andar cobre a sombra do anterior. */
function Lobes({ s, lobes, leaf, far, mark, flat, leaves, tint, slices = 7 }: { s: Season; lobes: Lobe[]; leaf: string; far: number; mark: Mark; flat: boolean; leaves: number; tint?: string; slices?: number }) {
  const sorted = [...lobes].sort((a, b) => a.at[1] - b.at[1])
  const xs = lobes.map((l) => l.at[0])
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  const size = Math.max(0.9, lobes[0].rx * (flat ? 0.06 : 0.075))
  // A folha do bordo é de pontas finas: traço mais delgado que o das outras.
  const pen = size * (mark === 'star' ? 0.5 : 1)
  // Em flor a cerejeira é uma nuvem de pontos, e o bordo, de estrelas; as outras copas são feitas de raminhos.
  const leafy = mark === 'dash' || (mark === 'dot' && s !== 0)
  const blade = lobes[0].rx * 0.3
  const cap = (l: Lobe, dx: number, dy: number, k: number, n: number) => {
    const c: Pt = [l.at[0] + dx * l.rx, l.at[1] + dy * l.ry]
    return flat ? layer(c, l.rx * k, l.ry * k, l.seed + k * 9, l.tilt, n - 2) : billow(c, l.rx * k, l.ry * k, l.seed + k * 9, n)
  }
  return (
    <g strokeLinecap="round">
      {Array.from({ length: slices }, (_, j) => {
        const group = sorted.slice(Math.floor((j * sorted.length) / slices), Math.floor(((j + 1) * sorted.length) / slices))
        const sunny = group.filter((l) => (l.at[0] - x0) / (x1 - x0) + noise(l.seed) * 0.4 < 0.98 - j * 0.05)
        const ink = inks(mark === 'dot' && s === 0 ? leaf : shade(leaf, 1.06 - j * 0.032), s, far)
        const scatter = (from: number, n: number, dy: number) => group.map((l) => marks(mark, [l.at[0], l.at[1] + dy * l.ry], l.rx, l.ry, l.seed + from, n, size)).join('')
        return (
          <g key={j}>
            <path d={group.map((l) => (flat ? layer([l.at[0] + l.rx * 0.04, l.at[1] + l.ry * 0.7], l.rx * 1.05, l.ry * 1.3, l.seed, l.tilt, 8) : mass([l.at[0] + l.rx * 0.08, l.at[1] + l.ry * 0.16], l.rx * 1.08, l.ry * 1.06, l.seed, 11))).join('')} fill={ink.dark} />
            {leafy ? <path d={group.map((l) => fringe(l, -20, 200, 9, blade, 1)).join('')} fill={ink.dark} /> : <path d={scatter(40, leaves, 0.25)} fill="none" stroke={ink.dark} strokeWidth={num(pen * 1.3)} />}
            <path d={group.map((l) => cap(l, -0.02, -0.04, 0.98, 9)).join('') + (leafy ? group.map((l) => fringe(l, 10, 330, 9, blade * 0.9, 0.86)).join('') : '')} fill={ink.mid} />
            <path d={sunny.map((l) => cap(l, -0.14, -0.24, 0.72, 8)).join('')} fill={ink.lit} />
            <path d={sunny.map((l) => cap(l, -0.3, -0.52, 0.42, 6)).join('')} fill={ink.rim} />
            {leafy && <path d={group.map((l) => face(l, 0.05, 0.16, 0.75, 3, blade * 0.9)).join('')} fill={ink.dark} opacity="0.55" />}
            {tint && <path d={group.filter((l) => noise(l.seed + 4) < 0.6).map((l) => face(l, 0.1, 0, 0.8, 5, blade)).join('')} fill={airy(j % 2 ? tint : mix(tint, leaf, 0.4), s, far)} />}
            {leafy ? <path d={group.map((l) => face(l, -0.08, -0.12, 0.8, 5, blade * 0.85)).join('')} fill={ink.lit} /> : <path d={scatter(140, Math.round(leaves * 0.6), -0.05)} fill="none" stroke={ink.lit} strokeWidth={num(pen * 1.1)} />}
            {leafy ? <path d={sunny.map((l) => face(l, -0.32, -0.42, 0.55, 4, blade * 0.8)).join('')} fill={ink.rim} /> : <path d={sunny.map((l) => marks(mark, [l.at[0] - l.rx * 0.2, l.at[1] - l.ry * 0.35], l.rx * 0.8, l.ry * 0.7, l.seed + 240, Math.round(leaves * 0.5), size)).join('')} fill="none" stroke={ink.rim} strokeWidth={num(pen)} />}
            {s === 3 && (
              <>
                <path d={group.map((l) => cap(l, -0.06, -0.34, 0.84, 8)).join('')} fill={mix(SNOW_SHADE, PALETTE.air[3], far)} />
                <path d={group.map((l) => cap(l, -0.12, -0.46, 0.74, 7)).join('')} fill={SNOW} />
              </>
            )}
          </g>
        )
      })}
    </g>
  )
}

/** Copa solta, sem tronco: n massas espalhadas na elipse. */
export function Canopy({ s, at: [x, y], rx, ry, seed, leaf, far = 0, n = 26 }: { s: Season; at: Pt; rx: number; ry: number; seed: number; leaf: string; far?: number; n?: number }) {
  const size = 1.15 / Math.sqrt(n)
  const lobes = Array.from({ length: n }, (_, k): Lobe => {
    const [a, d] = [k * 2.4 + noise(seed) * 6, Math.sqrt((k + 0.5) / n) * 0.84]
    const r = size * (0.8 + noise(seed + k * 3) * 0.5)
    return { at: [x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry], rx: r * rx, ry: r * ry, seed: seed + k * 17, tilt: 0 }
  })
  return <Lobes s={s} lobes={lobes} leaf={leaf} far={far} mark="dash" flat={false} leaves={20} />
}

/** Tronco e pernadas com a face do sol, a sombra à direita, o musgo do pé e, no inverno, a neve no dorso dos galhos. */
function Wood({ s, limbs, foot: [x, y], h, girth, bark, far, cherry }: { cherry: boolean; s: Season; limbs: Limb[]; foot: Pt; h: number; girth: number; bark: string; far: number }) {
  const g = h * girth
  const width = (lvl: number) => g * 0.62 ** lvl
  const thick = limbs.filter((l) => l.lvl < 3)
  const side = (l: Limb, k: number): Limb => {
    const off = width(l.lvl) * k
    return { ...l, from: [l.from[0] + off, l.from[1]], mid: [l.mid[0] + off, l.mid[1]], to: [l.to[0] + off * 0.6, l.to[1]] }
  }
  const roots = [-1.9, -0.9, 0.8, 2].map((k) => `M${pt([x + k * g, y + 3])}Q${pt([x + k * g * 0.45, y - g * 0.3])} ${pt([x + k * g * 0.3, y - g * 2.2])}L${pt([x, y - g * 2])}L${pt([x + k * g * 0.3, y + 2])}Z`).join('')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={roots + thick.map((l) => bole(l, width(l.lvl), width(l.lvl) * 0.66)).join('')} fill={bark} />
      <path d={thick.filter((l) => l.lvl < 2).map((l) => bole(side(l, 0.5), width(l.lvl) * 0.42, width(l.lvl) * 0.25)).join('')} fill={shade(bark, 0.7)} />
      <path d={thick.filter((l) => l.lvl < 2).map((l) => bole(side(l, -0.55), width(l.lvl) * 0.2, width(l.lvl) * 0.12)).join('')} fill={mix(bark, PALETTE.light[s], 0.34)} />
      {cherry && (
        <>
          <path d={lenticels(limbs, width, 91)} stroke={shade(bark, 0.72)} strokeWidth={num(g * 0.12)} />
          <path d={lenticels(limbs, width, 173)} stroke={mix(bark, '#D8B8A0', 0.28)} strokeWidth={num(g * 0.08)} />
        </>
      )}
      <path d={limbs.filter((l) => l.lvl === 3).map(twig).join('')} stroke={bark} strokeWidth={num(width(3) * 1.2)} />
      <path d={marks('dash', [x - g * 0.3, y - g * 1.4], g * 0.9, g * 2, 77, 26, g * 0.14)} stroke={airy(PALETTE.moss[s], s, far)} strokeWidth={num(g * 0.18)} opacity="0.7" />
    </g>
  )
}

const grownLimbs = ([x, y]: Pt, h: number, port: Port, seed: number, extra: number[] = []) => {
  const base = y - h * port.bole
  const root: Limb = { from: [x, y], mid: [x - h * 0.02 + (noise(seed) - 0.5) * h * 0.05, y - h * port.bole * 0.5], to: [x + (noise(seed + 1) - 0.5) * h * 0.06, base], deg: -90, len: h * port.bole, lvl: 0, seed }
  const habit = { ...port, fork: [0, ...port.fork.slice(1), ...extra] }
  return [root, ...port.stems.flatMap((deg, k) => ramify([root.to[0], base + h * 0.02], deg + (noise(seed + k * 5) - 0.5) * 12, h * 0.27, habit, seed + k * 37 + 2, 1))]
}

function Bare({ s, limbs, bark, h, far }: { s: Season; limbs: Limb[]; bark: string; h: number; far: number }) {
  const fine = limbs.filter((l) => l.lvl > 3)
  const lift = (l: Limb, d: number): Limb => ({ ...l, from: [l.from[0], l.from[1] - d], mid: [l.mid[0], l.mid[1] - d], to: [l.to[0], l.to[1] - d] })
  return (
    <g fill="none" strokeLinecap="round">
      <path d={fine.filter((l) => l.lvl === 4).map(twig).join('')} stroke={bark} strokeWidth={num(h * 0.0052)} />
      <path d={fine.filter((l) => l.lvl > 4).map(twig).join('')} stroke={mix(bark, PALETTE.air[s], 0.2 + far)} strokeWidth={num(h * 0.003)} />
      {[1, 2, 3].map((lvl) => <path key={lvl} d={limbs.filter((l) => l.lvl === lvl).map((l) => twig(lift(l, h * 0.026 * 0.6 ** lvl))).join('')} stroke={SNOW} strokeWidth={num(h * 0.02 * 0.62 ** lvl)} />)}
      <path d={fine.filter((_, k) => k % 3 === 0).map((l) => twig(lift(l, h * 0.003))).join('')} stroke={SNOW} strokeWidth={num(h * 0.003)} opacity="0.8" />
    </g>
  )
}

/** Árvore inteira, do pé à copa; h é a altura e far, quanto o ar a apaga. */
export function Tree({ s, foot, h, seed, sp, far = 0 }: { s: Season; foot: Pt; h: number; seed: number; sp: Species; far?: number }) {
  const bark = airy(shade((BARK[sp] ?? PALETTE.trunk)[s], 0.92), s, far)
  const port = PORT[sp === 'gold' ? 'maple' : sp]
  if (!port) return <Whole s={s} foot={foot} h={h} seed={seed} sp={sp} far={far} bark={bark} />
  const bare = isBare(sp, s)
  const limbs = grownLimbs(foot, h, port, seed, bare ? [3, 2] : [])
  const wood = <Wood s={s} limbs={limbs} foot={foot} h={h} girth={port.girth} bark={bark} far={far} cherry={sp === 'sakura'} />
  if (bare) return <g>{wood}<Bare s={s} limbs={limbs} bark={bark} h={h} far={far} /></g>
  // Galhos sem folhagem são os vãos: entre as camadas do bordo, e na cerejeira, que em novembro já perdeu parte da folha.
  const kept = port.flat ? 0.72 : sp === 'sakura' && s === 2 ? 0.7 : 1
  const lobes = limbs.filter((l) => l.lvl >= 2 && noise(l.seed + 8) < kept).map((l): Lobe => {
    const k = (l.lvl === 3 ? 1 : 0.86) * (0.8 + noise(l.seed) * 0.45)
    return { at: [l.to[0], l.to[1] - h * 0.02], rx: h * port.lobe[0] * k, ry: h * port.lobe[1] * k, seed: l.seed, tilt: ((l.to[0] - foot[0]) / h) * 0.6 + (noise(l.seed + 2) - 0.5) * 0.3 }
  })
  const autumn = s === 2 && sp === 'sakura'
  return (
    <g>
      {wood}
      <Lobes s={s} lobes={lobes} leaf={LEAF[sp][s]} far={far} mark={port.mark} flat={port.flat} leaves={port.leaves} tint={autumn ? '#EDB04A' : undefined} />
      {autumn && <path d={loose(lobes, h, h * 0.02)} fill={LEAF.gold[2]} />}
    </g>
  )
}

/** Conífera, akamatsu ou bambu de perto: o desenho da mata no maior nível de detalhe. */
function Whole({ s, foot, h, seed, sp, far, bark }: { s: Season; foot: Pt; h: number; seed: number; sp: Species; far: number; bark: string }) {
  const r = h / 3.6
  const p = DRAW[sp](foot, r, seed, 3)
  const ink = inks(LEAF[sp][s], s, far)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={p.stem} fill={bark} />
      <path d={p.wood} stroke={bark} strokeWidth={num(r * 0.05)} />
      <path d={p.dark} fill={ink.dark} />
      <path d={p.mid} fill={ink.mid} />
      <path d={p.lit} fill={ink.lit} />
      <path d={p.rim} fill={ink.rim} />
      <path d={p.leaf} stroke={ink.rim} strokeWidth={num(r * 0.03)} />
      {s === 3 && <path d={p.snow} fill={SNOW} />}
    </g>
  )
}
