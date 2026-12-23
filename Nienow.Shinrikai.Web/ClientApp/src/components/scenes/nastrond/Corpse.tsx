import { useContext } from 'react'
import { add, Censored, dist, noise, num, polar, pt, taper, type Pt } from '../../battle/art'
import { BLOOD, FLESH } from './layout'

/*
 * Os mortos de Náströnd. Cada corpo sai de uma pose (ângulos do SVG: 0 para a direita, 90 para baixo) já nas coordenadas da
 * cena, com cada material num traço só: assim um monte de vinte mortos tem os mesmos nós de um. O osso, a pele e o pano
 * são a versão censurada; a carne (raw, hole, gut, blood) entra por cima na outra.
 */
export type Pose = { spine: number; head: number; arms: [Pt, Pt]; legs: [Pt, Pt] }
/** Estrago: barriga aberta, peito sem pele, membro roído até o osso (0 e 1 os braços, 2 e 3 as pernas) ou arrancado. */
export type Harm = { belly?: boolean; chest?: boolean; bare?: number[]; torn?: number[]; headless?: boolean }

export const POSES = {
  // Pelo pescoço, pelos dois pés, por um pé só, e pelo pulso.
  noose: { spine: -90, head: -48, arms: [[98, 92], [80, 86]], legs: [[94, 98], [84, 92]] },
  noose2: { spine: -86, head: -140, arms: [[104, 84], [84, 96]], legs: [[90, 100], [80, 84]] },
  heels: { spine: 90, head: 98, arms: [[104, 82], [74, 98]], legs: [[-94, -88], [-84, -92]] },
  ankle: { spine: 84, head: 70, arms: [[112, 96], [60, 84]], legs: [[-92, -90], [-34, 74]] },
  wrist: { spine: -98, head: -60, arms: [[-84, -90], [110, 88]], legs: [[88, 98], [76, 92]] },
  // De bruços e de costas na água ou no chão.
  prone: { spine: 176, head: 168, arms: [[150, 172], [205, 188]], legs: [[4, -4], [-8, 6]] },
  supine: { spine: -4, head: 24, arms: [[62, 20], [-160, 150]], legs: [[176, 184], [-164, 168]] },
  // Largados num monte.
  heapA: { spine: 200, head: 150, arms: [[120, 70], [160, 110]], legs: [[-10, 50], [24, 96]] },
  heapB: { spine: -28, head: 40, arms: [[88, 60], [20, 74]], legs: [[150, 100], [190, 130]] },
  heapC: { spine: 118, head: 98, arms: [[140, 96], [70, 100]], legs: [[-40, 30], [-20, 60]] },
  heapD: { spine: -150, head: -100, arms: [[60, 100], [150, 84]], legs: [[20, 80], [-4, 40]] },
  // Sentado contra alguma coisa; ajoelhado; empalado, dobrado para trás.
  slump: { spine: -80, head: 20, arms: [[104, 60], [76, 40]], legs: [[8, 14], [-26, 74]] },
  kneel: { spine: -70, head: -20, arms: [[70, 20], [96, 40]], legs: [[70, 178], [84, 184]] },
  pierced: { spine: 208, head: 142, arms: [[118, 96], [80, 92]], legs: [[34, 78], [18, 92]] },
  // Vadeando, da cintura para cima: curvado, de braço erguido e clamando.
  wade: { spine: -74, head: -40, arms: [[70, 30], [96, 60]], legs: [[92, 90], [84, 92]] },
  plead: { spine: -96, head: -110, arms: [[-120, -84], [-50, -76]], legs: [[92, 90], [84, 92]] },
  grope: { spine: -58, head: -10, arms: [[14, -18], [44, 6]], legs: [[92, 90], [84, 92]] },
} satisfies Record<string, Pose>

export type Fig = Record<'far' | 'skin' | 'shade' | 'lit' | 'line' | 'pit' | 'bone' | 'cloth' | 'fold' | 'hair' | 'raw' | 'fiber' | 'hole' | 'gut' | 'blood', string>
const EMPTY: Fig = { far: '', skin: '', shade: '', lit: '', line: '', pit: '', bone: '', cloth: '', fold: '', hair: '', raw: '', fiber: '', hole: '', gut: '', blood: '' }
export const pile = (figs: Fig[]) => figs.reduce((all, f) => Object.fromEntries(Object.keys(all).map((k) => [k, all[k as keyof Fig] + f[k as keyof Fig]])) as Fig, EMPTY)

const SPINE = 13
const LIMB = { arm: [8, 8.4, 1.5, 1.1, 0.75], leg: [10, 10.6, 2.1, 1.5, 0.9] }

/** Corpo com a bacia em at, na escala k. rag é o pano que sobrou; seed varia cabelo, sangue e rasgos. */
export function figure(at: Pt, k: number, { spine, head, arms, legs }: Pose, harm: Harm = {}, seed = 0, rag = true): Fig {
  const f = { ...EMPTY }
  const neck = add(at, polar(SPINE * k, spine))
  const waist = add(at, polar(SPINE * 0.42 * k, spine))
  const across = polar(k, spine + 90)
  const off = (p: Pt, n: number): Pt => [p[0] + across[0] * n, p[1] + across[1] * n]
  // Sombra para baixo e à direita, luz para cima e à esquerda, sejam quais forem os ângulos.
  const lean = (p: Pt, r: number, d: number): Pt => [p[0] + r * 0.62 * d, p[1] + r * 0.72 * d]
  const flesh = (a: Pt, b: Pt, r1: number, r2: number) => {
    f.skin += taper(a, b, r1, r2)
    f.shade += taper(lean(a, r1, 0.5), lean(b, r2, 0.5), r1 * 0.5, r2 * 0.5)
    f.lit += taper(lean(a, r1, -0.55), lean(b, r2, -0.55), r1 * 0.3, r2 * 0.3)
  }
  const drop = (p: Pt, len: number, w: number) => {
    f.blood += `M${num(p[0] - w)} ${num(p[1])}L${num(p[0] - w * 0.3)} ${num(p[1] + len)}L${num(p[0] + w * 0.4)} ${num(p[1] + len)}L${num(p[0] + w)} ${num(p[1])}Z`
  }

  const limb = (root: Pt, [a, b]: Pt, index: number) => {
    const [l1, l2, r1, r2, r3] = LIMB[index < 2 ? 'arm' : 'leg'].map((v) => v * k)
    const elbow = add(root, polar(l1, a))
    const end = add(elbow, polar(l2, b))
    const back = index % 2 === 1
    if (harm.torn?.includes(index)) {
      // Arrancado na junta: o coto vermelho, a ponta do osso e o que escorre.
      const cut = add(root, polar(l1 * 0.72, a))
      flesh(root, cut, r1, r2 * 1.1)
      f.raw += taper(cut, add(root, polar(l1 * 0.9, a)), r2 * 1.15, r2 * 0.8)
      f.bone += taper(cut, add(root, polar(l1 * 1.12, a)), r2 * 0.4, r2 * 0.34)
      drop(cut, 7 * k, r2 * 0.7)
      return
    }
    if (back) f.far += taper(root, elbow, r1, r2) + taper(elbow, end, r2, r3)
    else {
      flesh(root, elbow, r1, r2)
      flesh(elbow, end, r2, r3)
    }
    if (harm.bare?.includes(index)) {
      f.raw += taper(add(root, polar(l1 * 0.55, a)), elbow, r1 * 0.9, r2 * 1.05) + taper(elbow, add(elbow, polar(l2 * 0.4, b)), r2 * 1.05, r3)
      f.bone += taper(elbow, end, r2 * 0.42, r3 * 0.5) + taper(add(root, polar(l1 * 0.75, a)), elbow, r2 * 0.36, r2 * 0.4)
      f.fiber += `M${pt(add(root, polar(l1 * 0.5, a)))}L${pt(elbow)}`
    }
    // Mão de dedos abertos ou pé.
    const tips = index < 2 ? [-34, -10, 14, 38] : [58, 74, 90]
    f[back ? 'far' : 'skin'] += tips.map((t) => taper(end, add(end, polar((index < 2 ? 2.6 : 2.8) * k, b + t * (index < 2 ? 1 : 0.8))), r3 * 0.5, r3 * 0.22)).join('')
  }

  limb(off(at, 1.6), legs[1], 3)
  limb(off(neck, 2.6), arms[1], 1)
  // Tronco: peito, cintura funda e bacia.
  flesh(neck, waist, 3.9 * k, 2.6 * k)
  flesh(waist, at, 2.6 * k, 3.1 * k)
  const rib = (u: number, w: number) => {
    const c = add(neck, polar(-SPINE * u * k, spine))
    return `M${pt(off(c, -w))}Q${pt(add(c, polar(-1.6 * k, spine)))} ${pt(off(c, w))}`
  }
  f.line += [0.14, 0.26, 0.38, 0.5].map((u) => rib(u, 2.9 - u * 1.6)).join('')
  if (harm.chest) {
    f.hole += taper(add(neck, polar(-1.4 * k, spine)), add(neck, polar(-SPINE * 0.5 * k, spine)), 3 * k, 2.1 * k)
    f.bone += [0.1, 0.2, 0.3, 0.4, 0.5].map((u) => {
      const c = add(neck, polar(-SPINE * u * k, spine))
      return [-1, 1].map((s) => taper(off(c, s * 0.3), add(off(c, s * (2.9 - u * 1.4)), polar(-1.1 * k, spine)), 0.42 * k, 0.3 * k)).join('')
    }).join('')
    f.raw += taper(off(neck, -3), off(waist, -2.2), 0.9 * k, 0.6 * k) + taper(off(neck, 3), off(waist, 2.2), 0.9 * k, 0.6 * k)
  }
  if (harm.belly) {
    const c = add(at, polar(SPINE * 0.24 * k, spine))
    f.hole += taper(add(c, polar(2.4 * k, spine)), add(c, polar(-1.8 * k, spine)), 2.1 * k, 1.7 * k)
    // As tripas saem da barriga em alças que voltam para ela, uma por dentro da outra, na vertical seja qual for a pose; só
    // um fio, de lado, desce solto.
    const loop = (x0: number, x1: number, len: number) => `M${num(c[0] + x0 * k)} ${num(c[1])}c${num(-1.6 * k)} ${num(len * k * 1.3)} ${num((x1 - x0 + 1.6) * k)} ${num(len * k * 1.3)} ${num((x1 - x0) * k)} 0`
    f.gut += loop(-3, 2.4, 6 + noise(seed) * 3) + loop(-1.4, 3.2, 10 + noise(seed + 1) * 5)
    const s = noise(seed + 2) < 0.5 ? -1 : 1
    f.gut += `M${num(c[0] + s * 2.6 * k)} ${num(c[1])}c${num(s * 3 * k)} ${num(6 * k)} ${num(s * 1 * k)} ${num(11 * k)} ${num(s * 3.4 * k)} ${num(16 * k)}`
    drop(c, 12 * k, 1.2 * k)
  }
  limb(off(at, -1.4), legs[0], 2)
  limb(off(neck, -2.9), arms[0], 0)

  if (harm.headless) {
    const stump = add(neck, polar(2.4 * k, spine))
    f.raw += taper(neck, stump, 1.7 * k, 1.5 * k)
    f.bone += taper(neck, add(neck, polar(3.4 * k, spine)), 0.6 * k, 0.5 * k)
    drop(stump, 9 * k, 1.1 * k)
  } else {
    const brow = add(neck, polar(5.6 * k, head))
    const jaw = add(neck, polar(2.7 * k, head))
    flesh(neck, jaw, 1.4 * k, 1.5 * k)
    flesh(brow, jaw, 2.7 * k, 1.8 * k)
    // Rosto virado para onde a cabeça tomba: as órbitas, a boca aberta.
    const face = (u: number, n: number, r: number) => {
      const [x, y] = add(add(neck, polar(u * k, head)), polar(n * k, head + 90))
      return `M${num(x - r * k)} ${num(y)}a${num(r * k)} ${num(r * k * 1.15)} 0 1 0 ${num(r * 2 * k)} 0a${num(r * k)} ${num(r * k * 1.15)} 0 1 0 ${num(-r * 2 * k)} 0Z`
    }
    f.pit += face(5.5, -1.05, 0.62) + face(5.5, 0.85, 0.62) + face(2.6, -0.1, 0.7) + face(2, -0.1, 0.6)
    const crown = add(brow, polar(2.2 * k, head))
    f.hair += [-1.8, -0.8, 0.3, 1.3, 2.1].map((n, j) => {
      const p = add(crown, polar(n * k, head + 90))
      return `M${pt(p)}q${num((noise(seed + j + 20) - 0.5) * 3 * k)} ${num(3 * k)} ${num((noise(seed + j + 26) - 0.5) * 3 * k)} ${num((5 + noise(seed + j + 30) * 4) * k)}`
    }).join('')
  }
  if (rag) {
    // Trapo na cintura, rasgado, pendendo na vertical.
    const [a, b] = [off(at, -3.3), off(at, 3.3)]
    const [l, r] = a[0] < b[0] ? [a, b] : [b, a]
    const w = Math.max(dist(l, r), 4 * k)
    const hem = Array.from({ length: 6 }, (_, j) => `L${num(l[0] + w - (w * (j + 0.5)) / 6)} ${num(l[1] + k * (4 + noise(seed + j + 40) * 7))}L${num(l[0] + w - (w * (j + 1)) / 6)} ${num(l[1] + k * 3.4)}`).join('')
    f.cloth += `M${num(l[0])} ${num(l[1] - k * 1.2)}L${num(l[0] + w)} ${num(r[1] - k * 1.2)}${hem}Z`
    f.fold += [0.25, 0.5, 0.78].map((u) => `M${num(l[0] + w * u)} ${num(l[1] - k * 0.6)}v${num(k * (3 + noise(seed + u * 20) * 3))}`).join('')
  }
  return f
}

type Args = Parameters<typeof figure>
/** O mesmo grupo nas duas versões: [com o estrago, inteiro, para a censurada]. */
export const troop = (list: Args[]) => [pile(list.map((a) => figure(...a))), pile(list.map(([at, k, pose, , seed, rag]) => figure(at, k, pose, {}, seed, rag)))]

/** Tons da pele por distância: na névoa do rio do meio, na margem e perto. */
const SKIN = {
  haze: { ink: '#1E3329', far: '#33503F', skin: '#5B7D63', shade: '#2C4636', lit: '#9DBF96', cloth: '#3F5C49', fold: '#22382C', bone: '#B4C79C' },
  bank: { ink: '#090D0A', far: '#2E3528', skin: '#6F755A', shade: '#23281C', lit: '#C3C79A', cloth: '#4A4636', fold: '#1B1912', bone: '#DDD6AE' },
  near: { ink: '#070906', far: '#363C2C', skin: '#83886A', shade: '#272B1D', lit: '#D8DBAE', cloth: '#5A5340', fold: '#1E1B13', bone: '#ECE3BC' },
}
export type Tone = keyof typeof SKIN

/** Desenha um corpo, ou um monte deles já somados (pile). */
export function Dead({ f, tone, k = 1 }: { f: Fig; tone: Tone; k?: number }) {
  const censored = useContext(Censored)
  const c = SKIN[tone]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={f.far} fill={c.far} stroke={c.ink} strokeWidth={0.9 * k} paintOrder="stroke" />
      <path d={f.skin} fill={c.skin} stroke={c.ink} strokeWidth={1.1 * k} paintOrder="stroke" />
      <path d={f.shade} fill={c.shade} opacity={0.5} />
      <path d={f.lit} fill={c.lit} opacity={0.6} />
      <path d={f.line} fill="none" stroke={c.ink} strokeWidth={0.45 * k} opacity={0.6} />
      {!censored && (
        <>
          <path d={f.raw} fill={FLESH.body} stroke={FLESH.deep} strokeWidth={0.4 * k} />
          <path d={f.fiber} fill="none" stroke={FLESH.lit} strokeWidth={0.4 * k} opacity={0.8} />
          <path d={f.hole} fill={FLESH.deep} stroke={FLESH.lit} strokeWidth={0.45 * k} />
          <path d={f.blood} fill={BLOOD.body} opacity={0.85} />
        </>
      )}
      <path d={f.bone} fill={c.bone} stroke={c.ink} strokeWidth={0.35 * k} />
      <path d={f.cloth} fill={c.cloth} stroke={c.ink} strokeWidth={0.6 * k} />
      <path d={f.fold} fill="none" stroke={c.fold} strokeWidth={0.6 * k} />
      {!censored && (
        <>
          <path d={f.gut} fill="none" stroke={FLESH.deep} strokeWidth={2 * k} />
          <path d={f.gut} fill="none" stroke="#6B2A2A" strokeWidth={1.4 * k} />
          <path d={f.gut} fill="none" stroke="#C08070" strokeWidth={0.4 * k} strokeDasharray={`${num(2.6 * k)} ${num(1.1 * k)}`} opacity={0.6} transform={`translate(${num(-0.35 * k)} ${num(-0.2 * k)})`} />
        </>
      )}
      <path d={f.pit} fill={c.ink} />
      <path d={f.hair} fill="none" stroke={c.ink} strokeWidth={0.5 * k} opacity={0.85} />
    </g>
  )
}
