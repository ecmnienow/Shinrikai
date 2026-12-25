import { noise, num, useDef } from '../../battle/art'
import { crest, GOLD, VERMILION } from './silk'
import { tongue } from './coat'

const LIPS = '#D6102C'

export function CharmDefs() {
  const def = useDef()
  return (
    <>
      <radialGradient id={def.id('nogi-lantern')} cx=".5" cy=".6" r=".62">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".3" stopColor="#DDF1FF" />
        <stop offset=".7" stopColor="#A9D2F2" />
        <stop offset="1" stopColor="#5E8CC0" />
      </radialGradient>
      <linearGradient id={def.id('nogi-lacquer')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0C0808" />
        <stop offset=".36" stopColor="#5A4440" />
        <stop offset=".5" stopColor="#241A18" />
        <stop offset="1" stopColor="#0A0606" />
      </linearGradient>
      <radialGradient id={def.id('nogi-bell')} cx=".36" cy=".3" r=".8">
        <stop offset="0" stopColor="#FFF2C0" />
        <stop offset=".4" stopColor={GOLD} />
        <stop offset="1" stopColor="#7A5416" />
      </radialGradient>
      <radialGradient id={def.id('nogi-gofun')} cx=".58" cy=".3" r=".85">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".6" stopColor="#F6F0E6" />
        <stop offset="1" stopColor="#C6B8AC" />
      </radialGradient>
      <linearGradient id={def.id('nogi-paulownia')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#B08A5E" />
        <stop offset="1" stopColor="#6A4A2C" />
      </linearGradient>
    </>
  )
}

// Papel esticado nos aros de bambu: cada gomo tem a luz em cima e a sombra do aro embaixo.
const RIBS = Array.from({ length: 9 }, (_, k) => {
  const y = 13.6 + k * 2.9
  const w = 7 + 5 * Math.sin((Math.PI * (k + 0.9)) / 9.8)
  return { y, w }
})
const RIB_LINES = RIBS.map(({ y, w }) => `M${num(-w)} ${num(y)}Q0 ${num(y + 1.7)} ${num(w)} ${num(y)}`).join('')
const LANTERN_CREST = crest([0, 9.8], 1.5)
const TASSEL = Array.from({ length: 9 }, (_, k) => {
  const spread = k - 4
  return `M${num(-1.8 + k * 0.45)} 50.4q${num(spread * 0.14)} 3 ${num(spread * 0.24 + noise(5900 + k) * 0.4)} ${num(6 + noise(5920 + k) * 1.6)}`
}).join('')

/** Lanterna de papel (chōchin) pendurada na vara, com a chama azul acesa por dentro; a origem é a ponta da vara. */
export function Lantern() {
  const def = useDef()
  return (
    <>
      <circle cy="26" r="52" fill={def.url('nogi-glow')} opacity={0.5} />
      <circle className="nogitsune-lantern-pulse" cy="26" r="34" fill={def.url('nogi-glow')} />
      <path d="M0 -1C1.6 -0.6 1.8 1.2 0.6 2C-0.8 2.6 -1.8 1.4 -1.2 0.2M0.2 2V7.6" fill="none" stroke="#4A3826" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M-4.6 8.4C-4 4.6 4 4.6 4.6 8.4" fill="none" stroke="#1E1614" strokeWidth={0.7} />
      <path d="M-7 11.4C-13 16 -13 34 -7 38.6H7C13 34 13 16 7 11.4Z" fill={def.url('nogi-lantern')} stroke="#5E8CC0" strokeWidth={0.5} />
      <path className="nogitsune-lantern-flame" d={tongue(0, 32, 3.4, 13, 0.6)} fill="#4A90DD" opacity={0.5} />
      <path className="nogitsune-lantern-flame" d={tongue(0, 32.6, 2, 7.6, 0.3)} fill="#FFFFFF" opacity={0.9} />
      <path d={RIB_LINES} fill="none" stroke="#5E8CC0" strokeWidth={0.55} opacity={0.75} />
      <path d={RIB_LINES} fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.6} transform="translate(0 .8)" />
      <path d="M-11.4 20C-12.4 25 -11.8 31 -9.6 35" fill="none" stroke="#3E6CA4" strokeWidth={1.6} strokeLinecap="round" opacity={0.3} />
      <path d="M8.6 15C11 19 11.8 25 11 30" fill="none" stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" opacity={0.6} />
      <g textAnchor="middle" fontFamily="serif" fontSize="7.4">
        <text y="28" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={0.9} opacity={0.5}>稲荷</text>
        <text y="28" fill={VERMILION}>稲荷</text>
      </g>
      <rect x="-7.4" y="7.6" width="14.8" height="4.2" rx="1" fill={def.url('nogi-lacquer')} />
      <path d="M-7.2 11.2H7.2M-7.2 8.4H7.2" stroke={GOLD} strokeWidth={0.4} opacity={0.9} />
      <path d={LANTERN_CREST.ears} fill={GOLD} />
      <rect x="-7.4" y="38.2" width="14.8" height="4.2" rx="1" fill={def.url('nogi-lacquer')} />
      <path d="M-7.2 38.9H7.2M-7.2 41.8H7.2" stroke={GOLD} strokeWidth={0.4} opacity={0.9} />
      <path d="M0 42.4V45.4M0 48.2V50" stroke={VERMILION} strokeWidth={0.8} />
      <path d="M-1.8 46.8L0 45L1.8 46.8L0 48.6Z" fill={VERMILION} stroke="#7A2214" strokeWidth={0.3} />
      <path d="M-1.9 50H1.9V51.4H-1.9Z" fill={GOLD} />
      <path d={TASSEL} fill="none" stroke={VERMILION} strokeWidth={0.55} strokeLinecap="round" />
    </>
  )
}

/** Ponta da vara de bambu, de onde a lanterna pende. */
export const POLE_TIP = 54
/** Vara de bambu ao longo do eixo x, com os nós e a luz no alto dela; a origem é a mão que a segura. */
export const Pole = () => (
  <g strokeLinecap="round">
    <path d="M-10 0H54" stroke="#4A3220" strokeWidth={2.6} />
    <path d="M-10 0H54" stroke="#8A6A42" strokeWidth={1.7} />
    <path d="M8 -.5H52" stroke="#D8BE8C" strokeWidth={0.5} opacity={0.8} />
    <path d="M14 -1.4V1.4M29 -1.4V1.4M42.6 -1.4V1.4" stroke="#3A2616" strokeWidth={0.9} />
  </g>
)

// Flor de tsumami: pétalas de seda dobradas em pinça, em duas voltas, com o miolo de contas.
const PETAL = 'M0 0C-2.4 -1.4 -2.7 -4.6 0 -7C2.7 -4.6 2.4 -1.4 0 0Z'
const STRIPS = [-3.4, -1.7, 1.7, 3.4]

/** Kanzashi: a flor de seda, as fitinhas de prata e o guizo de Inari no cordão (bell é o balanço dele). */
export function Kanzashi() {
  const def = useDef()
  return (
    <>
      <path d="M-4 1L9 -5" stroke="#8A6A2E" strokeWidth={0.9} strokeLinecap="round" />
      {STRIPS.map((x, k) => (
        <g key={x} className="nogitsune-strip" style={{ animationDelay: `${-k * 0.4}s` }}>
          <path d={`M${x} 2V${8 + (k % 3)}`} stroke="#B9C2D8" strokeWidth={0.3} />
          <path d={`M${x - 0.7} ${8 + (k % 3)}h1.4l-0.2 3.4l-0.5 0.8l-0.5 -0.8Z`} fill="#DDE4F2" stroke="#8E98B4" strokeWidth={0.2} />
        </g>
      ))}
      {Array.from({ length: 8 }, (_, k) => (
        <g key={k} transform={`rotate(${k * 45 + 22})`}>
          <path d={PETAL} fill={VERMILION} stroke="#7A2214" strokeWidth={0.3} />
          <path d="M0 -0.6C0.9 -2.4 1 -4.4 0 -6.2" fill="none" stroke="#7A2214" strokeWidth={0.4} opacity={0.6} />
          <path d="M-0.8 -1.6C-1.6 -3 -1.4 -4.6 -0.4 -5.8" fill="none" stroke="#FFB49A" strokeWidth={0.45} strokeLinecap="round" opacity={0.8} />
        </g>
      ))}
      {Array.from({ length: 6 }, (_, k) => (
        <g key={k} transform={`rotate(${k * 60}) scale(.6)`}>
          <path d={PETAL} fill="#FFFFFF" stroke="#B9B2C4" strokeWidth={0.4} />
          <path d="M0 -0.6C0.9 -2.4 1 -4.4 0 -6.2" fill="none" stroke="#C9A2A8" strokeWidth={0.5} opacity={0.7} />
        </g>
      ))}
      <circle r="1.5" fill={def.url('nogi-bell')} stroke="#7A5416" strokeWidth={0.2} />
      <path d="M-0.8 -0.4h0.1M0.1 -0.9h0.1M0.7 0h0.1M-0.1 0.6h0.1" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" />
      <g className="nogitsune-bell-gust"><g className="nogitsune-bell">
        <path d="M0 2V11.8" stroke="#7A2214" strokeWidth={1} />
        <path d="M0 2V11.8" stroke="#F08A6E" strokeWidth={0.6} strokeDasharray="0.8 0.7" />
        <path d="M-1.4 6.4C-2.6 5 -0.8 4.4 0 6C0.8 4.4 2.6 5 1.4 6.4C0.8 7.2 -0.8 7.2 -1.4 6.4Z" fill={VERMILION} stroke="#7A2214" strokeWidth={0.25} />
        <circle cy="14.4" r="2.8" fill={def.url('nogi-bell')} stroke="#7A5416" strokeWidth={0.35} />
        <path d="M-2.7 14.2C-1 15 1 15 2.7 14.2M0 15.2V16.6" fill="none" stroke="#5E3E0E" strokeWidth={0.5} strokeLinecap="round" />
        <circle cy="15" r="0.55" fill="#3E2808" />
        <circle cx="-0.9" cy="13.2" r="0.5" fill="#FFFFFF" opacity={0.9} />
      </g></g>
    </>
  )
}

// Kitsune-men de Inari, centrada em (0, 0): madeira coberta de gofun, orelhas vermelhas por dentro, olhos de ouro em fenda
// e as pinturas da testa e da bochecha.
const MASK = 'M0 -12C5 -12 8.6 -9.6 10 -5L12.6 -15L15 -2C15.6 3 13 8.6 8 12C5 14 2.4 15.4 0 15.4C-2.4 15.4 -5 14 -8 12C-13 8.6 -15.6 3 -15 -2L-12.6 -15L-10 -5C-8.6 -9.6 -5 -12 0 -12Z'
const BOTH = (d: string, opt: { fill?: string; stroke?: string; w?: number; o?: number }) => [1, -1].map((k) => (
  <path key={k} d={d} transform={k < 0 ? 'scale(-1 1)' : undefined} fill={opt.fill ?? 'none'} stroke={opt.stroke} strokeWidth={opt.w} strokeLinecap="round" opacity={opt.o} />
))

function MaskFace() {
  const def = useDef()
  return (
    <g>
      <path d={MASK} fill="#6A4A3A" transform="translate(-1 1.1)" />
      <path d={MASK} fill={def.url('nogi-gofun')} stroke="#7A6A60" strokeWidth={0.5} />
      {BOTH('M11 -7.6L12.4 -12.6L13.8 -4.6C13 -5.8 12 -6.8 11 -7.6Z', { fill: VERMILION })}
      {BOTH('M12.1 -8.4L12.5 -11L13.2 -6.6', { stroke: GOLD, w: 0.35, o: 0.9 })}
      {/* Órbita, maçã do rosto e a lateral do focinho: o relevo que o gofun branco deixa ver. */}
      {BOTH('M2.4 -0.6C4.6 -3.4 8.8 -3 10.4 0.4C8.6 3.4 4.4 3.6 2.4 -0.6Z', { fill: '#A8968C', o: 0.28 })}
      {BOTH('M2.2 3C3.4 6 3.6 9 2.4 12.4C5.4 11.4 7.8 9.4 9 7C6.4 7 3.8 5.6 2.2 3Z', { fill: '#A8968C', o: 0.22 })}
      {BOTH('M3 2C5 -0.4 7.6 -0.4 9.2 1.2C7.2 1 5 1.4 3 2Z', { fill: GOLD })}
      {BOTH('M2.6 2.2C4.8 -0.6 7.8 -0.8 9.8 1', { stroke: '#1E1614', w: 0.9 })}
      {BOTH('M3.4 2.4C5.2 1.8 7.4 1.6 9 1.8', { stroke: '#1E1614', w: 0.4 })}
      {BOTH('M2.8 -1.4C4.8 -5 8 -5.4 10.4 -2.6C8 -4 5 -3.4 2.8 -1.4Z', { fill: VERMILION })}
      {BOTH('M4.6 6.2C7 5.8 9.6 6.2 12 7.6M5 7.8C7 7.8 9 8.6 10.6 10', { stroke: VERMILION, w: 0.6, o: 0.9 })}
      {BOTH('M2.4 7.6L8.4 6.8M2.4 8.6L8 9.4', { stroke: '#6A5A50', w: 0.22, o: 0.7 })}
      {/* Joia flamejante (hōju) na testa. */}
      <path d="M0 -10.6C1.6 -8.6 2 -7 1.2 -5.6C0.6 -4.8 -0.6 -4.8 -1.2 -5.6C-2 -7 -1.6 -8.6 0 -10.6Z" fill={GOLD} stroke="#8A5E1E" strokeWidth={0.3} />
      {BOTH('M1.8 -9.6C3 -8 3.2 -6 2 -4.4', { stroke: VERMILION, w: 0.6 })}
      <path d="M-1.6 4.4C-1.4 3.4 1.4 3.4 1.6 4.4C1.4 5.8 0.6 6.4 0 6.4C-0.6 6.4 -1.4 5.8 -1.6 4.4Z" fill="#1E1614" />
      <path d="M-0.8 4.2C-0.4 3.8 0.4 3.8 0.8 4.1" fill="none" stroke="#FFFFFF" strokeWidth={0.35} strokeLinecap="round" opacity={0.8} />
      <path d="M0 6.4V8.2" stroke="#6A5A50" strokeWidth={0.4} />
      {/* A marca do batom dela no focinho da máscara. */}
      <path d="M-3 9.6Q-1.6 8.4 0 9.4Q1.6 8.4 3 9.6Q1.6 11.8 0 11.4Q-1.6 11.8 -3 9.6Z" fill={LIPS} opacity={0.7} />
      <path d="M-2.6 9.9Q0 10.5 2.6 9.9" fill="none" stroke="#8A1020" strokeWidth={0.3} opacity={0.6} />
      <path d="M4 -10.6C7 -9.4 8.8 -7 9.6 -4" fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.9} />
      {/* Gofun trincado pelo uso. */}
      <path d="M-9.4 -3.4L-7.8 -1.6L-8.4 0.2L-6.8 1.8M7.4 11L6 9.4L6.6 8" fill="none" stroke="#8A7D70" strokeWidth={0.25} opacity={0.8} />
    </g>
  )
}

// Racha da máscara: desce da orelha, passa pelo olho e sai no queixo; é por ela que a máscara se parte.
const SPLIT: string[] = ['3.6 -16', '2.2 -9.4', '4 -5.6', '1.4 -1.8', '3 2', '0.4 6', '1.8 9.8', '-0.6 16.6']
const CRACK = `M${SPLIT.join('L')}`
const HALVES = [`${CRACK}L-20 17V-17Z`, `${CRACK}L20 17V-17Z`]
const TWIGS = 'M4 -5.6L7.4 -7.2L8.8 -6M3 2L6.4 3.4L7 5.4M0.4 6L-3 7.4M2.2 -9.4L-0.6 -10.4'

/** Máscara de raposa. broken: 0 inteira, 1 e 2 cada vez mais rachada, 3 partida em duas metades. */
export function FoxMask({ broken = 0 }: { broken?: number }) {
  const def = useDef()
  if (broken < 3) {
    return (
      <g>
        <MaskFace />
        {broken > 0 && <path d={broken > 1 ? CRACK + TWIGS : CRACK} fill="none" stroke="#3A2A24" strokeWidth={0.6} strokeLinejoin="round" />}
        {broken > 1 && <path d="M7.4 -7.2L8.8 -6L10.4 -8.2L9.4 -9.8Z" fill="#6A4A3A" />}
      </g>
    )
  }
  return (
    <g>
      {HALVES.map((half, k) => (
        <g key={half} transform={k ? 'translate(5.4 2) rotate(17)' : 'translate(-4.6 -.4) rotate(-9)'}>
          <clipPath id={def.id(`kitsune-mask-half-${k}`)}><path d={half} /></clipPath>
          <g clipPath={def.url(`kitsune-mask-half-${k}`)}><MaskFace /></g>
          {/* A espessura da madeira na quebra, sem gofun. */}
          <path d={CRACK} fill="none" stroke="#6A4A3A" strokeWidth={1.2} strokeLinejoin="round" />
          <path d={CRACK} fill="none" stroke="#C8A078" strokeWidth={0.4} strokeLinejoin="round" transform={`translate(${k ? 0.5 : -0.5} 0)`} />
        </g>
      ))}
      <path d="M-1 -4L1.4 -5.6L2.2 -3Z M3 10L5 9.2L5.4 11.4Z M-3 14L-1.6 12.8L-0.8 14.6Z" fill="#F6F0E6" stroke="#7A6A60" strokeWidth={0.3} />
    </g>
  )
}

/** Cordão de seda que prende a máscara no cabelo, com o nó e a borla. */
export const MaskCord = () => (
  <g fill="none" strokeLinecap="round">
    <path d="M-13 2C-20 6.5 -26 6.5 -30.9 2.5M13 2C15 6 16 10 14.6 15" stroke="#7A2214" strokeWidth={1.3} />
    <path d="M-13 2C-20 6.5 -26 6.5 -30.9 2.5M13 2C15 6 16 10 14.6 15" stroke="#F08A6E" strokeWidth={0.7} strokeDasharray="1 0.9" />
    <g className="nogitsune-tassel">
      <path d="M14.6 15C12.6 16.6 13.2 19 15 18.6C16.8 18 16.6 15.8 14.6 15Z" fill={VERMILION} stroke="#7A2214" strokeWidth={0.3} />
      <path d="M14 18.8L12.8 25.4M14.6 19L14.2 26.2M15.2 19L15.6 26.2M15.8 18.6L17 25.2" stroke={VERMILION} strokeWidth={0.7} />
    </g>
  </g>
)

// Mariposa: abre e fecha as asas em volta da lanterna, com a órbita inclinada para passar por trás dela.
const MOTH_WING = 'M0 0C-1.4 -3.4 -5.4 -5 -7.4 -3.2C-7.8 -1.2 -5.6 0.6 -3.6 0.8C-5 1.6 -5.2 3.4 -3.8 4C-2 4.2 -0.6 2.4 0 0.8Z'
const MOTHS = [{ r: 19, dur: 5.2, k: 0.36, lift: -4 }, { r: 25, dur: 7.4, k: 0.27, lift: 7 }]

/** Duas mariposas atraídas pela luz fria da lanterna; a origem é a mesma de Lantern. */
export const Moths = () => (
  <>
    {MOTHS.map(({ r, dur, k, lift }) => (
      <g key={r} transform={`translate(0 ${26 + lift})`}>
        <g className="nogitsune-moth" style={{ animationDuration: `${dur}s` }}>
          <g transform={`translate(${r} 0) scale(${k})`}>
            {[1, -1].map((side) => (
              <g key={side} transform={side < 0 ? 'scale(-1 1)' : undefined}>
                <g className="nogitsune-moth-wing">
                  <path d={MOTH_WING} fill="#C9C2BC" stroke="#7A6E68" strokeWidth={0.4} />
                  <path d="M-1 -1.4C-3 -3 -5 -3.6 -6.8 -2.8M-1 0.4C-2.4 1.2 -3.4 2.4 -3.8 3.4" fill="none" stroke="#A88E64" strokeWidth={0.4} />
                  <circle cx="-4.6" cy="-2" r="0.7" fill="#8A6A3E" />
                </g>
              </g>
            ))}
            <path d="M0 -1.6C0.8 -1 0.9 1.6 0 4C-0.9 1.6 -0.8 -1 0 -1.6Z" fill="#6A5236" />
            <path d="M-0.3 -1.4L-1.6 -3.6M0.3 -1.4L1.6 -3.6" stroke="#6A5236" strokeWidth={0.3} strokeLinecap="round" />
          </g>
        </g>
      </g>
    ))}
  </>
)

/** Meia branca de dedo separado (tabi) com a tira vermelha da geta, na ponta que a barra do quimono deixa ver. */
export const Tabi = () => (
  <g>
    <path d="M303.4 300.8C301.8 298.2 304 295.6 308.4 295.2C314.4 294.8 321.6 296.2 328 300.8Z" fill="#F6F5FA" stroke="#8A86A4" strokeWidth={0.5} />
    <path d="M307 295.6C307.4 297.4 307 299.2 306 300.6" fill="none" stroke="#8A86A4" strokeWidth={0.6} strokeLinecap="round" />
    <path d="M311 299.6C316 298.8 321 299 325.6 300.2" fill="none" stroke="#8A86A4" strokeWidth={1.2} strokeLinecap="round" opacity={0.3} />
    <path d="M307 296.4C311 297 316 298 320.4 300.6M307 296.4C306.6 298 305.6 299.4 304.6 300.6" fill="none" stroke="#7A2214" strokeWidth={1.7} strokeLinecap="round" />
    <path d="M307 296.4C311 297 316 298 320.4 300.6" fill="none" stroke="#E8684C" strokeWidth={0.8} strokeLinecap="round" />
    <path d="M400 300.6C399.6 298.6 402 297 406 297C411 297 415.4 298.4 418.4 300.6Z" fill="#DCDAE8" stroke="#8A86A4" strokeWidth={0.5} />
    <path d="M404.6 297.8C408.6 298.2 412.4 299.2 415 300.6" fill="none" stroke="#A8321E" strokeWidth={1.4} strokeLinecap="round" />
  </g>
)

const GRAIN = 'M302 302C311 301.6 322 302.4 333 301.9M306 303C314 302.7 322 303.2 330 302.9M392 301.5C401 301.2 412 302 423 301.4M396 302.6C404 302.4 412 302.8 420 302.5'

/** Geta de paulównia: a tábua com os veios, os dentes gastos e a luz na quina. */
export function Geta() {
  const def = useDef()
  return (
    <g>
      <path d="M394 303.2H399.6V306H394ZM413 303.2H418.6V306H413Z" fill="#4A3220" />
      <path d="M390 301.6C390 300.7 390.8 300.4 392 300.4H422C423.4 300.4 424 300.8 424 301.6V303.4H390Z" fill={def.url('nogi-paulownia')} stroke="#3A2616" strokeWidth={0.4} />
      <path d="M304 303.6H309.4V306.2H304ZM326 303.6H331.4V306.2H326Z" fill="#5E4028" stroke="#3A2616" strokeWidth={0.3} />
      <path d="M300 302C300 301.1 300.8 300.8 302 300.8H332C333.4 300.8 334 301.2 334 302V303.8H300Z" fill={def.url('nogi-paulownia')} stroke="#3A2616" strokeWidth={0.4} />
      <path d={GRAIN} fill="none" stroke="#4A3220" strokeWidth={0.3} opacity={0.7} />
      <path d="M301.6 301.2H332.6M391.6 300.8H422.6" stroke="#E4CCA0" strokeWidth={0.4} opacity={0.8} />
    </g>
  )
}
