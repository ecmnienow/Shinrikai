import { useContext } from 'react'
import { Censored, STILL, useDef, type Pt } from '../../battle/art'
import { SLUMP_TILT } from '../Dragon'
import { NECK_VERTEBRAE } from '../parts/Skeleton'
import { Beheading } from './Falls'
import { Bleeding, BONE, BONE_EDGE, Bones, CLOT, Drips, Flesh, Flies, Hole, Maggots, Rip, Runs, Shred, Spurt, Veins } from './flesh'
import { Loop, MOVES, swing } from './Loop'
import { Cysts, Leeches } from './Rot'
import { Wounded } from './wounded'

/*
 * O pescoço: as vértebras num rasgo ao longo dele e a garganta, que o segundo golpe abre até a traqueia e o esôfago, por
 * onde ainda desce o que ele engole. Os rasgos seguintes quase o decepam, e no fim a cabeça cai e fica o toco.
 */
const NECK_HOLE: Pt = [324, 150]
const NECK_R = [[24, 9], [27, 10], [30, 11], [33, 12], [33, 12]]
const NECK_DRIPS: [Pt, number, number][] = [[[314, 166], 16, 2.6], [[340, 190], 16, 2.6], [[300, 184], 10, 2], [[326, 182], 8, 1.8]]
// Rasgos: o degrau em que abrem, a linha de cada um e a meia largura.
const NECK_RIPS: [number, Pt[], number][] = [
  [1, [[331, 192], [339, 203], [344, 215], [347, 231]], 5],
  [6, [[298, 116], [308, 118], [320, 124], [334, 134]], 4],
  [8, [[347, 164], [340, 175], [339, 189], [347, 203]], 6],
  [10, [[262, 121], [270, 113], [280, 108], [291, 107]], 6.5],
]
const THROAT: Pt[] = [[271, 117], [279, 138], [293, 160], [312, 181]]
const TRACHEA = 'M270 114C278 138 291 160 312 182'
const GULLET = 'M276 113C284 136 298 157 318 177'
const CAROTID = 'M267 120C274 142 287 163 305 182'

function Throat() {
  const def = useDef()
  return (
    <Rip id="lich-throat" spine={THROAT} w={9} seed={1200} open={0.8}>
      <g fill="none" strokeLinecap="round">
        <path d={GULLET} stroke="#2A0808" strokeWidth={5.4} />
        <path d={GULLET} stroke="#9A4438" strokeWidth={4} />
        <path d={GULLET} stroke="#F0B09C" strokeWidth={0.8} strokeDasharray="5 3" opacity={0.6} transform="translate(-0.6 -0.8)" />
        <path d={TRACHEA} stroke="#1E0808" strokeWidth={7.6} />
        <path d={TRACHEA} stroke="#6E3A32" strokeWidth={6.4} />
        <path d={TRACHEA} stroke="#A87C68" strokeWidth={6} strokeDasharray="2.6 0.9" strokeLinecap="butt" />
        <path d={TRACHEA} stroke="#FFE2CC" strokeWidth={1.1} opacity={0.4} transform="translate(-1.3 0.4)" />
        <path d={TRACHEA} stroke="#2E0A09" strokeWidth={2.4} opacity={0.45} transform="translate(1.7 -0.9)" />
        <path d={CAROTID} stroke="#1E0408" strokeWidth={3} />
        <Loop {...MOVES.pulse}><path d={CAROTID} stroke="#9A1C1C" strokeWidth={2} /></Loop>
      </g>
      {/* O bocado que ele engole, empurrando a parede do esôfago até o peito. */}
      {!STILL && (
        <ellipse rx={5.4} ry={4} fill={def.url('lich-lung')} stroke="#3A0F0C" strokeWidth={0.5} opacity={0}>
          <animateMotion path={GULLET} dur="6.5s" keyPoints="0;1;1" keyTimes="0;0.34;1" calcMode="linear" rotate="auto" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.04;0.29;0.34;1" dur="6.5s" repeatCount="indefinite" />
        </ellipse>
      )}
      {/* Furo na traqueia. */}
      <ellipse cx={285} cy={147} rx={2.4} ry={1.7} fill="#0A0203" stroke="#5E140F" strokeWidth={0.6} transform="rotate(56 285 147)" />
    </Rip>
  )
}

const CUT_BONE = (
  <>
    <circle cx={271.5} cy={92.6} r={6} fill={BONE} stroke={BONE_EDGE} strokeWidth={0.9} />
    <path d="M267.4 88.8A6 6 0 0 1 275 88" stroke="#FFF6DE" strokeWidth={0.9} opacity={0.7} />
    <path d="M266 96L262.6 99.6M276.6 95.4L280 92M269 87L266 82.6" stroke={BONE_EDGE} strokeWidth={3} />
    <path d="M266 96L262.6 99.6M276.6 95.4L280 92M269 87L266 82.6" stroke={BONE} strokeWidth={1.8} />
    <circle cx={271.5} cy={92.6} r={2.4} fill="#1E0A08" />
  </>
)
/** Toco do pescoço depois que a cabeça cai: a vértebra com o canal da medula, a traqueia, as artérias jorrando e a pele em tiras. Censurado, só o corte seco com o osso. */
function Stump({ s, hang }: { s: number; hang: number }) {
  if (useContext(Censored)) {
    return (
      <g fill="none" strokeLinecap="round">
        <ellipse cx={267} cy={98} rx={19} ry={9.5} fill="#100B08" stroke="#3A3A2C" strokeWidth={2.4} transform="rotate(-50 267 98)" />
        <path d="M255 111C254 104 258 97 264 90S275 82 280 84" stroke="#8E8F74" strokeWidth={1} opacity={0.7} />
        {CUT_BONE}
      </g>
    )
  }
  return (
    <g>
      {[[256, 111, 14], [260, 107, 20], [282, 88, 11]].map(([x, y, len], k) => (
        <g key={k} transform={`rotate(${hang} ${x} ${y})`}><Shred at={[x, y]} len={len} w={3.4} seed={1230 + k * 9} s={s} /></g>
      ))}
      <Flesh id="lich-neck-stump" c={[267, 98]} rx={19} ry={9.5} angle={40} seed={1210} rot={-50} />
      <g fill="none" strokeLinecap="round">
        {CUT_BONE}
        <circle cx={261.6} cy={104} r={3.7} fill="#0A0203" stroke="#E2CDB4" strokeWidth={1.4} />
        <circle cx={261.6} cy={104} r={4.6} stroke="#5E140F" strokeWidth={0.7} />
        <ellipse cx={266} cy={101} rx={2.6} ry={1.4} fill="#2A0808" stroke="#B0584A" strokeWidth={1.2} transform="rotate(-50 266 101)" />
      </g>
      {/* Medula: o cordão branco que pende do canal, desfiado nas raízes dos nervos. */}
      <g transform={`translate(271 92) rotate(${hang})`}>
        <Loop {...swing(9)} delay={0.4} fill="none" strokeLinecap="round">
          <path d="M0 0C-8 -5 -16 0 -15 10C-14.4 17 -18 22 -16 30" stroke={CLOT} strokeWidth={3} />
          <path d="M0 0C-8 -5 -16 0 -15 10C-14.4 17 -18 22 -16 30" stroke="#EADFC8" strokeWidth={1.8} />
          <path d="M-15 8l-5 6M-15.4 15l4.6 6M-16.4 22l-4.6 6M-16 29l3 6M-16 30l-2.6 6" stroke="#D9BFA0" strokeWidth={0.8} />
        </Loop>
      </g>
      {s < 4 && <Spurt at={[264, 94]} deg={-128} len={30} />}
      {s < 4 && <Spurt at={[259, 103]} deg={-164} len={22} delay={0.12} />}
      <Maggots at={[274, 99]} n={6} seed={1250} r={4} k={0.8} />
    </g>
  )
}

export function Neck({ s, late }: { s: number; late: number }) {
  const { n } = useContext(Wounded)
  const hang = late === 2 ? -SLUMP_TILT : 0
  return (
    <g>
      <Veins list={[[[336, 176], 60, 16], [[306, 132], -120, 10], [[298, 170], 100, 9]]} />
      <g clipPath="url(#dragon-neck-clip)">
        <Runs list={[[[306, 164], [342, 176], 40, 9], ...(n >= 2 ? [[[280, 152], [314, 184], 26, 8] as [Pt, Pt, number, number]] : [])]} />
      </g>
      {n < 2 ? <Flesh id="dracolich-throat" c={[288, 150]} rx={8 + s} ry={16 + s * 2} angle={55} seed={71} rot={-35} /> : <Throat />}
      <Hole id="dracolich-neck" c={NECK_HOLE} rx={NECK_R[s][0]} ry={NECK_R[s][1]} seed={27} angle={55} rot={52}>
        <Bones list={NECK_VERTEBRAE} />
      </Hole>
      <Maggots at={[316, 146]} n={5 + s * 2} seed={1260} r={6} k={0.75} />
      {NECK_RIPS.filter(([from]) => from <= n).map(([from, spine, w], k) => <Rip key={from} id={`lich-neck-rip-${from}`} spine={spine} w={w} seed={1270 + k * 11} />)}
      <Drips list={NECK_DRIPS.slice(0, 2 + s)} s={s} hang={hang} />
      <Bleeding list={[[[326, 162], 16, 0], [[300, 176], 14, 1], [[340, 208], 16, 1]]} s={s} hang={hang} />
      {n >= 8 && s < 4 && late < 2 && <Spurt at={[340, 182]} deg={-160} len={20} delay={0.1} k={0.8} />}
      {(late === 2 || s === 4) && <Stump s={s} hang={hang} />}
      {late === 2 && <Beheading />}
      {n >= 3 && s < 4 && late < 2 && <Leeches list={[[[296, 172], 0.8, 20], [[352, 226], 0.9, -8]]} hang={hang} />}
      <Cysts at={[352, 188]} k={0.8} />
      <Flies at={[320, 140]} n={2} seed={1290} r={18} />
    </g>
  )
}
