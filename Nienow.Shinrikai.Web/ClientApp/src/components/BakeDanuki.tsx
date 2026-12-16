import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { angleOf, capsule, curveOf, DefsScope, ellipse, fringe, furStrokes, ik, num, pathOf, pt, scoped, STILL, useDef, useScope, type Pt, type Shape } from './art'
import { stageOf, type DragonEvent } from './Dragon'
import { Shojoji } from './Shojoji'

// Pelagem mesclada (cinza-acastanhada), barriga clara e pernas escuras; tudo desbota a cada faixa.
const FUR = ['#7E6449', '#776047', '#6E5A46', '#625446', '#574D45']
const SHADE = ['#5C4835', '#574533', '#524434', '#4B4237', '#443D36']
const BELLY = ['#D6C09A', '#CDB894', '#C0AE91', '#B1A38D', '#A19787']
const SCROTUM = ['#A6846A', '#A08068', '#957A66', '#887264', '#7A6A60']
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

// Kintama: o escroto enorme do tanuki das lendas e das estátuas de Shigaraki (o "kintama de oito tatames" das
// canções), que nos ukiyo-e ele estica como capa, rede ou guarda-chuva. Nasce entre as coxas, sob a pança, desce para a
// frente e pousa no chão, achatado pelo peso; peludo como o resto. Balança a cada batida e incha no ataque.
// De perfil, como o corpo: a gota que desce da virilha (atrás da coxa de cá) por baixo da pança, que cobre o alto dela,
// e se esparrama no chão à frente das patas de trás. A bolsa de lá fica atrás da de cá, só com a borda de cima e de trás
// à mostra. A pele, mais clara e rosada que o pelo, aparece onde estica.
const KINTAMA: Shape = {
  start: [340, 270],
  segs: [
    [[344, 276], [340, 284], [330, 290]],
    [[322, 298], [316, 302], [298, 302]],
    [[276, 302], [244, 302], [237, 290]],
    [[231, 276], [242, 260], [262, 257]],
    [[286, 254], [312, 262], [326, 266]],
    [[332, 265], [337, 266], [340, 270]],
  ],
}
const KINTAMA_PATH = pathOf(KINTAMA)
const KINTAMA_SKIN = 'M240 289C241 276 250 266 264 263C254 269 247 278 245 292Z'
const KINTAMA_FUR = furStrokes(230, 252, 348, 302, 5.5, (x) => 100 + (x - 290) * 0.7, 8)
const KINTAMA_FRINGE = fringe([curveOf(KINTAMA, 1), curveOf(KINTAMA, 2), curveOf(KINTAMA, 3)], 14, 2.6, -1, 1, 89)
// Prepúcio: o "feijãozinho" peludo na virilha, na raiz do kintama, com a ponta rosada. Fica sempre desenhado, mas em pé
// a perna de cá o cobre; só aparece na derrota, com as pernas no ar e a bolsa tombada, deixando claro o que ela é.
const SHEATH = 'M296 284C298 280 306 279 314 281C318 282 319 286 315 288C308 290 300 290 297 288C295 287 295 285 296 284Z'
const SHEATH_TIP = 'M296.4 284.6C297.6 283 300 283 300.6 285C300.6 287 298 287.6 296.8 286.6Z'

// Isca: a chaleira do Bunbuku chagama (Morin-ji, em Tatebayashi). Na lenda, um tanuki virou chaleira de ferro e foi
// parar no templo; quando o monge a pôs no fogo, ela criou cabeça, cauda e pernas e saiu correndo. Aqui ela esquenta
// no fogareiro de barro (shichirin) no meio do pátio: corpo de ferro com os grãos de granizo (arare), a aba (hane), as
// alças com as argolas (kan), a tampa com a folha da transformação no puxador e o vapor subindo; de vez em quando a
// ponta da cauda escapa por trás.
const KETTLE_DOME = 'M302 255C302 238 318 227 338 227C358 227 374 238 374 255Z'
const KETTLE_BELLY = 'M307 258C309 268 322 274 338 274C354 274 367 268 369 258Z'
const KETTLE_LID = 'M323 229C325 222.6 351 222.6 353 229Z'
const ARARE = Array.from({ length: 4 }, (_, r) => Array.from({ length: 12 }, (_, c): Pt => [303 + c * 6.4 + (r % 2) * 3.2, 235 + r * 5])).flat()
const BRAZIER = 'M298 271H378L370 301H306Z'
const BRAZIER_BANDS = 'M299.6 277H376.4M302.6 294H373.4'
const GRILL = 'M330 283V295M335 283V295M340 283V295M345 283V295'
const PEEK = 'M368 262C378 254 392 254 399 260C404 265 400 272 391 271C384 270 376 269 370 267Z'
const PEEK_TIP = 'M392 256C398 258 403 263 401 268C399 271 394 271 391 271C395 266 395 261 392 256Z'
// Pernas que brotam da chaleira (wake): da borda de baixo até o chão, quando ela salta do fogo.
const SPROUT_LEGS = [316, 330, 348, 361].map((x): [string, string] => [capsule([x, 266], [x - 2, 282], 4.2, 3.4), `M${x - 9} 280C${x - 9} 284 ${x + 2} 284.5 ${x + 2} 282C${x + 2} 279 ${x - 6} 278 ${x - 9} 280Z`])
const SMOKE_PUFFS = [[284, 270, 34], [252, 256, 26], [316, 248, 30], [270, 232, 24], [300, 286, 22], [236, 282, 20], [330, 276, 24]]

type KettleEntry = 'still' | 'wake' | 'sleep'
/**
 * A chaleira no fogo. No golpe ela tine e treme; no ataque a tampa pula com um jato de vapor. Ao sair da isca (wake)
 * ela sacode, salta do fogo criando cabeça, pernas e cauda, pousa no chão e some numa nuvem, de onde sai o
 * bake-danuki (o fogareiro se apaga depois); curado de volta (sleep), ela volta ao fogo dentro da nuvem.
 */
function Kettle({ entry, event }: { entry: KettleEntry; event: DragonEvent | null }) {
  const def = useDef()
  return (
    <g className={`bake-kettle ${entry}`}>
      <g className="bake-brazier">
        <ellipse cx="338" cy="301" rx="56" ry="5" fill="#161313" opacity={0.35} filter={def.url('bake-soft-shadow')} />
        <ellipse cx="338" cy="262" rx="70" ry="30" fill={def.url('bake-ember-glow')} className="bake-coal" />
        <path d={BRAZIER} fill={def.url('bake-clay')} stroke="#3A2416" strokeWidth={0.9} />
        <path d={BRAZIER_BANDS} stroke="#2A2420" strokeWidth={2.2} />
        <path d={BRAZIER_BANDS} stroke="#8A8A86" strokeWidth={0.5} opacity={0.6} transform="translate(0 -0.8)" />
        <path d="M327 282H349V296H327Z" fill="#2A140C" />
        <path className="bake-coal" d="M328 290Q334 285 338 289Q343 284 348 290V296H328Z" fill="#F07A2A" />
        <path d={GRILL} stroke="#1A1210" strokeWidth={1.4} />
        <ellipse cx="338" cy="271" rx="40" ry="4" fill="#2A140C" />
        <ellipse className="bake-coal" cx="338" cy="271" rx="30" ry="2.6" fill="#E85A1E" opacity={0.85} />
      </g>
      <g className="bake-pot">
        <g key={event?.id} className={event ? `kettle-${event.kind}` : undefined}>
          <g className="bake-kettle-body">
            {entry === 'still' && (
              <g className="bake-peek">
                <path d={PEEK} fill={FUR[0]} stroke={EDGE} strokeWidth={0.6} />
                <path d={PEEK_TIP} fill={DARK} />
                <path d="M378 258C376 262 377 266 380 269M386 256C384 261 385 266 388 270" fill="none" stroke={DARK} strokeWidth={2.4} opacity={0.4} />
              </g>
            )}
            {entry !== 'still' && (
              <g className="bake-sprout" style={{ transformOrigin: '0% 50%' }}>
                <g transform="translate(368 254) scale(.5) translate(-386 -262)">
                  <path d={TAIL_PATH} fill={FUR[0]} />
                  <g clipPath={def.url('bake-tail-clip')}>
                    <path d="M418 240 C412 256 412 272 418 286 L430 288 C424 272 424 256 430 241Z M440 244 C434 258 434 276 442 293 L452 296 C446 280 446 262 452 250Z" fill={DARK} opacity={0.45} />
                    <path d={TAIL_TIP} fill={DARK} opacity={0.9} />
                  </g>
                </g>
              </g>
            )}
            {entry !== 'still' && SPROUT_LEGS.map(([leg, foot], k) => (
              <g key={k} className="bake-sprout" style={{ transformOrigin: '50% 0%' }}>
                <path d={leg} fill={DARK} />
                <path d={foot} fill={DARK} />
              </g>
            ))}
            <path d={KETTLE_BELLY} fill={def.url('bake-iron')} stroke="#0E0C0B" strokeWidth={0.8} />
            <path d={KETTLE_DOME} fill={def.url('bake-iron')} stroke="#0E0C0B" strokeWidth={0.8} />
            <g clipPath={def.url('bake-dome-clip')}>
              {ARARE.map(([x, y], k) => (
                <g key={k}>
                  <circle cx={num(x)} cy={y} r="1.3" fill="#3E3A36" />
                  <circle cx={num(x - 0.4)} cy={y - 0.5} r="0.5" fill="#8A8480" opacity={0.6} />
                </g>
              ))}
              <path d="M310 246C314 236 324 230 336 229" fill="none" stroke="#B8B0A8" strokeWidth={2} strokeLinecap="round" opacity={0.25} />
            </g>
            <ellipse cx="338" cy="256" rx="43" ry="5" fill="#2A2624" stroke="#0E0C0B" strokeWidth={0.8} />
            <path d="M296 256C310 252 366 252 380 256" fill="none" stroke="#8A8480" strokeWidth={0.7} opacity={0.5} />
            <ellipse cx="338" cy="263" rx="30" ry="3" fill="#000000" opacity={0.25} />
            {[306, 370].map((x) => (
              <g key={x}>
                <path d={`M${x - 4} 238h8v6h-8Z`} fill="#24201E" stroke="#0E0C0B" strokeWidth={0.5} />
                <circle cx={x + (x < 338 ? -5 : 5)} cy="244" r="5.4" fill="none" stroke="#1A1716" strokeWidth={1.8} />
                <circle cx={x + (x < 338 ? -5 : 5)} cy="244" r="5.4" fill="none" stroke="#6E6862" strokeWidth={0.5} strokeDasharray="4 8" />
              </g>
            ))}
            <ellipse cx="338" cy="229" rx="16" ry="3.4" fill="#141110" />
            <g className="bake-lid">
              <path d={KETTLE_LID} fill={def.url('bake-iron')} stroke="#0E0C0B" strokeWidth={0.7} />
              <path d="M327 227C332 225 344 225 349 227" fill="none" stroke="#8A8480" strokeWidth={0.6} opacity={0.5} />
              <circle cx="338" cy="221" r="3.4" fill="#2A2624" stroke="#0E0C0B" strokeWidth={0.6} />
              <g transform="translate(339 220) rotate(24)">
                <g className="bake-leaf">
                  <path d={LEAF_PATH} fill={LEAF[0]} stroke="#2F4A1E" strokeWidth={0.7} transform="scale(.7)" />
                  <path d={LEAF_VEINS} fill="none" stroke="#2F4A1E" strokeWidth={0.6} opacity={0.6} transform="scale(.7)" />
                </g>
              </g>
            </g>
            {entry !== 'still' && (
              <g className="bake-sprout" style={{ transformOrigin: '100% 60%' }}>
                <g transform="translate(310 246) scale(.48) translate(-350 -122)">
                  <path d={FAR_EAR} fill={SHADE[0]} stroke={DARK} strokeWidth={1.4} />
                  <path d={HEAD} fill={FUR[0]} stroke={EDGE} strokeWidth={0.8} />
                  <g clipPath={def.url('bake-head-clip')}>
                    <path d={BROW} fill={BELLY[0]} opacity={0.9} />
                    <path d={MUZZLE} fill={BELLY[0]} opacity={0.85} />
                    <path d={MASK} fill={DARK} />
                  </g>
                  <path d={EAR} fill={FUR[0]} stroke={DARK} strokeWidth={1.6} />
                  <path d={EAR_INNER} fill={BELLY[0]} opacity={0.8} />
                  <ellipse cx="292" cy="110" rx="5" ry="5" fill="#F4EEE2" />
                  <circle cx="291" cy="110" r="2.6" fill="#0D0907" />
                  <path d="M253 111 Q257 107 262 110 Q263.5 115 259 118 Q254 118.5 253 114Z" fill="#120D0B" />
                  <path d="M262 122 Q270 132 282 126" fill="#5A1E1A" stroke="#1A120D" strokeWidth={1.2} />
                </g>
              </g>
            )}
            {[0, 1, 2].map((i) => (
              <path key={i} className="bake-steam" d={`M${332 + i * 6} 222q-5 -8 0 -16q5 -8 0 -16`} fill="none" stroke="#E8E4EC" strokeWidth={1.6} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />
            ))}
          </g>
        </g>
      </g>
      {entry !== 'still' && SMOKE_PUFFS.map(([x, y, r], i) => (
        <circle key={i} className="bake-burst" cx={x + (entry === 'sleep' ? 54 : 0)} cy={y} r={r} fill={def.url('bake-smoke')} style={{ '--i': i } as CSSProperties} />
      ))}
    </g>
  )
}

// Liga ao virar on e desliga ms depois: a transição de entrada ou saída da isca acontece uma vez.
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
const DEAD_LEGS = [[100, -16, -70], [84, -10, -60]]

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
 * onde estava (≤25%); derrotado, dá a última batida, tão forte que a pança ressoa (como o chefe dos tanuki do
 * Shōjō-ji), a transformação se desfaz numa nuvem, a folha cai, a garrafa rola e ele tomba de barriga para cima com as
 * patas no ar e o kintama caído de lado (tanuki-neiri). Anda pelo jardim do Shōjō-ji (Shojoji); acima de LURE da vida
 * é a isca, a chaleira do Bunbuku chagama (Kettle), e ao sair dela ele surge da nuvem no ponto de partida do passeio,
 * que só começa depois (o relógio SMIL volta a zero e fica parado até lá).
 */
const LURE = 0.875
const REVEAL_MS = 2400
const ARRIVE_MS = 1650
const HIDE_MS = 1200

export function BakeDanuki({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = max > 0 && hp / max > LURE
  const reveal = useTurnOn(!lure, REVEAL_MS)
  const hide = useTurnOn(lure, HIDE_MS)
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

  const leg = (k: number, fill: string, foot: string) => {
    const joint = (j: number, children: ReactNode) => (
      <Track type="rotate" value={`${num(legs[k][j])} ${pt(LEG_JOINTS[j])}`} values={walking ? LEG_TRACKS[k][j] : undefined}>{children}</Track>
    )
    return joint(0, (
      <>
        {joint(1, (
          <>
            <path d={SHIN} fill={foot} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
            <path d={SHIN} fill={def.url('bake-limb')} />
            {joint(2, (
              <>
                <path d={FOOT} fill={foot} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.6} />
                <path d={FOOT} fill={def.url('bake-limb')} />
                <path d={TOES} fill="none" stroke="#000000" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
              </>
            ))}
          </>
        ))}
        <path d={THIGH_FRINGE.band} fill={fill} />
        <path d={THIGH_FRINGE.wisps} fill="none" stroke={fill} strokeWidth={0.7} strokeLinecap="round" />
        <path d={THIGH_PATH} fill={fill} />
        <g clipPath={def.url('bake-thigh-clip')}>
          <path d={THIGH_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.6} opacity={0.4} />
          <path d={THIGH_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.6} opacity={0.25} />
          <rect x="326" y="234" width="64" height="56" fill={def.url('bake-haunch')} />
        </g>
        <path d="M330 256 C338 240 356 234 374 238" fill="none" stroke={DARK} strokeWidth={1.1} strokeLinecap="round" opacity={0.3} />
      </>
    ))
  }
  const hat = (
    <>
      <path d={s < 2 ? HAT : HAT_TORN} fill={def.url('bake-hat')} stroke="#6E5530" strokeWidth={1} />
      <path d={s < 2 ? HAT : HAT_TORN} fill="none" stroke="#6E4E24" strokeWidth={7} opacity={0.3} clipPath={def.url('bake-hat-clip')} />
      <path d={HAT_WEAVE} fill="none" stroke="#7A5E32" strokeWidth={0.7} opacity={0.55} clipPath={def.url('bake-hat-clip')} />
      <path d={s < 2 ? HAT : HAT_TORN} fill={def.url('bake-hat-shade')} />
      <circle r="6" fill={def.url('bake-hat')} stroke="#6E5530" strokeWidth={0.8} />
      {s >= 1 && <path d="M-30 30 l8 6 l-3 7 l9 4" fill="none" stroke="#5A4426" strokeWidth={1.2} />}
    </>
  )
  // O rótulo desvira junto com o corpo, para o kanji nunca aparecer espelhado.
  const bottle = (
    <>
      <path d={BOTTLE} fill="#E0D0B0" stroke="#5E4530" strokeWidth={0.9} />
      <g clipPath={def.url('bake-bottle-clip')}>
        <path d="M396 236 H446 V258 Q432 264 420 258 Q408 252 396 260Z" fill="#5B3A24" />
        <rect x="396" y="236" width="52" height="62" fill={def.url('bake-bottle')} />
      </g>
      <g transform="translate(420 278)">
        {face(<text y="5" fontSize="15" textAnchor="middle" fill="#3A2A1C" fontFamily="serif">酒</text>)}
      </g>
      {s >= 2 && <path d="M432 256 l-5 9 l4 4 l-6 10 M427 265 l-6 2" fill="none" stroke="#3A2A1C" strokeWidth={0.9} />}
    </>
  )

  return (
    <DefsScope.Provider value={scope}>
      <svg ref={svg} className={`bake ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img"
        aria-label={lure ? `Chaleira esquentando no fogareiro do templo, com ${hp} de ${max} pontos de vida` : `Bake-danuki com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('bake-body-form')} cx=".38" cy=".35" r=".75">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#1A120D" stopOpacity={0.45} />
          </radialGradient>
          <radialGradient id={def.id('bake-belly-form')} cx=".3" cy=".4" r=".8">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
            <stop offset=".6" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#3B2A1C" stopOpacity={0.3} />
          </radialGradient>
          <radialGradient id={def.id('bake-head-form')} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.25} />
            <stop offset=".55" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#1A120D" stopOpacity={0.4} />
          </radialGradient>
          <radialGradient id={def.id('bake-iris')} cx=".4" cy=".35" r=".7">
            <stop offset="0" stopColor="#E0A85A" />
            <stop offset=".6" stopColor="#8A5420" />
            <stop offset="1" stopColor="#3A2210" />
          </radialGradient>
          <linearGradient id={def.id('bake-bottle')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
            <stop offset=".4" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#2A1C10" stopOpacity={0.35} />
          </linearGradient>
          <radialGradient id={def.id('bake-hat')} cx=".4" cy=".4" r=".7">
            <stop offset="0" stopColor="#E3C887" />
            <stop offset="1" stopColor="#A9874A" />
          </radialGradient>
          <linearGradient id={def.id('bake-hat-shade')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.3} />
            <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#3B2A14" stopOpacity={0.4} />
          </linearGradient>
          <linearGradient id={def.id('bake-limb')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
          </linearGradient>
          <radialGradient id={def.id('bake-haunch')} cx=".4" cy=".3" r=".7">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.18} />
            <stop offset=".6" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#1A120D" stopOpacity={0.3} />
          </radialGradient>
          <radialGradient id={def.id('bake-smoke')}>
            <stop offset="0" stopColor="#F2EEE8" stopOpacity={0.95} />
            <stop offset=".6" stopColor="#D8D2CA" stopOpacity={0.6} />
            <stop offset="1" stopColor="#D8D2CA" stopOpacity={0} />
          </radialGradient>
          <filter id={def.id('bake-soft-shadow')} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <clipPath id={def.id('bake-torso-clip')}><path d={TORSO_PATH} /></clipPath>
          <clipPath id={def.id('bake-tail-clip')}><path d={TAIL_PATH} /></clipPath>
          <clipPath id={def.id('bake-thigh-clip')}><path d={THIGH_PATH} /></clipPath>
          <clipPath id={def.id('bake-head-clip')}><path d={HEAD} /></clipPath>
          <clipPath id={def.id('bake-bottle-clip')}><path d={BOTTLE} /></clipPath>
          <clipPath id={def.id('bake-hat-clip')}><path d={s < 2 ? HAT : HAT_TORN} /></clipPath>
          <clipPath id={def.id('bake-kintama-clip')}><path d={KINTAMA_PATH} /></clipPath>
          <clipPath id={def.id('bake-dome-clip')}><path d={KETTLE_DOME} /></clipPath>
          <radialGradient id={def.id('bake-kintama-form')} cx=".42" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.26} />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="1" stopColor="#1A120D" stopOpacity={0.5} />
          </radialGradient>
          <radialGradient id={def.id('bake-iron')} cx=".35" cy=".25" r=".9">
            <stop offset="0" stopColor="#6A6460" />
            <stop offset=".45" stopColor="#2E2A28" />
            <stop offset="1" stopColor="#121010" />
          </radialGradient>
          <linearGradient id={def.id('bake-clay')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#C89060" />
            <stop offset=".45" stopColor="#9A6440" />
            <stop offset="1" stopColor="#4A2C1A" />
          </linearGradient>
          <radialGradient id={def.id('bake-ember-glow')}>
            <stop offset="0" stopColor="#FF9A3A" stopOpacity={0.45} />
            <stop offset="1" stopColor="#FF9A3A" stopOpacity={0} />
          </radialGradient>
        </defs>

        <Shojoji s={s} lure={lure} event={event} />
        {(lure || reveal) && <Kettle entry={reveal ? 'wake' : hide ? 'sleep' : 'still'} event={event} />}

        {(!lure || hide) && <g className={reveal ? 'bake-arrive' : hide ? 'bake-leave' : undefined}>
        <Track type="translate" value={`${num(still.x)} 0`} values={walking ? MOVE : undefined}>
          <g transform="translate(340 0)">
            {face(
              <g transform="translate(-340 0)">
                <ellipse cx={s === 4 ? 360 : 352} cy="300" rx={s === 4 ? 130 : 90} ry="6" fill="#161313" opacity={0.3} filter={def.url('bake-soft-shadow')} />
                {s === 4 && <g className="bake-roll" style={{ '--fx': '78px' } as CSSProperties}><g transform="translate(330 296) scale(1 .22)">{hat}</g></g>}

                <g key={event?.id} className={event?.kind}>
                  <g className="bake-pose">
                    <g className="bake-tail">
                      <path d={TAIL_FRINGE.band} fill={fur} />
                      <path d={TAIL_FRINGE.wisps} fill="none" stroke={fur} strokeWidth={0.8} strokeLinecap="round" />
                      <path d={TAIL_PATH} fill={fur} />
                      <g clipPath={def.url('bake-tail-clip')}>
                        <path d={TAIL_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.6} opacity={0.4} />
                        <path d={TAIL_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.6} opacity={0.3} />
                        <path d="M418 240 C412 256 412 272 418 286 L430 288 C424 272 424 256 430 241Z M440 244 C434 258 434 276 442 293 L452 296 C446 280 446 262 452 250Z" fill={DARK} opacity={0.45} />
                        <path d={TAIL_TIP} fill={DARK} opacity={0.9} />
                        <rect x="384" y="236" width="106" height="70" fill={def.url('bake-hat-shade')} opacity={0.7} />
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

                    <g transform="translate(316 295) rotate(-15) scale(.8) translate(-306.5 -284.5)">
                      <path d={SHEATH} fill={SCROTUM[s]} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
                      <path d="M302 282.6l-1 -1.6M307 281.6l-0.6 -1.8M312 282l0.4 -1.8" stroke={SCROTUM[s]} strokeWidth={0.7} strokeLinecap="round" />
                      <path d={SHEATH_TIP} fill="#C98A8E" />
                    </g>
                    <g className="bake-kintama">
                      <path d={KINTAMA_PATH} transform="translate(7 -3)" fill={shade} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                      <path d={KINTAMA_FRINGE.band} fill={SCROTUM[s]} />
                      <path d={KINTAMA_FRINGE.wisps} fill="none" stroke={SCROTUM[s]} strokeWidth={0.6} strokeLinecap="round" />
                      <path d={KINTAMA_PATH} fill={SCROTUM[s]} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.6} />
                      <g clipPath={def.url('bake-kintama-clip')}>
                        <path d={KINTAMA_SKIN} fill="#E4B8A4" opacity={0.5} />
                        <path d={KINTAMA_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.5} opacity={0.3} />
                        <path d={KINTAMA_FUR.light} fill="none" stroke="#F0E2C8" strokeWidth={0.5} opacity={0.25} />
                        <rect x="230" y="252" width="118" height="52" fill={def.url('bake-kintama-form')} />
                      </g>
                      {s >= 1 && <path d="M246 280 l8 6 M252 275 l8 6 M290 288 l-5 8" fill="none" stroke="#6E1A15" strokeWidth={1.2} strokeLinecap="round" />}
                      {s >= 2 && <path d="M262 291 Q264 297 261 300 Q259 296 262 291Z" fill={BLOOD} />}
                    </g>

                    <g className="bake-bob">
                      <path d={TORSO_PATH} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                      <g clipPath={def.url('bake-torso-clip')}>
                        <path d={SHOULDER} fill={DARK} opacity={0.75} />
                        <path d={TORSO_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.6} opacity={0.4} />
                        <path d={TORSO_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.6} opacity={0.3} />
                        <g className="bake-belly">
                          <path d={BELLY_PATH} fill={BELLY[s]} />
                          <path d={BELLY_PATH} fill={def.url('bake-belly-form')} />
                        </g>
                        <rect x="250" y="130" width="165" height="165" fill={def.url('bake-body-form')} />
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
                        <g className="bake-ear" style={{ rotate: s >= 3 ? '28deg' : '0deg', transformOrigin: '312px 92px' }}>
                          <path d={FAR_EAR} fill={shade} stroke={DARK} strokeWidth={1.4} />
                        </g>
                        <path d={HEAD} fill={fur} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                        <g clipPath={def.url('bake-head-clip')}>
                          <path d={HEAD_FUR.dark} fill="none" stroke={DARK} strokeWidth={0.5} opacity={0.35} />
                          <path d={HEAD_FUR.light} fill="none" stroke="#E8D9BC" strokeWidth={0.5} opacity={0.35} />
                          <path d={BROW} fill={BELLY[s]} opacity={0.9} />
                          <path d={MUZZLE} fill={BELLY[s]} opacity={0.85} />
                          <path d={BRIDGE} fill={DARK} opacity={0.55} />
                          <path d={MASK} fill={DARK} />
                          <path d={MASK} fill="none" stroke={DARK} strokeWidth={4} strokeLinejoin="round" opacity={0.35} />
                          <rect x="254" y="76" width="104" height="76" fill={def.url('bake-head-form')} />
                        </g>
                        <path d={CHEEK.band} fill={BELLY[s]} />
                        <path d={CHEEK.wisps} fill="none" stroke={BELLY[s]} strokeWidth={0.8} strokeLinecap="round" />
                        <path d={CHEEK.band} fill={def.url('bake-head-form')} />
                        <g className="bake-ear" style={{ rotate: s >= 3 ? '30deg' : '0deg', transformOrigin: '336px 90px' }}>
                          <path d={EAR} fill={fur} stroke={DARK} strokeWidth={1.6} />
                          <path d={EAR_INNER} fill={BELLY[s]} opacity={0.8} />
                          {s >= 2 && <path d="M336 72 l4 3 l-3 2Z" fill={BLOOD} />}
                        </g>

                        {s < 3 && (
                          <g>
                            <ellipse cx="292" cy="110" rx="4.6" ry="4" fill={def.url('bake-iris')} />
                            <circle cx="291.5" cy="110" r="2" fill="#0D0907" />
                            <circle cx="290.4" cy="108.6" r="0.9" fill="#FFFFFF" />
                          </g>
                        )}
                        {s === 3 && (
                          <g>
                            <path d="M287.4 110.4 Q292 111.4 296.6 112.6 Q292 115.6 287.4 110.4Z" fill={def.url('bake-iris')} />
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
                          <g transform="translate(318 82)">
                            <g className="bake-wilt" style={{ rotate: `${s >= 2 ? -70 : -22}deg` }}>
                            <g className="bake-leaf">
                              <path d={LEAF_PATH} fill={LEAF[s]} stroke="#2F4A1E" strokeWidth={0.7} />
                              <path d={LEAF_VEINS} fill="none" stroke="#2F4A1E" strokeWidth={0.6} opacity={0.6} />
                            </g>
                            </g>
                          </g>
                        )}
                      </g>
                    </g>

                    {leg(0, fur, DARK)}

                    <g className="bake-arm">
                      <path d={UPPER_ARM} fill={DARK} stroke="#000000" strokeWidth={0.6} strokeOpacity={0.4} />
                      <path d={UPPER_ARM} fill={def.url('bake-limb')} />
                      <path d="M300 166 Q293 182 291 196 M308 172 Q302 186 296 198" fill="none" stroke="#B9A58A" strokeWidth={0.6} opacity={0.35} />
                      <g className="bake-elbow">
                        <path d={FOREARM} fill={DARK} stroke="#000000" strokeWidth={0.6} strokeOpacity={0.4} />
                        <path d={FOREARM} fill={def.url('bake-limb')} />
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
                    {[0, 1, 2].map((i) => (
                      <path key={i} className="bake-last-pon" d="M250 196 q-14 28 0 56" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />
                    ))}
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
                      <circle key={i} className="bake-poof" cx={x} cy={y} r={r} fill={def.url('bake-smoke')} style={{ animationDelay: `${0.4 + i * 0.06}s` }} />
                    ))}
                  </g>
                )}
              </g>,
            )}
          </g>
        </Track>
        </g>}
      </svg>
    </DefsScope.Provider>
  )
}
