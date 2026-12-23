import { noise, num, samples, STILL, type Pt } from '../../battle/art'
import { pick, W } from '../graveyard/layout'
import { Still } from '../Still'
import { Dead, POSES, troop, type Harm } from './Corpse'
import { BLOOD, curve, scatter, skulls, sword, VENOM_LIT } from './layout'

/*
 * O Slíðr no vale: "um rio de facas e espadas" (Völuspá 36), que os perjuros e os assassinos têm de vadear (39). A água
 * reflete o clarão, e contra ela as lâminas e os condenados, com a água pela cintura, saem em recorte. Duas fileiras, a de
 * trás mais lavada. Com a derrota do dragão que os devorava, todos erguem os braços.
 */
export const RIVER_DEFS = (
  <>
    <linearGradient id="nastrond-slidr" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#A6D398" />
      <stop offset=".4" stopColor="#4F7F5C" />
      <stop offset="1" stopColor="#1C3528" />
    </linearGradient>
    <linearGradient id="nastrond-slidr-near" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5C8F68" stopOpacity={0.92} />
      <stop offset="1" stopColor="#13251C" />
    </linearGradient>
    <linearGradient id="nastrond-steel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#E6F6DC" />
      <stop offset=".5" stopColor="#7C9686" />
      <stop offset="1" stopColor="#34483E" />
    </linearGradient>
  </>
)

const ROWS = [272, 281]
// Lâminas fincadas no leito, de fileira em fileira, com o comprimento e a inclinação sorteados.
const blades = (row: number, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const x = 6 + ((k + noise(seed + k)) / n) * (W - 14)
  return sword([x, ROWS[row] + 4 + noise(seed + k + 40) * 4], pick(seed + k + 80, 13, 25) * (0.85 + row * 0.25), (noise(seed + k + 120) - 0.5) * 56, 1.2 + row * 0.4)
})
const STEEL = [blades(0, 34, 15000), blades(1, 26, 15300)]
const steel = (row: number, key: 'blade' | 'edge' | 'hilt') => STEEL[row].map((b) => b[key]).join('')
// Machados e lanças no meio delas.
const SHAFTS = [[58, 280, 34, -16], [232, 284, 38, 12], [352, 279, 32, -8], [470, 285, 40, 18], [640, 281, 36, -20]].map(([x, y, len, deg]) => {
  const [dx, dy] = [Math.sin((deg * Math.PI) / 180) * len, -Math.cos((deg * Math.PI) / 180) * len]
  const [tx, ty] = [x + dx, y + dy]
  return { pole: `M${x} ${y}L${num(tx)} ${num(ty)}`, head: `M${num(tx - 2.4)} ${num(ty + 1)}L${num(tx + dx * 0.24)} ${num(ty + dy * 0.24)}L${num(tx + 2.4)} ${num(ty)}Z` }
})

type Wader = [x: number, row: number, k: number, pose: keyof typeof POSES, harm: Harm]
const WADERS: Wader[] = [
  [42, 0, 0.92, 'wade', { chest: true }], [96, 0, 0.86, 'plead', { bare: [0] }], [154, 0, 0.9, 'grope', { belly: true }], [286, 0, 0.9, 'wade', { torn: [0] }],
  [344, 0, 0.86, 'grope', { chest: true }], [612, 0, 0.92, 'plead', { belly: true }], [654, 0, 0.86, 'wade', {}],
  [74, 1, 1.12, 'grope', { torn: [1], belly: true }], [204, 1, 1.16, 'plead', { chest: true }], [318, 1, 1.1, 'wade', { bare: [0, 1], headless: true }], [404, 1, 1.12, 'grope', { belly: true }],
  [552, 1, 1.14, 'wade', { chest: true, bare: [0] }], [630, 1, 1.1, 'plead', { torn: [0] }],
]
const CROWDS = [false, true].map((free) => [0, 1].map((at) => troop(WADERS.filter(([, r]) => r === at).map(([x, r, k, pose, harm], i) => [[x, ROWS[r] + 3], k, POSES[free ? 'plead' : pose], harm, 1500 + r * 40 + i, false]))))

// Rastro de sangue rio abaixo e o brilho nas cristas.
const streaks = (n: number, y0: number, y1: number, seed: number, len: number) => Array.from({ length: n }, (_, k) => {
  const x = noise(seed + k) * (W - len - 8) + 4
  return `M${num(x)} ${num(y0 + noise(seed + k + 60) * (y1 - y0))}q${num(len * 0.25)} ${num((noise(seed + k + 90) - 0.5) * 2)} ${num(len * pick(seed + k + 120, 0.3, 1))} 0`
}).join('')
const GLINTS = [streaks(40, 270, 280, 15600, 30), streaks(34, 281, 291, 15800, 38)]
const GORE = [streaks(16, 271, 279, 16000, 54), streaks(16, 282, 291, 16200, 70)]
const RINGS = WADERS.map(([x, r, k]) => `M${num(x - 9 * k)} ${ROWS[r] + 1}a${num(9 * k)} ${num(1.7 * k)} 0 1 0 ${num(18 * k)} 0a${num(9 * k)} ${num(1.7 * k)} 0 1 0 ${num(-18 * k)} 0`)
const DROWNED = skulls(scatter([20, 284], [660, 286], 11, 16400, 18).map((p, k): [Pt, number, number] => [p, pick(16420 + k, 2.4, 3.6), (noise(16440 + k) - 0.5) * 80]))

const wash = (r: number) => `${curve(samples(10).map((u, k): Pt => [u * W, k % 10 === 0 ? ROWS[r] + 3 : ROWS[r] + 3 + (noise(k + 16600 + r * 20) - 0.5) * 1.6]))}V300H0Z`
const BED: [number, number, number, number] = [0, 236, W, 66]

// Uma fileira: as lâminas e, por cima, a água que fecha da cintura para baixo.
const Blades = ({ r }: { r: number }) => (
  <>
    <path d={steel(r, 'hilt')} fill="#2A2A1E" stroke="#0B130F" strokeWidth={0.6} />
    <path d={steel(r, 'blade')} fill="url(#nastrond-steel)" stroke="#0E1A14" strokeWidth={0.6} />
    <path d={steel(r, 'edge')} fill="#F4FFE8" opacity={0.6} />
    {r === 1 && (
      <>
        <path d={SHAFTS.map((h) => h.pole).join('')} stroke="#1A1A12" strokeWidth={2} />
        <path d={SHAFTS.map((h) => h.pole).join('')} stroke="#6E6648" strokeWidth={0.9} />
        <path d={SHAFTS.map((h) => h.head).join('')} fill="url(#nastrond-steel)" stroke="#0E1A14" strokeWidth={0.6} />
      </>
    )}
    <path d={wash(r)} fill={`url(#nastrond-slidr${r ? '-near' : ''})`} opacity={r ? 0.96 : 0.9} />
    <path d={RINGS.filter((_, k) => WADERS[k][1] === r).join('')} fill="none" stroke={VENOM_LIT} strokeWidth={0.7} opacity={0.6} />
  </>
)

/** Três imagens: a fileira de trás inteira, os da frente, que balançam na água, e as lâminas diante deles. */
export function Slidr({ s, censored }: { s: number; censored: boolean }) {
  const free = s === 4 ? 1 : 0
  const tag = `${free}${censored ? 'c' : ''}`
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Still name={`nastrond-slidr-back-${tag}`} box={BED}>
        <path d={`${curve(samples(10).map((u, k): Pt => [u * W, k % 10 === 0 ? 269 : 269 + (noise(k + 16500) - 0.5) * 2]))}V300H0Z`} fill="url(#nastrond-slidr)" />
        <path d={GLINTS[0]} fill="none" stroke="#EFFFDC" strokeWidth={0.8} opacity={0.6} />
        <Dead f={CROWDS[free][0][Number(censored)]} tone="haze" k={0.9} />
        <Blades r={0} />
        <path d={`M0 ${ROWS[1] - 3}H${W}V300H0Z`} fill="url(#nastrond-slidr-near)" />
        <path d={GLINTS[1]} fill="none" stroke="#A9D8A0" strokeWidth={0.8} opacity={0.6} />
      </Still>
      {!censored && GORE.map((d, r) => <path key={r} d={d} fill="none" stroke={BLOOD.body} strokeWidth={2 + r} opacity={0.35 + s * 0.12} />)}
      <g>
        {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;-3 1;0 0" dur="5.6s" repeatCount="indefinite" />}
        <Still name={`nastrond-waders-${tag}`} box={BED}><Dead f={CROWDS[free][1][Number(censored)]} tone="bank" k={1.1} /></Still>
      </g>
      <Still name="nastrond-slidr-front" box={BED}>
        <Blades r={1} />
        <path d={DROWNED.bone} fill="#8FA383" stroke="#0E1A14" strokeWidth={0.6} />
        <path d={DROWNED.dark} fill="#0E1A14" />
        <path d={GLINTS[1]} fill="none" stroke="#CDEFBE" strokeWidth={0.6} opacity={0.4} transform="translate(9 3)" />
      </Still>
      {!censored && <path d={GORE[1]} fill="none" stroke={BLOOD.lit} strokeWidth={1.2} opacity={0.3 + s * 0.12} transform="translate(-14 2)" />}
      {!STILL && [120, 260, 440, 590].map((x, k) => (
        <circle key={k} cx={x} cy={287} r={1.6} fill="url(#nastrond-bubble)" opacity={0}>
          <animate attributeName="cy" values="290;284" dur={`${3 + k * 0.6}s`} begin={`${-k}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.85;1" dur={`${3 + k * 0.6}s`} begin={`${-k}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  )
}
