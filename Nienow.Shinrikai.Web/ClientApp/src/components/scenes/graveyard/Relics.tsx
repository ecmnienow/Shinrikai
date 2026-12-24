import { add, noise, num, polar, pt, samples, STILL, type Pt } from '../../battle/art'
import { crack, DIRT, line, pick, YARD } from './layout'

/*
 * O que sobrou de quem passou por aqui: o carro fúnebre atolado, com o caixão atrás do vidro e a roda de trás quebrada,
 * a estátua da Morte com a foice, os ratos que correm entre os ossos e a aranha que desce da teia.
 */

/** Roda de raios: aro, cubo e raios torneados; missing são os raios que faltam. */
const Wheel = ({ x, y, r, missing = [] }: { x: number; y: number; r: number; missing?: number[] }) => {
  const spokes = Array.from({ length: 12 }, (_, k) => k).filter((k) => !missing.includes(k)).map((k) => {
    const deg = k * 30 + 8
    return `M${pt(polar(r * 0.2, deg))}L${pt(polar(r * 0.92, deg))}`
  }).join('')
  return (
    <g transform={`translate(${x} ${y})`} fill="none">
      <circle r={r} stroke="#0A0F0C" strokeWidth={2.6} />
      <path d={spokes} stroke="#0A0F0C" strokeWidth={1.5} />
      <path d={spokes} transform="translate(-.5 -.4)" stroke="#6F876F" strokeWidth={0.4} />
      <path d={`M${pt(polar(r + 0.8, 170))}A${r + 0.8} ${r + 0.8} 0 0 1 ${pt(polar(r + 0.8, 300))}`} stroke="#9BB59A" strokeWidth={0.7} />
      <path d={`M${pt(polar(r - 1.6, 350))}A${r - 1.6} ${r - 1.6} 0 0 1 ${pt(polar(r - 1.6, 110))}`} stroke="#54695A" strokeWidth={0.5} />
      <circle r={r * 0.2} fill="#1B2620" stroke="#8BA68D" strokeWidth={0.6} />
      <circle r={r * 0.07} fill="#8BA68D" />
    </g>
  )
}

// Cortina de veludo presa no meio do vidro: x do lado e o sentido em que ela abre.
const curtain = (x: number, dir: number) => `M${x} -39H${x + dir * 11}C${x + dir * 10} -33 ${x + dir * 4} -29 ${x + dir * 1.6} -27C${x + dir * 3} -24 ${x + dir * 3.6} -21 ${x + dir * 3} -18H${x}Z`
const folds = (x: number, dir: number) => [3, 6, 8.6].map((d) => `M${x + dir * d} -39C${x + dir * d * 0.9} -34 ${x + dir * d * 0.5} -30 ${x + dir * 1.4} -27.4`).join('')
// Penacho de plumas murchas nos cantos do teto.
const plume = (x: number, y: number) => [-34, -14, 6, 26].map((deg, k) => {
  const tip = add([x, y], polar(7 - Math.abs(k - 1.5), deg - 90))
  return `M${x} ${y}Q${pt(add([x, y], polar(4.4, deg - 104)))} ${pt(tip)}q1.6 .4 1.8 2.2`
}).join('')

/** Carro fúnebre virado para a esquerda: rodas de raios, a boleia, a caixa de vidro com as cortinas e o caixão. */
export const Hearse = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-48 1L40 -1L112 13L18 14Z" fill="#050907" opacity={0.5} />
    <Wheel x={-24} y={-10} r={9} />
    <g transform="rotate(5)">
      {/* Varais quebrados, caídos para a frente, e a mola do eixo. */}
      <path d="M-36 -13L-62 -2M-34 -11L-58 3L-61 1.6" fill="none" stroke="#0E1310" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M-36 -13.8L-62 -2.8" stroke="#6F876F" strokeWidth={0.5} />
      <path d="M-34 -12C-28 -8 -18 -8 -12 -12M8 -10C14 -6 26 -6 32 -11" fill="none" stroke="#0A0F0C" strokeWidth={1.7} />
      {/* Boleia com o banco e a lanterna apagada. */}
      <path d="M-42 -15H-26V-27H-30L-34 -23H-44L-46 -15Z" fill="#131A15" />
      <path d="M-44 -24.6H-33V-22.4H-44Z" fill="#3A2A22" />
      <path d="M-46 -15L-44 -23H-34L-30 -27H-26" fill="none" stroke="#8BA68D" strokeWidth={0.7} />
      <path d="M-29.6 -36H-26V-30H-29.6ZM-30.4 -36L-27.8 -39L-25.4 -36Z" fill="#0B100D" stroke="#7E9B82" strokeWidth={0.5} />
      {/* Caixa: o assoalho entalhado, o vidro e o que está dentro. */}
      <path d="M-26 -17H36V-10H-26Z" fill="#1A231D" />
      <path d={samples(8).slice(0, -1).map((u) => `M${num(-24 + u * 60)} -12q1.8 -4 3.6 0q1.8 -3 3 0`).join('')} fill="none" stroke="#5F7863" strokeWidth={0.6} />
      <path d="M-22 -40H33V-17H-22Z" fill="#0A100D" />
      <path d="M-14 -17.4L-17 -22L-12 -26.6H22L29 -23L25 -17.4Z" fill="#2A251A" />
      <path d="M-17 -22L-12 -26.6H22L29 -23" fill="none" stroke="#A39B74" strokeWidth={0.7} />
      <path d="M-17 -22L-9 -21H22L29 -23M-4 -19.4H1M10 -19.4H15" fill="none" stroke="#6D6648" strokeWidth={0.6} />
      <path d={curtain(-22, 1) + curtain(33, -1)} fill="#2A1C22" />
      <path d={folds(-22, 1) + folds(33, -1)} fill="none" stroke="#664A54" strokeWidth={0.5} />
      {/* Reflexo do luar no vidro, a trinca e o canto que já caiu. */}
      <path d="M-14 -40H-8L-16 -17H-22ZM-4 -40H-2L-10 -17H-12Z" fill="#BFE0C0" opacity={0.13} />
      <path d={`${crack([22, -38], 110, 17, 5)}M22 -38L27 -31M22 -38L15 -34`} fill="none" stroke="#C9E4C8" strokeWidth={0.4} opacity={0.7} />
      {/* Colunas torneadas dos cantos e do meio. */}
      {[-23.6, 4.4, 32].map((cx) => (
        <g key={cx}>
          <path d={`M${cx} -41V-17H${cx + 2.6}V-41Z`} fill="#1E2922" />
          <path d={`M${cx - 0.8} -36h4.2M${cx - 0.8} -29h4.2M${cx - 0.8} -22h4.2`} stroke="#1E2922" strokeWidth={1.6} />
          <path d={`M${cx + 0.4} -41V-17`} stroke="#8BA68D" strokeWidth={0.5} />
        </g>
      ))}
      {/* Teto em dois degraus, com a franja, as plumas e a cruz torta. */}
      <path d="M-29 -41H39L36 -45H-26ZM-20 -45C-14 -51 24 -51 30 -45Z" fill="#18211B" />
      <path d="M-29 -41H39M-26 -45H36M-20 -45C-14 -51 24 -51 30 -45" fill="none" stroke="#9BB59A" strokeWidth={0.7} />
      <path d={samples(17).map((u) => `M${num(-28 + u * 66)} -41v${num(pick(u * 17, 1.4, 3))}`).join('')} stroke="#54604A" strokeWidth={0.8} />
      <path d={plume(-26, -45) + plume(36, -45)} fill="none" stroke="#0A0F0C" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M5 -49.6L6.4 -59M2.4 -56L9.4 -55" stroke="#1E2922" strokeWidth={1.5} />
      <path d="M4.4 -49.6L5.8 -59" stroke="#9BB59A" strokeWidth={0.4} />
    </g>
    {/* Roda de trás: metade enterrada, com os raios quebrados, e o aro que se soltou ao lado. */}
    <Wheel x={24} y={-9} r={12.6} missing={[1, 2, 6]} />
    <path d="M30 2L38 -7M34 2.6L46 -1M12 3L4 -2" stroke="#1B231C" strokeWidth={1.4} strokeLinecap="round" />
    <path d="M6 4C10 -3 38 -4 44 4Z" fill="#141D16" />
    <path d="M6 4C10 -3 38 -4 44 4" fill="none" stroke="#5C7659" strokeWidth={0.6} opacity={0.7} />
  </g>
)

/** A Morte em pedra: capuz fundo, a caveira na sombra, o manto que escorre no pedestal e a foice com a lâmina gasta. */
export const Reaper = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-15 0L16 -1L84 13L50 14Z" fill="#050907" opacity={0.42} />
    <path d="M-15 0V-4H-12.6V-14H-14.4V-17H14.4V-14H12.6V-4H15V0Z" transform="translate(3 -1)" fill={YARD.side} />
    <path d="M-15 0V-4H-12.6V-14H-14.4V-17H14.4V-14H12.6V-4H15V0Z" fill="url(#graveyard-stone)" />
    {/* Memento mori gravado na face do pedestal. */}
    <path d="M-10 -12.4H10V-5.6H-10Z" fill="none" stroke="#0F1913" strokeWidth={0.6} />
    <text y={-7.8} textAnchor="middle" fontSize={2.8} textLength={17.6} fontFamily="Georgia, serif" fill="#0D1611">MEMENTO MORI</text>
    {/* Cabo da foice atrás do ombro e a lâmina por cima da cabeça. */}
    <path d="M12 -17L8.6 -73" stroke="#26342B" strokeWidth={2} />
    <path d="M11.2 -17L7.8 -73" stroke={YARD.lit} strokeWidth={0.5} />
    <path d="M9.6 -73C-2 -80 -18 -77 -25 -64C-17 -71 -5 -73 8.8 -69Z" fill="url(#graveyard-stone)" />
    <path d="M9.6 -73C-2 -80 -18 -77 -25 -64" fill="none" stroke="#C3D9BE" strokeWidth={0.8} />
    <path d="M-12 -73.6l1.2 2.4l1.6 -1.6M-2 -75.6l.8 2" fill="none" stroke="#0F1913" strokeWidth={0.6} />
    {/* Manto: cai reto, abre na barra e escorre pela quina do pedestal. */}
    <path d="M-7 -54C-11 -44 -10 -32 -13.6 -17L-15.4 -9L-11.4 -12.6L-9 -7.6L-6 -14L-2 -9L1.6 -15L5 -10L8 -15.4L11.6 -12L12 -17C10 -30 10.6 -44 7 -54Z" fill="url(#graveyard-stone)" />
    <path d="M-5 -44C-7 -34 -7 -24 -10 -13M-1.4 -40C-3 -30 -2.6 -20 -4 -12M2.6 -42C3 -32 2.6 -22 3.4 -12M6 -46C7.4 -36 7 -26 9 -14" fill="none" stroke="#0F1913" strokeWidth={0.8} opacity={0.8} />
    <path d="M-7 -40C-9 -32 -9 -24 -12 -14M-3 -38C-4.6 -30 -4.6 -22 -6 -14M1.4 -40C1.6 -30 1.4 -22 1.8 -15" fill="none" stroke={YARD.lit} strokeWidth={0.45} opacity={0.55} />
    {/* Capuz e a caveira que mal aparece. */}
    <path d="M-7.6 -52C-10.6 -60 -7 -69 0.6 -71C6.6 -69 9.4 -60 7.4 -52C4 -48.6 -4 -48.6 -7.6 -52Z" fill="url(#graveyard-stone)" />
    <path d="M-6 -53C-7.6 -60 -5 -65.4 -0.8 -66.4C3.4 -65 5.4 -59.6 4 -53C1.6 -50.6 -3.4 -50.6 -6 -53Z" fill="#070C0A" />
    <path d="M-4.4 -57C-4.8 -61.6 -3 -63.6 -0.8 -63.6C1.6 -63.6 3 -61 2.6 -57L1.6 -55.4V-53.4H-3.2V-55.4Z" fill="#4A5C4D" />
    <path d="M-3.8 -58.4a1.2 1.3 0 1 0 2.4 0a1.2 1.3 0 1 0 -2.4 0M-0.2 -58.4a1.2 1.3 0 1 0 2.4 0a1.2 1.3 0 1 0 -2.4 0M-1.2 -56.4l.5 -1l.5 1ZM-2.4 -54.8V-53.4M-1.2 -54.8V-53.4M0 -54.8V-53.4" fill="#050907" stroke="#050907" strokeWidth={0.4} />
    <path d="M-7.6 -52C-10.6 -60 -7 -69 0.6 -71M-13.6 -17C-10 -32 -11 -44 -7 -54" fill="none" stroke={YARD.lit} strokeWidth={0.9} opacity={0.9} />
    {/* Manga aberta e a mão de ossos fechada no cabo; a outra segura a ampulheta. */}
    <path d="M5 -50C9 -46 11.6 -42 12.6 -37L7.4 -34.6C6 -40 4 -44 2 -46Z" fill="#33443A" stroke="#0F1913" strokeWidth={0.5} />
    <path d="M8.4 -38.4h3.6M8.2 -36.8h3.8M8.4 -35.2h3.4" stroke="#93A78E" strokeWidth={1} strokeLinecap="round" />
    <path d="M-7 -48C-11 -43 -12.4 -39 -11.4 -35L-5.6 -36C-6 -40 -4.6 -43 -3 -45Z" fill="#465A4C" stroke="#0F1913" strokeWidth={0.5} />
    <path d="M-14 -38H-7.6M-14 -29H-7.6M-13.2 -38C-13.2 -35 -11.2 -34.4 -11.2 -33.5S-13.2 -32 -13.2 -29H-8.4C-8.4 -32 -10.4 -32.6 -10.4 -33.5S-8.4 -35 -8.4 -38" fill="#1B2620" stroke="#A9C0A2" strokeWidth={0.7} />
    <path d="M-12.6 -29.4C-12 -31 -9.6 -31 -9 -29.4Z" fill="#D9C98F" />
    <path d={crack([2, -48], 95, 26, 41) + crack([-8, -16], 100, 12, 47)} fill="none" stroke="#0A120E" strokeWidth={0.8} />
    <path d={Array.from({ length: 16 }, (_, k) => `M${num(-13 + noise(k + 60) * 26)} ${num(-(noise(k + 90) ** 2) * 15)}h.01`).join('')} stroke={YARD.moss} strokeWidth={2} strokeLinecap="round" />
    <path d="M-15 0V-4H-12.6V-14H-14.4V-17" fill="none" stroke={YARD.lit} strokeWidth={0.8} opacity={0.85} />
  </g>
)

/** Rato que corre um trecho do chão, para, fareja e volta de onde saiu; a cauda vai ondulando atrás. */
export const Rat = ({ x, y, span, dur }: { x: number; y: number; span: number; dur: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g>
      {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${-span * 0.4} 0;${-span * 0.4} 0;${-span} 1;${-span} 1;0 0`} keyTimes="0;0.12;0.4;0.56;0.999;1" dur={`${dur}s`} repeatCount="indefinite" />}
      {!STILL && <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.03;0.52;0.56;1" dur={`${dur}s`} repeatCount="indefinite" />}
      <path d="M6 -1C11 -2 13 1.4 18 -0.6" fill="none" stroke="#5D5A4C" strokeWidth={0.8} strokeLinecap="round">
        {!STILL && <animate attributeName="d" values="M6 -1C11 -2 13 1.4 18 -0.6;M6 -1C11 0.6 13 -3 18 -1.4;M6 -1C11 -2 13 1.4 18 -0.6" dur="0.5s" repeatCount="indefinite" />}
      </path>
      <path d="M-7.6 -0.6C-6 -2.6 -4.4 -3.4 -2.6 -3.4C0 -5.4 5 -5.2 6.6 -2C7.2 -0.4 6.4 0.8 5 1H-4C-5.6 1 -7 0.4 -7.6 -0.6Z" fill="#1D211B" />
      <path d="M-7.6 -0.6C-6 -2.6 -4.4 -3.4 -2.6 -3.4C0 -5.4 5 -5.2 6.6 -2" fill="none" stroke="#87997F" strokeWidth={0.6} />
      <circle cx={-3} cy={-3.6} r={1.2} fill="#3A3A31" />
      <path d="M-5.4 -1.6h.01" stroke="#C8FFB8" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M-3.4 1V2.4M-1.4 1L-2 2.4M3 1V2.4M4.6 1L5.4 2.4M-7.4 -0.4L-9.4 -1.2M-7.4 -0.2L-9.4 0.4" stroke="#5D5A4C" strokeWidth={0.6} strokeLinecap="round" />
    </g>
  </g>
)

const LEGS = [-1, 1].flatMap((d) => [[-2.4, 3.4], [-0.8, 4], [0.9, 3.8], [2.4, 3]].map(([dy, len]) => line([[d * 0.8, 0], [d * len * 0.7, dy - 1.6], [d * len, dy + 1.4]] as Pt[]))).join('')
/** Aranha que desce e sobe pelo fio. */
export const Spider = ({ x, y, drop }: { x: number; y: number; drop: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0V${drop}`} stroke="#B9D0B6" strokeWidth={0.35} opacity={0.7}>
      {!STILL && <animate attributeName="d" values={`M0 0V${drop};M0 0V${drop * 0.3};M0 0V${drop * 0.3};M0 0V${drop}`} keyTimes="0;0.35;0.6;1" dur="11s" repeatCount="indefinite" />}
    </path>
    <g transform={`translate(0 ${drop})`}>
      {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 ${drop};0 ${drop * 0.3};0 ${drop * 0.3};0 ${drop}`} keyTimes="0;0.35;0.6;1" dur="11s" repeatCount="indefinite" />}
      <path d={LEGS} fill="none" stroke="#060A08" strokeWidth={0.6} />
      <ellipse cy={1.8} rx={1.9} ry={2.4} fill="#060A08" stroke="#6F876F" strokeWidth={0.3} />
      <circle cy={-0.9} r={1.1} fill="#060A08" />
      <path d="M-0.6 2.6L0.6 2.6L-0.6 1L0.6 1Z" fill={DIRT.boneLit} opacity={0.6} />
    </g>
  </g>
)

/**
 * Túmulo com sino de segurança, do medo vitoriano de ser enterrado vivo: a corda desce por um cano até a mão de quem
 * está embaixo. Quando as almas acordam (ringing), alguém puxa.
 */
export const BellGrave = ({ x, y, ringing }: { x: number; y: number; ringing: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-15 2C-9 -5 12 -5 20 2C22 5 -18 5 -15 2Z" fill="#1A241C" />
    <path d="M-13 1C-7 -4.4 10 -4.4 18 1" fill="none" stroke="#50694F" strokeWidth={0.7} opacity={0.7} />
    {/* Poste de ferro em cajado, com a voluta, e o cano por onde passa a corda. */}
    <path d="M-7 0V-27C-7 -36 6 -36 6 -29M-7 -20C-11 -20 -11 -25.4 -7.6 -25" fill="none" stroke={YARD.iron} strokeWidth={1.8} strokeLinecap="round" />
    <path d="M-7.6 0V-27C-7.6 -36.6 5 -36.8 6 -30" fill="none" stroke="#8BA68D" strokeWidth={0.5} />
    <path d="M4.4 1V-6H8V1Z" fill="#2B3A32" stroke="#6F876F" strokeWidth={0.5} />
    <ellipse cx={6.2} cy={-6} rx={1.8} ry={0.7} fill="#050907" />
    <g>
      {ringing && !STILL && <animateTransform data-sound="bell" attributeName="transform" type="rotate" values="0 6 -29;16 6 -29;-15 6 -29;12 6 -29;-9 6 -29;5 6 -29;0 6 -29;0 6 -29" keyTimes="0;0.06;0.14;0.22;0.3;0.38;0.46;1" dur="3.4s" repeatCount="indefinite" />}
      <path d="M6 -29V-27M1.2 -19.4C2.6 -21 2.4 -27 6 -27S9.4 -21 10.8 -19.4Z" fill="#4E4A2E" stroke="#4E4A2E" strokeWidth={0.8} />
      <path d="M1.2 -19.4C2.6 -21 2.4 -27 6 -27" fill="none" stroke="#CFC58E" strokeWidth={0.7} />
      <path d="M1.2 -19.4H10.8M3 -21.6H9" stroke="#1D1B10" strokeWidth={0.5} />
      <circle cx={6} cy={-18.4} r={1.1} fill="#8A8250" />
    </g>
    <path d="M6 -17.6C5.4 -14 6.8 -10 6.2 -6" fill="none" stroke="#A79C74" strokeWidth={0.5} />
    {ringing && [0, 1].map((k) => (
      <path key={k} d={`M${-1 - k * 3} -27A${8 + k * 3} ${8 + k * 3} 0 0 0 ${-1 - k * 3} -18M${13 + k * 3} -27A${8 + k * 3} ${8 + k * 3} 0 0 1 ${13 + k * 3} -18`} fill="none" stroke="#CFE8C2" strokeWidth={0.6} strokeLinecap="round" opacity={STILL ? 0.5 : 0}>
        {!STILL && <animate attributeName="opacity" values="0;0.8;0;0" keyTimes="0;0.12;0.42;1" dur="3.4s" begin={`${k * 0.12}s`} repeatCount="indefinite" />}
      </path>
    ))}
  </g>
)

/** Coroa de flores secas encostada numa pedra, com a fita. */
export const Wreath = ({ x, y, r }: { x: number; y: number; r: number }) => {
  const ring = samples(18).slice(1).map((u) => u * 360)
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="none" stroke="#1C2A1A" strokeWidth={r * 0.5} />
      <path d={ring.map((deg, k) => `M${pt(polar(r, deg))}L${pt(polar(r * (k % 2 ? 1.5 : 0.62), deg + 24))}`).join('')} stroke="#4D6440" strokeWidth={0.9} strokeLinecap="round" />
      <path d={ring.filter((_, k) => k % 3 === 0).map((deg) => `M${pt(polar(r * 1.02, deg))}h.01`).join('')} stroke="#8C5A5E" strokeWidth={r * 0.44} strokeLinecap="round" />
      <path d={ring.filter((_, k) => k % 3 === 0).map((deg) => `M${pt(add(polar(r * 1.02, deg), [-0.4, -0.4]))}h.01`).join('')} stroke="#D2A3A0" strokeWidth={r * 0.17} strokeLinecap="round" />
      <path d={`M0 ${r}L${num(-r * 0.7)} ${num(r * 2.1)}L${num(-r * 0.2)} ${num(r * 1.9)}ZM0 ${r}L${num(r * 0.8)} ${num(r * 2)}L${num(r * 0.3)} ${num(r * 1.95)}Z`} fill="#6B4448" />
    </g>
  )
}
