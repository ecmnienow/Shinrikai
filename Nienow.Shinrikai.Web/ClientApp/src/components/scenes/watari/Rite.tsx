import type { ReactNode } from 'react'
import { blob, noise, num, samples, STILL, useDef, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { blades, depth, EDGE, EDGE_LINE, fade, glints, LAMP, lens, plumes, ring, tint, type Foul, type Tuft } from './layout'
import { Gust } from './Bank'

/*
 * O nagare kanjō na margem de cá: quatro bambus fincados na água rasa com o pano vermelho esticado pelas pontas, o
 * candeeiro que quem passa encontra aceso, o sotoba da morta e o balde com a concha. O candeeiro é a luz de tudo aqui:
 * a face virada para ele acende, e a outra fica com o azul da noite.
 */

const BANK = `M0 224${EDGE_LINE}L262 332H0Z`
const edgeY = (x: number) => {
  const k = Math.max(1, EDGE.findIndex(([ex]) => ex >= x))
  const [[x0, y0], [x1, y1]] = [EDGE[k - 1], EDGE[k]]
  return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)
}

// Seixos da beira: os de perto maiores; molhados junto da água.
const PEBBLES = Array.from({ length: 230 }, (_, k): [number, number, number] => {
  const x = noise(k + 3100) ** 1.2 * 250
  const top = edgeY(x) + 2
  const y = top + noise(k + 3400) * (334 - top)
  return [x, y, pick(k + 3700, 1.8, 5.6) * depth(y)]
}).sort((a, b) => a[1] - b[1])
const TONES = ['#3A4349', '#2A3238', '#4A4E4E']
const pebbles = (tone: number) => PEBBLES.filter((_, k) => k % 3 === tone).map(([x, y, r]) => blob([x, y], r, r * 0.6, x * 3, 0.34)).join('')
const PEBBLE_SHADE = PEBBLES.map(([x, y, r]) => blob([x - 0.6, y + r * 0.34], r * 1.12, r * 0.6, x * 3, 0.34)).join('')
// Calota acesa de cada seixo: do candeeiro perto dele, do céu no resto. Os encharcados são os que o rio alcança.
const byLamp = ([x, y]: [number, number, number]) => Math.hypot(x - LAMP[0], (y - 290) * 1.6) < 118
const caps = (warm: boolean) => PEBBLES.filter((p) => byLamp(p) === warm).map(([x, y, r]) => blob([x + r * (warm ? 0.2 : -0.16), y - r * 0.24], r * 0.62, r * 0.27, x * 5, 0.4)).join('')
const SOAKED = PEBBLES.filter(([x, y]) => y - edgeY(x) < 11).map(([x, y, r]) => blob([x, y], r * 1.05, r * 0.62, x * 3, 0.34)).join('')

// Bambus: pé na água, ponta e grossura. Os de trás são os dois primeiros.
const POLES: [Pt, Pt, number][] = [[[86, 262], [82, 190], 2.6], [[184, 275], [188, 197], 2.9], [[61, 282], [56, 203], 3.1], [[170, 292], [175, 216], 3.5]]
const pole = ([[x0, y0], [x1, y1], w]: (typeof POLES)[number]) => {
  const nodes = [0.18, 0.4, 0.62, 0.83].map((t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t])
  const h = w / 2
  return {
    body: `M${num(x0 - h)} ${y0}L${num(x1 - h * 0.8)} ${y1}L${num(x1 + h * 0.7)} ${num(y1 - 1.6)}L${num(x0 + h)} ${y0}Z`,
    lit: `M${num(x0 + h * 0.55)} ${y0}L${num(x1 + h * 0.4)} ${y1}`,
    cold: `M${num(x0 - h * 0.6)} ${y0}L${num(x1 - h * 0.5)} ${y1}`,
    nodes: nodes.map(([x, y]) => `M${num(x - h - 0.4)} ${num(y)}q${num(h)} 1.1 ${num(w + 0.8)} 0`).join(''),
  }
}
const [BACK_POLES, FRONT_POLES] = [POLES.slice(0, 2), POLES.slice(2)]

const Poles = ({ list }: { list: typeof POLES }) => {
  const def = useDef()
  const art = list.map(pole)
  return (
    <g fill="none">
      <path d={list.map(([[x, y], , w]) => lens(x - w * 2.4, y, w * 6, 1.6)).join('')} fill="#05090C" opacity={0.6} />
      <path d={art.map((p) => p.body).join('')} fill={def.url('rite-bamboo')} />
      <path d={art.map((p) => p.cold).join('')} stroke="#7F96A4" strokeWidth={0.5} opacity={0.6} />
      <path d={art.map((p) => p.lit).join('')} stroke="#F2C480" strokeWidth={0.8} opacity={0.85} />
      <path d={art.map((p) => p.nodes).join('')} stroke="#1B1810" strokeWidth={0.9} />
      <path d={art.map((p) => p.nodes).join('')} stroke="#E0C490" strokeWidth={0.4} opacity={0.6} transform="translate(0 .9)" />
      <path d={list.map(([[x, y], , w]) => ring(x + 1, y + 0.4, w * 1.7) + ring(x + 2.4, y + 0.6, w * 3)).join('')} stroke="#C9D6DC" strokeWidth={0.5} opacity={0.5} />
    </g>
  )
}

// O pano visto um pouco de cima: preso pelas quatro pontas, faz barriga no meio com o peso da água.
const CLOTH = 'M85 228C112 236.5 150 239.5 187 233C181 243 176 254 172 264C140 273.5 96 270.5 59 252C68 244 77 236 85 228Z'
const BELLY = 'M59 252C70 268 94 281.5 118 281.5C142 281.5 162 274.5 172 264C140 273.5 96 270.5 59 252Z'
// Pregas que nascem em cada amarra e morrem na barriga; o lado de lá de cada uma pega a luz.
const CREASES = 'M85 228C94 237 106 247 121 254C105 251 92 241 85 228ZM85 228C100 236 118 242 134 247C116 246 98 240 85 228ZM59 252C74 252 92 254 107 258C90 259 72 257 59 252ZM59 252C70 258 86 264 104 266.5C86 267 70 261 59 252ZM187 233C173 243 156 250 137 254C154 246 171 239 187 233ZM187 233C178 246 164 256 146 261C160 252 174 242 187 233ZM172 264C160 262 146 261 132 263C146 257.5 160 258.5 172 264Z'
const RIDGES = 'M86.5 228.5C97 237 109 245.5 123 252M87 228.5C102 236 119 240.5 135 245M61 251.5C76 250.5 93 252.5 108 256M62 253.5C74 259 88 263 104 265M185 234C171 243 156 248.5 139 252.5M185.5 235C176 246 163 254.5 147 259.5M170 263.5C158 261 146 259.8 134 261.5'
// Dois panos estreitos emendados no meio, como sai do tear, e a bainha costurada em volta.
const SEAM = 'M136 237.8C133 247 125 258 114 269.8'
const STITCH = 'M88 231C114 238.5 150 241.5 183 235.8M64 252.5C98 268 140 270.5 170 261.8M182 236C177 245 173 253 170 261.5M87 230.5C80 237 72 244.5 64 251.5'
const STAINS = [[120, 257, 25, 6.4, 3], [98, 244, 8, 3, 17], [152, 249, 10, 3.4, 29], [134, 266, 13, 2.8, 41], [78, 251, 6, 2.2, 53], [168, 243, 6, 2.2, 61], [112, 240, 5, 1.6, 71]].map(([x, y, rx, ry, seed]) => blob([x, y], rx, ry, seed, 0.75)).join('')
// Onde a barriga pinga: x, y do pano e a linha d'água embaixo.
const DRIPS: [number, number, number][] = [[90, 275, 287], [117.5, 283, 291], [149, 277, 293]]

const COLOR = ['#C01622', '#AE1822', '#BC525A', '#D8A09E', '#DDCDC2', '#F7F4EE']
const COLOR_DARK = ['#5A0811', '#520A13', '#6C2F37', '#84595E', '#827670', '#A9B2BC']

/** As estacas cedem da base para cima e levam o pano e o candeeiro com elas, presos nas amarras. */
const Give = ({ children }: { children: ReactNode }) => (
  <g transform="translate(0 282)">
    {!STILL && <animateTransform data-on="attack" attributeName="transform" type="skewX" additive="sum" values="0;8;3.5;6.5;-1.6;0" keyTimes="0;.2;.42;.6;.8;1" dur="2s" begin="indefinite" />}
    {!STILL && <animateTransform data-on="hit" attributeName="transform" type="skewX" additive="sum" values="0;-7;3.6;-1.6;0" keyTimes="0;.16;.42;.7;1" dur="1.1s" begin="indefinite" />}
    <g transform="translate(0 -282)">{children}</g>
  </g>
)

function Cloth({ step, foul, censored }: { step: number; foul: Foul; censored: boolean }) {
  const def = useDef()
  const wet = censored || step === 0 || step === 5 ? '#B8CBD8' : foul.bright
  return (
    <g>
      <g transform="translate(0 246)">
        {!STILL && ['hit', 'attack'].map((kind) => (
          <animateTransform key={kind} data-on={kind} attributeName="transform" type="scale" additive="sum" values={kind === 'hit' ? '1 1;1 1.2;1 .88;1 1.07;1 1' : '1 1;1 .74;1 1.08;1 .84;1 1'} keyTimes="0;.2;.45;.7;1" dur={kind === 'hit' ? '1.1s' : '2s'} begin="indefinite" />
        ))}
        <g transform="translate(0 -246)">
          <path d={BELLY} style={{ fill: COLOR_DARK[step], transition: 'fill 2.6s ease' }} />
          <path d={BELLY} fill={def.url('rite-belly')} />
          <path d={CLOTH} fill={def.url('rite-cloth')} />
          <path d={CLOTH} fill={def.url('rite-sag')} />
          {/* Nódoas: o miolo ralo e a borda que secou mais escura. */}
          <g fill={censored ? '#A84A54' : '#7A0F1A'} stroke={censored ? '#8A3440' : '#4E0710'} style={fade([0, 0.35, 0.65, 0.8, 0.75, 0][step], 2.6)}>
            <path d={STAINS} fillOpacity={0.55} strokeWidth={0.7} strokeOpacity={0.7} />
          </g>
          <path d={CREASES} fill="#10050A" opacity={0.36} />
          <path d={CLOTH} fill={def.url('rite-cloth-lamp')} />
          <path d={RIDGES} fill="none" stroke="#FFE2C0" strokeWidth={0.7} strokeLinecap="round" opacity={0.42} />
          <path d={SEAM} fill="none" stroke="#1A060A" strokeWidth={0.7} opacity={0.55} />
          <path d={SEAM} fill="none" stroke="#FFE2C0" strokeWidth={0.4} opacity={0.5} transform="translate(.7 0)" />
          <path d={STITCH} fill="none" stroke="#1A060A" strokeWidth={0.4} strokeDasharray="1.6 1.4" opacity={0.6} />
          {/* A poça que se junta na barriga, com a luz do candeeiro em cima. */}
          <path d={blob([120, 257.5], 20, 4, 8, 0.35)} style={{ fill: step === 5 ? '#8FA6B6' : censored ? '#6A4A50' : '#3E050C', transition: 'fill 2.6s ease' }} opacity={0.6} />
          <path d="M112 255.5C119 253.8 130 253.8 137 255.6C130 255.2 119 255.2 112 255.5ZM127 259.5C131 259.3 134 258.7 136.5 257.9" fill="#FFE6BE" stroke="#FFE6BE" strokeWidth={0.4} opacity={0.7} />
          <path d="M59 252C96 270.5 140 273.5 172 264" fill="none" stroke="#FFD6A6" strokeWidth={0.8} opacity={0.55} />
          <path d="M85 228C112 236.5 150 239.5 187 233" fill="none" stroke="#FFD6A6" strokeWidth={0.5} opacity={0.4} />
          {/* O que escorre do fundo da barriga até a água, grosso enquanto o pano está carregado. */}
          {!censored && (
            <g style={fade([0, 0.6, 1, 1, 0, 0][step], 2.6)}>
              <path d="M113 281C115.5 282 116 284 115.7 287L115 292H121L120.3 287C120 284 120.5 282 123 281Z" fill={foul.bright} />
              <path d="M117.3 282.5L117 291" stroke={foul.sheen} strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
              <path d={ring(118, 291.5, 6) + ring(118, 291.8, 10)} fill="none" stroke={foul.edge} strokeWidth={0.9} opacity={0.8} />
            </g>
          )}
          {/* Fiapos escorridos da barra. */}
          <g style={fade([0.25, 1, 1, 0.8, 0.55, 0.15][step])} fill={wet}>
            {[[84, 271, 5], [97, 277.5, 7], [106, 280, 8], [132, 280.6, 7], [143, 278.4, 9], [156, 273.6, 5]].map(([x, y, h]) => (
              <path key={x} d={`M${x - 0.7} ${y - 1}L${x - 0.3} ${y + h * 0.6}C${x - 1.2} ${y + h} ${x + 1.2} ${y + h} ${x + 0.3} ${y + h * 0.6}L${x + 0.7} ${y - 1}Z`} />
            ))}
          </g>
          {/* Amarras de palha nas quatro pontas. */}
          {[[85, 228, -1], [59, 252, -1], [187, 233, 1], [172, 264, 1]].map(([x, y, side]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${side} 1)`}>
              <path d="M-3.5 1.5C-3.5 -2 0 -3.5 2.5 -2C4 0 3 2.8 0.5 3.2C2 5 2.5 7 1.5 9L-0.5 4C-2 6 -3 7 -5 7.5L-2.5 3Z" style={{ fill: COLOR[step], transition: 'fill 2.6s ease' }} />
              <path d="M-3.5 1.5C-1.5 0.5 1.5 0.5 3 1.5M0.5 3.2C2 5 2.5 7 1.5 9L-0.5 4" fill="none" stroke="#14060A" strokeWidth={0.6} opacity={0.6} />
              <path d="M-2.8 -1.8L2.6 0.8M-2.8 0L2.2 2.3" stroke="#D8C08A" strokeWidth={0.7} strokeLinecap="round" />
            </g>
          ))}
        </g>
      </g>
      <g fill={wet} style={fade([0.6, 1, 1, 0.9, 0.7, 0.4][step])}>
        <path d={DRIPS.map(([x, y]) => `M${x} ${y - 2}C${x + 1.5} ${y + 1} ${x + 1.4} ${y + 3} ${x} ${y + 3}C${x - 1.4} ${y + 3} ${x - 1.5} ${y + 1} ${x} ${y - 2}Z`).join('')}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;0 1;0 11" keyTimes="0;.4;1" dur=".95s" calcMode="spline" keySplines="0 0 1 1;.5 0 1 .6" repeatCount="indefinite" />}
        </path>
        <path d={DRIPS.map(([x, , floor], k) => ring(x, floor + 1, 5 + k)).join('')} fill="none" stroke={wet} strokeWidth={0.7} opacity={0.6} />
      </g>
    </g>
  )
}

/** Respingo do golpe: a água salta do pano para o lado dela, na cor do que ele ainda guarda. */
const SPLASH = Array.from({ length: 26 }, (_, k): [number, number, number] => [pick(k + 4100, 86, 172), pick(k + 4130, 248, 268), pick(k + 4160, 0.8, 2.2)])
const Splash = ({ color }: { color: string }) => !STILL && (
  <g opacity={0} fill={color}>
    <animate data-on="hit" attributeName="opacity" values="0;1;1;0" keyTimes="0;.06;.6;1" dur=".9s" begin="indefinite" />
    {[0, 1].map((g) => (
      <path key={g} d={SPLASH.filter((_, k) => k % 2 === g).map(([x, y, r]) => `M${num(x)} ${num(y - r * 2.2)}q${num(r * 1.7)} ${num(r * 3)} 0 ${num(r * 3.4)}q${num(-r * 1.7)} ${num(-r * 0.4)} 0 ${num(-r * 3.4)}Z`).join('')}>
        <animateTransform data-on="hit" attributeName="transform" type="translate" values={`0 0;${g ? 14 : -6} ${g ? -26 : -18};${g ? 26 : -10} 22`} keyTimes="0;.4;1" calcMode="spline" keySplines=".1 .7 .5 1;.5 0 .9 .6" dur=".9s" begin="indefinite" />
      </path>
    ))}
    <path d={[104, 128, 152].map((x) => ring(x, 291, 12)).join('')} fill="none" stroke={color} strokeWidth={1.2} />
  </g>
)

/** Candeeiro de papel: caixa de ripas de bambu pendurada na vara da estaca de trás, a única luz quente do vau. */
const Lamp = () => {
  const def = useDef()
  const [x, y] = LAMP
  return (
    <g>
      <path d={`M186 203C194 199 201 199 ${x + 1} 202`} fill="none" stroke="#4A3C26" strokeWidth={2} strokeLinecap="round" />
      <path d={`M186 202.5C194 198.5 201 198.5 ${x + 1} 201.5`} fill="none" stroke="#D8AE70" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M184 206L191 201M185.5 200L190 206" stroke="#B89A62" strokeWidth={0.9} />
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values={`-2.6 ${x} 202;3 ${x} 202;-2.6 ${x} 202`} dur="4.2s" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" keyTimes="0;.5;1" repeatCount="indefinite" />}
        <Gust x={x} y={202} deg={34} dur={2.2} />
        <circle cx={x} cy={y} r={34} fill={def.url('rite-halo')} />
        <path d={`M${x} 202V208M${x - 5} 210L${x} 207L${x + 5} 210`} fill="none" stroke="#2A2116" strokeWidth={0.8} />
        <path d={`M${x - 8} 211L${x - 5.6} 208.6H${x + 5.6}L${x + 8} 211Z`} fill="#2A2116" />
        <path d={`M${x - 7} 211H${x + 7}L${x + 6.2} 232H${x - 6.2}Z`} fill={def.url('rite-paper')} />
        <ellipse cx={x} cy={y + 3} rx={4} ry={6.5} fill="#FFFBE8" opacity={0.85} />
        <path d={`M${x - 7} 211L${x - 6.2} 232M${x + 7} 211L${x + 6.2} 232M${x} 211V232M${x - 6.8} 217.5H${x + 6.8}M${x - 6.5} 225H${x + 6.5}`} stroke="#5A3C1C" strokeWidth={0.8} />
        <path d={`M${x - 7.4} 232H${x + 7.4}L${x + 6.4} 234.4H${x - 6.4}Z`} fill="#2A2116" />
      </g>
    </g>
  )
}

/** Clarão do candeeiro sobre a beira, a água e a susuki; treme de leve com a chama. */
const Glow = () => {
  const def = useDef()
  return (
    <g>
      {!STILL && <animate attributeName="opacity" values="1;.86;.97;.82;1" dur="3.7s" repeatCount="indefinite" />}
      <circle cx={LAMP[0]} cy={LAMP[1]} r={150} fill={def.url('rite-glow')} />
    </g>
  )
}

// Nome póstumo do sotoba, comido pela chuva: sobram pedaços dos traços.
const POSTHUMOUS = ['為', '産', '死', '信', '女', '菩', '提']
const SOTOBA = 'M20 296L17.4 172L16 168L17.6 164L15.8 160L18 156L16.6 152L22 144L27.4 152L26 156L28.2 160L26.4 164L28 168L26.6 172L29 296Z'

const NEAR: Tuft[] = [[4, 236, 1.05, 11, 5, -0.35, 311], [34, 240, 0.74, 10, 4, -0.35, 337]]
const nearArt = NEAR.map(plumes)

export function Rite({ step, foul, censored }: { step: number; foul: Foul; censored: boolean }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('rite-bank')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#10161A" />
          <stop offset=".6" stopColor="#1B2022" />
          <stop offset="1" stopColor="#2C2720" />
        </linearGradient>
        <linearGradient id={def.id('rite-bamboo')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2E3634" />
          <stop offset=".45" stopColor="#6A6040" />
          <stop offset="1" stopColor="#B08A4E" />
        </linearGradient>
        <linearGradient id={def.id('rite-cloth')} x1="0" y1=".2" x2="1" y2="0">
          <stop offset="0" style={tint(COLOR_DARK[step])} />
          <stop offset=".55" style={tint(COLOR[step])} />
          <stop offset="1" style={tint(COLOR[step])} />
        </linearGradient>
        <radialGradient id={def.id('rite-sag')} cx=".48" cy=".72" r=".52">
          <stop offset="0" stopColor="#12040A" stopOpacity={0.5} />
          <stop offset=".6" stopColor="#12040A" stopOpacity={0.18} />
          <stop offset="1" stopColor="#12040A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('rite-belly')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0A0508" stopOpacity={0.55} />
          <stop offset=".6" stopColor="#0A0508" stopOpacity={0.3} />
          <stop offset="1" stopColor="#FFB060" stopOpacity={0.3} />
        </linearGradient>
        <radialGradient id={def.id('rite-cloth-lamp')} cx={198} cy={228} r={96} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFC27A" stopOpacity={0.62} />
          <stop offset=".5" stopColor="#FF9A50" stopOpacity={0.2} />
          <stop offset="1" stopColor="#0A1018" stopOpacity={0.25} />
        </radialGradient>
        <radialGradient id={def.id('rite-paper')} cy=".56" r=".72">
          <stop offset="0" stopColor="#FFF4CE" />
          <stop offset=".5" stopColor="#FFCB74" />
          <stop offset="1" stopColor="#C9702E" />
        </radialGradient>
        <radialGradient id={def.id('rite-glow')}>
          <stop offset="0" stopColor="#FFB45E" stopOpacity={0.5} />
          <stop offset=".3" stopColor="#F28E3E" stopOpacity={0.2} />
          <stop offset="1" stopColor="#D86A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('rite-halo')}>
          <stop offset="0" stopColor="#FFE9B8" stopOpacity={0.8} />
          <stop offset="1" stopColor="#FFB45E" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('rite-wood')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3A4146" />
          <stop offset=".6" stopColor="#6A665C" />
          <stop offset="1" stopColor="#A08A66" />
        </linearGradient>
        <linearGradient id={def.id('rite-blade')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2C3630" />
          <stop offset="1" stopColor="#8A7A4C" />
        </linearGradient>
        <linearGradient id={def.id('rite-stave')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1E2326" />
          <stop offset=".5" stopColor="#5E4C34" />
          <stop offset=".9" stopColor="#B88C54" />
          <stop offset="1" stopColor="#6A5030" />
        </linearGradient>
      </defs>

      <path d={BANK} fill={def.url('rite-bank')} />
      <path d={PEBBLE_SHADE} fill="#05080A" opacity={0.7} />
      {TONES.map((c, k) => <path key={c} d={pebbles(k)} fill={c} />)}
      <path d={SOAKED} fill={foul.stain} style={fade([0, 0.15, 0.5, 0.8, 0.95, 0][step])} />
      <path d={caps(false)} fill="#9FB4C2" opacity={0.28} />
      <path d={caps(true)} fill="#F0AE68" opacity={0.42} />
      {/* Beira molhada: a película escura, a espuma e o que o rio deixa agarrado nela. */}
      <path d={`M0 224${EDGE_LINE}`} fill="none" stroke="#05090C" strokeWidth={4} opacity={0.5} />
      <path d={`M0 224${EDGE_LINE}`} fill="none" stroke={foul.thread} strokeWidth={3} style={fade([0, 0.2, 0.5, 0.8, 0.9, 0][step])} />
      <path d={`M0 224${EDGE_LINE}`} fill="none" stroke={foul.sheen} strokeWidth={0.9} strokeDasharray="14 5 30 9" style={fade([0, 0.1, 0.3, 0.55, 0.75, 0][step])} />
      <path d={`M0 224${EDGE_LINE}`} fill="none" stroke="#C2D2DA" strokeWidth={0.8} strokeDasharray="22 7 9 5" style={fade([0.6, 0.5, 0.3, 0, 0, 0.7][step])} />

      {NEAR.map((t, k) => (
        <g key={t[0]}>
          <Gust x={t[0]} y={t[1]} deg={-15} />
          <path d={blades(t)} fill={def.url('rite-blade')} />
          <path d={nearArt[k].stems} fill="none" stroke="#7E744E" strokeWidth={0.8} />
          <path d={nearArt[k].silk} fill="none" stroke="#A89C80" strokeWidth={2.4} strokeLinecap="round" opacity={0.5} />
          <path d={nearArt[k].silk} fill="none" stroke="#F0DDB6" strokeWidth={0.7} strokeLinecap="round" opacity={0.85} />
          <path d={nearArt[k].hairs} fill="none" stroke="#FFF0D0" strokeWidth={0.45} strokeLinecap="round" opacity={0.75} />
        </g>
      ))}

      <g transform="rotate(-2.4 24 296)">
        <ellipse cx={22} cy={297} rx={11} ry={2.6} fill="#05080A" opacity={0.7} />
        <path d={SOTOBA} fill={def.url('rite-wood')} />
        <path d="M27.4 152L26 156L28.2 160L26.4 164L28 168L26.6 172L29 296" fill="none" stroke="#F0BE7C" strokeWidth={0.7} opacity={0.8} />
        <path d="M20 176V290M23.5 174V200M25.5 210V286M22 226V262M18.8 200V230" stroke="#1E2222" strokeWidth={0.4} opacity={0.7} />
        <g fontFamily="'Yu Mincho','Hiragino Mincho ProN','Noto Serif JP',serif" fontSize={8.5} textAnchor="middle" fill="#14110E">
          {POSTHUMOUS.map((c, k) => <text key={c} x={22.5 + k * 0.1} y={185 + k * 11.5} opacity={pick(k + 4300, 0.3, 0.8)}>{c}</text>)}
        </g>
        <path d={samples(26).map((_, k) => `M${num(pick(k + 4400, 17.5, 25))} ${num(pick(k + 4430, 178, 262))}l${num(pick(k + 4460, 1, 4))} ${num(pick(k + 4490, -0.6, 1.4))}`).join('')} stroke="#6E6A60" strokeWidth={0.7} />
      </g>

      {/* Reflexo do pano na água rasa, da cor que ele tiver. */}
      <path d={glints(118, 58, 283, 304, 16, 4500)} style={{ fill: COLOR[step], transition: 'fill 2.6s ease' }} opacity={0.4} />
      <Give>
        <Poles list={BACK_POLES} />
        <Cloth step={step} foul={foul} censored={censored} />
        <Poles list={FRONT_POLES} />
      </Give>
      <Splash color={censored || step === 0 ? '#CFDDE6' : foul.bright} />

      {/* O balde de quem passa e a concha de cabo comprido atravessada nele. */}
      <g>
        <ellipse cx={48} cy={318} rx={24} ry={5} fill="#04070A" opacity={0.7} />
        <path d="M31 294L34.5 317C40 321 57 321 62 317L65.5 294Z" fill={def.url('rite-stave')} />
        <path d="M36 296L38.5 319M41.5 297L43 320M47.5 298V320.5M53.5 297.5L52.5 320.5M59.5 296.5L57.5 319" stroke="#15120E" strokeWidth={0.6} opacity={0.8} />
        <path d="M32 301C40 305.5 57 305.5 64.5 301M33.8 312.5C41 316.5 56 316.5 62.6 312.5" fill="none" stroke="#1A1610" strokeWidth={2.6} />
        <path d="M32 300.4C40 304.9 57 304.9 64.5 300.4M33.8 311.9C41 315.9 56 315.9 62.6 311.9" fill="none" stroke="#C09A5C" strokeWidth={0.9} />
        <ellipse cx={48.2} cy={294} rx={17.3} ry={4.6} fill="#4A3C2A" />
        <ellipse cx={48.2} cy={294.6} rx={15.2} ry={3.6} fill="#0C151C" />
        <path d="M38 295C44 297 55 296.8 60 294.8C55 295.6 45 295.8 38 295Z" fill="#F0B870" opacity={0.75} />
        <path d="M31 293C37 288.5 59 288.5 65.4 293" fill="none" stroke="#D8AC6C" strokeWidth={0.7} opacity={0.7} />
        <path d="M44 291L132 314.5" stroke="#0A0B0A" strokeWidth={3.4} strokeLinecap="round" opacity={0.5} transform="translate(1 3)" />
        <path d="M44 291L132 313" stroke="#6E5A34" strokeWidth={2} strokeLinecap="round" />
        <path d="M44 290.4L132 312.4" stroke="#F0C27E" strokeWidth={0.6} strokeLinecap="round" />
        <path d="M66 296v1.8M88 301.4v1.8M110 307v1.8" stroke="#2A2214" strokeWidth={0.8} />
        <path d="M34.5 284.5L36 294C39 296.5 45 296 47 293.5L47.8 285Z" fill={def.url('rite-stave')} />
        <ellipse cx={41.2} cy={284.7} rx={6.7} ry={2} fill="#241C12" stroke="#C89C5E" strokeWidth={0.5} />
      </g>

      <Glow />
      <Give><Lamp /></Give>
    </g>
  )
}
