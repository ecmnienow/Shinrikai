import type { CSSProperties, ReactNode } from 'react'
import { at, frame, noise, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import { blade } from '../kitsune/fur'
import { CREAM, FUR } from './coat'
import { Morph } from './Morph'

/*
 * O que a gente da loja usa contra ela, um objeto por golpe: a água da concha do aprendiz, a vassoura do patrão, o
 * tamanco e o ōnusa do sacerdote. Cada um só é montado no golpe dele. A luz é a do shōji, morna, da esquerda.
 */
const vars = (dx: number, dy: number, turn = 0, i = 0) => ({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg`, '--i': i }) as CSSProperties

// Água atirada: uma língua grossa que se esgarça no ar, com furos, fios soltos e contas que saem dela.
const ARC: Pt[] = [[158, 164], [188, 138], [246, 134], [292, 168]]
const lick = (from: number, to: number, width: number, shift: number, seed: number) => {
  const side = (sign: number) => samples(22).map((u) => {
    const t = from + (to - from) * u
    const [x, y] = at(ARC, t)
    const { nx, ny } = frame(ARC, t)
    const off = shift + sign * width * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.92)) ** 0.6 * (0.45 + noise(seed + Math.round(u * 22) * 1.7 + sign) * 0.9)
    return pt([x + nx * off, y + ny * off])
  })
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}
const SHEET = lick(0, 1, 5.2, 0, 10) + lick(0.3, 0.92, 1.6, -7, 40) + lick(0.12, 0.6, 1.2, 7.4, 60)
const DEPTH = lick(0.06, 0.95, 2.2, 2.4, 80)
const GLEAM = lick(0.04, 0.7, 0.9, -2.2, 100) + lick(0.62, 0.98, 1.1, -0.6, 120)
const BEADS = Array.from({ length: 26 }, (_, k): [Pt, number] => {
  const t = 0.1 + noise(k + 130) * 0.88
  const [x, y] = at(ARC, t)
  const { nx, ny } = frame(ARC, t)
  const off = (noise(k + 160) - 0.5) * 30
  return [[x + nx * off, y + ny * off], 0.4 + noise(k + 190) * 1.3]
})
const beads = (scale: number, dx: number) => BEADS.map(([[x, y], r]) => `M${num(x + dx - r * scale)} ${num(y + dx)}a${num(r * scale)} ${num(r * scale)} 0 1 0 ${num(r * scale * 2)} 0a${num(r * scale)} ${num(r * scale)} 0 1 0 ${num(-r * scale * 2)} 0Z`).join('')
// A coroa do respingo onde a língua bate no peito.
const CROWN = Array.from({ length: 15 }, (_, k) => blade(294, 170, 120 + k * 11 + noise(k + 220) * 10, 9 + noise(k + 240) * 15, 1.1 + noise(k + 260), 0.12)).join('')
const DROPS = [[-18, -26, 2], [-6, -34, 1.6], [10, -30, 1.8], [22, -18, 1.4], [-24, -8, 1.2], [16, -4, 1.6], [-10, 8, 1.2], [4, -40, 1]]
const RUNS = [[300, 182, 0, 26], [306, 190, 0, 30], [296, 198, 0, 22], [310, 204, 0, 18]]
const TUFTS = [[-22, -18, 140], [-30, 6, -90], [-14, -30, 60], [-36, -8, 200], [-8, 14, -150]]
const TUFT = blade(0, 0, -96, 7, 1.1) + blade(0, 0, -128, 6, 0.9) + blade(0, 0, -62, 6, 0.9)

/** A concha (hishaku) de aduelas de cipreste e cabo de bambu, a água no ar e os tufos que ela arranca do peito. */
export const Water = ({ s }: { s: number }) => (
  <g className="neko-splash">
    <g transform="rotate(-50 148 165)">
      <path d="M141 166.4L98 159.2L98.4 156.8L141.4 163.6Z" fill="#B89A60" />
      <path d="M141.2 164.6L98.2 157.6L98.4 156.8L141.4 163.6Z" fill="#F0E0B0" />
      <path d="M116.6 159.8l.6 2.8M128 161.6l.6 2.8" stroke="#6A5228" strokeWidth={0.9} />
      <path d="M139.4 157.6H156.6L155.6 171.4Q148 174.6 140.4 171.4Z" fill="#C89E68" />
      <path d="M139.4 157.6H144V173L140.4 171.4Z" fill="#EACB98" />
      <path d="M152.4 157.6H156.6L155.6 171.4L152.4 172.8Z" fill="#86602E" opacity={0.7} />
      <path d="M144 158V173M148 158V173.6M152.2 158V173" stroke="#7E5C34" strokeWidth={0.4} />
      <path d="M139.8 163.4Q148 166 156.2 163.4" fill="none" stroke="#6A4A26" strokeWidth={1.1} />
      <ellipse cx="148" cy="157.6" rx="8.6" ry="1.9" fill="#4A6E90" stroke="#EACB98" strokeWidth={0.8} />
      <path d="M142 157.4Q147 156.2 152 157.2" fill="none" stroke="#E8F6FF" strokeWidth={0.7} strokeLinecap="round" />
    </g>
    <path d={SHEET} fill="#A8CCEA" opacity={0.72} />
    <path d={DEPTH} fill="#4E7CA8" opacity={0.5} />
    <path d={GLEAM} fill="#FFFFFF" opacity={0.9} />
    <path d={beads(1, 0)} fill="#B8D8F0" opacity={0.85} />
    <path d={beads(0.4, -0.4)} fill="#FFFFFF" />
    <path d={CROWN} fill="#D8ECFA" opacity={0.85} />
    {DROPS.map(([dx, dy, r], i) => <circle key={i} className="neko-drop" cx="296" cy="170" r={r} fill="#D8ECFA" style={vars(dx, dy)} />)}
    {RUNS.map(([x, y, dx, dy], i) => <circle key={i} className="neko-run" cx={x} cy={y} r="1.1" fill="#D8ECFA" style={vars(dx, dy, 0, i)} />)}
    {TUFTS.map(([dx, dy, turn], i) => <path key={i} className="neko-tuft" d={TUFT} transform={`translate(${300 + i * 3} ${176 + i * 4})`} fill={(i % 2 ? CREAM : FUR)[s]} style={vars(dx, dy, turn)} />)}
  </g>
)

// Vassoura (hōki) de sorgo: o feixe abre em leque a partir da amarração, em três camadas de palha, da sombra para a luz.
const straws = (count: number, from: number, to: number, len: number, width: number, seed: number) => Array.from({ length: count }, (_, k) => {
  const u = (k + noise(seed + k) * 0.8) / count
  const [x, y] = polar(4 * (u - 0.5), 134)
  return blade(263 + x, 209 + y, from + (to - from) * u, len * (0.82 + noise(seed + k + 40) * 0.3), width * (0.7 + noise(seed + k + 80) * 0.6), (u - 0.5) * 0.22)
}).join('')
const STRAW_BACK = straws(34, 24, 68, 66, 1.7, 300)
const STRAW_MID = straws(40, 27, 64, 62, 1.1, 340)
const STRAW_LIT = straws(26, 40, 66, 58, 0.6, 380)
// As pontas guardam os grãos que sobraram da panícula.
const SEEDS = Array.from({ length: 24 }, (_, k): Pt => {
  const [x, y] = polar(52 + noise(k + 420) * 12, 26 + (k / 24) * 40)
  return [263 + x, 209 + y]
})
const LOOSE = [[-20, -30, 120], [10, -40, -80], [30, -16, 200], [-30, -10, -140], [20, 10, 60], [-6, -46, 300]]
const DUST = [[300, 296, 6], [316, 292, 8], [332, 296, 5]]
const TIES = [0, 1, 2, 3].map((k) => `M${num(258.4 + k * 3.4)} ${num(212.4 + k * 3.2)}Q${num(262.8 + k * 3.4)} ${num(210.4 + k * 3)} ${num(266.6 + k * 3.6)} ${num(205 + k * 2.8)}`).join('')

export const Broom = ({ dust }: { dust: string }) => (
  <g className="neko-broom">
    <path d="M174.8 129.2L260.6 209.6L263.6 206.4L177.4 126.4Q175 126.4 174.8 129.2Z" fill="#A88C4C" />
    <path d="M175.6 127.6L262.4 207.8L263.6 206.4L177.4 126.4Q176 126.2 175.6 127.6Z" fill="#EADBA4" />
    {[[197.4, 149], [219.4, 169.4], [241.4, 189.8]].map(([x, y]) => <path key={x} d={`M${x - 2.4} ${y + 1.8}Q${x + 0.6} ${y + 1.2} ${x + 1.8} ${y - 2}`} fill="none" stroke="#6E5828" strokeWidth={1.3} strokeLinecap="round" />)}
    <path d={STRAW_BACK} fill="#7E6228" />
    <path d={STRAW_MID} fill="#B8923E" />
    <path d={STRAW_LIT} fill="#EACB78" />
    <path d={SEEDS.map(([x, y]) => `M${num(x)} ${num(y)}l.5 .7`).join('')} stroke="#5E3E20" strokeWidth={1.4} strokeLinecap="round" />
    <path d={TIES} fill="none" stroke="#3E2A14" strokeWidth={1.9} strokeLinecap="round" />
    <path d={TIES} fill="none" stroke="#8A6A3A" strokeWidth={0.6} strokeLinecap="round" transform="translate(-.5 -.5)" />
    {DUST.map(([x, y, r], i) => <circle key={i} className="neko-broom-dust" cx={x} cy={y} r={r} fill={dust} style={vars(0, 0, 0, i)} />)}
    {LOOSE.map(([dx, dy, turn], i) => <path key={i} className="neko-straw" d={blade(300 + i * 4, 248 - i * 2, 16, 9, 0.9)} fill="#D8B45C" style={vars(dx, dy, turn)} />)}
  </g>
)

/** O tamanco (geta) em três quartos: o tampo de paulownia gasto pelo pé, os dois dentes (ha) e a tira vermelha (hanao). */
export const Geta = () => (
  <>
    <path d="M-11.6 2H-6.6V10H-11.6ZM5.6 2H10.6V10H5.6Z" fill="#7A5A34" />
    <path d="M-6.6 2L-4.8 0.8V8.6L-6.6 10ZM10.6 2L12.4 0.8V8.6L10.6 10Z" fill="#4A3218" />
    <path d="M-11.6 9.4L-6.6 8.4M5.6 8.8L10.6 9.6" stroke="#D8BC8C" strokeWidth={0.7} />
    <path d="M-16.4 -1Q-16.6 2.4 -15 2.4H15Q16.6 2.4 16.4 -1Z" fill="#9A7442" />
    <path d="M-16.4 -1C-16 -3.6 -14 -5 -11.6 -5H13.8C16.6 -5 18.2 -3 16.4 -1Z" fill="#D0AA72" />
    <path d="M-14 -2.4Q0 -3.4 15 -2.2M-12 -4Q0 -4.8 13 -3.8M-13 0.6Q0 -0.2 14 0.8" fill="none" stroke="#8A6636" strokeWidth={0.35} />
    <path d="M1 -4C5 -4.8 10 -4.2 11 -3C9 -1.8 3 -1.8 1 -4Z" fill="#7E5A2E" opacity={0.45} />
    <path d="M-9 -3.2C-7 -11 0 -13 7.4 -4.2L5.2 -3.6C0 -9.6 -5 -8.6 -7.4 -3Z" fill="#B0282A" />
    <path d="M-9 -3.2C-6 -8 2 -10 10.4 -2.6L8.4 -1.8C2 -7 -4 -6.4 -7.6 -2.6Z" fill="#8A1A1E" />
    <path d="M-7.6 -7C-4.4 -10 0.4 -10.4 4.6 -6.4" fill="none" stroke="#E87A70" strokeWidth={0.5} strokeLinecap="round" />
    <circle cx="-8.4" cy="-3" r="1.1" fill="#5E1014" />
  </>
)

// Ōnusa: a haste de madeira branca com o maço de shide, tiras de papel dobradas em zigue-zague, e os fios de cânhamo
// (asa). No balanço cada dobra desvia mais que a de cima; as dobras viradas para trás ficam na sombra.
const folds = (swing: number, odd: number) => Array.from({ length: 9 }, (_, k) => {
  const [x, step] = [216.6 + k * 2.5, 6 + noise(k + 600) * 2.6]
  const push = swing * (0.8 + noise(k + 640) * 0.6)
  const edge = (j: number) => x + push * j * j * 0.6 + (k - 4) * j * 0.7 + (j % 2) * 1.8
  return [0, 1, 2, 3].filter((j) => j % 2 === odd).map((j) => `M${pt([edge(j), 144 + j * step])}h3.6L${pt([edge(j + 0.92) - (j % 2) * 1.6 + 3.4, 144 + (j + 0.98) * step])}h-3.6Z`).join('')
}).join('')
const SWINGS = [0, 1, 0, -1, 0]
const [PAPER, BACKS] = [0, 1].map((odd) => SWINGS.map((w) => folds(w, odd)))
const HEMP = Array.from({ length: 14 }, (_, k) => blade(228, 145, 62 + k * 4.4, 24 + noise(k + 660) * 10, 0.42, (k - 7) * 0.03)).join('')
const PURGE = [[330, 150], [350, 170], [316, 182], [362, 196]]
const WISP = 'M0 0C-5 -5 -3 -10 0 -14C3 -19 3 -24 -1 -32C7 -25 7 -18 4 -13C1 -8 1 -4 0 0Z'
// O sal da purificação (kiyome no shio): grãos que voam do ōnusa para ela e quicam no pelo.
const SALT = Array.from({ length: 16 }, (_, k) => ({ x: num(226 + noise(k + 980) * 10), y: num(150 + noise(k + 1000) * 40), dx: 60 + noise(k + 1020) * 50, dy: -10 + noise(k + 1040) * 30, turn: noise(k + 1060) * 90 }))
const BLESSING: Pt[] = [[232, 150], [246, 132], [252, 162], [226, 176], [240, 190]]
const SPARKLE = 'M0 -4Q.5 -.5 4 0Q.5 .5 0 4Q-.5 .5 -4 0Q-.5 -.5 0 -4Z'

export const Onusa = () => (
  <g>
    <g className="neko-onusa">
      <path d="M226.7 214L227 141Q228 139.4 229 141L229.4 214Z" fill="#D8BC88" />
      <path d="M226.7 214L227 141Q227.6 140 228 140.2V214Z" fill="#FFF4DA" />
      <path d={HEMP} fill="#D8C678" />
      <Morph frames={BACKS} dur={0.5} fill="#B4B0B8" />
      <Morph frames={PAPER} dur={0.5} fill="#FBF9F2" />
      <path d="M224.4 141.4C226.4 140.4 229.6 140.4 231.6 141.4L231.2 146.4C229.4 147.2 226.6 147.2 224.8 146.4Z" fill="#FBF9F2" stroke="#A8A2A0" strokeWidth={0.4} />
      <path d="M224.6 143.2Q228 144.4 231.4 143.2M224.8 145Q228 146.2 231.2 145" fill="none" stroke="#C8A860" strokeWidth={0.6} />
    </g>
    {BLESSING.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><path className="neko-blessing" d={SPARKLE} fill="#FFF4C8" style={vars(0, 0, 0, i)} /></g>)}
    {SALT.map(({ x, y, dx, dy, turn }, i) => <rect key={i} className="neko-salt" x={x} y={y} width="1" height="1" fill="#FFFFFF" transform={`rotate(${num(turn)} ${x} ${y})`} style={vars(dx, dy, 0, i)} />)}
    {PURGE.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><path className="neko-purge" d={WISP} fill="#8A6AB0" style={vars(0, 0, 0, i)} /></g>)}
  </g>
)

/** Uma tira de shide que fica presa no pelo depois do ōnusa. */
export const StuckShide = () => (
  <>
    <path d="M0 0H3.4L2.8 5.6H-0.6ZM1.4 11.2H4.8L4.2 16.4H0.8Z" fill="#FBF9F2" stroke="#A8A2A0" strokeWidth={0.2} />
    <path d="M1.6 5.6H5L4.6 11.2H1.2Z" fill="#C0BCC4" />
  </>
)

/** O ofuda: papel com o selo vermelho e a fórmula dos onmyōji, 急急如律令 ("depressa, cumpra-se a lei"), de cima para baixo. */
export function Ofuda(): ReactNode {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('ofuda-paper')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFF9E8" />
        <stop offset="1" stopColor="#D8CCAE" />
      </linearGradient>
      <path d="M-4.4 -13L5.8 -13.2L6.2 13.8Q2 16.6 -4 15Z" fill="#0C0806" opacity={0.35} />
      <path d="M-5 -14H5L5.4 12.6Q2.6 15.2 -5.2 14Z" fill={def.url('ofuda-paper')} stroke="#A89C80" strokeWidth={0.3} />
      <path d="M5.4 12.6Q3.4 12 2.2 14.4Q4 14 5.4 12.6Z" fill="#B8AC8C" />
      <path d="M-4.2 -13.2H4.2V-12.4H-4.2ZM-4.2 7.2H4.2V7.8H-4.2Z" fill="#A8282A" opacity={0.7} />
      {[...'急急如律令'].map((c, i) => <text key={i} y={-8.6 + i * 3.7} fontSize="3.6" textAnchor="middle" fill="#1A1410" fontFamily="serif">{c}</text>)}
      <path d="M-2.4 8.6H2.4V13H-2.4ZM-1.4 9.6V12H-0.4V9.6ZM0.4 9.6V12H1.4V9.6Z" fill="#C0302A" fillRule="evenodd" opacity={0.9} />
    </>
  )
}
