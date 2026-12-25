import { useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, blob, Censored, DefsScope, noise, num, polar, pt, scoped, shade, STILL, useDef, useScope, steadyLoops, type Pt } from '../battle/art'
import { stageOf, type DragonEvent } from './Dragon'
import { Face } from './face/Face'
import { FACE_FIT } from './face/features'
import { JawShade } from './face/Neck'
import type { Expression, FacePalette } from './parts/Face'
import { IwamiShore } from '../scenes/IwamiShore'
import { Crown, Fringe, HairMass } from './nure/Hair'
import { HEAD_TILT, headToBody } from './nure/strands'
import { ArmArt, ForearmArt, HandArt, type LimbLook } from './body/Limbs'
import { BLOOD, DORSAL, HAIR, HAIR_SHEEN, LANTERN, LURE_SKIN, MOON, NURE_FACE, SKIN, VENTRAL, WATER_TINT } from './nure/look'
import { Barnacles, FaceScales } from './nure/Marks'
import { caressAt } from './nure/bath'
import { MOUTH, useRig } from './nure/rig'
import { SUNKEN } from './nure/coils'
import { Coil, Hips } from './nure/Serpent'
import { LURE } from './TamamoNoMae'
import { framesOf } from './YukiOnna'

// Aréola (centro para a borda), mamilo (luz, meio, sombra), a sombra sob o mamilo e o brilho: rosados na moça, azulados
// na cobra, como a boca e o rubor de cada uma.
type Teat = { areola: string[]; nipple: string[]; shadow: string; gleam: string }
const LURE_TEAT: Teat = { areola: ['#cf7674', '#e0948e', '#ebb2ac', '#f5ccc7'], nipple: ['#e69793', '#bd6463', '#944345'], shadow: '#873c3f', gleam: '#fad7d4' }
const COLD_TEAT: Teat = { areola: ['#868ea8', '#9ea5bc', '#b9bece', '#d2d6df'], nipple: ['#a9afc4', '#7b829c', '#575d76'], shadow: '#454a60', gleam: '#e0e3ec' }
// Respiração: amplitude e duração do ciclo por faixa (o resto do movimento é do rig); derrotada, não se mexe.
const AMPLITUDE = [1, 0.8, 0.6, 0.35, 0]
const CYCLE = [3.2, 3.6, 4.2, 5, 5]
// Expressão por faixa fora da isca: desdém, raiva, raiva, exaustão e olhos fechados.
const MOOD: Expression[] = ['smirk', 'fierce', 'fierce', 'weary', 'closed']
// Beleza fria, de olhos de serpente (pupila em fenda) fora da isca.
const COLD_FACE: FacePalette = { skin: SKIN[0], lid: '#3E7A6A', iris: ['#D6DE78', '#5E7E24'], lips: '#7A5A78', blush: '#D0A8B8', brow: '#1E2422' }
const LURE_FACE: FacePalette = { skin: LURE_SKIN, lid: '#B87A7A', iris: ['#C89A78', '#5A3424'], lips: '#C24A5E', blush: '#F09AA6', brow: '#2A1E1A' }
// Isca (acima de 87,5% da vida, como as outras mulheres): ela está na poça da maré com a água pela cintura, lavando o
// cabelo, e a serpente fica escondida (só a sombra aparece sob a água). Tudo que é dela desce 64 (NureOnna.css).
const WATERLINE = 256

// Cabeça da Tamamo-no-Mae ampliada, como na Jorōgumo e na Yuki-onna.
const HEAD = 'translate(350 109) scale(1.14) translate(-350 -104)'
const WAIST_SHADE = 'M335 164C336 172 338 179 338 186C337 194 335.5 200 335 206H344C341 196 341 186 339 172ZM389 164C388 172 386 179 386 186C387 194 389.5 200 390.5 206H381C383 196 383 186 385 172Z'
// Fúrcula, a cova entre as clavículas.
export const NOTCH = 'M357.4 121.6C358.6 124.6 360.6 124.8 361.8 121.8C360.6 123 358.6 123 357.4 121.6Z'
// Colo: o peitoral subindo das clavículas para a raiz dos seios, de leve, e a sombra do esterno no vale entre eles.
const PECTORALS = 'M339.6 136.6C344 137.4 349 138.4 353.6 140.6M384.4 136.6C380 137.4 375 138.4 370.4 140.6'
// Ventre: as duas sombras macias do alto da barriga.
const ABS: [number, number][] = [[357.4, 178.6], [368.4, 178.6]]
// Quadril: a ponta do osso de cada lado e o V que desce dele para o púbis, sumindo na emenda (na isca, na água).
const HIP_BONES = 'M338.8 190.6Q340.4 189.4 342 190.8M385.4 190.6Q383.8 189.4 382.2 190.8'
const HIP_LINES = 'M341.4 193.6C343.4 197 345.6 200 348.4 202.6M383.2 193.6C381.2 197 379 200 376.2 202.6'
// Veias azuladas sob a pele fina de afogada, no colo e na barriga; só fora da isca.
const VEINS = 'M351.6 131.6C350 135.4 349.6 138 350.2 140.4M372.4 131.6C374.2 135.4 375.4 137.6 375 140.4M355.6 172C354.4 176 354.6 180 356 183.4M371.6 186C372.8 189 372.6 192 371.4 194.4'
// Água empoçada na cova acima de cada clavícula (x, y, largura).
const CLAVICLE_POOLS: [number, number, number][] = [[343.6, 129.8, 3.4], [380.4, 129.8, 3.2]]
// Pele arrepiada de frio na cobra: pontos espalhados pelo colo e pela barriga, fora do esterno.
const GOOSEBUMPS: Pt[] = Array.from({ length: 40 }, (_, i): Pt => [336 + 52 * noise(i * 3.1), 126 + 76 * noise(i * 5.7 + 11)]).filter(([x]) => Math.abs(x - 362) > 3)
// Pintas: uma no colo, acima do seio de cá, e outra na clavícula de lá.
const MOLES: Pt[] = [[350.8, 134.4], [381.6, 130.2]]
// Gotas paradas no tronco (x, y, tamanho): ombros, colo, esterno, flancos e barriga, longe dos seios e dos braços.
const BEADS: [number, number, number][] = [
  [340, 127.4, 1],
  [384.6, 128.4, 0.9],
  [362, 133, 0.8],
  [362.8, 175.4, 0.8],
  [357.2, 186, 0.9],
  [379.2, 188.2, 0.8],
  [342.2, 186.6, 0.7],
]
// Na isca, onde a água da poça encosta na cintura: o menisco claro e a sombra fina logo acima.
const MENISCUS = 'M334.6 191.6C348 194.2 376 194.2 389.6 191.6'
// Arrepio da água fria no ombro de cá: surge logo depois do despejo (4,6 s) e some até a mão voltar à poça.
const SHIVER: Pt[] = Array.from({ length: 16 }, (_, i): Pt => [334.6 + 16 * noise(i * 2.3 + 5), 125 + 14 * noise(i * 4.1 + 9)])
// Fita de alga grudada no quadril da cobra, que subiu com ela da poça, com duas folhas soltas.
const KELP_HIP = 'M388 204C384 199 378 197 372 196.4C366 196 360 197.4 356 200'
const KELP_HIP_LEAVES = 'M376 196.8q-2 -4 1 -7M362 196.6q2 -4 -1 -6.4'
// Os dois seios, simétricos ao esterno, com a mesma forma e o mesmo desenho dos da Jorōgumo.
// Seios em gota, em três quartos: a encosta de cima sai do peito abaixo da clavícula e a metade de baixo é cheia e
// redonda. side é o lado de fora (−1 o de cá, à esquerda; 1 o de lá); por dentro os dois se encontram em 362.
const BUST: [Pt, number][] = [[[345, 157], -1], [[379, 157], 1]]
const breastAt = ([x, y]: Pt, side: number) => (u: number, v: number) => `${num(x + side * u)} ${num(y + v)}`
const breast = (c: Pt, side: number) => {
  const p = breastAt(c, side)
  return `M${p(-9, -16)}C${p(2, -19)} ${p(11, -16)} ${p(15, -9)}C${p(19, -2)} ${p(19, 9)} ${p(13, 15)}C${p(7, 20)} ${p(-5, 20)} ${p(-11, 15)}C${p(-16, 10)} ${p(-17, 1)} ${p(-14, -6)}C${p(-12, -11)} ${p(-11, -14)} ${p(-9, -16)}Z`
}
// Prega de baixo: do lado de fora até o fundo, onde o seio pesa sobre as costelas.
const crease = (c: Pt, side: number) => {
  const p = breastAt(c, side)
  return `M${p(18.6, 3)}C${p(18, 10)} ${p(15, 13)} ${p(13, 15)}C${p(7, 20)} ${p(-5, 20)} ${p(-11, 15)}`
}
// Quanto o braço de cá está erguido no quadro i do ciclo de 9 s: ele sobe uma vez em cada metade da coreografia de 18 s.
const raise = (i: number) => (1 - Math.cos((2 * Math.PI * i) / 12)) / 2

// Carícia da isca sem censura: o braço é do rig (caressAt, em nure/bath.ts); aqui, quanto a mão de lá alcança e aperta o
// seio do mesmo lado em cada quarto de segundo do ciclo de 18 s, para o seio, a prega e o rubor cederem com ela.
const CARESS = Array.from({ length: 73 }, (_, i) => caressAt(i / 4))
const rad = (deg: number) => (deg * Math.PI) / 180
// Luz na pele: branco puro sobre o bege a acinzenta, por isso um branco quente.
export const GLOW = '#FFF3EA'

// Pente de casco de tartaruga no alto da cabeça; cai na rocha a 50%.
const KUSHI = 'M357 50C362 44 372 42 380 46L382 52C374 49 365 50 359 55Z'
const KUSHI_TEETH = 'M361 54l1 3M364 52.6l1 3M367.4 51.6l.8 3M370.8 51l.6 3M374 51l.4 3M377.4 51.4l.2 3'

// Gota que pinga do queixo; as do cabelo e as dos dedos são do rig.
const CHIN: Pt = [352, 106]
const STREAMS = 'M372 176C372 182 373 188 372 196'

// Feridas da serpente, um conjunto a mais por faixa (≤75%, ≤50%, ≤25%): garradas no dorso da volta da frente, um rasgo
// com as escamas soltas e uma mordida na volta de trás. Sangram, escorrem e empoçam.
const WOUNDS = [
  { d: 'M398 284L410 296M406 282L418 294M414 282L426 293', ends: [[410, 296], [426, 293]] as Pt[] },
  { d: 'M470 286C478 290 488 290 496 286M476 290L470 300M490 290L494 300', ends: [[470, 300], [494, 300]] as Pt[] },
  { d: 'M520 252L528 258L524 264M532 250L538 258', ends: [[524, 264]] as Pt[] },
]
// A 50% ela também leva três arranhões no flanco de cá.
const SCRATCH = 'M337 180L343 190M340 177L346 187M344 176L349 184'

// Alga largada sobre a volta da frente; a do cabelo é do rig.
const KELP_COIL = 'M484 284C490 274 502 274 508 284C514 294 526 294 534 286C538 282 544 282 548 286'
// Reflexo dela na poça (isca): o desenho em pé espelhado na linha d'água, que fica 64 abaixo na isca.
const MIRROR = `matrix(1 0 0 -1 0 ${2 * WATERLINE - 64})`

// Golpe do aluno: a fisga do pescador (yasu de três dentes, de bambu, com a linha amarrada no cabo). Desenhada com a
// ponta na origem, apontando para +x; SPEAR_AT põe a ponta dentro do flanco de cá, e o cabo sai para baixo e para a
// esquerda, por cima do mar entre o braço estendido e a ponta da cauda, sem cruzar o barco.
const SPEAR_AT: Pt = [341, 184]
const SPEAR_TURN = -9
const SHAFT = 'M-160 -2.7L-40 -2.2L-40 2.2L-160 2.7Z'
const SHAFT_NODES = 'M-144 -2.9V2.9M-118 -2.8V2.8M-92 -2.7V2.7M-66 -2.6V2.6'
const LASHING = 'M-50 -2.8L-48 2.8M-47.2 -2.8L-45.2 2.8M-44.4 -2.8L-42.4 2.8'
const COLLAR = 'M-40 -2.8H-33V2.8H-40Z'
const YOKE = 'M-29 -7.6Q-36 0 -29 7.6M-33 0H-29'
const PRONGS = 'M-29 -7.6L-8 -7.1M-29 7.6L-8 7.1M-29 0H-8'
// O pedaço dos dentes que entra na carne: some enquanto a fisga está cravada e volta quando ela é arrancada.
const BITE = 'M-8 -7.1L-1 -7M-8 7.1L-1 7M-8 0H2M-1 -7L-6 -4.8M-1 7L-6 4.8M2 0L-3 -2.2'
// A linha frouxa enquanto a fisga treme cravada; esticada no voo e no puxão.
const LINE_TAUT = 'M-160 0C-260 10 -400 18 -560 30'
const LINE_SLACK = 'M-160 0C-214 46 -330 62 -560 30'
const STREAKS = 'M-180 -8H-300M-190 3H-342M-174 11H-254'
const STAR = `M${Array.from({ length: 16 }, (_, k) => pt(polar(k % 2 ? 3.5 : k % 4 ? 11 : 18, k * 22.5 - 9))).join('L')}Z`
// Espirros para o lado de onde a fisga veio (esquerda, um pouco para cima e para baixo): sangue na entrada e no
// puxão, água da pele molhada; [deslocamento, raio].
const spray = (n: number, seed: number, from: number, to: number, reach: number) =>
  Array.from({ length: n }, (_, k): [Pt, number] => [
    polar(reach * (0.5 + noise(seed + k) * 0.7), from + ((to - from) * (k + noise(seed + k + 40))) / n),
    0.9 + noise(seed + k + 80) * 1.6,
  ])
const BLOOD_IN = spray(10, 300, 130, 250, 46)
const BLOOD_OUT = spray(7, 340, 150, 230, 34)
const WET = spray(9, 380, 100, 290, 60)
// Golpe do aluno na primeira metade da luta (a fisga vem da metade em diante): a pedra da praia atirada em arco, que
// bate no flanco dela, volta e cai na rocha (na isca ela está mais baixa, e a pedra afunda na poça). A origem é o ponto
// do golpe, na borda do flanco, onde a fisga também entra.
const PEBBLE_AT: Pt = [333, 185]
const PEBBLE = blob([-7.5, 0], 7.2, 5.6, 12, 0.18)
const CHIPS = spray(5, 420, 140, 260, 26)
// Ataque dela: a língua comprida que lambe o aluno, saindo da boca.
// A língua começa na boca (MOUTH, no espaço de HEAD), levada ao corpo com a inclinação da cabeça de cada faixa; num
// ponto fixo do corpo ela saía pelo nariz.
const tongue = (s: number) => `M${pt(headToBody(MOUTH, HEAD_TILT[s]))}${TONGUE}`
const TONGUE = 'C330 104 300 98 270 110C240 122 206 118 172 128C146 136 124 132 104 142C96 146 94 154 100 158'

// Poça da maré na isca, com as rochas da borda e as ondas da água em volta da cintura.
// Poça rasa em perspectiva na plataforma, com a borda de rocha em volta, centrada no corpo dela e com a linha d'água
// perto do meio.
const POOL = blob([364, 264], 142, 24, 21, 0.1)

/**
 * Verdadeiro só por ms depois de on virar verdadeiro: marca uma passagem que anima uma vez. A troca é guardada no
 * próprio render, senão o estado novo aparece um quadro antes da animação.
 */
export function useTurnOn(on: boolean, ms: number) {
  const [was, setWas] = useState(on)
  const [fresh, setFresh] = useState(false)
  if (was !== on) {
    setWas(on)
    setFresh(on)
  }
  useEffect(() => {
    if (!fresh) return
    const timer = setTimeout(() => setFresh(false), ms)
    return () => clearTimeout(timer)
  }, [fresh, ms])
  return fresh
}

/**
 * Troca de faixa por ms: 'worse' quando ela perde uma faixa e 'better' quando um erro do aluno a cura de volta para a
 * anterior. n muda a cada troca, para a animação recomeçar mesmo com duas trocas seguidas no mesmo sentido.
 */
export function useShift(s: number, ms: number) {
  const [seen, setSeen] = useState(s)
  const [shift, setShift] = useState<{ dir: 'worse' | 'better'; n: number } | null>(null)
  if (seen !== s) {
    setSeen(s)
    setShift({ dir: s > seen ? 'worse' : 'better', n: (shift?.n ?? 0) + 1 })
  }
  useEffect(() => {
    if (!shift) return
    const timer = setTimeout(() => setShift(null), ms)
    return () => clearTimeout(timer)
  }, [shift, ms])
  return shift
}

// Na isca cada seio acompanha o braço que sobe: ergue-se e gira a ponta para o lado dele, em torno da raiz; o de lá quase não
// mexe. Vale para o desenho e para o recorte do tronco, que precisa cobrir o seio onde ele estiver. O pivô é relativo a
// (362, 141), o transform-origin de .nure-jiggle, que o CSS também aplica a este transform.
const RAISE = framesOf(1, raise)
const SWAY: [number, number][] = [[5, 2.4], [1.5, 0.8]]
// Censurada (caress falso), o seio de lá não cede sob a mão, que fica no quadril.
const sway = (k: number, lure: boolean, caress = true) => {
  if (!lure || STILL) return null
  const [[x, y]] = BUST[k]
  const [deg, lift] = SWAY[k]
  return (
    <>
      <animateTransform attributeName="transform" type="translate" values={RAISE.map((p) => `0 ${num(-lift * p)}`).join(';')} dur="9s" repeatCount="indefinite" />
      <animateTransform attributeName="transform" type="rotate" additive="sum" values={RAISE.map((p) => `${num(deg * p)} ${x - 362} ${y - 14 - 141}`).join(';')} dur="9s" repeatCount="indefinite" />
      {/* O de lá cede para cima e para dentro sob a mão que o acaricia. */}
      {k === 1 && caress && <animateTransform attributeName="transform" type="translate" additive="sum" values={CARESS.map((c) => `${num(-0.8 * c.press)} ${num(-1.6 * c.press)}`).join(';')} dur="18s" repeatCount="indefinite" />}
    </>
  )
}

// Gota d'água parada na pele: a sombra que ela deita para baixo, o corpo translúcido e o ponto de luz em cima.
export function Droplet({ at: [x, y], r = 1 }: { at: Pt; r?: number }) {
  return (
    <g>
      <ellipse cx={x + 0.3 * r} cy={y + 0.6 * r} rx={0.8 * r} ry={1.1 * r} fill="#000000" opacity={0.05} />
      <ellipse cx={x} cy={y} rx={0.75 * r} ry={1 * r} fill="#FFFFFF" opacity={0.18} />
      <ellipse cx={x + 0.2 * r} cy={y + 0.45 * r} rx={0.45 * r} ry={0.35 * r} fill="#FFFFFF" opacity={0.2} />
      <circle cx={x - 0.25 * r} cy={y - 0.4 * r} r={0.26 * r} fill="#FFFFFF" opacity={0.75} />
    </g>
  )
}

// Rosto molhado, no espaço de HEAD (o rosto vem de FACE_FIT, a 0,29 da escala dele): a água da lavagem escorrendo,
// gotas nas maçãs e no queixo e, na cobra, o bafo que condensa no frio da noite, em baforadas que saem da boca
// para o lado do aluno.
const FACE_BEADS: [number, number, number][] = [[344.4, 90.2, 0.55], [364.2, 88.8, 0.6], [352.4, 100.2, 0.55]]
const BREATHS = [0, 1.4, 2.8]
// Enquanto lava o cabelo de olhos fechados (até 7,6 s dos 36 s dos dois ciclos do banho, como lureFace em nure/bath.ts), a água desce da franja pelas
// têmporas e pelas faces até o queixo.
const WASH_RUNS = ['M345.4 64.2C344.6 70 344 77.1 344.6 84.7C345 88.4 346.6 92.3 348.6 96.6', 'M366 63.5C367.1 69.3 367.7 76.1 366.6 83.8C365.8 89.3 362 95.4 357.6 101.5', 'M356.6 66.3C357 68.7 357.2 71.5 357 74.1']
function FaceWet({ lure, cold }: { lure: boolean; cold: boolean }) {
  return (
    <g>
      {lure && !STILL && (
        <g fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeLinecap="round" strokeDasharray="3 6" opacity={0}>
          <animate attributeName="opacity" values="0.3;0.3;0;0" keyTimes="0;0.2;0.215;1" dur="36s" repeatCount="indefinite" />
          {WASH_RUNS.map((d) => (
            <path key={d} d={d}>
              <animate attributeName="stroke-dashoffset" values="9;0" dur="0.9s" repeatCount="indefinite" />
            </path>
          ))}
        </g>
      )}
      {FACE_BEADS.map(([x, y, r]) => (
        <Droplet key={x} at={[x, y]} r={r} />
      ))}
      {cold &&
        !STILL &&
        BREATHS.map((delay) => {
          const timing = { dur: '4.2s', begin: `${delay}s`, repeatCount: 'indefinite' }
          return (
            <ellipse key={delay} cx="347" cy="95.6" rx="1" ry="0.7" fill="#DCE8EE" opacity={0}>
              <animate attributeName="cx" values="347;335" {...timing} />
              <animate attributeName="cy" values="95.6;91.6" {...timing} />
              <animate attributeName="rx" values="1;5" {...timing} />
              <animate attributeName="ry" values="0.7;3" {...timing} />
              <animate attributeName="opacity" values="0;0.3;0" keyTimes="0;0.2;1" {...timing} />
            </ellipse>
          )
        })}
    </g>
  )
}

// Cintilas: a luz pega numa gota da pele molhada e pisca, uma estrela de quatro pontas que abre e some. Cada uma tem
// o seu atraso no ciclo de 5 s, para não piscarem juntas.
const SPARKLE = 'M0 -1.8L0.28 -0.28L1.8 0L0.28 0.28L0 1.8L-0.28 0.28L-1.8 0L-0.28 -0.28Z'
const TORSO_SPARKLES: [number, number, number][] = [[340, 127.4, 0], [384.6, 128.4, 1.7], [357.2, 186, 3.1], [379.2, 188.2, 4.2]]
export function Sparkle({ at: [x, y], delay }: { at: Pt; delay: number }) {
  if (STILL) return null
  const timing = { keyTimes: '0;0.08;0.16;1', dur: '5s', begin: `${delay}s`, repeatCount: 'indefinite' }
  return (
    <path d={SPARKLE} fill="#FFFFFF" opacity={0} transform={`translate(${x} ${y})`}>
      <animate attributeName="opacity" values="0;0.95;0;0" {...timing} />
      <animateTransform attributeName="transform" type="scale" additive="sum" values="0.2;1;0.2;0.2" {...timing} />
    </path>
  )
}

// Anatomia do tronco por cima da pele, dentro do recorte do corpo: pescoço, ombros, clavículas, colo, esterno,
// costelas, ventre e quadril, com a luz da lanterna na borda, a água empoçada nas clavículas, as pintas, as gotas e as
// cintilas. Na moça o colo cora (mais na carícia), o ombro arrepia e avermelha
// com a água fria e a linha da poça balança na cintura; na cobra a pele fina mostra as veias, arrepia de frio e leva
// uma fita de alga grudada no quadril.
function Anatomy({ tone, flesh, lure, lantern }: { tone: string; flesh: string; lure: boolean; lantern: boolean }) {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g fill="none" strokeLinecap="round">
      <path data-r="neck.throat" stroke={flesh} strokeWidth={2.4} opacity={0.16} />
      <path data-r="neck.fold" stroke={flesh} strokeWidth={0.5} opacity={0.3} />
      <path data-r="neck.muscles" stroke={flesh} strokeWidth={0.7} />
      <path data-r="neck.light" stroke={GLOW} strokeWidth={0.6} opacity={0.2} />
      <path data-r="trapezius" stroke={flesh} strokeWidth={0.7} opacity={0.18} />
      <path data-r="acromion" stroke={flesh} strokeWidth={0.6} opacity={0.4} />
      <path data-r="clavicle.hollow" stroke={flesh} strokeWidth={1.6} opacity={0.16} />
      <path data-r="clavicle" stroke={tone} strokeWidth={0.8} opacity={0.45} />
      <path data-r="clavicle.light" stroke={GLOW} strokeWidth={0.6} opacity={0.4} />
      {/* A fúrcula fica no meio das clavículas dela, 2,2 à direita da que as outras usam. */}
      <path d={NOTCH} fill={flesh} opacity={0.3} transform="translate(2.2 0)" />
      <path d="M358.8 122Q361.8 126 364.8 122" stroke={tone} strokeWidth={0.7} opacity={0.45} />
      {/* Rubor do colo na moça, que sobe com a carícia; na cobra, um frio azulado. */}
      <ellipse cx="362" cy="140" rx="24" ry="11" fill={def.url('nure-blush')} opacity={0.7}>
        {lure && !STILL && !censored && <animate attributeName="opacity" values={CARESS.map((c) => num(0.7 + 0.3 * c.reach)).join(';')} dur="18s" repeatCount="indefinite" />}
      </ellipse>
      <path d={PECTORALS} stroke={flesh} strokeWidth={1.2} opacity={0.12} />
      <ellipse cx="362" cy="152" rx="3" ry="14" fill={flesh} opacity={0.05} />
      {!lure && <path d={VEINS} stroke="#8494B8" strokeWidth={0.5} opacity={0.32} />}
      <path data-r="ribs" stroke={flesh} strokeWidth={0.8} />
      <path data-r="obliques" stroke={flesh} strokeWidth={1.6} opacity={0.1} />
      {ABS.map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="3.4" ry="5" fill={flesh} opacity={0.04} />
      ))}
      <path d="M362 168C363 174 364 178 365 181" stroke={tone} strokeWidth={0.6} opacity={0.35} />
      {/* Umbigo: covinha suave, fenda curta com sombra em cima e luz na borda de baixo, como o da Jorōgumo. */}
      <ellipse cx="365" cy="184.4" rx="2.8" ry="3.4" fill={flesh} opacity={0.12} />
      <path d="M364.5 182.6C364 183.8 364.2 185.2 365 186C365.8 185.2 366 183.8 365.5 182.6C365.2 182.3 364.8 182.3 364.5 182.6Z" fill={shade(tone, 0.72)} opacity={0.5} />
      <path d="M363.8 186.8C364.5 187.4 365.5 187.4 366.2 186.8" stroke={GLOW} strokeWidth={0.5} opacity={0.3} />
      <circle cx="364.6" cy="185.4" r="0.35" fill="#FFFFFF" opacity={0.6} />
      <path data-r="belly.light" stroke={GLOW} strokeWidth={1.2} opacity={0.18} />
      <path data-r="belly.fold" stroke={flesh} strokeWidth={1.2} opacity={0.16} />
      <path d={HIP_BONES} stroke={flesh} strokeWidth={0.7} opacity={0.35} />
      <path d={HIP_LINES} stroke={flesh} strokeWidth={0.8} opacity={0.28} />
      {lantern && (
        <path data-r="rim" stroke={LANTERN} strokeWidth={1.6} opacity={0.25}>
          {!STILL && <animate attributeName="opacity" values="0.25;0.17;0.28;0.2;0.25" dur="1.3s" repeatCount="indefinite" />}
        </path>
      )}
      {CLAVICLE_POOLS.map(([x, y, w], k) => (
        <g key={x} data-r={k ? 'pool.far' : 'pool.near'}>
          <ellipse cx={x} cy={y} rx={w} ry="0.7" fill="#E8F4FA" opacity={0.3} />
          <ellipse cx={x - w / 3} cy={y - 0.2} rx={w / 4} ry="0.25" fill="#FFFFFF" opacity={0.7} />
        </g>
      ))}
      {!lure && GOOSEBUMPS.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="0.3" fill={tone} opacity={0.25} />)}
      {lure && !STILL && (
        <g fill={flesh} opacity={0}>
          <animate attributeName="opacity" values="0;0;0.22;0.22;0;0" keyTimes="0;0.13;0.155;0.225;0.275;1" dur="36s" repeatCount="indefinite" />
          {/* A pele avermelha de leve onde a água gelada bateu. */}
          <ellipse cx="341" cy="130" rx="8" ry="5" fill={def.url('nure-flush')} />
          {SHIVER.map(([x, y]) => (
            <circle key={`${x} ${y}`} cx={x} cy={y} r="0.22" />
          ))}
        </g>
      )}
      {MOLES.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="0.7" fill="#5A3A34" opacity={0.75} />
      ))}
      {BEADS.map(([x, y, r]) => (
        <Droplet key={`${x} ${y}`} at={[x, y]} r={r} />
      ))}
      {TORSO_SPARKLES.map(([x, y, delay]) => (
        <Sparkle key={delay} at={[x, y]} delay={delay} />
      ))}
      <path data-r="armpit.near" stroke={flesh} strokeWidth={1.1} />
      <path data-r="armpit.far" stroke={flesh} strokeWidth={1.1} />
      {lure && (
        <g>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;0 0.6;0 0" dur="2.6s" repeatCount="indefinite" />}
          <path d={MENISCUS} stroke={flesh} strokeWidth={1.4} opacity={0.18} transform="translate(0 -1.2)" />
          <path d={MENISCUS} stroke="#E8F4FA" strokeWidth={1} opacity={0.55} />
        </g>
      )}
      {!lure && (
        <g>
          <path d={KELP_HIP} stroke="#4E5A24" strokeWidth={2} />
          <path d={KELP_HIP} stroke="#7A8A3A" strokeWidth={0.6} opacity={0.7} />
          <path d={KELP_HIP_LEAVES} stroke="#4E5A24" strokeWidth={1}>
            {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;0.4 -0.3;0 0" dur="2.2s" repeatCount="indefinite" />}
          </path>
        </g>
      )}
    </g>
  )
}

// Água na pele. Na isca, aos 4,6 s do primeiro ciclo do banho a mão em concha despeja a água no ombro de cá (nure/water.ts), e dali
// sai um filete que desce pelo alto do peito, some atrás do seio e reaparece na
// cintura. Em todo estágio vivo, gotas escorrem pelo esterno (somem no vão entre os seios), pelos flancos e pelos braços.
const TRICKLE = 'M336 128C338 133 340 138 341 144C342 152 340 160 339 168C338 176 340 184 341 192'
const TRICKLE_LENGTH = 66
// Gotas que escorrem (caminho, duração em s, atraso): devagar no começo e depressa no fim, como gota que junta peso.
const ROLLS: [string, number, number][] = [
  ['M359.6 124.4C360.4 130 361.4 136 362 142C362.6 152 362.6 162 363.4 172C363.8 176 364.4 179 364.8 181.6', 7, 0],
  ['M386.8 131C388.6 140 389.4 152 388.4 164C387.6 176 386.4 188 386.6 202', 9, 2.6],
  ['M341.6 136C340.4 150 338.2 166 338.6 180C338.8 190 337.6 198 336.4 205', 8, 5.1],
  ['M371.6 127C372.6 131 373.8 134.4 375.4 137.6', 5, 1.4],
]

const drops = (list: [Pt, number][], fill: (k: number) => string) => list.map(([[dx, dy], r], k) => (
  <circle key={k} r={r} fill={fill(k)} style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
))

// A fisga do golpe do aluno, com os furos que ela deixa e os espirros; tudo apagado até o evento (NureOnna.css).
function Spear() {
  return (
    <g transform={`translate(${pt(SPEAR_AT)}) rotate(${SPEAR_TURN})`}>
      <g className="nure-spear-gash">
        {[-7.1, 0, 7.1].map((y) => (
          <g key={y}>
            <circle cx={-8} cy={y} r={1.5} fill="#2A0A10" />
            <path d={`M-8 ${y + 1}c.6 3 -.4 6 .4 9`} fill="none" stroke={BLOOD} strokeWidth={1.2} strokeLinecap="round" />
          </g>
        ))}
      </g>
      <g className="nure-spear" fill="none" strokeLinecap="round">
        <path className="nure-spear-streak" d={STREAKS} stroke="#E4EEF2" strokeWidth={1.2} />
        <path className="nure-line-taut" d={LINE_TAUT} stroke="#C8BC98" strokeWidth={0.8} />
        <path className="nure-line-slack" d={LINE_SLACK} stroke="#C8BC98" strokeWidth={0.8} />
        <path d="M-160 0l-4 -2.6M-160 0l-4 2.8" stroke="#C8BC98" strokeWidth={0.8} />
        <path d={SHAFT} fill="#B09A5E" stroke="#3C3420" strokeWidth={0.7} />
        <path d="M-158 -1.2H-42" stroke="#E4D29C" strokeWidth={0.8} opacity={0.7} />
        <path d={SHAFT_NODES} stroke="#4A4028" strokeWidth={0.9} />
        <path d={LASHING} stroke="#6A5232" strokeWidth={1.1} />
        <path d={COLLAR} fill="#2E3236" stroke="#1A1C1E" strokeWidth={0.5} />
        <g stroke="#2E3236" strokeWidth={2.2}>
          <path d={YOKE} />
          <path d={PRONGS} />
          <path className="nure-spear-bite" d={BITE} />
        </g>
        <path d="M-29 -8.2L-9 -7.8M-29 -0.7H-9M-39 -2.2H-34" stroke="#B8C4CA" strokeWidth={0.6} opacity={0.8} />
      </g>
      <g transform="translate(-8 0)">
        <Impact>
          <path className="nure-spear-jet" d="M0 0Q-14 -16 -32 -12" fill="none" stroke={BLOOD} strokeWidth={2.2} strokeLinecap="round" pathLength={1} />
          <g className="nure-hit-drops">{drops(BLOOD_IN, (k) => (k % 3 ? BLOOD : '#A8202E'))}</g>
          <g className="nure-hit-drops nure-hit-out">{drops(BLOOD_OUT, (k) => (k % 2 ? BLOOD : '#A8202E'))}</g>
        </Impact>
      </g>
    </g>
  )
}

// Clarão, anel e a água da pele que espirra no ponto do golpe (a origem), comuns à pedra e à fisga.
function Impact({ children }: { children: ReactNode }) {
  return (
    <g>
      <circle className="nure-hit-ring" r={9} fill="none" stroke="#E4EEF2" strokeWidth={1} />
      <path className="nure-hit-flash" d={STAR} fill="#FFF6E0" />
      <g className="nure-hit-drops">{drops(WET, () => '#D8ECF4')}</g>
      {children}
    </g>
  )
}

// A pedra do golpe do aluno, com o vergão que ela deixa e as lascas; tudo apagado até o evento (NureOnna.css).
function Pebble({ lure }: { lure: boolean }) {
  return (
    <g transform={`translate(${pt(PEBBLE_AT)})`}>
      <ellipse className="nure-bruise" cx={5} rx={4} ry={6} fill="#B85060" />
      <g className="nure-pebble-x" style={{ '--fall': `${lure ? 14 : 108}px` } as CSSProperties}>
        <g className="nure-pebble-y">
          <g className="nure-pebble-spin">
            <path d={PEBBLE} fill="#6E6A62" stroke="#2C2A26" strokeWidth={0.6} />
            <path d="M-12 -3C-10.2 -4.8 -6.4 -5 -4 -3.6" fill="none" stroke="#B4AEA2" strokeWidth={0.9} strokeLinecap="round" />
            <circle cx={-5.6} cy={1.8} r={0.8} fill="#4A4740" />
            <circle cx={-9.8} cy={0.8} r={0.6} fill="#4A4740" />
            <path d="M-13 2.6C-10 5 -5 5.2 -2 3" fill="none" stroke="#3C3934" strokeWidth={0.8} strokeLinecap="round" />
          </g>
        </g>
      </g>
      <Impact>
        <g className="nure-hit-drops">{drops(CHIPS, () => '#8A857A')}</g>
      </Impact>
    </g>
  )
}

// Troca de faixa para pior: uma onda grande vem da direita por cima das voltas da serpente, a crista enrola e quebra no
// peito dela. Desenhada com o pé da frente na origem, a crista enrolando para a esquerda; BREAK_AT põe o pé à direita
// dela, e a escala leva o lábio da crista até o peito.
const BREAK_AT: Pt = [440, 304]
const WAVE = 'M210 0C160 -40 96 -124 30 -134C-10 -140 -46 -124 -52 -98C-54 -88 -44 -82 -36 -86C-20 -94 -6 -80 -6 -60C-6 -36 0 -14 10 0Z'
const WAVE_FACE = 'M-6 -60C-6 -36 0 -14 10 0H64C42 -30 32 -72 30 -112C12 -114 -2 -98 -6 -60Z'
const WAVE_BARREL = 'M-36 -86C-20 -94 -6 -80 -6 -60C-14 -70 -24 -78 -36 -86Z'
const WAVE_CREST = 'M132 -78C100 -114 56 -136 14 -136C-18 -134 -42 -120 -50 -98'
const WAVE_LACE = 'M164 -40C134 -66 108 -92 80 -110M184 -18C152 -40 128 -64 104 -84M120 -22C104 -48 88 -72 66 -94M60 -16C50 -40 42 -64 40 -92'
// Gotas que a crista solta para a frente e para cima ao enrolar, no espaço da onda.
const WAVE_SPRAY = Array.from({ length: 12 }, (_, k): [Pt, number] => [[-50 + noise(k + 500) * 90, -140 + noise(k + 510) * 40], 1.2 + noise(k + 520) * 2])
// O que fica depois da quebra: a espuma que estoura no peito, a que escorre pelo corpo e o lençol que corre na rocha.
const BURST = blob([384, 168], 46, 30, 9, 0.35)
const BURST_LACE = blob([384, 168], 30, 18, 17, 0.4)
const RUNOFF = 'M350 150C352 170 348 188 352 206M366 160C368 178 366 194 370 210M384 150C386 172 384 192 388 212M400 156C402 174 400 190 404 204M414 168C416 182 414 196 418 210'
const SHEET_FOAM = blob([470, 304], 170, 12, 5, 0.25)
const BURST_DROPS = spray(14, 540, 150, 330, 90)

function Breaker() {
  return (
    <g>
      <g transform={`translate(${pt(BREAK_AT)}) scale(1.3)`}>
        <g className="nure-break">
          <path d={WAVE} fill="#2E5462" fillOpacity={0.8} />
          <path d={WAVE_FACE} fill="#5E92A4" fillOpacity={0.6} />
          <path d={WAVE_BARREL} fill="#16303A" fillOpacity={0.8} />
          <g fill="none" strokeLinecap="round">
            <path d={WAVE_LACE} stroke="#D8ECF4" strokeWidth={1.2} opacity={0.55} />
            <path d={WAVE_CREST} stroke="#9CC4D2" strokeWidth={9} opacity={0.6} />
            <path d={WAVE_CREST} stroke="#EEF6F8" strokeWidth={4} />
            <path d="M-50 -98C-52 -90 -46 -84 -38 -86" stroke="#EEF6F8" strokeWidth={3} />
          </g>
          {WAVE_SPRAY.map(([[x, y], r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill="#EEF6F8" />)}
        </g>
      </g>
      <path className="nure-break-foam" d={SHEET_FOAM} fill="#D8ECF4" opacity={0.7} />
      <g className="nure-break-burst">
        <path d={BURST} fill="#E4F0F4" opacity={0.85} />
        <path d={BURST_LACE} fill="none" stroke="#9CC4D2" strokeWidth={1.4} />
      </g>
      <path className="nure-runoff" d={RUNOFF} fill="none" stroke="#D8ECF4" strokeWidth={1.6} strokeLinecap="round" opacity={0.75} />
      <g className="nure-break-drops" transform="translate(384 168)">
        {BURST_DROPS.map(([[dx, dy], r], k) => (
          <circle key={k} r={num(r)} fill="#E4F0F4" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
        ))}
      </g>
    </g>
  )
}

// Filete do ombro molhado pelo despejo: desce do ombro até a cintura entre 4,6 e 7 s e seca até os 11 s; no segundo ciclo do banho não há despejo.
function Trickle({ flesh }: { flesh: string }) {
  if (STILL) return null
  const times = { keyTimes: '0;0.13;0.195;0.3;1', dur: '36s', repeatCount: 'indefinite' }
  const run = `${TRICKLE_LENGTH};${TRICKLE_LENGTH};0;0;0`
  return (
    <g fill="none" strokeLinecap="round" strokeDasharray={`${TRICKLE_LENGTH} ${TRICKLE_LENGTH}`}>
      <path d={TRICKLE} stroke={flesh} strokeWidth={1.8} opacity={0.14} transform="translate(0.6 0.4)">
        <animate attributeName="stroke-dashoffset" values={run} {...times} />
      </path>
      <path d={TRICKLE} stroke="#FFFFFF" strokeWidth={0.9} opacity={0.45}>
        <animate attributeName="stroke-dashoffset" values={run} {...times} />
        <animate attributeName="opacity" values="0.45;0.45;0.45;0;0" {...times} />
      </path>
    </g>
  )
}

function Rolls() {
  if (STILL) return null
  return (
    <g>
      {ROLLS.map(([path, dur, delay]) => {
        const timing = { dur: `${dur}s`, begin: `${delay}s`, repeatCount: 'indefinite' }
        return (
          <g key={path} opacity={0}>
            <animateMotion path={path} keyPoints="0;0;0.25;1;1" keyTimes="0;0.15;0.55;0.8;1" calcMode="linear" {...timing} />
            <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.15;0.75;0.8;1" {...timing} />
            <ellipse cx="0.2" cy="0.5" rx="0.8" ry="1.1" fill="#000000" opacity={0.06} />
            <ellipse rx="0.75" ry="1.05" fill="#FFFFFF" opacity={0.3} />
            <circle cx="-0.25" cy="-0.4" r="0.28" fill="#FFFFFF" opacity={0.85} />
          </g>
        )
      })}
    </g>
  )
}

// Luz da poça refletida na barriga, na isca: faixas onduladas claras logo acima da água, que correm de lado e pulsam.
// Cada onda tem 8 de comprimento, e a faixa anda uma onda por ciclo, sem emenda.
const CAUSTICS: [number, number][] = [[188.6, 0.3], [185.8, 0.2], [183, 0.12]]
const ripple = (y: number) => `M322 ${y}${'q2 -1 4 0t4 0'.repeat(10)}`
function Caustics() {
  return (
    <g fill="none" stroke="#E4F6FC" strokeWidth={0.6} strokeLinecap="round">
      {CAUSTICS.map(([y, o], k) => (
        <path key={y} d={ripple(y)} opacity={o}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values={k % 2 ? '0 0;8 0' : '0 0;-8 0'} dur={`${2.4 + k}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="opacity" values={`${o};${num(o * 0.4)};${o}`} dur={`${1.7 + k * 0.6}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}

// Seios: glândulas de Montgomery em volta da aréola (graus), gotas paradas na pele (u, v, tamanho), longe da aréola.
const GLANDS = [18, 64, 112, 158, 206, 248, 292, 334]
// Pregas finas que irradiam do mamilo pela aréola (graus), mais marcadas no frio, quando ela se contrai.
const PLEATS = Array.from({ length: 14 }, (_, i) => i * 25.7 + 9)
const pleats = ([ax, ay]: Pt) =>
  PLEATS.map((a) => {
    const r = 3.2 + 1.6 * noise(a)
    return `M${pt(add([ax, ay], polar(3, a)))}L${pt(add([ax, ay], polar(r + 1.4, a)))}`
  }).join('')
const BREAST_BEADS: [number, number, number][] = [[-6, -11, 0.9], [14, 4, 0.8], [7, 15, 0.9]]
// Seio de lá sob a carícia: a mão que sobe aperta a curva de baixo, que se dobra numa prega mais funda e numa sombra
// de onde os dedos afundam; as duas seguem quanto a mão alcança e aperta (CARESS).
function Squeeze({ p, tone }: { p: (u: number, v: number) => string; tone: string }) {
  if (STILL) return null
  const timing = { dur: '18s', repeatCount: 'indefinite' }
  return (
    <g fill="none" strokeLinecap="round">
      <path d={`M${p(14, 13)}C${p(8, 17.4)} ${p(-2, 17.6)} ${p(-8, 14.6)}`} stroke={tone} strokeWidth={1.4} opacity={0}>
        <animate attributeName="opacity" values={CARESS.map((c) => num(c.reach * (0.25 + 0.3 * c.press))).join(';')} {...timing} />
      </path>
      <path d={`M${p(16, 8)}C${p(12, 12)} ${p(6, 14)} ${p(0, 14.4)}`} stroke={tone} strokeWidth={2.6} opacity={0}>
        <animate attributeName="opacity" values={CARESS.map((c) => num(0.18 * c.press)).join(';')} {...timing} />
      </path>
    </g>
  )
}

// Gota que se forma na ponta do mamilo, pesa e cai (ciclo de 5 s, desencontrado entre os dois).
function NippleDrip({ at: [x, y], delay }: { at: Pt; delay: number }) {
  if (STILL) return null
  const times = { keyTimes: '0;0.6;0.72;1', dur: '5s', begin: `${delay}s`, repeatCount: 'indefinite' }
  return (
    <circle cx={x} cy={y + 2.4} r="0" fill="#E8F4FA" opacity={0.85}>
      <animate attributeName="r" values="0;0.9;0.9;0.7" {...times} />
      <animate attributeName="cy" values={`${num(y + 2.4)};${num(y + 3.2)};${num(y + 3.4)};${num(y + 24)}`} {...times} />
      <animate attributeName="opacity" values="0.85;0.85;0.85;0" {...times} />
    </circle>
  )
}

// Seios nus: a pele é contínua com o peito (só a forma, sem aro), o volume vem de um degradê que escurece a metade de
// baixo, do brilho no alto, do reflexo da água por baixo e da prega de baixo; cada um faz sombra no tronco. A aréola tem
// textura e glândulas, o mamilo é saliente e pinga, e a pele molhada guarda gotas. Na moça a pele cora; na cobra, fina,
// deixa ver as veias. Balançam com a respiração. Censurados, a aréola dá lugar ao biquíni na moça (Bikini) e a uma
// placa de escamas na cobra (ScaleCup), e a mão não aperta.
function Breasts({ tone, lure, teat, scale }: { tone: string; lure: boolean; teat: Teat; scale: string }) {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g className="nure-breath">
      {BUST.map(([[x, y], side], k) => {
        const p = breastAt([x, y], side)
        const at = (u: number, v: number): Pt => [x + side * u, y + v]
        const [ax, ay] = at(2, 4)
        // No frio da cobra a aréola se contrai e o mamilo fica mais saliente.
        const nip = lure ? 2.4 : 2.7
        return (
          <g key={k} className="nure-jiggle">
            {sway(k, lure, !censored)}
            <ellipse cx={x + side * 2} cy={y + 21} rx="15" ry="4.5" fill={def.url('nure-under')} />
            <path d={breast([x, y], side)} fill={def.url('nure-breast-shade')} />
            <g clipPath={def.url(`nure-bust-clip-${k}`)}>
              {/* O brilho do alto anda com o balanço da lanterna do barco (3 s), na moça. */}
              <ellipse cx={x - side * 4} cy={y - 6} rx="10" ry="8" fill={def.url('nure-highlight')} opacity={0.4}>
                {lure && !STILL && <animate attributeName="cx" values={`${x - side * 4};${x - side * 4 + 1.4};${x - side * 4}`} dur="3s" repeatCount="indefinite" />}
              </ellipse>
              {lure ? (
                <ellipse cx={at(1, -6)[0]} cy={at(1, -6)[1]} rx="11" ry="8" fill="#F2A0A4" opacity={0.12} />
              ) : (
                <path d={`M${p(-3, -15)}C${p(1, -11)} ${p(0, -7)} ${p(4, -4)}M${p(5, -14)}C${p(8, -11)} ${p(11, -9)} ${p(12, -5)}`} fill="none" stroke="#8494B8" strokeWidth={0.45} opacity={0.3} />
              )}
              <path d={`M${p(15, -8)}C${p(18.6, -1)} ${p(18.6, 8)} ${p(14, 14)}`} fill="none" stroke={tone} strokeWidth={3} opacity={0.08} />
              <path d={`M${p(-8, 16.6)}C${p(-2, 19.6)} ${p(6, 19.6)} ${p(11, 15.6)}`} fill="none" stroke="#BFE0EC" strokeWidth={1.2} opacity={0.16} />
              <ellipse cx={at(1, -10)[0]} cy={at(1, -10)[1]} rx="2.2" ry="1" fill="#FFFFFF" opacity={0.5} />
            </g>
            <path d={crease([x, y], side)} fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
            {/* Água que junta na prega de baixo e brilha num fio logo abaixo dela. */}
            <path d={`M${p(10, 17.6)}C${p(5, 21)} ${p(-3, 21)} ${p(-8, 17.8)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.4} />
            {lure && k === 1 && !censored && <Squeeze p={p} tone={tone} />}
            {censored && (lure ? <Bikini p={p} /> : <ScaleCup p={p} at={at} k={k} scale={scale} />)}
            {!censored && (
              <g>
                <ellipse cx={ax} cy={ay} rx={lure ? 9 : 8.2} ry={lure ? 8.6 : 7.8} fill={def.url('nure-areola')} />
                <ellipse cx={ax} cy={ay} rx="5.6" ry="5.4" fill="none" stroke={teat.areola[0]} strokeWidth={0.4} strokeDasharray="0.4 1.1" opacity={0.22} />
                <path d={pleats([ax, ay])} fill="none" stroke={teat.areola[0]} strokeWidth={0.25} strokeLinecap="round" opacity={lure ? 0.12 : 0.22} />
                {GLANDS.map((a) => {
                  const r = 5.6 + 2.2 * noise(a + k * 7)
                  const [gx, gy] = add([ax, ay], [r * Math.cos(rad(a)), r * 0.96 * Math.sin(rad(a))])
                  return (
                    <g key={a}>
                      <circle cx={gx} cy={gy} r={num(0.28 + 0.16 * noise(a + 3))} fill={teat.areola[0]} opacity={0.45} />
                      <circle cx={gx - 0.12} cy={gy - 0.12} r="0.14" fill="#FFFFFF" opacity={0.4} />
                    </g>
                  )
                })}
                <circle cx={ax + 0.4} cy={ay + 0.5} r={nip + 0.2} fill={teat.shadow} opacity={0.3} />
                <circle cx={ax} cy={ay} r={nip} fill={def.url('nure-nipple')} />
                <path d={`M${num(ax - 1.7)} ${num(ay + 0.8)}Q${ax} ${num(ay + 1.9)} ${num(ax + 1.7)} ${num(ay + 0.8)}`} fill="none" stroke={teat.nipple[2]} strokeWidth={0.35} opacity={0.4} />
                <circle cx={ax + 0.2} cy={ay + 0.2} r="0.35" fill={teat.nipple[2]} opacity={0.5} />
                {/* O brilho do mamilo anda com a lanterna, como o do alto do seio. */}
                <circle cx={ax - 0.8} cy={ay - 0.8} r="0.8" fill={teat.gleam} opacity={0.65}>
                  {lure && !STILL && <animate attributeName="cx" values={`${num(ax - 0.8)};${num(ax - 0.4)};${num(ax - 0.8)}`} dur="3s" repeatCount="indefinite" />}
                </circle>
                <circle cx={ax + 0.9} cy={ay - 1.1} r="0.35" fill="#FFFFFF" opacity={0.8} />
                <NippleDrip at={[ax, ay]} delay={k * 2.3} />
              </g>
            )}
            {/* Pinta de beleza na curva de cima do seio de cá, longe da aréola. */}
            {k === 0 && <circle cx={at(-8, -7)[0]} cy={at(-8, -7)[1]} r="0.55" fill="#5A3A34" opacity={0.7} />}
            <ellipse cx={x + side * 6} cy={y + 16} rx="1" ry="1.5" fill="#FFFFFF" opacity={0.55} />
            <Sparkle at={at(-6, -11)} delay={0.9 + k * 2.4} />
            {BREAST_BEADS.map(([u, v, r]) => (
              <Droplet key={`${u} ${v}`} at={at(u, v)} r={r} />
            ))}
          </g>
        )
      })}
      <path d="M362 147C362.4 153 362.4 159 362 166" fill="none" stroke={tone} strokeWidth={0.8} strokeLinecap="round" opacity={0.3} />
      {censored && lure && (
        <g fill="none" stroke={BIKINI[1]} strokeWidth={0.9} strokeLinecap="round">
          <path d="M358 169.4Q362 171.4 366 169.4" />
          <path d="M361 170.4L359 177M363 170.4L365.4 176.6" />
          <circle cx="362" cy="170.4" r="1.4" fill={BIKINI[0]} />
        </g>
      )}
    </g>
  )
}

// Biquíni de triângulo, vermelho como o pente, molhado: a taça cobre do alto do seio à prega, com um brilho e a costura
// na borda, e a alça de baixo corre para as costas. A de cima é do rig (strap, em nure/torso.ts), para acompanhar o ombro e
// o pescoço; o laço entre as duas taças fica em Breasts.
const BIKINI = ['#A8323C', '#6E1A24', '#E8828A']
function Bikini({ p }: { p: (u: number, v: number) => string }) {
  return (
    <g>
      <path d={`M${p(17, 9)}L${p(24, 8)}`} fill="none" stroke={BIKINI[1]} strokeWidth={0.9} strokeLinecap="round" />
      <path d={`M${p(3, -14)}Q${p(13, -4)} ${p(17.4, 9)}Q${p(3, 19.6)} ${p(-13, 12.4)}Q${p(-9, -3)} ${p(3, -14)}Z`} fill={BIKINI[0]} stroke={BIKINI[1]} strokeWidth={0.7} strokeLinejoin="round" />
      <path d={`M${p(3, -11)}Q${p(11, -3)} ${p(14.8, 8)}`} fill="none" stroke={BIKINI[2]} strokeWidth={0.4} strokeDasharray="0.8 0.8" opacity={0.6} />
      <path d={`M${p(-1, -6)}Q${p(-6, 0)} ${p(-7, 6)}`} fill="none" stroke={BIKINI[2]} strokeWidth={1.6} strokeLinecap="round" opacity={0.35} />
      <path d={`M${p(-11, 12.6)}Q${p(3, 18)} ${p(16, 9.4)}`} fill="none" stroke={BIKINI[1]} strokeWidth={1.4} opacity={0.4} />
    </g>
  )
}

// Placa de escamas sobre o seio da cobra, da mesma cor das do dorso, em fileiras desencontradas que acompanham a curva,
// com a borda de baixo mais clara, como a pele que vira couraça.
function ScaleCup({ p, at, k, scale }: { p: (u: number, v: number) => string; at: (u: number, v: number) => Pt; k: number; scale: string }) {
  const rows = Array.from({ length: 8 }, (_, r) => r)
  return (
    <g>
      <path d={`M${p(-13, -6)}C${p(-3, -14)} ${p(11, -12)} ${p(17, -2)}C${p(19.4, 8)} ${p(14, 16.6)} ${p(4, 18)}C${p(-6, 19)} ${p(-14, 12)} ${p(-14.6, 3)}Z`} fill={scale} stroke={shade(scale, 0.6)} strokeWidth={0.6} />
      <g fill="none" stroke="#8FB4A4" strokeWidth={0.5} strokeLinecap="round" opacity={0.55}>
        {rows.flatMap((r) =>
          Array.from({ length: 7 }, (_, c) => [-12 + c * 4.8 + (r % 2) * 2.4, -9 + r * 3.4] as Pt)
            .filter(([u, v]) => ((u - 2) / 15) ** 2 + ((v - 4) / 13) ** 2 < 0.9)
            .map(([u, v]) => {
              const [x, y] = at(u, v)
              return <path key={`${r} ${u}`} d={`M${num(x - 2.4)} ${num(y)}q2.4 2.8 4.8 0`} />
            }),
        )}
      </g>
      <path d={`M${p(-13, 12)}C${p(-4, 19)} ${p(8, 19)} ${p(15, 13)}`} fill="none" stroke={VENTRAL[k + 1]} strokeWidth={0.9} opacity={0.5} />
      <ellipse cx={at(-3, -4)[0]} cy={at(-3, -4)[1]} rx="5" ry="2.6" fill="#FFFFFF" opacity={0.12} />
    </g>
  )
}

// Poça da isca: a sombra da serpente sob a água, o reflexo dela, o cabelo boiando, as ondas em volta da cintura e a
// borda de rocha. Vai duas vezes: inteira atrás dela e, na frente, só da linha d'água para baixo.
function TidePool() {
  const def = useDef()
  const censored = useContext(Censored)
  return (
    <g>
    <g clipPath={def.url('nure-pool-clip')}>
      <path d={SUNKEN.body} fill="#0C1418" opacity={0.6} />
      <path d={SUNKEN.spots} fill="#0C1418" opacity={0.5} />
    </g>
    <path d={POOL} fill={def.url('nure-water')} />
    <g clipPath={def.url('nure-pool-clip')} opacity={0.22}>
      <g transform={MIRROR}>
        {/* O reflexo ondula: um vaivém leve de lado, somado ao espelho. */}
        {!STILL && <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0.8 0;0 0;-0.8 0;0 0" dur="4s" repeatCount="indefinite" />}
        <path data-r="body.skin" fill={LURE_SKIN} />
        <path data-r="near.skin" fill={LURE_SKIN} />
        <path data-r="far.skin" fill={LURE_SKIN} />
        {BUST.map(([c, side]) => <path key={side} d={breast(c, side)} fill={LURE_SKIN} />)}
        {BUST.map(([[x, y], side]) => <circle key={side} cx={x + side * 2} cy={y + 4} r="4" fill={censored ? BIKINI[0] : LURE_TEAT.areola[1]} opacity={0.6} />)}
        <ellipse cx="354" cy="80" rx="20" ry="24" fill="#14161C" />
        <path d="M386 90C398 120 404 160 410 196H384C380 160 376 124 372 96Z" fill="#14161C" />
      </g>
      <path d="M250 264H500M260 270H490M270 278H480" stroke="#3E5E6C" strokeWidth={1.6} strokeDasharray="14 6" />
    </g>
    <path data-r="pool.hair" fill={HAIR[1]} opacity={0.88} />
    <path data-r="pool.hair.sheen" fill="none" stroke={HAIR_SHEEN} strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
    <path d="M250 262C280 258 320 262 340 258M384 262C420 266 460 260 490 264" fill="none" stroke="#C8DCE4" strokeWidth={0.8} opacity={0.35} />
    {[0, 1, 2].map((k) => (
      <ellipse key={k} className="nure-ripple" cx="362" cy={WATERLINE + 1} rx="40" ry="5" fill="none" stroke="#C8DCE4" strokeWidth={0.8} style={{ animationDelay: `${k}s` }} />
    ))}
    <path d={POOL} fill="none" stroke="#1E1C1A" strokeWidth={7} />
    <path d={POOL} fill="none" stroke="#45413C" strokeWidth={4.4} />
    <path d={POOL} fill="none" stroke="#7A746A" strokeWidth={0.8} opacity={0.5} transform="translate(0 -1.6)" />
    </g>
  )
}
/**
 * Nure-onna da batalha, alternativa ao dragão com o mesmo contrato: cabeça e tronco de mulher nua e corpo de serpente
 * enorme, com o cabelo negro comprido sempre encharcado, em Tatami-ga-ura, no litoral de Iwami (`IwamiShore`). Acima
 * de 87,5% da vida é a isca: na poça da maré com a água pela cintura, ela lava o cabelo (despeja a água da concha da
 * mão, penteia a mecha com os dedos e a torce no punho) e chama o pescador com a mão; no ciclo seguinte brinca com a
 * água, pede segredo e aponta o bebê que deixou na rocha, para ele o segurar; a serpente é só uma sombra sob a água. Ao sair da isca a água estoura, ela sobe sobre as
 * voltas da serpente, os olhos viram fenda e o bebê vira pedra; ao voltar para a isca (o aluno erra), ela afunda de novo.
 *
 * Daí em diante ela se ergue sobre a espiral e gesticula para o aluno, e a cauda chicoteia à esquerda; no ataque a
 * língua comprida lambe o aluno enquanto as garras rasgam ou o cabelo chicoteia. A cada faixa (≤75%, ≤50%, ≤25%) ela soma
 * feridas na serpente, que sangram e empoçam, as escamas sobem pela pele, as cores se apagam; as unhas viram garra, o
 * pente cai e o flanco é arranhado (≤50%), o cabelo gruda no rosto, a mão aperta a ferida e a cabeça pende (≤25%). Toda
 * troca de faixa anima: perdendo, uma onda quebra sobre ela; curada por um erro, a água do mar sobe em volta e ela se
 * refaz. Derrotada, o tronco tomba de rosto para a rocha, a serpente se estica sem vida e o cabelo se esparrama como alga.
 *
 * O corpo é animado pelo rig (useRig, em nure/): tronco, braços, dedos, cabelo e serpente são calculados a cada quadro e
 * entregues aos traços com data-r. Golpes, ondas e sangue ficam no NureOnna.css. Censurada (censored), ela usa biquíni na
 * isca e uma placa de escamas no peito na cobra, e a mão de lá mexe no cabelo e no pente em vez de acariciar o seio.
 */
export function NureOnna({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  const reveal = useTurnOn(!lure, 2600)
  const hide = useTurnOn(lure, 2200)
  const shift = useShift(lure ? -1 : s, 1600)
  const svg = useRef<SVGSVGElement>(null)
  useRig(svg, { s, lure, caress: !censored, event })
  const skin = lure ? LURE_SKIN : SKIN[s]
  const face = lure ? LURE_FACE : { ...COLD_FACE, skin }
  // Sombras e contornos do corpo saem do próprio tom da pele, como os do rosto, e acompanham a faixa.
  const tone = shade(skin, 0.62)
  const dark = shade(skin, 0.45)
  const teat = lure ? LURE_TEAT : COLD_TEAT
  const lantern = lure || s < 3
  // Sombra macia da pele: rosada na moça, para não acinzentar; na cobra, o tom frio de sempre.
  const flesh = lure ? '#C98A80' : tone
  // Na fúria a serpente toma as mãos: unhas em garra, membrana, nadadeira e escamas.
  const limbs: LimbLook = {
    skin, tone, flesh, glow: lantern ? LANTERN : MOON,
    nail: s < 2 ? '#F2DEDA' : '#2A3A34',
    scale: lure || s < 1 ? undefined : DORSAL[s],
    vein: lure ? undefined : '#8494B8',
    blush: lure ? '#F29A9E' : undefined,
  }
  const farLimbs = { ...limbs, glow: MOON }
  // O recuo do golpe é a metade com a pedra do que com a fisga.
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s`, '--jolt': s >= 2 ? 1 : 0.5 } as CSSProperties
  const fighting = !lure || hide
  const classes = ['nure', `s${s}`, lure ? 'lure' : '', s === 4 ? 'dead' : '', reveal ? 'reveal' : '', hide ? 'hide' : '', shift && !reveal && !hide ? `shift-${shift.dir}` : '']

  return (
    <Censored.Provider value={censored}>
      <DefsScope.Provider value={scope}>
        <svg ref={svg} className={classes.join(' ')} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Nure-onna com ${hp} de ${max} pontos de vida`}>
          <defs>
            <radialGradient id={def.id('nure-areola')} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={teat.areola[0]} stopOpacity="0.92" />
              <stop offset="55%" stopColor={teat.areola[1]} stopOpacity="0.82" />
              <stop offset="82%" stopColor={teat.areola[2]} stopOpacity="0.48" />
              <stop offset="100%" stopColor={teat.areola[3]} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={def.id('nure-nipple')} cx="42%" cy="38%" r="55%">
              <stop offset="0%" stopColor={teat.nipple[0]} />
              <stop offset="55%" stopColor={teat.nipple[1]} />
              <stop offset="100%" stopColor={teat.nipple[2]} />
            </radialGradient>
            <linearGradient id={def.id('nure-breast-shade')} x1="0" y1="0" x2="0" y2="1">
              <stop offset=".45" stopColor={tone} stopOpacity={0} />
              <stop offset="1" stopColor={tone} stopOpacity={0.3} />
            </linearGradient>
            <radialGradient id={def.id('nure-under')}>
              <stop offset="0" stopColor={tone} stopOpacity={0.3} />
              <stop offset="1" stopColor={tone} stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('nure-flush')}>
              <stop offset="0" stopColor="#F2A0A4" stopOpacity={0.35} />
              <stop offset="1" stopColor="#F2A0A4" stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('nure-blush')}>
              <stop offset="0" stopColor={lure ? '#F2A0A4' : '#8C9CBC'} stopOpacity={lure ? 0.28 : 0.2} />
              <stop offset="1" stopColor={lure ? '#F2A0A4' : '#8C9CBC'} stopOpacity={0} />
            </radialGradient>
            <radialGradient id={def.id('nure-highlight')}>
              <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </radialGradient>
            <linearGradient id={def.id('nure-skin')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={tone} stopOpacity={0.24} />
              <stop offset=".4" stopColor={tone} stopOpacity={0} />
              <stop offset=".8" stopColor={tone} stopOpacity={0.06} />
              <stop offset="1" stopColor={dark} stopOpacity={0.3} />
            </linearGradient>
            {/* A raiz da língua some no escuro da boca. */}
            {[['nure-tongue', '#1E070D', '#B83048'], ['nure-tongue-light', '#1E070D', '#E8788A']].map(([id, root, tip]) => (
              <linearGradient key={id} id={def.id(id)} gradientUnits="userSpaceOnUse" x1="351" y1="0" x2="344" y2="0">
                <stop offset="0" stopColor={root} />
                <stop offset="1" stopColor={tip} />
              </linearGradient>
            ))}
            <linearGradient id={def.id('nure-neck')} gradientUnits="userSpaceOnUse" x1="0" y1="98" x2="0" y2="134">
              <stop offset="0" stopColor={tone} stopOpacity={0.28} />
              <stop offset="1" stopColor={tone} stopOpacity={0} />
            </linearGradient>
            <linearGradient id={def.id('nure-scale-gloss')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#B8E0D0" stopOpacity={0.22} />
              <stop offset=".5" stopColor="#B8E0D0" stopOpacity={0} />
              <stop offset="1" stopColor="#000000" stopOpacity={0.35} />
            </linearGradient>
            <linearGradient id={def.id('nure-water')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3E5E6C" stopOpacity={0.82} />
              <stop offset="1" stopColor="#1A2C34" stopOpacity={0.95} />
            </linearGradient>
            <radialGradient id={def.id('nure-swell')}>
              <stop offset="0" stopColor="#9FD6E4" stopOpacity={0.6} />
              <stop offset=".6" stopColor="#5AA0B8" stopOpacity={0.25} />
              <stop offset="1" stopColor="#5AA0B8" stopOpacity={0} />
            </radialGradient>
            <filter id={def.id('nure-soft')} x="-40%" y="-80%" width="180%" height="260%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            {BUST.map(([c, side], k) => <clipPath key={side} id={def.id(`nure-bust-clip-${k}`)}><path d={breast(c, side)} /></clipPath>)}
            <clipPath id={def.id('nure-pool-clip')}><path d={POOL} /></clipPath>
            <clipPath id={def.id('nure-below')}><rect x="0" y={WATERLINE - 1} width="680" height="80" /></clipPath>
          </defs>

          <IwamiShore s={s} lure={lure} event={event} />
          <ellipse className="nure-shadow" cx="440" cy="302" rx={lure ? 0 : 170} ry="7" fill="#0E1416" opacity={0.45} filter={def.url('nure-soft')} />
          {!lure && s === 4 && <ellipse className="nure-pool" cx="420" cy="302" rx="150" ry="6" fill={BLOOD} opacity={0.75} />}
          {!lure && WOUNDS.slice(0, s).flatMap((w) => w.ends).map(([x], k) => (
            <ellipse key={k} className="nure-pool" cx={x} cy="301" rx={5 + (s - Math.floor(k / 2)) * 3} ry={1.6} fill={BLOOD} opacity={0.8} />
          ))}

          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
            <g className="nure-pose">
              {fighting && (
                <g className="nure-coils">
                  <g className="nure-tail"><Coil id="coil.back" s={s} /></g>
                  {s < 4 && <Barnacles />}
                  <Coil id="coil.front" s={s} />
                  {s < 4 && (
                    <g fill="none" strokeLinecap="round">
                      <path d={KELP_COIL} stroke="#4E5A24" strokeWidth={3.4} />
                      <path d={KELP_COIL} stroke="#7A8A3A" strokeWidth={1} opacity={0.7} />
                    </g>
                  )}
                  {!lure && WOUNDS.slice(0, s).map((w, k) => (
                    <g key={k} className="nure-wound" fill="none" strokeLinecap="round" strokeLinejoin="round">
                      <path d={w.d} stroke="#2A0A10" strokeWidth={3} />
                      <path d={w.d} stroke="#C8384A" strokeWidth={1.2} />
                      {w.ends.map(([x, y]) => <path key={x} className="nure-ooze" d={`M${x} ${y}c1 4 0 8 1 12`} stroke={BLOOD} strokeWidth={2} />)}
                    </g>
                  ))}
                </g>
              )}

              <g className="nure-pool-water"><TidePool /></g>
              <g className="nure-lift">
                <g className="nure-upper" data-r="torso">
                  <HairMass id="hair.back" />
                  {!lure && s < 4 && (
                    <g className="nure-kelp" stroke="#3A441A" strokeLinecap="round" strokeLinejoin="round">
                      <path data-r="hair.kelp.leaves" fill="#5E6C2C" strokeWidth={0.5} />
                      <path data-r="hair.kelp" fill="none" stroke="#4E5A24" strokeWidth={3} />
                      <path data-r="hair.kelp" fill="none" stroke="#7A8A3A" strokeWidth={0.9} opacity={0.75} />
                    </g>
                  )}
                  <ArmArt id="far" look={farLimbs} />
                  <path data-r="drip.far" fill="#D8ECF4" opacity={0.85} />
                  {!lure && <HairMass id="hair.far" />}
                  {/* Braço de cá atrás do tronco: o ombro encaixa por trás do seio. */}
                  <ArmArt id="near" look={limbs} />
                  <path data-r="shoulder.near" fill={skin} />
                  <path data-r="neck" fill={skin} stroke={tone} strokeWidth={0.6} strokeOpacity={0.5} />
                  {/* Seios saem do contorno das costelas: o traço fica só onde o seio passa da borda do tronco. */}
                  {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill={skin} stroke={tone} strokeWidth={0.7} strokeOpacity={0.6}>{sway(k, lure, !censored)}</path>)}
                  <path data-r="body.skin" fill={skin} />
                  <path data-r="body.edge" fill="none" stroke={tone} strokeWidth={0.7} strokeOpacity={0.6} />
                  {/* Sombra das laterais só no tronco, antes dos seios: por cima deles ela marcava o contorno do tronco como uma
                      faixa transparente. */}
                  <path data-r="body.skin" fill={def.url('nure-skin')} />
                  {fighting && <Hips s={s} />}
                  {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill={skin}>{sway(k, lure, !censored)}</path>)}
                  {/* Aqui e não nas defs: o recorte balança com os seios, e o balanço vem da classe do evento no grupo acima. */}
                  <clipPath id={def.id('nure-body-clip')}><path data-r="body.skin" /><path data-r="neck" />{BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)}>{sway(k, lure, !censored)}</path>)}</clipPath>
                  <g clipPath={def.url('nure-body-clip')}>
                    {/* A sombra do rosto desce pelo pescoço até o colo, sem emenda entre os dois. */}
                    <rect x="310" y="90" width="100" height="46" fill={def.url('nure-neck')} />
                    <g className="nure-head" data-r="head"><g transform={`${HEAD} ${FACE_FIT}`} opacity={0.5}><JawShade look={NURE_FACE} color={flesh} id={def.id('nure-jaw')} /></g></g>
                    <path d={WAIST_SHADE} fill={dark} opacity={0.12} />
                    <Anatomy tone={tone} flesh={flesh} lure={lure} lantern={lantern} />
                    {lure && <Trickle flesh={flesh} />}
                    {lure && <Caustics />}
                    {s < 4 && <Rolls />}
                    {lure && censored && (
                      <g fill="none" strokeLinecap="round">
                        <path data-r="strap" stroke={flesh} strokeWidth={2} opacity={0.3} transform="translate(0.7 0.5)" />
                        <path data-r="strap" stroke={BIKINI[1]} strokeWidth={1.3} />
                        <path data-r="strap" stroke={BIKINI[0]} strokeWidth={0.7} />
                      </g>
                    )}
                    <Breasts tone={tone} lure={lure} teat={teat} scale={DORSAL[s]} />
                    <path className="nure-wet" d={STREAMS} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.2} />
                    {!lure && s >= 2 && (
                      <g className="nure-scratch">
                        <path d={SCRATCH} fill="none" stroke="#7A1A26" strokeWidth={1.4} strokeLinecap="round" />
                        <path d="M343 190c0 4 1 7 0 10M346 187c1 4 0 7 1 10" fill="none" stroke={BLOOD} strokeWidth={1} strokeLinecap="round" opacity={0.8} />
                      </g>
                    )}
                  </g>

                  {/* Mecha de lá na isca: na frente do tronco e do braço, mas atrás do seio (a máscara o recorta onde ele estiver)
                      e do antebraço, que vem depois. */}
                  {lure && (
                    <g mask={def.url('nure-lock-mask')}>
                      <mask id={def.id('nure-lock-mask')} maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="330">
                        <rect width="680" height="330" fill="#FFFFFF" />
                        {BUST.map(([c, side], k) => <path key={side} className="nure-jiggle" d={breast(c, side)} fill="#000000">{sway(k, lure, !censored)}</path>)}
                      </mask>
                      <HairMass id="hair.far" />
                    </g>
                  )}
                  <g className="nure-head" data-r="head">
                    <g transform={HEAD}>
                      <Face look={NURE_FACE} palette={face} expression={lure ? 'sultry' : MOOD[s]} slit={!lure} id="nure-face" />
                      {lure && (
                        <g>
                          <g data-r="face.wash"><Face look={NURE_FACE} palette={face} expression="closed" id="nure-wash" /></g>
                          <g data-r="face.sly"><Face look={NURE_FACE} palette={face} expression="bite" id="nure-sly" /></g>
                          {/* O pedido é do gesto das duas mãos abertas, que sem censura a de lá não faz. */}
                          {censored && <g data-r="face.plea"><Face look={NURE_FACE} palette={face} expression="plea" id="nure-plea" /></g>}
                        </g>
                      )}
                      {!lure && s < 4 && (
                        <g>
                          <g className="face-react face-hurt"><Face look={NURE_FACE} palette={face} expression="pain" slit id="nure-hurt" /></g>
                          <g className="face-react face-shout"><Face look={NURE_FACE} palette={face} expression="shout" slit id="nure-shout" /></g>
                        </g>
                      )}
                      <FaceWet lure={lure} cold={!lure && s < 4} />
                      {!lure && s >= 2 && <FaceScales s={s} />}
                      <Crown flesh={flesh} />
                      <Fringe spent={!lure && s >= 3} />
                      {(lure || s < 2) && (
                        <g data-r="comb"><g transform="translate(1.4 3.5) rotate(38 372 50) translate(2 4)">
                          <path d={KUSHI} fill="#8A4A1E" stroke="#4A240A" strokeWidth={0.5} />
                          <path d={KUSHI_TEETH} stroke="#6A3412" strokeWidth={0.7} strokeLinecap="round" />
                          <path d="M362 50C368 46 374 46 379 48" fill="none" stroke="#E0A060" strokeWidth={0.6} opacity={0.6} />
                        </g></g>
                      )}
                    </g>
                  </g>

                  {/* Por cima da cabeça e dos seios: a mão de lá acerta o pente, encosta no queixo ou acaricia o seio. */}
                  <ForearmArt id="far" look={farLimbs} />
                  <HandArt id="far.hand" look={farLimbs} />
                  <HairMass id="hair.near" />
                  {/* Antebraço e mão de cá por cima da mecha que eles penteiam, seguram e torcem. */}
                  <ForearmArt id="near" look={limbs} />
                  {lure && (
                    <g fill="none" stroke={WATER_TINT} strokeLinecap="round">
                      <path data-r="water.wring" strokeWidth={1.1} />
                      <path data-r="water.wring.drops" fill={WATER_TINT} stroke="none" />
                    </g>
                  )}
                  <HandArt id="near.hand" look={limbs} />
                  {!lure && s === 3 && <path data-r="blood.near" fill={BLOOD} opacity={0.9} />}
                  <path data-r="drip.near" fill="#D8ECF4" opacity={0.85} />
                  {lure && (
                    <g fill="none" stroke={WATER_TINT} strokeLinecap="round">
                      <path data-r="water.cup" fill="#CFE6F2" stroke="none" />
                      <path data-r="water.cup.glint" stroke="#FFFFFF" strokeWidth={0.6} />
                      <path data-r="water.film" stroke="#FFFFFF" strokeWidth={0.5} strokeDasharray="2 3" />
                      <path data-r="water.pour" strokeWidth={0.8} />
                      <path data-r="water.sift" strokeWidth={0.7} />
                      <path data-r="water.sift.drops" fill={WATER_TINT} stroke="none" />
                      <path data-r="water.wake" strokeWidth={0.8} />
                      <path data-r="water.splash" fill={WATER_TINT} stroke="none" />
                      <path data-r="water.fling" fill={WATER_TINT} stroke="none" />
                      <path data-r="water.rings" strokeWidth={0.6} />
                    </g>
                  )}

                  {!lure && s < 4 && (
                    <g data-r="tongue" fill="none" strokeLinecap="round">
                      <path className="nure-tongue" d={tongue(s)} stroke={def.url('nure-tongue')} strokeWidth={3.6} pathLength={100} />
                      <path className="nure-tongue" d={tongue(s)} stroke={def.url('nure-tongue-light')} strokeWidth={1} pathLength={100} />
                    </g>
                  )}

                  {s < 4 && <circle className="nure-drop" cx={CHIN[0]} cy={CHIN[1]} r="1" fill="#D8ECF4" style={{ '--fall': `${(lure ? 192 : 300) - CHIN[1]}px` } as CSSProperties} />}
                  {/* Aqui dentro a pedra e a fisga acompanham o balanço, o recuo e a subida da poça. */}
                  {s < 4 && (s >= 2 ? <Spear /> : <Pebble lure={lure} />)}
                </g>
              </g>

              <g className="nure-pool-water" clipPath={def.url('nure-below')}><TidePool /></g>
            </g>
          </g>

          {/* O pente que cai na rocha a 50%. */}
          {!lure && s >= 2 && (
            <g className="nure-kushi" style={{ '--from': '-230px -230px', '--turn': '-200deg' } as CSSProperties}>
              <g transform="translate(232 250) rotate(8 370 50)">
                <path d={KUSHI} fill="#6A3A18" stroke="#3A1C08" strokeWidth={0.5} />
                <path d={KUSHI_TEETH} stroke="#4A2410" strokeWidth={0.7} strokeLinecap="round" />
              </g>
            </g>
          )}

          {(reveal || hide) && (
            <g className="nure-splash">
              {Array.from({ length: 14 }, (_, k) => {
                const a = -160 + k * 10 + (noise(k + 30) - 0.5) * 8
                const [dx, dy] = polar(60 + noise(k + 40) * 70, a)
                return <circle key={k} cx="362" cy={WATERLINE} r={2 + noise(k + 50) * 2.4} fill="#D8ECF4" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
              })}
              <path className="nure-column" d="M330 258C334 220 344 180 362 150C380 180 390 220 394 258Z" fill="#C8E2EC" opacity={0.6} />
            </g>
          )}
          {shift && !reveal && !hide && (
            <g key={shift.n}>
              {shift.dir === 'worse' ? (
                <Breaker />
              ) : (
                <g className="nure-heal">
                  <ellipse cx="420" cy="270" rx="170" ry="60" fill={def.url('nure-swell')} />
                  <ellipse cx="362" cy="200" rx="60" ry="12" fill="none" stroke="#C8ECF4" strokeWidth={1.2} />
                  <ellipse cx="362" cy="200" rx="90" ry="18" fill="none" stroke="#C8ECF4" strokeWidth={0.8} />
                </g>
              )}
            </g>
          )}
        </svg>
      </DefsScope.Provider>
    </Censored.Provider>
  )
}
