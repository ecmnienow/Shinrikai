import type { CSSProperties } from 'react'
import { at as bez, blob, noise, num, polar, pt, samples, useDef, type Pt } from '../battle/art'
import type { DragonEvent } from '../monsters/Dragon'

/**
 * Cenário da Nure-onna (lenda em lore.ts): Tatami-ga-ura, em Hamada, no litoral de Iwami (Shimane), numa noite de
 * chuva. A plataforma de rocha que o mar aplainou é cortada em placas, como tatames, e salpicada das concreções
 * redondas do lugar, com poças de maré entre elas (anêmonas, ouriços, estrelas-do-mar, sazae, gobiões e um polvo
 * espiando), cracas, lapas, algas e o plâncton que brilha azul na espuma da borda; o rastro molhado da cauda dela vai
 * da poça até o bebê, e fios do cabelo dela ficaram presos na rocha. Ao fundo, o cabo com os pinheiros tortos, o
 * santuário de Ebisu e a gruta do mar, o rochedo sagrado com o torii e os biguás, a costa de Iwami sumindo na chuva,
 * os barcos de lula com os fogos, o que boia no mar e as ondas que vêm do largo e estouram na borda da plataforma.
 *
 * Escala: a cabeça dela tem uns 40 de altura, e o que é do pescador segue essa medida. O barco (um wasen de uns cinco
 * metros) está à frente, puxado para a rocha sobre os roletes, e passa da borda esquerda; tem as tábuas pregadas, as
 * pontas dos bancos varando o costado, o remo de popa (ro), a rede e os potes de polvo dentro, o amuleto na proa, a
 * lanterna de papel no mastro, o varal de lulas secando e a capa de palha (mino) pendurada na borda. Diante dele, o
 * balde de madeira com os peixes, a corda enrolada, a pedra de âncora, as sandálias e o chapéu de palha; o bebê
 * enrolado espera ao lado, do tamanho de um bebê perto dela, com o tamborzinho caído junto.
 *
 * Quando ela se revela, o bebê vira pedra (uma concreção a mais) e o ushi-oni começa a subir do mar, mais perto a cada
 * faixa, com os olhos acesos; a lanterna balança e se apaga (≤50%). A chuva diminui faixa a faixa. Derrotada, a chuva
 * para, as nuvens se abrem, amanhece com arco-íris e gaivotas, a névoa sobe da rocha e o ushi-oni afunda. No ataque
 * dela cai um raio; no golpe do aluno, uma onda estoura na borda da rocha.
 */
const W = 680
const H = 330
const SKY = ['#151B26', '#171E2A', '#1B2330', '#222B38', '#7E8CA6']
const SEA = ['#1A2A33', '#1C2C35', '#1F3038', '#24343C', '#4A6672']
const RAIN = [46, 38, 28, 16, 0]
// Quanto o ushi-oni ainda está afundado em cada faixa: aparece ao sair da isca e chega mais perto; derrotada, afunda.
const SUNK = [64, 44, 26, 12, 80]
const HORIZON = 152
const SHELF = 248

// Faixa (0 na isca), amanhecer, quantidade de chuva e lanterna acesa: o que cada parte do cenário precisa saber.
type Look = { k: number; lure: boolean; dawn: boolean; rain: number; lit: boolean }
const delay = (i: number, span: number) => ({ animationDelay: `${num(-noise(i) * span)}s` })

// ─── Céu ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Teto baixo da nuvem de chuva, com a borda de baixo em rolos.
const CEILING = `M0 0H${W}V34` + samples(12).slice(1).map((u, k) => {
  const x = W - u * W
  return `Q${num(x + W / 24)} ${num(50 + noise(k + 210) * 14)} ${num(x)} ${num(34 + noise(k + 230) * 10)}`
}).join('') + 'Z'
// Rolos de nuvem mais perto: x, y, rx, ry. A borda de baixo pega a luz dos relâmpagos longe (de dia, a do sol).
const CLOUDS: [number, number, number, number][] = [[80, 22, 120, 26], [250, 12, 150, 30], [450, 26, 140, 28], [620, 14, 120, 24], [170, 50, 110, 18], [540, 54, 130, 20], [360, 60, 90, 14]]
const cloudRim = ([x, y, rx, ry]: number[]) => `M${num(x - rx * 0.7)} ${num(y + ry * 0.45)}Q${x} ${num(y + ry * 1.1)} ${num(x + rx * 0.7)} ${num(y + ry * 0.45)}`
// Farrapos de nuvem baixa que o vento arrasta devagar por baixo do teto: y, comprimento e espessura.
const SCUD: [number, number, number][] = [[58, 120, 4], [72, 90, 3], [84, 150, 5], [66, 70, 2.4]]
// Estratos baixos perto do horizonte, mais claros e achatados, atrás do cabo.
const FAR_CLOUDS: [number, number, number, number][] = [[60, 96, 70, 8], [200, 104, 90, 9], [330, 92, 80, 7], [470, 110, 100, 8], [620, 100, 70, 7], [400, 126, 60, 5], [130, 128, 50, 4], [560, 128, 54, 4]]
// Cortinas de aguaceiro caindo das nuvens no mar ao longe: x, largura e quanto o vento as inclina.
const SQUALLS: [number, number, number][] = [[300, 70, -18], [520, 90, -24], [140, 50, -12], [420, 40, -14]]
const squall = ([x, w, lean]: [number, number, number]) => `M${x} 62C${num(x + w * 0.3)} 58 ${num(x + w * 0.7)} 64 ${x + w} 60L${x + w + lean} ${HORIZON}H${x + lean}Z`
const squallStreaks = ([x, w, lean]: [number, number, number]) => samples(8).map((u) => `M${num(x + u * w)} ${num(64 + noise(x + u) * 8)}L${num(x + u * w + lean)} ${HORIZON}`).join('')
// Relâmpago escondido nas nuvens, piscando de vez em quando enquanto chove, e o clarão que ele acende em volta.
const GLIMMER = 'M150 10L160 30L152 32L166 54'
const GLIMMER_FORK = 'M156 21L146 30M160 30L170 36'
// Onde mais ele pisca (deslocamento a partir do primeiro) e quando, para não piscarem juntos.
const GLIMMERS: [number, number, number][] = [[0, 0, 0], [400, 8, -3.6], [250, -4, -5.8]]
// Amanhecer: os raios do sol subindo do horizonte por trás das nuvens e o arco-íris do outro lado, sobre o cabo.
const RAYS = [-168, -150, -128, -108, -84, -62, -40, -22].map((a, k) => {
  const [r, w] = [(a * Math.PI) / 180, 0.035 + noise(k + 260) * 0.03]
  return `M560 ${HORIZON}L${num(560 + Math.cos(r - w) * 230)} ${num(HORIZON + Math.sin(r - w) * 230)}L${num(560 + Math.cos(r + w) * 230)} ${num(HORIZON + Math.sin(r + w) * 230)}Z`
}).join('')
const RAINBOW = ['#E89090', '#E8B888', '#E8DA98', '#A8D098', '#90B0D8', '#A898C8']
const bow = (r: number) => `M${170 - r} ${HORIZON + 30}A${r} ${r} 0 0 1 ${170 + r} ${HORIZON + 30}`
// Gaivotas que voltam com o sol: x, y e o tamanho (as de longe menores).
const GULLS: [number, number, number][] = [[420, 70, 1], [446, 62, 0.8], [470, 78, 0.9], [300, 90, 0.6], [612, 84, 0.7], [250, 66, 0.5]]
const GULL = 'M-6 0Q-3 -3.4 0 0Q3 -3.4 6 0'
// Milhafre (tobi) rodando alto sobre o cabo de manhã, de asas retas e cauda bifurcada.
const KITE = 'M-9 0.6Q-4 -1.4 0 0Q4 -1.4 9 0.6L4 0.8L1.4 1.6L2.4 5L0 4L-2.4 5L-1.4 1.6L-4 0.8Z'

// A costa de Iwami sumindo para nordeste: duas cristas de montes, a de trás mais apagada pela chuva, e as luzes da
// aldeia de pescadores no pé delas.
const FAR_RIDGE = 'M420 152C440 146 462 140 486 142C506 144 520 136 544 134C566 132 584 140 606 136C630 132 656 128 680 130V152Z'
const NEAR_RIDGE = 'M470 152C496 148 520 146 540 148C556 150 566 146 580 144C600 142 620 147 640 146C656 144 670 142 680 142V152Z'
const RIDGE_TREES = samples(26).map((u, k) => {
  const x = 474 + u * 204
  return `M${num(x)} ${num(148 - noise(k + 280) * 2)}l1.2 -${num(2 + noise(k + 300) * 2)}l1.2 ${num(2 + noise(k + 300) * 2)}`
}).join('')
// Tōmyōdō: a torre de pedra com o lampião de óleo que guiava os barcos na costa de Iwami, num morro ao longe.
const BEACON = 'M626 137.4h3.6v-5h-3.6ZM625.4 132.4h4.8l-2.4 -2.4Z'
const BEACON_LIGHT: Pt = [627.8, 134.4]
const VILLAGE: Pt[] = [[488, 149.4], [496, 148.8], [502, 149.6], [646, 146.6], [656, 147.2], [664, 146.4]]

function Sky({ dawn, rain }: Look) {
  const def = useDef()
  return (
    <g>
      <rect width={W} height={HORIZON + 2} fill={def.url('iwami-sky')} />
      {dawn && (
        <g className="iwami-sun">
          <ellipse cx="560" cy={HORIZON} rx="150" ry="60" fill={def.url('iwami-sun')} />
          <path className="iwami-rays" d={RAYS} fill="#FFE6B0" />
        </g>
      )}
      <g fill={dawn ? '#A88890' : '#2A3444'}>
        {FAR_CLOUDS.map(([x, y, rx, ry], i) => <path key={i} d={blob([x, y], rx, ry, i * 7 + 140, 0.4)} opacity={dawn ? 0.55 : 0.5} />)}
      </g>
      <path className="iwami-ceiling" d={CEILING} fill={dawn ? '#5C6478' : '#10151E'} opacity={dawn ? 0.3 : 0.92} />
      <g className={dawn ? 'iwami-clouds iwami-part' : 'iwami-clouds'}>
        {CLOUDS.map((c, i) => (
          <g key={i} style={{ '--drift': `${num(10 + noise(i) * 16)}px` } as CSSProperties}>
            <path d={blob([c[0], c[1]], c[2], c[3], i * 11 + 3, 0.35)} fill={dawn ? '#5C6478' : '#262E3C'} opacity={0.9 - i * 0.06} />
            <path d={blob([c[0] - c[2] * 0.2, c[1] - c[3] * 0.2], c[2] * 0.55, c[3] * 0.5, i * 13 + 50, 0.4)} fill={dawn ? '#6C7488' : '#2C3544'} opacity={0.7} />
            <path d={cloudRim(c)} fill="none" stroke={dawn ? '#F2C8A0' : '#46546A'} strokeWidth={1.4} strokeLinecap="round" opacity={dawn ? 0.7 : 0.45} />
          </g>
        ))}
      </g>
      <g fill={dawn ? '#7A7488' : '#0C1018'}>
        {SCUD.map(([y, len, thick], i) => (
          <path key={i} className="iwami-scud" d={blob([noise(i + 170) * W, y], len / 2, thick, i + 180, 0.5)} opacity={dawn ? 0.3 : 0.6} style={delay(i + 190, 40)} />
        ))}
      </g>
      {dawn && (
        <g className="iwami-sun" clipPath={def.url('iwami-air')} fill="none" strokeWidth={2.6} opacity={0.3}>
          {RAINBOW.map((c, i) => <path key={c} d={bow(118 - i * 2.4)} stroke={c} />)}
        </g>
      )}
      {rain > 0 && GLIMMERS.map(([dx, dy, wait], i) => (
        <g key={i} className="iwami-glimmer" transform={`translate(${dx} ${dy})`} style={{ animationDelay: `${wait}s` }}>
          <ellipse cx="158" cy="34" rx="46" ry="18" fill="#8A9AC8" opacity={0.35} />
          <path d={GLIMMER} fill="none" stroke="#C8D4F0" strokeWidth={1.2} />
          <path d={GLIMMER_FORK} fill="none" stroke="#C8D4F0" strokeWidth={0.6} />
        </g>
      ))}
      {rain > 0 && (
        <g className="iwami-squall" opacity={rain / 46}>
          {SQUALLS.map((q) => (
            <g key={q[0]}>
              <path d={squall(q)} fill={def.url('iwami-squall')} filter={def.url('iwami-blur')} />
              <path d={squallStreaks(q)} fill="none" stroke="#8A9AAC" strokeWidth={0.5} opacity={0.3} />
            </g>
          ))}
        </g>
      )}
      <path d={FAR_RIDGE} fill={dawn ? '#7A7A8C' : '#1A222E'} />
      <path d={NEAR_RIDGE} fill={dawn ? '#5A5E70' : '#151C26'} />
      <path d={RIDGE_TREES} fill={dawn ? '#5A5E70' : '#151C26'} />
      <rect x="420" y="128" width="260" height="25" fill={def.url('iwami-haze')} />
      <path d={BEACON} fill={dawn ? '#5A5E70' : '#151C26'} />
      {!dawn && (
        <g className="iwami-fire">
          <circle cx={BEACON_LIGHT[0]} cy={BEACON_LIGHT[1]} r="4" fill={def.url('iwami-lantern')} opacity={0.6} />
          <circle cx={BEACON_LIGHT[0]} cy={BEACON_LIGHT[1]} r="0.8" fill="#FFE2A0" />
        </g>
      )}
      {!dawn && VILLAGE.map(([x, y], i) => <circle key={x} className="iwami-fire" cx={x} cy={y} r="0.8" fill="#E8B070" opacity={0.7} style={delay(i + 310, 2)} />)}
      {dawn && (
        <g transform="translate(110 58)">
          <g className="iwami-kite">
            <path d={KITE} fill="#2A2C34" />
          </g>
        </g>
      )}
      {dawn && GULLS.map(([x, y, sc], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${sc})`}>
          <g className="iwami-gull" style={delay(i + 320, 14)}>
            <path d={GULL} fill="none" stroke="#3A3E4A" strokeWidth={1.2} strokeLinecap="round" style={delay(i + 330, 0.5)} />
          </g>
        </g>
      ))}
    </g>
  )
}

// ─── Cabo ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const HEADLAND = 'M0 108C24 98 46 90 70 94C92 98 110 112 132 124C150 134 170 142 196 148L210 152H0Z'
// Penhasco do lado do mar, mais claro que o mato, com as camadas da rocha, a gruta que o mar cavou e as pedras do pé.
const CLIFF = 'M92 152C100 138 112 126 132 124C150 134 170 142 196 148L210 152Z'
const CLIFF_STRATA = 'M122 128C140 132 156 138 170 142M110 134C134 134 160 140 184 146M100 142C130 142 166 146 200 150M96 148C120 148 150 150 176 151'
const CLIFF_CRACKS = 'M132 126L128 136L131 144M168 141L164 148M118 132L114 142L117 150'
const CAVE = 'M142 152C142 146 146 142 151 142C156 142 160 146 160 152Z'
const HEAD_ROCKS: [number, number, number, number][] = [[30, 151, 10, 3.4], [76, 152, 7, 2.6], [120, 152, 8, 3], [190, 153, 9, 3], [210, 153, 5, 2]]
const HEAD_SURF = samples(14).map((u, k) => `M${num(u * 214)} ${num(152.4 + noise(k + 340) * 1.2)}q3 -2 6 0`).join('')
// Pinheiros-negros de costa, tortos pelo vento: x, y da raiz e altura; tronco inclinado e copas em nuvens chatas.
const PINES: [number, number, number][] = [[4, 106, 9], [16, 102, 12], [38, 94, 15], [60, 92, 13], [84, 98, 11], [108, 112, 9], [132, 124, 7]]
// O tronco é uma quadrática em que y cai em linha reta: em t, x = h(0,3t + 0,2t²) e y = -ht.
const onTrunk = ([x, y, h]: [number, number, number], t: number): Pt => [x + h * (0.3 * t + 0.2 * t * t), y - h * t]
const crownOf = ([x, y, h]: [number, number, number], k: number): number[] => [x + h * (0.15 + 0.1 * k), y - h * (0.45 + 0.28 * k), h * (0.48 - 0.1 * k), h * 0.16]
const trunk = (p: [number, number, number]) => {
  const [x, y, h] = p
  return `M${x} ${y}q${num(h * 0.15)} ${num(-h * 0.5)} ${num(h * 0.5)} ${num(-h)}` + [0, 1, 2].map((k) => {
    const [cx, cy, rx] = crownOf(p, k)
    return `M${pt(onTrunk(p, 0.4 + 0.28 * k))}L${num(cx - rx * 0.6)} ${num(cy + 1)}M${num(cx - rx * 0.2)} ${num(cy + 0.5)}l${num(rx * 0.9)} ${num(-h * 0.04)}`
  }).join('')
}
const crowns = (p: [number, number, number]) => [0, 1, 2].map((k) => {
  const [cx, cy, rx, ry] = crownOf(p, k)
  return blob([cx, cy], rx, ry, p[0] + k * 5, 0.35)
}).join('')
const crownRims = (p: [number, number, number]) => [0, 1, 2].map((k) => {
  const [cx, cy, rx, ry] = crownOf(p, k)
  return `M${num(cx - rx * 0.8)} ${num(cy - ry * 0.3)}Q${num(cx)} ${num(cy - ry * 1.4)} ${num(cx + rx * 0.8)} ${num(cy - ry * 0.3)}`
}).join('')
// Santuário de Ebisu, o deus dos pescadores, no alto do cabo: a casinha de madeira (hokora) e a lanterna de pedra
// (tōrō) com a luz que alguém ainda acende.
const HOKORA = 'M70.4 95.4V90.6H77.6V95.4ZM72.6 95.4V92.4H75.4V95.4Z'
const HOKORA_ROOF = 'M68.8 91L74 87.4L79.2 91L78.4 91.6L74 88.6L69.6 91.6Z'
const TORO = 'M65.2 96V94.4H66.8V96ZM64.6 94.4V93.8H67.4V94.4ZM65 93.8V91.6H67V93.8ZM64.2 91.6L66 90.2L67.8 91.6Z'
// Quando o relâmpago escondido pisca logo acima, o alto do cabo e as copas ganham um contorno de luz.
const HEAD_FLASH = 'M0 108C24 98 46 90 70 94C92 98 110 112 132 124C150 134 170 142 196 148'
// Filetes de chuva escorrendo pelo penhasco até o mar.
const RIVULETS = 'M128 127c-1 5 1 9 0 14c-1 4 0 7 -1 10M150 134c1 4 -1 8 0 12M166 140c-1 3 1 6 0 10M184 146c1 2 -1 4 0 6'
// Névoa de chuva presa na encosta.
const HEAD_MIST = 'M-10 128C40 122 90 132 140 132C170 132 190 138 216 142'

function Headland({ dawn, rain }: Look) {
  const def = useDef()
  const hill = dawn ? '#2A3240' : '#121820'
  return (
    <g>
      <path d={HEADLAND} fill={hill} />
      <path d={CLIFF} fill={dawn ? '#343C4A' : '#18202A'} />
      <path d={CLIFF_STRATA} fill="none" stroke={dawn ? '#48505E' : '#222C38'} strokeWidth={0.8} />
      <path d={CLIFF_CRACKS} fill="none" stroke="#0C1016" strokeWidth={0.7} />
      <path d={CAVE} fill="#080B10" />
      {rain > 0 && <path className="iwami-oni-drip" d={RIVULETS} fill="none" stroke="#6E8494" strokeWidth={0.6} opacity={0.5} />}
      <path d="M144 152C146 148 156 148 158 152" fill="none" stroke="#3A4A58" strokeWidth={0.6} opacity={0.6} />
      {HEAD_ROCKS.map(([x, y, rx, ry], i) => <path key={x} d={blob([x, y], rx, ry, i + 350, 0.3)} fill={dawn ? '#222A36' : '#0E1218'} />)}
      <path className="iwami-foam" d={HEAD_SURF} fill="none" stroke="#B8C8D2" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
      <g fill="none" stroke={hill} strokeLinecap="round">
        {PINES.map((p) => <path key={p[0]} d={trunk(p)} strokeWidth={num(p[2] / 5)} />)}
      </g>
      <g fill={hill}>
        {PINES.map((p) => <path key={p[0]} d={crowns(p)} />)}
      </g>
      <path d={PINES.map(crownRims).join('')} fill="none" stroke={dawn ? '#6A7A5E' : '#26323C'} strokeWidth={0.8} strokeLinecap="round" />
      {rain > 0 && (
        <g className="iwami-glimmer" fill="none" stroke="#C8D4F0" strokeLinecap="round">
          <path d={HEAD_FLASH} strokeWidth={1} />
          <path d={PINES.map(crownRims).join('')} strokeWidth={0.8} />
        </g>
      )}
      <path d={HOKORA} fill={hill} />
      <path d={HOKORA_ROOF} fill={dawn ? '#3A4250' : '#161E28'} stroke={hill} strokeWidth={0.4} />
      <path d={TORO} fill={hill} />
      {!dawn && <circle className="iwami-fire" cx="66" cy="92.6" r="0.7" fill="#E8B070" />}
      {rain > 0 && <path d={HEAD_MIST} fill="none" stroke="#8A9AAC" strokeWidth={12} strokeLinecap="round" opacity={0.04 + rain / 1200} filter={def.url('iwami-blur')} />}
    </g>
  )
}

// ─── Mar ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const WAVES = Array.from({ length: 7 }, (_, k) => {
  const y = HORIZON + 6 + k * k * 2.2
  const len = 10 + k * 5
  return samples(9).map((u, n) => `M${num(u * W + (noise(k * 13 + n) - 0.5) * 40)} ${num(y + (noise(k * 7 + n) - 0.5) * 3)}q${num(len / 2)} -${num(1 + k * 0.4)} ${len} 0`).join('')
})
// Cavas entre as cristas: faixas mais escuras, mais largas e espaçadas perto da rocha.
const TROUGHS = [0, 1, 2, 3, 4, 5].map((k) => {
  const [y, t] = [HORIZON + 8 + k * k * 2.4 + k * 4, 1 + k * 0.8]
  return `M0 ${num(y)}Q${W / 4} ${num(y - t)} ${W / 2} ${num(y)}T${W} ${num(y)}V${num(y + t)}Q${W * 0.75} ${num(y + t * 2)} ${W / 2} ${num(y + t)}T0 ${num(y + t)}Z`
}).join('')
// Carneirinhos: espuma nas cristas, maiores e mais frequentes perto da rocha.
const WHITECAPS = Array.from({ length: 30 }, (_, k) => {
  const d = noise(k + 800)
  const [x, y, len] = [noise(k + 830) * W, HORIZON + 8 + d * d * 84, 3 + d * 12]
  return `M${num(x)} ${num(y)}q${num(len * 0.3)} ${num(-1 - d * 2)} ${num(len)} 0q${num(-len * 0.4)} ${num(0.6 + d)} ${num(-len * 0.8)} 0`
}).join('')
// A crista da série de ondas que vem do largo e chega à rocha, no compasso das que estouram na borda.
const ROLLER = `M-80 240q20 -3 40 0${'t40 0'.repeat(20)}`
// Brilho do sol nascente no mar: traços curtos num leque do sol até a rocha.
const GLITTER = Array.from({ length: 28 }, (_, k) => {
  const d = noise(k + 860)
  return `M${num(560 + (noise(k + 880) - 0.5) * (8 + d * 170))} ${num(HORIZON + 3 + d * d * 92)}h${num(2 + d * 9)}`
})
// Isaribi: os fogos dos barcos de pesca de lula no horizonte do mar do Japão; um se apaga a cada faixa. Cada barco tem
// o casco, o mastro com o cesto de ferro onde arde a lenha, e o reflexo do fogo tremendo na água.
const FIRES: Pt[] = [[236, 151], [262, 150], [300, 152], [338, 151], [420, 150], [460, 152], [520, 151]]
const FIRES_LEFT = [7, 5, 3, 1, 0]
const fireBoat = ([x, y]: Pt) => `M${x - 7} ${y + 1}q7 2.4 14 0l-2 2.4h-10ZM${x + 2} ${y + 1}V${y - 4}M${x - 4} ${y + 1}v-2h3v2`
// O pescador de pé na popa de cada barco de lula, recortado contra o fogo.
const fisher = ([x, y]: Pt) => `M${x - 5} ${y + 1}v-3.4l0.8 -0.6l0.8 0.6v3.4ZM${x - 5.2} ${y - 3.6}a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0Z`
const fireReflection = ([x, y]: Pt) => `M${x + 2} ${y + 4}v2M${x + 1.2} ${y + 7.4}h1.6M${x + 2} ${y + 10}v1.4M${x + 1} ${y + 13}h2`
// O que boia no mar perto da rocha, subindo e descendo com as ondas: uma tábua quebrada, um tapete de algas e a sandália
// de palha de algum pescador que não voltou.
// O clarão dos relâmpagos escondidos batendo no mar logo abaixo de cada um (mesmos lugares e tempos de GLIMMERS).
const SEA_FLASH: Pt = [158, 176]
const DEBRIS: [number, number, 'plank' | 'kelp' | 'sandal'][] = [[160, 204, 'plank'], [396, 226, 'kelp'], [262, 236, 'sandal'], [640, 214, 'kelp']]
const PLANK = 'M-10 -1L9 -2L10 0.6L-9 1.4Z'
const KELP_MAT = blob([0, 0], 11, 2, 1000, 0.6)
const KELP_FRONDS = 'M-8 0q-3 -1 -5 1M-2 -1q1 -3 4 -3M5 0q3 -1 6 1M1 1q2 2 5 2'
const SANDAL = 'M-4 0C-4 -1.6 4 -1.6 4 0C4 1.2 -4 1.2 -4 0Z'
const FLOTSAM = { plank: [PLANK, '#3A3026'], kelp: [KELP_MAT, '#2E3A22'], sandal: [SANDAL, '#6A5A3A'] }
// Renda de espuma que a onda quebrada deixa boiando perto da rocha: fios tortos e partidos, abertos em malha.
const FOAM_LACE = Array.from({ length: 16 }, (_, k) => {
  const [x, y] = [noise(k + 1120) * W, 222 + noise(k + 1150) * 20]
  return `M${num(x)} ${num(y)}q${num(4 + noise(k + 1180) * 6)} ${num(-2 + noise(k + 1210) * 4)} ${num(10 + noise(k + 1240) * 10)} ${num(noise(k + 1270) * 2)}t${num(8 + noise(k) * 6)} 0`
}).join('')
// Barcos que voltam ao amanhecer com a vela quadrada de esteira içada, já sem os fogos.
const HOMEWARD: Pt[] = [[300, 151], [342, 150], [452, 151]]
const homeward = ([x, y]: Pt) => `M${x - 7} ${y + 1}q7 2.4 14 0l-2 2.4h-10ZM${x - 4} ${y - 9}h7.4l-0.4 9h-6.6Z`

function Sea({ k, dawn, rain }: Look) {
  const def = useDef()
  return (
    <g>
      <rect y={HORIZON} width={W} height={SHELF - HORIZON + 10} fill={def.url('iwami-sea')} />
      <path d={TROUGHS} fill={dawn ? '#5A7484' : '#0E1A22'} opacity={0.35} />
      <g className="iwami-swell" fill="none" stroke={dawn ? '#D8E2EA' : '#6E8494'} strokeLinecap="round">
        {WAVES.map((d, i) => <path key={i} d={d} strokeWidth={0.6 + i * 0.15} opacity={0.25 + i * 0.06} style={{ animationDelay: `${num(-i * 0.6)}s` }} />)}
      </g>
      <path className="iwami-foam" d={WHITECAPS} fill="#B8C8D2" opacity={dawn ? 0.55 : 0.32} />
      <path className="iwami-foam" d={FOAM_LACE} fill="none" stroke="#B8C8D2" strokeWidth={0.5} opacity={dawn ? 0.5 : 0.3} style={{ animationDelay: '-1.4s' }} />
      {dawn && HOMEWARD.map((b) => (
        <g key={b[0]} className="iwami-sun">
          <path d={homeward(b)} fill="#3A4250" />
          <path d={`M${b[0] - 3.4} ${b[1] - 6}h6.4M${b[0] - 3.4} ${b[1] - 3}h6.4`} stroke="#5A6270" strokeWidth={0.4} />
        </g>
      ))}
      {[0, 1].map((i) => <path key={i} className="iwami-roller" d={ROLLER} fill="none" stroke={dawn ? '#E8F0F4' : '#8EA4B2'} strokeWidth={1.4} strokeLinecap="round" style={{ animationDelay: `${-i * 3.25}s` }} />)}
      {dawn && (
        <g fill="none" stroke="#FFF0C8" strokeWidth={0.9} strokeLinecap="round">
          {GLITTER.map((d, i) => <path key={i} className="iwami-glitter" d={d} style={delay(i + 900, 2.4)} />)}
        </g>
      )}
      {rain > 0 && (
        <g fill="none" stroke="#8EA4B2" strokeWidth={0.4}>
          {Array.from({ length: Math.ceil(rain / 3) }, (_, i) => (
            <ellipse key={i} className="iwami-drip" cx={num(noise(i + 920) * W)} cy={num(HORIZON + 46 + noise(i + 940) * 48)} rx="2.4" ry="0.7" style={delay(i + 960, 2)} />
          ))}
        </g>
      )}
      {rain > 0 && GLIMMERS.map(([dx, dy, wait], i) => (
        <ellipse key={i} className="iwami-glimmer" cx={SEA_FLASH[0] + dx} cy={SEA_FLASH[1] + dy / 3} rx="60" ry="6" fill="#8A9AC8" opacity={0.3} style={{ animationDelay: `${wait}s` }} />
      ))}
      {FIRES.slice(0, FIRES_LEFT[k]).map((f, i) => (
        <g key={f[0]}>
          <path d={fireBoat(f)} fill="#0E1418" stroke="#0E1418" strokeWidth={0.6} />
          <path d={fisher(f)} fill="#0E1418" />
          <g className="iwami-fire" style={delay(i + 70, 2)}>
            <circle cx={f[0] + 2} cy={f[1] - 5} r="5" fill={def.url('iwami-lantern')} />
            <path d={`M${f[0] + 0.8} ${f[1] - 4.4}h2.4l-0.4 1.4h-1.6Z`} fill="#3A2A1C" />
            <circle cx={f[0] + 2} cy={f[1] - 5.2} r="1" fill="#FFE8B0" />
          </g>
          <path className="iwami-reflect" d={fireReflection(f)} stroke="#E8B070" strokeWidth={0.8} opacity={0.6} style={delay(i + 75, 1.4)} />
        </g>
      ))}
      {DEBRIS.map(([x, y, kind], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className="iwami-bob" style={delay(i + 990, 3)}>
            <path d={FLOTSAM[kind][0]} fill={FLOTSAM[kind][1]} />
            {kind === 'plank' && <path d="M-9 -0.4h18M-2 -1.4v2" stroke="#1E1812" strokeWidth={0.4} />}
            {kind === 'kelp' && <path d={KELP_FRONDS} fill="none" stroke="#3E4A2A" strokeWidth={0.8} strokeLinecap="round" />}
            {kind === 'sandal' && <path d="M-2.6 -0.6l2.6 -1.4l2.6 1.4" fill="none" stroke="#3A2E1A" strokeWidth={0.5} />}
            <path d="M-11 1.6q5.5 -1.4 11 0t11 0" fill="none" stroke="#9AB0BE" strokeWidth={0.5} opacity={0.5} />
          </g>
        </g>
      ))}
      {rain > 0 && (
        <g className="iwami-rain" stroke="#8EA2B2" strokeWidth={0.4} strokeLinecap="round" opacity={0.3}>
          {Array.from({ length: Math.ceil(rain / 2) }, (_, i) => (
            <path key={i} d={`M${num(noise(i + 1010) * W)} ${num(noise(i + 1040) * SHELF)}l-2.4 7`} style={delay(i + 1070, 0.7)} />
          ))}
        </g>
      )}
    </g>
  )
}

// ─── Rochedo sagrado ────────────────────────────────────────────────────────────────────────────────────────────────
const ISLET = 'M566 166C570 150 576 132 584 124C590 118 598 116 604 122C612 130 616 146 620 166Z'
const ISLET_STRATA = 'M572 150C586 148 600 152 614 152M569 158C586 156 602 160 617 160M578 140C590 138 600 142 610 142M582 132C590 130 598 132 606 132'
const ISLET_CRACK = 'M594 124L592 136L596 146L593 160M606 128L608 138'
const ISLET_RIM = 'M566 166C570 150 576 132 584 124C588 120 592 118 596 118'
const ISLET_PINE: [number, number, number] = [607, 127, 8]
const ISLET_SURF = 'M560 166q4 -3 8 0q4 -3 8 0q4 -3 8 0M606 166q4 -3 8 0q4 -3 8 0q4 -3 8 0M574 168q10 -2 20 0q10 -2 20 0'
// Torii no alto do rochedo: o lintel de cima com as pontas erguidas (kasagi), a trave de baixo (nuki), a plaquinha
// entre elas e os dois pilares.
const TORII_KASAGI = 'M585 116.8Q595 115.2 605 116.8L605.8 114.8Q595 113.4 584.2 114.8Z'
const TORII = 'M589 118.5H601M590.4 116V124.4M599.6 116V124.4M595 116.2V118.5'
const TORII_FEET = 'M589.6 124.4h1.6M598.8 124.4h1.6'
// Corda sagrada (shimenawa) no rochedo, com o trançado e as tiras de papel.
// Lanterninha de papel pendurada na trave do torii, acesa nas noites de mau tempo.
const TORII_LANTERN = 'M594 119.2v1.2M593 120.4h2v2.6h-2Z'
const ROCK_ROPE = 'M570 150Q593 156 616 150'
const ROPE_TWIST = samples(14).map((u) => {
  const x = 572 + u * 42
  return `M${num(x)} ${num(150.6 + Math.sin(u * Math.PI) * 4.2)}l1.2 1.4`
}).join('')
const ROCK_SHIDE = [580, 593, 606].map((x) => `M${x} 153l-2 3l2 3l-2 3`).join('')
// Biguás pousados nas saliências, um de asas abertas secando ao vento.
const CORMORANTS: [number, number, boolean][] = [[574, 150, false], [614, 152, true], [580, 160, false]]
const cormorant = ([x, y, open]: [number, number, boolean]) => `M${x} ${y}c-1 -2 -1.2 -5 0 -7c0.6 -1.6 0.6 -3 1.2 -3.6c0.8 -0.6 1.8 0 2 0.4l1.6 0.3l-1.6 0.4c-0.4 0.6 -1 1.4 -1 2.6c1 1.6 1.4 4.2 0.2 6.9Z` +
  (open ? `M${x} ${y - 6}l-5 -3l1 4.4ZM${x + 2} ${y - 6}l5 -3l-1 4.4Z` : '')

function Islet({ dawn }: Look) {
  const rock = dawn ? '#3A4250' : '#151B22'
  return (
    <g>
      <path d={ISLET} fill={rock} />
      <path d={ISLET_RIM} fill="none" stroke={dawn ? '#8A8A98' : '#2A3440'} strokeWidth={0.8} />
      <path d={ISLET_STRATA} fill="none" stroke={dawn ? '#4A5260' : '#1E262E'} strokeWidth={0.7} />
      <path d={ISLET_CRACK} fill="none" stroke="#0A0E12" strokeWidth={0.6} />
      <path d={trunk(ISLET_PINE)} fill="none" stroke={rock} strokeWidth={1.4} strokeLinecap="round" />
      <path d={crowns(ISLET_PINE)} fill={rock} />
      <path d={ROCK_ROPE} fill="none" stroke="#C8B07A" strokeWidth={1.4} />
      <path d={ROPE_TWIST} fill="none" stroke="#7A6A44" strokeWidth={0.5} />
      <path d={ROCK_SHIDE} fill="none" stroke="#E8E4D8" strokeWidth={0.8} />
      <path d={TORII_KASAGI} fill="#9A3A2C" />
      <path d={TORII} fill="none" stroke="#9A3A2C" strokeWidth={1.6} strokeLinecap="round" />
      <path d={TORII_FEET} fill="none" stroke="#1A1A1A" strokeWidth={1.4} />
      <path d={TORII_LANTERN} fill={dawn ? '#C8B898' : '#F2C878'} stroke="#3A2A1C" strokeWidth={0.3} />
      {!dawn && <circle className="iwami-fire" cx="594" cy="121.6" r="3" fill="#FFD890" opacity={0.3} />}
      <path d="M586 114.6Q595 113.2 604 114.6" fill="none" stroke="#2A1A16" strokeWidth={0.6} />
      {CORMORANTS.map((c) => <path key={c[0]} d={cormorant(c)} fill="#0A0D10" />)}
      <path className="iwami-foam" d={ISLET_SURF} fill="none" stroke="#B8C8D2" strokeWidth={0.8} opacity={0.5} />
      <Breaker at={[570, 166]} sc={0.5} i={7} />
      <Breaker at={[614, 166]} sc={0.45} i={9} />
      <path d="M574 166Q593 162 612 166" fill="none" stroke="#B8C8D2" strokeWidth={0.8} opacity={0.4} />
    </g>
  )
}

// ─── Ushi-oni ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Cabeça de touro com chifres e corpo de aranha, subindo do mar entre as ondas.
const OXHEAD = 'M496 150C494 138 500 128 512 126C524 124 534 130 536 142C537 150 534 158 528 162H502C498 160 496 156 496 150Z'
const HORNS = 'M500 132C492 126 488 116 492 108C494 116 498 122 506 126ZM530 130C538 124 542 114 538 106C536 114 532 120 524 124Z'
const HORN_RINGS = 'M496 126l4.4 -2.4M493.4 120l4 -1.6M492.2 114l3.2 -1M536 124l-4.4 -2.4M538.6 118l-4 -1.6M539.6 112l-3.2 -1'
const OX_EARS = 'M498 134C490 130 486 132 484 136C490 138 494 138 498 140ZM534 134C542 130 546 132 548 136C542 138 538 138 534 140Z'
const OX_BROW = 'M500 140Q507 135 514 139M518 139Q525 135 532 140'
const OX_MUZZLE = 'M504 154C504 148 510 146 516 146C522 146 528 148 528 154C528 160 522 163 516 163C510 163 504 160 504 154Z'
const OX_FANGS = 'M507.6 161L509.4 167.4L511.2 161ZM520.8 161L522.6 167.4L524.4 161Z'
const OX_MANE = 'M506 128C500 134 494 144 488 152M512 126C508 134 502 146 498 154M520 126C524 134 530 146 536 154M526 128C532 134 538 144 546 152M516 126C516 134 516 144 516 148'
const OXBODY = 'M480 168C484 154 500 148 516 148C534 148 550 154 556 168Z'
const OX_SPINES = 'M484 160l-3 -7l6 4ZM496 152l-1 -8l5 6ZM508 149l1 -8l3 7ZM526 149l2 -8l2 8ZM538 152l3 -7l1 8ZM550 160l4 -7l0 8Z'
const OX_GLOSS = 'M500 132Q508 126 518 128M484 162Q496 152 514 150M520 150Q540 152 552 162'
const OX_STREAMS = 'M490 164v6M504 158v10M516 160v8M530 158v10M546 164v6'
// Verrugas da pele de touro, a argola de ferro no focinho (como a dos bois de tração), a baba e o bafo das ventas no
// ar frio da chuva.
const OX_WARTS = 'M502 134h0.1M530 136h0.1M498 146h0.1M534 148h0.1M492 158h0.1M542 156h0.1M512 152h0.1'
const OX_RING = 'M513 158a3 2.6 0 1 0 6 0'
const OX_DROOL = 'M514 163v6M518 163v4'
const OX_BREATH: Pt[] = [[508, 158], [524, 158], [516, 156]]
// Algas que ele traz do fundo enroscadas nos chifres e numa das patas, pingando, e as cracas grudadas no dorso.
const OX_KELP = 'M494 112C490 120 494 128 490 136C488 140 490 146 487 150M540 110C544 118 541 124 545 132M470 116C466 124 470 130 467 138'
const OX_BARNACLES = [[490, 160], [500, 155], [532, 154], [544, 158], [518, 151]].map(([x, y]) => `M${x - 1.2} ${y}a1.2 0.9 0 1 0 2.4 0a1.2 0.9 0 1 0 -2.4 0`).join('')
// Patas de aranha: raiz no corpo, joelho alto e a ponta voltando para a água; as de lá espelham as de cá.
// O vulto do corpo dele debaixo d'água, visto pela superfície: mais escuro quanto mais perto ele está.
const OX_DEPTHS = 'M470 182C480 176 500 174 518 174C538 174 556 176 566 182C556 190 538 194 518 194C500 194 480 190 470 182Z'
const OX_DEPTH_LEGS = 'M476 182L452 194M482 186L462 200M560 182L584 194M554 186L574 200'
const OX_LEGS: Pt[][] = [[[484, 164], [462, 140], [446, 166]], [[488, 158], [470, 118], [452, 138]], [[494, 154], [486, 108], [470, 114]]]
const LEGS = [...OX_LEGS, ...OX_LEGS.map((leg) => leg.map(([x, y]): Pt => [1036 - x, y]))]
const bristles = ([a, b]: Pt[]) => [0.3, 0.55, 0.8].map((t) => {
  const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  return `M${num(x)} ${num(y)}l${num(((a[1] - b[1]) / len) * 2.6)} ${num(((b[0] - a[0]) / len) * 2.6 - 1)}`
}).join('')
const claw = ([, b, c]: Pt[]) => `M${pt(c)}l${num((c[0] - b[0]) * 0.12)} ${num((c[1] - b[1]) * 0.12 + 2)}`

function UshiOni({ dawn, lure, sunk }: Look & { sunk: number }) {
  const def = useDef()
  return (
    <g>
      {/* O ushi-oni sobe do mar atrás das ondas: o que está abaixo da linha d'água não aparece. */}
      <g clipPath={def.url('iwami-under')}>
        <g className="iwami-oni" style={{ translate: `0 ${sunk}px` }}>
          {LEGS.map((leg, i) => (
            <g key={i} fill="none" stroke="#0E1216" strokeLinecap="round">
              <path d={`M${pt(leg[0])}L${pt(leg[1])}`} strokeWidth={3.4} />
              <path d={`M${pt(leg[1])}L${pt(leg[2])}`} strokeWidth={2.2} />
              <path d={bristles(leg)} strokeWidth={0.6} />
              <path d={claw(leg)} strokeWidth={1.2} />
              <circle cx={leg[1][0]} cy={leg[1][1]} r="2.2" fill="#161C22" stroke="none" />
            </g>
          ))}
          <path d={OXBODY} fill="#0E1216" />
          <path d={OX_SPINES} fill="#0E1216" />
          <path d={OX_MANE} fill="none" stroke="#0A0E12" strokeWidth={1.6} strokeLinecap="round" />
          <path d={OX_EARS} fill="#12171C" />
          <path d={HORNS} fill="#2A2420" />
          <path d={HORN_RINGS} fill="none" stroke="#4A4036" strokeWidth={0.7} />
          <path d={OXHEAD} fill="#0E1216" />
          <path d={OX_BROW} fill="none" stroke="#242C34" strokeWidth={1} />
          <path d={OX_MUZZLE} fill="#161C22" />
          <ellipse cx="510.6" cy="155" rx="1.6" ry="1.2" fill="#05070A" />
          <ellipse cx="521.4" cy="155" rx="1.6" ry="1.2" fill="#05070A" />
          <path d={OX_FANGS} fill="#C8BFA8" />
          <path d={OX_GLOSS} fill="none" stroke="#6E8494" strokeWidth={0.6} opacity={0.4} />
          <path d={OX_WARTS} fill="none" stroke="#242C34" strokeWidth={1.6} strokeLinecap="round" />
          <path d={OX_BARNACLES} fill="#4A5056" stroke="#1A2026" strokeWidth={0.4} />
          <path d={OX_KELP} fill="none" stroke="#2E3A22" strokeWidth={1.6} strokeLinecap="round" />
          <path className="iwami-oni-drip" d={OX_KELP} fill="none" stroke="#6E8494" strokeWidth={0.5} opacity={0.5} />
          <path d={OX_RING} fill="none" stroke="#8A7A50" strokeWidth={1.2} />
          <path className="iwami-oni-drip" d={OX_DROOL} fill="none" stroke="#9AB0BE" strokeWidth={0.5} opacity={0.5} />
          {!dawn && (
            <g fill="#A8B8C4">
              {OX_BREATH.map(([x, y], i) => <ellipse key={i} className="iwami-breath" cx={x} cy={y} rx="4" ry="2.4" style={{ animationDelay: `${-i * 1.2}s` }} />)}
            </g>
          )}
          {!dawn && (
            <g className="iwami-oni-eyes">
              <circle cx="508" cy="144" r="5" fill={def.url('iwami-eye')} />
              <circle cx="524" cy="144" r="5" fill={def.url('iwami-eye')} />
              <path d="M508 141.4v5.2M524 141.4v5.2" stroke="#3A0A04" strokeWidth={0.9} strokeLinecap="round" />
            </g>
          )}
          <path className="iwami-oni-drip" d={OX_STREAMS} fill="none" stroke="#9AB0BE" strokeWidth={0.6} opacity={0.6} />
          <path d="M480 166q10 -4 20 0q10 -4 20 0q10 -4 20 0q10 -4 20 0" fill="none" stroke="#9AB0BE" strokeWidth={1} opacity={0.6} />
        </g>
      </g>
      {!lure && (
        <g className="iwami-oni" opacity={dawn ? 0.15 : 0.5 - sunk / 200}>
          <path d={OX_DEPTHS} fill="#0A1218" filter={def.url('iwami-blur')} />
          <path d={OX_DEPTH_LEGS} fill="none" stroke="#0A1218" strokeWidth={3} strokeLinecap="round" filter={def.url('iwami-blur')} />
        </g>
      )}
      {!lure && !dawn && (
        <g fill="none" stroke="#9AB0BE" strokeWidth={0.7}>
          <ellipse className="iwami-wake" cx="518" cy={HORIZON + 22} rx="62" ry="2.6" opacity={0.5} />
          <ellipse className="iwami-wake" cx="518" cy={HORIZON + 24} rx="84" ry="3.4" opacity={0.3} style={{ animationDelay: '-1.5s' }} />
        </g>
      )}
      {!lure && !dawn && sunk <= 26 && <path className="iwami-reflect" d="M508 177v5M524 177v5M507.4 185h1.2M523.4 185h1.2" stroke="#E0602E" strokeWidth={1} opacity={0.5} />}
    </g>
  )
}

// ─── Plataforma de rocha ────────────────────────────────────────────────────────────────────────────────────────────
// Plataforma de Tatami-ga-ura: borda batida pelo mar e placas em perspectiva (fileiras que se espaçam para a frente e
// juntas fugindo para um ponto no horizonte), com os cantos tremidos pelo ruído; cada placa tem o próprio tom, a
// quina de cima clara e a de baixo escura, como tatames.
const SHELF_PATH = `M0 ${SHELF + 6}C120 ${SHELF}  240 ${SHELF + 8} 360 ${SHELF + 2}C480 ${SHELF - 4} 580 ${SHELF + 6} 680 ${SHELF}V330H0Z`
const SHELF_LIP = `M0 ${SHELF + 6}C120 ${SHELF}  240 ${SHELF + 8} 360 ${SHELF + 2}C480 ${SHELF - 4} 580 ${SHELF + 6} 680 ${SHELF}`
const VANISH: Pt = [340, 120]
const ROWS = [SHELF + 4, 259, 269, 282, 300, H]
const COLS = 16
const corner = (r: number, c: number): Pt => {
  const y = ROWS[r] + (r > 0 && r < ROWS.length - 1 ? (noise(r * 17 + c + 5) - 0.5) * 2 : 0)
  const t = (y - VANISH[1]) / (H - VANISH[1])
  return [VANISH[0] + (-260 + (c / COLS) * 1200 - VANISH[0]) * t + (noise(r * 31 + c) - 0.5) * 4 * t, y]
}
const SLABS = ROWS.slice(1).flatMap((_, r) => Array.from({ length: COLS }, (_, c) => [corner(r, c), corner(r, c + 1), corner(r + 1, c + 1), corner(r + 1, c)]))
const SLAB_TONES = ['#4C4842', '#45413C', '#3C3935', '#504B44', '#413D38']
const slab = (q: Pt[]) => `M${q.map(pt).join('L')}Z`
const JOINTS = SLABS.map(slab).join('')
const SLAB_LIT = SLABS.map(([a, b]) => `M${pt([a[0] + 1, a[1] + 0.9])}L${pt([b[0] - 1, b[1] + 0.9])}`).join('')
const SLAB_DARK = SLABS.map(([, , c, d]) => `M${pt([d[0] + 1, d[1] - 0.9])}L${pt([c[0] - 1, c[1] - 0.9])}`).join('')
// Rachaduras finas dentro das placas, maiores à frente.
const CRACKS = Array.from({ length: 24 }, (_, k) => {
  const [x, y] = [noise(k + 1100) * W, SHELF + 10 + noise(k + 1130) * 70]
  const s = 0.5 + (y - SHELF) / 80
  return `M${num(x)} ${num(y)}` + [0, 1, 2].map((i) => `l${num((noise(k * 3 + i + 1160) - 0.3) * 10 * s)} ${num((noise(k * 3 + i + 1190) - 0.5) * 4 * s)}`).join('')
}).join('')
// Água da chuva parada nas juntas: trechos de junta que brilham, escolhidos pelo ruído.
const WET_JOINTS = SLABS.filter((_, i) => noise(i + 1520) > 0.72).map(([a, b]) => `M${pt([a[0] + 2, a[1] + 0.3])}L${pt([b[0] - 2, b[1] + 0.3])}`).join('')
// Manchas de ferrugem: o ferro da rocha escorrendo em placas aqui e ali, como no Tatami-ga-ura de verdade.
const RUST = SLABS.filter((_, i) => noise(i + 1540) > 0.86).map((q, i) => {
  const [cx, cy] = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]
  return blob([cx, cy], Math.abs(q[1][0] - q[0][0]) * 0.3, (q[3][1] - q[0][1]) * 0.25, i + 1560, 0.6)
}).join('')
// Borrifo das ondas pairando sobre a borda, como uma névoa baixa.
const SPRAY_HAZE = `M0 ${SHELF - 2}C160 ${SHELF - 8} 320 ${SHELF} 480 ${SHELF - 6}C560 ${SHELF - 9} 620 ${SHELF - 4} ${W} ${SHELF - 6}`
// O céu refletido na pedra molhada: riscos claros deitados sobre as placas.
const SHEEN = Array.from({ length: 30 }, (_, k) => {
  const y = SHELF + 8 + noise(k + 1200) * 76
  return `M${num(noise(k + 1230) * W)} ${num(y)}h${num(4 + (y - SHELF) / 6 + noise(k + 1260) * 6)}`
}).join('')
// Água que a onda deixa na borda e recolhe de novo.
const WASH = 'M0 252C120 246 240 254 360 248C480 242 580 252 680 246V252C580 258 480 249 360 254C240 260 120 252 0 258Z'
const FOAM = samples(30).map((u, k) => `M${num(u * W)} ${num(SHELF + 2 + noise(k + 40) * 6)}q6 -4 12 0`).join('')
// Ondas que estouram de tempos em tempos na borda da plataforma: x de cada uma. O estouro é um leque de jatos que
// sobem e se abrem, o rolo de espuma embaixo e as gotas soltas no alto; sc encolhe os de longe (no rochedo).
const BREAKERS = [244, 330, 452, 560, 650]
const breakerJets = ([x, y]: Pt, sc = 1) => [-10, -6, -2, 2, 6, 10].map((dx) => {
  const h = (10 + (10 - Math.abs(dx)) * 0.9) * sc
  return `M${num(x + dx * 0.4 * sc)} ${y}q${num(dx * 0.3 * sc)} ${num(-h * 0.7)} ${num(dx * 1.2 * sc)} ${num(-h)}`
}).join('')
const breakerFoam = ([x, y]: Pt, sc = 1) => blob([x, y], 13 * sc, 3 * sc, x, 0.5)
const breakerDrops = ([x, y]: Pt, sc = 1) => [-12, -7, -3, 2, 7, 12].map((dx, i) => `M${num(x + dx * 1.2 * sc)} ${num(y - (16 + noise(x + i) * 8) * sc)}h0.1`).join('')
function Breaker({ at, sc = 1, i }: { at: Pt; sc?: number; i: number }) {
  return (
    <g className="iwami-breaker" style={{ animationDelay: `${num(-i * 1.3 - noise(i + 1800))}s` }}>
      <path d={breakerJets(at, sc)} fill="none" stroke="#C8D6DE" strokeWidth={1.8 * sc} strokeLinecap="round" opacity={0.7} />
      <path d={breakerFoam(at, sc)} fill="#D8E4EA" opacity={0.6} />
      <path d={breakerDrops(at, sc)} fill="none" stroke="#D8E4EA" strokeWidth={1.4 * sc} strokeLinecap="round" />
    </g>
  )
}
// Algas largadas pela maré na borda e os tufos verdes de aonori nas placas molhadas.
const WRACK = 'M300 254c6 -3 12 2 18 -1c5 -2 9 1 14 0M560 252c5 -2 10 2 16 0c6 -3 10 1 16 -1M232 258c6 -2 10 2 16 0M420 252c4 -2 8 1 12 0c4 -2 7 1 10 0'
const WRACK_BLADDERS = [[308, 254], [318, 253], [566, 252], [584, 252], [240, 258], [428, 252]].map(([x, y]) => `M${x} ${y}h0.1`).join('')
const AONORI: [number, number, number][] = [[262, 256, 9], [380, 252, 12], [476, 258, 8], [540, 256, 10], [652, 254, 9], [310, 262, 6], [596, 264, 7]]
// Concreções redondas, maiores à frente; as que ficam atrás dela não aparecem.
const NODULES: [number, number, number][] = [[256, 262, 6], [300, 324, 9], [404, 256, 5], [470, 266, 7], [536, 314, 15], [588, 258, 5], [618, 278, 10], [660, 318, 12], [332, 254, 4]]
// Cracas, lapas e caramujos: amontoados na borda (onde a onda chega) e por cima das concreções.
const BARNACLES: Pt[] = [
  ...Array.from({ length: 48 }, (_, k): Pt => [228 + noise(k + 900) * 452, SHELF + 5 + noise(k + 950) ** 2 * 16]),
  ...NODULES.flatMap(([x, y, r], k) => [0, 1, 2, 3].map((i): Pt => [x + (noise(k * 9 + i + 1000) - 0.5) * r * 1.2, y - r * 0.5 + noise(k * 9 + i + 1040) * r * 0.5])),
]
const BARNACLE_PATH = BARNACLES.map(([x, y]) => `M${num(x - 1)} ${num(y)}a1 0.7 0 1 0 2 0a1 0.7 0 1 0 -2 0`).join('')
const LIMPETS = Array.from({ length: 16 }, (_, k) => {
  const [x, y] = [232 + noise(k + 1300) * 440, SHELF + 6 + noise(k + 1330) * 30]
  return `M${num(x - 2)} ${num(y)}q2 -2.6 4 0Z`
}).join('')
const SNAILS = Array.from({ length: 22 }, (_, k) => `M${num(232 + noise(k + 1360) * 440)} ${num(SHELF + 6 + noise(k + 1390) * 50)}h0.1`).join('')
// Anéis de intemperismo das concreções (que se desfazem em cascas, como cebola), os poros e o musgo do topo.
const rings = ([x, y, r]: [number, number, number]) => [0.78, 0.52].map((f) => `M${num(x - r * f)} ${num(y + r * 0.1)}a${num(r * f)} ${num(r * f * 0.8)} 0 0 1 ${num(r * f * 2)} 0`).join('')
const pocks = ([x, y, r]: [number, number, number], k: number) => [0, 1, 2].map((i) => `M${num(x + (noise(k * 5 + i + 1420) - 0.5) * r * 1.2)} ${num(y + (noise(k * 5 + i + 1440) - 0.2) * r * 0.6)}h0.1`).join('')
// Uma concreção partida ao meio, com o miolo de anéis à mostra.
// O Tatami-ga-ura é cheio de fósseis do mar antigo: conchas estriadas presas nas concreções e um pedaço de vértebra
// de baleia saindo da placa.
const FOSSILS: Pt[] = [[532, 306], [612, 274], [664, 312], [470, 262]]
const fossil = ([x, y]: Pt) => `M${x} ${y + 2}L${x - 3} ${y - 1}Q${x} ${y - 3.4} ${x + 3} ${y - 1}Z` + [-2, -1, 0, 1, 2].map((d) => `M${x} ${y + 2}L${x + d * 1.3} ${y - 2}`).join('')
const VERTEBRA = 'M436 300c-3 0 -5 -2 -5 -4s2 -4 5 -4h2l2 -3l2 3h2c3 0 5 2 5 4s-2 4 -5 4h-2l-2 3l-2 -3Z'
const SPLIT = ['M369 293C363 292 359 296 359 300C359 305 363 308 369 307C368 303 368 297 369 293Z', 'M375 293C381 292 385 296 385 300C385 305 381 308 375 307C376 303 376 297 375 293Z']
const SPLIT_CORE = 'M369 295C367.6 298 367.6 302 369 305M375 295C376.4 298 376.4 302 375 305'
// Poças de maré: x, y, rx, ry; e o que vive nelas.
const POOLS: [number, number, number, number][] = [[302, 300, 20, 3.4], [500, 294, 34, 5], [606, 302, 22, 3.6], [420, 318, 30, 4.4], [646, 262, 18, 2.6]]
const ANEMONES: Pt[] = [[488, 294], [430, 319], [614, 302]]
const URCHINS: Pt[] = [[512, 295], [412, 318]]
const STARS: Pt[] = [[600, 302], [520, 292.4]]
const anemone = ([x, y]: Pt) => samples(8).map((u) => `M${x} ${y}q${num((u - 0.5) * 4)} -2 ${num((u - 0.5) * 6)} -3`).join('')
const urchin = ([x, y]: Pt) => samples(12).slice(1).map((u) => {
  const a = u * Math.PI * 2
  return `M${x} ${y}l${num(Math.cos(a) * 3.6)} ${num(Math.sin(a) * 2)}`
}).join('')
const star = ([x, y]: Pt) => samples(10).slice(1).map((u, i) => {
  const a = -Math.PI / 2 + u * Math.PI * 2
  const r = i % 2 ? 3.4 : 1.4
  return `${i ? 'L' : 'M'}${num(x + Math.cos(a) * r)} ${num(y + Math.sin(a) * r * 0.5)}`
}).join('') + 'Z'
// Tronco que o mar trouxe, encalhado na borda, com o galho quebrado e os veios.
const DRIFTWOOD = 'M604 254C624 250 650 251 676 249L677 254C650 256 624 257 604 258Z'
const DRIFT_GRAIN = 'M608 255.4C628 253 650 253.4 672 251.6M612 256.8C632 255 652 255 670 253.6M638 251.6l-4 -6l2 -1l4 5'
// Rede do pescador posta para secar sobre a concreção, com as bóias de cabaça na corda de cima.
const NET = 'M600 286C600 272 608 264 618 264C628 264 638 272 638 288L632 290L626 286L620 290L614 286L608 290Z'
const NET_MESH = 'M604 284L614 266M610 288L622 265M618 289L630 268M626 288L634 274M602 276L616 290M606 268L626 290M614 265L636 288M624 266L638 282'
const NET_FLOATS: Pt[] = [[606, 270], [618, 264.4], [630, 268]]
// Caranguejos que andam de lado na rocha e fogem quando ela sai da poça.
const CRABS: Pt[] = [[326, 326], [586, 312]]
const crab = ([x, y]: Pt) => `M${x - 5} ${y}a5 3.4 0 0 1 10 0Z` +
  [-1, 1].map((d) => `M${x + d * 4} ${y}l${d * 3} 2M${x + d * 3} ${y}l${d * 3} 3M${x + d * 4} ${y - 2}l${d * 3} -3l${d * 1.6} 1`).join('')
// Baratas-do-mar (funamushi) correndo aos trancos pela borda molhada, com as antenas compridas.
const SLATERS: Pt[] = [[340, 262], [430, 258], [548, 266], [624, 256], [276, 270], [480, 272]]
const slater = ([x, y]: Pt) => `M${x - 2} ${y}a2 1 0 1 0 4 0a2 1 0 1 0 -4 0ZM${x + 2} ${y - 0.4}l2.6 -1.6M${x + 2} ${y + 0.4}l2.6 1M${x - 2} ${y}l-1.4 0.6`
// Gobiões parados no fundo das poças, que se mexem de vez em quando.
const GOBIES: Pt[] = [[494, 296], [506, 293], [424, 319.4], [608, 303]]
const goby = ([x, y]: Pt) => `M${x - 2.4} ${y}q2.4 -1.2 4.4 0l1.4 -1v2l-1.4 -1q-2 1.2 -4.4 0Z`
// Brilho azul do plâncton (yakōchū) na espuma da borda, nas noites de mar agitado do mar do Japão.
const NOCTILUCA = Array.from({ length: 34 }, (_, k): Pt => [228 + noise(k + 2560) * 452, SHELF + 1 + noise(k + 2590) * 7])
// Cacos de concha que a maré espalhou pelas placas.
const SHELLS = Array.from({ length: 20 }, (_, k) => {
  const [x, y] = [232 + noise(k + 2740) * 440, SHELF + 10 + noise(k + 2770) * 66]
  return `M${num(x)} ${num(y)}a1.4 1 0 0 1 2.8 0Z`
}).join('')
// Sazae (o caramujo de espinhos do mar do Japão) no fundo da poça grande.
const SAZAE: Pt[] = [[486, 297], [524, 296]]
const sazae = ([x, y]: Pt) => `M${x - 2.6} ${y}L${x} ${y - 3.4}L${x + 2.6} ${y}ZM${x - 2.2} ${y - 1}l-1.2 -0.6M${x + 2.2} ${y - 1}l1.2 -0.6M${x - 1.2} ${y - 2.4}l-1 -1M${x + 1.2} ${y - 2.4}l1 -1`
// Pepino-do-mar (namako) estendido no fundo da poça, com as verrugas.
const NAMAKO = 'M616 305c0 -2 6 -2.4 9 -1c1.4 0.6 1 2 -1 2.2c-3 0.4 -8 0.4 -8 -1.2Z'
const NAMAKO_WARTS = 'M618 304.2h0.1M621 303.8h0.1M624 304.4h0.1'
// Ermitão arrastando a concha pela rocha, devagar.
const HERMIT: Pt = [452, 282]
const HERMIT_SHELL = 'M448 282c0 -4 4 -6 7 -4c2 1 2 4 0 4Z'
const HERMIT_LEGS = 'M448 282l-2 1.4M449 282.4l-1.6 2M447.6 281l-2.4 -1l-0.6 -1.6M447 281.4l-1.4 -2.6'
// Polvo espiando da borda da poça pequena, com dois braços para fora (o que os potes de barro do pescador pegam).
const OCTOPUS = 'M310 300c0 -5 3 -8 6 -8c3 0 6 3 6 8Z'
const OCTOPUS_ARMS = 'M311 300c-3 1 -6 0 -6 -3c0 -1.6 1.6 -1.6 1.6 0M321 300c3 1 5 3 4 5c-0.6 1.4 -2 1 -1.6 -0.4M316 300c0 3 2 5 4 4'
// Rastro molhado da cauda dela da poça até onde deixou o bebê: a pedra mais escura e o brilho da água por cima.
const TRAIL = 'M246 282C238 288 250 292 246 296C242 300 250 302 254 300'
// Fios do cabelo dela que ficaram presos na rocha e na rede, negros e compridos como alga.
const STRANDS = 'M248 290C254 286 262 290 270 286C276 283 282 286 288 284M252 294C258 292 264 296 272 292M604 280C610 276 616 282 622 278C628 274 632 280 638 278M386 300C392 296 398 300 404 297'
// Pegadas molhadas de sandália de palha, do barco até a beira da rocha: o pescador desceu e foi olhar o mar.
const PRINTS: [number, number, number][] = [[214, 318, -1], [204, 326, 1], [192, 322, -1]]
const footprint = ([x, y, side]: [number, number, number]) => `M${x} ${y}c-1.6 0 -2.6 -1.4 -2.2 -3c0.4 -1.4 3.6 -1.4 4 0c0.4 1.6 -0.4 3 -1.8 3Z` + (side > 0 ? `M${x - 1} ${y - 1.4}h2` : `M${x - 1} ${y - 1.8}h2`)

function Shelf({ dawn, rain, lit }: Look) {
  const def = useDef()
  return (
    <g>
      <path d={SHELF_PATH} fill={def.url('iwami-shelf')} />
      <g clipPath={def.url('iwami-shelf-clip')}>
        {SLABS.map((q, i) => <path key={i} d={slab(q)} fill={SLAB_TONES[Math.floor(noise(i + 1500) * SLAB_TONES.length)]} opacity={0.55} />)}
        <path d={SLAB_LIT} fill="none" stroke="#8A8478" strokeWidth={0.6} opacity={0.3} />
        <path d={SLAB_DARK} fill="none" stroke="#141210" strokeWidth={0.8} opacity={0.4} />
        <path d={JOINTS} fill="none" stroke="#1E1C1A" strokeWidth={0.9} opacity={0.75} />
        <path d={CRACKS} fill="none" stroke="#1E1C1A" strokeWidth={0.5} opacity={0.6} />
        <path d={RUST} fill="#8A4A26" opacity={0.18} />
        <path d={WET_JOINTS} fill="none" stroke={dawn ? '#F2D8B8' : '#8EA2B2'} strokeWidth={0.6} opacity={dawn ? 0.5 : 0.35} />
        <path d={SHEEN} fill="none" stroke={dawn ? '#F2D8B8' : '#9AAABA'} strokeWidth={0.7} strokeLinecap="round" opacity={dawn ? 0.35 : 0.18} />
        {lit && <ellipse className="iwami-glow" cx="150" cy="300" rx="190" ry="38" fill={def.url('iwami-warm')} />}
        {dawn && <rect y={SHELF - 8} width={W} height={H - SHELF + 8} fill="#E8B48E" opacity={0.12} />}
      </g>
      <path d={SHELF_LIP} fill="none" stroke="#7A746A" strokeWidth={0.8} opacity={0.45} />
      <path d={DRIFTWOOD} fill="#4A4036" />
      <path d={DRIFT_GRAIN} fill="none" stroke="#2A241E" strokeWidth={0.6} />
      {AONORI.map(([x, y, r], i) => <path key={x} d={blob([x, y], r, r * 0.3, i + 1600, 0.5)} fill="#3E5A2E" opacity={0.5} />)}
      {POOLS.map(([x, y, rx, ry], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y + 0.6} rx={rx + 1.4} ry={ry + 1} fill="#1E1C1A" opacity={0.7} />
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={dawn ? '#8EA2B2' : '#26343E'} />
          <ellipse cx={x - rx * 0.2} cy={y - ry * 0.3} rx={rx * 0.5} ry={ry * 0.25} fill="#C8D6E0" opacity={dawn ? 0.5 : 0.18} />
          {rain > 0 && <circle className="iwami-drip" cx={x + (noise(i) - 0.5) * rx} cy={y} r={ry * 0.7} fill="none" stroke="#9AB0BE" strokeWidth={0.5} style={delay(i + 5, 2)} />}
          {rain > 0 && <circle className="iwami-drip" cx={x + (noise(i + 9) - 0.5) * rx} cy={y + 0.4} r={ry * 0.5} fill="none" stroke="#9AB0BE" strokeWidth={0.4} style={delay(i + 15, 2)} />}
        </g>
      ))}
      <path d={ANEMONES.map(anemone).join('')} fill="none" stroke="#B84A5A" strokeWidth={0.6} strokeLinecap="round" />
      {ANEMONES.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="1.6" ry="0.8" fill="#8A2A3A" />)}
      <path d={URCHINS.map(urchin).join('')} fill="none" stroke="#2A1E2A" strokeWidth={0.5} />
      {URCHINS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2" ry="1.2" fill="#3A2838" />)}
      <path d={STARS.map(star).join('')} fill="#C8642E" stroke="#7A3418" strokeWidth={0.3} />
      {GOBIES.map((g, i) => <path key={i} className="iwami-goby" d={goby(g)} fill="#3A4A44" opacity={0.8} style={delay(i + 2660, 5)} />)}
      <path d={SAZAE.map(sazae).join('')} fill="#5A5040" stroke="#2A2420" strokeWidth={0.5} />
      <path d={NAMAKO} fill="#4A3A2E" stroke="#2A1E16" strokeWidth={0.4} />
      <path d={NAMAKO_WARTS} fill="none" stroke="#7A6450" strokeWidth={1} strokeLinecap="round" />
      <path d={SHELLS} fill="#D8D0C0" opacity={dawn ? 0.8 : 0.5} />
      {lit && <ellipse className="iwami-glow" cx="296" cy="299.6" rx="6" ry="1.4" fill="#FFD890" opacity={0.5} />}
      <g className="iwami-octopus">
        <path d={OCTOPUS_ARMS} fill="none" stroke="#9A4A3A" strokeWidth={1.4} strokeLinecap="round" />
        <path d={OCTOPUS} fill="#A85A44" stroke="#6A2A1E" strokeWidth={0.5} />
        <path d="M313.4 296.6h1.6M317 296.6h1.6" stroke="#1A0A06" strokeWidth={0.9} strokeLinecap="round" />
      </g>
      <g className="iwami-hermit">
        <path d={HERMIT_LEGS} fill="none" stroke="#A84A2E" strokeWidth={0.6} strokeLinecap="round" />
        <path d={HERMIT_SHELL} fill="#8A7A64" stroke="#3A3026" strokeWidth={0.5} />
        <path d={`M${HERMIT[0] + 2} ${HERMIT[1] - 2.6}q1.4 -0.6 2 0.8`} fill="none" stroke="#3A3026" strokeWidth={0.4} />
      </g>
      <path d={TRAIL} fill="none" stroke="#24221E" strokeWidth={7} strokeLinecap="round" opacity={0.5} />
      <path d={TRAIL} fill="none" stroke={dawn ? '#F2D8B8' : '#8A9AAA'} strokeWidth={0.8} strokeLinecap="round" opacity={0.3} transform="translate(-1 -1.4)" />
      <path d={PRINTS.map(footprint).join('')} fill="#24221E" stroke="#24221E" strokeWidth={0.4} opacity={0.55} />
      <path d={STRANDS} fill="none" stroke="#0E1012" strokeWidth={0.6} strokeLinecap="round" opacity={0.85} />
      <path d={STRANDS} fill="none" stroke="#6A7A8A" strokeWidth={0.3} opacity={0.4} transform="translate(0 -0.5)" />
      {NODULES.map((n, i) => (
        <g key={i}>
          <ellipse cx={n[0] + n[2] * 0.3} cy={n[1] + n[2] * 0.55} rx={n[2] * 1.1} ry={n[2] * 0.35} fill="#1A1816" opacity={0.6} />
          <ellipse cx={n[0]} cy={n[1]} rx={n[2]} ry={n[2] * 0.82} fill={def.url('iwami-nodule')} />
          <path d={rings(n)} fill="none" stroke="#2A2622" strokeWidth={0.6} opacity={0.45} />
          <path d={pocks(n, i)} fill="none" stroke="#2A2622" strokeWidth={1} strokeLinecap="round" opacity={0.6} />
          {i % 3 === 0 && <path d={blob([n[0] - n[2] * 0.1, n[1] - n[2] * 0.62], n[2] * 0.5, n[2] * 0.16, i + 1700, 0.5)} fill="#3E5A2E" opacity={0.7} />}
          <path d={`M${num(n[0] - n[2] * 0.5)} ${num(n[1] - n[2] * 0.4)}q${num(n[2] * 0.3)} ${num(-n[2] * 0.2)} ${num(n[2] * 0.6)} ${num(-n[2] * 0.1)}`} fill="none" stroke={dawn ? '#F2D8B8' : '#B8B0A0'} strokeWidth={0.6} opacity={0.4} />
        </g>
      ))}
      <ellipse cx="373" cy="308" rx="15" ry="2" fill="#1A1816" opacity={0.6} />
      {SPLIT.map((d) => <path key={d} d={d} fill={def.url('iwami-nodule')} />)}
      <path d="M369 293C368 297 368 303 369 307ZM375 293C376 297 376 303 375 307Z" fill="#9A8E78" />
      <path d={SPLIT_CORE} fill="none" stroke="#6A604E" strokeWidth={0.5} />
      <path d={FOSSILS.map(fossil).join('')} fill="#8A8270" stroke="#3A3428" strokeWidth={0.4} opacity={0.75} />
      <path d={VERTEBRA} fill="#A89E88" stroke="#4A4436" strokeWidth={0.5} opacity={0.8} />
      <circle cx="439" cy="296" r="1.6" fill="#4A4436" opacity={0.6} />
      <path d={NET} fill="#3A3828" opacity={0.55} />
      <path d={NET_MESH} fill="none" stroke="#5A5640" strokeWidth={0.4} />
      <path d="M600 286C600 272 608 264 618 264C628 264 638 272 638 288" fill="none" stroke="#7A6A48" strokeWidth={0.8} />
      {NET_FLOATS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2.6" ry="2" fill="#B08A50" stroke="#5A4426" strokeWidth={0.4} />)}
      <path d={BARNACLE_PATH} fill="#9A948A" stroke="#2A2622" strokeWidth={0.3} />
      <path d={LIMPETS} fill="#7A7060" stroke="#2A2622" strokeWidth={0.3} />
      <path d={SNAILS} fill="none" stroke="#141210" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
      <path className="iwami-wash" d={WASH} fill="#9AB0BE" opacity={0.18} />
      <path className="iwami-foam" d={FOAM} fill="none" stroke="#C8D6DE" strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />
      <path d={WRACK} fill="none" stroke="#4A4A26" strokeWidth={2} strokeLinecap="round" />
      <path d={WRACK_BLADDERS} fill="none" stroke="#6A6A34" strokeWidth={1.8} strokeLinecap="round" />
      {BREAKERS.map((x, i) => <Breaker key={x} at={[x, SHELF + 2]} i={i} />)}
      <path className="iwami-foam" d={SPRAY_HAZE} fill="none" stroke="#C8D6DE" strokeWidth={8} strokeLinecap="round" opacity={0.12} filter={def.url('iwami-blur')} />
      {!dawn && (
        <g fill="#7AD8F0">
          {NOCTILUCA.map(([x, y], i) => <circle key={i} className="iwami-noctiluca" cx={num(x)} cy={num(y)} r={0.6 + noise(i + 2600) * 0.7} style={delay(i + 2630, 3)} />)}
        </g>
      )}
      {SLATERS.map((p, i) => (
        <g key={i} className="iwami-slater" style={delay(i + 2700, 5)}>
          <path d={slater(p)} fill="#2A2420" stroke="#2A2420" strokeWidth={0.4} strokeLinecap="round" />
        </g>
      ))}
      {CRABS.map((c) => (
        <g key={c[0]} className="iwami-crab" fill="#8A3A26" stroke="#8A3A26" strokeWidth={0.7} strokeLinecap="round">
          <path d={crab(c)} />
          <path d={`M${c[0] - 1.6} ${c[1] - 3.6}v-1M${c[0] + 1.6} ${c[1] - 3.6}v-1`} stroke="#1A0A06" strokeWidth={0.8} />
        </g>
      ))}
    </g>
  )
}

// ─── Barco do pescador ──────────────────────────────────────────────────────────────────────────────────────────────
// Wasen puxado para a rocha, de proa para o mar, visto de lado e um pouco de cima: a borda de cá, a de lá (que mostra o
// lado de dentro do costado) e a quilha. A popa passa da borda esquerda. onHull(t, v) acha um ponto no costado: t ao
// longo do barco (0 na popa, 1 na roda de proa) e v de cima (0, a borda) para baixo (1, a quilha).
const GUNWALE_C: Pt[] = [[-40, 248], [40, 254], [140, 252], [214, 226]]
const FAR_C: Pt[] = [[-40, 234], [40, 238], [140, 237], [213, 221]]
const KEEL_C: Pt[] = [[-40, 316], [40, 316], [140, 314], [201, 304]]
const onHull = (t: number, v: number): Pt => {
  const [a, b] = [bez(GUNWALE_C, t), bez(KEEL_C, t)]
  return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]
}
const hullLine = (v: number, t0 = 0, t1 = 1) => samples(18).map((u, i) => `${i ? 'L' : 'M'}${pt(onHull(t0 + (t1 - t0) * u, v))}`).join('')
const NEAR_SHEER = 'M-40 248C40 254 140 252 214 226'
const FAR_SHEER = 'M-40 234C40 238 140 237 213 221'
const HULL = `${NEAR_SHEER}L201 304C140 314 40 316 -40 316Z`
const INSIDE = `${FAR_SHEER}L214 226C140 252 40 254 -40 248Z`
// Roda de proa (misaki): a peça inclinada onde as tábuas se encontram, com o topo cortado acima da borda.
const STEM = 'M213 226L219 208L228 210L212 302Q208 306 200 305Z'
// Três costuras de tábua, com a fileira de cravos (funakugi) logo acima de cada uma, e os veios da madeira.
const SEAMS = [0.25, 0.5, 0.75]
const NAILS = SEAMS.flatMap((v) => samples(15).slice(1, -1).map((t) => {
  const [x, y] = onHull(t, v - 0.035)
  return `M${num(x - 0.6)} ${num(y - 0.6)}h1.2v1.2h-1.2Z`
})).join('')
const GRAIN = Array.from({ length: 22 }, (_, k) => {
  const t0 = noise(k + 1900) * 0.75
  return hullLine(0.03 + noise(k + 1930) * 0.92, t0, Math.min(1, t0 + 0.08 + noise(k + 1960) * 0.25))
}).join('')
// Bancos (funabari) atravessando o barco, com as pontas varando o costado de cá.
const THWARTS = [0.25, 0.47, 0.72, 0.88]
const thwart = (t: number) => {
  const [n, f] = [bez(GUNWALE_C, t), bez(FAR_C, t)]
  return `M${pt(n)}L${pt(f)}l5 0L${pt([n[0] + 5, n[1]])}Z`
}
// Defensas de corda de palha penduradas da borda, para o costado não bater no cais.
const FENDERS = [0.16, 0.62].map((t) => onHull(t, 0.04))
const fender = ([x, y]: Pt) => `M${num(x)} ${num(y)}v4M${num(x - 3)} ${num(y + 4)}h6l0.6 10q-3.6 2 -7.2 0Z`
const fenderTwist = ([x, y]: Pt) => [6, 9, 12].map((d) => `M${num(x - 3)} ${num(y + d)}l6 1.6`).join('')
const TENONS = THWARTS.map((t) => {
  const [x, y] = onHull(t, 0.1)
  return `M${num(x)} ${num(y)}h5v4.6h-5Z`
}).join('')
// Roletes de tronco (koro) por baixo, vistos de topo, e os anéis da madeira.
const ROLLERS: Pt[] = [[24, 318], [150, 315]]
// O remo de popa (ro) deitado sobre os bancos, com o cabo e a corda, e a rede embolada na proa com as bóias.
const RO = 'M-40 236L146 229'
const RO_GRIP = 'M146 229l2.4 -5M140 229.4c1 6 8 9 13 4'
const NET_PILE = 'M156 240C158 230 170 226 180 228C188 226 196 230 198 236L196 240Z'
const NET_PILE_MESH = 'M160 236l6 -6M166 238l8 -9M174 238l8 -9M182 236l7 -7M162 230l10 8M170 228l12 10M180 228l12 10'
const PILE_FLOATS: Pt[] = [[164, 231], [178, 227], [190, 231]]
// Mastro da lanterna amarrado ao banco de popa, com a verga e a escora.
const POLE = 'M28 246V104'
const POLE_LASH = 'M25.4 230l5.2 2M25.4 233.4l5.2 2M25.4 236.8l5.2 2M25.4 112l5.2 -2M25.4 115.4l5.2 -2'
const YARD = 'M27 108L76 103'
const BRACE = 'M28 128L50 106'
// Lanterna de papel (chōchin): o bojo, as costelas de bambu, os aros de cima e de baixo e o brasão de ondas.
const LANTERN_BODY = 'M63 120C56.6 126 56.6 152 63 158H81C87.4 152 87.4 126 81 120Z'
const LANTERN_RIBS = Array.from({ length: 11 }, (_, i) => {
  const y = 123 + i * 3.2
  const w = 9 + 3.4 * Math.sin((Math.PI * (y - 120)) / 38)
  return `M${num(72 - w)} ${num(y)}Q72 ${num(y + 1.4)} ${num(72 + w)} ${num(y)}`
}).join('')
const LANTERN_SEAMS = 'M66 121C63 130 63 148 66 157M78 121C81 130 81 148 78 157'
const LANTERN_MON = 'M66.6 140.4q1.8 -2.6 3.6 0t3.6 0t3.6 0M68 143.4q1.4 -1.8 2.8 0t2.8 0t2.8 0'
const LANTERN_CAPS = 'M63 117h18v3.4h-18ZM63 157h18v3.4h-18Z'
// A capa de palha (mino) jogada sobre a borda: estreita na gola que dobra por cima da madeira e abrindo para baixo em
// três camadas de palha sobrepostas, cada uma com a barra desfiada, os fios se abrindo em leque e a corda da gola.
const MINO_X = 94
const minoHalf = (y: number) => 14 + ((y - 238) / 56) * 22
const minoTier = (y0: number, y1: number, seed: number) => `M${num(MINO_X - minoHalf(y0))} ${y0}H${num(MINO_X + minoHalf(y0))}` +
  samples(16).map((u, i) => `L${num(MINO_X + minoHalf(y1) * (1 - 2 * u))} ${num(y1 + (i % 2 ? -3.4 : 1) + noise(seed + i) * 2)}`).join('') + 'Z'
const MINO_TIERS: [string, string][] = [[minoTier(240, 294, 2000), '#6A5A38'], [minoTier(240, 276, 2020), '#7A6A44'], [minoTier(238, 259, 2040), '#8A7A4E']]
const MINO_STRAW = samples(18).map((u, k) => {
  const [top, bottom] = [MINO_X + (u - 0.5) * 2 * minoHalf(240) * 0.9, MINO_X + (u - 0.5) * 2 * minoHalf(292) * 0.94]
  return `M${num(top)} ${num(241 + noise(k + 2060) * 3)}L${num(bottom)} ${num(286 + noise(k + 2080) * 6)}`
}).join('')
const MINO_COLLAR = 'M78 244C82 234 106 232 112 242'
const MINO_TIE = 'M80 244Q94 248 110 243'
// Lula secando (surume) num varal do mastro até a roda de proa, aberta e pendurada pela ponta, balançando no vento.
const SQUID_LINE = 'M28 172Q126 206 224 212'
const SQUID_AT = [0.28, 0.42, 0.56, 0.7, 0.84].map((t): Pt => [(1 - t) * (1 - t) * 28 + 2 * (1 - t) * t * 126 + t * t * 224, (1 - t) * (1 - t) * 172 + 2 * (1 - t) * t * 206 + t * t * 212])
const SQUID = 'M0 0l-3.4 2.4l1 2.6l-1.2 8.4q3.6 3 7.2 0l-1.2 -8.4l1 -2.6Z'
const SQUID_ARMS = 'M-2.4 13l-1.4 7M-1 13.4l-0.4 8M0.6 13.4l0.4 8M2.2 13l1.6 7M-0.2 13.6l0 6'
const SQUID_PIN = 'M-0.8 -2h1.6v3h-1.6Z'
// Pedra de âncora (ikari-ishi) com a corda no sulco, e as sandálias de palha (waraji) que o pescador tirou.
const ANCHOR = blob([124, 314], 8, 6, 2100, 0.2)
const ANCHOR_ROPE = 'M117 312Q124 316 131 312M118 316Q124 319 130 316M124 308C120 302 114 304 112 310'
const WARAJI = 'M44 326c-1.6 -1 -2 -5 0 -7c1.4 -1 4.6 -1 6 0c2 2 1.6 6 0 7ZM54 324c-1.6 -1 -2 -5 0 -7c1.4 -1 4.6 -1 6 0c2 2 1.6 6 0 7Z'
const WARAJI_WEAVE = 'M44.6 321.4h4.8M44.6 323.4h4.8M54.6 319.4h4.8M54.6 321.4h4.8M47 319.4v6M57 317.4v6'
const WARAJI_CORDS = 'M44 321c-3 -1 -5 1 -6 3M60 319c3 -1 5 1 6 4'
// Amuleto de proa (o saquinho do funadama, o espírito que guarda o barco) pendurado na roda, e a marca do dono pintada
// a pincel no costado, perto da proa.
const CHARM_CORD = 'M223 213q2 6 1 10'
const CHARM = 'M221.4 222.6h5.2v7.4l-2.6 1.8l-2.6 -1.8Z'
const BOW_MARK = 'M182 262l3.4 -5M188 256v9M185 261h6.4M196 253q-2.4 5 0 10M194 257h6M184 268q8 -2 16 -4'
// Dentro do barco: o balde de bambu de tirar água (akakumi) no banco e os potes de barro de pegar polvo (takotsubo)
// empilhados na popa; no mastro, o carretel de madeira com a linha e os anzóis.
const BAILER = 'M104 232h12l-1.4 5h-9.2ZM115.6 233.4l6 -3'
const POTS: Pt[] = [[-2, 232], [8, 233.4], [3, 226]]
const pot = ([x, y]: Pt) => `M${x - 4} ${y}c0 -4 1 -6 2 -6.4h4c1 0.4 2 2.4 2 6.4c0 2 -2 3 -4 3s-4 -1 -4 -3Z`
const REEL = 'M23.4 176h9.2v12h-9.2Z'
const REEL_LINE = 'M24.6 178.4h6.8M24.6 180.4h6.8M24.6 182.4h6.8M24.6 184.4h6.8M24.6 186.2h6.8'
const REEL_HOOKS = 'M30 188v6q0 2 1.6 2q1.4 0 1.4 -1.6M26 188v4q0 1.6 1.4 1.6q1 0 1 -1'
// Remendo de tábua no costado, com a fileira de cravos em volta.
const PATCH = 'M150 276h22l-1 10h-22Z'
const PATCH_NAILS = [152, 158, 164, 170].map((x) => `M${x} 277.6h1v1h-1ZM${x - 1} 283.6h1v1h-1Z`).join('')
// A luz da lanterna acesa batendo na madeira de cima da borda, na gola da capa e no varal.
const WARM_EDGES = 'M-40 247C-10 249 20 251 60 252M80 242C88 236 100 235 108 238M28 172Q60 184 96 193'
// O sol nascente pega também a roda de proa, o mastro e o lado de cima da lanterna apagada.
const DAWN_EDGES = 'M228 210L212.4 300M30 104V244M60 122C57.6 128 57.6 150 62 156'
// Fumaça que sobe da lanterna logo que ela se apaga.
const SMOKE = 'M72 116c-3 -5 3 -9 0 -14c-3 -5 3 -8 1 -13'
// Orvalho do amanhecer brilhando na borda do barco, na capa de palha e nas lulas: estrelinhas de quatro pontas.
const DEW: Pt[] = [[12, 250], [58, 252], [104, 240], [140, 248], [188, 238], [90, 262], [118, 270], [150, 196], [176, 202]]
const sparkle = ([x, y]: Pt) => `M${x - 2} ${y}h4M${x} ${y - 2}v4`
// Gotas escorrendo da borda e da franja da capa.
const DRIPS: Pt[] = [...[0.1, 0.34, 0.66, 0.82].map((t) => onHull(t, 0.02)), [82, 296], [102, 297], [118, 295]]
// Diante do barco: o balde de aduelas com os peixes, a corda enrolada e o chapéu de palha encostado no costado.
const BUCKET = 'M6 300L10 326H34L38 300Z'
const BUCKET_STAVES = 'M12 301L14.6 326M18 301.4L19.4 326M24 301.4L24.6 326M30 301L29.6 326M35 300.6L32 326'
const BUCKET_HOOPS = 'M7.2 306Q22 309 36.8 306M9.2 320Q22 323 34.8 320'
const FISH_TAILS = 'M14 300l-4 -6l5 2ZM28 299l3 -7l2 6ZM20 299l-1 -5l3 3Z'
const COIL = [16, 12, 8].map((r) => `M${96 - r} 324a${r} ${num(r / 4)} 0 1 0 ${r * 2} 0a${r} ${num(r / 4)} 0 1 0 ${-r * 2} 0`).join('') + 'M112 324c6 1 10 3 14 2'
const HAT = 'M140 318L160 290L184 318Q162 322 140 318Z'
const HAT_STRAW = [-18, -12, -6, 0, 6, 12, 18].map((dx) => `M160 290L${162 + dx} 319`).join('')

function Boat({ lit, rain, dawn }: Look) {
  const def = useDef()
  return (
    <g>
      <ellipse cx="90" cy="321" rx="160" ry="6" fill="#141210" opacity={0.65} />
      {ROLLERS.map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="6" fill="#5A4630" stroke="#2A2018" strokeWidth={0.6} />
          <circle cx={x} cy={y} r="3.6" fill="none" stroke="#3A2C1E" strokeWidth={0.4} />
          <circle cx={x} cy={y} r="1.4" fill="none" stroke="#3A2C1E" strokeWidth={0.4} />
        </g>
      ))}
      <path d={INSIDE} fill="#2E2418" />
      <path d={FAR_SHEER} fill="none" stroke="#6A5440" strokeWidth={2.4} />
      <path d="M-40 238C40 242 140 241 212 225" fill="none" stroke="#3E3022" strokeWidth={0.6} />
      <path d={THWARTS.map(thwart).join('')} fill="#5E4A34" stroke="#2A2018" strokeWidth={0.5} />
      <path d={POLE} stroke="#5A4630" strokeWidth={3} />
      <path d={POLE_LASH} stroke="#8A7A58" strokeWidth={0.8} />
      <path d="M50 240a10 2.6 0 1 0 0.1 0M50 240a7 1.8 0 1 0 0.1 0M50 240a4 1 0 1 0 0.1 0" fill="none" stroke="#8A7A58" strokeWidth={0.9} />
      <path d={NET_PILE} fill="#4A4636" />
      <path d={NET_PILE_MESH} fill="none" stroke="#2A281E" strokeWidth={0.5} />
      {PILE_FLOATS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="3" ry="2" fill="#B08A50" stroke="#5A4426" strokeWidth={0.4} />)}
      {POTS.map((p, i) => (
        <g key={i}>
          <path d={pot(p)} fill="#8A5A3A" stroke="#3A2418" strokeWidth={0.5} />
          <path d={`M${p[0] - 2} ${p[1] - 6.4}h4`} stroke="#2A1A10" strokeWidth={1} />
          <path d={`M${p[0] - 3.4} ${p[1] - 2}q3.4 1 6.8 0`} fill="none" stroke="#5A3A24" strokeWidth={0.4} />
        </g>
      ))}
      <path d={BAILER} fill="#9A8A5A" stroke="#4A3E26" strokeWidth={0.5} />
      <path d={RO} stroke="#7A6248" strokeWidth={3.2} strokeLinecap="round" />
      <path d={RO_GRIP} fill="none" stroke="#5A4630" strokeWidth={1.2} strokeLinecap="round" />

      <path d={HULL} fill={def.url('iwami-hull')} stroke="#2A2018" strokeWidth={0.8} />
      <path d={GRAIN} fill="none" stroke="#2E2418" strokeWidth={0.5} opacity={0.45} />
      <path d={SEAMS.map((v) => hullLine(v)).join('')} fill="none" stroke="#221A12" strokeWidth={1} />
      <path d={SEAMS.map((v) => hullLine(v + 0.02)).join('')} fill="none" stroke="#7A6450" strokeWidth={0.5} opacity={0.4} />
      <path d={NAILS} fill="#1A140E" />
      <path d={TENONS} fill="#6A5440" stroke="#2A2018" strokeWidth={0.5} />
      {FENDERS.map((f) => (
        <g key={f[0]}>
          <path d={fender(f)} fill="#8A7A50" stroke="#4A3E26" strokeWidth={0.6} />
          <path d={fenderTwist(f)} fill="none" stroke="#5A4C2E" strokeWidth={0.5} />
        </g>
      ))}
      <path d={PATCH} fill="#56442E" stroke="#221A12" strokeWidth={0.6} />
      <path d={PATCH_NAILS} fill="#1A140E" />
      <path d={hullLine(0.12, 0.05, 0.92)} fill="none" stroke="#A89A88" strokeWidth={1.2} opacity={0.2} />
      <path d={hullLine(0.94)} fill="none" stroke="#2E3A22" strokeWidth={2.4} opacity={0.75} />
      <path d={hullLine(0.97, 0, 0.9)} fill="none" stroke="#8A867A" strokeWidth={1} strokeDasharray="0.6 2.4" strokeLinecap="round" opacity={0.7} />
      <path d={STEM} fill="#5E4A34" stroke="#2A2018" strokeWidth={0.8} />
      <path d="M227 211L211.6 301" stroke="#8A7458" strokeWidth={0.8} opacity={0.6} />
      <path d="M219 208L228 210L227.4 213L218.4 211.2Z" fill="#8A6A3A" />
      <path d={BOW_MARK} fill="none" stroke="#D8D0C0" strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />
      <path d={CHARM_CORD} fill="none" stroke="#B03A3A" strokeWidth={0.6} />
      <path d={CHARM} fill="#B03A3A" stroke="#5A1A1A" strokeWidth={0.4} />
      <path d="M222.6 225h2.8M222.6 227h2.8" stroke="#E8C878" strokeWidth={0.5} />
      <path d={NEAR_SHEER} fill="none" stroke="#6A5440" strokeWidth={3} />
      <path d={NEAR_SHEER} fill="none" stroke="#9A846A" strokeWidth={0.6} opacity={0.5} transform="translate(0 -1)" />
      <path d={NEAR_SHEER} fill="none" stroke="#221A12" strokeWidth={0.8} transform="translate(0 2)" />

      <path d={MINO_COLLAR} fill="none" stroke="#7A6A44" strokeWidth={6} strokeLinecap="round" />
      {MINO_TIERS.map(([d, fill]) => <path key={fill} d={d} fill={fill} stroke="#4A3E26" strokeWidth={0.5} />)}
      <path d={MINO_STRAW} fill="none" stroke="#4A3E26" strokeWidth={0.5} opacity={0.6} />
      <path d={MINO_STRAW} fill="none" stroke="#B8A676" strokeWidth={0.4} opacity={0.35} transform="translate(1.2 0)" />
      <path d={MINO_TIE} fill="none" stroke="#3A2E1A" strokeWidth={1.2} />
      {rain > 0 && (
        <g fill="none" stroke="#B8CAD6" strokeWidth={0.7} strokeLinecap="round">
          {DRIPS.map(([x, y], i) => <path key={i} className="iwami-fall" d={`M${num(x)} ${num(y + 2)}v3`} style={delay(i + 2100, 1.6)} />)}
        </g>
      )}

      <path d={BUCKET} fill="#6A5236" stroke="#2A2018" strokeWidth={0.7} />
      <path d={BUCKET_STAVES} fill="none" stroke="#3A2C1E" strokeWidth={0.5} />
      <path d={BUCKET_HOOPS} fill="none" stroke="#8A7A48" strokeWidth={1.6} />
      <ellipse cx="22" cy="300" rx="16" ry="3.6" fill="#1E2A30" stroke="#2A2018" strokeWidth={0.7} />
      {rain > 0 && <ellipse className="iwami-drip" cx="26" cy="300.4" rx="3" ry="0.8" fill="none" stroke="#9AB0BE" strokeWidth={0.4} />}
      <path d={FISH_TAILS} fill="#8A9AA4" stroke="#3A4650" strokeWidth={0.4} />
      <path d={COIL} fill="none" stroke="#8A7A58" strokeWidth={1.4} />
      <path d={COIL} fill="none" stroke="#3A3020" strokeWidth={0.4} transform="translate(0 0.8)" />
      <path d={HAT} fill="#9A8456" stroke="#4A3E26" strokeWidth={0.6} />
      <path d={HAT_STRAW} fill="none" stroke="#6A5A36" strokeWidth={0.5} />
      <path d="M152 316q10 6 22 0" fill="none" stroke="#3A2E1A" strokeWidth={0.8} />
      <ellipse cx="126" cy="320" rx="10" ry="2" fill="#141210" opacity={0.6} />
      <path d={ANCHOR} fill={def.url('iwami-nodule')} />
      <path d={ANCHOR_ROPE} fill="none" stroke="#8A7A58" strokeWidth={1.2} />
      <path d={WARAJI} fill="#9A8456" stroke="#4A3E26" strokeWidth={0.5} />
      <path d={WARAJI_WEAVE} fill="none" stroke="#6A5A36" strokeWidth={0.4} />
      <path d={WARAJI_CORDS} fill="none" stroke="#B8A676" strokeWidth={0.6} />

      <path d={YARD} stroke="#5A4630" strokeWidth={2} strokeLinecap="round" />
      <path d={BRACE} stroke="#5A4630" strokeWidth={1.4} />
      <path d="M26 103h4" stroke="#3A2C1E" strokeWidth={1.4} />
      <path d={REEL} fill="#7A6248" stroke="#3A2C1E" strokeWidth={0.5} />
      <path d={REEL_LINE} stroke="#D8D0B8" strokeWidth={0.5} />
      <path d={REEL_HOOKS} fill="none" stroke="#9AA0A4" strokeWidth={0.5} />
      <path d={SQUID_LINE} fill="none" stroke="#8A7A58" strokeWidth={0.7} />
      {dawn && <path d={WARM_EDGES + DAWN_EDGES} fill="none" stroke="#F2C8A0" strokeWidth={0.9} strokeLinecap="round" opacity={0.55} />}
      {lit && <path className="iwami-glow" d={WARM_EDGES} fill="none" stroke="#FFC878" strokeWidth={1} strokeLinecap="round" opacity={0.45} />}
      {SQUID_AT.map(([x, y], i) => (
        <g key={i} transform={`translate(${num(x)} ${num(y)})`}>
          <g className="iwami-squid" style={delay(i + 2140, 3)}>
            <path d={SQUID_ARMS} fill="none" stroke="#A88A62" strokeWidth={0.7} strokeLinecap="round" />
            <path d={SQUID} fill="#C8A87A" stroke="#8A6A44" strokeWidth={0.5} opacity={0.92} />
            <path d="M0 3v9" stroke="#A88A62" strokeWidth={0.5} />
            <path d={SQUID_PIN} fill="#5A4630" />
          </g>
        </g>
      ))}
      <g className={lit ? 'iwami-lantern' : 'iwami-lantern out'}>
        <path d="M72 103.4V117" stroke="#2A2018" strokeWidth={0.8} />
        {lit && <circle className="iwami-glow" cx="72" cy="139" r="64" fill={def.url('iwami-lantern')} />}
        <path d={LANTERN_BODY} fill={def.url('iwami-paper')} stroke="#3A2A1C" strokeWidth={0.8} />
        {lit && <ellipse cx="70" cy="140" rx="4" ry="9" fill="#FFF4D0" opacity={0.45} />}
        <path d={LANTERN_RIBS} fill="none" stroke="#6A4626" strokeWidth={0.5} opacity={0.7} />
        <path d={LANTERN_SEAMS} fill="none" stroke="#6A4626" strokeWidth={0.4} opacity={0.4} />
        <circle cx="72" cy="140" r="6.4" fill="none" stroke="#3A1E10" strokeWidth={1.1} />
        <path d={LANTERN_MON} fill="none" stroke="#3A1E10" strokeWidth={0.9} />
        <path d={LANTERN_CAPS} fill="#2A2018" />
        <path d="M65 118.4h14M65 158.4h14" stroke="#5A4630" strokeWidth={0.5} />
        <path d="M72 160.4v3.6" stroke="#2A2018" strokeWidth={1} />
        {rain > 0 && <path d="M64.6 128l-0.6 2.4M79 134l-0.6 2.4M76 148l-0.6 2" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.6} />}
      </g>
      {dawn && (
        <g fill="none" stroke="#FFF4D8" strokeWidth={0.6} strokeLinecap="round">
          {DEW.map((p, i) => <path key={i} className="iwami-glitter" d={sparkle(p)} style={delay(i + 2180, 2.4)} />)}
        </g>
      )}
      {!lit && !dawn && <path className="iwami-smoke" d={SMOKE} fill="none" stroke="#9AA4AC" strokeWidth={1.6} strokeLinecap="round" />}
    </g>
  )
}

// ─── Bebê ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// Bebê enfaixado deitado na rocha (isca), do tamanho certo perto dela: a manta de cânhamo com o desenho de folhas, a
// fita vermelha, o pano branco em volta da cabeça e a mãozinha; derrotada a isca, ele vira pedra.
const BUNDLE = 'M226 312C226 302 238 298 256 299C274 300 288 304 288 313C288 322 274 327 256 327C238 327 226 322 226 312Z'
const BUNDLE_FOLDS = 'M244 300C248 308 248 318 244 326M276 303C279 309 279 317 276 323M252 299.4C255 306 256 312 254 318'
const HOOD = 'M238 300C228 299 220 304 220 310C220 317 228 321 238 320Z'
const ASANOHA = Array.from({ length: 14 }, (_, k) => {
  const [x, y] = [244 + noise(k + 2200) * 38, 303 + noise(k + 2230) * 20]
  return `M${num(x - 1.2)} ${num(y)}h2.4M${num(x - 0.6)} ${num(y - 1)}l1.2 2M${num(x + 0.6)} ${num(y - 1)}l-1.2 2`
}).join('')
const OBI = 'M264 300C268 308 268 318 264 326'
const OBI_BOW = 'M266 312l-5 -4l1 5ZM266 312l5 -4l-1 5Z'
// Gotas de chuva paradas em cima da manta, que ainda não encharcou.
const BEADS: Pt[] = [[250, 302], [258, 304], [272, 306], [246, 310], [280, 311]]
const STONE = blob([257, 313], 33, 14, 77, 0.18)
// O tamborzinho de cabo (den-den daiko) caído ao lado dele, com as duas contas nos cordões que batem no couro.
const TOY_STICK = 'M290 329L299 319'
const TOY_DRUM = 'M298.4 314.4a4.2 3.4 -40 1 0 6 6.4a4.2 3.4 -40 1 0 -6 -6.4Z'
const TOY_CORDS = 'M298 321q-4 2 -6 1M304 314q2 -4 5 -4'

function Toy() {
  return (
    <g>
      <path d={TOY_STICK} stroke="#8A6A3A" strokeWidth={1.4} strokeLinecap="round" />
      <path d={TOY_DRUM} fill="#C84A3A" stroke="#5A1A12" strokeWidth={0.5} />
      <path d="M299.6 315.6a3 2.2 -40 1 0 4 4.4" fill="none" stroke="#E8C878" strokeWidth={0.6} />
      <path d={TOY_CORDS} fill="none" stroke="#3A2A1C" strokeWidth={0.4} />
      <circle cx="291.6" cy="322.2" r="1" fill="#E8E0D0" />
      <circle cx="309" cy="309.8" r="1" fill="#E8E0D0" />
    </g>
  )
}

function Baby({ lure }: { lure: boolean }) {
  const def = useDef()
  return (
    <g>
      {lure ? (
        <g className="iwami-baby">
          <ellipse cx="258" cy="327" rx="34" ry="3" fill="#141210" opacity={0.6} />
          <path d={BUNDLE} fill="#3E5A7A" stroke="#22344A" strokeWidth={0.7} />
          <path d={ASANOHA} fill="none" stroke="#A8BCD0" strokeWidth={0.4} opacity={0.6} />
          <path d={BUNDLE_FOLDS} fill="none" stroke="#22344A" strokeWidth={0.6} />
          <path d={OBI} fill="none" stroke="#B03A3A" strokeWidth={1.8} />
          <path d={OBI_BOW} fill="#B03A3A" />
          {BEADS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.9" fill="#C8D8E8" opacity={0.7} />)}
          <path d={HOOD} fill="#E6DED0" stroke="#A89E8E" strokeWidth={0.5} />
          <circle cx="229" cy="310" r="7.6" fill="#EAD2C0" stroke="#A88A78" strokeWidth={0.5} />
          <path d="M224 304q3 -3 7 -1" fill="none" stroke="#3A2A20" strokeWidth={0.7} />
          <path d="M225.4 309.6q1.2 1 2.4 0M230.2 309.6q1.2 1 2.4 0" fill="none" stroke="#5A4034" strokeWidth={0.5} />
          <circle cx="225.4" cy="312.4" r="1.6" fill="#F09AA6" opacity={0.4} />
          <circle cx="232.6" cy="312.4" r="1.6" fill="#F09AA6" opacity={0.4} />
          <path d="M228.2 313.6q0.8 0.6 1.6 0" fill="none" stroke="#A85A5A" strokeWidth={0.5} />
          <circle cx="239" cy="316" r="2.2" fill="#EAD2C0" stroke="#A88A78" strokeWidth={0.4} />
        </g>
      ) : (
        <g className="iwami-stone">
          <ellipse cx="259" cy="327.6" rx="36" ry="3.4" fill="#141210" opacity={0.6} />
          <path d={STONE} fill={def.url('iwami-nodule')} />
          <path d={rings([257, 313, 18])} fill="none" stroke="#2A2622" strokeWidth={0.6} opacity={0.5} />
          <path d="M238 302q4 8 2 18M266 300q-2 8 2 20" fill="none" stroke="#2A2622" strokeWidth={0.6} opacity={0.7} />
          <circle cx="229" cy="310" r="7.6" fill="none" stroke="#2A2622" strokeWidth={0.5} opacity={0.35} />
          <path d="M225.4 309.6q1.2 1 2.4 0M230.2 309.6q1.2 1 2.4 0" fill="none" stroke="#2A2622" strokeWidth={0.5} opacity={0.35} />
          <path className="iwami-cloth" d={BUNDLE} fill="#3E5A7A" />
        </g>
      )}
      <Toy />
    </g>
  )
}

// ─── Chuva e amanhecer ──────────────────────────────────────────────────────────────────────────────────────────────
// Névoa que sobe da rocha molhada quando o sol bate.
const MIST = [60, 150, 240, 360, 470, 590].map((x, k) => `M${x} ${num(300 - noise(k + 2300) * 30)}c4 -6 -4 -12 0 -18c4 -6 -2 -10 2 -16`)
// Gotas na lanterna acesa: perto dela a chuva brilha.
const LIT_RAIN = Array.from({ length: 14 }, (_, k): Pt => [72 + (noise(k + 2400) - 0.5) * 96, 139 + (noise(k + 2430) - 0.5) * 90])

function Weather({ dawn, rain, lit }: Look) {
  return (
    <g>
      {rain > 0 && (
        <g fill="none" stroke="#A8BCCB" strokeWidth={0.6} strokeLinecap="round">
          {Array.from({ length: Math.ceil(rain / 3) }, (_, i) => {
            const [x, y] = [noise(i + 600) * W, SHELF + 10 + noise(i + 630) * 70]
            if (x < 230 && y < 320) return null
            return <path key={i} className="iwami-splash" d={`M${num(x - 3)} ${num(y)}l-1 -3M${num(x)} ${num(y)}v-4M${num(x + 3)} ${num(y)}l1 -3`} style={delay(i + 660, 0.9)} />
          })}
          {samples(8).map((u, i) => {
            const [x, y] = bez(GUNWALE_C, 0.05 + u * 0.9)
            return <path key={`g${i}`} className="iwami-splash" d={`M${num(x - 2)} ${num(y - 2)}l-1 -2M${num(x)} ${num(y - 2)}v-3M${num(x + 2)} ${num(y - 2)}l1 -2`} style={delay(i + 690, 0.9)} />
          })}
        </g>
      )}
      {rain > 0 && (
        <g className="iwami-rain" stroke="#A8BCCB" strokeWidth={0.7} strokeLinecap="round" opacity={0.45}>
          {Array.from({ length: rain }, (_, i) => {
            const [x, y] = [noise(i + 300) * (W + 60) - 30, noise(i + 330) * H]
            return <path key={i} d={`M${num(x)} ${num(y)}l-5 14`} style={delay(i + 360, 0.7)} />
          })}
        </g>
      )}
      {rain > 0 && lit && (
        <g className="iwami-rain" stroke="#FFD890" strokeWidth={0.8} strokeLinecap="round" opacity={0.7}>
          {LIT_RAIN.map(([x, y], i) => <path key={i} d={`M${num(x)} ${num(y)}l-3 8`} style={delay(i + 2460, 0.7)} />)}
        </g>
      )}
      {dawn && (
        <g fill="none" stroke="#F2E2D0" strokeWidth={6} strokeLinecap="round">
          {MIST.map((d, i) => <path key={i} className="iwami-mist" d={d} style={delay(i + 2500, 7)} />)}
        </g>
      )}
    </g>
  )
}

// ─── Golpes ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Raio do ataque: ziguezague do céu até o mar, com os galhos e o clarão onde cai.
const BOLT = 'M412 0L398 40L410 42L390 92L404 94L380 150'
const BOLT_FORKS = 'M398 40L384 56L388 70M392 88L374 104M404 94L420 112L416 124'
// O raio refletido no mar, quebrado pelas ondas.
const BOLT_MIRROR = 'M380 154L385 162L378 170L384 180L379 188'
// No golpe do aluno ela se debate e a cauda bate no mar atrás da volta da direita: um jorro em coroa, com as línguas
// d'água abrindo em leque (mais altas no meio), as gotas que saem das pontas e caem de volta e a espuma que corre em anel.
const SPLASH: Pt = [584, SHELF + 1]
// [x da base, controle, ponta] de cada língua: ela sobe mais em pé do que termina, e a ponta tomba para fora; cada
// ponta solta duas gotas: [ponta, deslocamento, raio].
const JET_TIPS = samples(5).map((u, i): [number, Pt, Pt] => {
  const x = SPLASH[0] + (u - 0.5) * 30
  const a = -145 + u * 110
  const len = 34 + noise(i + 210) * 16 + (1 - Math.abs(u - 0.5) * 2) * 30
  const [cx, cy] = polar(len * 0.8, a * 0.5 - 45)
  const [dx, dy] = polar(len, a)
  return [x, [x + cx, SPLASH[1] + cy], [x + dx, SPLASH[1] + dy]]
})
// O monte d'água no pé do jorro, e as línguas por cima.
const JETS = `M${SPLASH[0] - 26} ${SPLASH[1]}Q${SPLASH[0]} ${SPLASH[1] - 34} ${SPLASH[0] + 26} ${SPLASH[1]}Z${JET_TIPS.map(([x, [cx, cy], tip]) =>
  `M${num(x - 5)} ${SPLASH[1]}Q${pt([cx - 3, cy])} ${pt(tip)}Q${pt([cx + 3, cy])} ${num(x + 5)} ${SPLASH[1]}Z`).join('')}`
const SPLASH_DROPS = JET_TIPS.flatMap(([x, , tip], i) => [0, 1].map((k): [Pt, Pt, number] => [
  tip,
  [(tip[0] - x) * (0.5 + k * 0.4) + (noise(i * 2 + k + 230) - 0.5) * 14, -12 - noise(i * 2 + k + 240) * 20],
  1.2 + noise(i * 2 + k + 250) * 1.6,
]))

function Strike({ event }: { event: DragonEvent | null }) {
  if (event?.kind === 'attack') return (
    <g key={event.id}>
      <rect className="iwami-flash" width={W} height={H} fill="#E8F0FF" />
      <ellipse className="iwami-flash" cx="380" cy={HORIZON} rx="36" ry="7" fill="#F4F8FF" />
      <path className="iwami-bolt" d={BOLT} fill="none" stroke="#F4F8FF" strokeWidth={2.4} strokeLinejoin="round" />
      <path className="iwami-bolt" d={BOLT_FORKS} fill="none" stroke="#DCE6FF" strokeWidth={1.1} strokeLinejoin="round" />
      <path className="iwami-bolt" d={BOLT_MIRROR} fill="none" stroke="#C8D8F0" strokeWidth={1.4} strokeDasharray="5 2" opacity={0.7} />
    </g>
  )
  if (event?.kind === 'hit') return (
    <g key={event.id} className="iwami-spray">
      {[0, 1].map((k) => (
        <ellipse key={k} className="iwami-ring" cx={SPLASH[0]} cy={SPLASH[1] + 1} rx={16} ry={3} fill="none" stroke="#D8E4EA" strokeWidth={1.4 - k * 0.5} style={{ animationDelay: `${0.3 + k * 0.22}s` }} />
      ))}
      <path className="iwami-crown" d={JETS} fill="#B8D0DA" fillOpacity={0.85} stroke="#EEF4F6" strokeWidth={0.8} />
      <ellipse className="iwami-foam" cx={SPLASH[0]} cy={SPLASH[1]} rx={22} ry={4.5} fill="#E4EEF2" />
      {SPLASH_DROPS.map(([[x, y], [dx, dy], r], i) => (
        <circle key={i} cx={num(x)} cy={num(y)} r={num(r)} fill="#E4EEF2" style={{ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` } as CSSProperties} />
      ))}
    </g>
  )
  return null
}

export function IwamiShore({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const def = useDef()
  const dawn = s === 4
  const lit = lure || s < 2
  const look: Look = { k: lure ? 0 : s, lure, dawn, rain: lure ? RAIN[0] : RAIN[s], lit }
  return (
    <g>
      <defs>
        <linearGradient id={def.id('iwami-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SKY[look.k]} />
          <stop offset="1" stopColor={dawn ? '#E8B48E' : '#38465A'} />
        </linearGradient>
        <linearGradient id={def.id('iwami-sea')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dawn ? '#9AAAB8' : '#2C3E4A'} />
          <stop offset="1" stopColor={SEA[look.k]} />
        </linearGradient>
        <linearGradient id={def.id('iwami-shelf')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4E4A44" />
          <stop offset=".4" stopColor="#3E3B37" />
          <stop offset="1" stopColor="#2A2826" />
        </linearGradient>
        <linearGradient id={def.id('iwami-haze')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dawn ? '#E8B48E' : '#38465A'} stopOpacity={0} />
          <stop offset="1" stopColor={dawn ? '#E8B48E' : '#38465A'} stopOpacity={0.6} />
        </linearGradient>
        <linearGradient id={def.id('iwami-squall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A9AAC" stopOpacity={0.3} />
          <stop offset="1" stopColor="#8A9AAC" stopOpacity={0.06} />
        </linearGradient>
        <linearGradient id={def.id('iwami-hull')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5C4834" />
          <stop offset=".6" stopColor="#46362A" />
          <stop offset="1" stopColor="#2E241A" />
        </linearGradient>
        <linearGradient id={def.id('iwami-paper')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={lit ? '#D89A50' : '#6A5E4C'} />
          <stop offset=".45" stopColor={lit ? '#FFE6A8' : '#8A7A62'} />
          <stop offset="1" stopColor={lit ? '#E0A458' : '#6A5E4C'} />
        </linearGradient>
        <radialGradient id={def.id('iwami-warm')}>
          <stop offset="0" stopColor="#FFB860" stopOpacity={0.22} />
          <stop offset="1" stopColor="#FFB860" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('iwami-nodule')} cx=".38" cy=".32" r=".7">
          <stop offset="0" stopColor="#8A8274" />
          <stop offset=".6" stopColor="#5A544C" />
          <stop offset="1" stopColor="#36322E" />
        </radialGradient>
        <radialGradient id={def.id('iwami-lantern')}>
          <stop offset="0" stopColor="#FFE2A0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFB050" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('iwami-sun')} cy="1">
          <stop offset="0" stopColor="#FFE6B0" stopOpacity={0.95} />
          <stop offset="1" stopColor="#F2A878" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('iwami-eye')}>
          <stop offset="0" stopColor="#FFDA6A" />
          <stop offset=".5" stopColor="#E0401E" stopOpacity={0.8} />
          <stop offset="1" stopColor="#E0401E" stopOpacity={0} />
        </radialGradient>
        <filter id={def.id('iwami-blur')} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <clipPath id={def.id('iwami-under')}><rect width={W} height={HORIZON + 22} /></clipPath>
        <clipPath id={def.id('iwami-air')}><rect width={W} height={HORIZON} /></clipPath>
        <clipPath id={def.id('iwami-shelf-clip')}><path d={SHELF_PATH} /></clipPath>
      </defs>

      <Sky {...look} />
      <Headland {...look} />
      <Sea {...look} />
      <Islet {...look} />
      <UshiOni {...look} sunk={lure ? 90 : SUNK[s]} />
      <Shelf {...look} />
      <Boat {...look} />
      <Baby lure={lure} />
      <Weather {...look} />
      <Strike event={event} />
    </g>
  )
}
