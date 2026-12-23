/** O vira-lata caramelo, deitado de lado aos pés do banco, em centímetros, com a cabeça erguida para a esquerda. */
const [LIT, FUR, DARK, DEEP, CREAM] = ['#E8B878', '#C98A48', '#94602C', '#5E3A1A', '#F6E2BE']

export const Dog = () => (
  <g>
    <path d="M-34 1C-20 -4 40 -4 62 0C54 5 -20 6 -34 1Z" fill="#14241A" opacity="0.42" />
    {/* Rabo, que bate no chão. */}
    <g className="cx-mate-tail">
      <path d="M34 -8C42 -12 52 -10 56 -4C57 -1.5 54 -0.5 52 -2C48 -5 41 -4 35 -2Z" fill={FUR} />
      <path d="M34 -8C42 -12 51 -10.5 55 -5.5C49 -8 41 -7 35 -5Z" fill={LIT} />
    </g>
    {/* Corpo deitado: anca, costela e o peito claro. */}
    <path d="M-16 -22C-8 -26 6 -25 18 -23C30 -23 39 -17 39.5 -9C40 -3 36 0 30 0H-14C-20 -2 -22 -14 -16 -22Z" fill={FUR} />
    <path d="M-16 -22C-8 -26 6 -25 18 -23C27 -23 34 -20 37 -15C28 -19 12 -20 -2 -19C-10 -18.5 -15 -16 -18 -13C-18.5 -17 -18 -20 -16 -22Z" fill={LIT} />
    <path d="M39.5 -9C40 -3 36 0 30 0H-6C6 -3 14 -6 20 -5C26 -4 34 -5 39.5 -9Z" fill={DARK} opacity="0.85" />
    <path d="M16 -20C24 -20 30 -14 29 -6C28 -2 24 0 18 0H10C13 -5 12 -14 16 -20Z" fill={FUR} />
    <path d="M16 -20C24 -20 30 -14 29 -6C27.5 -13 22 -17 14.5 -16Z" fill={LIT} opacity="0.9" />
    <path d="M12 -3C20 -5 30 -4 33 -1.5C33 0.5 30 1 27 1H12C9 0.5 9.5 -2 12 -3Z" fill={FUR} />
    <path d="M12 -3C20 -5 29 -4 32.5 -2C26 -3 18 -2.5 12 -1Z" fill={LIT} />
    <path d="M28 0.9l0.5 -1.6M30.3 0.8l0.3 -1.5" stroke={DEEP} strokeWidth="0.5" strokeLinecap="round" />
    <path d="M-2 -20Q2 -12 -1 -4M6 -21Q9 -14 7 -7" fill="none" stroke={DARK} strokeWidth="0.7" opacity="0.45" />
    <path d="M-19 -18C-15 -14 -12 -6 -13 0H-22C-24 -6 -23 -14 -19 -18Z" fill={CREAM} />
    {/* Patas da frente esticadas. */}
    <path d="M-10 -8C-18 -8 -32 -6 -38 -4C-41 -2.5 -40 0.8 -37 1H-12C-7 0 -6 -6 -10 -8Z" fill={FUR} />
    <path d="M-10 -8C-18 -8 -32 -6 -38 -4C-40 -3 -40.3 -1.5 -39.6 -0.5C-32 -3 -20 -4.5 -9 -4.5C-7.5 -6 -8 -7.5 -10 -8Z" fill={LIT} />
    <path d="M-38 -4C-41 -2.5 -40 0.8 -37 1H-32C-31 -1 -32 -4 -34 -5Z" fill={CREAM} />
    <path d="M-38.5 0.7l-0.4 -1.7M-36.3 0.9l-0.3 -1.9M-34.2 0.9l0 -1.9" stroke={DEEP} strokeWidth="0.55" strokeLinecap="round" />
    <g className="cx-mate-doghead">
      {/* Pescoço, coleira e cabeça. */}
      <path d="M-22 -34C-14 -34 -8 -27 -7 -19C-8 -12 -14 -8 -20 -9C-25 -14 -26 -26 -22 -34Z" fill={FUR} />
      <path d="M-22 -34C-26 -26 -25 -14 -20 -9C-18 -9 -16 -9.5 -14.5 -10.5C-19 -16 -20 -26 -18 -33Z" fill={CREAM} />
      <path d="M-24.5 -22Q-16 -17 -7.5 -22L-7.2 -18.5Q-16 -13.5 -24.3 -18.5Z" fill="#B8342E" />
      <path d="M-19.5 -16.5a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0" fill="#E2BE5A" />
      <path d="M-13 -46C-7 -46 -3.5 -41 -5 -35.5C-6.5 -31 -12 -29 -18 -29.5C-22 -29.5 -25 -30 -29 -30.5C-33 -31 -35 -33 -34.5 -35.5C-33.5 -38 -28 -38.5 -25 -40C-23 -44 -18 -46.5 -13 -46Z" fill={FUR} />
      <path d="M-13 -46C-9 -46 -6 -44 -5 -41C-10 -43 -17 -42.5 -21 -39C-25 -37.5 -30 -37 -34.3 -36.2C-33 -38.2 -28 -38.6 -25 -40C-23 -44 -18 -46.5 -13 -46Z" fill={LIT} />
      <path d="M-34.5 -35.5C-35 -33 -33 -31 -29 -30.5C-25 -30 -22 -29.5 -18 -29.5C-20 -32 -23 -33 -26 -33.5C-29 -34 -32 -34.5 -34.5 -35.5Z" fill={CREAM} />
      <path d="M-34.8 -36.5C-34.5 -38.3 -31.5 -38.5 -31 -37C-31 -35.3 -33 -34.5 -34.5 -35Z" fill="#1E1614" />
      <path d="M-34 -37.2l1.2 -0.5" stroke="#A89C96" strokeWidth="0.6" strokeLinecap="round" />
      <path d="M-33.5 -34Q-29 -32.3 -24 -33.5" fill="none" stroke={DEEP} strokeWidth="0.7" strokeLinecap="round" />
      <path d="M-22.5 -39.5Q-20.5 -41.5 -18.5 -39.5Q-20.5 -38 -22.5 -39.5Z" fill="#2A1A10" />
      <path d="M-21 -40.2h.1" stroke="#FFFFFF" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M-23 -42.5Q-20.5 -44 -18 -42.5" fill="none" stroke={DARK} strokeWidth="0.8" strokeLinecap="round" />
      <g className="cx-mate-ear">
        <path d="M-12 -45C-6 -47 0 -42 0 -34C-0.5 -29.5 -4 -28.5 -6.5 -31C-9.5 -35 -12.5 -40 -12 -45Z" fill={DARK} />
        <path d="M-12 -45C-8 -46 -4 -44 -2 -40.5C-6 -42 -9 -41 -10.5 -38.5C-11.5 -41 -12.2 -43 -12 -45Z" fill={FUR} />
      </g>
    </g>
  </g>
)
