import type { ReactNode } from 'react'
import { num, STILL, useDef } from '../../battle/art'
import { ArmArt, ForearmArt, HandArt, type LimbLook } from '../body/Limbs'
import { WET } from './hair'
import { LUMENS } from './rig'

/*
 * Peças vazias dos braços da ningyo: cada data-r é preenchido pelo rig (rig.ts) a cada quadro.
 */
// Pente de laca vermelha (kushi): a costa em meia-lua, em x 10 a 17, com o fio de ouro e o embutido de madrepérola em ondas
// (seigaiha); do lado reto, as duas guardas e os dentes que entram no cabelo.
const BODY = 'M17.2 -10.4C13.2 -9.6 10.4 -5.4 10.4 0C10.4 5.4 13.2 9.6 17.2 10.4L24.8 9.7Q25.4 8.8 24.8 8L18.6 7.7V-7.7L24.8 -8Q25.4 -8.8 24.8 -9.7Z'
const TEETH = Array.from({ length: 14 }, (_, k) => `M18.4 ${num(-6.8 + k * 1.05)}H24.8`).join('')
const INLAY = [-6, -3, 0, 3, 6].map((y) => `M17.4 ${y - 1.5}q-2.2 1.5 0 3`).join('') + [-3, 0, 3].map((y) => `M15 ${y - 1.4}q-1.8 1.4 0 2.8`).join('')
const GOLD = 'M17 -9.1C13.8 -8.2 11.7 -4.7 11.7 0C11.7 4.7 13.8 8.2 17 9.1'
export function Kushi() {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round">
      <path d={BODY} fill={def.url('ningyo-lacquer')} stroke="#3A0A10" strokeWidth={0.4} />
      <path d={TEETH} stroke="#5A1018" strokeWidth={0.7} />
      <path d={GOLD} stroke="#E8C060" strokeWidth={0.35} opacity={0.75} />
      <path d={INLAY} stroke="#E8F0F4" strokeWidth={0.45} opacity={0.65} />
    </g>
  )
}

/** Mecha que ela penteia, por trás do braço. */
export function CombedLock() {
  return (
    <g>
      <path data-r="lock.deep" fill={WET.deep} />
      <path data-r="lock.body" fill={WET.body} />
      <path data-r="lock.strand" fill={WET.strand} opacity={0.7} />
      <path data-r="lock.lit" fill={WET.lit} opacity={0.45} />
      <path data-r="lock.core" fill={WET.core} opacity={0.8} />
    </g>
  )
}
/** A mão do pente: o polegar, o pente com os fios que passam pelos dentes e, por cima, os dedos deitados na costa dele. */
export function CombingHand({ look }: { look: LimbLook }) {
  return (
    <g>
      <HandArt id="near.hand" look={look} />
      <g data-r="comb.held">
        <g data-r="comb"><Kushi /></g>
        <path data-r="comb.veil" fill={WET.body} stroke={WET.strand} strokeWidth={0.13} />
      </g>
      <HandArt id="near.grip" look={look} />
    </g>
  )
}

type ArmProps = { id: 'near' | 'far'; look: LimbLook; edge: string; children?: ReactNode }
/** Braço inteiro, atrás do tronco, com a borda vermelha da nadadeira e as escamas que sobem até o ombro (plates). */
export function Arm({ id, look, edge, plates }: ArmProps & { plates: boolean }) {
  return (
    <g>
      {look.scale && <path data-r={`${id}.fin`} fill="none" stroke={edge} strokeWidth={1.3} strokeLinejoin="round" opacity={0.6} />}
      <ArmArt id={id} look={look} />
      {plates && <path data-r={`${id}.plates`} fill="none" stroke={look.scale} strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />}
    </g>
  )
}

/** Antebraço e mão, na frente do tronco e do cabelo; glow é a força das pintas luminosas, que pulsam do cotovelo para o punho. */
export function Fore({ id, look, hand, glow, scales, children }: { id: 'near' | 'far'; look: LimbLook; hand: LimbLook; glow: number; scales: boolean; children?: ReactNode }) {
  const def = useDef()
  return (
    <g>
      <ForearmArt id={id} look={look} />
      {glow > 0 && LUMENS.map((t, i) => (
        <g key={t} data-r={`${id}.lumen.${i}`}>
          <circle r="1.8" fill={def.url('ningyo-lumen')} opacity={glow * 0.6}>
            {!STILL && <animate attributeName="opacity" values={`${num(glow * 0.1)};${num(glow * 0.7)};${num(glow * 0.1)}`} dur="2s" begin={`${num(i * 0.25)}s`} repeatCount="indefinite" />}
          </circle>
          <circle r="0.35" fill="#E8FFF8" opacity={glow} />
        </g>
      ))}
      {children || <HandArt id={`${id}.hand`} look={hand} />}
      {scales && <path data-r={`${id}.hand.scales`} fill="none" stroke={look.scale} strokeWidth={0.4} strokeLinecap="round" />}
    </g>
  )
}
