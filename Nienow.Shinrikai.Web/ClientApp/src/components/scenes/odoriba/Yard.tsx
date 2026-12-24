import type { CSSProperties } from 'react'
import { noise, num, useDef } from '../../battle/art'
import { Still } from '../Still'
import { disc } from './house'
import { tone, type Scene } from './stage'

// Quintal da loja: os barris de shoyu, os fardos de sal e o varal dos tenugui. A loja acesa aquece o lado esquerdo de cada
// coisa; a lua, do alto e da direita, risca o direito.

// O rato que sai de trás dos barris enquanto a gata da casa está fora dançando, e corre quando a loja acorda.
const MOUSE = 'M0 0C-.6 -1.4 .6 -3 3 -3C4 -3 4.6 -2.8 5.2 -2.2L7.4 -.7L6.8 -.1H1.4Z'
const MOUSE_TAIL = 'M.2 -.4Q-3 -1 -4.4 .4Q-5.6 1.8 -7.6 1'
// Barris: centro, meia-altura e largura; o de cima apoiado nos dois de baixo.
const BARRELS = [[204.4, 278, 20], [228, 278, 20], [216.2, 256, 18]]
const cask = ([x, y, w]: number[]) => {
  const [l, r] = [x - w / 2, x + w / 2]
  const ring = (dy: number, out: number) => `M${num(l - out)} ${y + dy}Q${x} ${y + dy + 3.4} ${num(r + out)} ${y + dy}`
  const staves = [-0.4, -0.27, -0.12, 0.05, 0.21, 0.35, 0.45].map((k) => x + k * w)
  return {
    body: `M${l} ${y - 11}L${l - 1} ${y + 9}Q${x} ${y + 13.4} ${r + 1} ${y + 9}L${r} ${y - 11}Z`,
    rim: disc(x, y - 11, w / 2, 2.5),
    lid: disc(x, y - 10.7, w / 2 - 1.3, 1.8),
    staves: staves.map((sx) => `M${num(sx)} ${num(y - 8.8)}L${num(x + (sx - x) * 1.08)} ${num(y + 11)}`).join(''),
    grain: staves.map((sx, i) => `M${num(sx + 1)} ${num(y - 6 + noise(sx) * 5)}l${num(noise(i) * 0.6 - 0.3)} ${num(5 + noise(sx + 3) * 6)}`).join(''),
    // Arcos de bambu trançado (taga).
    hoops: ring(-6, 0.2) + ring(-3.9, 0.3) + ring(5.4, 0.8),
    braid: Array.from({ length: 11 }, (_, k) => {
      const u = (k + 0.5) / 11
      const dip = 4 * u * (1 - u) * 1.7
      return [-6, -3.9, 5.4].map((dy) => `M${num(l + u * w - 0.5)} ${num(y + dy + dip - 0.5)}l1 1`).join('')
    }).join(''),
    label: `M${x - 4.4} ${num(y - 1.6)}Q${x} ${num(y - 0.6)} ${x + 4.4} ${num(y - 1.6)}V${num(y + 5)}Q${x} ${num(y + 6)} ${x - 4.4} ${num(y + 5)}Z`,
    moon: `M${num(r - 0.3)} ${num(y - 10)}L${num(r + 0.6)} ${num(y + 8.6)}`,
    warm: `M${num(l + 0.6)} ${num(y - 9.4)}L${num(l - 0.3)} ${num(y + 9)}`,
  }
}
const CASKS = BARRELS.map(cask)

// Fardos de palha (tawara) de sal, a matéria-prima do shoyu com a soja e o trigo, deitados ao pé dos barris: x, y.
const TAWARA = [[214, 296], [234.6, 297]]
const TAWARA_BODY = 'M-8.6 -4.4C-5 -5.2 5 -5.2 8.6 -4.4C10.6 -2.6 10.6 2.6 8.6 4.4C5 5 -5 5 -8.6 4.4C-7.2 2.6 -7.2 -2.6 -8.6 -4.4Z'
const TAWARA_END = disc(-8.6, 0, 2, 4.4)
const TAWARA_STRAW = Array.from({ length: 30 }, (_, k) => `M${num(-6.6 + noise(k + 1500) * 13)} ${num(-4 + noise(k + 1530) * 8)}h${num(1.4 + noise(k + 1560) * 2.4)}`).join('')
const TAWARA_ROPES = 'M-4.8 -5C-3.8 -2 -3.8 2 -4.8 4.9M-.8 -5.1C.2 -2 .2 2 -.8 5M6 -4.9C7 -2 7 2 6 4.8'
const TAWARA_SPIRAL = 'M-8.6 -2.8C-7.4 -2 -7.4 2 -8.6 2.8C-9.8 2 -9.8 -1.4 -8.7 -1.4C-8 -1 -8 1 -8.7 1.2'

// Varal: as duas tesouras de bambu, a vara e os tenugui pendurados (o do patrão com a marca da loja, o do aprendiz de listras).
const LEGS = 'M246 300L262 223M262 300L246 223M304 300L320 223M320 300L304 223'
const LEG_NODES = [250, 268, 285].flatMap((y) => [[246, 262], [262, 246], [304, 320], [320, 304]].map(([foot, head]) => `M${num(foot + ((head - foot) * (300 - y)) / 77 - 1.2)} ${y}h2.4`)).join('')
const LASHINGS = [[254, 261.5], [312, 261.5], [246.8, 227], [261.2, 227], [304.8, 227], [319.2, 227]].map(([x, y]) => `M${x - 1.8} ${y - 1.6}l3.6 3.2M${x - 1.8} ${y}l3.6 1.8M${x + 1.8} ${y - 1.6}l-3.6 3.2`).join('')
const POLE_NODES = [256, 284, 298, 324].map((x) => `M${x} 225.6v2.8`).join('')
const LEG_SHADOWS = 'M246 300L226 305M262 300L240 306M304 300L284 305M320 300L298 306'
// O pano dobra por cima da vara e cai em pregas frouxas; a barra é cortada sem bainha (kirippanashi) e desfia.
const MASTER = 'M261.8 225.6Q271 224.6 280.2 225.6C280.8 236 279.4 248 280.4 261.4C278 263.4 276 261 273.4 262C270.4 263.4 268.4 261.2 265.6 262.4C264 263 262.8 262.4 261.6 261.6C262.6 250 261.2 238 261.8 225.6Z'
const MASTER_FOLDS = 'M264.6 228C265.6 240 263.8 252 264.4 262L267.4 261.8C266.4 250 267.4 238 266 228ZM276.6 228C275.6 240 277.4 250 275.4 261.4L277.8 261.8C279 250 277.4 238 278.2 228Z'
const MASTER_GLOW = 'M269 228C269.8 240 268.4 252 269.4 261.8L272.4 262C271.6 250 272.6 238 271.4 228Z'
const MASTER_FRAY = 'M262.4 262l-.3 1.8M264.8 262.6v1.6M268 261.8l-.2 1.8M271 262.6l.2 1.6M274.6 261.8v1.8M278 262l.4 1.8'
const DETCHI = 'M287.8 225.6Q296 224.6 304.2 225.6C304.8 236 303.6 246 304.4 257.4C302 259.4 300 257 297.4 258.2C294.6 259.4 292.4 257 290 258.4C289 258.6 288.2 258.2 287.6 257.6C288.4 246 287.2 236 287.8 225.6Z'
const DETCHI_STRIPES = 'M290 225.5C290.8 236 289.4 248 290.2 258.2M293.8 225.2C294.4 236 293.2 248 293.8 257.8M298 225.2C297.4 236 298.8 248 297.8 258M301.8 225.4C302.4 236 301.2 248 302 258.4'
const DETCHI_FOLDS = 'M291.4 228C292.4 238 290.8 248 291.4 257.8L293.4 257.6C292.8 248 293.8 238 292.8 228ZM299.6 228C298.8 238 300.4 248 299 257.6L301.2 258.2C302 248 300.4 238 301 228Z'

export function Yard({ s, lure, dawn }: Scene) {
  const def = useDef()
  return (
    <g fill="none">
      <defs>
        <linearGradient id={def.id('yard-cask')} x1="0" x2="1">
          {(dawn ? ['#A87848', '#C89A64', '#8A6038', '#5E4028', '#7A5C48'] : ['#9A6434', '#7A4E2A', '#4A2E1C', '#22161A', '#3A3646']).map((color, i) => <stop key={i} offset={i / 4} stopColor={color} />)}
        </linearGradient>
        <linearGradient id={def.id('yard-straw')} x1="0" x2="0" y1="0" y2="1">
          {(dawn ? ['#D8C488', '#B09A5E', '#5E4E2C'] : ['#8C8678', '#6A5E40', '#2A2416']).map((color, i) => <stop key={i} offset={i / 2} stopColor={color} />)}
        </linearGradient>
        {/* A lua atravessa o algodão: o pano clareia para a barra e para a direita. */}
        <linearGradient id={def.id('yard-indigo')} x1="0" x2="1" y1="0" y2=".6">
          {(dawn ? ['#2A4470', '#4A70A8'] : ['#1A2A50', '#3E5E9C']).map((color, i) => <stop key={i} offset={i} stopColor={color} />)}
        </linearGradient>
        <linearGradient id={def.id('yard-cotton')} x1="0" x2="1" y1="0" y2=".6">
          {(dawn ? ['#D8CCC0', '#FFF4E4'] : ['#8A90A8', '#DDE4F4']).map((color, i) => <stop key={i} offset={i} stopColor={color} />)}
        </linearGradient>
      </defs>

      <Still name={`odo-yard-${s}-${lure}`} box={[160, 206, 190, 110]}>
        {/* Dentro da imagem o fill do grupo de fora não vale. */}
        <g fill="none">
          {/* Sombra no chão, deitada para a esquerda, longe da lua. */}
          <path d={disc(216, 295.4, 31, 7)} fill="#030508" opacity={dawn ? 0.15 : 0.3} />
          <path d={disc(218, 296, 26, 5.4)} fill="#030508" opacity={dawn ? 0.2 : 0.45} />
          <path d={LEG_SHADOWS} stroke="#030508" strokeWidth={2} strokeLinecap="round" opacity={dawn ? 0.15 : 0.35} />
          {s < 2 && (
            <g transform="translate(248 298)">
              <path d="M-1 .2H8" stroke="#030508" strokeWidth={0.8} opacity={0.6} />
              <path d={MOUSE_TAIL} stroke="#6A5A58" strokeWidth={0.4} />
              <path d={MOUSE} fill="#4A4444" />
              <path d="M1 -2.2Q3 -3.6 5 -2.4" stroke="#8E96B0" strokeWidth={0.4} />
              <circle cx="4" cy="-3" r="1" fill="#7A6260" stroke="#2A2422" strokeWidth={0.2} />
              <circle cx="5.6" cy="-1.6" r="0.35" fill="#0E0A08" />
              <path d="M7 -.8l2 -.6M7 -.6l2 .4" stroke="#8A8480" strokeWidth={0.15} />
            </g>
          )}

          {CASKS.map((part, i) => {
            const [x, y] = BARRELS[i]
            return (
              <g key={i}>
                <path d={part.body} fill={def.url('yard-cask')} stroke="#140C08" strokeWidth={0.5} />
                <path d={part.grain} stroke={tone(dawn, ['#B07C48', '#E0B47C'])} strokeWidth={0.3} opacity={0.45} />
                <path d={part.staves} stroke="#1C100A" strokeWidth={0.5} opacity={0.75} />
                <path d={part.label} fill={tone(dawn, ['#B8A888', '#EADCC0'])} />
                <text x={x} y={y + 3.9} fontSize="5" textAnchor="middle" fill="#1E140E" fontFamily="serif">醤</text>
                <circle cx={x + 3} cy={num(y - 0.2)} r="0.8" stroke="#A8302A" strokeWidth={0.4} />
                <path d={part.hoops} stroke="#1A110A" strokeWidth={1.9} />
                <path d={part.hoops} stroke={tone(dawn, ['#5A4426', '#9A7A48'])} strokeWidth={1.1} />
                <path d={part.braid} stroke={tone(dawn, ['#A08450', '#E0C484'])} strokeWidth={0.4} opacity={0.7} />
                <path d={part.rim} fill={tone(dawn, ['#6E5034', '#C49A68'])} stroke="#140C08" strokeWidth={0.4} />
                <path d={part.lid} fill={tone(dawn, ['#2C1D13', '#7E5C3A'])} />
                <path d={`M${x - 5} ${num(y - 10.8)}h10M${x - 3} ${num(y - 9.7)}h7`} stroke="#120A06" strokeWidth={0.3} />
                <path d={disc(x + 3.6, y - 10.9, 0.9, 0.5)} fill={tone(dawn, ['#8E7050', '#E0C090'])} />
                <path d={part.warm} stroke="#FFB458" strokeWidth={0.7} opacity={dawn ? 0.3 : 0.7} />
                <path d={part.moon} stroke={tone(dawn, ['#9AB0E0', '#FFDCC0'])} strokeWidth={0.6} opacity={0.75} />
                <path d={`M${num(x)} ${y - 13.4}a${BARRELS[i][2] / 2} 2.5 0 0 1 ${BARRELS[i][2] / 2} 2.4`} stroke={tone(dawn, ['#9AB0E0', '#FFDCC0'])} strokeWidth={0.4} opacity={0.6} />
              </g>
            )
          })}
          {/* Onde o de cima pesa sobre os de baixo. */}
          <path d="M206.6 265.4Q216.2 270.4 225.8 265.4L227 268.4Q216.2 272.6 205.4 268.4Z" fill="#050306" opacity={0.5} />

          {TAWARA.map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path d="M-11 3.6H10L8 5.8H-13Z" fill="#030508" opacity={0.6} />
              <path d={TAWARA_BODY} fill={def.url('yard-straw')} stroke="#1C160C" strokeWidth={0.4} />
              <path d={TAWARA_STRAW} stroke={tone(dawn, ['#A89A70', '#F0DCA0'])} strokeWidth={0.3} opacity={0.6} />
              <path d={TAWARA_ROPES} stroke="#1E170C" strokeWidth={1.4} />
              <path d={TAWARA_ROPES} stroke={tone(dawn, ['#8E8060', '#D8C080'])} strokeWidth={0.9} />
              <path d={TAWARA_ROPES} stroke="#3E3420" strokeWidth={0.9} strokeDasharray=".25 .55" />
              <path d={TAWARA_END} fill={tone(dawn, ['#7A6238', '#C0A464'])} stroke="#1C160C" strokeWidth={0.4} />
              <path d={TAWARA_SPIRAL} stroke="#33280F" strokeWidth={0.4} />
              <path d="M-6 -4.9H7" stroke={tone(dawn, ['#A8B4D4', '#FFECC8'])} strokeWidth={0.4} opacity={0.7} />
              <text x="3.2" y="1.7" fontSize="4.4" textAnchor="middle" fill="#1A130A" fontFamily="serif" opacity={0.75}>塩</text>
            </g>
          ))}

          {/* Varal dos tenugui: o do patrão some quando ela salta do shōji; o do aprendiz, quando um gato da roda o leva. */}
          <path d={LEGS} stroke="#16130A" strokeWidth={2.6} strokeLinecap="round" />
          <path d={LEGS} stroke={tone(dawn, ['#5C5434', '#9C8A54'])} strokeWidth={1.9} strokeLinecap="round" />
          <path d={LEGS} stroke={tone(dawn, ['#A8B4C8', '#F0E0B0'])} strokeWidth={0.4} opacity={0.6} transform="translate(.6 0)" />
          <path d={LEG_NODES} stroke="#1E1A0E" strokeWidth={0.6} />
          <path d="M239 227H327" stroke="#16130A" strokeWidth={3} strokeLinecap="round" />
          <path d="M239 227H327" stroke={tone(dawn, ['#6E6440', '#B09C60'])} strokeWidth={2.2} strokeLinecap="round" />
          <path d="M239 226.3H327" stroke={tone(dawn, ['#B8C4DC', '#FFF0C4'])} strokeWidth={0.5} opacity={0.75} />
          <path d={POLE_NODES} stroke="#1E1A0E" strokeWidth={0.7} />
          <path d={LASHINGS} stroke="#120E08" strokeWidth={0.7} />
          {/* O prendedor de bambu rachado que segurava o tenugui do patrão, vazio depois que ela o levou. */}
          {!lure && <path d="M270 225.2v4M272 225.2v4" stroke={tone(dawn, ['#8A8058', '#C8B478'])} strokeWidth={0.8} />}
        </g>
      </Still>

      {lure && (
        <g className="odo-hanging">
          <path d={MASTER} fill={def.url('yard-indigo')} />
          <circle cx="271" cy="245" r="4.6" stroke="#D8DCE8" strokeWidth={0.8} />
          <text x="271" y="247.1" fontSize="5.8" textAnchor="middle" fill="#D8DCE8" fontFamily="serif">水</text>
          <path d="M263.6 255.6q1.6 .5 3.2 0M269.4 256q1.6 .4 3.2 0M275 255.6q1.4 .5 3 0" stroke="#D8DCE8" strokeWidth={0.6} opacity={0.7} />
          <path d={MASTER_FOLDS} fill="#070D20" opacity={0.42} />
          <path d={MASTER_GLOW} fill="#A8C0F0" opacity={0.16} />
          <path d="M261.8 229.2Q271 230.6 280.2 229.2V225.6H261.8Z" fill="#070D20" opacity={0.3} />
          <path d="M262 225.8Q271 224.8 280 225.8M280.2 227C280.6 238 279.6 250 280.4 261" stroke="#A8C0F0" strokeWidth={0.5} opacity={0.75} />
          <path d={MASTER_FRAY} stroke="#4A689C" strokeWidth={0.3} />
          <path d="M265 234.6c1.4 -1 3.2 .2 2.4 1.4c-1.2 1 -3 .2 -2.4 -1.4Z" fill="#2A1A18" opacity={0.4} />
        </g>
      )}
      {(lure || s === 0) && (
        <g className="odo-hanging" style={{ '--i': 1 } as CSSProperties}>
          <path d={DETCHI} fill={def.url('yard-cotton')} />
          <path d={DETCHI_STRIPES} stroke={tone(dawn, ['#34507E', '#4A6A9A'])} strokeWidth={1.1} />
          <path d={DETCHI_FOLDS} fill="#0E1428" opacity={0.3} />
          <path d="M287.8 229Q296 230.4 304.2 229V225.6H287.8Z" fill="#0E1428" opacity={0.25} />
          <path d="M288 225.8Q296 224.8 304 225.8M304.2 227C304.6 238 303.6 248 304.4 257" stroke="#F4F8FF" strokeWidth={0.5} opacity={0.8} />
          <path d="M288.6 258l-.2 1.6M292 258v1.6M295.8 258.4v1.4M299.6 257.8l.2 1.6M303.4 258l.2 1.4" stroke="#C8CEDC" strokeWidth={0.3} />
        </g>
      )}
    </g>
  )
}
