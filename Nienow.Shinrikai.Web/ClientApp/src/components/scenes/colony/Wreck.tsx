import type { CSSProperties } from 'react'
import { blob, noise, num } from '../../battle/art'
import { BOTTOM, CURB, delay, HOUSES, LANTERNS, ROW, V, type Scene } from './layout'

/*
 * O que a luta deixa no chão e o que a chuva ainda escorre: as telhas que o tremor derruba, os cacos que brilham, a
 * viga em brasa, a cinza que cai junto com as fagulhas, a água do hidrante correndo pela sarjeta e as gotas dos beirais.
 * Tudo fica parado, menos as gotas, a cinza e o brilho dos cacos, que só mexem em opacidade e translação.
 */

// Telhas caídas: x, y, giro, a partir de que fase caem e se racharam ao bater.
const TILES: [number, number, number, number, boolean][] = [
  [22, 217.4, -14, 1, false], [38, 219.6, 22, 1, true], [61, 216.8, 4, 2, true], [74, 222.4, -30, 2, false],
  [96, 218.6, 38, 1, true], [118, 224.2, -8, 3, false], [133, 217.2, 12, 2, false], [104, 229.6, 64, 3, true],
  [12, 226.6, -44, 3, true], [150, 221.4, -20, 2, true], [168, 227.8, 16, 3, false], [52, 231.4, 70, 3, false],
]
const TILE = 'M-2.6 -0.6Q0 -2.2 2.6 -0.6L2.2 1.2Q0 -0.2 -2.2 1.2Z'
const HALF = 'M-2.6 -0.6Q-1 -1.8 0.2 -1.6L-0.4 0.2L0.4 0.6Q-1 0.4 -2.2 1.2Z'

function FallenTiles({ s }: { s: number }) {
  return (
    <g>
      {TILES.filter(([, , , from]) => s >= from).map(([x, y, rot, , cracked]) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${rot})`}>
          <ellipse cx={0.3} cy={1.4} rx={3} ry={0.7} fill="#000000" fillOpacity={0.35} />
          {cracked ? (
            <>
              <path d={HALF} fill="#2A2D34" stroke="#0A0B0E" strokeWidth={0.3} />
              <path d={HALF} transform="translate(3.4 0.8) rotate(160)" fill="#2A2D34" stroke="#0A0B0E" strokeWidth={0.3} />
              <path d="M-0.4 0.2L0.6 -0.4" stroke="#6A6E78" strokeWidth={0.2} />
            </>
          ) : (
            <path d={TILE} fill="#2A2D34" stroke="#0A0B0E" strokeWidth={0.3} />
          )}
          <path d="M-2 -0.7Q0 -1.8 2 -0.7" fill="none" stroke="#6A7080" strokeWidth={0.25} strokeOpacity={0.7} />
        </g>
      ))}
      {/* Pó de barro do assentamento e lascas miúdas em volta de onde caíram. */}
      {s >= 2 && <path d={TILES.filter(([, , , from]) => s >= from).map(([x, y], i) => `M${num(x + (noise(i) - 0.5) * 8)} ${num(y + 1 + noise(i + 40) * 2)}h0.6l-0.3 0.5Z`).join('')} fill="#3A3C42" />}
    </g>
  )
}

// Cacos das janelas estouradas do casario: alguns pegam a luz e piscam.
const GLINTS: [number, number][] = [[246, 205.6], [254, 210.2], [331, 207.2], [380, 204.4], [459, 206.2], [300, 221], [352, 226.4]]
function Glints() {
  return (
    <g>
      <path d="M298 221l2.4 -1.2l0.6 1.6ZM306 223.4l1.4 0.4l-0.8 1.2ZM350 226l1.8 -1l0.4 1.4ZM344 229.4l1.2 0.2l-0.6 1ZM268 219.6l1.6 -0.6l0.2 1.2Z" fill="#D8E4F0" fillOpacity={0.5} />
      {GLINTS.map(([x, y], i) => (
        <path key={i} className="colony-glint" d={`M${x} ${y - 1.6}L${x + 0.3} ${y - 0.3}L${x + 1.6} ${y}L${x + 0.3} ${y + 0.3}L${x} ${y + 1.6}L${x - 0.3} ${y + 0.3}L${x - 1.6} ${y}L${x - 0.3} ${y - 0.3}Z`} fill="#FFFFFF" style={delay(i * 0.7)} />
      ))}
    </g>
  )
}

/** A viga da casa que queima (a de 370) despencou atravessada na calçada, ainda em brasa nas rachaduras. */
function Beam() {
  return (
    <g>
      <ellipse cx={384} cy={211.6} rx={14} ry={1.4} fill="#000000" fillOpacity={0.4} />
      <g transform="translate(384 207.6) rotate(-16)">
        <path d="M-15 -2.2H15L14.4 2.2H-14.6Z" fill="#1A1210" stroke="#050302" strokeWidth={0.4} />
        <path d="M-15 -2.2L-16.4 -3.4L-15.6 -0.4L-17 0.4L-14.6 2.2" fill="#2A1A12" stroke="#050302" strokeWidth={0.3} />
        <path d="M-12 -1.2L-8 0.4L-5 -0.8M-1 1L3 -0.6L6 0.8M9 -1L12.6 0.6" fill="none" stroke="#FF7A1E" strokeWidth={0.5} className="colony-burn" />
        <path d="M-14 -2.2H14" stroke="#3A2A20" strokeWidth={0.4} />
        <path d="M-10 -2.2v4.4M-3 -2.2v4.4M5 -2.2v4.4M11 -2.2v4.4" stroke="#0A0604" strokeWidth={0.3} />
        <path d="M14.4 -2L16 -4.4L15.4 -1L17.4 -2.6L15.2 1" fill="#2A1A12" stroke="#050302" strokeWidth={0.3} />
      </g>
      <ellipse cx={384} cy={208} rx={16} ry={5} fill="url(#colony-warm)" fillOpacity={0.35} />
      {[0, 1].map((i) => <circle key={i} className="colony-puff" cx={378 + i * 10} cy={204} r={1.8} fill="url(#colony-smoke)" style={delay(i * 1.4)} />)}
    </g>
  )
}

// Cinza que cai do casario em chamas, mais lenta e mais clara que as fagulhas.
const ASH = Array.from({ length: 26 }, (_, i) => ({ x: 150 + noise(i + 60) * 330, y: 110 + noise(i + 90) * 80, r: 0.3 + noise(i + 120) * 0.4, i }))
function Ash() {
  return (
    <g>
      {ASH.map(({ x, y, r, i }) => <ellipse key={i} className="colony-ash" cx={num(x)} cy={num(y)} rx={num(r * 1.6)} ry={num(r)} fill="#A8A4A0" style={delay(i % 9)} />)}
    </g>
  )
}

/** A água do hidrante aberto desce pela sarjeta até a grelha de 268, com a lâmina que espelha o céu. */
function Runoff() {
  return (
    <g>
      <path d={`M240 ${CURB + 1.2}Q252 ${CURB + 2.6} 268 ${CURB + 2.2}L268 ${CURB + 3.6}Q252 ${CURB + 4.2} 240 ${CURB + 2.6}Z`} fill="#6A7A90" fillOpacity={0.45} />
      <path d={`M243 ${CURB + 2}Q254 ${CURB + 3} 266 ${CURB + 2.8}`} fill="none" stroke="#D8E8F8" strokeWidth={0.3} strokeOpacity={0.7} className="colony-ripple" />
      <path d={`M264 ${CURB + 2.4}Q268 ${CURB + 4.6} 272 ${CURB + 2.6}`} fill="none" stroke="#D8E8F8" strokeWidth={0.3} strokeOpacity={0.5} />
    </g>
  )
}

/*
 * Gotas dos beirais: a chuva que passou ainda escorre das telhas da loja e do casario. Cada gota cai do beiral até o
 * chão (--d) e no mesmo compasso abre um respingo onde bate.
 */
const SHOP_DRIPS = [3, 7, 12, 16, 20, 24].map((k, i) => ({ x: -10 + k * 6.4, y: 124, d: 89, i }))
const HOUSE_DRIPS = HOUSES.flatMap(({ x, wd, h, burn }, k) => [0.24, 0.7].map((u, j) => ({ x: num(x + wd * u), y: ROW - h - 1, d: h + 20, burn, i: 6 + k * 2 + j })))
function Drips({ burning }: { burning: (from: number) => boolean }) {
  return (
    <g>
      {[...SHOP_DRIPS.map((d) => ({ ...d, burn: 0.75 })), ...HOUSE_DRIPS].filter(({ burn }) => !burning(burn)).map(({ x, y, d, i }) => (
        <g key={i} style={{ ...delay(i * 0.37), '--d': `${d}px` } as CSSProperties}>
          <ellipse className="colony-drip" cx={x} cy={y} rx={0.35} ry={0.6} fill="#C8DCF0" />
          <ellipse className="colony-drop-ring" cx={x} cy={y + d} rx={1.6} ry={0.4} fill="none" stroke="#C8DCF0" strokeWidth={0.25} />
        </g>
      ))}
    </g>
  )
}

/** Sombras de contato dos objetos da calçada: dão peso a tudo o que encosta no chão, de noite e de dia. */
const CONTACT: [number, number, number][] = [[171, 213.8, 9], [248, 213, 5.4], [187, 213, 7.4], [217, 212, 15], [392, 213, 13], [470, 213.4, 4], [239.4, 213, 2.4], [147.5, 214.4, 13], [40, 216, 17]]
function Contact() {
  return (
    <g>
      {CONTACT.map(([x, y, rx]) => <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={rx} ry={1.2} fill="url(#colony-contact)" />)}
    </g>
  )
}

/** De dia o sol cai do alto, de frente: acende a crista dos telhados e o alto das coisas. */
function Sunlit() {
  return (
    <g className="colony-day" fill="none" stroke="#FFF2D0" strokeLinecap="round">
      <path d="M-10 14.4L150 22.4M-10 102.4L148 110.4" strokeWidth={0.8} strokeOpacity={0.55} />
      <path d="M140 24.4L148 26.8" strokeWidth={0.5} strokeOpacity={0.5} />
      <path d={HOUSES.map(({ x, wd, h }) => `M${x + 1} ${ROW - h - 6}H${x + wd - 1}`).join('')} strokeWidth={0.6} strokeOpacity={0.4} />
      <path d="M163.8 186.2H178.2M201.4 177.2H232.6M244 198.4Q248 196.6 252 198.4" strokeWidth={0.5} strokeOpacity={0.6} />
      <path d="M-10 132H162" strokeWidth={0.4} strokeOpacity={0.25} />
      {/* O alto das folhas do noren, do kanban e de cada lanterna do varal, e o orvalho que brilha nas telhas. */}
      <path d="M84 138.4H107M109 138.4H132M32 36.4H108" strokeWidth={0.5} strokeOpacity={0.5} />
      <path d={LANTERNS.map(({ p: [x, y] }) => `M${num(x - 1.1)} ${num(y + 2.2)}Q${num(x)} ${num(y + 1.4)} ${num(x + 1.1)} ${num(y + 2.2)}`).join('')} strokeWidth={0.3} strokeOpacity={0.7} />
      <path d={Array.from({ length: 24 }, (_, k) => `M${num(-6 + noise(k + 800) * 160)} ${num(104 + noise(k + 830) * 16)}h0.2`).join('')} stroke="#FFFFFF" strokeWidth={0.5} strokeOpacity={0.8} />
    </g>
  )
}

/** De noite, o céu frio corre em brilho pelas fileiras molhadas do telhado da loja. */
function WetRoof() {
  return (
    <g className="colony-night" fill="none" stroke="#9AB0D8" strokeWidth={0.3}>
      <path d="M-8 105.4L146 113.2M-8 110.4L150 118M-8 115.4L154 122.2M-8 120L158 126.2" strokeOpacity={0.18} />
      <path d="M-8 18.6L152 26.4M-8 23.4L156 30.6" strokeOpacity={0.14} />
      <path d="M30 106.8L58 108.4M96 115.8L118 117M14 119.4L40 120.4" stroke="#C8D8F0" strokeWidth={0.5} strokeOpacity={0.3} />
    </g>
  )
}

/** Marcas de pneu no asfalto molhado: o caminhão de bombeiros e o kei passaram arrastando a água da poça. */
function Tracks() {
  return (
    <g fill="none" stroke="#FFFFFF" strokeOpacity={0.05} strokeWidth={2.2}>
      <path d="M490 230Q420 228 360 232T220 236M490 238Q420 236 360 240T220 244" />
      <path d="M260 226Q200 224 150 228T60 230" strokeOpacity={0.04} />
    </g>
  )
}

/*
 * Neblina rasteira: na noite calma, um véu frio colado ao asfalto molhado; de manhã, o vapor morno que o sol tira do chão
 * encharcado pela mangueira. As duas derivam devagar.
 */
const FOG = [blob([90, 218], 70, 5, 3, 0.4), blob([250, 222], 90, 6, 7, 0.4), blob([420, 216], 80, 5, 11, 0.4)]
function Fog({ day }: { day: boolean }) {
  return (
    <g className="colony-drift">
      {FOG.map((d, i) => <path key={i} d={d} fill={day ? '#F4EEE2' : '#9AAAC8'} fillOpacity={day ? 0.16 : 0.09} />)}
    </g>
  )
}

/** O varal aceso se repete no asfalto molhado em riscos vermelhos e creme, partidos pelas poças. */
function LanternStreaks({ snapped }: { snapped: boolean }) {
  return (
    <g>
      {LANTERNS.filter(({ k }) => !snapped || k === 0).map(({ p: [x], k, i }) => (
        <path key={`${k} ${i}`} d={`M${num(x - 0.5)} ${CURB + 8}h1v1.6h-1ZM${num(x - 0.4)} ${CURB + 10.4}h0.8v1.4h-0.8ZM${num(x - 0.3)} ${CURB + 12.6}h0.6v1h-0.6Z`} fill={i % 2 ? '#FFF0C8' : '#FF5A3A'} fillOpacity={0.22} />
      ))}
    </g>
  )
}

/** Lanternas do varal que caíram na rua e foram pisadas: o papel rasgado e o aro amassado. */
function Trampled() {
  return (
    <g stroke="#2A0E08" strokeWidth={0.25}>
      <path d="M318 229.4Q321 227.6 324 229.2Q322 230.8 318 229.4Z" fill="#B8281E" />
      <path d="M319 229l1.4 0.6l1 -0.8l1.4 0.6" fill="none" stroke="#4A1008" />
      <path d="M338 233.6Q341.4 232 344.2 233.8L343 235Q340.6 234.4 338 233.6Z" fill="#E8DCC0" />
      <path d="M339.4 233.4l1.2 1l1.2 -0.8M342.6 233.2v1.4" fill="none" stroke="#8A7A60" />
      <path d="M356 227.2Q358 226 360.4 227.4Q358.6 228.6 356 227.2Z" fill="#B8281E" />
      <path d="M357.6 226.6v1.2M359 226.8l-0.4 1" stroke="#1A1410" />
    </g>
  )
}

/*
 * Onde os pés do mecha caíram: o asfalto afunda numa bacia rasa, as placas se erguem quebradas em volta da borda com a
 * aresta clara virada para cima, e a água da rua escorre para o fundo; a cada fase o buraco junta mais caliça.
 */
const IMPACTS: [number, number][] = [[282, 226], [346, 228]]
const PLATES = [[-9, -1.4, -14], [7.4, -1.8, 18], [-6, 2.2, 10], [9.6, 1.8, -12], [0.6, -2.6, 4]]
function Impacts({ wet }: { wet: boolean }) {
  return (
    <g>
      {IMPACTS.map(([x, y], i) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={11} ry={2.6} fill="#050607" fillOpacity={0.35} />
          <ellipse cx={x} cy={y + 0.3} rx={7} ry={1.6} fill="#0A0B0E" fillOpacity={0.5} />
          {wet && <ellipse cx={x + 0.6} cy={y + 0.6} rx={5} ry={0.9} fill="#3A4A60" fillOpacity={0.6} />}
          {wet && <path d={`M${x - 3} ${y + 0.4}h4`} stroke="#C8DCF0" strokeWidth={0.25} strokeOpacity={0.6} />}
          <path d={`M${x - 11} ${y}Q${x} ${y - 3.4} ${x + 11} ${y}`} fill="none" stroke="#5A5E68" strokeWidth={0.35} strokeOpacity={0.6} />
          {PLATES.map(([dx, dy, rot], k) => (
            <g key={k} transform={`translate(${x + dx} ${y + dy}) rotate(${rot + i * 7})`}>
              <path d="M-2.6 0L-1.4 -1.6L2.2 -1.2L2.8 0.4L0 1Z" fill="#24262C" stroke="#0A0B0E" strokeWidth={0.25} />
              <path d="M-1.4 -1.6L2.2 -1.2" stroke="#6A6E78" strokeWidth={0.3} />
            </g>
          ))}
          <path d={Array.from({ length: 9 }, (_, k) => `M${num(x - 14 + noise(k + i * 20) * 28)} ${num(y - 1 + noise(k + i * 20 + 9) * 4)}h0.7l-0.3 0.5Z`).join('')} fill="#3A3C44" />
        </g>
      ))}
    </g>
  )
}

/*
 * De manhã a luz entra pela tampa do fundo, atrás da rua: cada coisa de pé deita uma sombra comprida na direção de quem
 * olha, abrindo um pouco para fora do eixo, que atravessa a calçada e o asfalto.
 */
const SHADOWS: [number, number, number][] = [[150, ROW, 1.2], [372, ROW, 1.2], [470, 213, 0.9], [194, 214, 1.4], [171, 213, 7.4], [217, 210, 13], [248, 212.4, 4], [187, 212.4, 5], [422, ROW, 1.4], [450, ROW, 1.4], [424, 212.6, 4]]
const shadow = ([x, y, w]: [number, number, number]) => {
  const dx = (x - V[0]) * 0.14
  return `M${x - w} ${y}L${x + w} ${y}L${num(x + w * 0.8 + dx)} ${BOTTOM}L${num(x - w * 0.8 + dx)} ${BOTTOM}Z`
}
function MorningShadows() {
  return (
    <g className="colony-day">
      <path d={SHADOWS.map(shadow).join('')} fill="#2A3040" fillOpacity={0.16} />
      <path d={`M-10 ${CURB}H162V${CURB + 5}Q80 ${CURB + 7} -10 ${CURB + 4}Z`} fill="#2A3040" fillOpacity={0.14} />
    </g>
  )
}

/*
 * Halos na névoa da noite: cada luz forte (os sinos do poste, a máquina, a lanterna vermelha do yatai, o chōchin da loja)
 * se abre num disco largo e fraco no ar úmido.
 */
const BLOOMS: [number, number, number, string][] = [[462.6, 169, 18, '#FFD890'], [477.4, 169, 18, '#FFD890'], [171, 196, 16, '#CFE6FF'], [232.4, 186, 12, '#FF6A4A'], [72, 139, 22, '#FFC070']]
function Blooms({ lamp }: { lamp: boolean }) {
  return (
    <g className="colony-night">
      {BLOOMS.filter((_, k) => lamp || k !== 0).map(([x, y, r, color]) => <circle key={x} cx={x} cy={y} r={r} fill={color} fillOpacity={0.05} />)}
      {BLOOMS.filter((_, k) => lamp || k !== 0).map(([x, y, r, color]) => <circle key={x} cx={x} cy={y} r={r * 0.5} fill={color} fillOpacity={0.06} />)}
    </g>
  )
}

/*
 * Papéis que a rajada do mecha arranca dos murais e das portas e arrasta pela rua: panfletos e um jornal aberto, rodando
 * baixo, de leste para oeste, contra o giro da colônia.
 */
const FLYERS = Array.from({ length: 7 }, (_, i) => ({ x: 300 + noise(i + 400) * 180, y: 206 + noise(i + 430) * 30, k: 0.7 + noise(i + 460) * 0.6, i }))
function Flyers() {
  return (
    <g>
      {FLYERS.map(({ x, y, k, i }) => (
        <g key={i} className="colony-flyer" style={delay(i * 0.9)}>
          <g transform={`translate(${num(x)} ${num(y)}) scale(${num(k)})`}>
            <path d={i % 3 ? 'M-1.6 -1.1L1.6 -1.4L1.8 1.1L-1.4 1.4Z' : 'M-2.6 -1.2L0 -1.8L2.6 -1.2L2.4 1.2L0 1.6L-2.4 1.2Z'} fill={i % 3 ? '#F4F0E4' : '#DCD6C4'} stroke="#6A6458" strokeWidth={0.15} />
            <path d={i % 3 ? 'M-1 -0.4h2M-1 0.3h1.6' : 'M0 -1.8V1.6M-2 -0.4h1.6M0.4 -0.6h1.8M-2 0.4h1.4'} stroke="#4A463E" strokeWidth={0.2} />
            {i % 3 === 1 && <path d="M-1 -1h0.8v0.5h-0.8Z" fill="#C8281E" />}
          </g>
        </g>
      ))}
    </g>
  )
}

/** Fumaça rasteira do casario em chamas, escorrendo pela rua por baixo dos beirais. */
const SMOKE = [blob([200, 206], 40, 5, 21, 0.4), blob([330, 204], 50, 6, 25, 0.4), blob([440, 208], 36, 5, 29, 0.4)]
function GroundSmoke() {
  return (
    <g className="colony-drift">
      {SMOKE.map((d, i) => <path key={i} d={d} fill="#2A2424" fillOpacity={0.22} />)}
      <path d={SMOKE[1]} transform="translate(0 3)" fill="#FF7A2A" fillOpacity={0.05} />
    </g>
  )
}

/** Brasas que caíram do casario e ainda pulsam no asfalto molhado. */
const CINDERS = Array.from({ length: 18 }, (_, i) => ({ x: 160 + noise(i + 600) * 320, y: CURB + 1 + noise(i + 640) * 26, r: 0.25 + noise(i + 680) * 0.35, i }))
function Cinders() {
  return (
    <g fill="#FF9A3A">
      {CINDERS.map(({ x, y, r, i }) => <circle key={i} className="colony-cinder" cx={num(x)} cy={num(y)} r={num(r)} style={delay(i % 7)} />)}
    </g>
  )
}

/** De noite o varal aceso deita uma faixa morna no telhado das casas logo abaixo. */
function GarlandWash({ snapped }: { snapped: boolean }) {
  return (
    <g className="colony-night">
      {LANTERNS.filter(({ k }) => !snapped || k === 0).map(({ p: [x, y], k, i }) => (
        <ellipse key={`${k} ${i}`} cx={num(x)} cy={num(Math.max(y + 14, 156))} rx={6} ry={1.2} fill="url(#colony-warm)" fillOpacity={0.2} />
      ))}
    </g>
  )
}

/*
 * Luzes pequenas que acendem o que está perto: os bulbos dos holofotes do kanban, o vapor do caldo do oden aquecido pela
 * lâmpada do yatai e a borda do dosojin virada para a máquina de bebidas, que a pega em azul-frio.
 */
function SmallLights({ kanban, oden }: { kanban: boolean; oden: boolean }) {
  return (
    <g className="colony-night">
      {kanban && <circle cx={52} cy={34.6} r={2.6} fill="url(#colony-warm)" fillOpacity={0.7} />}
      {kanban && <circle cx={88} cy={35.4} r={2.6} fill="url(#colony-warm)" fillOpacity={0.7} />}
      {oden && <ellipse cx={216} cy={186} rx={7} ry={5} fill="url(#colony-warm)" fillOpacity={0.3} />}
      <path d="M191.6 210V201.4Q191.6 197.2 187.6 196.8" fill="none" stroke="#9AC8F0" strokeWidth={0.4} strokeOpacity={0.5} />
      <path d="M193.4 212.2L192.6 210" stroke="#9AC8F0" strokeWidth={0.3} strokeOpacity={0.4} />
      <ellipse cx={180} cy={207} rx={6} ry={4} fill="#CFE6FF" fillOpacity={0.06} />
    </g>
  )
}

export function Wreck({ c: { s, lure, day, burning, snapped } }: { c: Scene }) {
  return (
    <g>
      <Contact />
      <WetRoof />
      <Sunlit />
      {!lure && s >= 2 && <Tracks />}
      {!lure && s >= 2 && <Impacts wet={s >= 3} />}
      <MorningShadows />
      {!day && <LanternStreaks snapped={snapped} />}
      <GarlandWash snapped={snapped} />
      {!lure && s >= 3 && <Trampled />}
      {!lure && s >= 2 && s < 4 && <Runoff />}
      {!lure && s >= 1 && <FallenTiles s={s} />}
      {burning(0.6) && <Glints />}
      {burning(0.6) && <Beam />}
      <Drips burning={burning} />
      {burning(0.6) && <Ash />}
      {burning(0.6) && <Cinders />}
      {burning(0.45) && !day && <GroundSmoke />}
      {!lure && s >= 1 && s < 4 && <Flyers />}
      {(lure || day) && <Fog day={day} />}
      <Blooms lamp={!burning(0.7)} />
      <SmallLights kanban={!burning(0.75)} oden={lure} />
    </g>
  )
}
