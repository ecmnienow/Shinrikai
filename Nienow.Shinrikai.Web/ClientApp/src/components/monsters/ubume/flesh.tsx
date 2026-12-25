import { noise, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { mixPt } from '../body/kin'
import { BLOOD, BONE, FLESH, GUT, LIVID } from './look'
import { fan } from './shapes'

/** A carne da ubume: os degradês e as peças de que toda ferida dela é feita. Censurada, nada disto aparece. */
export function FleshDefs() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('ubume-meat')} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#3C070C" />
        <stop offset=".35" stopColor={FLESH.muscle} />
        <stop offset=".75" stopColor="#B23A38" />
        <stop offset="1" stopColor="#5C1015" />
      </linearGradient>
      <radialGradient id={def.id('ubume-pit')}>
        <stop offset="0" stopColor="#080102" />
        <stop offset=".6" stopColor={FLESH.pit} />
        <stop offset="1" stopColor={FLESH.dark} />
      </radialGradient>
      <linearGradient id={def.id('ubume-bone')} x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0" stopColor={BONE.light} />
        <stop offset=".5" stopColor={BONE.skin} />
        <stop offset="1" stopColor={BONE.shade} />
      </linearGradient>
      <radialGradient id={def.id('ubume-clot')}>
        <stop offset="0" stopColor="#120204" stopOpacity={0.9} />
        <stop offset=".6" stopColor={BLOOD.dry} stopOpacity={0.55} />
        <stop offset="1" stopColor={BLOOD.dry} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('ubume-soak')}>
        <stop offset="0" stopColor={BLOOD.deep} stopOpacity={0.95} />
        <stop offset=".55" stopColor={BLOOD.wet} stopOpacity={0.6} />
        <stop offset="1" stopColor={BLOOD.wet} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('ubume-livid')}>
        <stop offset="0" stopColor={LIVID} stopOpacity={0.5} />
        <stop offset="1" stopColor={LIVID} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('ubume-lung')} cx=".35" cy=".3" r=".8">
        <stop offset="0" stopColor="#B8707C" />
        <stop offset=".6" stopColor="#6E3444" />
        <stop offset="1" stopColor="#2A0E18" />
      </radialGradient>
    </>
  )
}

/** Feixes de músculo entre duas bordas: fibras finas de grossura e cor desiguais, cada uma com a sua curva. */
export function Fibres({ from, to, count, seed, bow = 1.5, width = 0.5 }: { from: [Pt, Pt]; to: [Pt, Pt]; count: number; seed: number; bow?: number; width?: number }) {
  const strand = (i: number) => {
    const u = (i + 0.5 + 0.5 * (noise(seed + i) - 0.5)) / count
    const [a, b] = [mixPt(from[0], from[1], u), mixPt(to[0], to[1], u + 0.06 * (noise(seed + i + 40) - 0.5))]
    const m = mixPt(a, b, 0.5)
    const n = bow * (noise(seed + i + 80) - 0.3)
    return `M${pt(a)}Q${num(m[0] + n)} ${num(m[1] + n)} ${pt(b)}`
  }
  const pick = (k: number) => Array.from({ length: count }, (_, i) => (i % 3 === k ? strand(i) : '')).join('')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={pick(0)} stroke={FLESH.dark} strokeWidth={width * 1.3} opacity={0.8} />
      <path d={pick(1)} stroke={FLESH.fibre} strokeWidth={width} opacity={0.75} />
      <path d={pick(2)} stroke="#F2A89C" strokeWidth={width * 0.55} opacity={0.6} />
    </g>
  )
}

/** Sangue que corre por um caminho: o fio escuro, o vivo por cima e um brilho que desce por ele. */
export function Run({ d, w = 1.2, dur = 3.2, delay = 0 }: { d: string; w?: number; dur?: number; delay?: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={BLOOD.deep} strokeWidth={num(w * 0.8)} />
      <path d={d} stroke={BLOOD.deep} strokeWidth={num(w * 1.35)} pathLength={100} strokeDasharray="58 200" />
      <path d={d} stroke={BLOOD.wet} strokeWidth={num(w * 0.5)} />
      <path d={d} stroke={BLOOD.wet} strokeWidth={num(w * 0.9)} pathLength={100} strokeDasharray="56 200" />
      {/* A ponta: o fio de comprimento zero desenha só a bola da gota. */}
      <path d={d} stroke={BLOOD.deep} strokeWidth={num(w * 1.5)} pathLength={100} strokeDasharray="0 99.6 0 300" />
      <path d={d} stroke={BLOOD.gleam} strokeWidth={num(w * 0.3)} pathLength={100} strokeDasharray="5 3 1.5 200" strokeDashoffset={-30} opacity={0.75}>
        {!STILL && <animate attributeName="stroke-dashoffset" values="9;-104" dur={`${dur}s`} begin={`${-delay}s`} repeatCount="indefinite" />}
      </path>
    </g>
  )
}

/** Tripa: contorno, polpa, a sombra das haustras de través e a luz de cima; as formas vêm do rig ou de d. */
export function Gut({ id, d, w }: { id?: string; d?: string; w: number }) {
  const shape = (part = '') => (id ? { 'data-r': `${id}${part}` } : { d })
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path {...shape()} stroke={GUT.edge} strokeWidth={w + 1.5} />
      <path {...shape()} stroke="#84323F" strokeWidth={w} />
      <path {...shape()} stroke={GUT.skin} strokeWidth={num(w * 0.7)} transform="translate(-0.5 -0.6)" />
      <path {...shape()} stroke="#7A2C3A" strokeWidth={w} strokeDasharray={`0.6 ${num(w * 0.62)} 0.8 ${num(w * 0.45)}`} strokeLinecap="butt" opacity={0.3} />
      {id && <path data-r={`${id}.vessels`} stroke={GUT.vessel} strokeWidth={0.4} opacity={0.7} />}
      <path {...shape(id ? '.light' : '')} stroke={GUT.light} strokeWidth={num(w * 0.32)} opacity={0.22} />
      <path {...shape(id ? '.light' : '')} stroke="#FFE4DE" strokeWidth={num(w * 0.12)} strokeDasharray="4 15 1.4 8 7 21" opacity={0.9} />
    </g>
  )
}

export function Fan({ at, count, from, to, reach, seed, w = 0.8 }: { at: Pt; count: number; from: number; to: number; reach: number; seed: number; w?: number }) {
  const { threads, drops } = fan(count, from, to, reach, seed)
  return (
    <g transform={`translate(${pt(at)})`}>
      <path d={threads} fill="none" stroke={BLOOD.wet} strokeWidth={w} strokeLinecap="round" />
      <path d={drops} fill={BLOOD.deep} />
    </g>
  )
}

/** Osso roliço entre dois pontos, com a luz correndo em cima e a sombra embaixo. */
export function Shaft({ a, b, w }: { a: Pt; b: Pt; w: number }) {
  const d = `M${pt(a)}L${pt(b)}`
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={BONE.edge} strokeWidth={w + 0.7} />
      <path d={d} stroke={BONE.shade} strokeWidth={w} />
      <path d={d} stroke={BONE.skin} strokeWidth={w * 0.72} transform={`translate(0 ${num(-w * 0.12)})`} />
      <path d={d} stroke={BONE.light} strokeWidth={w * 0.24} transform={`translate(0 ${num(-w * 0.26)})`} opacity={0.9} />
    </g>
  )
}
