import { noise, num, shade, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { broad, broadBare, oldPine, oldSugi, snag, type Elder } from './oldTrees'
import { BARK, COOL, inks } from './Forest'
import { grove } from './grove'
import { FOOT } from './hill'
import { airy, PALETTE, ridge, SNOW, SNOW_SHADE, type Season } from './layout'
import { billow, LEAF, marks, mass } from './leafage'
import { crag, TONES } from './crag'
import { fallen } from './outcrop'
import { Komorebi, Undergrowth } from './Undergrowth'

/**
 * O que a mata do monte Inari tem de porte próprio, posto à mão nas três janelas da cena: entre os telhados e o céu da
 * esquerda, entre o portão e o túnel, e acima da travessa do torii.
 */
type Kind = 'sugi' | 'pine' | 'maple' | 'sakura'
type Group = { kind: Kind; trees: [x: number, y: number, h: number][] }
// Os akamatsu nascem no fio da cumeada e são pintados antes da mata, que lhes cobre o pé.
const CREST: Group[] = [
  { kind: 'pine', trees: [[246, 262, 40], [214, 274, 32], [298, 246, 34]] },
  { kind: 'pine', trees: [[628, 172, 44], [660, 164, 36], [700, 154, 40]] },
  { kind: 'pine', trees: [[884, 112, 38], [918, 112, 50], [950, 114, 40], [1012, 122, 36]] },
]
// Os sugi vão um a um: juntos, as copas se fundiriam numa só.
const SLOPE: Group[] = [
  { kind: 'sakura', trees: [[1052, 206, 50], [690, 222, 44]] },
  { kind: 'maple', trees: [[1108, 214, 44], [606, 250, 48]] },
  { kind: 'sugi', trees: [[1000, 262, 112]] },
  { kind: 'sugi', trees: [[1027, 266, 92]] },
  { kind: 'sugi', trees: [[977, 268, 84]] },
  { kind: 'sugi', trees: [[634, 318, 128]] },
  { kind: 'sugi', trees: [[661, 324, 112]] },
  { kind: 'sugi', trees: [[610, 326, 98]] },
  { kind: 'maple', trees: [[1070, 272, 58], [590, 322, 52]] },
  { kind: 'sakura', trees: [[270, 288, 46], [1124, 266, 54]] },
]
const farOf = (s: Season, [x, y]: Pt) => [0.42, 0.38, 0.32, 0.38][s] * (1 - Math.min(1, Math.max(0, (y - ridge(x)) / (FOOT - ridge(x))))) ** 1.6 + 0.04
const DRAWN = { sugi: oldSugi, pine: oldPine, maple: broad.bind(null, 'maple'), sakura: broad.bind(null, 'sakura') }

const cache = new Map<string, Elder[]>()
const plant = ({ kind, trees }: Group, bare: boolean) => {
  const key = `${kind}${trees[0]}${bare}`
  const known = cache.get(key)
  if (known) return known
  const drawn = trees.map(([x, y, h]) => (bare ? broadBare(kind as 'maple' | 'sakura', [x, y], h, x * 3 + 7) : DRAWN[kind]([x, y], h, x * 3 + 7)))
  cache.set(key, drawn)
  return drawn
}

function Trees({ s, group }: { s: Season; group: Group }) {
  const { kind, trees } = group
  const bare = s === 3 && (kind === 'maple' || kind === 'sakura')
  const elders = plant(group, bare)
  const [x, y, h] = trees[0]
  const far = farOf(s, [x, y])
  const ink = inks(LEAF[kind][s], s, far)
  const bark = airy(shade((BARK[kind] ?? PALETTE.trunk)[s], 0.95), s, far)
  const all = (part: keyof Elder) => elders.map((e) => e[part]).join('')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={all('back')} fill={mix(ink.dark, COOL[s], 0.25)} />
      <path d={all('trunk')} fill={bark} />
      <path d={all('bark')} fill={mix(bark, COOL[s], 0.45)} />
      <path d={all('glow')} fill={mix(bark, PALETTE.light[s], 0.4)} />
      <path d={all('limbs')} stroke={bare ? bark : shade(bark, 0.7)} strokeWidth={num(h * (bare ? 0.007 : 0.006))} />
      {!bare && (
        <>
          <path d={all('dark')} fill={ink.dark} />
          <path d={all('mid')} fill={ink.mid} />
          <path d={all('lit')} fill={ink.lit} />
          {s !== 3 && <path d={all('rim')} fill={ink.rim} />}
          {s !== 3 && <path d={all('leaf')} stroke={ink.rim} strokeWidth={num(h * 0.007)} />}
        </>
      )}
      {s === 3 && <path d={all('snow')} fill={mix(SNOW, SNOW_SHADE, far)} />}
    </g>
  )
}

/** Akamatsu no fio da cumeada, contra o céu. */
export const Crest = ({ s }: { s: Season }) => <g>{CREST.map((group, k) => <Trees key={k} s={s} group={group} />)}</g>

const GROVES = [{ at: [694, 330] as Pt, w: 74, h: 92, ranks: grove([694, 330], 74, 92, 4100) }, { at: [1184, 268] as Pt, w: 76, h: 68, ranks: grove([1184, 268], 76, 68, 5200) }]
function Bamboo({ s }: { s: Season }) {
  const leaf = LEAF.bamboo[s]
  return (
    <g fill="none" strokeLinecap="round">
      {GROVES.map(({ at, w, h, ranks }, g) => {
        const far = farOf(s, at)
        return (
          <g key={g}>
            {/* O oco escuro do bambuzal, contra o qual os colmos aparecem. */}
            <path d={mass([at[0], at[1] - h * 0.34], w * 0.56, h * 0.42, 610 + g, 13)} fill={airy(mix(shade(leaf, 0.42), COOL[s], 0.4), s, far)} />
            {ranks.map((rank, k) => {
              const ink = inks(shade(leaf, 0.8 + k * 0.12), s, far)
              const culm = airy(mix(shade(BARK.bamboo![s], 0.72 + k * 0.18), COOL[s], 0.3 - k * 0.14), s, far)
              return (
                <g key={k}>
                  <path d={rank.deep} fill={ink.dark} />
                  <path d={rank.culm} stroke={culm} strokeWidth={num(rank.w * (0.8 + k * 0.2))} />
                  <path d={rank.shine} stroke={mix(culm, PALETTE.light[s], 0.45)} strokeWidth={num(rank.w * 0.28)} />
                  {k > 0 && <path d={rank.rings} stroke={shade(culm, 0.62)} strokeWidth={num(rank.w * 0.3)} />}
                  <path d={rank.body} fill={ink.mid} />
                  <path d={rank.lit} fill={k === 2 ? ink.rim : ink.lit} />
                  {s === 3 && <path d={rank.snow} fill={mix(SNOW, SNOW_SHADE, 0.15)} />}
                </g>
              )
            })}
          </g>
        )
      })}
    </g>
  )
}

const ROCK_AT: Pt = [1142, 200]
const ROCK = crag([1146, 206], 88, 58, 830)
const LOG = fallen([912, 216], 58, 910)
const SNAG = snag([944, 196], 66, 77)
/** A grota de pedra, com o tronco tombado diante dela, e o sugi seco no espigão ao lado. */
function Gully({ s }: { s: Season }) {
  const far = farOf(s, ROCK_AT)
  const stone = (k: number) => airy(mix(shade(PALETTE.stoneDark[s], k), COOL[s], 0.12), s, far)
  const wood = airy(PALETTE.bark[s], s, far)
  const dead = airy(mix(PALETTE.barkLight[s], '#A8A49C', 0.5), s, far)
  const moss = airy(PALETTE.moss[s], s, far)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={ROCK.shade} fill={COOL[s]} opacity="0.6" />
      {ROCK.tones.map((d, k) => <path key={k} d={d} fill={stone(TONES[k])} stroke={stone(TONES[k])} strokeWidth="0.3" />)}
      <path d={ROCK.beds} stroke={stone(0.56)} strokeWidth="0.4" />
      <path d={ROCK.clefts} fill={stone(0.34)} />
      <path d={ROCK.rim} stroke={mix(stone(1.4), PALETTE.light[s], 0.4)} strokeWidth="0.6" />
      <path d={ROCK.lichen} fill={stone(1.7)} opacity="0.55" />
      <path d={ROCK.scree} fill={stone(0.6)} />
      <path d={ROCK.screeLit} fill={stone(1.24)} />
      <path d={ROCK.moss} fill={shade(moss, 0.7)} />
      {s === 3 ? <path d={ROCK.snow} fill={SNOW} /> : <path d={ROCK.mossLit} fill={mix(moss, PALETTE.light[s], 0.18)} />}
      <path d={ROCK.ferns} stroke={mix(moss, PALETTE.light[s], s === 2 ? 0.3 : 0.12)} strokeWidth="0.8" />

      <path d={LOG.roots} fill={shade(wood, 0.6)} />
      <path d={LOG.stubs} stroke={wood} strokeWidth="1.6" />
      <path d={LOG.body} fill={wood} />
      <path d={LOG.under} fill={shade(wood, 0.62)} />
      <path d={s === 3 ? LOG.snow : LOG.moss} fill={s === 3 ? SNOW : mix(moss, PALETTE.light[s], 0.1)} />

      <path d={SNAG.trunk} fill={dead} />
      <path d={SNAG.bark} fill={mix(dead, COOL[s], 0.45)} />
      <path d={SNAG.glow} fill={mix(dead, PALETTE.light[s], 0.5)} />
      <path d={SNAG.lines} stroke={shade(dead, 0.66)} strokeWidth="0.6" />
      <path d={SNAG.split} fill={shade(dead, 0.35)} />
      {s === 3 && <path d={SNAG.snow} fill={SNOW} />}
    </g>
  )
}

/** Sub-bosque ao pé das árvores: arbustos sempre-verdes (aoki, yatsude) e samambaias que assentam os troncos no chão. */
const FEET = SLOPE.flatMap(({ trees }) => trees.map(([x, y]): Pt => [x, y]))
const BUSHES = FEET.flatMap(([x, y], k) => [-1, 0, 1].map((side) => {
  const seed = 700 + k * 13 + side
  const r = 4 + noise(seed) * 4
  return { at: [x + side * r * 1.25 + (noise(seed + 1) - 0.5) * 4, y + 2 + noise(seed + 2) * 3] as Pt, r, seed }
}))
const UNDER = {
  dark: BUSHES.map(({ at, r, seed }) => mass(at, r * 1.05, r * 0.72, seed, 8)).join(''),
  mid: BUSHES.map(({ at: [x, y], r, seed }) => billow([x - r * 0.05, y - r * 0.06], r * 0.94, r * 0.64, seed, 6, 0.3)).join(''),
  lit: BUSHES.map(({ at: [x, y], r, seed }) => billow([x - r * 0.24, y - r * 0.24], r * 0.56, r * 0.38, seed + 4, 5, 0.3)).join(''),
  leaf: BUSHES.map(({ at, r, seed }) => marks('dash', at, r, r * 0.7, seed + 9, 9, 0.6)).join(''),
  snow: BUSHES.map(({ at: [x, y], r, seed }) => billow([x - r * 0.1, y - r * 0.24], r * 0.76, r * 0.42, seed + 2, 5)).join(''),
}
// Sombra que cada árvore deita na encosta, para longe do sol.
const CAST = SLOPE.flatMap(({ trees }) => trees.map(([x, y, h], k) => mass([x + h * 0.24, y - h * 0.16], h * 0.34, h * 0.2, k + x, 9))).join('')

/** As árvores de porte da encosta, da mais alta à mais baixa. */
export function Elders({ s }: { s: Season }) {
  const def = useDef()
  const bush = inks(LEAF.kashi[s], s, 0.14)
  return (
    <g>
      <defs><filter id={def.id('fi-mata-cast')} x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="5 4" /></filter></defs>
      <path d={CAST} fill={COOL[s]} opacity="0.34" filter={def.url('fi-mata-cast')} />
      <Gully s={s} />
      {SLOPE.slice(0, 2).map((group, k) => <Trees key={k} s={s} group={group} />)}
      <Bamboo s={s} />
      {SLOPE.slice(2).map((group, k) => <Trees key={k} s={s} group={group} />)}
      <path d={UNDER.dark} fill={bush.dark} />
      <path d={UNDER.mid} fill={bush.mid} />
      <path d={UNDER.lit} fill={bush.lit} />
      {s === 3 ? <path d={UNDER.snow} fill={SNOW} /> : <path d={UNDER.leaf} fill="none" stroke={bush.lit} strokeWidth="0.8" strokeLinecap="round" />}
      <Undergrowth s={s} />
      <Komorebi s={s} />
    </g>
  )
}
