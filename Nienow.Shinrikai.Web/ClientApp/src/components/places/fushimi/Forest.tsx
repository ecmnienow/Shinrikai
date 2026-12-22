import { num, shade, useDef } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { Crest, Elders } from './Elders'
import { isBare, LEAF, SPECIES, type Species } from './leafage'
import { GROUND, ROWS, SHADED, SUNLIT, type Row, type Site } from './hill'
import { airy, PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'
import { Threads, VEIL_AT } from './Mist'
import { Ranges } from './Ranges'
import { DRAW, naked, type Plant } from './species'

type Grown = Site & { plant: Plant }
type Stratum = Omit<Row, 'sites'> & { leafy: Grown[]; bare: Grown[] }
// A mata enfolhada e a de inverno saem uma vez cada, no primeiro uso: as caducas nuas trocam de desenho, não só de cor.
const grow = (winter: boolean): Stratum[] => ROWS.map(({ sites, ...row }) => {
  const [leafy, bare] = [sites.filter((c) => !winter || !isBare(c.sp, 3)), sites.filter((c) => winter && isBare(c.sp, 3))]
  return {
    ...row,
    leafy: leafy.map((c) => ({ ...c, plant: DRAW[c.sp](c.foot, c.r, c.seed, row.lod) })),
    bare: bare.map((c) => ({ ...c, plant: naked(c.sp, c.foot, c.r, c.seed, row.lod) })),
  }
})
const grown: Stratum[][] = []
const woods = (winter: boolean) => (grown[Number(winter)] ??= grow(winter))

// Sombra da mata, puxada para o azul do céu; e a casca de cada espécie, onde ela difere da comum.
export const COOL = ['#2E4A5C', '#1E3E4C', '#432C48', '#3E4C64']
export const BARK: Partial<Record<Species, string[]>> = {
  sugi: ['#6E4C3E', '#5E4034', '#704A36', '#5E4A44'],
  hinoki: ['#74523F', '#644636', '#764E38', '#625048'],
  pine: ['#C0744A', '#B66A40', '#C87440', '#A46E54'],
  bamboo: ['#A9B45E', '#7FA048', '#A4A454', '#8E9A6E'],
}
// A flor da cerejeira deixa a luz passar: a sombra dela é rosa, não a cor escurecida.
const BLOSSOM = (far: number) => ({ dark: airy('#C48FA6', 0, far), mid: airy('#E6AFC2', 0, far), lit: airy('#F5CEDA', 0, far), rim: airy('#FFEDF0', 0, far) })
/** Tons de uma folha, da sombra própria à borda acesa. */
export const inks = (leaf: string, s: Season, far: number) => leaf === LEAF.sakura[0] ? BLOSSOM(far) : ({
  dark: airy(mix(shade(leaf, 0.6), COOL[s], 0.3), s, far),
  mid: airy(mix(shade(leaf, 0.84), COOL[s], 0.06), s, far),
  lit: airy(mix(leaf, PALETTE.light[s], 0.08), s, far),
  rim: airy(mix(leaf, PALETTE.light[s], 0.36), s, far * 0.9),
})
const join = (list: Grown[], part: keyof Omit<Plant, 'top'>) => list.map((c) => c.plant[part]).join('')

function Stand({ s, list, sp, far, r }: { s: Season; list: Grown[]; sp: Species; far: number; r: number }) {
  // O vermelho e o ouro do outono furam a bruma mais longe do que o verde.
  const ink = inks(LEAF[sp][s], s, s === 2 && ['maple', 'gold'].includes(sp) ? far * 0.55 : far)
  const bark = airy(shade((BARK[sp] ?? PALETTE.trunk)[s], sp === 'pine' ? 1 : 0.8), s, far)
  return (
    <>
      {(r > 11 || sp === 'pine') && <path d={join(list, 'stem')} fill={bark} />}
      <path d={join(list, 'dark')} fill={ink.dark} />
      {r > 8 && ['pine', 'bamboo'].includes(sp) && <path d={join(list, 'wood')} fill="none" stroke={bark} strokeWidth={num(r * 0.05)} />}
      <path d={join(list, 'mid')} fill={ink.mid} />
      <path d={join(list, 'lit')} fill={ink.lit} />
      {r >= 14 && s !== 3 && <path d={join(list, 'rim')} fill={ink.rim} />}
      {s !== 3 && <path d={join(list, 'leaf')} fill="none" stroke={ink.rim} strokeWidth={num(r * 0.045)} strokeLinecap="round" />}
      {s === 3 && <path d={join(list, 'snow')} fill={mix(SNOW, SNOW_SHADE, 0.1 + far * 0.7)} opacity="0.9" />}
    </>
  )
}

function Naked({ s, list, far, r }: { s: Season; list: Grown[]; far: number; r: number }) {
  const bark = airy(PALETTE.trunk[s], s, far)
  return (
    <>
      <path d={join(list, 'dark')} fill={airy('#8C7F86', s, far)} opacity={num(0.62 - r * 0.014)} />
      <path d={join(list, 'stem')} fill={bark} />
      <path d={join(list, 'wood')} fill="none" stroke={bark} strokeWidth={num(Math.max(0.5, r * 0.028))} strokeLinecap="round" />
      <path d={join(list, 'snow')} fill={mix(SNOW, SNOW_SHADE, far * 0.6)} />
    </>
  )
}

/** A mata do monte Inari, com as serras de Higashiyama atrás. */
export function Forest({ s }: { s: Season }) {
  const def = useDef()
  const ground = s === 3 ? mix(SNOW_SHADE, '#8494AC', 0.35) : mix(shade(LEAF.sugi[s], 0.6), COOL[s], 0.35)
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fi-mata-ground')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={airy(ground, s, 0.55)} />
          <stop offset="1" stopColor={ground} />
        </linearGradient>
        <filter id={def.id('fi-mata-relief')} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="9 7" /></filter>
      </defs>
      <Ranges s={s} />
      <path d={GROUND} fill={def.url('fi-mata-ground')} />
      <Crest s={s} />
      {woods(s === 3).map(({ t, r, leafy, bare }, j, rows) => {
        const far = [0.5, 0.46, 0.4, 0.46][s] * (1 - t) ** 1.8 + 0.03
        const all = [...leafy, ...bare]
        return (
          <g key={t}>
            {VEIL_AT.map((at, k) => t >= at && rows[j - 1].t < at && <Threads key={`v${k}`} s={s} k={k} />)}
            {bare.length > 0 && <Naked s={s} list={bare} far={far} r={r} />}
            {SPECIES.map((sp) => {
              const list = leafy.filter((c) => c.sp === sp)
              return list.length > 0 && <Stand key={sp} s={s} list={list} sp={sp} far={far} r={r} />
            })}
            {/* Relevo: a grota e o flanco de trás escurecem; o espigão voltado para o sol acende. */}
            <path d={join(all.filter((c) => c.sun < -0.45), 'dark')} fill={airy(COOL[s], s, far * 0.5)} opacity="0.34" />
            <path d={join(leafy.filter((c) => c.sun > 0.5), 'lit')} fill={PALETTE.light[s]} opacity={[0.22, 0.2, 0.16, 0.12][s]} />
          </g>
        )
      })}
      <path d={SHADED} fill={COOL[s]} opacity={s === 3 ? 0.26 : 0.38} filter={def.url('fi-mata-relief')} />
      <path d={SUNLIT} fill={PALETTE.light[s]} opacity={[0.18, 0.17, 0.15, 0.16][s]} filter={def.url('fi-mata-relief')} />
      <Elders s={s} />
    </g>
  )
}
