import type { CSSProperties } from 'react'
import { noise, num, pt, type Pt } from '../../battle/art'
import { inLake, onLake, PALETTE, WATER, type Season } from './layout'
import { Laps } from './Water'

/**
 * Vida do Urnersee, numa camada própria acima da terra, tudo na escala da água (mpx: miúdo ao largo, maior junto da
 * orla de cá): o brilho do sol, a marola que chega no cascalho, os veleiros da temporada com o reflexo partido das velas
 * e a esteira, e as aves pousadas, poucas e perto da margem, cada uma com o seu reflexo e o V que deixa atrás: o par de
 * cisnes o ano todo (com os filhotes no verão), o casal de patos-reais, os galeirões que chegam no outono e os
 * patos-de-crista do inverno.
 */
const vars = (o: Record<string, string | number>) => o as CSSProperties
// Pixels por metro sobre a água: a margem de lá fica a quilômetros, a orla de cá a poucos metros.
const mpx = (y: number) => 0.8 + (y - WATER) * 0.019

/*
 * Brilhos do sol, contidos. O sol está fora do quadro, no alto à esquerda, então a estrada de brilho deita no lago do lado do
 * cais: ali os brilhos são densos, e rareiam pelo resto da água. Quatro grupos piscam fora de passo; os mais fortes
 * viram estrelinhas de quatro pontas.
 */
const sunAt = (seed: number): Pt => {
  for (let k = seed; ; k += 2) {
    const [a, r] = [noise(k) * Math.PI * 2, Math.sqrt(noise(k + 1))]
    const p: Pt = [630 + Math.cos(a) * r * 190, 420 + Math.sin(a) * r * 50]
    if (inLake(p)) return p
  }
}
const GLINTS = Array.from({ length: 4 }, (_, g) => Array.from({ length: 24 }, (_, i) => {
  const [x, y] = i < 15 ? sunAt(g * 400 + i * 2 + 7000) : onLake(g * 400 + i * 2 + 7300, WATER + 8, 660)
  const l = mpx(y) * (0.6 + noise(g * 50 + i + 7100) * 1.2)
  return `M${num(x - l)} ${num(y)}h${num(2 * l)}`
}).join(''))
const star = ([x, y]: Pt, r: number) =>
  `M${num(x)} ${num(y - r)}L${num(x + r * 0.18)} ${num(y - r * 0.18)}L${num(x + r * 1.6)} ${num(y)}L${num(x + r * 0.18)} ${num(y + r * 0.18)}` +
  `L${num(x)} ${num(y + r)}L${num(x - r * 0.18)} ${num(y + r * 0.18)}L${num(x - r * 1.6)} ${num(y)}L${num(x - r * 0.18)} ${num(y - r * 0.18)}Z`
const SPARKLES = [0, 1, 2].map((g) => Array.from({ length: 3 }, (_, i) => star(sunAt(7800 + g * 50 + i * 2), 1.8 + noise(g * 9 + i + 7900) * 1.8)).join(''))
const SHINE = [0.45, 0.65, 0.5, 0.2]

// Esteira em V atrás de quem nada para a esquerda.
const vee = (len: number, open: number) => `M0 0.6L${num(len)} ${num(open + 0.6)}M0 0.6L${num(len)} ${num(0.6 - open * 0.4)}`

/*
 * Veleiro de lado (um Jollenkreuzer de 7 m, o barco de quilha móvel do lago), em metros, com a linha d'água em 0 e a
 * proa à direita: o casco branco com a faixa de cor, a cabine baixa, o timoneiro, o mastro com o estai, a vela grande
 * com as talas e a buja. O barco aderna em volta da quilha. O reflexo das velas é quebrado pela ondulação em fatias,
 * mais fracas quanto mais longe do casco.
 */
const SAIL_GLASS = [0, 1].map((part) => Array.from({ length: 12 }, (_, j) => {
  const h = 0.6 + j * 0.76
  const left = h < 2 ? -3.3 : -3.3 + ((h - 2) / 7.7) * 3.7
  const right = 3.7 - ((h - 1.1) / 8.1) * 3
  return j % 4 === 3 || j < 5 === !!part ? '' : `M${num(left + (noise(j + 8100) - 0.5) * 0.8)} ${num(h)}H${num(right + (noise(j + 8110) - 0.5) * 0.8)}`
}).join(''))
function Sailboat({ tone }: { tone: string }) {
  return (
    <g className="fl-lake-sail">
      <path d={SAIL_GLASS[0]} stroke="#FFFFFF" strokeWidth={0.4} strokeLinecap="round" opacity={0.42} />
      <path d={SAIL_GLASS[1]} stroke="#FFFFFF" strokeWidth={0.34} strokeLinecap="round" opacity={0.2} />
      <path d="M-3.2 0.5H3.4" stroke={tone} strokeWidth={0.4} strokeLinecap="round" opacity={0.4} />
      <path d="M-3.6 0.25L-13 2M-3.6 0.25L-12 -0.5M-5 0.5L-10 0.8" stroke="#FFFFFF" strokeWidth={0.16} strokeLinecap="round" opacity={0.5} />
      <g className="fl-lake-heel">
        <path d="M-3.6 -0.7L3.9 -0.85C3.6 -0.2 3 0.25 2.2 0.3L-2.8 0.3C-3.3 0.1 -3.5 -0.3 -3.6 -0.7Z" fill="#F6F6F2" />
        <path d="M-3.5 -0.28L3.7 -0.42" stroke={tone} strokeWidth={0.28} />
        <path d="M-3.6 -0.7L3.9 -0.85" stroke="#8A6440" strokeWidth={0.16} />
        <path d="M-1.4 -0.76L-1 -1.3H1L1.5 -0.84Z" fill="#E4E4DC" />
        <path d="M-2.7 -0.74V-1.5H-2.1V-0.74Z" fill="#E8B020" />
        <circle cx="-2.4" cy="-1.76" r="0.26" fill="#E4BC98" />
        <path d="M0.5 -0.8V-10" stroke="#7A7A78" strokeWidth={0.14} />
        <path d="M0.5 -9.6L3.8 -0.86" stroke="#9A9A98" strokeWidth={0.06} />
        <path d="M0.5 -1.9H-3.4" stroke="#6A6A68" strokeWidth={0.16} />
        <path d="M0.38 -9.7C-0.8 -7 -2.2 -4 -3.3 -2.05L0.38 -2.05Z" fill="#FAFAF6" />
        {/* A barriga da vela, na sombra junto do mastro. */}
        <path d="M0.38 -9.7C-0.2 -7 -0.6 -4.4 -0.9 -2.05L0.38 -2.05Z" fill="#D6DEE6" opacity={0.8} />
        <path d="M-0.5 -7.5H0.38M-1.4 -5.6H0.38M-2.3 -3.8H0.38" stroke="#C4C8CC" strokeWidth={0.07} />
        <path d="M0.7 -9.2L3.7 -1.1L0.75 -1.5Z" fill="#EEF0EC" />
        <path d="M0.7 -9.2L1.5 -1.4L0.75 -1.5Z" fill="#D6DEE6" opacity={0.7} />
      </g>
    </g>
  )
}

/*
 * Cisne-mudo nadando para a esquerda: corpo de proa erguida, as asas meio arqueadas sobre o dorso, pescoço em S, bico
 * laranja com o botão preto na base; embaixo, o reflexo branco achatado. Os filhotes do verão, cinzentos, vêm atrás.
 */
const SWAN = 'M-12 0C-13 -4 -10 -7 -6 -7.4C-2 -7.6 2 -6.6 5 -4.6C6 -6.4 5 -10 6 -14C7 -17 10 -17.4 11 -15.4L13.6 -14L11.2 -13.4C9 -14 8 -12 8 -9C8 -6 9 -3 8 0Z'
const CYGNET = 'M-3 0C-3.4 -1.6 -2 -2.6 0 -2.6C1 -2.6 1.6 -2.4 2 -2C2 -3.4 2.8 -4.2 3.6 -3.8L4.6 -3.2L3.6 -3C3 -2 3 -1 3 0Z'
function Swan({ lag }: { lag: number }) {
  return (
    <g className="fl-lake-paddle" style={vars({ animationDelay: `${-lag}s` })}>
      <path d={vee(-30, 6)} stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.3} transform="translate(-10 0)" />
      <path d={SWAN} fill="#FFFFFF" opacity={0.26} transform="translate(0 1.4) scale(1 -0.55)" />
      <path d={SWAN} fill="#FBFBF8" />
      <path d="M-11 -3C-10 -6.6 -6 -8.4 -1 -7.4C1 -7 2.6 -6 3 -5C-2 -5.6 -7 -4.8 -11 -3Z" fill="#EEF0EE" stroke="#D4D8DC" strokeWidth={0.5} />
      <path d="M-12 0C-8 -1.6 2 -1.6 8 0Z" fill="#C8D0D8" opacity={0.7} />
      <path d="M11 -15.4L14 -14L11.4 -13.3Z" fill="#E87A1E" />
      <path d="M10.6 -16L11.6 -15.4L10.8 -14.6Z" fill="#1A1A1A" />
      <path d="M-13 0.8h22" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.6} />
    </g>
  )
}

/*
 * Aves pequenas d'água, de lado, nadando para a direita: o pato-real (o macho de cabeça verde e peito castanho, a fêmea
 * parda), o galeirão preto de escudo branco e o pato-de-crista, preto de flanco branco, que inverna no lago.
 */
const FOWL = {
  drake: { body: '#B8B8B4', head: '#1E5A3A', bill: '#E8C030', patch: 'M1.4 -3.8C3 -3.8 4.6 -2.4 4.4 0L2.6 0C2.6 -1.6 2 -2.8 1.4 -3.8Z', tone: '#7A3A22' },
  hen: { body: '#8A6A4A', head: '#7A5C40', bill: '#D8883A', patch: 'M-4.6 -3.2L-1.6 -3.4L-1.8 -2.6L-4.4 -2.6Z', tone: '#3A4ABA' },
  coot: { body: '#1E1E24', head: '#1E1E24', bill: '#F4F4F0', patch: 'M5.6 -6.6C6.4 -6.4 6.8 -5.6 6.6 -4.8L5.8 -5Z', tone: '#F4F4F0' },
  tufted: { body: '#16161C', head: '#16161C', bill: '#8A94A4', patch: 'M-3.6 -0.4C-3 -2.4 -0.4 -2.8 1.6 -2.2C1.6 -1 0.6 -0.4 -0.2 -0.4Z', tone: '#F4F4F0' },
}
const FOWL_BODY = 'M-7 0C-7.4 -2.4 -5.4 -4 -1.6 -4C1 -4 2.4 -3.4 3 -2.6L4.4 0Z'
const FOWL_HEAD = 'M2.4 -3.4C2.4 -5.6 3.6 -7 5.2 -6.8C6.6 -6.6 7 -5.4 6.6 -4.4C6 -3.6 4.6 -3.2 3.6 -2.8Z'
function Fowl({ kind, lag }: { kind: keyof typeof FOWL; lag: number }) {
  const f = FOWL[kind]
  return (
    <g className="fl-lake-paddle" style={vars({ animationDelay: `${-lag}s` })}>
      <path d={vee(-22, 4)} stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.3} transform="translate(-6 0)" />
      <path d={`${FOWL_BODY}${FOWL_HEAD}`} fill={f.body} opacity={0.3} transform="translate(0 1.2) scale(1 -0.5)" />
      <path d={FOWL_BODY} fill={f.body} />
      <path d={FOWL_HEAD} fill={f.head} />
      <path d={f.patch} fill={f.tone} />
      <path d="M6.4 -5.2C7.6 -5.2 8.6 -4.8 9 -4.4L6.6 -4.2Z" fill={f.bill} />
      <path d="M-7 0.8h12" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.5} />
    </g>
  )
}

/* ---------------------------------------------------- Quem está em cada estação ---------------------------------------------------- */

// Veleiros, do mais perto ao mais longe, fora da rota do vapor; a temporada vai da primavera ao outono.
const BOATS = [
  { c: [676, 492] as Pt, flip: true, tone: '#C8402E', dx: -36, dur: 90 },
  { c: [850, 387] as Pt, flip: false, tone: '#2A3A5A', dx: 24, dur: 80 },
  { c: [770, 389] as Pt, flip: true, tone: '#2E7A4A', dx: -14, dur: 70 },
]
const BOAT_COUNT = [2, 3, 1, 0]
// Perto da margem de cá, fora da rota do vapor, que vem da direita pelo largo e desce.
const SWANS: Pt[] = [[716, 522], [740, 533]]
const PAIR: Pt[] = [[762, 578], [777, 585]]
const COOTS: Pt[] = [[786, 540], [810, 553], [828, 537], [764, 556]]
// Subidas de peixe na tarde de verão: anéis que se abrem sozinhos.
const RISES: Pt[] = [[790, 508], [768, 470]]

// Quem nada, no tamanho da água em que está: len é o comprimento do desenho e m o da ave, já exagerado para se ler.
const afloat = ([x, y]: Pt, len: number, m: number, left = false) => `translate(${num(x)} ${num(y)}) scale(${num(((left ? -1 : 1) * mpx(y) * m) / len)} ${num((mpx(y) * m) / len)})`

export function LakeLife({ s }: { s: Season }) {
  const winter = s === 3
  return (
    <g>
      {GLINTS.map((d, g) => (
        <path key={g} className="fl-lake-glint" style={vars({ animationDuration: `${2.4 + g * 0.7}s`, animationDelay: `${-g * 0.9}s` })} d={d} stroke={PALETTE.light[s]} strokeWidth={1.1} strokeLinecap="round" opacity={SHINE[s]} />
      ))}
      {!winter && SPARKLES.map((d, g) => (
        <path key={`x${g}`} className="fl-lake-glint" style={vars({ animationDuration: `${1.6 + g * 0.5}s`, animationDelay: `${-g * 0.6}s` })} d={d} fill="#FFFFFF" opacity={SHINE[s]} />
      ))}
      {!winter && <Laps />}
      {[...BOATS.slice(0, BOAT_COUNT[s])].reverse().map((b) => (
        <g key={b.tone} className="fl-lake-drift" style={vars({ '--dx': `${b.dx}px`, animationDuration: `${b.dur}s`, animationDelay: `${-b.dur / 3}s` })}>
          <g transform={afloat(b.c, 1, 1, b.flip)}>
            <Sailboat tone={b.tone} />
          </g>
        </g>
      ))}
      {s === 1 && RISES.map((c, i) => (
        <g key={`r${i}`} transform={`translate(${pt(c)})`}>
          <ellipse className="fl-lake-ring" style={vars({ animationDelay: `${-i * 1.9}s`, animationDuration: '5s' })} rx={mpx(c[1]) * 2} ry={mpx(c[1]) * 0.6} fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.5} />
        </g>
      ))}
      {s >= 2 && (
        <g className="fl-lake-drift" style={vars({ '--dx': '30px', animationDuration: '70s' })}>
          {COOTS.slice(0, winter ? 4 : 3).map((c, i) => <g key={i} transform={afloat(c, 16, 1.5, i === 2)}><Fowl kind="coot" lag={i * 0.6} /></g>)}
        </g>
      )}
      <g className="fl-lake-drift" style={vars({ '--dx': '18px', animationDuration: '50s' })}>
        {PAIR.map((c, i) => <g key={i} transform={afloat(c, 16, 1.7)}><Fowl kind={winter ? 'tufted' : i ? 'hen' : 'drake'} lag={i * 0.9} /></g>)}
      </g>
      <g className="fl-lake-drift" style={vars({ '--dx': '-24px', animationDuration: '60s' })}>
        {SWANS.map((c, i) => <g key={i} transform={afloat(c, 26, 3, true)}><Swan lag={i * 1.2} /></g>)}
        {s === 1 && [0, 1, 2].map((i) => (
          <g key={`c${i}`} transform={afloat([SWANS[1][0] + 15 + i * 8, SWANS[1][1] + 3 + i * 2], 8, 0.9, true)}>
            <g className="fl-lake-paddle" style={vars({ animationDelay: `${-i * 0.5}s` })}>
              <path d={CYGNET} fill="#A8A29A" />
              <path d="M-3 0.7h7" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.5} />
            </g>
          </g>
        ))}
      </g>
    </g>
  )
}
