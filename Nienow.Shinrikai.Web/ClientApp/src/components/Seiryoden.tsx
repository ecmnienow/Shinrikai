import type { CSSProperties } from 'react'
import { noise, num, samples } from './art'
import type { DragonEvent } from './Dragon'

// Cenário do Nue: o pátio do palácio imperial numa noite de nuvens, como no Heike monogatari, quando a nuvem negra
// pousava sobre o Seiryō-den. Ao fundo, as colinas de Higashiyama com um pagode e os pinheiros do muro; o salão
// erguido sobre pilotis, de telhado de casca de hinoki (hiwadabuki) em irimoya, varanda com balaustrada, escada
// central, persianas de bambu (sudare) acesas por dentro e lanternas de bronze nos beirais; os corredores cobertos
// dos lados; a cerejeira e a tangerineira do pátio (sakon no sakura e ukon no tachibana), com pétalas ao vento; as
// fogueiras de vigia soltando faíscas, a névoa rente ao chão e a areia branca rastelada sob o luar.
//
// O resto conta o mito: atrás da sudare do meio, o imperador Konoe arde em febre, com uma dama ajoelhada ao lado; nos
// pilares, os ofuda das rezas inúteis tremem no ataque e queimam; o sino de um templo nas colinas marca a hora do boi. Na isca
// o Nue ainda não chegou: só a nuvem negra, com a forma dele nos relâmpagos e os olhos, o canto agourento e um fio de
// fumaça descendo sobre o telhado; quando ele desce, a nuvem se desfaz. A cada faixa o jardim murcha, as lamparinas
// enfraquecem e mais ofuda queimam; com o Nue morto, o imperador se ergue e o quarto volta a se acender.
const W = 680
const MOON: [number, number] = [560, 58]
const HILLS_FAR = 'M0 178C60 150 110 158 160 140C210 124 260 146 320 138C380 130 430 150 490 132C540 118 600 126 680 142V250H0Z'
const HILLS_NEAR = 'M0 200C50 186 100 192 150 180C210 168 250 186 300 182C360 178 420 192 480 180C540 170 600 176 680 186V250H0Z'
// Nuvem negra do conto: rolos (x, y, r) de trás para a frente, os de baixo cobrindo os de cima, sobre um bojo
// borrado que dá corpo; cada um sombreado pela lua, à direita, com a borda esfiapada e a base se desfazendo.
const CLOUD = [[456, 52, 21], [480, 47, 19], [434, 60, 18], [503, 54, 17], [412, 68, 14], [524, 61, 15], [544, 68, 12],
  [394, 75, 10], [563, 74, 10], [580, 80, 7], [424, 78, 14], [452, 74, 18], [486, 72, 19], [518, 76, 15], [548, 80, 11]]
// Farrapos pendurados sob a base da nuvem.
const SCUD = 'M404 86C410 92 420 90 430 94C440 98 452 92 462 96M478 86C490 92 500 89 512 94C522 98 534 92 546 95'
// Fiapos de nuvem passando pela lua.
const STREAKS = 'M496 72C520 64 560 70 600 62C616 60 628 64 640 62M512 82C540 78 572 84 612 76M470 90C496 86 520 92 552 86'
// Pinheiros atrás do muro: x, altura e largura.
const PINES = [[60, 46, 26], [104, 36, 22], [150, 52, 30], [530, 44, 26], [578, 54, 30], [640, 40, 24]]

// Salão: pilares (oito vãos), beiral com a curva (sori) subindo nas pontas, telhado em quatro águas com a empena em
// cima e a cumeeira de pontas erguidas.
const PILLARS = Array.from({ length: 9 }, (_, k) => 200 + k * 35)
const EAVE = 'M146 166Q160 176 200 174H480Q520 176 534 166L540 172Q524 184 480 182H200Q156 184 140 172Z'
const ROOF = 'M150 168Q200 160 220 134H460Q480 160 530 168Q500 176 480 176H200Q180 176 150 168Z'
const GABLE = 'M246 136L272 110H408L434 136Z'
const RIDGE = 'M236 112Q250 106 262 108H418Q430 106 444 112L446 106Q432 100 418 104H262Q248 100 234 106Z'
// Camadas de casca do telhado, em linhas que acompanham a água.
const BARK = Array.from({ length: 7 }, (_, k) => {
  const y = 140 + k * 5
  const spread = (y - 134) * 1.4
  return `M${num(222 - spread)} ${y}H${num(458 + spread)}`
}).join('') + 'M276 116H404M266 124H414M258 131H422'
const STAIRS = 'M306 222H374L386 248H294Z'
const STEPS = [226, 230, 234, 238, 242, 246].map((y) => {
  const t = (y - 222) / 26
  return `M${num(306 - 12 * t)} ${y}H${num(374 + 12 * t)}`
}).join('')

// Cerejeira (sakon no sakura) e tangerineira (ukon no tachibana).
const SAKURA_BRANCHES = 'M70 286C68 262 74 240 66 216M68 236C56 226 46 214 38 198M68 222C80 212 92 204 104 188M66 216C64 200 70 186 66 170M40 202C32 196 26 190 22 180M100 192C110 186 116 178 120 168'
const BLOSSOMS = Array.from({ length: 110 }, (_, k) => {
  const [cx, cy] = [[40, 192], [66, 168], [104, 182], [24, 178], [120, 166], [84, 204]][k % 6]
  return [cx + (noise(k + 500) - 0.5) * 38, cy + (noise(k + 520) - 0.5) * 26, 2.2 + noise(k + 540) * 2.6, k % 3]
})
// Cor das flores por faixa de murcha (0 a 3): do rosa ao castanho de pétala morta.
const BLOSSOM_TONES = [['#E9C4CC', '#F4D8DE', '#D8A8B4'], ['#D8B4BA', '#E4C4C8', '#C49AA2'], ['#B8948E', '#C4A49C', '#A07E78'], ['#7E625C', '#8C706A', '#6A524C']]
const LEAF_TONES = [['#3E5E40', '#2C4630', '#1F3324'], ['#4E5E38', '#36462A', '#26331E'], ['#6A6234', '#4E4A28', '#33301C'], ['#6E5630', '#4E3E24', '#2E2618']]
// Quanto de flores e folhas ainda resta, e quantos frutos já caíram, em cada faixa de murcha.
const LEFT = [1, 0.7, 0.45, 0.25]
const DROPPED = [0, 3, 6, 9]
const CROWN = [[626, 196, 34, 28], [604, 214, 22, 18], [650, 212, 22, 18], [620, 176, 20, 14]]
const LEAVES = Array.from({ length: 90 }, (_, k) => [594 + noise(k + 580) * 66, 168 + noise(k + 590) * 62, 3 + noise(k + 595) * 2.4, noise(k + 597) * 180])
const FRUITS = Array.from({ length: 13 }, (_, k) => [598 + noise(k + 600) * 56, 178 + noise(k + 620) * 48])
// Pétalas que o vento solta da cerejeira e leva pelo pátio, e as que já caíram na areia.
const PETALS = Array.from({ length: 12 }, (_, k) => [num(30 + noise(k + 640) * 90), num(160 + noise(k + 660) * 50)])
const FALLEN = Array.from({ length: 44 }, (_, k) => [20 + noise(k + 680) * 150, 288 + noise(k + 690) * 30, noise(k + 700) * 180])
const ROTTEN = Array.from({ length: 9 }, (_, k) => [596 + noise(k + 710) * 70, 286 + noise(k + 720) * 14])

// Ofuda colados nos pilares, na ordem em que vão queimando; e o sino do templo, ao pé do pagode.
const BURN_ORDER = [0, 8, 4, 2, 6, 1, 7, 3, 5]
const BELL: [number, number] = [590, 138]

// Areia branca: sulcos do rastelo, mais juntos ao fundo (perspectiva), e grãos soltos.
const RAKES = [252, 256, 261, 267, 274, 282, 291, 301, 312, 324]
const GRAINS = Array.from({ length: 90 }, (_, k) => [num(noise(k + 760) * W), num(250 + noise(k + 780) * 80)])
const MIST = [[90, 252, 120], [300, 256, 150], [520, 250, 130], [660, 258, 90]]

// Fogueira de vigia (kagaribi): cesto de ferro no tripé com lenha, chama em três camadas, faíscas subindo e o halo
// que tremula, com o reflexo dele na areia.
const Fire = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 250)`}>
    <ellipse cy="35" rx="40" ry="6" fill="url(#seiryoden-glow)" className="seiryoden-glow" />
    <circle cy="-14" r="38" fill="url(#seiryoden-glow)" className="seiryoden-glow" />
    <path d="M-8 34L0 2L8 34M0 2V34M-5 20H5" stroke="#1A1410" strokeWidth={1.4} />
    <path d="M-9 -5H9L6 5H-6Z" fill="#2A2018" />
    <path d="M-8 -3H8M-7 0H7M-6 3H6M-5 -5V5M0 -5V5M5 -5V5" stroke="#4A3A2C" strokeWidth={0.6} />
    <path d="M-6 -6L4 -9M-3 -9L7 -6" stroke="#5A3A22" strokeWidth={2} strokeLinecap="round" />
    <path className="seiryoden-flame" d="M-8 -6C-9 -14 -3 -18 -1 -30C1 -22 4 -26 5 -20C8 -16 9 -11 8 -6Z" fill="#E8701E" />
    <path className="seiryoden-flame" d="M-6 -6C-7 -12 -2 -15 0 -24C2 -16 7 -12 6 -6Z" fill="#FFB347" />
    <path d="M-3 -6C-3 -10 0 -12 0 -16C1 -11 3 -9 3 -6Z" fill="#FFF0C0" />
    {[0, 1, 2, 3, 4].map((i) => <circle key={i} className="seiryoden-spark" cx={num((noise(x + i) - 0.5) * 8)} cy="-22" r="0.8" fill="#FFD27A" style={{ '--i': i, '--dx': `${num((noise(x + i + 10) - 0.5) * 24)}px` } as CSSProperties} />)}
  </g>
)

// Lanterna de bronze pendurada no beiral (tsuri-dōrō), com a luz das frestas.
const Lantern = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 180)`}>
    <path d="M0 0V8" stroke="#3A3028" strokeWidth={0.8} />
    <circle cy="16" r="14" fill="url(#seiryoden-lamp)" className="seiryoden-glow" />
    <path d="M-5 8H5L7 11H-7Z M-4 21H4L5 23H-5Z" fill="#2E2A22" />
    <path d="M-5 11H5V21H-5Z" fill="#5A4A2E" />
    <path d="M-3 12V20M0 12V20M3 12V20" stroke="#FFD890" strokeWidth={0.9} opacity={0.85} />
  </g>
)

// Ofuda: tira de papel com o selo vermelho e a reza em tinta; queimado, sobra o alto chamuscado, com a brasa na borda.
const Ofuda = ({ x, burnt }: { x: number; burnt: boolean }) => (
  <g className="seiryoden-ofuda" style={{ '--i': x } as CSSProperties}>
    {burnt ? (
      <>
        <path d={`M${x - 3} 186h6v8l-1 2l-1 -1.6l-1 2.2l-1 -2l-1 1.4l-1 -2Z`} fill="#5E4E3E" />
        <path className="seiryoden-ember" d={`M${x + 3} 194l-1 2l-1 -1.6l-1 2.2l-1 -2l-1 1.4l-1 -2`} fill="none" stroke="#FF8A3A" strokeWidth={0.6} />
      </>
    ) : (
      <>
        <path d={`M${x - 3} 186h6v16h-6Z`} fill="#EDE4CC" />
        <circle cx={x} cy="189.6" r="1.4" fill="#B0302A" />
        <path d={`M${x - 1.6} 193.4h3.2M${x} 192.6v8M${x - 1.4} 197h2.8`} stroke="#2A1E18" strokeWidth={0.6} />
      </>
    )}
  </g>
)

// Gohei ao pé da escada: a vara com as tiras de papel em zigue-zague (shide) da reza de purificação.
const Gohei = ({ x }: { x: number }) => (
  <g>
    <path d={`M${x} 250V222`} stroke="#8A6A44" strokeWidth={1} />
    <g className="seiryoden-shide" style={{ transformOrigin: `${x}px 222px` }}>
      <path d={`M${x} 222h-3v3h2v3h-3v3h2v3h-3v2 M${x} 222h3v3h-2v3h3v3h-2v3h3v2`} fill="none" stroke="#F2EEE2" strokeWidth={1.2} strokeLinejoin="round" />
    </g>
  </g>
)

/**
 * O imperador atrás da sudare do meio, em silhueta parada contra a lamparina: deitado em febre, com a dama ajoelhada
 * ao lado; curado, sentado, e ela prostrada. A sombra só some e volta com a luz.
 */
const Emperor = ({ cured }: { cured: boolean }) => (
  <g fill="#2A1C14" opacity={0.78}>
    {cured ? (
      <>
        <path d="M322 216Q323 205 330 202Q337 205 339 216Z" />
        <circle cx="330" cy="198" r="3.6" />
        <path d="M327 195V189H333V195Z" />
        <path d="M364 216Q368 210 378 210Q382 212 380 216Z" />
        <circle cx="362" cy="213" r="2.8" />
      </>
    ) : (
      <>
        <path d="M309 211h8v4h-8Z" />
        <path d="M333 216V205Q344 203 352 205Q358 204 363 209L366 216Z" />
        <circle cx="318" cy="207" r="3.4" />
        <path d="M321 216V206Q326 202 335 204V216Z" />
        <path d="M366 216Q367 204 371 200Q375 204 377 216Z" />
        <circle cx="371" cy="197" r="3" />
        <path d="M373 197Q377 206 378 216" fill="none" stroke="#2A1C14" strokeWidth={2} />
      </>
    )}
  </g>
)

export function Seiryoden({ stage, lure, reveal, event }: { stage: number; lure: boolean; reveal: boolean; event: DragonEvent | null }) {
  // Murcha do jardim e dos ofuda: nada na isca, uma faixa a mais a cada perda de vida do Nue, e fica no fim.
  const wither = lure ? 0 : Math.min(stage, 3)
  const cured = stage === 4
  const tones = BLOSSOM_TONES[wither]
  const leaves = LEAF_TONES[wither]
  const room = cured ? 0.95 : [0.8, 0.66, 0.52, 0.4][wither]
  return (
    <g>
      <defs>
        <linearGradient id="seiryoden-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A0E1E" />
          <stop offset=".45" stopColor="#1E1C34" />
          <stop offset=".8" stopColor="#3A3150" />
          <stop offset="1" stopColor="#4C3E58" />
        </linearGradient>
        <linearGradient id="seiryoden-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E5A58" />
          <stop offset=".35" stopColor="#B8B1A4" />
          <stop offset=".6" stopColor="#D2CBBD" />
          <stop offset="1" stopColor="#8A847A" />
        </linearGradient>
        <linearGradient id="seiryoden-roof" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1A161C" />
          <stop offset=".7" stopColor="#2A2228" />
          <stop offset="1" stopColor="#3C3238" />
        </linearGradient>
        <linearGradient id="seiryoden-sudare" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C89A52" />
          <stop offset="1" stopColor="#7A5A30" />
        </linearGradient>
        <radialGradient id="seiryoden-moon">
          <stop offset=".2" stopColor="#F2E6C8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#F2E6C8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-glow">
          <stop offset="0" stopColor="#FFB347" stopOpacity={0.55} />
          <stop offset="1" stopColor="#FFB347" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-lamp">
          <stop offset="0" stopColor="#FFD08A" stopOpacity={0.6} />
          <stop offset="1" stopColor="#FFD08A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-mist">
          <stop offset="0" stopColor="#B8B4C8" stopOpacity={0.35} />
          <stop offset="1" stopColor="#B8B4C8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="seiryoden-billow-tone" cx=".66" cy=".28" r=".78">
          <stop offset="0" stopColor="#3E3754" />
          <stop offset=".35" stopColor="#241E34" />
          <stop offset=".8" stopColor="#15111F" stopOpacity={0.95} />
          <stop offset="1" stopColor="#15111F" stopOpacity={0.6} />
        </radialGradient>
        <filter id="seiryoden-billow" x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves={4} seed={3} />
          <feDisplacementMap in="SourceGraphic" scale={13} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="0.6" />
        </filter>
        <filter id="seiryoden-haze" x="-20%" y="-60%" width="140%" height="240%"><feGaussianBlur stdDeviation="5" /></filter>
        <linearGradient id="seiryoden-cloud-fall" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".7" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id="seiryoden-cloud-fade" maskUnits="userSpaceOnUse" x="340" y="0" width="300" height="104"><rect x="340" y="0" width="300" height="104" fill="url(#seiryoden-cloud-fall)" /></mask>
        <filter id="seiryoden-wisp" x="-30%" y="-80%" width="160%" height="260%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.05 0.09" numOctaves={3} seed={11} />
          <feDisplacementMap in="SourceGraphic" scale={12} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <filter id="seiryoden-soft" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="1.6" /></filter>
        <clipPath id="seiryoden-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#seiryoden-frame)">
        <rect width={W} height={330} fill="url(#seiryoden-sky)" />
        {samples(30).map((u, k) => (
          <circle key={k} className={k % 4 === 0 ? 'seiryoden-star' : undefined} cx={num(10 + u * 660)} cy={num(6 + noise(k + 700) * 100)} r={num(0.4 + noise(k + 720) * 0.7)}
            fill="#E8E4F0" opacity={num(0.2 + noise(k + 740) * 0.4)} style={{ '--i': k } as CSSProperties} />
        ))}

        {/* Lua cheia com mares, halo e fiapos de nuvem passando por ela. */}
        <circle cx={MOON[0]} cy={MOON[1]} r="80" fill="url(#seiryoden-moon)" />
        <circle cx={MOON[0]} cy={MOON[1]} r="18" fill="#EFE4C8" />
        <path d="M552 50c4 -3 9 -2 10 2c1 4 -4 6 -8 5c-3 -1 -4 -4 -2 -7Z M564 62c3 -1 6 1 5 4c-1 2 -5 2 -6 0Z M548 64c2 0 3 2 2 3c-2 1 -3 -1 -2 -3Z" fill="#D8CCAE" opacity={0.7} />
        <path d={STREAKS} fill="none" stroke="#2A2638" strokeWidth={6} strokeLinecap="round" opacity={0.45} filter="url(#seiryoden-soft)" />

        {/* A nuvem negra que, segundo o conto, cobria o palácio toda noite à hora do boi e escondia o Nue: só existe
            até ele descer dela (reveal), quando se desfaz; na luta, a nuvem é a fumaça que ele traz consigo. */}
        {(lure || reveal) && (
        <g className={reveal ? 'seiryoden-cloud-gone' : undefined}>
        <path d={SCUD} fill="none" stroke="#100D18" strokeWidth={7} strokeLinecap="round" opacity={0.6} filter="url(#seiryoden-wisp)" />
        <g mask="url(#seiryoden-cloud-fade)">
          <g filter="url(#seiryoden-haze)">
            {CLOUD.map(([x, y, r], k) => <circle key={k} cx={x} cy={y + 4} r={r * 1.15} fill="#100D18" opacity={0.85} />)}
          </g>
          <g filter="url(#seiryoden-billow)">
            {CLOUD.map(([x, y, r], k) => <circle key={`rim${k}`} cx={x + 1} cy={y - 1.2} r={r} fill="#7C7498" opacity={0.4} />)}
            {CLOUD.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill="url(#seiryoden-billow-tone)" opacity={0.92} />)}
          </g>
        </g>
        <path className="seiryoden-flicker" d="M486 72l-6 10l5 1l-6 11l4 1l-5 8" fill="none" stroke="#C8C0FF" strokeWidth={1} strokeLinejoin="round" />
        {/* No clarão do relâmpago, a forma escondida na nuvem, como a que Yorimasa mirou: cabeça de macaco, dorso e cauda. */}
        <g className="seiryoden-flicker" fill="none" stroke="#8A82B8" strokeWidth={1} opacity={0.8}>
          <path d="M448 66C444 58 452 52 460 54C466 50 474 56 472 64C478 62 500 60 520 64C532 66 538 72 534 78M472 64C470 72 462 76 454 72C448 70 448 68 448 66Z" />
          <path d="M534 78C542 74 548 66 546 58" />
          <circle cx="456" cy="62" r="1.2" fill="#FFD84A" stroke="none" />
          <circle cx="463" cy="61" r="1.2" fill="#FFD84A" stroke="none" />
        </g>
        </g>
        )}
        {lure && (
          <g>
            {/* Os olhos dele na nuvem, que se abrem e piscam, antes de ele descer. */}
            {[[450, 64], [508, 70]].map(([x, y], k) => (
              <g key={k} className="seiryoden-eyes" style={{ '--i': k, transformOrigin: `${x + 4}px ${y}px` } as CSSProperties}>
                <path d={`M${x - 3} ${y}q3 -2 6 0q-3 2 -6 0Z M${x + 5} ${y}q3 -2 6 0q-3 2 -6 0Z`} fill="#FFD84A" />
                <path d={`M${x} ${y - 1.2}v2.4M${x + 8} ${y - 1.2}v2.4`} stroke="#1A1008" strokeWidth={0.8} />
              </g>
            ))}
            {/* O canto agourento do tora-tsugumi, que chega da nuvem em ondas finas. */}
            <g className="seiryoden-call" fill="none" stroke="#C8C2E0" strokeWidth={0.8} strokeLinecap="round">
              {[0, 1, 2].map((k) => <path key={k} d={`M${440 - k * 14} ${86 + k * 8}q-6 4 -12 0t-12 0t-12 0`} style={{ '--i': k } as CSSProperties} />)}
            </g>
            {/* Um fio de fumaça negra desce da nuvem até a cumeeira (o resto se enrosca na frente do telhado): o Nue está vindo. */}
            <g className="seiryoden-wisp" filter="url(#seiryoden-wisp)" fill="#1C1729" stroke="#6A6286" strokeWidth={0.8} strokeOpacity={0.5}>
              <path d="M436 84C446 84 454 86 452 92C448 100 440 102 436 106L426 106C430 100 434 94 436 84Z" opacity={0.85} />
              <path d="M456 86C454 94 448 100 442 106" fill="none" strokeWidth={2.4} strokeLinecap="round" opacity={0.45} />
            </g>
          </g>
        )}

        {/* Colinas de Higashiyama, com um pagode de cinco andares, e os pinheiros atrás do muro do palácio. */}
        <path d={HILLS_FAR} fill="#2C2A42" />
        <g transform="translate(590 140)" fill="#24223A">
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${-12 + i * 1.6} ${-i * 9}h${24 - i * 3.2}l4 3h${-32 + i * 3.2}Z M${-8 + i * 1.2} ${3 - i * 9}h${16 - i * 2.4}v6h${-16 + i * 2.4}Z`} />)}
          <path d="M0 -33V-50" stroke="#24223A" strokeWidth={1.4} />
        </g>
        {/* O sino do templo nas colinas marcando a hora do boi: o som corre em ondas pelo céu. */}
        {!cured && (
          <g fill="none" stroke="#A8A0C8" strokeWidth={0.8}>
            {[0, 1, 2].map((k) => <circle key={k} className="seiryoden-toll" cx={BELL[0]} cy={BELL[1]} r="8" style={{ '--i': k } as CSSProperties} />)}
          </g>
        )}
        <path d={HILLS_NEAR} fill="#221F34" />
        {PINES.map(([x, h, w]) => (
          <path key={x} d={`M${x} 236V${236 - h * 0.4}M${x - w / 2} ${236 - h * 0.45}Q${x} ${236 - h * 0.62} ${x + w / 2} ${236 - h * 0.45}Z M${x - w * 0.4} ${236 - h * 0.7}Q${x} ${236 - h * 0.86} ${x + w * 0.4} ${236 - h * 0.7}Z M${x - w * 0.25} ${236 - h * 0.92}Q${x} ${236 - h * 1.04} ${x + w * 0.25} ${236 - h * 0.92}Z`}
            fill="#161424" stroke="#161424" strokeWidth={3} />
        ))}

        {/* Corredores cobertos (watadono) dos dois lados, com treliça. */}
        <path d="M0 204Q90 198 176 206L184 214Q90 208 0 214Z M504 206Q590 198 680 204V214Q590 208 496 214Z" fill="#1A161E" />
        <path d="M0 214H172V242H0Z M508 214H680V242H508Z" fill="#2A2430" />
        <path d={[...samples(10).map((u) => `M${num(u * 172)} 214V242`), ...samples(10).map((u) => `M${num(508 + u * 172)} 214V242`)].join('') + 'M0 222H172M0 232H172M508 222H680M508 232H680'} stroke="#1A1518" strokeWidth={0.8} />

        {/* Salão sobre pilotis: base de pedra, piso elevado, varanda com balaustrada e escada no meio. */}
        <path d="M184 238H496V250H184Z" fill="#4A4448" />
        <path d="M184 238H496" stroke="#6A6268" strokeWidth={0.8} />
        <path d="M190 222H490V238H190Z" fill="#141016" />
        {PILLARS.map((x) => <path key={`p${x}`} d={`M${x} 222V238`} stroke="#2C2228" strokeWidth={3} />)}
        <path d="M176 218H504V223H176Z" fill="#4A3A30" />
        <path d="M176 218H504" stroke="#7A6656" strokeWidth={0.8} />

        <path d="M200 176H480V218H200Z" fill="#2C2630" />
        {/* Sudare baixadas nos vãos, acesas pelas lamparinas de dentro; nos do meio, as treliças (shitomi) erguidas. */}
        {PILLARS.slice(0, -1).map((x, k) => (
          <g key={`b${x}`}>
            {(k < 3 || k > 4) && <path d={`M${x + 3} 180h29v36h-29Z`} fill="url(#seiryoden-sudare)" opacity={0.5 * room / 0.8} className={k % 3 === 1 ? 'seiryoden-lamplight' : undefined} />}
            {k > 2 && k < 5 && <path d={`M${x + 3} 178h29v8h-29Z M${x + 3} 182h29 M${x + 10} 178v8M${x + 17} 178v8M${x + 24} 178v8`} fill="#1E1A1C" stroke="#3A3036" strokeWidth={0.6} />}
          </g>
        ))}
        {/* O quarto do imperador: a lamparina por trás da sudare enfraquece a cada faixa e quase apaga no ataque,
            levando junto as sombras, que só existem contra ela. */}
        <g key={`room${event?.id}`} className={event ? `seiryoden-${event.kind}` : undefined}>
          <g className="seiryoden-room" style={{ '--room': room } as CSSProperties}>
            <path d="M308 186h64v30h-64Z" fill="url(#seiryoden-sudare)" />
            <Emperor cured={cured} />
          </g>
        </g>
        <path d={samples(8).map((u) => `M200 ${num(188 + u * 28)}H480`).join('')} stroke="#2C2420" strokeWidth={0.5} opacity={0.5} />
        {PILLARS.map((x) => <path key={x} d={`M${x} 176V219`} stroke="#3A2E30" strokeWidth={4} />)}
        <g key={`ofuda${event?.id}`} className={event ? `seiryoden-${event.kind}` : undefined}>
          {PILLARS.map((x, k) => <Ofuda key={x} x={x} burnt={BURN_ORDER.indexOf(k) < wither * 3} />)}
        </g>
        {/* Vigas brancas (nageshi) amarrando os pilares. */}
        <path d="M196 178H484M196 214H484" stroke="#8E8680" strokeWidth={2} />
        <path d="M196 212H484" stroke="#5A5250" strokeWidth={0.6} />

        <path d="M178 212H502M178 218H502" stroke="#5A463A" strokeWidth={1.2} />
        {samples(32).map((u, k) => <path key={k} d={`M${num(178 + u * 324)} 212V218`} stroke="#5A463A" strokeWidth={1} />)}
        <path d={STAIRS} fill="#4E3E34" />
        <path d={STEPS} stroke="#2E241E" strokeWidth={0.8} />
        <path d="M306 212L294 248M374 212L386 248" stroke="#5A463A" strokeWidth={1.6} />
        <Gohei x={288} />
        <Gohei x={392} />

        {/* Telhado de casca de hinoki em irimoya: águas, empena, cumeeira, beiral curvo e as pontas dos caibros. */}
        <path d={ROOF} fill="url(#seiryoden-roof)" />
        <path d={BARK} stroke="#100C12" strokeWidth={0.6} opacity={0.7} />
        <path d={GABLE} fill="#241E26" />
        <path d="M252 134L274 112H406L428 134" fill="none" stroke="#6A5E58" strokeWidth={1.4} />
        <path d="M340 114V130M330 124H350" stroke="#7A6E62" strokeWidth={1} />
        <path d={RIDGE} fill="#120E14" />
        <path d="M262 104H418Q430 102 444 106" fill="none" stroke="#8A8098" strokeWidth={0.8} opacity={0.7} />
        <path d={EAVE} fill="#16121A" />
        <path d="M480 174Q520 176 534 166" fill="none" stroke="#8A8098" strokeWidth={0.8} opacity={0.6} />
        <path d={samples(40).map((u) => `M${num(160 + u * 360)} 181v2.4`).join('')} stroke="#4A4048" strokeWidth={1.4} />
        <Lantern x={224} />
        <Lantern x={456} />
        {lure && (
          <g filter="url(#seiryoden-wisp)" fill="#1C1729" stroke="#6A6286" strokeWidth={0.8} strokeOpacity={0.4}>
            <path className="seiryoden-wisp" d="M426 104C436 102 444 104 440 110C434 118 418 118 410 124C402 130 394 128 388 132C396 124 404 120 412 114C418 110 422 108 426 104Z" opacity={0.7} />
            {[[402, 122, 6], [390, 128, 4.5], [414, 116, 5]].map(([x, y, r], k) => (
              <circle key={k} className="seiryoden-puff" cx={x} cy={y} r={r} opacity={0.55} style={{ '--i': k } as CSSProperties} />
            ))}
          </g>
        )}

        {/* Cerejeira à esquerda do salão e tangerineira à direita, como no pátio do Shishin-den. */}
        <path d={SAKURA_BRANCHES} fill="none" stroke="#2A1E1A" strokeWidth={4} strokeLinecap="round" />
        <path d="M70 286C69 270 72 254 68 240" fill="none" stroke="#2A1E1A" strokeWidth={8} strokeLinecap="round" />
        <path d="M72 282C71 270 73 258 70 246M66 276C65 266 67 256 65 248" fill="none" stroke="#3E2E28" strokeWidth={0.8} />
        {BLOSSOMS.slice(0, Math.round(BLOSSOMS.length * LEFT[wither])).map(([x, y, r, tone], k) => <circle key={k} cx={x} cy={y} r={r} fill={tones[tone]} opacity={0.85} />)}
        {BLOSSOMS.slice(0, Math.round(BLOSSOMS.length * LEFT[wither])).filter((_, k) => k % 3 === 0).map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r * 0.3} fill={wither < 2 ? '#B0606E' : '#4A3430'} opacity={0.7} />)}
        <path d="M628 272C627 252 630 232 628 214M628 236C618 228 610 222 604 212M628 228C638 220 648 214 656 204" fill="none" stroke="#2A1E1A" strokeWidth={5} strokeLinecap="round" />
        {CROWN.map(([x, y, rx, ry], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} fill="#16261A" />)}
        {LEAVES.slice(0, Math.round(LEAVES.length * LEFT[wither])).map(([x, y, r, a], k) => <ellipse key={k} cx={x} cy={y} rx={r} ry={r * 0.45} fill={y < 190 ? leaves[0] : k % 3 === 0 ? leaves[1] : leaves[2]} transform={`rotate(${num(a)} ${num(x)} ${num(y)})`} />)}
        {FRUITS.slice(DROPPED[wither]).map(([x, y], k) => (
          <g key={k}>
            <circle cx={x} cy={y} r="2.8" fill="#E89A3A" />
            <circle cx={x + 0.8} cy={y - 0.8} r="0.9" fill="#FFD08A" />
          </g>
        ))}

        {PETALS.map(([x, y], k) => <ellipse key={k} className="seiryoden-petal" cx={x} cy={y} rx="2.2" ry="1.3" fill={tones[1]} style={{ '--i': k } as CSSProperties} />)}

        {/* Areia branca rastelada, mais escura ao fundo, com os sulcos pegando o luar. */}
        <path d="M0 248H680V330H0Z" fill="url(#seiryoden-ground)" />
        {RAKES.map((y, k) => (
          <g key={y} opacity={0.25 + k * 0.04}>
            <path d={`M0 ${y}C120 ${y - 2} 240 ${y + 2} 340 ${y}S560 ${y - 2} 680 ${y}`} fill="none" stroke="#5E5850" strokeWidth={0.7} />
            <path d={`M0 ${y + 0.9}C120 ${y - 1.1} 240 ${y + 2.9} 340 ${y + 0.9}S560 ${y - 1.1} 680 ${y + 0.9}`} fill="none" stroke="#F2ECDF" strokeWidth={0.5} />
          </g>
        ))}
        {GRAINS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.6" fill={k % 2 ? '#F4EEE2' : '#6E685E'} opacity={0.5} />)}
        {FALLEN.slice(0, 14 + wither * 10).map(([x, y, a], k) => <ellipse key={k} cx={x} cy={y} rx="1.8" ry="1" fill={tones[k % 3]} opacity={0.7} transform={`rotate(${num(a)} ${num(x)} ${num(y)})`} />)}
        {/* Tangerinas caídas, apodrecendo na areia. */}
        {ROTTEN.slice(0, DROPPED[wither]).map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="2.8" ry="2" fill={k % 2 ? '#8A5A28' : '#5E3E1E'} />)}
        {/* Névoa rente ao chão, entre o salão e o pátio. */}
        {MIST.map(([x, y, r], k) => <ellipse key={k} className="seiryoden-mist" cx={x} cy={y} rx={r} ry={r * 0.12} fill="url(#seiryoden-mist)" style={{ '--i': k } as CSSProperties} />)}
        <Fire x={140} />
        <Fire x={548} />
      </g>
    </g>
  )
}
