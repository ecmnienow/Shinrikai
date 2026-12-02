import { useRef, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, curveOf, fringe, furStrokes, ik, num, pathOf, polar, pt, STILL, type Pt, type Shape } from './art'
import { stageOf, type DragonEvent } from './Dragon'

// Pelagem mesclada (cinza-acastanhada), barriga clara e pernas escuras; tudo desbota a cada faixa.
const FUR = ['#7E6449', '#776047', '#6E5A46', '#625446', '#574D45']
const SHADE = ['#5C4835', '#574533', '#524434', '#4B4237', '#443D36']
const BELLY = ['#D6C09A', '#CDB894', '#C0AE91', '#B1A38D', '#A19787']
const LEAF = ['#5E9B3C', '#6E9A3A', '#A39A3C', '#A6743A', '#8A6234']
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.1, 1.4, 1.9, 2.8, 2.8]
const DARK = '#2B221C'
const FAR_DARK = '#1E1814'
const EDGE = '#3A2E25'
const BLOOD = '#7E1F19'

// Corpo em pé, de perfil para a esquerda: peito, pança redonda à frente, garupa e dorso.
const TORSO: Shape = {
  start: [322, 138],
  segs: [
    [[300, 140], [282, 152], [276, 172]],
    [[268, 192], [256, 214], [260, 238]],
    [[264, 266], [292, 288], [328, 289]],
    [[362, 290], [394, 272], [402, 244]],
    [[408, 214], [402, 178], [386, 156]],
    [[372, 140], [346, 134], [322, 138]],
  ],
}
const torso = (k: number) => curveOf(TORSO, k)
const TORSO_PATH = pathOf(TORSO)
const BELLY_PATH = 'M280 166 C264 188 254 216 259 244 C264 272 292 290 326 288 C304 266 294 240 294 212 C294 192 290 176 280 166Z'
// Faixa escura dos ombros, típica do tanuki.
const SHOULDER = 'M300 146 C318 140 346 140 372 146 C384 150 392 160 396 172 C380 164 360 160 336 162 C320 163 308 160 300 146Z'
// Cabeça larga e redonda, focinho curto e fino.
const HEAD = 'M256 114 C256 109 260 106 266 105 C274 102 282 94 290 87 C300 79 316 76 330 80 C346 85 356 98 356 114 C356 128 350 138 340 144 C328 150 310 150 298 144 C288 139 280 132 272 127 C266 124 260 122 257 119 C255.5 117.5 255.5 115.5 256 114Z'
// Máscara: envolve o olho e desce pela bochecha, como a costeleta escura do tanuki.
const MASK = 'M268 110 C276 101 290 97 302 100 C312 103 318 112 318 122 C318 134 312 144 302 146 C294 147 288 140 284 133 C278 127 270 120 268 110Z'
const BROW = 'M270 104 C278 96 292 91 305 92 C312 93 314 97 309 100 C298 97 286 99 274 105Z'
const MUZZLE = 'M257 117 C266 123 276 128 286 134 C290 137 292 140 290 142 C278 138 266 130 258 122Z'
const BRIDGE = 'M257 110 C267 103 278 98 289 95 C283 100 272 104 261 111Z'
const EAR = 'M320 86 C318 76 322 68 330 66 C338 66 343 74 342 88Z'
const EAR_INNER = 'M324 85 C323 78 326 72 331 71 C336 72 338 78 337 86Z'
const FAR_EAR = 'M302 88 C301 80 304 73 311 72 C317 73 320 80 318 90Z'
const LEAF_PATH = 'M0 0 C-11 -10 -13 -25 -4 -37 C9 -27 10 -10 0 0Z'
const LEAF_VEINS = 'M0 2 Q-3 -16 -4 -35 M-2 -10 l-6 -5 M-2 -10 l5 -6 M-3 -20 l-6 -5 M-3 -20 l5 -5 M-4 -28 l-4 -3 M-4 -28 l4 -4'
// Cauda grossa e felpuda, com anéis escuros e a ponta preta.
const TAIL: Shape = {
  start: [386, 246],
  segs: [
    [[414, 238], [448, 246], [468, 264]],
    [[484, 279], [488, 296], [475, 300]],
    [[460, 304], [444, 294], [430, 288]],
    [[414, 282], [398, 282], [384, 276]],
  ],
}
const TAIL_PATH = pathOf(TAIL)
const TAIL_TIP = 'M452 256 C468 266 484 280 484 292 C484 300 478 302 470 300 C474 292 466 276 452 256Z'
// Tokkuri (garrafa de saquê) pendurada pelo gargalo na pata de trás; o cordão passa pela mão.
const BOTTLE = 'M414 236 L426 236 L425 246 C442 254 448 274 440 288 C434 298 406 298 400 288 C392 274 398 254 415 246Z'
// Kasa (chapéu de palha) nas costas, preso por um cordão no peito; rasgado a partir de 50%.
const HAT = 'M0 -64 A52 64 0 1 1 0 64 A52 64 0 1 1 0 -64Z'
const HAT_TORN = 'M0 -64 A52 64 0 0 1 45 -32 L32 -22 L43 -10 L31 3 L51 13 A52 64 0 0 1 0 64 A52 64 0 1 1 0 -64Z'
const HAT_WEAVE = [0.3, 0.55, 0.8].map((k) => `M0 ${-64 * k} A${52 * k} ${64 * k} 0 1 1 0 ${64 * k} A${52 * k} ${64 * k} 0 1 1 0 ${-64 * k}`).join('') +
  Array.from({ length: 16 }, (_, i) => `M0 0 L${(52 * Math.cos((i * Math.PI) / 8)).toFixed(1)} ${(64 * Math.sin((i * Math.PI) / 8)).toFixed(1)}`).join('')

// Segmento de membro: cápsula de a até b, com raio r1 na raiz e r2 na ponta.
const capsule = (a: Pt, b: Pt, r1: number, r2: number) => {
  const d = angleOf(a, b)
  return `M${pt(add(a, polar(r1, d - 90)))}L${pt(add(b, polar(r2, d - 90)))}A${r2} ${r2} 0 0 1 ${pt(add(b, polar(r2, d + 90)))}` +
    `L${pt(add(a, polar(r1, d + 90)))}A${r1} ${r1} 0 0 1 ${pt(add(a, polar(r1, d - 90)))}Z`
}
const ellipse = (cx: number, cy: number, rx: number, ry: number): Shape => {
  const k = 0.5523
  return {
    start: [cx + rx, cy],
    segs: [
      [[cx + rx, cy + ry * k], [cx + rx * k, cy + ry], [cx, cy + ry]],
      [[cx - rx * k, cy + ry], [cx - rx, cy + ry * k], [cx - rx, cy]],
      [[cx - rx, cy - ry * k], [cx - rx * k, cy - ry], [cx, cy - ry]],
      [[cx + rx * k, cy - ry], [cx + rx, cy - ry * k], [cx + rx, cy]],
    ],
  }
}

// Perna: quadril (no meio da coxa), joelho e tornozelo; a coxa é a garupa dobrada e cobre o alto da canela.
const HIP: Pt = [360, 250]
const KNEE: Pt = [340, 274]
const ANKLE: Pt = [342, 294]
const THIGH_LEN = Math.hypot(KNEE[0] - HIP[0], KNEE[1] - HIP[1])
const SHIN_LEN = Math.hypot(ANKLE[0] - KNEE[0], ANKLE[1] - KNEE[1])
const THIGH = ellipse(358, 262, 30, 26)
const THIGH_PATH = pathOf(THIGH)
const SHIN = capsule(KNEE, ANKLE, 9, 7.5)
const FOOT = 'M347 288 C338 286 320 289 311 292 C304 294.5 304 300.5 312 300.5 L347 300.5 C352 300 352 292 347 288Z'
const TOES = 'M308 293.5 q2 3 1 7 M315 292 q2 4 1 8.5 M323 291.5 q1.5 4 .5 8.5'
// A perna de lá fica um pouco atrás e acima, na sombra do corpo.
const FAR_LEG = 'translate(26 -2)'
// Braço que bate na pança (hara-tsuzumi): ombro, cotovelo e pulso, desenhado no instante da batida.
const ARM_JOINTS: Pt[] = [[306, 164], [286, 200], [268, 224]]
const UPPER_ARM = capsule(ARM_JOINTS[0], ARM_JOINTS[1], 11, 8.5)
const FOREARM = capsule(ARM_JOINTS[1], ARM_JOINTS[2], 8.5, 6.5)
const PAW = capsule(ARM_JOINTS[2], [259, 233], 7.5, 6.5)
// Braço de lá, que leva a garrafa: ombro, cotovelo e mão.
const FAR_ARM_JOINTS: Pt[] = [[370, 168], [392, 200], [413, 226]]
const FAR_UPPER = capsule(FAR_ARM_JOINTS[0], FAR_ARM_JOINTS[1], 10, 7.5)
const FAR_FOREARM = capsule(FAR_ARM_JOINTS[1], FAR_ARM_JOINTS[2], 7.5, 6)

const join = (...parts: { band: string; wisps: string }[]) => ({ band: parts.map((p) => p.band).join(''), wisps: parts.map((p) => p.wisps).join('') })
const TORSO_FUR = furStrokes(256, 136, 410, 292, 6, (x) => 90 + (x - 330) * 0.5, 4)
const HEAD_FUR = furStrokes(254, 76, 358, 152, 4.5, (x, y) => (y > 124 ? 75 : 10 + (x - 256) * 0.3), 5)
const TAIL_FUR = furStrokes(384, 238, 488, 304, 5, (x) => 15 + (x - 384) * 0.4, 6)
const THIGH_FUR = furStrokes(326, 234, 390, 290, 5, (x) => 80 + (x - 364) * 0.8, 7)
const BACK_FRINGE = fringe([torso(3), torso(4), torso(5)], 26, 5, 1, -1, 90)
const CHEST_FRINGE = fringe([torso(0)], 7, 4, 1, 1, 95)
const BELLY_FRINGE = fringe([torso(1), torso(2)], 16, 3, 1, 1, 93)
const TAIL_FRINGE = join(fringe([curveOf(TAIL, 0)], 12, 6, -1, 1, 99), fringe([curveOf(TAIL, 2)], 8, 4, -1, -1, 98))
const THIGH_FRINGE = fringe([curveOf(THIGH, 0), curveOf(THIGH, 1)], 14, 4, -1, 1, 91)
// Bochechas fofas do tanuki, que se abrem para trás e para baixo do rosto.
const CHEEK = join(
  fringe([[[356, 110], [357, 126], [350, 139], [338, 147]]], 7, 10, -1, 1, 97),
  fringe([[[338, 147], [322, 154], [304, 151], [290, 142]]], 9, 9, -1, -1, 96),
)

/**
 * Passeio: anda WALK px para a esquerda, para tocando a pança, vira, volta ao ponto de partida, para e vira de novo.
 * Cada passo dura STEP s; na pisada (60% do passo) o pé recua na mesma velocidade em que o corpo avança, por isso
 * fica plantado no chão. Começo e fim de cada trecho aceleram e freiam juntos, corpo e passada.
 */
const STEP = 0.55
const WALK_TIME = STEP * 5
const STAND = 2.5
const TURN = 0.4
const WALK = 90
const HALF = WALK_TIME + STAND + TURN
const PERIOD = HALF * 2
const RAMP = 0.45
const FRAMES = 226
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
const STRIDE = (WALK / FULL) * STEP * 0.6

type Gait = { x: number; down: number; face: number; legs: number[][] }
const STILL_LEGS = [[0, 0, 0], [0, 0, 0]]
// Pernas na derrota: viradas para cima, com o joelho dobrado.
const DEAD_LEGS = [[85, -30, 20], [70, -25, 20]]

// Ângulos (quadril, joelho, tornozelo) para o pé avançado forward px, erguido lift px e inclinado toe graus.
function legAngles(forward: number, lift: number, toe: number, down: number) {
  const foot: Pt = [ANKLE[0] - forward, ANKLE[1] - lift - down]
  const knee = ik(HIP, foot, THIGH_LEN, SHIN_LEN, 1)
  const hip = angleOf(HIP, knee) - angleOf(HIP, KNEE)
  const shin = angleOf(knee, foot) - angleOf(KNEE, ANKLE)
  return [hip, shin - hip, toe - shin]
}

function gaitAt(t: number): Gait {
  const back = t >= HALF
  const w = back ? t - HALF : t
  const face = back ? -1 : 1
  const home = back ? -WALK : 0
  if (w >= WALK_TIME) {
    const turning = Math.max(0, (w - WALK_TIME - STAND) / TURN)
    // Vira num pulinho: no alto ele já está do outro lado, sem passar pelo perfil achatado.
    return { x: home - face * WALK, down: -8 * Math.sin(Math.PI * Math.min(1, turning)), face: turning < 0.5 ? face : -face, legs: STILL_LEGS }
  }
  const r = ramp(w)
  const phase = (w / STEP + 0.3) % 1
  const legs = [phase, (phase + 0.5) % 1].map((p) => {
    if (p < 0.6) return legAngles(r * STRIDE * (0.5 - p / 0.6), 0, 0, 0)
    const q = (p - 0.6) / 0.4
    return legAngles(r * STRIDE * (-0.5 + (1 - Math.cos(Math.PI * q)) / 2), r * 7 * Math.sin(Math.PI * q), r * -14 * Math.sin(Math.PI * q), 0)
  })
  const down = r * 1.5 * (1 + Math.cos(4 * Math.PI * (phase - 0.05))) / 2
  return { x: home - (face * WALK * travelled(w)) / FULL, down, face, legs }
}

const GAIT = Array.from({ length: FRAMES + 1 }, (_, i) => gaitAt((i * PERIOD) / FRAMES))
const track = (f: (g: Gait) => string) => GAIT.map(f).join(';')
const MOVE = track((g) => `${num(g.x)} ${num(g.down)}`)
const FACE = track((g) => `${num(g.face)} 1`)
const LEG_JOINTS = [HIP, KNEE, ANKLE]
const LEG_TRACKS = [0, 1].map((leg) => LEG_JOINTS.map((at, j) => track((g) => `${num(g.legs[leg][j])} ${pt(at)}`)))

// Grupo com transformação animada pelo relógio do passeio (SMIL) ou parada no valor dado. O espelhamento (scale)
// troca de lado de uma vez (discrete): interpolado, o corpo afinava até virar uma folha de papel.
function Track({ type, value, values, children }: { type: 'translate' | 'scale' | 'rotate'; value: string; values?: string; children: ReactNode }) {
  return (
    <g transform={`${type}(${value})`}>
      {values && <animateTransform attributeName="transform" type={type} values={values} dur={`${PERIOD}s`} repeatCount="indefinite" calcMode={type === 'scale' ? 'discrete' : undefined} />}
      {children}
    </g>
  )
}

/**
 * Bake-danuki da batalha, alternativa ao dragão com o mesmo contrato: tanuki metamorfo em pé, com a folha da
 * transformação na cabeça, kasa nas costas e tokkuri na pata. Membros articulados (quadril, joelho e tornozelo;
 * ombro, cotovelo e pulso): passeia de um lado a outro com os pés plantados a cada passo (SMIL, calculado aqui)
 * enquanto toca a pança como tambor (hara-tsuzumi, CSS) e abana a cauda. A cada faixa: arranhões na pança (≤75%),
 * chapéu rasgado, garrafa rachada, sangue e folha murchando (≤50%), olho fechando, orelhas baixas e para de andar
 * onde estava (≤25%); derrotado, a transformação se desfaz numa nuvem, a folha cai, a garrafa rola e ele fica de
 * barriga para cima com as patas no ar (tanuki-neiri).
 */
export function BakeDanuki({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const fur = FUR[s]
  const shade = SHADE[s]
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties
  // Cansado, para onde o relógio do passeio o deixou (e virado para onde estava).
  const svg = useRef<SVGSVGElement>(null)
  const stopped = useRef<Gait | null>(null)
  const walking = s < 3 && !STILL
  if (s < 3) stopped.current = null
  else if (stopped.current === null) {
    const g = gaitAt(STILL ? 0 : (svg.current?.getCurrentTime() ?? 0) % PERIOD)
    stopped.current = { ...g, down: 0, face: g.face < 0 ? -1 : 1, legs: STILL_LEGS }
  }
  const still = stopped.current ?? gaitAt(0)
  const legs = s === 4 ? DEAD_LEGS : still.legs
  const face = (children: ReactNode) => <Track type="scale" value={`${still.face} 1`} values={walking ? FACE : undefined}>{children}</Track>

  const leg = (k: number, fill: string, foot: string) => {
    const joint = (j: number, children: ReactNode) => (
      <Track type="rotate" value={`${num(legs[k][j])} ${pt(LEG_JOINTS[j])}`} values={walking ? LEG_TRACKS[k][j] : undefined}>{children}</Track>
    )
    return joint(0, (
      <>
        {joint(1, (
          <>
            <path d={SHIN} fill={foot} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
            <path d={SHIN} fill="url(#bake-limb)" />
            {joint(2, (
              <>
                <path d={FOOT} fill={foot} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.6} />
                <path d={FOOT} fill="url(#bake-limb)" />
                <path d={TOES} fill="none" stroke="#000000" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
              </>
            ))}
          </>
        ))}
        <path d={THIGH_FRINGE.band} fill={fill} />
        <path d={THIGH_FRINGE.wisps} fill="none" stroke={fill} strokeWidth={0.7} strokeLinecap="round" />
        <path d={THIGH_PATH} fill={fill} />
        <g clipPath="url(#bake-thigh-clip)">
          <path d={THIGH_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.6} opacity={0.4} />
          <path d={THIGH_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.6} opacity={0.25} />
          <rect x="326" y="234" width="64" height="56" fill="url(#bake-haunch)" />
        </g>
        <path d="M330 256 C338 240 356 234 374 238" fill="none" stroke={DARK} strokeWidth={1.1} strokeLinecap="round" opacity={0.3} />
      </>
    ))
  }
  const hat = (
    <>
      <path d={s < 2 ? HAT : HAT_TORN} fill="url(#bake-hat)" stroke="#6E5530" strokeWidth={1} />
      <path d={s < 2 ? HAT : HAT_TORN} fill="none" stroke="#6E4E24" strokeWidth={7} opacity={0.3} clipPath="url(#bake-hat-clip)" />
      <path d={HAT_WEAVE} fill="none" stroke="#7A5E32" strokeWidth={0.7} opacity={0.55} clipPath="url(#bake-hat-clip)" />
      <path d={s < 2 ? HAT : HAT_TORN} fill="url(#bake-hat-shade)" />
      <circle r="6" fill="url(#bake-hat)" stroke="#6E5530" strokeWidth={0.8} />
      {s >= 1 && <path d="M-30 30 l8 6 l-3 7 l9 4" fill="none" stroke="#5A4426" strokeWidth={1.2} />}
    </>
  )
  // O rótulo desvira junto com o corpo, para o kanji nunca aparecer espelhado.
  const bottle = (
    <>
      <path d={BOTTLE} fill="#E0D0B0" stroke="#5E4530" strokeWidth={0.9} />
      <g clipPath="url(#bake-bottle-clip)">
        <path d="M396 236 H446 V258 Q432 264 420 258 Q408 252 396 260Z" fill="#5B3A24" />
        <rect x="396" y="236" width="52" height="62" fill="url(#bake-bottle)" />
      </g>
      <g transform="translate(420 278)">
        {face(<text y="5" fontSize="15" textAnchor="middle" fill="#3A2A1C" fontFamily="serif">酒</text>)}
      </g>
      {s >= 2 && <path d="M432 256 l-5 9 l4 4 l-6 10 M427 265 l-6 2" fill="none" stroke="#3A2A1C" strokeWidth={0.9} />}
    </>
  )

  return (
    <svg ref={svg} className={`bake ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Bake-danuki com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="bake-body-form" cx=".38" cy=".35" r=".75">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#1A120D" stopOpacity={0.45} />
        </radialGradient>
        <radialGradient id="bake-belly-form" cx=".3" cy=".4" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset=".6" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#3B2A1C" stopOpacity={0.3} />
        </radialGradient>
        <radialGradient id="bake-head-form" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.25} />
          <stop offset=".55" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#1A120D" stopOpacity={0.4} />
        </radialGradient>
        <radialGradient id="bake-iris" cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#E0A85A" />
          <stop offset=".6" stopColor="#8A5420" />
          <stop offset="1" stopColor="#3A2210" />
        </radialGradient>
        <linearGradient id="bake-bottle" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#2A1C10" stopOpacity={0.35} />
        </linearGradient>
        <radialGradient id="bake-hat" cx=".4" cy=".4" r=".7">
          <stop offset="0" stopColor="#E3C887" />
          <stop offset="1" stopColor="#A9874A" />
        </radialGradient>
        <linearGradient id="bake-hat-shade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.3} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#3B2A14" stopOpacity={0.4} />
        </linearGradient>
        <linearGradient id="bake-limb" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </linearGradient>
        <radialGradient id="bake-haunch" cx=".4" cy=".3" r=".7">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.18} />
          <stop offset=".6" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#1A120D" stopOpacity={0.3} />
        </radialGradient>
        <radialGradient id="bake-smoke">
          <stop offset="0" stopColor="#F2EEE8" stopOpacity={0.95} />
          <stop offset=".6" stopColor="#D8D2CA" stopOpacity={0.6} />
          <stop offset="1" stopColor="#D8D2CA" stopOpacity={0} />
        </radialGradient>
        <filter id="bake-soft-shadow" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id="bake-torso-clip"><path d={TORSO_PATH} /></clipPath>
        <clipPath id="bake-tail-clip"><path d={TAIL_PATH} /></clipPath>
        <clipPath id="bake-thigh-clip"><path d={THIGH_PATH} /></clipPath>
        <clipPath id="bake-head-clip"><path d={HEAD} /></clipPath>
        <clipPath id="bake-bottle-clip"><path d={BOTTLE} /></clipPath>
        <clipPath id="bake-hat-clip"><path d={s < 2 ? HAT : HAT_TORN} /></clipPath>
      </defs>

      <path d="M54 300 H646" stroke="currentColor" strokeWidth={1} opacity={0.16} />

      <Track type="translate" value={`${num(still.x)} 0`} values={walking ? MOVE : undefined}>
        <g transform="translate(340 0)">
          {face(
            <g transform="translate(-340 0)">
              <ellipse cx={s === 4 ? 360 : 352} cy="300" rx={s === 4 ? 130 : 90} ry="6" fill="#161313" opacity={0.3} filter="url(#bake-soft-shadow)" />
              {s === 4 && <g className="bake-roll" style={{ '--fx': '78px' } as CSSProperties}><g transform="translate(330 296) scale(1 .22)">{hat}</g></g>}

              <g key={event?.id} className={event?.kind}>
                <g className="bake-pose">
                  <g className="bake-tail">
                    <path d={TAIL_FRINGE.band} fill={fur} />
                    <path d={TAIL_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.8} strokeLinecap="round" />
                    <path d={TAIL_PATH} fill={fur} />
                    <g clipPath="url(#bake-tail-clip)">
                      <path d={TAIL_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.6} opacity={0.4} />
                      <path d={TAIL_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.6} opacity={0.3} />
                      <path d="M418 240 C412 256 412 272 418 286 L430 288 C424 272 424 256 430 241Z M440 244 C434 258 434 276 442 293 L452 296 C446 280 446 262 452 250Z" fill={DARK} opacity={0.45} />
                      <path d={TAIL_TIP} fill={DARK} opacity={0.9} />
                      <rect x="384" y="236" width="106" height="70" fill="url(#bake-hat-shade)" opacity={0.7} />
                    </g>
                  </g>

                  {s < 4 && <g transform="translate(408 176) rotate(18)">{hat}</g>}

                  <g transform={FAR_LEG}>{leg(1, shade, FAR_DARK)}</g>
                  <g className="bake-far-arm">
                    <path d={FAR_UPPER} fill={FAR_DARK} />
                    <path d={FAR_FOREARM} fill={FAR_DARK} />
                    {s < 4 && (
                      <g className="bake-sway">
                        <path d="M413 228 L420 237" stroke="#C3352B" strokeWidth={1.4} />
                        {bottle}
                        {s >= 2 && <path className="bake-drip" d="M425 283 q2 4 0 6 q-2 -2 0 -6Z" fill="#E8DFC8" />}
                      </g>
                    )}
                    <circle cx={FAR_ARM_JOINTS[2][0]} cy={FAR_ARM_JOINTS[2][1]} r="6.5" fill={FAR_DARK} />
                  </g>

                  <g className="bake-bob">
                    <path d={TORSO_PATH} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                    <g clipPath="url(#bake-torso-clip)">
                      <path d={SHOULDER} fill={DARK} opacity={0.75} />
                      <path d={TORSO_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.6} opacity={0.4} />
                      <path d={TORSO_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.6} opacity={0.3} />
                      <g className="bake-belly">
                        <path d={BELLY_PATH} fill={BELLY[s]} />
                        <path d={BELLY_PATH} fill="url(#bake-belly-form)" />
                      </g>
                      <rect x="250" y="130" width="165" height="165" fill="url(#bake-body-form)" />
                    </g>
                    <path d={BACK_FRINGE.band} fill={fur} />
                    <path d={BACK_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.7} strokeLinecap="round" />
                    <path d={CHEST_FRINGE.band} fill={BELLY[s]} />
                    <path d={BELLY_FRINGE.band} fill={BELLY[s]} />
                    <path d={BELLY_FRINGE.wisps} fill="none" stroke={BELLY[s]} strokeWidth={0.6} strokeLinecap="round" />
                    <path d="M306 146 Q330 162 374 150" fill="none" stroke="#C3352B" strokeWidth={1.6} />

                    {s >= 1 && <path d="M270 240 Q278 250 282 264 M279 238 Q287 248 291 261 M288 238 Q295 247 298 258" fill="none" stroke="#6E1A15" strokeWidth={1.4} strokeLinecap="round" />}
                    {s >= 2 && <path d="M282 264 Q284 272 281 277 Q279 271 282 264Z M298 258 Q300 265 297 269 Q295 264 298 258Z" fill={BLOOD} />}
                    {s >= 3 && <ellipse cx="304" cy="222" rx="12" ry="9" fill="#4A2A3A" opacity={0.35} />}

                    <g className="bake-head" style={{ transform: s === 3 ? 'rotate(-8deg)' : undefined }}>
                      <g transform={s >= 3 ? 'rotate(28 312 92)' : undefined}>
                        <path d={FAR_EAR} fill={shade} stroke={DARK} strokeWidth={1.4} />
                      </g>
                      <path d={HEAD} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                      <g clipPath="url(#bake-head-clip)">
                        <path d={HEAD_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.5} opacity={0.35} />
                        <path d={HEAD_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.5} opacity={0.35} />
                        <path d={BROW} fill={BELLY[s]} opacity={0.9} />
                        <path d={MUZZLE} fill={BELLY[s]} opacity={0.85} />
                        <path d={BRIDGE} fill={DARK} opacity={0.55} />
                        <path d={MASK} fill={DARK} />
                        <path d={MASK} fill="none" stroke={DARK} strokeWidth={4} strokeLinejoin="round" opacity={0.35} />
                        <rect x="254" y="76" width="104" height="76" fill="url(#bake-head-form)" />
                      </g>
                      <path d={CHEEK.band} fill={BELLY[s]} />
                      <path d={CHEEK.wisps} fill="none" stroke={BELLY[s]} strokeWidth={0.8} strokeLinecap="round" />
                      <path d={CHEEK.band} fill="url(#bake-head-form)" />
                      <g transform={s >= 3 ? 'rotate(30 336 90)' : undefined}>
                        <path d={EAR} fill={fur} stroke={DARK} strokeWidth={1.6} />
                        <path d={EAR_INNER} fill={BELLY[s]} opacity={0.8} />
                        {s >= 2 && <path d="M336 72 l4 3 l-3 2Z" fill={BLOOD} />}
                      </g>

                      {s < 3 && (
                        <g>
                          <ellipse cx="292" cy="110" rx="4.6" ry="4" fill="url(#bake-iris)" />
                          <circle cx="291.5" cy="110" r="2" fill="#0D0907" />
                          <circle cx="290.4" cy="108.6" r="0.9" fill="#FFFFFF" />
                        </g>
                      )}
                      {s === 3 && (
                        <g>
                          <path d="M287.4 110.4 Q292 111.4 296.6 112.6 Q292 115.6 287.4 110.4Z" fill="url(#bake-iris)" />
                          <path d="M286.6 110 Q292 110.6 297.4 113" fill="none" stroke="#0D0907" strokeWidth={1.2} strokeLinecap="round" />
                        </g>
                      )}
                      {s === 4 && <path d="M288 107 l8 7 M296 107 l-8 7" stroke="#0D0907" strokeWidth={1.3} strokeLinecap="round" />}

                      <path d="M253 111 Q257 107 262 110 Q263.5 115 259 118 Q254 118.5 253 114Z" fill="#120D0B" />
                      <path d="M254.5 110.4 Q256.5 109 258.5 110" fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.4} />
                      <path d={s >= 3 ? 'M260 119 Q264 125 272 127 Q279 128 285 131' : 'M260 119 Q264 125 272 127 Q280 129 286 125'} fill="none" stroke="#1A120D" strokeWidth={1.1} strokeLinecap="round" />
                      <path d="M270 119 Q256 115 242 115 M271 122 Q258 125 245 130 M272 124 Q262 131 252 138" fill="none" stroke="#E4D8C4" strokeWidth={0.45} opacity={0.8} />
                      {s >= 2 && <path d="M306 124 Q309 131 306 138 Q303 131 306 124Z" fill={BLOOD} />}
                      {s === 4 && <path d="M266 126 Q264 134 269 136 Q273 133 271 127Z" fill="#C9828C" stroke="#8F5960" strokeWidth={0.5} />}

                      {s < 4 && (
                        <g transform={`translate(318 82) rotate(${s >= 2 ? -70 : -22})`}>
                          <g className="bake-leaf">
                            <path d={LEAF_PATH} fill={LEAF[s]} stroke="#2F4A1E" strokeWidth={0.7} />
                            <path d={LEAF_VEINS} fill="none" stroke="#2F4A1E" strokeWidth={0.6} opacity={0.6} />
                          </g>
                        </g>
                      )}
                    </g>
                  </g>

                  {leg(0, fur, DARK)}

                  <g className="bake-arm">
                    <path d={UPPER_ARM} fill={DARK} stroke="#000000" strokeWidth={0.6} strokeOpacity={0.4} />
                    <path d={UPPER_ARM} fill="url(#bake-limb)" />
                    <path d="M300 166 Q293 182 291 196 M308 172 Q302 186 296 198" fill="none" stroke="#B9A58A" strokeWidth={0.6} opacity={0.35} />
                    <g className="bake-elbow">
                      <path d={FOREARM} fill={DARK} stroke="#000000" strokeWidth={0.6} strokeOpacity={0.4} />
                      <path d={FOREARM} fill="url(#bake-limb)" />
                      <g className="bake-paw">
                        <path d={PAW} fill={DARK} stroke="#000000" strokeWidth={0.6} strokeOpacity={0.4} />
                        <path d="M254 229 q-1 3 1 5.5 M258 234 q-1 3 1.5 5 M263 236 q0 3 2.5 4" fill="none" stroke="#000000" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
                      </g>
                    </g>
                  </g>
                  {s < 4 && <path className="bake-pon" d="M244 210 q-7 10 0 20 M234 202 q-11 18 0 36" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" />}
                </g>
              </g>

              {s === 4 && (
                <g>
                  <ellipse cx="116" cy="299" rx="22" ry="3" fill="#E8DFC8" opacity={0.6} />
                  <g className="bake-roll" style={{ '--fx': '280px' } as CSSProperties}>
                    <g transform="translate(140 276) rotate(-96) translate(-420 -266)">{bottle}</g>
                  </g>
                  <g className="bake-leaf-fall">
                    <g transform="translate(500 296) rotate(80)">
                      <path d={LEAF_PATH} fill={LEAF[4]} stroke="#2F4A1E" strokeWidth={0.7} />
                    </g>
                  </g>
                  {[[318, 140, 34], [290, 170, 26], [352, 120, 28], [336, 196, 30], [300, 110, 22]].map(([x, y, r], i) => (
                    <circle key={i} className="bake-poof" cx={x} cy={y} r={r} fill="url(#bake-smoke)" style={{ animationDelay: `${i * 0.06}s` }} />
                  ))}
                </g>
              )}
            </g>,
          )}
        </g>
      </Track>
    </svg>
  )
}
