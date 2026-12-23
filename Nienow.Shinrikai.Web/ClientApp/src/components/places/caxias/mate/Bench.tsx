/** Banco do parque, em centímetros: pés de concreto caiado e ripas azuis, como os da frente da Réplica. */
const [BLUE, BLUE_LIT, BLUE_DARK] = ['#2F6FB4', '#7FB2E2', '#1B4576']
const BACK = [-84, -73, -62]
const SEAT = [[-47.5, 3.4], [-43.6, 3.8], [-39.2, 4.2]]
/** Ripa de ponta a ponta: face, fio de luz em cima, sombra embaixo e os parafusos. */
const slat = (y: number, h: number) => (
  <g key={y}>
    <path d={`M-84 ${y}H84V${y + h}H-84Z`} fill={BLUE} />
    <path d={`M-84 ${y}H84V${y + h * 0.24}H-84Z`} fill={BLUE_LIT} />
    <path d={`M-84 ${y + h * 0.74}H84V${y + h}H-84Z`} fill={BLUE_DARK} opacity="0.75" />
    <path d={`M-70 ${y + h * 0.42}h26M-31 ${y + h * 0.58}h38M22 ${y + h * 0.46}h30M58 ${y + h * 0.6}h18`} stroke={BLUE_DARK} strokeWidth="0.45" opacity="0.6" />
    <path d={`M-52 ${y + h * 0.5}h9l2 ${h * 0.12}h-10Z M12 ${y + h * 0.36}h7l1.5 ${h * 0.12}h-8Z`} fill="#A9B7BE" opacity="0.7" />
    <path d={`M-64 ${y + h / 2}h.1M64 ${y + h / 2}h.1`} stroke="#D8DEE2" strokeWidth="1.6" strokeLinecap="round" />
  </g>
)
/** Pé de concreto: o encosto inclinado, o assento e a sapata, com a quina iluminada e a cal descascando. */
const leg = (x: number) => (
  <g key={x} transform={`translate(${x} 0)`}>
    <path d="M-5 0L-4 -40L-5.5 -88Q0 -91 5 -88L5.5 -46L7 -36L6 0Z" fill="#D9D8D0" />
    <path d="M-5 0L-4 -40L-5.5 -88Q-3.5 -90 -1.5 -90L-1 -40L-1.5 0Z" fill="#FBFAF4" />
    <path d="M3 -88.5L5 -88L5.5 -46L7 -36L6 0H3Z" fill="#A3A6A2" />
    <path d="M-8 0Q-8 -6 -4.5 -7H5.5Q9 -6 9 0Z" fill="#C6C6BE" />
    <path d="M-8 0Q-8 -6 -4.5 -7H-1Q-4 -4 -4 0Z" fill="#F4F3EC" />
    <path d="M-3 -24l3 -1.5l1.5 3l-3 1.5ZM0.5 -56l2.5 -1l1 3.5l-2.5 0.5ZM-2 -12l2 1l-1 2.5Z" fill="#A7A296" />
    <path d="M-7.5 -1Q0 -3.5 8.5 -1L9 0.6H-8Z" fill="#6E7F4A" opacity="0.7" />
  </g>
)

export const BenchBack = () => (
  <g>
    <path d="M-92 1C-60 -5 90 -6 150 -3C168 -1 160 4 130 5C60 8 -70 7 -92 1Z" fill="#14241A" opacity="0.4" />
    {[-64, 64].map(leg)}
    {BACK.map((y) => slat(y, 8))}
  </g>
)
export const BenchSeat = () => (
  <g>
    <path d="M-80 -35H80L76 -26H-76Z" fill="#10202E" opacity="0.4" />
    {SEAT.map(([y, h]) => slat(y, h))}
  </g>
)
