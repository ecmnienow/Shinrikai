import type { CSSProperties } from 'react'
import { noise, num, type Pt } from '../../battle/art'

/*
 * Bocas da gata: a fechada (o "ω"), a careta de dor, a mole do cansaço, o chiado e o miado de briga. As abertas têm os
 * mesmos planos, do fundo para fora: garganta, céu da boca com as cristas, língua de papilas, gengiva, dentes e o beiço
 * preto que os cerca. Falta um incisivo, caído com a idade, e o tártaro amarela a raiz dos caninos.
 */
const REST = 'M268.6 117.4C268.2 119 268.4 120.2 268.8 121C270.8 124.4 275 124.4 277.6 122.4M268.8 121C267.4 122.8 266 123 264.8 122.2'
const REST_SHADE = 'M268.8 121C270.8 125.6 275.4 125.6 278.4 122.6C275 124.4 271.2 124 268.8 121Z'
// Lambida nos beiços: a ponta da língua sai e se curva para o nariz.
const LICK = 'M267 119.6C263.6 119.2 262.4 117.4 263.4 115.4C265.6 114.8 267.4 116.2 267.8 118Z'

type Jaws = { hole: string; throat: string; palate: string; tongue: string; lip: string; lift: number }
const HISS: Jaws = {
  hole: 'M264.6 118.2C268 115 278 114.6 285 119.6C287.6 126 284 133.6 278 136.6C271.6 138 265.4 134 263.8 127Z', throat: 'M270 121C275 119.6 281 121.6 282.4 125.6C281 130 275.6 131 271.4 128.6Z',
  palate: 'M267 119C272 116.6 279.4 117 283.4 120.4C279 121.8 271 121.6 267 119Z', tongue: 'M266.6 129.4C270 125 276.6 124.4 281.4 127.6C282 131.4 278.8 135 273.8 135.2C269.8 135 267 132.6 266.6 129.4Z',
  lip: 'M264.6 118.2C268 115 278 114.6 285 119.6C287.6 126 284 133.6 278 136.6C271.6 138 265.4 134 263.8 127Z', lift: 0,
}
const YOWL: Jaws = {
  hole: 'M263.6 116.4C268 112 279 111.8 287 118C289.6 126.6 286 136.4 279.4 140C271.4 141.4 263.6 136.6 261.8 128Z', throat: 'M269.6 120C275.6 118 282.8 120.4 284.4 125.4C283 131.4 275.8 132.8 270.8 129.4Z',
  palate: 'M266.4 117C272 114.2 280.8 114.8 285.2 119C280 120.6 271 120.4 266.4 117Z', tongue: 'M265 132.4C269 127 277.4 126.4 282.8 130.4C283.2 135 279.4 138.8 273.4 139C268.6 138.6 265.4 136 265 132.4Z',
  lip: 'M263.6 116.4C268 112 279 111.8 287 118C289.6 126.6 286 136.4 279.4 140C271.4 141.4 263.6 136.6 261.8 128Z', lift: 2.6,
}
const RIDGES = 'M269 118.6Q275 117 281 119M270 119.8Q275.4 118.4 281.6 120.2M271.2 121Q275.6 119.8 281 121.2'
const GUM_TOP = 'M265 119.4C269 116.4 278 116 284.6 120.4C278 118.8 270 118.8 265.6 121Z'
const GUM_LOW = 'M264.8 131.4C268.4 136 275 137.4 281 133.4C276.4 135.2 269.4 134.4 265.8 129.8Z'
// Caninos com a face da frente clara e o sulco (no gato, todo canino tem um) e a raiz amarelada.
const UPPER_FANGS = 'M266.6 118.6C267 121.8 267.8 124.6 269.2 126.4C270 123.6 270.2 121 269.8 118.2ZM280.4 118.8C280.2 122.2 279.8 125 278.8 127C281.4 125.2 283.2 122.6 283.4 119.8Z'
const LOWER_FANGS = 'M268.4 134.4C268.2 132 268.8 129.8 270 128.2C270.8 130.4 271 132.8 270.8 135ZM278.4 134.6C278.2 132.4 278.8 130.6 279.8 129.4C280.8 130.8 281 132.6 280.6 133.8Z'
const FANG_GROOVES = 'M268 119.6Q268.4 122.6 269 124.8M281.8 119.8Q281.4 123 280 125.4M269.8 133.6Q269.6 131.4 270 129.8'
const TARTAR = 'M266.8 119.2C267.8 120.2 268.8 120.2 269.8 119M280.4 119.8C281.4 120.8 282.4 120.8 283.4 120.4M268.4 133.8Q269.6 133 270.8 134.2'
const SMALL_TEETH = [[271, 119], [272.5, 118.7], [274, 118.6], [276.8, 118.7], [278.3, 119]].map(([x, y]) => `M${x} ${y}Q${x + 0.1} ${y + 1.5} ${x + 0.65} ${y + 1.8}Q${x + 1.2} ${y + 1.5} ${x + 1.3} ${y}Z`).join('') + 'M283.4 121.4Q283.6 123.8 284.6 124.4Q285.4 123 285.2 121.6Z'
const PAPILLAE = Array.from({ length: 22 }, (_, k): Pt => [268.6 + noise(k + 800) * 11.4, 127.8 + noise(k + 830) * 4.6])
const WRINKLES = 'M271.6 107.2q3 -1.8 6.6 -.4M272.8 109.4q3 -1.4 6 .2M275 104.6q2.4 -1.2 4.4 -.2M287.6 113.4q2.4 2.4 2.6 5.4M289.8 111.8q3 3 3 7'

const Open = ({ of, gum }: { of: Jaws; gum: string }) => (
  <>
    <path d={of.hole} fill="#3E100E" />
    <path d={of.throat} fill="#120404" />
    <path d={of.palate} fill="#A85A60" />
    <g transform={of.lift ? 'translate(0 -1.4)' : undefined}>
      <path d={RIDGES} fill="none" stroke="#7A343A" strokeWidth={0.4} strokeLinecap="round" />
      <path d={GUM_TOP} fill={gum} />
      <path d={UPPER_FANGS} fill="#F2E8D0" stroke="#8A7450" strokeWidth={0.2} />
    </g>
    <path d={of.tongue} fill="#C85A62" />
    <g transform={`translate(0 ${of.lift})`}>
      <path d="M267.4 129.2C270.6 126 276.4 125.4 280.6 127.8C276 127.4 271 128 267.4 129.2Z" fill="#F0A0A4" opacity={0.8} />
      <path d="M274.4 126.6C275.4 129.4 274.6 132.4 272.8 134.6" fill="none" stroke="#8A3038" strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />
      <path d={PAPILLAE.map(([x, y]) => `M${num(x)} ${num(y)}l.5 .3`).join('')} stroke="#F4B4B4" strokeWidth={0.35} strokeLinecap="round" />
      <path d={GUM_LOW} fill={gum} />
      <path d={LOWER_FANGS} fill="#EADFC4" stroke="#8A7450" strokeWidth={0.2} />
      <path d="M274.6 135.4l.9 -2l.9 1.8M277 135l.8 -1.7l.8 1.5" fill="#EADFC4" />
    </g>
    <path d={FANG_GROOVES} fill="none" stroke="#B8A078" strokeWidth={0.3} strokeLinecap="round" transform={of.lift ? 'translate(0 -1.4)' : undefined} />
    <path d={TARTAR} fill="none" stroke="#B8923C" strokeWidth={0.7} strokeLinecap="round" opacity={0.8} transform={of.lift ? 'translate(0 -1.4)' : undefined} />
    <path d={SMALL_TEETH} fill="#F0E8D6" transform={of.lift ? 'translate(0 -1.4)' : undefined} />
    <path d={of.lip} fill="none" stroke="#1E0E0A" strokeWidth={0.9} strokeLinejoin="round" />
    <path d={WRINKLES} fill="none" stroke="#2A1C12" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
  </>
)

// No chiado ela cospe: gotículas que saem da boca aberta, e o bafo condensa no frio.
const SPIT = [[-14, -4, 0.5], [-18, 2, 0.4], [-11, 6, 0.6], [-20, -8, 0.3], [-16, 9, 0.35]]
const SLACK = 'M265.6 119.4C270 116.8 277.4 117 281.6 121C281 126.4 276.6 130 271.6 130C267.4 128.6 265.4 124.4 265.6 119.4Z'
const SLACK_TONGUE = 'M267.6 124C270.4 121.4 275.4 121.6 278 124.4C278.4 129.6 276 133.8 272 134C268.6 133 267 128.4 267.6 124Z'

export function Mouth({ s }: { s: number }) {
  const gum = s === 3 ? '#B88C90' : '#B84C5A'
  return (
    <>
      {s < 3 && (
        <>
          <path d={REST_SHADE} fill="#8A7460" opacity={0.6} />
          <path className="neko-rest" d={REST} fill="none" stroke="#3A2218" strokeWidth={0.9} strokeLinecap="round" />
          <g className="neko-lip-lick">
            <path d={LICK} fill="#D87A80" stroke="#9A4A50" strokeWidth={0.3} />
            <path d="M266.6 118.8Q264.8 118 264.2 116.4" fill="none" stroke="#A84E56" strokeWidth={0.4} strokeLinecap="round" />
          </g>
        </>
      )}
      {s >= 3 && (
        <g>
          <path d={SLACK} fill="#2E0C0A" stroke="#1E0E0A" strokeWidth={0.8} />
          <path d="M266.4 119.6C270 117.8 277 118 280.8 121C276.6 120 270.4 120 266.4 119.6Z" fill={gum} />
          <path d="M267 119.6C267.4 121.8 268 123.4 269 124.6C269.6 122.8 269.6 121 269.2 119.4ZM278 120.4C277.8 122.6 277.4 124 276.8 125.2C278.6 124.2 279.6 122.8 279.8 121Z" fill="#E8E0D0" />
          <g className={s === 3 ? 'neko-pant' : undefined}>
            <path d={SLACK_TONGUE} fill="#C8707A" stroke="#8A3E48" strokeWidth={0.4} />
            <path d="M272.6 124Q273.4 128 272.4 132" fill="none" stroke="#9A4650" strokeWidth={0.6} strokeLinecap="round" />
            <path d="M269 125.4Q270 123.6 272 123.4" fill="none" stroke="#F4C0C2" strokeWidth={0.6} strokeLinecap="round" />
          </g>
          {/* Ofegante, a baba escorre da boca aberta. */}
          {s === 3 && (
            <g className="neko-drool">
              <path d="M271.6 133.6q.4 2.6 -.2 5" fill="none" stroke="#E8F0F8" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
              <circle cx="271.4" cy="139" r="0.7" fill="#E8F0F8" opacity={0.7} />
            </g>
          )}
        </g>
      )}
      <g className="neko-hiss">
        <Open of={HISS} gum={gum} />
        <path className="neko-hiss-breath" d="M262 128q-8 -4 -14 0q-6 4 -12 1q4 6 12 4q8 -2 14 -5Z" fill="#E8ECF4" />
        {SPIT.map(([dx, dy, r], i) => (
          <circle key={i} className="neko-spit" cx="266" cy="128" r={r} fill="#E8F0F4" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />
        ))}
      </g>
      <g className="neko-yowl"><Open of={YOWL} gum={gum} /></g>
      {/* Careta de dor: os beiços repuxados e os dentes cerrados. */}
      <g className="neko-ouch">
        <path d="M264.8 119.6C270 116.4 278 117 283 121.4C278.6 125.8 270 126.2 265 122.8Z" fill="#2A0C0A" stroke="#1E0E0A" strokeWidth={0.7} />
        <path d="M266.4 119.8C271 118 277.6 118.4 281.6 121.2L280.6 122.6C276 121.6 270.6 121.4 266 121.6Z" fill="#F0E8D8" />
        <path d="M266.6 122.4C271 122.8 276.4 123 280.2 122.8C276.4 124.8 270.4 125 266.6 122.4Z" fill="#DCD2BC" />
        <path d="M268.6 119.4v2M270.8 119v2.4M273.2 119v2.4M275.6 119.2v2.4M278 119.8v2.2M269.6 122.6v1.4M272.4 122.8v1.6M275.2 122.8v1.6" stroke="#8A7A5C" strokeWidth={0.3} />
        <path d={WRINKLES} fill="none" stroke="#2A1C12" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
      </g>
    </>
  )
}
