import type { CSSProperties, ReactNode } from 'react'
import { noise, num, samples, type Pt } from './art'
import type { DragonEvent } from './Dragon'

// Cenário do oni: o monte Ōe (Ōeyama), na província de Tango, ao norte de Quioto, refúgio do bando de Shuten-dōji no
// Ōeyama ekotoba (séc. XIV) e no conto Shuten-dōji do Otogi-zōshi. Os oni desciam à capital e levavam as moças; por
// volta de 990 a corte mandou Minamoto no Raikō (Yorimitsu) com Fujiwara no Hōshō e os quatro guardiões (shitennō:
// Watanabe no Tsuna, Sakata no Kintoki, Urabe no Suetake e Usui no Sadamitsu). Os seis subiram o monte disfarçados de
// yamabushi (tokin na testa, suzukake com os pompons, caixa oi nas costas e o cajado), com o saquê jinben kidokushu
// que três velhos (os deuses de Sumiyoshi, Yawata e Kumano) lhes deram: remédio para gente, veneno que paralisa oni.
// No rio, uma moça raptada da capital lavava roupas ensanguentadas e lhes mostrou o caminho ao palácio de ferro
// (kurogane no gosho), na boca da caverna; ali beberam com os oni até eles dormirem e os mataram.
//
// Ao fundo, a lua minguante de fim de noite (ariake no tsuki) e as cristas do Ōe sobre o mar de nuvens (unkai) pelo
// qual o monte é conhecido; à esquerda, a trilha da crista por onde sobe o bando e o rio com a moça lavando a roupa;
// atrás, os cedros (sugi). À direita, o paredão com a boca da caverna, os portões de ferro cravejados, as fogueiras em
// cesto (kagaribi) e os barris de saquê (komodaru) com o grande copo laqueado do banquete. A cada faixa, mais
// yamabushi aparecem na trilha e as fogueiras baixam; derrotado o oni, amanhece, as fogueiras viram fumaça e a moça se
// levanta. A isca tem dois tempos: de vida cheia os portões estão trancados (só a brasa vaza pela fresta e o golpe os
// sacode); no primeiro ponto perdido eles se escancaram e o oni, desperto lá dentro, encara antes de sair.
//
// Fora da isca o oni desce a crista e se afasta da caverna: as camadas correm para a direita em paralaxe (o Oni.tsx
// move cada uma pela fração da velocidade do chão em data-depth). As de data-period se repetem a cada W e rolam sem
// fim (cristas, trilha, cedros, riacho, pedras e capim); o acampamento da caverna e a moça passam uma vez e ficam para
// trás. O bando acompanha o oni pela trilha, ao longe, e se vira para ele quando ele cai.
const [X0, Y0, W, H] = [-95, -17, 470, 238]
const MOON: Pt = [-34, 18]
// Onda periódica em W, para as camadas que se repetem emendarem sem costura: termos [amplitude, voltas em W, fase].
const wave = (x: number, terms: number[][]) => terms.reduce((y, [a, n, f]) => y + a * Math.sin((2 * Math.PI * n * (x - X0)) / W + f), 0)
const edge = (base: number, terms: number[][]) => samples(94).map((u) => `${num(X0 + u * W)} ${num(base + wave(X0 + u * W, terms))}`).join('L')
const STARS = samples(30).map((u, k) => [num(X0 + 6 + u * (W - 12)), num(Y0 + 4 + noise(k + 5000) * 96), num(0.35 + noise(k + 5010) * 0.6), num(0.25 + noise(k + 5020) * 0.5)])

// Cristas do Ōe, da mais distante à mais próxima; o mar de nuvens corre entre elas.
const FAR_TERMS = [[12, 2, 1], [7, 3, 2.3], [3, 7, 0.4], [1.5, 13, 2]]
const FAR_RIDGE = `M${edge(84, FAR_TERMS)}V160H${X0}Z`
// Fendas da rocha nos picos da crista distante.
const FAR_CRACKS = [0.14, 0.41, 0.7, 0.9].map((u) => X0 + u * W).map((x) => `M${num(x)} ${num(84 + wave(x, FAR_TERMS) + 1)}l-5 9l4 2`).join('')
const MID_RIDGE = `M${edge(132, [[5, 2, 0.5], [4, 5, 2], [1.5, 11, 1]])}V172H${X0}Z`
const UNKAI = [[-60, 122, 70, 0], [40, 132, 80, 1], [150, 128, 90, 2], [250, 120, 70, 3], [-20, 140, 60, 4], [110, 146, 70, 5]]

// Trilha da crista, em nível, e os seis yamabushi em fila: o mais perto do oni é Raikō, com a tocha.
const TRAIL_Y = 152
const MONKS = [6, -12, -30, -48, -66, -84]
// Quantos do bando já se veem na trilha a cada faixa.
const BAND = [0, 2, 3, 5, 6]

// Cedros ao longo da trilha: x, base, altura e largura.
const SUGI = [[-84, 170, 96, 22], [-58, 168, 78, 18], [14, 168, 66, 15], [96, 170, 90, 20], [150, 167, 60, 14], [196, 170, 104, 24], [222, 166, 84, 18], [306, 169, 94, 21]]
const sugi = (x: number, base: number, h: number, w: number, seed: number) =>
  Array.from({ length: 7 }, (_, k) => {
    const y = base - h + (k * h * 0.8) / 7
    const r = w * (0.22 + (0.78 * k) / 6) * (0.9 + noise(seed + k) * 0.2)
    const d = h * 0.14
    return `M${num(x)} ${num(y)}L${num(x - r * 0.5)} ${num(y + d * 0.6)}L${num(x - r * 0.35)} ${num(y + d * 0.55)}L${num(x - r)} ${num(y + d)}L${num(x + r)} ${num(y + d)}L${num(x + r * 0.35)} ${num(y + d * 0.55)}L${num(x + r * 0.5)} ${num(y + d * 0.6)}Z`
  }).join('')

// Riacho que corre ao pé da trilha, entre a crista e o caminho do oni; a moça lava a roupa na margem de cá.
const RIVER = `M${edge(173, [[2.5, 2, 0], [1.5, 5, 1]])}L${edge(187, [[2.5, 3, 1], [1.2, 7, 2]]).split('L').reverse().join('L')}Z`
const RIPPLES = Array.from({ length: 14 }, (_, k) => [num(X0 + (k + noise(k + 5400)) * (W / 14)), num(177 + noise(k + 5410) * 7), num(5 + noise(k + 5420) * 6)])
const WASHER: Pt = [-36, 190]

// Paredão com a boca da caverna e o palácio de ferro.
const CLIFF = `M232 ${Y0 + H}L236 172L240 140L237 118L244 92L241 62L249 36L246 10L253 ${Y0}H${X0 + W}V${Y0 + H}Z`
const CLIFF_CRACKS = 'M244 150l8 -6l-2 -10M252 96l10 6l4 -8M290 54l6 10l10 -2M350 40l-4 12l8 6M366 70l-8 10M248 186l10 -4M262 20l12 8l-2 10M310 6l-6 14l10 8M356 -4l4 16'
// Saliências da rocha (estratos), com o lado de cima claro.
const LEDGES = [[246, 118, 30], [250, 64, 40], [262, 24, 54], [330, 58, 30], [300, 84, 20]].map(([x, y, w]) => `M${x} ${y}q${w / 2} -4 ${w} 1`).join('')
// Capim e pedras do caminho (fora do riacho), e o capim da outra margem.
const GRASS = Array.from({ length: 64 }, (_, k) => [num(X0 + noise(k + 5200) * W), num(k % 5 ? 191 + noise(k + 5210) * 27 : 168 + noise(k + 5210) * 3), num(2.5 + noise(k + 5220) * 4)])
const PEBBLES = Array.from({ length: 22 }, (_, k) => [num(X0 + noise(k + 5300) * W), num(192 + noise(k + 5310) * 26), num(1.6 + noise(k + 5320) * 2.4)])
// Pedras grandes de musgo e moitas de sasa (bambu-anão) à beira do caminho: x, base e tamanho.
const BOULDERS = [[-66, 194, 9], [118, 192, 6], [262, 196, 11]].map(([x, y, r], k) => ({
  d: `M${samples(10).map((u) => {
    const a = Math.PI * (1 + u)
    const q = r * (0.8 + noise(k * 20 + Math.round(u * 10) + 5500) * 0.35)
    return `${num(x + Math.cos(a) * q * 1.3)} ${num(y + Math.sin(a) * q)}`
  }).join('L')}Z`,
  moss: `M${num(x - r * 0.9)} ${num(y - r * 0.6)}q${num(r * 0.9)} ${num(-r * 0.6)} ${num(r * 1.8)} 0`,
}))
const SASA = [-4, 60, 190, 330].map((x, k) => [0, 1, 2, 3, 4].map((i) => {
  const a = -150 + i * 30 + (noise(k * 9 + i + 5600) - 0.5) * 14
  const l = 7 + noise(k * 9 + i + 5610) * 5
  const [dx, dy] = [Math.cos((a * Math.PI) / 180) * l, Math.sin((a * Math.PI) / 180) * l]
  return `M${x} 196q${num(dx * 0.5 - dy * 0.15)} ${num(dy * 0.5 + dx * 0.15)} ${num(dx)} ${num(dy)}q${num(-dx * 0.3)} ${num(-dy * 0.1)} ${num(-dx)} ${num(-dy)}`
}).join('')).join('')
const CAVE = 'M272 204L274 132C276 108 292 92 312 92C334 92 350 108 352 132L354 204Z'
// Folha do portão de ferro, com a dobradiça em x = 0 e o meio da boca em x = 40: a de cá na dobradiça esquerda (273),
// a de lá espelhada na direita (353). Fechadas, as duas folhas tapam a boca em arco; abertas, giram para fora.
const HINGES = [273, 353]
const LEAF = 'M0 206L1 132C3 108 19 92 40 92V206Z'
const LEAF_RIM = 'M3.4 134C5 112 20 97.4 40 97.4'
const LEAF_BANDS = [118, 140, 162, 184, 200]
const LEAF_PLANKS = 'M10 108V206M20 99V206M30 94V206'
const LEAF_STUDS = LEAF_BANDS.flatMap((y) => [5, 15, 25, 35].map((u) => [u, y]))
// Fogueiras em cesto de ferro, sobre o tripé; o fogo baixa a cada faixa e se apaga na derrota.
const FIRES = [226, 246]
const FIRE = [1, 0.85, 0.65, 0.42, 0]

// Barris de saquê com a palha (komo), as cordas e o rótulo; o copo laqueado do banquete caído à frente.
const BARRELS = [[296, 190, 13], [324, 192, 12], [310, 172, 11]]

/** Repete o conteúdo de uma camada sem fim: duas cópias lado a lado, que o Oni.tsx desloca de 0 a W. */
function Loop({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <g data-depth={depth} data-period={W}>
      <g transform={`translate(${-W} 0)`}>{children}</g>
      {children}
    </g>
  )
}

export function Oeyama({ s, lure, sealed, event, trek }: { s: number; lure: boolean; sealed: boolean; event: DragonEvent | null; trek: boolean }) {
  const stage = lure ? 0 : s
  return (
    <g className={`oeyama s${stage} ${trek ? 'trek' : ''} ${sealed ? 'sealed' : ''}`}>
      <defs>
        <linearGradient id="oeyama-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A0C1C" />
          <stop offset=".55" stopColor="#1C1C34" />
          <stop offset="1" stopColor="#3A3048" />
        </linearGradient>
        <linearGradient id="oeyama-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A5478" />
          <stop offset=".55" stopColor="#C88A7A" />
          <stop offset="1" stopColor="#F0C08A" />
        </linearGradient>
        <linearGradient id="oeyama-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24241E" />
          <stop offset=".5" stopColor="#2E2A22" />
          <stop offset="1" stopColor="#1A1714" />
        </linearGradient>
        <linearGradient id="oeyama-rock" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4A4448" />
          <stop offset=".5" stopColor="#2E2A2E" />
          <stop offset="1" stopColor="#1A1618" />
        </linearGradient>
        {/* Vertical: a camada se repete lado a lado e um gradiente horizontal marcaria a emenda. */}
        <linearGradient id="oeyama-river" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A3448" />
          <stop offset="1" stopColor="#4A5A78" />
        </linearGradient>
        <radialGradient id="oeyama-cave" cx=".5" cy=".85" r=".8">
          <stop offset="0" stopColor="#3A140C" />
          <stop offset=".5" stopColor="#120606" />
          <stop offset="1" stopColor="#050304" />
        </radialGradient>
        <radialGradient id="oeyama-glow">
          <stop offset="0" stopColor="#FFB04A" stopOpacity={0.55} />
          <stop offset="1" stopColor="#FF7A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="oeyama-halo">
          <stop offset=".3" stopColor="#F4ECCF" stopOpacity={0.4} />
          <stop offset="1" stopColor="#F4ECCF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="oeyama-mist" cx=".5" cy=".5">
          <stop offset="0" stopColor="#D8DCE8" stopOpacity={0.55} />
          <stop offset="1" stopColor="#D8DCE8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="oeyama-straw" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6A5A3A" />
          <stop offset=".4" stopColor="#B8A270" />
          <stop offset="1" stopColor="#5A4A30" />
        </linearGradient>
        <clipPath id="oeyama-frame"><rect x={X0} y={Y0} width={W} height={H} rx={10} /></clipPath>
        <clipPath id="oeyama-cave-clip"><path d={CAVE} /></clipPath>
        <clipPath id="oeyama-leaf"><path d={LEAF} /></clipPath>
      </defs>
      <g clipPath="url(#oeyama-frame)">
        <rect x={X0} y={Y0} width={W} height={H} fill="url(#oeyama-sky)" />
        <rect className="oeyama-dawn" x={X0} y={Y0} width={W} height={H} fill="url(#oeyama-dawn)" />
        {STARS.map(([x, y, r, o], k) => (
          <circle key={k} className="oeyama-star" cx={x} cy={y} r={r} fill="#E8ECF4" opacity={o} style={{ '--i': k } as CSSProperties} />
        ))}

        {/* Lua minguante de fim de noite, com a parte escura ainda visível pela luz da Terra. */}
        <g className="oeyama-moon">
          <circle cx={MOON[0]} cy={MOON[1]} r="44" fill="url(#oeyama-halo)" />
          <circle cx={MOON[0]} cy={MOON[1]} r="11" fill="#2A2C40" opacity={0.7} />
          <path d={`M${MOON[0] - 3} ${MOON[1] - 10.6}A11 11 0 1 0 ${MOON[0] - 3} ${MOON[1] + 10.6}A8.5 11 0 1 1 ${MOON[0] - 3} ${MOON[1] - 10.6}Z`} fill="#F2E8C6" />
        </g>

        {/* Cristas do Ōe e o mar de nuvens, quase paradas de tão longe. */}
        <Loop depth={0.06}>
          <path d={FAR_RIDGE} fill="#262438" />
          <path d={FAR_CRACKS} fill="none" stroke="#3A3850" strokeWidth={0.8} />
          {UNKAI.map(([x, y, r, i]) => (
            <ellipse key={i} className="oeyama-unkai" cx={x} cy={y} rx={r} ry={num(r * 0.16)} fill="url(#oeyama-mist)" style={{ '--i': i } as CSSProperties} />
          ))}
        </Loop>
        <Loop depth={0.22}>
          <path d={MID_RIDGE} fill="#1B1A28" />
          <path d={`M${X0} ${TRAIL_Y}h${W}`} fill="none" stroke="#4A4656" strokeWidth={1.2} strokeDasharray="3 2" opacity={0.7} />
        </Loop>
        {/* O bando acompanha o oni pela trilha, no mesmo passo, e por isso fica parado no quadro. */}
        {MONKS.slice(0, BAND[stage]).map((x, i) => <Yamabushi key={i} at={[x, TRAIL_Y]} k={0.8} torch={i === 0} />)}

        <Loop depth={0.5}>
          {SUGI.map(([x, base, h, w], k) => (
            <g key={k}>
              <path d={`M${x - 1.6} ${base}L${x - 0.8} ${base - h * 0.4}H${x + 0.8}L${x + 1.6} ${base}Z`} fill="#20160F" />
              <path d={sugi(x, base, h, w, 5100 + k * 10)} fill={k % 2 ? '#142018' : '#101A14'} />
            </g>
          ))}
        </Loop>

        {/* Chão do caminho (liso, não precisa rolar), o riacho, as pedras e o capim. */}
        <path d={`M${X0} 168C-40 164 40 170 120 166C200 162 300 170 ${X0 + W} 167V${Y0 + H}H${X0}Z`} fill="url(#oeyama-ground)" />
        <Loop depth={0.8}>
          <path d={RIVER} fill="url(#oeyama-river)" />
          {RIPPLES.map(([x, y, w], k) => (
            <path key={k} className="oeyama-ripple" d={`M${x} ${y}q${+w / 2} -1.5 ${w} 0`} fill="none" stroke="#A8B8D0" strokeWidth={0.6} style={{ '--i': k } as CSSProperties} />
          ))}
        </Loop>
        <Loop depth={0.9}>
          {PEBBLES.map(([x, y, r], k) => <ellipse key={k} cx={x} cy={y} rx={r} ry={num(+r * 0.55)} fill="#3A342C" stroke="#141210" strokeWidth={0.4} />)}
          {GRASS.map(([x, y, h], k) => <path key={k} d={`M${x} ${y}l-1.4 -${h}M${x} ${y}l0.4 -${h}M${x} ${y}l2 -${num(+h * 0.8)}`} stroke="#3E4630" strokeWidth={0.7} />)}
          {BOULDERS.map(({ d, moss }) => (
            <g key={d}>
              <path d={d} fill="#2E2C2A" stroke="#121010" strokeWidth={0.7} />
              <path d={moss} fill="none" stroke="#3E5030" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
            </g>
          ))}
          <path d={SASA} fill="#22301C" stroke="#121A0E" strokeWidth={0.4} />
        </Loop>
        <g data-depth={0.8}>
          <Washer at={WASHER} freed={stage === 4} />
        </g>

        {/* Paredão, caverna e o palácio de ferro: ficam para trás quando o oni desce a trilha. */}
        <g data-depth={1}>
        <path d={CLIFF} fill="url(#oeyama-rock)" />
        <path d={CLIFF_CRACKS} fill="none" stroke="#141012" strokeWidth={1} strokeLinecap="round" />
        <path d={LEDGES} fill="none" stroke="#6A6268" strokeWidth={0.9} opacity={0.6} />
        {/* Luz das fogueiras tremendo no paredão. */}
        <ellipse className="oeyama-firelight" cx="246" cy="164" rx="34" ry="46" fill="url(#oeyama-glow)" style={{ '--fire': FIRE[stage] } as CSSProperties} />
        <path d="M240 140L237 118L244 92L241 62L249 36L246 10" fill="none" stroke="#6A6268" strokeWidth={0.8} opacity={0.5} />
        <path d={CAVE} fill="url(#oeyama-cave)" />
        <g clipPath="url(#oeyama-cave-clip)">
          {/* Brasa do banquete lá no fundo; apaga com as fogueiras. */}
          <ellipse className="oeyama-feast" cx="314" cy="170" rx="30" ry="22" fill="url(#oeyama-glow)" style={{ '--fire': FIRE[stage] } as CSSProperties} />
          {lure && <Sleeper event={event} awake={!sealed} />}
          {BARRELS.map(([x, y, r], k) => <Barrel key={k} at={[x, y]} r={r} tipped={stage >= 2 && k === 2} />)}
        </g>
        <path d="M274 132C276 108 292 92 312 92C334 92 350 108 352 132" fill="none" stroke="#141012" strokeWidth={2} />
        {/* Trancado, a brasa do banquete vaza pela fresta entre as folhas e por baixo delas. */}
        <g className="oeyama-seam">
          <path d="M313 94V206" stroke="#FF8A2A" strokeWidth={1.4} />
          <ellipse cx="313" cy="206" rx="34" ry="2.4" fill="url(#oeyama-glow)" />
        </g>
        <g className={`oeyama-gate ${event ? `jolt${event.id % 2}` : ''}`}>
          {HINGES.map((x, k) => (
            <g key={x} transform={`translate(${x} 0) scale(${k ? -1 : 1} 1)`}>
              <g className="oeyama-door" style={{ '--i': k } as CSSProperties}>
                <path d={LEAF} fill="#24262C" stroke="#0C0C10" strokeWidth={1} />
                <g clipPath="url(#oeyama-leaf)">
                  <path d={LEAF_PLANKS} stroke="#16181C" strokeWidth={0.8} />
                  <path d={LEAF_BANDS.map((y) => `M0 ${y}H40`).join('')} stroke="#3E424A" strokeWidth={2.2} />
                  <path d={LEAF_BANDS.map((y) => `M0 ${y + 1.1}H40`).join('')} stroke="#0E0E12" strokeWidth={0.5} />
                </g>
                <path d={LEAF_RIM} fill="none" stroke="#3E424A" strokeWidth={1.6} />
                <path d="M-1.6 122h3.2v8h-3.2ZM-1.6 186h3.2v8h-3.2Z" fill="#3E424A" stroke="#0C0C10" strokeWidth={0.4} />
                {LEAF_STUDS.map(([u, y], i) => <circle key={i} cx={u} cy={y} r="1" fill="#6A6E78" />)}
                {/* Argola de bronze presa a uma placa com cara de oni, no meio da folha. */}
                <circle cx="32" cy="152" r="3" fill="#3A3226" stroke="#0E0C08" strokeWidth={0.4} />
                <path d="M30.4 151.2l0.8 -1.8M33.6 151.2l-0.8 -1.8" stroke="#8A7A50" strokeWidth={0.5} />
                <circle cx="32" cy="157" r="3.4" fill="none" stroke="#8A7A50" strokeWidth={0.9} />
                {/* Fechada, o lado que encosta na outra folha pega a luz da fresta. */}
                <path className="oeyama-lit-edge" d="M39.4 92V206" stroke="#FF9A3A" strokeWidth={0.9} />
              </g>
            </g>
          ))}
        </g>
        {FIRES.map((x, k) => <Kagaribi key={k} x={x} fire={FIRE[stage]} />)}
        <Cup at={[284, 210]} spilled={stage >= 1} />
        </g>
      </g>
    </g>
  )
}

/** Yamabushi do bando de Raikō, virado para a caverna (descendo a trilha com o oni, vira para a esquerda e marcha): tokin, suzukake com os pompons, caixa oi e o cajado. */
function Yamabushi({ at: [x, y], k, torch }: { at: Pt; k: number; torch: boolean }) {
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${num(k)})`}><g className="oeyama-monk">
      {torch && <circle className="oeyama-torch" cx="4.4" cy="-15" r="9" fill="url(#oeyama-glow)" />}
      <path d="M-2.6 0L-1.8 -5H1.8L2.8 0Z" fill="#CFC6B0" />
      <path d="M-1.4 0v-4.6M1.2 0v-4.6" stroke="#8A826C" strokeWidth={0.4} />
      <path d="M-5 -11.6H-1.8V-5.2H-5Z" fill="#5A3A22" stroke="#2A1A10" strokeWidth={0.4} />
      <path d="M-4.6 -12.4h2.4l0.4 0.8h-3.2Z" fill="#3A2416" />
      <path d="M-2.4 -5L-2 -10.4H2L2.4 -5Z" fill="#E2DAC4" />
      <circle cx="0.6" cy="-8.8" r="0.6" fill="#D2563C" />
      <circle cx="0.6" cy="-7.2" r="0.6" fill="#D2563C" />
      <circle cx="-0.2" cy="-11.8" r="1.5" fill="#C89E7E" />
      <path d="M0 -13.6h1.6v1.2h-1.6Z" fill="#141414" />
      {torch ? (
        <>
          <path d="M2.4 -8L4.4 -13.6" stroke="#5A3A22" strokeWidth={0.8} />
          <path d="M3.6 -13.4l1.6 0.4" stroke="#3A2416" strokeWidth={1} />
          <path className="oeyama-flame" d="M4.4 -13.6q-1.8 -2.2 -0.4 -4.6q0.4 1.2 1 0.6q0.6 -1.6 0.2 -2.6q2.2 2.8 1 6.2Z" fill="#E2601C" />
          <path className="oeyama-flame" d="M4.5 -13.8q-0.8 -1.4 0 -3q0.9 1.6 0 3Z" fill="#FFE08A" />
        </>
      ) : <path d="M2.6 -13.4L3.2 0" stroke="#8A6A44" strokeWidth={0.6} />}
    </g></g>
  )
}

/** Moça raptada da capital, ajoelhada na margem lavando um kosode manchado; derrotado o oni, se levanta livre. */
function Washer({ at: [x, y], freed }: { at: Pt; freed: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {freed ? (
        <>
          <path d="M-3 0L-2.4 -12H2.6L3.4 0Z" fill="#E8E0D0" />
          <path d="M-2.4 -12L-3 -6M2.6 -12L3 -7" stroke="#C83A3A" strokeWidth={0.8} />
          <path d="M-1.6 -12.4q-3 4 -2.4 10" fill="none" stroke="#141414" strokeWidth={1.6} />
          <circle cy="-13.8" r="1.8" fill="#E2C2A8" />
          <path d="M-1.8 -14.2q1.8 -2.6 3.6 0q-1 -1 -1.8 1.2Z" fill="#141414" />
        </>
      ) : (
        <>
          <path d="M-6 0Q-6 -6 -3 -8L2 -8Q3 -4 4 0Z" fill="#E8E0D0" />
          <path d="M-5 0q4 -1 9 0" stroke="#C83A3A" strokeWidth={0.8} />
          {/* Cabelo solto pelas costas, até o chão. */}
          <path d="M-1.6 -9.4Q-5.6 -6 -6.4 0" fill="none" stroke="#141414" strokeWidth={1.8} />
          <circle cx="-1" cy="-10.6" r="1.8" fill="#E2C2A8" />
          <path d="M-2.8 -11q1.8 -2.6 3.6 0q-1 -1 -1.8 1.2Z" fill="#141414" />
          <g className="oeyama-wash">
            <path d="M1.6 -6.4L-4 -2.6" stroke="#E2C2A8" strokeWidth={1.2} strokeLinecap="round" />
            <path d="M-4.6 -3.4q-3 0 -4 2.6q3 1.4 5 -0.6Z" fill="#E8E0D0" />
            <path d="M-7.4 -1.6q1.2 0.8 2.6 -0.4" stroke="#9A2A2A" strokeWidth={0.8} />
          </g>
        </>
      )}
    </g>
  )
}

// Línguas de fogo da kagaribi, de trás (vermelho-escuro) para o miolo (branco): [dx, altura, meia-largura, inclinação, camada].
const TONGUES = [
  [-3.6, 15, 2.6, -3, 0], [0.4, 24, 3.4, 1.5, 0], [3.8, 17, 2.6, 3.5, 0],
  [-2.2, 18, 3, -1.5, 1], [2, 21, 3, 2, 1], [-4.2, 10, 1.8, -2.5, 1], [4.4, 11, 1.8, 2.5, 1],
  [-0.8, 15, 2.6, -0.5, 2], [1.6, 13, 2, 1.2, 2],
  [0, 9, 1.8, 0.4, 3], [0.2, 5, 1, 0, 4],
]
const FLAME = ['#A8281A', '#E2601C', '#FF9A2E', '#FFD86A', '#FFF6DA']
// Língua de fogo: sobe torcida até a ponta, mais cheia de um lado; [dx, altura, meia-largura, inclinação].
const tongue = (x: number, base: number, [dx, h, w, lean]: number[]) => {
  const cx = x + dx
  return `M${num(cx - w)} ${base}C${num(cx - w * 1.3)} ${num(base - h * 0.4)} ${num(cx + lean - w * 0.7)} ${num(base - h * 0.62)} ${num(cx + lean)} ${num(base - h)}C${num(cx + lean + w * 0.1)} ${num(base - h * 0.6)} ${num(cx + w * 1.25)} ${num(base - h * 0.38)} ${num(cx + w)} ${base}Z`
}
// Achas de pinho (matsu) rachadas, cruzadas acima da borda do cesto, com a brasa no corte.
const LOGS = [[-5, 3, -3, -7], [5, 3, 2.6, -7.4], [-1.4, 3.6, 1.8, -6.4]]

/**
 * Kagaribi: cesto de ferro sobre o tripé com as achas de pinho. O fogo é uma pilha de línguas em cinco camadas, do
 * vermelho de trás ao miolo branco, cada uma lambendo no seu ritmo; pedaços soltos sobem e somem, as fagulhas voam,
 * a fumaça escura sobe do topo e a luz pulsa no chão e no paredão. Apagado, só fumaça e a brasa nas achas.
 */
function Kagaribi({ x, fire }: { x: number; fire: number }) {
  return (
    <g>
      {fire > 0 && <ellipse className="oeyama-firelight" cx={x} cy="212" rx="26" ry="5" fill="url(#oeyama-glow)" style={{ '--fire': fire } as CSSProperties} />}
      <path d={`M${x - 7} 214L${x} 178L${x + 7} 214M${x} 178V214`} stroke="#141012" strokeWidth={1.4} />
      <path d={`M${x - 7.6} 214h2.4M${x + 5.2} 214h2.4M${x - 4} 196h8`} stroke="#141012" strokeWidth={1} />
      {LOGS.map(([dx, dy, ex, ey], k) => (
        <g key={k}>
          <path d={`M${x + dx} ${174 + dy}l${ex} ${ey}`} stroke="#2A1A10" strokeWidth={2.2} strokeLinecap="round" />
          <circle className={fire > 0 ? 'oeyama-ember' : undefined} cx={x + dx + ex} cy={174 + dy + ey} r="1.1" fill={fire > 0 ? '#FF8A2A' : '#6A2A14'} style={{ '--i': k } as CSSProperties} />
        </g>
      ))}
      {fire > 0 ? (
        <g className="oeyama-fire" style={{ '--fire': fire, transformOrigin: `${x}px 173px` } as CSSProperties}>
          <circle className="oeyama-halo" cx={x} cy="160" r="26" fill="url(#oeyama-glow)" />
          {[0, 1].map((i) => <path key={i} className="oeyama-fume" d={`M${x} 150q-3 -8 1 -15q4 -7 0 -14`} fill="none" stroke="#3A3438" strokeWidth={2.6} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />)}
          {TONGUES.map((t, k) => (
            <path key={k} className="oeyama-tongue" d={tongue(x, 174, t)} fill={FLAME[t[4]]} style={{ '--i': k, '--d': `${num(0.34 + (k % 4) * 0.09)}s`, '--sway': `${num((noise(k + 5700 + x) - 0.5) * 16)}deg` } as CSSProperties} />
          ))}
          {[0, 1, 2].map((i) => <path key={i} className="oeyama-wisp" d={`M${x - 1 + i} 152q-1.4 -2.4 0 -5q1.4 2.6 0 5Z`} fill={FLAME[2]} style={{ '--i': i } as CSSProperties} />)}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} className="oeyama-spark" cx={x - 3 + i * 1.2} cy="154" r={i % 2 ? 0.5 : 0.75} fill="#FFC46A" style={{ '--i': i, '--dx': `${num((noise(i + 5800 + x) - 0.5) * 16)}px` } as CSSProperties} />
          ))}
        </g>
      ) : (
        [0, 1].map((i) => <path key={i} className="oeyama-smoke" d={`M${x} 170q-4 -8 1 -14q4 -6 -1 -12`} fill="none" stroke="#8A8A90" strokeWidth={1.6} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />)
      )}
      {/* Cesto de ferro por cima da base do fogo, com a borda em brasa. */}
      <path d={`M${x - 6} 172L${x + 6} 172L${x + 4} 180H${x - 4}Z`} fill="#1C1C20" stroke="#0A0A0C" strokeWidth={0.6} />
      <path d={`M${x - 5} 174.6H${x + 5}M${x - 4} 177.4H${x + 4}M${x - 3} 172V180M${x} 172V180M${x + 3} 172V180`} stroke="#3A3A40" strokeWidth={0.5} />
      {fire > 0 && <path className="oeyama-hot" d={`M${x - 6} 172H${x + 6}`} stroke="#E2581C" strokeWidth={0.8} style={{ '--fire': fire } as CSSProperties} />}
    </g>
  )
}

/** Komodaru: barril de saquê envolto em palha, com as cordas e o rótulo; a partir de 50% um deles tomba. */
function Barrel({ at: [x, y], r, tipped }: { at: Pt; r: number; tipped: boolean }) {
  return (
    <g transform={`translate(${x} ${y})${tipped ? ' rotate(78)' : ''}`}>
      <rect x={-r} y={-r * 1.1} width={r * 2} height={r * 2.2} rx={r * 0.25} fill="url(#oeyama-straw)" stroke="#2A2014" strokeWidth={0.6} />
      <ellipse cy={-r * 1.1} rx={r} ry={r * 0.22} fill="#8A7650" stroke="#2A2014" strokeWidth={0.6} />
      <path d={`M${-r} ${-r * 0.5}H${r}M${-r} ${r * 0.5}H${r}M${-r * 0.5} ${-r * 1.1}V${r * 1.1}M${r * 0.5} ${-r * 1.1}V${r * 1.1}`} stroke="#3A2A18" strokeWidth={0.8} />
      <rect x={-r * 0.34} y={-r * 0.36} width={r * 0.68} height={r * 0.8} fill="#E8DCC0" />
      <text y={r * 0.22} fontSize={r * 0.6} textAnchor="middle" fill="#1A1410" fontFamily="serif">酒</text>
    </g>
  )
}

/** O grande copo laqueado (sakazuki) do banquete, caído; a partir da primeira faixa, com o saquê derramado. */
function Cup({ at: [x, y], spilled }: { at: Pt; spilled: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {spilled && <ellipse cx="-8" cy="2" rx="12" ry="2" fill="#6A7A90" opacity={0.5} />}
      <path d="M-6 -4Q0 6 6 -4Z" fill="#9A1E18" stroke="#3A0A08" strokeWidth={0.6} transform="rotate(-24)" />
      <path d="M-6 -4Q0 -2 6 -4" fill="none" stroke="#D8B050" strokeWidth={0.6} transform="rotate(-24)" />
    </g>
  )
}

/**
 * Isca: o oni bêbado no fundo da caverna. Dormindo, só os olhos piscam e o bafo sai no ronco; atacado, arregala os
 * olhos. Desperto (portões abertos), encara de olhos acesos e bufa curto, ainda sem sair.
 */
function Sleeper({ event, awake }: { event: DragonEvent | null; awake: boolean }) {
  return (
    <g key={event?.id} className={`oeyama-sleeper ${event?.kind ?? ''} ${awake ? 'awake' : ''}`}>
      <path d="M286 140Q312 118 342 142Q330 130 312 130Q294 130 286 140Z" fill="#2A0C08" opacity={0.8} />
      {[300, 322].map((x) => (
        <g key={x} className="oeyama-eye" style={{ transformOrigin: `${x}px 128px` } as CSSProperties}><g transform={`translate(${x} 128) scale(1.6) translate(${-x} -128)`}>
          <path d={`M${x - 5} 128Q${x} 124 ${x + 5} 128Q${x} 130 ${x - 5} 128Z`} fill="#FFB21E" />
          <path d={`M${x} 125.6v3.6`} stroke="#3A0A04" strokeWidth={1} />
        </g></g>
      ))}
      {[0, 1, 2].map((i) => <circle key={i} className="oeyama-snore" cx="306" cy="138" r={3 + i} fill="#B8B0A8" style={{ '--i': i } as CSSProperties} />)}
    </g>
  )
}
