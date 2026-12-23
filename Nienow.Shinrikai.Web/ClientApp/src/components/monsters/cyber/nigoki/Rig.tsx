import { createContext, Fragment, memo, useContext, type CSSProperties, type ReactNode } from 'react'
import { num, type Pt } from '../../../battle/art'
import { go } from '../../parts/Mech'
import { HIP, LIMBS, NECK_NODES, TAIL_NODES, toFar } from './frame'
import type { Hinge, Piece } from './kit'
import { PIECES } from './modules'

/** Vinte degraus de dano, como no primeiro dragão cibernético. */
export const STEPS = 20
export const Step = createContext(0)
/** O que sobra no lugar de uma peça que caiu, a brasa ou o vazamento: fica na junta e na camada dela, para acompanhar o corpo. */
export const Scars = createContext(new Map<Piece, ReactNode>())
/** Cansaço, de 0 a 1: começa no degrau 8 e chega ao fim no último de pé. */
export const tiredness = (n: number) => Math.max(0, (n - 8) / (STEPS - 9))

/** Módulo inteiro. */
export const Shape = memo(function Shape({ piece, n = 0 }: { piece: Piece; n?: number }) {
  return <g fillRule="evenodd" dangerouslySetInnerHTML={{ __html: piece.html(piece.live ? n : 0) }} />
})
export const worn = ({ from = Infinity, opens = 0 }: Piece, n: number) => n < from && n >= opens
/** O que sobra na junta neste degrau, do fundo para a frente. layer: só o que vai por dentro ou por fora;
 * plain: sem a dobra própria, que quem chama já deu. */
export function Slot({ name, layer, plain }: { name: string; layer?: keyof typeof PIECES; plain?: boolean }) {
  const n = useContext(Step)
  const scars = useContext(Scars)
  if (layer == null) return <><Slot name={name} layer="inner" plain={plain} /><Slot name={name} layer="outer" plain={plain} /></>
  return (PIECES[layer][name] ?? []).map((p) => {
    if (!worn(p, n)) return <Fragment key={p.id}>{scars.get(p)}</Fragment>
    if (n === STEPS) return <Fold key={p.id} of={p.folds ?? []}><Shape piece={p} n={n} /></Fold>
    return p.hinge && !plain ? <Hinged key={p.id} hinge={p.hinge}><Shape piece={p} n={n} /></Hinged> : <Shape key={p.id} piece={p} n={n} />
  })
}

/**
 * Juntas: o pivô, o giro em graus que cada uma já cedeu no último degrau de pé (tired; a cabeça gira ao contrário, para
 * seguir encarando) e, na derrota, o giro da queda (fall), quando ele começa (wait) e quanto dura (len), em segundos: os
 * joelhos cedem primeiro, a asa desaba, o pescoço vai atrás e a cabeça bate por último. sink é o quanto a junta desce
 * nela. move é a regra do CSS que a mexe, e share, a parte dela no giro das que dobram juntas; k, a vez na onda da cauda.
 */
type JointSpec = { at: Pt; tired?: number; fall?: number; sink?: number; wait?: number; len?: number; move?: string; share?: number; k?: number }
// Na queda, a nuca recua antes de a base ceder: a cabeça fica para trás e bate por último, em vez de o pescoço descer reto.
const NECK_SHARES = ([['neck', 1 / 3, 109], ['neck', 1 / 3, 29], ['neck', 1 / 3, 0], ['nape', 1 / 2, -28], ['nape', 1 / 2, -49]] as const)
  .map(([move, share, fall], i): [string, JointSpec] => [`neck${i}`, { at: NECK_NODES[i].at, tired: (move === 'neck' ? 9 : 5) * share, fall, ...(move === 'neck' ? { wait: 0.95, len: 1.1 } : { wait: 0.6, len: 0.9 }), move, share }])
const TAIL_SHARES = [0, 0, 0.04, 0.08, 0.1, 0.12, 0.14, 0.16, 0.17, 0.19].map((share, i): [string, JointSpec] => [`tail${i}`, { at: TAIL_NODES[i].at, move: share ? 'tail' : undefined, share, k: i }])
const KNEES = { wait: 0.55, len: 0.75 }
const LIMP = { wait: 1.15, len: 0.65 }
const claw = (at: Pt, fall: number): JointSpec => ({ at, fall, wait: 0.55, len: 0.35 })
const JOINTS: Record<string, JointSpec> = {
  hip: { at: HIP, fall: 25, sink: 107, ...KNEES },
  haunch: { at: HIP, fall: 59, ...KNEES }, shank: { at: LIMBS.haunch[2], fall: -107, ...KNEES },
  farThigh: { at: LIMBS.farHind[0], fall: -96, ...KNEES }, farShin: { at: LIMBS.farHind[1], fall: 84, ...KNEES }, farFoot: { at: LIMBS.farHind[2], fall: -48, ...KNEES },
  torso: { at: [122, 330], tired: 2.5, fall: -9, ...KNEES },
  ...Object.fromEntries(NECK_SHARES),
  head: { at: [320, 82], tired: -9, fall: -82, wait: 0.95, len: 1.1 },
  jaw: { at: [357, 76], tired: 4, fall: -25, wait: 1.4, len: 0.5 },
  gullet: { at: [357, 76], tired: 2, fall: -14, wait: 1.4, len: 0.5 },
  wing: { at: [250, 188], tired: -13, fall: -83, wait: 0.75, len: 1.05 },
  // Os dedos fecham antes de a asa bater, senão a ponta do mestre varreria por baixo do chão, e deitam por último.
  fan: { at: [163, 50], tired: -7, fall: -56, wait: 0.6, len: 0.75 },
  finger1: { at: [156, 48], tired: 3, fall: 12, ...LIMP }, finger2: { at: [160, 52], fall: 32, ...LIMP }, finger3: { at: [161, 58], tired: -2, fall: 51, ...LIMP },
  nearArm: { at: LIMBS.near[0], fall: 13, ...KNEES }, near: { at: [283, 285], tired: -2.5, fall: -122, ...KNEES }, nearPaw: { at: LIMBS.near[2], fall: 90, ...KNEES },
  farArm: { at: LIMBS.far[0], fall: 65, ...KNEES }, far: { at: [372, 285], tired: -2.5, fall: -175, ...KNEES }, farPaw: { at: LIMBS.far[2], fall: 95, ...KNEES },
  clawN0: claw([279, 404], 40), clawN1: claw([308, 403], -55), clawN2: claw([332, 402], -55), clawN3: claw([349, 398], -50),
  clawF0: claw(toFar(0)([279, 404]), 40), clawF1: claw(toFar(1)([308, 403]), -50), clawF2: claw(toFar(2)([332, 402]), -50), clawF3: claw(toFar(3)([349, 398]), -50),
  ...Object.fromEntries(TAIL_SHARES),
}
JOINTS.fin = { ...JOINTS.finger1, move: 'finger1', fall: -14 }
/** Junta que leva cada junta ou peça de outro nome, como o Body as monta. */
const CARRIER: Record<string, string | undefined> = {
  girdle: 'torso', shoulder: 'torso', block: 'torso', elbow: 'torso', near: 'torso', far: 'torso', wing: 'torso', neck0: 'torso', neck1: 'neck0', neck2: 'neck1', neck3: 'neck2', neck4: 'neck3',
  head: 'neck4', brow: 'head', jaw: 'head', palate: 'head', gullet: 'head', floor: 'jaw', arm: 'wing', fan: 'wing', cap: 'fan', web2: 'fan', finger1: 'fan', finger2: 'fan', finger3: 'fan', web1: 'finger1', web3: 'finger3', fin: 'fan',
  clawN0: 'near', clawN1: 'near', clawN2: 'near', clawN3: 'near', clawF0: 'far', clawF1: 'far', clawF2: 'far', clawF3: 'far',
}
/** Onde o cansaço do degrau n deixou o centro de uma peça e o quanto a girou, em graus: é dali que ela cai. */
export const tiredAt = ({ slot, c }: Piece, n: number) => {
  let [at, turn]: [Pt, number] = [c, 0]
  for (let name: string | undefined = slot; name != null; name = CARRIER[name]) {
    const { at: pivot, tired = 0 } = JOINTS[name] ?? { at }
    const deg = tired * tiredness(n)
    at = go(pivot, deg, at[0] - pivot[0], at[1] - pivot[1])
    turn += deg
  }
  return { at, turn }
}
/** Juntas que só existem na derrota, de fora para dentro. */
export const Fold = ({ of, children }: { of: string[]; children: ReactNode }) => (useContext(Step) === STEPS ? of.reduceRight((inner, name) => <Joint name={name}>{inner}</Joint>, children) : children)
const origin = ([x, y]: Pt) => `${x}px ${y}px`

/**
 * Junta em quatro camadas, cada uma dona de um movimento, para eles se somarem: pose (cansaço e queda), act (golpe e
 * ataque), gest (os gestos do ciclo de 18 s) e idle (a respiração). Os movimentos estão no CSS, por nome.
 */
export function Joint({ name, children }: { name: string; children: ReactNode }) {
  const n = useContext(Step)
  const { at, tired = 0, fall = 0, sink = 0, wait = 0, len = 1, move = name, share = 1, k = 0 } = JOINTS[name]
  if (share === 0) return <g>{children}</g>
  const o = { transformOrigin: origin(at) }
  return (
    <g className={`nigo-pose${n === STEPS ? ' down' : ''}`} style={{ ...o, '--pose': `${num(tired * tiredness(n))}deg`, '--fall': `${num(fall)}deg`, '--sink': `${sink}px`, '--wait': `${wait}s`, '--len': `${len}s`, '--share': share.toFixed(3), '--k': k } as CSSProperties}>
      <g className={`nigo-act nigo-${move}`} style={o}>
        <g className={`nigo-gest nigo-${move}-gest`} style={o}>
          <g className={`nigo-idle nigo-${move}-idle`} style={o}>{children}</g>
        </g>
      </g>
    </g>
  )
}

/** Espinho que eriça ou garra que tamborila, no próprio pivô. */
export const Hinged = ({ hinge: { at, lift, k }, claw, children }: { hinge: Hinge; claw?: boolean; children: ReactNode }) => (
  <g className={claw ? 'nigo-claw' : 'nigo-spike'} style={{ transformOrigin: origin(at), '--lift': `${lift}deg`, '--k': k } as CSSProperties}>{children}</g>
)

/**
 * Garras de cada pata, de trás para a frente. Duas da de trás vêm da mesma forma (as), uma delas deslocada (move).
 */
const CLAWS = {
  clawN3: {}, clawN2: {}, clawN1: {}, clawN0: {}, clawF0: {}, clawF1: {}, clawF2: {}, clawF3: {}, clawH: {},
  middleH: { as: 'hook', hinge: { at: [236, 387], lift: -7, k: 10 } },
  innerH: { as: 'hook', move: 'translate(-13.5 .6)', hinge: { at: [223, 388], lift: -7, k: 11 } },
} satisfies Record<string, { as?: string; move?: string; hinge?: Hinge }>
export const Claws = ({ of }: { of: (keyof typeof CLAWS)[] }) => of.map((name) => {
  const { as = name, move, hinge }: { as?: string; move?: string; hinge?: Hinge } = CLAWS[name]
  const [armored] = PIECES.outer[as]
  return <Fold key={name} of={name in JOINTS ? [name] : []}><Hinged claw hinge={hinge ?? armored.hinge!}><g transform={move}><Slot name={as} plain /></g></Hinged></Fold>
})
