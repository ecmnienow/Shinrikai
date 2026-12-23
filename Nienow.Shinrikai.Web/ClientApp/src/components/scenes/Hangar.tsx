import { memo, type CSSProperties } from 'react'
import { noise, num, polar, type Pt } from '../battle/art'

/** Piso do hangar: onde a máquina pisa e as peças caem. */
export const FLOOR = 318
/** Onde o feixe da máquina acerta o alvo de ensaio, à direita. */
export const TARGET: Pt = [622, 176]

const GATE: Pt = [318, 142]
const GATE_R = 158
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const vars = (v: Record<string, string>) => v as CSSProperties
const at = (r: number, deg: number): Pt => [GATE[0] + r * Math.cos((deg * Math.PI) / 180), GATE[1] + r * Math.sin((deg * Math.PI) / 180)]
const poly = (pts: Pt[]) => `M${pts.map((p) => `${num(p[0])} ${num(p[1])}`).join('L')}Z`
// Gomo da íris entre dois raios, de a0 a a1 graus.
const wedge = (r0: number, r1: number, a0: number, a1: number) => {
  const [a, b, c, d] = [at(r1, a0), at(r1, a1), at(r0, a1), at(r0, a0)]
  return `M${num(a[0])} ${num(a[1])}A${r1} ${r1} 0 0 1 ${num(b[0])} ${num(b[1])}L${num(c[0])} ${num(c[1])}A${r0} ${r0} 0 0 0 ${num(d[0])} ${num(d[1])}Z`
}

const SEGMENTS = range(24).map((i) => i * 15)
const RIM = {
  dark: SEGMENTS.filter((_, i) => i % 2 === 0).map((a) => wedge(GATE_R, GATE_R + 16, a + 0.6, a + 14.4)).join(''),
  light: SEGMENTS.filter((_, i) => i % 2 === 1).map((a) => wedge(GATE_R, GATE_R + 16, a + 0.6, a + 14.4)).join(''),
  bolts: SEGMENTS.map((a) => at(GATE_R + 8, a + 7.5)),
  teeth: SEGMENTS.map((a) => wedge(GATE_R - 7, GATE_R + 1, a + 3, a + 12)).join(''),
}

// ——— Lá fora, na névoa da manhã: a refinaria em duas camadas ———
const stack = (x: number, w: number, h: number) => `M${x} 290V${290 - h}h${w}V290Z`
const column = (x: number, w: number, h: number) => `M${x} 290V${290 - h}q${w / 2} ${-w * 0.9} ${w} 0V290Z`
const FAR_PLANT = [column(186, 12, 96), stack(204, 5, 138), column(216, 18, 74), stack(246, 7, 112), column(262, 14, 128), stack(292, 26, 52), column(330, 16, 104), stack(356, 6, 150), stack(368, 5, 126), column(384, 20, 82), stack(414, 9, 118), column(430, 16, 92)].join('')
const FAR_PIPES = 'M170 236H470M170 242H470M200 210H300M330 216H452M262 190V240M384 214V240M216 224H246M430 205H414'
const NEAR_PLANT = [stack(168, 34, 34), column(206, 24, 48), stack(236, 40, 26), column(284, 20, 58), stack(312, 54, 30), column(372, 28, 46), stack(406, 46, 36)].join('')
const LADDERS = [[204, 138], [246, 112], [356, 150], [414, 118]].map(([x, h]) => range(Math.floor(h / 5)).map((k) => `M${x} ${288 - k * 5}h5`).join('')).join('')

const Outside = memo(function Outside() {
  return (
    <g clipPath="url(#hangar-gate)">
      <rect x="150" y="-20" width="340" height="330" fill="url(#hangar-dawn)" />
      <circle cx="372" cy="92" r="62" fill="url(#hangar-sun)" />
      <circle cx="372" cy="92" r="15" fill="#FFFFFF" opacity=".85" />
      <g fill="#FFFFFF" opacity=".5">
        <ellipse cx="236" cy="70" rx="70" ry="7" /><ellipse cx="286" cy="82" rx="54" ry="5" /><ellipse cx="420" cy="122" rx="60" ry="6" /><ellipse cx="196" cy="132" rx="46" ry="5" />
      </g>
      <g className="hangar-smog" fill="#FFFFFF" opacity=".55">
        <path d="M206 150q-6 -14 4 -22q-8 -12 8 -20q0 -14 20 -16q-14 8 -12 20q-12 6 -8 18q-10 6 -8 20Z" />
        <path d="M359 138q-4 -12 6 -20q-6 -14 12 -20q4 -12 22 -10q-16 6 -14 18q-14 6 -12 16q-10 6 -10 16Z" />
      </g>
      <path d={FAR_PLANT} fill="#9DB3C6" />
      <path d={`${FAR_PIPES}${LADDERS}`} stroke="#8AA2B7" strokeWidth=".9" fill="none" />
      <rect x="150" y="150" width="340" height="150" fill="url(#hangar-mist)" />
      <path d={NEAR_PLANT} fill="#7F97AC" opacity=".8" />
      <rect x="150" y="226" width="340" height="90" fill="url(#hangar-mist)" />
    </g>
  )
})

const Gate = memo(function Gate({ s }: { s: number }) {
  return (
    <g>
      <circle cx={GATE[0]} cy={GATE[1]} r={GATE_R + 24} fill="none" stroke="#1A212B" strokeWidth="18" />
      <path d={RIM.dark} fill="#3B4756" stroke="#10151C" strokeWidth="1.2" />
      <path d={RIM.light} fill="#566577" stroke="#10151C" strokeWidth="1.2" />
      <path d={RIM.teeth} fill="#262F3A" stroke="#10151C" strokeWidth=".8" />
      {RIM.bolts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.7" fill="#A9B8C6" stroke="#10151C" strokeWidth=".7" />)}
      <circle cx={GATE[0]} cy={GATE[1]} r={GATE_R - 7.5} fill="none" stroke="#FFFFFF" strokeWidth="1" opacity=".55" />
      {/* Garras da íris recolhidas; com o hangar em ruínas, uma despenca. */}
      {[208, 332, 28, 152].map((a, i) => (
        <g key={a} className={i === 1 && s >= 3 ? 'hangar-claw-loose' : undefined}>
          <path d={poly([at(GATE_R + 26, a - 7), at(GATE_R + 26, a + 7), at(GATE_R - 10, a + 4), at(GATE_R - 18, a), at(GATE_R - 10, a - 4)])} fill="#2B3541" stroke="#0C1016" strokeWidth="1.4" />
          <path d={poly([at(GATE_R + 18, a - 3), at(GATE_R + 18, a + 3), at(GATE_R - 4, a + 1.6), at(GATE_R - 4, a - 1.6)])} fill="#D9A32E" stroke="#0C1016" strokeWidth=".8" />
        </g>
      ))}
    </g>
  )
})

// ——— Paredes, vigas e passarela ———
const TRUSS = range(14).map((i) => `M${i * 50 - 10} 4L${i * 50 + 15} 22L${i * 50 + 40} 4`).join('')
const PANELS_L = [[0, 44, 58, 62], [0, 110, 50, 58], [62, 30, 54, 50], [0, 172, 58, 74], [62, 206, 50, 50]]
const PANELS_R = [[566, 40, 56, 56], [626, 40, 54, 70], [592, 116, 88, 46], [574, 206, 50, 50], [628, 168, 52, 76]]
const RAIL_POSTS = [...range(9).map((i) => i * 14), ...range(8).map((i) => 574 + i * 15)].map((x) => `M${x} 86V103`).join('')

const Walls = memo(function Walls({ s }: { s: number }) {
  return (
    <g>
      <path d={`M0 0H680V330H0ZM${GATE[0] - GATE_R} ${GATE[1]}a${GATE_R} ${GATE_R} 0 1 0 ${GATE_R * 2} 0a${GATE_R} ${GATE_R} 0 1 0 ${-GATE_R * 2} 0Z`} fillRule="evenodd" fill="url(#hangar-wall)" />
      {[...PANELS_L, ...PANELS_R].map(([x, y, w, h], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} rx="2" fill={i % 3 ? '#354150' : '#2E3946'} stroke="#161C24" strokeWidth="1.2" />
          <path d={`M${x + 2} ${y + 2}h${w - 4}`} stroke="#6D7F91" strokeWidth=".7" opacity=".6" />
          {[[4, 5], [w - 4, 5], [4, h - 4], [w - 4, h - 4]].map(([dx, dy], k) => <circle key={k} cx={x + dx} cy={y + dy} r=".9" fill="#7F91A2" />)}
        </g>
      ))}
      <g fill="none" stroke="#141A22" strokeWidth="5.4"><path d="M118 0V96Q118 112 104 112H0M560 0V60Q560 74 574 74H680M128 0V80" /></g>
      <g fill="none" stroke="#5C6E80" strokeWidth="3.4"><path d="M118 0V96Q118 112 104 112H0M560 0V60Q560 74 574 74H680M128 0V80" /></g>
      <path d="M117 0V96Q117 111 104 111H0M559 0V60Q559 73 574 73H680" fill="none" stroke="#A7B8C8" strokeWidth=".8" opacity=".6" />
      <rect y="-2" width="680" height="28" fill="#1A212A" />
      <path d={TRUSS} fill="none" stroke="#4A5868" strokeWidth="3" />
      <path d="M0 3H680M0 24H680" stroke="#5F7082" strokeWidth="3.4" /><path d="M0 1.6H680M0 22.4H680" stroke="#93A5B6" strokeWidth=".7" />
      {/* Passarela dos dois lados do portão. */}
      <path d="M0 103H122V109H0ZM566 103H680V109H566Z" fill="#46535F" stroke="#11161D" strokeWidth="1.2" />
      <path d={`${RAIL_POSTS}M0 86H120M0 94H120M568 86H680M568 94H680`} stroke="#8496A7" strokeWidth="1.1" fill="none" />
      <path d="M20 109L42 132M96 109L74 132M590 109L612 132M664 109L642 132" stroke="#1A212A" strokeWidth="3" />
      {/* Placas: 弐号機 (unidade 2), 格納庫 (hangar) e 立入禁止 (entrada proibida). */}
      <g>
        <rect x="18" y="136" width="26" height="98" rx="2" fill="#E7EDF2" stroke="#11161D" strokeWidth="1.6" />
        <path d="M18 146V138a2 2 0 0 1 2 -2H42a2 2 0 0 1 2 2V146Z" fill="#1E7BE0" />
        <g fontFamily="'Noto Sans JP', 'Yu Gothic', sans-serif" fontWeight="900" fontSize="20" textAnchor="middle" fill="#141A22"><text x="31" y="169">弐</text><text x="31" y="194">号</text><text x="31" y="219">機</text></g>
      </g>
      <g fontFamily="'Noto Sans JP', 'Yu Gothic', sans-serif" fontWeight="700" textAnchor="middle">
        <rect x="592" y="50" width="70" height="17" rx="2" fill="#1C5FB4" stroke="#0E141B" strokeWidth="1.2" /><text x="627" y="63" fontSize="12.5" letterSpacing="2" fill="#F1F7FC">格納庫</text>
        <rect x="642" y="190" width="34" height="34" rx="2" fill="#F2C230" stroke="#0E141B" strokeWidth="1.2" /><text x="659" y="205" fontSize="12" fill="#141A22">立入</text><text x="659" y="219" fontSize="12" fill="#141A22">禁止</text>
      </g>
      {s >= 1 && <path d="M150 34l-8 13l7 8l-12 16l5 9M508 30l10 12l-5 9l13 12" fill="none" stroke="#0B0F15" strokeWidth="1.5" />}
      {s >= 2 && <path d="M137 71l-14 6l-3 12M142 80l9 11M526 63l14 5l5 13l-6 7M518 42l12 -3M62 262l12 -11l-3 -12l13 -14M74 251l-13 -6" fill="none" stroke="#0B0F15" strokeWidth="1.7" />}
      {s >= 3 && (
        <g>
          <path d="M60 30l22 3l12 14l18 4l4 20l-16 9l-22 -6l-14 -16Z" fill="#0A0E14" stroke="#7F91A2" strokeWidth="1.2" />
          <path d="M66 38l40 26M84 34l22 40M64 52l44 -2" stroke="#51606F" strokeWidth="1.6" /><path d="M68 34q14 10 10 30M96 48q-6 14 4 28" stroke="#2A7FE0" strokeWidth="1.1" fill="none" />
        </g>
      )}
    </g>
  )
})

// ——— Luzes ———
const LAMPS = [70, 200, 440, 604]
function Lights({ s }: { s: number }) {
  return (
    <g>
      {LAMPS.map((x, i) => {
        const broken = s >= 2 && i === 2
        const out = s === 4 || broken || (s === 3 && i === 0)
        return (
          <g key={x} className={broken ? 'hangar-lamp-loose' : undefined} style={{ transformOrigin: `${x}px 24px` }}>
            {!out && <path d={`M${x - 13} 40L${x - 66} ${FLOOR}H${x + 66}L${x + 13} 40Z`} fill="url(#hangar-cone)" className={s >= 2 ? 'hangar-flicker' : undefined} style={vars({ '--delay': `${-i * 0.7}s` })} />}
            <path d={`M${x} 24V32`} stroke="#0E131A" strokeWidth="2.4" />
            <path d={`M${x - 8} 31H${x + 8}L${x + 14} 40H${x - 14}Z`} fill="#2B3642" stroke="#0E131A" strokeWidth="1.2" />
            <ellipse cx={x} cy="40" rx="12" ry="2.4" fill={out ? '#3A4552' : '#F4FBFF'} />
          </g>
        )
      })}
      {/* Giroflex: gira a partir da primeira faixa de dano. */}
      {[142, 494].map((x, i) => (
        <g key={x}>
          {s > 0 && s < 4 && <g className="hangar-beacon" style={{ transformOrigin: `${x}px 36px`, animationDelay: `${-i * 0.6}s` }}><path d={`M${x} 36L${x - 120} 4V68ZM${x} 36L${x + 120} 4V68Z`} fill="url(#hangar-alarm)" /></g>}
          <path d={`M${x - 6} 27H${x + 6}V31H${x - 6}Z`} fill="#11161D" /><path d={`M${x - 4.6} 31V37a4.6 4.6 0 0 0 9.2 0V31Z`} fill={s > 0 && s < 4 ? '#FF4434' : '#6E2A26'} stroke="#11161D" strokeWidth="1" />
        </g>
      ))}
    </g>
  )
}

// ——— Ponte rolante, com o gancho a que as peças novas chegam ———
const Crane = memo(function Crane({ s }: { s: number }) {
  return (
    <g className={s < 4 ? 'hangar-crane' : undefined}>
      <path d="M522 22h40v9h-40Z" fill="#D9A32E" stroke="#11161D" strokeWidth="1.3" /><path d="M526 31l6 -9M534 31l6 -9M542 31l6 -9M550 31l6 -9" stroke="#11161D" strokeWidth="2" />
      <g className="hangar-hook">
        <path d="M537 31V66M547 31V66" stroke="#11161D" strokeWidth="1.2" />
        <path d="M534 66h16v8h-16Z" fill="#D9A32E" stroke="#11161D" strokeWidth="1.2" /><path d="M542 74v6q6 1 6 7a6 6 0 0 1 -12 0" fill="none" stroke="#11161D" strokeWidth="3" /><path d="M542 74v6q6 1 6 7a6 6 0 0 1 -12 0" fill="none" stroke="#8496A7" strokeWidth="1.2" />
      </g>
    </g>
  )
})

// ——— Gente: dois técnicos na passarela, que fogem com o primeiro alarme ———
const Crew = memo(function Crew({ s }: { s: number }) {
  return (
    <g className={s > 0 ? 'hangar-crew flee' : 'hangar-crew'}>
      {[[60, '#E9EEF2'], [82, '#F0B429']].map(([x, tone]) => (
        <g key={x} transform={`translate(${x} 102)`} stroke="#11161D" strokeWidth=".6">
          <path d="M-3 0L-2.4 -9H2.4L3 0H1L0 -6L-1 0Z" fill="#24303E" /><path d="M-3.2 -9L-2.6 -17H2.6L3.2 -9Z" fill={String(tone)} />
          <circle cy="-20" r="2.5" fill="#E2B796" /><path d="M-3.2 -20.6a3.2 3 0 0 1 6.4 0Z" fill={String(tone)} />
          <path d="M2.4 -16L6 -12.4L9 -14" fill="none" stroke={String(tone)} strokeWidth="1.7" />
        </g>
      ))}
    </g>
  )
})

// ——— Console de ensaio, à esquerda ———
const STATUS = ['稼働中', '警告', '損傷', '危険', '停止']
function Console({ s }: { s: number }) {
  const tone = ['#4CC3FF', '#FFC93C', '#FF9A3C', '#FF4A3A', '#5A6878'][s]
  return (
    <g>
      <path d="M62 318L66 272H124L128 318Z" fill="#28323E" stroke="#0D1218" strokeWidth="1.6" /><path d="M66 272L72 262H118L124 272Z" fill="#435162" stroke="#0D1218" strokeWidth="1.4" />
      <path d="M70 246H120V264H70Z" fill="#0B1118" stroke="#0D1218" strokeWidth="2.4" /><path d="M70 246H120V264H70Z" fill={tone} opacity=".14" />
      <text x="95" y="259" fontFamily="'Noto Sans JP', 'Yu Gothic', sans-serif" fontWeight="700" fontSize="11" textAnchor="middle" fill={tone} className={s === 3 ? 'hangar-flicker' : undefined}>{STATUS[s]}</text>
      {range(7).map((i) => <circle key={i} cx={76 + i * 6.4} cy="267" r="1.4" fill={i % 3 === 0 ? tone : '#8496A7'} />)}
      <path d="M72 280H118V292H72ZM72 298H92V312H72ZM98 298H118V312H98Z" fill="#1C242E" stroke="#0D1218" /><path d="M75 284h40M75 288h40M76 302h12M76 306h12M102 302h12M102 306h12" stroke="#4E5F70" strokeWidth=".9" />
      {s >= 2 && <path d="M96 246l-6 7l5 3l-6 8M95 256l9 3" fill="none" stroke="#DDE8F0" strokeWidth=".8" />}
    </g>
  )
}

// ——— Alvo de ensaio, à direita: a blindagem que o feixe perfura ———
const Target = memo(function Target({ s }: { s: number }) {
  const [x, y] = TARGET
  return (
    <g className="hangar-target">
      <path d={`M${x + 8} ${FLOOR}L${x + 40} ${FLOOR}L${x + 30} 240L${x + 6} 240Z`} fill="#202934" stroke="#0D1218" strokeWidth="1.6" /><path d={`M${x + 34} ${FLOOR}L${x + 12} 252M${x + 14} ${FLOOR}L${x + 30} 252`} stroke="#5C6E80" strokeWidth="2.4" />
      <path d={`M${x - 9} 122L${x + 14} 112V262L${x - 9} 258Z`} fill="#5B6B7C" stroke="#0D1218" strokeWidth="1.8" /><path d={`M${x + 14} 112L${x + 28} 118V266L${x + 14} 262Z`} fill="#343F4C" stroke="#0D1218" strokeWidth="1.8" />
      <g transform={`translate(${x + 2} ${y + 8}) scale(.42 1)`}><circle r="34" fill="#E8EDF1" stroke="#0D1218" strokeWidth="1.6" /><circle r="25" fill="#C8332B" /><circle r="16" fill="#E8EDF1" /><circle r="7.5" fill="#C8332B" /></g>
      <g transform={`translate(${x + 1} ${y})`}>
        <path d="M-6 -8L0 -14L6 -5L10 4L3 13L-5 10L-9 1Z" fill="#141A22" /><path d="M-3 -5L1 -8L5 0L1 7L-4 4Z" fill={s < 4 ? '#FF8A2A' : '#2A1A14'} className={s < 4 ? 'hangar-ember' : undefined} />
        <path d="M-6 -8L-9 -18M6 -5L13 -14M3 13L6 24M-9 1L-10 12" stroke="#141A22" strokeWidth="1.4" fill="none" />
      </g>
      {s >= 2 && <path d={`M${x - 6} 218l7 -5l8 6l3 12l-9 8l-8 -7Z`} fill="#0B0F15" stroke="#8FA1B2" strokeWidth=".9" />}
      {s >= 3 && <path d={`M${x + 14} 112l-8 14l6 8l-4 12l6 6V112Z`} fill="#0B0F15" />}
    </g>
  )
})

// ——— Piso: a plataforma giratória e os riscos da perspectiva ———
const SEAMS = [-560, -380, -230, -110, 0, 110, 230, 380, 560].map((dx) => `M${318 + dx * 0.62} 274L${318 + dx * 1.35} 330`).join('')
const HAZARD = range(40).map((i) => i * 9).map((a) => {
  const p = (r: number, d: number): Pt => { const [x, y] = polar(r, d); return [318 + x, 312 + y * 0.115] }
  return poly([p(232, a), p(232, a + 4.5), p(221, a + 6.5), p(221, a + 2)])
}).join('')

const Ground = memo(function Ground({ s }: { s: number }) {
  return (
    <g>
      <rect y="272" width="680" height="58" fill="url(#hangar-floor)" /><path d="M0 272H680" stroke="#11161D" strokeWidth="2" /><path d={SEAMS} stroke="#2A3440" strokeWidth="1.2" />
      <ellipse cx="318" cy="312" rx="240" ry="28" fill="#2A3440" stroke="#0E131A" strokeWidth="1.8" /><path d={HAZARD} fill="#E3AF31" opacity=".9" />
      <ellipse cx="318" cy="311" rx="216" ry="24" fill="#566675" stroke="#0E131A" strokeWidth="1.4" /><ellipse cx="318" cy="309.5" rx="206" ry="21.5" fill="url(#hangar-plate)" />
      <ellipse cx="318" cy="310" rx="150" ry="15" fill="none" stroke="#3B4856" strokeWidth="1.1" /><path d="M112 310H524M318 288V332M200 293L436 327M436 293L200 327" stroke="#3B4856" strokeWidth=".8" opacity=".7" />
      {s >= 1 && <path d="M250 318l14 -6l9 4l16 -8M420 304l12 5l-3 6l16 3" fill="none" stroke="#141A22" strokeWidth="1.4" />}
      {s >= 2 && <path d="M176 306l20 -4l8 6l22 -5M204 308l-4 10l12 6M462 318l18 -8l20 2" fill="none" stroke="#141A22" strokeWidth="1.7" />}
      {s >= 3 && <g fill="#1A212A" stroke="#0E131A"><path d="M390 321l16 -7l24 2l10 6l-18 6l-24 -1Z" /><path d="M128 312l12 -5l16 3l-6 6Z" /></g>}
    </g>
  )
})

// Fogo do incêndio que cresce nas duas últimas faixas.
const FIRES: [number, number, number][] = [[36, 312, 1], [548, 300, 0.8], [660, 316, 1.15], [152, 288, 0.6]]
function Fires({ s }: { s: number }) {
  if (s < 2) return null
  return (
    <g>
      {FIRES.slice(0, s === 2 ? 1 : s === 3 ? 4 : 2).map(([x, y, k], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s === 4 ? k * 0.55 : k})`}>
          <ellipse rx="34" ry="30" cy="-12" fill="url(#hangar-fireglow)" />
          <g className="hangar-fire" style={vars({ '--delay': `${-i * 0.31}s` })}>
            <path d="M-13 0Q-20 -14 -10 -24Q-10 -14 -5 -15Q-8 -32 4 -44Q2 -28 9 -23Q12 -28 11 -33Q21 -17 12 0Z" fill="#F0641E" /><path d="M-8 0Q-12 -9 -5 -15Q-4 -8 0 -10Q-2 -22 5 -29Q4 -18 8 -14Q12 -6 7 0Z" fill="#FFB02E" /><path d="M-4 0Q-6 -6 -1 -9Q1 -13 3 -16Q6 -5 3 0Z" fill="#FFF0B8" />
          </g>
        </g>
      ))}
    </g>
  )
}

const SMOKE = range(7).map((i) => ({ x: 24 + noise(i + 70) * 632, r: 26 + noise(i + 80) * 24, t: 8 + noise(i + 90) * 7 }))

/** Fundo do hangar: tudo o que fica atrás da máquina. s: faixa de dano (0 a 4). */
export const Hangar = memo(function Hangar({ s }: { s: number }) {
  return (
    <g className="hangar">
      <defs>
        <clipPath id="hangar-gate"><circle cx={GATE[0]} cy={GATE[1]} r={GATE_R} /></clipPath>
        <linearGradient id="hangar-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A9C6DF" /><stop offset=".45" stopColor="#DCE9F2" /><stop offset="1" stopColor="#F3F6F7" /></linearGradient>
        <radialGradient id="hangar-sun"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".35" stopColor="#FFFDF4" stopOpacity=".75" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></radialGradient>
        <linearGradient id="hangar-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EDF3F6" stopOpacity="0" /><stop offset="1" stopColor="#EDF3F6" stopOpacity=".92" /></linearGradient>
        <radialGradient id="hangar-wall" gradientUnits="userSpaceOnUse" cx={GATE[0]} cy={GATE[1]} r="380"><stop offset=".4" stopColor="#546475" /><stop offset=".68" stopColor="#323D4A" /><stop offset="1" stopColor="#1A212A" /></radialGradient>
        <linearGradient id="hangar-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5F6F7E" /><stop offset="1" stopColor="#252E39" /></linearGradient>
        <radialGradient id="hangar-plate" cy=".3"><stop offset="0" stopColor="#A9B9C6" /><stop offset="1" stopColor="#5D6D7C" /></radialGradient>
        <linearGradient id="hangar-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EAF6FF" stopOpacity=".34" /><stop offset="1" stopColor="#EAF6FF" stopOpacity="0" /></linearGradient>
        <radialGradient id="hangar-alarm"><stop offset="0" stopColor="#FF3A2A" stopOpacity=".6" /><stop offset="1" stopColor="#FF3A2A" stopOpacity="0" /></radialGradient>
        <radialGradient id="hangar-fireglow"><stop offset="0" stopColor="#FF9A3A" stopOpacity=".55" /><stop offset="1" stopColor="#FF6A1A" stopOpacity="0" /></radialGradient>
        <radialGradient id="hangar-smoke"><stop offset="0" stopColor="#2A2F36" stopOpacity=".5" /><stop offset="1" stopColor="#2A2F36" stopOpacity="0" /></radialGradient>
      </defs>
      <Outside />
      <Walls s={s} />
      <Gate s={s} />
      <Crew s={s} />
      <Lights s={s} />
      <Crane s={s} />
      <Ground s={s} />
      <Console s={s} />
      <Target s={s} />
      <Fires s={s} />
    </g>
  )
})

/** Frente do hangar: a fumaça que se acumula e o tom do alarme sobre tudo. */
export const HangarHaze = memo(function HangarHaze({ s }: { s: number }) {
  return (
    <g className="hangar" pointerEvents="none">
      {s >= 2 && SMOKE.slice(0, s * 2 - 1).map(({ x, r, t }, i) => <circle key={i} className="hangar-puff" cx={x} cy={300} r={r} fill="url(#hangar-smoke)" style={vars({ '--t': `${num(t)}s`, '--delay': `${num(-noise(i + 95) * t)}s` })} />)}
      {s === 3 && <rect width="680" height="330" fill="#FF3A1A" className="hangar-alert" />}
      {s === 4 && <rect width="680" height="330" fill="#0B1420" opacity=".28" />}
    </g>
  )
})
