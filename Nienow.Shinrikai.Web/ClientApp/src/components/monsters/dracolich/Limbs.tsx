import { useContext } from 'react'
import { Censored, samples, type Pt } from '../../battle/art'
import { FRONT_LIMB, HIND_LIMB, TAIL_HALF, TAIL_LEN } from '../Dragon'
import { long, Ossa, pair, SCAPULA, vertebra } from '../parts/Skeleton'
import { BONE, BONE_EDGE, Bones, CLOT, Drips, Flesh, Hole, Maggots, Runs, Shade, Spurt, Strands, strand } from './flesh'
import { Loop, swing } from './Loop'
import { Wounded } from './wounded'

// Coxa e ombro (nas coordenadas do osso de cima, que segue o passo): carne à mostra desde o começo e, a partir de 75%
// (coxa) ou 50% (ombro), um rasgo até o fêmur ou o úmero, com o sangue descendo pela pata.
const LIMB_ROT = {
  hind: { flesh: [502, 216] as Pt, r: [18, 13], angle: 115, hole: [483, 230] as Pt, bone: long(HIND_LIMB.rest[0], HIND_LIMB.rest[1], 12), from: 1, drips: [[498, 236], [512, 226]] as Pt[], runs: [[486, 224], [518, 224], 30, 7] as [Pt, Pt, number, number] },
  front: { flesh: [369, 208] as Pt, r: [12, 17], angle: 85, hole: [372, 228] as Pt, bone: long(FRONT_LIMB.rest[0], FRONT_LIMB.rest[1], 9.5), from: 2, drips: [[362, 226], [380, 228]] as Pt[], runs: [[360, 222], [382, 222], 34, 6] as [Pt, Pt, number, number] },
}

export function Limb({ kind, s, hang }: { kind: 'front' | 'hind'; s: number; hang: number }) {
  const { flesh, r, angle, hole, bone, from, drips, runs } = LIMB_ROT[kind]
  const hind = kind === 'hind'
  return (
    <g>
      <Runs list={[runs]} />
      <Flesh id={`dracolich-${kind}-flesh`} c={flesh} rx={r[0] + s * 1.5} ry={r[1] + s} angle={angle} seed={hind ? 151 : 163} />
      {s >= from && (
        <Hole id={`dracolich-${kind}-hole`} c={hole} rx={5 + (s - from) * 2} ry={12 + (s - from) * 2} seed={hind ? 171 : 181} angle={angle} rot={hind ? 30 : 5} ties={2}>
          <Ossa art={bone} />
        </Hole>
      )}
      <Maggots at={add(flesh, hind ? [6, -4] : [2, -8])} n={5} seed={hind ? 1400 : 1410} r={5} k={0.8} />
      <Drips list={drips.map((at): [Pt, number, number] => [at, 14, 2.4])} s={s} hang={hang} />
    </g>
  )
}
const add = ([x, y]: Pt, [dx, dy]: Pt): Pt => [x + dx, y + dy]

/*
 * Canela (k 1) e metatarso (k 2), nas coordenadas de repouso da pata: a pele rói em volta dos ossos, com o tendão do
 * calcanhar esticado por fora deles. A de trás se abre no terceiro golpe e a da frente no sexto; antes, só carne viva.
 */
const SHINS = {
  hind: { from: 3, hole: [489, 260] as Pt, rot: 26, bones: pair(HIND_LIMB.rest[1], HIND_LIMB.rest[2], 6, 4, 3.6), tendon: strand([476, 266], [510, 279], 1.3, -1), cords: 'M508 272L499 296M511 272L503 298M505 272L494 295' },
  front: { from: 6, hole: [366, 264] as Pt, rot: 112, bones: pair(FRONT_LIMB.rest[1], FRONT_LIMB.rest[2], 5, 3.6, 2.8), tendon: strand([375, 252], [364, 285], 1.1, 1), cords: 'M358 284L345 292M360 286L346 295' },
}
export function Shin({ kind, k }: { kind: 'front' | 'hind'; k: number }) {
  const { n } = useContext(Wounded)
  const censored = useContext(Censored)
  const { from, hole, rot, bones, tendon, cords } = SHINS[kind]
  if (k === 2) {
    return (
      <g fill="none" strokeLinecap="round">
        <Flesh id={`lich-${kind}-foot`} c={kind === 'hind' ? [503, 285] : [352, 289]} rx={9} ry={4.4} angle={rot + 80} seed={1430} rot={kind === 'hind' ? 106 : 144} />
        {n >= from && !censored && <path d={cords} stroke="#8A5A46" strokeWidth={1} />}
        {n >= from && !censored && <path d={cords} stroke="#D9B090" strokeWidth={0.3} opacity={0.6} transform="translate(-0.25 0)" />}
      </g>
    )
  }
  if (n < from) return <Flesh id={`lich-${kind}-shin`} c={hole} rx={11} ry={5} angle={rot} seed={1440} rot={rot} />
  return (
    <g>
      <Hole id={`lich-${kind}-shin-hole`} c={hole} rx={14 + n * 0.3} ry={5.4 + n * 0.12} seed={kind === 'hind' ? 1450 : 1460} angle={rot} rot={rot} depth={0.25} ties={3}>
        <Bones list={bones} />
      </Hole>
      {!censored && <path d={tendon} fill="#96664E" stroke={CLOT} strokeWidth={0.4} strokeOpacity={0.7} />}
    </g>
  )
}

// Pele que escorregou da canela e se amontoou no tornozelo, em dobras, como meia caída.
const SOCKS = {
  hind: { at: [504, 289] as Pt, rot: 14, w: 10.5 },
  front: { at: [350, 289] as Pt, rot: 52, w: 8.5 },
}
function Sock({ kind }: { kind: 'front' | 'hind' }) {
  const { at: [x, y], rot, w } = SOCKS[kind]
  if (useContext(Censored)) return null
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={`M${-w} -6L${-w * 0.5} -9L${-w * 0.2} -6.4L${w * 0.2} -9.6L${w * 0.6} -6.6L${w} -7.4C${w + 1.6} -4 ${w - 0.6} -2 ${w + 1} 0C${w + 1.6} 3 ${w - 0.4} 5 ${w - 1} 6Q0 9 ${1 - w} 6C${-w - 1.4} 4 ${-w + 0.6} 1 ${-w - 0.8} -1C${-w - 1.2} -3 ${-w + 0.4} -4 ${-w} -6Z`} fill="#2C3027" stroke="#0E100B" strokeWidth={0.8} />
      <path d={`M${-w} -6L${-w * 0.5} -9L${-w * 0.2} -6.4L${w * 0.2} -9.6L${w * 0.6} -6.6L${w} -7.4Q${w * 0.3} -3 ${-w} -6Z`} fill="#4A1410" />
      {/* Dobras tortas, que não dão a volta toda. */}
      <path d={`M${-w} -1Q${-w * 0.3} 2.6 ${w * 0.5} 0.4M${w} 1.4Q${w * 0.2} 5 ${-w * 0.6} 3.6M${-w * 0.4} -3Q${w * 0.3} -1 ${w * 0.9} -3.4`} fill="none" stroke="#0E100B" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
      <path d={`M${-w * 0.8} -2Q${-w * 0.3} 1.2 ${w * 0.3} -0.4M${w * 0.8} 0.6Q${w * 0.2} 3.8 ${-w * 0.3} 2.8`} fill="none" stroke="#5E624E" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
    </g>
  )
}

/*
 * Patas do lado de lá, na sombra: a pele delas já se soltou, e da coxa ao tornozelo só restam a carne, os ossos e os
 * tendões, com a pele amontoada no pé.
 */
const FAR_LEGS = {
  hind: { flesh: [510, 226] as Pt, r: [15, 21], angle: 100, hole: [491, 260] as Pt, rx: 21, ry: 8.6, rot: 26, bones: SHINS.hind.bones, tendon: strand([478, 268], [512, 280], 2.6, -1.4), cords: SHINS.hind.cords },
  front: { flesh: [377, 224] as Pt, r: [10, 19], angle: 88, hole: [367, 263] as Pt, rx: 18, ry: 6.6, rot: 112, bones: SHINS.front.bones, tendon: strand([377, 250], [365, 285], 2.2, 1.2), cords: SHINS.front.cords },
}
export function FarLeg({ kind, k }: { kind: 'front' | 'hind'; k: number }) {
  const { n } = useContext(Wounded)
  const { flesh, r, angle, hole, rx, ry, rot, bones, tendon, cords } = FAR_LEGS[kind]
  if (useContext(Censored)) return null
  return (
    <Shade.Provider value>
      {k === 0 && (
        <g>
          <Flesh id={`lich-far-${kind}`} c={flesh} rx={r[0]} ry={r[1]} angle={angle} seed={kind === 'hind' ? 2300 : 2310} />
          <Runs list={[[[flesh[0] - r[0] * 0.8, flesh[1] + r[1] * 0.6], [flesh[0] + r[0] * 0.8, flesh[1] + r[1] * 0.6], 26, 6]]} />
          <Maggots at={flesh} n={6} seed={2320} r={6} k={0.8} />
        </g>
      )}
      {k === 1 && (
        <g>
          <Hole id={`lich-far-${kind}-shin`} c={hole} rx={rx + n * 0.2} ry={ry + n * 0.1} seed={kind === 'hind' ? 2330 : 2340} angle={rot} rot={rot} depth={0.3} ties={4}>
            <Bones list={bones} />
          </Hole>
          <path d={tendon} fill="#5E4A3A" stroke={CLOT} strokeWidth={0.5} />
        </g>
      )}
      {k === 2 && (
        <g>
          <Flesh id={`lich-far-${kind}-foot`} c={kind === 'hind' ? [505, 281] : [353, 287]} rx={12} ry={6} angle={rot + 80} seed={2350} rot={kind === 'hind' ? 106 : 144} />
          <path d={cords} fill="none" stroke="#5E4A3A" strokeWidth={1.1} strokeLinecap="round" />
          <Sock kind={kind} />
        </g>
      )}
    </Shade.Provider>
  )
}

/*
 * Cauda, no sistema de cada vértebra (x ao longo do osso, y do dorso para a barriga): trechos sem pele, os buracos com as
 * vértebras, que se abrem do meio para a ponta, e a carne das bordas.
 */
const TAIL_HOLES: Record<number, number> = { 2: 0, 4: 3, 7: 5 }
const TAIL_FLESH: Record<number, [number, number, number]> = { 1: [0.3, 0.3, 8], 5: [0.6, -0.2, 8], 8: [0.4, 0, 6] }
const CAUDAL = TAIL_LEN.map((len, k) => samples(1).map((u) => vertebra([len * (0.22 + u * 0.56), -TAIL_HALF[k] * 0.08], 0, len * 0.24, TAIL_HALF[k] * 0.5, TAIL_HALF[k] * 0.45, TAIL_HALF[k] * 0.2)))
export function TailPiece({ k }: { k: number }) {
  const { n } = useContext(Wounded)
  const [len, half] = [TAIL_LEN[k], TAIL_HALF[k]]
  const flesh = TAIL_FLESH[k]
  return (
    <g>
      {flesh && <Flesh id={`lich-tail-flesh-${k}`} c={[len * flesh[0], half * flesh[1]]} rx={flesh[2]} ry={half * 0.52} angle={8} seed={1500 + k * 9} />}
      {TAIL_HOLES[k] <= n && (
        <g>
          <Hole id={`lich-tail-hole-${k}`} c={[len * 0.5, -half * 0.1]} rx={len * 0.46} ry={half * 0.46} seed={1520 + k * 7} angle={0} depth={0.3} ties={2}>
            <Bones list={CAUDAL[k]} />
          </Hole>
          {k % 2 === 0 && <Maggots at={[len * 0.6, half * 0.3]} n={5} seed={1560 + k} r={4} k={0.7} />}
        </g>
      )}
    </g>
  )
}

// Feixe de nervos e tendões partidos que pende de um toco, balançando.
const NERVES = 'M0 0C5 6 2 12 7 19M-1 2C2 9 -2 15 1 24M1 -2C9 2 8 9 13 14M-2 4C-3 11 -7 15 -5 21'
export function Nerves({ at, deg, delay }: { at: Pt; deg: number; delay: number }) {
  if (useContext(Censored)) return null
  return (
    <g transform={`translate(${at[0]} ${at[1]}) rotate(${deg})`}>
      <Loop {...swing(10)} delay={delay} fill="none" strokeLinecap="round">
        <path d={NERVES} stroke={CLOT} strokeWidth={1.5} opacity={0.6} />
        <path d={NERVES} stroke="#A87E66" strokeWidth={0.85} />
        <path d="M0 0C3 4 3 7 4 11M-1 2C0 6 -1 11 0 15M1 -2C6 0 7 5 9 8" stroke="#E8C6AC" strokeWidth={0.35} opacity={0.7} />
        <path d="M7 19l1.4 2M1 24l-0.6 2M13 14l2 0.8M-5 21l-1.2 1.4" stroke="#6E1D17" strokeWidth={0.9} />
      </Loop>
    </g>
  )
}

// Corte transversal da cauda: a carne em volta da vértebra, com o canal da medula e as apófises.
export const Section = ({ id, c, rx, ry, rot, k = 1 }: { id: string; c: Pt; rx: number; ry: number; rot: number; k?: number }) => (
  <g>
    <Flesh id={id} c={c} rx={rx} ry={ry} angle={rot + 90} seed={51} rot={rot} />
    <g transform={`translate(${c[0]} ${c[1]}) rotate(${rot}) scale(${k})`} strokeLinecap="round">
      <path d="M5 0L12 0M-5 0L-11 0M0 -4L0 -7M0 4L0 7" stroke={BONE_EDGE} strokeWidth={3.8} />
      <path d="M5 0L12 0M-5 0L-11 0M0 -4L0 -7M0 4L0 7" stroke={BONE} strokeWidth={2.4} />
      <ellipse rx={6.4} ry={4.6} fill={BONE} stroke={BONE_EDGE} strokeWidth={0.8} />
      <path d="M-4.6 -2.2Q0 -4.6 4.6 -2.2" fill="none" stroke="#FFF6DE" strokeWidth={0.9} opacity={0.7} />
      <ellipse rx={2.4} ry={1.8} fill="#1E0A08" />
    </g>
  </g>
)

/** Toco da cauda no corpo (50%) e a artéria que jorra dele. */
export function TailStump({ s, hang }: { s: number; hang: number }) {
  return (
    <g>
      <Section id="dracolich-tail-stump" c={[539, 200]} rx={20} ry={12} rot={84} />
      <Nerves at={[541, 206]} deg={hang} delay={0.2} />
      {s < 4 && <Spurt at={[543, 193]} deg={-24} len={26} />}
      {s < 4 && <Spurt at={[542, 212]} deg={18} len={18} delay={0.14} k={0.8} />}
      <Maggots at={[534, 192]} n={6} seed={1580} r={5} k={0.8} />
    </g>
  )
}

/** Toco da asa de cá (25%): o ombro partido, a carne puxada para fora e o jato. */
export function WingStump({ s, hang }: { s: number; hang: number }) {
  return (
    <g>
      {/* A escápula, com a pele do ombro arrancada junto com a asa. */}
      <Hole id="lich-scapula" c={[388, 174]} rx={13} ry={17} seed={1610} angle={80} rot={16} depth={0.35} ties={2}>
        <Ossa art={SCAPULA} />
      </Hole>
      <Flesh id="dracolich-wing-stump" c={[399, 165]} rx={15} ry={9} angle={-60} seed={61} rot={-14} />
      <Ossa art={long([401, 170], [386, 147], 5)} />
      <path d="M383 149L387 143L388.6 147L392 143.4" fill="none" stroke={CLOT} strokeWidth={1.2} />
      <Strands list={[[[392, 158], [384, 151]], [[405, 160], [391, 150]]]} seed={1600} w={1.4} />
      <Nerves at={[404, 168]} deg={hang + 20} delay={0.5} />
      {s < 4 && <Spurt at={[390, 154]} deg={-118} len={28} delay={0.06} />}
    </g>
  )
}
