/** O esqueleto gigante do tríptico de Kuniyoshi espiando por cima do telhado do palácio de Sōma. */

const SKULL = 'M-4-68C22-71 42-56 45-33C46-23 43-15 40-9C41-3 39 4 33 8C29 11 26 13 25 19L22 34C14 39-14 40-22 35L-26 20C-27 13-31 11-36 8C-42 4-44-3-42-10C-47-17-49-25-48-34C-46-54-28-67-4-68Z'

/** Dedo ósseo dobrado sobre a cumeeira: [falange, junta, falange, junta, ponta], em x, y e meia largura. */
const FINGER = [[0, -16, 4.2], [0, -4, 3.6], [0.6, 8, 3.1], [0.8, 16, 2.4]]

/** Falange: haste fina entre duas cabeças largas. */
const phalanx = ([x, y, w]: number[], [u, v, z]: number[]) =>
  `M${x - w} ${y}Q${x - w * 1.1} ${y + 2.4} ${x - w * 0.62} ${y + 4}L${u - z * 0.66} ${v - 3}Q${u - z * 1.2} ${v - 1.6} ${u - z} ${v}Q${u} ${v + 2} ${u + z} ${v}Q${u + z * 1.2} ${v - 1.6} ${u + z * 0.66} ${v - 3}L${x + w * 0.62} ${y + 4}Q${x + w * 1.1} ${y + 2.4} ${x + w} ${y}Q${x} ${y - 2.4} ${x - w} ${y}Z`

/** Dedos de cada mão: [x, tamanho, abertura]. A direita fica mais para dentro: na sombra, o osso tem a cor do aro. */
const LEFT = [[29, 0.94, 14], [39, 1.04, 5], [49.5, 1.02, -5], [58.5, 0.9, -16]]
const RIGHT = [[23, 0.94, 12], [32.5, 1.04, 4], [42, 1.02, -3], [50, 0.84, -7]]

const Hand = ({ side }: { side: number }) => (
  <g>
    {(side < 0 ? LEFT : RIGHT).map(([x, size, turn]) => (
      <g key={x} transform={`translate(${side * x} ${28 + Math.abs(x - 44) * 0.14}) rotate(${side * turn}) scale(${size})`}>
        <g transform="translate(2.4 2.6)" fill="#04060d" opacity={0.6}><path d={phalanx(FINGER[0], FINGER[1])} /><path d={phalanx(FINGER[1], FINGER[2])} /><path d={phalanx(FINGER[2], FINGER[3])} /></g>
        {[0, 1, 2].map((i) => <path key={i} d={phalanx(FINGER[i], FINGER[i + 1])} fill={side < 0 ? 'url(#medal-gashadokuro-bone)' : 'url(#medal-gashadokuro-dim)'} stroke="#241d14" strokeWidth={0.8} />)}
        <path d="M-1.9-14L-1.6-7M-1.4 0L-1 5M-0.8 11L-0.4 15" stroke="#fff" strokeWidth={1.1} strokeLinecap="round" opacity={side < 0 ? 0.9 : 0.5} /><path d="M-1.8 17Q0.8 16 3 17Q2.6 21 1 23.4Q-1.4 21-1.8 17Z" fill="#8f8163" stroke="#241d14" strokeWidth={0.6} />
      </g>
    ))}
  </g>
)

export const GashadokuroEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-gashadokuro-moon" cx={0.4} cy={0.36} r={0.7}><stop offset={0} stopColor="#fffdf0" /><stop offset={0.7} stopColor="#f0e6bf" /><stop offset={1} stopColor="#b9ab7c" /></radialGradient>
      <radialGradient id="medal-gashadokuro-halo"><stop offset={0.5} stopColor="#f4ecc8" stopOpacity={0.5} /><stop offset={1} stopColor="#f4ecc8" stopOpacity={0} /></radialGradient>
      <radialGradient id="medal-gashadokuro-skull" gradientUnits="userSpaceOnUse" cx={-20} cy={-48} r={92}><stop offset={0} stopColor="#fffef6" /><stop offset={0.35} stopColor="#efe6cb" /><stop offset={0.65} stopColor="#b9aa84" /><stop offset={1} stopColor="#4a4030" /></radialGradient>
      <linearGradient id="medal-gashadokuro-bone" x1={0} y1={0} x2={1} y2={0.3}><stop offset={0} stopColor="#fffdf0" /><stop offset={0.5} stopColor="#ddd1ae" /><stop offset={1} stopColor="#83765a" /></linearGradient>
      <linearGradient id="medal-gashadokuro-dim" x1={0} y1={0} x2={1} y2={0.3}><stop offset={0} stopColor="#e2d7b6" /><stop offset={0.5} stopColor="#a8997a" /><stop offset={1} stopColor="#4d4434" /></linearGradient>
      <radialGradient id="medal-gashadokuro-orbit" cx={0.55} cy={0.6} r={0.6}><stop offset={0} stopColor="#3d3116" /><stop offset={0.6} stopColor="#141218" /><stop offset={1} stopColor="#08070a" /></radialGradient>
      <radialGradient id="medal-gashadokuro-spark"><stop offset={0} stopColor="#fffde8" /><stop offset={0.18} stopColor="#ffe58a" /><stop offset={0.42} stopColor="#e0a630" stopOpacity={0.6} /><stop offset={1} stopColor="#e0a630" stopOpacity={0} /></radialGradient>
      <linearGradient id="medal-gashadokuro-tile" x1={0} y1={0} x2={0} y2={1}><stop offset={0} stopColor="#5d6d92" /><stop offset={0.5} stopColor="#2f3a57" /><stop offset={1} stopColor="#131929" /></linearGradient>
    </defs>

    {/* Lua cheia e fiapos de nuvem atrás do ombro. */}
    <circle cx={38} cy={-34} r={46} fill="url(#medal-gashadokuro-halo)" /><circle cx={38} cy={-34} r={30} fill="url(#medal-gashadokuro-moon)" /><path d="M52-50A7 5 0 1 0 60-45A7 5 0 0 0 52-50ZM58-26A5 4 0 1 0 63-22A5 4 0 0 0 58-26ZM44-60A4 2.6 0 1 0 49-57A4 2.6 0 0 0 44-60Z" fill="#b9ab7c" opacity={0.55} />
    <path d="M-72-30C-60-36-54-30-46-34C-40-40-30-36-28-30H-72ZM30-22C40-29 52-24 58-28C64-31 72-28 74-24V-18H30Z" fill="#8fa3cc" opacity={0.35} />

    {/* Ombros e clavículas na sombra, para a caveira ter corpo. */}
    <path d="M-72 30C-60 14-40 14-24 26L24 26C40 14 60 14 72 30V52H-72Z" fill="#0a1020" /><path d="M-68 26C-54 16-38 18-20 30M68 26C54 16 38 18 20 30" fill="none" stroke="#6f6853" strokeWidth={5} strokeLinecap="round" /><path d="M-66 24.6C-53 15-38 17-22 27" fill="none" stroke="#d6cba8" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
    <g transform="translate(-9 0) rotate(-9) scale(0.9)">
      <path d={SKULL} fill="#03050c" opacity={0.55} transform="translate(6 5)" />
      <path d={SKULL} fill="url(#medal-gashadokuro-skull)" stroke="#2a2216" strokeWidth={1.2} />
      {/* Planos: têmpora direita, base do crânio e as maçãs salientes. */}
      <path d="M10-67C30-62 43-50 45-33C46-23 43-15 40-9C41-3 39 4 33 8C29 11 26 13 25 19L22 34C18 36 14 37 9 38C15 28 16 18 22 8C32 0 34-10 32-22C32-42 24-58 10-67Z" fill="#3a3122" opacity={0.42} />
      <path d="M-46-26C-42-20-38-16-40-9C-41-2-38 4-33 7C-28 8-24 6-20 3C-24 12-30 11-36 8C-42 4-44-3-42-10C-46-16-47-20-46-26Z" fill="#3a3122" opacity={0.3} />
      <path d="M-40-36C-38-52-26-62-8-64C-20-56-28-48-30-34C-33-31-38-31-40-36Z" fill="#fff" opacity={0.75} />
      <path d="M-37-6C-33 0-26 1-20-2C-25 5-33 6-37-1ZM35-6C31 0 25 1 19-2C24 5 32 6 35-1Z" fill="#fffbe9" opacity={0.75} />
      {/* Suturas e a rachadura antiga do alto. */}
      <path d="M-2-67L-4-61L1-57L-3-51L0-46M20-60L17-54L22-50L19-45L24-41M-31-52L-27-49L-29-44" fill="none" stroke="#5a4c34" strokeWidth={1.1} strokeLinejoin="round" strokeLinecap="round" opacity={0.75} /><path d="M-1-67L-3-61L2-57" fill="none" stroke="#fff" strokeWidth={0.6} opacity={0.6} />

      {/* Órbitas fundas sob a arcada franzida, com a luz amarela lá dentro. */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(-1 0) scale(${side} 1) rotate(-17 20 -18)`}>
          <path d="M36-20C36-32 22-37 12-31C5-27 3-17 6-10C9-3 20-1 28-5C34-8 36-14 36-20Z" fill={side < 0 ? '#5a4c34' : '#3a3020'} /><path d="M34.4-20C34-30 22-34 13-29C7-25 5-17 8-11C11-5 20-4 27-7C32-9.4 34.4-14 34.4-20Z" fill="url(#medal-gashadokuro-orbit)" />
          <path d="M9-11C12-5 20-4 27-7C31-9 33.6-12.6 34.2-17C33-9 20-6 9-11Z" fill="#dccfa8" opacity={side < 0 ? 0.55 : 0.3} /><circle cx={19} cy={-17} r={11} fill="url(#medal-gashadokuro-spark)" />
          <path d="M40-22C36-37 21-42 9-35C3-31 1-25 3-17C6-25 11-30 18-31.6C28-33.6 36-30 40-22Z" fill={side < 0 ? '#fbf4df' : '#9a8b68'} /><path d="M38.6-25C34-37 21-40.6 10-34.6" fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={side < 0 ? 1 : 0.45} />
        </g>
      ))}
      {/* Cavidade do nariz e os dentes cerrados. */}
      <path d="M-2-10C-7-4-10 3-8 7C-5 9-3 6-1 6C1 6 3 9 6 7C8 3 5-4 0-10Z" fill="#0a0d18" stroke="#5a4c34" strokeWidth={1} /><path d="M-1-8V6" stroke="#8a7b5a" strokeWidth={1.4} />
      <path d="M-25 15C-14 11 12 11 24 14L22 34C14 39-14 40-22 35Z" fill="#1a1510" />
      {[-21, -15.6, -9.6, -3.2, 3.2, 9.4, 15.2, 20].map((x, i) => {
        const [w, drop] = [i === 0 || i === 7 ? 4.4 : 5.6, Math.abs(x + 0.5) * 0.06]
        return (
          <g key={x}>
            <path d={`M${x - w / 2} ${14 + drop}Q${x} ${12.4 + drop} ${x + w / 2} ${14 + drop}L${x + w / 2 - 0.5} ${23 - drop}Q${x} ${25 - drop} ${x - w / 2 + 0.5} ${23 - drop}Z`} fill={x < 5 ? '#fbf4df' : '#b5a680'} stroke="#3a3020" strokeWidth={0.6} /><path d={`M${x - w / 2 + 0.6} ${26 - drop}Q${x} ${24.6 - drop} ${x + w / 2 - 0.6} ${26 - drop}L${x + w / 2 - 0.9} ${34 - drop}H${x - w / 2 + 0.9}Z`} fill={x < 5 ? '#e4d9b8' : '#8f8163'} stroke="#3a3020" strokeWidth={0.6} />
          </g>
        )
      })}
      <path d="M-47-34C-45-53-28-66-4-67" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.95} />
    </g>

    {/* Telhado do palácio: cumeeira, telhas em canal e a empena triangular (chidori-hafu) com a treliça acesa. */}
    <path d="M-76 32H76V80H-76Z" fill="#03050b" opacity={0.6} transform="translate(0 -3)" /><path d="M-76 38H76V80H-76Z" fill="url(#medal-gashadokuro-tile)" />
    {Array.from({ length: 19 }, (_, i) => -72 + i * 8).map((x) => <g key={x}><path d={`M${x} 39L${x * 1.14} 80`} stroke="#0b0f1c" strokeWidth={3} /><path d={`M${x - 1.6} 39L${x * 1.14 - 1.8} 80`} stroke="#9fb0d6" strokeWidth={1.1} opacity={x < 10 ? 0.75 : 0.4} /></g>)}
    {[48, 57, 66].map((y) => <path key={y} d={`M-76 ${y}Q0 ${y - 1.4} 76 ${y}`} fill="none" stroke="#0b0f1c" strokeWidth={0.9} opacity={0.7} />)}
    <path d="M-76 30.6H76V40H-76Z" fill="#46547a" stroke="#0b0f1c" strokeWidth={0.9} /><path d="M-76 33.6H76M-76 36.6H76" stroke="#0b0f1c" strokeWidth={0.8} opacity={0.8} /><path d="M-76 31.2H20" stroke="#d3def6" strokeWidth={1.2} opacity={0.85} />
    <path d="M0 37C8 50 20 60 36 66V80H-36V66C-20 60-8 50 0 37Z" fill="#05070f" opacity={0.6} transform="translate(2 3)" /><path d="M0 44L24 68V80H-24V68Z" fill="#1a1210" /><path d="M0 47L19 66V80H-19V66Z" fill="#e8a43c" /><path d="M-15 62H15M-19 68H19M-12 58V80M-6 52V80M0 47V80M6 52V80M12 58V80" stroke="#2a1a10" strokeWidth={1.3} />
    <path d="M0 36C8 49 20 59 37 64L36 69C19 64 7 55 0 45C-7 55-19 64-36 69L-37 64C-20 59-8 49 0 36Z" fill="#56658c" stroke="#0b0f1c" strokeWidth={0.9} /><path d="M-1 38C-9 50-21 59.6-36 64.6" fill="none" stroke="#e2eafb" strokeWidth={1.3} strokeLinecap="round" /><path d="M0 44L4 49L2.4 54L0 57L-2.4 54L-4 49Z" fill="#d9b25a" stroke="#2a1a10" strokeWidth={0.6} />
  </>
)

export const GashadokuroOver = () => <><Hand side={-1} /><Hand side={1} /></>
