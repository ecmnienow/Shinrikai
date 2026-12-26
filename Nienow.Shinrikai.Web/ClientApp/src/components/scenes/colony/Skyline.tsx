import { blob, noise, num, pt, type Pt } from '../../battle/art'
import { DANGLE, delay, FLAMES, HOUSES, LANTERNS, PILLARS, quad, RAIL_Y, ROW, SPANS, TOWER, type Scene } from './layout'

// Coluna de fumaça: baforadas que sobem e desviam para o lado contrário ao giro da colônia.
export const Column = ({ x, y, n = 5, k = 1 }: { x: number; y: number; n?: number; k?: number }) => (
  <g className="colony-column">
    {Array.from({ length: n }, (_, i) => <circle key={i} cx={x} cy={y} r={5 * k} fill="url(#colony-smoke)" style={delay(i / n)} />)}
  </g>
)

// Chama com o miolo quase branco: o fogo é mais quente e mais claro na base e no centro, e só a franja avermelha.
export const Flame = ({ x, y, k, i }: { x: number; y: number; k: number; i: number }) => (
  <g className="colony-flame" style={delay(i)}>
    <path d={FLAMES(x, y, k)} fill="url(#colony-fire)" />
    <path d={FLAMES(x + k, y, k * 0.55)} fill="url(#colony-core)" />
  </g>
)

/*
 * Sentō, o banho público do bairro: a chaminé de tijolo com o nome 八日湯 (Yōka-yu, "banho do dia oito") soltando vapor,
 * e o telhado de karahafu (a empena curva dos banhos e templos) aparecendo por trás das casas.
 */
const SENTO = 394
function Sento() {
  const half = (y: number) => 4 - ((192 - y) / 114) * 1.6
  return (
    <g>
      <path d={`M${SENTO - 22} 170Q${SENTO - 12} 150 ${SENTO} 147Q${SENTO + 12} 150 ${SENTO + 22} 170Z`} fill="#16181E" stroke="#0A0B0E" strokeWidth={0.6} />
      <path d={`M${SENTO - 24} 171Q${SENTO - 12} 149 ${SENTO} 145.4Q${SENTO + 12} 149 ${SENTO + 24} 171`} fill="none" stroke="#2C2F36" strokeWidth={1.6} />
      <path d={`M${SENTO - 3} 150Q${SENTO} 146.6 ${SENTO + 3} 150Q${SENTO} 152 ${SENTO - 3} 150Z`} fill="#8A7A4A" />
      <path d={`M${SENTO - 4} 192L${SENTO - 2.4} 78H${SENTO + 2.4}L${SENTO + 4} 192Z`} fill="#4A2E26" stroke="#1A100C" strokeWidth={0.6} />
      <path d={Array.from({ length: 28 }, (_, k) => 80 + k * 4).map((y) => `M${num(SENTO - half(y))} ${y}H${num(SENTO + half(y))}`).join('')} stroke="#2A1A14" strokeWidth={0.4} />
      <path d={Array.from({ length: 28 }, (_, k) => 80 + k * 4).map((y, k) => `M${num(SENTO + (k % 2 ? -1 : 1))} ${y}v4`).join('')} stroke="#2A1A14" strokeWidth={0.3} />
      <path d={`M${SENTO - 3} 92H${SENTO + 3}V112H${SENTO - 3}Z`} fill="#16100C" />
      {['八', '日', '湯'].map((ch, k) => (
        <text key={ch} x={SENTO} y={97.6 + k * 6} fontSize={4.6} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{ch}</text>
      ))}
      <path d={`M${SENTO - 3.2} 78H${SENTO + 3.2}V80.4H${SENTO - 3.2}Z`} fill="#2A1A14" />
      {Array.from({ length: 5 }, (_, i) => <circle key={i} className="colony-steam" cx={SENTO} cy={76} r={3} fill="url(#colony-steam)" style={delay(i)} />)}
    </g>
  )
}

/*
 * Pagode de cinco andares (gojū-no-tō) do templo do bairro, ao longe na nossa terra, com as lanternas nos cantos dos
 * beirais e a haste de anéis (sōrin) no alto, aparecendo por cima do monotrilho.
 */
const PAGODA: Pt = [220, 128]
function Pagoda() {
  return (
    <g transform={`translate(${pt(PAGODA)})`}>
      {[0, 1, 2, 3, 4].map((k) => {
        const y = -4 - k * 6
        const wd = 8 - k * 0.9
        return (
          <g key={k}>
            <path d={`M${num(-wd * 0.55)} ${y + 4}V${y}H${num(wd * 0.55)}V${y + 4}Z`} fill="#1A1614" />
            <path d={`M${num(-wd - 1)} ${y + 0.6}Q${num(-wd * 0.5)} ${num(y - 0.6)} 0 ${num(y - 1.6)}Q${num(wd * 0.5)} ${num(y - 0.6)} ${num(wd + 1)} ${y + 0.6}L${num(wd * 0.7)} ${y}H${num(-wd * 0.7)}Z`} fill="#121214" stroke="#0A0A0C" strokeWidth={0.3} />
            <circle cx={num(-wd - 0.6)} cy={y + 1.4} r={0.35} fill="#FFC870" />
            <circle cx={num(wd + 0.6)} cy={y + 1.4} r={0.35} fill="#FFC870" />
          </g>
        )
      })}
      <path d="M0 -29.6V-38" stroke="#5A4A30" strokeWidth={0.6} />
      <path d="M-1 -31H1M-1 -32.4H1M-1 -33.8H1M-1 -35.2H1M-1 -36.6H1" stroke="#5A4A30" strokeWidth={0.5} />
      <circle cy={-38.6} r={0.6} fill="#8A7A4A" />
    </g>
  )
}

/*
 * Estação do monotrilho na beira da direita: a cobertura da plataforma, as luminárias, a placa com 八日町 e a leitura
 * ようかまち, e passageiros esperando na noite calma. Durante o alarme, a luz de aviso pisca vermelha.
 */
function Station({ lure, alarm }: { lure: boolean; alarm: boolean }) {
  return (
    <g>
      <path d="M440 108H492V111.4H442Z" fill="#3A404A" stroke="#0A0C10" strokeWidth={0.5} />
      <path d="M441 108L444 104H492V108Z" fill="#2A303A" stroke="#0A0C10" strokeWidth={0.4} />
      <path d="M446 111.4V128M468 111.4V128M488 111.4V128" stroke="#2A303A" strokeWidth={1.2} />
      {/* A escadaria que desce da plataforma para a rua, com o corrimão e o vidro da lateral. */}
      <path d="M470 128L490 150V154L470 132Z" fill="#2A303A" stroke="#0A0C10" strokeWidth={0.4} />
      <path d={Array.from({ length: 9 }, (_, k) => `M${num(471 + k * 2.2)} ${num(129 + k * 2.4)}h2.2`).join('')} stroke="#4A5260" strokeWidth={0.4} />
      <path d="M470 124L490 146" stroke="#8A9098" strokeWidth={0.4} />
      <path d="M470 124L490 146V150L470 128Z" fill="#8AB8D8" fillOpacity={0.12} />
      {[452, 462, 478].map((x) => (
        <g key={x}>
          <rect x={x - 2} y={111.4} width={4} height={0.8} fill="#F4F8FF" />
          <path d={`M${x - 2} 112.2L${x - 7} 128H${x + 7}L${x + 2} 112.2Z`} fill="#F4F8FF" fillOpacity={0.07} />
        </g>
      ))}
      <path d="M455 111.4V113M465 111.4V113" stroke="#2A303A" strokeWidth={0.4} />
      <path d="M452 113H468V121.4H452Z" fill="#F4F4F0" stroke="#1E4A8A" strokeWidth={0.4} />
      <path d="M452 119.4H468" stroke="#1E4A8A" strokeWidth={0.8} />
      <text x={460} y={117.4} fontSize={3.6} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>八日町</text>
      <text x={460} y={121} fontSize={1.4} fill="#F4F4F0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">ようかまち</text>
      {lure && (
        <g>
          <path d="M474 128V124Q474 121.6 476 121.6Q478 121.6 478 124V128Z" fill="#1A1E2A" />
          <circle cx={476} cy={120.4} r={1.1} fill="#2A2420" />
          <path d="M481 128V124.6Q481 122.4 482.8 122.4Q484.6 122.4 484.6 124.6V128Z" fill="#3A2A30" />
          <circle cx={482.8} cy={121.2} r={1} fill="#2A2420" />
          <path d="M485 124H487V126.6H485Z" fill="#6A5A3A" />
        </g>
      )}
      {alarm && <circle className="colony-blink" cx={446} cy={106} r={1} fill="#FF3A2A" style={delay(0)} />}
      {/* Painel de LED da plataforma: na noite calma, o último trem para o porto; no alarme, 運転見合わせ (circulação suspensa). */}
      <path d="M452 122.2H468V126.4H452Z" fill="#0E0E10" stroke="#3A404A" strokeWidth={0.4} />
      <text x={460} y={125.4} fontSize={2.6} fill={alarm ? '#FF4A2A' : '#FFA030'} textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">{alarm ? '運転見合わせ' : '終電 港行'}</text>
    </g>
  )
}

/*
 * O vigia na plataforma da torre: na noite calma, sentado com a lanterna; no alarme, de pé batendo o sino (hanshō) com o
 * malho, no ritmo apressado que avisa que o fogo está perto.
 */
function TowerKeeper({ alarm }: { alarm: boolean }) {
  if (!alarm) {
    return (
      <g transform={`translate(${TOWER.x + 6} ${TOWER.top})`}>
        <path d="M-2 0V-3.4Q-2 -5.6 0 -5.6Q2 -5.6 2 -3.4V0Z" fill="#1E2A44" />
        <circle cx={0} cy={-6.8} r={1.3} fill="#2A2420" />
        <ellipse cx={3} cy={-1.6} rx={0.9} ry={1.2} fill="#FFC870" />
        <circle cx={3} cy={-1.6} r={4} fill="url(#colony-warm)" fillOpacity={0.4} />
      </g>
    )
  }
  return (
    <g transform={`translate(${TOWER.x + 6} ${TOWER.top})`}>
      <path d="M-1 0L-1.4 -4M1 0L1.2 -4" stroke="#14100C" strokeWidth={0.9} />
      <path d="M-1.8 -4L1.8 -4L1.4 -8.6L-1.4 -8.6Z" fill="#1E2A44" />
      <circle cx={0} cy={-9.8} r={1.3} fill="#C8A080" />
      <path d="M-1.4 -10.4Q0 -12 1.4 -10.4Z" fill="#C8CCD4" />
      <g className="colony-strike" style={{ transformOrigin: '-1px -7.6px' }}>
        <path d="M-1 -7.6L-4.4 -8.6" stroke="#1E2A44" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M-4.4 -8.6L-5.6 -6.4M-6.2 -6.8L-5 -5.8" stroke="#8A6A3A" strokeWidth={0.7} />
      </g>
    </g>
  )
}

/*
 * O bairro mais ao fundo, a meia distância ao longo do eixo: prédios baixos de conjunto habitacional (danchi) com as
 * janelas em grade, a caixa-d'água no alto de um, o telhado de um templo e um galpão; já azulados pelo ar entre nós e eles,
 * com as janelas acesas aqui e ali e a luz vermelha de balizamento nos mais altos.
 */
type Block = { x: number; wd: number; top: number; kind: 'danchi' | 'tank' | 'temple' | 'shed' }
const BLOCKS: Block[] = [
  { x: 150, wd: 26, top: 142, kind: 'danchi' },
  { x: 178, wd: 18, top: 150, kind: 'shed' },
  { x: 236, wd: 30, top: 138, kind: 'danchi' },
  { x: 268, wd: 22, top: 146, kind: 'temple' },
  { x: 292, wd: 24, top: 134, kind: 'tank' },
  { x: 318, wd: 34, top: 144, kind: 'danchi' },
  { x: 356, wd: 20, top: 152, kind: 'shed' },
  { x: 400, wd: 28, top: 140, kind: 'danchi' },
  { x: 448, wd: 36, top: 136, kind: 'danchi' },
]
const FAR_BASE = 176
function FarBlocks({ lure, alarm, day }: { lure: boolean; alarm: boolean; day: boolean }) {
  return (
    <g>
      {BLOCKS.map(({ x, wd, top, kind }, i) => {
        const rows = Math.floor((FAR_BASE - top - 4) / 4)
        const cols = Math.floor((wd - 2) / 3.4)
        const lit = Array.from({ length: rows * cols }, (_, k) => k).filter((k) => !day && noise(i * 50 + k) < (lure ? 0.32 : alarm ? 0.55 : 0.2))
        return (
          <g key={x}>
            {kind === 'temple' ? (
              <path d={`M${x - 3} ${top + 8}Q${x + wd * 0.3} ${top + 4} ${x + wd / 2} ${top}Q${x + wd * 0.7} ${top + 4} ${x + wd + 3} ${top + 8}L${x + wd - 1} ${top + 9}V${FAR_BASE}H${x + 1}V${top + 9}Z`} fill="#1C2230" />
            ) : kind === 'shed' ? (
              <path d={`M${x} ${FAR_BASE}V${top + 3}Q${x + wd / 2} ${top - 2} ${x + wd} ${top + 3}V${FAR_BASE}Z`} fill="#1A202C" />
            ) : (
              <path d={`M${x} ${FAR_BASE}V${top}H${x + wd}V${FAR_BASE}Z`} fill="#1E2432" />
            )}
            {/* A aresta de cima pega o brilho do céu. */}
            <path d={kind === 'danchi' || kind === 'tank' ? `M${x} ${top + 0.3}H${x + wd}` : `M${x + wd * 0.2} ${top + 3}Q${x + wd / 2} ${top - 0.6} ${x + wd * 0.8} ${top + 3}`} fill="none" stroke="#3A4660" strokeWidth={0.5} />
            {kind === 'danchi' && (
              <g>
                {/* Os corredores externos de cada andar, com o parapeito claro. */}
                <path d={Array.from({ length: rows }, (_, r) => `M${x} ${num(top + 3.6 + r * 4)}H${x + wd}`).join('')} stroke="#2A3242" strokeWidth={0.5} />
                {lit.map((k) => <rect key={k} x={num(x + 1.4 + (k % cols) * 3.4)} y={num(top + 1.2 + Math.floor(k / cols) * 4)} width={1.8} height={1.6} fill={noise(k + i) < 0.2 ? '#BFE4FF' : '#FFC870'} fillOpacity={0.7} />)}
                <path d={`M${x + wd * 0.7} ${top}V${top - 2.4}H${x + wd * 0.9}V${top}`} fill="#1E2432" />
                <circle className="colony-blink" cx={x + wd * 0.8} cy={top - 3} r={0.45} fill="#FF4A3A" style={delay(i % 3)} />
                {/* O número do bloco pintado na empena. */}
                <text x={x + wd - 3} y={top + 6} fontSize={2.4} fill="#4A5670" textAnchor="middle" fontFamily="sans-serif" fontWeight={700}>{i + 1}</text>
              </g>
            )}
            {kind === 'tank' && (
              <g>
                <path d={`M${x + wd * 0.3} ${top}V${top - 6}M${x + wd * 0.7} ${top}V${top - 6}M${x + wd * 0.3} ${top - 3}L${x + wd * 0.7} ${top - 6}M${x + wd * 0.7} ${top - 3}L${x + wd * 0.3} ${top - 6}`} stroke="#1E2432" strokeWidth={0.5} />
                <path d={`M${x + wd * 0.2} ${top - 6}V${top - 12}Q${x + wd / 2} ${top - 14} ${x + wd * 0.8} ${top - 12}V${top - 6}Z`} fill="#222A3A" />
                <path d={`M${x + wd * 0.22} ${top - 11.6}Q${x + wd / 2} ${top - 13.4} ${x + wd * 0.78} ${top - 11.6}`} fill="none" stroke="#3E4A66" strokeWidth={0.4} />
                {lit.slice(0, 6).map((k) => <rect key={k} x={num(x + 1.4 + (k % cols) * 3.4)} y={num(top + 2 + Math.floor(k / cols) * 4)} width={1.8} height={1.6} fill="#FFC870" fillOpacity={0.6} />)}
              </g>
            )}
            {kind === 'temple' && <circle cx={x + wd / 2} cy={top + 12} r={1.4} fill="#FFC870" fillOpacity={0.5} />}
            {kind === 'shed' && <path d={Array.from({ length: Math.floor(wd / 2) }, (_, k) => `M${x + 1 + k * 2} ${top + 3}V${FAR_BASE}`).join('')} stroke="#141A24" strokeWidth={0.4} />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Névoa baixa entre os planos: o ar úmido do cilindro junta no fundo das ruas e lava o bairro de trás, separando-o do
 * casario. De noite é azulada; com o fogo, avermelha por baixo; de dia, clareia e ganha o tom do sol.
 */
function Mist({ fire }: { fire: boolean }) {
  return (
    <g>
      <g className="colony-night">
        <rect x={140} y={138} width={350} height={46} fill="url(#colony-mist)" />
        <rect className="colony-drift" x={140} y={156} width={380} height={18} fill="url(#colony-mist)" opacity={0.7} />
      </g>
      {fire && <rect className="colony-glow" x={140} y={146} width={350} height={40} fill="url(#colony-mist-fire)" />}
      <g className="colony-day">
        <rect x={140} y={132} width={350} height={52} fill="url(#colony-mist-day)" />
      </g>
    </g>
  )
}

/*
 * O viaduto do monotrilho em volume: a viga-caixão com a aresta de cima clara e a barriga escura, as juntas de
 * dilatação com as chapas, o trilho de energia do lado, a calha dos cabos pendurada e, em cima de cada pilar, a cabeça em
 * T com os aparelhos de apoio. Sob alguns pilares, a lâmpada de sódio joga um cone de luz no bairro.
 */
function Guideway({ broken }: { broken: boolean }) {
  const spans = broken ? [[-10, 148], [198, 490]] : [[-10, 490]]
  const along = (step: number, from: number) => spans.flatMap(([x0, x1]) => Array.from({ length: Math.ceil((x1 - x0) / step) }, (_, k) => from + Math.ceil((x0 - from) / step) * step + k * step).filter((x) => x > x0 + 1 && x < x1 - 1))
  return (
    <g>
      {PILLARS.filter((x) => x % 144 === 24).map((x) => (
        <g key={x} className="colony-night">
          <path d={`M${x - 1.4} ${RAIL_Y + 8}L${x - 16} 176H${x + 16}L${x + 1.4} ${RAIL_Y + 8}Z`} fill="url(#colony-sodium)" opacity={0.55} />
          <path d={`M${x - 1.4} ${RAIL_Y + 7}H${x + 1.4}V${RAIL_Y + 8.4}H${x - 1.4}Z`} fill="#3A3C42" />
          <circle cx={x} cy={RAIL_Y + 8.6} r={0.7} fill="#FFC060" />
        </g>
      ))}
      {PILLARS.map((x) => (
        <g key={x}>
          {/* Fuste com a face da esquerda acesa pelo bairro e a da direita em sombra. */}
          <path d={`M${x - 3} ${RAIL_Y + 8}L${x - 4} ${ROW}H${x - 2.4}L${x - 1.6} ${RAIL_Y + 8}Z`} fill="#2E343E" />
          <path d={`M${x + 1.8} ${RAIL_Y + 8}L${x + 2.6} ${ROW}H${x + 4}L${x + 3} ${RAIL_Y + 8}Z`} fill="#14171C" />
          <path d={`M${x - 3.6} ${RAIL_Y + 30}H${x + 3.6}M${x - 3.8} ${RAIL_Y + 50}H${x + 3.8}`} stroke="#151820" strokeWidth={0.4} />
          {/* Cabeça em T e os aparelhos de apoio sob a viga. */}
          <path d={`M${x - 8} ${RAIL_Y + 5}H${x + 8}L${x + 4} ${RAIL_Y + 8.4}H${x - 4}Z`} fill="#262B34" stroke="#0A0C10" strokeWidth={0.4} />
          <path d={`M${x - 8} ${RAIL_Y + 5.3}H${x + 8}`} stroke="#4A5464" strokeWidth={0.4} />
          <path d={`M${x - 6.4} ${RAIL_Y + 5}v-0.8h2v0.8ZM${x + 4.4} ${RAIL_Y + 5}v-0.8h2v0.8Z`} fill="#4A4E56" />
        </g>
      ))}
      {/* A viga: aresta de cima, barriga, trilho de energia com os isoladores e a calha de cabos. */}
      <path d={spans.map(([x0, x1]) => `M${x0} ${RAIL_Y + 0.4}H${x1}`).join('')} stroke="#6A7484" strokeWidth={0.4} />
      <path d={spans.map(([x0, x1]) => `M${x0} ${RAIL_Y + 1.2}H${x1}`).join('')} stroke="#4A5464" strokeWidth={0.5} opacity={0.7} />
      <path d={spans.map(([x0, x1]) => `M${x0} ${RAIL_Y + 4.7}H${x1}`).join('')} stroke="#0A0C10" strokeWidth={0.8} />
      <path d={spans.map(([x0, x1]) => `M${x0} ${RAIL_Y + 3}H${x1}`).join('')} stroke="#8A6A3A" strokeWidth={0.35} opacity={0.7} />
      <path d={along(8, 0).map((x) => `M${x} ${RAIL_Y + 2.6}v0.8`).join('')} stroke="#C8C0A8" strokeWidth={0.5} />
      <path d={spans.map(([x0, x1]) => `M${x0} ${RAIL_Y + 6.6}H${x1}`).join('')} stroke="#1A1E26" strokeWidth={0.7} />
      <path d={along(12, 6).map((x) => `M${x} ${RAIL_Y + 5}v1.6`).join('')} stroke="#1A1E26" strokeWidth={0.3} />
      {/* Juntas de dilatação com as chapas de cobertura. */}
      <path d={along(36, 60).map((x) => `M${x} ${RAIL_Y}v5M${x - 1.2} ${RAIL_Y + 1}h2.4v2.6h-2.4Z`).join('')} stroke="#151820" strokeWidth={0.4} fill="#30363F" />
    </g>
  )
}

/*
 * Luz e sombra do casario por cima do desenho de cada casa: a sombra do beiral na parede, a cumeeira clara contra o céu,
 * as fiadas de telha, o halo das janelas acesas, a janelinha de ripas do sótão nas casas altas e, no fogo, a fuligem que
 * enegrece a parede em volta da janela.
 */
function HouseLight({ lure, burning }: { lure: boolean; burning: (from: number) => boolean }) {
  return (
    <g>
      {HOUSES.map(({ x, wd, h, burn }) => {
        const top = ROW - h
        const fire = burning(burn)
        const gutted = burning(burn + 0.25)
        const win = { x: x + wd * 0.2, y: top + h * 0.35, wd: wd * 0.3, h: h * 0.32 }
        const edge = (y: number) => x - 5 + (top + 1 - y) * 0.9
        return (
          <g key={x}>
            <rect x={x} y={top} width={wd} height={3.4} fill="url(#colony-eave)" />
            {!gutted && (
              <g>
                <path d={[top - 6.6, top - 3.6].map((y) => `M${num(edge(y))} ${num(y)}H${num(2 * x + wd - edge(y))}`).join('')} stroke="#0E1014" strokeWidth={0.5} />
                <path d={`M${x + 4} ${top - 8.4}H${x + wd - 4}`} stroke="#4A5266" strokeWidth={0.5} strokeOpacity={0.8} />
                <path d={`M${x - 4.4} ${top + 0.4}L${x + 4} ${top - 8.6}`} stroke="#3A4254" strokeWidth={0.4} />
              </g>
            )}
            {h >= 26 && !gutted && (
              <g>
                <path d={`M${num(x + wd * 0.12)} ${top + 2.4}H${num(x + wd * 0.48)}V${top + 6}H${num(x + wd * 0.12)}Z`} fill={fire ? '#C8501A' : '#0E0F12'} />
                <path d={Array.from({ length: 7 }, (_, k) => `M${num(x + wd * 0.12 + (k + 0.5) * wd * 0.052)} ${top + 2.4}v3.6`).join('')} stroke="#3A3C42" strokeWidth={0.8} />
              </g>
            )}
            {!fire && <circle className="colony-lit" cx={num(win.x + win.wd / 2)} cy={num(win.y + win.h / 2)} r={num(win.wd * 0.9)} fill="url(#colony-warm)" fillOpacity={lure ? 0.3 : 0.15} />}
            {fire && <ellipse cx={num(win.x + win.wd / 2)} cy={num((top + win.y) / 2)} rx={num(win.wd * 0.9)} ry={num((win.y - top) / 2 + 1)} fill="url(#colony-scorch)" />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * A estrutura de machiya em cada casa do casario: os pilares de canto e o do meio, a viga (nageshi) que corre acima das
 * janelas, a treliça fina de ripas na janela com a soleira, o forro do beiral com as pontas dos caibros, a calha
 * pendurada nos ganchos e, na porta, o hiiragi-iwashi: o raminho de azevinho com a cabeça de sardinha que se prega na
 * entrada no inverno para que os espíritos (e o de um olho só) não entrem. Queimada a casa, sobram só os pilares.
 */
function HouseFrame({ lure, burning }: { lure: boolean; burning: (from: number) => boolean }) {
  return (
    <g>
      {HOUSES.map(({ x, wd, h, burn }) => {
        const top = ROW - h
        const fire = burning(burn)
        const gutted = burning(burn + 0.25)
        const win = { x: x + wd * 0.2, y: top + h * 0.35, wd: wd * 0.3, h: h * 0.32 }
        const door = { x: x + wd * 0.62, y: top + h * 0.3, wd: wd * 0.22 }
        const posts = [x + 0.2, x + wd * 0.55, x + wd - 1.6]
        return (
          <g key={x}>
            <path d={posts.map((px) => `M${num(px)} ${top}h1.4V${ROW - h * 0.22}h-1.4Z`).join('')} fill={gutted ? '#0E0806' : '#2A2018'} />
            <path d={posts.map((px) => `M${num(px + 0.2)} ${top + 1}V${num(ROW - h * 0.22)}`).join('')} stroke={fire ? '#C8601A' : '#4A3A2A'} strokeWidth={0.3} />
            <path d={`M${x} ${num(top + h * 0.28)}H${x + wd}`} stroke={gutted ? '#0E0806' : '#2A2018'} strokeWidth={1.1} />
            {!gutted && <path d={`M${x} ${num(top + h * 0.28 - 0.4)}H${x + wd}`} stroke="#5A4A36" strokeWidth={0.25} />}
            {!fire && (
              <g>
                <path d={Array.from({ length: 8 }, (_, k) => `M${num(win.x + ((k + 0.5) * win.wd) / 8)} ${num(win.y)}v${num(win.h)}`).join('')} stroke="#2A1E14" strokeWidth={0.35} />
                <path d={`M${num(win.x - 0.6)} ${num(win.y + win.h)}h${num(win.wd + 1.2)}v0.8h${num(-win.wd - 1.2)}Z`} fill="#3A2C20" />
                <path d={`M${num(win.x - 0.6)} ${num(win.y + win.h)}h${num(win.wd + 1.2)}`} stroke="#7A5E40" strokeWidth={0.25} />
              </g>
            )}
            {!gutted && (
              <g>
                <path d={`M${x - 4.4} ${top + 1.6}H${x + wd + 4.4}V${top + 2.6}H${x - 4.4}Z`} fill="#0C0D10" />
                <path d={Array.from({ length: Math.floor((wd + 8) / 3.4) }, (_, k) => `M${num(x - 3.6 + k * 3.4)} ${top + 1.8}h0.9v0.8h-0.9Z`).join('')} fill={lure ? '#6A5034' : '#4A3A28'} />
                <path d={`M${x - 4.6} ${top + 2.9}H${x + wd + 4.6}`} stroke="#4A4E56" strokeWidth={0.6} />
                <path d={Array.from({ length: Math.floor((wd + 8) / 8) + 1 }, (_, k) => `M${num(x - 4 + k * 8)} ${top + 2}v1.2`).join('')} stroke="#2A2C30" strokeWidth={0.3} />
              </g>
            )}
            {!fire && (
              <g transform={`translate(${num(door.x + door.wd + 0.9)} ${num(door.y + 1.4)})`}>
                <path d="M0 0V3.4" stroke="#6A5A3A" strokeWidth={0.25} />
                <path d="M0 0.4l-1 -0.6l0.2 0.5l-0.6 0.1l0.6 0.4ZM0 0.6l1 -0.6l-0.2 0.5l0.6 0.1l-0.6 0.4ZM0 1.2l-0.9 0.3l0.5 0.2l-0.2 0.4l0.6 -0.2Z" fill="#2A5A2A" />
                <path d="M-0.5 3.4Q0 2.4 0.5 3.4L0.3 4.4H-0.3Z" fill="#8A9098" />
                <circle cx={-0.15} cy={3.6} r={0.12} fill="#1A1A1A" />
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
}

/*
 * A torre de vigia em volume: as pernas com a aresta acesa, o parapeito da plataforma com os balaústres, as fiadas do
 * telhadinho com a cumeeira clara, a corda do sino e, num mastro do canto, a biruta de pano (fukinagashi) que mostra ao
 * vigia para onde o vento leva o fogo: na colônia, o vento dos ventiladores do eixo.
 */
function TowerDetail({ alarm }: { alarm: boolean }) {
  const { x, top } = TOWER
  return (
    <g>
      <path d={`M${x - 14.8} ${ROW}L${x - 6.8} ${top}M${x + 13.4} ${ROW}L${x + 5.4} ${top}`} stroke="#4A3E34" strokeWidth={0.5} />
      <path d={`M${x - 10} ${top - 3.6}H${x + 10}M${x - 10} ${top - 0.4}H${x + 10}`} stroke="#2A2420" strokeWidth={0.6} />
      <path d={Array.from({ length: 9 }, (_, k) => `M${x - 9 + k * 2.25} ${top - 3.6}V${top}`).join('')} stroke="#2A2420" strokeWidth={0.4} />
      <path d={`M${x - 10} ${top + 0.4}H${x + 10}`} stroke="#5A4A3A" strokeWidth={0.4} />
      <path d={`M${x - 8.6} ${top - 9.6}L${x} ${top - 15}L${x + 8.6} ${top - 9.6}M${x - 5} ${top - 11.4}L${x} ${top - 14.6}L${x + 5} ${top - 11.4}`} fill="none" stroke="#0E0C0A" strokeWidth={0.4} />
      <path d={`M${x - 12} ${top - 8.2}L${x} ${top - 16.2}`} stroke="#4A4238" strokeWidth={0.5} />
      <path d={`M${x - 12.6} ${top - 7.6}H${x + 12.6}`} stroke="#0A0806" strokeWidth={0.8} />
      <path d={`M${x} ${top - 6}V${top - 7.4}M${x + 0.6} ${top - 1}Q${x + 2} ${top + 2} ${x + 1.2} ${top + 4}`} fill="none" stroke="#6A5A40" strokeWidth={0.3} />
      <path d={`M${x + 10} ${top}V${top - 26}`} stroke="#2A2420" strokeWidth={0.5} />
      <circle cx={x + 10} cy={top - 26.4} r={0.5} fill="#8A7A4A" />
      <g className="colony-streamer" style={{ transformOrigin: `${x + 10}px ${top - 25}px` }}>
        <path d={`M${x + 10} ${top - 25.6}Q${x + 2} ${top - 26.6} ${x - 6} ${top - 24.4}Q${x - 10} ${top - 23.4} ${x - 13} ${top - 24.8}L${x - 6} ${top - 22.8}Q${x + 2} ${top - 23.4} ${x + 10} ${top - 22.6}Z`} fill={alarm ? '#D82A1E' : '#E8E2D4'} fillOpacity={0.85} />
        <path d={`M${x + 4} ${top - 25.8}V${top - 22.9}M${x - 1} ${top - 25.4}V${top - 23.1}`} stroke={alarm ? '#8A1A10' : '#A8A090'} strokeWidth={0.4} />
      </g>
    </g>
  )
}

/*
 * A chaminé do sentō em volume: o lado direito na sombra, a aresta esquerda clara, as cintas de ferro que seguram os
 * tijolos, a escada de manutenção com as argolas de proteção e o para-raios na boca; o fuligem escurece o alto.
 */
function SentoDetail() {
  const half = (y: number) => 4 - ((192 - y) / 114) * 1.6
  return (
    <g>
      <path d={`M${SENTO + 0.8} 78H${SENTO + 2.4}L${SENTO + 4} 192H${SENTO + 1.4}Z`} fill="#140C08" fillOpacity={0.5} />
      <path d={`M${SENTO - 2.2} 80L${SENTO - 3.8} 192`} stroke="#7A4E40" strokeWidth={0.4} />
      <path d={`M${SENTO - 2.4} 78H${SENTO + 2.4}V88H${SENTO - 2.6}Z`} fill="#0A0604" fillOpacity={0.45} />
      <path d={[100, 124, 148].map((y) => `M${num(SENTO - half(y) - 0.3)} ${y}H${num(SENTO + half(y) + 0.3)}`).join('')} stroke="#1A1C20" strokeWidth={0.9} />
      <path d={[100, 124, 148].map((y) => `M${num(SENTO - half(y))} ${y - 0.3}H${num(SENTO)}`).join('')} stroke="#5A5E66" strokeWidth={0.25} />
      <path d={`M${SENTO + 3} 152L${SENTO + 2.2} 84M${SENTO + 4.2} 152L${SENTO + 3.4} 84${Array.from({ length: 17 }, (_, k) => `M${num(SENTO + 2.2 + ((4 + k * 4) / 68) * 0.8)} ${88 + k * 4}h1.2`).join('')}`} stroke="#2A2C30" strokeWidth={0.3} />
      <path d={[92, 104, 116].map((y) => `M${SENTO + 2.2} ${y}q1.8 1.4 2 0`).join('')} fill="none" stroke="#2A2C30" strokeWidth={0.3} />
      <path d={`M${SENTO} 78V72M${SENTO - 0.8} 72.6H${SENTO + 0.8}`} stroke="#2A2C30" strokeWidth={0.4} />
      <path d={`M${SENTO - 12} 150Q${SENTO - 6} 147.4 ${SENTO} 146.8Q${SENTO + 6} 147.4 ${SENTO + 12} 150`} fill="none" stroke="#4A4E5A" strokeWidth={0.4} />
    </g>
  )
}

/*
 * O pagode de perto: sob cada beiral, o forro aceso pelas lanternas dos cantos; nas paredes, as portas do meio de cada
 * andar; no alto, os nove anéis do sōrin com o brilho do bronze e a chama de bronze (suien) que protege o topo.
 */
function PagodaDetail() {
  return (
    <g transform={`translate(${pt(PAGODA)})`}>
      {[0, 1, 2, 3, 4].map((k) => {
        const y = -4 - k * 6
        const wd = 8 - k * 0.9
        return (
          <g key={k}>
            <path d={`M${num(-wd * 0.7)} ${y + 0.4}H${num(wd * 0.7)}`} stroke="#3A2A1A" strokeWidth={0.4} />
            <ellipse cx={0} cy={y + 1} rx={num(wd * 0.8)} ry={0.8} fill="url(#colony-warm)" fillOpacity={0.35} />
            <path d={`M-0.9 ${y + 4}V${y + 1.4}H0.9V${y + 4}`} fill="#2A1A10" stroke="#4A3A24" strokeWidth={0.15} />
            <path d={`M${num(-wd - 1)} ${y + 0.6}Q${num(-wd * 0.5)} ${num(y - 0.6)} 0 ${num(y - 1.6)}`} fill="none" stroke="#3A3A44" strokeWidth={0.25} />
          </g>
        )
      })}
      <path d="M-1.1 -31H1.1M-1.1 -32.4H1.1M-1.1 -33.8H1.1M-1.1 -35.2H1.1M-1.1 -36.6H1.1" stroke="#B89A5A" strokeWidth={0.2} />
      <path d="M0 -38.2Q-1.6 -39.6 -0.8 -41Q0 -40 0 -41.8Q0 -40 0.8 -41Q1.6 -39.6 0 -38.2Z" fill="#6A5A34" />
    </g>
  )
}

/*
 * A plataforma da estação: a faixa amarela de blocos com relevo na beira, a cerca de segurança, a vidraça do fundo com
 * o reflexo das luminárias e o relógio pendurado na cobertura, marcando quase meia-noite.
 */
function StationDetail({ lure, alarm }: { lure: boolean; alarm: boolean }) {
  return (
    <g>
      <path d="M444 126.6H492V127.6H444Z" fill="#C8A82A" fillOpacity={0.8} />
      <path d={Array.from({ length: 16 }, (_, k) => `M${445 + k * 3} 127.1h1.2`).join('')} stroke="#8A7014" strokeWidth={0.5} strokeDasharray="0.3 0.4" />
      <path d="M446 112.6H488V122" fill="none" stroke="#3A404A" strokeWidth={0.3} />
      <path d="M450 112.4V126M458 112.4V126M470 112.4V126M480 112.4V126" stroke="#5A6878" strokeWidth={0.3} strokeOpacity={0.5} />
      <path d="M451 113L456 126M471 113L476 126" stroke="#DCEBFF" strokeWidth={0.3} strokeOpacity={0.25} />
      <path d="M470 108V110M482 110.8V112" stroke="#2A303A" strokeWidth={0.4} />
      <circle cx={482} cy={114} r={2} fill="#F4F4F0" stroke="#1A1C20" strokeWidth={0.4} />
      <path d="M482 114V112.6M482 114L481.2 113.6" stroke="#1A1A1A" strokeWidth={0.25} />
      <path d="M474.4 126.6V124.4H476.6V126.6" fill="none" stroke="#8A9098" strokeWidth={0.3} />
      {!lure && <path d="M444 126H492" stroke="#FF3A2A" strokeWidth={0.3} strokeOpacity={0.6} />}
      {/* No alarme a estação esvazia: o funcionário de quepe acena com a lanterna vermelha e os últimos descem a escada. */}
      {alarm && (
        <g fill="#14161C">
          <path d="M447.6 126.6V122.4Q447.6 120.4 449.4 120.4Q451.2 120.4 451.2 122.4V126.6Z" fill="#1E2A44" />
          <circle cx={449.4} cy={119.2} r={1} fill="#C8A080" />
          <path d="M448.2 118.6H450.6V118H448.2ZM448 118.8H450.8" stroke="#1A1E2A" strokeWidth={0.4} />
          <path d="M451 121.6L453.2 119.4" stroke="#1E2A44" strokeWidth={0.7} strokeLinecap="round" />
          <path d="M453 119.6V117.4" stroke="#3A3E46" strokeWidth={0.4} />
          <circle className="colony-blink" cx={453} cy={117} r={0.6} fill="#FF3A2A" style={delay(0.2)} />
          <circle className="colony-blink" cx={453} cy={117} r={3} fill="#FF3A2A" fillOpacity={0.2} style={delay(0.2)} />
          <path d="M475.4 135.4V131.4Q475.4 129.6 477 129.6Q478.6 129.6 478.6 131.4V136.6Z" />
          <circle cx={477} cy={128.4} r={0.9} />
          <path d="M482.6 143.6V139.6Q482.6 137.8 484.2 137.8Q485.8 137.8 485.8 139.6V144.8Z" fill="#2A1E24" />
          <circle cx={484.2} cy={136.6} r={0.9} />
          <path d="M485.8 139.4L487.4 141.4V143" fill="none" stroke="#4A3A2A" strokeWidth={0.4} />
        </g>
      )}
    </g>
  )
}

/*
 * Mais fios: o cabo grosso de telefone que corre abaixo dos de força, com as caixas de emenda pretas penduradas, as
 * descidas para as casas e os espaçadores do feixe.
 */
function Cables() {
  return (
    <g>
      <path d="M150 126Q260 142 372 124Q430 136 490 126" fill="none" stroke="#0A0B0E" strokeWidth={0.9} />
      <path d="M150 125.6Q260 141.6 372 123.6Q430 135.6 490 125.6" fill="none" stroke="#3A404C" strokeWidth={0.2} strokeOpacity={0.6} />
      {[[238.3, 133.4, 4], [430.5, 130.5, -3]].map(([x, y, a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
          <path d="M-3.4 -1.1H3.4V1.1H-3.4Z" fill="#141518" />
          <path d="M-3.4 -1.1Q-4.4 0 -3.4 1.1M3.4 -1.1Q4.4 0 3.4 1.1" fill="#1E2026" />
          <path d="M-3 -0.7H3" stroke="#3A3E48" strokeWidth={0.25} />
        </g>
      ))}
      <path d="M200 131L205 166M318 131L324 161M410 128.6L416 170" fill="none" stroke="#0A0B0E" strokeWidth={0.4} />
      <path d={[186, 300, 404, 460].map((x) => `M${x} 121.6v8`).join('')} stroke="#1A1C20" strokeWidth={0.3} strokeOpacity={0.7} />
    </g>
  )
}

/*
 * Onde o vão do monotrilho caiu: os vergalhões torcidos saindo do concreto partido, a poeira que ainda desce das bordas
 * e o cabo de energia do trilho, solto, balançando com a ponta faiscando.
 */
/**
 * O vagão do monotrilho visto de lado, com a frente à direita em len: aparelhos de ar no teto, juntas das portas, a
 * sanfona entre os carros, a saia que abraça a viga, a lanterna de trás e o facho do farol varrendo o trilho à frente.
 */
function TrainDetail({ len }: { len: number }) {
  const y = RAIL_Y
  return (
    <g>
      <ellipse cx={len / 2} cy={y - 6.6} rx={len * 0.6} ry={4.4} fill="url(#colony-warm)" fillOpacity={0.22} />
      <path d={`M${len} ${y - 3}L${len + 46} ${y - 9}L${len + 46} ${y + 3}Z`} fill="#FFF4D0" fillOpacity={0.1} />
      <path d={`M1 ${y - 8.7}H${len - 12}`} stroke="#ECF0F6" strokeWidth={0.4} />
      {[0.2, 0.56].map((u) => (
        <g key={u}>
          <path d={`M${len * u} ${y - 9}V${y - 10.4}Q${len * u + 1} ${y - 11} ${len * u + 3} ${y - 11}H${len * u + 8}Q${len * u + 10} ${y - 11} ${len * u + 11} ${y - 10.4}V${y - 9}Z`} fill="#9A9EA6" stroke="#0A0C10" strokeWidth={0.3} />
          <path d={`M${len * u + 2} ${y - 10.2}h7`} stroke="#5A5E66" strokeWidth={0.2} strokeDasharray="0.4 0.4" />
        </g>
      ))}
      <path d={`M0 ${y - 8.3}H${len - 8}M0 ${y - 5.3}H${len - 4}`} stroke="#3A3E46" strokeWidth={0.25} />
      <path d={Array.from({ length: Math.floor(len / 17.2) }, (_, k) => `M${num(2.3 + k * 17.2)} ${y - 8.6}v7.8M${num(3.7 + k * 17.2)} ${y - 8.6}v7.8`).join('')} stroke="#7A7E86" strokeWidth={0.25} />
      <path d={`M0 ${y - 2.4}H${len - 1}V${y}H0Z`} fill="#000000" fillOpacity={0.16} />
      <path d={`M${len / 2 - 0.6} ${y - 9}h1.2v9h-1.2Z`} fill="#2A2C30" />
      <path d={`M${len / 2 - 0.6} ${y - 7}h1.2M${len / 2 - 0.6} ${y - 5}h1.2M${len / 2 - 0.6} ${y - 3}h1.2`} stroke="#4A4C52" strokeWidth={0.3} />
      <path d={`M2 ${y}H${len - 6}V${y + 2.6}Q${len - 6} ${y + 3.4} ${len - 7} ${y + 3.4}H3Q2 ${y + 3.4} 2 ${y + 2.6}Z`} fill="#8A8E96" stroke="#0A0C10" strokeWidth={0.4} />
      {[0.15, 0.85].map((u) => <path key={u} d={`M${len * u - 5} ${y + 0.6}h10v2.2h-10Z`} fill="#5A5E66" stroke="#0A0C10" strokeWidth={0.2} />)}
      <path d={`M3 ${y + 1.2}H${len - 7}`} stroke="#B8BCC4" strokeWidth={0.2} />
      <circle cx={0.8} cy={y - 2.4} r={0.6} fill="#FF3020" />
      <circle cx={0.8} cy={y - 2.4} r={2.4} fill="#FF3020" fillOpacity={0.15} />
      <path d={`M${len - 7} ${y - 8.6}Q${len - 2.4} ${y - 8.2} ${len - 0.8} ${y - 4.8}`} fill="none" stroke="#1A1C22" strokeWidth={0.8} />
    </g>
  )
}

/**
 * Coluna de fumaça do casario: o corpo parado de onde saem as baforadas, mais grosso e escuro em cima, deitado pelo
 * giro, com a barriga tingida pelo fogo de baixo. Só balança devagar, em translação.
 */
const PLUME = Array.from({ length: 15 }, (_, k) => k / 14)
function Plume({ x, top, i }: { x: number; top: number; i: number }) {
  const c = (u: number): Pt => [x - u * u * 70, top - 8 - u * (top - 18)]
  return (
    <g className="colony-plume" style={delay(i)}>
      {PLUME.map((u, k) => <path key={k} d={blob(c(u), 5 + u * 24, 4 + u * 16, k * 7 + i * 31, 0.35)} fill="#2A2424" fillOpacity={num(0.2 - u * 0.11)} />)}
      {PLUME.slice(0, 6).map((u, k) => <path key={k} d={blob(c(u), 4 + u * 16, 3 + u * 10, k * 11 + i * 17 + 90, 0.35)} fill="#FF7A2A" fillOpacity={num(0.16 - u * 0.12)} />)}
      <path d={blob(c(1), 22, 8, i * 5 + 200, 0.4)} fill="#4A4448" fillOpacity={0.12} />
    </g>
  )
}

/*
 * Gente nas janelas do casario: na noite calma, alguém lendo contra a luz; no alarme, quem não saiu espia a rua pela
 * fresta da cortina. Casas em chamas ficam vazias.
 */
function WindowFolk({ lure, alarm, burning }: { lure: boolean; alarm: boolean; burning: (from: number) => boolean }) {
  return (
    <g fill="#16100C">
      {HOUSES.filter(({ burn }, k) => !burning(burn) && (lure ? k % 3 === 1 : alarm && k % 3 !== 1)).map(({ x, wd, h }, k) => {
        const top = ROW - h
        const win = { x: x + wd * 0.2, y: top + h * 0.35, wd: wd * 0.3, h: h * 0.32 }
        const cx = win.x + win.wd * (lure ? 0.35 : 0.8)
        const base = win.y + win.h
        return (
          <g key={x}>
            <path d={`M${num(cx - 2.2)} ${num(base)}Q${num(cx - 2)} ${num(base - 2.4)} ${num(cx)} ${num(base - 2.6)}Q${num(cx + 2)} ${num(base - 2.4)} ${num(cx + 2.2)} ${num(base)}Z`} fillOpacity={0.75} />
            <circle cx={num(cx)} cy={num(base - 3.8)} r={1.1} fillOpacity={0.75} />
            {lure && <path d={`M${num(cx + 0.8)} ${num(base - 2)}l2.4 -0.8v1.6l-2.4 0.6Z`} fill="#E8DCC0" fillOpacity={0.6} />}
            {!lure && <path d={`M${num(win.x + win.wd * 0.55)} ${num(win.y)}h${num(win.wd * 0.12)}v${num(win.h)}h${num(-win.wd * 0.12)}Z`} fill="#3A2A20" />}
            {k % 2 === 0 && !lure && <circle cx={num(cx)} cy={num(base - 3.8)} r={0.25} fill="#E8F0FF" />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Varal de chōchin do matsuri de verão cruzando a rua de poste a poste, vermelhas e brancas alternadas. Acesas de noite,
 * cada uma faz o seu halo; as que ficam sobre casa em chamas estouram, e com o fio partido o trecho da direita despenca
 * e fica pendurado do poste.
 */
function Lantern({ p: [x, y], i, lit, out }: { p: Pt; i: number; lit: boolean; out: boolean }) {
  const red = i % 2 === 0
  return (
    <g>
      <path d={`M${num(x)} ${num(y)}v1.2`} stroke="#0E1014" strokeWidth={0.2} />
      {lit && !out && <circle cx={num(x)} cy={num(y + 3.4)} r={5} fill="url(#colony-warm)" fillOpacity={0.4} />}
      <ellipse cx={num(x)} cy={num(y + 3.4)} rx={1.5} ry={2} fill={out ? '#2A1A14' : red ? (lit ? '#FF5A3A' : '#B8281E') : lit ? '#FFF0C8' : '#D8D0C0'} stroke="#2A0E08" strokeWidth={0.2} />
      <path d={`M${num(x - 1.4)} ${num(y + 2.8)}h2.8M${num(x - 1.4)} ${num(y + 4)}h2.8`} stroke={red ? '#7A1410' : '#A89878'} strokeWidth={0.15} />
      <path d={`M${num(x - 0.8)} ${num(y + 1.2)}h1.6v0.4h-1.6ZM${num(x - 0.8)} ${num(y + 5.2)}h1.6v0.4h-1.6Z`} fill="#1A1410" />
      {!red && !out && <path d={`M${num(x - 0.5)} ${num(y + 3)}h1M${num(x)} ${num(y + 2.6)}v1.8`} stroke="#C8281E" strokeWidth={0.2} />}
    </g>
  )
}
function Garland({ lit, snapped, burning }: { lit: boolean; snapped: boolean; burning: (from: number) => boolean }) {
  const over = ([x]: Pt) => HOUSES.some(({ x: hx, wd, burn }) => x > hx && x < hx + wd && burning(burn + 0.1))
  return (
    <g>
      <path d={SPANS.slice(0, snapped ? 1 : 2).map(([a, b, c]) => `M${pt(a)}Q${pt(b)} ${pt(c)}`).join('') + (snapped ? `M${pt(DANGLE[0])}Q${pt(DANGLE[1])} ${pt(DANGLE[2])}` : '')} fill="none" stroke="#0E1014" strokeWidth={0.3} />
      {LANTERNS.filter(({ k }) => !snapped || k === 0).map(({ p, k, i }) => <Lantern key={`${k} ${i}`} p={p} i={i} lit={lit} out={over(p)} />)}
      {snapped && [0.35, 0.65, 0.95].map((t, i) => <Lantern key={t} p={quad(...DANGLE, t)} i={i} lit={false} out={i === 2} />)}
    </g>
  )
}

/*
 * Denchū kōkoku: as plaquinhas de anúncio presas nos postes, a da clínica dentária do bairro e a do sentō com a seta.
 */
function PoleAds() {
  return (
    <g>
      <path d="M148.4 160H151.6V175H148.4Z" fill="#F0D23A" stroke="#2A2C30" strokeWidth={0.25} />
      {['歯', '科'].map((ch, k) => <text key={ch} x={150} y={164 + k * 3.4} fontSize={2.8} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>{ch}</text>)}
      <text x={150} y={173.6} fontSize={1.4} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">50m↑</text>
      <path d="M370.4 156H373.6V173H370.4Z" fill="#F4F2EC" stroke="#2A2C30" strokeWidth={0.25} />
      <path d="M370.4 156H373.6V159.4H370.4Z" fill="#C8281E" />
      <text x={372} y={158.6} fontSize={2.4} fill="#F4F2EC" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>ゆ</text>
      {['八', '日', '湯'].map((ch, k) => <text key={ch} x={372} y={162.4 + k * 3} fontSize={2.4} fill="#1A1A1A" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{ch}</text>)}
      <path d="M371 171.6h2l-0.6 -0.6M373 171.6l-0.6 0.6" fill="none" stroke="#C8281E" strokeWidth={0.3} />
      <path d="M148.4 162H147.8M148.4 173H147.8M370.4 158H369.8M370.4 171H369.8" stroke="#8A9098" strokeWidth={0.5} />
    </g>
  )
}

/*
 * O resto do alto dos telhados, contra o clarão do céu: a caixa-d'água de pernas e o monohoshi, o estrado de estender
 * roupa com as varas de bambu, nas casas que não têm antena. Somem quando o telhado cede.
 */
function RoofTops({ burning }: { burning: (from: number) => boolean }) {
  return (
    <g stroke="#0A0B0E" strokeWidth={0.3}>
      {HOUSES.map((house, i) => ({ ...house, i })).filter(({ i, burn }) => i % 2 === 1 && !burning(burn + 0.25)).map(({ x, wd, h, i }) => {
        const top = ROW - h - 9.4
        const cx = x + wd * (i % 4 === 3 ? 0.66 : 0.3)
        return i % 4 === 3 ? (
          <g key={x}>
            <path d={`M${num(cx - 3)} ${top}l0.6 -4M${num(cx + 3)} ${top}l-0.6 -4M${num(cx - 2.4)} ${top - 2}h4.8`} stroke="#2A2C30" strokeWidth={0.5} />
            <path d={`M${num(cx - 3.4)} ${top - 4}V${top - 9}Q${num(cx)} ${top - 10.4} ${num(cx + 3.4)} ${top - 9}V${top - 4}Q${num(cx)} ${top - 2.8} ${num(cx - 3.4)} ${top - 4}Z`} fill="#3A3E46" />
            <path d={`M${num(cx - 3.4)} ${top - 7}Q${num(cx)} ${top - 5.8} ${num(cx + 3.4)} ${top - 7}`} fill="none" stroke="#5A5E68" />
            <path d={`M${num(cx - 2.6)} ${top - 9.2}V${top - 4.2}`} stroke="#6A707C" strokeWidth={0.4} strokeOpacity={0.6} />
            <path d={`M${num(cx + 3.4)} ${top - 5}h2V${top + 0.4}`} fill="none" stroke="#2A2C30" strokeWidth={0.4} />
          </g>
        ) : (
          <g key={x}>
            <path d={`M${num(cx - 7)} ${top}V${top - 5}M${num(cx + 7)} ${top}V${top - 5}M${num(cx)} ${top}V${top - 5}`} stroke="#2A2420" strokeWidth={0.6} />
            <path d={`M${num(cx - 8)} ${top - 5}h16v0.9h-16Z`} fill="#3A2E24" />
            <path d={`M${num(cx - 8)} ${top - 5}V${top - 8.6}M${num(cx + 8)} ${top - 5}V${top - 8.6}M${num(cx - 8)} ${top - 7.6}h16`} stroke="#2A2420" strokeWidth={0.4} />
            <path d={`M${num(cx - 7)} ${top - 10.4}V${top - 5}M${num(cx + 7)} ${top - 10.4}V${top - 5}M${num(cx - 9)} ${top - 10.2}h18M${num(cx - 9)} ${top - 9.2}h18`} stroke="#6A7A3A" strokeWidth={0.4} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Os pilares do monotrilho de perto: a face que pega a luz da rua, as escorridas escuras de chuva descendo da viga, o
 * cano de drenagem preso de lado com as braçadeiras e a plaquinha com o número de cada um.
 */
function PillarWear() {
  return (
    <g>
      {PILLARS.map((x, k) => (
        <g key={x}>
          <path d={`M${x + 1.6} ${RAIL_Y + 4}L${x + 3} ${RAIL_Y + 4}L${x + 4} ${ROW}L${x + 2.2} ${ROW}Z`} fill="#3A404C" fillOpacity={0.5} />
          <path d={[-1.6, 0.2, 1.4].map((dx, j) => `M${num(x + dx)} ${RAIL_Y + 4}v${num(8 + noise(k * 3 + j) * 18)}`).join('')} stroke="#0A0C10" strokeWidth={0.5} strokeOpacity={0.35} />
          <path d={`M${x - 3.6} ${RAIL_Y + 5}L${x - 4.4} ${ROW}`} stroke="#4A505C" strokeWidth={0.7} />
          <path d={[14, 30, 46].map((dy) => `M${num(x - 4.6 - dy * 0.013)} ${RAIL_Y + dy}h1.2`).join('')} stroke="#1A1C22" strokeWidth={0.5} />
          <path d={`M${x - 1.2} ${RAIL_Y + 16}h2.4v1.6h-2.4Z`} fill="#C8CCD2" stroke="#2A2C30" strokeWidth={0.15} />
          <path d={`M${x - 0.8} ${RAIL_Y + 16.8}h1.6`} stroke="#2A2C30" strokeWidth={0.2} strokeDasharray="0.3 0.2" />
        </g>
      ))}
    </g>
  )
}

/** Escorridas de chuva no reboco do casario, saindo dos cantos das janelas e do beiral. Somem quando a parede queima. */
function HouseStains({ burning }: { burning: (from: number) => boolean }) {
  return (
    <path
      d={HOUSES.filter(({ burn }) => !burning(burn)).map(({ x, wd, h }, k) => {
        const top = ROW - h
        return [0.12, 0.2, 0.5, 0.88].map((u, j) => `M${num(x + wd * u)} ${top + 3.4}v${num(2 + noise(k * 5 + j) * h * 0.25)}`).join('')
      }).join('')}
      stroke="#0A0806"
      strokeWidth={0.6}
      strokeOpacity={0.18}
      strokeLinecap="round"
    />
  )
}

/*
 * Sudare: a persiana de bambu enrolada até a metade em algumas janelas do casario, presa por dois cordões, que filtra a
 * luz em listras; o fogo a consome junto com a casa.
 */
function Sudare({ lure, burning }: { lure: boolean; burning: (from: number) => boolean }) {
  return (
    <g>
      {HOUSES.filter((_, i) => i % 3 === 2).filter(({ burn }) => !burning(burn)).map(({ x, wd, h }) => {
        const top = ROW - h
        const win = { x: x + wd * 0.2, y: top + h * 0.35, wd: wd * 0.3, h: h * 0.32 }
        const drop = win.h * 0.55
        return (
          <g key={x}>
            <path d={`M${num(win.x - 0.6)} ${num(win.y)}h${num(win.wd + 1.2)}v${num(drop)}h${num(-win.wd - 1.2)}Z`} fill="#8A7448" fillOpacity={lure ? 0.55 : 0.75} />
            <path d={Array.from({ length: Math.floor(drop / 0.6) }, (_, k) => `M${num(win.x - 0.6)} ${num(win.y + k * 0.6)}h${num(win.wd + 1.2)}`).join('')} stroke="#5A4828" strokeWidth={0.15} />
            <path d={`M${num(win.x - 0.8)} ${num(win.y - 0.2)}h${num(win.wd + 1.6)}`} stroke="#5A4828" strokeWidth={1} strokeLinecap="round" />
            <path d={`M${num(win.x + win.wd * 0.2)} ${num(win.y)}v${num(drop + 0.6)}M${num(win.x + win.wd * 0.8)} ${num(win.y)}v${num(drop + 0.6)}`} stroke="#C8281E" strokeWidth={0.25} />
          </g>
        )
      })}
    </g>
  )
}

function RailBreak() {
  return (
    <g>
      <path d="M156 133l3 -2.6M157.4 137l3.6 -1M159 141l2.6 1.4M160.6 145.4l2.4 -2M190 134l-3.4 -1.8M188.6 139l-3.6 0.4M187.4 144l-2.8 -2M186.6 148l-3 1.6" stroke="#6A5A4A" strokeWidth={0.4} />
      <path d="M152 131.4l5 6l-1 4M194 132l-4 7l1.4 5" fill="none" stroke="#14161A" strokeWidth={0.4} />
      {[0, 1, 2].map((i) => <circle key={i} className="colony-puff" cx={160 + i * 12} cy={148} r={2.6} fill="url(#colony-smoke)" style={delay(i)} />)}
      <g className="colony-lantern" style={{ transformOrigin: `156px ${RAIL_Y + 3}px` }}>
        <path d={`M156 ${RAIL_Y + 3}Q160 ${RAIL_Y + 16} 166 ${RAIL_Y + 26}`} fill="none" stroke="#8A6A3A" strokeWidth={0.6} />
        <path className="colony-spark" d={`M166 ${RAIL_Y + 26}l2 1.6M166 ${RAIL_Y + 26}l-0.6 2.6M166 ${RAIL_Y + 26}l2.4 -0.8`} stroke="#FFE07A" strokeWidth={0.5} />
      </g>
    </g>
  )
}

/** Fundo da rua: o bairro de trás, o pagode, o sentō, o monotrilho, a estação, a torre de vigia, os postes e o casario. */
export function Skyline({ c: { s, lure, alarm, w, day, burning, snapped } }: { c: Scene }) {
  return (
    <g>
      {/* Holofotes da guarnição, que varrem o céu enquanto o mecha anda. */}
      {alarm && s >= 1 && (
        <g className="colony-searchlights">
          <path className="colony-beam" d="M108 196L96 -40L134 -40Z" fill="url(#colony-beam)" style={{ transformOrigin: '108px 196px' }} />
          <path className="colony-beam late" d="M404 196L380 -40L420 -40Z" fill="url(#colony-beam)" style={{ transformOrigin: '404px 196px' }} />
        </g>
      )}

      <FarBlocks lure={lure} alarm={alarm} day={s === 4} />
      <Pagoda />
      <PagodaDetail />
      <Mist fire={burning(0.45)} />
      <Sento />
      <SentoDetail />

      {/* Monotrilho elevado; o trem passa na noite calma e, depois da metade, um vão cai. */}
      <g className="colony-rail">
        {PILLARS.map((x) => <path key={x} d={`M${x - 3} ${RAIL_Y + 4}L${x + 3} ${RAIL_Y + 4}L${x + 4} ${ROW}L${x - 4} ${ROW}Z`} fill="#20242C" stroke="#0A0C10" strokeWidth={0.6} />)}
        {w >= 0.5 && !lure ? (
          <>
            <path d={`M-10 ${RAIL_Y}L150 ${RAIL_Y}L156 ${RAIL_Y + 5}L162 ${RAIL_Y + 18}L156 ${RAIL_Y + 19}L148 ${RAIL_Y + 5}L-10 ${RAIL_Y + 5}Z`} fill="#2A303A" stroke="#0A0C10" strokeWidth={0.6} />
            <path d={`M490 ${RAIL_Y}L196 ${RAIL_Y}L190 ${RAIL_Y + 6}L186 ${RAIL_Y + 22}L193 ${RAIL_Y + 22}L198 ${RAIL_Y + 5}L490 ${RAIL_Y + 5}Z`} fill="#2A303A" stroke="#0A0C10" strokeWidth={0.6} />
            <path d="M162 146l3 6M186 150l-2 6" stroke="#FFC870" strokeWidth={0.6} className="colony-spark" />
            <RailBreak />
            {/* O trem que vinha parou na beira do vão: as janelas acesas, gente de pé lá dentro e o pisca-alerta. */}
            <path d={`M300 ${RAIL_Y - 9}H210Q202 ${RAIL_Y - 9} 200 ${RAIL_Y - 3}V${RAIL_Y}H300Z`} fill="#C8CCD4" stroke="#0A0C10" strokeWidth={0.6} />
            <path d={`M202 ${RAIL_Y - 5}H300`} stroke="#B83226" strokeWidth={1.2} />
            <g transform="matrix(-1 0 0 1 300 0)">
              <TrainDetail len={100} />
            </g>
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={208 + i * 8.6} y={RAIL_Y - 8} width={5.4} height={2.6} fill="#FFE2A0" />)}
            {[213, 230, 247, 264].map((x) => <path key={x} d={`M${x} ${RAIL_Y - 5.4}V${RAIL_Y - 6.6}Q${x} ${RAIL_Y - 7.6} ${x + 0.8} ${RAIL_Y - 7.6}Q${x + 1.6} ${RAIL_Y - 7.6} ${x + 1.6} ${RAIL_Y - 6.6}V${RAIL_Y - 5.4}Z`} fill="#2A2420" />)}
            <circle className="colony-blink" cx={201.4} cy={RAIL_Y - 2.6} r={0.9} fill="#FFB030" style={delay(0)} />
            <circle className="colony-blink" cx={201.4} cy={RAIL_Y - 2.6} r={4} fill="url(#colony-warm)" style={delay(0)} />
          </>
        ) : (
          <path d={`M-10 ${RAIL_Y}H490V${RAIL_Y + 5}H-10Z`} fill="#2A303A" stroke="#0A0C10" strokeWidth={0.6} />
        )}
        <Guideway broken={w >= 0.5 && !lure} />
        <PillarWear />
        {/* A barriga da via pega o clarão das casas que queimam embaixo. */}
        {HOUSES.filter(({ x, wd, burn }) => burning(burn) && !(w >= 0.5 && x + wd / 2 > 148 && x + wd / 2 < 198)).map(({ x, wd }) => (
          <ellipse key={x} className="colony-glow" cx={x + wd / 2} cy={RAIL_Y + 5.6} rx={wd * 0.7} ry={1.4} fill="#FF8A2A" fillOpacity={0.35} />
        ))}
        {lure && (
          <g className="colony-train">
            <path d={`M0 ${RAIL_Y - 9}H86Q94 ${RAIL_Y - 9} 96 ${RAIL_Y - 3}V${RAIL_Y}H0Z`} fill="#C8CCD4" stroke="#0A0C10" strokeWidth={0.6} />
            <path d={`M0 ${RAIL_Y - 5}H94`} stroke="#B83226" strokeWidth={1.2} />
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={4 + i * 8.6} y={RAIL_Y - 8} width={5.4} height={2.6} fill="#FFE2A0" />)}
            {/* Os últimos passageiros voltando para casa: cabeças cochilando contra o vidro em algumas janelas. */}
            {[1, 4, 5, 8].map((i) => <circle key={i} cx={6.4 + i * 8.6} cy={RAIL_Y - 6.2} r={0.9} fill="#3A2E26" />)}
            <path d={`M86 ${RAIL_Y - 8.4}H92V${RAIL_Y - 6.8}H86Z`} fill="#1A1A1A" />
            <text x={89} y={RAIL_Y - 7} fontSize={1.4} fill="#FFA030" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif">港行</text>
            <circle cx={94} cy={RAIL_Y - 3} r={1} fill="#FFFFFF" />
            <TrainDetail len={96} />
          </g>
        )}
      </g>

      <Station lure={lure} alarm={alarm} />
      <StationDetail lure={lure} alarm={alarm} />

      {/* Torre de vigia de incêndio, com o sino de alarme e a sirene que gira no alto. */}
      <g className="colony-tower">
        <path d={`M${TOWER.x - 14} ${ROW}L${TOWER.x - 6} ${TOWER.top}M${TOWER.x + 14} ${ROW}L${TOWER.x + 6} ${TOWER.top}`} stroke="#2A2420" strokeWidth={2.4} />
        <path d={[0, 1, 2, 3, 4].map((i) => {
          const y0 = ROW - i * 21
          const y1 = y0 - 21
          const half = (y: number) => 14 - ((ROW - y) / (ROW - TOWER.top)) * 8
          return `M${num(TOWER.x - half(y0))} ${y0}L${num(TOWER.x + half(y1))} ${y1}M${num(TOWER.x + half(y0))} ${y0}L${num(TOWER.x - half(y1))} ${y1}M${num(TOWER.x - half(y1))} ${y1}H${num(TOWER.x + half(y1))}`
        }).join('')} stroke="#2A2420" strokeWidth={0.8} />
        <path d={`M${TOWER.x - 10} ${TOWER.top}H${TOWER.x + 10}V${TOWER.top + 3}H${TOWER.x - 10}Z`} fill="#2A2420" />
        <path d={`M${TOWER.x - 8} ${TOWER.top}V${TOWER.top - 9}M${TOWER.x + 8} ${TOWER.top}V${TOWER.top - 9}`} stroke="#2A2420" strokeWidth={1} />
        <path d={`M${TOWER.x - 12} ${TOWER.top - 8}L${TOWER.x} ${TOWER.top - 16}L${TOWER.x + 12} ${TOWER.top - 8}Z`} fill="#1A1614" stroke="#0A0806" strokeWidth={0.5} />
        <path d={`M${TOWER.x - 2.6} ${TOWER.top - 6}Q${TOWER.x - 3} ${TOWER.top - 1} ${TOWER.x - 3.6} ${TOWER.top - 0.6}H${TOWER.x + 3.6}Q${TOWER.x + 3} ${TOWER.top - 1} ${TOWER.x + 2.6} ${TOWER.top - 6}Z`} fill="#8A6A3A" className={alarm ? 'colony-bell' : undefined} style={{ transformOrigin: `${TOWER.x}px ${TOWER.top - 6}px` }} />
        <circle cx={TOWER.x} cy={TOWER.top - 18} r={2} fill={alarm ? '#FF3A2A' : '#4A2A26'} />
        {/* A escada de mão que sobe pelo meio da torre até a plataforma. */}
        <path d={`M${TOWER.x - 1.6} ${ROW}V${TOWER.top + 3}M${TOWER.x + 1.6} ${ROW}V${TOWER.top + 3}${Array.from({ length: 26 }, (_, k) => `M${TOWER.x - 1.6} ${ROW - 3.8 - k * 3.8}h3.2`).join('')}`} stroke="#3A322A" strokeWidth={0.4} />
        <TowerKeeper alarm={alarm} />
        <TowerDetail alarm={alarm} />
        {alarm && (
          <g className="colony-siren" style={{ transformOrigin: `${TOWER.x}px ${TOWER.top - 18}px` }}>
            <path d={`M${TOWER.x} ${TOWER.top - 18}L${TOWER.x - 44} ${TOWER.top - 26}L${TOWER.x - 44} ${TOWER.top - 10}Z`} fill="#FF3A2A" opacity={0.16} />
          </g>
        )}
      </g>

      {/* Postes e fios; com o tiroteio, o fio de baixo parte no poste da direita e a ponta solta cai faiscando. */}
      <path d="M150 192V112M144 118H156M372 192V108M366 114H378" stroke="#1A1C20" strokeWidth={1.6} />
      <path d={`M-10 128Q70 140 150 118Q260 134 372 114Q430 126 490 116M-10 132Q70 144 150 122Q260 138 372 118${snapped ? '' : 'Q430 130 490 120'}`} fill="none" stroke="#0E1014" strokeWidth={0.5} />
      <Cables />
      <Garland lit={!day} snapped={snapped} burning={burning} />
      {snapped && (
        <g>
          <path d="M490 120Q452 136 440 158M372 118Q382 132 386 166Q387 172 384 176" fill="none" stroke="#0E1014" strokeWidth={0.5} />
          <path className="colony-spark" d="M384 176l-2 2.4M384 176l2.6 1.4M384 176l-0.6 3M440 158l-2.4 1.6M440 158l1 2.6" stroke="#FFE07A" strokeWidth={0.5} />
          <circle className="colony-glow" cx={384} cy={176} r={5} fill="url(#colony-warm)" />
        </g>
      )}
      {/*
        Alto-falantes do aviso de emergência do bairro (bōsai musen) no alto do poste: durante o alarme, a ordem de evacuar
        sai em ondas.
      */}
      <path d="M372 108V102M366 103.4L372 102L378 103.4" stroke="#1A1C20" strokeWidth={0.8} />
      <path d="M368 102.4L362.6 100.4V105.6L368 103.6ZM376 102.4L381.4 100.4V105.6L376 103.6Z" fill="#B8BEC6" stroke="#2A2C30" strokeWidth={0.3} />
      {alarm && [0, 1, 2].map((i) => (
        <path key={i} className="colony-wave" d="M360 99Q357.6 103 360 107M384 99Q386.4 103 384 107" fill="none" stroke="#E8ECF0" strokeWidth={0.5} strokeOpacity={0.7} style={delay(i)} />
      ))}
      {/*
        Placa verde de rota de evacuação (hinan-ro) no poste da esquerda, com o homenzinho correndo para a porta e a
        seta para o abrigo do bairro.
      */}
      <path d="M151 128H163V138H151Z" fill="#1E8A4A" stroke="#F4F4F0" strokeWidth={0.4} />
      <path d="M152.6 129.4H156V134.6H152.6Z" fill="#F4F4F0" />
      <circle cx={158.6} cy={130} r={0.7} fill="#F4F4F0" />
      <path d="M158.4 130.8L157.6 132.6L156.4 133.4M157.6 132.6L158.6 133.8L158.2 134.8M158.2 131.6L160 132.4" fill="none" stroke="#F4F4F0" strokeWidth={0.5} strokeLinecap="round" />
      <text x={157} y={137.4} fontSize={1.9} fill="#F4F4F0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>避難所→</text>
      {/* Isoladores na cruzeta, o transformador pendurado e a placa azul do endereço: 八日町 (Yōkamachi), o bairro. */}
      {[366, 372, 378].map((x) => <path key={x} d={`M${x - 0.8} 113.4h1.6v-1.6h-1.6Z`} fill="#C8C8C0" stroke="#4A4C52" strokeWidth={0.2} />)}
      <path d="M357 122H364V134H357Z" fill="#5A606A" stroke="#1A1C20" strokeWidth={0.5} />
      <path d="M357 125H364M357 131H364" stroke="#3A3E46" strokeWidth={0.6} />
      <path d="M358.6 122V120.6M362.4 122V120.6M358.6 120.6L366 114M362.4 120.6L371 114.4" fill="none" stroke="#2A2C30" strokeWidth={0.5} />
      <path d="M364 128H371.2" stroke="#1A1C20" strokeWidth={1} />
      <path d="M373.4 129H378.4V151H373.4Z" fill="#1E4A8A" stroke="#E8ECF0" strokeWidth={0.3} />
      {['八', '日', '町'].map((ch, k) => (
        <text key={ch} x={375.9} y={134.6 + k * 6.4} fontSize={4} fill="#F4F4F0" textAnchor="middle" fontFamily="'Noto Sans JP', sans-serif" fontWeight={700}>{ch}</text>
      ))}
      <path d="M372 132H373.4M372 148H373.4" stroke="#8A9098" strokeWidth={0.6} />

      {/* Ramais de luz: dos fios da rua até o beiral de cada casa. */}
      <path d="M150 118L172 170M150 118L206 164M150 118L246 172M372 114L338 170M372 114L390 162M372 114L428 171M490 116L474 165" fill="none" stroke="#0E1014" strokeWidth={0.3} />
      {/* Uma fileira de telhados mais ao fundo, entre o casario e o monotrilho, com uma janela acesa aqui e ali. */}
      <path d="M150 172L158 164H196L204 172ZM206 170L214 162H262L270 170ZM300 168L308 160H346L354 168ZM392 172L398 165H440L446 172ZM448 170L456 162H494V170Z" fill="#14161A" stroke="#0A0B0E" strokeWidth={0.4} />
      <path d="M156 172H198V176H156ZM212 170H264V176H212ZM306 168H348V176H306ZM396 172H442V176H396ZM454 170H494V176H454Z" fill="#1C1E22" />
      {[[166, 172.6], [240, 171], [322, 170], [470, 171.4]].map(([x, y]) => <rect key={x} className="colony-lit" x={x} y={y} width={4} height={2.4} fill="#FFC870" fillOpacity={lure ? 0.8 : 0.4} />)}

      {/* As casas que pegaram fogo primeiro já soltam uma coluna alta, que o giro da colônia deita para trás. */}
      {HOUSES.filter(({ burn }) => burn < 0.5 && burning(burn)).map(({ x, wd, h }, i) => <Plume key={x} x={x + wd / 2} top={ROW - h} i={i} />)}

      {/* Casario atrás da rua: telhados de kawara, as janelas acesas, o mekago na vara de algumas casas e o fogo. */}
      {HOUSES.map(({ x, wd, h, burn, pole, sign }, i) => {
        const top = ROW - h
        const fire = burning(burn)
        // Queimando há tempo, o meio do telhado cede.
        const gutted = burning(burn + 0.25)
        const win = { x: x + wd * 0.2, y: top + h * 0.35, wd: wd * 0.3, h: h * 0.32 }
        const door = { x: x + wd * 0.62, y: top + h * 0.3, wd: wd * 0.22, h: h * 0.7 }
        const eave = Array.from({ length: Math.floor((wd + 10) / 3.4) + 1 }, (_, k) => x - 5 + k * 3.4)
        return (
          <g key={x}>
            {pole && <path d={`M${x + wd * 0.7} ${top}L${x + wd * 0.74} ${top - 34}`} stroke="#5A6A3A" strokeWidth={1} />}
            {pole && <ellipse cx={x + wd * 0.74} cy={top - 36} rx={4} ry={3} fill="none" stroke="#8A7A4A" strokeWidth={0.8} strokeDasharray="1.2 0.8" />}
            <path d={`M${x} ${top}H${x + wd}V${ROW}H${x}Z`} fill="url(#colony-plaster)" stroke="#0A0B0E" strokeWidth={0.6} />
            {/* Rodapé de tábuas de cedro queimado (yakisugi) na base da parede. */}
            <path d={`M${x} ${ROW - h * 0.22}H${x + wd}V${ROW}H${x}Z`} fill="#16120E" />
            <path d={Array.from({ length: Math.floor(wd / 3) }, (_, k) => `M${x + 1.5 + k * 3} ${num(ROW - h * 0.22)}V${ROW}`).join('')} stroke="#0A0806" strokeWidth={0.4} />
            {/* Calha (tategoi) descendo do beiral até a valeta. */}
            <path d={`M${x + 1.4} ${top + 1}V${ROW + 2}`} stroke="#3A3C40" strokeWidth={0.8} />
            <path d={`M${x + 0.2} ${top + 1}h2.4l-0.6 1.6h-1.2Z`} fill="#3A3C40" />
            {gutted ? (
              <g>
                {/* Telhado desabado: as duas águas pendem quebradas e as vigas queimadas aparecem contra o fogo. */}
                <path d={`M${x - 5} ${top + 1}L${x + 4} ${top - 9}H${num(x + wd * 0.34)}L${num(x + wd * 0.42)} ${top - 3}L${num(x + wd * 0.36)} ${top + 1}Z`} fill="#141416" stroke="#0A0B0E" strokeWidth={0.6} />
                <path d={`M${x + wd + 5} ${top + 1}L${x + wd - 4} ${top - 9}H${num(x + wd * 0.66)}L${num(x + wd * 0.6)} ${top - 2}L${num(x + wd * 0.66)} ${top + 1}Z`} fill="#141416" stroke="#0A0B0E" strokeWidth={0.6} />
                <path d={`M${num(x + wd * 0.4)} ${top - 4}L${num(x + wd * 0.64)} ${top + 2}M${num(x + wd * 0.44)} ${top + 1}L${num(x + wd * 0.58)} ${top - 7}M${num(x + wd * 0.5)} ${top - 8}V${top + 1}`} stroke="#1A0E08" strokeWidth={1.2} />
                <path d={`M${x} ${top}H${x + wd}V${ROW}H${x}Z`} fill="#050404" fillOpacity={0.45} />
              </g>
            ) : (
              <g>
                <path d={`M${x - 5} ${top + 1}L${x + 4} ${top - 9}H${x + wd - 4}L${x + wd + 5} ${top + 1}Z`} fill="#1A1C22" stroke="#0A0B0E" strokeWidth={0.6} />
                <path d={Array.from({ length: Math.floor(wd / 4) }, (_, k) => `M${x + 2 + k * 4} ${top - 8}L${x + k * 4.1} ${top}`).join('')} stroke="#2C2F36" strokeWidth={0.5} />
                {/* A cumeeira (munagawara) com o onigawara, a telha de ogro que guarda as pontas, e as telhas redondas da beira. */}
                <path d={`M${x + 3} ${top - 9.4}H${x + wd - 3}`} stroke="#0E0F12" strokeWidth={1.8} />
                <path d={`M${x + 1.4} ${top - 8.6}Q${x + 1.4} ${top - 13} ${x + 5} ${top - 12.6}V${top - 8.6}ZM${x + wd - 1.4} ${top - 8.6}Q${x + wd - 1.4} ${top - 13} ${x + wd - 5} ${top - 12.6}V${top - 8.6}Z`} fill="#24272E" stroke="#0A0B0E" strokeWidth={0.4} />
                {eave.map((ex) => <circle key={ex} cx={num(ex)} cy={top + 1.2} r={0.9} fill="#24272E" stroke="#0A0B0E" strokeWidth={0.3} />)}
                {/* Antena de TV (yagi) espetada na cumeeira, como em todo telhado de bairro. */}
                {i % 2 === 0 && (
                  <path d={`M${num(x + wd * 0.3)} ${top - 9.4}V${top - 22}M${num(x + wd * 0.3 - 4)} ${top - 21}H${num(x + wd * 0.3 + 4)}M${num(x + wd * 0.3 - 3)} ${top - 18.6}H${num(x + wd * 0.3 + 3)}M${num(x + wd * 0.3 - 2.2)} ${top - 16.2}H${num(x + wd * 0.3 + 2.2)}`} stroke="#3A3C42" strokeWidth={0.4} />
                )}
              </g>
            )}
            <rect className={fire ? 'colony-burn' : 'colony-lit'} x={win.x} y={win.y} width={win.wd} height={win.h} fill={fire ? '#FF8A2A' : '#FFC870'} opacity={lure || fire ? 0.9 : 0.45} />
            {/* Gente em casa: a sombra de alguém passa atrás do papel da janela. */}
            {!fire && i % 3 === 1 && (
              <path className="colony-shadow" d={`M${num(win.x + win.wd / 2 - 2.4)} ${num(win.y + win.h)}Q${num(win.x + win.wd / 2 - 2.4)} ${num(win.y + win.h - 2.6)} ${num(win.x + win.wd / 2 - 0.8)} ${num(win.y + win.h - 3)}A1.4 1.4 0 1 1 ${num(win.x + win.wd / 2 + 0.8)} ${num(win.y + win.h - 3)}Q${num(win.x + win.wd / 2 + 2.4)} ${num(win.y + win.h - 2.6)} ${num(win.x + win.wd / 2 + 2.4)} ${num(win.y + win.h)}Z`} fill="#2A1A10" fillOpacity={0.55} style={delay(i)} />
            )}
            <path d={Array.from({ length: 5 }, (_, k) => `M${num(win.x + (k * win.wd) / 4)} ${num(win.y)}v${num(win.h)}`).join('')} stroke="#1A1410" strokeWidth={0.5} />
            {/* Porta de correr com o papel aceso, a plaquinha do nome (hyōsatsu) e o vaso na soleira. */}
            <rect x={num(door.x)} y={num(door.y)} width={num(door.wd)} height={num(door.h)} fill={fire ? '#FF8A2A' : '#E8C890'} fillOpacity={fire ? 0.8 : lure ? 0.6 : alarm && i % 2 ? 0.08 : 0.35} />
            <path d={`M${num(door.x)} ${num(door.y)}h${num(door.wd)}v${num(door.h)}h${num(-door.wd)}ZM${num(door.x + door.wd / 2)} ${num(door.y)}v${num(door.h)}M${num(door.x)} ${num(door.y + door.h * 0.36)}h${num(door.wd)}M${num(door.x)} ${num(door.y + door.h * 0.7)}h${num(door.wd)}`} fill="none" stroke="#1A1410" strokeWidth={0.6} />
            <rect x={num(door.x - 2.6)} y={num(door.y + 2)} width={1.6} height={3.6} fill="#C8B898" stroke="#1A1410" strokeWidth={0.2} />
            {sign && (
              <g>
                <path d={`M${num(door.x - 1)} ${num(door.y)}h${num(door.wd / 2 + 0.6)}v${num(door.h * 0.4)}h${num(-door.wd / 2 - 0.6)}ZM${num(door.x + door.wd / 2 + 0.4)} ${num(door.y)}h${num(door.wd / 2 + 0.6)}v${num(door.h * 0.4)}h${num(-door.wd / 2 - 0.6)}Z`} fill={i % 2 ? '#5A2A1E' : '#1E2E4A'} stroke="#0A0B0E" strokeWidth={0.3} />
                <text x={num(door.x + door.wd / 2)} y={num(door.y + door.h * 0.3)} fontSize={num(Math.min(door.h * 0.28, (door.wd + 2) / sign.length))} fill="#E8E2D4" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontWeight={700}>{sign}</text>
              </g>
            )}
            <path d={`M${num(door.x + door.wd + 1)} ${ROW}l0.6 -2.4h2.4l0.6 2.4Z`} fill="#6A3A22" />
            <path d={`M${num(door.x + door.wd + 2.8)} ${ROW - 2.4}q-1.6 -2.4 -0.4 -4.4q0.8 2 0.4 4.4q0.6 -2.8 2.2 -3.6q-0.4 2.4 -2.2 3.6`} fill="#2A4A22" />
            {/* Unidade de fora do ar-condicionado na parede, com a grade do ventilador e o cano que entra na casa. */}
            {i % 3 === 2 && (
              <g>
                <path d={`M${x + 3} ${num(top + h * 0.12)}h7v4.4h-7Z`} fill="#C8CCD0" stroke="#2A2C30" strokeWidth={0.3} />
                <circle cx={x + 5.4} cy={num(top + h * 0.12 + 2.2)} r={1.6} fill="#5A5E66" />
                <path d={`M${x + 3.8} ${num(top + h * 0.12 + 2.2)}h3.2M${x + 5.4} ${num(top + h * 0.12 + 0.6)}v3.2`} stroke="#2A2C30" strokeWidth={0.2} />
                <path d={`M${x + 7.6} ${num(top + h * 0.12 + 0.8)}v2.8M${x + 8.6} ${num(top + h * 0.12 + 0.8)}v2.8`} stroke="#8A9098" strokeWidth={0.3} />
                <path d={`M${x + 10} ${num(top + h * 0.12 + 1)}h1.6V${num(win.y)}`} fill="none" stroke="#E8E2D4" strokeWidth={0.5} />
              </g>
            )}
            {fire && (
              <g>
                {/* Vidro estourado pelo calor e a fuligem subindo da janela até o beiral. */}
                <path d={`M${num(win.x)} ${num(win.y)}L${num(win.x + win.wd)} ${num(win.y)}L${num(win.x + win.wd * 0.8)} ${top + 1}L${num(win.x + win.wd * 0.3)} ${top + 1}Z`} fill="#0A0808" fillOpacity={0.55} />
                <path d={`M${num(win.x + 1)} ${num(win.y + 1)}l2 2.4l-1 2M${num(win.x + win.wd - 1)} ${num(win.y + 1.4)}l-1.6 3l1.4 1.6`} fill="none" stroke="#E8F0FF" strokeWidth={0.4} strokeOpacity={0.7} />
                <circle cx={x + wd / 2} cy={top} r={wd * 0.6} fill="url(#colony-warm)" className="colony-glow" />
                <Flame x={x + wd * 0.4} y={top - 2} k={gutted ? 1.5 : 1.1} i={i} />
                <Flame x={x + wd * 0.7} y={top - 1} k={0.8} i={i + 0.5} />
                {gutted && <Flame x={x + wd * 0.2} y={top} k={0.7} i={i + 0.3} />}
                <Column x={x + wd * 0.5} y={top - 18} />
              </g>
            )}
          </g>
        )
      })}
      <HouseLight lure={lure} burning={burning} />
      <WindowFolk lure={lure} alarm={alarm} burning={burning} />
      <HouseFrame lure={lure} burning={burning} />
      <RoofTops burning={burning} />
      <HouseStains burning={burning} />
      <Sudare lure={lure} burning={burning} />
      {/*
        Nos postes, os grampos de subir (ashiba bolt) alternados dos dois lados e, no da esquerda, a plaquinha com o
        número do poste.
      */}
      <path d="M149.2 158.4h-1.6M150.8 154h1.6M149.2 141h-1.6M372.8 126h1.6M371.2 122h-1.6M372.8 118h1.6" stroke="#2A2C30" strokeWidth={0.6} />
      <path d="M148.6 144.4H151.4V149H148.6Z" fill="#E8E4D8" stroke="#2A2C30" strokeWidth={0.2} />
      <text x={150} y={147} fontSize={1.3} fill="#1A1A1A" textAnchor="middle" fontFamily="monospace">07</text>
      <path d="M148.8 148.2H151.2" stroke="#1A1A1A" strokeWidth={0.2} />
      <PoleAds />
      {/* No poste da esquerda, o transformador de tambor com as chaves-fusível e o feixe de descidas. */}
      <path d="M143 121H148.6V131H143Z" fill="#6A707A" stroke="#1A1C20" strokeWidth={0.4} />
      <path d="M143 123.4H148.6M143 128.4H148.6" stroke="#4A505A" strokeWidth={0.5} />
      <path d="M143.6 121.6V130.4" stroke="#9AA0AA" strokeWidth={0.3} strokeOpacity={0.6} />
      <path d="M148.6 126H150M144.4 121V119.6M147.2 121V119.6M144.4 119.6L145 118M147.2 119.6L147.8 118" fill="none" stroke="#2A2C30" strokeWidth={0.4} />
      <path d="M140.8 117.4h1.2v2.4h-1.2ZM152.2 117.4h1.2v2.4h-1.2Z" fill="#C8C8C0" stroke="#4A4C52" strokeWidth={0.2} />
    </g>
  )
}
