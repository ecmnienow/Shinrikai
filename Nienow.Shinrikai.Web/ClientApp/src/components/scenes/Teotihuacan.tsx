import type { CSSProperties } from 'react'
import { blob, noise, num, pt, samples, STILL, useDef, type Pt } from '../battle/art'
import { Layer } from './Graveyard'

/**
 * Teotihuacan ao entardecer, vista da Calzada de los Muertos, por onde caminha o dragão do vento (lenda em lore.ts).
 * Ao fundo o Cerro Gordo, a Pirámide de la Luna diante dele e a grande Pirámide del Sol, em degraus de talud; no meio,
 * as plataformas de talud-tablero que ladeiam a calçada, com restos do reboco vermelho, e os pirules de folhagem
 * caída; mais perto, magueys (um com o quiote florido), nopais com tunas, capim e pedras; na frente, a terra seca.
 * O vento cresce com o dano: nuvens correndo, capim deitado, poeira e folhas voando, redemoinhos de poeira, e por fim
 * as nuvens de chuva fechando o céu e a chuva começando de lado. Derrotado, o vento acaba e a chuva cai mansa e
 * reta. Calmo (calm, a isca da estátua), é o fim de tarde parado, e o pedestal (plinth) de talud-tablero fica sob a
 * estátua, com a serpente emplumada entalhada. As camadas correm em parallax (Layer).
 */
const W = 680
const HORIZON = 236
const vars = (v: Record<string, string | number>) => v as CSSProperties

// Céu por clima: limpo, ventando, nuvens juntando, tempestade, chuva mansa (o primeiro é o da calma).
const SKY = [['#2B4E86', '#E9A86A', '#F7D59A'], ['#2A4A80', '#D9986A', '#EFC48E'], ['#2C3F66', '#8E7A78', '#C0A486'], ['#1E2A40', '#4E5868', '#7C8088'], ['#27303C', '#5A6470', '#88909A']]
const CLOUDS = [3, 5, 7, 10, 10]
const DUST = [10, 16, 24, 32, 0]
const DEVILS = [0, 1, 1, 2, 0]
const RAIN = [0, 0, 0, 40, 60]
// Quanto o capim e as árvores deitam no vento (graus) e quão rápido correm as nuvens (s para cruzar a tela).
const BEND = [6, 10, 14, 18, 2]
const DRIFT = [90, 60, 40, 26, 120]

/* ------------------------------------------------------------- Fundo: Cerro Gordo e pirâmides ------------------------------------------------------------- */

const CERRO = `M-20 ${HORIZON}C10 200 40 176 80 160C110 148 130 138 160 136C196 134 220 150 250 168C280 186 300 206 330 ${HORIZON}Z`
const CERRO_RIDGES = 'M60 196C80 180 104 166 130 156M150 150C162 170 168 190 176 214M200 148C214 166 236 186 252 210M104 176C118 190 126 206 132 226'

// Pirâmide em degraus de talud: base (x, largura), altura e quantos corpos; cada um recua e o último leva o templo.
const stepped = (x: number, w: number, h: number, tiers: number) => {
  const dh = h / tiers
  const pts: Pt[] = []
  for (let k = 0; k < tiers; k++) {
    const inset = (w / 2) * (k / tiers) * 0.82
    const lean = dh * 0.32
    pts.push([x - w / 2 + inset, HORIZON - k * dh], [x - w / 2 + inset + lean, HORIZON - (k + 1) * dh + 1.5])
  }
  const left = pts.map(pt).join('L')
  const right = pts.map(([px, py]) => pt([2 * x - px, py])).reverse().join('L')
  return {
    body: `M${left}L${right}Z`,
    // Face do sol (à direita) e as linhas dos degraus.
    lit: `M${pt([x, HORIZON])}L${pts.map(([px, py]) => pt([2 * x - px, py])).join('L')}L${pt([x, HORIZON - h + 1.5])}Z`,
    steps: pts.filter((_, k) => k % 2 === 1).map(([px, py]) => `M${num(px)} ${num(py)}H${num(2 * x - px)}`).join(''),
    top: [x, HORIZON - h] as Pt,
  }
}
const SUN_PYRAMID = stepped(470, 230, 84, 5)
const MOON_PYRAMID = stepped(160, 130, 58, 4)

function FarLayer({ haze }: { haze: string }) {
  return (
    <g>
      <path d={CERRO} fill="#5B6478" />
      <path d={CERRO_RIDGES} fill="none" stroke="#3E4658" strokeWidth={1.2} opacity={0.6} />
      {[MOON_PYRAMID, SUN_PYRAMID].map((p, k) => (
        <g key={k}>
          <path d={p.body} fill="#6A6470" />
          <path d={p.lit} fill="#C88E66" opacity={0.35} />
          <path d={p.steps} fill="none" stroke="#3E3A44" strokeWidth={0.8} opacity={0.6} />
          {/* A escadaria central, subindo pela frente, e o que restou do templo no alto. */}
          <path d={`M${num(p.top[0] - 6)} ${HORIZON}L${num(p.top[0] - 3)} ${num(p.top[1] + 2)}H${num(p.top[0] + 3)}L${num(p.top[0] + 6)} ${HORIZON}Z`} fill="#8A7E80" opacity={0.7} />
          <path d={samples(12).slice(1).map((u) => `M${num(p.top[0] - 6 + u * 3)} ${num(HORIZON - u * (HORIZON - p.top[1]))}h${num(12 - u * 6)}`).join('')} stroke="#4A4450" strokeWidth={0.5} opacity={0.6} />
          <rect x={p.top[0] - 12} y={p.top[1] - 5} width={24} height={5} fill="#5E5864" />
        </g>
      ))}
      <rect y={HORIZON - 40} width={W} height={40} fill={haze} opacity={0.35} />
    </g>
  )
}

/* ------------------------------------------------------------- Meio: plataformas e pirules ------------------------------------------------------------- */

const MID = 262
// Plataforma de talud-tablero: (x, largura, altura); dois corpos com a escada no meio.
const PLATFORMS: [number, number, number][] = [[40, 90, 30], [180, 110, 36], [330, 80, 26], [470, 120, 40], [620, 90, 30]]
const platform = ([x, w, h]: number[]) => {
  const talud = h * 0.35
  const tab = h * 0.65
  const lean = talud * 0.5
  return {
    talud: `M${x - w / 2} ${MID}L${x - w / 2 + lean} ${MID - talud}H${x + w / 2 - lean}L${x + w / 2} ${MID}Z`,
    tablero: `M${x - w / 2 + lean - 2} ${MID - talud}V${MID - talud - tab}H${x + w / 2 - lean + 2}V${MID - talud}Z`,
    inset: `M${x - w / 2 + lean + 3} ${MID - talud - 3}V${MID - talud - tab + 3}H${x + w / 2 - lean - 3}V${MID - talud - 3}Z`,
    stair: `M${x - 7} ${MID}L${x - 5} ${MID - h}H${x + 5}L${x + 7} ${MID}Z`,
    treads: samples(8).slice(1, -1).map((u) => `M${num(x - 7 + u * 2)} ${num(MID - u * h)}H${num(x + 7 - u * 2)}`).join(''),
  }
}
const PIRULES: [number, number][] = [[110, 1], [268, 0.85], [408, 1.1], [560, 0.9]]

// Pirul (pimenteira-do-peru): tronco torto e a copa de ramos compridos caindo, que balançam no vento.
function Pirul({ x, k, i }: { x: number; k: number; i: number }) {
  const top: Pt = [x + 4 * k, MID - 46 * k]
  return (
    <g>
      <path d={`M${x - 2.5 * k} ${MID}C${x - 2 * k} ${MID - 20 * k} ${x + 6 * k} ${MID - 28 * k} ${pt(top)}M${x} ${MID - 22 * k}Q${x - 10 * k} ${MID - 32 * k} ${x - 16 * k} ${MID - 36 * k}`} fill="none" stroke="#3A2E26" strokeWidth={3 * k} strokeLinecap="round" />
      <g className="teo-sway" style={vars({ '--i': i, transformOrigin: `${num(top[0])}px ${num(top[1])}px` })}>
        {samples(9).map((u, j) => {
          const a = -150 + u * 120
          const r = (20 + noise(i * 20 + j) * 10) * k
          const [ex, ey] = [top[0] + Math.cos((a * Math.PI) / 180) * r, top[1] + Math.sin((a * Math.PI) / 180) * r * 0.6]
          return (
            <g key={j}>
              <path d={blob([ex, ey], 11 * k, 7 * k, i * 40 + j, 0.5)} fill={j % 2 ? '#4E6A44' : '#5C7A4E'} />
              <path d={`M${num(ex - 8 * k)} ${num(ey)}q${num(2 * k)} ${num(10 * k)} ${num(3 * k)} ${num(18 * k)}M${num(ex)} ${num(ey + 2)}q${num(2 * k)} ${num(10 * k)} ${num(2 * k)} ${num(20 * k)}M${num(ex + 7 * k)} ${num(ey)}q${num(2 * k)} ${num(8 * k)} ${num(3 * k)} ${num(15 * k)}`} fill="none" stroke="#5C7A4E" strokeWidth={1.4 * k} strokeLinecap="round" />
            </g>
          )
        })}
      </g>
    </g>
  )
}

function MidLayer() {
  return (
    <g>
      <path d={`M0 ${MID}H${W}V${MID + 6}H0Z`} fill="#6E5C48" />
      {PLATFORMS.map((p, k) => {
        const f = platform(p)
        return (
          <g key={k}>
            <path d={f.talud} fill="#8A7458" stroke="#4A3C2E" strokeWidth={0.6} />
            <path d={f.tablero} fill="#7A6650" stroke="#4A3C2E" strokeWidth={0.6} />
            <path d={f.inset} fill="#5E4E3C" />
            {/* Restos do reboco vermelho no painel do tablero. */}
            <path d={f.inset} fill="#9A4A3A" opacity={0.3 + noise(k + 2100) * 0.2} />
            <path d={f.stair} fill="#9A8466" stroke="#4A3C2E" strokeWidth={0.5} />
            <path d={f.treads} stroke="#5A4A38" strokeWidth={0.6} />
          </g>
        )
      })}
      {PIRULES.map(([x, k], i) => <Pirul key={i} x={x} k={k} i={i} />)}
    </g>
  )
}

/* ------------------------------------------------------------- Perto: magueys, nopais, capim ------------------------------------------------------------- */

const NEAR = 296
// Maguey: as folhas grossas em roseta, pontudas, com a espinha na ponta e os dentes na borda.
const maguey = (x: number, k: number, seed: number) => samples(10).map((u, j) => {
  const a = ((-170 + u * 160 + (noise(seed + j) - 0.5) * 12) * Math.PI) / 180
  const len = (22 + noise(seed + j + 20) * 16) * k * (1 - Math.abs(u - 0.5) * 0.6)
  const [dx, dy] = [Math.cos(a), Math.sin(a)]
  const w = 4.5 * k
  const tip: Pt = [x + dx * len, NEAR + dy * len]
  return {
    leaf: `M${num(x - dy * w)} ${num(NEAR + dx * w)}Q${num(x + dx * len * 0.5 - dy * w)} ${num(NEAR + dy * len * 0.5 + dx * w)} ${pt(tip)}Q${num(x + dx * len * 0.5 + dy * w)} ${num(NEAR + dy * len * 0.5 - dx * w)} ${num(x + dy * w)} ${num(NEAR - dx * w)}Z`,
    spine: `M${pt(tip)}l${num(dx * 4 * k)} ${num(dy * 4 * k)}`,
    teeth: samples(4).slice(1, -1).map((v) => `M${num(x + dx * len * v - dy * w * (1 - v))} ${num(NEAR + dy * len * v + dx * w * (1 - v))}l${num(-dy * 1.6)} ${num(dx * 1.6)}`).join(''),
  }
})
const MAGUEYS: [number, number, boolean][] = [[60, 1, false], [250, 0.8, true], [520, 1.1, false], [640, 0.7, false]]
const NOPALES: [number, number][] = [[150, 1], [420, 0.85], [590, 0.95]]
const TUFTS = Array.from({ length: 18 }, (_, k) => [noise(k + 2200) * W, 0.7 + noise(k + 2210) * 0.6])
const STONES = Array.from({ length: 10 }, (_, k): [Pt, number] => [[noise(k + 2220) * W, NEAR + 4 + noise(k + 2230) * 6], 3 + noise(k + 2240) * 5])

function Nopal({ x, k, seed }: { x: number; k: number; seed: number }) {
  const pads: [Pt, number, number][] = [[[x, NEAR - 12 * k], 0, 1], [[x - 10 * k, NEAR - 30 * k], -24, 0.85], [[x + 9 * k, NEAR - 32 * k], 20, 0.9], [[x + 2 * k, NEAR - 50 * k], 4, 0.75]]
  return (
    <g>
      {pads.map(([[px, py], rot, f], j) => (
        <g key={j} transform={`rotate(${rot} ${num(px)} ${num(py)})`}>
          <ellipse cx={px} cy={py} rx={9 * k * f} ry={13 * k * f} fill="#4E7A46" stroke="#2C4A28" strokeWidth={0.7} />
          <ellipse cx={px - 2 * k} cy={py - 3 * k} rx={4 * k * f} ry={7 * k * f} fill="#6E9A5E" opacity={0.4} />
          <path d={samples(5).map((u) => `M${num(px + (noise(seed + j * 9 + u * 7) - 0.5) * 12 * k * f)} ${num(py + (u - 0.5) * 18 * k * f)}l1.6 -1`).join('')} stroke="#E6E0C0" strokeWidth={0.5} />
          {/* Tunas vermelhas na borda das pás de cima. */}
          {j >= 2 && [-1, 1].map((d) => <ellipse key={d} cx={num(px + d * 5 * k)} cy={num(py - 13 * k * f)} rx={2.6 * k} ry={3.4 * k} fill="#B8304A" stroke="#5A1424" strokeWidth={0.5} />)}
        </g>
      ))}
    </g>
  )
}

function NearLayer() {
  return (
    <g>
      {STONES.map(([p, r], k) => <path key={k} d={blob(p, r * 1.4, r * 0.7, k + 2250, 0.4)} fill="#7A6A58" stroke="#3E342A" strokeWidth={0.5} />)}
      {NOPALES.map(([x, k], i) => <Nopal key={i} x={x} k={k} seed={i * 50 + 2300} />)}
      {MAGUEYS.map(([x, k, bloom], i) => (
        <g key={i}>
          {bloom && (
            // Quiote: o talo da flor, alto, com os galhos de flores amarelas no alto.
            <g className="teo-sway" style={vars({ '--i': i + 5, transformOrigin: `${x}px ${NEAR}px` })}>
              <path d={`M${x} ${NEAR}Q${x + 3} ${NEAR - 60} ${x + 1} ${NEAR - 120}`} fill="none" stroke="#6A5A34" strokeWidth={2.4} />
              {samples(5).slice(1).map((u, j) => (
                <g key={j}>
                  <path d={`M${num(x + 2)} ${num(NEAR - 60 - u * 60)}h${j % 2 ? 10 : -10}`} stroke="#6A5A34" strokeWidth={1.2} />
                  <circle cx={num(x + 2 + (j % 2 ? 12 : -12))} cy={num(NEAR - 62 - u * 60)} r={3.4} fill="#E8C238" stroke="#8A6A10" strokeWidth={0.4} />
                </g>
              ))}
            </g>
          )}
          {maguey(x, k, i * 40 + 2400).map((f, j) => (
            <g key={j}>
              <path d={f.leaf} fill={j % 2 ? '#5E8A78' : '#6E9A88'} stroke="#2E4A40" strokeWidth={0.6} />
              <path d={f.teeth} stroke="#3A2A1E" strokeWidth={0.6} />
              <path d={f.spine} stroke="#2A1E16" strokeWidth={1} strokeLinecap="round" />
            </g>
          ))}
        </g>
      ))}
      {TUFTS.map(([x, k], i) => (
        <g key={i} className="teo-sway" style={vars({ '--i': i, transformOrigin: `${num(x)}px ${NEAR + 2}px` })}>
          <path d={samples(5).map((u) => `M${num(x + (u - 0.5) * 8 * k)} ${NEAR + 2}q${num((u - 0.5) * 6 * k + 3)} ${num(-10 * k)} ${num((u - 0.5) * 10 * k + 7 * k)} ${num(-16 * k - noise(i + u * 5) * 6)}`).join('')} fill="none" stroke={i % 2 ? '#B8A060' : '#9A9050'} strokeWidth={1} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

/* ------------------------------------------------------------- Chão, poeira e chuva ------------------------------------------------------------- */

const PEBBLES = Array.from({ length: 40 }, (_, k): [Pt, number] => [[noise(k + 2500) * W, 306 + noise(k + 2510) * 22], 0.8 + noise(k + 2520) * 1.8])
const CRACKED = 'M20 318l14 4l10 -3l18 5M120 324l20 -4l12 3M260 316l16 5l14 -2M400 322l12 -3l20 4l8 -2M540 318l18 4l12 -4M620 326l16 -3'

function Ground() {
  const def = useDef()
  return (
    <g>
      <path d={`M0 300H${W}V330H0Z`} fill={def.url('teo-earth')} />
      {PEBBLES.map(([[x, y], r], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(r * 1.4)} ry={num(r)} fill={k % 3 ? '#8A7660' : '#B09A7A'} />)}
      <path d={CRACKED} fill="none" stroke="#5A4A3A" strokeWidth={0.7} opacity={0.6} />
    </g>
  )
}

// Redemoinho de poeira: um funil de voltas de poeira que gira (o traço corre) e anda pelo campo.
function Devil({ k }: { k: number }) {
  const def = useDef()
  const x = 120 + k * 260
  const turns = samples(9).map((u) => {
    const r = 4 + u * 26
    const y = 300 - u * 110
    return `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * 0.22)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r * 0.22)} 0 1 0 ${num(-r * 2)} 0`
  }).join('')
  return (
    <g className="teo-devil" style={vars({ '--i': k })}>
      <path d={`M${x - 4} 300L${x - 30} 190H${x + 30}L${x + 4} 300Z`} fill={def.url('teo-devil')} />
      <path className="teo-spin" d={turns} fill="none" stroke="#D8C6A2" strokeWidth={1.4} strokeDasharray="14 10" opacity={0.6} />
      <ellipse cx={x} cy={302} rx={20} ry={4} fill="#C8B490" opacity={0.5} />
    </g>
  )
}

/** Cenário de fundo do dragão do vento; s é a faixa de dano e speed, a velocidade do chão. */
export function Teotihuacan({ s, speed, calm = false, plinth = false }: { s: number; speed: number; calm?: boolean; plinth?: boolean }) {
  const def = useDef()
  const mood = calm ? 0 : s
  const [top, mid, low] = SKY[mood]
  const wind = calm ? 0 : s
  const style = vars({ '--bend': `${calm ? 2 : BEND[s]}deg`, '--drift': `${calm ? 160 : DRIFT[s]}s` })
  return (
    <svg overflow="hidden" className={`teo ${calm || s === 4 ? 'teo-calm' : ''}`} style={style}>
      <defs>
        <linearGradient id={def.id('teo-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset=".62" stopColor={mid} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
        <radialGradient id={def.id('teo-sun')}>
          <stop offset="0" stopColor="#FFF4D0" />
          <stop offset=".3" stopColor="#FFD890" stopOpacity={0.8} />
          <stop offset="1" stopColor="#FFB060" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('teo-cloud')}>
          <stop offset=".3" stopColor={mood >= 3 ? '#3A4250' : '#F4E6D8'} stopOpacity={0.9} />
          <stop offset="1" stopColor={mood >= 3 ? '#3A4250' : '#F4E6D8'} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('teo-earth')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9A8268" />
          <stop offset="1" stopColor="#6A5644" />
        </linearGradient>
        <linearGradient id={def.id('teo-devil')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CDBFA4" stopOpacity={0} />
          <stop offset=".6" stopColor="#CDBFA4" stopOpacity={0.35} />
          <stop offset="1" stopColor="#B8A07C" stopOpacity={0.6} />
        </linearGradient>
      </defs>
      <rect width={W} height={330} fill={def.url('teo-sky')} />
      <circle cx={560} cy={170} r={mood >= 3 ? 30 : 46} fill={def.url('teo-sun')} opacity={[1, 0.9, 0.5, 0.15, 0.25][mood]} />
      {/* Nuvens compridas, puxadas pelo vento: duas cópias emendadas que correm uma largura. */}
      <g className="teo-drift">
        {[0, W].map((dx) => (
          <g key={dx} transform={`translate(${dx} 0)`}>
            {samples(CLOUDS[mood] - 1).map((u, k) => (
              <ellipse key={k} cx={num(u * W + noise(k + 2600) * 40)} cy={num(40 + noise(k + 2610) * 110)} rx={num(60 + noise(k + 2620) * 70)} ry={num(7 + noise(k + 2630) * 9)} fill={def.url('teo-cloud')} opacity={0.7} />
            ))}
          </g>
        ))}
      </g>
      <Layer speed={speed} factor={0.04}><FarLayer haze={low} /></Layer>
      <Layer speed={speed} factor={0.22}><MidLayer /></Layer>
      {samples(Math.max(1, DEVILS[wind])).slice(0, DEVILS[wind]).map((_, k) => <Devil key={k} k={k} />)}
      <Layer speed={speed} factor={0.55}><NearLayer /></Layer>
      <Layer speed={speed} factor={1}><Ground /></Layer>
      {plinth && <Plinth />}
      {!STILL && Array.from({ length: DUST[wind] }, (_, k) => (
        <g key={k} className={k % 4 ? 'teo-mote' : 'teo-mote teo-leaf'} style={vars({ '--y': `${num(150 + noise(k + 2700) * 170)}px`, '--t': `${num(2.4 + noise(k + 2710) * 2 - wind * 0.3)}s`, '--d': `${num(-noise(k + 2720) * 4)}s` })}>
          {k % 4 ? <circle r={0.8 + noise(k + 2730) * 1.4} fill="#E0CFAE" opacity={0.7} /> : <path d="M-3 0Q0 -2.4 3 0Q0 2.4 -3 0Z" fill={k % 8 ? '#6A7A3A' : '#8A6A2A'} />}
        </g>
      ))}
      {!STILL && Array.from({ length: RAIN[mood] }, (_, k) => (
        <path key={k} className="teo-rain" d={mood === 4 ? 'M0 0V12' : 'M0 0L5 12'} stroke="#C8D4E0" strokeWidth={0.8} opacity={0.55} style={vars({ '--x': `${num(noise(k + 2800) * W)}px`, '--t': `${num(0.5 + noise(k + 2810) * 0.4)}s`, '--d': `${num(-noise(k + 2820))}s` })} />
      ))}
    </svg>
  )
}

/* ------------------------------------------------------------- Pedestal da estátua ------------------------------------------------------------- */

// Pedestal de talud-tablero sob a estátua, com a serpente emplumada ondulando no painel e as volutas do vento.
const PLINTH_X = [258, 548]
const SERPENT = `M${PLINTH_X[0] + 24} 318${samples(12).slice(1).map((u, k) => `Q${num(PLINTH_X[0] + 24 + (u - 1 / 24) * 242)} ${k % 2 ? 312 : 324} ${num(PLINTH_X[0] + 24 + u * 242)} 318`).join('')}`

function Plinth() {
  const [x0, x1] = PLINTH_X
  return (
    <g className="teo-plinth">
      <path d={`M${x0 - 12} 330L${x0} 316H${x1}L${x1 + 12} 330Z`} fill="#7E7466" stroke="#3E362C" strokeWidth={0.8} />
      <path d={`M${x0 + 4} 316V304H${x1 - 4}V316Z`} fill="#948A7A" stroke="#3E362C" strokeWidth={0.8} />
      <path d={`M${x0 + 10} 313V307H${x1 - 10}V313Z`} fill="#6E6456" />
      <path d={`M${x0 + 4} 304H${x1 - 4}`} stroke="#C8BEAA" strokeWidth={1} />
      {/* Serpente emplumada no talud: o corpo ondulando, as penas e as volutas do vento entre as voltas. */}
      <path d={SERPENT} fill="none" stroke="#5A5246" strokeWidth={3} strokeLinecap="round" />
      <path d={SERPENT} fill="none" stroke="#A89E8C" strokeWidth={1} strokeDasharray="2 2.5" />
      {samples(11).slice(1, -1).map((u, k) => {
        const x = x0 + 24 + u * 242
        return <path key={k} d={`M${num(x)} ${k % 2 ? 316 : 320}l-3 ${k % 2 ? -5 : 5}l6 0Z`} fill="#6E6456" />
      })}
      <circle cx={x0 + 14} cy={318} r={4.4} fill="none" stroke="#5A5246" strokeWidth={1.4} />
      <path d={`M${x0 + 14} 318m-2 0a2 2 0 1 1 2 2`} fill="none" stroke="#5A5246" strokeWidth={1} />
      <path d={`M${x1 - 18} 314h8v8h-8Z`} fill="none" stroke="#5A5246" strokeWidth={1.2} />
      <path d={`M${x1 - 16} 316l4 4M${x1 - 12} 316l-4 4`} stroke="#5A5246" strokeWidth={0.8} />
      <path d={`M${x0 + 60} 304l4 6l-2 6M${x1 - 80} 304l-3 5l3 7`} fill="none" stroke="#3E362C" strokeWidth={0.7} opacity={0.6} />
      {[[x0 + 40, 330], [x1 - 50, 328], [x0 + 150, 329]].map(([x, y], k) => <path key={k} d={blob([x, y], 6, 3, k + 2900, 0.5)} fill="#9FA05A" opacity={0.4} />)}
    </g>
  )
}
