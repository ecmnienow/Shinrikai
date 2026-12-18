import { type CSSProperties } from 'react'
import { add, blob, noise, num, polar, pt, shade, STILL, useDef, type Pt } from '../battle/art'

/**
 * Cenário da Hone-onna (lenda em lore.ts): o jardim da casa de Hagiwara Shinzaburō em Nezu, na noite de Obon, visto do
 * lado do aluno. À esquerda a casa (a varanda, o shōji aceso, o altar dos mortos, a lanterna de Gifu e o fūrin); no meio o
 * jardim (as pedras do caminho, a bacia de pedra, a lanterna de pedra, o pinheiro, as ervas de outono e a cerca de bambu
 * com as ipomeias); à direita a cerca viva com o portão de varas e o fogo de boas-vindas, a criada Oyone e a cerca de
 * tábuas por onde o Tomozō espia; ao fundo o muro de taipa, os telhados de Edo, a torre de vigia de incêndio, a colina de
 * Yanaka com o pagode e as lanternas do cemitério, e o céu da décima terceira noite com a Via Láctea. A cada faixa o vento
 * cresce, as nuvens fecham a lua e as luzes se apagam; derrotada ela, amanhece. Na revelação as ofuda aparecem nas
 * portas e o Tomozō cai para trás.
 */

// Posições sorteadas arredondadas a um décimo, para o SVG não carregar quinze casas.
const tenth = (v: number) => Math.round(v * 10) / 10

// Halo de luz macio em volta de uma chama, que pulsa (a pulsação mexe na opacidade do círculo, a força fica no degradê).
function Glow({ id, at: [x, y], r, color, strength }: { id: string; at: Pt; r: number; color: string; strength: number }) {
  const def = useDef()
  return (
    <g>
      <radialGradient id={def.id(id)}>
        <stop offset="0" stopColor={color} stopOpacity={strength} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
      <circle className="nezu-glow" cx={x} cy={y} r={r} fill={def.url(id)} />
    </g>
  )
}

// Céu por faixa (topo, meio, horizonte): a noite clara de lua, que escurece e fecha; na derrota, o amanhecer.
const SKY = [
  ['#081430', '#14284A', '#2A3E5E'],
  ['#08122A', '#122444', '#243656'],
  ['#070F22', '#0E1C36', '#1C2C46'],
  ['#060B1A', '#0A1428', '#142034'],
  ['#2C3A62', '#8A7A92', '#F0B888'],
]
// Vento por faixa, de quase parado (isca) à ventania (25%) e de volta à calma ao amanhecer.
const WIND = [0.4, 0.6, 0.8, 1, 0.2]
const DAWN = 4

// Estrelas fixas (x, y, raio, atraso do cintilar), mais densas ao longo da Via Láctea que cruza o céu em diagonal.
const STARS = Array.from({ length: 90 }, (_, k): [number, number, number, number] => {
  const band = k % 3 === 0
  const u = noise(k + 3001)
  const x = band ? 80 + u * 520 : noise(k + 3011) * 680
  const y = band ? 20 + (x - 80) * 0.16 + (noise(k + 3021) - 0.5) * 26 : noise(k + 3031) * 150
  return [tenth(x), tenth(y), tenth(0.3 + noise(k + 3041) * 0.6), tenth(noise(k + 3051) * 4)]
})
const MILKY = [
  'M40 0C120 20 220 36 320 52C420 68 520 92 680 120V150C540 120 420 96 320 82C220 66 120 46 40 28Z',
  'M120 14C200 30 280 42 360 58C440 72 520 90 600 108L598 118C520 102 440 86 360 70C280 56 200 42 120 26Z',
]
// Faixas escuras de poeira que cortam a Via Láctea.
const RIFTS = ['M180 34C220 40 260 50 300 54C280 60 240 54 200 46Z', 'M420 80C450 86 480 92 510 100C490 104 460 98 430 90Z']

function Sky({ s, lure }: { s: number; lure: boolean }) {
  const def = useDef()
  const [top, mid, low] = SKY[s]
  const dawn = s === DAWN
  return (
    <g>
      <linearGradient id={def.id('nezu-sky')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset=".55" stopColor={mid} />
        <stop offset="1" stopColor={low} />
      </linearGradient>
      <linearGradient id={def.id('nezu-milky')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#C8D4F0" stopOpacity={0} />
        <stop offset=".5" stopColor="#C8D4F0" stopOpacity={0.1} />
        <stop offset="1" stopColor="#C8D4F0" stopOpacity={0} />
      </linearGradient>
      <rect width="680" height="240" fill={def.url('nezu-sky')} />
      {!dawn && (
        <g opacity={lure ? 1 : 1 - s * 0.22}>
          {MILKY.map((d) => <path key={d} d={d} fill={def.url('nezu-milky')} />)}
          {RIFTS.map((d) => <path key={d} d={d} fill={top} opacity={0.5} />)}
        </g>
      )}
      <g opacity={dawn ? 0.15 : lure ? 1 : 1 - s * 0.2}>
        {STARS.map(([x, y, r, delay]) => (
          <circle key={`${x} ${y}`} className="nezu-star" cx={x} cy={y} r={r} fill="#F4F0E0" style={{ animationDelay: `${delay}s` } as CSSProperties} />
        ))}
      </g>
      {/* Tanabata acabou de passar: Vega e Altair, mais brilhantes, dos dois lados do rio do céu. */}
      {!dawn && [[248, 22], [452, 118]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="3" fill="#E8F0FF" opacity={0.18} />
          <circle cx={x} cy={y} r="1" fill="#FFFFFF" />
          <path d={`M${x - 3} ${y}H${x + 3}M${x} ${y - 3}V${y + 3}`} stroke="#FFFFFF" strokeWidth={0.2} opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

/**
 * A lua da décima terceira noite do sétimo mês (a noite em que Otsuyu volta no Botan-dōrō): quase cheia, falta uma lasca
 * do lado esquerdo; os mares escuros, o halo de umidade do verão e, a cada faixa, a lua que avermelha e afunda no céu. Ao
 * amanhecer ela empalidece no oeste.
 */
const MOON: Pt = [92, 52]
const MARIA: [number, number, number, number][] = [[-3, -4, 4, 3], [3, -2, 3, 4], [-1, 4, 5, 2.4], [5, 4, 2, 1.6], [-6, 1, 2.2, 3]]
const MOON_TINT = ['#F8F2DC', '#F4EAD0', '#ECDCC0', '#E4C8A8', '#F0EEE8']

function Moon({ s, lure }: { s: number; lure: boolean }) {
  const def = useDef()
  const c = MOON_TINT[lure ? 0 : s]
  const [x, y] = s === DAWN ? [60, 96] : MOON
  return (
    <g opacity={s === DAWN ? 0.45 : 1}>
      <radialGradient id={def.id('nezu-moon-halo')}>
        <stop offset=".3" stopColor={c} stopOpacity={0.35} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </radialGradient>
      <circle className="nezu-halo" cx={x} cy={y} r="46" fill={def.url('nezu-moon-halo')} />
      <circle cx={x} cy={y} r="14" fill={c} />
      {MARIA.map(([dx, dy, rx, ry], k) => <ellipse key={k} cx={x + dx} cy={y + dy} rx={rx} ry={ry} fill={shade(c, 0.82)} opacity={0.55} />)}
      <circle cx={x + 2} cy={y + 8} r="1.2" fill="#FFFFFF" opacity={0.5} />
      {/* A lasca que falta para a lua cheia: a sombra do lado de cá. */}
      <path d={`M${x - 14} ${y}A14 14 0 0 1 ${x} ${y - 14}A11 14 0 0 0 ${x} ${y + 14}A14 14 0 0 1 ${x - 14} ${y}Z`} fill={SKY[s][1]} opacity={0.45} />
    </g>
  )
}

/**
 * Nuvens que correm com o vento e fecham o céu a cada faixa: a borda prateada pela lua, o corpo escuro. A partir de 50%
 * uma delas cobre a lua; ao amanhecer ficam rosadas.
 */
const CLOUDS: [Pt, number, number, number][] = [
  [[200, 40], 60, 10, 0], [[520, 30], 80, 12, 1], [[96, 58], 50, 9, 2], [[380, 70], 70, 9, 3], [[620, 80], 54, 8, 3], [[260, 92], 66, 8, 4],
]

function Clouds({ s, lure }: { s: number; lure: boolean }) {
  const count = lure ? 1 : [2, 3, 4, 6, 3][s]
  const dawn = s === DAWN
  return (
    <g>
      {CLOUDS.slice(0, count).map(([[x, y], rx, ry, seed], k) => (
        <g key={k} className="nezu-cloud" style={{ '--drift': `${num(-20 - WIND[s] * 40)}px`, animationDuration: `${num(40 - WIND[s] * 20 + k * 6)}s` } as CSSProperties}>
          <path d={blob([x, y], rx, ry, 3101 + seed * 7, 0.35)} fill={dawn ? '#D8A0A0' : '#1A2234'} opacity={dawn ? 0.55 : 0.92} />
          <path d={blob([x, y - ry * 0.3], rx * 0.7, ry * 0.5, 3111 + seed * 7, 0.4)} fill={dawn ? '#F0C0A8' : '#24304A'} opacity={0.8} />
          {/* A borda acesa pela lua, só do lado dela. */}
          <path d={`M${x - rx * 0.9} ${y - ry * 0.2}C${x - rx * 0.6} ${y - ry * 1.1} ${x - rx * 0.1} ${y - ry * 1.2} ${x + rx * 0.3} ${y - ry * 0.9}`} fill="none" stroke={dawn ? '#FFE0C0' : '#B8C4D8'} strokeWidth={0.8} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

// Morcegos (kōmori) cruzando a frente da lua, que voam em zigue-zague; um a mais por faixa até 50%.
const BATS: [number, number, number][] = [[0, 2.6, 0], [1, 3.4, 1.4], [2, 2.2, 2.6]]

function Bats({ s, lure }: { s: number; lure: boolean }) {
  if (STILL || s === DAWN) return null
  return (
    <g fill="#0A0C14">
      {BATS.slice(0, lure ? 1 : Math.min(3, s + 1)).map(([k, dur, delay]) => (
        <g key={k}>
          <animateMotion path={`M${-20 + k * 30} ${70 + k * 10}C${60 + k * 20} ${30 + k * 8} ${120} ${90 - k * 6} ${200 + k * 20} ${40 + k * 12}S${300} ${60} ${360 + k * 30} ${30 + k * 10}`} dur={`${num(dur * 4)}s`} begin={`${-delay}s`} repeatCount="indefinite" />
          <g className="nezu-bat" style={{ animationDuration: `${num(0.18 + k * 0.03)}s` } as CSSProperties}>
            <path d="M0 0C-1.6 -1.6 -3.4 -2 -5 -1C-4 -0.2 -3.4 0.6 -3.6 1.4C-2.4 0.6 -1.2 0.6 0 1.4C1.2 0.6 2.4 0.6 3.6 1.4C3.4 0.6 4 -0.2 5 -1C3.4 -2 1.6 -1.6 0 0Z" />
            <path d="M-0.5 -0.4l-.3 -.8M0.5 -0.4l.3 -.8" stroke="#0A0C14" strokeWidth={0.3} />
          </g>
        </g>
      ))}
    </g>
  )
}

// Ao amanhecer, um corvo passa e outro está pousado no cume do muro, a primeira coisa viva do dia.
function Crows() {
  return (
    <g fill="#0E0E14">
      <g transform="translate(330 186)">
        <path d="M0 0C2 -3 6 -4 9 -3L12 -4L10 -1.6C11 0 10 2 8 2.4L10 6H8.6L6.6 2.8C4 3 1 2 0 0Z" />
        <path d="M9.8 -3.6L13 -3.2L10.6 -2.4Z" fill="#3A3A40" />
        <circle cx="9.6" cy="-2.6" r="0.35" fill="#C8C8C8" />
      </g>
      {!STILL && (
        <g>
          <animateMotion path="M700 60C600 40 500 70 400 50S200 30 -40 50" dur="9s" repeatCount="indefinite" />
          <g className="nezu-bat" style={{ animationDuration: '0.5s' } as CSSProperties}>
            <path d="M0 0C-3 -3 -7 -4 -10 -2C-7 -1 -5 0 -4 1.6C-2.6 1 -1.4 1 0 1.6C1.4 1 2.6 1 4 1.6C5 0 7 -1 10 -2C7 -4 3 -3 0 0Z" />
          </g>
        </g>
      )}
    </g>
  )
}

/**
 * A colina de Yanaka, a cidade dos templos atrás de Nezu: a silhueta com as copas, o pagode de cinco andares do Tennō-ji
 * (os cinco telhados curvos, o sōrin de nove anéis no topo e os sinos nos cantos), os telhados dos templos e o cemitério
 * na encosta, com as lápides, as tábuas (sotoba) e as lanternas de Obon que os vivos acendem nos túmulos; elas se apagam a
 * cada faixa. Tudo em silhueta azulada pela distância.
 */
const HILL = 'M360 200C392 176 430 150 470 136C506 124 540 112 574 110C610 108 640 118 680 130V210H360Z'
const HILL_TREES = Array.from({ length: 26 }, (_, k): [number, number, number] => {
  const x = 380 + k * 12 + (noise(k + 3201) - 0.5) * 6
  const y = x < 574 ? 200 - (x - 360) * 0.42 : 110 + (x - 574) * 0.19
  return [tenth(x), tenth(y + 2), tenth(4 + noise(k + 3211) * 5)]
})
const PAGODA: Pt = [588, 112]
const PAGODA_ROOFS = [0, 1, 2, 3, 4].map((k) => ({ y: -k * 12, w: 15 - k * 1.6 }))
const GRAVES = Array.from({ length: 16 }, (_, k): [number, number, number] => {
  const x = 430 + k * 9 + (noise(k + 3221) - 0.5) * 4
  const y = 182 - (x - 430) * 0.3 + (noise(k + 3227) - 0.5) * 12
  return [tenth(x), tenth(y), k % 4]
})
const DISTANT = '#1A2840'

function Yanaka({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const ink = dawn ? '#4A4A66' : DISTANT
  const lit = lure ? GRAVES.length : [12, 9, 5, 2, 0][s]
  const [x0, y0] = PAGODA
  return (
    <g>
      <path d={HILL} fill={ink} />
      {HILL_TREES.map(([x, y, r]) => <path key={x} d={blob([x, y], r, r * 0.8, x, 0.35)} fill={shade(ink, 0.85)} />)}
      {/* Pagode: o embasamento, os cinco corpos e telhados que diminuem para cima, o sōrin e os sinos dos cantos. */}
      <g transform={`translate(${x0} ${y0})`} fill={shade(ink, 0.7)}>
        <rect x="-8" y="0" width="16" height="4" />
        {PAGODA_ROOFS.map(({ y, w }, k) => (
          <g key={k}>
            <rect x={num(-w * 0.45)} y={y - 8} width={num(w * 0.9)} height="8" />
            <path d={`M${num(-w - 3)} ${y - 7}Q${num(-w * 0.5)} ${y - 9} 0 ${y - 11}Q${num(w * 0.5)} ${y - 9} ${num(w + 3)} ${y - 7}L${num(w)} ${y - 5.4}H${num(-w)}Z`} />
            {!dawn && k < 3 && <rect x={-1.4} y={y - 6} width="2.8" height="3" fill="#E8C070" opacity={lure ? 0.5 : 0.3 - s * 0.07} />}
            {[-1, 1].map((side) => <path key={side} d={`M${num(side * (w + 2.6))} ${y - 7}v2`} stroke={shade(ink, 0.6)} strokeWidth={0.4} />)}
          </g>
        ))}
        <path d="M0 -59V-82" stroke={shade(ink, 0.6)} strokeWidth={1} />
        {Array.from({ length: 9 }, (_, k) => <ellipse key={k} cx="0" cy={-61 - k * 2} rx={1.8 - k * 0.08} ry="0.5" />)}
        <path d="M0 -82C1.6 -84 1.6 -86 0 -88C-1.6 -86 -1.6 -84 0 -82Z" />
      </g>
      {/* Os telhados dos templos na encosta, com o cume curvo e as pontas viradas. */}
      {[[480, 150, 18], [640, 128, 22], [530, 136, 12]].map(([x, y, w]) => (
        <g key={x} fill={shade(ink, 0.75)}>
          <path d={`M${x - w} ${y}Q${x} ${y - w * 0.5} ${x + w} ${y}L${x + w - 2} ${y + 2}H${x - w + 2}Z`} />
          <rect x={x - w * 0.7} y={y + 2} width={w * 1.4} height={w * 0.4} />
          <path d={`M${x - w - 1} ${y}q-1 -2 1 -3M${x + w + 1} ${y}q1 -2 -1 -3`} fill="none" stroke={shade(ink, 0.75)} strokeWidth={0.6} />
        </g>
      ))}
      {/* Cemitério: lápides, sotoba e as lanternas acesas nos túmulos. */}
      {GRAVES.map(([x, y, kind], k) => (
        <g key={k}>
          {kind === 0 && <path d={`M${x - 1.6} ${y}v-6h3.2v6Z`} fill={shade(ink, 0.65)} />}
          {kind === 1 && <path d={`M${x - 0.6} ${y}v-9l.6 -1l.6 1v9Z`} fill={shade(ink, 0.65)} />}
          {kind === 2 && <path d={`M${x - 2} ${y}h4l-.6 -2h-2.8Z M${x - 1.2} ${y - 2}v-3h2.4v3Z M${x - 0.8} ${y - 5}q.8 -1.6 1.6 0Z`} fill={shade(ink, 0.65)} />}
          {kind === 3 && <path d={`M${x - 1.4} ${y}v-5h2.8v5Z M${x - 2} ${y - 5}h4l-2 -1.6Z`} fill={shade(ink, 0.65)} />}
          {k < lit && !dawn && (
            <g className="nezu-grave-light" style={{ animationDelay: `${num(noise(k + 3231) * 3)}s` } as CSSProperties}>
              <circle cx={x + 3} cy={y - 3} r="3" fill="#F0B050" opacity={0.18} />
              <rect x={x + 2.2} y={y - 4} width="1.6" height="2.4" rx="0.4" fill="#F8D080" />
            </g>
          )}
        </g>
      ))}
    </g>
  )
}

/**
 * Os telhados de Edo entre a casa e a colina: as cumeeiras de telha, as paredes de taipa dos depósitos (kura) com as
 * janelinhas, as chaminés das casas de banho e, no meio, a torre de vigia de incêndio (hinomi-yagura) com a escada, a
 * plataforma, o sino (hanshō) e o telhadinho. Na isca algumas janelas ainda acesas; a cada faixa elas se apagam.
 */
const ROOFS: [number, number, number, number][] = [
  [0, 196, 60, 0], [52, 190, 46, 1], [96, 198, 54, 0], [144, 186, 40, 2], [180, 194, 62, 0], [236, 188, 48, 1],
  [278, 196, 40, 0], [312, 184, 56, 2], [362, 192, 44, 0], [400, 188, 60, 1], [452, 196, 50, 0],
]
const TOWER: Pt = [262, 194]

function Roofs({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const ink = dawn ? '#3A3850' : '#121C2E'
  const lit = lure ? 6 : [4, 3, 2, 1, 0][s]
  const [tx, ty] = TOWER
  return (
    <g>
      {ROOFS.map(([x, y, w, kind], k) => (
        <g key={k} fill={ink}>
          {kind === 1 ? (
            // Depósito (kura): parede branca de taipa, o telhado pesado e a janelinha de ferro.
            <g>
              <rect x={x + 4} y={y} width={w - 8} height={240 - y} fill={dawn ? '#8A8496' : '#283244'} />
              <path d={`M${x} ${y + 1}L${x + w / 2} ${y - 10}L${x + w} ${y + 1}Z`} />
              <rect x={x + w / 2 - 3} y={y + 8} width="6" height="5" fill={ink} />
              {k < lit * 2 && !dawn && <rect x={x + w / 2 - 2} y={y + 9} width="4" height="3" fill="#E8B860" opacity={0.6} />}
            </g>
          ) : (
            <g>
              <rect x={x} y={y} width={w} height={240 - y} />
              <path d={`M${x - 3} ${y + 2}L${x + w * 0.5} ${y - 8}L${x + w + 3} ${y + 2}Z`} />
              <path d={`M${x + w * 0.2} ${y - 4}H${x + w * 0.8}`} stroke={shade(ink, 1.6)} strokeWidth={0.5} opacity={0.4} />
              {/* As fileiras de telhas que descem do cume e o onigawara nas duas pontas da cumeeira. */}
              <path d={Array.from({ length: Math.floor(w / 4) }, (_, i) => {
                const tx = x - 2 + i * 4 + 2
                return `M${tx} ${num(y + 1.6 - Math.max(0, 1 - Math.abs(tx - x - w / 2) / (w / 2 + 3)) * 9)}L${tx} ${y + 1.6}`
              }).join('')} stroke={shade(ink, 1.35)} strokeWidth={0.3} opacity={0.5} />
              <path d={`M${x + w * 0.5 - 1.6} ${y - 8}l1.6 -2l1.6 2Z`} fill={shade(ink, 1.4)} />
              {kind === 2 && <rect x={x + w * 0.7} y={y - 20} width="4" height="16" />}
              {kind === 2 && !STILL && !dawn && <path className="nezu-smoke" d={`M${x + w * 0.7 + 2} ${y - 22}C${x + w * 0.7} ${y - 30} ${x + w * 0.7 + 6} ${y - 36} ${x + w * 0.7 + 2} ${y - 44}`} fill="none" stroke="#6A7488" strokeWidth={2} opacity={0.3} />}
              {k < lit && !dawn && <rect x={x + w * 0.3} y={y + 6} width="5" height="4" fill="#E8B860" opacity={0.5} />}
            </g>
          )}
        </g>
      ))}
      <g stroke={ink} fill="none" strokeLinecap="round">
        <path d={`M${tx - 6} ${ty}L${tx - 3} ${ty - 90}M${tx + 6} ${ty}L${tx + 3} ${ty - 90}`} strokeWidth={1.4} />
        {Array.from({ length: 9 }, (_, k) => {
          const y = ty - 8 - k * 9
          const w = 6 - (k * 3) / 9
          return <path key={k} d={`M${num(tx - w)} ${y}L${num(tx + w)} ${y - 9}M${num(tx + w)} ${y}L${num(tx - w)} ${y - 9}`} strokeWidth={0.5} />
        })}
        <path d={`M${tx - 8} ${ty - 90}H${tx + 8}M${tx - 8} ${ty - 94}H${tx + 8}`} strokeWidth={0.8} />
        <path d={`M${tx - 7} ${ty - 90}V${ty - 102}M${tx + 7} ${ty - 90}V${ty - 102}`} strokeWidth={0.6} />
      </g>
      <path d={`M${tx - 11} ${ty - 100}L${tx} ${ty - 108}L${tx + 11} ${ty - 100}Z`} fill={ink} />
      {/* O sino de alarme, que balança com o vento forte. */}
      <g className="nezu-hansho" style={{ transformOrigin: `${tx}px ${ty - 99}px` } as CSSProperties}>
        <path d={`M${tx} ${ty - 99}v2`} stroke={ink} strokeWidth={0.4} />
        <path d={`M${tx - 2} ${ty - 92}C${tx - 2} ${ty - 96} ${tx - 1.4} ${ty - 97} ${tx} ${ty - 97}C${tx + 1.4} ${ty - 97} ${tx + 2} ${ty - 96} ${tx + 2} ${ty - 92}Z`} fill={dawn ? '#6A5A40' : '#3A3220'} />
      </g>
    </g>
  )
}

/**
 * Muro de taipa (tsuiji-bei) no fundo do jardim, do canto da casa até a cerca viva: o reboco claro de barro com as marcas
 * das tábuas da forma, as manchas de chuva escorrida, o pedaço que caiu mostrando o barro e a palha, o beiral de telhas
 * em cima com as telhas redondas da ponta (as do mon) e o rodapé de pedra. Pelo vão do reboco a umidade escurece a cada
 * faixa.
 */
const WALL: [number, number] = [140, 478]
const WALL_TOP = 198
const WALL_BASE = 228
const TILE_ENDS = Array.from({ length: 30 }, (_, k) => WALL[0] + 4 + k * 11.4)

function Wall({ s }: { s: number }) {
  const def = useDef()
  const dawn = s === DAWN
  const plaster = dawn ? '#B8AC9C' : '#4A5060'
  const [x0, x1] = WALL
  return (
    <g>
      <linearGradient id={def.id('nezu-wall')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={shade(plaster, 0.7)} />
        <stop offset=".2" stopColor={plaster} />
        <stop offset="1" stopColor={shade(plaster, 0.8)} />
      </linearGradient>
      <rect x={x0} y={WALL_TOP} width={x1 - x0} height={WALL_BASE - WALL_TOP} fill={def.url('nezu-wall')} />
      {/* As camadas socadas da taipa. */}
      {[206, 213, 220].map((y) => <path key={y} d={`M${x0} ${y}H${x1}`} stroke={shade(plaster, 0.82)} strokeWidth={0.4} opacity={0.6} />)}
      {/* Escorridos de chuva sob o beiral, mais a cada faixa. */}
      {Array.from({ length: 8 + s * 3 }, (_, k) => {
        const x = x0 + 10 + noise(k + 3301) * (x1 - x0 - 20)
        return <path key={k} d={`M${num(x)} ${WALL_TOP + 2}c.6 ${num(4 + noise(k + 3311) * 6)} -.4 ${num(8 + noise(k + 3321) * 8)} .2 ${num(12 + noise(k + 3331) * 10)}`} fill="none" stroke={shade(plaster, 0.6)} strokeWidth={num(0.8 + noise(k + 3341))} opacity={0.35} />
      })}
      {/* Onde o reboco caiu: o barro e a palha picada por dentro. */}
      <path d={blob([372, 214], 9, 5, 3351, 0.45)} fill={dawn ? '#8A6A48' : '#3A3024'} />
      <path d="M366 212l3 1M370 216l4 -1M375 211l2 2M368 217l2 -2" stroke={dawn ? '#C8A060' : '#6A5A3A'} strokeWidth={0.4} />
      <path d={blob([200, 220], 5, 3, 3353, 0.5)} fill={dawn ? '#8A6A48' : '#3A3024'} />
      {/* Musgo no pé do muro e o rodapé de pedras. */}
      <path d={`M${x0} ${WALL_BASE}V${WALL_BASE - 3}C${x0 + 40} ${WALL_BASE - 5} ${x0 + 90} ${WALL_BASE - 2} ${x0 + 150} ${WALL_BASE - 4}C${x0 + 220} ${WALL_BASE - 6} ${x0 + 280} ${WALL_BASE - 2} ${x1} ${WALL_BASE - 4}V${WALL_BASE}Z`} fill={dawn ? '#4A5A3A' : '#1E2A22'} />
      {/* Beiral de telhas: a cumeeira, as fileiras de telhas e as pontas redondas com o mon. */}
      <path d={`M${x0 - 4} ${WALL_TOP + 1}L${x0 + 2} ${WALL_TOP - 7}H${x1 - 2}L${x1 + 4} ${WALL_TOP + 1}Z`} fill={dawn ? '#4A4A58' : '#14161E'} />
      <path d={`M${x0 + 2} ${WALL_TOP - 7}H${x1 - 2}`} stroke={dawn ? '#6A6A78' : '#2A2E3A'} strokeWidth={1.6} />
      {TILE_ENDS.map((x) => (
        <g key={x}>
          <path d={`M${num(x)} ${WALL_TOP - 6}V${WALL_TOP}`} stroke={dawn ? '#5A5A68' : '#22262E'} strokeWidth={0.5} />
          <circle cx={num(x)} cy={WALL_TOP + 1.2} r="1.3" fill={dawn ? '#5A5A68' : '#1A1C24'} stroke={dawn ? '#7A7A88' : '#2E323E'} strokeWidth={0.3} />
        </g>
      ))}
    </g>
  )
}

/**
 * Cerca viva de camélias (tsubaki) à direita, com o portão de varas de bambu (shiorido) aberto para dentro e, a partir de
 * faixa nenhuma, as folhas que o vento arranca. As camélias, que caem inteiras como cabeças cortadas, vão caindo a cada
 * faixa. O portão bate com o vento forte.
 */
const HEDGE = 'M470 260C468 240 470 214 476 196C482 186 494 182 506 186C516 180 530 182 540 188L556 188C566 180 584 180 596 186C608 180 624 182 636 188C650 184 668 186 680 192V262Z'
const GATE: [number, number] = [520, 560]
const LEAVES = Array.from({ length: 70 }, (_, k): [number, number, number] => {
  const x = 474 + noise(k + 3401) * 206
  const y = 192 + noise(k + 3411) * 62
  return [tenth(x), tenth(y), tenth(noise(k + 3421) * 360)]
}).filter(([x]) => x < GATE[0] - 2 || x > GATE[1] + 2)
const CAMELLIAS: Pt[] = [[488, 204], [502, 226], [580, 200], [598, 232], [620, 210], [648, 224], [664, 200], [484, 240]]

function Hedge({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const leaf = dawn ? '#3A5A3A' : '#142618'
  const fallen = lure ? 0 : [1, 2, 4, 6, 8][s]
  const [g0, g1] = GATE
  return (
    <g>
      <path d={HEDGE} fill={dawn ? '#2A4A2E' : '#0E1C12'} />
      {LEAVES.map(([x, y, a]) => (
        <path key={`${x} ${y}`} d={`M${x} ${y}c1.6 -1.6 3.6 -1.4 4.2 0c-.6 1.4 -2.6 1.6 -4.2 0Z`} fill={leaf} stroke={shade(leaf, 1.6)} strokeWidth={0.2} transform={`rotate(${a} ${x} ${y})`} />
      ))}
      {CAMELLIAS.map(([x, y], k) => (k < CAMELLIAS.length - fallen ? (
        <g key={k}>
          <circle cx={x} cy={y} r="2.6" fill={dawn ? '#C82838' : '#6A1420'} />
          <circle cx={x} cy={y} r="1.6" fill="none" stroke={dawn ? '#E05060' : '#8A2030'} strokeWidth={0.5} />
          <circle cx={x} cy={y} r="0.8" fill="#E0C040" opacity={0.8} />
        </g>
      ) : (
        // A camélia caída inteira no chão, de flor para cima.
        <g key={k}>
          <ellipse cx={x + 4} cy={258 + (k % 3) * 2} rx="2.6" ry="1.2" fill={dawn ? '#C82838' : '#6A1420'} />
          <circle cx={x + 4} cy={257.6 + (k % 3) * 2} r="0.7" fill="#E0C040" opacity={0.7} />
        </g>
      )))}
      {/* Portão: os dois mourões, a trave e a folha de varas trançadas em losango, aberta para dentro. */}
      <rect x={g0 - 3} y="180" width="4" height="82" fill={dawn ? '#5A4A38' : '#1E1812'} />
      <rect x={g1 - 1} y="180" width="4" height="82" fill={dawn ? '#5A4A38' : '#1E1812'} />
      <path d={`M${g0 - 6} 182H${g1 + 6}`} stroke={dawn ? '#6A5A44' : '#241C14'} strokeWidth={2.4} />
      <g className="nezu-gate" style={{ transformOrigin: `${g1}px 220px` } as CSSProperties}>
        <path d={`M${g1} 196L${g1 - 22} 200V256L${g1} 258Z`} fill="none" stroke={dawn ? '#A89060' : '#3A3020'} strokeWidth={1.2} />
        <path d={Array.from({ length: 6 }, (_, k) => `M${g1} ${200 + k * 10}L${g1 - 22} ${210 + k * 9}M${g1} ${210 + k * 9}L${g1 - 22} ${200 + k * 10}`).join('')} stroke={dawn ? '#A89060' : '#3A3020'} strokeWidth={0.5} />
      </g>
      {/* O caminho que entra pelo portão, mais claro. */}
      <path d={`M${g0} 262L${g1} 262L${g1 + 6} 272H${g0 - 12}Z`} fill={dawn ? '#8A8070' : '#22262A'} />
    </g>
  )
}

/**
 * Cerca de tábuas (itabei) da casa do vizinho, no canto direito, com o nó da madeira por onde o Tomozō espia: o olho dele
 * no buraco, arregalado, e a mão que segura a borda. Na revelação ele cai para trás e some; a cada faixa a cerca range e
 * uma tábua se solta.
 */
const BOARDS = Array.from({ length: 6 }, (_, k) => 622 + k * 10)
const KNOT: Pt = [642, 214]

function Fence({ s, lure, reveal }: { s: number; lure: boolean; reveal: boolean }) {
  const dawn = s === DAWN
  const wood = dawn ? '#6A5A48' : '#1C1A1E'
  const [kx, ky] = KNOT
  const peeking = lure || reveal
  return (
    <g>
      {BOARDS.map((x, k) => (
        <g key={x} transform={!lure && s >= 2 && k === 4 ? `rotate(${4 + s * 2} ${x} 270)` : undefined}>
          <rect x={x} y={k % 2 ? 176 : 172} width="9.6" height="100" fill={wood} stroke={shade(wood, 0.6)} strokeWidth={0.4} />
          <path d={`M${x + 3} ${k % 2 ? 180 : 176}C${x + 2} 200 ${x + 4} 230 ${x + 3} 270M${x + 6.6} 190C${x + 7} 214 ${x + 6} 240 ${x + 7} 268`} fill="none" stroke={shade(wood, 1.4)} strokeWidth={0.3} opacity={0.5} />
          <circle cx={x + 4.8} cy="184" r="0.6" fill="#0A0A0A" />
        </g>
      ))}
      <path d="M618 196H682M618 252H682" stroke={shade(wood, 0.75)} strokeWidth={3} />
      <ellipse cx={kx} cy={ky} rx="3" ry="2.2" fill="#050608" />
      <ellipse cx={kx} cy={ky} rx="3.6" ry="2.8" fill="none" stroke={shade(wood, 1.5)} strokeWidth={0.5} opacity={0.6} />
      {peeking && (
        <g className={reveal ? 'nezu-tomozo-flee' : undefined}>
          <ellipse cx={kx} cy={ky} rx="2.2" ry="1.3" fill="#E8E0D0" />
          <circle cx={kx - 0.6} cy={ky} r="0.9" fill="#2A1E14" />
          <circle cx={kx - 0.8} cy={ky - 0.3} r="0.3" fill="#FFFFFF" />
          <path d={`M${kx - 2.4} ${ky - 1.6}Q${kx} ${ky - 3} ${kx + 2.4} ${ky - 1.6}`} fill="none" stroke="#2A1E14" strokeWidth={0.4} />
          {/* Os dedos agarrando a borda da tábua de cima. */}
          <path d="M646 196.6c.4 -1.4 1.6 -1.4 1.8 0M649 196.6c.4 -1.4 1.6 -1.4 1.8 0M652 196.8c.4 -1.2 1.4 -1.2 1.6 0" fill="#C8A080" stroke="#6A4A30" strokeWidth={0.2} />
        </g>
      )}
    </g>
  )
}

/**
 * Chão do jardim: a terra batida em degradê até a frente, o musgo em almofadas, a faixa de cascalho rastelado em ondas
 * diante da lanterna de pedra e as pedras do caminho (tobi-ishi) da varanda até o portão, passando aos pés dela; cada
 * pedra com a face de cima clara, a borda e a sombra. Ao amanhecer o orvalho brilha no musgo.
 */
const STONES: [number, number, number, number][] = [
  [126, 274, 11, 4], [160, 284, 10, 3.6], [196, 290, 12, 4], [236, 296, 10, 3.6], [276, 300, 12, 4.2], [318, 302, 11, 3.8],
  [452, 296, 10, 3.4], [486, 286, 11, 3.6], [512, 276, 9, 3.2], [530, 268, 8, 2.8],
]
const MOSS: [number, number, number, number][] = [[176, 258, 30, 6], [300, 250, 40, 7], [430, 262, 30, 6], [90, 300, 46, 9], [600, 296, 50, 10], [250, 318, 60, 8]]
const RAKED = Array.from({ length: 5 }, (_, k) => `M200 ${238 + k * 3.4}C230 ${236 + k * 3.4} 260 ${240 + k * 3.4} 290 ${238 + k * 3.4}`).join('')

function Ground({ s }: { s: number }) {
  const def = useDef()
  const dawn = s === DAWN
  const earth = dawn ? '#5A5446' : '#141A1C'
  const moss = dawn ? '#4A6A3A' : '#16261C'
  return (
    <g>
      <linearGradient id={def.id('nezu-ground')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={shade(earth, 0.8)} />
        <stop offset="1" stopColor={shade(earth, 1.25)} />
      </linearGradient>
      <rect y={WALL_BASE} width="680" height={330 - WALL_BASE} fill={def.url('nezu-ground')} />
      {MOSS.map(([x, y, rx, ry], k) => (
        <g key={k}>
          <path d={blob([x, y], rx, ry, 3501 + k, 0.25)} fill={moss} />
          <path d={blob([x - rx * 0.2, y - ry * 0.3], rx * 0.6, ry * 0.5, 3511 + k, 0.3)} fill={shade(moss, 1.25)} opacity={0.6} />
          {dawn && Array.from({ length: 5 }, (_, i) => <circle key={i} cx={num(x - rx * 0.6 + noise(k * 9 + i + 3521) * rx * 1.2)} cy={num(y - ry * 0.4 + noise(k * 9 + i + 3531) * ry * 0.8)} r="0.4" fill="#FFFFFF" opacity={0.8} />)}
        </g>
      ))}
      <path d="M196 234C230 232 262 236 294 234V254C262 256 230 252 196 254Z" fill={dawn ? '#A8A090' : '#2A2E32'} />
      <path d={RAKED} fill="none" stroke={dawn ? '#C8C0B0' : '#3A3E44'} strokeWidth={0.6} />
      {STONES.map(([x, y, rx, ry], k) => (
        <g key={k}>
          <ellipse cx={x + 1} cy={y + 1.4} rx={rx} ry={ry} fill="#05070A" opacity={0.6} />
          <path d={blob([x, y], rx, ry, 3541 + k, 0.12)} fill={dawn ? '#8A8478' : '#2E3236'} stroke={dawn ? '#5A564C' : '#1A1C20'} strokeWidth={0.4} />
          <path d={blob([x - rx * 0.15, y - ry * 0.25], rx * 0.7, ry * 0.5, 3551 + k, 0.15)} fill={dawn ? '#A8A296' : '#3C4248'} opacity={0.7} />
        </g>
      ))}
    </g>
  )
}

/**
 * A casa de Shinzaburō, de frente para o jardim: o beiral fundo com a ponta dos caibros e a calha de bambu, o sudare
 * enrolado, os pilares, o shōji aceso por dentro pelo andon com a sombra dele sentado lendo o sutra (e, atrás, a silhueta
 * do mosquiteiro), as portas de chuva (amado) empilhadas no canto, a varanda de tábuas (engawa) com a pedra dos calçados e
 * os geta dele, o espaço escuro embaixo. Na revelação as ofuda aparecem coladas nos pilares e no shōji, brilhando quando
 * ela é atingida; a luz de dentro treme e enfraquece a cada faixa e se apaga ao amanhecer.
 */
const EAVE = 'M-10 64L170 82L170 92L-10 76Z'
const RAFTERS = Array.from({ length: 16 }, (_, k) => -6 + k * 11.4)
const PILLARS = [16, 80, 144]
const SHOJI_TOP = 112
const ENGAWA = 250
const OFUDA: [number, number, number][] = [[16, 140, 0], [80, 132, 1], [144, 140, 2], [48, 176, 3], [112, 170, 4], [16, 210, 5]]

function House({ s, lure, reveal }: { s: number; lure: boolean; reveal: boolean }) {
  const def = useDef()
  const dawn = s === DAWN
  const wood = dawn ? '#6A5642' : '#24201E'
  const glow = dawn ? 0 : lure ? 1 : [0.9, 0.8, 0.6, 0.4, 0][s]
  const charms = !lure || reveal
  return (
    <g>
      <radialGradient id={def.id('nezu-andon')} cx="40%" cy="70%" r="70%">
        <stop offset="0" stopColor="#FFE2A0" stopOpacity={glow} />
        <stop offset="1" stopColor="#C88A40" stopOpacity={glow * 0.6} />
      </radialGradient>
      {/* Parede de fundo e o shōji em dois vãos entre os pilares. */}
      <rect x="-10" y="84" width="180" height={ENGAWA - 84} fill={dawn ? '#4A4038' : '#0E0C0E'} />
      {[[PILLARS[0], PILLARS[1]], [PILLARS[1], PILLARS[2]]].map(([a, b]) => (
        <g key={a}>
          <rect x={a + 3} y={SHOJI_TOP} width={b - a - 6} height={ENGAWA - SHOJI_TOP - 2} fill={dawn ? '#D8D0C0' : '#2A2620'} />
          <rect x={a + 3} y={SHOJI_TOP} width={b - a - 6} height={ENGAWA - SHOJI_TOP - 2} fill={def.url('nezu-andon')} className="nezu-shoji-light" />
          {/* Kumiko: as ripas da grade do shōji. */}
          <path d={[1, 2, 3].map((k) => `M${num(a + 3 + ((b - a - 6) * k) / 4)} ${SHOJI_TOP}V${ENGAWA - 2}`).join('') + Array.from({ length: 9 }, (_, k) => `M${a + 3} ${SHOJI_TOP + 15 * (k + 1)}H${b - 3}`).join('')} stroke={wood} strokeWidth={0.7} opacity={0.85} />
          <rect x={a + 3} y={SHOJI_TOP} width={b - a - 6} height={ENGAWA - SHOJI_TOP - 2} fill="none" stroke={wood} strokeWidth={1.6} />
        </g>
      ))}
      {/* Do lado de dentro: o mosquiteiro (kaya) e a sombra de Shinzaburō sentado com o livro do sutra, curvado de medo
          quando ela se revela. */}
      {glow > 0 && (
        <g fill="#2A1E14" opacity={glow * 0.55}>
          <path d="M92 150L136 146L140 246H88Z" fill="#3A4A2A" opacity={0.25} />
          <g className="nezu-shinzaburo" transform={lure ? undefined : 'rotate(8 112 240)'}>
            <path d="M104 246C102 230 104 214 108 206C110 200 116 198 120 200C124 204 126 214 126 226C128 234 130 240 134 246Z" />
            <circle cx="114" cy="192" r="6.4" />
            <path d="M112 185C112 181 116 180 118 182L117 186Z" />
            <path d="M120 212C114 214 110 216 106 220L108 222C112 220 116 218 122 216Z" />
            <rect x="100" y="216" width="8" height="5" transform="rotate(-20 104 218)" />
          </g>
          <Kaya s={s} />
          {lure && <Truth />}
          <path d="M44 246V210C44 204 50 204 50 210V246Z" />
          <rect x="40" y="200" width="14" height="10" rx="2" fill="#FFE8B0" opacity={0.8} />
        </g>
      )}
      {/* Amado empilhados no tobukuro do canto. */}
      <rect x="-10" y="92" width="22" height={ENGAWA - 92} fill={wood} />
      {[0, 4, 8, 12, 16].map((x) => <path key={x} d={`M${x - 8} 92V${ENGAWA}`} stroke={shade(wood, 1.4)} strokeWidth={0.4} />)}
      {PILLARS.map((x) => (
        <g key={x}>
          <rect x={x - 3} y="86" width="6" height={ENGAWA - 86} fill={wood} />
          <path d={`M${x - 1.6} 90V${ENGAWA - 4}`} stroke={shade(wood, 1.5)} strokeWidth={0.6} opacity={0.6} />
        </g>
      ))}
      {/* Lintel (kamoi) e o sudare enrolado sob o beiral, preso por cordões. */}
      <rect x="-10" y={SHOJI_TOP - 6} width="180" height="5" fill={wood} />
      <rect x="-6" y="92" width="174" height="6" rx="3" fill={dawn ? '#B8A070' : '#3A3222'} />
      <path d={Array.from({ length: 30 }, (_, k) => `M${-4 + k * 5.8} 92.4v5.2`).join('')} stroke={dawn ? '#8A7448' : '#2A2418'} strokeWidth={0.3} />
      {[30, 130].map((x) => <path key={x} d={`M${x} 88V100`} stroke="#7A1E20" strokeWidth={0.6} />)}
      {/* Beiral com os caibros e a calha de bambu. */}
      <path d={EAVE} fill={dawn ? '#3A3430' : '#0A0A0C'} />
      {RAFTERS.map((x) => <rect key={x} x={x} y={num(76 + (x + 10) * 0.089)} width="3.4" height="3" fill={dawn ? '#7A6650' : '#1E1A16'} />)}
      <path d="M-10 77L170 93" stroke={dawn ? '#8A7A60' : '#2A261E'} strokeWidth={2.2} />
      {/* Engawa: as tábuas, a borda e o vão escuro embaixo com os pés de pedra. */}
      <path d={`M-10 ${ENGAWA}H176L180 ${ENGAWA + 7}H-10Z`} fill={dawn ? '#8A7458' : '#2A241E'} />
      <path d={Array.from({ length: 4 }, (_, k) => `M-10 ${ENGAWA + 1.6 + k * 1.6}H${177 + k}`).join('')} stroke={shade(wood, 0.7)} strokeWidth={0.3} />
      <rect x="-10" y={ENGAWA + 7} width="190" height="16" fill="#040506" />
      {[20, 80, 144].map((x) => <path key={x} d={blob([x, ENGAWA + 20], 5, 3, x, 0.3)} fill={dawn ? '#7A746A' : '#1E2024'} />)}
      {/* Kutsunugi-ishi, a pedra grande ao pé da varanda, com os geta dele. */}
      <path d={blob([118, 266], 16, 5, 3601, 0.15)} fill={dawn ? '#8A847A' : '#2A2E32'} stroke="#0A0C0E" strokeWidth={0.4} />
      {[110, 120].map((x) => (
        <g key={x}>
          <rect x={x} y="261" width="7" height="2.2" rx="0.6" fill={dawn ? '#A08460' : '#3A3024'} />
          <path d={`M${x + 1} 260.6Q${x + 3.5} 258.6 ${x + 6} 260.6`} fill="none" stroke="#1E1E28" strokeWidth={0.6} />
        </g>
      ))}
      {/* Ofuda do monge Ryōseki, coladas nos pilares e no shōji: o papel, o selo vermelho e as letras do sutra. */}
      {charms && OFUDA.map(([x, y, k]) => (
        <g key={k} className="nezu-ofuda" transform={`translate(${x} ${y}) rotate(${num((noise(k + 3611) - 0.5) * 6)})`} style={{ animationDelay: `${k * 0.12}s` } as CSSProperties}>
          <rect x="-3" y="-9" width="6" height="18" fill="#F4EEDC" stroke="#8A7A5A" strokeWidth={0.3} />
          <circle cy="-5.6" r="1.6" fill="none" stroke="#B8282E" strokeWidth={0.5} />
          <path d="M-1.2 -1.6h2.4M-1.4 0.4h2.8M-1 2.4h2M-1.2 4.4h2.4M0 -1.6V6" stroke="#1A1410" strokeWidth={0.35} />
          <rect x="-3" y="-9" width="6" height="18" fill="#F8D870" className="nezu-ofuda-glow" />
        </g>
      ))}
    </g>
  )
}

/**
 * Shōryōdana, o altar de Obon na varanda, onde as almas dos mortos são recebidas: a mesinha forrada com a esteira de
 * makomo, as cercas de bambu nos cantos com a corda e as tiras de papel, o cavalo de pepino (para as almas virem
 * depressa) e a vaca de berinjela (para voltarem devagar) com as pernas de ogara, os bolinhos (dango) em pirâmide, o
 * caqui, o incensário com a fumaça e as duas velinhas. A fumaça se inclina com o vento.
 */
const ALTAR: Pt = [40, 236]

function Altar({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const [x, y] = ALTAR
  const lit = lure || s < 3
  return (
    <g>
      <rect x={x - 22} y={y} width="44" height="3" fill={dawn ? '#8A6A48' : '#2A1E16'} />
      <path d={`M${x - 20} ${y + 3}V${ENGAWA}M${x + 20} ${y + 3}V${ENGAWA}`} stroke={dawn ? '#6A5238' : '#1E1610'} strokeWidth={1.6} />
      <rect x={x - 22} y={y - 1} width="44" height="1.6" fill={dawn ? '#A89A60' : '#3A3622'} />
      <path d={Array.from({ length: 14 }, (_, k) => `M${x - 21 + k * 3} ${y - 1}v1.6`).join('')} stroke={dawn ? '#7A7040' : '#2A2818'} strokeWidth={0.3} />
      {/* Os bambus dos cantos com a corda (shimenawa) e as tiras (shide). */}
      {[-21, 21].map((dx) => <path key={dx} d={`M${x + dx} ${y}V${y - 22}`} stroke={dawn ? '#6A8A4A' : '#24301C'} strokeWidth={1} />)}
      <path d={`M${x - 21} ${y - 20}Q${x} ${y - 16} ${x + 21} ${y - 20}`} fill="none" stroke={dawn ? '#C8B080' : '#4A4232'} strokeWidth={0.7} />
      {[-10, 0, 10].map((dx) => <path key={dx} d={`M${x + dx} ${y - 17.4}l1 2l-1 1.2l1 2l-1 1.2`} fill="none" stroke="#E8E2D2" strokeWidth={0.5} opacity={dawn ? 0.9 : 0.6} />)}
      {/* Cavalo de pepino: o corpo verde riscado, as quatro patas de ogara, a cauda de barba de milho. */}
      <g transform={`translate(${x - 13} ${y - 5})`}>
        <path d="M-5 0C-5 -2 -2 -3 2 -3C5 -3 7 -2 7 0C7 2 5 2.4 2 2.4C-2 2.4 -5 2 -5 0Z" fill={dawn ? '#4A7A3A' : '#1E3018'} />
        <path d="M-3 -1.6h7M-3 0h8M-3 1.4h7" stroke={dawn ? '#8AB060' : '#2E4424'} strokeWidth={0.3} />
        <path d="M-3 2V5M-1 2.2V5M3 2.2V5M5 2V5" stroke={dawn ? '#E8DCC0' : '#6A6450'} strokeWidth={0.5} />
        <path d="M-5 -0.4C-7 -1 -8 0 -8.4 1.6" fill="none" stroke="#C8A860" strokeWidth={0.4} />
      </g>
      {/* Vaca de berinjela: roxa, mais baixa, com o cálice verde no lugar da cabeça. */}
      <g transform={`translate(${x + 12} ${y - 4.6})`}>
        <path d="M-5 0C-5 -2.6 -1 -3.6 2 -3.2C5 -2.8 6 -1 6 0.4C6 2 3 2.6 0 2.4C-3 2.2 -5 1.6 -5 0Z" fill={dawn ? '#5A2A5A' : '#221024'} />
        <path d="M6 -0.4l2 -1l-.4 1.4l1.4 .4l-2 .6Z" fill={dawn ? '#4A6A2A' : '#1E2A14'} />
        <path d="M-3 2V4.6M-1 2.2V4.6M2 2.2V4.6M4 2V4.6" stroke={dawn ? '#E8DCC0' : '#6A6450'} strokeWidth={0.5} />
        <path d="M-1 -2.6C0 -3 1.6 -3 2.4 -2.6" fill="none" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.4} />
      </g>
      {/* Dango em pirâmide no pratinho, o caqui e o incensário com a fumaça. */}
      <ellipse cx={x} cy={y - 0.6} rx="4" ry="0.8" fill={dawn ? '#C8C0B0' : '#4A4640'} />
      {[[-2, -1.6], [0, -1.6], [2, -1.6], [-1, -3.4], [1, -3.4], [0, -5.2]].map(([dx, dy], k) => <circle key={k} cx={x + dx} cy={y + dy} r="1" fill={dawn ? '#F4F0E4' : '#6A6862'} />)}
      <circle cx={x + 6} cy={y - 2} r="1.8" fill={dawn ? '#E07830' : '#4A2410'} />
      <path d={`M${x + 5} ${y - 3.6}h2`} stroke="#2A3A1A" strokeWidth={0.5} />
      <path d={`M${x - 6} ${y}h3.4l-.4 -2.2h-2.6Z`} fill={dawn ? '#6A6058' : '#2A2622'} />
      {!STILL && <path className="nezu-incense" d={`M${x - 4.3} ${y - 2.4}C${x - 5} ${y - 8} ${x - 2} ${y - 12} ${x - 4} ${y - 18}C${x - 6} ${y - 24} ${x - 2} ${y - 28} ${x - 3} ${y - 34}`} fill="none" stroke="#A8B0B8" strokeWidth={0.6} opacity={0.35} style={{ '--lean': `${num(WIND[s] * 8)}deg` } as CSSProperties} />}
      {[-17, 17].map((dx) => (
        <g key={dx}>
          <rect x={x + dx - 0.7} y={y - 5} width="1.4" height="5" fill="#F0E8D8" />
          {lit && !dawn && <path className="nezu-flicker" d={`M${x + dx} ${y - 8}C${x + dx + 0.8} ${y - 6.6} ${x + dx + 0.6} ${y - 5.4} ${x + dx} ${y - 5.2}C${x + dx - 0.6} ${y - 5.4} ${x + dx - 0.8} ${y - 6.6} ${x + dx} ${y - 8}Z`} fill="#FFD070" />}
        </g>
      ))}
    </g>
  )
}

/**
 * Gifu-chōchin pendurada no beiral, a lanterna fina de Obon: o corpo comprido de papel pintado com ervas de outono, as
 * tampas laqueadas, a borla e o cordão. Balança com o vento, mais a cada faixa, e se apaga a 25%.
 */
const GIFU: Pt = [62, 86]

function GifuLantern({ s, lure }: { s: number; lure: boolean }) {
  const def = useDef()
  const lit = !(s >= 3 && !lure) && s !== DAWN
  const [x, y] = GIFU
  return (
    <g className="nezu-swing" style={{ transformOrigin: `${x}px ${y}px`, '--swing': `${num(2 + WIND[s] * 7)}deg` } as CSSProperties}>
      <radialGradient id={def.id('nezu-gifu')} cx="50%" cy="50%" r="60%">
        <stop offset="0" stopColor="#FFF4D0" />
        <stop offset="1" stopColor="#E8B868" />
      </radialGradient>
      {lit && <Glow id="nezu-gifu-glow" at={[x, y + 30]} r={26} color="#F8C860" strength={0.3} />}
      <path d={`M${x} ${y}V${y + 12}`} stroke="#1A1410" strokeWidth={0.4} />
      <path d={`M${x - 4} ${y + 12}h8l-1 2h-6Z`} fill="#1A1416" stroke="#C8A050" strokeWidth={0.3} />
      <path d={`M${x - 3} ${y + 14}C${x - 8} ${y + 20} ${x - 8} ${y + 40} ${x - 3} ${y + 46}H${x + 3}C${x + 8} ${y + 40} ${x + 8} ${y + 20} ${x + 3} ${y + 14}Z`} fill={lit ? def.url('nezu-gifu') : '#5A5448'} stroke="#8A7A5A" strokeWidth={0.3} />
      <path d={Array.from({ length: 7 }, (_, k) => `M${x - 7} ${y + 18 + k * 4}Q${x} ${y + 19 + k * 4} ${x + 7} ${y + 18 + k * 4}`).join('')} fill="none" stroke="#B89868" strokeWidth={0.2} opacity={0.6} />
      {/* A pintura: um ramo de hagi e uma flor de kikyō. */}
      <path d={`M${x - 4} ${y + 40}C${x - 2} ${y + 32} ${x + 2} ${y + 26} ${x + 4} ${y + 22}`} fill="none" stroke="#4A6A3A" strokeWidth={0.4} />
      {[[-3, 36], [-1, 31], [1.6, 27], [3.4, 23.4]].map(([dx, dy]) => <circle key={dy} cx={x + dx} cy={y + dy} r="0.8" fill="#B8407A" />)}
      <path d={`M${x + 1} ${y + 38}l1.4 -1.6l1.4 1.6l-.6 1.6h-1.6Z`} fill="#5A5AB0" />
      <path d={`M${x - 3} ${y + 46}h6l1 2h-8Z`} fill="#1A1416" stroke="#C8A050" strokeWidth={0.3} />
      <path d={`M${x} ${y + 48}V${y + 52}`} stroke="#1A1410" strokeWidth={0.4} />
      <path d={`M${x - 1.6} ${y + 52}h3.2l.6 8h-4.4Z`} fill="#6A2A7A" />
      <path d={`M${x - 1.2} ${y + 54}V${y + 60}M${x} ${y + 54}V${y + 60}M${x + 1.2} ${y + 54}V${y + 60}`} stroke="#3A1240" strokeWidth={0.25} />
    </g>
  )
}

// Fūrin de vidro no canto do beiral, com a tira de papel (tanzaku) que o vento empurra e faz tocar; toca mais a cada faixa.
const FURIN: Pt = [152, 96]

function Furin({ s }: { s: number }) {
  const [x, y] = FURIN
  return (
    <g className="nezu-swing" style={{ transformOrigin: `${x}px ${y}px`, '--swing': `${num(3 + WIND[s] * 14)}deg`, animationDuration: `${num(2.4 - WIND[s])}s` } as CSSProperties}>
      <path d={`M${x} ${y}V${y + 4}`} stroke="#1A1410" strokeWidth={0.3} />
      <path d={`M${x - 3} ${y + 9}C${x - 3} ${y + 5} ${x - 1.6} ${y + 4} ${x} ${y + 4}C${x + 1.6} ${y + 4} ${x + 3} ${y + 5} ${x + 3} ${y + 9}Z`} fill="#C8E4F0" opacity={0.75} stroke="#8AB0C0" strokeWidth={0.2} />
      <path d={`M${x - 2} ${y + 7}c.6 -.8 1.4 -.8 2 0M${x + 0.6} ${y + 6}c.4 -.6 1 -.6 1.4 0`} fill="none" stroke="#C83040" strokeWidth={0.3} />
      <path d={`M${x} ${y + 9}V${y + 13}`} stroke="#E8E2D2" strokeWidth={0.2} />
      <path d={`M${x - 0.4} ${y + 11}h.8v1h-.8Z`} fill="#4A4A50" />
      <rect x={x - 1.2} y={y + 13} width="2.4" height="7" fill="#E8D8A8" />
      <path d={`M${x - 0.4} ${y + 14.4}v4.4`} stroke="#2A2A30" strokeWidth={0.25} strokeDasharray="0.8 0.5" />
    </g>
  )
}

/**
 * O pinheiro do jardim (matsu), podado em nuvens: o tronco que sobe torto com a casca em placas, os galhos que se abrem
 * para os lados e as almofadas de agulhas em camadas, cada uma com a borda clara de baixo e as agulhas riscadas. Escora
 * de bambu no galho baixo. As almofadas balançam com o vento.
 */
const PINE_TRUNK = 'M206 266C210 244 206 224 214 204C220 188 216 170 226 152C232 140 236 128 244 118L250 120C244 132 240 146 236 160C230 178 232 196 226 214C220 232 222 250 220 266Z'
const PINE_BRANCHES = 'M222 210C210 206 196 204 182 206M218 178C230 172 244 170 262 172M230 148C220 142 206 140 196 142M238 130C248 124 258 122 270 126'
const PADS: [number, number, number, number][] = [[178, 202, 20, 7], [266, 168, 22, 7], [194, 138, 18, 6], [272, 122, 16, 6], [246, 110, 20, 8], [218, 184, 12, 5]]
const BARK = Array.from({ length: 12 }, (_, k) => {
  const y = 262 - k * 12
  const x = 214 + (k > 6 ? (k - 6) * 4 : 0)
  return `M${x} ${y}l3 -2l3 1M${x + 1} ${y - 5}l2 -1.4`
}).join('')

function Pine({ s }: { s: number }) {
  const dawn = s === DAWN
  const bark = dawn ? '#5A4A3A' : '#16120E'
  const needle = dawn ? '#3A5A34' : '#0E1C14'
  return (
    <g>
      <path d={PINE_TRUNK} fill={bark} />
      <path d={BARK} fill="none" stroke={shade(bark, 1.8)} strokeWidth={0.4} opacity={0.6} />
      <path d={PINE_BRANCHES} fill="none" stroke={bark} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M186 206L188 262" stroke={dawn ? '#8A7A50' : '#2A2418'} strokeWidth={1} />
      <path d="M184 206h4" stroke="#4A2A1A" strokeWidth={1.2} />
      {PADS.map(([x, y, rx, ry], k) => (
        <g key={k} className="nezu-pad" style={{ transformOrigin: `${x}px ${y + ry}px`, '--sway': `${num(WIND[s] * 2.4)}deg`, animationDelay: `${-k * 0.4}s` } as CSSProperties}>
          <path d={blob([x, y], rx, ry, 3701 + k, 0.3)} fill={needle} />
          <path d={`M${x - rx * 0.9} ${y + ry * 0.5}C${x - rx * 0.4} ${y + ry * 1.1} ${x + rx * 0.4} ${y + ry * 1.1} ${x + rx * 0.9} ${y + ry * 0.5}`} fill="none" stroke={shade(needle, 1.8)} strokeWidth={0.8} opacity={0.5} />
          <path d={Array.from({ length: 10 }, (_, i) => {
            const nx = x - rx * 0.8 + (i * rx * 1.6) / 9
            return `M${num(nx)} ${num(y - ry * 0.4)}l${num((noise(i + k * 11) - 0.5) * 2)} -2.4`
          }).join('')} stroke={shade(needle, 2)} strokeWidth={0.3} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

/**
 * Lanterna de pedra (kasuga-dōrō): a base hexagonal, o fuste com o anel do meio, o suporte, a câmara da luz com as
 * janelas do cervo e da lua recortadas, o telhado de seis águas com as pontas viradas e a jóia (hōju) no alto; o líquen
 * na pedra. Na isca a vela dentro está acesa; fora dela a luz azula e se apaga a 25%.
 */
const TORO: Pt = [298, 252]

function StoneLantern({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const stone = dawn ? '#8A867A' : '#2A2E32'
  const [x, y] = TORO
  const lit = lure || s < 3
  const light = lure ? '#FFD890' : '#9ADCE8'
  return (
    <g>
      <ellipse cx={x + 2} cy={y + 1} rx="14" ry="3" fill="#05070A" opacity={0.6} />
      <path d={`M${x - 11} ${y}L${x - 8} ${y - 5}H${x + 8}L${x + 11} ${y}Z`} fill={stone} />
      <path d={`M${x - 3} ${y - 5}L${x - 2.4} ${y - 30}H${x + 2.4}L${x + 3} ${y - 5}Z`} fill={stone} />
      <rect x={x - 3.6} y={y - 19} width="7.2" height="2" rx="0.8" fill={shade(stone, 1.2)} />
      <path d={`M${x - 8} ${y - 30}L${x - 6} ${y - 34}H${x + 6}L${x + 8} ${y - 30}Z`} fill={stone} />
      {/* Câmara da luz (hibukuro) com a janela redonda da lua e a do cervo. */}
      <rect x={x - 6} y={y - 46} width="12" height="12" fill={shade(stone, 0.9)} />
      <circle cx={x - 2.6} cy={y - 40} r="2.2" fill={lit && !dawn ? light : '#05070A'} className={lit ? 'nezu-flicker-soft' : undefined} />
      <path d={`M${x + 1} ${y - 37}l1 -3l1.4 1l1 -2l.4 4Z`} fill={lit && !dawn ? light : '#05070A'} />
      {lit && !dawn && <Glow id="nezu-toro-glow" at={[x, y - 40]} r={16} color={light} strength={0.35} />}
      <path d={`M${x - 15} ${y - 45}Q${x - 8} ${y - 48} ${x} ${y - 56}Q${x + 8} ${y - 48} ${x + 15} ${y - 45}L${x + 13} ${y - 44}H${x - 13}Z`} fill={stone} />
      <path d={`M${x - 15} ${y - 45}q-1 -2 1 -3M${x + 15} ${y - 45}q1 -2 -1 -3`} fill="none" stroke={stone} strokeWidth={1} />
      <path d={`M${x - 1.6} ${y - 56}h3.2v2h-3.2Z M${x} ${y - 63}C${x + 3} ${y - 60} ${x + 2} ${y - 57} ${x} ${y - 57}C${x - 2} ${y - 57} ${x - 3} ${y - 60} ${x} ${y - 63}Z`} fill={stone} />
      {/* Líquen e musgo nos degraus da pedra. */}
      {[[x - 6, y - 4, 3], [x + 4, y - 31, 2.4], [x - 10, y - 45, 2], [x + 1, y - 22, 1.6]].map(([lx, ly, r], k) => (
        <path key={k} d={blob([lx, ly], r, r * 0.5, 3801 + k, 0.4)} fill={dawn ? '#8A9A5A' : '#2A3A28'} opacity={0.7} />
      ))}
      <path d={`M${x - 2} ${y - 28}V${y - 8}`} stroke={shade(stone, 1.4)} strokeWidth={0.5} opacity={0.5} />
    </g>
  )
}

/**
 * Tsukubai, a bacia baixa de pedra onde se lavam as mãos: a pedra redonda com o buraco quadrado da moeda (as letras
 * 吾唯足知 em volta), a calha de bambu (kakei) que pinga, a água que treme em círculos, as pedras de apoio e a concha de
 * bambu atravessada. Um sapo (hikigaeru) mora na pedra da frente e pula para a água quando ela se revela.
 */
const BASIN: Pt = [248, 270]

function Tsukubai({ s, lure, reveal }: { s: number; lure: boolean; reveal: boolean }) {
  const dawn = s === DAWN
  const stone = dawn ? '#7A766C' : '#24282C'
  const [x, y] = BASIN
  return (
    <g>
      <path d={blob([x + 14, y + 6], 7, 3, 3901, 0.2)} fill={stone} />
      <path d={blob([x - 15, y + 5], 6, 2.6, 3903, 0.2)} fill={stone} />
      <path d={`M${x - 10} ${y + 4}C${x - 11} ${y - 2} ${x - 8} ${y - 6} ${x} ${y - 6}C${x + 8} ${y - 6} ${x + 11} ${y - 2} ${x + 10} ${y + 4}C${x + 6} ${y + 7} ${x - 6} ${y + 7} ${x - 10} ${y + 4}Z`} fill={stone} stroke="#0A0C0E" strokeWidth={0.4} />
      <ellipse cx={x} cy={y - 5.4} rx="9" ry="2" fill={shade(stone, 1.2)} />
      <rect x={x - 2.4} y={y - 7.2} width="4.8" height="3.6" fill={dawn ? '#5A7A8A' : '#0E1A24'} />
      {!STILL && (
        <ellipse className="nezu-ripple" cx={x} cy={y - 5.4} rx="2" ry="0.6" fill="none" stroke="#C8DCE8" strokeWidth={0.3} />
      )}
      <g fontSize="2" fill={shade(stone, 0.7)} textAnchor="middle">
        <text x={x} y={y - 7.6}>五</text>
        <text x={x + 3.6} y={y - 4.8}>隹</text>
        <text x={x} y={y - 2.2}>疋</text>
        <text x={x - 3.6} y={y - 4.8}>矢</text>
      </g>
      {/* A calha de bambu que vem de trás e a gota que cai. */}
      <path d={`M${x - 40} ${y - 24}L${x - 2} ${y - 12}`} stroke={dawn ? '#8AA060' : '#2A3420'} strokeWidth={2} strokeLinecap="round" />
      <path d={`M${x - 30} ${y - 21}l0 1.4M${x - 18} ${y - 17}l0 1.4`} stroke="#0A0C0A" strokeWidth={0.5} />
      <path d={`M${x - 40} ${y - 24}V${y + 2}`} stroke={dawn ? '#6A7A4A' : '#1E2618'} strokeWidth={1.6} />
      {!STILL && <circle className="nezu-drip" cx={x - 2} cy={y - 11} r="0.6" fill="#C8DCE8" style={{ '--fall': '5px' } as CSSProperties} />}
      <path d={`M${x - 4} ${y - 7.6}L${x + 9} ${y - 9.4}`} stroke={dawn ? '#A89060' : '#3A3222'} strokeWidth={0.6} />
      <ellipse cx={x + 9.6} cy={y - 9.4} rx="1.4" ry="0.8" fill={dawn ? '#A89060' : '#3A3222'} />
      {/* O sapo: corpo verrugoso, a papada, o olho dourado. */}
      {(lure || reveal) && (
        <g className={reveal ? 'nezu-toad-jump' : undefined} transform={`translate(${x + 14} ${y + 3})`}>
          <path d="M-3.4 0C-3.6 -2 -2 -3 0 -3C2 -3 3 -2 3.4 -0.6L3.8 0.4C2 1.4 -2 1.4 -3.4 0Z" fill={dawn ? '#6A5A3A' : '#2A2418'} />
          <path d="M3 -0.6l1.6 .6l-1.4 .8Z M-3 0l-1.4 1l1.8 .2Z" fill={dawn ? '#5A4A30' : '#221C12'} />
          <circle cx="1.8" cy="-2.2" r="0.6" fill="#C8A040" />
          <circle cx="1.9" cy="-2.2" r="0.25" fill="#0A0A0A" />
          {[[-1.6, -1.6], [-0.4, -2.2], [0.6, -1.2], [-2.2, -0.6]].map(([dx, dy], k) => <circle key={k} cx={dx} cy={dy} r="0.3" fill={dawn ? '#8A7A50' : '#3A3222'} />)}
        </g>
      )}
    </g>
  )
}

/**
 * Sode-gaki, a cerquinha de bambu no canto da casa, com a ipomeia (asagao) que sobe por ela: as folhas em coração, as
 * gavinhas e os botões torcidos fechados durante a noite. Ao amanhecer (a derrota) eles se abrem em flores azuis e roxas.
 */
const SODE: [number, number] = [178, 198]
const VINE = 'M184 262C188 250 182 240 188 230C194 220 186 210 190 200C192 194 188 188 190 182'
const VINE_LEAVES: [number, number, number][] = [[186, 252, -30], [190, 238, 40], [184, 224, -40], [191, 210, 30], [187, 196, -20]]
const BLOOMS: [number, number, string][] = [[180, 246, '#4A6AD0'], [194, 230, '#8A4AC0'], [182, 214, '#4A8AE0'], [194, 194, '#C04A9A']]

function SodeGaki({ s }: { s: number }) {
  const dawn = s === DAWN
  const bamboo = dawn ? '#A89A68' : '#2E2A1E'
  const [x0, x1] = SODE
  return (
    <g>
      <path d={`M${x0} 180V262M${x1} 186V262`} stroke={bamboo} strokeWidth={2.4} />
      {Array.from({ length: 7 }, (_, k) => <path key={k} d={`M${x0 + 2 + k * 2.6} 184V262`} stroke={shade(bamboo, 1.2)} strokeWidth={1.4} />)}
      {[196, 220, 244].map((y) => <path key={y} d={`M${x0 - 2} ${y}H${x1 + 2}`} stroke={shade(bamboo, 0.8)} strokeWidth={1.6} />)}
      {[196, 220, 244].map((y) => <path key={`k${y}`} d={`M${x0 + 8} ${y - 1.4}l2 2.8M${x0 + 10} ${y - 1.4}l-2 2.8`} stroke="#1A1410" strokeWidth={0.5} />)}
      <path d={`M${x0 - 2} 180C${x0 + 4} 176 ${x1 - 4} 180 ${x1 + 2} 186`} fill="none" stroke={dawn ? '#7A6A40' : '#241E14'} strokeWidth={2.6} strokeLinecap="round" />
      <path d={VINE} fill="none" stroke={dawn ? '#4A7A3A' : '#1A2A18'} strokeWidth={0.6} />
      {VINE_LEAVES.map(([x, y, a]) => (
        <path key={y} d={`M${x} ${y}c-2 -1 -3 -3.6 -1.6 -5c1 -.8 1.6 0 1.6 .6c0 -.6 .6 -1.4 1.6 -.6c1.4 1.4 .4 4 -1.6 5Z`} fill={dawn ? '#4A7A3A' : '#162418'} transform={`rotate(${a} ${x} ${y})`} />
      ))}
      {BLOOMS.map(([x, y, c]) => (dawn ? (
        <g key={y} className="nezu-bloom" style={{ transformOrigin: `${x}px ${y}px` } as CSSProperties}>
          <circle cx={x} cy={y} r="3.4" fill={c} />
          <circle cx={x} cy={y} r="3.4" fill="none" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.5} />
          <path d={[0, 72, 144, 216, 288].map((a) => `M${x} ${y}L${pt(add([x, y], polar(3.2, a)))}`).join('')} stroke="#FFFFFF" strokeWidth={0.3} opacity={0.6} />
          <circle cx={x} cy={y} r="1.2" fill="#F8F4F0" />
        </g>
      ) : (
        <path key={y} d={`M${x} ${y + 2}C${x - 1} ${y} ${x + 1} ${y - 2} ${x} ${y - 4}C${x + 1.6} ${y - 2} ${x + 0.4} ${y} ${x} ${y + 2}Z`} fill={shade(c, 0.5)} />
      )))}
    </g>
  )
}

/**
 * As ervas de outono do jardim, as mesmas do kimono dela: a moita de hagi de ramos compridos que se curvam e as flores
 * miúdas, o tufo de susuki com as plumas prateadas, os kikyō de cinco pontas, as ominaeshi amarelas e as nadeshiko. Tudo
 * se inclina com o vento, mais a cada faixa; as plumas soltam fiapos.
 */
const HAGI_BUSH: [number, number, number][] = Array.from({ length: 9 }, (_, k) => [470 + k * 4, 286, -60 + k * 14])
const SUSUKI_CLUMP = Array.from({ length: 9 }, (_, k) => 596 + k * 4)
const KIKYO_SPOTS: Pt[] = [[272, 280], [286, 286], [228, 282], [150, 300]]
const OMINAESHI_SPOTS: Pt[] = [[318, 266], [440, 270], [580, 270]]

function Herbs({ s }: { s: number }) {
  const dawn = s === DAWN
  const stem = dawn ? '#4A6A3A' : '#16241A'
  const lean = { '--sway': `${num(2 + WIND[s] * 8)}deg` } as CSSProperties
  return (
    <g>
      {HAGI_BUSH.map(([x, y, a], k) => {
        const tip = add([x, y], polar(34 + (k % 3) * 6, a - 90))
        return (
          <g key={k} className="nezu-herb" style={{ ...lean, transformOrigin: `${x}px ${y}px`, animationDelay: `${-k * 0.3}s` } as CSSProperties}>
            <path d={`M${x} ${y}Q${num((x + tip[0]) / 2 + 6)} ${num((y + tip[1]) / 2)} ${pt(tip)}`} fill="none" stroke={stem} strokeWidth={0.6} />
            {[0.4, 0.55, 0.7, 0.85, 1].map((u) => {
              const [lx, ly] = [x + (tip[0] - x) * u + 3 * (1 - u), y + (tip[1] - y) * u]
              return (
                <g key={u}>
                  <ellipse cx={num(lx - 1.6)} cy={num(ly)} rx="1.4" ry="0.7" fill={dawn ? '#5A8A4A' : '#1E3020'} />
                  <ellipse cx={num(lx + 1.4)} cy={num(ly - 0.6)} rx="1.4" ry="0.7" fill={dawn ? '#5A8A4A' : '#1E3020'} />
                  <circle cx={num(lx)} cy={num(ly - 1.2)} r="0.7" fill={dawn ? '#C84A8A' : '#5A2040'} />
                </g>
              )
            })}
          </g>
        )
      })}
      {SUSUKI_CLUMP.map((x, k) => (
        <g key={x} className="nezu-herb" style={{ ...lean, transformOrigin: `${x}px 300px`, animationDelay: `${-k * 0.2}s` } as CSSProperties}>
          <path d={`M${x} 300C${x - 2} 280 ${x - 4 + k} 262 ${x - 10 + k * 2} 244`} fill="none" stroke={dawn ? '#8A9A6A' : '#24301E'} strokeWidth={0.8} />
          {k % 2 === 0 && (
            // A pluma: um feixe de fiapos que se abrem da ponta do colmo.
            <path d={[-3, -1.5, 0, 1.5, 3].map((d) => `M${x - 10 + k * 2} 244q${d - 2} -6 ${d * 1.4 - 4} -14`).join('')} fill="none" stroke={dawn ? '#E8DCC8' : '#6A665C'} strokeWidth={0.4} strokeLinecap="round" />
          )}
        </g>
      ))}
      {KIKYO_SPOTS.map(([x, y], k) => (
        <g key={k} className="nezu-herb" style={{ ...lean, transformOrigin: `${x}px ${y + 10}px` } as CSSProperties}>
          <path d={`M${x} ${y + 10}V${y}`} stroke={stem} strokeWidth={0.5} />
          <path d={[0, 72, 144, 216, 288].map((a, i) => `${i ? 'L' : 'M'}${pt(add([x, y], polar(2.6, a - 90)))}L${pt(add([x, y], polar(1.2, a - 54)))}`).join('') + 'Z'} fill={dawn ? '#5A5AC8' : '#2A2A5A'} />
          <circle cx={x} cy={y} r="0.5" fill="#E8E8F8" opacity={0.7} />
        </g>
      ))}
      {OMINAESHI_SPOTS.map(([x, y], k) => (
        <g key={k} className="nezu-herb" style={{ ...lean, transformOrigin: `${x}px ${y + 20}px` } as CSSProperties}>
          <path d={`M${x} ${y + 20}V${y}M${x - 4} ${y}L${x} ${y + 5}L${x + 4} ${y}`} fill="none" stroke={stem} strokeWidth={0.5} />
          {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={num(x - 4 + noise(i + k * 13 + 4001) * 8)} cy={num(y - 1 + noise(i + k * 13 + 4011) * 2)} r="0.7" fill={dawn ? '#E8C83A' : '#6A5A1E'} />)}
        </g>
      ))}
    </g>
  )
}

/**
 * Mukaebi, o fogo de boas-vindas aceso no portão para guiar as almas para casa: o hōroku (o prato raso de barro) sobre as
 * pedras, o feixe de ogara (talos de cânhamo descascados) cruzado, as brasas, as chamas e a fumaça que o vento deita. Fora
 * da isca o fogo vira azul, porque é ela quem ele trouxe; ao amanhecer só resta a fumaça do okuribi, o fogo de despedida.
 */
const MUKAEBI: Pt = [548, 274]
const OGARA = Array.from({ length: 7 }, (_, k) => {
  const a = -20 + k * 7 + (noise(k + 4101) - 0.5) * 6
  return `M${pt(add(MUKAEBI, polar(6, a + 180)))}L${pt(add(MUKAEBI, polar(6, a)))}`
}).join('')

function Mukaebi({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const [x, y] = MUKAEBI
  const fire = lure ? ['#FFE8A0', '#F8A040', '#D85A20'] : ['#E8FCFF', '#86E6F2', '#4A98B8']
  return (
    <g>
      <path d={blob([x - 7, y + 3], 3, 1.6, 4111, 0.3)} fill={dawn ? '#6A665E' : '#22252A'} />
      <path d={blob([x + 7, y + 3], 3, 1.6, 4113, 0.3)} fill={dawn ? '#6A665E' : '#22252A'} />
      <path d={`M${x - 9} ${y}C${x - 8} ${y + 3} ${x + 8} ${y + 3} ${x + 9} ${y}Z`} fill={dawn ? '#9A5A3A' : '#3A2014'} stroke="#140A06" strokeWidth={0.4} />
      <path d={`M${x - 8.6} ${y}H${x + 8.6}`} stroke={dawn ? '#C88A5A' : '#5A3220'} strokeWidth={0.5} />
      <path d={OGARA} stroke={dawn ? '#3A3430' : '#E8DCC0'} strokeWidth={0.6} opacity={dawn ? 0.8 : 0.7} transform={`translate(0 -1)`} />
      {!dawn && (
        <g>
          <ellipse cx={x} cy={y - 1} rx="6" ry="1.2" fill={fire[2]} opacity={0.9} className="nezu-ember" />
          <Glow id="nezu-fire-glow" at={[x, y - 6]} r={22} color={fire[1]} strength={0.35} />
          {[-3, 0, 3].map((dx, k) => (
            <path key={dx} className="nezu-fire" d={`M${x + dx - 2} ${y - 1}C${x + dx - 3} ${y - 5} ${x + dx - 1} ${y - 8 - k} ${x + dx} ${y - 11 - (k % 2) * 3}C${x + dx + 1} ${y - 8} ${x + dx + 3} ${y - 5} ${x + dx + 2} ${y - 1}Z`} fill={fire[1]} style={{ animationDelay: `${-k * 0.17}s`, '--lean': `${num(-WIND[s] * 10)}deg` } as CSSProperties} />
          ))}
          <path className="nezu-fire" d={`M${x - 1} ${y - 1}C${x - 1.6} ${y - 4} ${x - 0.4} ${y - 6} ${x} ${y - 7}C${x + 0.4} ${y - 6} ${x + 1.6} ${y - 4} ${x + 1} ${y - 1}Z`} fill={fire[0]} />
        </g>
      )}
      {!STILL && (
        <path className="nezu-smoke" d={`M${x} ${y - 10}C${x - 4} ${y - 20} ${x + 4} ${y - 30} ${x - 2} ${y - 42}C${x - 6} ${y - 52} ${x + 2} ${y - 60} ${x - 4} ${y - 72}`} fill="none" stroke="#9AA4AC" strokeWidth={dawn ? 2.4 : 1.6} opacity={dawn ? 0.4 : 0.25} style={{ '--lean': `${num(-WIND[s] * 14)}deg` } as CSSProperties} />
      )}
    </g>
  )
}

/**
 * Oyone, a criada que morreu junto com a senhora e a acompanha nas visitas, esperando no portão: moça baixa, de kimono
 * listrado (shima) de criada, o obi simples, o cabelo em coque marumage, as mãos escondidas nas mangas, a cabeça baixa.
 * Na isca é uma moça comum de rosto pálido; revelada, sem censura, a pele cai e ela é um esqueleto de kimono, com o
 * queixo caído; censurada, fica um fantasma sem pés, translúcido e de rosto escondido pelo cabelo. A cada faixa ela recua
 * pelo portão, e some na derrota da senhora.
 */
const OYONE: Pt = [538, 262]
const BONE_LIGHT = '#E6DEC8'
const OYONE_STRIPES = Array.from({ length: 9 }, (_, k) => -7 + k * 1.8)

function Oyone({ s, lure, censored }: { s: number; lure: boolean; censored: boolean }) {
  const def = useDef()
  if (s === DAWN && !lure) return null
  const [x, y] = OYONE
  const dead = !lure
  const skull = dead && !censored
  const back = dead ? s * 3 : 0
  const cloth = dead ? '#4A5A6A' : '#5A6A86'
  return (
    <g transform={`translate(${x + back} ${y - back * 0.4}) scale(${num(1 - back * 0.012)})`} opacity={dead && censored ? 0.7 : 1} className="nezu-oyone">
      <linearGradient id={def.id('nezu-oyone-fade')} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".6" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </linearGradient>
      <mask id={def.id('nezu-oyone-mask')} maskUnits="userSpaceOnUse" x="-20" y="-80" width="40" height="84">
        <rect x="-20" y="-80" width="40" height="84" fill={dead && censored ? def.url('nezu-oyone-fade') : '#FFFFFF'} />
      </mask>
      <g mask={def.url('nezu-oyone-mask')}>
        {/* Saia e corpo: o kimono listrado de algodão. */}
        <path d="M-8 0C-9 -12 -9 -26 -8 -40H8C9 -26 9 -12 8 0Z" fill={cloth} />
        <path d={OYONE_STRIPES.map((dx) => `M${dx} -40V0`).join('')} stroke={shade(cloth, 0.7)} strokeWidth={0.4} />
        <path d="M-8 -40C-6 -48 -4 -52 0 -54C4 -52 6 -48 8 -40Z" fill={cloth} />
        {/* A gola cruzada do lado dos mortos e o obi simples de algodão. */}
        <path d="M-1.6 -54L2 -44L4 -46L1 -54Z" fill="#E8E2D2" />
        <path d="M-8.4 -36H8.4V-30H-8.4Z" fill={dead ? '#3A2A34' : '#6A2A3A'} />
        <path d="M-8.4 -33H8.4" stroke="#1A1018" strokeWidth={0.3} />
        {/* As mangas que escondem as mãos juntas na frente. */}
        <path d="M-8 -50C-12 -46 -12 -36 -10 -28L-2 -30L-1 -40Z" fill={shade(cloth, 0.9)} stroke={shade(cloth, 0.6)} strokeWidth={0.3} />
        <path d="M8 -50C12 -46 12 -36 10 -28L2 -30L1 -40Z" fill={shade(cloth, 0.9)} stroke={shade(cloth, 0.6)} strokeWidth={0.3} />
        <path d="M-2 -30C-1 -28 1 -28 2 -30" fill="none" stroke={shade(cloth, 0.6)} strokeWidth={0.4} />
        {skull && (
          <g stroke={BONE_LIGHT} strokeWidth={0.4} strokeLinecap="round">
            <path d="M-1 -29.6l-.6 2.6M0 -29.4v2.8M1 -29.6l.6 2.6" />
            <circle cx="0" cy="-29.8" r="1" fill={BONE_LIGHT} stroke="none" />
          </g>
        )}
        {!dead && (
          <g>
            <path d="M-4 0.6h3v1h-3Z M1 0.6h3v1h-3Z" fill="#2A1E14" />
            <path d="M-3.6 -0.4h2.4v1h-2.4Z M1.4 -0.4h2.4v1h-2.4Z" fill="#E8E2D8" />
            <path d="M-2.4 -0.4l-.2 -.6M2.6 -0.4l-.2 -.6" stroke="#9E1E2C" strokeWidth={0.4} />
          </g>
        )}
      </g>
      {/* Cabeça baixa: o rosto, o marumage e, revelada, o crânio. */}
      <g transform="rotate(10 0 -56)">
        <path d="M-1.8 -54V-57h3.6V-54Z" fill={skull ? BONE_LIGHT : '#E8E4DC'} />
        {skull ? (
          <g>
            <path d="M-4.2 -62C-4.6 -66 -2.6 -69 0 -69C2.6 -69 4.6 -66 4.2 -62C4 -60 3 -59 2.6 -57.4L2 -55.6H-2L-2.6 -57.4C-3 -59 -4 -60 -4.2 -62Z" fill={BONE_LIGHT} stroke="#3A3228" strokeWidth={0.3} />
            <ellipse cx="-1.8" cy="-62.4" rx="1.2" ry="1.4" fill="#0A0808" />
            <ellipse cx="1.8" cy="-62.4" rx="1.2" ry="1.4" fill="#0A0808" />
            <path d="M-0.4 -60.4l.4 -1l.4 1Z" fill="#0A0808" />
            <path d="M-1.8 -57.6h3.6M-1.2 -58.2v1.2M0 -58.2v1.2M1.2 -58.2v1.2" stroke="#3A3228" strokeWidth={0.25} />
            <path d="M-2 -55.4C-1 -53.6 1 -53.6 2 -55.4" fill="none" stroke={BONE_LIGHT} strokeWidth={0.8} />
          </g>
        ) : (
          <g>
            <ellipse cx="0" cy="-62" rx="4" ry="4.8" fill={dead ? '#D8DCD8' : '#F0E6DC'} />
            <path d="M-2.6 -61.4q1 .6 2 0M0.6 -61.4q1 .6 2 0" fill="none" stroke="#2A1E1A" strokeWidth={0.35} />
            <path d="M-0.6 -58.4q.6 .4 1.2 0" fill="none" stroke={dead ? '#6A6A7A' : '#B83040'} strokeWidth={0.4} />
          </g>
        )}
        <path d="M-4.6 -62C-5 -67 -2.6 -70 0 -70C2.6 -70 5 -67 4.6 -62C4 -65 2 -66.4 0 -66.4C-2 -66.4 -4 -65 -4.6 -62Z" fill="#101116" />
        <ellipse cx="0" cy="-71.6" rx="3.6" ry="2.4" fill="#101116" />
        <path d="M-3.4 -71.4H3.4" stroke="#B83040" strokeWidth={0.6} />
        {/* O pente simples de criada, de madeira, e o grampo. */}
        <path d="M-3 -68.6C-2 -70 2 -70 3 -68.6Z" fill="#6A4020" />
        <path d="M2.4 -70.6L6 -72.4" stroke="#C8B080" strokeWidth={0.4} />
        {dead && censored && <path d="M-4.6 -64C-5 -58 -4 -54 -3 -50M-2 -66C-2.4 -60 -1 -56 -1.6 -52M1 -66C1.4 -60 0 -56 0.6 -52M3.6 -64C4 -58 3 -54 2.4 -50" fill="none" stroke="#101116" strokeWidth={1.2} strokeLinecap="round" />}
      </g>
      {dead && <Glow id="nezu-oyone-glow" at={[0, -30]} r={20} color="#86E6F2" strength={0.18} />}
    </g>
  )
}

// Grilos (suzumushi) cantando nas pedras na isca: o corpinho escuro e as asas erguidas que vibram; calam-se no combate.
const CRICKETS: Pt[] = [[160, 296], [322, 300], [486, 292], [612, 302]]

function Crickets() {
  return (
    <g>
      {CRICKETS.map(([x, y], k) => (
        <g key={x} transform={`translate(${x} ${y - 4})`}>
          <ellipse rx="1.4" ry="0.6" fill="#0E0C0A" />
          <path className="nezu-chirp" d="M-0.4 -0.4L-2 -1.6L-1.6 0Z" fill="#5A5034" style={{ animationDelay: `${k * 0.3}s` } as CSSProperties} />
          <path d="M1.2 -0.2l1.6 -1.6M1.2 0l1.8 -1M-1 0.4l-1 1.4M0.4 0.4l.6 1.4" stroke="#0E0C0A" strokeWidth={0.2} />
        </g>
      ))}
    </g>
  )
}

// Vaga-lumes atrasados de verão sobre a água da bacia e o mato, só na isca: piscam devagar e vagueiam.
const FIREFLIES: [Pt, number][] = [[[262, 250], 0], [[300, 230], 1.4], [[452, 250], 2.2], [[200, 240], 3], [[600, 260], 0.8]]

function Fireflies() {
  return (
    <g>
      {FIREFLIES.map(([[x, y], delay]) => (
        <g key={x} className="nezu-firefly" style={{ animationDelay: `${-delay}s` } as CSSProperties}>
          <circle cx={x} cy={y} r="2.6" fill="#C8F080" opacity={0.25} />
          <circle cx={x} cy={y} r="0.8" fill="#E8FFB0" />
        </g>
      ))}
    </g>
  )
}

/**
 * Folhas e pétalas que o vento arrasta pelo jardim fora da isca, mais e mais rápidas a cada faixa: folhas de pinheiro,
 * pétalas de hagi e as tiras de papel arrancadas do altar.
 */
const GUSTS = Array.from({ length: 14 }, (_, k) => ({
  y: 120 + noise(k + 4201) * 170,
  delay: noise(k + 4211) * 6,
  kind: k % 3,
}))

function Gusts({ s }: { s: number }) {
  if (STILL) return null
  const count = [4, 7, 10, 14, 0][s]
  return (
    <g>
      {GUSTS.slice(0, count).map(({ y, delay, kind }, k) => (
        <path key={k} className="nezu-gust" d={kind === 0 ? `M700 ${num(y)}c1 -1 2.4 -1 3 0c-.6 1 -2 1 -3 0Z` : kind === 1 ? `M700 ${num(y)}l.8 -.6l.8 .6l-.8 .6Z` : `M700 ${num(y)}h1.2v3.6h-1.2Z`}
          fill={kind === 0 ? '#2A3A22' : kind === 1 ? '#C84A8A' : '#E8E2D2'}
          style={{ animationDelay: `${num(-delay)}s`, animationDuration: `${num(5 - s * 0.8)}s`, '--rise': `${num(-20 - noise(k + 4221) * 40)}px` } as CSSProperties} />
      ))}
    </g>
  )
}

// A cerração rasteira que entra pelo portão na isca e no combate, cobrindo os pés das pedras; ao amanhecer, a névoa clara.
function Fog({ s }: { s: number }) {
  const dawn = s === DAWN
  return (
    <g fill="none" strokeLinecap="round">
      {[262, 276, 292, 310].map((y, k) => (
        <path key={y} className="nezu-fog" d={`M-40 ${y}C80 ${y - 6} 200 ${y + 4} 340 ${y - 3}C480 ${y - 8} 600 ${y + 3} 720 ${y - 4}`} stroke={dawn ? '#F0E4DC' : '#8AA0B4'} strokeWidth={8 + k * 3} opacity={dawn ? 0.2 : 0.06 + s * 0.015} style={{ animationDelay: `${-k * 2.6}s` } as CSSProperties} />
      ))}
    </g>
  )
}

// Raios do sol nascente pelo vão entre a casa e a colina, só na derrota.
function DawnRays() {
  return (
    <g fill="#FFE0B0" opacity={0.12}><g className="nezu-rays">
      {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M680 ${150 + k * 6}L${200 + k * 70} 330H${240 + k * 70}Z`} />)}
    </g></g>
  )
}

/**
 * A passagem da noite para a manhã depois que ela cai, que a Hone-onna põe por cima do cenário (já de manhã) e do monte
 * de ossos enquanto dura: um véu de noite multiplicado, que clareia do anil ao violeta e ao rosa até sumir; as estrelas
 * do céu aberto (acima do beiral, do pinheiro e da colina) que se apagam uma a uma; a lua que sai das nuvens uma última
 * vez e desce pálida para o oeste; o sino do templo de Yanaka batendo as seis da manhã, a hora em que os mortos voltam;
 * e a primeira luz morna que sobe do horizonte. Com movimento reduzido, a manhã chega de uma vez.
 */
const OPEN_STARS = STARS.filter(([x, y]) => y < 80 && (x > 176 || y < 58))
const TOLLS = [0.6, 3, 5.4]

export function Daybreak() {
  const def = useDef()
  if (STILL) return null
  const moon = MOON_TINT[3]
  const [x, y] = MOON
  return (
    <g>
      <linearGradient id={def.id('nezu-first-light')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFB878" stopOpacity={0} />
        <stop offset=".72" stopColor="#FFB878" stopOpacity={0.32} />
        <stop offset="1" stopColor="#FFD8A8" stopOpacity={0} />
      </linearGradient>
      <rect className="nezu-veil" width="680" height="330" fill="#1E2E50" />
      <rect className="nezu-first-light" y="40" width="680" height="220" fill={def.url('nezu-first-light')} />
      {OPEN_STARS.map(([sx, sy, r], k) => (
        <circle key={`${sx} ${sy}`} className="nezu-star-out" cx={sx} cy={sy} r={r} fill="#F4F0E0" opacity={0.75} style={{ animationDelay: `${num(1.4 + noise(k + 3061) * 3.6)}s` } as CSSProperties} />
      ))}
      <g className="nezu-last-moon">
        <circle cx={x} cy={y} r="20" fill={moon} opacity={0.12} />
        <circle cx={x} cy={y} r="14" fill={moon} />
        {MARIA.map(([dx, dy, rx, ry], k) => <ellipse key={k} cx={x + dx} cy={y + dy} rx={rx} ry={ry} fill={shade(moon, 0.82)} opacity={0.55} />)}
        <path d={`M${x - 14} ${y}A14 14 0 0 1 ${x} ${y - 14}A11 14 0 0 0 ${x} ${y + 14}A14 14 0 0 1 ${x - 14} ${y}Z`} fill={SKY[3][1]} opacity={0.45} />
      </g>
      {TOLLS.map((d) => (
        <g key={d}>
          <circle className="nezu-dawn-toll" cx="480" cy="146" r="6" fill="none" stroke="#FFF0D8" strokeWidth={0.6} style={{ animationDelay: `${d}s` } as CSSProperties} />
          <text className="nezu-dawn-word" x="488" y="138" fontSize="6" fill="#FFF0D8" style={{ animationDelay: `${d}s` } as CSSProperties}>ゴーン</text>
        </g>
      ))}
    </g>
  )
}

/**
 * A gata da casa, enrodilhada dormindo na ponta da varanda na isca; os gatos sentem os mortos: na revelação ela se
 * levanta de costas arqueadas e pelo eriçado, chiando para o jardim, e foge para baixo da casa no combate (só os olhos
 * brilham no escuro do vão). Ao amanhecer volta a dormir.
 */
const CAT: Pt = [162, 249]

function Cat({ s, lure, reveal }: { s: number; lure: boolean; reveal: boolean }) {
  const [x, y] = CAT
  const fur = '#E8E0D0'
  if (!lure && !reveal && s !== DAWN) {
    return (
      <g className="nezu-cat-eyes">
        <ellipse cx="150" cy="264" rx="1" ry="0.7" fill="#C8E870" />
        <ellipse cx="154" cy="264" rx="1" ry="0.7" fill="#C8E870" />
        <path d="M150 263.4v1.2M154 263.4v1.2" stroke="#0A0A0A" strokeWidth={0.3} />
      </g>
    )
  }
  if (reveal) {
    return (
      <g transform={`translate(${x} ${y})`} className="nezu-cat-arch">
        <path d="M-8 0C-9 -3 -8 -8 -4 -10C0 -12 4 -11 6 -8C7 -6 7 -3 6 0" fill={fur} stroke="#4A4038" strokeWidth={0.3} />
        <path d="M-6 -8l-1 -2M-3 -10.6l-.4 -2M0 -11.2v-2M3 -10.6l.6 -2" stroke="#4A4038" strokeWidth={0.4} />
        <path d="M-7 0V-3M-5 0V-3M4 0V-3M6 0V-3" stroke={fur} strokeWidth={1.2} />
        <circle cx="-10" cy="-5" r="3" fill={fur} stroke="#4A4038" strokeWidth={0.3} />
        <path d="M-12.4 -7.4L-12 -10L-10.4 -8M-9 -8L-8 -10.4L-7.6 -7.6" fill={fur} stroke="#4A4038" strokeWidth={0.3} />
        <path d="M-11.6 -5.4l1 .2M-9.4 -5.4l1 -.2" stroke="#2A3A10" strokeWidth={0.6} />
        <path d="M-11.4 -3.6q1 1 2 0" fill="#6A2A2A" stroke="#4A4038" strokeWidth={0.2} />
        <path d="M6 -6C10 -10 12 -14 10 -18" fill="none" stroke={fur} strokeWidth={1.8} strokeLinecap="round" />
        <path d="M6 -6C10 -10 12 -14 10 -18" fill="none" stroke="#4A4038" strokeWidth={0.3} strokeDasharray="1 1.4" />
      </g>
    )
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-7 0C-8 -3 -5 -5.6 0 -5.6C5 -5.6 8 -3.4 7.4 0Z" fill={fur} stroke="#4A4038" strokeWidth={0.3} />
      <path d="M-2 -5.4C0 -4 2 -4.4 3 -5.4M-4 -4.4C-3 -3 -2 -3.4 -1 -4.2" fill="none" stroke="#6A5A4A" strokeWidth={1} opacity={0.6} />
      <circle cx="-6" cy="-2.4" r="2.6" fill={fur} stroke="#4A4038" strokeWidth={0.3} />
      <path d="M-8 -4.2L-8.4 -6.4L-6.6 -5M-5.4 -4.8L-4.6 -6.8L-4 -4.6" fill={fur} stroke="#4A4038" strokeWidth={0.3} />
      <path d="M-7.4 -2.4q.6 .4 1.2 0M-5.4 -2.4q.6 .4 1.2 0" fill="none" stroke="#2A2420" strokeWidth={0.3} />
      <path d="M7 -1C8 1 4 2 -2 1.6" fill="none" stroke={fur} strokeWidth={1.4} strokeLinecap="round" />
      <path className="nezu-cat-breath" d="M-7 0C-8 -3 -5 -5.6 0 -5.6C5 -5.6 8 -3.4 7.4 0Z" fill="none" stroke="#FFFFFF" strokeWidth={0.2} opacity={0.3} />
    </g>
  )
}

/**
 * Kayaribi: o pote de barro onde se queima a erva contra os mosquitos, ao lado do altar na varanda, com a tampa
 * furada e a fumaça branca que sobe por ela; e o leque redondo (uchiwa) de papel esquecido nas tábuas, pintado com uma
 * peônia, como a da lanterna dela.
 */
function Kayaribi({ s }: { s: number }) {
  const dawn = s === DAWN
  return (
    <g>
      <path d="M68 250C66 246 68 242 74 242C80 242 82 246 80 250Z" fill={dawn ? '#8A5A3A' : '#2A1A12'} stroke="#100804" strokeWidth={0.3} />
      <path d="M68.4 244.6H79.6" stroke={dawn ? '#A87050' : '#3A2418'} strokeWidth={0.6} />
      {[70, 72.6, 75.2, 77.8].map((x) => <circle key={x} cx={x} cy="247" r="0.5" fill="#0A0604" />)}
      {!STILL && <path className="nezu-incense" d="M74 242C72 236 76 232 73 226C70 220 75 216 72 210" fill="none" stroke="#C8D0D8" strokeWidth={1.2} opacity={0.3} style={{ '--lean': `${num(WIND[s] * 12)}deg` } as CSSProperties} />}
      <g transform="translate(96 249) rotate(-14)">
        <path d="M0 0L8 1" stroke={dawn ? '#A89060' : '#3A3222'} strokeWidth={0.8} />
        <ellipse cx="-4" cy="-0.6" rx="5" ry="1.6" fill={dawn ? '#F0E8D8' : '#4A4640'} stroke={dawn ? '#A89060' : '#2A2620'} strokeWidth={0.3} />
        <path d="M-7 -0.6H-1M-6 -1.4L-2 0.2M-6 0.2L-2 -1.4" stroke={dawn ? '#C8B890' : '#3A3630'} strokeWidth={0.2} />
        <circle cx="-4" cy="-0.6" r="1" fill={dawn ? '#D84A6A' : '#4A1A26'} />
      </g>
    </g>
  )
}

/**
 * O lago pequeno no canto da frente: a margem de pedras, a água escura que reflete a lua e a lanterna dela (o reflexo
 * treme), as íris (kakitsubata) de folhas em espada e as carpas (koi) que viram devagar sob a superfície; na revelação
 * as carpas fogem e a água se agita, e ao amanhecer ela fica clara.
 */
const POND = 'M-10 304C20 296 60 296 92 302C112 306 118 316 108 324C92 332 40 334 -10 330Z'
const POND_ROCKS: [number, number, number][] = [[10, 298, 5], [34, 296, 4], [62, 298, 5], [90, 302, 4.4], [110, 312, 5], [104, 324, 4]]
const KOI: [Pt, string, number][] = [[[40, 314], '#E86A2A', 0], [[70, 320], '#F4F0E8', 2.4]]

function Pond({ s, lure, reveal }: { s: number; lure: boolean; reveal: boolean }) {
  const def = useDef()
  const dawn = s === DAWN
  return (
    <g>
      <clipPath id={def.id('nezu-pond')}><path d={POND} /></clipPath>
      <path d={POND} fill={dawn ? '#4A6A7A' : '#060C14'} />
      <g clipPath={def.url('nezu-pond')}>
        {/* Reflexo da lua, quebrado em faixas que tremem. */}
        {!dawn && [0, 1, 2, 3].map((k) => <ellipse key={k} className="nezu-shimmer" cx={70 + (k % 2) * 3} cy={308 + k * 3} rx={6 - k} ry="0.6" fill={SKY[s][2]} opacity={0.7} style={{ animationDelay: `${k * 0.4}s` } as CSSProperties} />)}
        {!dawn && <ellipse className="nezu-shimmer" cx="96" cy="314" rx="3" ry="0.5" fill={lure ? '#F8D080' : '#86E6F2'} opacity={0.5} />}
        {KOI.map(([[x, y], c, delay]) => (
          <g key={c} className={reveal ? 'nezu-koi-flee' : 'nezu-koi'} style={{ animationDelay: `${-delay}s`, transformOrigin: `${x}px ${y}px` } as CSSProperties}>
            <path d={`M${x - 5} ${y}C${x - 3} ${y - 1.6} ${x + 3} ${y - 1.6} ${x + 5} ${y}C${x + 3} ${y + 1.4} ${x - 3} ${y + 1.4} ${x - 5} ${y}Z`} fill={c} opacity={0.75} />
            <path d={`M${x + 5} ${y}l2 -1.4v2.8Z`} fill={c} opacity={0.6} />
            {c !== '#E86A2A' && <circle cx={x - 1} cy={y - 0.4} r="0.8" fill="#E86A2A" opacity={0.7} />}
          </g>
        ))}
        {reveal && <circle className="nezu-ripple" cx="60" cy="316" r="4" fill="none" stroke="#C8DCE8" strokeWidth={0.4} />}
      </g>
      {POND_ROCKS.map(([x, y, r], k) => <path key={k} d={blob([x, y], r, r * 0.6, 4301 + k, 0.25)} fill={dawn ? '#7A766C' : '#22262A'} stroke="#0A0C0E" strokeWidth={0.3} />)}
      {/* Íris: as folhas em espada e duas flores roxas. */}
      {[16, 22, 28, 98, 104].map((x, k) => (
        <path key={x} className="nezu-herb" d={`M${x} 304C${x - 1} 292 ${x + 1} 282 ${x - 2 + (k % 2) * 4} 272`} fill="none" stroke={dawn ? '#4A7A4A' : '#14241A'} strokeWidth={1.2} style={{ transformOrigin: `${x}px 304px`, '--sway': `${num(1 + WIND[s] * 4)}deg` } as CSSProperties} />
      ))}
      {[[20, 274], [102, 276]].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} ${y}c-3 1 -4 4 -2 5c1 0 2 -2 2 -5Zm0 0c3 1 4 4 2 5c-1 0 -2 -2 -2 -5Zm0 0c-1 -3 0 -5 0 -6c0 1 1 3 0 6Z`} fill={dawn ? '#6A4AB0' : '#2A1E4A'} />
          <path d={`M${x - 1} ${y + 2}l1 -.6l1 .6`} stroke="#E8C040" strokeWidth={0.3} fill="none" />
        </g>
      ))}
    </g>
  )
}

/**
 * Jizō de pedra ao pé da cerca viva, o protetor das almas e das crianças mortas: o corpo arredondado de monge, a cabeça
 * raspada, o babador vermelho (yodarekake) e o gorro de tricô vermelho, as mãos com a jóia, o cajado de argolas apoiado,
 * o copinho de água e as flores na frente; o líquen na pedra. Na isca as flores estão frescas; elas murcham a cada faixa.
 */
const JIZO: Pt = [612, 284]

function Jizo({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const stone = dawn ? '#8A867A' : '#2C3034'
  const [x, y] = JIZO
  const wilt = lure ? 0 : Math.min(3, s)
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="1" cy="1" rx="9" ry="2" fill="#05070A" opacity={0.6} />
      <path d="M-7 0L-6 -4H6L7 0Z" fill={stone} />
      <path d="M-5 -4C-6 -10 -6 -16 -4 -20H4C6 -16 6 -10 5 -4Z" fill={stone} stroke="#0A0C0E" strokeWidth={0.3} />
      <circle cy="-23" r="4" fill={stone} stroke="#0A0C0E" strokeWidth={0.3} />
      <path d="M-1.6 -23.4q.8 .5 1.4 0M0.4 -23.4q.8 .5 1.4 0M-0.6 -21q.6 .3 1.2 0" fill="none" stroke="#0A0C0E" strokeWidth={0.25} />
      <path d="M-4 -26.4C-4 -29 -2 -30 0 -30C2 -30 4 -29 4 -26.4Z" fill={dawn ? '#C8282E' : '#4A0E12'} />
      <path d="M-4.6 -19.6C-2 -14 2 -14 4.6 -19.6Z" fill={dawn ? '#C8282E' : '#4A0E12'} />
      <path d="M-3.6 -18.6h7.2" stroke={dawn ? '#F0A0A0' : '#6A2026'} strokeWidth={0.3} />
      <path d="M-2.4 -11C-1 -9 1 -9 2.4 -11" fill="none" stroke="#0A0C0E" strokeWidth={0.3} />
      <circle cy="-10.4" r="1.2" fill={shade(stone, 1.3)} />
      <path d="M5.6 -26V0" stroke={shade(stone, 0.8)} strokeWidth={0.8} />
      <path d="M5.6 -26C3.6 -28 7.6 -28 5.6 -26M4.4 -27l2.4 2" fill="none" stroke={shade(stone, 0.8)} strokeWidth={0.4} />
      <path d={blob([-3, -8], 2, 1.2, 4401, 0.4)} fill={dawn ? '#8A9A5A' : '#2A3A28'} opacity={0.7} />
      <rect x="-6" y="-3" width="2.4" height="3" fill={dawn ? '#C8C0B0' : '#4A4640'} />
      {/* As flores no copo de bambu, que murcham e pendem a cada faixa. */}
      <path d="M3 0V-4H5.4V0Z" fill={dawn ? '#8AA060' : '#2A3420'} />
      {[-1, 0, 1].map((k) => {
        const tip = add([4.2, -4], polar(6, -90 + k * 20 + wilt * 30 * (k || 1)))
        return (
          <g key={k}>
            <path d={`M4.2 -4Q${num(4.2 + k * 2)} -8 ${pt(tip)}`} fill="none" stroke={dawn ? '#4A6A3A' : '#1A2A18'} strokeWidth={0.4} />
            <circle cx={num(tip[0])} cy={num(tip[1])} r="1" fill={wilt > 1 ? '#6A4A3A' : ['#E8E0F0', '#E8C040', '#C84A8A'][k + 1]} />
          </g>
        )
      })}
    </g>
  )
}

/**
 * O salgueiro (yanagi) que pende na frente, à direita, a árvore dos fantasmas: os ramos compridos e finos que caem quase
 * até o chão, com as folhas estreitas. O vento os penteia para a esquerda, mais a cada faixa.
 */
const WILLOW = Array.from({ length: 11 }, (_, k) => ({ x: 600 + k * 8 + (noise(k + 4501) - 0.5) * 6, len: 120 + noise(k + 4511) * 80 }))

function Willow({ s }: { s: number }) {
  const dawn = s === DAWN
  const leaf = dawn ? '#5A7A4A' : '#122018'
  return (
    <g>
      <path d="M690 -10C670 10 650 20 600 30" fill="none" stroke={dawn ? '#3A3028' : '#0A0A0A'} strokeWidth={4} strokeLinecap="round" />
      {WILLOW.map(({ x, len }, k) => {
        const top: Pt = [x, 28 - (x - 600) * 0.2]
        return (
          <g key={k} className="nezu-willow" style={{ transformOrigin: `${num(top[0])}px ${num(top[1])}px`, '--sway': `${num(2 + WIND[s] * 9)}deg`, animationDelay: `${-k * 0.5}s` } as CSSProperties}>
            <path d={`M${pt(top)}C${top[0] - 4} ${top[1] + len * 0.4} ${top[0] + 2} ${top[1] + len * 0.7} ${top[0] - 2} ${top[1] + len}`} fill="none" stroke={leaf} strokeWidth={0.5} />
            {Array.from({ length: 12 }, (_, i) => {
              const u = (i + 1) / 13
              const [lx, ly] = [top[0] - 4 * u * (1 - u) * 2 + (u > 0.6 ? (u - 0.6) * -4 : 0), top[1] + len * u]
              return <path key={i} d={`M${num(lx)} ${num(ly)}l${i % 2 ? 2.4 : -2.4} 2.6`} stroke={leaf} strokeWidth={0.7} strokeLinecap="round" />
            })}
          </g>
        )
      })}
    </g>
  )
}

/**
 * Hitodama que vem do cemitério de Yanaka no combate, a alma de quem a lanterna chamou: a bola de fogo azul que desce
 * da colina em arco até o jardim, com a cauda; uma a mais por faixa.
 */
const SOUL_PATHS = [
  'M560 150C520 140 480 170 450 200S400 240 380 250',
  'M470 160C440 150 410 160 390 190S360 230 330 240',
  'M620 140C600 120 560 120 520 150S470 210 440 230',
]

function SoulTrail({ s }: { s: number }) {
  if (STILL) return null
  return (
    <g>
      {SOUL_PATHS.slice(0, Math.min(3, s + 1)).map((d, k) => (
        <g key={d}>
          <animateMotion path={d} dur={`${7 + k * 2}s`} begin={`${-k * 2.4}s`} repeatCount="indefinite" rotate="auto" />
          <g className="nezu-soul">
            <path d="M0 0C-4 -2 -10 -1.4 -16 0C-10 1.4 -4 2 0 0Z" fill="#86E6F2" opacity={0.4} />
            <circle r="2.4" fill="#86E6F2" opacity={0.5} />
            <circle r="1.2" fill="#E8FCFF" />
          </g>
        </g>
      ))}
    </g>
  )
}

// Teia no canto do beiral com a aranha; ao amanhecer o orvalho a acende em contas.
function EaveWeb({ s }: { s: number }) {
  const dawn = s === DAWN
  const hub: Pt = [160, 104]
  const spokes = [0, 40, 80, 120, 160, 200].map((a) => add(hub, polar(10, a - 10)))
  return (
    <g fill="none" stroke="#C8D0D8" opacity={dawn ? 0.7 : 0.3}>
      <path d={spokes.map((p) => `M${pt(hub)}L${pt(p)}`).join('')} strokeWidth={0.15} />
      <path d={[0.35, 0.6, 0.85].map((u) => spokes.map((p, k) => `${k ? 'L' : 'M'}${pt(add(hub, [(p[0] - hub[0]) * u, (p[1] - hub[1]) * u]))}`).join('')).join('')} strokeWidth={0.12} />
      {dawn && spokes.map(([x, y]) => <circle key={x} cx={num((x + hub[0]) / 2)} cy={num((y + hub[1]) / 2)} r="0.35" fill="#FFFFFF" stroke="none" />)}
      <g fill="#0A0A0A" stroke="none" transform={`translate(${pt(hub)})`}>
        <ellipse rx="0.9" ry="1.2" />
        <path d="M-0.6 -0.6l-1.6 -1M-0.6 0l-1.8 0M-0.6 0.6l-1.6 1M0.6 -0.6l1.6 -1M0.6 0l1.8 0M0.6 0.6l1.6 1" stroke="#0A0A0A" strokeWidth={0.2} />
      </g>
    </g>
  )
}

// O sino do templo de Yanaka ao amanhecer (o toque da hora do coelho): as ondas do som que se espalham da colina.
function Bell() {
  return (
    <g fill="none" stroke="#FFF0D8" strokeLinecap="round">
      {[0, 1, 2].map((k) => <circle key={k} className="nezu-toll" cx="480" cy="146" r="6" strokeWidth={0.6} style={{ animationDelay: `${k * 1.3}s` } as CSSProperties} />)}
      <text x="488" y="138" fontSize="6" fill="#FFF0D8" stroke="none" opacity={0.7} className="nezu-toll-text">ゴーン</text>
    </g>
  )
}

// Garoa fina que o vento traz a 25%, inclinada.
const DRIZZLE = Array.from({ length: 50 }, (_, k): Pt => [tenth(noise(k + 4601) * 720), tenth(noise(k + 4611) * 300)])

function Drizzle() {
  return (
    <g className="nezu-drizzle" stroke="#8AA0B8" strokeWidth={0.3} opacity={0.35}>
      {DRIZZLE.map(([x, y]) => <path key={`${x} ${y}`} d={`M${x} ${y}l-3 8`} />)}
    </g>
  )
}

// Balde de madeira com a concha e a vassoura de bambu encostada no muro, as coisas de quem cuida do jardim.
function Chores({ s }: { s: number }) {
  const dawn = s === DAWN
  const wood = dawn ? '#9A7A54' : '#2E2418'
  return (
    <g>
      <path d="M262 288L263 280H273L274 288Z" fill={wood} stroke="#0A0806" strokeWidth={0.3} />
      <path d="M262.6 284.6H273.4M262.4 287H273.6" stroke={dawn ? '#5A5A5A' : '#16181C'} strokeWidth={0.6} />
      <path d="M264 280l-4 -6" stroke={wood} strokeWidth={0.6} />
      <ellipse cx="259.6" cy="273.4" rx="1.6" ry="0.8" fill={wood} />
      <ellipse cx="268" cy="280" rx="5" ry="0.8" fill={dawn ? '#4A6A7A' : '#0A141C'} />
      <path d="M444 228L452 192" stroke={dawn ? '#A89060' : '#2E2A1E'} strokeWidth={1} />
      <path d="M440 230C441 224 444 222 447 222L449 224C448 228 446 232 444 234Z" fill={dawn ? '#8A7A50' : '#24201A'} />
      <path d="M441 230l2 -6M443 231l2 -7M445 232l1.6 -7" stroke={dawn ? '#6A5A38' : '#16140E'} strokeWidth={0.3} />
    </g>
  )
}

// Sombras compridas que a lua (no alto, à esquerda) joga para a direita no chão: do pinheiro, da lanterna e da casa.
function MoonShadows({ s }: { s: number }) {
  return (
    <g fill="#04060A" opacity={[0.35, 0.3, 0.2, 0.1, 0][s]}>
      <path d="M206 266L320 276L322 280L220 268Z" />
      <path d={blob([360, 274], 40, 5, 4701, 0.4)} opacity={0.6} />
      <path d="M290 252L340 258L342 260L298 254Z" />
      <path d="M176 258L240 262V268L180 262Z" />
    </g>
  )
}

/** Cenário completo; a lanterna dela, que ilumina o chão, fica na própria Hone-onna. */
export function Nezu({ s, lure, reveal, censored }: { s: number; lure: boolean; reveal: boolean; censored: boolean }) {
  const dawn = s === DAWN
  const motion = { '--wind': WIND[s] } as CSSProperties
  return (
    <g className={['nezu', dawn ? 'dawn' : '', reveal ? 'reveal' : ''].join(' ')} style={motion}>
      <Sky s={s} lure={lure} />
      <Moon s={s} lure={lure} />
      {!lure && s >= 1 && s < DAWN && <MoonHalo s={s} />}
      {lure && <Hototogisu />}
      {lure && <ShootingStar />}
      <Clouds s={s} lure={lure} />
      {!lure && s === 3 && <Lightning />}
      {dawn ? <Crows /> : <Bats s={s} lure={lure} />}
      <Yanaka s={s} lure={lure} />
      {dawn && <DawnMonk />}
      {!lure && !dawn && s >= 2 && <KitsuneBi />}
      <OtsuyuGrave s={s} lure={lure} />
      {dawn && <Bell />}
      <Roofs s={s} lure={lure} />
      {lure && <Festival />}
      {lure && <Hanabi />}
      {lure && <Taiko />}
      {!lure && !dawn && <SoulTrail s={s} />}
      <Bamboo s={s} />
      <Wall s={s} />
      <RoofWeeds s={s} />
      <GardenTools s={s} />
      <WallFerns s={s} />
      {!lure && !dawn && s >= 2 && <Aodaisho s={s} />}
      {dawn && <Sparrows />}
      <Hedge s={s} lure={lure} />
      <Well s={s} />
      {reveal && <Tomozo />}
      <Fence s={s} lure={lure} reveal={reveal} />
      <Willow s={s} />
      <Ground s={s} />
      <PineLitter s={s} />
      <StoneMoss s={s} />
      {lure && <Uchimizu />}
      <Hokora s={s} lure={lure} />
      <Kikyo s={s} lure={lure} />
      <MoonShadows s={s} />
      <Chores s={s} />
      <House s={s} lure={lure} reveal={reveal} />
      {!lure && !dawn && s >= 2 && <ShojiHands s={s} />}
      <Hashirakake s={s} lure={lure} />
      <Bonsai s={s} />
      <Kakejiku s={s} lure={lure} />
      <KusariDoi s={s} />
      <Ranma s={s} lure={lure} />
      <Sudare s={s} />
      <ShinzaburoGeta s={s} lure={lure} />
      <Tabakobon s={s} lure={lure} />
      <Suika s={s} lure={lure} />
      <Kingyobachi s={s} lure={lure} />
      {!dawn && <Nezumi reveal={reveal} />}
      <ShojiPatches s={s} lure={lure} />
      <Umbrella s={s} />
      <Hozuki s={s} />
      <CatBowl s={s} />
      {!lure && !dawn && <Chant s={s} />}
      <Altar s={s} lure={lure} />
      <Kayaribi s={s} />
      <Cat s={s} lure={lure} reveal={reveal} />
      <GifuLantern s={s} lure={lure} />
      <GifuMoths s={s} lure={lure} />
      {lure && <Mosquitoes />}
      <Furin s={s} />
      <SwallowNest s={s} />
      <Hyotan s={s} />
      <TeruTeru s={s} lure={lure} />
      <HotaruKago s={s} lure={lure} />
      <EaveWeb s={s} />
      <SodeGaki s={s} />
      <Yugao s={s} lure={lure} />
      <Mantis lure={lure} />
      <Pine s={s} />
      {!dawn && <Owl lure={lure} />}
      {dawn && <Higurashi />}
      <StoneLantern s={s} lure={lure} />
      {!lure && s >= 1 && <ToroWeb s={s} />}
      <PeonyBed s={s} lure={lure} />
      <Toad s={s} reveal={reveal} />
      <Tsukubai s={s} lure={lure} reveal={reveal} />
      <Teoke s={s} />
      <ShishiOdoshi s={s} />
      <Mukaebi s={s} lure={lure} />
      <Oyone s={s} lure={lure} censored={censored} />
      <Jizo s={s} lure={lure} />
      <Kazaguruma s={s} />
      {!lure && <Higanbana s={s} />}
      <Sekimori s={s} lure={lure} />
      <Herbs s={s} />
      <Pond s={s} lure={lure} reveal={reveal} />
      <Hasu s={s} />
      {!dawn && <Amenbo />}
      <Heron s={s} lure={lure} reveal={reveal} />
      {dawn && <Tonbo />}
      {dawn && <PondMist />}
      {!lure && <Dog s={s} />}
      {dawn && <FloatingLantern />}
      {lure && <Crickets />}
      {lure && !reveal && <FrogSong />}
      {lure && <Fireflies />}
      <Fog s={s} />
      <Tufts s={s} />
      {!lure && <Gusts s={s} />}
      {!lure && !dawn && s >= 2 && <FlyingOfuda s={s} />}
      {!lure && s === 3 && <Drizzle />}
      {dawn && <DawnRays />}
      <MoonBeams s={s} lure={lure} />
      {/* Na revelação uma rajada fria atravessa o jardim e tudo escurece por um instante. */}
      {reveal && <rect className="nezu-chill" width="680" height="330" fill="#0A1A2A" />}
    </g>
  )
}

/**
 * Ranma, a bandeira entalhada sobre o shōji, entre o lintel e o beiral: ondas (seigaiha) e tarambolas (chidori) vazadas
 * na madeira, por onde a luz de dentro passa em recortes. Um painel em cada vão.
 */
const RANMA_TOP = 98
const WAVES = (a: number, b: number) => Array.from({ length: Math.floor((b - a) / 6) }, (_, k) => {
  const x = a + 3 + k * 6
  return `M${x} 104.6a3 3 0 0 1 6 0M${x + 1} 104.6a2 2 0 0 1 4 0`
}).join('')

function Ranma({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const glow = dawn ? '#3A3024' : lure ? '#F8D890' : ['#E8C880', '#D8B870', '#B89860', '#8A7048', '#3A3024'][s]
  return (
    <g>
      {[[PILLARS[0], PILLARS[1]], [PILLARS[1], PILLARS[2]]].map(([a, b]) => (
        <g key={a}>
          <rect x={a + 3} y={RANMA_TOP} width={b - a - 6} height="8" fill={glow} opacity={0.75} />
          <rect x={a + 3} y={RANMA_TOP} width={b - a - 6} height="8" fill="none" stroke="#1A1410" strokeWidth={1} />
          <path d={WAVES(a + 3, b - 3)} fill="none" stroke="#1A1410" strokeWidth={0.7} />
          {/* As tarambolas voando sobre as ondas. */}
          {[a + 16, a + 38].map((x) => <path key={x} d={`M${x} 101.4q1.6 -1.6 3 0q1.4 -1.6 3 0l-3 1.4Z`} fill="#1A1410" />)}
        </g>
      ))}
    </g>
  )
}

/**
 * Hōzuki em vasos na varanda: as lanternas-chinesas de Obon, cujos cálices vermelhos iluminam o caminho dos mortos;
 * cada pé com as folhas e os balõezinhos laranja pendurados no caule curvo, um deles já rendado (só as nervuras com a
 * baga dentro). O vaso de barro com a borda.
 */
const HOZUKI: Pt[] = [[136, 250], [150, 250]]

function Hozuki({ s }: { s: number }) {
  const dawn = s === DAWN
  const orange = dawn ? '#E86A2A' : '#7A3416'
  return (
    <g>
      {HOZUKI.map(([x, y], k) => (
        <g key={x}>
          <path d={`M${x - 4} ${y}L${x - 5} ${y - 6}H${x + 5}L${x + 4} ${y}Z`} fill={dawn ? '#9A5A3A' : '#2E1A10'} stroke="#100804" strokeWidth={0.3} />
          <path d={`M${x - 5.4} ${y - 6}H${x + 5.4}`} stroke={dawn ? '#B87050' : '#3E2418'} strokeWidth={0.8} />
          <path d={`M${x} ${y - 6}C${x - 1} ${y - 14} ${x + 2} ${y - 20} ${x + 6 - k * 10} ${y - 24}`} fill="none" stroke={dawn ? '#4A6A3A' : '#1A2618'} strokeWidth={0.6} />
          <path d={`M${x} ${y - 10}c-3 -1 -5 -3 -4 -5c2 0 3 2 4 5Zm1 -6c3 -1 5 -3 4 -5c-2 0 -3 2 -4 5Z`} fill={dawn ? '#4A7A3A' : '#16241A'} />
          {[[0.45, 0], [0.7, 1], [0.95, 2]].map(([u, i]) => {
            const [lx, ly] = [x + (6 - k * 10) * u - (1 - u) * 1, y - 6 - 18 * u]
            return i === 2 && k === 1 ? (
              <g key={i}>
                <path d={`M${num(lx)} ${num(ly)}c-2 1 -2.4 4 0 5.4c2.4 -1.4 2 -4.4 0 -5.4Z`} fill="none" stroke={orange} strokeWidth={0.25} />
                <path d={`M${num(lx)} ${num(ly)}v5.4M${num(lx - 1.4)} ${num(ly + 1.6)}q1.4 1 2.8 0`} fill="none" stroke={orange} strokeWidth={0.15} />
                <circle cx={num(lx)} cy={num(ly + 3.4)} r="0.9" fill="#E83A1A" />
              </g>
            ) : (
              <g key={i}>
                <path d={`M${num(lx)} ${num(ly)}v1`} stroke={dawn ? '#4A6A3A' : '#1A2618'} strokeWidth={0.3} />
                <path d={`M${num(lx)} ${num(ly + 1)}c-2.2 .6 -2.6 3.6 0 5c2.6 -1.4 2.2 -4.4 0 -5Z`} fill={orange} />
                <path d={`M${num(lx)} ${num(ly + 1)}v5M${num(lx - 1)} ${num(ly + 1.6)}q-.6 2 1 4.2`} fill="none" stroke={shade(orange, 0.7)} strokeWidth={0.2} />
              </g>
            )
          })}
        </g>
      ))}
    </g>
  )
}

/**
 * O guarda-chuva de papel (janome-gasa, o "olho de serpente") encostado no pilar, fechado: as varetas de bambu, o papel
 * laqueado em vinho com a faixa branca do anel, o cabo e a ponteira. Ao amanhecer o orvalho escorre dele.
 */
function Umbrella({ s }: { s: number }) {
  const dawn = s === DAWN
  return (
    <g transform="rotate(-8 6 250)">
      <path d="M6 250V196" stroke={dawn ? '#A89060' : '#2E2A1E'} strokeWidth={0.8} />
      <path d="M6 200C2 206 2 230 4.6 244H7.4C10 230 10 206 6 200Z" fill={dawn ? '#7A1E2A' : '#2A0C10'} />
      <path d="M4 216C5.4 216.6 6.6 216.6 8 216L8.2 220C6.6 220.6 5.4 220.6 3.8 220Z" fill={dawn ? '#E8E2D2' : '#5A5650'} />
      <path d="M6 200V244M4.4 206C4 218 4.4 232 5 244M7.6 206C8 218 7.6 232 7 244" fill="none" stroke={dawn ? '#5A0E16' : '#16060A'} strokeWidth={0.3} />
      <path d="M5 244H7L6.6 250H5.4Z" fill={dawn ? '#3A3430' : '#0E0C0C'} />
      <path d="M6 196l-.8 -3h1.6Z" fill={dawn ? '#3A3430' : '#0E0C0C'} />
      {dawn && <circle className="nezu-drip" cx="5" cy="244" r="0.5" fill="#E8F0F8" style={{ '--fall': '6px' } as CSSProperties} />}
    </g>
  )
}

/**
 * O Tomozō inteiro, só na revelação: quando vê o esqueleto pela fresta ele pula para trás e o corpo dele aparece por cima
 * da cerca, de braços para o alto, a boca aberta no grito, o topete (chonmage) torto e o kimono de trabalho, antes de
 * sumir caindo do outro lado.
 */
function Tomozo() {
  return (
    <g className="nezu-tomozo-fall">
      <path d="M648 170C646 160 650 152 656 150C662 152 666 160 664 170Z" fill="#3A4A5A" />
      <path d="M648 160L640 146M664 160L672 146" stroke="#3A4A5A" strokeWidth={3} strokeLinecap="round" />
      <path d="M640 146l-2 -3M640 146l-3 -1M672 146l2 -3M672 146l3 -1" stroke="#C8A080" strokeWidth={0.8} strokeLinecap="round" />
      <circle cx="656" cy="143" r="5.4" fill="#C8A080" stroke="#6A4A30" strokeWidth={0.3} />
      <path d="M652 139.6C653 137 659 137 660 139.6Z" fill="#9A8A7A" />
      <path d="M656 137.6L660 134.4L661 135.4L657 138.4Z" fill="#1A1410" />
      <circle cx="654" cy="142.4" r="0.9" fill="#FFFFFF" />
      <circle cx="658.4" cy="142.4" r="0.9" fill="#FFFFFF" />
      <circle cx="654" cy="142.4" r="0.35" fill="#000000" />
      <circle cx="658.4" cy="142.4" r="0.35" fill="#000000" />
      <ellipse cx="656.2" cy="146" rx="1.2" ry="1.4" fill="#3A1010" />
      <path d="M652.4 140.4l1.6 .6M660 140.4l-1.6 .6" stroke="#1A1410" strokeWidth={0.4} />
      <path d="M651 154L656 160L661 154" fill="none" stroke="#E8E2D2" strokeWidth={0.6} />
      {/* As linhas do susto em volta da cabeça. */}
      <path d="M646 136l-3 -3M666 136l3 -3M656 132v-4" stroke="#E8E2D2" strokeWidth={0.5} strokeLinecap="round" />
    </g>
  )
}

/**
 * Relâmpago sem trovão (inazuma) sobre a colina na ventania de 25%: o raio ramificado que aparece de tempos em tempos e
 * o clarão que acende as nuvens por baixo.
 */
const BOLT = 'M520 40L512 62L520 64L506 92L514 94L498 128'
const BOLT_BRANCH = 'M512 62L502 74M506 92L494 100M514 94L522 108'

function Lightning() {
  return (
    <g className="nezu-lightning">
      <rect width="680" height="240" fill="#C8D8F0" opacity={0.18} />
      <path d={BOLT} fill="none" stroke="#C8DCFF" strokeWidth={3} opacity={0.4} />
      <path d={BOLT} fill="none" stroke="#FFFFFF" strokeWidth={1} />
      <path d={BOLT_BRANCH} fill="none" stroke="#E8F0FF" strokeWidth={0.5} />
    </g>
  )
}

// Estrela cadente na isca, de tempos em tempos, riscando sobre a Via Láctea.
function ShootingStar() {
  return (
    <g className="nezu-meteor">
      <path d="M420 20L470 34" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" pathLength={1} />
    </g>
  )
}

/**
 * Tōrō-nagashi ao amanhecer: a lanterninha de papel numa base de madeira que leva a alma embora pela água do lago,
 * com o nome escrito e a luz já fraca, derivando devagar.
 */
function FloatingLantern() {
  return (
    <g className="nezu-float">
      <path d="M28 318H40L39 320H29Z" fill="#6A5A40" />
      <path d="M29 318V310H39V318Z" fill="#F4ECDC" stroke="#8A7A5A" strokeWidth={0.3} />
      <path d="M28.4 310H39.6L39 308.6H29Z" fill="#3A2A1A" />
      <path d="M34 311v6" stroke="#1A1410" strokeWidth={0.5} strokeDasharray="1 0.6" />
      <circle cx="34" cy="316" r="1.4" fill="#F8C860" opacity={0.6} />
      <ellipse cx="34" cy="321.4" rx="7" ry="0.8" fill="#F8D8A0" opacity={0.3} />
    </g>
  )
}

/**
 * Poço (ido) do jardim, atrás da moita de hagi: o bocal de madeira em aduelas com os aros de bambu, a tampa de tábuas
 * meio aberta, a armação com a roldana (kassha), a corda e o balde pendurado. O balde balança com o vento.
 */
const WELL: Pt = [496, 250]

function Well({ s }: { s: number }) {
  const dawn = s === DAWN
  const wood = dawn ? '#8A6A48' : '#24201A'
  const [x, y] = WELL
  return (
    <g>
      <path d={`M${x - 10} ${y - 26}V${y - 10}M${x + 10} ${y - 26}V${y - 10}`} stroke={wood} strokeWidth={1.4} />
      <path d={`M${x - 12} ${y - 26}H${x + 12}`} stroke={wood} strokeWidth={1.8} />
      <circle cx={x} cy={y - 24} r="2" fill={shade(wood, 1.3)} stroke="#0A0806" strokeWidth={0.3} />
      <path d={`M${x - 2} ${y - 24}V${y - 8}M${x + 2} ${y - 24}V${y - 16}`} stroke={dawn ? '#C8B080' : '#4A4232'} strokeWidth={0.3} />
      <g className="nezu-swing" style={{ transformOrigin: `${x + 2}px ${y - 24}px`, '--swing': `${num(2 + WIND[s] * 4)}deg` } as CSSProperties}>
        <path d={`M${x} ${y - 16}h4l-.4 4h-3.2Z`} fill={wood} stroke="#0A0806" strokeWidth={0.3} />
        <path d={`M${x} ${y - 14.6}h4`} stroke={dawn ? '#5A5A5A' : '#16181C'} strokeWidth={0.4} />
      </g>
      <path d={`M${x - 9} ${y}V${y - 10}H${x + 9}V${y}Z`} fill={wood} stroke="#0A0806" strokeWidth={0.4} />
      <path d={Array.from({ length: 6 }, (_, k) => `M${x - 6 + k * 3} ${y - 10}V${y}`).join('')} stroke={shade(wood, 0.7)} strokeWidth={0.3} />
      <path d={`M${x - 9} ${y - 7}H${x + 9}M${x - 9} ${y - 2.6}H${x + 9}`} stroke={dawn ? '#8AA060' : '#2A3420'} strokeWidth={0.8} />
      <path d={`M${x - 10} ${y - 10}L${x - 1} ${y - 12}L${x - 1} ${y - 10}Z`} fill={shade(wood, 1.2)} />
      <ellipse cx={x + 4} cy={y - 10} rx="5" ry="0.8" fill="#020304" />
    </g>
  )
}

/**
 * O túmulo de Otsuyu no Shin-banzui-in, na encosta: a lápide nova com o nome, o sotoba de madeira atrás e, no pé dele,
 * a lanterna de peônia que a acompanha (no conto é assim que o Tomozō descobre quem ela era). Fora da isca o túmulo
 * brilha em fogo-fátuo, mais forte a cada faixa.
 */
const GRAVE: Pt = [452, 176]

function OtsuyuGrave({ s, lure }: { s: number; lure: boolean }) {
  const [x, y] = GRAVE
  const ink = s === DAWN ? '#5A5A70' : '#24304A'
  return (
    <g>
      {!lure && s < DAWN && <Glow id="nezu-grave-glow" at={[x, y - 6]} r={8 + s * 3} color="#86E6F2" strength={0.25 + s * 0.1} />}
      <path d={`M${x + 2} ${y}V${y - 13}l1 -1.4l1 1.4V${y}Z`} fill={shade(ink, 1.3)} />
      <path d={`M${x - 2} ${y}V${y - 8}h4V${y}Z`} fill={shade(ink, 1.5)} />
      <path d={`M${x - 0.6} ${y - 7}v5`} stroke={shade(ink, 0.7)} strokeWidth={0.3} strokeDasharray="0.6 0.4" />
      <path d={`M${x - 3} ${y}h6v1h-6Z`} fill={shade(ink, 1.2)} />
      <path d={`M${x + 5} ${y - 4}l1.6 1l-1.6 1l-1.6 -1Z`} fill={lure ? '#C88A9A' : '#6AB8C8'} />
    </g>
  )
}

/**
 * Bambuzal atrás do muro, no meio: os colmos com os nós, as folhas em leque nas pontas que o vento curva, e os colmos que
 * batem uns nos outros na ventania.
 */
const BAMBOO = Array.from({ length: 9 }, (_, k) => ({ x: 372 + k * 11 + (noise(k + 4801) - 0.5) * 5, top: 100 + noise(k + 4811) * 30 }))

function Bamboo({ s }: { s: number }) {
  const dawn = s === DAWN
  const culm = dawn ? '#5A7A4A' : '#14221A'
  return (
    <g>
      {BAMBOO.map(({ x, top }, k) => (
        <g key={k} className="nezu-pad" style={{ transformOrigin: `${num(x)}px ${WALL_TOP}px`, '--sway': `${num(1 + WIND[s] * 3)}deg`, animationDelay: `${-k * 0.35}s` } as CSSProperties}>
          <path d={`M${num(x)} ${WALL_TOP}Q${num(x + 2)} ${num((top + WALL_TOP) / 2)} ${num(x - 2)} ${num(top)}`} fill="none" stroke={culm} strokeWidth={1.6} />
          {[0.25, 0.5, 0.75].map((u) => <path key={u} d={`M${num(x - 1.2)} ${num(WALL_TOP - (WALL_TOP - top) * u)}h2.4`} stroke={shade(culm, 1.6)} strokeWidth={0.4} />)}
          {[0, 1, 2, 3].map((i) => {
            const [lx, ly] = [x - 2 + (i % 2 ? 3 : -3), top + 4 + i * 6]
            return <path key={i} d={`M${num(x - 1)} ${num(ly - 2)}Q${num(lx)} ${num(ly - 3)} ${num(lx + (i % 2 ? 6 : -6))} ${num(ly + 1)}Q${num(lx)} ${num(ly)} ${num(x - 1)} ${num(ly - 2)}Z`} fill={culm} />
          })}
        </g>
      ))}
    </g>
  )
}

/**
 * O canto do Shinzaburō: atrás do shōji ele reza o sutra sem parar enquanto ela está lá fora, e as sílabas sobem pela
 * luz como fumaça clara; fracas a cada faixa (ele também perde as forças) e caladas ao amanhecer.
 */
const CHANT = [...'南無阿弥陀仏'].map((ch, k) => ({ ch, x: 104 + (k % 3) * 8, delay: k * 0.7 }))

function Chant({ s }: { s: number }) {
  return (
    <g fontSize="4.4" fill="#FFF0C8" textAnchor="middle" opacity={0.7 - s * 0.12}>
      {CHANT.map(({ ch, x, delay }) => (
        <text key={ch + delay} className="nezu-chant" x={x} y="180" style={{ animationDelay: `${delay}s` } as CSSProperties}>{ch}</text>
      ))}
    </g>
  )
}

/**
 * Higanbana, o lírio-aranha vermelho dos cemitérios, que brota no combate em volta do Jizō e do portão: a haste nua, a
 * coroa de pétalas recurvadas e os estames compridos. Brotam mais a cada faixa.
 */
const HIGANBANA: Pt[] = [[590, 296], [598, 300], [632, 296], [560, 282], [524, 288], [640, 304], [578, 304]]

function Higanbana({ s }: { s: number }) {
  return (
    <g>
      {HIGANBANA.slice(0, [2, 3, 5, 7, 7][s]).map(([x, y], k) => (
        <g key={k} className="nezu-sprout" style={{ animationDelay: `${k * 0.2}s`, transformOrigin: `${x}px ${y}px` } as CSSProperties}>
          <path d={`M${x} ${y}Q${x + 1} ${y - 8} ${x} ${y - 14}`} fill="none" stroke="#2A4A2A" strokeWidth={0.5} />
          {Array.from({ length: 6 }, (_, i) => {
            const a = -90 + (i - 2.5) * 28
            const tip = add([x, y - 14], polar(4, a))
            const curl = add(tip, polar(1.6, a + 120))
            const stamen = add([x, y - 14], polar(7, a - 10))
            return (
              <g key={i}>
                <path d={`M${x} ${y - 14}Q${pt(add([x, y - 14], polar(2.6, a - 20)))} ${pt(tip)}Q${pt(add(tip, polar(1, a + 80)))} ${pt(curl)}`} fill="none" stroke={s === DAWN ? '#E0282E' : '#A8141C'} strokeWidth={0.8} strokeLinecap="round" />
                <path d={`M${x} ${y - 14}Q${pt(add([x, y - 14], polar(4, a - 30)))} ${pt(stamen)}`} fill="none" stroke={s === DAWN ? '#E83A3A' : '#B81E24'} strokeWidth={0.2} />
                <circle cx={num(stamen[0])} cy={num(stamen[1])} r="0.25" fill="#E8C040" />
              </g>
            )
          })}
        </g>
      ))}
    </g>
  )
}

// Pardais no beiral do muro ao amanhecer, que bicam e pulam.
function Sparrows() {
  return (
    <g fill="#5A4030">
      {[[232, WALL_TOP - 7], [246, WALL_TOP - 7], [408, WALL_TOP - 7]].map(([x, y], k) => (
        <g key={x} className="nezu-peck" transform={`translate(${x} ${y})`} style={{ animationDelay: `${k * 0.7}s` } as CSSProperties}>
          <path d="M-3 0C-3 -2 -1 -3 1 -2.6C2.6 -3.6 4 -3 4 -1.6L5.2 -1.4L4 -0.8C3.6 0.4 2 0.8 0 0.6L-1 1.6H-1.6L-1.2 0.4Z" />
          <path d="M1.6 -2.4C2.6 -3 3.4 -2.6 3.6 -1.8L2 -1.4Z" fill="#8A6A48" />
          <circle cx="2.8" cy="-2" r="0.3" fill="#0A0A0A" />
          <path d="M-0.4 -1.4C0.6 -0.6 2 -0.6 3 -1" fill="none" stroke="#E8E2D2" strokeWidth={0.3} />
        </g>
      ))}
    </g>
  )
}

// Tufos de capim na beira de baixo do quadro, escuros em contraluz, que o vento deita para a esquerda.
const TUFTS = Array.from({ length: 18 }, (_, k) => ({ x: 8 + k * 38 + (noise(k + 4901) - 0.5) * 20, h: 8 + noise(k + 4911) * 10 }))

function Tufts({ s }: { s: number }) {
  const dawn = s === DAWN
  return (
    <g fill="none" stroke={dawn ? '#3A4A2A' : '#05080A'} strokeLinecap="round">
      {TUFTS.filter(({ x }) => x > 120).map(({ x, h }, k) => (
        <path key={k} className="nezu-herb" d={[-3, -1, 1, 3].map((d) => `M${num(x)} 331Q${num(x + d)} ${num(331 - h * 0.6)} ${num(x + d * 2 - 2)} ${num(331 - h)}`).join('')} strokeWidth={0.7} style={{ transformOrigin: `${num(x)}px 331px`, '--sway': `${num(2 + WIND[s] * 6)}deg`, animationDelay: `${-k * 0.3}s` } as CSSProperties} />
      ))}
    </g>
  )
}

/**
 * Sekimori-ishi, a pedra amarrada com corda de palha que se põe no caminho para dizer "não passe daqui": na pedra do
 * caminho antes da varanda. Fora da isca a corda arrebenta (ela passou mesmo assim).
 */
function Sekimori({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const rope = dawn ? '#8A6A3A' : '#3A2A16'
  return (
    <g transform="translate(160 279)">
      <path d={blob([0, 0], 3.2, 2.8, 5001, 0.2)} fill={dawn ? '#5A5A58' : '#1A1C20'} stroke="#05070A" strokeWidth={0.3} />
      <path d="M-1.6 -2.2C-1 -1.6 1 -1.6 1.6 -2.2" fill="none" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.3} />
      {lure ? (
        <g fill="none" stroke={rope} strokeWidth={0.7}>
          <path d="M-3 0C-2 1.6 2 1.6 3 0M0 -2.8V1.6" />
          <path d="M-1.4 -3.4C-1.4 -5 1.4 -5 1.4 -3.4C0.6 -2.4 -0.6 -2.4 -1.4 -3.4Z" />
          <path d="M0 -4.6l-.4 -1.2M0 -4.6l.6 -1.1" strokeWidth={0.4} />
        </g>
      ) : (
        <g fill="none" stroke={rope} strokeWidth={0.6}>
          <path d="M-3 0C-2.6 1 -1.6 1.4 -1 1.4M3.6 2.4C4.6 2 6 2.6 7 2" />
          <path d="M5 3.4l1 -1.6l1.4 1" strokeWidth={0.4} />
        </g>
      )}
    </g>
  )
}

/**
 * Cordão de lanternas redondas de um bon-odori no bairro, entre os telhados: as lanterninhas vermelhas e brancas
 * penduradas na corda que cede entre dois mastros e o brilho da praça embaixo. Só na isca; no combate a festa se apaga.
 */
const FESTIVAL: [number, number] = [318, 452]
const FESTIVAL_LAMPS = Array.from({ length: 12 }, (_, k) => {
  const u = (k + 0.5) / 12
  return [FESTIVAL[0] + (FESTIVAL[1] - FESTIVAL[0]) * u, 172 + Math.sin(Math.PI * u) * 8] as Pt
})

function Festival() {
  const [a, b] = FESTIVAL
  return (
    <g>
      <Glow id="nezu-festival" at={[(a + b) / 2, 196]} r={70} color="#F8B060" strength={0.18} />
      <path d={`M${a} 196V168M${b} 196V168`} stroke="#121C2E" strokeWidth={1} />
      <path d={`M${a} 170Q${(a + b) / 2} 188 ${b} 170`} fill="none" stroke="#2A2A30" strokeWidth={0.3} />
      {FESTIVAL_LAMPS.map(([x, y], k) => (
        <g key={k} className="nezu-flicker-soft" style={{ animationDelay: `${k * 0.13}s` } as CSSProperties}>
          <ellipse cx={num(x)} cy={num(y + 2)} rx="1.6" ry="2" fill={k % 2 ? '#F8E8C8' : '#E8503A'} />
          <path d={`M${num(x - 1.2)} ${num(y + 0.4)}h2.4M${num(x - 1.2)} ${num(y + 3.6)}h2.4`} stroke="#1A1410" strokeWidth={0.3} />
        </g>
      ))}
    </g>
  )
}

/**
 * Remendos de sakura-bari no shōji: os furos do papel tapados com papel recortado em flor de cerejeira, como se fazia, um
 * pouco mais claros que o resto. E a imagem do Kaion Nyorai que Shinzaburō aperta junto ao peito no combate, brilhando
 * dourada através do papel.
 */
const PATCHES: Pt[] = [[30, 190], [66, 222], [128, 160], [96, 234]]

function ShojiPatches({ s, lure }: { s: number; lure: boolean }) {
  return (
    <g>
      {PATCHES.map(([x, y]) => (
        <path key={x} d={[0, 72, 144, 216, 288].map((a, k) => `${k ? 'L' : 'M'}${pt(add([x, y], polar(2.4, a - 90)))}L${pt(add([x, y], polar(1.4, a - 54)))}`).join('') + 'Z'} fill="#FFF8E8" opacity={s === DAWN ? 0.6 : 0.35} />
      ))}
      {!lure && s < DAWN && (
        <g className="nezu-flicker-soft">
          <Glow id="nezu-kaion-glow" at={[120, 214]} r={10} color="#F8D870" strength={0.6} />
          <path d="M118 218C118 214 119 212 120 211C121 212 122 214 122 218Z" fill="#F8D870" opacity={0.8} />
        </g>
      )}
    </g>
  )
}

/**
 * Louva-a-deus (kamakiri) na cerca de bambu, de patas dobradas, virando a cabeça triangular para o jardim; fora da isca
 * ele abre as asas e ergue as patas, como faz diante de uma ameaça.
 */
function Mantis({ lure }: { lure: boolean }) {
  return (
    <g transform="translate(193 228) rotate(-70)" fill="#3A5A2A" stroke="#1A2A12" strokeWidth={0.15}>
      <path d="M0 0C3 -0.6 7 -0.6 10 0C7 0.8 3 0.8 0 0Z" />
      <path d="M10 0l2 -1l.8 .8l-1.6 1Z" />
      <path d={lure ? 'M8 0l1.6 2.4l2.4 -1M7 0l1 2.6l2.6 -.4' : 'M8 0l2 -3.4l2.6 -1.6M7 0l1.4 -3.6l2.6 -.8'} fill="none" strokeWidth={0.4} />
      <path d="M4 0.4l-1 2.4M2.4 0.4l-1.6 2M4 -0.4l-1 -2.4M2.4 -0.4l-1.6 -2" fill="none" strokeWidth={0.3} />
      {!lure && <path d="M2 0C0 -3 4 -5 6 -1Z" fill="#8AAA6A" opacity={0.7} />}
    </g>
  )
}

/**
 * Feixes de luar que descem pelos vãos das nuvens na noite clara (isca e 87,5%), pálidos, sobre o jardim.
 */
function MoonBeams({ s, lure }: { s: number; lure: boolean }) {
  if (!lure && s > 0) return null
  return (
    <g fill="#C8D8F0" opacity={0.05}>
      <path d="M100 66L230 330H290L120 62Z" />
      <path d="M110 64L350 330H380L124 62Z" />
    </g>
  )
}

/**
 * Cachorro vadio na frente, à direita: no combate ele sente a morta e uiva para ela de focinho para cima, o pelo das
 * costas eriçado e o rabo entre as pernas; quanto mais ela se desfaz, mais ele recua. Ao amanhecer dorme enrolado.
 */
function Dog({ s }: { s: number }) {
  const fur = s === DAWN ? '#8A6A48' : '#1A1612'
  if (s === DAWN) {
    return (
      <g transform="translate(648 318)" fill={fur}>
        <path d="M-10 0C-11 -4 -6 -7 0 -7C6 -7 10 -4 9 0Z" />
        <path d="M-9 -2C-12 -3 -13 -6 -10 -7C-8 -7 -7 -5 -7 -3Z" />
        <path d="M-11 -6l-1 -2l2 1Z" />
        <path d="M-10.4 -4.4q.6 .3 1.2 0" fill="none" stroke="#0A0806" strokeWidth={0.3} />
      </g>
    )
  }
  return (
    <g transform={`translate(${648 + s * 4} 318)`} fill={fur}>
      <path d="M-8 0V-6C-8 -9 -4 -10 2 -10C6 -10 8 -8 8 -5V0H6V-4H-5V0Z" />
      <path d="M-6 -9l1 -2l1 2l1 -2.4l1 2.4l1 -2l1 2" fill={fur} />
      <path d="M-8 -8C-10 -12 -12 -16 -12 -20C-11 -22 -8 -22 -7 -20L-5 -11Z" />
      <path d="M-12 -20L-16 -25L-13 -21Z" />
      <path d="M-9 -21l-1 -3l2 2Z" />
      <circle cx="-10.4" cy="-19.4" r="0.4" fill="#C8C870" />
      <path className="nezu-howl" d="M-17 -27q-3 -2 -2 -5M-19 -25q-4 -1 -4 -5M-21 -23q-5 0 -6 -5" fill="none" stroke="#C8D0D8" strokeWidth={0.4} opacity={0.6} />
      <path d="M8 -4C10 -2 9 1 6 2" fill="none" stroke={fur} strokeWidth={1.2} strokeLinecap="round" />
      <path d="M-7 0V2M-4.6 0V2M5 0V2M7 0V2" stroke={fur} strokeWidth={1.4} />
    </g>
  )
}

// Mariposas pequenas em volta da lanterna de Gifu enquanto ela está acesa.
function GifuMoths({ s, lure }: { s: number; lure: boolean }) {
  if (STILL || (s >= 3 && !lure) || s === DAWN) return null
  const [x, y] = GIFU
  return (
    <g fill="#E8E0C8">
      {[[8, 5, 2.6], [11, 7, 3.4]].map(([rx, ry, dur]) => (
        <g key={rx}>
          <animateMotion path={`M${x + rx} ${y + 30}a${rx} ${ry} 0 1 1 ${-2 * rx} 0a${rx} ${ry} 0 1 1 ${2 * rx} 0`} dur={`${dur}s`} repeatCount="indefinite" />
          <g className="nezu-bat" style={{ animationDuration: '0.1s' } as CSSProperties}>
            <path d="M0 0l-2 -1.2l-.4 1.2l.4 1.2Z M0 0l2 -1.2l.4 1.2l-.4 1.2Z" />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * Shishi-odoshi junto da bacia: o bambu que gira num eixo entre dois mourões, enche devagar com o fio de água da calha,
 * tomba, despeja e volta batendo na pedra (o "kon" que espanta os bichos e marca o silêncio do jardim). A batida aparece
 * escrita quando o tubo volta.
 */
const SHISHI: Pt = [214, 280]

function ShishiOdoshi({ s }: { s: number }) {
  const dawn = s === DAWN
  const bamboo = dawn ? '#9AAA60' : '#2A3420'
  const [x, y] = SHISHI
  return (
    <g>
      <path d={blob([x + 9, y + 4], 3, 1.6, 5101, 0.2)} fill={dawn ? '#7A766C' : '#24282C'} />
      <path d={`M${x - 1.6} ${y + 4}V${y - 6}M${x + 1.6} ${y + 4}V${y - 6}`} stroke={dawn ? '#6A5A40' : '#1E1A14'} strokeWidth={1} />
      <path d={`M${x - 14} ${y - 16}L${x - 4} ${y - 10}`} stroke={bamboo} strokeWidth={1.4} strokeLinecap="round" />
      {!STILL && <path className="nezu-trickle" d={`M${x - 4} ${y - 10}V${y - 7}`} stroke="#C8DCE8" strokeWidth={0.3} />}
      <g className="nezu-shishi" style={{ transformOrigin: `${x}px ${y - 5}px` } as CSSProperties}>
        <path d={`M${x - 8} ${y - 8}L${x + 9} ${y - 2}L${x + 8.4} ${y - 0.4}L${x - 8.6} ${y - 6.4}Z`} fill={bamboo} stroke="#0A0C08" strokeWidth={0.3} />
        <path d={`M${x - 8} ${y - 8}l-.6 1.6`} stroke="#0A0C08" strokeWidth={0.6} />
        <path d={`M${x + 1} ${y - 5}l-.3 1.4`} stroke={shade(bamboo, 1.6)} strokeWidth={0.4} />
      </g>
      <circle cx={x} cy={y - 5} r="0.5" fill="#0A0806" />
      <text className="nezu-kon" x={x + 10} y={y - 4} fontSize="4" fill="#E8E2D2" opacity={0.7}>コン</text>
    </g>
  )
}

/**
 * O que o Tomozō viu pela fresta, em sombra no shōji, só na isca e só de relance (quando a chama da vela dá um pulo): ao
 * lado do Shinzaburō, ajoelhado lendo, um esqueleto de mulher de cabelo comprido o abraça pelo pescoço. É o único lugar
 * em que a verdade aparece antes da revelação.
 */
const TRUTH_RIBS = Array.from({ length: 5 }, (_, k) => {
  const y = 206 + k * 4
  return `M133 ${y}C129 ${y - 1} 126 ${y + 1} 125 ${y + 3}`
})

function Truth() {
  return (
    <g className="nezu-truth" fill="#2A1E14" stroke="#2A1E14" strokeLinecap="round">
      {/* O cabelo solto que desce pelas costas. */}
      <path d="M131 186C138 186 141 194 140 204C139 216 141 228 144 238L138 238C135 226 134 214 134 204Z" stroke="none" />
      <circle cx="131" cy="191" r="5.2" stroke="none" />
      <path d="M127.6 195.6C127 198 128 200 130.6 200.4C132.6 200 133.4 198.4 133 196.4Z" stroke="none" />
      <circle cx="128.6" cy="190.6" r="1.3" fill="#E8C880" stroke="none" opacity={0.7} />
      <path d="M129.4 194.4l.6 1.2" stroke="#E8C880" strokeWidth={0.5} opacity={0.6} />
      {/* Coluna, costelas e bacia ajoelhada. */}
      <path d="M133 200C134 210 134 222 132 232" fill="none" strokeWidth={1.4} strokeDasharray="1.4 0.6" />
      <path d={TRUTH_RIBS.join('')} fill="none" strokeWidth={0.9} />
      <path d="M128 232C130 229 136 229 138 233C136 236 130 236 128 232Z" stroke="none" />
      <path d="M131 234L144 240L132 246M136 236L146 244" fill="none" strokeWidth={1.3} />
      {/* Os braços de osso em volta do pescoço dele, com os dedos compridos. */}
      <path d="M131 202L122 204L112 196M133 204L126 210L116 200" fill="none" strokeWidth={1} />
      <path d="M112 196l-2 -2M112 196l-2.4 -.6M112 196l-2 1M116 200l-2.6 -1M116 200l-2.2 .6" fill="none" strokeWidth={0.5} />
    </g>
  )
}

/**
 * O mosquiteiro (kaya) armado no quarto, em sombra no shōji: a caixa de rede verde pendurada pelos cantos, onde o
 * Shinzaburō se esconde no conto; a trama aparece contra a luz da lamparina e ondula quando o vento entra.
 */
function Kaya({ s }: { s: number }) {
  const mesh = Array.from({ length: 12 }, (_, k) => `M${92 + k * 4} 168V246`).join('') + Array.from({ length: 10 }, (_, k) => `M90 ${170 + k * 8}H140`).join('')
  return (
    <g className="nezu-kaya" opacity={s === DAWN ? 0.15 : 0.3}>
      <path d="M90 168L92 166H138L140 168V246H90Z" fill="#3A5A3A" opacity={0.3} />
      <path d={mesh} stroke="#2A4A2A" strokeWidth={0.2} opacity={0.5} />
      <path d="M90 168H140M90 168L84 156M140 168L146 156" fill="none" stroke="#1A2A1A" strokeWidth={0.5} />
      <path d="M90 246H140" stroke="#8A2A2A" strokeWidth={1} opacity={0.6} />
    </g>
  )
}

/**
 * Sudare de bambu meio enrolada sob o beiral, no vão da direita: as tiras finas com os fios de amarrar, o rolo em cima
 * e as duas cordas com borla que a seguram; balança com o vento.
 */
function Sudare({ s }: { s: number }) {
  const dawn = s === DAWN
  const reed = dawn ? '#B89A60' : '#3A3020'
  const [a, b] = [PILLARS[1] + 4, PILLARS[2] - 4]
  return (
    <g className="nezu-sudare" style={{ transformOrigin: `${(a + b) / 2}px 92px`, '--sway': `${num(0.6 + WIND[s] * 2)}deg` } as CSSProperties}>
      <rect x={a} y="92" width={b - a} height="10" fill={reed} opacity={0.9} />
      <path d={Array.from({ length: 6 }, (_, k) => `M${a} ${93.4 + k * 1.6}H${b}`).join('')} stroke={shade(reed, 0.7)} strokeWidth={0.3} />
      <path d={[0.2, 0.5, 0.8].map((u) => `M${num(a + (b - a) * u)} 92V102`).join('')} stroke={shade(reed, 0.5)} strokeWidth={0.4} />
      <ellipse cx={(a + b) / 2} cy="102.6" rx={(b - a) / 2} ry="1.8" fill={shade(reed, 0.85)} stroke={shade(reed, 0.5)} strokeWidth={0.3} />
      {[a + 6, b - 6].map((x) => (
        <g key={x}>
          <path d={`M${x} 92V106`} stroke={dawn ? '#9E1E2C' : '#3A0E14'} strokeWidth={0.5} />
          <path d={`M${x - 0.8} 106h1.6l.4 4h-2.4Z`} fill={dawn ? '#9E1E2C' : '#3A0E14'} />
        </g>
      ))}
    </g>
  )
}

/**
 * Os geta do Shinzaburō na pedra de descalçar (kutsunugi-ishi) ao pé da varanda, um torto do outro: a tábua, os dois
 * dentes e o hanao preto. No combate um deles está virado (ele correu para dentro).
 */
function ShinzaburoGeta({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const wood = dawn ? '#A88A60' : '#2A2218'
  return (
    <g>
      <path d={blob([118, 258], 16, 4, 5201, 0.15)} fill={dawn ? '#6A6660' : '#1C1E22'} stroke="#05070A" strokeWidth={0.3} />
      {[[110, 255, -6], [124, 256, lure ? 8 : 160]].map(([x, y, turn]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(1 .5)`}>
          <rect x="-5" y="-2" width="10" height="4" rx="1" fill={wood} stroke="#0A0806" strokeWidth={0.3} />
          {turn > 90 ? (
            <path d="M-3.4 -2v-2M3.4 -2v-2" stroke={wood} strokeWidth={1.4} />
          ) : (
            <path d="M-4 0Q-1 -2.4 1 0M1 0Q-1 2.4 -4 0M-1 -1.2l1 1.2" fill="none" stroke="#0A0A0A" strokeWidth={0.6} />
          )}
        </g>
      ))}
    </g>
  )
}

/**
 * Goi-sagi, a garça-noturna parada na beira do lago num pé só: o dorso cinza-azulado, o boné preto com as duas plumas
 * brancas compridas e o olho vermelho. No combate ela brilha em azul (o aosagi-bi, o fogo da garça que os antigos viam
 * nas noites de assombração) e, na revelação, levanta voo.
 */
function Heron({ s, lure, reveal }: { s: number; lure: boolean; reveal: boolean }) {
  const dawn = s === DAWN
  const glow = !lure && !dawn
  return (
    <g className={reveal ? 'nezu-heron-flee' : 'nezu-heron'} transform="translate(116 298)">
      {glow && <Glow id="nezu-aosagi" at={[0, -10]} r={14} color="#6AC8F0" strength={0.4 + s * 0.1} />}
      <path d="M0 0V-8M0 -8l-.4 -1" stroke={dawn ? '#C8A040' : '#4A4020'} strokeWidth={0.5} />
      <path d="M-1.6 0h3.2" stroke={dawn ? '#C8A040' : '#4A4020'} strokeWidth={0.3} />
      <path d="M-5 -10C-5 -14 -1 -17 4 -16C7 -15 8 -12 6 -9C4 -8 -2 -7 -5 -10Z" fill={glow ? '#6A8AA8' : dawn ? '#7A8A98' : '#2A3440'} />
      <path d="M-5 -10L-9 -8.6L-5 -11Z" fill={glow ? '#5A7A98' : '#20282E'} />
      <path d="M-2 -11C0 -10 3 -10.4 5 -12" fill="none" stroke={glow ? '#A8C8E8' : '#3A4A58'} strokeWidth={0.4} />
      <path d="M-2 -9.6C-1 -8 1 -7.6 3 -8.4" fill="#E8ECF0" opacity={glow ? 0.9 : 0.5} />
      <circle cx="-2.6" cy="-17" r="2.6" fill={glow ? '#3A4A6A' : '#141820'} />
      <path d="M-5 -17L-9.4 -16.4L-5 -16Z" fill="#1A1A1A" />
      <circle cx="-3.6" cy="-17.2" r="0.5" fill="#E8302A" />
      <path d="M-1 -18C2 -18 5 -16 7 -13M-0.6 -17.4C2.4 -17 5 -15 6.4 -12.4" fill="none" stroke="#F0F4F8" strokeWidth={0.25} />
    </g>
  )
}

/**
 * O canteiro de peônias ao lado da lanterna de pedra, a flor da Otsuyu: três touceiras com as folhas recortadas em três
 * lobos, os botões redondos e as flores abertas em camadas de pétalas franzidas, rosa e branca, com o miolo amarelo.
 * Na isca estão no auge; a cada faixa murcham, perdem pétalas para o chão e pendem; ao amanhecer só sobram as hastes e
 * um botão novo.
 */
const PEONY_BED: [Pt, string, number][] = [[[322, 262], '#E89AB0', 1], [[334, 266], '#F4EEF0', 0.9], [[346, 261], '#D86A8A', 0.8]]
const PEONY_LEAF = 'M0 0C-2 -1 -4 -1 -5 -3C-3.6 -3.4 -2.4 -3 -1.6 -2.2C-2 -3.6 -1.6 -5 -0.2 -5.6C0.4 -4.2 0.4 -3 0 -2C1 -3 2.4 -3.4 3.6 -3C3 -1.4 1.6 -0.4 0 0Z'

function PeonyBed({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const wilt = lure ? 0 : dawn ? 4 : s
  const leaf = dawn ? '#4A6A3A' : '#1E3A24'
  return (
    <g>
      <path d={blob([334, 268], 18, 3, 6001, 0.2)} fill="#05070A" opacity={0.5} />
      {PEONY_BED.map(([[x, y], color, k], i) => (
        <g key={x}>
          {[-30, 10, 40, -60, 70].map((a, j) => (
            <path key={a} d={PEONY_LEAF} fill={shade(leaf, 1 + j * 0.06)} stroke={shade(leaf, 0.6)} strokeWidth={0.2} transform={`translate(${x + (j - 2) * 2} ${y + 4}) rotate(${a + wilt * 8}) scale(${k * 1.2})`} />
          ))}
          <path d={`M${x} ${y + 5}C${x} ${y + 2} ${x + wilt * 0.8} ${y - 2 + wilt} ${x + wilt * 1.4} ${y - 5 + wilt * 1.6}`} fill="none" stroke={shade(leaf, 1.2)} strokeWidth={0.5} />
          {wilt < 4 && (
            <g transform={`translate(${x + wilt * 1.4} ${y - 5 + wilt * 1.6}) rotate(${wilt * 22}) scale(${k * (1 - wilt * 0.12)})`}>
              {[0, 1, 2].map((ring) => Array.from({ length: 7 - ring }, (_, p) => {
                const [dx, dy] = polar(3.4 - ring * 1.1, p * (360 / (7 - ring)) + ring * 20)
                return <ellipse key={`${ring}-${p}`} cx={num(dx)} cy={num(dy * 0.6)} rx={num(2.2 - ring * 0.4)} ry={num(1.6 - ring * 0.3)} fill={shade(color, 1 - ring * 0.08 - wilt * 0.1)} stroke={shade(color, 0.7)} strokeWidth={0.15} transform={`rotate(${num(p * 51)} ${num(dx)} ${num(dy * 0.6)})`} />
              }))}
              <circle r="1" fill="#E8C040" />
              {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={num(polar(0.8, a)[0])} cy={num(polar(0.8, a)[1])} r="0.2" fill="#C89A20" />)}
            </g>
          )}
          {/* O botão ainda fechado, o único que sobra ao amanhecer. */}
          <path d={`M${x - 3} ${y + 4}C${x - 3.4} ${y} ${x - 4} ${y - 2} ${x - 4.6} ${y - 3}`} fill="none" stroke={shade(leaf, 1.2)} strokeWidth={0.4} />
          <circle cx={x - 4.6} cy={y - 3.8} r={dawn ? 1.4 : 1.1} fill={shade(color, 0.85)} stroke={leaf} strokeWidth={0.3} />
          <path d={`M${x - 5.6} ${y - 3.4}l1 -0.4l1 0.6`} fill="none" stroke={leaf} strokeWidth={0.3} />
          {/* Pétalas caídas, mais a cada faixa. */}
          {Array.from({ length: Math.min(wilt * 2, 6) }, (_, p) => (
            <ellipse key={p} cx={tenth(x - 6 + noise(i * 10 + p + 6011) * 14)} cy={tenth(y + 6 + noise(i * 10 + p + 6021) * 3)} rx="1" ry="0.4" fill={shade(color, 0.8 - wilt * 0.05)} transform={`rotate(${tenth(noise(p + 6031) * 180)} ${tenth(x - 6 + noise(i * 10 + p + 6011) * 14)} ${tenth(y + 6 + noise(i * 10 + p + 6021) * 3)})`} />
          ))}
        </g>
      ))}
    </g>
  )
}

/**
 * Coruja (fukurō) num galho do pinheiro, a ave que dizem anunciar a morte: o corpo redondo de penas rajadas, o disco
 * facial claro, os olhos grandes que piscam devagar e a cabeça que gira para o jardim quando a moça chega. Ao amanhecer
 * voou embora.
 */
function Owl({ lure }: { lure: boolean }) {
  const eye = lure ? '#F0C040' : '#9ADCE8'
  return (
    <g transform="translate(252 166)">
      <path d="M-3 3.4l-0.6 1.4M-2 3.6l0 1.4M1.6 3.6l0.4 1.4M2.6 3.4l0.8 1.2" stroke="#6A5A3A" strokeWidth={0.4} strokeLinecap="round" />
      <path d="M-4 -2C-4.6 2 -3 4 0 4.2C3 4 4.6 2 4 -2C3.4 -4.6 -3.4 -4.6 -4 -2Z" fill="#5A4632" />
      <path d="M-2.6 0C-2.6 2.4 -1.4 3.6 0 3.6C1.4 3.6 2.6 2.4 2.6 0C1.6 -1 -1.6 -1 -2.6 0Z" fill="#8A7458" />
      {[[-1.6, 0.8], [0, 1.4], [1.6, 0.8], [-0.8, 2.4], [0.8, 2.4]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 0.5} ${y}l0.5 0.5l0.5 -0.5`} fill="none" stroke="#3A2A1A" strokeWidth={0.2} />)}
      <path d="M-4 -1C-5 1 -4.6 3 -3.4 4M4 -1C5 1 4.6 3 3.4 4" fill="none" stroke="#3A2A1A" strokeWidth={0.4} />
      <g className="nezu-owl-turn">
        <path d="M-3.6 -3.6C-4 -6.4 -2.6 -8 0 -8C2.6 -8 4 -6.4 3.6 -3.6C2.6 -2.4 -2.6 -2.4 -3.6 -3.6Z" fill="#5A4632" />
        <path d="M-3.4 -7.4l-0.6 -1.6l1.6 0.8M3.4 -7.4l0.6 -1.6l-1.6 0.8" fill="#5A4632" stroke="#3A2A1A" strokeWidth={0.15} />
        <circle cx="-1.5" cy="-5.2" r="1.6" fill="#C8B490" />
        <circle cx="1.5" cy="-5.2" r="1.6" fill="#C8B490" />
        <g className="nezu-owl-blink">
          <circle cx="-1.5" cy="-5.2" r="0.9" fill={eye} />
          <circle cx="1.5" cy="-5.2" r="0.9" fill={eye} />
          <circle cx="-1.4" cy="-5.2" r="0.45" fill="#0A0A0A" />
          <circle cx="1.6" cy="-5.2" r="0.45" fill="#0A0A0A" />
          <circle cx="-1.2" cy="-5.5" r="0.15" fill="#FFFFFF" />
          <circle cx="1.8" cy="-5.5" r="0.15" fill="#FFFFFF" />
        </g>
        <path d="M-0.4 -4.2L0 -3.2L0.4 -4.2Z" fill="#3A2A1A" />
      </g>
    </g>
  )
}

/**
 * A corrente de chuva (kusari-doi) que desce do canto do beiral até a pedra, no lugar do cano: elos de cobre em copinhos
 * encaixados, esverdeados de azinhavre, com a pedra redonda embaixo. Na garoa a água desce por ela em gotas.
 */
const CHAIN_CUPS = Array.from({ length: 14 }, (_, k) => 92 + k * 11)

function KusariDoi({ s }: { s: number }) {
  const dawn = s === DAWN
  const copper = dawn ? ['#6A9A88', '#3A5A4E'] : ['#2E4A44', '#14241F']
  return (
    <g>
      <path d="M166 88V250" stroke={copper[1]} strokeWidth={0.4} />
      {CHAIN_CUPS.map((y) => (
        <g key={y}>
          <path d={`M163.6 ${y}h4.8l-1 4.2h-2.8Z`} fill={copper[0]} stroke={copper[1]} strokeWidth={0.25} />
          <path d={`M164 ${y + 0.6}h4`} stroke={shade(copper[0], 1.4)} strokeWidth={0.3} opacity={0.5} />
          <path d={`M166 ${y + 4.2}v6.8`} stroke={copper[1]} strokeWidth={0.6} />
        </g>
      ))}
      <ellipse cx="166" cy="252" rx="5" ry="1.8" fill={dawn ? '#7A766C' : '#24282C'} stroke="#0A0C0E" strokeWidth={0.3} />
      {!dawn && s === 3 && [0, 1, 2].map((k) => <ellipse key={k} className="nezu-chain-drip" cx="166" cy={96 + k * 50} rx="0.4" ry="0.8" fill="#A8C8D8" style={{ animationDelay: `${k * 0.4}s` } as CSSProperties} />)}
    </g>
  )
}

/**
 * Teru-teru bōzu pendurado no beiral, o boneco de pano que as crianças fazem para pedir tempo bom: a cabeça de pano
 * amarrada com fio, a saia que o vento balança e o rosto a tinta, que sorri na isca e vai ficando triste a cada faixa
 * (quando chove, alguém o virou de cabeça para baixo). Ao amanhecer sorri de novo.
 */
function TeruTeru({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const mood = lure || dawn ? 0 : s
  const cloth = dawn ? '#F4F0E8' : '#C8C4BC'
  return (
    <g className="nezu-teru" transform={`translate(104 86) ${mood === 3 ? 'rotate(180 0 14)' : ''}`} style={{ '--swing': `${3 + s * 3}deg`, transformOrigin: '104px 86px' } as CSSProperties}>
      <path d="M0 0V8" stroke="#8A8478" strokeWidth={0.25} />
      <path d="M-4.6 18C-4 14 -2 12.6 0 12.6C2 12.6 4 14 4.6 18C3 17 2 18.4 0.6 17.4C-0.6 18.4 -2 17 -3 18.2C-3.6 17.4 -4 17.6 -4.6 18Z" fill={cloth} stroke="#8A8478" strokeWidth={0.2} />
      <circle cy="10.6" r="3" fill={cloth} stroke="#8A8478" strokeWidth={0.2} />
      <path d="M-1.6 12.8C-0.6 13.4 0.6 13.4 1.6 12.8" fill="none" stroke="#B82434" strokeWidth={0.5} />
      <path d={mood < 2 ? 'M-1.4 10.2v0.4M1.4 10.2v0.4' : 'M-1.8 9.8l0.8 0.6M1.8 9.8l-0.8 0.6'} stroke="#1A1410" strokeWidth={0.35} strokeLinecap="round" />
      <path d={['M-1 11.6Q0 12.4 1 11.6', 'M-1 11.8Q0 12.2 1 11.8', 'M-1 12Q0 11.6 1 12', 'M-1 12.2Q0 11.4 1 12.2'][mood]} fill="none" stroke="#1A1410" strokeWidth={0.3} strokeLinecap="round" />
      {mood >= 2 && <path d="M1.6 10.8c0.2 0.6 0.2 1.2 -0.1 1.6" fill="none" stroke="#5A8AA8" strokeWidth={0.25} />}
    </g>
  )
}

/**
 * Gaiola de vaga-lumes (hotaru-kago) pendurada no canto da varanda: a armação de bambu em casinha, a tela fina e os
 * vaga-lumes presos que piscam lá dentro. Fora da isca eles se apagam um a um; ao amanhecer a portinha está aberta e a
 * gaiola vazia.
 */
const CAGED = [[-2, 4.4], [1.4, 6.2], [-0.6, 8], [2, 3.6], [0.4, 5.2]]

function HotaruKago({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const alive = lure ? CAGED.length : dawn ? 0 : Math.max(0, 4 - s)
  return (
    <g transform="translate(138 90)">
      <path d="M0 0V4" stroke="#5A4A2A" strokeWidth={0.3} />
      <path d="M-4.6 4L0 1.4L4.6 4Z" fill="#8A6A3A" stroke="#4A3A1A" strokeWidth={0.2} />
      <rect x="-4" y="4" width="8" height="6.6" fill="#0E1A1A" opacity={0.4} />
      {alive > 0 && <circle className="nezu-glow" cx="0" cy="7" r="5" fill="#D8F070" opacity={0.08 * alive} />}
      {CAGED.slice(0, alive).map(([x, y], k) => <circle key={k} className="nezu-kago-blink" cx={x} cy={y + 1.4} r="0.35" fill="#F0FF90" style={{ animationDelay: `${k * 0.37}s` } as CSSProperties} />)}
      {[-4, -2, 0, 2, 4].map((x) => <path key={x} d={`M${x} 4V10.6`} stroke="#8A6A3A" strokeWidth={x % 4 ? 0.15 : 0.4} />)}
      <path d="M-4 7.2H4" stroke="#8A6A3A" strokeWidth={0.12} />
      <path d="M-4.4 10.6H4.4V11.4H-4.4Z" fill="#6A4A2A" />
      {dawn ? <path d="M1 6.6L3.6 5.2V9L1 10Z" fill="none" stroke="#8A6A3A" strokeWidth={0.25} /> : <path d="M1 6.6H3V10H1Z" fill="none" stroke="#8A6A3A" strokeWidth={0.2} />}
    </g>
  )
}

/**
 * A bandeja de fumo (tabako-bon) esquecida na varanda: a caixa de madeira com a alça, o braseiro de cerâmica com a brasa,
 * o tubo de bambu para a cinza e o cachimbo comprido (kiseru) de bocal e fornilho de latão. Na isca a brasa ainda solta um
 * fio de fumaça; depois se apaga.
 */
function Tabakobon({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const wood = dawn ? '#8A6A44' : '#3A2A1C'
  return (
    <g transform={`translate(118 ${ENGAWA - 2})`}>
      <path d="M-7 0H7V-5H-7Z" fill={wood} stroke="#100A06" strokeWidth={0.3} />
      <path d="M-7 -5C-6 -11 6 -11 7 -5" fill="none" stroke={wood} strokeWidth={0.8} />
      <path d="M-6.4 -1.2H6.4" stroke={shade(wood, 1.3)} strokeWidth={0.2} />
      <path d="M-6 -5C-6 -7.4 -1.6 -7.4 -1.6 -5Z" fill={dawn ? '#A86A3A' : '#5A2A1A'} stroke="#100A06" strokeWidth={0.2} />
      <ellipse cx="-3.8" cy="-6" rx="1.4" ry="0.5" fill="#8A8278" />
      {lure && <circle cx="-3.8" cy="-6.2" r="0.5" fill="#F08A2A" className="nezu-glow" />}
      <rect x="2" y="-8.6" width="2.2" height="3.6" fill={dawn ? '#A8B068' : '#3A4224'} stroke="#100A06" strokeWidth={0.2} />
      <path d="M2 -7.6h2.2" stroke="#100A06" strokeWidth={0.2} />
      <path d="M-10 -1.6L6 -5.6" stroke="#2A1A10" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M-10.6 -1.4L-8.6 -1.9M4.6 -5.2L6.6 -5.8" stroke="#C8A050" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M6.6 -5.8l0.4 -1" stroke="#C8A050" strokeWidth={0.8} />
      {lure && <path className="nezu-smoke" d="M-3.8 -7c-1 -2 1 -3.4 0 -5.4c-1 -2 0.6 -3.4 -0.2 -5" fill="none" stroke="#C8C0B8" strokeWidth={0.35} opacity={0.6} />}
    </g>
  )
}

/**
 * Balde de madeira (teoke) com a concha (hishaku) junto da varanda, da água que se joga no chão quente à tarde: as aduelas,
 * os dois aros de bambu trançado, a água escura com o reflexo da lua e a concha atravessada.
 */
function Teoke({ s }: { s: number }) {
  const dawn = s === DAWN
  const wood = dawn ? '#A8885A' : '#3E3020'
  return (
    <g transform="translate(184 276)">
      <ellipse cx="1" cy="0.6" rx="7" ry="1.8" fill="#05070A" opacity={0.5} />
      <path d="M-5.4 -9L-4.6 0H4.6L5.4 -9Z" fill={wood} stroke="#100A06" strokeWidth={0.3} />
      {[-3.6, -1.8, 0, 1.8, 3.6].map((x) => <path key={x} d={`M${x} -9L${x * 0.86} 0`} stroke="#100A06" strokeWidth={0.15} opacity={0.6} />)}
      {[-7.4, -2.4].map((y) => <path key={y} d={`M-5.3 ${y}H5.3`} stroke={dawn ? '#C8B068' : '#5A5030'} strokeWidth={0.8} />)}
      <ellipse cy="-9" rx="5.4" ry="1.4" fill={wood} stroke="#100A06" strokeWidth={0.25} />
      <ellipse cy="-8.8" rx="4.8" ry="1.1" fill={dawn ? '#8AA8B8' : '#0A1420'} />
      <ellipse cx="-1.4" cy="-8.9" rx="0.9" ry="0.3" fill="#E8F0F8" opacity={0.45} />
      <path d="M-3 -9.4L9 -14" stroke={wood} strokeWidth={0.6} strokeLinecap="round" />
      <path d="M-4.4 -10.6C-4.4 -8.4 -1.6 -8.4 -1.6 -10.6Z" fill={shade(wood, 1.2)} stroke="#100A06" strokeWidth={0.2} transform="rotate(-20 -3 -9.4)" />
    </g>
  )
}

/**
 * Fogos de artifício ao longe, sobre Yanaka, na isca (a festa de Obon do outro lado do rio): bolas de faíscas que se
 * abrem e caem em chorão, cada uma no seu tempo, e o clarão no céu. Todas no laranja apagado da pólvora de Edo: as cores
 * (rosa, azul) só vieram na era Meiji, com os sais importados.
 */
const HANABI: [Pt, string, number][] = [[[480, 72], '#F0A040', 0], [[540, 56], '#E07838', 1.6], [[506, 92], '#F2B45C', 3.1]]

function Hanabi() {
  return (
    <g>
      {HANABI.map(([[x, y], color, d]) => (
        <g key={x} className="nezu-hanabi" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` } as CSSProperties}>
          <circle cx={x} cy={y} r="14" fill={color} opacity={0.08} />
          {Array.from({ length: 16 }, (_, k) => {
            const [dx, dy] = polar(10, k * 22.5)
            return (
              <g key={k}>
                <path d={`M${x + dx * 0.3} ${y + dy * 0.3}Q${x + dx} ${y + dy} ${x + dx * 1.1} ${y + dy * 1.1 + 3}`} fill="none" stroke={color} strokeWidth={0.35} strokeLinecap="round" opacity={0.8} />
                <circle cx={num(x + dx * 1.1)} cy={num(y + dy * 1.1 + 3)} r="0.4" fill="#FFD9A0" />
              </g>
            )
          })}
          <circle cx={x} cy={y} r="1" fill="#FFE6C0" />
        </g>
      ))}
    </g>
  )
}

/**
 * Ofuda arrancadas das portas pelo vento a partir de 50%: as tiras de papel com o selo vermelho e os caracteres que
 * atravessam o jardim girando, como se alguém as tivesse descolado.
 */
const TORN_OFUDA = Array.from({ length: 4 }, (_, k) => ({ y: 120 + k * 34 + noise(k + 6101) * 20, d: k * 1.7, rise: (noise(k + 6111) - 0.5) * 60 }))

function FlyingOfuda({ s }: { s: number }) {
  return (
    <g>
      {TORN_OFUDA.slice(0, s).map(({ y, d, rise }, k) => (
        <g key={k} className="nezu-ofuda-fly" style={{ animationDelay: `${d}s`, '--rise': `${tenth(rise)}px` } as CSSProperties}>
          <g transform={`translate(690 ${tenth(y)}) rotate(${k * 40})`}>
            <path d="M-1.4 -4.4H1.4V4.4H-1.4Z" fill="#F4ECD4" stroke="#A8987A" strokeWidth={0.15} />
            <circle cy="-2.6" r="0.8" fill="none" stroke="#B82434" strokeWidth={0.3} />
            {[-0.8, 0.6, 2, 3.2].map((v) => <path key={v} d={`M-0.6 ${v}h1.2`} stroke="#1A1410" strokeWidth={0.3} />)}
          </g>
        </g>
      ))}
    </g>
  )
}

// Teia no chapéu da lanterna de pedra a partir de 25%, cada vez maior, com o orvalho que brilha ao amanhecer.
function ToroWeb({ s }: { s: number }) {
  const [x, y] = TORO
  const r = 3 + s * 1.2
  return (
    <g transform={`translate(${x + 8} ${y - 30})`} fill="none" stroke="#C8D4DC" strokeWidth={0.12} opacity={0.6}>
      {[0, 30, 60, 90, 120].map((a) => <path key={a} d={`M0 0L${num(polar(r, a)[0])} ${num(polar(r, a)[1])}`} />)}
      {[0.4, 0.65, 0.9].map((f) => <path key={f} d={[0, 30, 60, 90, 120].map((a, i) => `${i ? 'L' : 'M'}${num(polar(r * f, a)[0])} ${num(polar(r * f, a)[1])}`).join('')} />)}
      {s === DAWN && [30, 90].map((a) => <circle key={a} cx={num(polar(r * 0.65, a)[0])} cy={num(polar(r * 0.65, a)[1])} r="0.3" fill="#FFFFFF" stroke="none" />)}
    </g>
  )
}

/**
 * O rolo pendurado (kakejiku) no tokonoma, que se vê em sombra pelo shōji aceso: o rolo comprido com o eixo e as pontas,
 * e a silhueta de Amida em pé no meio, de mãos postas. A sombra só aparece enquanto há luz dentro.
 */
function Kakejiku({ s, lure }: { s: number; lure: boolean }) {
  if (!lure && s >= 3) return null
  return (
    <g fill="#2A1A0E" opacity={lure ? 0.28 : 0.2 - s * 0.04}>
      <path d="M38 122H54V168H38Z" opacity={0.6} />
      <path d="M36 120H56V122H36ZM35 168H57V170H35Z" />
      <path d="M46 132C44.6 132 44 133.4 44.4 134.6C43 135.4 42.6 138 42.8 142L42 158H50L49.2 142C49.4 138 49 135.4 47.6 134.6C48 133.4 47.4 132 46 132Z" />
      <ellipse cx="46" cy="133.6" rx="3" ry="3.4" opacity={0.35} />
      <path d="M45.4 138.4L46 141L46.6 138.4" fill="none" stroke="#F8D890" strokeWidth={0.3} opacity={0.4} />
    </g>
  )
}

/**
 * Sapo (hikigaeru) ao pé da lanterna de pedra, o grande sapo dos jardins: o corpo verrugoso marrom, as glândulas atrás
 * dos olhos, o papo que infla e as patas abertas. Na revelação ele se esconde debaixo da lanterna.
 */
function Toad({ s, reveal }: { s: number; reveal: boolean }) {
  const dawn = s === DAWN
  const skin = dawn ? '#8A6A44' : '#3A2E20'
  return (
    <g className={reveal ? 'nezu-toad-hide' : undefined} transform={`translate(${TORO[0] - 18} ${TORO[1] + 6})`}>
      <path d="M-4 1.4l-2 1M-4 1.4l-1.4 1.4M3.6 1.4l2 0.8M3.6 1.4l1.2 1.4" stroke={skin} strokeWidth={0.5} strokeLinecap="round" />
      <path d="M-5 0.6C-5 -2.6 -2.6 -4 0 -4C2.6 -4 5 -2.6 5 0.6C4 1.8 -4 1.8 -5 0.6Z" fill={skin} stroke={shade(skin, 0.6)} strokeWidth={0.2} />
      {[[-3, -1.6], [-1, -2.6], [1.6, -2.2], [3, -0.6], [-2.4, 0], [0.6, -0.6]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="0.4" fill={shade(skin, 1.3)} />)}
      <path className="nezu-toad-throat" d="M-4.6 0.8C-4.6 2.2 -2.4 2.6 -1.6 1.4Z" fill={shade(skin, 1.6)} />
      <ellipse cx="-3.4" cy="-3" rx="1.2" ry="0.6" fill={shade(skin, 0.8)} />
      <circle cx="-3.8" cy="-3.4" r="0.8" fill="#C8A040" />
      <ellipse cx="-3.8" cy="-3.4" rx="0.5" ry="0.2" fill="#0A0A06" />
    </g>
  )
}

/**
 * Ao amanhecer o monge Ryōseki vem descendo a colina de Yanaka para ver o que sobrou: a silhueta pequena, ao longe, de
 * kesa e chapéu de palha, com o bastão de argolas (shakujō) e a lanterna ainda acesa, andando pela crista.
 */
function DawnMonk() {
  return (
    <g className="nezu-monk">
      <g transform="translate(548 113) scale(0.9)">
        <path d="M-1.6 0L-2 -6C-2 -8 2 -8 2 -6L1.6 0Z" fill="#2A2420" />
        <path d="M-2 -5L2 -7L2 -5.4L-1.8 -3.6Z" fill="#6A4A2A" />
        <circle cy="-8.6" r="1.2" fill="#3A302A" />
        <path d="M-2.8 -8.8C-1.6 -10.6 1.6 -10.6 2.8 -8.8Z" fill="#8A7A5A" />
        <path className="nezu-monk-step" d="M-1 0l-0.6 1.4M1 0l0.6 1.4" stroke="#2A2420" strokeWidth={0.5} />
        <path d="M-3 1.4L-3.4 -12" stroke="#5A4A2A" strokeWidth={0.3} />
        <circle cx="-3.4" cy="-12.6" r="0.8" fill="none" stroke="#C8A050" strokeWidth={0.25} />
        <path d="M2 -4.6L3.4 -3.4V-1.4" stroke="#2A2420" strokeWidth={0.25} />
        <rect x="2.8" y="-1.4" width="1.2" height="1.6" rx="0.4" fill="#F8D890" />
        <circle className="nezu-glow" cx="3.4" cy="-0.6" r="2" fill="#F8D890" opacity={0.3} />
      </g>
    </g>
  )
}

/**
 * Yūgao, a cabaça-de-flor-noturna que se abre ao anoitecer na cerca de bambu e fecha de manhã (a flor da dama que um
 * espírito matou no Genji): a trepadeira, as folhas largas, duas flores brancas de cinco lobos que brilham ao luar e a
 * cabacinha verde pendurada. Murcham a cada faixa; ao amanhecer estão fechadas em cartucho.
 */
const YUGAO_FLOWERS: [Pt, number][] = [[[194, 196], -10], [[186, 222], 20]]

function Yugao({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const droop = lure ? 0 : dawn ? 0 : s
  const leaf = dawn ? '#5A8A4A' : '#1E3A26'
  return (
    <g>
      <path d="M200 250C196 238 200 228 194 218C190 210 196 202 192 192C190 186 194 182 192 176" fill="none" stroke={leaf} strokeWidth={0.6} />
      {[[198, 236, 20], [192, 212, -30], [196, 186, 40], [190, 230, -60]].map(([x, y, a]) => (
        <g key={y} transform={`translate(${x} ${y}) rotate(${a + droop * 10})`}>
          <path d="M0 0C-3 -1 -5 -4 -4 -6.4C-2.6 -8 -1 -7 0 -5.6C1 -7 2.6 -8 4 -6.4C5 -4 3 -1 0 0Z" fill={leaf} stroke={shade(leaf, 0.6)} strokeWidth={0.2} />
          <path d="M0 0V-5.4M0 -2.6L-2.4 -4.4M0 -2.6L2.4 -4.4" fill="none" stroke={shade(leaf, 0.6)} strokeWidth={0.12} />
        </g>
      ))}
      {YUGAO_FLOWERS.map(([[x, y], a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a + droop * 14}) scale(${1 - droop * 0.1})`}>
          {dawn ? (
            <path d="M-0.8 0L-1 -5C-0.4 -6 0.4 -6 1 -5L0.8 0Z" fill="#E8ECE0" stroke="#A8B098" strokeWidth={0.2} />
          ) : (
            <g>
              <circle cy="-4" r="4" fill="#F4F8F0" opacity={0.15 - droop * 0.03} />
              <path d="M0 -4m-3.4 0C-3.4 -6.4 -1.6 -7.6 0 -7.6C1.8 -7.6 3.6 -6.2 3.4 -3.8C3.4 -1.6 1.6 -0.4 0 -0.4C-1.8 -0.4 -3.4 -1.6 -3.4 -4Z" fill={droop >= 3 ? '#C8C4B4' : '#F8FAF4'} stroke="#C8D0C0" strokeWidth={0.15} />
              {[0, 72, 144, 216, 288].map((r) => <path key={r} d={`M0 -4L${num(polar(3.3, r - 90)[0])} ${num(-4 + polar(3.3, r - 90)[1])}`} stroke="#D8E0D0" strokeWidth={0.15} />)}
              <circle cy="-4" r="0.7" fill="#E8E8A0" />
            </g>
          )}
          <path d="M-0.4 0V2" stroke={leaf} strokeWidth={0.4} />
        </g>
      ))}
      <path d="M190 200c-0.6 2 -0.4 3 0 4" fill="none" stroke={leaf} strokeWidth={0.3} />
      <path d="M190 204C188.6 204 188 205.4 188.6 206.6C187.4 207.4 187.4 210 190 210.4C192.6 210 192.6 207.4 191.4 206.6C192 205.4 191.4 204 190 204Z" fill={dawn ? '#8AB060' : '#2E4A26'} />
    </g>
  )
}

/**
 * O pequeno santuário de Inari (hokora) no canto do jardim, entre a moça e a cerca viva: a casinha de madeira com o
 * telhado de duas águas, a portinha com o espelho, o torii vermelho em miniatura na frente, as duas raposas de pedra
 * com a joia e a chave na boca, e a oferenda de tofu frito. Na isca a vela da casinha está acesa; fora dela apaga, e a
 * 75% o torii está tombado.
 */
function Hokora({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const wood = dawn ? '#8A6A44' : '#2E2418'
  const red = dawn ? '#C8402A' : '#5A1A14'
  const stone = dawn ? '#8A867A' : '#2A2E32'
  return (
    <g transform="translate(452 262)">
      <ellipse cx="1" cy="0.8" rx="14" ry="2" fill="#05070A" opacity={0.5} />
      <path d="M-6 0H6V-3H-6Z" fill={stone} />
      <path d="M-4.6 -3H4.6V-12H-4.6Z" fill={wood} stroke="#0A0806" strokeWidth={0.3} />
      <path d="M-6.4 -11.4L0 -16L6.4 -11.4L5.4 -10.8L0 -14.6L-5.4 -10.8Z" fill={shade(wood, 0.8)} stroke="#0A0806" strokeWidth={0.25} />
      <path d="M-1.4 -15.4l-0.8 -1.6M1.4 -15.4l0.8 -1.6" stroke={shade(wood, 0.8)} strokeWidth={0.5} />
      <path d="M-2.4 -4H2.4V-10H-2.4Z" fill={lure ? '#F8D890' : '#0A0806'} opacity={lure ? 0.8 : 1} />
      <path d="M0 -4V-10" stroke={wood} strokeWidth={0.3} />
      {lure && <Glow id="nezu-hokora" at={[0, -7]} r={8} color="#F8D890" strength={0.4} />}
      <circle cy="-8" r="0.8" fill="#C8C8B8" opacity={0.7} />
      <path d="M-4.4 -9.4h8.8" stroke="#F4ECD8" strokeWidth={0.5} />
      {[-3.4, -1, 1.4, 3.6].map((x) => <path key={x} d={`M${x} -9.2l0.3 1.4l0.3 -1.4`} fill="#F4ECD8" />)}
      {/* O torii de criança na frente. */}
      <g transform={s >= 3 && !lure && !dawn ? 'translate(-12 0) rotate(-70)' : 'translate(-12 0)'}>
        <path d="M-2.6 0V-7M2.6 0V-7" stroke={red} strokeWidth={0.8} />
        <path d="M-4 -7.4C-2 -7 2 -7 4 -7.4L4 -8.2C2 -7.8 -2 -7.8 -4 -8.2Z" fill="#1A1410" />
        <path d="M-3.2 -6H3.2" stroke={red} strokeWidth={0.6} />
      </g>
      {/* As raposas de pedra. */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 9} 0) scale(${side} 1)`}>
          <path d="M-1.6 0H1.6V-1H-1.6Z" fill={shade(stone, 0.8)} />
          <path d="M-1 -1C-1.4 -3 -1 -4.6 0 -5.4C0.6 -6.2 0.4 -7 0.8 -7.4L1.2 -6.6L1.6 -7.6L1.8 -6C2 -5.2 1.6 -4.4 1.2 -3.6C1.4 -2.4 1.2 -1.4 1 -1Z" fill={stone} />
          <path d="M-1 -1C-2.4 -1.6 -3 -3 -2.4 -4.4" fill="none" stroke={stone} strokeWidth={0.8} strokeLinecap="round" />
          <path d="M-0.4 -3.8C0.4 -3.4 1 -3.6 1.4 -4" fill="none" stroke={red} strokeWidth={0.5} />
          <circle cx="1.8" cy="-5.6" r="0.3" fill={side < 0 ? '#C8C8B8' : 'none'} stroke={side > 0 ? '#C8C8B8' : 'none'} strokeWidth={0.15} />
        </g>
      ))}
      <path d="M2.6 -0.4h3l-0.4 -1h-2.2Z" fill="#C88A3A" />
    </g>
  )
}

/**
 * Campânulas (kikyō), uma das sete ervas do outono, na frente da cerca viva: as hastes finas, as folhas estreitas, os
 * balões fechados e as estrelas roxas de cinco pontas com o miolo branco. Desbotam e pendem com as faixas.
 */
const KIKYO: [number, number, number][] = [[484, 278, 14], [490, 280, 18], [496, 277, 12], [502, 281, 16]]

function Kikyo({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const droop = lure || dawn ? 0 : s
  const violet = dawn ? '#7A6AC8' : '#3E3478'
  return (
    <g>
      {KIKYO.map(([x, y, h], k) => {
        const top: Pt = [x + droop * (k % 2 ? 1 : -1), y - h + droop * 1.4]
        return (
          <g key={x}>
            <path d={`M${x} ${y}Q${x} ${y - h * 0.6} ${pt(top)}`} fill="none" stroke={dawn ? '#4A7A3A' : '#1E3A24'} strokeWidth={0.4} />
            {[0.3, 0.55].map((f) => <path key={f} d={`M${x} ${tenth(y - h * f)}l${k % 2 ? 2.4 : -2.4} -1`} stroke={dawn ? '#4A7A3A' : '#1E3A24'} strokeWidth={0.6} strokeLinecap="round" />)}
            {k % 2 ? (
              <g transform={`translate(${pt(top)}) rotate(${droop * 20})`}>
                {[0, 72, 144, 216, 288].map((a) => <path key={a} d={`M0 0L${num(polar(2.2, a - 90)[0])} ${num(polar(2.2, a - 90)[1])}L${num(polar(1, a - 54)[0])} ${num(polar(1, a - 54)[1])}Z`} fill={violet} stroke={shade(violet, 0.7)} strokeWidth={0.1} />)}
                <circle r="0.4" fill="#F0F0FF" />
              </g>
            ) : (
              <path d={`M${top[0] - 1.2} ${top[1]}C${top[0] - 1.4} ${top[1] - 2} ${top[0] + 1.4} ${top[1] - 2} ${top[0] + 1.2} ${top[1]}C${top[0] + 0.6} ${top[1] + 0.8} ${top[0] - 0.6} ${top[1] + 0.8} ${top[0] - 1.2} ${top[1]}Z`} fill={violet} />
            )}
          </g>
        )
      })}
    </g>
  )
}

/**
 * Samambaias (shinobu) que brotam das rachaduras do muro de taipa: as rachaduras que descem do topo, o reboco caído que
 * mostra a palha, e os tufos de frondes recortadas pendendo.
 */
const WALL_CRACKS = ['M318 200l2 6l-1.4 5l2 7', 'M402 200l-1 4l2 4', 'M446 201l1.6 5l-2 4l1 6']
const FERNS: [Pt, number][] = [[[320, 212], -20], [[403, 208], 30], [[447, 216], -10]]

function WallFerns({ s }: { s: number }) {
  const dawn = s === DAWN
  const frond = dawn ? '#5A8A4A' : '#1A3022'
  return (
    <g>
      {WALL_CRACKS.map((d) => <path key={d} d={d} fill="none" stroke="#0A0C0E" strokeWidth={0.5} opacity={0.7} />)}
      <path d={blob([360, 214], 5, 3, 6201, 0.4)} fill={dawn ? '#8A7A5A' : '#2A261E'} />
      {[357, 359, 361, 363].map((x) => <path key={x} d={`M${x} 212l1.4 3`} stroke={dawn ? '#C8B070' : '#4A4232'} strokeWidth={0.2} />)}
      {FERNS.map(([[x, y], a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
          {[-50, -10, 30].map((b) => (
            <g key={b} transform={`rotate(${b})`}>
              <path d="M0 0Q3 4 2 9" fill="none" stroke={frond} strokeWidth={0.3} />
              {[1.6, 3.2, 4.8, 6.4].map((v) => <path key={v} d={`M${num(v * 0.32)} ${v}l1.4 -0.4M${num(v * 0.32)} ${v}l-1.2 0.6`} stroke={frond} strokeWidth={0.5} strokeLinecap="round" />)}
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}

/**
 * Uchimizu: as manchas de água que alguém jogou na terra à tardinha para refrescar, ainda úmidas na isca, com a lua
 * brilhando nelas; secam fora da isca.
 */
const WET: [Pt, number][] = [[[230, 270], 12], [[268, 282], 9], [[150, 292], 14], [[420, 300], 10]]

function Uchimizu() {
  return (
    <g>
      {WET.map(([[x, y], r], k) => (
        <g key={x}>
          <path d={blob([x, y], r, r * 0.22, 6301 + k, 0.3)} fill="#0A1018" opacity={0.45} />
          <ellipse cx={x - r * 0.3} cy={y - 0.4} rx={r * 0.2} ry="0.3" fill="#E8F0F8" opacity={0.3} />
          {[0, 1, 2].map((d) => <circle key={d} cx={tenth(x + (noise(k * 5 + d + 6311) - 0.5) * r * 2.4)} cy={tenth(y + (noise(k * 5 + d + 6321) - 0.5) * 3)} r="0.6" fill="#0A1018" opacity={0.4} />)}
        </g>
      ))}
    </g>
  )
}

/**
 * Libélulas vermelhas (shōryō-tonbo), em que os mortos voltam em Obon, pairando sobre o lago ao amanhecer: o corpo fino
 * vermelho com os segmentos, as quatro asas transparentes com a nervura e a mancha na ponta, a cabeça de olhos grandes.
 */
const TONBO: [Pt, number][] = [[[40, 288], 0], [[78, 292], 1.3], [[130, 280], 2.4]]

function Tonbo() {
  return (
    <g>
      {TONBO.map(([[x, y], d], k) => (
        <g key={x} className="nezu-tonbo" style={{ animationDelay: `${-d}s` } as CSSProperties}>
          <g transform={`translate(${x} ${y}) rotate(${k % 2 ? -8 : 6})`}>
            {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([fx, fy]) => (
              <g key={`${fx}${fy}`} className="nezu-tonbo-wing" transform={`translate(${fx * 0.4} 0) scale(${fx} ${fy})`}>
                <path d="M0 0C1.4 -0.8 5 -1.4 6.4 -1C6.8 -0.6 5 0 0 0.2Z" fill="#E8F0F8" opacity={0.45} stroke="#A8B8C8" strokeWidth={0.08} />
                <path d="M5.4 -1.1L6.2 -1" stroke="#8A3A2A" strokeWidth={0.3} />
              </g>
            ))}
            <path d="M-0.6 0H-8" stroke="#C83A2A" strokeWidth={0.7} strokeLinecap="round" />
            {[-2, -3.4, -4.8, -6.2].map((v) => <path key={v} d={`M${v} -0.35v0.7`} stroke="#5A1A10" strokeWidth={0.12} />)}
            <ellipse cx="0.4" rx="1" ry="0.7" fill="#A8301E" />
            <circle cx="1.6" r="0.8" fill="#8A2A1E" />
            <circle cx="1.9" cy="-0.3" r="0.2" fill="#FFFFFF" opacity={0.6} />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * Musgo nas pedras do caminho: tufos verdes nas bordas de cada pedra, com os esporângios em fiozinhos, que brilham de
 * orvalho ao amanhecer.
 */
function StoneMoss({ s }: { s: number }) {
  const dawn = s === DAWN
  return (
    <g>
      {STONES.map(([x, y, rx, ry], k) => (
        <g key={k}>
          <path d={blob([x - rx * 0.6, y + ry * 0.3], rx * 0.35, ry * 0.35, 6401 + k, 0.4)} fill={dawn ? '#5A8A3A' : '#1A3020'} />
          <path d={blob([x + rx * 0.5, y + ry * 0.5], rx * 0.2, ry * 0.25, 6411 + k, 0.4)} fill={dawn ? '#6A9A4A' : '#1E3624'} />
          {[0, 1, 2].map((i) => <path key={i} d={`M${tenth(x - rx * 0.7 + i * 1.2)} ${tenth(y + ry * 0.2)}v-1.2`} stroke={dawn ? '#A8C870' : '#2A4A2A'} strokeWidth={0.15} />)}
          {dawn && <circle cx={tenth(x - rx * 0.5)} cy={tenth(y + ry * 0.1)} r="0.3" fill="#FFFFFF" opacity={0.8} />}
        </g>
      ))}
    </g>
  )
}

/**
 * A cigarra do entardecer (higurashi) no tronco do pinheiro ao amanhecer, com o seu canto "kana-kana" saindo em kana:
 * o corpo verde e preto, as asas transparentes de nervura escura em telhado.
 */
function Higurashi() {
  return (
    <g>
      <g transform="translate(232 190) rotate(-80)">
        <path d="M0 0C3 -1.6 8 -1.6 10 -0.4C8 0.2 3 0.6 0 0Z" fill="#E8F0E0" opacity={0.5} stroke="#3A3A2A" strokeWidth={0.12} />
        <path d="M0 0C3 1.6 8 1.6 10 0.4C8 -0.2 3 -0.6 0 0Z" fill="#E8F0E0" opacity={0.5} stroke="#3A3A2A" strokeWidth={0.12} />
        <path d="M0 -1.2C2 -1.6 5 -1.2 6 0C5 1.2 2 1.6 0 1.2C-1 0.8 -1 -0.8 0 -1.2Z" fill="#3A4A2A" />
        <path d="M0.4 -0.8H4" stroke="#7A9A4A" strokeWidth={0.4} />
        <circle cx="-0.6" cy="-1" r="0.5" fill="#6A2A1A" />
        <circle cx="-0.6" cy="1" r="0.5" fill="#6A2A1A" />
      </g>
      {[...'カナカナ'].map((ch, k) => (
        <text key={k} className="nezu-chant" x={238 + k * 5} y={186 - k * 2} fontSize="4" fill="#5A4A3A" fontFamily="serif" style={{ animationDelay: `${k * 0.4}s` } as CSSProperties}>{ch}</text>
      ))}
    </g>
  )
}

/**
 * Um rato (nezumi, o bicho que deu nome a Nezu) correndo ao longo da base da varanda: o corpo cinza, as orelhas redondas,
 * os bigodes e o rabo comprido. Para, cheira o ar e segue; na revelação some debaixo da casa.
 */
function Nezumi({ reveal }: { reveal: boolean }) {
  return (
    <g className={reveal ? 'nezu-mouse-flee' : 'nezu-mouse'}>
      <g transform={`translate(96 ${ENGAWA + 4})`}>
        <path d="M3 0.6C6 1 8 0.2 10 1.4C11 2 12 1.6 12.6 1" fill="none" stroke="#6A6058" strokeWidth={0.3} />
        <path d="M-2.4 0.4C-2.6 -1 -1 -2.2 1 -2.2C2.6 -2.2 3.6 -1 3.4 0.4C2.6 1 -1.6 1 -2.4 0.4Z" fill="#5A524A" />
        <path d="M-2.4 -0.4L-4.2 0.2L-2.2 0.8Z" fill="#5A524A" />
        <circle cx="-1.6" cy="-1.8" r="0.7" fill="#6A6058" stroke="#C89A8A" strokeWidth={0.15} />
        <circle cx="-3" cy="-0.2" r="0.18" fill="#0A0A0A" />
        <circle cx="-4.2" cy="0.2" r="0.2" fill="#C89A8A" />
        <path d="M-4 0l-1.4 -0.6M-4 0.2l-1.6 0.2M-4 0.4l-1.4 0.6" stroke="#A8A098" strokeWidth={0.08} />
        <path d="M-1 0.8l-0.4 0.6M2 0.8l0.4 0.6" stroke="#C89A8A" strokeWidth={0.25} />
      </g>
    </g>
  )
}

/**
 * Ninho de andorinha (tsubame) debaixo do beiral, o barro em bolinhas grudado na viga: de noite só se vê a borda e a cauda
 * da mãe dormindo; ao amanhecer os filhotes põem para fora as cabeças de bico amarelo, abrindo a boca.
 */
function SwallowNest({ s }: { s: number }) {
  const dawn = s === DAWN
  const mud = dawn ? '#8A7458' : '#2E261C'
  return (
    <g transform="translate(30 84)">
      <path d="M-5 0C-5 4 -2.4 6 0 6C2.4 6 5 4 5 0Z" fill={mud} stroke="#0A0806" strokeWidth={0.2} />
      {[[-3.6, 1.6], [-1.4, 3], [1.2, 3.4], [3.4, 1.8], [-2.4, 4.4], [0.4, 5.2], [2.6, 4.2]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="0.8" fill={shade(mud, 1.15)} stroke={shade(mud, 0.7)} strokeWidth={0.1} />)}
      {dawn ? (
        [-2.4, 0, 2.4].map((x, k) => (
          <g key={x} className="nezu-chick" style={{ animationDelay: `${k * 0.3}s` } as CSSProperties}>
            <circle cx={x} cy="-0.6" r="1.1" fill="#2A2A3A" />
            <path d={`M${x - 0.9} -0.4L${x} -2.6L${x + 0.9} -0.4Z`} fill="#F0C040" />
            <path d={`M${x - 0.5} -0.6L${x} -1.8L${x + 0.5} -0.6Z`} fill="#E84A2A" />
          </g>
        ))
      ) : (
        <path d="M2 0L7 -1L6 0.4L7.4 1L2.4 0.8Z" fill="#14141E" />
      )}
    </g>
  )
}

/**
 * A cobra-rateira (aodaishō), a cobra verde que mora nos telhados velhos, deslizando pelo topo do muro a partir de 50%:
 * o corpo em ondas, as escamas, a cabeça e a língua bífida que sai e entra.
 */
function Aodaisho({ s }: { s: number }) {
  return (
    <g className="nezu-snake" opacity={s === 3 ? 1 : 0.85} transform="translate(-302 0)">
      <path d={`M560 ${WALL_TOP}C566 ${WALL_TOP - 3} 572 ${WALL_TOP + 2} 578 ${WALL_TOP - 1}C584 ${WALL_TOP - 4} 590 ${WALL_TOP + 1} 596 ${WALL_TOP - 1}`} fill="none" stroke="#2A3A24" strokeWidth={2} strokeLinecap="round" />
      <path d={`M560 ${WALL_TOP - 0.6}C566 ${WALL_TOP - 3.6} 572 ${WALL_TOP + 1.4} 578 ${WALL_TOP - 1.6}C584 ${WALL_TOP - 4.6} 590 ${WALL_TOP + 0.4} 596 ${WALL_TOP - 1.6}`} fill="none" stroke="#5A6A3A" strokeWidth={0.4} strokeDasharray="0.6 0.6" />
      <path d={`M558 ${WALL_TOP - 1}C557 ${WALL_TOP - 2.4} 555 ${WALL_TOP - 2.4} 554 ${WALL_TOP - 1}C555 ${WALL_TOP + 0.4} 557 ${WALL_TOP + 0.6} 558 ${WALL_TOP + 1}Z`} fill="#2A3A24" />
      <circle cx="555.6" cy={WALL_TOP - 1.4} r="0.3" fill="#C8A040" />
      <path className="nezu-tongue" d={`M554 ${WALL_TOP - 0.6}h-2l-0.6 -0.6M552 ${WALL_TOP - 0.6}l-0.6 0.6`} fill="none" stroke="#C83A2A" strokeWidth={0.2} />
    </g>
  )
}

/**
 * Melancia cortada num prato na varanda, a fruta de Obon deixada para os mortos: as fatias em meia-lua com a casca verde
 * listrada, a polpa vermelha e as sementes, e uma mosca rondando fora da isca.
 */
function Suika({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  return (
    <g transform={`translate(74 ${ENGAWA - 1})`}>
      <ellipse rx="7" ry="1.2" fill={dawn ? '#E8E0D0' : '#6A6458'} stroke="#1A1410" strokeWidth={0.2} />
      {[-3, 2].map((x, k) => (
        <g key={x} transform={`translate(${x} -0.4) rotate(${k ? 10 : -6})`}>
          <path d="M-3.4 0A3.4 3.4 0 0 1 3.4 0Z" fill="#2E5A2A" />
          <path d="M-3 0A3 3 0 0 1 3 0Z" fill="#F4F0D8" />
          <path d="M-2.6 0A2.6 2.6 0 0 1 2.6 0Z" fill={dawn || lure ? '#E8403A' : '#8A2A28'} />
          {[[-1.2, -1], [0, -1.6], [1.2, -1], [-0.4, -0.6], [0.6, -0.4]].map(([sx, sy]) => <ellipse key={`${sx}${sy}`} cx={sx} cy={sy} rx="0.15" ry="0.25" fill="#1A1410" />)}
        </g>
      ))}
      {!lure && !dawn && <circle className="nezu-fly-loop" cx="0" cy="-5" r="0.35" fill="#1A1A1E" />}
    </g>
  )
}

/**
 * O halo de chuva em volta da lua (tsuki-gasa) a partir de 25%, o anel pálido que os velhos liam como aviso de mau tempo:
 * um círculo largo, mais nítido a cada faixa, com o leve arco-íris na borda de dentro.
 */
function MoonHalo({ s }: { s: number }) {
  const [x, y] = MOON
  return (
    <g fill="none" opacity={0.08 + s * 0.05}>
      <circle cx={x} cy={y} r="30" stroke="#E8ECF4" strokeWidth={1.6} />
      <circle cx={x} cy={y} r="28.6" stroke="#E8B0A0" strokeWidth={0.4} />
      <circle cx={x} cy={y} r="31.4" stroke="#A0B8E8" strokeWidth={0.4} />
    </g>
  )
}

/**
 * O casamento das raposas (kitsune no yomeiri) na colina de Yanaka a partir de 50%: uma fila de fogos-fátuos laranja que
 * acendem e apagam em sequência pela encosta, a procissão que ninguém deve olhar.
 */
const KITSUNE_BI = Array.from({ length: 11 }, (_, k): Pt => [610 - k * 9, 128 + k * 3.2 + Math.sin(k * 0.9) * 2])

function KitsuneBi() {
  return (
    <g>
      {KITSUNE_BI.map(([x, y], k) => (
        <g key={k} className="nezu-kitsune-bi" style={{ animationDelay: `${k * 0.25}s` } as CSSProperties}>
          <circle cx={tenth(x)} cy={tenth(y)} r="2.2" fill="#F0A040" opacity={0.25} />
          <circle cx={tenth(x)} cy={tenth(y)} r="0.7" fill="#FFD890" />
        </g>
      ))}
    </g>
  )
}

/**
 * O cuco (hototogisu) que cruza a lua na isca, o pássaro do verão dos poemas que dizem que ele canta até cuspir sangue:
 * a silhueta de asas pontudas e rabo comprido passando na frente do disco.
 */
function Hototogisu() {
  const [x, y] = MOON
  return (
    <g className="nezu-cuckoo">
      <g transform={`translate(${x + 40} ${y - 4})`}>
        <path className="nezu-cuckoo-wing" d="M0 0C-2 -2.4 -5 -3.4 -8 -3C-5 -1.6 -3 -0.4 -1 0.6Z" fill="#0A0E18" />
        <path d="M-2 0.4C0 -0.6 3 -0.4 4 0.2C3 0.8 0 1 -2 0.6Z" fill="#0A0E18" />
        <path d="M4 0.2l1.2 -0.2l-1 0.6Z" fill="#0A0E18" />
        <path d="M-2 0.5L-6 1.4L-5.8 0.6Z" fill="#0A0E18" />
        <path className="nezu-cuckoo-wing" d="M0.4 0.4C-1 2 -3 3 -6 3.4C-4 1.8 -2 0.8 0 0.2Z" fill="#141A26" />
      </g>
    </g>
  )
}

/**
 * Marcas de mão de osso no papel do shōji a partir de 50%, de quando ela tateou a porta selada pelas ofuda: a palma
 * estreita e os cinco dedos compridos, em sombra úmida e escura sobre o papel aceso, que escorre embaixo.
 */
const SHOJI_HANDS: [Pt, number][] = [[[104, 150], -8], [[126, 176], 12]]

function ShojiHands({ s }: { s: number }) {
  return (
    <g fill="#1A1208" opacity={0.3 + (s - 2) * 0.15}>
      {SHOJI_HANDS.slice(0, s - 1).map(([[x, y], a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
          <path d="M-2.4 0C-2.6 2.4 -1.6 4.4 0 4.6C1.6 4.4 2.6 2.4 2.4 0C1.2 -0.6 -1.2 -0.6 -2.4 0Z" />
          {[[-2.6, -5, -20], [-1, -6.4, -6], [0.8, -6.6, 6], [2.4, -5.4, 16], [3.4, -1, 50]].map(([fx, fy, r]) => (
            <path key={fx} d={`M${fx * 0.6} -0.2L${fx} ${fy}`} stroke="#1A1208" strokeWidth={0.7} strokeLinecap="round" transform={`rotate(${r * 0.1})`} />
          ))}
          <path d="M-1 4.4v3M0.8 4.4v4.6" stroke="#1A1208" strokeWidth={0.4} opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

/**
 * A vassoura de bambu (take-bōki) e o ancinho (kumade) encostados no muro, junto do cascalho rastelado: os galhinhos
 * amarrados, o cabo, os dentes curvos do ancinho em leque.
 */
function GardenTools({ s }: { s: number }) {
  const dawn = s === DAWN
  const cane = dawn ? '#A8885A' : '#3A3020'
  return (
    <g>
      <path d={`M198 ${WALL_TOP + 6}L206 ${WALL_BASE + 8}`} stroke={cane} strokeWidth={0.8} />
      <path d={`M204.6 ${WALL_BASE + 4}C202 ${WALL_BASE + 8} 202 ${WALL_BASE + 12} 203 ${WALL_BASE + 16}H212C211 ${WALL_BASE + 12} 210 ${WALL_BASE + 8} 207.4 ${WALL_BASE + 3.6}Z`} fill={shade(cane, 0.9)} />
      {[204, 206, 208, 210].map((x) => <path key={x} d={`M${x} ${WALL_BASE + 8}L${x - 0.4} ${WALL_BASE + 16}`} stroke={shade(cane, 0.6)} strokeWidth={0.2} />)}
      <path d={`M204.4 ${WALL_BASE + 6}h3`} stroke="#5A3A1A" strokeWidth={0.6} />
      <path d={`M214 ${WALL_TOP + 2}L222 ${WALL_BASE + 6}`} stroke={cane} strokeWidth={0.7} />
      {[-40, -20, 0, 20, 40].map((a) => {
        const [dx, dy] = polar(6, a + 60)
        return <path key={a} d={`M222 ${WALL_BASE + 6}q${num(dx * 0.6)} ${num(dy * 0.4)} ${num(dx)} ${num(dy)}`} fill="none" stroke={shade(cane, 1.1)} strokeWidth={0.35} />
      })}
      <path d={`M219 ${WALL_BASE + 9}q3 1.6 6 1`} fill="none" stroke={cane} strokeWidth={0.4} />
    </g>
  )
}

/**
 * Agulhas e pinhas caídas sob o pinheiro, que o vento vai aumentando: as pinhas em escamas e os pares de agulhas em V.
 */
const CONES: Pt[] = [[214, 272], [236, 276], [198, 280], [252, 270]]
const NEEDLES = Array.from({ length: 18 }, (_, k): [number, number, number] => [tenth(190 + noise(k + 6501) * 80), tenth(266 + noise(k + 6511) * 18), tenth(noise(k + 6521) * 180)])

function PineLitter({ s }: { s: number }) {
  const dawn = s === DAWN
  return (
    <g>
      {NEEDLES.slice(0, 6 + s * 3).map(([x, y, a], k) => <path key={k} d="M0 0l1.6 -2.4M0 0l-0.4 -2.8" fill="none" stroke={dawn ? '#8A7A4A' : '#2A2A1E'} strokeWidth={0.2} transform={`translate(${x} ${y}) rotate(${a})`} />)}
      {CONES.slice(0, 1 + s).map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse rx="1.6" ry="1.1" fill={dawn ? '#8A6A3A' : '#2E2216'} />
          {[-0.8, 0, 0.8].map((v) => <path key={v} d={`M${v - 0.5} -0.4l0.5 0.6l0.5 -0.6`} fill="none" stroke={dawn ? '#5A4220' : '#140E08'} strokeWidth={0.15} />)}
        </g>
      ))}
    </g>
  )
}

/**
 * Bonsai de pinheiro num vaso raso na ponta da varanda, que o Shinzaburō cuida: o vaso retangular de cerâmica azul com
 * os pés, a terra com musgo, o tronco torcido e as três nuvens de agulhas.
 */
function Bonsai({ s }: { s: number }) {
  const dawn = s === DAWN
  const needles = dawn ? '#4A6A3A' : '#16281C'
  return (
    <g transform={`translate(8 ${ENGAWA - 1})`}>
      <path d="M-6 0H6L5 -3H-5Z" fill={dawn ? '#4A6A9A' : '#1A2434'} stroke="#0A0C10" strokeWidth={0.25} />
      <path d="M-5.6 0.6v0.6M5.6 0.6v0.6" stroke="#0A0C10" strokeWidth={0.6} />
      <path d="M-5 -3H5" stroke={dawn ? '#6A8A4A' : '#1A2A1C'} strokeWidth={0.8} />
      <path d="M-1 -3C-2 -6 1 -7 0 -10C-1 -12 1 -13 2.6 -14" fill="none" stroke={dawn ? '#6A4A2A' : '#24180E'} strokeWidth={1} strokeLinecap="round" />
      <path d="M0 -8C2 -8.6 3.6 -8 5 -7" fill="none" stroke={dawn ? '#6A4A2A' : '#24180E'} strokeWidth={0.5} />
      {[[3, -14.6, 4], [5.4, -7.6, 3], [-2.4, -10.4, 3]].map(([x, y, r]) => (
        <g key={x}>
          <path d={blob([x, y], r, r * 0.45, 6601 + x, 0.3)} fill={needles} />
          <path d={blob([x - r * 0.2, y - r * 0.15], r * 0.6, r * 0.25, 6611 + x, 0.3)} fill={shade(needles, 1.3)} />
        </g>
      ))}
    </g>
  )
}

// Pernilongos em nuvem em volta da lanterna de Gifu na isca, apesar da espiral de incenso.
const MOSQUITOES = Array.from({ length: 7 }, (_, k): Pt => [tenth(58 + noise(k + 6701) * 14), tenth(146 + noise(k + 6711) * 10)])

function Mosquitoes() {
  return (
    <g fill="#14121A">
      {MOSQUITOES.map(([x, y], k) => <circle key={k} className="nezu-mosquito" cx={x} cy={y} r="0.3" style={{ animationDelay: `${-k * 0.4}s` } as CSSProperties} />)}
    </g>
  )
}

// Névoa que sobe do lago ao amanhecer, em véus rosados que se desfazem.
function PondMist() {
  return (
    <g fill="#F0D8D0">
      {[0, 1, 2].map((k) => <path key={k} className="nezu-pond-mist" d={blob([30 + k * 30, 300 - k * 2], 26, 3, 6801 + k, 0.4)} opacity={0.18} style={{ animationDelay: `${k * 2}s` } as CSSProperties} />)}
    </g>
  )
}

/**
 * O vaso de pilar (hashira-kake) de bambu cortado, pendurado no pilar da varanda, com um ramo de hagi (trevo-arbustivo)
 * de flores roxinhas que caem em arco. Perde flores a cada faixa.
 */
function Hashirakake({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const left = lure ? 6 : Math.max(1, 6 - s)
  const x = PILLARS[2] + 3
  return (
    <g>
      <path d={`M${x} 156V160`} stroke="#5A4A2A" strokeWidth={0.2} />
      <path d={`M${x - 1.6} 160H${x + 1.6}V172H${x - 1.6}Z`} fill={dawn ? '#A8B068' : '#3A4224'} stroke="#0A0C08" strokeWidth={0.2} />
      <path d={`M${x - 1.6} 164h3.2`} stroke="#0A0C08" strokeWidth={0.2} />
      <path d={`M${x} 161C${x - 4} 158 ${x - 8} 160 ${x - 10} 166`} fill="none" stroke={dawn ? '#5A7A3A' : '#1E3020'} strokeWidth={0.3} />
      {Array.from({ length: left }, (_, k) => {
        const t = (k + 1) / 7
        return <ellipse key={k} cx={tenth(x - t * 10)} cy={tenth(161 - Math.sin(t * 3) * 2 + t * 4)} rx="0.6" ry="0.4" fill={dawn ? '#C86A9A' : '#6A3A5A'} />
      })}
    </g>
  )
}

/**
 * O aquário redondo (kingyo-bachi) na varanda, o enfeite do verão: o vidro de boca ondulada com a borda azul, a água, a
 * alga e os dois peixinhos-dourados de cauda de véu que nadam em volta. A cada faixa a água turva; a 75% um deles boia.
 */
function Kingyobachi({ s, lure }: { s: number; lure: boolean }) {
  const dawn = s === DAWN
  const murk = lure || dawn ? 0 : s
  return (
    <g transform={`translate(94 ${ENGAWA - 1})`}>
      <ellipse rx="4.4" ry="0.8" fill="#05070A" opacity={0.4} />
      <path d="M-3 -9C-5.6 -7.6 -6 -2 -3 0H3C6 -2 5.6 -7.6 3 -9Z" fill={['#8AB8D8', '#7AA0B0', '#6A8A88', '#5A6A58'][murk]} opacity={0.45} />
      <path d="M-4.8 -6.6C-4.6 -4 -3.8 -1.4 -3 0H3C3.8 -1.4 4.6 -4 4.8 -6.6Z" fill={['#5A9AC8', '#5A8A98', '#4A6A60', '#3A4A30'][murk]} opacity={0.5} />
      <path d="M-1 0C-1.4 -2 -0.4 -3 -1 -5M0.6 0C1 -1.6 0 -2.6 0.6 -4" fill="none" stroke="#3A7A3A" strokeWidth={0.4} />
      <g className={murk < 3 ? 'nezu-kingyo' : undefined}>
        <path d="M-1.6 -3.4C-1 -4 0.4 -4 1 -3.4C0.4 -2.8 -1 -2.8 -1.6 -3.4ZM-1.6 -3.4l-1.4 -1l0.4 1l-0.4 1Z" fill="#E8502A" />
      </g>
      <g transform={murk === 3 ? 'translate(0 -3.4) rotate(180 1 -3.4)' : undefined}>
        <path d="M0.4 -1.6C1 -2.2 2.2 -2.2 2.8 -1.6C2.2 -1 1 -1 0.4 -1.6ZM2.8 -1.6l1.2 -0.8l-0.2 0.8l0.2 0.8Z" fill={murk === 3 ? '#C8A890' : '#F0F0E8'} />
        <circle cx="2.4" cy="-1.4" r="0.6" fill="#E8502A" opacity={murk === 3 ? 0.3 : 1} />
      </g>
      <path d="M-3 -9C-2 -9.8 -1 -9 0 -9.6C1 -9 2 -9.8 3 -9" fill="none" stroke="#4A7ACA" strokeWidth={0.5} />
      <path d="M-4.4 -6.4C-4.6 -4.4 -4 -2.6 -3.2 -1.4" fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.5} />
    </g>
  )
}

/**
 * Cataventos de papel (kazaguruma) fincados ao pé do Jizō, os brinquedos que se deixam para as crianças mortas: a haste,
 * as quatro pás coloridas dobradas e o pino; giram com o vento, mais rápido a cada faixa.
 */
const KAZAGURUMA: [number, number, string[]][] = [[-10, -10, ['#E84A4A', '#F0C040']], [10, -12, ['#4A8AE8', '#F0F0F0']], [14, -6, ['#E880B0', '#80C870']]]

function Kazaguruma({ s }: { s: number }) {
  const [x, y] = JIZO
  return (
    <g>
      {KAZAGURUMA.map(([dx, dy, [a, b]], k) => (
        <g key={dx} transform={`translate(${x + dx} ${y + 4})`}>
          <path d={`M0 0V${dy}`} stroke="#6A5A3A" strokeWidth={0.35} />
          <g className="nezu-kaza" style={{ transformOrigin: `0px ${dy}px`, animationDuration: `${3 - s * 0.6 + k * 0.3}s` } as CSSProperties}>
            {[0, 90, 180, 270].map((r, i) => (
              <path key={r} d={`M0 ${dy}l0 -3.4l2.4 1Z`} fill={i % 2 ? b : a} stroke="#1A1410" strokeWidth={0.1} transform={`rotate(${r} 0 ${dy})`} />
            ))}
          </g>
          <circle cy={dy} r="0.4" fill="#F0D060" />
        </g>
      ))}
    </g>
  )
}

/**
 * Mato que cresce entre as telhas do muro (yane-gusa): tufinhos de capim e um dente-de-leão sem flor, que o vento
 * dobra.
 */
const ROOF_WEEDS = [236, 312, 384, 428]

function RoofWeeds({ s }: { s: number }) {
  const dawn = s === DAWN
  return (
    <g fill="none" stroke={dawn ? '#6A8A4A' : '#1E2E22'} strokeLinecap="round">
      {ROOF_WEEDS.map((x, k) => (
        <g key={x} className="nezu-pad" style={{ transformOrigin: `${x}px ${WALL_TOP - 2}px`, '--sway': `${2 + WIND[s] * 6}deg`, animationDelay: `${-k * 0.5}s` } as CSSProperties}>
          {[-30, -10, 10, 30].map((a) => <path key={a} d={`M${x} ${WALL_TOP - 2}l${num(polar(4 + k, a - 90)[0])} ${num(polar(4 + k, a - 90)[1])}`} strokeWidth={0.3} />)}
          {k === 2 && <path d={`M${x} ${WALL_TOP - 2}v-7`} strokeWidth={0.25} />}
          {k === 2 && <circle cx={x} cy={WALL_TOP - 9.4} r="1.6" fill="#E8E8E0" stroke="none" opacity={dawn ? 0.9 : 0.4} />}
        </g>
      ))}
    </g>
  )
}

/**
 * A cabaça de saquê (hyōtan) pendurada num prego do beiral pelo cordão vermelho, com a cintura amarrada e a tampa de
 * rolha; balança com o vento.
 */
function Hyotan({ s }: { s: number }) {
  const dawn = s === DAWN
  const gourd = dawn ? '#D8B060' : '#5A4A24'
  return (
    <g className="nezu-teru" transform="translate(12 74)" style={{ '--swing': `${2 + s * 2}deg`, transformOrigin: '12px 74px' } as CSSProperties}>
      <path d="M0 0V6" stroke="#8A1A24" strokeWidth={0.3} />
      <circle cy="8.6" r="2.4" fill={gourd} stroke={shade(gourd, 0.6)} strokeWidth={0.2} />
      <circle cy="14" r="3.6" fill={gourd} stroke={shade(gourd, 0.6)} strokeWidth={0.2} />
      <path d="M-1.6 10.8C-0.6 11.4 0.6 11.4 1.6 10.8" fill="none" stroke="#8A1A24" strokeWidth={0.6} />
      <path d="M-0.6 6.4h1.2v-0.6h-1.2Z" fill="#8A6A3A" />
      <path d="M-1.4 7.6C-1.6 8.6 -1.2 9.6 -0.6 10M-2.6 12.6C-2.8 14 -2.4 15.6 -1.4 16.6" fill="none" stroke="#FFFFFF" strokeWidth={0.35} opacity={0.35} />
    </g>
  )
}

// O tambor da dança de Obon ao longe, na isca: as batidas "dodon" que chegam em kana do lado da festa e se apagam.
function Taiko() {
  return (
    <g fontSize="5" fill="#E8C890" fontFamily="serif">
      {[...'ドドン'].map((ch, k) => (
        <text key={k} className="nezu-taiko" x={500 + k * 6} y={150 - k} style={{ animationDelay: `${k * 0.25}s` } as CSSProperties}>{ch}</text>
      ))}
    </g>
  )
}

/**
 * Folhas de lótus (hasu) boiando no lago, a flor do paraíso de Amida que se oferece em Obon: as folhas redondas com o
 * corte até o centro e as nervuras em raio, uma gota de água rolando numa delas, e um botão rosa fechado na haste. Ao
 * amanhecer o botão se abre.
 */
const HASU: [Pt, number][] = [[[22, 314], 7], [[46, 322], 5], [[8, 324], 4]]

function Hasu({ s }: { s: number }) {
  const dawn = s === DAWN
  const leaf = dawn ? '#4A7A4A' : '#16281E'
  return (
    <g>
      {HASU.map(([[x, y], r], k) => (
        <g key={x}>
          <path d={`M${x} ${y}L${x + r * 0.9} ${y - r * 0.12}A${r} ${r * 0.32} 0 1 1 ${x + r * 0.9} ${y + r * 0.12}Z`} fill={leaf} stroke={shade(leaf, 0.6)} strokeWidth={0.25} />
          {[60, 120, 180, 240, 300].map((a) => <path key={a} d={`M${x} ${y}l${num(Math.cos((a * Math.PI) / 180) * r * 0.85)} ${num(Math.sin((a * Math.PI) / 180) * r * 0.27)}`} stroke={shade(leaf, 1.4)} strokeWidth={0.12} />)}
          {k === 0 && <ellipse className="nezu-dew-roll" cx={x - 2} cy={y - 0.4} rx="0.6" ry="0.35" fill="#E8F4F8" opacity={0.8} />}
        </g>
      ))}
      <path d="M34 318C34 314 35 310 34.4 306" fill="none" stroke={shade(leaf, 1.2)} strokeWidth={0.5} />
      {dawn ? (
        <g transform="translate(34.4 306)">
          {[-50, -25, 0, 25, 50].map((a) => <path key={a} d="M0 0C-1.2 -1.6 -1 -4 0 -5C1 -4 1.2 -1.6 0 0Z" fill="#F0B0C0" stroke="#C86A8A" strokeWidth={0.12} transform={`rotate(${a})`} />)}
          <circle cy="-1" r="0.8" fill="#E8D040" />
        </g>
      ) : (
        <path d="M34.4 306C32.6 304.6 32.6 301.6 34.4 300C36.2 301.6 36.2 304.6 34.4 306Z" fill="#B86A8A" stroke="#6A2A4A" strokeWidth={0.15} />
      )}
    </g>
  )
}

/**
 * Alfaiates-d'água (amenbo) patinando no lago: o corpo fino e as patas compridas em X apoiadas na película, cada uma com
 * a covinha que vira um anel de luz; deslizam aos arrancos.
 */
function Amenbo() {
  return (
    <g>
      {[[62, 310], [80, 316]].map(([x, y], k) => (
        <g key={x} className="nezu-amenbo" style={{ animationDelay: `${-k * 2.2}s` } as CSSProperties}>
          <path d={`M${x - 1.4} ${y}h2.8`} stroke="#1A1A14" strokeWidth={0.35} strokeLinecap="round" />
          <path d={`M${x - 0.4} ${y}l-3 -1.2M${x - 0.4} ${y}l-3 1.2M${x + 0.4} ${y}l2.6 -1.6M${x + 0.4} ${y}l2.6 1.6M${x + 1.2} ${y}l1 -0.4M${x + 1.2} ${y}l1 0.4`} stroke="#1A1A14" strokeWidth={0.1} />
          {[[-3.4, -1.2], [-3.4, 1.2], [3, -1.6], [3, 1.6]].map(([dx, dy]) => <ellipse key={`${dx}${dy}`} cx={x + dx} cy={y + dy * 0.5} rx="0.5" ry="0.2" fill="none" stroke="#C8D8E8" strokeWidth={0.08} opacity={0.6} />)}
        </g>
      ))}
    </g>
  )
}

/**
 * A tigela do gato na varanda, de cerâmica com a borda azul, com um resto de peixe seco (niboshi); ao amanhecer está
 * lambida.
 */
function CatBowl({ s }: { s: number }) {
  return (
    <g transform={`translate(142 ${ENGAWA - 0.6})`}>
      <path d="M-2.6 -1.6H2.6L2 0H-2Z" fill="#E8E0D0" stroke="#1A1410" strokeWidth={0.2} />
      <path d="M-2.6 -1.6H2.6" stroke="#3A5A9A" strokeWidth={0.4} />
      {s < DAWN && <path d="M-1.4 -1.8c0.6 -0.6 1.6 -0.6 2.2 0l0.6 -0.4v0.8Z" fill="#A8A098" />}
    </g>
  )
}

/**
 * O coaxar dos sapos em volta do lago na isca, em kana ("kero-kero") que sobe da beira da água em dois pontos e se apaga,
 * respondendo um ao outro. Na revelação calam todos de uma vez.
 */
const FROG_SONG: [Pt, number][] = [[[96, 300], 0], [[24, 298], 1.2], [[TORO[0] - 14, TORO[1] + 2], 2.1]]

function FrogSong() {
  return (
    <g fontSize="3.6" fill="#8AA878" fontFamily="serif">
      {FROG_SONG.map(([[x, y], d]) =>
        [...'ケロケロ'].map((ch, k) => (
          <text key={`${x}-${k}`} className="nezu-chant" x={x + k * 3.4} y={y - k * 0.8} style={{ animationDelay: `${d + k * 0.2}s` } as CSSProperties}>
            {ch}
          </text>
        )),
      )}
    </g>
  )
}
