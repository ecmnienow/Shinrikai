import { useContext, type ReactNode } from 'react'
import { blob, Censored, noise, num, polar, samples, STILL, useDef, type Pt } from '../../battle/art'
import { Crow } from '../../scenes/Nastrond'
import type { DragonPart } from '../Dragon'
import { long, Ossa } from '../parts/Skeleton'
import { HitBurst } from './Bursts'
import { Bough, DeadBust, DeadSkull } from './Dead'
import { BLOOD, BLOOD_DARK, BONE, BONE_EDGE, Bubbles, CLOT, Flesh, Flies, Maggots, Strands, Tube } from './flesh'
import { Nerves, Section } from './Limbs'
import { Loop, MOVES, spasm, swing } from './Loop'
import { Wounded } from './wounded'

/*
 * O que caiu do corpo e boia no rio: cada peça com o corte da raiz e uns espasmos de vez em quando, e o que a carniça
 * atraiu: os corvos que rasgam a asa e o morto que sai arrastado de baixo dela, até a cabeça do dracolich cair em cima.
 */

// Corte na raiz da cauda, no lugar em que ela estava presa (516, 192).
const TAIL_CUT = (
  <g>
    <Section id="lich-tail-cut" c={[504, 181]} rx={29} ry={13} rot={-50} k={1.3} />
    <Strands list={[[[486, 198], [496, 208]], [[518, 162], [527, 168]], [[492, 190], [484, 212]]]} seed={1590} />
    <Nerves at={[498, 184]} deg={70} delay={0.6} />
  </g>
)

/**
 * Raiz da asa arrancada, com a junta em (x, y) e o braço subindo para a direita: a bola do úmero fora do encaixe, o peito
 * que veio junto com duas pontas de costela, os ligamentos e a pele em volta.
 */
function WingRoot({ at: [x, y], seed }: { at: Pt; seed: number }) {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={blob([2, 4], 25, 16, seed, 0.6, 30)} fill="#2C3027" stroke="#0C0E09" strokeWidth={0.9} />
      <Flesh id={`lich-wing-root-${seed}`} c={[1, 3]} rx={21} ry={12.5} angle={-58} seed={seed + 3} rot={32} />
      <Ossa art={long([-22, 12], [-6, 6], 3.6)} />
      <Ossa art={long([-15, 22], [0, 12], 3.2)} />
      <path d="M-24 9.4L-27.4 11L-25 12.6L-28 14.6L-23.4 15M-17 19.4L-20.6 21.6L-17.6 22.8L-20 25.4L-15 25" fill={BONE} stroke={BONE_EDGE} strokeWidth={0.7} strokeLinejoin="round" />
      <circle cx={-4} cy={9} r={7.4} fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={1} />
      <path d="M-9.4 6A7.4 7.4 0 0 1 -1 2.4" fill="none" stroke="#FFF6DE" strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
      <path d="M-8 13Q-3 16 2 13.4M-6 15.6l-2 4M-1 16l0.6 5M3 13l3.4 4" fill="none" stroke="#8E1A14" strokeWidth={1.3} strokeLinecap="round" />
      <Strands list={[[[-9, 6], [-16, -5]], [[2, 4], [12, -8]], [[-2, 15], [10, 17]], [[4, 9], [17, 6]]]} seed={seed} w={1.8} />
      <Nerves at={[-8, 12]} deg={48} delay={noise(seed) * 2} />
      <Maggots at={[10, 6]} n={8} seed={seed + 9} r={7} k={0.9} />
    </g>
  )
}

// Quanto cada asa sobe para a raiz ficar na linha d'água, e onde ela está presa.
const WINGS = { farWing: { at: [416, 160] as Pt, lift: 20, seed: 2400 }, wing: { at: [398, 166] as Pt, lift: 26, seed: 2420 } }

/** Embrulho de cada parte caída (DragonLook.fallen), nas coordenadas dela ainda presa. */
export function Fallen({ part, children }: { part: DragonPart; children: ReactNode }) {
  if (part === 'tail') return <Loop {...spasm(1.6, [516, 192], 6.1)}>{children}{TAIL_CUT}</Loop>
  if (part === 'farHind') return <Loop {...spasm(3.4, [528, 196], 7.3)} delay={2}>{children}</Loop>
  if (part !== 'farWing' && part !== 'wing') return <>{children}</>
  const { at, lift, seed } = WINGS[part]
  return (
    <g transform={`translate(0 ${-lift})`}>
      <Loop {...spasm(part === 'wing' ? 2.6 : 3.6, at, part === 'wing' ? 5.2 : 6.7)} delay={part === 'wing' ? 1.4 : 0}>
        {children}
        <WingRoot at={at} seed={seed} />
      </Loop>
    </g>
  )
}

// Pele da asa que o corvo puxa: do osso (a origem) até o bico, no eixo x.
const STRIP = 'M-4 0.6C-3 -2.6 1 -3.6 6 -3.2C13 -2.6 18 -1.4 21 -1.2L25 0.2L20.6 0.8C14 1.4 9 3.4 3 3.4C-1 3.4 -4 2.6 -4 0.6Z'
const PULL = -38
/** Corvo pousado no osso da asa, que arranca em trancos uma tira da membrana, presa em (x, y); flip o põe do outro lado. */
function Ripper({ at: [x, y], flip, seed, delay }: { at: Pt; flip?: boolean; seed: number; delay: number }) {
  const def = useDef()
  const [bx, by] = polar(25, PULL)
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <g transform={`rotate(${PULL})`}>
        <Loop {...MOVES.tug} delay={delay}>
          <path d={STRIP} fill={def.url('lich-hide')} stroke={CLOT} strokeWidth={0.6} />
          <path d="M1 0C8 -1 14 0 20 -0.4" fill="none" stroke="#E08A70" strokeWidth={0.5} strokeDasharray="4 3" opacity={0.7} />
        </Loop>
      </g>
      {/* O tranco é para trás dele, longe do osso: espelhado, o do corvo da carcaça serve. */}
      <g transform="scale(-1 1)"><Loop {...MOVES.tugger} delay={delay}><g transform="scale(-1 1)"><Crow at={[bx + 12, by + 9.7]} seed={seed} k={1.05} /></g></Loop></g>
    </g>
  )
}

/**
 * O morto que estava debaixo da asa: sem as pernas, arrasta-se para longe dela na água rasa, avança um palmo e
 * escorrega de volta, com a tripa presa lá atrás.
 */
function Crawler({ at: [x, y] }: { at: Pt }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={blob([18, 5], 42, 4, 2450, 0.5)} fill="#3C0708" opacity={0.85} />
      <Loop {...MOVES.crawl}>
        <Tube d="M2 1C14 8 22 -3 32 3C42 9 50 2 60 -4" w={3.6} />
        <g transform="rotate(-82) scale(1.02)">
          <DeadBust arms={[[-128, -84], [-46, -96]]} />
        </g>
        <path d="M-26 5Q-8 9 14 6" fill="none" stroke="#9AE0A0" strokeWidth={0.8} opacity={0.5} />
      </Loop>
    </g>
  )
}

// Nacos de carne que boiam em volta dela.
const FLOTSAM: [Pt, number][] = [[[88, 307], 6], [[206, 309], 5], [[270, 306], 7]]

/** Em volta da asa de lá, a partir dos 75%; late 2 é a cabeça caindo ali, e tudo o que estava embaixo dela some no estouro. */
export function Scavengers({ s, late }: { s: number; late: number }) {
  const { n } = useContext(Wounded)
  const def = useDef()
  if (useContext(Censored) || s < 1) return null
  const crushed = late === 2 || s === 4
  return (
    <svg overflow="visible">
      <path d={blob([238, 306], 58, 5, 2460, 0.4)} fill="#3C0708" opacity={0.8} />
      <path d={blob([244, 305.4], 26, 2.6, 2470, 0.4)} fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.5} opacity={0.75} />
      {!crushed && (
        <g>
          {FLOTSAM.map(([[x, y], r], k) => (
            <Loop key={k} {...MOVES.float} delay={k}>
              <path d={blob([x, y], r, r * 0.45, 2570 + k * 9, 0.6)} fill={def.url('lich-raw')} stroke={CLOT} strokeWidth={0.7} />
              <path d={`M${num(x - r * 0.5)} ${num(y - r * 0.2)}h${num(r * 0.7)}`} stroke="#F2A08A" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
            </Loop>
          ))}
          <Ripper at={[196, 243]} seed={2480} delay={0} />
          {n >= 5 && <Ripper at={[160, 250]} flip seed={2490} delay={1.1} />}
          <Maggots at={[214, 276]} n={9} seed={2500} r={9} k={0.9} />
          <Maggots at={[176, 281]} n={6} seed={2510} r={7} k={0.8} />
          <Crawler at={[128, 300]} />
          <Flies at={[212, 262]} n={3} seed={2520} r={24} />
        </g>
      )}
      <Bubbles list={[[[232, 304], 2.4], [[252, 306], 1.8]]} />
      {late === 2 && !STILL && <HitBurst at={[176, 296]} seed={2530} big delay={0.78} />}
      {crushed && (
        // O que sobrou do morto debaixo do queixo.
        <g transform="translate(112 306)">
          <Bough p={[4, 0]} a={[188, 14]} b={[172, 13]} w={3.6} />
          <g transform="translate(-34 26) rotate(-24 0 -34) scale(0.9)"><DeadSkull /></g>
          {samples(5).map((u, k) => <path key={k} d="M-3 0.6L0 -0.9L4 -0.4L1 0.9Z" transform={`translate(${num(-6 + u * 40)} ${num(1 + noise(k + 2540) * 4)}) rotate(${num(noise(k + 2550) * 180)})`} fill="#E2D6B2" stroke={BONE_EDGE} strokeWidth={0.4} />)}
        </g>
      )}
    </svg>
  )
}

/** Caveira de um dos mortos, espetada no chifre de cá até ele quebrar (50%), nas coordenadas da cabeça. */
export function Impaled() {
  if (useContext(Censored)) return null
  return (
    <g transform="translate(333 48)">
      <path d="M-9 8C-6 12 -8 16 -5 20M-2 10C0 14 -2 18 1 23" fill="none" stroke="#6E120E" strokeWidth={1.8} strokeLinecap="round" />
      <Loop {...swing(3)} delay={0.4}>
        <g transform="rotate(24) scale(1.35) translate(0 34)"><DeadSkull /></g>
        <path d="M-6 -7L-1 -11L4 -8" fill="none" stroke={CLOT} strokeWidth={1.6} strokeLinecap="round" />
      </Loop>
      <path d="M3 -5.4C9 -9 15 -13 21 -18C18 -10 13 -4 7 0.6Z" fill="url(#dragon-horn)" stroke="#3A2C24" strokeWidth={0.8} />
      <path d="M5 -3C8 -5 11 -7 13 -9" fill="none" stroke="#7E1712" strokeWidth={2} strokeLinecap="round" />
    </g>
  )
}
