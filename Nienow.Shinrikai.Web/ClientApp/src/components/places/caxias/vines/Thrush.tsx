/** Sabiá-laranjeira: vem das araucárias, pousa no palanque da esquina, espia, dá um pulinho e vai embora. */
const Head = () => (
  <g className="cx-vines-look">
    <path d="M-7 -17C-13 -16 -17.500 -19.500 -17.500 -24C-17.500 -29.500 -10 -31.500 -6.500 -27C-3.500 -22.500 -3 -18 -7 -17Z" fill="#7C6B55" />
    <path d="M-16.500 -27C-14.500 -30.500 -9.500 -30.500 -7 -26.500C-10 -28.500 -13.500 -28.500 -16.500 -27Z" fill="#9A8768" />
    <path d="M-17.300 -23C-17 -19.500 -13 -16.500 -8.500 -17C-9 -20 -12.500 -22.500 -17.300 -23Z" fill="#E4D9C2" />
    <path d="M-15.500 -21.600l1.400 1.700M-13.600 -21.500l1.300 2.200M-11.700 -20.700l1.100 2.200" stroke="#6E5B45" strokeWidth="0.7" />
    <path d="M-17 -25.200L-23.600 -23.400L-17 -22.600Z" fill="#D8A23A" />
    <path d="M-17 -23.700L-23.600 -23.400L-17 -22.600Z" fill="#9A6E22" />
    <circle cx="-13.600" cy="-24.800" r="1.700" fill="#E0B048" />
    <circle cx="-13.700" cy="-24.800" r="1.150" fill="#1C1510" />
    <circle cx="-14.100" cy="-25.200" r="0.400" fill="#FFFFFF" />
  </g>
)
const Perched = () => (
  <g className="cx-vines-hop">
    <path d="M9 -11L28 -4.500L27.400 -1.600L8 -6.500Z" fill="#57493A" />
    <path d="M12 -9.400L27.700 -3.200" stroke="#7E6D57" strokeWidth="0.800" />
    <path d="M-1.500 -5L-2.600 0M-2.600 0h-3.400M-2.600 0h2.400M3 -5L2.200 0M2.200 0h-3.200M2.200 0h2.400" stroke="#93805F" strokeWidth="1.100" strokeLinecap="round" fill="none" />
    <path d="M-11 -20C-5 -24 7 -20 14 -10C13 -5.500 6 -3.600 -1 -4C-9 -5 -13.500 -12 -11 -20Z" fill="#76654F" />
    <path d="M-12 -17C-13 -9 -7 -3.500 1 -3.500C7 -3.500 12 -5 13.500 -8.500C7 -7.500 0 -9.500 -4 -13C-7 -16 -10 -18.500 -12 -17Z" fill="#C8651F" />
    <path d="M-11.700 -14.500C-11 -9 -7 -5.500 -2 -5C-5 -8 -7.500 -13 -11.700 -14.500Z" fill="#EC9A48" />
    <path d="M-5.500 -19.500C3 -20 12 -13.500 19 -7.500C12 -6.500 2 -7.500 -4 -12.500C-6 -14.500 -6.500 -18 -5.500 -19.500Z" fill="#665642" />
    <path d="M-4.500 -18.500C1 -18.500 6 -15.500 10 -12.500C4 -13 -1 -14.500 -4.500 -18.500Z" fill="#8E7B5F" />
    <path d="M0 -12.500Q8 -9 17 -7.600M2 -14.500Q9 -11 16 -9" stroke="#43372A" strokeWidth="0.700" fill="none" />
    <Head />
  </g>
)
/** Em voo, virado para a direita. */
const Wing = ({ far }: { far?: boolean }) => (
  <g className="cx-vines-flap">
    <path d={far ? 'M3 -12C2 -24 -4 -33 -12 -38C-12 -27 -9 -17 -5 -11Z' : 'M6 -11C6 -25 -1 -36 -11 -42C-13 -29 -10 -18 -5 -9Z'} fill={far ? '#54462F' : '#7E6C54'} />
    {!far && <path d="M4 -13C3 -22 -1 -30 -7 -36M-1 -12C-2 -20 -5 -28 -9 -35" stroke="#4E4131" strokeWidth="0.800" fill="none" />}
  </g>
)
const Flying = () => (
  <g>
    <Wing far />
    <path d="M-9 -12L-27 -9L-26 -5.500L-8 -6Z" fill="#57493A" />
    <path d="M-11 -10C-6 -16 6 -17 13 -14C19 -15.500 22.500 -13 22.500 -10C21 -6 12 -3.500 3 -3.500C-4 -3.500 -9 -5 -11 -10Z" fill="#76654F" />
    <path d="M-9 -8C-3 -7 8 -7.500 15 -9.500C16 -6 8 -3.500 2 -3.500C-4 -3.500 -8 -5 -9 -8Z" fill="#D2702A" />
    <path d="M22 -12L28 -10L22 -9Z" fill="#D8A23A" />
    <circle cx="18.600" cy="-12" r="1.200" fill="#1C1510" />
    <Wing />
  </g>
)
export const Thrush = () => (
  <g className="cx-vines-visit">
    <g className="cx-vines-sit"><Perched /></g>
    <g className="cx-vines-fly"><Flying /></g>
  </g>
)
