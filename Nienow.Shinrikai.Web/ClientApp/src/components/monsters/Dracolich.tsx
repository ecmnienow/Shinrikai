import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { add, blob, Censored, DefsScope, noise, num, pt, STILL, useScope, type Pt } from '../battle/art'
import { CRAWL_PIVOT, CRAWL_TILT, Dragon, Drift, SLUMP_PIVOT, SLUMP_TILT, stageOf, type DragonEvent, type DragonLook } from './Dragon'
import { Banquet, Eviscerated } from './dracolich/Banquet'
import { HitBurst, Pustules } from './dracolich/Bursts'
import { Carcass } from './dracolich/Carcass'
import { Clutch, Liver, Viscera } from './dracolich/Chest'
import { Reaching, Trapped } from './dracolich/Dead'
import { Bleeding, BLOOD, BLOOD_DARK, BLOOD_LIGHT, BONE, BONE_EDGE, Bones, Drips, Flap, Flesh, FleshDefs, Flies, Hole, Maggots, Rip, ROT, Runs, SLIME, Veins } from './dracolich/flesh'
import { Fallen, Scavengers } from './dracolich/Fallen'
import { Falls } from './dracolich/Falls'
import { Head, HeadGoreDefs, Jaw } from './dracolich/Head'
import { FallenHeart, HangingHeart } from './dracolich/Heart'
import { FarLeg, Limb, Shin, TailPiece, TailStump, WingStump } from './dracolich/Limbs'
import { Neck } from './dracolich/Neck'
import { Cysts, Leeches, Miasma, Pecker, SnappedRibs, SpineSores } from './dracolich/Rot'
import { SkullGradients } from './dracolich/Skull'
import { GUT, GUT_BLOOD, GUT_R, Gutted, Organs } from './dracolich/Spill'
import { lichWing } from './dracolich/membrane'
import { WingBones, WingDefs, WingSkin } from './dracolich/Wing'
import { vars, Wounded } from './dracolich/wounded'
import { Carrion, Crow, Flying, Foreground, Nastrond, Shroud, Surface, WATERLINE } from '../scenes/Nastrond'
import { BoneGradients, FAR_RIBS, PELVIS, RIBS, VERTEBRAE } from './parts/Skeleton'

export { Horn, LOWER_HORNS, Mandible, Skull, SkullGradients } from './dracolich/Skull'

// Sem a pata de trás de lá, a partir desta faixa ele fica sentado, sem andar, apoiado nas da frente, e no fim (late 2) cai para a
// frente sobre os braços: o que pende do corpo inclinado gira de volta (hangOf) para pender na vertical, e o que cai
// dele parte do ponto já inclinado (lean).
const CRAWL = 3
// Fração da vida em que a cabeça cai e o peito deita.
const SLUMP = 0.125
const hangOf = (s: number, late: number) => (s >= CRAWL ? -CRAWL_TILT : 0) - (late === 2 ? SLUMP_TILT : 0)
const turn = ([x, y]: Pt, deg: number, [px, py]: Pt): Pt => {
  const a = (deg * Math.PI) / 180
  return [px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a), py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a)]
}
const lean = (p: Pt, s: number, late: number): Pt => {
  const crawled = s < CRAWL ? p : turn(p, CRAWL_TILT, CRAWL_PIVOT)
  return late === 2 ? turn(crawled, SLUMP_TILT, SLUMP_PIVOT) : crawled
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
// Rasgos que cada golpe abre no tronco: o degrau, a linha, a meia largura e, se a pele arrancada fica pendurada, de onde.
const RIPS: [number, Pt[], number, [Pt, Pt, number]?][] = [
  [2, [[522, 176], [530, 188], [534, 204], [532, 222]], 5, [[518, 188], [531, 200], 17]],
  [3, [[352, 178], [348, 192], [348, 206], [354, 222]], 5],
  [4, [[474, 162], [482, 172], [486, 184], [484, 200]], 4.5, [[473, 172], [483, 184], 13]],
  [7, [[378, 158], [384, 170], [386, 182], [392, 196]], 5.5],
  [8, [[488, 148], [502, 152], [516, 160], [526, 172]], 5],
  [10, [[356, 160], [364, 172], [362, 190], [368, 206]], 6, [[355, 172], [364, 182], 20]],
]
const PUSTULES: [Pt, number][] = [[[510, 172], 2.6], [[480, 226], 2.2], [[362, 226], 2.4], [[472, 158], 2], [[340, 190], 2.2]]
const TORSO_RUNS: [Pt, Pt, number, number][] = [[[404, 226], [472, 226], 24, 12], [[492, 204], [526, 206], 34, 7], [[516, 234], [534, 232], 16, 4], [[440, 160], [494, 160], 26, 10], [[364, 184], [382, 182], 30, 5]]
// Sanguessugas (de onde pendem, tamanho e giro).
const LEECHES: [Pt, number, number][] = [[[384, 246], 1, 6], [[459, 243], 0.9, -10], [[376, 240], 0.75, 14], [[534, 226], 0.95, -24], [[346, 214], 0.8, 18]]

function Torso({ s, extra, late }: { s: number; extra: boolean; late: number }) {
  const censored = useContext(Censored)
  const { n } = useContext(Wounded)
  const hang = hangOf(s, late)
  return (
    <g>
      <defs><BoneGradients /></defs>
      {STAINS.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx + s, ry + s * 0.7, 90 + k * 13, 0.45)} fill="#232A1C" opacity={0.65} stroke="#6E7458" strokeWidth={0.6} strokeOpacity={0.4} />)}
      <Veins list={[[[402, 176], 170, 13], [[474, 210], 60, 13], [[496, 178], -100, 10], [[524, 206], 40, 11], [[450, 170], -80, 9], [[360, 216], 120, 11]]} />
      <g clipPath="url(#dragon-torso-clip)"><Runs list={TORSO_RUNS} /></g>
      {FLAYED.filter(([, , , , from]) => from <= s).map(([c, rx, ry, angle], k) => <Flesh key={k} id={`dracolich-flay-${k}`} c={c} rx={rx + s * 1.5} ry={ry + s} angle={angle} seed={130 + k * 9} />)}
      {s < 4 && !extra && <Trapped torn={BELLY_R[s][0] > 0} />}
      <Hole id="dracolich-back" c={BACK} rx={BACK_R[s][0]} ry={BACK_R[s][1]} seed={7} angle={0}>
        <Bones list={VERTEBRAE} />
      </Hole>
      <Hole id="dracolich-hip" c={HIP} rx={HIP_R[s][0]} ry={HIP_R[s][1]} seed={3}>
        <Bones list={PELVIS} />
      </Hole>
      <Hole id="dracolich-flank" c={FLANK} rx={FLANK_R[s][0]} ry={FLANK_R[s][1]} seed={11} depth={extra ? 0.5 : 0.3} ties={3}>
        <Bones list={FAR_RIBS} far />
        <Viscera s={s} gutted={extra} />
        <Bones list={RIBS} />
        {!extra && n >= 1 && <Clutch at={[446, 204]} />}
      </Hole>
      {RIPS.filter(([from]) => from <= n).map(([from, spine, w, flap], k) => (
        <g key={from}>
          <Rip id={`lich-rip-${from}`} spine={spine} w={w} seed={1650 + k * 13} />
          {flap && s < 4 && <Flap a={flap[0]} b={flap[1]} len={flap[2]} seed={1652 + k * 13} delay={k * 0.4} hang={hang} />}
        </g>
      ))}
      <SpineSores n={n} />
      <Pustules list={PUSTULES.slice(0, 2 + s)} />
      <Cysts at={[530, 182]} delay={0.5} />
      {s < 4 && <Leeches list={LEECHES.slice(0, 2 + s)} hang={hang} />}
      {n >= 4 && n < 9 && <Pecker />}
      {extra && <Gutted s={s} hang={hang} />}
      {n >= 8 && <SnappedRibs />}
      {!extra && !censored && BELLY_R[s][0] > 0 && (
        <Hole id="dracolich-belly" c={BELLY} rx={BELLY_R[s][0]} ry={BELLY_R[s][1]} seed={17} angle={0} ties={0}>
          <path d={blob(BELLY, 24, 14, 985, 0.2)} fill="#4A0F0D" />
          <Liver c={[408, 230]} rx={18} ry={8} />
        </Hole>
      )}
      {!extra && s < 4 && <Reaching />}
      {s >= 2 && <TailStump s={s} hang={hang} />}
      {s >= 3 && <WingStump s={s} hang={hang} />}
      <Maggots at={[414, 220]} n={6 + s * 2} seed={1660} r={7} k={0.85} />
      <Maggots at={[520, 226]} n={6 + s} seed={1680} r={6} k={0.8} />
      <Maggots at={[482, 156]} n={5} seed={1690} r={6} k={0.75} />
      <Drips list={TORSO_DRIPS.slice(0, 7 + s)} s={s} hang={hang} />
      <Bleeding list={TORSO_BLOOD} s={s} hang={hang} />
      {extra && <Bleeding list={GUT_BLOOD} s={s} hang={hang} />}
      <Miasma list={[FLANK, HIP, BACK]} />
      <Flies at={[440, 196]} n={3} seed={1700} r={26} />
      <Flies at={[514, 190]} n={2 + Number(s > 1)} seed={1720} r={18} />
    </g>
  )
}

// Pedaços que caem: carne podre, gota de sangue e retalho de couro com a carne por baixo.
const PIECES = [
  <g key="meat">
    <path d={blob([0, 0], 6, 4.4, 70, 0.5)} fill="#7E2018" stroke="#1E0A08" strokeWidth={0.7} />
    <path d="M-4 -1.6Q0 -0.4 4 -1.4M-4.4 0.4Q0 1.4 4.6 0.6M-3 2.2Q0 3 3 2.2" fill="none" stroke="#2E0A0A" strokeWidth={0.6} />
    <path d="M-3.6 -2.4Q0 -3 3 -2.4" fill="none" stroke="#F2A08A" strokeWidth={0.6} opacity={0.7} />
    <path d={blob([1.5, 1], 3, 2, 74, 0.5)} fill={ROT} opacity={0.35} />
  </g>,
  <g key="drop">
    <path d="M0 -3.4C1.6 -1.2 2.3 0.3 2.3 1.2A2.3 2.3 0 0 1 -2.3 1.2C-2.3 0.3 -1.6 -1.2 0 -3.4Z" fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.5} />
    <circle cx={-0.7} cy={0.6} r={0.6} fill={BLOOD_LIGHT} />
  </g>,
  <g key="flap">
    <path d={blob([0, 0.6], 7, 3.4, 80, 0.6)} fill="#7E2018" />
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
      {hit > 0 && <HitBurst key={`burst${hit}`} at={holes[hit % holes.length]} seed={hit} />}
      {hit > 0 && <Falling key={`h${hit}`} from={holes[hit % holes.length]} piece={hit % 2 ? 2 : 0} speed={speed} begin={0.1} />}
    </g>
  )
}

// Derrotado, ficam no chão, diante dele, pedaços de carne e de couro, no meio das poças (Carcass).
const REMAINS: [Pt, number, number][] = [[[150, 305], 0, 20], [[205, 306], 2, -10], [[338, 306], 0, 15], [[446, 309], 2, 60], [[455, 305], 0, -30], [[600, 306], 2, -5], [[648, 306], 0, 40]]

function Remains({ s, extra }: { s: number; extra: boolean }) {
  const censored = useContext(Censored)
  const { down } = useContext(Wounded)
  if (censored || (s < 4 && !extra)) return null
  // Num svg interno, não num g: o CSS da derrota desce todo g filho direto do desenho junto com o corpo.
  return (
    <svg overflow="hidden" width={680} height={330}>
      {extra && <Drift delay={1.6}><Organs /></Drift>}
      {s === 4 && <Carcass />}
      {s === 4 && <FallenHeart at={[364, 304]} />}
      {s < 4 && down && <HangingHeart />}
      {s === 4 && REMAINS.map(([c, piece, deg], k) => <g key={k} transform={`translate(${pt(c)}) rotate(${deg}) scale(1.3)`}>{PIECES[piece]}</g>)}
    </svg>
  )
}

/**
 * Dracolich: o dragão morto-vivo, nos mesmos movimentos do dragão (Dragon com outra aparência), vadeando o rio de veneno
 * de Náströnd (Nastrond). As partes dele moram em ./dracolich.
 *
 * Desde o começo é um morto há muito tempo: pele cinza-esverdeada, manchada e escorrendo, carne viva em feixes, buracos
 * com os ossos e o crânio à mostra, larvas, moscas e sanguessugas, um braço preso nos dentes, mortos na asa (Wing) e
 * outros engolidos, que empurram a barriga por dentro (Dead). A cada faixa os buracos crescem e partes inteiras se
 * soltam: a asa de lá a 75%, a cauda a 50%, a asa de cá e a pata de trás de lá a 25%, quando senta e não anda mais; a 62,5%
 * a barriga se rasga e os órgãos e os mortos caem no rio (Spill); a 12,5% a cabeça cai, o peito deita
 * sobre os braços e o coração escorrega pela barriga e pende para fora, ainda batendo; na derrota ele cai e para (Heart).
 *
 * Por cima das faixas, cada um dos 12 degraus de dano (n, em Wounded) abre alguma coisa: rasgos no corpo e no pescoço, a
 * garganta, o olho que salta, o crânio, costelas partidas; e solta um lençol de pele ou
 * um dos mortos (Falls). Cada golpe do aluno estoura uma ferida (HitBurst) e arranca um pedaço, que corre para trás com o
 * chão; no ataque ele escancara a boca e sopra o fogo verde (Blast). Derrotado, o gás estoura a barriga, as
 * poças se abrem e os corvos descem sobre a carcaça (Carcass). O que cai do corpo tem o corte da raiz e uns espasmos,
 * atrai carniceiros (Fallen) e fica para trás com o chão.
 *
 * Censurado (contexto Censored), sobra o dragão de pele podre com os ossos nos buracos: sem carne viva, gosma, sangue,
 * tripas, mortos nem parasitas, nada cai dele e as moscas não rondam o morto da isca.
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
  // A luz do rio, fria, no lugar do brilho rosado das escamas.
  light: '#BFCDB0',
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
  stopAtCrawl: true,
  // Sentado, só o pescoço arfa: sem isso ele viraria estátua.
  sag: (s, late) => (s === CRAWL && late === 0 ? [0, -2.8, -1.4, 0.8, 0] : undefined),
  slump: SLUMP,
  extraStage: 0.625,
  defs: <><SkullGradients /><FleshDefs /><HeadGoreDefs /><WingDefs /></>,
  scene: (s, speed) => <Nastrond s={s} speed={speed} />,
  stump: STUMP,
  fallen: (part, piece) => <Fallen part={part}>{piece}</Fallen>,
  torso: (s, extra, late) => <Torso s={s} extra={extra} late={late} />,
  neck: (s, late) => <Neck s={s} late={late} />,
  limb: (kind, s) => <Limb kind={kind} s={s} hang={kind === 'hind' ? hangOf(s, 0) : 0} />,
  shin: (kind, k) => <Shin kind={kind} k={k} />,
  farLeg: (kind, k) => <FarLeg kind={kind} k={k} />,
  tail: (k) => <TailPiece k={k} />,
  wingArt: lichWing,
  wing: (id, far) => <WingSkin id={id} far={far} />,
  wingOver: (id, far) => <WingBones id={id} far={far} />,
  head: (s, jaw) => <Head s={s} jaw={jaw} />,
  jaw: (s) => <Jaw s={s} />,
  ownJaw: true,
  over: (s, event, speed, extra, late) => <><Over s={s} event={event} speed={speed} extra={extra} late={late} /><Falls /></>,
  // O que cai boia por cima do veneno.
  litter: (part) => part === 'farWing' && <Scavengers />,
  ground: (s, extra) => <><Surface /><Remains s={s} extra={extra} />{s === 4 && <Carrion />}<Foreground /></>,
}

/**
 * Isca: com a vida quase cheia (acima de 87,5%, como a dos outros) ele espreita submerso no rio de Náströnd, só com a
 * cabeça fora do veneno, comendo (Banquet) o morto que boia diante do focinho, com os corvos pousados nele e na cabeça. É o
 * próprio Dragon, parado no primeiro quadro, descido sob a linha d'água (nastrond-sunk no Nastrond.css). Ao sair dela
 * (rise) os corvos levantam voo, o morto afunda puxado por ele, o veneno espirra e o corpo sobe do rio em RISE_MS; só
 * então ele anda, montado de novo já com o cenário, do mesmo quadro em que parou. Curado de volta à isca (sink),
 * afunda de novo com o rio se fechando sobre ele (Surge), e a isca volta: o morto boiando e os corvos pousando.
 */
const LURE = 0.875
const RISE_MS = 2400
type Entry = 'still' | 'rise' | 'sink'
const SUNK_LOOK: DragonLook = { ...LOOK, scene: undefined, ground: undefined }

// Diante do focinho: o morto boiando, com as moscas, e os corvos nele e no alto do crânio.
const CORPSE: Pt = [104, 302]
const LURE_CROWS: [Pt, boolean][] = [[[96, 295], false], [[116, 296], true], [[232, 251], false]]
const BUBBLES = [[150, 0], [138, 1.3], [160, 2.4], [146, 3.1]]
// Saída do colosso (rise) e volta ao fundo (sink), as mesmas peças em tempos diferentes (Nastrond.css): o veneno incha num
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
  const scope = useScope()
  return (
    <DefsScope.Provider value={scope}>
    <svg className="dragon nastrond-lure" viewBox="0 0 680 330" role="img" aria-label={`Dracolich espreitando submerso no rio de veneno, com ${hp} de ${max} pontos de vida`}>
      <defs><FleshDefs /></defs>
      <Surface />
      <Banquet />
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
          <g transform={`translate(${pt(CORPSE)}) rotate(-3) scale(1.05)`}><Eviscerated /></g>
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
    </DefsScope.Provider>
  )
}

export function Dracolich({ censored = false, ...props }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const { hp, max } = props
  const n = hp > 0 ? Math.min(11, Math.floor((1 - hp / max) * 12 + 1e-6)) : 12
  const [step, setStep] = useState({ n, worse: false })
  if (step.n !== n) setStep({ n, worse: n > step.n })
  const lure = max > 0 && hp / max > LURE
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
    <Wounded.Provider value={{ n, s: stageOf(hp, max), worse: step.worse, down: hp / max <= SLUMP, event: props.event }}>
      {submerged ? (
        <div ref={box} className={`nastrond-lair ${entry}`}>
          <svg className="dragon" viewBox="0 0 680 330" aria-hidden="true"><Nastrond s={0} speed={0} /></svg>
          <div className="nastrond-sunk"><Dragon {...props} look={SUNK_LOOK} /></div>
          <Lure hp={hp} max={max} />
        </div>
      ) : (
        <div className="nastrond-lair"><Dragon {...props} look={LOOK} /></div>
      )}
    </Wounded.Provider>
    </Censored.Provider>
  )
}
