import { type CSSProperties } from 'react'
import { shade, type Pt } from '../../battle/art'
import type { HandPose } from '../nure/hand'
import { fix, hull, pill, plus, times, type Disc } from '../nure/kin'
import { handBones, type Bone } from './bones'
import { placeHand, type HandPlace } from './place'

/*
 * Mãos de osso paradas, fora do rig: as do monte, as que saem da terra e a do braço fantasma, com as mesmas peças de bones.ts.
 */
const HAND_K = 0.93

/** Rádio e ulna do pulso até a manga, a len dele: a ponta larga do rádio do lado do polegar e a cabeça redonda da ulna. */
function stub({ wrist, axes: [, y], from }: HandPose, len: number, [lx, ly]: Pt): Bone[] {
  type Slice = [back: number, side: number, r: number]
  const disc = ([back, s, r]: Slice): Disc => [plus(plus(wrist, times(from, -back)), times(y, s)), r]
  const chain = (discs: Disc[]) => discs.slice(1).map(([c, r], i) => pill(discs[i][0], c, discs[i][1], r)).join('')
  const shaft = (side: number, [knob, ...end]: Slice[]): Bone => {
    const discs = [...end, ...([[len * 0.35 + 2, side, 0.82], [len * 0.7, side * 0.82, 0.86], [len, side * 0.6, 0.95]] as Slice[])].map(disc)
    return { z: 0, body: hull([disc(knob), discs[0]]) + chain(discs), face: chain(discs.map(([c, r]) => [plus(c, [lx * r * 0.3, ly * r * 0.3, 0]), r * 0.64])), gleam: '', groove: '' }
  }
  return [
    shaft(-1.35, [[1.3, -2.3, 0.42], [2.4, -1.6, 1.02], [4.6, -1.45, 0.78]]),
    shaft(1.2, [[0.7, 2.3, 0.5], [2.1, 0.9, 1.5], [4.6, 1.15, 1]]),
  ]
}

type StillProps = { place: HandPlace; k?: number; bone: string; /** Contorno e sulcos. */ dark: string; light: Pt; /** Quanto do antebraço aparece, em unidades da mão. */ fore?: number }
/** place e light são constantes: o desenho só depende deles e da cor. */
export function StillHand({ place, k = HAND_K, bone, dark, light, fore = 7 }: StillProps) {
  const hand = placeHand(place)
  const { root, rays } = handBones(hand, light)
  const [x, y] = place.at
  return (
    <g transform={`translate(${fix(x * (1 - k))} ${fix(y * (1 - k))}) scale(${k})`} strokeLinecap="round" strokeLinejoin="round">
      {[...stub(hand, fore, light), ...[...root, ...rays].sort((a, b) => a.z - b.z)].map(({ body, face, gleam, groove }) => (
        <g key={body}>
          <path d={body} fill={shade(bone, 0.74)} stroke={dark} strokeWidth={0.6} style={{ paintOrder: 'stroke' }} />
          <path d={face} fill={bone} />
          <path d={gleam} fill="none" stroke="#FFFFFF" strokeWidth={0.22} opacity={0.5} />
          <path d={groove} fill="none" stroke={dark} strokeWidth={0.18} opacity={0.55} />
        </g>
      ))}
    </g>
  )
}

/** Fogo-fátuo nas pontas dos quatro dedos de osso, que o rig leva (fire.*): uma chaminha que treme em cada uma, com o miolo claro. */
export const FingerFire = ({ flame }: { flame: string }) => [0, 1, 2, 3].map((k) => (
  // De cabeça para baixo porque a chama treme presa ao alto da caixa dela (HoneOnna.css), que aqui é a ponta do dedo.
  <g key={k} data-r={`fire.${k}`}>
    <g className="hone-finger-fire" style={{ animationDelay: `${-k * 0.17}s` } as CSSProperties}>
      <path d="M0 0c-0.9 0.7 -1 1.8 -0.3 2.8c0.2 -0.7 0.5 -0.7 0.5 -0.2c0.4 -0.7 0.7 -1.6 -0.2 -2.6Z" fill={flame} opacity={0.85} />
      <circle cy="0.5" r="0.34" fill="#FFFFFF" opacity={0.8} />
    </g>
  </g>
))
