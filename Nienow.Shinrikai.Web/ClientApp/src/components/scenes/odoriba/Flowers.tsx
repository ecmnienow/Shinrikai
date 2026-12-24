import { blob, noise, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import { pick } from '../inari/HillsShape'
import { frond } from './plants'
import { BLOOM, STEM, tone, type Scene } from './stage'

/*
 * As flores do outono do campo. Cada espécie é um path por cor, com o pé enfiado numa moita de folhas (senão a flor
 * parece adesivo no chão), e o lado de cima de cada flor pega a lua.
 */
const petal = ([x, y]: Pt, deg: number, len: number, w: number) => {
  const [tip, a, b] = [polar(len, deg), polar(len * 0.62, deg - w), polar(len * 0.62, deg + w)]
  return `M${num(x)} ${num(y)}q${num(a[0])} ${num(a[1])} ${num(tip[0])} ${num(tip[1])}q${num(b[0] - tip[0])} ${num(b[1] - tip[1])} ${num(-tip[0])} ${num(-tip[1])}Z`
}

// Hagi (trevo-arbusto): moitas de hastes finas que arqueiam e caem, com folhas de três e as florzinhas de ervilha ao longo da ponta.
const HAGI = ([[520, 307, 28, 11], [646, 326, 24, 12], [392, 320, 20, 13]] as const).flatMap(([x, y, h, seed]) => Array.from({ length: 9 }, (_, k) => {
  const reach = (k % 2 ? 1 : -1) * (6 + noise(seed * 31 + k) * 17)
  const tip: Pt = [reach * 1.3, -h * (0.3 + noise(seed * 31 + k + 9) * 0.35)]
  const ctrl: Pt = [reach * 0.4, -h * (0.9 + noise(seed * 31 + k + 17) * 0.25)]
  const on = (t: number): Pt => [x + 2 * (1 - t) * t * ctrl[0] + t * t * tip[0], y + 2 * (1 - t) * t * ctrl[1] + t * t * tip[1]]
  return {
    stem: `M${x} ${y}Q${pt([x + ctrl[0], y + ctrl[1]])} ${pt([x + tip[0], y + tip[1]])}`,
    leaves: samples(7).slice(1, 6).map((t, j) => [-60, 0, 60].map((off) => petal(on(t * 0.8), 90 + reach * 2 + off + pick(k + j, -20, 20), 2.4, 30)).join('')).join(''),
    flowers: samples(9).slice(4).map((t, j) => petal(on(t), -90 + pick(k * 9 + j, -70, 70), pick(k * 7 + j, 1.5, 2.6), 34)).join(''),
    lit: samples(9).slice(4).map((t, j) => petal([on(t)[0] + 0.2, on(t)[1] - 0.4], -60 + pick(k * 9 + j, -40, 40), 1.1, 30)).join(''),
  }
}))
// Kikyō (campânula): haste reta, a flor de cinco pontas inclinada para quem olha e o botão inchado como um balão.
const KIKYO = ([[456, 315, 22, 2], [588, 321, 18, 1], [676, 293, 16, 2], [404, 297, 13, 1]] as const).map(([x, y, h, buds]) => {
  const at: Pt = [x, y - h - 2]
  const star = (r: number, dy = 0) => `M${samples(10).slice(1).map((_, k) => { const p = polar(k % 2 ? r * 0.44 : r, k * 36 - 90 + (x % 20)); return pt([at[0] + p[0], at[1] + dy + p[1] * 0.72]) }).join('L')}Z`
  const bud: Pt = [x + 3, y - h * 0.6 - 3]
  return {
    stem: `M${x} ${y}Q${x - 1.4} ${num(y - h / 2)} ${x} ${y - h}M${x} ${num(y - h * 0.6)}l3 -3`,
    leaves: [0.24, 0.42, 0.62].map((t, k) => frond([x - 0.4, y - h * t], k % 2 ? -24 : -156, 4.4, 1.3, 0.8)).join(''),
    flower: star(3.8), shade: star(2.3, 0.5),
    veins: samples(5).slice(1).map((_, k) => { const p = polar(3, k * 72 - 90 + (x % 20)); return `M${pt(at)}l${num(p[0])} ${num(p[1] * 0.72)}` }).join(''),
    bud: buds > 1 ? `M${pt(bud)}c-1.9 -1 -1.9 -4 0 -5.2c1.9 1.2 1.9 4.2 0 5.2Z` : '', eye: `M${pt(at)}h.01`,
  }
})
// Ominaeshi: haste alta que se ramifica no alto numa umbela chata de florzinhas amarelas.
const OMINAESHI = ([[426, 291, 29], [634, 291, 32], [500, 325, 24]] as const).map(([x, y, h], n) => ({
  stem: `M${x} ${y}Q${x + 1} ${y - h / 2} ${x} ${y - h}` + [-6, -3, 3, 6].map((dx) => `M${x} ${num(y - h * 0.78)}Q${num(x + dx * 0.7)} ${num(y - h * 0.86)} ${x + dx} ${y - h - 1}`).join(''),
  leaves: [0.2, 0.42].map((t, k) => frond([x, y - h * t], k ? -30 : -150, 6, 1.1, 1.4) + frond([x, y - h * t], k ? -152 : -28, 5, 1, 1.2)).join(''),
  heads: Array.from({ length: 34 }, (_, k): Pt => [x + (noise(k + n * 40 + 820) - 0.5) * 15, y - h - 1 - noise(k + n * 40 + 850) * 3.4]),
}))
// Nadeshiko: rasteira, as cinco pétalas de borda franjada (o "nadeshiko" das moças de Yamato), vistas de lado.
const NADESHIKO = ([[474, 323], [560, 327], [616, 316], [440, 327]] as const).map(([x, y]) => ({
  stem: `M${x} ${y}Q${x - 1} ${y - 3} ${x} ${y - 7}M${x - 0.4} ${y - 3}l-3 -1.6M${x - 0.4} ${y - 2}l2.8 -2`,
  petals: [-160, -118, -74, -30, 30, 150].map((a, k) => { const at: Pt = [x, y - 7]; const p = polar(pick(x + k, 2.6, 3.6), a); return `M${pt(at)}` + [-26, -9, 9, 26].map((off) => { const q = polar(pick(x + k + off, 2.6, 3.8), a + off); return `L${num(at[0] + q[0])} ${num(at[1] + q[1] * 0.6)}L${num(at[0] + p[0] * 0.78)} ${num(at[1] + p[1] * 0.47)}` }).join('') + 'Z' }).join(''),
  eye: `M${x} ${y - 7}h.01`,
}))
// Fujibakama: cachos lilases fofos no alto das hastes.
const FUJIBAKAMA = ([[396, 325, 23], [548, 299, 17]] as const).map(([x, y, h]) => ({
  stem: `M${x} ${y}V${y - h}M${x} ${num(y - h * 0.7)}L${x - 4} ${y - h - 2}M${x} ${num(y - h * 0.7)}L${x + 4} ${y - h - 1}`,
  leaves: [0.25, 0.48].map((t) => frond([x, y - h * t], -150, 5, 1.2, 1.2) + frond([x, y - h * t], -30, 5, 1.2, 1.2)).join(''),
  heads: ([[-4, 3], [0, 2], [4, 2]] as const).map(([dx, dy], k) => blob([x + dx, y - h - dy], 2.6, 1.7, x + k, 0.6)).join(''),
  threads: samples(22).map((u, k) => `M${num(x - 6 + u * 12)} ${num(y - h - 2.4 - noise(k + x) * 1.4)}l${num(pick(k + 5, -0.7, 0.7))} ${num(-0.8 - noise(k + 30))}`).join(''),
}))
// Kuzu: o cipó que sobe pela base do kuyōtō, com as folhas de três e a espiga roxa de flores.
const KUZU_VINE = 'M646 304Q652 296 648 288Q644 280 650 272'
const KUZU_LEAVES = ([[649, 297, 30], [646, 285, -40], [650, 277, 20], [652, 303, 70]] as const).map(([x, y, a]) => [-62, 0, 62].map((off) => petal([x, y], a - 90 + off, 6, 30)).join('')).join('')
const KUZU_SPIKE = samples(9).map((u, k) => petal([651 - u * 1.2, 273 - u * 11], k % 2 ? -30 : -150, 2.2 - u * 1.1, 34)).join('')

// A moita no pé de cada planta: folhas finas em leque.
const TUFTS = [...[[520, 307, 13], [646, 326, 11], [392, 320, 9], [456, 315, 8], [588, 321, 9], [404, 297, 5], [426, 291, 7], [634, 291, 9], [500, 325, 10], [474, 325, 7], [560, 329, 8], [616, 318, 7], [440, 329, 7], [396, 325, 8], [548, 299, 6]]]
  .map(([x, y, h], n) => samples(9).map((u, k) => frond([x + (u - 0.5) * h * 0.9, y + 1], -90 + (u - 0.5) * 110 + pick(n * 20 + k, -14, 14), h * pick(n * 20 + k + 9, 0.55, 1.1), 0.9, h * 0.14)))
const TUFT = TUFTS.flat().join('')
const TUFT_LIT = TUFTS.flatMap((t) => t.filter((_, k) => k % 3 === 1)).join('')

export function Flowers({ dawn }: Scene) {
  const def = useDef()
  const [stem, leaf] = [tone(dawn, STEM), dawn ? '#5C6A34' : '#1C303A']
  const all = <T extends Record<string, unknown>>(list: T[], part: keyof T) => list.map((p) => p[part]).join('')
  const lit = dawn ? '#FFFFFF' : '#C8D6F4'
  return (
    <g fill="none" strokeLinecap="round">
      <defs>
        <linearGradient id={def.id('flowers-tuft')} gradientUnits="userSpaceOnUse" x1="0" y1="286" x2="0" y2="330">
          <stop offset="0" stopColor={dawn ? '#6A7038' : '#22363F'} />
          <stop offset="1" stopColor={dawn ? '#38421F' : '#0E1A22'} />
        </linearGradient>
      </defs>
      <path d={TUFT} fill={def.url('flowers-tuft')} />
      <path d={TUFT_LIT} stroke={dawn ? '#D8C878' : '#7F9CB4'} strokeWidth={0.25} opacity={0.5} />
      <path d={[HAGI, KIKYO, OMINAESHI, NADESHIKO, FUJIBAKAMA].map((list) => all(list as { stem: string }[], 'stem')).join('') + KUZU_VINE} stroke={stem} strokeWidth={0.6} />
      <path d={[HAGI, KIKYO, OMINAESHI, FUJIBAKAMA].map((list) => all(list as { leaves: string }[], 'leaves')).join('') + KUZU_LEAVES} fill={leaf} stroke={dawn ? '#9AA050' : '#4C6A7A'} strokeWidth={0.15} />
      <path d={all(HAGI, 'flowers')} fill={tone(dawn, BLOOM.hagi)} />
      <path d={all(HAGI, 'lit')} fill={dawn ? '#F4A8CC' : '#B08CB4'} opacity={0.8} />
      <path d={OMINAESHI.flatMap((o) => o.heads).map((p) => `M${pt(p)}h.01`).join('')} stroke={tone(dawn, BLOOM.ominaeshi)} strokeWidth={1.3} />
      <path d={OMINAESHI.flatMap((o) => o.heads.filter((_, k) => k % 2)).map(([x, y]) => `M${num(x + 0.2)} ${num(y - 0.4)}h.01`).join('')} stroke={dawn ? '#FFF0A0' : '#C8C48A'} strokeWidth={0.6} />
      <path d={all(FUJIBAKAMA, 'heads')} fill={tone(dawn, BLOOM.fujibakama)} />
      <path d={all(FUJIBAKAMA, 'threads')} stroke={lit} strokeWidth={0.25} opacity={0.7} />
      <path d={all(KIKYO, 'flower') + all(KIKYO, 'bud')} fill={tone(dawn, BLOOM.kikyo)} />
      <path d={all(KIKYO, 'shade')} fill={dawn ? '#4A3AA8' : '#332F66'} opacity={0.5} />
      <path d={all(KIKYO, 'veins')} stroke={lit} strokeWidth={0.2} opacity={0.6} />
      <path d={all(KIKYO, 'eye') + all(NADESHIKO, 'eye')} stroke="#E8E4C8" strokeWidth={0.9} />
      <path d={all(NADESHIKO, 'petals')} fill={tone(dawn, BLOOM.nadeshiko)} stroke={lit} strokeWidth={0.08} />
      <path d={KUZU_SPIKE} fill={tone(dawn, BLOOM.kuzu)} />
    </g>
  )
}
