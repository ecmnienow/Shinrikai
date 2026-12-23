import { useDef } from '../../../battle/art'

/** As coisas do mate, em centímetros: a cuia com a bomba, a térmica e a mateira com o pacote de erva. */

export const GearDefs = () => {
  const { id } = useDef()
  const ramp = (name: string, stops: [number, string][], y2 = 0) => <linearGradient id={id(name)} x1="0" y1="0" x2="1" y2={y2}>{stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
  return (
    <defs>
      {ramp('cx-mate-gourd', [[0, '#C98A52'], [0.3, '#8E5528'], [0.75, '#4E2A14'], [1, '#2E170B']], 0.35)}
      {ramp('cx-mate-silver', [[0, '#FFFFFF'], [0.35, '#D5DBDF'], [0.7, '#8C979E'], [1, '#C2CACE']])}
      {ramp('cx-mate-flask', [[0, '#8FC4A4'], [0.18, '#E6F6EA'], [0.34, '#3F8A64'], [0.8, '#1F5A40'], [1, '#12382A']])}
      {ramp('cx-mate-leather', [[0, '#C58A56'], [0.5, '#8E5A32'], [1, '#4C2C18']], 0.4)}
      <radialGradient id={id('cx-mate-steam')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="0.6" stopColor="#FFFFFF" stopOpacity="0.32" />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

/** Cuia de porongo, de pé em volta da mão (0, 0), com a boca para cima e a bomba inclinada para quem toma. */
export function Gourd() {
  const { url } = useDef()
  return (
    <g>
      {/* Bomba: haste de prata, com o anel e o bocal de ouro, que chega à boca quando a cuia está junto do peito. */}
      <path d="M2 -5L-2 -12.4L-3.4 -13.8" fill="none" stroke="#5E6A72" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1.7 -5L-2.2 -12.4L-3.4 -13.8" fill="none" stroke="#EDF1F3" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-1.6 -11.4L-2.2 -12.6L-3.5 -13.8" fill="none" stroke="#C8932E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-1.9 -12.3L-3.3 -13.6" stroke="#FFE59A" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M-0.7 -10.3l1.4 -0.7" stroke="#C8932E" strokeWidth="1.5" strokeLinecap="round" />
      {/* Topete de erva, que fica seco de um lado. */}
      <path d="M-5.6 -6C-5 -8.6 -2.6 -9.8 0 -9.2C2.6 -9 5 -7.8 5.6 -6Z" fill="#6E9030" />
      <path d="M-5.2 -6.4C-4.6 -8.6 -2.6 -9.6 -0.2 -9.2C-2 -8.4 -3 -7.4 -3.4 -6.2Z" fill="#A9C25A" />
      <path d="M-3.6 -8.2l0.5 0.3M-1.9 -8.9l0.5 0.5M0.3 -8.5l0.7 0.2M1.9 -7.8l0.6 0.3M-0.7 -7.4l0.6 0.1M3.4 -7.2l0.5 0.3" stroke="#D3E38C" strokeWidth="0.5" strokeLinecap="round" />
      {/* Porongo: bojo redondo, cintura e a boca aberta. */}
      <path d="M-6 -6.2C-5.7 -3.6 -4.6 -2.4 -5 -0.4C-6.6 1.4 -7 4 -5.6 6C-4.2 8 -1.8 8.8 0.2 8.7C3 8.6 5.6 7.2 6.3 4.7C6.9 2.6 6.2 0.8 5 -0.5C4.5 -2.4 5.7 -3.7 6 -6.2Z" fill={url('cx-mate-gourd')} />
      <path d="M-4.5 0.6C-5.9 2.4 -5.7 4.6 -4.2 6.2C-4.7 4.4 -4.5 2.4 -3.3 0.8Z" fill="#F0B880" opacity="0.75" />
      <path d="M-5 -0.4C-2 0.7 2 0.7 5 -0.5" fill="none" stroke="#2A140A" strokeWidth="0.5" opacity="0.6" />
      <path d="M-1.7 3.2c1 -1.3 2.8 -1.2 3.5 0.1c-0.5 1.5 -1.4 2.3 -1.8 2.8c-0.4 -0.6 -1.3 -1.4 -1.7 -2.9Z" fill="none" stroke="#E2B27A" strokeWidth="0.5" opacity="0.8" />
      {/* Boca de prata, lavrada. */}
      <path d="M-6.3 -6.9C-4 -5.8 4 -5.8 6.3 -6.9L6 -4.3C3.6 -3.3 -3.6 -3.3 -6 -4.3Z" fill={url('cx-mate-silver')} />
      <path d="M-5.9 -4.9C-3.6 -4 3.6 -4 5.9 -4.9M-4.2 -5.7v1M-2.2 -5.4v1M0 -5.3v1M2.2 -5.4v1M4.2 -5.7v1" fill="none" stroke="#6E7A82" strokeWidth="0.35" />
      <path d="M-5.9 -6.5C-4.8 -6 -3.4 -5.8 -2.2 -5.7" fill="none" stroke="#FFFFFF" strokeWidth="0.7" strokeLinecap="round" />
    </g>
  )
}

/** Garrafa térmica, de pé em volta da mão (0, 0): corpo verde, tampa e o bico de servir para a esquerda. */
export function Flask() {
  const { url } = useDef()
  return (
    <g>
      <path d="M-5 -10L-5 14.5Q-5 16.5 -3 16.5H3Q5 16.5 5 14.5V-10Q5 -12.5 3 -13.5H-3Q-5 -12.5 -5 -10Z" fill={url('cx-mate-flask')} />
      <path d="M-5 -7.5H5V-5.5H-5ZM-5 11.5H5V13H-5Z" fill={url('cx-mate-silver')} />
      <path d="M-4 -13.5H4V-17.5Q4 -19 2.5 -19H-2.5Q-4 -19 -4 -17.5Z" fill="#2A2F33" />
      <path d="M-3.6 -14V-17.5Q-3.5 -18.5 -2.5 -18.6L-1.6 -18.6V-14Z" fill="#6E787E" />
      <path d="M-3.8 -16.8L-7.2 -17.4L-7 -15.9L-3.8 -14.9Z" fill="#23282B" />
      <path d="M4.6 -11C9.4 -10.6 9.6 2 4.8 3" fill="none" stroke="#23282B" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M4.8 -10.7C8.6 -10 8.7 -4 7.6 0" fill="none" stroke="#6E787E" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M-1.5 -1.5c1 -1.6 2.9 -1.3 3.3 0.2c0.2 1.7 -1.5 3.3 -2.3 4.1c-0.9 -0.9 -1.8 -2.5 -1 -4.3Z" fill="#CFE9B8" opacity="0.8" />
      <path d="M-0.5 2.5L0.6 -1.6" stroke="#2C6A4A" strokeWidth="0.5" />
    </g>
  )
}

/** Mateira de couro no chão, com o pacote de erva-mate aparecendo; pés em (0, 0). */
export function MateBag() {
  const { url } = useDef()
  return (
    <g>
      <ellipse cx="6" cy="0" rx="22" ry="2.6" fill="#14241A" opacity="0.42" />
      <path d="M-12 -24C-10 -44 10 -44 12 -24" fill="none" stroke="#5A351C" strokeWidth="2.4" />
      <path d="M-12.5 -24C-10.5 -43 9 -44 11 -26" fill="none" stroke="#C58A56" strokeWidth="0.7" />
      {/* Pacote de erva: papel verde e branco, dobrado em cima. */}
      <path d="M-8 -20L-7.4 -34L6 -35L7 -20Z" fill="#2F7A3E" />
      <path d="M-8 -20L-7.4 -34L-4.6 -34.2L-5 -20Z" fill="#7FBE78" />
      <path d="M-7.4 -34L-6 -37L5 -38L6 -35Z" fill="#E9F0DC" />
      <path d="M-3.6 -30.5h7.6v4.6h-7.6Z" fill="#FFFDF2" />
      <path d="M-2.4 -28.2c1.6 -2 3.6 -2 5 -0.4c-1.5 1.6 -3.5 1.7 -5 0.4Z" fill="#4E9A44" />
      <path d="M-14 0Q-15.5 -12 -13 -23Q0 -26 13 -23Q15.5 -12 14 0Q0 2.5 -14 0Z" fill={url('cx-mate-leather')} />
      <path d="M-13 -23Q0 -26 13 -23L12.6 -15Q0 -10 -12.6 -15Z" fill="#7A4A28" />
      <path d="M-13 -23Q0 -26 13 -23L12.9 -21.6Q0 -24.4 -12.9 -21.6Z" fill="#D9A06C" />
      <path d="M-12.4 -16.2Q0 -11.4 12.4 -16.2" fill="none" stroke="#E8BE8A" strokeWidth="0.6" strokeDasharray="1.4 1.2" />
      <path d="M-2.5 -14.5h5v5h-5Z" fill="#C8932E" />
      <path d="M-1.3 -13.2h2.6v2.6h-2.6Z" fill="#6A3E1E" />
      <path d="M-12.6 -8Q-12.9 -4 -12.4 -1.5M12.6 -8Q12.9 -4 12.4 -1.5" fill="none" stroke="#E8BE8A" strokeWidth="0.6" strokeDasharray="1.4 1.2" />
      <path d="M8 -20Q15 -12 13 -0.6L6 0.6Q9 -8 8 -20Z" fill="#2A160B" opacity="0.28" />
    </g>
  )
}

/** Fio de vapor que sobe e se desfaz, em volta de (0, 0). */
export const Steam = ({ strength }: { strength: number }) => {
  const { url } = useDef()
  return (
    <g opacity={strength}>
      {[0, 1, 2, 3].map((k) => <circle key={k} className="cx-mate-steam" style={{ animationDelay: `${-k * 0.8}s` }} cx={(k % 2) * 3 - 1.5} r={2.6 + (k % 3) * 0.8} fill={url('cx-mate-steam')} />)}
    </g>
  )
}
