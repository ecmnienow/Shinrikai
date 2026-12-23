import { useContext, useEffect, useRef, type ReactNode } from 'react'
import { blob, Censored, noise, num, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { FAR_RIBS, GASTRALIA, RIBS, STERNUM } from '../parts/Skeleton'
import { Heart } from './Chest'
import { Dangling, DeadBust, DeadSkull } from './Dead'
import { BLOOD, BLOOD_DARK, BLOOD_LIGHT, Bones, CLOT, Flap, Hole, Maggots, ROT, Runs, Strands, Tube } from './flesh'
import { Loop, MOVES, swing } from './Loop'

/*
 * Estágio extra (a 62,5%): a barriga se rasga de vez num talho largo, vazio por dentro, com a pele arrancada pendurada,
 * as pontas cortadas das tripas presas na borda, alças de tripa balançando e um morto meio digerido pendurado para fora.
 * Os órgãos e os outros mortos despencam do talho e ficam boiando no veneno.
 */
export const GUT: Pt = [420, 238]
export const GUT_R = [34, 15]
export const GUT_BLOOD: [Pt, number, number][] = [[[398, 252], 22, 0], [[412, 253], 26, 0], [[452, 250], 18, 0]]
const GUT_STUBS: [Pt, number][] = [[[396, 249], 100], [[414, 252], 80], [[438, 252], 95], [[452, 247], 70]]
// Alças penduradas no talho (ponto de cima e a forma a partir dele): duas em U e um fio rasgado que termina pingando.
const LOOPS: [Pt, string][] = [
  [[398, 250], 'M0 0C-9 18 -5 40 8 39C21 38 25 19 20 2'],
  [[414, 253], 'M0 0C-4 12 2 24 10 22C17 20 17 9 14 0'],
  [[452, 249], 'M0 0C7 13 -4 28 2 42C4 48 1 53 4 58'],
]

/**
 * hang desfaz a inclinação do corpo, para as alças e o morto penderem na vertical; elas balançam e encurtam quando ele
 * se arrasta (a barriga perto do chão, e o morto já caiu) e somem na derrota, com o corpo deitado.
 */
export function Gutted({ s, hang }: { s: number; hang: number }) {
  const censored = useContext(Censored)
  return (
    <g>
      <Runs list={[[[388, 250], [452, 250], 9, 12]]} />
      <Hole id="dracolich-gut" c={GUT} rx={GUT_R[0] + s} ry={GUT_R[1]} seed={23} angle={0} ties={3}>
        <Bones list={FAR_RIBS} far />
        <Bones list={[...RIBS, STERNUM, ...GASTRALIA]} />
        <path d={blob([GUT[0], GUT[1] + 6], 30, 8, 41, 0.3)} fill={censored ? '#2A0E0B' : '#3A0A0A'} opacity={0.85} />
        {!censored && <path d="M392 246C404 241 414 250 426 244S446 248 454 242" fill="none" stroke="#C2402C" strokeWidth={1.4} opacity={0.5} />}
      </Hole>
      {!censored && GUT_STUBS.map(([[x, y], a], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${a - 90})`}>
          <path d="M0 0L6 0" stroke="#3A1412" strokeWidth={5.6} strokeLinecap="round" />
          <path d="M0 0L6 0" stroke="#9A5248" strokeWidth={4} strokeLinecap="round" />
          <ellipse cx={6.4} cy={0} rx={1.4} ry={2} fill="#2A0808" stroke="#D08A78" strokeWidth={0.5} />
        </g>
      ))}
      {s < 4 && !censored && (
        <g>
          {s < 3 && (
            <g transform={`translate(434 246) rotate(${hang})`}>
              <Loop {...swing(5)} delay={0.2}>
                <Dangling />
                <Strands list={[[[-7, -2], [-9, 12]], [[6, -2], [8, 14]], [[0, -4], [3, 9]]]} seed={1300} />
              </Loop>
            </g>
          )}
          {LOOPS.map(([at, d], k) => (
            <g key={k} transform={`translate(${pt(at)}) rotate(${hang}) scale(1 ${s >= 3 ? 0.6 : 1})`}>
              <g>
                {!STILL && <animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur={`${2.4 + k * 0.5}s`} repeatCount="indefinite" />}
                <Tube d={d} w={4.6} />
                {k === 2 && <ellipse cx={4} cy={59} rx={2.6} ry={1.8} fill="#3A1414" />}
                {k === 2 && <path d="M4 60v6" stroke={BLOOD} strokeWidth={1.6} strokeLinecap="round" />}
              </g>
            </g>
          ))}
          <Flap a={[386, 246]} b={[398, 251]} len={s >= 3 ? 14 : 26} seed={1310} hang={hang} />
          <Flap a={[446, 252]} b={[457, 246]} len={s >= 3 ? 12 : 20} seed={1320} delay={0.6} hang={hang} />
        </g>
      )}
      <Maggots at={[398, 243]} n={7} seed={1330} r={7} k={0.8} />
    </g>
  )
}

/**
 * Órgão que despenca do talho até at, onde fica boiando: sai do meio do talho girando turn graus, cai, quica no veneno
 * e espirra. As animações começam ao montar (Organs), depois de delay; o relógio do SMIL do desenho já passou do 0
 * quando a barriga se rasga, e um begin fixo as daria por terminadas. Parado, já está no lugar.
 */
function Organ({ at, delay, turn, children }: { at: Pt; delay: number; turn: number; children: ReactNode }) {
  if (STILL) return <g>{children}</g>
  const [dx, dy] = [GUT[0] + (at[0] - GUT[0]) * 0.3 - at[0], GUT[1] + 12 - at[1]]
  const fall = { 'data-delay': delay, begin: 'indefinite', fill: 'freeze' as const }
  return (
    <g>
      <g opacity={0}>
        <set attributeName="opacity" to="1" {...fall} />
        <animateTransform attributeName="transform" type="translate" values={`${num(dx)} ${num(dy)};0 0;0 -4;0 0`} keyTimes="0;0.7;0.85;1" calcMode="spline" keySplines="0.5 0 1 1;0 0 0.5 1;0.5 0 1 1" dur="0.9s" {...fall} />
        <g>
          <animateTransform attributeName="transform" type="rotate" values={`${turn} ${pt(at)};0 ${pt(at)}`} dur="0.63s" {...fall} />
          <Loop {...MOVES.float} delay={noise(at[0]) * 3}>{children}</Loop>
        </g>
      </g>
      <ellipse cx={at[0]} cy={at[1] + 3} rx={2} ry={1} fill="none" stroke={BLOOD_LIGHT} strokeWidth={0.8} opacity={0}>
        <animate attributeName="rx" values="2;18" dur="0.6s" {...fall} data-delay={delay + 0.63} />
        <animate attributeName="ry" values="1;3.4" dur="0.6s" {...fall} data-delay={delay + 0.63} />
        <animate attributeName="opacity" values="0.9;0" dur="0.6s" {...fall} data-delay={delay + 0.63} />
      </ellipse>
    </g>
  )
}

// Tripas em duas voltas e um fio solto, fígado de dois lobos, estômago, coração, pulmão e rins, e os mortos que estavam
// dentro (um busto e duas caveiras), sobre a poça verde e vermelha.
const TUBE = 'M378 306C380 298 392 296 396 302C400 308 390 311 387 305C384 298 396 292 404 297C411 301 408 309 401 307C395 305 398 296 410 296C418 296 420 304 414 307'
const STRAND = 'M404 309C428 313 450 303 474 308C488 311 498 305 514 308'
const POOL: Pt = [432, 306]

export function Organs({ dead }: { dead: boolean }) {
  const def = useDef()
  const ref = useRef<SVGGElement>(null)
  useEffect(() => ref.current?.querySelectorAll<SVGAnimationElement>('[data-delay]').forEach((a) => a.beginElementAt(Number(a.dataset.delay))), [])
  return (
    <g ref={ref} transform="translate(-24 0)">
      <g opacity={STILL ? 1 : 0}>
        {!STILL && <animate attributeName="opacity" to="1" dur="0.8s" begin="indefinite" fill="freeze" data-delay={0.6} />}
        <path d={blob([POOL[0] + 6, POOL[1] + 1], 92, 7, 884, 0.35)} fill="#3C0708" opacity={0.85} />
        <path d={blob(POOL, 64, 5.5, 880, 0.4)} fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.6} opacity={0.85} />
        <ellipse cx={POOL[0] - 20} cy={POOL[1] - 1} rx={16} ry={1.4} fill={BLOOD_LIGHT} opacity={0.5} />
      </g>
      <Organ at={[540, 305]} delay={0.62} turn={-70}>
        <g transform="translate(556 304) rotate(-84) scale(0.86)"><DeadBust arms={[[-150, -112], [20, -30]]} /></g>
      </Organ>
      <Organ at={[338, 304]} delay={0.7} turn={150}>
        <g transform="translate(338 334) rotate(-14 0 -34)"><DeadSkull /></g>
      </Organ>
      <Organ at={[458, 309]} delay={0.14} turn={-30}>
        <Tube d={STRAND} w={4.4} />
      </Organ>
      <Organ at={[398, 302]} delay={0} turn={-40}>
        <Tube d={TUBE} />
        <path d={blob([398, 304], 8, 3, 884, 0.5)} fill={ROT} opacity={0.4} />
      </Organ>
      <Organ at={[440, 302]} delay={0.08} turn={50}>
        <g transform="translate(838 1) scale(-1 1)"><Tube d={TUBE} /></g>
      </Organ>
      <Organ at={[474, 302]} delay={0.2} turn={35}>
        <path d={blob([484, 304], 10, 5.5, 902, 0.25)} fill={def.url('lich-organ')} stroke="#160606" strokeWidth={0.7} />
        <path d={blob([470, 302], 14, 6.5, 900, 0.25)} fill={def.url('lich-organ')} stroke="#160606" strokeWidth={0.7} />
        <ellipse cx={466} cy={299.5} rx={7} ry={1.8} fill="#E09A88" opacity={0.5} />
        <path d={blob([476, 304], 5, 2.4, 904, 0.5)} fill={ROT} opacity={0.45} />
      </Organ>
      <Organ at={[500, 302]} delay={0.3} turn={-60}>
        {/* Estômago aberto, com os ossinhos do que ele digeria. */}
        <path d={blob([500, 302], 10, 7, 910, 0.25)} fill={def.url('lich-lung')} stroke="#2A1814" strokeWidth={0.7} />
        <path d="M494 301L500 298.6L507 301.4L503 304.6L497 304.4Z" fill={CLOT} stroke="#C27464" strokeWidth={0.6} />
        <path d="M497 302.4l5 -1.6M500 303.6l4 -1.4" stroke="#E2D6B2" strokeWidth={1} strokeLinecap="round" />
        <path d="M509 298l5 -3" stroke="#6A4A44" strokeWidth={2.4} strokeLinecap="round" />
      </Organ>
      <Organ at={[364, 303]} delay={0.38} turn={90}>
        {/* O coração segue batendo na água, cada vez mais fraco, até a derrota. */}
        <g transform="rotate(-70 364 303)"><Heart at={[364, 303]} k={0.74} period={dead ? 0 : 1.9} /></g>
      </Organ>
      <Organ at={[524, 303]} delay={0.46} turn={-25}>
        <path d={blob([524, 303], 13, 5.5, 930, 0.3)} fill={def.url('lich-lung')} stroke="#2A1814" strokeWidth={0.7} />
        {samples(9).map((u, k) => <circle key={k} cx={num(514 + u * 20)} cy={num(301 + noise(k + 940) * 4)} r={0.8} fill="#4A2A28" opacity={0.6} />)}
        <path d={blob([528, 304], 5, 2, 950, 0.5)} fill={ROT} opacity={0.5} />
      </Organ>
      {([[350, 307], [452, 309]] as Pt[]).map((at, k) => (
        <Organ key={k} at={at} delay={0.54 + k * 0.08} turn={120}>
          <path d={`M${at[0] - 4} ${at[1]}C${at[0] - 4} ${at[1] - 3} ${at[0] + 4} ${at[1] - 3} ${at[0] + 4} ${at[1]}C${at[0] + 4} ${at[1] + 2.6} ${at[0] + 1} ${at[1] + 2.6} ${at[0]} ${at[1] + 1}C${at[0] - 1} ${at[1] + 2.6} ${at[0] - 4} ${at[1] + 2.6} ${at[0] - 4} ${at[1]}Z`} fill="#7E1A1C" stroke="#160606" strokeWidth={0.6} />
        </Organ>
      ))}
      <Organ at={[492, 308]} delay={0.8} turn={-200}>
        <g transform="translate(486 338) rotate(24 0 -34)"><DeadSkull /></g>
      </Organ>
    </g>
  )
}
