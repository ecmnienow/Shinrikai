import type { CSSProperties } from 'react'
import { noise, num, samples, type Pt } from './art'
import type { DragonEvent } from './Dragon'

// Cenário do gashadokuro: o Sōma no Furudairi, o palácio em ruínas de Taira no Masakado em Sōma (Shimōsa), como no
// tríptico de Utagawa Kuniyoshi (c. 1844), que tirou a cena do romance de Santō Kyōden (1806). Masakado se declarou
// "Shinnō" (novo imperador) e caiu em 940; anos depois a filha, a princesa Takiyasha, aprendeu a magia do sapo com o
// espírito do monte Tsukuba e, no palácio abandonado, leu o encantamento que ergueu um esqueleto gigante contra o
// guerreiro Ōya no Tarō Mitsukuni, enviado para acabar com os fantasmas. O nome gashadokuro é posterior (século XX):
// o esqueleto feito dos ossos dos mortos sem enterro, que bate os dentes ("gasha-gasha") na noite.
//
// Ao fundo, os dois picos do Tsukuba (Nantai à esquerda, Nyotai à direita, um pouco mais alto) sobre a planície e os
// brejos de Shimōsa, a lua velada (oborozuki) e as nuvens. À direita, o salão do palácio em estilo shinden: telhado de
// casca de cipreste (hiwadabuki) furado, pilares redondos sem pintura, persianas de bambu (sudare) rasgadas com a orla
// de brocado e as borlas, a varanda (sunoko) com o parapeito (kōran) quebrado, a escada (kizahashi), kudzu e teias. À
// esquerda, a ala que desabou: o pedaço de telhado no chão, os tocos de pilar, as pedras de fundação (soseki) e a
// árvore morta com os corvos. No mato do outono, susuki, ominaeshi e kikyō. Takiyasha, de quimono em camadas
// (kasane) sobre o hakama vermelho e cabelo solto até os joelhos, lê o rolo do encantamento, com o sapo ao lado.
//
// A cada faixa a nuvem cobre mais a lua, uma sudare cai, o furo do telhado cresce e o rolo brilha menos; derrotado o
// esqueleto, o encanto se quebra ao amanhecer: o rolo cai e queima no chão, Takiyasha se ajoelha cobrindo o rosto com
// a manga e os corvos levantam voo.
const W = 680
const MOON: Pt = [146, 50]
const CLOUDS = [[128, 54, 44], [170, 44, 36], [110, 40, 30], [150, 62, 54]]
const TSUKUBA = 'M0 214C30 208 58 196 82 176C92 168 100 156 106 148C110 142 116 141 120 146L128 156C132 160 136 158 140 152C146 144 150 138 156 137C162 136 166 142 172 150C186 170 214 192 250 204C274 210 296 212 320 214V240H0Z'
const PLAIN = 'M0 222C60 218 120 224 180 220C240 216 300 222 360 219V246H0Z'
const MARSH = Array.from({ length: 14 }, (_, k) => `M${num(8 + k * 24 + noise(k + 4000) * 10)} ${num(228 + noise(k + 4010) * 8)}h${num(10 + noise(k + 4020) * 14)}`).join('')

// Salão: telhado, vigas, pilares e varanda.
const ROOF = 'M214 130C240 126 266 116 286 100L340 50H690V124C560 120 380 120 262 126Z'
const RIDGE = 'M334 44H690V54H330Z'
const BARK = Array.from({ length: 16 }, (_, k) => {
  const y = 56 + k * 4.4
  return `M${num(340 - (y - 50) * 1.08)} ${num(y)}Q500 ${num(y - 1.2)} 690 ${num(y - 0.6)}`
}).join('')
const EAVE = 'M214 130C240 126 266 116 286 100L290 104C270 120 244 130 216 136Z M262 126C380 120 560 120 690 124V130C560 126 380 126 264 132Z'
const RAFTERS = Array.from({ length: 52 }, (_, k) => `M${num(270 + k * 8.2)} ${num(126 - k * 0.04)}v5`).join('')
// Furos do telhado: o primeiro já existe; o segundo abre a partir de 50%.
const HOLE_A = 'M430 74C442 66 462 68 470 78C476 88 468 100 452 102C438 102 426 92 430 74Z'
const HOLE_B = 'M566 62C584 54 616 58 626 74C634 90 618 108 594 110C574 110 558 96 560 80Z'
const HOLE_RAFTERS = (x0: number, x1: number, y0: number, y1: number) => samples(5).map((t) => `M${num(x0 + (x1 - x0) * t)} ${y0}L${num(x0 + (x1 - x0) * t + 6)} ${y1}`).join('')
const PILLARS = [252, 318, 384, 450, 516, 582, 648]
// Borda irregular do pé de cada sudare: o bambu rompido deixa pontas soltas.
const SUDARE_BAYS = PILLARS.slice(0, -1).map((x, k) => [x + 5, PILLARS[k + 1] - 5, 196 + noise(k + 4100) * 22])
// Ordem em que as sudare caem, por faixa (a da baía 2 já está enrolada para cima: dela saiu o esqueleto).
const SUDARE_FALL = [[], [1], [1, 4], [1, 4, 0], [1, 4, 0, 5]]
const ROLLED = 2
const KORAN_GAPS = [[330, 378], [520, 548]]
const POSTS = Array.from({ length: 15 }, (_, k) => 230 + k * 33)

// Ala desabada, pedras de fundação e árvore morta.
const FALLEN_ROOF = 'M52 252L88 208Q128 196 206 212L218 252Z'
const FALLEN_BARK = Array.from({ length: 8 }, (_, k) => `M${num(80 + k * 4)} ${num(214 + k * 4.6)}L${num(208 + k * 1.2)} ${num(218 + k * 4.2)}`).join('')
const STUMPS = [[96, 192, 252, 7], [170, 210, 252, 6], [28, 230, 256, 5]]
const SOSEKI: Pt[] = [[24, 268], [66, 266], [108, 270], [150, 268], [192, 271], [46, 284], [92, 286], [138, 288], [184, 290]]
const TREE = 'M34 256C36 226 32 196 38 168C40 156 36 140 30 128M38 168C48 158 62 154 72 142M36 190C24 182 14 176 8 164M34 146C40 136 44 124 54 118M30 128C24 120 22 110 26 100M54 118C60 114 68 114 74 108M72 142C80 140 88 134 92 126'
const CROWS: [Pt, number][] = [[[70, 140], 1], [[52, 116], -1], [[90, 126], 1]]

// Mato de outono: tufos de susuki, ominaeshi (amarela) e kikyō (roxa).
const SUSUKI = [[214, 282, 4300], [330, 262, 4320], [612, 262, 4340], [24, 300, 4360], [668, 296, 4380]]
const OMINAESHI: Pt[] = [[148, 276], [270, 270], [560, 266], [86, 304]]
const KIKYO: Pt[] = [[190, 290], [300, 284], [584, 282], [124, 300]]
const GRASS = Array.from({ length: 80 }, (_, k) => [num(noise(k + 4400) * W), num(256 + noise(k + 4410) * 72), num(3 + noise(k + 4420) * 6)])
const SHINGLES = Array.from({ length: 16 }, (_, k) => [num(noise(k + 4500) * W), num(262 + noise(k + 4510) * 60), num(noise(k + 4520) * 180)])

// Takiyasha (pés na origem, de perfil para a esquerda) e as cores das camadas do quimono, de fora para dentro: a de
// fora, mais larga, é pintada primeiro.
const KASANE = ['#8A1E2A', '#C8642A', '#D8B050', '#4E6A3A']
const ROBE = 'M-12 -94C-18 -80 -22 -50 -26 -22C-28 -10 -30 -4 -34 0H32C28 -22 22 -60 16 -92C8 -98 -4 -98 -12 -94Z'
const HAKAMA = 'M-34 0C-32 -6 -30 -12 -26 -16C-22 -10 -16 -4 -10 0Z'
const TRAIN = 'M14 -40C24 -24 34 -10 48 -2C40 0 30 0 26 0Z'
const BACK_HAIR = 'M-2 -114C8 -116 14 -108 14 -98C15 -72 17 -44 20 -20C21 -12 16 -10 12 -16C9 -40 7 -70 3 -98Z'
const SLEEVE = 'M-4 -90C-14 -88 -24 -80 -30 -72C-34 -62 -34 -50 -29 -44C-21 -42 -12 -46 -6 -54C-2 -64 0 -80 -4 -90Z'
// Manga do braço de lá, estendida até a mão que segura a outra ponta do rolo.
const FAR_SLEEVE = 'M-6 -92C-20 -94 -40 -90 -52 -86C-57 -84 -58 -78 -54 -75C-42 -74 -24 -76 -8 -78Z'
const FACE = 'M-4 -112C-10 -112 -13 -108 -13 -104C-13 -102 -15 -100 -16 -98C-15 -97 -14 -97 -14 -95C-13 -93 -10 -92 -7 -93C-4 -94 -2 -97 -2 -101Z'
const CROWN_HAIR = 'M-13 -105C-14 -113 -7 -119 1 -117C8 -115 11 -108 8 -100L4 -98C5 -104 1 -110 -5 -111C-9 -111 -11 -108 -13 -105Z'
const SIDE_LOCK = 'M-4 -108C-5 -100 -4 -92 -2 -84L0 -84C-2 -92 -2 -100 -2 -108Z'
const SCROLL = 'M-60 -90L-32 -84L-32 -72L-60 -78Z'
const SCROLL_TEXT = Array.from({ length: 7 }, (_, k) => `M${-57 + k * 3.6} ${num(-87.4 + k * 0.78)}v${num(7 + noise(k + 4600) * 3)}`).join('')
const KNEEL = 'M-42 0C-40 -18 -32 -36 -20 -48C-10 -56 6 -56 16 -46C26 -32 30 -14 34 0Z'
const KNEEL_SLEEVE = 'M-6 -48C-16 -52 -26 -54 -32 -48C-36 -42 -34 -32 -26 -28C-18 -26 -10 -30 -4 -36Z'
const DROPPED_SCROLL = 'M-50 -2L-14 -4L-14 1L-50 2Z'

// Sapo (pés na origem, virado para a esquerda), com as verrugas e o papo que estufa no coaxar.
const TOAD = 'M-22 0C-26 -8 -22 -20 -10 -24C0 -27 14 -24 20 -14C24 -6 22 0 18 0Z'
const TOAD_LEGS = 'M-16 0C-18 -4 -16 -8 -12 -8L-10 0ZM8 0C2 -2 2 -10 10 -12C16 -12 20 -6 18 0Z'
const WARTS: Pt[] = [[-6, -20], [2, -21], [10, -18], [-2, -14], [6, -12], [14, -10], [-12, -14], [12, -4]]

function Susuki({ x, y, seed }: { x: number; y: number; seed: number }) {
  return (
    <g className="soma-susuki" style={{ transformOrigin: `${x}px ${y}px`, '--i': seed % 7 } as CSSProperties}>
      {samples(6).map((t, k) => {
        const lean = (t - 0.5) * 30 + (noise(seed + k) - 0.5) * 10
        const h = 34 + noise(seed + k + 10) * 22
        const tip: Pt = [x + lean, y - h]
        return (
          <g key={k}>
            <path d={`M${x} ${y}Q${num(x + lean * 0.3)} ${num(y - h * 0.6)} ${num(tip[0])} ${num(tip[1])}`} fill="none" stroke="#4A5238" strokeWidth={1} />
            {k % 2 === 0 && <path d={`M${num(tip[0])} ${num(tip[1])}q${num(lean * 0.2 + 4)} 6 ${num(lean * 0.3 + 6)} 16`} fill="none" stroke="#D8D2BE" strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />}
          </g>
        )
      })}
    </g>
  )
}

// Sudare da baía k: a orla de brocado (mokō) no alto, as tiras de bambu, os cordões e as borlas (agemaki); rasgada no pé.
function Sudare({ a, b, foot, rolled }: { a: number; b: number; foot: number; rolled: boolean }) {
  const end = rolled ? 152 : foot
  const edge = samples(8).map((t, k) => `L${num(b - (b - a) * t)} ${num(end + (rolled ? 0 : (noise(a + k) - 0.5) * 10))}`).join('')
  return (
    <g className="soma-sudare" style={{ transformOrigin: `${(a + b) / 2}px 142px` }}>
      <path d={`M${a} 146H${b}${edge}Z`} fill="#6E6046" opacity={0.85} />
      <path d={samples(Math.round((end - 148) / 2.4)).map((t) => `M${a} ${num(148 + (end - 152) * t)}H${b}`).join('')} stroke="#3A3226" strokeWidth={0.5} opacity={0.8} />
      {!rolled && [0.3, 0.7].map((t) => <path key={t} d={`M${num(a + (b - a) * t)} 146V${num(end - 4)}`} stroke="#2A221A" strokeWidth={0.8} />)}
      {rolled && <rect x={a} y="146" width={b - a} height="8" rx="4" fill="#7A6A4E" stroke="#3A3226" strokeWidth={0.6} />}
      <rect x={a} y="140" width={b - a} height="7" fill="#3E2A3A" />
      <path d={`M${a} 143.5H${b}`} stroke="#B8A070" strokeWidth={0.6} strokeDasharray="2 3" opacity={0.7} />
      {[a + 8, b - 8].map((x) => (
        <g key={x}>
          <path d={`M${x} 147v${rolled ? 16 : 22}`} stroke="#7A2A2E" strokeWidth={1.2} />
          <path d={`M${x - 2.4} ${rolled ? 163 : 169}l2.4 -3l2.4 3l-1 7h-2.8Z`} fill="#8A3A36" opacity={0.85} />
        </g>
      ))}
    </g>
  )
}

// Sudare caída: o rolo de bambu amassado no chão da varanda.
function FallenSudare({ a, b }: { a: number; b: number }) {
  return (
    <g>
      <path d={`M${a - 4} 234L${a + 6} 226H${b - 2}L${b + 6} 234Z`} fill="#5E5240" stroke="#2A221A" strokeWidth={0.6} />
      <path d={samples(5).map((t) => `M${num(a + (b - a) * t)} 226L${num(a + (b - a) * t + 4)} 234`).join('')} stroke="#3A3226" strokeWidth={0.5} />
      <path d={`M${a + 2} 226H${b - 4}`} stroke="#3E2A3A" strokeWidth={2.4} />
    </g>
  )
}

// Takiyasha lendo o encantamento; derrotado o esqueleto, ajoelhada, com o rosto na manga e o rolo queimando no chão.
function Takiyasha({ s, glow }: { s: number; glow: number }) {
  if (s === 4) {
    return (
      <g transform="translate(636 312)">
        <path d="M14 -44C26 -36 40 -22 58 -4C50 0 36 0 30 -2C24 -18 18 -30 10 -40Z" fill="#0E0C10" />
        {KASANE.map((c, k) => <path key={c} d={KNEEL} fill={c} transform={`translate(${num(-1.6 * (4 - k))} 0) scale(${num(1 + 0.02 * (4 - k))} 1)`} />)}
        <path d={KNEEL} fill="#4A2A5E" />
        <path d={KNEEL} fill="url(#soma-robe-form)" />
        <path d="M-30 -10Q-10 -18 20 -12M-24 -26Q-4 -32 18 -26" fill="none" stroke="#E8DCF0" strokeWidth={0.6} strokeDasharray="1 3" opacity={0.5} />
        <path d="M-22 -50C-26 -58 -20 -66 -12 -66C-4 -66 2 -60 0 -52Z" fill="#0E0C10" />
        <path d={KNEEL_SLEEVE} fill="#4A2A5E" stroke="#2A1838" strokeWidth={0.6} />
        {KASANE.slice(0, 2).map((c, k) => <path key={c} d="M-32 -48C-36 -42 -34 -32 -26 -28" fill="none" stroke={c} strokeWidth={1.4} transform={`translate(${-1.2 * (2 - k)} 0)`} />)}
        <g>
          <path d={DROPPED_SCROLL} fill="#E8DCC0" stroke="#7A6A48" strokeWidth={0.5} />
          <path d="M-52 -3V3M-12 -5V2" stroke="#5A3A20" strokeWidth={2.6} strokeLinecap="round" />
          <path className="soma-ember" d="M-50 -2L-40 -2.6L-38 1.4L-50 2Z" fill="#F07A2A" />
          <path className="soma-burn-smoke" d="M-44 -4q-4 -8 0 -16q4 -8 0 -16" fill="none" stroke="#B8B4C0" strokeWidth={1} opacity={0.5} />
        </g>
      </g>
    )
  }
  return (
    <g transform="translate(636 312)">
      <ellipse cx={-46} cy={-82} rx={26} ry={18} fill="url(#soma-spell)" className="soma-spell" style={{ opacity: glow }} />
      <path d={TRAIN} fill="#3A2048" />
      <path d={BACK_HAIR} fill="#0E0C10" />
      <path d="M8 -100C10 -74 12 -46 16 -22" fill="none" stroke="#3A3848" strokeWidth={0.8} opacity={0.6} />
      <rect x="2.6" y="-88" width="8" height="3" rx="1" fill="#E8E4DA" transform="rotate(4 6 -86)" />
      {KASANE.map((c, k) => <path key={c} d={ROBE} fill={c} transform={`translate(${num(-1.4 * (4 - k))} 0) scale(${num(1 + 0.018 * (4 - k))} 1)`} />)}
      <path d={HAKAMA} fill="#9A1E26" />
      <path d={ROBE} fill="#4A2A5E" />
      <path d={ROBE} fill="url(#soma-robe-form)" />
      <path d="M-18 -70Q0 -74 18 -66M-22 -44Q0 -48 22 -40M-24 -18Q0 -22 28 -14" fill="none" stroke="#E8DCF0" strokeWidth={0.6} strokeDasharray="1 3" opacity={0.5} />
      <path d="M-8 -94C-6 -84 -6 -74 -10 -64" fill="none" stroke="#2A1838" strokeWidth={0.8} />
      <path d={FACE} fill="#F2EEE8" />
      <path d="M-11.6 -103.4Q-9.6 -102.6 -8 -103.4" fill="none" stroke="#1A1418" strokeWidth={0.7} strokeLinecap="round" />
      <ellipse cx="-8.4" cy="-109.4" rx="1.6" ry="0.8" fill="#2A2228" opacity={0.6} />
      <path d="M-15.4 -96.6h1.6" stroke="#B0202E" strokeWidth={1} strokeLinecap="round" />
      <path d={CROWN_HAIR} fill="#0E0C10" />
      <path d={SIDE_LOCK} fill="#0E0C10" />
      <path d="M-2 -116C4 -116 8 -112 8 -106" fill="none" stroke="#4A4858" strokeWidth={0.7} opacity={0.6} />
      <path d={FAR_SLEEVE} fill="#3A2048" stroke="#2A1838" strokeWidth={0.6} />
      <path d="M-52 -86C-57 -84 -58 -78 -54 -75" fill="none" stroke={KASANE[0]} strokeWidth={1.6} />
      <g className="soma-read">
        <path d={SCROLL} fill="#ECE2C8" stroke="#8A7A58" strokeWidth={0.5} />
        <path d={SCROLL_TEXT} stroke="#2A1E18" strokeWidth={0.7} opacity={0.8} />
        <path d="M-60 -92V-76M-32 -86V-70" stroke="#5A3A20" strokeWidth={2.8} strokeLinecap="round" />
        <circle cx="-60" cy="-93" r="1.4" fill="#C8A050" />
        <circle cx="-32" cy="-87" r="1.4" fill="#C8A050" />
        <ellipse cx="-32" cy="-78" rx="2.4" ry="3" fill="#F2EEE8" />
        <ellipse cx="-58" cy="-82" rx="2.4" ry="3" fill="#F2EEE8" />
      </g>
      {KASANE.map((c, k) => <path key={c} d={SLEEVE} fill={c} transform={`translate(${num(-1.2 * (4 - k))} ${num(0.6 * (4 - k))})`} />)}
      <path d={SLEEVE} fill="#4A2A5E" stroke="#2A1838" strokeWidth={0.6} />
      <path d={SLEEVE} fill="url(#soma-robe-form)" />
      {[0, 1, 2].map((i) => (
        <circle key={i} className="soma-spark" cx={-46 + i * 7} cy={-92} r={1.2} fill="#D8B8FF" style={{ '--i': i, opacity: glow } as CSSProperties} />
      ))}
    </g>
  )
}

function Toad({ croak }: { croak: boolean }) {
  return (
    <g transform="translate(578 268) scale(.8)">
      <ellipse cx="0" cy="0" rx="24" ry="3" fill="#000" opacity={0.35} />
      <path d={TOAD} fill="#5A4A30" stroke="#2A2014" strokeWidth={0.8} />
      <path d={TOAD} fill="url(#soma-toad-form)" />
      <path d={TOAD_LEGS} fill="#4A3C26" stroke="#2A2014" strokeWidth={0.6} />
      {WARTS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1 + noise(k + 4700) * 0.8} fill="#7A6440" stroke="#3A2E1C" strokeWidth={0.3} />)}
      <path d="M-14 -22C-12 -27 -6 -27 -4 -22Z" fill="#4A3C26" />
      <circle cx="-9" cy="-23" r="2.4" fill="#D8A830" />
      <path d="M-9 -25v4" stroke="#140E08" strokeWidth={1.2} />
      <path d="M-24 -8Q-18 -6 -12 -9" fill="none" stroke="#2A2014" strokeWidth={0.7} />
      <ellipse className={croak ? 'soma-croak' : undefined} cx="-18" cy="-5" rx="5" ry="3.4" fill="#C8B48A" opacity={croak ? 0.9 : 0} />
    </g>
  )
}

export function SomaPalace({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const fall = lure ? 0 : s
  const attack = event?.kind === 'attack'
  return (
    <g className={`soma s${fall}`}>
      <defs>
        <linearGradient id="soma-sky" x1="0" y1="0" x2="0" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#080B12" />
          <stop offset=".45" stopColor="#151C26" />
          <stop offset=".7" stopColor="#26302E" />
          <stop offset="1" stopColor="#323A34" />
        </linearGradient>
        <linearGradient id="soma-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A4A6A" stopOpacity={0} />
          <stop offset=".5" stopColor="#B87A6A" stopOpacity={0.35} />
          <stop offset=".72" stopColor="#E8A870" stopOpacity={0.55} />
          <stop offset="1" stopColor="#E8A870" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id="soma-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E241C" />
          <stop offset=".35" stopColor="#2E3426" />
          <stop offset="1" stopColor="#1A1E16" />
        </linearGradient>
        <linearGradient id="soma-roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A3028" />
          <stop offset="1" stopColor="#1E1814" />
        </linearGradient>
        <linearGradient id="soma-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5A4A3A" />
          <stop offset=".35" stopColor="#7A6650" />
          <stop offset="1" stopColor="#2E241C" />
        </linearGradient>
        <radialGradient id="soma-moon-halo">
          <stop offset=".2" stopColor="#D8E0D0" stopOpacity={0.45} />
          <stop offset="1" stopColor="#D8E0D0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="soma-moon" cx=".4" cy=".38">
          <stop offset="0" stopColor="#F4F2E2" />
          <stop offset=".75" stopColor="#D8D8C2" />
          <stop offset="1" stopColor="#AEB09C" />
        </radialGradient>
        <radialGradient id="soma-cloud" cx=".5" cy=".4">
          <stop offset="0" stopColor="#3A4248" />
          <stop offset=".7" stopColor="#20262C" stopOpacity={0.9} />
          <stop offset="1" stopColor="#20262C" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="soma-spell">
          <stop offset="0" stopColor="#E8D0FF" stopOpacity={0.7} />
          <stop offset=".5" stopColor="#9A6AD8" stopOpacity={0.3} />
          <stop offset="1" stopColor="#9A6AD8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="soma-robe-form" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.4} />
        </linearGradient>
        <radialGradient id="soma-toad-form" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.18} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.4} />
        </radialGradient>
        <clipPath id="soma-frame"><rect width={W} height={330} rx={14} /></clipPath>
        <clipPath id="soma-roof-clip"><path d={ROOF} /></clipPath>
        <clipPath id="soma-hole-a"><path d={HOLE_A} /></clipPath>
        <clipPath id="soma-hole-b"><path d={HOLE_B} /></clipPath>
      </defs>
      <g clipPath="url(#soma-frame)">
        <rect width={W} height={330} fill="url(#soma-sky)" />
        {samples(30).map((u, k) => (
          <circle key={k} className={k % 4 === 0 ? 'soma-star' : undefined} cx={num(6 + u * 668)} cy={num(4 + noise(k + 4800) * 110)} r={num(0.4 + noise(k + 4810) * 0.6)}
            fill="#DCE4E8" opacity={num(0.15 + noise(k + 4820) * 0.4)} style={{ '--i': k } as CSSProperties} />
        ))}

        {/* Lua velada pela névoa; as nuvens a cobrem mais a cada faixa. */}
        <circle cx={MOON[0]} cy={MOON[1]} r="84" fill="url(#soma-moon-halo)" />
        <circle cx={MOON[0]} cy={MOON[1]} r="21" fill="url(#soma-moon)" />
        <path d="M138 44c5 -4 12 -2 12 3c1 5 -5 7 -10 5c-3 -2 -4 -5 -2 -8Z M152 58c3 -1 7 1 6 4c-1 2 -5 3 -7 1Z" fill="#A8AA94" opacity={0.5} />
        <ellipse cx={MOON[0]} cy={MOON[1] + 4} rx="60" ry="7" fill="#3A4248" opacity={0.45} />
        {CLOUDS.slice(0, fall).map(([x, y, r], k) => (
          <ellipse key={k} className="soma-cloud" cx={x} cy={y} rx={r} ry={num(r * 0.3)} fill="url(#soma-cloud)" style={{ '--i': k } as CSSProperties} />
        ))}

        {/* Tsukuba e a planície de Shimōsa, com os brejos. */}
        <path d={TSUKUBA} fill="#1E262E" />
        <path d="M106 148C112 152 118 156 128 156M156 137C150 146 146 152 140 152" fill="none" stroke="#2E3640" strokeWidth={1} opacity={0.7} />
        <path d={PLAIN} fill="#20282A" />
        <path d={MARSH} stroke="#4A5A5A" strokeWidth={0.8} opacity={0.5} />

        {/* Ala desabada: árvore morta com os corvos, telhado caído, tocos de pilar e pedras de fundação. */}
        <path d={TREE} fill="none" stroke="#141614" strokeWidth={4} strokeLinecap="round" />
        <path d={TREE} fill="none" stroke="#2A2C26" strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
        {CROWS.map(([[x, y], dir], k) => (
          <g key={k} className={s === 4 ? 'soma-crow-away' : 'soma-crow'} style={{ '--i': k } as CSSProperties}>
            <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
              <path d="M-6 0C-6 -4 -2 -7 2 -7C5 -7 6 -5 8 -5L5 -3C5 0 2 2 -2 2L-8 4Z" fill="#0A0A0C" />
              <path d="M-1 2v3M2 1v4" stroke="#0A0A0C" strokeWidth={0.6} />
              <circle cx="4" cy="-5" r="0.5" fill="#8A8A70" />
            </g>
          </g>
        ))}
        <path d={FALLEN_ROOF} fill="url(#soma-roof)" stroke="#120E0C" strokeWidth={0.8} />
        <path d={FALLEN_BARK} stroke="#120E0C" strokeWidth={0.6} opacity={0.6} />
        <path d="M118 202L130 210L124 222L136 232" fill="none" stroke="#0A0808" strokeWidth={1.2} />
        {STUMPS.map(([x, top, base, r], k) => (
          <g key={k}>
            <path d={`M${x - r} ${base}V${top + 4}L${x - r / 2} ${top}L${x} ${top + 5}L${x + r / 2} ${top - 2}L${x + r} ${top + 3}V${base}Z`} fill="url(#soma-wood)" stroke="#1A1410" strokeWidth={0.6} />
            <ellipse cx={x} cy={base} rx={r + 5} ry="3" fill="#5A5850" />
          </g>
        ))}

        {/* Salão: telhado de hiwadabuki furado, vigas, pilares, sudare, varanda e escada. */}
        <rect x="236" y="134" width="460" height="102" fill="#0B0A10" />
        <Sudares fall={fall} />
        {PILLARS.map((x, k) => (
          <g key={x} transform={k === 1 ? `rotate(3 ${x} 244)` : undefined}>
            <rect x={x - 4.5} y="128" width="9" height="116" fill="url(#soma-wood)" />
            <path d={`M${x - 1.5} 132V240`} stroke="#9A8A70" strokeWidth={0.6} opacity={0.4} />
            <path d={`M${x - 4.5} 160h9M${x - 4.5} 196h9`} stroke="#2A2018" strokeWidth={0.4} opacity={0.6} />
          </g>
        ))}
        <path d="M232 134H692V141H232Z" fill="url(#soma-wood)" />
        <path d="M232 226H692V231H232Z" fill="#3A2E24" />
        <path d={ROOF} fill="url(#soma-roof)" />
        <path d={BARK} fill="none" stroke="#120E0C" strokeWidth={0.6} opacity={0.7} clipPath="url(#soma-roof-clip)" />
        <path d={HOLE_A} fill="url(#soma-sky)" />
        <path d={HOLE_RAFTERS(430, 470, 70, 102)} stroke="#2A2018" strokeWidth={2} clipPath="url(#soma-hole-a)" />
        <path d={HOLE_A} fill="none" stroke="#5A4A3A" strokeWidth={1.4} strokeDasharray="3 2" />
        {fall >= 2 && (
          <g>
            <path d={HOLE_B} fill="url(#soma-sky)" />
            <path d={HOLE_RAFTERS(560, 626, 58, 110)} stroke="#2A2018" strokeWidth={2.2} clipPath="url(#soma-hole-b)" />
            <path d={HOLE_B} fill="none" stroke="#5A4A3A" strokeWidth={1.4} strokeDasharray="3 2" />
            <path d="M574 236L600 200L606 204L582 238Z" fill="url(#soma-wood)" stroke="#1A1410" strokeWidth={0.5} />
          </g>
        )}
        <path d={RIDGE} fill="#14100E" />
        <path d="M330 44H690" stroke="#6A5A4A" strokeWidth={0.7} opacity={0.5} />
        <path d={EAVE} fill="#14100E" />
        <path d={RAFTERS} stroke="#3A2E24" strokeWidth={2.6} />
        <path d="M214 130C240 126 266 116 286 100" fill="none" stroke="#6A5A4A" strokeWidth={0.7} opacity={0.5} />

        {/* Varanda (sunoko) com o parapeito quebrado, o vão de baixo e a escada. */}
        <path d="M226 236H692V242H226Z" fill="#4A3C2E" />
        <path d={Array.from({ length: 58 }, (_, k) => `M${228 + k * 8} 236v6`).join('')} stroke="#2A2018" strokeWidth={0.4} />
        <rect x="226" y="242" width="466" height="16" fill="#0E0C0A" />
        {POSTS.map((x) => <rect key={x} x={x - 2} y="242" width="4" height="16" fill="#3A2E24" />)}
        {POSTS.filter((x) => !KORAN_GAPS.some(([a, b]) => x > a && x < b)).map((x) => <rect key={x} x={x - 1.6} y="212" width="3.2" height="24" fill="url(#soma-wood)" />)}
        {[[226, 330], [378, 520], [548, 692]].map(([a, b]) => (
          <g key={a}>
            <path d={`M${a} 213H${b}`} stroke="#5A4A3A" strokeWidth={3} />
            <path d={`M${a} 226H${b}`} stroke="#4A3C2E" strokeWidth={2} />
          </g>
        ))}
        <path d="M330 213L342 220M378 213L368 222" stroke="#5A4A3A" strokeWidth={3} strokeLinecap="round" />
        <path d="M418 242H474L482 262H410Z" fill="#2E241C" />
        <path d="M416 248H476M414 254H478M412 260H480" stroke="#6A5A44" strokeWidth={1} />
        <path d="M440 254L452 254L448 260" stroke="#0E0C0A" strokeWidth={1.4} />

        {/* Kudzu subindo o último pilar e pendendo do beiral; teia entre pilar e viga. */}
        <path d="M652 258C646 236 654 212 646 188C640 168 650 146 644 128C660 124 676 132 690 128" fill="none" stroke="#2E3A22" strokeWidth={1.2} />
        {samples(9).map((t, k) => {
          const [x, y] = [646 + noise(k + 4900) * 10 - 2, 250 - t * 122]
          return <path key={k} d={`M${num(x)} ${num(y)}c-5 -2 -6 -7 -2 -8c1 -4 6 -3 6 1c4 -1 6 4 2 6Z`} fill="#3A4A2A" opacity={0.85} />
        })}
        <path d="M590 141L622 141M590 141L612 168M590 141L596 176M590 141L620 156" stroke="#B8C0C4" strokeWidth={0.3} opacity={0.4} />
        <path d="M598 141Q600 146 594 150M606 141Q609 150 600 157M614 141Q617 154 604 166" fill="none" stroke="#B8C0C4" strokeWidth={0.3} opacity={0.4} />

        {/* Pátio tomado pelo mato. */}
        <path d="M0 252H680V330H0Z" fill="url(#soma-ground)" />
        <path d="M0 256C120 252 240 258 360 256C480 254 580 260 680 256" fill="none" stroke="#3A4232" strokeWidth={0.8} opacity={0.5} />
        {SOSEKI.map(([x, y], k) => (
          <g key={k}>
            <ellipse cx={x} cy={y} rx="13" ry="4.4" fill="#4A4A44" />
            <ellipse cx={x - 1.6} cy={y - 1.2} rx="9" ry="2.4" fill="#6E6E64" opacity={0.6} />
            <path d={`M${x - 8} ${y - 1}q3 -3 7 -1`} fill="none" stroke="#3A4A2A" strokeWidth={1.2} opacity={0.7} />
          </g>
        ))}
        {GRASS.map(([x, y, h], k) => <path key={k} d={`M${x} ${y}l-1.2 -${h}M${x} ${y}l1.6 -${h}M${x} ${y}l0.2 -${num(Number(h) * 1.3)}`} stroke="#3A4630" strokeWidth={0.7} />)}
        {SHINGLES.map(([x, y, r], k) => <rect key={k} x={x} y={y} width="9" height="3" fill="#2A201A" transform={`rotate(${r} ${x} ${y})`} opacity={0.8} />)}
        {OMINAESHI.map(([x, y], k) => (
          <g key={k}>
            <path d={`M${x} ${y}V${y - 26}M${x} ${y - 14}l6 -8M${x} ${y - 18}l-5 -6`} stroke="#4A5A30" strokeWidth={0.8} />
            {[[0, -28], [6, -23], [-5, -25], [3, -30], [-2, -31]].map(([dx, dy], j) => <circle key={j} cx={x + dx} cy={y + dy} r="1.6" fill="#D8B83A" opacity={0.85} />)}
          </g>
        ))}
        {KIKYO.map(([x, y], k) => (
          <g key={k}>
            <path d={`M${x} ${y}Q${x + 2} ${y - 10} ${x + 1} ${y - 20}`} fill="none" stroke="#3A4A2A" strokeWidth={0.8} />
            <path d={`M${x + 1} ${y - 20}l-3 -4l3 1l2 -4l1 4l3 -1Z`} fill="#6A58B0" />
            <circle cx={x + 1.6} cy={y - 21.6} r="0.8" fill="#E8E4F0" />
          </g>
        ))}
        {SUSUKI.map(([x, y, seed]) => <Susuki key={seed} x={x} y={y} seed={seed} />)}

        <Toad croak={attack && fall < 4} />
        <g key={event?.id} className={event ? `soma-${event.kind}` : undefined}>
          <Takiyasha s={fall} glow={[1, 0.8, 0.6, 0.4, 0][fall]} />
        </g>

        {/* Amanhecer: derrotado o esqueleto, o encanto acaba com a luz. */}
        <rect className={`soma-dawn ${fall === 4 ? 'on' : ''}`} width={W} height={330} fill="url(#soma-dawn)" />
      </g>
    </g>
  )
}

function Sudares({ fall }: { fall: number }) {
  return (
    <g>
      {SUDARE_BAYS.map(([a, b, foot], k) => (SUDARE_FALL[fall].includes(k)
        ? <FallenSudare key={k} a={a} b={b} />
        : <Sudare key={k} a={a} b={b} foot={foot} rolled={k === ROLLED} />))}
    </g>
  )
}
