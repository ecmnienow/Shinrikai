import { noise, num, pt, slice, type Pt } from '../../battle/art'
import { useDef } from '../../battle/art'
import { mixPt } from '../body/kin'
import { BLOOD, COMB, DUSK, HAIR, HAIR_GLEAM, HAIR_GROOVE, HAIR_SHEEN, KI } from './look'
import { FAN_ORDER, FAN_TONES } from './tresses'

/*
 * Cabelo da yamahime. As massas soltas (a de trás e as mechas da frente, do rig da Nure-onna, e a cabeleira longa, de
 * tresses.ts) são traços vazios que o rig preenche; aqui ficam as tintas, secas e sem gotas. O alto da cabeça é desenho
 * parado no espaço do rosto: o corte de hime, com a franja reta na linha das sobrancelhas e a mecha do lado de cá cortada
 * na altura do queixo, na frente da orelha.
 */
type MassId = 'hair.back' | 'hair.near' | 'hair.far' | 'tresses' | 'lash'
/**
 * Uma massa de cabelo solta: o corpo em três tons, os sulcos, o brilho comprido e o curto, e os fios que escapam; lit é a
 * faixa clara do lado onde a tarde bate, nas mechas que estão no ar.
 */
export function Mass({ id, wisps = true, lit = false }: { id: MassId; wisps?: boolean; lit?: boolean }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {wisps && <path data-r={`${id}.wisp`} fill="none" stroke={HAIR[2]} strokeWidth={0.5} opacity={0.8} />}
      {HAIR.map((tint, k) => (
        <path key={tint} data-r={`${id}.${k}`} fill={tint} stroke={HAIR_GROOVE} strokeWidth={0.5} />
      ))}
      {lit && <path data-r={`${id}.lit`} fill={HAIR_SHEEN} opacity={0.24} />}
      <path data-r={`${id}.groove`} fill="none" stroke={HAIR_GROOVE} strokeWidth={0.7} opacity={0.8} />
      <path data-r={`${id}.sheen`} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.45} opacity={0.55} />
      <path data-r={`${id}.gleam`} fill="none" stroke={HAIR_GLEAM} strokeWidth={0.7} opacity={0.4} />
    </g>
  )
}

/**
 * Uma mecha solta no ar, de tresses.ts, sem contorno: os fios soltos e os da ponta (que bebeu, em tint) saem de baixo do
 * corpo, que afina por cima deles; depois a faixa clara do lado da tarde, os fios de dentro, o brilho e o corte.
 */
function Lock({ id, tone, tint, cut }: { id: string; tone: 0 | 1 | 2; tint?: string; cut: boolean }) {
  return (
    <g data-r={id}>
      <path data-r={`${id}.fibers`} fill={HAIR[2]} />
      {tint && <path data-r={`${id}.tips`} fill={tint} />}
      <path data-r={`${id}.body`} fill={HAIR[tone]} />
      <path data-r={`${id}.lit`} fill={HAIR_SHEEN} opacity={0.2} />
      <path data-r={`${id}.groove`} fill="none" stroke={HAIR_GROOVE} strokeWidth={0.45} opacity={0.85} />
      <path data-r={`${id}.crest`} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.4} opacity={0.7} />
      {cut && <path data-r={`${id}.ends`} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.9} opacity={0.7} />}
    </g>
  )
}

/**
 * Leque erguido, uma mecha por grupo, na ordem de tresses.ts, e atrás dele os pedaços que o ramo cortou, que caem por trás
 * dela e ficam boiando; a ponta deles, lavada no rio, já não tem a cor do que bebeu.
 */
export function Fan({ censored, cut }: { censored: boolean; cut: boolean }) {
  const tint = censored ? `${KI.deep}8C` : `${BLOOD.deep}BF`
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[0, 1].map((k) => <Lock key={k} id={`drift.${k}`} tone={1} cut />)}
      {FAN_ORDER.map((i) => <Lock key={i} id={`fan.${i}`} tone={FAN_TONES[i]} tint={tint} cut={cut} />)}
    </g>
  )
}

/** Mechas do bote, que bebem do aluno: a ponta molhada e os pulsos que sobem por ela. */
export function Lashes({ censored }: { censored: boolean }) {
  const drink = censored ? KI : BLOOD
  return (
    <g className="yama-lashes" strokeLinecap="round" strokeLinejoin="round">
      <Mass id="lash" wisps={false} lit />
      <path data-r="lash.tip" fill={drink.wet} />
      <path data-r="lash.pulse" fill={drink.wet} opacity={0.75} />
    </g>
  )
}

const CAP = 'M335 77.1C334 63.4 343 53.5 356 52.7C370.4 51.8 384.4 59 385.8 71.5C386.6 79 385.8 86 384.6 92C383.2 99 380 104 376 109.3L372.2 88.4C371.8 77.1 368.2 68.6 360 64.9L353.4 63.4C349 63.6 344.6 66 341.6 70C339.4 72.7 337 75.1 335 77.1Z'
// Redemoinho no alto da cabeça, de onde os fios saem para todos os lados, e os fios-guia da franja e da mecha lateral.
const WHORL: Pt = [367, 55.8]
const rays = (count: number, seed: number) => Array.from({ length: count }, (_, i) => {
  const a = (150 + (200 * i) / (count - 1) + 8 * (noise(seed + i) - 0.5)) * (Math.PI / 180)
  const len = 22 + 10 * noise(seed + i + 9)
  const [ex, ey] = [WHORL[0] + Math.cos(a) * len, WHORL[1] + Math.sin(a) * len * 0.68 + 5.4]
  const bend = 6 * (noise(seed + i + 4) - 0.5)
  return `M${num(WHORL[0] + Math.cos(a) * 2)} ${num(WHORL[1] + Math.sin(a) * 1.6)}Q${num((WHORL[0] + ex) / 2 + bend)} ${num((WHORL[1] + ey) / 2 - 3)} ${num(ex)} ${num(ey)}`
}).join('')
const CROWN_GROOVES = rays(17, 7)
const CROWN_SHEEN = rays(11, 31)
// Franja reta (patsun), cortada na linha das sobrancelhas: o alto se funde ao da cabeça e a borda segue a curva da testa.
const CUT: Pt[] = [[339.6, 71.9], [345, 72.7], [351, 73.3], [357, 73.3], [363, 72.5], [368.9, 71.5], [373.9, 70.3]]
const BANGS = `M337.2 73.1C336.4 64.2 344 56.1 356 54.7C365.2 53.8 373.6 57.3 377 64.2L374.6 70.5${CUT.slice().reverse().map(([x, y]) => `L${x} ${y}`).join('')}Z`
// Fios da franja: do alto até o corte, puxados para o lado de cá do rosto.
const BANG_STRANDS = CUT.flatMap(([x, y], i) => [0, 0.5].map((h) => {
  const bx = x + h * 3
  return `M${num(353 + (bx - 353) * 0.35)} ${num(55.8 + noise(i * 2 + h) * 1.8)}Q${num(bx - 1.2)} ${num(63.3)} ${num(bx)} ${num(y - 0.4)}`
})).join('')
// Sombra que a franja deita na testa, toda sobre a pele.
const BROW_SHADE = 'M341.6 71C349 72.6 359 72.8 369 70.4L370 76C359 79 349 79 341.4 77Z'
/** Fio da franja que desce até o ponto v do corte (0 na têmpora de lá, 1 na de cá), como cúbica. */
const bangAt = (v: number): Pt[] => {
  const k = Math.min(CUT.length - 2, Math.floor(v * (CUT.length - 1)))
  const end = mixPt(CUT[k], CUT[k + 1], v * (CUT.length - 1) - k)
  const [top, bend]: Pt[] = [[353 + (end[0] - 353) * 0.35, 55.8 + 1.8 * noise(v * 40)], [end[0] - 1.2, 63.3]]
  return [top, mixPt(top, bend, 2 / 3), mixPt([end[0], end[1] - 0.4], bend, 2 / 3), [end[0], end[1] - 0.4]]
}
/** Riscos de luz curtos ao longo dos fios vs, centrados na altura mid(v) de cada um e de comprimento até len. */
const streaks = (vs: number[], mid: (v: number) => number, len: number, seed: number) => vs.map((v, i) => {
  const c = mid(v) + 0.06 * (noise(seed + i) - 0.5)
  const half = len * (0.5 + 0.5 * noise(seed + i + 40))
  const [a, b, d, e] = slice(bangAt(v), Math.max(0.02, c - half), Math.min(0.98, c + half))
  return `M${pt(a)}C${pt(b)} ${pt(d)} ${pt(e)}`
}).join('')
const strandsKept = (count: number, seed: number, keep: number) => Array.from({ length: count }, (_, i) => (i + 0.5) / count).filter((_, i) => noise(seed + i) < keep)
// Anel de luz do cabelo liso: quebrado em riscos que seguem cada fio, mais alto no meio da cabeça que nas têmporas, como o
// da Nure-onna. Um arco único de têmpora a têmpora lia como tiara.
const ringAt = (v: number) => 0.36 + 0.22 * (2 * v - 1) ** 2
const RING = streaks(strandsKept(30, 400, 0.8), ringAt, 0.1, 410)
const RING_CORE = streaks(strandsKept(30, 600, 0.45), ringAt, 0.05, 610)
// Do lado de lá, por onde entra a tarde, o mesmo anel pega a luz quente: riscos nos fios, não um contorno na têmpora.
const DUSK_RIM = streaks(strandsKept(30, 700, 0.9).filter((v) => v < 0.3), ringAt, 0.12, 710)
// Pontas da franja: o corte não é perfeito, umas mechas descem meio ponto a mais.
const NICKS = CUT.slice(0, -1).map(([x, y], i) => `M${num(x + 1.4)} ${num(y - 1)}l${num(0.4 + noise(i + 70) * 0.6)} ${num(1.4 + noise(i + 80))}`).join('')
// Mecha lateral do lado de cá: desce da têmpora, cobre a orelha e é cortada reta na altura do queixo.
const SIDELOCK = 'M369.2 69C372.7 75.1 373 84.7 372 94.3C371.8 98.6 371.4 102 371 104.9L379.6 106.5C380.4 94.4 382.6 82.9 382.2 73.1C380.8 68.9 377 65.6 372.8 64.2Z'
const SIDE_STRANDS = 'M371.5 70C373.7 79.1 373.6 90.2 372.6 104.6M375.6 68.6C377.8 77.1 376.7 90.2 376 105.4M378.9 68.1C381.1 76.1 379.6 88.4 378.6 105.9'
const SIDE_CUT = 'M371 104.9L379.6 106.5'
// Penugem da linha do cabelo na têmpora de lá, à esquerda, onde a franja acaba.
const DOWN = 'M338.4 71.8Q337.6 73.1 338 74.7M339.6 71.1Q339 72.5 339.6 74.1M337.6 70.2Q336.6 71.2 336.8 72.4'

export function Crown({ flesh }: { flesh: string }) {
  const def = useDef()
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id={def.id('yama-crown')} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor={HAIR[2]} />
          <stop offset=".55" stopColor={HAIR[1]} />
          <stop offset="1" stopColor={HAIR[0]} />
        </linearGradient>
        <linearGradient id={def.id('yama-brow-shade')} gradientUnits="userSpaceOnUse" x1="0" y1="72.4" x2="0" y2="76.6">
          <stop offset="0" stopColor={flesh} stopOpacity={0.36} />
          <stop offset="1" stopColor={flesh} stopOpacity={0} />
        </linearGradient>
        <clipPath id={def.id('yama-cap')}><path d={CAP} /></clipPath>
      </defs>
      <path d={BROW_SHADE} fill={def.url('yama-brow-shade')} />
      <path d={CAP} fill={def.url('yama-crown')} />
      <g clipPath={def.url('yama-cap')}>
        <path d={CROWN_GROOVES} fill="none" stroke={HAIR_GROOVE} strokeWidth={0.55} opacity={0.85} />
        <path d={CROWN_SHEEN} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.4} opacity={0.5} />
      </g>
      <path d={SIDELOCK} fill={HAIR[1]} stroke={HAIR_GROOVE} strokeWidth={0.5} />
      <path d={SIDE_STRANDS} fill="none" stroke={HAIR_GROOVE} strokeWidth={0.5} opacity={0.8} />
      <path d="M373.3 73.1C374.8 81.1 374.8 88.4 374.2 96.6" fill="none" stroke={HAIR_GLEAM} strokeWidth={0.6} opacity={0.35} />
      <path d={SIDE_CUT} fill="none" stroke={HAIR_SHEEN} strokeWidth={0.6} opacity={0.6} />
      <path d={DOWN} fill="none" stroke={HAIR[2]} strokeWidth={0.35} opacity={0.7} />
      <path d={BANGS} fill={def.url('yama-crown')} stroke={HAIR_GROOVE} strokeWidth={0.5} />
      <path d={BANG_STRANDS} fill="none" stroke={HAIR_GROOVE} strokeWidth={0.45} opacity={0.75} />
      <path d={NICKS} fill="none" stroke={HAIR[1]} strokeWidth={0.6} />
      <path d={RING} fill="none" stroke={HAIR_GLEAM} strokeWidth={0.75} opacity={0.36} />
      <path d={RING_CORE} fill="none" stroke="#F2ECFA" strokeWidth={0.45} opacity={0.5} />
      <path d={DUSK_RIM} fill="none" stroke={DUSK} strokeWidth={0.6} opacity={0.32} />
    </g>
  )
}

/** Pente de buxo em meia-lua, de lombada para cima e dentes para baixo, no espaço dele (centro da lombada em 0 0). */
const COMB_BACK = 'M-8 0.6C-7.6 -3 -4.2 -5.2 0 -5.2C4.2 -5.2 7.6 -3 8 0.6Z'
const COMB_TEETH = Array.from({ length: 13 }, (_, i) => `M${num(-6.6 + i * 1.1)} 0.4V${num(3.6 - 0.5 * Math.abs(i - 6) / 6)}`).join('')
export function CombArt() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={COMB_TEETH} fill="none" stroke={COMB.shade} strokeWidth={0.75} />
      <path d={COMB_TEETH} fill="none" stroke={COMB.skin} strokeWidth={0.4} />
      <path d={COMB_BACK} fill={COMB.skin} stroke={COMB.shade} strokeWidth={0.5} />
      <path d="M-6.6 -0.6C-5.8 -3.2 -3.2 -4.4 0 -4.4" fill="none" stroke={COMB.light} strokeWidth={0.6} opacity={0.8} />
      {/* Flor de sakura gravada na lombada, gasta do uso. */}
      <circle cx="0.6" cy="-2.2" r="1.2" fill="none" stroke={COMB.shade} strokeWidth={0.3} opacity={0.6} />
      <path d="M-7.6 0.6H7.6" fill="none" stroke={COMB.shade} strokeWidth={0.4} opacity={0.7} />
    </g>
  )
}
