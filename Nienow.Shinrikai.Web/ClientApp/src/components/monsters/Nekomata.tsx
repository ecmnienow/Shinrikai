import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { angleOf, DefsScope, ik, num, pt, scoped, STILL, useScope, steadyLoops, type Pt } from '../battle/art'
import { useTurnOn } from './BakeDanuki'
import type { ArtProps } from '../battle/creatures'
import { stageOf } from './Dragon'
import { Odoriba } from '../scenes/Odoriba'
import { Arm, FAR_ARM, FOREARM, UPPER_ARM } from './neko/Arm'
import { CLOTH, CLOTH_TORN, Ends, Gather, Hood, Slipped } from './neko/Cloth'
import { Eyes, EYE_CLIP } from './neko/Eyes'
import { BLOOD, FUR, INDIGO } from './neko/coat'
import { Beads, Burst, FlyingCloth, Leaf, Stuck, Tumble } from './neko/Debris'
import { Ear, EAR_PATH, Face, FAR_EAR_PATH, HEAD_PATH } from './neko/Face'
import { ANKLE, FAR_LEG, FAR_THIGH_PATH, HIP, KNEE, Leg, SHIN_PATH, THIGH_PATH } from './neko/Leg'
import { Lure } from './neko/Lure'
import { Morph } from './neko/Morph'
import { Mouth } from './neko/Mouth'
import { Cricket, Furrows, Pressed, Shed, Slash, WhipTrail } from './neko/Moves'
import { CoatDefs } from './neko/Pelt'
import { Specter } from './neko/Specter'
import { Soul } from './neko/Soul'
import { Broom, Geta, Ofuda, Onusa, StuckShide, Water } from './neko/Strikes'
import { film, Tails, warmTails } from './neko/Tails'
import { Cape, Soaked, Torso, TORSO_PATH } from './neko/Torso'
import { Brows, Fallen, Roots, WHISKERS, Whiskers } from './neko/Whiskers'
import { Wind } from './neko/Wind'
import { ARM_WOUNDS, HEAD_WOUNDS, Scars, THIGH_WOUNDS, TORSO_WOUNDS } from './neko/Wounds'

const AMPLITUDE = [1, 0.75, 0.5, 0.2, 0]
const CYCLE = [1.3, 1.6, 2.1, 3, 3]
const TAIL_TIME = 2.4
// A cabeça fica um pouco menor e mais baixa que no desenho, presa no pescoço: inteira, deixava a gata cabeçuda.
const HEAD_SIZE = 'translate(318 140) scale(0.86) translate(-318 -140)'
const NOSTRILS = 'M266.8 114.6q1 1 2.4 .4M270.2 115.4q.6 .8 1.6 .6'

// Sementes de capim que grudam no pelo de quem rola no campo de susuki (a partir de 50%): onde, giro e em que faixa
// aparecem. Cada uma é o grão com o tufo de fios sedosos.
// Carrapichos de onamomi (Xanthium), a semente de ganchos do campo de outono que gruda no pelo: um a mais a cada ponto
// de vida perdido rolando na briga, no flanco, na coxa e no braço.
// Uma folha amarela do enoki do ichirizuka, presa no pelo molhado do ombro (50%).
// Água que ainda pinga do queixo (75% e 50%) e o orvalho da madrugada que pousa no pelo dela caída (derrota).
const CHIN_DRIP = 'M292 146q1.4 3 0 4.6q-1.4 -1.6 0 -4.6Z'
// Pegadas de sangue no chão a partir de 50%: x de cada uma.
const PRINTS = [300, 268, 236, 204]
// Sombra que a lua, alta atrás e à direita, deita para a esquerda e para a frente: o corpo achatado e virado a partir
// do chão (y 300).
const MOON_SHADOW = 'matrix(1 0 0.5 -0.18 -150 354)'
// A gata inteira a 82%, com os pés no chão do campo: do tamanho desenhado ela passava do telhado da loja. O passeio
// entra na mesma escala, senão os pés escorregam.
const SIZE = 'translate(340 300) scale(0.82) translate(-340 -300)'

// Poeira que sobe do chão onde ela pousa no fim do salto.
const LANDING = [[-30, -6, 7], [-14, -10, 9], [0, -12, 10], [16, -10, 9], [32, -6, 7]]

// Pontas do tenugui encharcado: as gotas descem pelo pano e pingam.
const CLOTH_DRIPS = [[287, 167, 0], [315, 171, 0.7]]

// Segundo ataque, alternado com a patada: o bote (tobikakari). Ela se agacha, salta com as duas patas à frente e as
// caudas eriçadas, mia rouco (o "nyāo" de briga, boca escancarada) e, ao cair, as garras riscam a terra à frente.
// A água da concha deixa o peito encharcado: a mancha escura e o pelo em pontas grudadas.
// A vassoura varre de baixo e deixa a terra no pelo da canela e da coxa.
const DUST_SMEAR = 'M318 252C326 246 342 250 346 260C342 268 326 268 318 252Z'
const DUST_SMEAR_GRAINS: Pt[] = [[322, 256], [330, 252], [338, 262], [342, 256], [328, 262]]
const WET_PATCH = 'M286 176C292 166 306 166 312 176C316 186 310 198 298 198C288 196 282 186 286 176Z'
const WET_PATCH_HAIRS = 'M290 196l-1 4M296 198l0 4M302 197l1 4M308 193l2 3'
// Os riscos das garras na terra, onde ela cai do bote, e os torrões que saltam.
const KICKUP = [[-18, -8, 8], [0, -12, 10], [18, -8, 8]]

// O galo (tankobu) que o tamanco deixa na cabeça por um instante.
const BUMP = 'M300 84C300 78 308 76 310 82C312 86 306 89 302 88C300 87 300 86 300 84Z'

// Os bigodes do queixo e os da bochecha (genais), mais curtos, atrás do coxim.
const CHIN_WHISKERS = 'M286 142q-1 3 -3 5M289 143q0 3 -1 6M292 143q1 3 1 5'
const GENAL = 'M302 128Q312 132 320 140M301 131Q309 137 314 146'

// Quarto ataque: o golpe de tenugui do odori. Ela chicoteia as pontas do pano como no leque da dança e o rastro do
// índigo fica no ar.
const WHIP_SPRAY = [[-30, -10, 0.8], [-36, 2, 0.6], [-26, 10, 0.7], [-40, -4, 0.5], [-22, -16, 0.6], [-32, 16, 0.5]]

// Na troca de estágio o pano rasga mais um pouco e solta fios.
const CLOTH_THREADS = [[300, 92, -14, -18, 160], [306, 90, 6, -24, -120], [296, 96, -20, -6, 90]]

const STUCK_STRAWS = 'M318 236l6 3M330 262l5 -2M304 214l7 1M344 224l4 4'

const STEAM = [[330, 262], [356, 256], [384, 262], [408, 270]]
const DRIPS = [[312, 252, 0], [326, 260, 0.5], [300, 236, 1.1]]

// Ao cair de faixa, ela reage uma vez: molhada, sacode a cabeça e espirra água (75%); o tenugui rasga e um retalho cai
// com tufos de pelo (50%); as caudas desabam no chão e levantam poeira (25%).
// Derrotada, ela cai de costas: a poeira sobe ao longo do corpo, das costas à cauda.
// Onde ela para e marca o compasso, o capim fica amassado (os dois pontos de parada do passeio).
const TRAMPLED = [243, 337]

// Grupo com transformação animada pelo relógio do passeio (SMIL) ou parada no valor dado. O espelhamento troca de lado
// de uma vez (discrete): interpolado, o corpo afinava até virar papel.
function Track({ type, value, values, dur = PERIOD, children }: { type: 'translate' | 'scale' | 'rotate'; value: string; values?: string; dur?: number; children: ReactNode }) {
  return (
    <g transform={`${type}(${value})`}>
      {values && <animateTransform attributeName="transform" type={type} values={values} dur={`${dur}s`} repeatCount="indefinite" calcMode={type === 'scale' ? 'discrete' : undefined} />}
      {children}
    </g>
  )
}

/**
 * Passeio de dança (bon-odori): anda WALK px para a esquerda em passos miúdos, para dançando no lugar, dá meia-volta
 * num pulinho, volta e vira de novo. Na pisada (DUTY do passo) o pé recua na velocidade em que o corpo avança e fica
 * plantado; no ar, o joelho sobe alto, como no passo da dança.
 */
const [THIGH_LEN, SHIN_LEN] = [Math.hypot(KNEE[0] - HIP[0], KNEE[1] - HIP[1]), Math.hypot(ANKLE[0] - KNEE[0], ANKLE[1] - KNEE[1])]
const STEP = 0.6
const WALK_TIME = STEP * 5
const STAND = 3
const TURN = 0.45
const WALK = 100
const HALF = WALK_TIME + STAND + TURN
const PERIOD = HALF * 2
const RAMP = 0.45
const DUTY = 0.6
const FRAMES = 240
const ramp = (w: number) => {
  const r = Math.max(0, Math.min(1, w / RAMP, (WALK_TIME - w) / RAMP))
  return r * r * (3 - 2 * r)
}
const travelled = (w: number) => {
  let sum = 0
  for (let u = 0; u < w; u += 0.01) sum += ramp(u) * 0.01
  return sum
}
const FULL = travelled(WALK_TIME)
const STRIDE = (WALK / FULL) * STEP * DUTY

type Gait = { x: number; down: number; face: number; legs: number[][] }
const STILL_LEGS = [[0, 0, 0], [0, 0, 0]]
// Derrotada, de costas no chão: as pernas dobradas para o alto, como gato que se rende.
const DEAD_LEGS = [[62, 18, 20], [48, 26, 14]]

// Ângulos (quadril, joelho, tornozelo) para o pé avançado forward px, erguido lift px e inclinado toe graus.
function legAngles(forward: number, lift: number, toe: number, down: number) {
  const foot: Pt = [ANKLE[0] - forward, ANKLE[1] - lift - down]
  const knee = ik(HIP, foot, THIGH_LEN, SHIN_LEN, 1)
  const hip = angleOf(HIP, knee) - angleOf(HIP, KNEE)
  const shin = angleOf(knee, foot) - angleOf(KNEE, ANKLE)
  return [hip, shin - hip, toe - shin]
}

function gaitAt(t: number, limp: boolean): Gait {
  const back = t >= HALF
  const w = back ? t - HALF : t
  const face = back ? -1 : 1
  const home = back ? -WALK : 0
  if (w >= WALK_TIME) {
    const u = (w - WALK_TIME) / STAND
    const turning = Math.max(0, (w - WALK_TIME - STAND) / TURN)
    // Parada, marca o compasso no lugar: dobra os joelhos duas vezes por tempo, como no bon-odori.
    const beat = turning > 0 ? 0 : (1 - Math.cos(4 * Math.PI * 2 * Math.min(1, u))) * 1.6
    const bend = legAngles(0, 0, 0, -beat)
    return { x: home - face * WALK, down: beat - 9 * Math.sin(Math.PI * Math.min(1, turning)), face: turning < 0.5 ? face : -face, legs: [bend, bend] }
  }
  const r = ramp(w)
  const phase = (w / STEP + 0.3) % 1
  const legs = [phase, (phase + 0.5) % 1].map((p, k) => {
    // Manca da perna de cá ferida: pisa curto e mal a ergue.
    const lame = limp && k === 0 ? 0.45 : 1
    if (p < DUTY) return legAngles(r * STRIDE * lame * (0.5 - p / DUTY), 0, 0, 0)
    const q = (p - DUTY) / (1 - DUTY)
    return legAngles(r * STRIDE * lame * (-0.5 + (1 - Math.cos(Math.PI * q)) / 2), r * lame * 12 * Math.sin(Math.PI * q), r * -18 * Math.sin(Math.PI * q), 0)
  })
  const down = r * 1.8 * (1 + Math.cos(4 * Math.PI * (phase - 0.05))) / 2
  return { x: home - (face * WALK * travelled(w)) / FULL, down, face, legs }
}

function motionOf(limp: boolean) {
  const gait = Array.from({ length: FRAMES + 1 }, (_, i) => gaitAt((i * PERIOD) / FRAMES, limp))
  const track = (f: (g: Gait) => string) => gait.map(f).join(';')
  return {
    move: track((g) => `${num(g.x)} ${num(g.down)}`),
    ground: track((g) => `0 ${num(-g.down)}`),
    facing: track((g) => `${num(g.face)} 1`),
    legs: [0, 1].map((leg) => LEG_JOINTS.map((at, j) => track((g) => `${num(g.legs[leg][j])} ${pt(at)}`))),
    // Ela anda de 0 (campo escuro) a -WALK (junto da loja acesa): a pupila vai fechando conforme chega à luz.
    pupils: [1.1, 0.7].map((r) => track((g) => num(r * (1 + (0.45 * g.x) / WALK)))),
    // E o lado dela virado para a loja esquenta na luz do shōji e do andon do beiral.
    lamp: track((g) => num(0.4 - (0.6 * g.x) / WALK)),
  }
}
const LEG_JOINTS = [HIP, KNEE, ANKLE]
const MOTION = [motionOf(false), motionOf(true)]

// Pegadas no orvalho do campo: onde cada pé pousa no passeio (no chão, fora do corpo que anda, desfeito o espelho da
// meia-volta) e em que fração do relógio, para aparecerem na pisada e sumirem aos poucos no mesmo relógio SMIL.
type Print = { x: number; at: number }
function dewPrints(limp: boolean): Print[] {
  const list: Print[] = []
  const was = [true, true]
  for (let i = 0; i <= FRAMES; i++) {
    const t = (i * PERIOD) / FRAMES
    const w = t >= HALF ? t - HALF : t
    if (w >= WALK_TIME) continue
    const phase = (w / STEP + 0.3) % 1
    const g = gaitAt(t, limp)
    ;[phase, (phase + 0.5) % 1].forEach((p, k) => {
      const down = p < DUTY
      if (down && !was[k] && ramp(w) > 0.3) {
        const lame = limp && k === 0 ? 0.45 : 1
        const sole = 332 + (k ? 22 : 0) - ramp(w) * STRIDE * lame * 0.5
        list.push({ x: 340 + g.face * (sole - 340) + g.x, at: t / PERIOD })
      }
      was[k] = down
    })
  }
  return list
}
const DEW_PRINTS = [dewPrints(false), dewPrints(true)]
const fade = (at: number) => [0, at, Math.min(at + 0.004, 0.996), Math.min(at + 0.3, 0.998), 1].map((u) => u.toFixed(3)).join(';')

// Na parada ela marca o compasso dobrando os joelhos (gaitAt): a cada volta do joelho os pés batem no chão e levantam
// um pouco de poeira. Os pés ficam onde a ida e a volta param: perto da loja (virada para ela) e no campo.
const STOMPS = [0, 1].flatMap((half) => [0.25, 0.5, 0.75].map((u) => ({
  at: (half * HALF + WALK_TIME + STAND * u) / PERIOD,
  feet: half ? [348, 326] : [232, 254],
})))
// O grilo: corpo, as antenas longas para trás e as pernas de salto.
const puff = (at: number) => [0, at, at + 0.004, at + 0.04, 1].map((u) => u.toFixed(3)).join(';')

// Brilho do tapete lúcido: ao dar meia-volta junto da loja, o olho pega a luz do shōji e acende verde-dourado.
const TURN_AT = (WALK_TIME + STAND) / PERIOD
const SHINE_TIMES = [0, TURN_AT, TURN_AT + 0.01, TURN_AT + 0.03, 1].map((u) => u.toFixed(3)).join(';')

/**
 * Nekomata da batalha, alternativa ao dragão com o mesmo contrato: a gata velha da loja de shoyu de Totsuka, de pé,
 * dançando o neko-odori com o tenugui do patrão amarrado na cabeça e as duas caudas ondulando (SMIL), no campo do
 * Odoriba (Odoriba.tsx). Passeia em passos de dança de um lado a outro com os pés plantados, deixando pegadas e
 * chutando gotas no orvalho, para marcando o compasso com os joelhos (a poeira sobe a cada batida, o capim fica
 * amassado) e os braços acenam (a pata erguida do maneki, a outra à frente do peito) com as almofadas à mostra (CSS);
 * a pupila fecha e o lado dela esquenta conforme chega à loja acesa, e o olho brilha verde na meia-volta.
 * Golpes e ataques alternam pelo id do evento (variant): água da concha, vassoura do patrão, tamanco do aprendiz e
 * ōnusa do sacerdote; patada com chiado e cuspe, bote com miado, o espectro do bakeneko à Kuniyoshi (cabeça de
 * tenugui e os gatos dançando dos lados) e o chicote do tenugui. Cada ponto de vida (lost) baixa a dança, as orelhas,
 * os bigodes e as pálpebras, quebra um bigode a cada dois, gruda um carrapicho e soma feridas; cada faixa muda o resto:
 * molhada e arranhada (≤75%), o pano e a orelha rasgados, mordidas na cauda, a folha do enoki e o barro na sola
 * (≤50%), o pano na nuca, as caudas no chão, a terceira pálpebra, as pupilas abertas e o ofegar (≤25%); ao cair de
 * faixa durante a luta ela reage uma vez (sacode a água, perde um retalho do pano, as caudas batem no chão). A
 * anatomia é de gata velha de verdade: coxins dos bigodes, bolsa de Henry, almofada e bigodes do carpo, ergô, sola com
 * almofadas, bolsa primordial, papilas da língua, incisivo perdido, tártaro e a lente embaçada. Derrotada, cai de
 * costas levantando poeira, o tenugui voa para o kuyōtō, o corpo fumega no frio e a alma (hitodama) sai, com a
 * mariposa atrás da luz. Acima de LURE da vida é a isca: só a sombra dela no shōji (Lure), que conta a lenda em
 * sete poses (lambe o óleo do andon, afia as unhas, lava a cara, escuta a amiga lá fora, puxa o tenugui do cabide,
 * dança com ele e sai nas quatro patas); ao sair dela, rasga o papel, salta para o campo e o tenugui voa do varal para
 * a cabeça dela; o passeio só começa depois (o relógio SMIL volta a zero e fica parado até lá).
 *
 * O desenho mora em neko/, uma parte do corpo por arquivo; aqui ficam o passeio, a ordem das camadas e os eventos. O
 * pelo sai todo do gerador da Kitsune (kitsune/fur.ts), com as listras de coat.ts. O que é de um golpe ou ataque só
 * (Strikes, Specter) é montado quando ele acontece.
 */
// O estado dela por faixa, para o rótulo acessível.
const MOOD = ['dançando de tenugui na cabeça', 'molhada e arranhada, com o tenugui torto', 'ferida, com o tenugui rasgado e a orelha cortada', 'ofegante, com as caudas no chão e o pano escorregado', 'derrotada, de costas no chão']
const LURE = 0.875
const REVEAL_MS = 2200
const ARRIVE_MS = 1500
const HIDE_MS = 1100

export function Nekomata({ hp, max, event }: ArtProps) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = max > 0 && hp / max > LURE
  const reveal = useTurnOn(!lure, REVEAL_MS)
  const hide = useTurnOn(lure, HIDE_MS)
  const fur = FUR[s]
  const lost = max > 0 ? Math.min(1, Math.max(0, 1 - hp / max)) : 1
  // A dança perde fôlego a cada ponto de vida, não só na troca de faixa: a amplitude cai do inteiro (na isca) até a da
  // faixa cansada.
  const amp = s >= 3 ? AMPLITUDE[s] : 0.4 + 0.6 * Math.min(1, (1 - lost) / LURE)
  const motion = { '--amp': num(amp), '--cycle': `${CYCLE[s]}s` } as CSSProperties
  // Golpes (água, vassoura, tamanco, ōnusa) e ataques (patada, bote, espectro, tenugui) se revezam pelo número do evento.
  const variant = (event?.id ?? 0) % 4
  const struck = s < 4 && event?.kind === 'hit' ? variant : undefined
  const broken = Math.min(WHISKERS, Math.floor((lost * 12) / 2))
  // Faixa e bigodes de quando a tela abriu: as reações de perda só tocam no que muda dali em diante.
  const [born] = useState(s)
  const [bornBroken] = useState(broken)
  // Cansada, para onde o relógio do passeio a deixou (e virada para onde estava).
  const svg = useRef<SVGSVGElement>(null)
  const stopped = useRef<Gait | null>(null)
  const walking = s < 3 && !STILL
  if (s < 3) stopped.current = null
  else if (stopped.current === null) {
    const g = gaitAt(STILL ? 0 : (svg.current?.getCurrentTime() ?? 0) % PERIOD, true)
    stopped.current = { ...g, down: 0, face: g.face < 0 ? -1 : 1, legs: STILL_LEGS }
  }
  const still = stopped.current ?? gaitAt(0, false)
  // Onde o tamanco cai: à frente da cabeça dela no instante do golpe, lido no relógio do passeio uma vez por evento.
  const thrown = useRef<{ id?: number; x: number }>({ x: 0 })
  if (thrown.current.id !== event?.id) {
    const g = walking ? gaitAt((svg.current?.getCurrentTime() ?? 0) % PERIOD, s >= 2) : still
    thrown.current = { id: event?.id, x: g.x + 340 - g.face * 104 }
  }
  const m = MOTION[s >= 2 ? 1 : 0]
  const legs = s === 4 ? DEAD_LEGS : still.legs
  const face = (children: ReactNode) => <Track type="scale" value={`${still.face} 1`} values={walking ? m.facing : undefined}>{children}</Track>
  useLayoutEffect(() => {
    const body = svg.current
    if (!reveal || STILL || body === null) return
    body.setCurrentTime(0)
    body.pauseAnimations()
    const timer = setTimeout(() => body.unpauseAnimations(), ARRIVE_MS)
    return () => {
      clearTimeout(timer)
      body.unpauseAnimations()
    }
  }, [reveal])

  // As caudas desta faixa (que na isca ainda não apareceram) e as da próxima ficam prontas enquanto a tela está ociosa.
  useEffect(() => {
    const idle = window.requestIdleCallback?.(() => [s, Math.min(4, s + 1)].forEach(warmTails))
    return () => window.cancelIdleCallback?.(idle)
  }, [s])

  const waving = s < 3 && !STILL
  const tailTime = waving ? (TAIL_TIME * CYCLE[s]) / CYCLE[0] : undefined
  // Cada parte da perna gira na junta dela, pelo relógio do passeio ou parada.
  const jointsOf = (k: number) => (j: number, children: ReactNode) => (
    <Track type="rotate" value={`${num(legs[k][j])} ${pt(LEG_JOINTS[j])}`} values={walking ? m.legs[k][j] : undefined}>
      {/* Na derrota a perna só se dobra enquanto o corpo tomba. */}
      {s === 4 ? <g className="neko-fold" style={{ '--fold': `${-legs[k][j]}deg`, transformOrigin: `${LEG_JOINTS[j].map((v) => `${v}px`).join(' ')}` } as CSSProperties}>{children}</g> : children}
    </Track>
  )

  const cloth = s < 3 && (
    <g transform={`rotate(${num(-lost * 12)} 310 112)`}>
      <g className="neko-don"><Hood s={s} upright={face} /></g>
      {(s === 1 || s === 2) && CLOTH_DRIPS.map(([x, y, delay]) => (
        <circle key={x} cx={x} cy={y} r="0.8" fill="#D8ECFA" opacity={0}>
          <animate attributeName="cy" values={`${y};${y};${y + 26}`} keyTimes="0;0.5;1" dur="1.9s" begin={`${delay}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0" keyTimes="0;0.5;1" dur="1.9s" begin={`${delay}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <g className="neko-don"><Ends s={s} /></g>
      <WhipTrail s={s} />
      {/* Molhado (75% e 50%), o pano estalado espirra água das pontas. */}
      {(s === 1 || s === 2) && WHIP_SPRAY.map(([dx, dy, r], i) => (
        <circle key={i} className="neko-whip-spray" cx="300" cy="162" r={r} fill="#D8ECFA" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
      ))}
      {/* Fios soltos quando o pano rasga mais um pouco, a cada troca de estágio. */}
      <g key={`threads${s}`}>
        {s >= 1 && CLOTH_THREADS.map(([x, y, dx, dy, turn], i) => (
          <path key={i} className="neko-thread" d={`M${x} ${y}q2 -2 4 0`} fill="none" stroke={INDIGO[s]} strokeWidth={0.6}
            style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg` } as CSSProperties} />
        ))}
      </g>
    </g>
  )

  const head = (
    <g className="neko-head">
      {/* Depois da água, ela sacode a cabeça como gato molhado (grupo à parte: o da cabeça já dança). */}
      <g className="neko-shake">
        <g transform={HEAD_SIZE}>
          <g className="neko-ear" style={{ rotate: s >= 3 ? '-26deg' : `${num(-lost * 12)}deg`, transformOrigin: '288px 94px' }}>
            <g className="neko-far-twitch">
              <Ear s={s} near={false} />
              {s >= 3 && <path d="M283 66l3 3l-1 3" fill="none" stroke={BLOOD} strokeWidth={0.8} strokeLinecap="round" />}
            </g>
          </g>
          <Face s={s}>
            <Roots />
            <path d={GENAL} fill="none" stroke="#F0E8DA" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
            <Scars list={HEAD_WOUNDS} lost={lost} />
          </Face>
          {/* As narinas se abrem quando ela fareja. */}
          <path className="neko-sniff" d={NOSTRILS} fill="none" stroke="#4A2620" strokeWidth={0.6} strokeLinecap="round" />
          <path d={CHIN_WHISKERS} fill="none" stroke="#F4F0E6" strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
          {(s === 1 || s === 2) && <path className="neko-drip" d={CHIN_DRIP} fill="#D8ECFA" opacity={0.9} />}
          <Eyes s={s} lost={lost} clock={walking ? { dur: PERIOD, pupils: m.pupils, shine: SHINE_TIMES } : undefined} />
          {s === 4 && <path className="neko-last-breath" d="M264 126q-6 -3 -10 0q-5 3 -9 1q3 5 9 3q6 -1 10 -4Z" fill="#E8ECF4" />}
          <Mouth s={s} />
          {/* Os bigodes mexem sozinhos, para a frente quando ela fareja, e caem conforme ela perde vida. */}
          <g transform={`rotate(${num(-lost * 10)} 274 121)`}>
            <g className="neko-whisk-mood">
              <g className="neko-whiskers">
                <Whiskers broken={broken} falling={broken > bornBroken} dew={s === 4} />
              </g>
            </g>
          </g>
          <Brows />
          {cloth}
          <g className="neko-ear" style={{ rotate: s >= 3 ? '34deg' : `${num(lost * 16)}deg`, transformOrigin: '326px 94px' }}>
            {/* A orelha estremece de tempos em tempos, por conta própria (grupo à parte: a do evento é a de fora). */}
            <g className="neko-twitch">
              <Ear s={s} near />
              {/* O pano repuxado em volta da orelha, por onde ela fura o tenugui. */}
              {s < 3 && <g className="neko-don"><Gather s={s} /></g>}
              {s >= 2 && <path d="M331 66q1 4 -1 7" stroke={BLOOD} strokeWidth={1} strokeLinecap="round" />}
              {s >= 2 && <path className="neko-drip" d="M331 72q1.6 3 0 4.6q-1.6 -1.6 0 -4.6Z" fill={BLOOD} />}
            </g>
          </g>
          {/* O galo do tamanco, que incha no terceiro golpe e estufa o pano. */}
          <path className="neko-bump" d={BUMP} fill={INDIGO[s]} stroke="#1A2A48" strokeWidth={0.6} />
        </g>
      </g>
    </g>
  )

  return (
    <DefsScope.Provider value={scope}>
      <svg ref={svg} className={`neko s${s} ${s === 4 ? 'dead' : ''} ${reveal ? 'reveal' : ''}`} style={motion} viewBox="0 0 680 330" role="img"
        aria-label={lure ? `Sombra de gata lambendo o óleo do andon no shōji, com ${hp} de ${max} pontos de vida` : `Nekomata ${MOOD[s]}, com ${hp} de ${max} pontos de vida`}>
        <defs>
          <CoatDefs />
          {/* Luz morna do shōji aceso, que vem da esquerda e de baixo: só o lado da frente a pega. */}
          <linearGradient id={def.id('neko-lamplight')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFB050" stopOpacity={0.24} />
            <stop offset=".45" stopColor="#FFB050" stopOpacity={0} />
          </linearGradient>
          <radialGradient id={def.id('neko-iris')} cx=".45" cy=".45" r=".6">
            <stop offset="0" stopColor="#F4E060" />
            <stop offset=".6" stopColor="#D0A030" />
            <stop offset="1" stopColor="#6A5018" />
          </radialGradient>
          <radialGradient id={def.id('neko-soul')} cx=".5" cy=".7" r=".6">
            <stop offset="0" stopColor="#F4FCFF" />
            <stop offset=".5" stopColor="#9AD8F0" stopOpacity={0.9} />
            <stop offset="1" stopColor="#4A8AC8" stopOpacity={0} />
          </radialGradient>
          <filter id={def.id('neko-glow')} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
          <filter id={def.id('neko-soft-shadow')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <clipPath id={def.id('neko-torso-clip')}><path d={TORSO_PATH} /></clipPath>
          <clipPath id={def.id('neko-head-clip')}><path d={HEAD_PATH} /></clipPath>
          <clipPath id={def.id('neko-thigh-clip')}><path d={THIGH_PATH} /></clipPath>
          <clipPath id={def.id('neko-far-thigh-clip')}><path d={FAR_THIGH_PATH} /></clipPath>
          <clipPath id={def.id('neko-upper-clip')}><path d={UPPER_ARM} /></clipPath>
          <clipPath id={def.id('neko-cloth-clip')}><path d={s >= 2 ? CLOTH_TORN : CLOTH} /></clipPath>
          <clipPath id={def.id('neko-forearm-clip')}><path d={FOREARM} /></clipPath>
          <clipPath id={def.id('neko-shin-clip')}><path d={SHIN_PATH} /></clipPath>
          <clipPath id={def.id('neko-eye-clip')}><path d={EYE_CLIP} /></clipPath>
        </defs>

        <Odoriba s={s} lure={lure} event={event} />
        {(lure || reveal) && <Lure entry={reveal ? 'wake' : hide ? 'sleep' : 'still'} event={event} />}
        {reveal && (
          <g>
            <Burst />
            {/* Ela pousa no lugar da dança (o passeio começa em x 0) e levanta poeira. */}
            <g transform={SIZE}>
              {LANDING.map(([dx, dy, r], i) => (
                <circle key={i} className="neko-landing" cx={342 + dx} cy={298 + dy} r={r} fill={def.url('neko-dust')} style={{ '--i': i } as CSSProperties} />
              ))}
            </g>
          </g>
        )}
        {s >= 2 && (
          <g fill={BLOOD} opacity={0.55}>
            {PRINTS.slice(0, s >= 3 ? 4 : 2).map((x) => (
              <g key={x} transform={`translate(${x} 303) scale(1 .4)`}>
                <ellipse rx="3.4" ry="3" />
                {[-4, -1.4, 1.4, 4].map((dx) => <circle key={dx} cx={dx} cy="-4.4" r="1.2" />)}
              </g>
            ))}
          </g>
        )}

        {(!lure || hide) && (
          <g className={reveal ? 'neko-arrive' : hide ? 'neko-leave' : undefined}>
            <g transform={SIZE}>
            {walking && STOMPS.filter((_, i) => i % 3 === 1).map(({ at, feet }) => (
              <g key={at} opacity={0}>
                <animate attributeName="opacity" values="0;1;1;0;0" keyTimes={[0, at - 0.04, at + 0.03, at + 0.05, 1].map((u) => u.toFixed(3)).join(';')} dur={`${PERIOD}s`} repeatCount="indefinite" />
                <g transform={`translate(${Math.min(...feet) - 16} 299)`}>
                  <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 0;-7 -8;-14 0;-14 0" keyTimes={puff(at)} dur={`${PERIOD}s`} repeatCount="indefinite" />
                  <Cricket />
                </g>
              </g>
            ))}
            {walking && STOMPS.map(({ at, feet }) => feet.map((x) => (
              <ellipse key={`${at} ${x}`} cx={x} cy="299" rx="6" ry="1.8" fill={def.url('neko-dust')} opacity={0}>
                <animate attributeName="opacity" values="0;0;0.45;0;0" keyTimes={puff(at)} dur={`${PERIOD}s`} repeatCount="indefinite" />
                <animate attributeName="rx" values="3;3;6;9;9" keyTimes={puff(at)} dur={`${PERIOD}s`} repeatCount="indefinite" />
              </ellipse>
            )))}
            {TRAMPLED.map((x) => <Pressed key={x} x={x} faint={s === 4} />)}
            {walking && s < 2 && DEW_PRINTS[0].filter((_, i) => i % 2 === 0).map(({ x, at }, i) => [-1.4, 1.6].map((dx) => (
              <circle key={`${i} ${dx}`} cx={num(x + dx)} cy="298" r="0.6" fill="#D8ECFA" opacity={0}>
                <animate attributeName="opacity" values="0;0;0.8;0;0" keyTimes={puff(Math.min(at + 0.01, 0.95))} dur={`${PERIOD}s`} repeatCount="indefinite" />
                <animate attributeName="cy" values="298;298;298;292;292" keyTimes={puff(Math.min(at + 0.01, 0.95))} dur={`${PERIOD}s`} repeatCount="indefinite" />
              </circle>
            )))}
            {walking && DEW_PRINTS[s >= 2 ? 1 : 0].map(({ x, at }, i) => (
              <ellipse key={i} cx={num(x)} cy="301" rx="3.6" ry="1.1" fill={s >= 2 ? '#7A8A9A' : '#C8D8E8'} opacity={0}>
                <animate attributeName="opacity" values="0;0;0.45;0;0" keyTimes={fade(at)} dur={`${PERIOD}s`} repeatCount="indefinite" />
              </ellipse>
            ))}
            {/* O tamanco que quicou da testa dela fica no chão, onde caiu, à frente de onde ela levou o golpe: fora do corpo,
                que anda e se vira. Os dentes pousam no chão (y 300), com a sombra de contato. */}
            {s < 4 && (
              <g key={`geta${event?.id}`} ref={steadyLoops} className={`${event?.kind ?? ''} v${variant}`}>
                <g className="neko-after-geta" transform={`translate(${num(thrown.current.x)} 290)`}>
                  <ellipse cx="0" cy="10.4" rx="15" ry="1.6" fill="#0A0810" opacity={0.45} />
                  <Geta />
                </g>
              </g>
            )}
            <Track type="translate" value={`${num(still.x)} 0`} values={walking ? m.move : undefined}>
              <g transform="translate(340 0)">
                {face(
                  <g transform="translate(-340 0)">
                    <Track type="translate" value="0 0" values={walking ? m.ground : undefined}>
                      {s < 4 && (
                        <g opacity={0.3} filter={def.url('neko-soft-shadow')}>
                          <g transform={MOON_SHADOW} fill="#0A0810">
                            <path d={TORSO_PATH} />
                            <path d={HEAD_PATH} transform={HEAD_SIZE} />
                            <path d={EAR_PATH} transform={HEAD_SIZE} />
                            <path d={FAR_EAR_PATH} transform={HEAD_SIZE} />
                            {s < 3 && <path d={CLOTH} transform={`${HEAD_SIZE} rotate(${num(-lost * 12)} 310 112)`} />}
                            {[0, 1].map((k) => <Morph key={k} frames={film(s, k, 'body')} dur={tailTime} />)}
                            <path d="M330 300L332 240M354 300L352 236" stroke="#0A0810" strokeWidth={14} />
                            {/* Os braços erguidos da dança também deitam sombra. */}
                            <path d={UPPER_ARM} />
                            <path d={FOREARM} transform="rotate(-60 314 192)" />
                          </g>
                        </g>
                      )}
                      <ellipse cx={s === 4 ? 380 : 342} cy="300" rx={s === 4 ? 90 : 52} ry="5" fill="#0A0810" opacity={0.4} filter={def.url('neko-soft-shadow')} />
                    </Track>

                    {s !== born && (
                      <g key={`stage${s}`} className={`neko-stage neko-stage-${s}`}>
                        <Tumble s={s} />
                      </g>
                    )}
                    <g key={event?.id} ref={steadyLoops} className={`${event?.kind ?? ''} v${variant}`}>
                      {struck === 0 && <Water s={s} />}
                      {struck === 1 && <Broom dust={def.url('neko-dust')} />}
                      {s < 4 && event?.kind === 'attack' && variant === 2 && <Specter />}
                      {/* No bote: as garras riscam a terra onde ela cai, e a poeira que levanta no salto. */}
                      {s < 4 && <g className="neko-rake"><Furrows /></g>}
                      {s < 4 && KICKUP.map(([dx, dy, r], i) => (
                        <circle key={i} className="neko-kickup" cx={342 + dx} cy={298 + dy} r={r} fill={def.url('neko-dust')} style={{ '--i': i } as CSSProperties} />
                      ))}
                      {s < 4 && <Slash head={HEAD_SIZE} />}

                      <g className="neko-pose">
                        <Tails s={s} dur={tailTime} />

                        <g transform={FAR_LEG}><Leg s={s} near={false} joint={jointsOf(1)} /></g>
                        <g transform={FAR_ARM}><Arm s={s} near={false} /></g>

                        <g className="neko-bob">
                          <Torso s={s}>
                            <rect x="290" y="128" width="96" height="128" fill={def.url('neko-lamplight')}>
                              {walking && <animate attributeName="opacity" values={m.lamp} dur={`${PERIOD}s`} repeatCount="indefinite" />}
                            </rect>
                            {(s === 1 || s === 2) && <Soaked lost={lost} />}
                            <Beads s={s} lost={lost} />
                            {s >= 2 && <path className="neko-drip" d="M350 200q1.6 4 0 6q-1.6 -2 0 -6Z" fill={BLOOD} />}
                            <Scars list={TORSO_WOUNDS} lost={lost} />
                          </Torso>
                          {s < 4 && <Wind s={s} />}
                          <Stuck s={s} lost={lost} />
                          {s >= 2 && s < 4 && (
                            <g transform="translate(318 174) rotate(-24)">
                              <Leaf dry={s === 3} />
                            </g>
                          )}
                          {/* Molhada (estágios 1 e 2), pinga das pontas do pelo da barriga. */}
                          {(s === 1 || s === 2) && DRIPS.map(([x, y, delay]) => (
                            <circle key={x} cx={x} cy={y} r="0.9" fill="#D8ECFA" opacity={0}>
                              <animate attributeName="cy" values={`${y};${y};${y + 34}`} keyTimes="0;0.4;1" dur="1.7s" begin={`${delay}s`} repeatCount="indefinite" />
                              <animate attributeName="opacity" values="0;0.9;0" keyTimes="0;0.4;1" dur="1.7s" begin={`${delay}s`} repeatCount="indefinite" />
                            </circle>
                          ))}
                          {/* Pelo de muda que o vento leva do dorso. */}
                          {s < 4 && <Shed color={fur} />}
                          {/* O bafo condensa no frio da noite de outono: leve na dança, forte quando ela ofega. */}
                          {s < 4 && (
                            <g className={s === 3 ? 'neko-breath' : 'neko-breath neko-cold'} style={s < 3 ? { animationDuration: `${num(4.2 - lost * 2)}s` } : undefined}>
                              <path d="M262 128q-8 -2 -12 -8M258 132q-9 0 -14 -5" fill="none" stroke="#E8ECF4" strokeWidth={1} strokeLinecap="round" opacity={s === 3 ? 0.5 : 0.22} />
                            </g>
                          )}
                          {head}
                        </g>

                        <Leg s={s} near joint={jointsOf(0)}><Scars list={THIGH_WOUNDS} lost={lost} /></Leg>
                        <Arm s={s} near><Scars list={ARM_WOUNDS} lost={lost} /></Arm>
                        <Cape s={s} />
                        {s === 3 && <Slipped s={s} />}
                      </g>
                      {struck === 3 && <Onusa />}
                      {struck === 2 && <g transform={HEAD_SIZE}><g transform="translate(296 82)"><g className="neko-geta"><Geta /></g></g></g>}
                      {/* Depois do golpe: a palha presa no pelo e o ofuda colado no flanco. */}
                      {s < 4 && (
                        <g>
                          <path className="neko-after-straw" d={STUCK_STRAWS} stroke="#C8A458" strokeWidth={0.9} strokeLinecap="round" />
                          <g className="neko-after-dust">
                            <path d={DUST_SMEAR} fill="#9A8E7A" opacity={0.35} />
                            {DUST_SMEAR_GRAINS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.5" fill="#B8AC96" opacity={0.6} />)}
                          </g>
                          <g className="neko-after-shide" transform="translate(330 150) rotate(24)">
                            <StuckShide />
                          </g>
                          <g className="neko-after-wet">
                            <path d={WET_PATCH} fill="#1A2430" opacity={0.25} />
                            <path d={WET_PATCH_HAIRS} fill="none" stroke="#3A3A3A" strokeWidth={0.5} strokeLinecap="round" opacity={0.4} />
                          </g>
                          <g className="neko-after-rake"><Furrows /></g>
                          <g className="neko-after-ofuda" transform="translate(356 186) rotate(14)">
                            <Ofuda />
                          </g>
                        </g>
                      )}
                    </g>
                  </g>,
                )}
              </g>
            </Track>
            </g>
          </g>
        )}

        {/* Ao sair da isca, o tenugui do patrão voa do varal para a cabeça dela. */}
        {reveal && <FlyingCloth />}
        {s === 4 && (
          <g>
            <g transform={SIZE}>
              <Fallen broken={broken} />
              <g transform="translate(262 300) rotate(30) scale(.9)">
                <Leaf dry />
                <circle cx="1.6" cy="-1.4" r="0.8" fill="#E0F0FF" opacity={0.8} />
              </g>
            </g>
            {/* O corpo ainda quente solta vapor no ar frio do amanhecer. */}
            {STEAM.map(([x, y], i) => (
              <path key={i} className="neko-steam" d={`M${x} ${y}q-3 -6 0 -12q3 -6 0 -12`} fill="none" stroke="#E8ECF4" strokeWidth={1.2} strokeLinecap="round"
                style={{ '--i': i } as CSSProperties} />
            ))}
            <Soul drift={`${num(0.82 * (still.x + still.face * 140))}px`} />
          </g>
        )}
      </svg>
    </DefsScope.Provider>
  )
}
