import type { CSSProperties } from 'react'
import { num, pt, useDef, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { ANDON } from './house'
import { Lattice } from './Lattice'
import { LowerRoof, UpperRoof } from './Roof'
import { Shoji } from './Shoji'
import { type Scene } from './stage'
import { Threshold } from './Threshold'
import { OPENING, UpperFront, UpperWall } from './Upper'

// Loja de shoyu Mizumoto-ya: o que se mexe (luz do sobrado, noren, lanterna) e a ordem das partes paradas.

// A dona da casa (okami-san) que abre a janela do sobrado a 25%, contra a lamparina do quarto: o penteado marumage com o
// pente, a nuca e a manga levada à boca.
const OKAMI = 'M78 165C78.6 157 83 152.6 91 151C95 150.6 99 151.4 105.6 152.6C110.4 154.6 113.4 159 114 165Z'
const OKAMI_FACE = 'M92 151.4C94.4 150 94.6 148.4 94 146C92 142 96 138 103.6 138.6C104.6 140.6 104.4 142.4 104.2 143.6L106 146L104.4 146.8C104.8 149 103.8 150.2 101.6 150.2C101.8 151.4 102.4 152 103.6 152.4L98 154Z'
const OKAMI_HAIR = 'M89.6 146.6C84.6 145.4 82 141.4 83.8 138.4C85.4 136 88 136 89.4 137C90.6 135.2 96 134.4 100 135.4C104.4 136 106 139 104.4 141.4C101 140.4 98 141.4 96.4 143.8C95.6 146.6 92.8 148 89.6 146.6Z'

// Noren: três panos de algodão índigo pendurados por alças na vara; as dobras abrem para baixo e a barra ondula com elas.
const NOREN = [[65, '水'], [101, '本'], [137, '屋']] as const
const CLOTH = 'M0 2.4H34.4L34.8 14C34.4 18 35 20.6 34.6 23.4C32.4 25 30 22.8 27.4 23.8C24.6 25.2 22 23 18.6 24C15.6 25 13 22.8 10 23.8C7 25 3.6 23 -.2 24.2C.4 16 -.2 10 0 2.4Z'
const LOOPS = Array.from({ length: 6 }, (_, k) => `M${num(1 + k * 6.2)} 0h2.4v3h-2.4Z`).join('')
const FOLDS_DARK = 'M4.6 3C5 10 3.6 17 3.4 23.4L6.8 23.6C6.8 16 6 9 5.6 3ZM13.4 3C13.8 11 13 18 12.6 23.4L15.6 24.2C15.8 17 14.8 10 14.4 3ZM23 3C22.4 10 22.6 17 21.8 23.4L25 24.2C25.4 16 24.4 9 24 3ZM31 3C31.6 10 30.6 17 30.4 23.6L33 23.8C33.4 16 32.2 9 32 3Z'
const FOLDS_LIT = 'M8.4 4C8.8 11 8 17 8.4 23.6L10.2 23.6C10.4 16 9.4 10 9.2 4ZM17.6 4C17.4 11 18 17 17.6 23.8L19.6 23.6C19.4 16 18.8 10 18.4 4ZM27 4C27.4 11 26.6 17 27 23.6L28.8 23.6C28.8 16 28 10 27.8 4Z'
const HEM = 'M-.2 23.2C3.6 22 7 24 10 22.8C13 21.8 15.6 24 18.6 23C22 22 24.6 24.2 27.4 22.8C30 21.8 32.4 24 34.6 22.4'

// Lanterna do beiral (nokishita-chōchin) com a marca da casa, apagada até o patrão acendê-la (50%). Origem no meio dela.
const EAVE_LAMP: Pt = [30, 199]
const LANTERN = 'M-3 -8.4C-6 -6 -6.6 -3 -6.6 0C-6.6 3 -6 6 -3 8.4H3C6 6 6.6 3 6.6 0C6.6 -3 6 -6 3 -8.4Z'
const LANTERN_RIBS = [[-6.4, 4.8], [-4.4, 5.8], [-2.3, 6.4], [-0.1, 6.6], [2.1, 6.4], [4.2, 5.9], [6.3, 4.8]].map(([y, r]) => `M${-r} ${y}Q0 ${num(y + 1.5)} ${r} ${y}`).join('')

function Defs({ dawn }: { dawn: boolean }) {
  const def = useDef()
  const [lampX, lampY] = EAVE_LAMP
  const stops = (list: [number, string, number?][]) => list.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)
  return (
    <defs>
      {/* Fio de luar nas quinas: mais forte perto da lua, à direita; no amanhecer, rosado. */}
      <linearGradient id={def.id('shop-moonlit')} x1="0" x2="205" gradientUnits="userSpaceOnUse">
        {stops(dawn ? [[0, '#F0C0A0', 0.35], [1, '#FFD8C0', 0.7]] : [[0, '#7088B8', 0.3], [0.6, '#90A8D8', 0.6], [1, '#C8DCFF', 1]])}
      </linearGradient>
      {[['shop-slope-up', 111, 126], ['shop-slope-low', 169, 184]].map(([id, y1, y2]) => (
        <linearGradient key={id} id={def.id(`${id}`)} x1="0" x2="0" y1={y1} y2={y2} gradientUnits="userSpaceOnUse">
          {stops(dawn ? [[0, '#5A5864'], [1, '#3E3C48']] : [[0, '#2E3547'], [1, '#191E2B']])}
        </linearGradient>
      ))}
      <linearGradient id={def.id('shop-plaster')} x1="0" x2="190" y1="140" y2="124" gradientUnits="userSpaceOnUse">
        {stops(dawn ? [[0, '#A08E80'], [0.6, '#BCA694'], [1, '#D2BCA8']] : [[0, '#43434E'], [0.55, '#5C5E6C'], [1, '#8088A0']])}
      </linearGradient>
      <linearGradient id={def.id('shop-damp')} x1="0" x2="0" y1="0" y2="1">{stops([[0, '#1A221E', 0], [1, '#1A221E', dawn ? 0.45 : 0.7]])}</linearGradient>
      <radialGradient id={def.id('shop-bedroom')} cx="116" cy="158" r="66" gradientUnits="userSpaceOnUse">
        {stops(dawn ? [[0, '#C09058'], [0.5, '#8E6638'], [1, '#5A4028']] : [[0, '#D8923E'], [0.5, '#9A5C24'], [1, '#4A2810']])}
      </radialGradient>
      <linearGradient id={def.id('shop-udatsu')} x1="0" x2="1">
        {stops(dawn ? [[0, '#B09C8C'], [1, '#D8C4B0']] : [[0, '#5A5E70'], [1, '#949EBA']])}
      </linearGradient>
      <radialGradient id={def.id('shop-inside')} cx="112" cy="250" r="112" gradientUnits="userSpaceOnUse">
        {stops([[0, '#D8944A'], [0.45, '#8A5426'], [0.75, '#4A2A14'], [1, '#22130B']])}
      </radialGradient>
      <linearGradient id={def.id('shop-lattice-lit')} x1="0" x2="62" gradientUnits="userSpaceOnUse">{stops([[0, '#4A2A16'], [1, '#B8763A']])}</linearGradient>
      <linearGradient id={def.id('shop-eave-shade')} x1="0" x2="0" y1="0" y2="1">{stops([[0, '#040306', 0.85], [1, '#040306', 0]])}</linearGradient>
      <radialGradient id={def.id('shop-eave-glow')} cx={lampX} cy={lampY} r="34" gradientUnits="userSpaceOnUse">
        {stops([[0, '#FFB458', 0.75], [0.5, '#D8803A', 0.35], [1, '#D8803A', 0]])}
      </radialGradient>
      <linearGradient id={def.id('shop-inuyarai')} x1="0" x2="0" y1="267" y2="292" gradientUnits="userSpaceOnUse">
        {stops(dawn ? [[0, '#6E5A3A'], [0.35, '#B89A68'], [1, '#5A4628']] : [[0, '#3A2E22'], [0.3, '#6E5C46'], [1, '#221A12']])}
      </linearGradient>
      <linearGradient id={def.id('shop-under-noren')} x1="0" x2="0" y1="0" y2="1">{stops([[0, '#5A2A0C', 0.75], [0.7, '#5A2A0C', 0.4], [1, '#5A2A0C', 0]])}</linearGradient>
      <radialGradient id={def.id('shop-room')} cx={ANDON[0]} cy={ANDON[1]} r="46" gradientUnits="userSpaceOnUse">
        {stops([[0, '#FFD890'], [0.25, '#D88E42'], [0.6, '#7A4420'], [1, '#2A150C']])}
      </radialGradient>
      <radialGradient id={def.id('shop-tatami')} cx={ANDON[0]} cy="270" r="44" gradientUnits="userSpaceOnUse">{stops([[0, '#F0C878'], [0.5, '#A08040'], [1, '#4A3A1E']])}</radialGradient>
      <radialGradient id={def.id('shop-andon')} cy=".6">{stops([[0, '#FFFBE4'], [0.6, '#FFE6A0'], [1, '#F0B050']])}</radialGradient>
      <linearGradient id={def.id('shop-flap')} x1="100" x2="166" y1="226" y2="288" gradientUnits="userSpaceOnUse">{stops([[0, '#E8C07C'], [0.5, '#DDB06A'], [1, '#C8934C']])}</linearGradient>
      <radialGradient id={def.id('shop-spill')} cx={ANDON[0]} cy="290" r="88" gradientUnits="userSpaceOnUse" gradientTransform="matrix(1 0 0 .3 0 203)">
        {stops([[0, '#FFC878', 0.9], [0.4, '#F0A048', 0.5], [1, '#C87028', 0]])}
      </radialGradient>
      <linearGradient id={def.id('shop-beam')} x1="0" x2="0" y1="0" y2="1">{stops([[0, '#FFE4A8', 0.7], [0.6, '#FFC070', 0.2], [1, '#FFC070', 0]])}</linearGradient>
      <linearGradient id={def.id('shop-stone')} x1="0" x2="0" y1="0" y2="1">{stops(dawn ? [[0, '#B4A698'], [1, '#7C746E']] : [[0, '#A88860'], [0.4, '#6E6460'], [1, '#474A56']])}</linearGradient>
      <linearGradient id={def.id('shop-board')} x1="0" x2="1" y1="1" y2="0">
        {stops(dawn ? [[0, '#C8B490'], [1, '#EADCC0']] : [[0, '#8A7A60'], [1, '#C6BAA2']])}
      </linearGradient>
      <radialGradient id={def.id('shop-board-lit')} cx="180" cy="274" r="44" gradientUnits="userSpaceOnUse">{stops([[0, '#FFC060', 0.85], [0.5, '#F09A40', 0.4], [1, '#F09A40', 0]])}</radialGradient>
      <linearGradient id={def.id('shop-indigo')} x1="0" x2="0" y1="0" y2="1">{stops([[0, '#101A34'], [0.5, '#1E3058'], [1, '#33426A']])}</linearGradient>
      <linearGradient id={def.id('shop-through')} x1="0" x2="0" y1="0" y2="1">{stops([[0, '#FFA848', 0], [0.4, '#FFA848', 0.05], [1, '#FFA848', 0.42]])}</linearGradient>
      <radialGradient id={def.id('shop-chochin')}>
        {stops([[0, '#FFF4C8'], [0.45, '#FFD080'], [1, '#D8742A']])}
      </radialGradient>
      <linearGradient id={def.id('shop-chochin-off')} x1="0" x2="1">
        {stops(dawn ? [[0, '#8A7864'], [0.6, '#D0BCA0'], [1, '#B8A48C']] : [[0, '#2E2A2E'], [0.6, '#6E6A6E'], [1, '#8E94A8']])}
      </linearGradient>
    </defs>
  )
}

function Noren() {
  const def = useDef()
  return NOREN.map(([x, c], i) => (
    <g key={x} className="odo-noren" style={{ transformOrigin: `${x + 17}px 188px`, '--i': i } as CSSProperties}>
      <g transform={`translate(${x} 188.4)`} fill="none">
        <path d={LOOPS} fill="#142040" stroke="#0A1020" strokeWidth={0.3} />
        <path d={CLOTH} fill={def.url('shop-indigo')} />
        <path d={FOLDS_DARK} fill="#060B1C" opacity={0.45} />
        <path d={FOLDS_LIT} fill="#7C92C8" opacity={0.22} />
        {/* O papel aceso atravessa o pano: mais na barra, e mais ainda na letra, que o índigo não tingiu. */}
        <path d={CLOTH} fill={def.url('shop-through')} />
        <text x="17.2" y="18.4" fontSize="13" textAnchor="middle" fill="#FFEBC4" fontFamily="serif">{c}</text>
        <path d={FOLDS_DARK} fill="#1A1408" opacity={0.22} />
        <path d={HEM} stroke="#0C1428" strokeWidth={0.5} strokeDasharray="1.4 .8" />
        <path d="M34.6 3L34.8 14" stroke="#90A8D8" strokeWidth={0.4} opacity={0.5} />
      </g>
    </g>
  ))
}

function EaveLamp({ lit }: { lit: boolean }) {
  const def = useDef()
  return (
    <g className="odo-noren" style={{ transformOrigin: `${EAVE_LAMP[0]}px 184px` }}>
      <g transform={`translate(${pt(EAVE_LAMP)})`} fill="none">
        <path d="M0 -15V-10M-2 -9.4Q0 -13 2 -9.4" stroke="#0E0A0A" strokeWidth={0.7} />
        <path d={LANTERN} fill={def.url(lit ? 'shop-chochin' : 'shop-chochin-off')} />
        <path d={LANTERN_RIBS} stroke={lit ? '#A85A1E' : '#1E1A1E'} strokeWidth={0.4} opacity={0.7} />
        <path d={LANTERN_RIBS} stroke="#FFF6D8" strokeWidth={0.3} opacity={lit ? 0.6 : 0.2} transform="translate(0 .6)" />
        <circle r="3.6" stroke="#2A1408" strokeWidth={0.7} />
        <text y="1.8" fontSize="5" textAnchor="middle" fill="#2A1408" fontFamily="serif">水</text>
        <path d="M-3.4 -9.6H3.4V-7.8H-3.4ZM-3.4 7.8H3.4V9.6H-3.4Z" fill="#120C0C" />
        <path d="M1 -9.4H3.2M1 8H3.2" stroke="#8A7A78" strokeWidth={0.4} />
        <path d="M0 9.6V11M-.8 11h1.6l.4 4h-2.4Z" fill="#6A2420" stroke="#6A2420" strokeWidth={0.4} />
        {lit && <circle className="odo-flame" r="24" fill={def.url('odo-lamp')} />}
        {/* Mariposas rodando a lanterna acesa do beiral. */}
        {lit && [0, 1].map((i) => (
          <g key={i} className="odo-moth" style={{ '--i': i } as CSSProperties}>
            <path d="M7 0L5.4 -1.7L6.5 0L5.4 1.7Z" fill="#E8DCC0" opacity={0.85} />
          </g>
        ))}
      </g>
    </g>
  )
}

export function Shop(scene: Scene) {
  const { s, lure, dawn } = scene
  return (
    <g>
      <Defs dawn={dawn} />
      <UpperWall {...scene} />
      {s >= 2 && <path className="odo-window" d={OPENING} fill="#FFB850" />}
      {s === 3 && (
        <g>
          <path d={OKAMI} fill="#2A1626" />
          <path d={OKAMI_FACE} fill="#A8663E" />
          <path d={OKAMI_HAIR} fill="#0C0708" />
          <path d="M104.2 143.6L106 146L104.4 146.8C104.8 149 103.8 150.2 101.6 150.2M105.6 152.6C110.4 154.6 113.4 159 114 165" fill="none" stroke="#FFD890" strokeWidth={0.7} />
          <path d="M102.2 143.8h1.4" stroke="#3A160E" strokeWidth={0.7} />
          <path d="M84.6 135.4L95 138.4" stroke="#F0C468" strokeWidth={0.9} />
        </g>
      )}
      <Still name={`odo-shop-${s}-${lure}`} box={[0, 80, 260, 250]}>
        <UpperFront {...scene} />
        <UpperRoof {...scene} />
        <Lattice {...scene} />
        <Shoji {...scene} />
        <Threshold {...scene} />
        <LowerRoof {...scene} />
        <path d="M61 189.6H175" stroke="#2A1C10" strokeWidth={1.6} />
        <path d="M61 189.1H175" stroke="#8A6E48" strokeWidth={0.4} />
      </Still>
      <Noren />
      <EaveLamp lit={s >= 2 && !lure && !dawn} />
    </g>
  )
}
