import type { CSSProperties, ReactNode } from 'react'
import { add, blob, noise, num, polar, pt, samples, shade, STILL, useDef, type Pt } from '../battle/art'
import type { DragonEvent } from '../monsters/Dragon'

/**
 * Cenário da Ningyo (lenda em lore.ts): a costa de Obama, no mar de Wakasa (Fukui), numa noite de lua cheia. À esquerda,
 * o paredão de rocha com a gruta onde a Yao Bikuni, a monja dos oitocentos anos que comeu a carne de ningyo, entrou
 * para morrer: a corda sagrada sobre a boca, os degraus de pedra, as lanternas, as camélias brancas que ela plantou por
 * onde passou e ela mesma, de hábito e capuz, com a lanterna e um ramo de camélia. Ao fundo o monte Aoba, o "Fuji de
 * Wakasa", as luzes do porto, as falésias de Sotomo com o arco de pedra, a ilhota com o torii, os fogos dos barcos de
 * pesca no horizonte e o barco do pescador que a pescou, com a rede; na frente, as pedras da praia com as poças, as
 * algas e o brilho azul dos umi-hotaru, os vaga-lumes do mar, na espuma.
 *
 * No alto do paredão fica o Kūin-ji, o templo onde ela é lembrada, com os jizō e o pinheiro torto; dentro da gruta, a
 * imagem de pedra dela e as velas. No mar, o kitamaebune ancorado, o farol que varre a água, as lanternas de Obon que
 * derivam, as tainhas que saltam e as águas-vivas; nas pedras, a vida das poças (ouriços, estrelas, anêmonas, o polvo
 * na fenda e o ermitão) e a boia de vidro. No porto, o píer onde a filha do pescador espera o pai com a lanterna: é ela
 * quem vai comer a carne do ningyo e virar a monja.
 *
 * O ningyo é presságio de tempestade: a cada faixa o vento cresce, as nuvens fecham a lua, a chuva engrossa, as ondas
 * sobem, os barcos apagam os fogos e o do pescador foge; derrotada ela, a chuva para e amanhece, com as gaivotas. No
 * ataque dela cai um raio, que acende o mar onde bate; no golpe do aluno, uma onda estoura nas pedras.
 *
 * A tempestade traz as cortinas de chuva ao longe, os farrapos de nuvem, os relâmpagos no mar alto, os riscos de espuma,
 * o vagalhão e as pétalas arrancadas; o amanhecer traz os raios de sol, o arco-íris, a bruma rosada, os golfinhos, os
 * biguás secando as asas, a ama que volta a mergulhar e os mejiro nas camélias.
 */
const W = 680
const HORIZON = 150
// Céu por faixa (topo, meio, horizonte), da noite clara de lua até a tempestade; o último é o amanhecer.
const SKY = [
  ['#060E22', '#12244A', '#2C4468'],
  ['#070E20', '#112040', '#263C5C'],
  ['#070C1A', '#0E1A32', '#1E2E48'],
  ['#05080F', '#0A121F', '#16202E'],
  ['#2A3A66', '#9A7E98', '#F4BC88'],
]
const SEA = [
  ['#1E3A56', '#0C1A2A'],
  ['#1C344E', '#0B1826'],
  ['#182C42', '#0A1520'],
  ['#14222E', '#080F16'],
  ['#8CA2B4', '#2A3E50'],
]
// Por faixa: estrelas visíveis, nuvens que fecham a lua, chuva, vento (deriva das nuvens e inclinação da chuva) e o
// tamanho das ondas. A isca é a noite calma da primeira faixa.
const STARS_SHOWN = [1, 0.7, 0.4, 0.1, 0]
const CLOUD_COVER = [0, 0.3, 0.6, 0.9, 0.15]
const RAIN = [0, 14, 30, 48, 0]
const WIND = [6, 12, 20, 30, 4]
const SWELL = [1, 1.4, 1.9, 2.6, 0.6]
// Fogos dos barcos de pesca que ainda ardem, por faixa.
const FIRES_LEFT = [8, 6, 4, 2, 0]

// Estrelas sorteadas uma vez (posição, tamanho, atraso do cintilar), mais densas no alto.
const STARS = Array.from({ length: 140 }, (_, i) => {
  const y = HORIZON * 0.92 * noise(i * 3.7 + 1) ** 1.6
  return { at: [W * noise(i * 5.3 + 2), y] as Pt, r: 0.3 + noise(i + 9) ** 3 * 1.1, delay: num(noise(i + 17) * 4) }
})
// Faixa da Via Láctea, cruzando o céu em diagonal, e as estrelas miúdas que a formam.
const MILKY = 'M-20 40C80 60 200 70 300 62C400 54 520 20 700 4V40C520 56 400 90 300 98C200 106 80 96 -20 76Z'
const MILKY_DUST = Array.from({ length: 160 }, (_, i): Pt => {
  const x = -20 + 720 * noise(i * 1.3 + 50)
  const mid = 58 + 20 * Math.sin((x / 720) * Math.PI) - x * 0.06
  return [x, mid + (noise(i * 2.1 + 51) - 0.5) * 32]
})

// Lua cheia à direita, com os mares escuros e o coelho que soca o mochi no pilão, como se vê no Japão.
const MOON: Pt = [566, 50]
const MOON_R = 17
const MARIA: [number, number, number, number][] = [[-5, -6, 5, 4], [3, -3, 4.4, 3.4], [-2, 4, 6, 3.4], [6, 6, 3, 2.4], [-8, 2, 2.6, 3.4]]
const RABBIT = 'M-6 2C-7 -1 -6 -4 -3 -5L-4 -10C-3.4 -11 -2.4 -10.6 -2 -9.6L-1 -5.4C1 -5 2.4 -3.6 2.4 -1.4C2.4 1.6 0 3.4 -3 3.4C-4.4 3.4 -5.4 2.8 -6 2Z'
const MORTAR = 'M3.4 1L9 1L8 5H4.4Z'
const CRATERS: [number, number, number][] = [[-9, -8, 1.2], [8, -9, 0.9], [10, 2, 1.4], [-3, 11, 1.1], [5, 12, 0.7]]

// Nuvens de tempestade (centro, largura, altura): as de cima vêm primeiro, as de baixo fecham a lua a cada faixa.
const CLOUDS: [number, number, number, number][] = [
  [60, 20, 140, 28], [200, 10, 170, 30], [360, 24, 150, 26], [520, 14, 160, 30], [660, 26, 130, 24],
  [120, 52, 130, 22], [300, 48, 150, 24], [470, 44, 140, 22], [600, 60, 150, 26],
  [40, 84, 120, 18], [230, 80, 140, 20], [420, 78, 130, 18], [580, 92, 140, 20],
]
const cloud = ([cx, cy, w, h]: [number, number, number, number], k: number) =>
  Array.from({ length: 6 }, (_, j) => blob([cx - w / 2 + (j + 0.5) * (w / 6), cy + (noise(k * 9 + j) - 0.5) * h * 0.4], w * 0.16, h * (0.35 + noise(k * 7 + j) * 0.3), k * 31 + j, 0.25)).join('')

// Monte Aoba, o "Fuji de Wakasa", cônico, e as serras que descem para o mar dos dois lados.
const AOBA = 'M90 150C110 132 130 108 150 92C158 86 164 86 172 92C192 108 212 132 236 150Z'
const AOBA_SNOW = 'M150 92C158 86 164 86 172 92L176 98L170 96L166 101L160 96L154 102L150 97L144 100Z'
const RIDGES = [
  'M0 150V124C30 118 60 124 90 130C110 134 128 140 150 150Z',
  'M200 150C240 140 280 134 320 136C350 138 380 144 400 150Z',
  'M560 150C590 138 620 130 650 128C664 127 674 128 680 130V150Z',
]
// Luzes do porto de Obama ao pé do monte, que cintilam e apagam com a tempestade.
const TOWN: Pt[] = Array.from({ length: 22 }, (_, i): Pt => [200 + 110 * noise(i * 2.3 + 60), 144 + 5 * noise(i * 3.1 + 61)])

// Falésias de Sotomo à direita, com o arco de pedra que o mar abriu e os pinheiros tortos no alto.
const SOTOMO = 'M470 150C474 132 482 118 494 112C504 108 512 110 520 104C532 96 548 96 560 104C574 112 586 124 596 138C600 144 604 148 606 150Z'
const ARCH_HOLE = 'M534 150C534 138 540 130 548 130C556 130 562 138 562 150Z'
const SOTOMO_FACES = 'M488 120L492 150M506 112L508 150M522 106L520 130M572 114L574 150M586 128L588 150'
const SOTOMO_PINES: [number, number, number][] = [[498, 110, 9], [512, 108, 8], [528, 100, 11], [546, 98, 10], [562, 104, 9], [578, 114, 8]]
const pine = ([x, y, h]: [number, number, number]) =>
  `M${x} ${y}q${num(h * 0.15)} ${num(-h * 0.5)} ${num(h * 0.5)} ${num(-h)}` +
  [0, 1, 2].map((k) => `M${num(x + h * (0.1 + k * 0.2) - h * 0.4)} ${num(y - h * (0.4 + k * 0.28))}h${num(h * (0.9 - k * 0.2))}`).join('')
// Ilhota com o torii vermelho e a corda sagrada, entre as falésias e o meio do mar.
const ISLET = 'M418 152C420 144 426 136 434 134C442 132 448 138 452 146L454 152Z'
const TORII = 'M428 128H446M430 130.6H444M431.6 128V137M442.4 128V137'
const ISLET_ROPE = 'M424 142Q436 147 450 142'
const ISLET_SHIDE = [430, 436, 442].map((x) => `M${x} 144.4l-1.4 2l1.4 2l-1.4 2`).join('')

// Ondas do mar em perspectiva: fileiras de cristas, mais curtas e juntas perto do horizonte.
const waveRows = (swell: number) => Array.from({ length: 9 }, (_, k) => {
  const y = HORIZON + 4 + k * k * 1.9
  const len = 8 + k * 5
  const h = (0.8 + k * 0.4) * swell
  return samples(12).map((u, n) => `M${num(u * W + (noise(k * 13 + n) - 0.5) * 40)} ${num(y + (noise(k * 7 + n) - 0.5) * 3)}q${num(len / 2)} -${num(h)} ${len} 0`).join('')
})
// Cristas que quebram em espuma branca, mais numerosas a cada faixa.
const whitecaps = (swell: number) => Array.from({ length: Math.round(8 * swell) }, (_, k) => {
  const y = HORIZON + 14 + noise(k + 200) * 90
  const x = noise(k + 201) * W
  const len = 4 + (y - HORIZON) * 0.12
  return `M${num(x)} ${num(y)}q${num(len / 2)} -${num(len * 0.4)} ${num(len)} 0q${num(-len * 0.3)} ${num(len * 0.2)} ${num(-len * 0.6)} ${num(len * 0.1)}`
}).join('')
// Caminho de luz da lua no mar: traços que cintilam, mais largos perto da costa.
const GLITTER = Array.from({ length: 46 }, (_, k) => {
  const f = k / 45
  const y = HORIZON + 2 + f * f * 120
  const spread = 6 + f * 46
  return { at: [MOON[0] + (noise(k + 300) - 0.5) * spread * 2, y] as Pt, len: 2 + f * 10, delay: num(noise(k + 301) * 2.4) }
})

// Fogos dos barcos de pesca de lula (isaribi) no horizonte, um apagando a cada faixa.
const FIRES: Pt[] = [[250, 149], [284, 148], [318, 150], [352, 149], [392, 148], [612, 150], [640, 149], [664, 150]]
const BOAT_HULL = 'M-7 0C-4 2 4 2 7 0L5 2.6H-5Z'

/*
 * Paredão da esquerda com a gruta da Yao Bikuni. A rocha sobe da praia até fora do quadro, com a boca da gruta no meio:
 * a escuridão de dentro, a corda sagrada com as tiras de papel, os degraus de pedra que descem até as pedras da praia,
 * as lanternas de pedra acesas e os arbustos de camélia branca.
 */
const CLIFF = 'M0 0H96C104 20 112 44 116 70C120 96 126 120 134 140C142 160 150 180 156 200C162 220 168 242 170 262C172 280 170 300 166 330H0Z'
const CLIFF_FACES = 'M96 0C92 30 96 60 100 90M60 0C58 40 62 80 70 120M24 10C20 60 26 110 30 160M116 70C110 100 116 130 124 150M140 160C138 190 146 220 152 250'
const CLIFF_LEDGES = 'M20 60C40 56 70 58 94 52M8 120C30 116 60 118 86 112M16 214C40 210 70 214 96 208'
const CLIFF_LIT = 'M96 0C104 20 112 44 116 70C120 96 126 120 134 140C142 160 150 180 156 200C162 220 168 242 170 262'
const CAVE = 'M54 192C52 172 60 154 74 148C88 142 102 150 108 166C114 182 114 200 112 214H56C54 206 54 200 54 192Z'
const CAVE_INNER = 'M64 200C62 184 68 168 78 162C88 158 98 164 102 176C106 188 106 202 104 214H66Z'
const CAVE_ROPE = 'M52 168Q82 182 114 168'
const CAVE_SHIDE = [62, 74, 86, 98, 108].map((x) => `M${x} ${num(171 + 6 * Math.sin(((x - 52) / 62) * Math.PI))}l-2 3l2 3l-2 3`).join('')
const STEPS: [number, number, number][] = [[58, 214, 56], [62, 222, 60], [66, 230, 64], [72, 238, 66], [78, 246, 68]]
// Lanternas de pedra (tōrō) dos dois lados da boca da gruta, com a chama na janela.
const TORO: Pt[] = [[40, 216], [128, 222]]
const toro = ([x, y]: Pt) => ({
  roof: `M${x - 8} ${y - 18}L${x} ${y - 24}L${x + 8} ${y - 18}Z`,
  box: `M${x - 5} ${y - 18}H${x + 5}V${y - 10}H${x - 5}Z`,
  post: `M${x - 2} ${y - 10}H${x + 2}V${y - 2}H${x - 2}Z`,
  base: `M${x - 6} ${y - 2}H${x + 6}V${y}H${x - 6}Z`,
  jewel: `M${x} ${y - 24}l1.4 -2.4l-1.4 -1.6l-1.4 1.6Z`,
})
// Camélias brancas (tsubaki) que a Yao Bikuni plantou: arbustos de folha escura e lustrosa, flores abertas e as que
// caem inteiras, como a camélia cai.
const CAMELLIA_BUSHES: [Pt, number, number][] = [[[20, 236], 26, 1], [[140, 248], 22, 2], [[100, 150], 16, 3], [[30, 140], 14, 4]]
const camelliaLeaves = ([x, y]: Pt, r: number, seed: number) => Array.from({ length: 22 }, (_, k) => {
  const a = noise(seed * 50 + k) * 360
  const d = r * Math.sqrt(noise(seed * 50 + k + 1))
  return { at: add([x, y], polar(d, a)), rot: num(noise(seed * 50 + k + 2) * 360) }
})
const CAMELLIA_FLOWERS = CAMELLIA_BUSHES.flatMap(([[x, y], r, seed]) => Array.from({ length: 6 }, (_, k): Pt => add([x, y], polar(r * 0.75 * Math.sqrt(noise(seed * 40 + k)), noise(seed * 40 + k + 5) * 360))))
const PETALS = Array.from({ length: 5 }, (_, k) => `M0 0C${pt(polar(3, k * 72 - 20))} ${pt(polar(3.6, k * 72 + 20))} ${pt(polar(0.4, k * 72 + 36))}`).join('')
// Flores que caem inteiras da camélia e rolam pela pedra (x de partida, queda, atraso).
const FALLING: [number, number, number][] = [[22, 64, 0], [146, 50, 3.4], [104, 60, 6.1]]

// Yao Bikuni na boca da gruta: hábito negro, capuz branco, o rosto pálido de quem não envelhece, a lanterna de papel na
// mão de cá e o ramo de camélia na de lá.
const NUN_ROBE = 'M78 214C76 200 78 186 82 178C84 174 88 172 92 172C96 172 100 174 102 178C106 186 108 200 106 214Z'
const NUN_HOOD = 'M84 180C82 172 85 164 92 163C99 164 102 172 100 180C98 176 95 174 92 174C89 174 86 176 84 180Z'
const NUN_FACE = 'M88 176C88 172 90 170 92 170C94 170 96 172 96 176C96 179 94 181 92 181C90 181 88 179 88 176Z'
const NUN_SLEEVES = 'M80 190C76 194 74 198 74 202L80 200ZM104 190C108 192 110 196 110 200L104 199Z'
const NUN_LANTERN = 'M70 196C68 196 67 198 67 201C67 204 68 206 70 206H74C76 206 77 204 77 201C77 198 76 196 74 196Z'
const NUN_SPRIG = 'M108 196C110 192 113 189 116 188M111 192l3 2'

// Barco do pescador que pescou o ningyo: casco, remo, a rede com as boias e o homem de capa de palha; na isca ele
// rema devagar perto da costa; revelada ela, ele foge mar adentro e some a 25%.
const FISHER_HULL = 'M-26 0C-16 4 14 4 26 0C24 6 18 10 10 10H-12C-20 10 -24 6 -26 0Z'
const FISHER_GUNWALE = 'M-26 0C-16 4 14 4 26 0'
const FISHER_MAN = 'M2 -2C1 -8 2 -13 6 -15C9 -16 11 -14 11 -11C11 -7 10 -4 9 -2Z'
const FISHER_HAT = 'M0 -15C3 -19 9 -19 13 -15Z'
const FISHER_OAR = 'M6 -8L-14 12'
const NET = 'M14 -2C18 -6 24 -6 28 -2M16 0L18 -5M20 0L21 -6M24 0L24 -5.6M27 -1L27 -3'
const FLOATS: Pt[] = [[30, 0], [36, 1], [42, 0]]

// Pedras da praia na frente, com as poças e as algas, e os umi-hotaru que acendem azuis na espuma.
const SHORE_ROCKS = [
  'M0 330V296C10 286 28 282 44 286C60 290 70 300 78 312C84 320 86 326 86 330Z',
  'M560 330C564 316 576 304 592 300C610 296 628 302 642 310C656 318 670 316 680 310V330Z',
  'M150 330C156 320 168 314 182 316C196 318 204 326 206 330Z',
]
const SHORE_POOLS: [number, number, number, number][] = [[40, 300, 12, 2.4], [618, 314, 14, 2.6], [176, 322, 8, 1.6]]
const SHORE_KELP = 'M70 312c4 -6 10 -4 12 -10c2 -5 6 -6 10 -4M586 304c-4 -6 -10 -4 -12 -10M630 308c4 -5 10 -4 12 -9M10 292c6 -4 10 -2 14 -6'
const LUMINOUS: Pt[] = Array.from({ length: 34 }, (_, i): Pt => [90 + 480 * noise(i * 1.9 + 400), 286 + 40 * noise(i * 2.7 + 401)])
// Conchas e caranguejos na pedra da frente.
const SHORE_SHELLS: Pt[] = [[30, 296], [52, 302], [604, 308], [650, 312]]
const CRABS: Pt[] = [[166, 320], [640, 318]]
const crab = ([x, y]: Pt) => `M${x - 5} ${y}a5 3.4 0 0 1 10 0Z` +
  [-1, 1].map((d) => `M${x + d * 4} ${y}l${d * 3} 2M${x + d * 3} ${y}l${d * 3} 3M${x + d * 4} ${y - 2}l${d * 3} -3l${d * 1.6} 1`).join('')

// Gaivotas que aparecem ao amanhecer, voando em arco.
const GULLS: [Pt, number, number][] = [[[260, 60], 1, 0], [[300, 44], 0.8, 0.6], [[420, 70], 0.9, 1.1], [[200, 80], 0.7, 1.7]]
const GULL = 'M-6 0Q-3 -3 0 0Q3 -3 6 0'
// Raio do ataque, das nuvens até o mar, e o relâmpago que pisca escondido nas nuvens durante a tempestade.
const BOLT = 'M468 0L452 38L466 40L442 88L458 90L430 150'
const BOLT_FORK = 'M452 66L436 84M446 104L470 120'
const GLIMMER: Pt[] = [[140, 30], [380, 20], [600, 40]]
// Respingo da onda que estoura nas pedras no golpe do aluno.
const BURST = Array.from({ length: 14 }, (_, k): Pt => polar(30 + noise(k + 500) * 40, -170 + k * 12))

// Halo macio em volta de uma luz, que pulsa (a pulsação mexe na opacidade do círculo, a força fica no degradê).
function Glow({ id, at: [x, y], r, color, strength, className = 'wakasa-glow' }: { id: string; at: Pt; r: number; color: string; strength: number; className?: string }) {
  const def = useDef()
  return (
    <g>
      <radialGradient id={def.id(id)}>
        <stop offset="0" stopColor={color} stopOpacity={strength} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
      <circle className={className} cx={x} cy={y} r={r} fill={def.url(id)} />
    </g>
  )
}

// Céu: o degradê da faixa, as estrelas que cintilam, a Via Láctea e a lua com o halo, os mares, as crateras e o coelho.
function Sky({ stage, dawn }: { stage: number; dawn: boolean }) {
  const def = useDef()
  const shown = STARS_SHOWN[stage]
  return (
    <g>
      <rect width={W} height={HORIZON + 2} fill={def.url('wakasa-sky')} />
      {shown > 0 && (
        <g opacity={shown}>
          <path d={MILKY} fill={def.url('wakasa-milky')} />
          {MILKY_DUST.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={k % 5 ? 0.3 : 0.5} fill="#E8EEFF" opacity={0.35 + noise(k + 60) * 0.4} />)}
          {STARS.map(({ at: [x, y], r, delay }, k) => (
            <circle key={k} className="wakasa-star" cx={num(x)} cy={num(y)} r={num(r)} fill={k % 7 ? '#F4F6FF' : '#FFE8C8'} style={{ animationDelay: `${delay}s` }} />
          ))}
          {stage < 2 && <Meteors />}
        </g>
      )}
      {dawn ? (
        <g className="wakasa-sun">
          <circle cx="470" cy={HORIZON} r="60" fill={def.url('wakasa-dawn')} />
          <circle cx="470" cy={HORIZON + 4} r="14" fill="#FFE2A8" />
          <Dawn />
        </g>
      ) : (
        <g>
          <Corona stage={stage} />
          <circle cx={MOON[0]} cy={MOON[1]} r={MOON_R * 4} fill={def.url('wakasa-halo')} />
          <circle cx={MOON[0]} cy={MOON[1]} r={MOON_R} fill={def.url('wakasa-moon')} />
          <g transform={`translate(${pt(MOON)})`} fill="#B8BCC8">
            {MARIA.map(([x, y, rx, ry]) => <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={rx} ry={ry} opacity={0.45} />)}
            <path d={RABBIT} fill="#9CA2B2" opacity={0.55} />
            <path d={MORTAR} fill="#9CA2B2" opacity={0.5} />
            <path d="M1 -4L6 -9" stroke="#9CA2B2" strokeWidth={0.8} opacity={0.5} />
            {CRATERS.map(([x, y, r]) => (
              <g key={`${x} ${y}`}>
                <circle cx={x} cy={y} r={r} fill="none" stroke="#A8ACB8" strokeWidth={0.3} opacity={0.6} />
                <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.4} fill="#FFFFFF" opacity={0.3} />
              </g>
            ))}
          </g>
          <circle cx={MOON[0]} cy={MOON[1]} r={MOON_R} fill={def.url('wakasa-limb')} />
        </g>
      )}
    </g>
  )
}

// Nuvens que fecham o céu com a tempestade (as de baixo cobrem a lua), derivando com o vento; o relâmpago escondido
// pisca dentro delas de tempos em tempos.
function Storm({ stage }: { stage: number }) {
  const cover = CLOUD_COVER[stage]
  if (cover === 0) return null
  const count = Math.round(CLOUDS.length * cover)
  const light = stage === 4
  return (
    <g>
      {stage >= 2 && GLIMMER.map(([x, y], k) => (
        <ellipse key={x} className="wakasa-glimmer" cx={x} cy={y} rx="60" ry="22" fill="#C8D8FF" style={{ animationDelay: `${k * 2.3}s` }} />
      ))}
      {CLOUDS.slice(0, count).map((c, k) => (
        <g key={k} className="wakasa-cloud" style={{ '--drift': `${WIND[stage] * (k % 2 ? 1 : -0.6)}px`, animationDuration: `${16 - stage * 2 + k}s` } as CSSProperties}>
          <path d={cloud(c, k)} fill={light ? '#E8B8A8' : shade('#2A3040', 1 - stage * 0.08)} opacity={light ? 0.55 : 0.9} />
          <path d={cloud([c[0], c[1] - c[3] * 0.25, c[2] * 0.8, c[3] * 0.5], k + 40)} fill={light ? '#FFE0C8' : '#4A5468'} opacity={light ? 0.5 : 0.45} />
        </g>
      ))}
    </g>
  )
}

// Terra ao fundo: as serras, o monte Aoba com a neve, as luzes do porto, as falésias de Sotomo com o arco e os
// pinheiros, e a ilhota com o torii.
function Coast({ stage, dawn }: { stage: number; dawn: boolean }) {
  const far = dawn ? '#5A607A' : '#0E1626'
  const near = dawn ? '#3E4660' : '#0A101C'
  return (
    <g>
      <path d={AOBA} fill={far} />
      <path d={AOBA_SNOW} fill={dawn ? '#F0E0E0' : '#3A4A66'} opacity={0.8} />
      <path d="M150 92C140 104 126 122 110 140" fill="none" stroke={dawn ? '#8A90AA' : '#1E2A40'} strokeWidth={1} opacity={0.6} />
      <AobaForest stage={stage} dawn={dawn} />
      {RIDGES.map((d) => <path key={d} d={d} fill={near} />)}
      <Harbor stage={stage} dawn={dawn} />
      {!dawn && TOWN.map(([x, y], k) => (
        <circle key={k} className="wakasa-town" cx={num(x)} cy={num(y)} r={k % 4 ? 0.6 : 0.9} fill={k % 3 ? '#FFD890' : '#FFF0C8'} opacity={k < TOWN.length * (1 - stage * 0.22) ? 0.9 : 0} style={{ animationDelay: `${num(noise(k + 70) * 3)}s` }} />
      ))}
      <path d={SOTOMO} fill={near} />
      <path d={ARCH_HOLE} fill={dawn ? '#C8A8A8' : '#16263C'} />
      <path d={SOTOMO_FACES} fill="none" stroke={dawn ? '#6A7088' : '#1A2438'} strokeWidth={0.8} />
      <path d="M494 112C504 108 512 110 520 104C532 96 548 96 560 104" fill="none" stroke={dawn ? '#E8C0A0' : '#5A6E8A'} strokeWidth={0.8} opacity={0.6} />
      <path d={SOTOMO_PINES.map(pine).join('')} fill="none" stroke={near} strokeWidth={2.4} strokeLinecap="round" />
      <path d={ISLET} fill={near} />
      <path d={TORII} fill="none" stroke={dawn ? '#C8483A' : '#6A2A2A'} strokeWidth={1.4} strokeLinecap="round" />
      <path d={ISLET_ROPE} fill="none" stroke="#C8B890" strokeWidth={0.7} opacity={0.7} />
      <path d={ISLET_SHIDE} fill="none" stroke="#E8E4D8" strokeWidth={0.5} opacity={0.7} />
      <IsletShrine stage={stage} dawn={dawn} />
      <Lighthouse dawn={dawn} />
    </g>
  )
}

// Mar: o degradê, o caminho de luz da lua que cintila, as fileiras de ondas que crescem com a tempestade, as cristas de
// espuma e os fogos dos barcos de pesca no horizonte.
function Sea({ stage, dawn }: { stage: number; dawn: boolean }) {
  const def = useDef()
  const swell = SWELL[stage]
  const rows = waveRows(swell)
  return (
    <g>
      <rect y={HORIZON} width={W} height={330 - HORIZON} fill={def.url('wakasa-sea')} />
      <path d={`M0 ${HORIZON}H${W}`} stroke={dawn ? '#FFE0B8' : '#4A6A8A'} strokeWidth={0.8} opacity={0.6} />
      {!dawn && stage < 3 && GLITTER.map(({ at: [x, y], len, delay }, k) => (
        <path key={k} className="wakasa-glitter" d={`M${num(x - len / 2)} ${num(y)}h${num(len)}`} stroke="#E8F0FF" strokeWidth={0.4 + y / 600} strokeLinecap="round" style={{ animationDelay: `${delay}s` }} opacity={0.7 - stage * 0.2} />
      ))}
      {dawn && <path d={`M440 ${HORIZON + 2}L500 ${HORIZON + 2}L560 330H380Z`} fill={def.url('wakasa-dawn-path')} />}
      <g className="wakasa-swell" style={{ '--swell': `${num(3 * swell)}px` } as CSSProperties}>
        {rows.map((d, k) => <path key={k} d={d} fill="none" stroke={dawn ? '#C8D4E0' : '#5A7A98'} strokeWidth={0.5 + k * 0.12} opacity={0.25 + k * 0.04} />)}
      </g>
      <path className="wakasa-caps" d={whitecaps(swell)} fill="none" stroke="#DCEAF4" strokeWidth={0.9} strokeLinecap="round" opacity={0.25 + stage * 0.12} />
      {FIRES.map(([x, y], k) => {
        const lit = k < FIRES_LEFT[stage]
        return (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d={BOAT_HULL} fill="#05080C" />
            <path d="M0 0V-5" stroke="#05080C" strokeWidth={0.5} />
            {lit && (
              <g className="wakasa-fire" style={{ animationDelay: `${num(noise(k + 80) * 2)}s` }}>
                <circle cy="-5" r="5" fill={def.url('wakasa-fire')} />
                <circle cy="-5" r="0.9" fill="#FFF4D0" />
                <path d="M-1 1.6h2" stroke="#FFD890" strokeWidth={0.5} opacity={0.6} />
              </g>
            )}
          </g>
        )
      })}
      <Squidders stage={stage} />
      <FireReflections stage={stage} />
    </g>
  )
}

// Paredão com a gruta: a rocha com as faces e os patamares, a borda pega pelo luar, a boca escura com o fundo, a corda
// sagrada e as tiras que o vento balança, os degraus, as lanternas acesas e a Yao Bikuni.
function Cave({ stage, dawn, lure }: { stage: number; dawn: boolean; lure: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d={CLIFF} fill={def.url('wakasa-cliff')} />
      <path d={CLIFF_FACES} fill="none" stroke="#05080C" strokeWidth={1.2} opacity={0.6} />
      <path d={CLIFF_LEDGES} fill="none" stroke="#3A4656" strokeWidth={1} opacity={0.5} />
      <path d={CLIFF_LIT} fill="none" stroke={dawn ? '#F0C8A0' : '#7A90AC'} strokeWidth={1.4} opacity={0.45} />
      <CliffPlants stage={stage} dawn={dawn} />
      {stage >= 2 && stage < 4 && (
        <g fill="none" stroke="#9AAABC" strokeWidth={0.6} strokeLinecap="round" opacity={0.45}>
          {CLIFF_STREAMS.map((d, k) => <path key={d} className="wakasa-stream" d={d} strokeDasharray="3 5" style={{ animationDelay: `${num(k * 0.4)}s` }} />)}
        </g>
      )}
      <Temple stage={stage} dawn={dawn} />
      <path d={CAVE} fill="#05070A" />
      <path d={CAVE_INNER} fill={def.url('wakasa-cave')} />
      <CaveShrine dawn={dawn} />
      <path d={CAVE} fill="none" stroke="#2A3240" strokeWidth={1.4} />
      {STEPS.map(([x, y, w]) => (
        <g key={y}>
          <rect x={x} y={y} width={w} height="8" fill="#2A3038" />
          <path d={`M${x} ${y}h${w}`} stroke={dawn ? '#D8B8A0' : '#6A7888'} strokeWidth={0.8} opacity={0.6} />
          <path d={`M${x + w * 0.3} ${y + 2}l2 4M${x + w * 0.7} ${y + 1}l-1 5`} stroke="#14181E" strokeWidth={0.5} />
        </g>
      ))}
      {/* A monja só aparece na boca da gruta quando a ningyo se revela: ela veio ver quem tenta o pescador. */}
      <g className="wakasa-nun" style={{ opacity: lure ? 0 : 1 }}>
        <Glow id="wakasa-nun-glow" at={[72, 200]} r={26} color="#FFD8A0" strength={dawn ? 0.2 : 0.55} />
        <path d={NUN_ROBE} fill="#0A0A0E" />
        <path d="M86 186C88 196 88 206 86 214M98 186C96 196 96 206 98 214" fill="none" stroke="#1E1E26" strokeWidth={0.8} />
        <path d={NUN_SLEEVES} fill="#0A0A0E" />
        <NunDetail dawn={dawn} />
        <path d={NUN_HOOD} fill="#E8E4DC" />
        <path d={NUN_FACE} fill="#F2E2D4" />
        <path d="M89.6 175.6h1.6M93 175.6h1.6M91.4 178.6h1.2" stroke="#6A4A40" strokeWidth={0.4} strokeLinecap="round" />
        <path d="M74 196L78 190" stroke="#3A2A1A" strokeWidth={0.6} />
        <path d={NUN_LANTERN} fill="#F4E0B0" className="wakasa-glow" />
        <path d="M67.6 199H76.4M67.4 203H76.6" stroke="#B89060" strokeWidth={0.4} />
        <path d={NUN_SPRIG} fill="none" stroke="#1E3020" strokeWidth={0.8} strokeLinecap="round" />
        <circle cx="116.6" cy="187.6" r="1.8" fill="#F8F6F0" />
        <circle cx="116.6" cy="187.6" r="0.6" fill="#E8C860" />
      </g>
      <path d={CAVE_ROPE} fill="none" stroke="#C8B890" strokeWidth={2.2} />
      <path d={CAVE_ROPE} fill="none" stroke="#8A7A50" strokeWidth={0.6} strokeDasharray="2 2" />
      <g className="wakasa-shide" style={{ '--wind': `${WIND[stage] * 0.4}deg` } as CSSProperties}>
        <path d={CAVE_SHIDE} fill="none" stroke="#F0ECE0" strokeWidth={1} />
      </g>
      {TORO.map((p, k) => {
        const t = toro(p)
        const lit = !dawn && stage < 3
        return (
          <g key={k}>
            {lit && <Glow id={`wakasa-toro-${k}`} at={[p[0], p[1] - 14]} r={16} color="#FFC870" strength={0.5} />}
            <path d={t.base} fill="#4A5058" />
            <path d={t.post} fill="#3A4048" />
            <path d={t.box} fill="#4A5058" />
            <rect x={p[0] - 2.6} y={p[1] - 16.4} width="5.2" height="5" fill={lit ? '#FFD890' : '#14181E'} className={lit ? 'wakasa-glow' : undefined} />
            <path d={t.roof} fill="#5A6068" />
            <path d={t.jewel} fill="#5A6068" />
            <path d={`M${p[0] - 8} ${p[1] - 18}L${p[0]} ${p[1] - 24}`} stroke="#8A96A4" strokeWidth={0.5} opacity={0.6} />
          </g>
        )
      })}
    </g>
  )
}

// Arbustos de camélia branca: as folhas escuras e lustrosas, as flores de pétalas brancas com o miolo amarelo, e as
// flores que caem inteiras e rolam pela pedra.
function Camellias({ stage, dawn }: { stage: number; dawn: boolean }) {
  const def = useDef()
  return (
    <g>
      {CAMELLIA_BUSHES.map(([[x, y], r, seed]) => (
        <g key={seed} className="wakasa-bush" style={{ '--wind': `${WIND[stage] * 0.08}deg`, transformOrigin: `${x}px ${y + r}px` } as CSSProperties}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.8} fill="#0A1810" />
          {camelliaLeaves([x, y], r, seed).map(({ at: [lx, ly], rot }, k) => (
            <g key={k} transform={`rotate(${rot} ${num(lx)} ${num(ly)})`}>
              <ellipse cx={num(lx)} cy={num(ly)} rx="3.6" ry="1.6" fill={k % 3 ? '#14301E' : '#1E4028'} />
              <path d={`M${num(lx - 3)} ${num(ly)}h6`} stroke={dawn ? '#8AB080' : '#4A7A5A'} strokeWidth={0.3} opacity={0.6} />
            </g>
          ))}
        </g>
      ))}
      {CAMELLIA_FLOWERS.map(([x, y], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(noise(k + 90) * 72)})`}>
          <path d={PETALS} fill={def.url('wakasa-petal')} stroke="#C8C4B8" strokeWidth={0.2} />
          <circle r="0.9" fill="#E8C048" />
        </g>
      ))}
      {!STILL && FALLING.map(([x, drop, delay]) => (
        <g key={x} className="wakasa-falling" style={{ '--drop': `${drop}px`, animationDelay: `${delay}s` } as CSSProperties} transform={`translate(${x} ${CAMELLIA_BUSHES.find(([[bx]]) => Math.abs(bx - x) < 10)?.[0][1] ?? 200})`}>
          <path d={PETALS} fill="#F8F6F0" />
          <circle r="0.9" fill="#E8C048" />
        </g>
      ))}
    </g>
  )
}

// Barco do pescador com a rede e as boias: rema devagar na isca; revelada ela, foge mar adentro, cada faixa mais longe
// e menor, e some a 25%.
const FISHER_AT: [number, number, number][] = [[226, 196, 1], [262, 178, 0.75], [300, 166, 0.55], [330, 158, 0.4], [226, 196, 1]]
function Fisher({ stage, lure, dawn }: { stage: number; lure: boolean; dawn: boolean }) {
  const def = useDef()
  if (!lure && stage === 3) return null
  const [x, y, k] = lure ? FISHER_AT[0] : FISHER_AT[stage]
  return (
    <g className="wakasa-fisher" style={{ translate: `${x}px ${y}px`, scale: `${k}` }}>
      <g className="wakasa-rock">
        <FisherDetail fleeing={!lure && stage > 0} dawn={dawn} />
        {!dawn && <circle cx="-18" cy="-14" r="14" fill={def.url('wakasa-boat-glow')} />}
        <path d={FISHER_HULL} fill="#14100C" />
        <path d={FISHER_GUNWALE} fill="none" stroke="#6A5034" strokeWidth={0.8} />
        <path d={FISHER_OAR} stroke="#4A3826" strokeWidth={1} strokeLinecap="round" className="wakasa-oar" />
        <path d={FISHER_MAN} fill="#1E1A14" />
        <path d={FISHER_HAT} fill="#8A7A4A" />
        <path d="M2 -14l-1 3M5 -15l-0.6 3.4M9 -15l0.4 3.4M12 -14l1 3" stroke="#B8A870" strokeWidth={0.4} />
        <path d={NET} fill="none" stroke="#6A6A5A" strokeWidth={0.4} />
        {FLOATS.map(([fx, fy]) => <circle key={fx} cx={fx} cy={fy} r="1.3" fill="#C8A848" stroke="#4A3A18" strokeWidth={0.3} />)}
        <path d="M-18 -4V-20" stroke="#2A2018" strokeWidth={0.8} />
        {!dawn && <rect x="-20" y="-24" width="4" height="5" rx="1" fill="#FFD890" className="wakasa-glow" />}
      </g>
    </g>
  )
}

// Pedras da praia na frente: a rocha, as poças com o reflexo, as algas, as conchas, os caranguejos e o brilho azul dos
// umi-hotaru na espuma, que acende quando a onda mexe a água.
function Shore({ stage, dawn }: { stage: number; dawn: boolean }) {
  const def = useDef()
  return (
    <g>
      <path className="wakasa-surge" d="M0 288C60 282 120 290 180 286C240 282 300 292 360 288C420 284 480 292 540 288C600 284 650 290 680 286" fill="none" stroke="#DCEAF4" strokeWidth={1.4} opacity={0.3} />
      {!dawn && LUMINOUS.map(([x, y], k) => (
        <circle key={k} className="wakasa-hotaru" cx={num(x)} cy={num(y)} r={k % 4 ? 0.8 : 1.4} fill="#6AF0FF" style={{ animationDelay: `${num(noise(k + 410) * 4)}s`, opacity: 0 }} />
      ))}
      {SHORE_ROCKS.map((d) => <path key={d} d={d} fill={def.url('wakasa-shore')} />)}
      {SHORE_ROCKS.map((d) => <path key={`e${d}`} d={d} fill="none" stroke={dawn ? '#D8B8A0' : '#5A6878'} strokeWidth={0.8} opacity={0.4} />)}
      {SHORE_POOLS.map(([x, y, rx, ry]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#0C1820" />
          <ellipse cx={x + rx * 0.2} cy={y - ry * 0.2} rx={rx * 0.5} ry={ry * 0.3} fill={dawn ? '#FFD8B0' : '#C8DCF0'} opacity={0.4} />
        </g>
      ))}
      <path d={SHORE_KELP} fill="none" stroke="#2E3A14" strokeWidth={2} strokeLinecap="round" />
      <path d={SHORE_KELP} fill="none" stroke="#5E6E24" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
      {SHORE_SHELLS.map(([x, y], k) => (
        <g key={x} transform={`rotate(${k * 40 - 30} ${x} ${y})`}>
          <path d={`M${x - 3} ${y}C${x - 3} ${y - 3} ${x + 3} ${y - 3} ${x + 3} ${y}Z`} fill="#D8C8B8" />
          <path d={`M${x} ${y}L${x - 2} ${y - 2}M${x} ${y}L${x} ${y - 2.6}M${x} ${y}L${x + 2} ${y - 2}`} stroke="#8A7A6A" strokeWidth={0.3} />
        </g>
      ))}
      {CRABS.map((c, k) => (
        <path key={k} className="wakasa-crab" d={crab(c)} fill="#8A3A24" stroke="#4A1A10" strokeWidth={0.4} style={{ animationDelay: `${k * 1.6}s`, animationDuration: `${7 - stage}s` }} />
      ))}
      <TidePools stage={stage} dawn={dawn} />
      <Flotsam dawn={dawn} />
    </g>
  )
}

// Chuva fina e inclinada pelo vento, cada vez mais grossa; as gotas que batem no mar abrem anéis.
function Rain({ stage }: { stage: number }) {
  const count = RAIN[stage]
  if (count === 0) return null
  const lean = WIND[stage] * 0.4
  return (
    <g className="wakasa-rain" stroke="#A8B8CC" strokeWidth={0.6} strokeLinecap="round" opacity={0.5}>
      {Array.from({ length: count }, (_, k) => {
        const x = noise(k + 600) * (W + 60) - 30
        const y = noise(k + 601) * 300
        return <path key={k} d={`M${num(x)} ${num(y)}l${num(-lean * 0.3)} 12`} style={{ animationDelay: `${num(noise(k + 602) * 0.8)}s`, '--lean': `${num(-lean)}px` } as CSSProperties} />
      })}
      {Array.from({ length: Math.round(count / 3) }, (_, k) => (
        <ellipse key={`r${k}`} className="wakasa-splash" cx={num(noise(k + 700) * W)} cy={num(HORIZON + 20 + noise(k + 701) * 140)} rx="3" ry="0.8" fill="none" style={{ animationDelay: `${num(noise(k + 702) * 1.2)}s` }} />
      ))}
    </g>
  )
}

/*
 * Kūin-ji no alto do paredão: o pavilhão pequeno do templo onde a Yao Bikuni é lembrada, num patamar da rocha acima
 * da gruta, com o telhado de beirais curvos, os pilares, as portas de papel acesas por dentro, a lanterna pendurada
 * no beiral e a escada de pedra que sobe da boca da gruta até ele.
 */
const HALL_ROOF = 'M18 99L33 87.4C38 86 54 86 59 87.4L74 99Z'
const HALL_EAVES = 'M10 97.4C16 99.6 24 100.6 32 100.6H60C68 100.6 76 99.6 82 97.4L80 101.6C74 103 68 103.4 60 103.4H32C24 103.4 18 103 12 101.6Z'
const HALL_RIDGE = 'M32 87.4H60M30 86.2C30.6 84.4 32 83.6 33.4 84.6M62 86.2C61.4 84.4 60 83.6 58.6 84.6'
const HALL_TILES = Array.from({ length: 12 }, (_, k) => `M${num(35 + k * 2)} 88L${num(21 + k * 4.6)} 98.6`).join('')
const HALL_PILLARS = [26, 38, 54, 66]
const HALL_STAIRS: [number, number][] = [[98, 142], [94, 137], [90, 132], [86, 127], [82, 122], [78, 117]]
// Marco de pedra junto da gruta com o nome dela gravado de cima para baixo.
const STELE = 'M23 188V168C23 165 25.4 163 29 163C32.6 163 35 165 35 168V188Z'
const STELE_TEXT = ['八', '百', '比', '丘', '尼']
// Três jizō de pedra com o babador vermelho no patamar alto, cada um com o cata-vento de oferenda girando com o vento.
const JIZO: Pt[] = [[30, 57], [42, 56], [54, 55.4]]
const PINWHEEL = Array.from({ length: 4 }, (_, k) => `M0 0L${pt(polar(2.4, k * 90))}L${pt(polar(1.6, k * 90 + 50))}Z`).join('')
// Pinheiro torto que cresce da beira do paredão e se debruça sobre o mar, com as copas em almofada.
const CLIFF_PINE = 'M92 22C96 18 102 16 108 16C114 16 120 12 124 8M104 16C106 10 106 6 104 2M112 15C116 18 122 20 128 20'
const PINE_PADS: [Pt, number, number][] = [[[122, 6], 9, 3.4], [[128, 18], 8, 3], [[104, 0], 7, 3], [[114, 12], 6, 2.4]]

/*
 * Morcegos que saem da gruta na noite calma e voam em volta do paredão, batendo as asas; somem com a tempestade e de
 * manhã.
 */
const BAT_PATHS = ['M80 170C120 120 150 90 130 60C110 30 70 50 60 90C50 130 60 160 80 170', 'M90 160C140 140 170 100 150 70C130 40 90 70 100 110C110 140 80 150 90 160', 'M70 180C40 140 20 100 40 70C60 40 100 60 90 100C80 140 100 170 70 180']
const BAT = 'M0 0C-1.4 -1.6 -3.2 -2.2 -5 -1.4C-4 -0.6 -3.6 0.4 -3.8 1C-2.4 0.4 -1.2 0.6 0 1.4C1.2 0.6 2.4 0.4 3.8 1C3.6 0.4 4 -0.6 5 -1.4C3.2 -2.2 1.4 -1.6 0 0Z'
function Bats() {
  if (STILL) return null
  return (
    <g fill="#05070A">
      {BAT_PATHS.map((path, k) => (
        <g key={path}>
          <animateMotion path={path} dur={`${9 + k * 2.4}s`} repeatCount="indefinite" rotate="auto" />
          <path className="wakasa-bat" d={BAT} style={{ animationDelay: `${k * 0.13}s` }} transform={`scale(${num(0.9 - k * 0.12)})`} />
        </g>
      ))}
    </g>
  )
}

// O templo, a escada, o marco, os jizō com os cata-ventos e o pinheiro da beira do paredão.
function Temple({ stage, dawn }: { stage: number; dawn: boolean }) {
  const def = useDef()
  const lit = !dawn && stage < 3
  const wood = dawn ? '#3A2A2A' : '#120E10'
  const roof = dawn ? '#3A3E4C' : '#0C1018'
  return (
    <g>
      {HALL_STAIRS.map(([x, y]) => (
        <g key={y}>
          <rect x={x - 8} y={y} width="10" height="3.4" fill="#1C2028" />
          <path d={`M${x - 8} ${y}h10`} stroke={dawn ? '#C8A890' : '#4A5868'} strokeWidth={0.6} opacity={0.6} />
        </g>
      ))}
      <rect x="18" y="103" width="56" height="9" fill={wood} />
      {lit && <rect x="26" y="103.4" width="40" height="8.2" fill={def.url('wakasa-shoji')} className="wakasa-glow" />}
      <path d="M26 104V111.6M32.6 104V111.6M46 104V111.6M59.4 104V111.6M66 104V111.6M26 107.8H66" stroke={wood} strokeWidth={0.6} />
      {HALL_PILLARS.map((x) => <rect key={x} x={x - 1} y="102" width="2" height="11" fill={wood} />)}
      <rect x="14" y="112.4" width="64" height="2.6" fill="#2A2E36" />
      <path d={HALL_ROOF} fill={roof} />
      <path d={HALL_TILES} fill="none" stroke={dawn ? '#5A5E70' : '#1E2430'} strokeWidth={0.5} />
      <path d={HALL_EAVES} fill={roof} />
      <path d="M10 97.4C16 99.6 24 100.6 32 100.6H60C68 100.6 76 99.6 82 97.4" fill="none" stroke={dawn ? '#E8C0A0' : '#5A6E8A'} strokeWidth={0.6} opacity={0.6} />
      <path d={HALL_RIDGE} fill="none" stroke={roof} strokeWidth={1.4} strokeLinecap="round" />
      {/* Lanterna de papel pendurada no beiral, que balança com o vento. */}
      <g className="wakasa-swing" style={{ '--wind': `${WIND[stage] * 0.3}deg` } as CSSProperties}>
        <path d="M46 103.4V106" stroke="#1A1410" strokeWidth={0.4} />
        <ellipse cx="46" cy="108.4" rx="2" ry="2.6" fill={lit ? '#FFC870' : '#4A3A2A'} className={lit ? 'wakasa-glow' : undefined} />
        <path d="M44.2 107.4H47.8M44.2 109.4H47.8" stroke="#8A5A2A" strokeWidth={0.3} />
      </g>
      {lit && <Glow id="wakasa-hall-glow" at={[46, 108]} r={18} color="#FFC870" strength={0.35} />}
      <Furin stage={stage} />
      <Basin dawn={dawn} />

      <path d={STELE} fill="#3A4048" />
      <path d="M23 168C23 165 25.4 163 29 163C32.6 163 35 165 35 168" fill="none" stroke={dawn ? '#D8B8A0' : '#6A7888'} strokeWidth={0.6} />
      <path d="M21 188H37V190.6H21Z" fill="#2A3038" />
      <Ema stage={stage} dawn={dawn} />
      {STELE_TEXT.map((c, k) => <text key={c} x="29" y={170.4 + k * 3.8} fontSize="3.2" textAnchor="middle" fill="#14181E" opacity={0.85}>{c}</text>)}
      {/* Flores de camélia deixadas no pé do marco. */}
      <circle cx="25.6" cy="189.4" r="1.2" fill="#F8F6F0" />
      <circle cx="32" cy="189.6" r="1" fill="#F8F6F0" />

      {JIZO.map(([x, y], k) => (
        <g key={x}>
          <path d={`M${x - 2.6} ${y}C${x - 2.8} ${y - 4} ${x - 2} ${y - 6} ${x} ${y - 6}C${x + 2} ${y - 6} ${x + 2.8} ${y - 4} ${x + 2.6} ${y}Z`} fill="#4A5058" />
          <circle cx={x} cy={y - 7.6} r="2" fill="#5A6068" />
          <path d={`M${x - 2.2} ${y - 5.4}L${x + 2.2} ${y - 5.4}L${x} ${y - 2.4}Z`} fill={dawn ? '#C8483A' : '#6A2020'} />
          <g transform={`translate(${x + 3.6} ${y - 8})`}>
            <path d="M0 0V8" stroke="#2A2018" strokeWidth={0.4} />
            <g className="wakasa-pinwheel" style={{ animationDuration: `${num(4 / (1 + WIND[stage] / 10))}s`, animationDelay: `${k * 0.3}s` }}>
              <path d={PINWHEEL} fill={['#C8483A', '#E8C060', '#5A8AC8'][k]} opacity={dawn ? 0.9 : 0.55} />
            </g>
          </g>
        </g>
      ))}

      <g className="wakasa-bush" style={{ '--wind': `${WIND[stage] * 0.06}deg`, transformOrigin: '92px 22px' } as CSSProperties}>
        <path d={CLIFF_PINE} fill="none" stroke="#14100C" strokeWidth={2.2} strokeLinecap="round" />
        {PINE_PADS.map(([at, rx, ry], k) => (
          <g key={k}>
            <ellipse cx={at[0]} cy={at[1]} rx={rx} ry={ry} fill="#0C1A12" />
            <path d={`M${at[0] - rx * 0.8} ${at[1] - ry * 0.4}Q${at[0]} ${at[1] - ry * 1.2} ${at[0] + rx * 0.8} ${at[1] - ry * 0.4}`} fill="none" stroke={dawn ? '#6A8A60' : '#2A4A36'} strokeWidth={0.6} />
          </g>
        ))}
      </g>
    </g>
  )
}

/*
 * Detalhes da monja, por cima do desenho dela: a estola (kesa) cor de terra cruzando o peito, as dobras do hábito, o
 * rosário (juzu) pendurado da mão do ramo e o cajado de argolas encostado na rocha, que tilinta com o vento.
 */
const KESA = 'M84 182L100 200L98 204L82 186Z'
const JUZU = Array.from({ length: 14 }, (_, k): Pt => add([106, 202], polar(3.4, k * (360 / 14))))
const STAFF = 'M118 214L124 176'
const STAFF_RINGS = 'M122.4 178.6a2.4 2.4 0 1 0 3.2 -1.6M121.6 180.2a2.4 2.4 0 1 1 -1 3'
function NunDetail({ dawn }: { dawn: boolean }) {
  return (
    <g>
      <path d={KESA} fill={dawn ? '#6A4A30' : '#3A2A1C'} />
      <path d="M84 184L98 202" stroke="#1E1610" strokeWidth={0.4} />
      <path d="M88 200C87.6 204 87.8 208 88.6 212M96 200C96.4 204 96.2 208 95.4 212" fill="none" stroke="#1E1E26" strokeWidth={0.5} />
      {JUZU.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k === 0 ? 0.8 : 0.5} fill={k === 0 ? '#C8A060' : '#6A3A20'} />)}
      <path d={STAFF} stroke="#3A2A1A" strokeWidth={0.8} strokeLinecap="round" />
      <g className="wakasa-shide" style={{ '--wind': '4deg' } as CSSProperties}>
        <path d={STAFF_RINGS} fill="none" stroke={dawn ? '#E8C878' : '#8A7A50'} strokeWidth={0.5} />
      </g>
    </g>
  )
}

/*
 * Mais céu. Na noite calma passam estrelas cadentes e a lua tem a coroa de anéis coloridos da umidade do mar; com a
 * tempestade, farrapos de nuvem baixa correm rentes ao horizonte e relâmpagos distantes caem no mar alto; ao amanhecer,
 * os raios de sol abrem entre as nuvens, a estrela da manhã ainda brilha e um arco-íris pálido fica onde a chuva
 * passou.
 */
const METEORS: [Pt, number, number][] = [[[120, 24], 40, 0], [[420, 16], 52, 6.5], [[260, 40], 34, 11]]
function Meteors() {
  const def = useDef()
  if (STILL) return null
  return (
    <g>
      {METEORS.map(([[x, y], len, delay]) => (
        <path key={x} className="wakasa-meteor" d={`M${x} ${y}l${len} ${num(len * 0.36)}`} stroke={def.url('wakasa-meteor')} strokeWidth={0.8} strokeLinecap="round" style={{ animationDelay: `${delay}s` }} />
      ))}
    </g>
  )
}

// Coroa da lua: anéis de difração, do azul de dentro para o vermelho de fora, que somem quando as nuvens fecham.
const CORONA: [number, string][] = [[1.9, '#C8DCFF'], [2.5, '#F4E8C0'], [3.1, '#F0C0B0'], [3.8, '#B8C8F0']]
function Corona({ stage }: { stage: number }) {
  const strength = [0.09, 0.05, 0, 0, 0][stage]
  if (strength === 0) return null
  return (
    <g fill="none">
      {CORONA.map(([k, color], n) => <circle key={k} cx={MOON[0]} cy={MOON[1]} r={MOON_R * k} stroke={color} strokeWidth={6 - n} opacity={strength * (1 - n * 0.18)} />)}
    </g>
  )
}

// Farrapos de nuvem baixa (fractus) que o vento leva rente ao horizonte, cada vez mais e mais depressa.
const SCUD: [number, number, number][] = [[110, 30, 0], [128, 22, 2.6], [102, 40, 5.1], [136, 26, 7.4], [118, 34, 9.8], [96, 28, 12.2]]
function Scud({ stage }: { stage: number }) {
  if (stage < 2 || stage === 4) return null
  return (
    <g fill="#1A2030">
      {SCUD.slice(0, stage * 2).map(([y, w, delay], k) => (
        <path key={k} className="wakasa-scud" d={blob([0, y], w, w * 0.16, k * 17 + 3, 0.45)} opacity={0.75} style={{ animationDelay: `${-delay}s`, animationDuration: `${num(22 - stage * 4)}s` }} />
      ))}
    </g>
  )
}

// Relâmpagos longe, no mar alto: forquilhas curtas que caem no horizonte de tempos em tempos, com o clarão baixo.
const FAR_BOLTS: [number, string][] = [[180, 'M0 0L-3 8L1 9L-4 20'], [470, 'M0 0L2 6L-1 8L3 18M2 6L6 11'], [620, 'M0 0L-2 7L2 8L-1 16']]
function FarLightning({ stage }: { stage: number }) {
  if (stage < 2 || stage === 4) return null
  return (
    <g>
      {FAR_BOLTS.slice(0, stage === 3 ? 3 : 2).map(([x, d], k) => (
        <g key={x} className="wakasa-far-bolt" style={{ animationDelay: `${num(k * 2.7 + 1)}s` }}>
          <ellipse cx={x} cy={HORIZON - 4} rx="30" ry="12" fill="#C8D8FF" opacity={0.25} />
          <path d={d} transform={`translate(${x} ${HORIZON - 22})`} fill="none" stroke="#F0F4FF" strokeWidth={0.7} strokeLinejoin="round" />
        </g>
      ))}
    </g>
  )
}

// Amanhecer: raios de sol em leque a partir do sol nascente, a estrela da manhã e o arco-íris pálido sobre a costa.
const SUN: Pt = [470, HORIZON]
const RAYS = Array.from({ length: 9 }, (_, k) => {
  const a = -160 + k * 17.5
  return `M${pt(SUN)}L${pt(add(SUN, polar(260, a - 2)))}L${pt(add(SUN, polar(260, a + 2)))}Z`
})
const RAINBOW: [number, string][] = [[0, '#E89090'], [3, '#F0C890'], [6, '#E8E8A0'], [9, '#A0D8A8'], [12, '#90B0E0'], [15, '#B098D8']]
function Dawn() {
  const def = useDef()
  return (
    <g>
      {RAYS.map((d, k) => <path key={k} className="wakasa-ray" d={d} fill={def.url('wakasa-ray')} style={{ animationDelay: `${num(k * 0.7)}s` }} />)}
      <g className="wakasa-star" style={{ animationDuration: '2s' }}>
        <circle cx="612" cy="34" r="1.4" fill="#FFF8E8" />
        <path d="M612 30V38M608 34H616" stroke="#FFF8E8" strokeWidth={0.3} opacity={0.7} />
      </g>
      <g className="wakasa-rainbow" fill="none" opacity={0.22}>
        {RAINBOW.map(([dr, color]) => <path key={color} d={`M${-20 + dr} ${HORIZON}A${150 - dr} ${130 - dr} 0 0 1 ${280 - dr} ${HORIZON}`} stroke={color} strokeWidth={3} />)}
      </g>
    </g>
  )
}

/*
 * Reflexo dos fogos de pesca no mar: cada fogo aceso estende abaixo de si uma coluna de traços que tremem com a
 * ondulação, mais curta quando o mar cresce e as ondas quebram o reflexo.
 */
function FireReflections({ stage }: { stage: number }) {
  const reach = 14 / SWELL[stage]
  return (
    <g stroke="#FFC870" strokeLinecap="round">
      {FIRES.slice(0, FIRES_LEFT[stage]).map(([x, y], k) =>
        Array.from({ length: 5 }, (_, n) => (
          <path
            key={`${k} ${n}`}
            className="wakasa-glitter"
            d={`M${num(x - 1.6 + n * 0.3)} ${num(y + 2 + (n * reach) / 5)}h${num(3.2 - n * 0.5)}`}
            strokeWidth={0.5}
            opacity={0.6 - n * 0.1}
            style={{ animationDelay: `${num(noise(k * 5 + n + 900) * 2)}s` }}
          />
        )),
      )}
    </g>
  )
}

/*
 * Salto de um bicho do mar: ele sai da água num arco, cai do outro lado e cada ponta do arco abre um anel na água.
 * Tainhas (bora) saltam no mar calmo da noite; golfinhos passam em fila ao amanhecer.
 */
type Jump = { at: Pt; span: number; height: number; delay: number; dur: number }
const BORA = 'M-4 0C-2 -1.6 2 -1.6 4 0C2 1.6 -2 1.6 -4 0ZM-4 0L-6.4 -1.6V1.6Z'
const BORA_LIGHT = 'M-2 -0.6C0 -1.2 2 -1.2 3.4 -0.4'
const DOLPHIN = 'M-10 0C-8 -3 -2 -4.4 4 -3.6C7 -3.2 9 -2 10.4 -0.6L12 -0.2L10.2 0.4C8 1.6 2 2.2 -4 1.4L-8 2.6L-9.4 4L-10 1.6L-12.4 0.6Z'
const DOLPHIN_FIN = 'M0 -4C0.6 -6.4 2 -7.4 3.4 -7.6C2.6 -6.2 2.4 -5 2.6 -3.8Z'
const BORA_JUMPS: Jump[] = [
  { at: [150, 210], span: 30, height: 22, delay: 0, dur: 9 },
  { at: [480, 186], span: 22, height: 16, delay: 4.2, dur: 11 },
  { at: [620, 236], span: 34, height: 26, delay: 7.6, dur: 10 },
]
const DOLPHIN_JUMPS: Jump[] = [
  { at: [300, 196], span: 60, height: 24, delay: 0, dur: 6 },
  { at: [330, 204], span: 60, height: 22, delay: 0.5, dur: 6 },
  { at: [360, 200], span: 56, height: 20, delay: 1.1, dur: 6 },
]
function Leap({ jump: { at: [x, y], span, height, delay, dur }, children }: { jump: Jump; children: ReactNode }) {
  const timing = { dur: `${dur}s`, begin: `${delay}s`, repeatCount: 'indefinite' }
  const path = `M${x} ${y}Q${x + span / 2} ${y - height * 2} ${x + span} ${y}`
  const ring = (cx: number, t: number) => (
    <ellipse cx={cx} cy={y} rx="1" ry="0.4" fill="none" stroke="#C8DCF0" strokeWidth={0.5} opacity={0}>
      <animate attributeName="rx" values="1;1;8;8" keyTimes={`0;${t};${num(t + 0.14)};1`} {...timing} />
      <animate attributeName="ry" values="0.4;0.4;1.8;1.8" keyTimes={`0;${t};${num(t + 0.14)};1`} {...timing} />
      <animate attributeName="opacity" values="0;0;0.8;0;0" keyTimes={`0;${num(t - 0.001)};${t};${num(t + 0.14)};1`} {...timing} />
    </ellipse>
  )
  return (
    <g>
      <g opacity={0}>
        <animateMotion path={path} rotate="auto" keyPoints="0;0;1;1" keyTimes="0;0.1;0.22;1" calcMode="linear" {...timing} />
        <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.099;0.1;0.22;0.221;1" {...timing} />
        {children}
      </g>
      {ring(x, 0.1)}
      {ring(x + span, 0.22)}
    </g>
  )
}
function Leapers({ stage, dawn }: { stage: number; dawn: boolean }) {
  if (STILL) return null
  if (dawn) {
    return (
      <g>
        {DOLPHIN_JUMPS.map((jump) => (
          <Leap key={jump.at[0]} jump={jump}>
            <path d={DOLPHIN} fill="#4A5868" />
            <path d={DOLPHIN_FIN} fill="#3A4656" />
            <path d="M-8 -1.4C-4 -3.4 2 -3.8 8 -2.4" fill="none" stroke="#E8D0C0" strokeWidth={0.5} opacity={0.7} />
            <circle cx="7.4" cy="-1.4" r="0.4" fill="#14181E" />
          </Leap>
        ))}
      </g>
    )
  }
  if (stage >= 2) return null
  return (
    <g>
      {BORA_JUMPS.map((jump) => (
        <Leap key={jump.at[0]} jump={jump}>
          <path d={BORA} fill="#8A9AAC" />
          <path d={BORA_LIGHT} fill="none" stroke="#E8F0FF" strokeWidth={0.35} />
          <circle cx="2.6" cy="-0.3" r="0.3" fill="#0A0E14" />
        </Leap>
      ))}
    </g>
  )
}

/*
 * Águas-vivas (mizu-kurage) logo abaixo da superfície perto da costa: a campânula translúcida pulsa, com os quatro
 * anéis claros das gônadas, e os tentáculos e os braços orais ondulam atrás; somem quando o mar fica bravo.
 */
const JELLIES: [Pt, number][] = [[[118, 264], 1], [[218, 274], 0.8], [[500, 270], 0.9], [[540, 254], 0.7], [[452, 290], 0.6]]
const BELL = 'M-6 0C-6 -5 -3.4 -7 0 -7C3.4 -7 6 -5 6 0C4 0.8 -4 0.8 -6 0Z'
const BELL_SQUEEZED = 'M-5 0.4C-5.4 -5.4 -3 -7.8 0 -7.8C3 -7.8 5.4 -5.4 5 0.4C3.4 1 -3.4 1 -5 0.4Z'
const TENTACLES = ['M-5 0.4C-5.6 3 -4.4 5 -5.2 8', 'M-2 0.8C-2.6 4 -1.4 6.4 -2.4 10', 'M2 0.8C2.6 4 1.4 6.4 2.4 10', 'M5 0.4C5.6 3 4.4 5 5.2 8']
const TENTACLES_SWAY = ['M-5 0.4C-4.4 3 -5.8 5 -4.6 8', 'M-2 0.8C-1.4 4 -2.8 6.4 -1.6 10', 'M2 0.8C1.4 4 2.8 6.4 1.6 10', 'M5 0.4C4.4 3 5.8 5 4.6 8']
function Jellyfish({ stage, dawn }: { stage: number; dawn: boolean }) {
  if (stage >= 3) return null
  const pulse = (a: string, b: string, n: number) => !STILL && <animate attributeName="d" values={`${a};${b};${a}`} dur={`${2.4 + n * 0.3}s`} repeatCount="indefinite" />
  return (
    <g opacity={dawn ? 0.3 : 0.5 - stage * 0.12}>
      {JELLIES.map(([[x, y], k], n) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <g className="wakasa-jelly" style={{ animationDelay: `${num(n * 1.3)}s` }}>
            <path d={BELL} fill="#C8E0F0" opacity={0.4}>{pulse(BELL, BELL_SQUEEZED, n)}</path>
            <path d={BELL} fill="none" stroke="#E8F4FF" strokeWidth={0.4}>{pulse(BELL, BELL_SQUEEZED, n)}</path>
            {[-2.6, -0.9, 0.9, 2.6].map((cx) => <circle key={cx} cx={cx} cy="-3.4" r="0.9" fill="none" stroke="#F0D8F0" strokeWidth={0.4} opacity={0.8} />)}
            <g fill="none" stroke="#D8ECFF" strokeWidth={0.3} strokeLinecap="round" opacity={0.7}>
              {TENTACLES.map((d, j) => <path key={d} d={d}>{pulse(d, TENTACLES_SWAY[j], n)}</path>)}
            </g>
            {!dawn && <circle cy="-3" r="7" fill="#9AE8FF" opacity={0.08} />}
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Farol na ponta da serra da direita: a torre branca, a galeria, a lanterna e o facho que varre o mar, indo e vindo.
 * O farol não apaga com a tempestade (é quando mais se precisa dele); ao amanhecer fica apagado.
 */
const LIGHTHOUSE: Pt = [662, 128]
const TOWER = 'M-2.4 0L-1.6 -14H1.6L2.4 0Z'
const BEAM = 'M0 0L-110 -10L-110 10Z'
function Lighthouse({ dawn }: { dawn: boolean }) {
  const def = useDef()
  return (
    <g transform={`translate(${pt(LIGHTHOUSE)})`}>
      {!dawn && (
        <g className="wakasa-beam" style={{ transformOrigin: '0 -16px' }}>
          <path d={BEAM} transform="translate(0 -16)" fill={def.url('wakasa-beam')} />
        </g>
      )}
      <path d={TOWER} fill={dawn ? '#E8E0DC' : '#5A6474'} />
      <path d="M-2 -5H2M-1.8 -10H1.8" stroke={dawn ? '#C8483A' : '#3A2A2A'} strokeWidth={1.2} />
      <path d="M-2.6 -14H2.6V-15H-2.6Z" fill="#1A1E26" />
      <rect x="-1.2" y="-17.4" width="2.4" height="2.4" fill={dawn ? '#8A96A4' : '#FFF4C8'} className={dawn ? undefined : 'wakasa-glow'} />
      <path d="M-1.6 -17.4L0 -19.4L1.6 -17.4Z" fill="#1A1E26" />
      <path d="M-3.6 0H3.6V1.2H-3.6Z" fill="#2A303A" />
      {!dawn && <circle cy="-16" r="6" fill={def.url('wakasa-fire')} opacity={0.6} />}
    </g>
  )
}

/*
 * Casas do porto de Obama ao pé do monte (telhados de duas águas, com as janelas acesas, que apagam com a tempestade
 * como as luzes da cidade) e o pagode de três andares do Myōtsū-ji na encosta do Aoba, com o mastro de anéis no alto.
 */
const HOUSES: [number, number, number][] = [[206, 146, 7], [216, 145, 9], [228, 146, 6], [240, 144.6, 8], [254, 145.4, 10], [268, 146, 7], [282, 145, 9], [296, 146.4, 6]]
const house = ([x, y, w]: [number, number, number]) => `M${x} ${y + 4}V${y}L${x + w / 2} ${y - w * 0.4}L${x + w} ${y}V${y + 4}Z`
const PAGODA: Pt = [184, 124]
const PAGODA_TIERS = [0, 1, 2].map((k) => {
  const w = 9 - k * 2
  const y = -k * 5
  return `M${-w} ${y}C${-w / 2} ${y - 1} ${w / 2} ${y - 1} ${w} ${y}L${w * 0.55} ${y - 1.6}H${-w * 0.55}Z M${-w * 0.45} ${y}V${y + 3.4}H${w * 0.45}V${y}Z`
}).join('')
function Harbor({ stage, dawn }: { stage: number; dawn: boolean }) {
  const roof = dawn ? '#4A4E62' : '#0C121E'
  const shown = 1 - stage * 0.25
  return (
    <g>
      {HOUSES.map((h, k) => (
        <g key={h[0]}>
          <path d={house(h)} fill={roof} />
          {!dawn && k < HOUSES.length * shown && <rect x={h[0] + h[2] * 0.3} y={h[1] + 1} width={h[2] * 0.3} height="1.6" fill="#FFD890" opacity={0.8} className="wakasa-town" style={{ animationDelay: `${k * 0.4}s` }} />}
        </g>
      ))}
      <g transform={`translate(${pt(PAGODA)})`}>
        <path d={PAGODA_TIERS} fill={dawn ? '#4A4458' : '#0C1220'} />
        <path d="M0 -11.6V-18" stroke={dawn ? '#8A7A60' : '#1A2030'} strokeWidth={0.6} />
        <path d="M-0.8 -13H0.8M-0.8 -14.2H0.8M-0.8 -15.4H0.8" stroke={dawn ? '#8A7A60' : '#1A2030'} strokeWidth={0.4} />
      </g>
    </g>
  )
}

/*
 * Névoa do mar: faixas baixas que correm rentes à água devagar. Na noite calma é um véu fino prateado pela lua; no
 * amanhecer, a bruma rosada que o sol começa a desfazer. Na tempestade o vento a leva embora.
 */
const FOG: [number, number, number][] = [[156, 3, 0], [168, 4, 5], [184, 5, 11], [204, 4, 17]]
function SeaFog({ stage, dawn }: { stage: number; dawn: boolean }) {
  const def = useDef()
  if (stage >= 2 && !dawn) return null
  return (
    <g>
      {FOG.map(([y, h, delay], k) => (
        <rect
          key={y}
          className="wakasa-fog"
          x="-120"
          y={y - h}
          width={W + 240}
          height={h * 2}
          fill={def.url(dawn ? 'wakasa-fog-dawn' : 'wakasa-fog')}
          opacity={dawn ? 0.55 - k * 0.08 : 0.35 - stage * 0.15}
          style={{ animationDelay: `${-delay}s`, animationDuration: `${40 + k * 8}s` }}
        />
      ))}
    </g>
  )
}

/*
 * Cortinas de chuva ao longe (a partir de 50%): faixas escuras que descem das nuvens até o horizonte e andam com o
 * vento. A chuva que escorre pelas fendas do paredão (CLIFF_STREAMS) fica com a gruta.
 */
const CURTAINS: [number, number][] = [[160, 70], [340, 50], [520, 80], [640, 40]]
const CLIFF_STREAMS = ['M100 90C104 104 108 118 114 132', 'M70 120C72 132 76 144 80 150', 'M30 160C32 180 34 196 36 214', 'M124 150C130 166 138 182 146 200']
function RainVeils({ stage }: { stage: number }) {
  const def = useDef()
  if (stage < 2 || stage === 4) return null
  return (
    <g>
      {CURTAINS.slice(0, stage === 3 ? 4 : 2).map(([x, w], k) => (
        <path
          key={x}
          className="wakasa-curtain"
          d={`M${x} 70H${x + w}L${x + w - 14} ${HORIZON}H${x - 14}Z`}
          fill={def.url('wakasa-curtain')}
          style={{ '--drift': `${WIND[stage] * 1.2}px`, animationDelay: `${-k * 3}s` } as CSSProperties}
        />
      ))}
    </g>
  )
}

/*
 * Vida das pedras da frente. Ouriços-do-mar (uni) negros e espinhosos nas fendas, estrelas-do-mar alaranjadas, cracas
 * em colônia, mexilhões e lapas; nas poças, anêmonas com os tentáculos ondulando e algas que balançam; um ermitão que
 * atravessa a pedra devagar com a concha, e as baratas-da-praia (funamushi) que correm em bando pela rocha.
 */
const URCHINS: [Pt, number][] = [[[18, 304], 3.4], [[62, 312], 2.8], [[598, 318], 3.2], [[662, 322], 2.6], [[190, 324], 2.2]]
const urchinSpines = ([x, y]: Pt, r: number) => Array.from({ length: 16 }, (_, k) => {
  const a = -180 + k * 12
  return `M${pt(add([x, y], polar(r * 0.7, a)))}L${pt(add([x, y], polar(r * (1.7 + noise(k + x) * 0.6), a)))}`
}).join('')
const STARFISH: [Pt, number, number][] = [[[44, 318], 4, 20], [[624, 300], 3.4, -10], [[170, 326], 3, 40]]
const star = (r: number) => Array.from({ length: 10 }, (_, k) => `${k ? 'L' : 'M'}${pt(polar(k % 2 ? r * 0.42 : r, k * 36 - 90))}`).join('') + 'Z'
const BARNACLES: Pt[] = Array.from({ length: 26 }, (_, i): Pt => i < 14 ? [8 + noise(i + 950) * 60, 290 + noise(i + 951) * 10] : [570 + noise(i + 952) * 90, 302 + noise(i + 953) * 10])
const MUSSELS: [Pt, number][] = [[[72, 318], 30], [[76, 320], 10], [[80, 318], 50], [[650, 316], -20], [[655, 318], 0], [[588, 310], 40]]
const LIMPETS: Pt[] = [[28, 290], [36, 288], [606, 304], [640, 306], [176, 318]]
const ANEMONES: [Pt, string][] = [[[36, 300], '#C85A6A'], [[46, 301], '#6AA878'], [[612, 315], '#D8885A'], [[624, 315], '#C85A6A']]
const anemone = (spread: number) => Array.from({ length: 9 }, (_, k) => {
  const a = -160 + k * 17.5
  return `M0 0Q${pt(polar(1.6, a - spread))} ${pt(polar(2.6, a + spread))}`
}).join('')
const POOL_WEED = ['M34 302c-1 -2 0 -4 -1 -6', 'M48 302c1 -2 0 -3.4 1 -5', 'M614 316c-1 -2 0 -4 -1 -5.6', 'M174 323c1 -1.6 0 -3 1 -4.4']
const HERMIT_PATH = 'M592 312C604 310 616 312 628 310C640 308 652 310 664 312'
const SLATERS: number[] = [0, 0.4, 0.9, 1.3, 1.8]
function TidePools({ stage, dawn }: { stage: number; dawn: boolean }) {
  const lit = dawn ? '#F8D8B8' : '#9AB0C8'
  return (
    <g>
      {BARNACLES.map(([x, y], k) => (
        <g key={k}>
          <circle cx={num(x)} cy={num(y)} r={0.9 + (k % 3) * 0.2} fill="#8A8A80" />
          <path d={`M${num(x - 0.4)} ${num(y)}h0.8`} stroke="#2A2A26" strokeWidth={0.3} />
        </g>
      ))}
      {MUSSELS.map(([[x, y], rot]) => (
        <g key={`${x} ${y}`} transform={`rotate(${rot} ${x} ${y})`}>
          <ellipse cx={x} cy={y} rx="2.4" ry="1.1" fill="#141A2A" />
          <path d={`M${x - 2} ${y - 0.3}Q${x} ${y - 1} ${x + 2} ${y - 0.3}`} fill="none" stroke="#4A5A7A" strokeWidth={0.3} />
        </g>
      ))}
      {LIMPETS.map(([x, y]) => (
        <g key={x}>
          <path d={`M${x - 1.8} ${y}Q${x} ${y - 2.4} ${x + 1.8} ${y}Z`} fill="#A89A88" />
          <path d={`M${x} ${y - 1.4}L${x - 1} ${y}M${x} ${y - 1.4}L${x + 1} ${y}`} stroke="#6A5A4A" strokeWidth={0.2} />
        </g>
      ))}
      {URCHINS.map(([at, r]) => (
        <g key={at[0]}>
          <path d={urchinSpines(at, r)} stroke="#0A0A12" strokeWidth={0.4} strokeLinecap="round" />
          <circle cx={at[0]} cy={at[1]} r={r} fill="#14121E" />
          <circle cx={at[0] - r * 0.3} cy={at[1] - r * 0.3} r={r * 0.35} fill={lit} opacity={0.25} />
        </g>
      ))}
      {STARFISH.map(([[x, y], r, rot]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${rot})`}>
          <path d={star(r)} fill={dawn ? '#E8784A' : '#8A4A30'} stroke="#4A2010" strokeWidth={0.3} strokeLinejoin="round" />
          {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={num(polar(r * 0.5, k * 72 - 90)[0])} cy={num(polar(r * 0.5, k * 72 - 90)[1])} r="0.3" fill="#F8C8A0" opacity={0.7} />)}
        </g>
      ))}
      {ANEMONES.map(([[x, y], color], k) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={anemone(10)} fill="none" stroke={color} strokeWidth={0.6} strokeLinecap="round">
            {!STILL && <animate attributeName="d" values={`${anemone(10)};${anemone(-6)};${anemone(10)}`} dur={`${3 + k * 0.4}s`} repeatCount="indefinite" />}
          </path>
          <ellipse rx="1.2" ry="0.5" fill={shade(color, 0.6)} />
        </g>
      ))}
      <g fill="none" stroke="#3E6A2A" strokeWidth={0.6} strokeLinecap="round">
        {POOL_WEED.map((d, k) => <path key={d} className="wakasa-weed" d={d} style={{ animationDelay: `${k * 0.6}s` }} />)}
      </g>
      {!STILL && stage < 3 && (
        <g>
          <g>
            <animateMotion path={HERMIT_PATH} dur="40s" repeatCount="indefinite" />
            <path d="M-2.6 0C-2.6 -2.6 -1 -4 1 -4C3 -4 4 -2.6 4 -1C4 0.4 3 0.8 2 0.8H-2Z" fill="#C8B8A0" stroke="#6A5A4A" strokeWidth={0.3} />
            <path d="M1 -4C0 -3 0 -1.6 1.2 -1.4C2.2 -1.2 2.6 -2.2 2 -2.8" fill="none" stroke="#6A5A4A" strokeWidth={0.3} />
            <path className="wakasa-legs" d="M-2.4 0L-4 1.4M-1.6 0.4L-3 1.8M-3 -0.6L-4.6 -1.4" stroke="#B8483A" strokeWidth={0.4} strokeLinecap="round" />
            <circle cx="-3.4" cy="-1.6" r="0.35" fill="#14181E" />
          </g>
          <g fill="#2A2A2E">
            {SLATERS.map((delay) => (
              <g key={delay}>
                <animateMotion path="M10 296C24 292 40 294 56 298C66 300 74 306 80 312" dur="3.4s" begin={`${delay}s`} repeatCount="indefinite" rotate="auto" />
                <ellipse rx="1.2" ry="0.5" />
                <path d="M1.2 0l0.8 -0.6M1.2 0l0.8 0.6" stroke="#2A2A2E" strokeWidth={0.2} />
              </g>
            ))}
          </g>
        </g>
      )}
    </g>
  )
}

/*
 * Boia de vidro (ukidama) verde presa na rede de corda que o mar trouxe e largou entre as pedras, com o reflexo do
 * luar; e o tronco de madeira à deriva, liso e prateado de sal, com a corda velha enrolada.
 */
function Flotsam({ dawn }: { dawn: boolean }) {
  const def = useDef()
  return (
    <g>
      <g transform="translate(214 322)">
        <circle r="6" fill={def.url('wakasa-float')} />
        <path d="M-6 0H6M0 -6V6M-4.2 -4.2L4.2 4.2M-4.2 4.2L4.2 -4.2" stroke="#8A7A50" strokeWidth={0.4} opacity={0.8} />
        <circle r="6" fill="none" stroke="#2A4A3A" strokeWidth={0.4} />
        <ellipse cx="-2" cy="-2.4" rx="1.6" ry="0.9" fill={dawn ? '#FFE8D0' : '#E8F4FF'} opacity={0.7} transform="rotate(-30 -2 -2.4)" />
        <path d="M2 4C4 3 5 1 5.4 -1" fill="none" stroke="#9AFFD0" strokeWidth={0.4} opacity={0.4} />
        <path d="M5 2C8 4 10 4 12 6" fill="none" stroke="#8A7A50" strokeWidth={0.6} strokeLinecap="round" />
      </g>
      <g transform="translate(486 326) rotate(-4)">
        <path d="M-28 -2C-20 -4 10 -4 26 -3C30 -2.6 30 2.6 26 3H-28C-31 2 -31 -1 -28 -2Z" fill={dawn ? '#8A7E78' : '#2E3238'} />
        <path d="M-24 -1H20M-20 1.4H14" stroke={dawn ? '#B8AEA8' : '#4A5058'} strokeWidth={0.4} />
        <ellipse cx="27" cy="0" rx="1.6" ry="2.6" fill={dawn ? '#A89A90' : '#3A3E44'} />
        <path d="M27 -1.6A1 1.4 0 1 0 27.4 1.4" fill="none" stroke="#1A1E22" strokeWidth={0.3} />
        <path d="M-8 -3.6C-7 0 -7 2 -8 3.4M-5 -3.6C-4 0 -4 2 -5 3.4M-2 -3.6C-1 0 -1 2 -2 3.4" fill="none" stroke="#8A7A50" strokeWidth={0.7} />
        <path d="M-2 3.4C0 5 2 5.6 4 5" fill="none" stroke="#8A7A50" strokeWidth={0.6} strokeLinecap="round" />
      </g>
    </g>
  )
}

/*
 * A onda que vem e vai nas pedras: a franja de espuma rendada que sobe e recua, os anéis da chuva nas poças e, com o
 * mar crescido, os respingos que estouram nas pedras de tempos em tempos (cada faixa com mais força).
 */
const LACE = Array.from({ length: 40 }, (_, k): [number, number, number] => [noise(k + 980) * W, 290 + noise(k + 981) * 8, 0.6 + noise(k + 982) * 1.4])
const SPRAY_ROCKS: Pt[] = [[76, 300], [590, 302], [160, 318]]
const SPRAY = Array.from({ length: 10 }, (_, k): Pt => polar(14 + noise(k + 990) * 14, -150 + k * 13))
function Surf({ stage, dawn }: { stage: number; dawn: boolean }) {
  return (
    <g>
      <g className="wakasa-lace" fill="none" stroke="#E8F2F8" strokeWidth={0.4} opacity={0.4 + stage * 0.08}>
        {LACE.map(([x, y, r], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(r * 1.6)} ry={num(r * 0.5)} />)}
      </g>
      {RAIN[stage] > 0 && SHORE_POOLS.map(([x, y, rx], k) => (
        <ellipse key={x} className="wakasa-splash" cx={x - rx * 0.3} cy={y} rx="2" ry="0.6" fill="none" style={{ animationDelay: `${k * 0.5}s` }} />
      ))}
      {!STILL && stage >= 1 && !dawn && SPRAY_ROCKS.slice(0, stage).map(([x, y], k) => (
        <g key={x} className="wakasa-spray" transform={`translate(${x} ${y})`} style={{ '--wait': `${num(k * 1.7)}s`, '--every': `${6 - stage}s` } as CSSProperties}>
          {SPRAY.map(([dx, dy], j) => (
            <circle key={j} r={0.8 + noise(j + k * 10 + 995) * 1.4} fill="#E0EEF6" style={{ '--dx': `${num(dx * (0.6 + stage * 0.2))}px`, '--dy': `${num(dy * (0.6 + stage * 0.2))}px` } as CSSProperties} />
          ))}
          <ellipse rx="10" ry="3" fill="#E8F2F8" opacity={0.3} />
        </g>
      ))}
    </g>
  )
}

/*
 * Rastro do barco do pescador e o que ele leva: o V da esteira atrás da popa, que abre mais quando ele foge, o reflexo
 * da lanterna tremendo na água e, na rede pendurada na borda, os peixes do dia, prateados, que ainda se debatem.
 */
const WAKE = 'M26 2L60 -2M26 4L58 10'
const CATCH: [Pt, number][] = [[[17, -1], 20], [[21, -0.6], -10], [[25, -1.4], 30]]
function FisherDetail({ fleeing, dawn }: { fleeing: boolean; dawn: boolean }) {
  return (
    <g>
      <path className="wakasa-wake" d={WAKE} fill="none" stroke="#C8DCF0" strokeWidth={0.6} strokeDasharray="4 3" opacity={fleeing ? 0.6 : 0.3} transform={fleeing ? 'scale(1.3 1.6)' : undefined} />
      {!dawn && (
        <g stroke="#FFD890" strokeLinecap="round">
          {[0, 1, 2, 3].map((n) => <path key={n} className="wakasa-glitter" d={`M${-19 + n * 0.3} ${12 + n * 2.4}h${2.4 - n * 0.4}`} strokeWidth={0.6} opacity={0.6 - n * 0.12} style={{ animationDelay: `${n * 0.3}s` }} />)}
        </g>
      )}
      {CATCH.map(([[x, y], rot], k) => (
        <g key={k} className="wakasa-flop" transform={`translate(${x} ${y}) rotate(${rot})`} style={{ animationDelay: `${k * 0.7}s` }}>
          <path d="M-2 0C-1 -0.8 1 -0.8 2 0C1 0.8 -1 0.8 -2 0ZM-2 0L-3.2 -0.8V0.8Z" fill="#B8C4D0" />
          <path d="M-1 -0.3H1.4" stroke="#FFFFFF" strokeWidth={0.2} opacity={0.8} />
        </g>
      ))}
    </g>
  )
}

/*
 * Fundo da gruta, atrás da monja: a imagem de pedra da Yao Bikuni no nicho, de mãos postas, com o babador vermelho, o
 * altar baixo com as velas que tremem e as oferendas (o saquê, o arroz e as camélias brancas), e as gotas que pingam
 * do teto e acendem na luz das velas. Apagado ao amanhecer.
 */
const NICHE = 'M82 204C81 196 84 188 88 186C92 188 95 196 94 204Z'
const STATUE = 'M85 204C84.6 199 86 195 88 194C90 195 91.4 199 91 204Z'
const CANDLES: Pt[] = [[76, 206], [80, 207], [96, 207], [100, 206]]
const DRIPS: [number, number][] = [[72, 0], [86, 1.6], [98, 3.1]]
function CaveShrine({ dawn }: { dawn: boolean }) {
  const lit = !dawn
  return (
    <g>
      <path d={NICHE} fill="#0A0806" />
      <path d={STATUE} fill="#3A3A40" />
      <circle cx="88" cy="192.4" r="1.6" fill="#44444A" />
      <path d="M86.6 197H89.4L88 199Z" fill="#8A2A2A" />
      <path d="M87.4 199.4L88 197.6L88.6 199.4" fill="none" stroke="#2A2A30" strokeWidth={0.3} />
      {lit && <path d={STATUE} fill="none" stroke="#FFC870" strokeWidth={0.4} opacity={0.5} />}
      <rect x="72" y="208" width="32" height="2.4" fill="#1A120C" />
      <path d="M72 208H104" stroke="#4A3018" strokeWidth={0.4} />
      <path d="M82.6 208V205.4H84.4V208ZM91.6 208V206.4H94.4V208Z" fill="#E8E0D0" />
      <ellipse cx="93" cy="206.4" rx="1.4" ry="0.6" fill="#F8F4EC" />
      <circle cx="85.6" cy="207" r="0.8" fill="#F8F6F0" />
      <circle cx="90.4" cy="207.2" r="0.7" fill="#F8F6F0" />
      {CANDLES.map(([x, y], k) => (
        <g key={x}>
          <rect x={x - 0.5} y={y} width="1" height={208 - y} fill="#F0E8D8" />
          {lit && (
            <g className="wakasa-candle" style={{ animationDelay: `${num(k * 0.37)}s`, transformOrigin: `${x}px ${y}px` }}>
              <ellipse cx={x} cy={y - 1.2} rx="0.6" ry="1.3" fill="#FFD070" />
              <ellipse cx={x} cy={y - 0.9} rx="0.25" ry="0.6" fill="#FFF8E0" />
            </g>
          )}
        </g>
      ))}
      {lit && <Glow id="wakasa-candles" at={[88, 204]} r={20} color="#FFB860" strength={0.4} />}
      {!STILL && DRIPS.map(([x, delay]) => (
        <circle key={x} className="wakasa-drip" cx={x} cy="166" r="0.5" fill={lit ? '#FFD8A0' : '#A8B8C8'} style={{ animationDelay: `${delay}s` }} />
      ))}
    </g>
  )
}

/*
 * Ilhota do torii no mar: as ondas que batem na base e sobem em espuma, mais altas a cada faixa, e o reflexo do torii
 * na água calma da noite, quebrado pela ondulação.
 */
function IsletSurf({ stage, dawn }: { stage: number; dawn: boolean }) {
  const swell = SWELL[stage]
  return (
    <g>
      {stage < 2 && <path d={TORII} transform="translate(0 304) scale(1 -1)" fill="none" stroke={dawn ? '#C8483A' : '#6A2A2A'} strokeWidth={1.2} opacity={0.25} strokeDasharray="2 1" />}
      <path className="wakasa-islet-surf" d={`M414 152C420 ${num(150 - swell * 2)} 426 ${num(149 - swell)} 432 151C440 ${num(149 - swell * 1.6)} 448 ${num(150 - swell)} 456 152`} fill="none" stroke="#E8F2F8" strokeWidth={0.8 + swell * 0.3} strokeLinecap="round" opacity={0.3 + stage * 0.1} />
      {stage >= 2 && !dawn && (
        <g className="wakasa-spray" transform="translate(422 148)" style={{ '--every': `${6 - stage}s` } as CSSProperties}>
          {SPRAY.slice(0, 6).map(([dx, dy], j) => <circle key={j} r={0.5 + j * 0.1} fill="#E0EEF6" style={{ '--dx': `${num(dx * 0.4)}px`, '--dy': `${num(dy * 0.4)}px` } as CSSProperties} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Onde o raio do ataque bate no mar: o clarão na água, o reflexo do raio de cabeça para baixo e o vapor e a espuma que
 * sobem do ponto.
 */
const STRIKE: Pt = [430, 150]
function Strike() {
  return (
    <g>
      <ellipse cx={STRIKE[0]} cy={STRIKE[1] + 2} rx="40" ry="6" fill="#E8F0FF" className="wakasa-strike" />
      <path d={BOLT} transform={`translate(0 ${2 * STRIKE[1]}) scale(1 -1)`} fill="none" stroke="#C8D8FF" strokeWidth={1} opacity={0.35} />
      <g className="wakasa-burst" transform={`translate(${pt(STRIKE)})`}>
        {BURST.slice(0, 8).map(([dx, dy], k) => <circle key={k} r={0.8 + k * 0.1} fill="#E8F2FF" style={{ '--dx': `${num(dx * 0.5)}px`, '--dy': `${num(dy * 0.5)}px` } as CSSProperties} />)}
      </g>
    </g>
  )
}

/*
 * Kitamaebune ancorado ao largo: o navio de carga que fazia a rota do mar do Japão e parava em Obama, com o casco alto
 * de proa curva, o mastro único com a vela quadrada recolhida, as lanternas da popa e o reflexo delas na água. Joga
 * mais a cada faixa; ao amanhecer abre a vela de faixas brancas e sai do porto.
 */
const SHIP: Pt = [606, 170]
const SHIP_HULL = 'M-22 0C-20 -3 -14 -4 -6 -4H14C18 -4 22 -6 25 -10L26 -9C25 -4 22 2 18 3H-16C-19 3 -21 2 -22 0Z'
const SHIP_DECK = 'M-20 -3H16M-18 -1H18'
const SHIP_HOUSE = 'M-18 -4V-8H-8V-4Z'
const SHIP_MAST = 'M2 -4V-36'
const SAIL_FURLED = 'M-8 -32C-2 -33 6 -33 12 -32V-30C6 -31 -2 -31 -8 -30Z'
const SAIL_OPEN = 'M-10 -34H14V-8H-10Z'
const SHIP_STAYS = 'M2 -36L25 -10M2 -36L-21 -3M2 -34L-8 -32M2 -34L12 -32'
function Kitamaebune({ stage, dawn }: { stage: number; dawn: boolean }) {
  const hull = dawn ? '#3A2E2A' : '#0A0A0E'
  return (
    <g className="wakasa-fisher" style={{ translate: dawn ? `${SHIP[0] + 30}px ${SHIP[1] - 6}px` : `${SHIP[0]}px ${SHIP[1]}px`, scale: dawn ? '0.8' : '1' }}>
      <g className="wakasa-rock" style={{ animationDuration: `${num(5 - stage * 0.8)}s` }}>
        <path d={SHIP_STAYS} fill="none" stroke={hull} strokeWidth={0.3} />
        <path d={SHIP_MAST} stroke={hull} strokeWidth={1.2} />
        {dawn ? (
          <g>
            <path d={SAIL_OPEN} fill="#F0E8DC" opacity={0.92} />
            <path d="M-4 -34V-8M2 -34V-8M8 -34V-8" stroke="#B8AA98" strokeWidth={0.4} />
            <path d="M-10 -34H14" stroke="#4A3A2A" strokeWidth={1} />
          </g>
        ) : (
          <path d={SAIL_FURLED} fill="#5A5048" />
        )}
        <path d={SHIP_HULL} fill={hull} />
        <path d={SHIP_DECK} fill="none" stroke={dawn ? '#6A5444' : '#2A2420'} strokeWidth={0.4} />
        <path d={SHIP_HOUSE} fill={hull} />
        <path d="M-22 0C-20 -3 -14 -4 -6 -4H14C18 -4 22 -6 25 -10" fill="none" stroke={dawn ? '#E8C0A0' : '#3A4658'} strokeWidth={0.5} opacity={0.7} />
        {!dawn && (
          <g>
            <rect x="-16" y="-7.4" width="2" height="2" fill="#FFD890" className="wakasa-glow" />
            <rect x="-12" y="-7.4" width="2" height="2" fill="#FFD890" className="wakasa-glow" style={{ animationDelay: '0.5s' }} />
            <circle cx="2" cy="-37" r="0.8" fill="#FFE8B0" className="wakasa-glow" />
          </g>
        )}
      </g>
      {!dawn && (
        <g stroke="#FFD890" strokeLinecap="round">
          {[0, 1, 2].map((n) => <path key={n} className="wakasa-glitter" d={`M${-15.6 + n * 0.4} ${5 + n * 2.2}h${3 - n * 0.6}`} strokeWidth={0.5} opacity={0.5 - n * 0.12} style={{ animationDelay: `${n * 0.4}s` }} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Estrelas do Tanabata na noite calma, mais fortes que as outras: Vega (Orihime) e Altair (Hikoboshi) dos dois lados da
 * Via Láctea, com Deneb no alto do triângulo de verão, e o aglomerado das Plêiades (Subaru) perto da lua.
 */
const TANABATA: [Pt, number, string][] = [[[214, 34], 1.6, '#E8F0FF'], [[346, 92], 1.4, '#FFF4E0'], [[300, 22], 1.2, '#F0F4FF']]
const SUBARU: Pt[] = [[470, 30], [473, 28], [476, 31], [472, 33], [478, 27], [475, 34], [469, 27]]
function SummerStars({ stage }: { stage: number }) {
  const shown = STARS_SHOWN[stage]
  if (shown === 0) return null
  return (
    <g opacity={shown}>
      {TANABATA.map(([[x, y], r, color], k) => (
        <g key={x} className="wakasa-star" style={{ animationDelay: `${k * 0.9}s` }}>
          <circle cx={x} cy={y} r={r * 3} fill={color} opacity={0.12} />
          <circle cx={x} cy={y} r={r} fill={color} />
          <path d={`M${x - r * 3} ${y}H${x + r * 3}M${x} ${y - r * 3}V${y + r * 3}`} stroke={color} strokeWidth={0.25} opacity={0.6} />
        </g>
      ))}
      {SUBARU.map(([x, y], k) => <circle key={k} className="wakasa-star" cx={x} cy={y} r={k ? 0.5 : 0.7} fill="#D8E4FF" style={{ animationDelay: `${num(k * 0.45)}s` }} />)}
      <ellipse cx="473" cy="30" rx="7" ry="5" fill="#B8C8FF" opacity={0.06} />
    </g>
  )
}

/*
 * Lua no mar: o disco quebrado do reflexo logo abaixo do horizonte, em fatias que se afastam e se juntam com a
 * ondulação, e a borda prateada que a lua acende nas nuvens que passam na frente dela.
 */
const MOON_SLICES = Array.from({ length: 6 }, (_, k) => ({ y: HORIZON + 3 + k * 2.2, w: 14 - k * 1.6 + noise(k + 1100) * 4 }))
function MoonOnSea({ stage }: { stage: number }) {
  if (stage >= 3) return null
  return (
    <g fill="#F4F2E8" opacity={0.55 - stage * 0.2}>
      {MOON_SLICES.map(({ y, w }, k) => (
        <rect key={k} className="wakasa-caps" x={num(MOON[0] - w / 2)} y={num(y)} width={num(w)} height="0.9" rx="0.45" style={{ animationDelay: `${num(k * 0.3)}s` }} />
      ))}
    </g>
  )
}
const SILVER = CLOUDS.slice(5, 9).map(([cx, cy, w, h]) => `M${num(cx - w * 0.4)} ${num(cy - h * 0.3)}Q${cx} ${num(cy - h * 0.7)} ${num(cx + w * 0.4)} ${num(cy - h * 0.3)}`)
function SilverLining({ stage }: { stage: number }) {
  if (stage === 0 || stage === 4) return null
  return (
    <g fill="none" stroke="#D8E4F8" strokeWidth={0.8} strokeLinecap="round">
      {SILVER.slice(0, stage + 1).map((d, k) => (
        <g key={d} className="wakasa-cloud" style={{ '--drift': `${WIND[stage] * ((k + 5) % 2 ? 1 : -0.6)}px`, animationDuration: `${16 - stage * 2 + k + 5}s` } as CSSProperties}>
          <path d={d} opacity={0.35 - stage * 0.08} />
        </g>
      ))}
    </g>
  )
}

/*
 * Mar de tempestade. Os riscos de espuma que o vento arrasta pela água no sentido dele (a partir de 50%) e, a 25%, o
 * vagalhão que se ergue perto da costa, curva a crista e quebra em espuma, de tempos em tempos.
 */
const STREAKS = Array.from({ length: 22 }, (_, k): [Pt, number] => [[noise(k + 1200) * W, HORIZON + 10 + noise(k + 1201) ** 0.7 * 120], 10 + noise(k + 1202) * 24])
const ROLLER = 'M150 262C170 252 196 236 222 230C244 226 262 232 270 244C262 238 250 238 244 246C256 248 266 256 272 266C240 270 190 270 150 262Z'
const ROLLER_FOAM = 'M222 230C244 226 262 232 270 244C262 238 250 238 244 246'
function StormSea({ stage }: { stage: number }) {
  if (stage < 2 || stage === 4) return null
  return (
    <g>
      <g fill="none" stroke="#C8D8E4" strokeWidth={0.5} strokeLinecap="round" opacity={0.3 + (stage - 2) * 0.15}>
        {STREAKS.slice(0, stage === 3 ? 22 : 12).map(([[x, y], len], k) => (
          <path key={k} className="wakasa-streak" d={`M${num(x)} ${num(y)}h${num(len * (0.6 + (y - HORIZON) / 200))}`} style={{ animationDelay: `${num(noise(k + 1203) * 3)}s` }} />
        ))}
      </g>
      {stage === 3 && (
        <g className="wakasa-roller">
          <path d={ROLLER} fill="#1E3446" />
          <path d={ROLLER} fill="none" stroke="#4A6A84" strokeWidth={0.6} opacity={0.6} />
          <path d={ROLLER_FOAM} fill="none" stroke="#E8F2F8" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
          <path d="M160 262C190 266 230 266 268 264" fill="none" stroke="#E8F2F8" strokeWidth={1.2} strokeDasharray="3 2" opacity={0.6} />
          {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={250 + k * 5} cy={238 + k * 2} r={1 + (k % 2) * 0.6} fill="#E8F2F8" opacity={0.7} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Pétalas e folhas que a tempestade arranca das camélias e leva pelo ar, rodando, no sentido do vento (a partir de
 * 50%, mais a cada faixa).
 */
const GUSTS: [number, number, boolean][] = Array.from({ length: 12 }, (_, k) => [40 + noise(k + 1300) * 200, noise(k + 1301) * 6, k % 3 === 0])
function Gusts({ stage }: { stage: number }) {
  if (STILL || stage < 2 || stage === 4) return null
  return (
    <g>
      {GUSTS.slice(0, stage === 3 ? 12 : 6).map(([y, delay, leaf], k) => (
        <g key={k} className="wakasa-gust" style={{ '--y': `${num(y)}px`, animationDelay: `${num(-delay)}s`, animationDuration: `${num(5 - stage)}s` } as CSSProperties}>
          <g className="wakasa-tumble" style={{ animationDelay: `${num(delay)}s` }}>
            {leaf ? <ellipse rx="2.4" ry="1" fill="#1E4028" /> : <path d="M0 0C1.4 -1.6 2.6 -1 2 0.4C1.4 1.6 0.2 1.2 0 0Z" fill="#F4F0E8" />}
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Garça-noturna (goi-sagi) pousada na pedra da frente na noite calma, encolhida, de olho vermelho, que vira a cabeça
 * de tempos em tempos; com a tempestade ela já foi embora.
 */
function NightHeron() {
  return (
    <g transform="translate(26 286)">
      <path d="M-1 0L-2 6M1 0L1.4 6" stroke="#B8A040" strokeWidth={0.5} />
      <path d="M-5 -2C-6 -6 -3 -9 1 -9C4 -9 6 -6 5 -3C4 0 0 1 -3 0Z" fill="#4A5260" />
      <path d="M-5 -2C-3 -1 2 -1 5 -3" fill="none" stroke="#C8CCD4" strokeWidth={0.6} />
      <path d="M-6 -3L-8 -1" stroke="#3A4250" strokeWidth={1} strokeLinecap="round" />
      <g className="wakasa-look">
        <circle cx="3" cy="-10" r="2.6" fill="#1E2430" />
        <path d="M5.4 -10.4L9 -10L5.4 -9.4Z" fill="#14161A" />
        <circle cx="3.8" cy="-10.6" r="0.5" fill="#E83A2A" />
        <path d="M1 -11L-3 -9" stroke="#F0F0F0" strokeWidth={0.3} />
        <path d="M2 -12.4C4 -12.8 5 -12.4 5.4 -11.6" fill="none" stroke="#14161A" strokeWidth={0.6} />
      </g>
    </g>
  )
}

/*
 * Ao amanhecer: os biguás (u) secando as asas abertas na ilhota do torii, e a mergulhadora ama, que volta ao mar
 * depois da tempestade, com a tina de madeira (oke) boiando, o lenço branco na cabeça e a roupa branca de mergulho;
 * ela some na água e volta à tona ao lado da tina.
 */
const CORMORANTS: [number, number, number][] = [[426, 135, 1], [440, 133, 0.9], [448, 137, -1]]
function Cormorants() {
  return (
    <g fill="#14161A">
      {CORMORANTS.map(([x, y, side]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${side * 0.6} 0.6)`}>
          <path d="M-1 0C-2 -3 -1 -6 0 -7C1 -6 2 -3 1 0Z" />
          <path className="wakasa-dry" d="M0 -5C-3 -7 -6 -6 -7 -3C-5 -4 -3 -4 0 -3ZM0 -5C3 -7 6 -6 7 -3C5 -4 3 -4 0 -3Z" />
          <circle cx="0.4" cy="-8" r="1" />
          <path d="M1.2 -8L3 -7.4" stroke="#14161A" strokeWidth={0.5} />
        </g>
      ))}
    </g>
  )
}
const AMA: Pt = [604, 232]
function Ama() {
  return (
    <g transform={`translate(${pt(AMA)})`}>
      <g className="wakasa-bob">
        <path d="M-6 -2H6L5 3H-5Z" fill="#8A6A44" />
        <path d="M-6 -2H6M-5.6 0H5.6" stroke="#4A3420" strokeWidth={0.5} />
        <path d="M-3 -2V3M0 -2V3M3 -2V3" stroke="#6A4E30" strokeWidth={0.3} />
        <path d="M6 0C9 1 12 1 14 0" fill="none" stroke="#C8B890" strokeWidth={0.4} />
      </g>
      <g className="wakasa-dive">
        <circle cx="14" cy="-1" r="2" fill="#C89A78" />
        <path d="M12 -2C12.6 -3.6 15.4 -3.6 16 -2Z" fill="#F4F2EC" />
        <path d="M11.6 0C12 1.6 16 1.6 16.4 0" fill="#F4F2EC" />
        <path d="M10 1C11 0 12 0 12.4 0.6M16 0.6C17 0 18 0 19 1" fill="none" stroke="#C89A78" strokeWidth={0.8} strokeLinecap="round" />
      </g>
      <ellipse className="wakasa-splash" cx="14" cy="1.4" rx="5" ry="1" fill="none" />
    </g>
  )
}

/*
 * Debaixo d'água perto da costa: a floresta de algas que ondula com a corrente, vista pela água clara da noite calma
 * e do amanhecer, e o cardume de peixinhos que muda de rumo de uma vez entre elas.
 */
const KELP = Array.from({ length: 9 }, (_, k): [number, number] => [96 + k * 52 + noise(k + 1400) * 20, 18 + noise(k + 1401) * 14])
const kelp = ([x, h]: [number, number], lean: number) => `M${num(x)} 330C${num(x + lean)} ${num(330 - h * 0.4)} ${num(x - lean)} ${num(330 - h * 0.7)} ${num(x + lean * 0.5)} ${num(330 - h)}`
const SCHOOL = Array.from({ length: 9 }, (_, k): Pt => [(k % 3) * 4 + noise(k + 1410) * 2, Math.floor(k / 3) * 2.2 + noise(k + 1411)])
function Kelp({ stage, dawn }: { stage: number; dawn: boolean }) {
  if (stage >= 3) return null
  return (
    <g opacity={dawn ? 0.35 : 0.28}>
      <g fill="none" stroke={dawn ? '#4A6A3A' : '#1E3A2A'} strokeWidth={1.6} strokeLinecap="round">
        {KELP.map((k, n) => (
          <path key={n} d={kelp(k, 3)}>
            {!STILL && <animate attributeName="d" values={`${kelp(k, 3)};${kelp(k, -3)};${kelp(k, 3)}`} dur={`${num(4 + noise(n + 1402) * 2)}s`} repeatCount="indefinite" />}
          </path>
        ))}
      </g>
      {!STILL && (
        <g className="wakasa-school" fill={dawn ? '#C8D4E0' : '#8AA4BC'}>
          {SCHOOL.map(([x, y], k) => <path key={k} d={`M${num(x)} ${num(y)}l2 -0.6v1.2Z`} />)}
        </g>
      )}
    </g>
  )
}

/*
 * Polvo (tako) escondido na fenda da pedra da frente: os olhos espiam da sombra e um braço sai, enrola e volta, com as
 * ventosas claras; com o mar bravo ele se recolhe de vez.
 */
const OCTO: Pt = [618, 312]
const ARM_OUT = 'M0 0C4 -1 8 1 10 4C11 6 10 8 8 7.6'
const ARM_CURL = 'M0 0C3 0 5 -2 6 -4C6.6 -5.4 5.4 -6 4.6 -5'
function Octopus({ stage }: { stage: number }) {
  if (stage >= 3) return null
  return (
    <g transform={`translate(${pt(OCTO)})`}>
      <ellipse cx="-2" cy="0" rx="6" ry="3" fill="#05080A" />
      <path d="M-6 -1C-6 -5 -3 -7 0 -6C2 -5.4 2 -2 0 0Z" fill="#6A3A34" />
      <g className="wakasa-peek">
        <circle cx="-3.4" cy="-3.4" r="1.1" fill="#E8D8A0" />
        <circle cx="-0.6" cy="-3" r="1" fill="#E8D8A0" />
        <path d="M-4 -3.4H-2.8M-1.2 -3H0" stroke="#14100A" strokeWidth={0.5} />
      </g>
      <path d={ARM_OUT} fill="none" stroke="#7A4238" strokeWidth={1.6} strokeLinecap="round">
        {!STILL && <animate attributeName="d" values={`${ARM_OUT};${ARM_CURL};${ARM_OUT}`} dur="5.4s" repeatCount="indefinite" />}
      </path>
      <path d={ARM_OUT} fill="none" stroke="#E8C8B0" strokeWidth={0.6} strokeDasharray="0.1 1.4" strokeLinecap="round" transform="translate(0 0.5)">
        {!STILL && <animate attributeName="d" values={`${ARM_OUT};${ARM_CURL};${ARM_OUT}`} dur="5.4s" repeatCount="indefinite" />}
      </path>
    </g>
  )
}

/*
 * Amanhecer: a tartaruga-marinha que sobe para respirar e mergulha de novo, mostrando o casco e a cabeça, e o milhafre
 * (tobi) que gira alto em círculos largos, de asas paradas, sobre a costa.
 */
function DawnWildlife() {
  return (
    <g>
      <g transform="translate(470 252)">
        <g className="wakasa-dive" style={{ animationDuration: '11s', animationDelay: '2s' }}>
          <ellipse rx="6" ry="2.2" fill="#4A5A3A" />
          <path d="M-4 -1L-2 -2L0 -1L2 -2L4 -1" fill="none" stroke="#2A3420" strokeWidth={0.4} />
          <path d="M-3 0H3M0 -2V1" stroke="#6A7A4A" strokeWidth={0.3} />
          <ellipse cx="7" cy="-0.6" rx="1.8" ry="1.2" fill="#5A6A44" />
          <circle cx="7.8" cy="-1" r="0.3" fill="#14180E" />
          <path d="M-6 1L-8 2.6M4 1L6 2.8" stroke="#4A5A3A" strokeWidth={1} strokeLinecap="round" />
          <ellipse rx="9" ry="1.4" cy="1.4" fill="none" stroke="#E8F0F4" strokeWidth={0.4} opacity={0.6} />
        </g>
      </g>
      <g>
        <animateMotion path="M300 40C360 20 420 40 420 60C420 80 360 90 300 70C250 54 250 50 300 40Z" dur="24s" repeatCount="indefinite" rotate="auto" />
        <path d="M-7 0C-5 -1.4 -2 -1.2 0 0C2 -1.2 5 -1.4 7 0C5 -0.4 2 0 0 1C-2 0 -5 -0.4 -7 0Z" fill="#3A2E2A" />
        <path d="M0 0.6L-2.4 2.2H2.4Z" fill="#3A2E2A" />
      </g>
    </g>
  )
}

/*
 * Sino de vento (fūrin) de vidro pendurado no beiral do templo, com a tira de papel que o vento puxa e o badalo que bate;
 * gira mais forte com a tempestade.
 */
function Furin({ stage }: { stage: number }) {
  return (
    <g transform="translate(30 101)">
      <path d="M0 0V2" stroke="#1A1410" strokeWidth={0.3} />
      <g className="wakasa-swing" style={{ '--wind': `${WIND[stage] * 0.8}deg` } as CSSProperties}>
        <path d="M-1.4 4C-1.4 2.6 -0.8 2 0 2C0.8 2 1.4 2.6 1.4 4Z" fill="#A8D8E8" opacity={0.8} />
        <path d="M-0.8 3C-0.4 2.6 0 2.6 0.4 2.8" stroke="#FFFFFF" strokeWidth={0.2} opacity={0.8} />
        <path d="M0 4V5.6" stroke="#1A1410" strokeWidth={0.2} />
        <circle cy="4.4" r="0.3" fill="#3A3A3A" />
        <rect x="-0.6" y="5.6" width="1.2" height="3" fill="#E8E0F0" />
        <path d="M-0.6 6.6H0.6" stroke="#C8483A" strokeWidth={0.3} />
      </g>
    </g>
  )
}

/*
 * Brilho molhado nas pedras da frente: a película de água que a onda deixa no alto de cada pedra reflete a lua (ou o
 * sol), acende quando a onda passa e vai secando até a próxima.
 */
const SHEENS = ['M8 290C20 285 34 284 46 287', 'M572 306C584 300 600 298 616 300', 'M156 322C164 318 174 317 184 318']
function WetSheen({ dawn }: { dawn: boolean }) {
  return (
    <g fill="none" stroke={dawn ? '#FFE0C0' : '#C8DCF0'} strokeLinecap="round">
      {SHEENS.map((d, k) => <path key={d} className="wakasa-sheen" d={d} strokeWidth={1.2} style={{ animationDelay: `${num(k * 0.9)}s` }} />)}
    </g>
  )
}

/*
 * Gotas grossas da tempestade bem perto de quem olha (a 25%): riscos largos e desfocados que passam rápido na frente
 * de tudo.
 */
const NEAR_DROPS = Array.from({ length: 10 }, (_, k): [number, number] => [noise(k + 1500) * W, noise(k + 1501) * 0.6])
function NearRain({ stage }: { stage: number }) {
  if (STILL || stage !== 3) return null
  return (
    <g className="wakasa-near-rain" stroke="#C8D4E0" strokeWidth={2.2} strokeLinecap="round" opacity={0.18}>
      {NEAR_DROPS.map(([x, delay], k) => <path key={k} d={`M${num(x)} -40l-8 34`} style={{ animationDelay: `${num(delay)}s`, '--lean': `${-WIND[stage]}px` } as CSSProperties} />)}
    </g>
  )
}

/*
 * Píer do porto ao pé do monte, de estacas e tábuas, com a lanterna no poste, e a menina, a filha do pescador (a que vai
 * comer a carne do ningyo e virar a Yao Bikuni), que espera o pai com a lanterna na mão; ela vai embora quando a
 * tempestade fecha, e a lanterna do poste apaga.
 */
function Jetty({ stage, dawn }: { stage: number; dawn: boolean }) {
  const wood = dawn ? '#4A3E3A' : '#0A0C12'
  const waiting = !dawn && stage < 3
  return (
    <g transform="translate(300 150)">
      <path d="M0 0H22V1H0Z" fill={wood} />
      {[1, 6, 11, 16, 21].map((x) => <path key={x} d={`M${x} 1V4`} stroke={wood} strokeWidth={0.6} />)}
      <path d="M20 0V-7" stroke={wood} strokeWidth={0.5} />
      {!dawn && stage < 2 && <circle cx="20" cy="-7.4" r="0.7" fill="#FFD890" className="wakasa-glow" />}
      {!dawn && stage < 2 && <path d="M19 2h2M19.4 3.4h1.4" stroke="#FFD890" strokeWidth={0.3} className="wakasa-glitter" />}
      {waiting && (
        <g transform="translate(14 0)">
          <path d="M-0.8 0L-1 -3C-1 -4 -0.4 -4.4 0 -4.4C0.4 -4.4 1 -4 1 -3L0.8 0Z" fill="#6A2A3A" />
          <circle cy="-5.2" r="0.9" fill="#E8D0C0" />
          <path d="M-0.9 -5.4C-0.9 -6.4 0.9 -6.4 0.9 -5.4" fill="#14100E" />
          <path d="M0.8 -3L2 -2.2V-1.4" stroke="#6A2A3A" strokeWidth={0.4} />
          <ellipse cx="2" cy="-0.8" rx="0.6" ry="0.8" fill="#FFD890" className="wakasa-glow" />
        </g>
      )}
    </g>
  )
}

/*
 * Plaquinhas votivas (ema) penduradas no varal de corda ao lado do marco de pedra, com o desenho de camélia e o pedido
 * escrito; batem umas nas outras com o vento.
 */
const EMA_X = [8, 12.4, 16.8]
function Ema({ stage, dawn }: { stage: number; dawn: boolean }) {
  return (
    <g>
      <path d="M6 160Q12 162 19 160" fill="none" stroke="#8A7A50" strokeWidth={0.4} />
      {EMA_X.map((x, k) => (
        <g key={x} className="wakasa-swing" style={{ '--wind': `${WIND[stage] * 0.5}deg`, animationDelay: `${k * 0.3}s` } as CSSProperties}>
          <path d={`M${x} 161V162`} stroke="#8A7A50" strokeWidth={0.3} />
          <path d={`M${x - 2} 163.4L${x} 162L${x + 2} 163.4V166H${x - 2}Z`} fill={dawn ? '#D8B88A' : '#5A4A34'} />
          <circle cx={x} cy="164.4" r="0.6" fill="#E8E4E0" opacity={0.8} />
          <path d={`M${x - 1.2} 165.4H${x + 1.2}`} stroke="#2A1E14" strokeWidth={0.2} />
        </g>
      ))}
    </g>
  )
}

/*
 * Bacia de pedra (chōzubachi) ao pé da escada do templo, com a bica de bambu que verte um fio de água, a concha de
 * cabo comprido apoiada em cima e os anéis que a água abre na bacia cheia.
 */
function Basin({ dawn }: { dawn: boolean }) {
  return (
    <g transform="translate(66 134) scale(-1 1)">
      <path d="M-5 0C-5 -2 -4 -3 0 -3C4 -3 5 -2 5 0V3H-5Z" fill="#3A4048" />
      <ellipse cy="-2.6" rx="3.8" ry="0.7" fill={dawn ? '#C8B8B0' : '#5A7088'} />
      <ellipse className="wakasa-splash" cx="1.6" cy="-2.6" rx="1.6" ry="0.4" fill="none" />
      <path d="M8 -10V2M8 -9.4H2.4" stroke="#4A6A3A" strokeWidth={0.9} />
      <path className="wakasa-stream" d="M2.4 -9.4V-3" stroke="#9AB8D8" strokeWidth={0.4} strokeDasharray="1 1" />
      <path d="M-4 -3.4L2 -4.6M-4 -3.4h-1.2v-1h1.2z" stroke="#8A7A50" strokeWidth={0.4} fill="#8A7A50" />
    </g>
  )
}

/*
 * Lanternas de Obon (tōrō nagashi) soltas no mar na noite calma, levando as almas de volta: caixinhas de papel com a
 * vela dentro que derivam devagar com a maré, balançando, com o reflexo tremido embaixo; apagam com a chuva.
 */
const DRIFT_LANTERNS: [Pt, string, number][] = [[[160, 176], '#FFD890', 0], [[188, 182], '#FFB8A0', 3], [[236, 172], '#FFF0C0', 6], [[128, 190], '#FFD890', 9], [[264, 186], '#FFB8A0', 12]]
function DriftLanterns({ stage }: { stage: number }) {
  if (stage >= 2) return null
  return (
    <g>
      {DRIFT_LANTERNS.map(([[x, y], color, delay], k) => (
        <g key={x} className="wakasa-tide" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${-delay}s` } as CSSProperties}>
          <g className="wakasa-rock" style={{ animationDuration: `${num(2.6 + k * 0.3)}s` }}>
            <path d="M-2.4 0H2.4L2 -3.4H-2Z" fill={color} className="wakasa-glow" style={{ animationDelay: `${num(k * 0.3)}s` }} />
            <path d="M-2.8 0H2.8V0.8H-2.8Z" fill="#3A2A1A" />
            <path d="M-2 -3.4H2M0 -3.4V0" stroke="#8A5A2A" strokeWidth={0.2} opacity={0.6} />
            <circle cy="-1.6" r="3.4" fill={color} opacity={0.12} />
          </g>
          <path className="wakasa-glitter" d="M-1.6 2.2h3.2M-1 3.6h2" stroke={color} strokeWidth={0.4} strokeLinecap="round" opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

/*
 * Cestos de fogo (kagaribi) dos barcos de lula mais próximos: a grelha de ferro no mastro curto, as chamas que lambem e
 * as fagulhas que sobem e apagam no ar.
 */
const SPARKS = Array.from({ length: 5 }, (_, k): [number, number] => [(noise(k + 1600) - 0.5) * 3, noise(k + 1601) * 1.4])
function Kagaribi({ stage }: { stage: number }) {
  if (STILL) return null
  return (
    <g>
      {FIRES.slice(0, Math.min(3, FIRES_LEFT[stage])).map(([x, y], k) => (
        <g key={x} transform={`translate(${x} ${y - 5})`}>
          <path d="M-1.2 0L-0.8 1.4H0.8L1.2 0Z" fill="none" stroke="#2A1A10" strokeWidth={0.3} />
          {SPARKS.map(([dx, delay], j) => (
            <circle key={j} className="wakasa-spark" r="0.25" cx={num(dx)} fill="#FFE0A0" style={{ animationDelay: `${num(delay + k * 0.4)}s` }} />
          ))}
        </g>
      ))}
    </g>
  )
}

/*
 * Plantas do paredão: as samambaias nas fendas e a hera que pende da beira, em fios que o vento balança, com as folhas
 * em ponta de lança; molhadas e escuras na tempestade.
 */
const FERNS: [Pt, number][] = [[[112, 76], -30], [[132, 140], -20], [[150, 186], -10], [[96, 52], -40]]
const frond = (n: number) => `M0 0Q-6 -2 -12 0${Array.from({ length: n }, (_, k) => `M${-2 - k * 2} ${num(-0.4 - k * 0.1)}l-1 -2M${-2 - k * 2} ${num(-0.2 - k * 0.1)}l-1 1.6`).join('')}`
const IVY: Pt[] = [[104, 20], [118, 74], [140, 158]]
const ivy = ([x, y]: Pt) => `M${x} ${y}C${x + 2} ${y + 10} ${x} ${y + 20} ${x + 3} ${y + 30}`
function CliffPlants({ stage, dawn }: { stage: number; dawn: boolean }) {
  const green = dawn ? '#4A6A3A' : stage >= 2 ? '#0C1A10' : '#14281A'
  return (
    <g>
      {FERNS.map(([[x, y], rot], k) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${rot})`}>
          <g className="wakasa-bush" style={{ '--wind': `${WIND[stage] * 0.2}deg`, transformOrigin: '0 0' } as CSSProperties}>
            <path d={frond(5)} fill="none" stroke={green} strokeWidth={0.6} strokeLinecap="round" />
            <path d={frond(4)} transform="rotate(30) scale(0.8)" fill="none" stroke={green} strokeWidth={0.5} strokeLinecap="round" opacity={k % 2 ? 1 : 0.8} />
          </g>
        </g>
      ))}
      {IVY.map(([x, y], k) => (
        <g key={x} className="wakasa-shide" style={{ '--wind': `${WIND[stage] * 0.15}deg` } as CSSProperties}>
          <path d={ivy([x, y])} fill="none" stroke={green} strokeWidth={0.5} />
          {[0.25, 0.5, 0.75, 1].map((u) => (
            <path key={u} d={`M${num(x + 3 * Math.sin(u * 6 + k))} ${num(y + u * 30)}l${k % 2 ? 1.6 : -1.6} 0.6l${k % 2 ? -0.6 : 0.6} 1.6Z`} fill={green} />
          ))}
        </g>
      ))}
    </g>
  )
}

/*
 * Mejiro, o passarinho verde de anel branco no olho que bebe o néctar da camélia: no amanhecer, dois pulam entre as
 * flores do arbusto de baixo, com o bico enfiado na flor.
 */
const MEJIRO: [Pt, number][] = [[[130, 240], 1], [[150, 244], -1]]
function Mejiro() {
  return (
    <g>
      {MEJIRO.map(([[x, y], side], k) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${side} 1)`}>
          <g className="wakasa-hop" style={{ animationDelay: `${k * 0.8}s` }}>
            <ellipse rx="2.6" ry="1.8" fill="#8AA43A" />
            <path d="M-2.4 0.4L-4.6 1.4L-2 1.2Z" fill="#6A8430" />
            <ellipse cx="-0.4" cy="0.8" rx="1.6" ry="0.8" fill="#E8E0B0" />
            <circle cx="1.6" cy="-1.2" r="1.3" fill="#9AB440" />
            <circle cx="2" cy="-1.4" r="0.6" fill="#FFFFFF" />
            <circle cx="2.1" cy="-1.4" r="0.3" fill="#14180E" />
            <path d="M2.8 -1L4.2 -0.6" stroke="#2A2A1A" strokeWidth={0.4} strokeLinecap="round" />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Monte Aoba de perto: a mata de cedros que cobre as encostas, em copas pontudas que escurecem para o pé, e o caminho
 * de peregrinos que sobe em zigue-zague até o topo, marcado pelas lanternas de pedra acesas (que apagam com a
 * tempestade, de baixo para cima, como se alguém descesse correndo).
 */
const CEDARS: [number, number, number][] = Array.from({ length: 30 }, (_, k): [number, number, number] => {
  const x = 104 + noise(k + 1700) * 120
  const top = 92 + Math.abs(x - 161) * 0.85
  return [x, top + 6 + noise(k + 1701) * (150 - top - 8), 2 + noise(k + 1702) * 2]
})
const PILGRIM_PATH = 'M200 148L176 136L196 124L170 112L184 100L164 92'
const PATH_LANTERNS: Pt[] = [[196, 146], [180, 138], [192, 126], [174, 114], [182, 102], [167, 94]]
function AobaForest({ stage, dawn }: { stage: number; dawn: boolean }) {
  const lit = dawn ? 0 : Math.max(0, PATH_LANTERNS.length - stage * 2)
  return (
    <g>
      <g fill={dawn ? '#4A5468' : '#0A111E'}>
        {CEDARS.map(([x, y, h], k) => <path key={k} d={`M${num(x - h * 0.5)} ${num(y)}L${num(x)} ${num(y - h * 1.6)}L${num(x + h * 0.5)} ${num(y)}Z`} opacity={0.6 + noise(k + 1703) * 0.4} />)}
      </g>
      <path d={PILGRIM_PATH} fill="none" stroke={dawn ? '#8A8498' : '#1A2234'} strokeWidth={0.5} strokeDasharray="1.4 1" />
      {PATH_LANTERNS.map(([x, y], k) => (
        <circle key={x} cx={x} cy={y} r="0.6" fill={k < lit ? '#FFD890' : dawn ? '#6A6A78' : '#141A26'} className={k < lit ? 'wakasa-town' : undefined} style={{ animationDelay: `${k * 0.5}s` }} />
      ))}
    </g>
  )
}

/*
 * Pescadores nos barcos de lula que ainda estão com o fogo aceso: o vulto curvado puxando a linha, recortado contra a
 * chama, que se levanta e se abaixa no ritmo de quem puxa.
 */
function Squidders({ stage }: { stage: number }) {
  return (
    <g fill="#05080C">
      {FIRES.slice(0, FIRES_LEFT[stage]).map(([x, y], k) => (
        <g key={x} transform={`translate(${x + 3} ${y})`}>
          <g className="wakasa-haul" style={{ animationDelay: `${num(noise(k + 1710) * 2)}s` }}>
            <path d="M-0.8 0V-2.4C-0.8 -3 0.2 -3.4 0.8 -3L1 0Z" />
            <circle cx="0.4" cy="-3.6" r="0.6" />
            <path d="M0.8 -2.4L2.6 -1L4 1" fill="none" stroke="#05080C" strokeWidth={0.25} />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Na ilhota do torii, a lanterna de pedra do santuário com a luz votiva e a escadinha cavada na rocha que sobe da água
 * até o portão; a luz apaga quando a tempestade chega à ilhota.
 */
function IsletShrine({ stage, dawn }: { stage: number; dawn: boolean }) {
  const lit = !dawn && stage < 2
  const stone = dawn ? '#6A6878' : '#1A2030'
  return (
    <g>
      <path d="M446 150L444 147H448L446 144H450L448 141" fill="none" stroke={stone} strokeWidth={0.6} />
      <path d="M448.4 137V134M447 134H449.8L448.4 132.6Z" stroke={stone} strokeWidth={0.6} fill={stone} />
      <rect x="447.6" y="134.6" width="1.6" height="1.2" fill={lit ? '#FFD890' : stone} className={lit ? 'wakasa-glow' : undefined} />
      {lit && <circle cx="448.4" cy="135.2" r="3" fill="#FFD890" opacity={0.15} />}
    </g>
  )
}

/**
 * A costa de Obama atrás da Ningyo: céu, terra ao fundo, mar, a gruta, as camélias, o barco do pescador, as pedras da
 * frente e o tempo, que fecha a cada faixa e abre ao amanhecer quando ela é derrotada.
 */
export function Wakasa({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const def = useDef()
  const stage = lure ? 0 : s
  const dawn = !lure && s === 4
  const [top, mid, low] = SKY[stage]
  return (
    <g className={`wakasa ${dawn ? 'dawn' : ''}`}>
      <defs>
        <linearGradient id={def.id('wakasa-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset=".6" stopColor={mid} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
        <linearGradient id={def.id('wakasa-sea')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SEA[stage][0]} />
          <stop offset="1" stopColor={SEA[stage][1]} />
        </linearGradient>
        <linearGradient id={def.id('wakasa-milky')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C8D0F0" stopOpacity={0} />
          <stop offset=".5" stopColor="#C8D0F0" stopOpacity={0.12} />
          <stop offset="1" stopColor="#C8D0F0" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('wakasa-moon')} cx=".42" cy=".4" r=".6">
          <stop offset="0" stopColor="#FFFDF4" />
          <stop offset=".8" stopColor="#EEF0F0" />
          <stop offset="1" stopColor="#D8DCE4" />
        </radialGradient>
        <radialGradient id={def.id('wakasa-limb')}>
          <stop offset=".75" stopColor="#8A90A0" stopOpacity={0} />
          <stop offset="1" stopColor="#8A90A0" stopOpacity={0.35} />
        </radialGradient>
        <radialGradient id={def.id('wakasa-halo')}>
          <stop offset="0" stopColor="#D8E4FF" stopOpacity={0.35 * (1 - CLOUD_COVER[stage])} />
          <stop offset=".35" stopColor="#B8C8F0" stopOpacity={0.12 * (1 - CLOUD_COVER[stage])} />
          <stop offset="1" stopColor="#B8C8F0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('wakasa-dawn')}>
          <stop offset="0" stopColor="#FFE6B0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFB070" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('wakasa-dawn-path')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE0B0" stopOpacity={0.6} />
          <stop offset="1" stopColor="#FFC890" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('wakasa-fire')}>
          <stop offset="0" stopColor="#FFF0C0" stopOpacity={0.95} />
          <stop offset="1" stopColor="#FFB050" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('wakasa-boat-glow')}>
          <stop offset="0" stopColor="#FFD890" stopOpacity={0.5} />
          <stop offset="1" stopColor="#FFD890" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('wakasa-cliff')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dawn ? '#2E2A34' : '#0A0E14'} />
          <stop offset=".7" stopColor={dawn ? '#4A4452' : '#161C26'} />
          <stop offset="1" stopColor={dawn ? '#6A5E66' : '#222A36'} />
        </linearGradient>
        <radialGradient id={def.id('wakasa-cave')} cx=".3" cy=".8" r=".9">
          <stop offset="0" stopColor="#3A2A18" stopOpacity={lure ? 0.2 : 0.8} />
          <stop offset="1" stopColor="#05070A" />
        </radialGradient>
        <radialGradient id={def.id('wakasa-petal')} cx=".4" cy=".4">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor={dawn ? '#F8E0D8' : '#C8CCD8'} />
        </radialGradient>
        <linearGradient id={def.id('wakasa-meteor')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#FFFFFF" />
        </linearGradient>
        <linearGradient id={def.id('wakasa-beam')} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#FFF4C8" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FFF4C8" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('wakasa-shoji')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE6A8" />
          <stop offset="1" stopColor="#E89A50" />
        </linearGradient>
        <linearGradient id={def.id('wakasa-ray')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFE6B0" stopOpacity={0.1} />
          <stop offset="1" stopColor="#FFE6B0" stopOpacity={0} />
        </linearGradient>
        {['wakasa-fog', 'wakasa-fog-dawn'].map((id, k) => (
          <linearGradient key={id} id={def.id(id)} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={k ? '#F8D8D0' : '#B8C8E0'} stopOpacity={0} />
            <stop offset=".5" stopColor={k ? '#F8D8D0' : '#B8C8E0'} stopOpacity={0.8} />
            <stop offset="1" stopColor={k ? '#F8D8D0' : '#B8C8E0'} stopOpacity={0} />
          </linearGradient>
        ))}
        <linearGradient id={def.id('wakasa-curtain')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A4458" stopOpacity={0} />
          <stop offset=".3" stopColor="#3A4458" stopOpacity={0.5} />
          <stop offset="1" stopColor="#3A4458" stopOpacity={0.25} />
        </linearGradient>
        <radialGradient id={def.id('wakasa-float')} cx=".4" cy=".35">
          <stop offset="0" stopColor="#8AE8B8" stopOpacity={0.9} />
          <stop offset="1" stopColor="#1A5A3A" stopOpacity={0.85} />
        </radialGradient>
        <linearGradient id={def.id('wakasa-shore')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dawn ? '#5A5058' : '#222A32'} />
          <stop offset="1" stopColor={dawn ? '#2A2430' : '#0A0E12'} />
        </linearGradient>
      </defs>

      <Sky stage={stage} dawn={dawn} />
      <SummerStars stage={stage} />
      <Storm stage={stage} />
      <SilverLining stage={stage} />
      <Scud stage={stage} />
      <FarLightning stage={stage} />
      {dawn && GULLS.map(([at, k, delay]) => (
        <g key={at[0]} className="wakasa-gull" style={{ translate: `${at[0]}px ${at[1]}px`, scale: `${k}` }}>
          <path className="wakasa-flap" style={{ animationDelay: `${delay}s` }} d={GULL} fill="none" stroke="#3A3440" strokeWidth={1} strokeLinecap="round" />
        </g>
      ))}
      <Coast stage={stage} dawn={dawn} />
      <RainVeils stage={stage} />
      <Sea stage={stage} dawn={dawn} />
      <IsletSurf stage={stage} dawn={dawn} />
      {!dawn && <MoonOnSea stage={stage} />}
      <Kagaribi stage={stage} />
      <DriftLanterns stage={stage} />
      {dawn && <Cormorants />}
      <Kitamaebune stage={stage} dawn={dawn} />
      <StormSea stage={stage} />
      <Kelp stage={stage} dawn={dawn} />
      {dawn && <Ama />}
      {dawn && <DawnWildlife />}
      <Jetty stage={stage} dawn={dawn} />
      <SeaFog stage={stage} dawn={dawn} />
      <Leapers stage={stage} dawn={dawn} />
      <Jellyfish stage={stage} dawn={dawn} />
      <Fisher stage={stage} lure={lure} dawn={dawn} />
      <Cave stage={stage} dawn={dawn} lure={lure} />
      {stage < 2 && !dawn && <Bats />}
      <Camellias stage={stage} dawn={dawn} />
      <Gusts stage={stage} />
      {dawn && <Mejiro />}
      <Shore stage={stage} dawn={dawn} />
      <WetSheen dawn={dawn} />
      <Surf stage={stage} dawn={dawn} />
      <Octopus stage={stage} />
      {stage < 2 && !dawn && <NightHeron />}
      <Rain stage={stage} />
      <NearRain stage={stage} />

      {event?.kind === 'attack' && !lure && s < 4 && (
        <g key={event.id} className="wakasa-bolt">
          <rect width={W} height="330" fill="#E8F0FF" className="wakasa-flash" />
          <path d={BOLT} fill="none" stroke="#C8D8FF" strokeWidth={4} opacity={0.5} />
          <path d={BOLT} fill="none" stroke="#FFFFFF" strokeWidth={1.4} />
          <path d={BOLT_FORK} fill="none" stroke="#FFFFFF" strokeWidth={0.8} />
          <Strike />
        </g>
      )}
      {event?.kind === 'hit' && (
        <g key={event.id} className="wakasa-burst" transform="translate(600 300)">
          {BURST.map(([dx, dy], k) => <circle key={k} r={1.4 + noise(k + 510) * 2} fill="#E0EEF6" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />)}
        </g>
      )}
    </g>
  )
}
