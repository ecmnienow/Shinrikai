import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type SVGProps } from 'react'
import { add, blob, Censored, noise, num, pt, samples, STILL, useDef, type Pt } from './art'
import { CRAWL_PIVOT, CRAWL_TILT, Dragon, FRONT_LIMB, HIND_LIMB, SLUMP_PIVOT, SLUMP_TILT, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { Carrion, Crow, Flying, Nastrond, Shroud, Surface, WATERLINE } from './Nastrond'
import { BoneGradients, FAR_RIBS, GASTRALIA, long, NECK_VERTEBRAE, Ossa, PELVIS, RIBS, STERNUM, VERTEBRAE, type Art } from './Skeleton'

// Sem a pata de trás de lá, a partir desta faixa ele se arrasta nas patas da frente, e no fim (late 2) cai para a
// frente sobre os braços: o que pende do corpo inclinado gira de volta (hangOf) para pender na vertical, e o que cai
// dele parte do ponto já inclinado (lean).
const CRAWL = 3
const hangOf = (s: number, late: number) => (s >= CRAWL ? -CRAWL_TILT : 0) - (late === 2 ? SLUMP_TILT : 0)
const turn = ([x, y]: Pt, deg: number, [px, py]: Pt): Pt => {
  const a = (deg * Math.PI) / 180
  return [px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a), py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a)]
}
const lean = (p: Pt, s: number, late: number): Pt => {
  const crawled = s < CRAWL ? p : turn(p, CRAWL_TILT, CRAWL_PIVOT)
  return late === 2 ? turn(crawled, SLUMP_TILT, SLUMP_PIVOT) : crawled
}

const BONE = '#CFC5A6'
const BONE_SHADE = '#8E8468'
const BONE_EDGE = '#4A4232'
const MEAT = '#5A2A20'
const FIBER = '#2E120D'
const ROT = '#4C5A2A'
const SLIME = '#47503A'

// Fibras do músculo em volta de c, no sentido angle: riscos paralelos e levemente ondulados, de comprimento variado.
const fibers = ([cx, cy]: Pt, r: number, angle: number, seed: number) => {
  const [ux, uy] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)]
  return Array.from({ length: Math.ceil((2 * r) / 2.2) }, (_, i) => {
    const o = -r + i * 2.2
    const len = r * (0.6 + 0.4 * noise(seed + i))
    const [x, y] = [cx - uy * o, cy + ux * o]
    const w = (noise(seed + i + 50) - 0.5) * 2
    return `M${pt([x - ux * len, y - uy * len])}Q${pt([x - uy * w, y + ux * w])} ${pt([x + ux * len, y + uy * len])}`
  }).join('')
}

/** Carne viva à mostra: músculo com as fibras no sentido angle, manchas de podridão e a borda escura da pele rasgada. */
function Flesh({ id: name, c, rx, ry, angle, seed, rot = 0 }: { id: string; c: Pt; rx: number; ry: number; angle: number; seed: number; rot?: number }) {
  const censored = useContext(Censored)
  const id = useDef().id(name)
  if (censored) return null
  const d = blob(c, rx, ry, seed, 0.4, rot)
  return (
    <g>
      <path d={d} fill={MEAT} stroke="#1A120B" strokeWidth={0.9} />
      <clipPath id={id}><path d={d} /></clipPath>
      <g clipPath={`url(#${id})`} fill="none">
        <path d={fibers(c, Math.max(rx, ry) * 1.2, angle, seed)} stroke={FIBER} strokeWidth={0.7} opacity={0.8} />
        <path d={fibers([c[0] + 0.8, c[1] - 0.8], Math.max(rx, ry) * 1.2, angle, seed + 7)} stroke="#9A4F3C" strokeWidth={0.45} opacity={0.6} />
        <path d={blob([c[0] + rx * 0.3, c[1] + ry * 0.2], rx * 0.5, ry * 0.4, seed + 3, 0.5)} fill={ROT} opacity={0.45} />
      </g>
    </g>
  )
}

/**
 * Buraco podre: em volta, um anel de músculo com as fibras à mostra; no meio, o fundo escuro com os ossos dentro e o
 * lábio de cima fazendo sombra (depth), o que dá a profundidade.
 */
function Hole({ id: name, c, rx, ry, seed, angle = 70, rot = 0, depth = 0.5, children }: { id: string; c: Pt; rx: number; ry: number; seed: number; angle?: number; rot?: number; depth?: number; children: ReactNode }) {
  const id = useDef().id(name)
  const cavity = blob(c, rx, ry, seed, 0.3, rot)
  return (
    <g>
      <path d={blob(c, rx * 1.35 + 6, ry * 1.35 + 6, seed + 40, 0.45, rot)} fill="#20241A" opacity={0.5} />
      <Flesh id={`${id}-rim`} c={c} rx={rx + 5} ry={ry + 5} angle={angle} seed={seed + 20} rot={rot} />
      <path d={cavity} fill="#100B08" />
      <clipPath id={id}><path d={cavity} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {children}
        <path d={blob([c[0], c[1] - ry * 1.1], rx * 1.3, ry, seed + 60, 0.2, rot)} fill="#000" opacity={depth} />
      </g>
    </g>
  )
}

// Ossos à mostra no fundo de um buraco: os mesmos do dragão de ossos, no mesmo lugar do corpo.
const Bones = ({ list, far }: { list: Art[]; far?: boolean }) => <>{list.map((art, k) => <Ossa key={k} art={art} far={far} />)}</>

/**
 * Pele derretendo: um fio grosso que pende de at e termina numa gota, esticando e voltando devagar, como gosma. A
 * escala parte do ponto de cima (a origem do g interno), então o fio estica para baixo sem sair do lugar. Na derrota
 * fica parado. hang desfaz a inclinação do corpo, para o fio pender na vertical.
 */
function Drip({ at, len, w, seed, s, hang }: { at: Pt; len: number; w: number; seed: number; s: number; hang: number }) {
  const bend = (noise(seed) - 0.5) * 4
  const d = `M${num(-w)} -1Q${num(-w * 0.4 + bend)} ${num(len * 0.6)} ${num(bend - 1)} ${num(len)}A${num(w * 0.75)} ${num(w * 0.75)} 0 1 0 ${num(bend + 1)} ${num(len)}Q${num(w * 0.4 + bend)} ${num(len * 0.6)} ${num(w)} -1Z`
  return (
    <g transform={`translate(${pt(at)}) rotate(${hang})`}>
      <g>
        {!STILL && s < 4 && <animateTransform attributeName="transform" type="scale" values="1 1;1 1.35;1 1" dur={`${3 + noise(seed + 1) * 2}s`} repeatCount="indefinite" />}
        <path d={d} fill={SLIME} stroke="#1C2016" strokeWidth={0.5} />
        <path d={`M${num(-w * 0.3)} 1Q${num(-w * 0.2 + bend)} ${num(len * 0.5)} ${num(bend - 0.5)} ${num(len - 1)}`} fill="none" stroke="#9AA27E" strokeWidth={0.5} opacity={0.6} />
      </g>
    </g>
  )
}

// Fios de pele derretida, cada um com o ponto de onde pende, o comprimento e a grossura; crescem com o dano. Caído, o
// corpo está no chão e eles o atravessariam. hang: ver Drip.
function Drips({ list, s, hang = 0 }: { list: [Pt, number, number][]; s: number; hang?: number }) {
  const censored = useContext(Censored)
  if (censored || s === 4) return null
  return <g>{list.map(([at, len, w], k) => <Drip key={k} at={at} len={len * (1 + 0.2 * Math.min(s, 3))} w={w} seed={k * 7 + at[0]} s={s} hang={hang} />)}</g>
}

/**
 * Já no começo o corpo é o de um morto há muito tempo; a cada faixa os buracos crescem e abrem outros. Buracos
 * (centro e meia largura e altura por faixa; zero ainda não abriu): flanco com as costelas, garupa com a bacia,
 * dorso com as vértebras e, a partir de 75%, a barriga com o fígado e o coração.
 */
const FLANK: Pt = [436, 200]
const HIP: Pt = [508, 192]
const BACK: Pt = [468, 156]
const BELLY: Pt = [404, 234]
const FLANK_R = [[30, 22], [33, 24], [36, 26], [40, 28], [40, 28]]
const HIP_R = [[15, 12], [17, 13], [19, 15], [21, 16], [21, 16]]
const BACK_R = [[28, 6], [32, 7], [36, 8], [40, 9], [40, 9]]
const BELLY_R = [[0, 0], [12, 7], [16, 9], [20, 11], [20, 11]]
// Carne à mostra sem osso (centro, meia largura e altura, sentido das fibras, faixa em que aparece) e manchas.
const FLAYED: [Pt, number, number, number, number][] = [[[524, 224], 14, 18, 80, 0], [[362, 174], 16, 10, 30, 0], [[470, 238], 18, 8, 0, 0], [[374, 224], 12, 14, 60, 0], [[492, 214], 9, 12, 100, 1], [[404, 176], 12, 7, 10, 2]]
const STAINS: [Pt, number, number][] = [[[392, 214], 16, 10], [[486, 232], 14, 9], [[534, 196], 10, 12], [[412, 160], 14, 8], [[344, 200], 12, 14], [[456, 182], 10, 6]]
// Pele escorrendo das bordas de baixo dos buracos e do ventre.
const TORSO_DRIPS: [Pt, number, number][] = [[[424, 226], 20, 3.2], [[446, 225], 14, 2.4], [[505, 207], 16, 3], [[524, 240], 18, 3], [[380, 248], 20, 3.2], [[470, 246], 12, 2.4], [[360, 184], 12, 2.4], [[436, 252], 16, 2.8], [[402, 252], 10, 2.2], [[540, 212], 12, 2.4]]
// Sangue verde escorrendo das bordas de baixo dos buracos e dos tocos (ponto, comprimento, faixa em que aparece).
const TORSO_BLOOD: [Pt, number, number][] = [[[428, 222], 22, 0], [[448, 223], 16, 0], [[506, 205], 20, 0], [[520, 238], 14, 0], [[368, 182], 12, 0], [[404, 242], 14, 1], [[540, 210], 18, 2], [[396, 171], 16, 3]]
// Tocos que ficam quando a cauda (50%) e a asa de cá (25%) caem.
const TAIL_STUMP: Pt = [540, 198]
const WING_STUMP = long([398, 168], [386, 148], 5)

// Estágio extra (a 62,5%): a barriga se rasga de vez num talho largo, vazio por dentro (só o fundo das costelas), com
// as pontas cortadas das tripas presas na borda, alças de tripa penduradas balançando e sangue escorrendo; os órgãos
// despencam do talho e ficam boiando no veneno.
const GUT: Pt = [420, 238]
const GUT_R = [34, 15]
const GUT_BLOOD: [Pt, number, number][] = [[[404, 252], 22, 0], [[428, 253], 26, 0], [[446, 251], 18, 0]]
const GUT_STUBS: [Pt, number][] = [[[396, 249], 100], [[414, 252], 80], [[438, 252], 95], [[452, 247], 70]]
// Alças penduradas no talho (ponto de cima e a forma a partir dele): duas em U e um fio rasgado que termina pingando.
const LOOPS: [Pt, string][] = [
  [[400, 250], 'M0 0C-9 18 -5 40 8 39C21 38 25 19 22 2'],
  [[422, 253], 'M0 0C-4 12 2 24 10 22C17 20 17 9 14 0'],
  [[442, 251], 'M0 0C7 13 -4 28 2 42C4 48 1 53 4 58'],
]

// Tripa: contorno escuro, o corpo rosado, os anéis e o brilho de cima.
function Tube({ d, w = 5.2 }: { d: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#2E1612" strokeWidth={w + 1.8} />
      <path d={d} stroke="#8A5E52" strokeWidth={w} />
      <path d={d} stroke="#5A3A32" strokeWidth={w} strokeDasharray="0.8 5" opacity={0.6} />
      <path d={d} stroke="#C99A88" strokeWidth={w * 0.27} opacity={0.7} transform="translate(-0.6 -1)" />
    </g>
  )
}

/**
 * hang desfaz a inclinação do corpo, para as alças penderem na vertical; elas balançam e encurtam quando ele se
 * arrasta (a barriga perto do chão) e somem na derrota, com o corpo deitado.
 */
function Gutted({ s, hang }: { s: number; hang: number }) {
  const censored = useContext(Censored)
  return (
    <g>
      <Hole id="dracolich-gut" c={GUT} rx={GUT_R[0] + s} ry={GUT_R[1]} seed={23} angle={0}>
        <Bones list={FAR_RIBS} far />
        <Bones list={[...RIBS, STERNUM, ...GASTRALIA]} />
        <path d={blob([GUT[0], GUT[1] + 6], 30, 8, 41, 0.3)} fill="#2A0E0B" opacity={0.8} />
      </Hole>
      {!censored && GUT_STUBS.map(([[x, y], a], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${a - 90})`}>
          <path d="M0 0L6 0" stroke="#3A1E1A" strokeWidth={5.6} strokeLinecap="round" />
          <path d="M0 0L6 0" stroke="#8A5E52" strokeWidth={4} strokeLinecap="round" />
          <ellipse cx={6.4} cy={0} rx={1.4} ry={2} fill="#3A1414" />
        </g>
      ))}
      {s < 4 && !censored && LOOPS.map(([at, d], k) => (
        <g key={k} transform={`translate(${pt(at)}) rotate(${hang}) scale(1 ${s >= 3 ? 0.6 : 1})`}>
          <g>
            {!STILL && <animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur={`${2.4 + k * 0.5}s`} repeatCount="indefinite" />}
            <Tube d={d} w={4.6} />
            {k === 2 && <ellipse cx={4} cy={59} rx={2.6} ry={1.8} fill="#3A1414" />}
            {k === 2 && <path d="M4 60v6" stroke={BLOOD} strokeWidth={1.6} strokeLinecap="round" />}
          </g>
        </g>
      ))}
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
          {children}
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

// Tripas em duas voltas e um fio solto, fígado de dois lobos, estômago, coração, pulmão e rins, sobre a poça verde.
const TUBE = 'M378 306C380 298 392 296 396 302C400 308 390 311 387 305C384 298 396 292 404 297C411 301 408 309 401 307C395 305 398 296 410 296C418 296 420 304 414 307'
const STRAND = 'M404 309C428 313 450 303 474 308C488 311 498 305 514 308'
const POOL: Pt = [432, 306]

function Organs() {
  const ref = useRef<SVGGElement>(null)
  useEffect(() => ref.current?.querySelectorAll<SVGAnimationElement>('[data-delay]').forEach((a) => a.beginElementAt(Number(a.dataset.delay))), [])
  return (
    <g ref={ref} transform="translate(-24 0)">
      <path d={blob(POOL, 64, 5.5, 880, 0.4)} fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.6} opacity={STILL ? 1 : 0}>
        {!STILL && <animate attributeName="opacity" to="1" dur="0.8s" begin="indefinite" fill="freeze" data-delay={0.6} />}
      </path>
      <ellipse cx={POOL[0] - 20} cy={POOL[1] - 1} rx={16} ry={1.4} fill={BLOOD_LIGHT} opacity={0.5} />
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
        <path d={blob([484, 304], 10, 5.5, 902, 0.25)} fill="#3E1614" stroke="#160606" strokeWidth={0.7} />
        <path d={blob([470, 302], 14, 6.5, 900, 0.25)} fill="#4A1A18" stroke="#160606" strokeWidth={0.7} />
        <ellipse cx={466} cy={299.5} rx={7} ry={1.8} fill="#8A4A44" opacity={0.5} />
        <path d={blob([476, 304], 5, 2.4, 904, 0.5)} fill={ROT} opacity={0.45} />
      </Organ>
      <Organ at={[500, 302]} delay={0.3} turn={-60}>
        <path d={blob([500, 302], 10, 7, 910, 0.25)} fill="#7D5E58" stroke="#2A1814" strokeWidth={0.7} />
        <path d="M493 300Q499 304 506 299M494 305Q500 307 507 303" fill="none" stroke="#4A3430" strokeWidth={0.6} />
        <path d="M509 298l5 -3" stroke="#6A4A44" strokeWidth={2.4} strokeLinecap="round" />
      </Organ>
      <Organ at={[364, 304]} delay={0.38} turn={90}>
        <path d={blob([364, 304], 6.5, 6, 920, 0.2)} fill="#3A1212" stroke="#120404" strokeWidth={0.7} />
        <path d="M361 299L360 294M366 299L368 295M364 298L364 293" stroke="#5A2424" strokeWidth={1.4} strokeLinecap="round" />
        <ellipse cx={362} cy={302} rx={2} ry={1.2} fill="#8A3A3A" opacity={0.6} />
      </Organ>
      <Organ at={[524, 303]} delay={0.46} turn={-25}>
        <path d={blob([524, 303], 13, 5.5, 930, 0.3)} fill="#8E6A66" stroke="#2A1814" strokeWidth={0.7} />
        {samples(9).map((u, k) => <circle key={k} cx={num(514 + u * 20)} cy={num(301 + noise(k + 940) * 4)} r={0.8} fill="#4A2A28" opacity={0.6} />)}
        <path d={blob([528, 304], 5, 2, 950, 0.5)} fill={ROT} opacity={0.5} />
      </Organ>
      {([[350, 307], [452, 309]] as Pt[]).map((at, k) => (
        <Organ key={k} at={at} delay={0.54 + k * 0.08} turn={120}>
          <path d={`M${at[0] - 4} ${at[1]}C${at[0] - 4} ${at[1] - 3} ${at[0] + 4} ${at[1] - 3} ${at[0] + 4} ${at[1]}C${at[0] + 4} ${at[1] + 2.6} ${at[0] + 1} ${at[1] + 2.6} ${at[0]} ${at[1] + 1}C${at[0] - 1} ${at[1] + 2.6} ${at[0] - 4} ${at[1] + 2.6} ${at[0] - 4} ${at[1]}Z`} fill="#5A1A1C" stroke="#160606" strokeWidth={0.6} />
        </Organ>
      ))}
    </g>
  )
}

// Vísceras no lugar, entre as costelas do flanco, sobre o fundo de gordura e mesentério que as prende: o pulmão no alto
// do peito, colado à coluna e indo até o meio do dorso, o fígado embaixo dele, o estômago atrás do pulmão e as alças
// do intestino no ventre, até perto da bacia, umas por trás do fígado. Com a barriga rasgada (gutted) só o pulmão fica.
const LUNG: Pt = [420, 187]
const COIL = 'M436 218C436 208 448 204 453 210C458 216 448 221 443 215C438 208 452 200 462 204C470 208 469 218 461 219C453 220 454 209 464 208'
const COILS = ['-30 14', '12 15', '0 0']

const Liver = ({ c, rx, ry }: { c: Pt; rx: number; ry: number }) => (
  <g>
    <path d={blob(c, rx, ry, 970, 0.25, -8)} fill="#6E2620" stroke="#1E0806" strokeWidth={0.8} />
    <ellipse cx={c[0] - rx * 0.3} cy={c[1] - ry * 0.45} rx={rx * 0.5} ry={ry * 0.25} fill="#C2675C" opacity={0.55} />
  </g>
)

function Viscera({ gutted }: { gutted: boolean }) {
  const censored = useContext(Censored)
  if (censored) return null
  return (
    <g>
      {!gutted && <path d={blob(FLANK, 46, 32, 955, 0.2)} fill="#4A1C16" />}
      <path d={blob(LUNG, 32, 12, 960, 0.25, -6)} fill="#B08880" stroke="#2A1814" strokeWidth={0.9} />
      {samples(18).map((u, k) => <circle key={k} cx={num(LUNG[0] - 26 + u * 52)} cy={num(LUNG[1] - 5 + noise(k + 965) * 10)} r={1} fill="#5A322E" opacity={0.6} />)}
      <path d="M394 183Q420 175 446 180" fill="none" stroke="#E8C4BC" strokeWidth={1.1} opacity={0.6} />
      {!gutted && (
        <g>
          <path d={blob([454, 197], 12, 9, 980, 0.2, 20)} fill="#C49A8A" stroke="#3A1E1A" strokeWidth={0.8} />
          <path d="M446 194Q454 190 462 195M445 199Q454 196 463 201" fill="none" stroke="#8A5E52" strokeWidth={0.6} />
          {COILS.map((at, k) => <g key={k} transform={`translate(${at})`}><Tube d={COIL} w={4.6} /></g>)}
          <Liver c={[414, 211]} rx={18} ry={8} />
        </g>
      )}
    </g>
  )
}

function Torso({ s, extra, late }: { s: number; extra: boolean; late: number }) {
  const censored = useContext(Censored)
  return (
    <g>
      <defs><BoneGradients /></defs>
      {STAINS.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx + s, ry + s * 0.7, 90 + k * 13, 0.45)} fill="#232A1C" opacity={0.65} stroke="#6E7458" strokeWidth={0.6} strokeOpacity={0.4} />)}
      {FLAYED.filter(([, , , , from]) => from <= s).map(([c, rx, ry, angle], k) => <Flesh key={k} id={`dracolich-flay-${k}`} c={c} rx={rx + s * 1.5} ry={ry + s} angle={angle} seed={130 + k * 9} />)}
      <Hole id="dracolich-back" c={BACK} rx={BACK_R[s][0]} ry={BACK_R[s][1]} seed={7} angle={0}>
        <Bones list={VERTEBRAE} />
      </Hole>
      <Hole id="dracolich-hip" c={HIP} rx={HIP_R[s][0]} ry={HIP_R[s][1]} seed={3}>
        <Bones list={PELVIS} />
      </Hole>
      <Hole id="dracolich-flank" c={FLANK} rx={FLANK_R[s][0]} ry={FLANK_R[s][1]} seed={11} depth={extra ? 0.5 : 0.3}>
        <Bones list={FAR_RIBS} far />
        <Viscera gutted={extra} />
        <Bones list={RIBS} />
      </Hole>
      {extra && <Gutted s={s} hang={hangOf(s, late)} />}
      {!extra && !censored && BELLY_R[s][0] > 0 && (
        <Hole id="dracolich-belly" c={BELLY} rx={BELLY_R[s][0]} ry={BELLY_R[s][1]} seed={17} angle={0}>
          <path d={blob(BELLY, 24, 14, 985, 0.2)} fill="#4A1C16" />
          <Liver c={[410, 230]} rx={18} ry={8} />
          <path d={blob([389, 237], 7, 6, 975, 0.2)} fill="#3A1212" stroke="#120404" strokeWidth={0.7} />
          <path d="M387 231L386 226M391 231L393 227" stroke="#5A2424" strokeWidth={1.4} strokeLinecap="round" />
        </Hole>
      )}
      {s >= 2 && (
        <g>
          <Flesh id="dracolich-tail-stump" c={TAIL_STUMP} rx={9} ry={13} angle={90} seed={51} />
          <circle cx={TAIL_STUMP[0] + 2} cy={TAIL_STUMP[1]} r={4.2} fill={BONE} stroke={BONE_EDGE} strokeWidth={0.8} />
          <circle cx={TAIL_STUMP[0] + 2} cy={TAIL_STUMP[1]} r={1.6} fill="#2A1A10" />
        </g>
      )}
      {s >= 3 && (
        <g>
          <Flesh id="dracolich-wing-stump" c={[396, 166]} rx={9} ry={6} angle={-60} seed={61} />
          <Ossa art={WING_STUMP} />
        </g>
      )}
      <Drips list={TORSO_DRIPS.slice(0, 7 + s)} s={s} hang={hangOf(s, late)} />
      <Bleeding list={TORSO_BLOOD} s={s} hang={hangOf(s, late)} />
      {extra && <Bleeding list={GUT_BLOOD} s={s} hang={hangOf(s, late)} />}
    </g>
  )
}

// Coxa e ombro (nas coordenadas do osso de cima, que segue o passo): carne à mostra desde o começo e, a partir de 75%
// (coxa) ou 50% (ombro), um rasgo até o fêmur ou o úmero.
const LIMB_ROT = {
  hind: { flesh: [500, 214] as Pt, r: [16, 12], angle: 115, hole: [484, 228] as Pt, bone: long(HIND_LIMB.rest[0], HIND_LIMB.rest[1], 12), from: 1, drips: [[490, 240], [506, 226]] as Pt[] },
  front: { flesh: [372, 206] as Pt, r: [10, 14], angle: 85, hole: [371, 224] as Pt, bone: long(FRONT_LIMB.rest[0], FRONT_LIMB.rest[1], 9.5), from: 2, drips: [[366, 222], [378, 228]] as Pt[] },
}

function Limb({ kind, s }: { kind: 'front' | 'hind'; s: number }) {
  const { flesh, r, angle, hole, bone, from, drips } = LIMB_ROT[kind]
  return (
    <g>
      <Flesh id={`dracolich-${kind}-flesh`} c={flesh} rx={r[0] + s * 1.5} ry={r[1] + s} angle={angle} seed={kind === 'hind' ? 151 : 163} />
      {s >= from && (
        <Hole id={`dracolich-${kind}-hole`} c={hole} rx={5 + (s - from) * 2} ry={11 + (s - from) * 2} seed={kind === 'hind' ? 171 : 181} angle={angle} rot={kind === 'hind' ? 30 : 5}>
          <Ossa art={bone} />
        </Hole>
      )}
      <Drips list={drips.map((at): [Pt, number, number] => [at, 14, 2.6])} s={s} hang={kind === 'hind' ? hangOf(s, 0) : 0} />
    </g>
  )
}

// Pescoço: as vértebras aparecem num rasgo ao longo dele, e a garganta tem carne à mostra e escorre.
const NECK_HOLE: Pt = [324, 150]
const NECK_R = [[24, 9], [27, 10], [30, 11], [33, 12], [33, 12]]
const NECK_DRIPS: [Pt, number, number][] = [[[314, 164], 16, 2.8], [[284, 160], 12, 2.4], [[340, 190], 16, 2.8], [[300, 176], 10, 2], [[326, 180], 8, 1.8]]

function Neck({ s, late }: { s: number; late: number }) {
  const hang = late === 2 ? -SLUMP_TILT : 0
  return (
    <g>
      <Flesh id="dracolich-throat" c={[288, 150]} rx={8 + s} ry={16 + s * 2} angle={55} seed={71} rot={-35} />
      <Hole id="dracolich-neck" c={NECK_HOLE} rx={NECK_R[s][0]} ry={NECK_R[s][1]} seed={27} angle={55} rot={52}>
        <Bones list={NECK_VERTEBRAE} />
      </Hole>
      <Drips list={NECK_DRIPS.slice(0, 3 + s)} s={s} hang={hang} />
      <Bleeding list={[[[326, 160], 16, 0], [[292, 166], 12, 1]]} s={s} hang={hang} />
    </g>
  )
}

// Cabeça (nas coordenadas dela, antes de encolher): a pele já caiu quase toda e mostra o crânio de dragão, de focinho
// comprido terminando num gancho, com a crista de espinhos no alto, a sobrancelha pesada sobre a órbita enorme (o olho
// aceso no fundo), o furo redondo diante dela, a narina em gota perto da ponta, o arco da bochecha e dentes grandes e
// cônicos, dois pares de chifres para trás (os de cima vêm do dragão) e dois espinhos na quina da mandíbula; o osso
// velho tem estrias na ponta do focinho, poros, costuras entre as placas e rachaduras naturais. Até 75% os músculos da
// mordida continuam presos nele. Sobram retalhos de couro podre no focinho e na nuca, encolhendo a cada faixa, tiras de
// carne decomposta penduradas, balançando (caído, com a cabeça no chão, elas somem; até 75% só no focinho, para não
// cobrir os músculos), e sangue verde escorrendo da boca; o osso racha a partir de 50%.
const SKULL = 'M145 114C139 110 136 102 139 96C141 90 147 87 155 87C162 86 166 89 172 88C186 86 196 84 206 81C215 79 222 75 232 73C246 70 262 71 274 75C284 79 290 87 290 96C290 104 287 110 282 114C250 114 200 114 164 112C158 112 153 114 149 115C147 115.5 146 115 145 114Z'
const MANDIBLE = 'M152 120C150 124 152 128 158 129C166 131 176 132 186 133C214 137 262 137 284 131C292 126 294 118 290 112C282 117 272 120 258 121C226 123 186 122 158 119C155 118.5 153 119 152 120Z'
// Aberturas do crânio, que o deixam em barras de osso: a narina, a janela pequena do focinho, a grande janela diante
// da órbita (antorbital) e uma fenda na bochecha, embaixo e à frente do chifre de baixo. Atrás da órbita o osso fica
// inteiro: é nele que nascem os chifres de cima (262–274, 80–84) e os de baixo (272–276, 98–104).
const OPENINGS = [
  'M166 94C170 89 180 87 188 89C184 93 175 96 166 94Z',
  'M184 101C186 98 192 97 196 99C194 103 188 105 184 101Z',
  'M200 97C204 90 214 87 222 89C227 91 228 97 225 102C221 107 211 108 205 105C200 103 199 100 200 97Z',
  'M256 108C259 105 265 105 268 107C266 110 260 111 256 108Z',
]
const ORBIT_PATH = 'M228 86C232 79 248 77 256 82C261 86 260 96 255 102C250 107 240 108 234 104C228 99 225 92 228 86Z'
const ORBIT: Pt = [243, 93]
const PITS: Pt[] = [[200, 104], [222, 108], [262, 92], [273, 88], [190, 99], [180, 104], [232, 110], [281, 96]]
const CRACKS = ['M214 80L210 86L213 91L209 98', 'M266 74L262 79L265 84M178 88L182 93L179 97']
// Ponta do focinho: estrias finas, como queratina gasta, e a cúpula sobre a narina.
const SNOUT_LINES = 'M141 99C146 97 152 96 159 96M140 103C146 102 152 101 159 101M142 107C147 106 152 106 157 106M147 91C151 90 156 90 161 91M144 111C147 110 150 110 153 110'
// Rachaduras naturais do osso velho (sempre), costuras em zigue-zague entre as placas e poros espalhados.
const NATURAL_CRACKS = 'M196 84L199 88L197 92L200 97M199 88L203 89M224 99L228 102L226 106M262 84L266 88L264 93L268 98M266 88L270 87M176 99L172 103L175 108M240 74L238 78L241 81M282 90L279 95L283 99M158 89L160 93M214 104L218 107L216 111'
const zigzag = (pts: Pt[]) => pts.slice(1).map((b, i) => {
  const a = pts[i]
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4))
  const [nx, ny] = [-(b[1] - a[1]) / (n * 2.4), (b[0] - a[0]) / (n * 2.4)]
  return Array.from({ length: n }, (_, k) => {
    const f = (k + 1) / n
    const w = k % 2 ? -1 : 1
    return `L${num(a[0] + (b[0] - a[0]) * f + nx * w)} ${num(a[1] + (b[1] - a[1]) * f + ny * w)}`
  }).join('')
}).join('')
const SUTURES = [[[188, 86], [190, 96], [186, 110]], [[222, 77], [224, 86], [222, 98]], [[260, 76], [262, 84]], [[256, 104], [266, 111]]].map((pts) => `M${pt(pts[0] as Pt)}${zigzag(pts as Pt[])}`).join('')
const PORES: Pt[] = Array.from({ length: 70 }, (_, i): Pt => [146 + noise(i + 600) * 140, 86 + noise(i + 700) * 25]).filter(([x, y]) => Math.hypot((x - 243) / 18, (y - 93) / 15) > 1 && Math.hypot((x - 212) / 8, (y - 95) / 8) > 1 && y < 112 - Math.max(0, 160 - x) * 0.1 && y > 92 - (x - 150) * 0.12)
// Chifres de baixo (o par que falta, saindo da bochecha para trás, como os de cima): espinha cúbica da base à ponta e
// largura na base. O de lá fica mais alto, menor e na sombra.
export const LOWER_HORNS: [Pt[], number][] = [[[[272, 98], [294, 96], [318, 99], [340, 108]], 5.5], [[[276, 104], [300, 104], [326, 110], [352, 125]], 7]]
const cubic = ([a, b, c, d]: Pt[], t: number): Pt => [0, 1].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t ** 2 * c[i] + t ** 3 * d[i]) as Pt
// Chifre afinando ao longo da espinha, com anéis de crescimento e estrias ao comprido.
const hornOf = (spine: Pt[], width: number) => {
  const side = (t: number, k: number): Pt => {
    const [p, q] = [cubic(spine, Math.max(0, t - 0.01)), cubic(spine, Math.min(1, t + 0.01))]
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    const c = cubic(spine, t)
    const h = width * (1 - t) ** 0.85 * k
    return [c[0] - ((q[1] - p[1]) / len) * h, c[1] + ((q[0] - p[0]) / len) * h]
  }
  const ts = Array.from({ length: 17 }, (_, i) => i / 16)
  const line = (k: number, to = 1) => ts.filter((t) => t <= to).map((t, i) => `${i ? 'L' : 'M'}${pt(side(t, k))}`).join('')
  return {
    outline: `${line(1)}${[...ts].reverse().map((t) => `L${pt(side(t, -1))}`).join('')}Z`,
    rings: [0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((t) => `M${pt(side(t, 1))}Q${pt(cubic(spine, t + 0.04))} ${pt(side(t, -1))}`).join(''),
    grooves: `${line(0.45, 0.85)}${line(-0.3, 0.8)}`,
  }
}
export function Horn({ spine, width, shade }: { spine: Pt[]; width: number; shade?: boolean }) {
  const { outline, rings, grooves } = hornOf(spine, width)
  return (
    <g>
      <path d={outline} fill="url(#dragon-horn)" stroke="#3A2C24" strokeWidth={0.8} />
      {shade && <path d={outline} fill="#1A0D0A" opacity={0.4} />}
      <path d={grooves} fill="none" stroke="#4E3F33" strokeWidth={0.5} opacity={0.6} />
      <path d={rings} fill="none" stroke="#4E3F33" strokeWidth={0.8} opacity={0.6} />
      <path d={rings} fill="none" stroke="#FFF3DC" strokeWidth={0.5} opacity={0.45} transform="translate(-0.8 -0.6)" />
    </g>
  )
}
// Espinhos da crista (base no alto do crânio), apontando para trás.
const CREST: Pt[] = [[238, 73], [248, 71.5], [258, 71.5], [268, 73.5], [278, 77.5], [286, 84]]
// Dentes [x, tamanho], maiores na frente; curvam um pouco para trás.
const UPPER: [number, number][] = [[150, 9], [158, 15], [167, 9], [176, 11], [186, 13], [196, 10], [206, 9], [216, 8], [226, 7], [236, 6], [246, 5], [256, 4]]
const LOWER: [number, number][] = [[157, 7], [163, 12], [172, 7], [181, 8], [191, 10], [201, 7], [211, 6], [221, 5], [231, 5], [241, 4], [251, 4]]
const tooth = (x: number, y: number, len: number, dir: number) => {
  const w = 1.2 + len * 0.18
  const tip = y + len * dir
  return `M${num(x - w)} ${num(y)}C${num(x - w * 0.6)} ${num(y + len * 0.5 * dir)} ${num(x - 0.2)} ${num(y + len * 0.9 * dir)} ${num(x + 0.6)} ${num(tip)}C${num(x + w * 0.3)} ${num(y + len * 0.6 * dir)} ${num(x + w * 0.7)} ${num(y + len * 0.3 * dir)} ${num(x + w)} ${num(y)}Z`
}
const UPPER_TEETH = UPPER.map(([x, len]) => tooth(x, 112 + (x - 150) * 0.012, len, 1)).join('')
const LOWER_TEETH = LOWER.map(([x, len]) => tooth(x, 122 + (x - 157) * 0.01, len, -1)).join('')
// Espinhos altos e finos, os do meio maiores, curvando para trás.
const CREST_SPIKES = CREST.map(([x, y], i) => {
  const h = 10 + 6 * Math.sin((Math.PI * (i + 0.5)) / CREST.length)
  return `M${x - 3} ${y + 1}Q${num(x + 0.5)} ${num(y - h * 0.5)} ${num(x + h * 0.55)} ${num(y - h)}Q${num(x + 3)} ${num(y - h * 0.35)} ${x + 3.5} ${y + 1}Z`
}).join('')
// Retalhos de couro (centro, meia largura e altura): nuca e focinho.
const HIDE: [Pt, number, number][] = [[[285, 90], 6, 8], [[162, 108], 8, 3.5]]
// Tiras de carne penduradas (ponto de cima, comprimento, meia largura) e sangue escorrendo da boca.
const HEAD_SHREDS: [Pt, number, number][] = [[[262, 79], 12, 3], [[222, 113], 22, 4], [[282, 113], 26, 5], [[164, 111], 14, 3], [[198, 113], 16, 3.5]]
const JAW_SHREDS: [Pt, number, number][] = [[[186, 132], 18, 3.5], [[232, 135], 24, 4.5], [[268, 133], 15, 3]]
const MOUTH_BLOOD: [Pt, number, number][] = [[[270, 115], 16, 0], [[208, 120], 12, 1], [[242, 119], 14, 2]]

// Tira de carne podre pendurada em at, com as fibras ao comprido e a ponta esfiapada, esverdeada, balançando.
function Shred({ at, len, w, seed, s }: { at: Pt; len: number; w: number; seed: number; s: number }) {
  const censored = useContext(Censored)
  const def = useDef()
  if (censored) return null
  const j = (k: number) => (noise(seed + k) - 0.5) * w
  const b = j(8) * 1.6
  const d = `M${num(-w)} 0C${num(-w * 0.5)} ${num(len * 0.3)} ${num(-w * 0.9 + j(1) + b * 0.5)} ${num(len * 0.6)} ${num(-w * 0.35 + b)} ${num(len)}L${num(b + j(2) * 0.3)} ${num(len * 0.8)}L${num(w * 0.3 + b)} ${num(len * 0.93)}C${num(w * 0.2 + b * 0.6)} ${num(len * 0.6)} ${num(w * 0.7 + j(3))} ${num(len * 0.35)} ${num(w)} 0Z`
  const turn = 4 + noise(seed + 4) * 4
  return (
    <g transform={`translate(${pt(at)})`}>
      <g>
        {!STILL && s < 4 && <animateTransform attributeName="transform" type="rotate" values={`${-turn};${turn};${-turn}`} dur={`${3 + noise(seed + 5) * 2}s`} repeatCount="indefinite" />}
        <path d={d} fill={def.url('dracolich-shred')} stroke="#140A06" strokeWidth={0.6} />
        <path d={`M${num(-w * 0.5)} 1Q${num(-w * 0.4 + j(6))} ${num(len * 0.5)} ${num(-w * 0.25)} ${num(len * 0.9)}M${num(w * 0.1)} 1Q${num(j(7))} ${num(len * 0.5)} ${num(w * 0.05)} ${num(len * 0.8)}M${num(w * 0.6)} 1Q${num(w * 0.5)} ${num(len * 0.4)} ${num(w * 0.3)} ${num(len * 0.85)}`} fill="none" stroke={FIBER} strokeWidth={0.5} opacity={0.85} />
        <path d={`M${num(-w * 0.2)} 1L${num(-w * 0.1)} ${num(len * 0.6)}`} stroke="#8A5A44" strokeWidth={0.5} opacity={0.5} />
        <ellipse cx={b * 0.8} cy={len * 0.85} rx={w * 0.6} ry={len * 0.14} fill={ROT} opacity={0.7} />
      </g>
    </g>
  )
}

// Abertura do osso: fundo escuro, sombra na borda de cima e brilho na de baixo, que dão a espessura.
function Opening({ d }: { d: string }) {
  return (
    <g>
      <path d={d} fill="#0D0806" stroke="#2A2218" strokeWidth={0.9} />
      <path d={d} fill="none" stroke="#F2EAD6" strokeWidth={0.6} opacity={0.4} transform="translate(0.4 0.8)" />
    </g>
  )
}

const Teeth = ({ d }: { d: string }) => <path d={d} fill={useDef().url('dracolich-tooth')} stroke={BONE_EDGE} strokeWidth={0.5} />

// Músculos da mordida, ainda presos no crânio até 75% e soltos dali em diante: o temporal, do alto do crânio atrás da
// órbita até o processo da mandíbula, e o masseter, do arco da bochecha até a quina dela. Apodrecem no lugar, com
// furos que mostram o osso e gotas de sangue verde nas bordas; a ponta presa na mandíbula acompanha a boca ao abrir.
type FanPts = { a: Pt; b: Pt; co: Pt; c: Pt; d: Pt; ci: Pt; cl: Pt; cr: Pt }
// Furo de podridão: centro, raio e quanto acompanha a mandíbula.
type RotHole = [Pt, number, number]
const TEMPORAL: FanPts = { a: [253, 79], b: [288, 86], co: [272, 73], c: [255, 109], d: [268, 112], ci: [262, 114], cl: [246, 94], cr: [293, 104] }
const MASSETER: FanPts = { a: [226, 106], b: [274, 109], co: [250, 103], c: [242, 133], d: [288, 129], ci: [266, 138], cl: [222, 123], cr: [289, 115] }
const TEMPORAL_HOLES: RotHole[][] = [[[[270, 92], 3, 0]], [[[270, 92], 4, 0], [[262, 101], 2.5, 0.2]]]
const MASSETER_HOLES: RotHole[][] = [[[[252, 118], 3, 0.5]], [[[252, 118], 4.5, 0.5], [[270, 121], 3, 0.6], [[240, 112], 2, 0.2]]]
const MUSCLE_BEADS: RotHole[][] = [[[[258, 129], 1.3, 0.9], [[283, 104], 1.3, 0.1]], [[[236, 124], 1.3, 0.6], [[258, 129], 1.3, 0.9], [[276, 126], 1.3, 0.9], [[283, 104], 1.3, 0.1]]]
const mix = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]
const bez = (p: Pt, c: Pt, q: Pt, t: number) => mix(mix(p, c, t), mix(c, q, t), t)
const oval = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 0 ${num(x + rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 0 ${num(x - rx)} ${num(y)}Z`

// Formas do músculo em leque (origem a–b, inserção c–d, lados curvos por cl e cr): contorno, fibras convergindo para a
// inserção, o tendão claro na ponta, o miolo mais claro e os furos com o osso.
function fanShapes({ a, b, co, c, d, ci, cl, cr }: FanPts, holes: [Pt, number, number?][], n = 10, tendon = 0.18) {
  const fibers = Array.from({ length: n - 1 }, (_, i) => [mix(a, b, (i + 1) / n), mix(cl, cr, (i + 1) / n), mix(c, d, (i + 1) / n)])
  const t = 1 - tendon
  const mid = mix(mix(a, b, 0.5), mix(c, d, 0.5), 0.4)
  return {
    outline: `M${pt(a)}Q${pt(cl)} ${pt(c)}Q${pt(ci)} ${pt(d)}Q${pt(cr)} ${pt(b)}Q${pt(co)} ${pt(a)}Z`,
    fiber: fibers.map(([p, m, r]) => `M${pt(p)}Q${pt(m)} ${pt(r)}`).join(''),
    band: `M${pt(bez(a, cl, c, t))}Q${pt(mix(mix(a, cl, t), mix(cl, c, t), 0.5))} ${pt(c)}Q${pt(ci)} ${pt(d)}Q${pt(mix(mix(b, cr, t), mix(cr, d, t), 0.5))} ${pt(bez(b, cr, d, t))}Z`,
    tendons: fibers.map(([p, m, r]) => `M${pt(bez(p, m, r, t))}L${pt(r)}`).join(''),
    belly: oval([mid[0] - 2, mid[1] - 2], 9, 6),
    ring: holes.map(([h, r]) => oval(h, r + 1, r * 0.8 + 1)).join(''),
    bone: holes.map(([h, r]) => oval(h, r, r * 0.8)).join(''),
  }
}

/** Músculo podre preso no osso; com a boca aberta, a inserção vai com a mandíbula e o resto estica atrás dela. */
function Muscle({ id, pts, holes, n, jaw }: { id: string; pts: FanPts; holes: RotHole[]; n: number; jaw: JawMotion }) {
  const def = useDef()
  const open = { ...pts, c: jaw.open(pts.c), d: jaw.open(pts.d), ci: jaw.open(pts.ci), cl: jaw.open(pts.cl, 0.5), cr: jaw.open(pts.cr, 0.5) }
  const [shut, wide] = [fanShapes(pts, holes, n), fanShapes(open, holes.map(([h, r, f]): [Pt, number] => [jaw.open(h, f), r]), n)]
  const path = (key: keyof typeof shut, props: SVGProps<SVGPathElement> = {}) => <path d={shut[key]} {...props}>{jaw.sync('d', shut[key], wide[key])}</path>
  return (
    <g>
      <clipPath id={def.id(`dracolich-${id}`)}>{path('outline')}</clipPath>
      {path('outline', { fill: '#4E2A1E', stroke: '#1A0D08', strokeWidth: 0.8 })}
      <g clipPath={def.url(`dracolich-${id}`)} fill="none">
        {path('fiber', { stroke: '#3A1712', strokeWidth: 0.8, opacity: 0.85 })}
        {path('fiber', { stroke: '#A8584A', strokeWidth: 0.45, opacity: 0.6, transform: 'translate(-0.7 -0.5)' })}
        {path('belly', { fill: '#C9806A', opacity: 0.22 })}
        {path('band', { fill: '#D9C6AA', opacity: 0.9 })}
        {path('tendons', { stroke: '#A99778', strokeWidth: 0.4 })}
        {path('ring', { fill: ROT, opacity: 0.8 })}
        {path('bone', { fill: def.url('dracolich-bone'), stroke: '#1A0D08', strokeWidth: 0.5 })}
        {path('outline', { stroke: '#000', strokeWidth: 4, opacity: 0.3, transform: 'translate(0 1.4)' })}
      </g>
    </g>
  )
}

function Chewing({ s, jaw }: { s: number; jaw: JawMotion }) {
  const beads = (move: boolean) => MUSCLE_BEADS[s].map(([p, r, f]) => oval(move ? jaw.open(p, f) : p, r)).join('')
  return (
    <g>
      <Muscle id="temporal" pts={TEMPORAL} holes={TEMPORAL_HOLES[s]} n={10} jaw={jaw} />
      <Muscle id="masseter" pts={MASSETER} holes={MASSETER_HOLES[s]} n={11} jaw={jaw} />
      <path d={beads(false)} fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.4}>{jaw.sync('d', beads(false), beads(true))}</path>
    </g>
  )
}

/**
 * Degradês do crânio, da mandíbula e dos farrapos, uma vez só no começo das defs (DragonLook.defs e a toca do dragão de
 * ossos), e não no Skull: ele é copiado quando os ossos caem ou sobem, e o WebKit prende a mandíbula, que vem antes dele
 * no desenho, à cópia que sai, deixando-a sem tinta.
 */
export function SkullGradients() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('dracolich-bone')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#DDD3B3" />
        <stop offset=".45" stopColor="#C4B994" />
        <stop offset="1" stopColor={BONE_SHADE} />
      </linearGradient>
      <linearGradient id={def.id('dracolich-tooth')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C9BC96" />
        <stop offset=".5" stopColor="#ECE4CC" />
        <stop offset="1" stopColor="#B2A47E" />
      </linearGradient>
      <linearGradient id={def.id('dracolich-shred')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4E2A1E" />
        <stop offset=".55" stopColor="#3A2418" />
        <stop offset="1" stopColor="#2C2A18" />
      </linearGradient>
      <radialGradient id={def.id('dracolich-glow')}>
        <stop offset="0" stopColor="#B8FF9E" stopOpacity={0.95} />
        <stop offset=".4" stopColor="#4FD86A" stopOpacity={0.55} />
        <stop offset="1" stopColor="#1B5E27" stopOpacity={0} />
      </radialGradient>
    </>
  )
}

/**
 * Crânio à mostra (também o do dragão de ossos): o osso com as aberturas, os poros, as costuras e as rachaduras, os
 * dentes de cima, a crista, o chifre de baixo do lado de lá e o olho aceso no fundo da órbita até a derrota.
 */
export function Skull({ s }: { s: number }) {
  const lit = s < 4
  const def = useDef()
  return (
    <g>
      <Horn spine={LOWER_HORNS[0][0]} width={LOWER_HORNS[0][1]} shade />
      <path d={CREST_SPIKES} fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={0.7} />
      <Teeth d={UPPER_TEETH} />
      <path d={SKULL} fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={0.9} />
      {[[196, 86, 9, 3], [270, 90, 7, 5], [168, 104, 8, 3], [250, 76, 8, 3], [214, 108, 10, 2.5], [278, 104, 5, 4]].map(([x, y, rx, ry], k) => <path key={k} d={blob([x, y], rx, ry, 300 + k * 7, 0.5)} fill={k % 2 ? '#5A6A3A' : '#6B5A40'} opacity={0.4} />)}
      <g fill="none" strokeLinecap="round">
        {/* Brilho no alto do focinho, linhas do gancho da ponta, sobrancelha pesada e arco da bochecha. */}
        <path d="M150 92C172 88 196 85 214 82" stroke="#F2EAD6" strokeWidth={1} opacity={0.5} />
        <path d={SNOUT_LINES} stroke={BONE_EDGE} strokeWidth={0.5} opacity={0.6} />
        <path d="M150 88C156 86 163 87 168 90" stroke="#F2EAD6" strokeWidth={1.2} opacity={0.6} />
        <path d="M146 112C142 108 140 102 142 97" stroke="#2A2218" strokeWidth={1.2} opacity={0.35} />
        <path d={NATURAL_CRACKS} stroke="#2A2218" strokeWidth={0.55} opacity={0.65} strokeLinejoin="round" />
        <path d={SUTURES} stroke={BONE_EDGE} strokeWidth={0.5} opacity={0.55} strokeLinejoin="round" />
        <path d="M190 90C200 92 212 90 226 88M218 101C222 96 226 92 228 90" stroke="#F2EAD6" strokeWidth={0.8} opacity={0.4} />
        <path d="M227 84C236 78 250 77 258 81" stroke="#2A2218" strokeWidth={2.4} opacity={0.45} />
        <path d="M223 81C233 73 252 72 263 77" stroke="#F2EAD6" strokeWidth={2} opacity={0.6} />
        <path d="M220 109C236 112 254 110 271 111" stroke="#2A2218" strokeWidth={1.6} opacity={0.4} />
        <path d="M220 107C236 110 254 108 270 109" stroke="#F2EAD6" strokeWidth={1} opacity={0.5} />
      </g>
      {PITS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.9} fill="#2A2218" opacity={0.7} />)}
      {PORES.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={0.35 + noise(k + 800) * 0.35} fill="#3A3022" opacity={0.5} />)}
      {OPENINGS.map((d, k) => <Opening key={k} d={d} />)}
      <Opening d={ORBIT_PATH} />
      {lit && <circle cx={ORBIT[0]} cy={ORBIT[1] + 1} r={s === 3 ? 8 : 12} fill={def.url('dracolich-glow')} />}
      {lit && <ellipse cx={ORBIT[0]} cy={ORBIT[1] + 1} rx={2.8} ry={2.2} fill="#EAFFD8" />}
      {CRACKS.slice(0, Math.max(0, s - 1)).map((d, k) => <path key={k} d={d} fill="none" stroke="#1E170F" strokeWidth={0.9} strokeLinejoin="round" />)}
    </g>
  )
}

function Head({ s, jaw }: { s: number; jaw: JawMotion }) {
  const censored = useContext(Censored)
  return (
    <g>
      <Skull s={s} />
      {s <= 1 && !censored && <Chewing s={s} jaw={jaw} />}
      <Horn spine={LOWER_HORNS[1][0]} width={LOWER_HORNS[1][1]} />
      {HIDE.map(([c, rx, ry], k) => (
        <g key={k}>
          <Flesh id={`dracolich-hide-${k}`} c={c} rx={(rx + 3) * (1 - s * 0.12)} ry={(ry + 2.5) * (1 - s * 0.12)} angle={80} seed={310 + k * 11} />
          <path d={blob(c, rx * (1 - s * 0.15), ry * (1 - s * 0.15), 330 + k * 11, 0.8)} fill="#3E4234" stroke="#1A1C14" strokeWidth={0.7} />
        </g>
      ))}
      {s < 4 && HEAD_SHREDS.filter(([at]) => s > 1 || at[0] < 220).map(([at, len, w], k) => <Shred key={k} at={at} len={len * (1 + 0.15 * Math.min(s, 3))} w={w} seed={350 + k * 9} s={s} />)}
      <Bleeding list={MOUTH_BLOOD.filter(([at]) => s > 1 || at[0] < 220)} s={s} />
    </g>
  )
}

// Mandíbula (gira junto ao abrir a boca): o osso grosso à mostra, com o sulco, a abertura de trás e os dentes de
// baixo (os degradês vêm com o Skull), e tiras de carne penduradas.
export function Mandible() {
  const def = useDef()
  return (
    <g>
      <Teeth d={LOWER_TEETH} />
      <path d="M280 123C290 123 299 126 310 133C299 133 290 132 282 130ZM274 130C283 132 291 136 300 144C289 142 282 138 275 136Z" fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={0.8} />
      <path d={MANDIBLE} fill={def.url('dracolich-bone')} stroke={BONE_EDGE} strokeWidth={0.9} />
      <path d="M168 128C200 131 240 131 270 127" fill="none" stroke="#2A2218" strokeWidth={0.9} opacity={0.6} />
      <path d="M156 122C153 124 154 127 158 128M196 127L199 131L197 134M236 126L239 130M262 128L259 132L262 134" fill="none" stroke="#2A2218" strokeWidth={0.55} opacity={0.6} />
      <path d="M160 122C196 125 236 125 270 122" fill="none" stroke="#F2EAD6" strokeWidth={0.8} opacity={0.45} />
      {/* Janela grande da mandíbula, atrás, e a pequena diante dela. */}
      <Opening d="M246 125C252 121 270 120 280 122C279 127 268 131 256 130C250 129 246 128 246 125Z" />
      <Opening d="M226 127C229 125 235 125 238 126C236 129 230 130 226 127Z" />
    </g>
  )
}

function Jaw({ s }: { s: number }) {
  return (
    <g>
      <Mandible />
      {s < 4 && JAW_SHREDS.filter(([at]) => s > 1 || at[0] < 220).map(([at, len, w], k) => <Shred key={k} at={at} len={len * (1 + 0.15 * Math.min(s, 3))} w={w} seed={400 + k * 9} s={s} />)}
    </g>
  )
}

// Sangue verde do morto-vivo: escuro na borda, claro no brilho que corre pelo fio.
const BLOOD = '#3E9F33'
const BLOOD_DARK = '#17491A'
const BLOOD_LIGHT = '#A6F27E'

/**
 * Fio de sangue verde que escorre de from por len, com o brilho correndo para baixo e uma gota na ponta; hang gira em
 * volta de from para ele pender na vertical no corpo inclinado.
 */
function Blood({ from, len, w = 2.6, seed, s, hang = 0 }: { from: Pt; len: number; w?: number; seed: number; s: number; hang?: number }) {
  const [x, y] = from
  const b = (noise(seed) - 0.5) * 5
  const d = `M${num(x)} ${num(y)}Q${num(x + b)} ${num(y + len * 0.5)} ${num(x + b * 0.4)} ${num(y + len)}`
  return (
    <g fill="none" strokeLinecap="round" transform={hang ? `rotate(${hang} ${pt(from)})` : undefined}>
      <path d={d} stroke={BLOOD_DARK} strokeWidth={w + 1} />
      <path d={d} stroke={BLOOD} strokeWidth={w} />
      <path d={d} stroke={BLOOD_LIGHT} strokeWidth={w * 0.4} strokeDasharray="2 6" opacity={0.8}>
        {!STILL && s < 4 && <animate attributeName="stroke-dashoffset" from="8" to="0" dur={`${num(0.8 + noise(seed + 1) * 0.6)}s`} repeatCount="indefinite" />}
      </path>
      <circle cx={x + b * 0.4} cy={y + len + w * 0.4} r={w * 0.95} fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.5} />
    </g>
  )
}

// Fios de sangue (ponto de onde sai, comprimento, faixa em que aparece); caído, o corpo está no chão e eles o
// atravessariam. hang: ver Drip.
function Bleeding({ list, s, hang = 0 }: { list: [Pt, number, number][]; s: number; hang?: number }) {
  const censored = useContext(Censored)
  if (censored || s === 4) return null
  return <g>{list.filter(([, , from]) => from <= s).map(([at, len], k) => <Blood key={k} from={at} len={len * (1 + 0.15 * s)} seed={at[0] + k * 5} s={s} hang={hang} />)}</g>
}

// Pedaços que caem: carne podre, gota de sangue e retalho de couro com a carne por baixo.
const PIECES = [
  <g key="meat">
    <path d={blob([0, 0], 6, 4.4, 70, 0.5)} fill={MEAT} stroke="#1E120B" strokeWidth={0.7} />
    <path d={fibers([0, 0], 5, 20, 72)} fill="none" stroke={FIBER} strokeWidth={0.5} opacity={0.8} />
    <path d={blob([1.5, 1], 3, 2, 74, 0.5)} fill={ROT} opacity={0.7} />
  </g>,
  <g key="drop">
    <path d="M0 -3.4C1.6 -1.2 2.3 0.3 2.3 1.2A2.3 2.3 0 0 1 -2.3 1.2C-2.3 0.3 -1.6 -1.2 0 -3.4Z" fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.5} />
    <circle cx={-0.7} cy={0.6} r={0.6} fill={BLOOD_LIGHT} />
  </g>,
  <g key="flap">
    <path d={blob([0, 0.6], 7, 3.4, 80, 0.6)} fill={MEAT} />
    <path d={blob([0, -0.4], 7, 3, 82, 0.6)} fill="#3E4234" stroke="#1A1C14" strokeWidth={0.6} />
  </g>,
]
// Quanto cada pedaço gira na queda (a gota cai reta) e quanto tempo, no máximo, corre com o chão antes de sumir (a gota
// vira poça logo).
const TURN = [200, 0, 160]
const SLIDE = [6, 0.8, 6]
const GROUND = 305
const FALL = 0.6

/**
 * Pedaço que se solta de from, cai girando até o chão e corre para trás com ele (speed, px/s) até sumir; com every,
 * solta um a cada every segundos a partir de begin (várias cópias defasadas, para um não esperar o outro sumir).
 */
function Falling({ from, piece, speed, begin = 0, every }: { from: Pt; piece: number; speed: number; begin?: number; every?: number }) {
  const slide = Math.min(SLIDE[piece], (700 - from[0]) / Math.max(speed, 1))
  const life = FALL + slide + 0.4
  const copies = every ? Math.ceil(life / every) : 1
  const dur = every ? copies * every : life
  const k = (t: number) => (t / dur).toFixed(3)
  const [dx, dy] = [speed * slide, GROUND - from[1]]
  const repeat = every ? { repeatCount: 'indefinite' } : { fill: 'freeze' as const }
  return (
    <g transform={`translate(${pt(from)})`}>
      {Array.from({ length: copies }, (_, i) => {
        const timing = { dur: `${dur}s`, begin: `${num(begin + i * (every ?? 0))}s`, ...repeat }
        return (
          <g key={i} opacity={0}>
            <animate attributeName="opacity" values="1;1;0;0" keyTimes={`0;${k(FALL + slide)};${k(life)};1`} {...timing} />
            <animateTransform attributeName="transform" type="translate" values={`0 0;0 ${num(dy)};${num(dx)} ${num(dy)};${num(dx)} ${num(dy)}`} keyTimes={`0;${k(FALL)};${k(FALL + slide)};1`} calcMode="spline" keySplines="0.5 0 1 1;0 0 1 1;0 0 1 1" {...timing} />
            <g>
              <animateTransform attributeName="transform" type="rotate" values={`0;${TURN[piece]};${TURN[piece]}`} keyTimes={`0;${k(FALL)};1`} {...timing} />
              {PIECES[piece]}
            </g>
          </g>
        )
      })}
    </g>
  )
}

// Desde o começo o sangue pinga das pontas dos fios e, de tempos em tempos, cai um pedaço de carne podre ou de couro,
// cada vez mais seguido; cada golpe do aluno espirra sangue e arranca um pedaço.
const BLEED_EVERY = [2.6, 2.2, 1.8, 1.4, 0]
const DRIP_EVERY = [7, 5.5, 4.5, 3.5, 0]

function Over({ s, event, speed, extra, late }: { s: number; event: DragonEvent | null; speed: number; extra: boolean; late: number }) {
  const censored = useContext(Censored)
  if (censored || STILL || s === 4) return null
  const ends = [...TORSO_BLOOD, ...(extra ? GUT_BLOOD : [])].filter(([, , from]) => from <= s).map(([at, len]): Pt => add(lean(at, s, late), [0, len * (1 + 0.15 * s) + 2]))
  const holes = [[FLANK, FLANK_R[s]], [HIP, HIP_R[s]], extra ? [GUT, GUT_R] : [BELLY, BELLY_R[s]]].filter(([, r]) => r[0] > 0).map(([c, r]): Pt => lean([c[0], c[1] + r[1]], s, late))
  const hit = event?.kind === 'hit' ? event.id : 0
  // Caído sobre os braços, o grupo do corpo está girado: desfeito aqui, o que cai segue reto até o chão.
  return (
    <g className="dragon-glide" style={{ rotate: `${late === 2 ? -SLUMP_TILT : 0}deg`, transformOrigin: `${SLUMP_PIVOT[0]}px ${SLUMP_PIVOT[1]}px` }}>
      {ends.map((from, k) => <Falling key={`b${k}`} from={from} piece={1} speed={speed} every={BLEED_EVERY[s] * (1 + noise(k) * 0.6)} begin={noise(k + 9) * 2} />)}
      {holes.map((from, k) => <Falling key={`m${k}`} from={from} piece={k % 2 ? 2 : 0} speed={speed} every={DRIP_EVERY[s] * holes.length} begin={2 + k * DRIP_EVERY[s]} />)}
      {hit > 0 && [0, 1, 2].map((k) => <Falling key={`h${hit}-${k}`} from={ends[(hit + k) % ends.length]} piece={1} speed={speed} begin={k * 0.08} />)}
      {hit > 0 && <Falling key={`h${hit}`} from={holes[hit % holes.length]} piece={hit % 2 ? 2 : 0} speed={speed} begin={0.1} />}
    </g>
  )
}

// Derrotado, ficam no chão, diante dele, poças de sangue verde e pedaços de carne e de couro.
const PUDDLES: [Pt, number][] = [[[170, 309], 16], [[300, 310], 10], [[430, 310], 22], [[560, 309], 14], [[630, 310], 9]]
const REMAINS: [Pt, number, number][] = [[[150, 305], 0, 20], [[205, 306], 2, -10], [[338, 306], 0, 15], [[392, 306], 2, 60], [[455, 305], 0, -30], [[600, 306], 2, -5], [[648, 306], 0, 40]]

function Remains({ s, extra }: { s: number; extra: boolean }) {
  const censored = useContext(Censored)
  if (censored || (s < 4 && !extra)) return null
  // Num svg interno, não num g: o CSS da derrota desce todo g filho direto do desenho junto com o corpo.
  return (
    <svg overflow="visible">
      {extra && <Organs />}
      {s === 4 && (
        <g>
      {PUDDLES.map(([[x, y], r], k) => (
        <g key={k}>
          <path d={blob([x, y], r, r * 0.18, 500 + k * 7, 0.4)} fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.6} />
          <ellipse cx={x - r * 0.3} cy={y - r * 0.05} rx={r * 0.3} ry={r * 0.05} fill={BLOOD_LIGHT} opacity={0.6} />
        </g>
      ))}
      {REMAINS.map(([c, piece, turn], k) => <g key={k} transform={`translate(${pt(c)}) rotate(${turn}) scale(1.3)`}>{PIECES[piece]}</g>)}
        </g>
      )}
    </svg>
  )
}

/**
 * Dracolich: o dragão morto-vivo, nos mesmos movimentos do dragão (Dragon com outra aparência). Desde o começo é um
 * morto há muito tempo: pele cinza-esverdeada, manchada e escorrendo em fios de gosma, carne com as fibras à mostra,
 * buracos com os ossos (costelas, bacia, fêmur, úmero, vértebras do dorso e do pescoço), o crânio e a mandíbula à mostra, asas rasgadas,
 * olho fundo e fogo verdes. A cada faixa os buracos crescem e abrem outros (a barriga, com as tripas), e partes
 * inteiras se soltam e ficam caídas no chão: a asa de lá a 75%, a cauda a 50% (fica o toco), a asa de cá e a pata de trás de lá a
 * 25%, quando passa a se arrastar nas patas da frente; a 12,5% ele para, a cabeça cai e o peito deita sobre os braços. No estágio extra, a 62,5%, a barriga se rasga e os órgãos caem e ficam no chão até o fim. Sangue verde escorre dos buracos, dos tocos e da boca e pinga no chão, cada vez mais seguido, e de tempos em
 * tempos cai um pedaço de carne podre ou de couro; cada golpe do aluno espirra sangue e arranca um pedaço, que correm
 * para trás com o chão. Derrotado, ficam em volta dele poças verdes e pedaços de carne, e os corvos descem sobre a carcaça. Vadeia o rio de veneno de Náströnd (Nastrond), como Níðhöggr, o dragão que suga os mortos na Völuspá.
 * Censurado (contexto Censored), sobra o dragão de pele podre com os ossos nos buracos: sem carne viva, gosma, sangue,
 * músculos, tripas e órgãos, nada cai dele, não ficam restos no chão e as moscas não rondam o morto da isca.
 */
// Corte na raiz da pata de trás caída: carne com as fibras, o fêmur partido no meio e a gosma escorrendo.
const STUMP = (
  <g>
    <Flesh id="dracolich-stump" c={[528, 180]} rx={30} ry={13} angle={0} seed={910} />
    <ellipse cx={531} cy={180} rx={8.5} ry={4.8} fill={BONE} stroke={BONE_EDGE} strokeWidth={0.8} />
    <ellipse cx={531} cy={180} rx={4} ry={2.2} fill="#5A2A1C" />
    <path d="M500 176q-5 0 -10 2M501 185q-4 1 -7 0" stroke={SLIME} strokeWidth={2} strokeLinecap="round" fill="none" />
  </g>
)

const LOOK: DragonLook = {
  name: 'Dracolich',
  // Carne podre e tendões frouxos: passos curtos e rasteiros, os dedos pendem mais e caem no chão quase sem freio.
  step: { lift: 8, push: 0.2, reach: 1.2, toe: { flex: 1.5, settle: 0.4 } },
  skin: ['#565C48', '#525744', '#4D5042', '#46473E', '#3C3C37'],
  far: ['#2C3027', '#2A2D26', '#282A24', '#242522', '#20201E'],
  belly: ['#7E7862', '#7A745F', '#736E5D', '#6A6659', '#5F5C54'],
  membrane: ['#3A392E', '#37362D', '#34332B', '#302F2A', '#2A2926'],
  farMembrane: ['#22221B', '#20201A', '#1E1E19', '#1C1C18', '#181816'],
  eye: ['#EAFFD8', '#74E86A', '#1B5E27'],
  fire: [['#9CF78A', '#35C25E', '#0B4F2A'], ['#DDFFD0', '#72E46C', '#35C25E'], ['#FFFFFF', '#E0FFD2', '#9CF78A']],
  ember: ['#D8FFC2', '#5EDC6A', '#1E8A3A'],
  tornFrom: 0,
  rotWings: true,
  detach: { farWing: 1, tail: 2, wing: 3, farHind: 3 },
  crawl: CRAWL,
  slump: 0.125,
  extraStage: 0.625,
  defs: <SkullGradients />,
  scene: (s, speed) => <Nastrond s={s} speed={speed} />,
  stump: STUMP,
  torso: (s, extra, late) => <Torso s={s} extra={extra} late={late} />,
  neck: (s, late) => <Neck s={s} late={late} />,
  limb: (kind, s) => <Limb kind={kind} s={s} />,
  head: (s, jaw) => <Head s={s} jaw={jaw} />,
  jaw: (s) => <Jaw s={s} />,
  over: (s, event, speed, extra, late) => <Over s={s} event={event} speed={speed} extra={extra} late={late} />,
  // O que cai boia por cima do veneno.
  ground: (s, extra) => <><Surface /><Remains s={s} extra={extra} />{s === 4 && <Carrion />}</>,
}

/**
 * Isca: com a vida quase cheia (acima de 87,5%, como a dos outros) Níðhöggr espreita submerso no rio de Náströnd, só
 * com a cabeça fora do veneno, e um morto amortalhado boia diante do focinho com os corvos pousados nele e na cabeça,
 * achando que é carniça. É o próprio Dragon, parado no primeiro quadro, descido sob a linha d'água (nastrond-sunk no
 * index.css). Ao sair dela (rise) os corvos levantam voo, o morto afunda puxado por ele, o veneno espirra e o corpo
 * sobe do rio em RISE_MS; só então ele anda, montado de novo já com o cenário, do mesmo quadro em que parou. Curado de
 * volta à isca (sink), afunda de novo com o rio se fechando sobre ele (Surge), e a isca volta: o morto boiando e os
 * corvos pousando.
 */
const LURE = 0.875
const RISE_MS = 2400
type Entry = 'still' | 'rise' | 'sink'
const SUNK_LOOK: DragonLook = { ...LOOK, scene: undefined, ground: undefined }

// Diante do focinho: o morto boiando, com as moscas, e os corvos nele e no alto do crânio.
const CORPSE: Pt = [104, 302]
const LURE_CROWS: [Pt, boolean][] = [[[96, 295], false], [[116, 296], true], [[232, 251], false]]
const BUBBLES = [[150, 0], [138, 1.3], [160, 2.4], [146, 3.1]]
// Saída do colosso (rise) e volta ao fundo (sink), as mesmas peças em tempos diferentes (index.css): o veneno incha num
// morro sobre o corpo, com espuma na crista, brilhos e lençóis escorrendo pelos lados, e desaba; colunas de água
// estouram ao longo do dorso dentro de uma névoa; borrifos voam em arco (cada gota: x, para onde vai, altura, raio,
// sorteio do atraso); duas ondas quebram, cada uma com outra menor atrás (para fora ao subir, fechando sobre ele ao
// afundar); anéis e espuma se abrem na superfície; ao subir a água escorre das costas, ao afundar sobem bolhas.
const SWELL_TOP = `M120 ${WATERLINE}C250 ${WATERLINE} 300 214 420 214C540 214 590 ${WATERLINE} 690 ${WATERLINE}`
const SWELL_SHINE = 'M318 250Q366 226 420 222M344 266Q392 246 446 242M470 224Q520 228 560 254M300 280Q330 266 352 264'
const SWELL_SHEETS = [[262, 284, -6], [292, 262, -8], [326, 244, -4], [514, 240, 4], [552, 260, 8], [584, 282, 6]]
const SPRAY = Array.from({ length: 40 }, (_, k) => {
  const x = 250 + noise(k + 5700) * 340
  return [x, (x - 420) * (0.5 + noise(k + 5720) * 0.6), 70 + noise(k + 5740) * 130, 1.6 + noise(k + 5760) * 3.6, noise(k + 5780)]
})
const JETS = Array.from({ length: 7 }, (_, k) => [318 + k * 34 + noise(k + 5800) * 10, 60 + noise(k + 5810) * 70, 5 + noise(k + 5820) * 4])
const POURS = [318, 360, 404, 452, 500, 540]
const BURSTS = Array.from({ length: 12 }, (_, k) => [290 + noise(k + 5830) * 260, 2 + noise(k + 5840) * 3.5, noise(k + 5850)])
const CURL = 'M0 0C4 -22 26 -40 50 -30C60 -26 62 -14 54 -10C50 -20 40 -22 34 -14C30 -8 30 0 34 6Z'
const CURL_FOAM = 'M8 -12C14 -28 32 -36 48 -29M40 -18Q44 -22 50 -19'
const jet = ([x, h, w]: number[]) => `M${num(x - w)} ${WATERLINE}C${num(x - w * 0.6)} ${num(WATERLINE - h * 0.5)} ${num(x - w * 0.5)} ${num(WATERLINE - h * 0.9)} ${num(x)} ${num(WATERLINE - h)}C${num(x + w * 0.5)} ${num(WATERLINE - h * 0.9)} ${num(x + w * 0.6)} ${num(WATERLINE - h * 0.5)} ${num(x + w)} ${WATERLINE}Z`
const vars = (v: Record<string, string | number>) => v as CSSProperties

function Surge() {
  return (
    <g className="nastrond-surge">
      <defs>
        <linearGradient id="nastrond-swell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B8F0B0" stopOpacity={0.75} />
          <stop offset=".25" stopColor="#4FA85A" stopOpacity={0.55} />
          <stop offset="1" stopColor="#0E2216" stopOpacity={0.9} />
        </linearGradient>
        <linearGradient id="nastrond-jet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E8FFE0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#4FA85A" stopOpacity={0.4} />
        </linearGradient>
        <filter id="nastrond-mist-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
      </defs>
      <ellipse className="nastrond-mist" cx={420} cy={262} rx={230} ry={48} fill="#B8F0B0" filter="url(#nastrond-mist-blur)" />
      {POURS.map((x, k) => <path key={k} className="nastrond-pour" d={`M${x} 160Q${x + 4} 230 ${x + 2} ${WATERLINE}`} fill="none" stroke="#9AE0A0" strokeWidth={2.4 - (k % 3) * 0.5} strokeLinecap="round" style={vars({ '--d': noise(k + 5860) })} />)}
      <g className="nastrond-swell">
        <path d={`${SWELL_TOP}Z`} fill="url(#nastrond-swell)" />
        {SWELL_SHEETS.map(([x, y, lean], k) => <path key={k} d={`M${x} ${y}Q${x + lean} ${(y + WATERLINE) / 2} ${x + lean * 1.6} ${WATERLINE}`} fill="none" stroke="#B8F0B0" strokeWidth={1.2} opacity={0.35} />)}
        <path d={SWELL_SHINE} fill="none" stroke="#E8FFE0" strokeWidth={1.4} strokeLinecap="round" opacity={0.45} />
        <path d={SWELL_TOP} fill="none" stroke="#E8FFE0" strokeWidth={2.4} strokeDasharray="10 4 3 6" strokeLinecap="round" opacity={0.8} />
      </g>
      {JETS.map((j, k) => (
        <g key={k} className="nastrond-jet" style={vars({ '--i': k, '--d': noise(k + 5870) })}>
          <path d={jet(j)} fill="url(#nastrond-jet)" stroke="#E8FFE0" strokeWidth={0.6} strokeOpacity={0.7} />
          {[-1, 0, 1].map((o) => <circle key={o} cx={num(j[0] + o * j[2] * 0.8)} cy={num(WATERLINE - j[1] - 5 + Math.abs(o) * 6)} r={num(j[2] * 0.4)} fill="url(#nastrond-bubble)" />)}
        </g>
      ))}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side < 0 ? 250 : 590} ${WATERLINE}) scale(${side * 1.6} 1.6)`}>
          <g className="nastrond-turn">
            {[[-26, 0.6], [0, 1]].map(([x, k]) => (
              <g key={x} transform={`translate(${x} 0) scale(${k})`}>
                <g className="nastrond-roll">
                  <path d={CURL} fill="url(#nastrond-swell)" stroke="#D8FFC8" strokeWidth={0.8} />
                  <path d={CURL_FOAM} fill="none" stroke="#E8FFE0" strokeWidth={1.2} strokeDasharray="5 2 2 3" strokeLinecap="round" />
                </g>
              </g>
            ))}
          </g>
        </g>
      ))}
      <ellipse className="nastrond-splash" cx={420} cy={WATERLINE} rx={260} ry={12} fill="url(#nastrond-bubble)" />
      {[0, 1, 2].map((k) => <ellipse key={k} className="nastrond-ring" cx={420} cy={WATERLINE + 1} rx={150} ry={5} fill="none" stroke="#B8F0B0" strokeWidth={1.2} style={vars({ '--i': k })} />)}
      {BURSTS.map(([x, r, d], k) => <circle key={k} className="nastrond-burst" cx={num(x)} cy={WATERLINE - r} r={num(r)} fill="url(#nastrond-bubble)" stroke="#D8FFC8" strokeWidth={0.5} style={vars({ '--d': d })} />)}
      {SPRAY.map(([x, dx, dy, r, d], k) => (
        <circle key={k} className="nastrond-drop" cx={num(x)} cy={WATERLINE - 4} r={num(r)} fill="url(#nastrond-bubble)" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(-dy)}px`, '--d': d })} />
      ))}
    </g>
  )
}

function Lure({ hp, max }: { hp: number; max: number }) {
  const censored = useContext(Censored)
  return (
    <svg className="dragon nastrond-lure" viewBox="0 0 680 330" role="img" aria-label={`Dracolich espreitando submerso no rio de veneno, com ${hp} de ${max} pontos de vida`}>
      <Surface />
      <g className="nastrond-bait">
      {/* Ondas em volta do pescoço, que entra na água. */}
      {[0, 1.6].map((delay, k) => (
        <ellipse key={k} className="nastrond-ripple" cx={236} cy={WATERLINE + 1} rx={30} ry={3} fill="none" stroke="#9AE0A0" strokeWidth={0.8} opacity={STILL ? 0.4 : 0}>
          {!STILL && <animate attributeName="rx" values="26;60" dur="3.2s" begin={`${delay}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="opacity" values="0.6;0" dur="3.2s" begin={`${delay}s`} repeatCount="indefinite" />}
        </ellipse>
      ))}
      {!STILL && BUBBLES.map(([x, delay], k) => (
        <circle key={k} cx={x} cy={WATERLINE} r={1.6} fill="url(#nastrond-bubble)" opacity={0}>
          <animate attributeName="cy" values={`${WATERLINE + 4};${WATERLINE - 3}`} dur="4s" begin={`${delay}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.85;1" dur="4s" begin={`${delay}s`} repeatCount="indefinite" />
        </circle>
      ))}
      </g>
      <g className="nastrond-corpse">
        <g>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;3 1.2;0 0" dur="5s" repeatCount="indefinite" />}
          <Shroud at={CORPSE} turn={-3} k={1.05} />
          {!STILL && !censored && [0, 1, 2, 3, 4].map((k) => (
            <circle key={k} r={0.7} fill="#0A0A0A">
              <animateMotion path={`M${CORPSE[0] - 6 + k * 3} ${CORPSE[1] - 14}a${6 + k} ${3 + k * 0.6} 0 1 ${k % 2} 0.1 0`} dur={`${num(1.2 + noise(k + 5300) * 1.4)}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </g>
      </g>
      <g className="nastrond-perched">
        {LURE_CROWS.map(([at, flip], k) => <Crow key={k} at={at} flip={flip} k={0.95} seed={k * 11 + 5400} />)}
      </g>
      {/* Os mesmos corvos em voo, escondidos até a saída da isca. */}
      <g className="nastrond-flock">
        {LURE_CROWS.map(([at], k) => (
          <g key={k} transform={`translate(${at[0]} ${at[1] - 8})`}>
            <g className="nastrond-flight" style={vars({ '--dx': `${-80 - k * 40}px`, '--dy': `${-150 + k * 20}px`, '--i': k })}>
              <Flying k={1.1} seed={k * 5 + 5500} />
            </g>
          </g>
        ))}
      </g>
      {!STILL && <Surge />}
    </svg>
  )
}

export function Dracolich({ censored = false, ...props }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const lure = props.max > 0 && props.hp / props.max > LURE
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<Entry>('still')
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'sink' : 'rise')
  }
  const submerged = lure || entry === 'rise'
  const box = useRef<HTMLDivElement>(null)
  // Submerso, o corpo fica no primeiro quadro: ao montar de novo para andar, segue dali sem salto.
  useLayoutEffect(() => {
    if (submerged) box.current?.querySelector<SVGSVGElement>('.nastrond-sunk svg.dragon')?.pauseAnimations()
  }, [submerged])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), RISE_MS)
    return () => clearTimeout(t)
  }, [entry])
  return (
    <Censored.Provider value={censored}>
      {submerged ? (
        <div ref={box} className={`nastrond-lair ${entry}`}>
          <svg className="dragon" viewBox="0 0 680 330" aria-hidden="true"><Nastrond s={0} speed={0} /></svg>
          <div className="nastrond-sunk"><Dragon {...props} look={SUNK_LOOK} /></div>
          <Lure hp={props.hp} max={props.max} />
        </div>
      ) : (
        <div className="nastrond-lair"><Dragon {...props} look={LOOK} /></div>
      )}
    </Censored.Provider>
  )
}
