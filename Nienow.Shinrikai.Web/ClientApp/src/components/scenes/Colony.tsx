import { noise, num, type Pt } from '../battle/art'
import { delay, KOMAI, sceneOf, V } from './colony/layout'
import { Drone, FireEngine, KeiTruck, Neighbours, Officer, Shiba, Sparrow, Takidashi } from './colony/People'
import { Shop } from './colony/Shop'
import { Sky } from './colony/Sky'
import { Skyline } from './colony/Skyline'
import { Road, Sidewalk } from './colony/Street'
import { Wreck } from './colony/Wreck'

export { Passersby } from './colony/People'

/*
 * Cenário do Hitotsume (lenda em lore.ts): o interior de uma colônia cilíndrica, visto ao longo do eixo. O cilindro tem
 * seis faixas: três de terra e três de janela, alternadas; por isso, a partir do ponto de fuga (a tampa do fundo), o
 * céu se reparte em cunhas: a nossa terra embaixo, janelas de estrelas dos dois lados, as outras duas terras subindo
 * pelos cantos de cima, de cabeça para baixo, e a janela bem no alto. As ruas transversais viram anéis em volta do
 * ponto de fuga. Embaixo, a rua de machiya na noite do Kotoyōka, com o mekago na ponta da vara; atrás, o casario, o
 * monotrilho e a torre de vigia de incêndio (hinomi yagura). A cada estrago pegam fogo mais casas, os holofotes varrem o
 * céu e a sirene gira; a fumaça sobe torta, desviada pela rotação. Derrotado o mecha, os espelhos abrem e amanhece.
 * As partes ficam em colony/, na ordem de pintura: o céu, o fundo da rua, a calçada, a loja da frente e a rua molhada.
 */

// Fagulhas que sobem do casario em chamas e se perdem no céu.
const EMBERS = Array.from({ length: 18 }, (_, i) => ({ x: 150 + noise(i + 70) * 330, y: 146 + noise(i + 90) * 30, r: 0.5 + noise(i + 30) * 0.5, i }))
// Com o dia de volta, um bando cruza o céu: aves de dentro, criadas ali.
const BIRDS: Pt[] = [[0, 0], [-6, -3], [-11, 1], [-5, 4], [-15, -4], [-17, 4], [-22, 0]]

/*
 * Raios da manhã: com os espelhos abertos, o sol desce ao longo do eixo e atravessa a fumaça que ainda paira sobre a
 * rua em fachos largos, abrindo em leque a partir da tampa do fundo.
 */
const RAYS = [[-40, -6], [10, 20], [60, 34], [130, 44], [210, 60]]

export function Colony({ s, lure, sealed, w }: { s: number; lure: boolean; sealed: boolean; w: number }) {
  const c = sceneOf(s, lure, sealed, w)
  const { alarm, burning } = c
  return (
    <g className={`colony s${s} ${lure ? 'lure' : ''} ${sealed ? 'sealed' : ''} ${alarm ? 'alarm' : ''}`}>
      <defs>
        <radialGradient id="colony-land" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={320}>
          <stop offset="0" stopColor="#3A4660" />
          <stop offset=".25" stopColor="#1E2A30" />
          <stop offset="1" stopColor="#0C1612" />
        </radialGradient>
        <radialGradient id="colony-space" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={320}>
          <stop offset="0" stopColor="#1A2034" />
          <stop offset=".4" stopColor="#070A16" />
          <stop offset="1" stopColor="#020308" />
        </radialGradient>
        <radialGradient id="colony-sun" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={320}>
          <stop offset="0" stopColor="#FFF6E0" />
          <stop offset=".3" stopColor="#CFE4F6" />
          <stop offset="1" stopColor="#7AA8D8" />
        </radialGradient>
        <radialGradient id="colony-meadow" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={320}>
          <stop offset="0" stopColor="#C8D8E0" />
          <stop offset=".3" stopColor="#7EA070" />
          <stop offset="1" stopColor="#4A6A40" />
        </radialGradient>
        <radialGradient id="colony-haze" gradientUnits="userSpaceOnUse" cx={V[0]} cy={V[1]} r={150}>
          <stop offset="0" stopColor="#B8C8E8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#B8C8E8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="colony-street" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A2C30" />
          <stop offset="1" stopColor="#141518" />
        </linearGradient>
        <linearGradient id="colony-plaster" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3C3E44" />
          <stop offset="1" stopColor="#2A2B30" />
        </linearGradient>
        <radialGradient id="colony-warm">
          <stop offset="0" stopColor="#FFC870" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FF8A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-glare">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.7} />
          <stop offset=".3" stopColor="#FFF8E0" stopOpacity={0.3} />
          <stop offset="1" stopColor="#FFF8E0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-contact">
          <stop offset="0" stopColor="#000000" stopOpacity={0.55} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-smoke">
          <stop offset="0" stopColor="#2E2C2C" stopOpacity={0.8} />
          <stop offset="1" stopColor="#2E2C2C" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="colony-fire" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFF0A0" />
          <stop offset=".45" stopColor="#FF8A1E" />
          <stop offset="1" stopColor="#B8280A" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id="colony-core" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFFDE8" stopOpacity={0.95} />
          <stop offset=".5" stopColor="#FFE070" stopOpacity={0.8} />
          <stop offset="1" stopColor="#FFB040" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#E8F0FF" stopOpacity={0.4} />
          <stop offset="1" stopColor="#E8F0FF" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0F6FF" stopOpacity={0.3} />
          <stop offset="1" stopColor="#F0F6FF" stopOpacity={0.04} />
        </linearGradient>
        <linearGradient id="colony-paving" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24262A" />
          <stop offset="1" stopColor="#2E3034" />
        </linearGradient>
        <radialGradient id="colony-air">
          <stop offset=".6" stopColor="#8AC8FF" stopOpacity={0.3} />
          <stop offset="1" stopColor="#8AC8FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-vend">
          <stop offset="0" stopColor="#E8F4FF" stopOpacity={0.55} />
          <stop offset="1" stopColor="#E8F4FF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-steam">
          <stop offset="0" stopColor="#E8ECF0" stopOpacity={0.7} />
          <stop offset="1" stopColor="#E8ECF0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-red">
          <stop offset="0" stopColor="#FF3A2A" stopOpacity={0.7} />
          <stop offset="1" stopColor="#FF3A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-inside" cx=".5" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFD890" />
          <stop offset="1" stopColor="#6A3A16" />
        </radialGradient>
        <radialGradient id="colony-cloud">
          <stop offset="0" stopColor="#4A5470" stopOpacity={0.6} />
          <stop offset="1" stopColor="#4A5470" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-cloud-day">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <clipPath id="colony-crescent"><path d="M0 -5A5 5 0 0 1 0 5A2.2 5 0 0 0 0 -5Z" /></clipPath>
        <clipPath id="colony-komai"><path d={KOMAI} /></clipPath>
        <clipPath id="colony-puddle"><ellipse cx={120} cy={226} rx={34} ry={3} /></clipPath>
        <radialGradient id="colony-galaxy">
          <stop offset="0" stopColor="#D8D8F0" stopOpacity={0.5} />
          <stop offset="1" stopColor="#D8D8F0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="colony-cold">
          <stop offset="0" stopColor="#DCEBFF" stopOpacity={0.8} />
          <stop offset="1" stopColor="#DCEBFF" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="colony-far-beam">
          <stop offset="0" stopColor="#F4F8FF" stopOpacity={0.35} />
          <stop offset="1" stopColor="#F4F8FF" stopOpacity={0} />
        </linearGradient>
        {/* Névoa: transparente em cima e embaixo, mais densa no terço de baixo, onde o ar frio junta. */}
        <linearGradient id="colony-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A6A8A" stopOpacity={0} />
          <stop offset=".6" stopColor="#5A6A8A" stopOpacity={0.32} />
          <stop offset="1" stopColor="#5A6A8A" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-mist-fire" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF7A2A" stopOpacity={0} />
          <stop offset=".7" stopColor="#FF7A2A" stopOpacity={0.3} />
          <stop offset="1" stopColor="#FF7A2A" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-mist-day" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0F4F8" stopOpacity={0} />
          <stop offset=".6" stopColor="#F0F4F8" stopOpacity={0.45} />
          <stop offset="1" stopColor="#F0F4F8" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-sodium" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFB04A" stopOpacity={0.35} />
          <stop offset="1" stopColor="#FFB04A" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-eave" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#050608" stopOpacity={0.7} />
          <stop offset="1" stopColor="#050608" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-grime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14100C" stopOpacity={0} />
          <stop offset="1" stopColor="#14100C" stopOpacity={0.5} />
        </linearGradient>
        <radialGradient id="colony-scorch">
          <stop offset="0" stopColor="#0A0808" stopOpacity={0.8} />
          <stop offset="1" stopColor="#1A100A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="colony-fold">
          <stop offset="0" stopColor="#0A1228" stopOpacity={0} />
          <stop offset=".5" stopColor="#0A1228" stopOpacity={0.55} />
          <stop offset="1" stopColor="#0A1228" stopOpacity={0} />
        </linearGradient>
        {/* Chão molhado: o brilho do céu é mais forte no fundo da rua, onde o olhar pega o asfalto rasante. */}
        <linearGradient id="colony-wet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A6680" stopOpacity={0.22} />
          <stop offset="1" stopColor="#5A6680" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-wet-day" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#DCE8F4" stopOpacity={0.35} />
          <stop offset="1" stopColor="#DCE8F4" stopOpacity={0.05} />
        </linearGradient>
        {[['warm', '#FFC870'], ['cold', '#DCEEFF'], ['red', '#FF4A2A'], ['fire', '#FF8A2A']].map(([tone, color]) => (
          <linearGradient key={tone} id={`colony-streak-${tone}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity={0.55} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>
        ))}
        <linearGradient id="colony-spill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFC870" stopOpacity={0.4} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="colony-firewash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF8A3A" stopOpacity={0} />
          <stop offset=".45" stopColor="#FF8A3A" stopOpacity={0.22} />
          <stop offset="1" stopColor="#FF6A1A" stopOpacity={0.06} />
        </linearGradient>
        <radialGradient id="colony-vignette" cx=".5" cy=".42" r=".72">
          <stop offset=".55" stopColor="#020308" stopOpacity={0} />
          <stop offset="1" stopColor="#020308" stopOpacity={0.55} />
        </radialGradient>
        <linearGradient id="colony-ray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4D8" stopOpacity={0} />
          <stop offset=".4" stopColor="#FFF4D8" stopOpacity={0.12} />
          <stop offset="1" stopColor="#FFF4D8" stopOpacity={0.02} />
        </linearGradient>
      </defs>

      <Sky c={c} />
      <Skyline c={c} />
      <Sidewalk c={c} />
      <Shop c={c} />
      <Road c={c} />
      <Wreck c={c} />

      {!lure && s >= 2 && <FireEngine spray={burning(0.45)} ladder={s === 3} rest={s === 4} />}
      {/* O giroflex do caminhão pisca vermelho no asfalto molhado embaixo da cabine. */}
      {!lure && s >= 2 && s < 4 && (
        <g className="colony-blink" style={delay(0.3)}>
          <path d="M410 234h12v1.2h-12ZM411 236.4h10v1h-10ZM412.4 238.6h7.2v0.9h-7.2ZM413.4 240.6h5.2v0.8h-5.2Z" fill="#FF3A2A" fillOpacity={0.4} />
          <ellipse cx={418} cy={236} rx={20} ry={3} fill="#FF3A2A" fillOpacity={0.12} />
        </g>
      )}
      {alarm && s >= 1 && <Drone hit={s >= 3} />}
      {/* Fagulhas do casario em chamas e o manto de fumaça baixa que se arrasta sobre os telhados. */}
      {burning(0.6) && (
        <g>
          <path className="colony-pall" d="M140 152Q220 120 300 138Q380 114 500 132V170Q380 152 300 168Q220 152 140 174Z" fill="#1A1414" fillOpacity={0.32} />
          {/* O fogo de baixo tinge de laranja a barriga do manto. */}
          <path className="colony-pall" d="M140 168Q220 150 300 160Q380 144 500 158V170Q380 152 300 168Q220 152 140 174Z" fill="#FF7A2A" fillOpacity={0.16} />
          {EMBERS.map(({ x, y, r, i }) => <circle key={i} className="colony-ember" cx={num(x)} cy={num(y)} r={num(r)} fill="#FFB050" style={delay(i % 6)} />)}
        </g>
      )}
      {alarm && s >= 1 && <Officer />}
      {alarm && <Shiba alarm />}
      {alarm && s >= 1 && <KeiTruck />}
      {/* O farol do kei corta o asfalto molhado à frente, e o bastão vermelho do guarda pinta um risco na poça. */}
      {alarm && s >= 1 && (
        <g>
          <path d="M200.4 228.6L244 224L250 236L200.4 231.4Z" fill="#FFF4D0" fillOpacity={0.12} />
          <ellipse cx={232} cy={231} rx={16} ry={2.4} fill="#FFF4D0" fillOpacity={0.08} />
          <circle cx={200.4} cy={229.6} r={1.2} fill="#FFFBE8" />
          <path d="M118 236h1.4v3h-1.4ZM118.2 240.4h1v2h-1Z" fill="#FF3A2A" fillOpacity={0.35} className="colony-blink" style={delay(0.1)} />
        </g>
      )}
      {/* De dia, o sol atravessa a névoa da mangueira e faz um arco-íris pequeno. */}
      {s === 4 && burning(0.45) && (
        <g className="colony-rainbow" fill="none" strokeWidth={0.9}>
          <path d="M368 194A16 16 0 0 1 398 188" stroke="#FF5A4A" strokeOpacity={0.35} />
          <path d="M369.6 194.4A14.6 14.6 0 0 1 397 189" stroke="#E8E05A" strokeOpacity={0.3} />
          <path d="M371.2 194.8A13.2 13.2 0 0 1 396 190" stroke="#5AC86A" strokeOpacity={0.3} />
          <path d="M372.8 195.2A11.8 11.8 0 0 1 395 191" stroke="#5A8AE8" strokeOpacity={0.3} />
        </g>
      )}
      {s === 4 && (
        <g>
          <g className="colony-birds">
            {BIRDS.map(([x, y], i) => (
              <path key={i} className="colony-wing" d={`M${x - 2} ${y + 40}Q${x - 1} ${y + 38.6} ${x} ${y + 40}Q${x + 1} ${y + 38.6} ${x + 2} ${y + 40}`} fill="none" stroke="#2A2C30" strokeWidth={0.6} style={delay(i)} />
            ))}
          </g>
          <Neighbours />
          <Takidashi />
          {/* O drone que levou o estilhaço caiu na rua: um braço torto, a hélice partida e a luz apagada. */}
          <g transform="translate(232 238) rotate(-12)">
            <path d="M-6 0H6L5 -1.6H-5Z" fill="#2A2C30" />
            <path d="M-5 -1L-8 -3.6M5 -1L9 0.4" stroke="#2A2C30" strokeWidth={0.6} />
            <path d="M-10.6 -3.8H-5.6M8 0.6L10.6 -0.6" stroke="#8A9098" strokeWidth={0.5} />
            <circle cx={0} cy={0.6} r={1} fill="#4A4E56" />
            <path d="M-1.8 -0.6L-0.4 -2.4M1.2 -0.4L2.6 -2" stroke="#1A1C20" strokeWidth={0.3} />
          </g>
          {/* Papel colado na porta da loja: 本日休業, fechado hoje. */}
          <path d="M76 160H82.4V171H76Z" fill="#F4F0E8" stroke="#A8A498" strokeWidth={0.2} transform="rotate(3 79 165)" />
          <text x={79.2} y={163.6} fontSize={2} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Serif JP', serif" transform="rotate(3 79 165)">本日</text>
          <text x={79.2} y={166.4} fontSize={2} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Serif JP', serif" transform="rotate(3 79 165)">休業</text>
          {[[150, 234], [156, 236.4], [163, 233.6]].map(([x, y], i) => <Sparrow key={x} x={x} y={y} i={i} />)}
          {/* De manhã, alguém já pendurou o futon e a roupa no varal do telhado (monohoshi-dai) de uma casa que sobrou. */}
          <g>
            <path d="M198 156V146M230 156V146M197 146.6H231" stroke="#5A5E66" strokeWidth={0.5} />
            <path d="M200 146.6H212V154Q206 155 200 154Z" fill="#E8D8C0" stroke="#6A5A48" strokeWidth={0.3} />
            <path d="M202 148.6H210M202 150.6H210M202 152.6H210" stroke="#C8A86A" strokeWidth={0.3} />
            <path d="M215 146.6L214 152H218L217 146.6ZM220 146.6L219.4 151.4L221.4 152L222.4 146.6Z" fill="#8AB8D8" />
            <path d="M225 146.6V150.6H230V146.6" fill="#F4F0E8" />
          </g>
        </g>
      )}
      {/* A noite escurece as bordas do quadro e deixa o olho na rua acesa; de manhã a vinheta some com o resto da noite. */}
      <rect className="colony-night" x={-10} y={-10} width={500} height={260} fill="url(#colony-vignette)" />
      <g className="colony-day">
        {RAYS.map(([x0, x1], i) => (
          <path key={i} className="colony-ray" d={`M${V[0] - 2} ${V[1] + 10}H${V[0] + 2}L${V[0] + x1 * 2.4} 244H${V[0] + x0 * 2.4}Z`} fill="url(#colony-ray)" style={delay(i)} />
        ))}
      </g>
      {/* Luz do dia sobre a rua: ao abrir dos espelhos, tudo clareia devagar. */}
      <rect className="colony-dawn" x={-10} y={-10} width={500} height={260} fill="#FFF0D0" fillOpacity={0.16} />
    </g>
  )
}
