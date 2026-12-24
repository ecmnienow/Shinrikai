import { useDef } from '../../battle/art'
import type { Side } from '../nure/clips'
import { ForearmArt, HandArt, type LimbLook } from '../nure/Limbs'
import { Sleeve, SleeveCast, type SleeveLook } from '../tamamo/SleeveArt'
import { spiderlet } from './cloth'
import { PLACE } from './gestures'
import { CHITIN, EDGE, GOLD, KIMONO, MOONLIGHT, RED, SKIN } from './look'
import { COATS } from './rig'
import { SleeveScene, SleeveWeb } from './Robe'

/*
 * Braços da Jorōgumo, que o rig (rig.ts) preenche: a pele e a mão da Nure-onna, o furisode bordado e a seda dos dedos. As mãos entregam o
 * disfarce antes do rosto: a cada faixa a pele escurece dos dedos para cima, as unhas viram garras e escudos de quitina, com cerdas e o
 * amarelo da pata, tomam o antebraço.
 */
// A mão já tomada pela aranha: pele, contorno e sombra por faixa; a do antebraço continua a do corpo.
const HAND = [SKIN[0], '#E6D4D4', '#8F7B8E', '#54465C', '#584C5C']
const TONE = ['#A48780', '#8E7078', '#46344C', '#1C1428', '#1E1628']
const FLESH = ['#C98A80', '#B57C7C', '#5E475E', '#2E2338', '#302638']
const NAIL = [RED, '#5E0A1C', CHITIN.base, CHITIN.base, CHITIN.base]
const limb = (s: number): LimbLook => ({ skin: SKIN[s], tone: '#A48780', flesh: '#C98A80', glow: '#E4D8FA', nail: RED, vein: '#9A90C8' })
const hand = (s: number, lure: boolean): LimbLook => ({ skin: HAND[s], tone: TONE[s], flesh: FLESH[s], glow: s < 2 ? '#E4D8FA' : CHITIN.rim, nail: lure ? RED : NAIL[s], blush: lure ? '#F29A9E' : undefined })

const FURISODE: Omit<SleeveLook, 'cloth'> = {
  id: 'joro-sleeve', seam: { near: 'M330 116H354V152H330Z', far: 'M367 116H391V152H367Z' }, edge: EDGE, fold: '#07040F', ridge: '#A98BE0',
  light: { near: '#C9B6F4', far: MOONLIGHT }, inside: '#7A0E26', lining: '#C01C3E', lips: ['#B4163A', '#F1E7DE', '#C01C3E'],
}
// Derrotada, o alto do braço já não pega luz.
const LOOKS = KIMONO.map((cloth, s): SleeveLook => ({ ...FURISODE, cloth, light: s < 4 ? FURISODE.light : { near: cloth, far: cloth } }))

/** Barra acolchoada (fuki): o rolo vermelho com a luz, da ponta de dentro à abertura; rasgada, só sobra a borda de fora, e a barra pende em fios. */
function Fuki({ side, s }: { side: Side; s: number }) {
  const edges = s < 2 ? ['hem', 'side'] : ['side']
  return (
    <g fill="none" strokeLinecap="round">
      {edges.map((part) => <path key={part} data-r={`${side}.${part}`} stroke="#5E0820" strokeWidth={3.4} />)}
      {edges.map((part) => <path key={part} data-r={`${side}.${part}`} stroke="#B4163A" strokeWidth={2.6} />)}
      {edges.map((part) => <path key={part} data-r={`${side}.${part}`} stroke="#F0708A" strokeWidth={0.7} opacity={0.75} transform="translate(-.4 -.5)" />)}
      {s >= 2 && <path data-r={`${side}.fray`} stroke="#B4163A" strokeWidth={0.45} />}
    </g>
  )
}

/** O escuro com as veias que ele empurra, os escudos de quitina e as cerdas do antebraço. */
const Chitin = ({ side, s }: { side: Side; s: number }) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    {COATS.map((_, k) => <path key={k} data-r={`${side}.coat.${k}`} fill={HAND[s]} opacity={[0.9, 0.6, 0.42, 0.28][k]} />)}
    <path data-r={`${side}.creep`} fill="none" stroke={HAND[s]} strokeWidth={0.8} opacity={0.7} />
    <path data-r={`${side}.setae`} fill="none" stroke={CHITIN.deep} strokeWidth={0.4} />
    <path data-r={`${side}.plates`} fill={CHITIN.base} stroke={CHITIN.lit} strokeWidth={0.35} />
    <path data-r={`${side}.flecks`} fill="none" stroke="#D8AE34" strokeWidth={0.8} opacity={0.35 + 0.65 * GOLD[s]} />
  </g>
)
const Fingers = ({ side, part, s, lure }: { side: Side; part: 'hand' | 'grip'; s: number; lure: boolean }) => (
  <g>
    <HandArt id={`${side}.${part}`} look={hand(s, lure)} />
    {!lure && part === 'grip' && [0, 1].map((k) => <path key={k} data-r={`${side}.tips.${k}`} fill="#1C101E" opacity={0.12 + s * 0.07} />)}
  </g>
)

const HELPER = spiderlet(3.1)
/** A ajudante: a aranhinha que ela manda na frente, pendurada no fio do dedo médio. */
const Helper = () => (
  <g data-r="helper.out"><g data-r="helper">
    <g transform="translate(0 2.4)" fill="none" strokeLinecap="round">
      <path d={HELPER.legs} stroke={CHITIN.deep} strokeWidth={0.7} strokeLinejoin="round" />
      <path d={HELPER.legs} stroke="#C9A23A" strokeWidth={0.3} strokeDasharray="0.9 1.3" />
      <path d={HELPER.body} fill={CHITIN.base} stroke={CHITIN.lit} strokeWidth={0.2} />
      <path d="M-1 -2.1Q0 -1.7 1 -2.1M-1.1 -1.2Q0 -0.8 1.1 -1.2M-0.8 -0.4Q0 0 0.8 -0.4" stroke="#F2C531" strokeWidth={0.42} />
      <path d="M0 1.1v.01" stroke={RED} strokeWidth={0.5} />
    </g>
  </g></g>
)

/** Um braço dentro da manga; a mão de lá sai das sedas, que lhe cobrem o pulso, e passa para a frente quando se dobra junto do ombro. */
export function Arm({ side, s, hits, lure }: { side: Side; s: number; hits: number; lure: boolean }) {
  const def = useDef()
  const silk = side === 'near' && s < 4
  return (
    <g transform={`translate(${PLACE[side].join(' ')})`}>
      <g data-r={`${side}.frame`}>
        {s < 4 && <SleeveCast side={side} clip={def.url('joro-torso-clip')} />}
        <Sleeve side={side} look={LOOKS[s]} scene={<SleeveScene side={side} s={s} hits={hits} />} crest={<g data-r={`${side}.web`}><SleeveWeb side={side} s={s} /></g>}>
          <ForearmArt id={side} look={limb(s)} />
          {!lure && <Chitin side={side} s={s} />}
          <Fingers side={side} part="hand" s={s} lure={lure} />
        </Sleeve>
        <Fuki side={side} s={s} />
        {silk && <g fill="none" strokeLinecap="round">{[0, 1, 2, 3].map((k) => <path key={k} data-r={`thread.${k}`} stroke={def.url('joro-strand')} strokeWidth={k === 1 ? 0.55 : 0.4} />)}</g>}
        <Fingers side={side} part="grip" s={s} lure={lure} />
        {silk && (
          <g>
            <path data-r="cradle" fill="none" stroke="#FFE9B0" strokeWidth={0.3} opacity={0.85} />
            <path data-r="pulled" fill="none" stroke="#FFF1C8" strokeWidth={0.6} />
            <Helper />
          </g>
        )}
      </g>
    </g>
  )
}
