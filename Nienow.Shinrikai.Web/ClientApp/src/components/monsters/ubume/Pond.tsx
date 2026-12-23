import { useContext } from 'react'
import { Censored, noise, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { clip } from '../nure/clips'
import { drawArm } from '../nure/arm'
import { read } from '../nure/gestures'
import { drawHand, type GripName } from '../nure/hand'
import { mixPt, type Pen } from '../nure/kin'
import { limbOf } from '../nure/rig'
import { BLOOD, BONE, FLESH } from './look'
import { rip } from './shapes'

/*
 * As mortas do Lago de Sangue (chi no ike jigoku): o inferno para onde iam as mulheres mortas no parto, e de onde o nagare
 * kanjō as tirava. A partir da metade da vida os braços delas saem do rio e a puxam para baixo. São o braço e a mão em 3D do
 * rig, assados uma vez em poses paradas; só o balanço é animado.
 */
type Drawn = Record<string, string>
const LIGHT: Pt = [-0.5, -0.86]
/** Pose de um braço erguido, com o ombro em (332, 136): pulso, para onde o cotovelo aponta, giro e dobra da mão. */
function bake([x, y]: Pt, pole: number, turn: number, flex: number, grip: GripName): Drawn {
  const out: Drawn = {}
  const none = () => {}
  const ink: Pen = { has: () => true, d: (key, d) => { out[key] = d }, fade: none, move: none, turn: none }
  const still = clip(1, [[0, x, y, 8, pole, 0.3, -0.3, turn, flex, 0], [1, x, y, 8, pole, 0.3, -0.3, turn, flex, 0]], [[0, grip], [1, grip]])
  const { bones, hand } = limbOf('near', () => read('near', still, 0), 0, { calm: 0 })
  drawArm(ink, 'arm', bones, { light: LIGHT, wrist: 0.9, scales: 0, fin: 0 })
  drawHand(ink, 'hand', hand, LIGHT, 0.5)
  return out
}
const POSES = [
  bake([352, 62], -1, -30, -24, 'claw'), bake([326, 58], -1, 20, 10, 'splay'), bake([366, 74], -1, -60, 30, 'spasm'), bake([340, 60], 1, 60, -10, 'clutch'), bake([306, 70], 1, -10, 20, 'claw'),
]

/** Sem pele: músculo molhado, com o brilho do sangue e as unhas que sobraram. */
function Arm({ pose, old }: { pose: Drawn; old: boolean }) {
  const [skin, tone, lit] = old ? [BONE.skin, BONE.edge, BONE.light] : ['#8A1E26', '#2C0408', BLOOD.gleam]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={pose['arm.skin']} fill={skin} stroke={tone} strokeWidth={1.4} style={{ paintOrder: 'stroke' }} />
      <path d={pose['arm.shade']} fill={FLESH.dark} opacity={0.5} />
      <path d={pose['arm.lines']} fill="none" stroke={FLESH.dark} strokeWidth={0.9} opacity={0.8} />
      <path d={pose['arm.veins']} fill="none" stroke={old ? BLOOD.wet : '#D8645C'} strokeWidth={0.9} />
      <path d={pose['arm.lit']} fill="none" stroke={lit} strokeWidth={0.9} opacity={0.75} />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <g key={k}>
          <path d={pose[`hand.${k}.skin`]} fill={skin} stroke={tone} strokeWidth={1.1} style={{ paintOrder: 'stroke' }} />
          <path d={pose[`hand.${k}.patch`]} fill={skin} />
          <path d={pose[`hand.${k}.shade`]} fill={FLESH.dark} opacity={0.5} />
          <path d={pose[`hand.${k}.lit`]} fill="none" stroke={lit} strokeWidth={0.6} opacity={0.8} />
          <path d={pose[`hand.${k}.line`]} fill="none" stroke={tone} strokeWidth={0.4} />
          <path d={pose[`hand.${k}.nail`]} fill="#D8C8A8" stroke={tone} strokeWidth={0.3} />
        </g>
      ))}
    </g>
  )
}

/** Braço da morta k saindo da água: onde, a escala (negativa espelha), o giro, a pose e o degrau em que ela emerge. */
type Dead = { x: number; y: number; k: number; flip: boolean; turn: number; pose: number; at: number; old: boolean }
const BEHIND: Dead[] = [
  { x: 446, y: 332, k: 0.86, flip: true, turn: -8, pose: 1, at: 6, old: false },
  { x: 292, y: 330, k: 0.8, flip: false, turn: 6, pose: 0, at: 8, old: true },
  { x: 500, y: 326, k: 0.74, flip: true, turn: 10, pose: 4, at: 9, old: false },
  { x: 240, y: 324, k: 0.7, flip: false, turn: -6, pose: 2, at: 10, old: false },
]
// As da frente agarram a mortalha.
const BEFORE: Dead[] = [
  { x: 316, y: 344, k: 0.98, flip: false, turn: 10, pose: 2, at: 7, old: false },
  { x: 420, y: 342, k: 0.98, flip: true, turn: 2, pose: 0, at: 6, old: false },
  { x: 380, y: 350, k: 0.92, flip: true, turn: 12, pose: 3, at: 9, old: true },
  { x: 340, y: 354, k: 0.96, flip: false, turn: -14, pose: 4, at: 11, old: false },
]
export function PondHands({ n, front }: { n: number; front: boolean }) {
  return (
    <g>
      {(front ? BEFORE : BEHIND).map(({ x, y, k, flip, turn, pose, at, old }, i) => n >= at && (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g transform={`translate(${num((flip ? -1 : 1) * 14 * k)} ${num((front ? 296 : 290) - y)})`} fill="none" stroke="#F0A09A">
            {[0, 1].map((r) => (
              <ellipse key={r} rx={num(9 * k)} ry={num(2.2 * k)} strokeWidth={0.8} opacity={r ? 0 : 0.5}>
                {!STILL && r === 1 && <animate attributeName="rx" values={`${num(8 * k)};${num(26 * k)}`} dur={`${num(2.4 + i * 0.4)}s`} repeatCount="indefinite" />}
                {!STILL && r === 1 && <animate attributeName="opacity" values="0.7;0" dur={`${num(2.4 + i * 0.4)}s`} repeatCount="indefinite" />}
              </ellipse>
            ))}
          </g>
          <g className="ubume-rise">
            <g transform={`rotate(${turn}) scale(${flip ? -k : k} ${k})`}>
              {!STILL && <animateTransform attributeName="transform" type="rotate" additive="sum" values={`-3;${4 + 2 * noise(i)};-1;3;-3`} dur={`${num(3.2 + i * 0.7)}s`} repeatCount="indefinite" />}
              <g transform="translate(-332 -136)"><Arm pose={POSES[pose]} old={old} /></g>
            </g>
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Ataque: o Lago de Sangue se levanta num paredão e desaba sobre o aluno, à esquerda, com as mortas se atirando por cima dele.
 * Desenhado com a base em y = 0.
 */
const WALL = 'M-138 4C-124 -4 -128 -26 -112 -40C-106 -56 -92 -58 -84 -70C-72 -78 -62 -74 -52 -86C-40 -96 -22 -88 -10 -98C6 -106 20 -94 36 -99C54 -102 62 -86 80 -86C96 -84 102 -70 118 -66C138 -60 146 -44 168 -36C192 -28 214 -8 270 4Z'
// Crista do paredão, de onde saem a espuma e as garras de água que se dobram para o lado do aluno.
const CREST: Pt[] = [[-130, 2], [-118, -26], [-104, -48], [-84, -68], [-52, -84], [-10, -96], [36, -98], [80, -85], [118, -65], [168, -36]]
const crest = (u: number) => {
  const k = Math.min(CREST.length - 1.001, u * (CREST.length - 1))
  return mixPt(CREST[Math.floor(k)], CREST[Math.floor(k) + 1], k % 1)
}
const CLAWS = Array.from({ length: 13 }, (_, i) => {
  const [x, y] = crest(0.08 + 0.72 * ((i + 0.4 * noise(i)) / 13))
  const [len, lift, w] = [20 + 26 * noise(i * 3.7), 12 + 24 * noise(i * 5.9), 5 + 6 * noise(i * 2.3)]
  const tip: Pt = [x - len, y - lift + 6]
  return {
    d: `M${num(x - w)} ${num(y + 12)}C${num(x - w - 2)} ${num(y - lift * 0.6)} ${num(x - len * 0.4)} ${num(y - lift * 1.1)} ${pt(tip)}C${num(x - len * 0.5)} ${num(y - lift * 0.72)} ${num(x + w * 0.3)} ${num(y - lift * 0.4)} ${num(x + w)} ${num(y + 12)}Z`,
    rim: `M${num(x + w * 0.8)} ${num(y + 6)}C${num(x + w * 0.3)} ${num(y - lift * 0.42)} ${num(x - len * 0.5)} ${num(y - lift * 0.74)} ${pt(tip)}`, tip, r: 1 + 1.6 * noise(i * 7.7),
  }
})
const LACE = Array.from({ length: 70 }, (_, i) => {
  const [x, y] = crest(noise(i * 2.7))
  const sink = noise(i * 4.1) ** 2.2
  return { x: x + 6 * (noise(i + 11) - 0.5) + 18 * sink, y: y + 3 + 46 * sink, r: (1.3 + 4.4 * noise(i * 6.3) ** 1.6) * (1 - 0.6 * sink), pale: noise(i + 40) > 0.45 }
})
const FLOWS = ['M-116 0C-112 -20 -98 -42 -80 -60', 'M-88 1C-86 -22 -68 -54 -44 -76', 'M-52 2C-52 -26 -36 -60 -10 -86', 'M-14 2C-16 -26 0 -60 24 -86', 'M26 2C22 -20 38 -54 60 -78', 'M70 2C66 -16 82 -42 102 -62', 'M116 2C114 -8 126 -26 144 -42', 'M164 2C162 -4 172 -12 184 -18']
const REACHING: [Pt, number, number, number][] = [[[128, -58], 0.94, -16, 0], [[70, -78], 1.06, -34, 4], [[18, -84], 1.1, -12, 1], [[-26, -80], 1.04, -48, 2], [[-66, -66], 1.06, -26, 0], [[-98, -40], 1, -62, 3], [[44, -70], 0.96, -62, 3]]
const FOAM = Array.from({ length: 54 }, (_, i) => ({ x: -170 + 300 * noise(i * 2.9), y: -84 - 74 * noise(i * 4.7), r: 0.7 + 3 * noise(i * 6.1) ** 3 }))
// O paredão: de sangue ou, censurado, da água barrenta do rio, sem as mortas.
const RED = { wave: ['#C8202C', '#8A0F18', '#4A060C', '#2A0306'], tongue: '#A3121C', flow: ['#D8323C', '#2E0408'], thin: '#F0807C', lip: '#F4A09A', foam: ['#D8424A', '#A3121C'] }
const MUDDY = { wave: ['#8FA3A8', '#5E6E6E', '#3A423E', '#1E2422'], tongue: '#74888C', flow: ['#A9BCC0', '#232A28'], thin: '#DCEAEE', lip: '#F2F8FA', foam: ['#FFFFFF', '#C4D6DC'] }
export function Surge() {
  const def = useDef()
  const censored = useContext(Censored)
  const { wave, tongue, flow, thin, lip, foam } = censored ? MUDDY : RED
  return (
    <g transform="translate(250 298)">
      <linearGradient id={def.id('ubume-wave')} x1="0" y1="0" x2="0" y2="1">
        {wave.map((tint, i) => <stop key={tint} offset={[0, 0.32, 0.78, 1][i]} stopColor={tint} />)}
      </linearGradient>
      <g className="ubume-surge">
        {CLAWS.map(({ d }) => <path key={d} d={d} fill={tongue} />)}
        {!censored && REACHING.map(([[x, y], k, turn, pose], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k}) translate(-332 -112)`}><Arm pose={POSES[pose]} old={i % 3 === 2} /></g>
        ))}
        <path d={WALL} fill={def.url('ubume-wave')} />
        <g fill="none" strokeLinecap="round">
          {FLOWS.map((d, i) => <path key={d} d={d} stroke={flow[i % 2]} strokeWidth={num(1.6 + 2.4 * noise(i))} strokeDasharray={['26 14 9 30', '40 12 60 20', '12 22 34 9'][i % 3]} opacity={0.3} />)}
          {[[5, 3], [12, 9], [-6, 6]].map(([x, y], k) => FLOWS.map((d, i) => <path key={`${k} ${i}`} d={d} stroke={thin} strokeWidth={0.8} strokeDasharray={['7 21 3 34', '4 30 11 26', '9 40 2 18'][(i + k) % 3]} opacity={0.5} transform={`translate(${x} ${y})`} />))}
          <path d="M-111 -39C-105 -55 -91 -57 -83 -69C-71 -77 -61 -73 -51 -85C-39 -95 -21 -87 -9 -97C7 -105 21 -93 37 -98C55 -101 63 -85 81 -85C97 -83 103 -69 119 -65" stroke={lip} strokeWidth={1.8} strokeDasharray="34 5 12 4 50 7" opacity={0.8} />
        </g>
        {CLAWS.map(({ rim, tip: [x, y], r }) => (
          <g key={rim}>
            <path d={rim} fill="none" stroke={lip} strokeWidth={1.2} strokeLinecap="round" opacity={0.75} />
            <path d={`M${num(x - 3)} ${num(y + 2)}q-1.6 ${num(r)} -0.4 ${num(r * 2)}q1.6 -0.6 0.4 ${num(-r * 2)}ZM${num(x - 8)} ${num(y + 5)}q-1.4 ${num(r)} -0.4 ${num(r * 1.6)}q1.4 -0.4 0.4 ${num(-r * 1.6)}Z`} fill={foam[0]} />
          </g>
        ))}
        {LACE.map(({ x, y, r, pale }, i) => <ellipse key={i} cx={num(x)} cy={num(y)} rx={num(r * 1.5)} ry={num(r)} fill={pale ? lip : foam[0]} opacity={0.72} />)}
        {FOAM.map(({ x, y, r }, i) => <ellipse key={i} cx={num(x)} cy={num(y)} rx={num(r * 1.3)} ry={num(r)} fill={foam[i % 4 ? 1 : 0]} />)}
      </g>
    </g>
  )
}

/** O que bateu no vidro do aluno: borrões rasgados para um lado, com respingos, que escorrem em fios desiguais. */
const SMEARS = Array.from({ length: 22 }, (_, i) => {
  const [x, y, r] = [-4 + 230 * noise(i * 4.3) ** 1.8, 8 + 230 * noise(i * 2.7 + 5), 3 + 15 * noise(i * 7.9) ** 2.4]
  const bits = [0, 1, 2, 3].map((k) => {
    const [d, a] = [r * (1.4 + 1.6 * noise(i * 9 + k)), -20 + 60 * noise(i * 5 + k * 3)]
    return rip([x + d * Math.cos((a * Math.PI) / 180), y + d * Math.sin((a * Math.PI) / 180)], r * 0.26 * noise(i + k) + 0.5, r * 0.15 + 0.4, i + k, 0.4, 8)
  }).join('')
  const drips = [0, 1, 2].filter((k) => k === 0 || noise(i * 3 + k) > 0.5).map((k) => ({ x: x + r * (k - 0.8) * 0.7, y: y + r * 0.3, run: r * (1.6 + 4.6 * noise(i * 3.3 + k)), w: r * (0.12 + 0.12 * noise(i + k * 7)) + 0.5 }))
  return { splat: rip([x, y], r * 1.25, r * 0.8, i * 13, 0.6, 18) + bits, drips, glint: [x - r * 0.4, y - r * 0.35, r * 0.16] }
})
export function Smears() {
  const censored = useContext(Censored)
  const [dark, wet, glint] = censored ? ['#9DB4BE', '#B9CDD6', '#FFFFFF'] : ['#8E0F18', BLOOD.wet, BLOOD.gleam]
  return (
    <g className="ubume-smears">
      {SMEARS.map(({ splat, drips, glint: [x, y, r] }, i) => (
        <g key={i}>
          {drips.map((p, k) => <path key={k} className="ubume-smear-run" d={`M${num(p.x)} ${num(p.y)}v${num(p.run)}`} fill="none" stroke={dark} strokeOpacity={censored ? 0.45 : 1} strokeWidth={num(p.w * 2)} strokeLinecap="round" pathLength={1} />)}
          <path d={splat} fill={i % 3 ? dark : wet} fillOpacity={censored ? 0.45 : 1} />
          <ellipse cx={num(x)} cy={num(y)} rx={num(r * 1.6)} ry={num(r)} fill={glint} opacity={0.55} />
        </g>
      ))}
    </g>
  )
}
