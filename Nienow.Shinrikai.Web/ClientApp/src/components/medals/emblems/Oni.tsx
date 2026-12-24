/** Shuten-dōji: a cabeça do oni sobre a tigela de saquê, com o kanabō atravessado atrás. */

const HAIR = 'M0-44C7-54 14-56 21-66C21-57 24-53 30-49C38-50 45-54 50-60C48-50 48-45 50-38C56-37 61-38 67-41C60-33 58-27 58-19C63-15 66-11 69-4C62-6 57-3 55 5C58 13 61 20 66 26C57 25 51 27 49 33C49 41 51 47 55 53C44 52 36 46 30 36L0 30L-30 36C-36 46-44 52-55 53C-51 47-49 41-49 33C-51 27-57 25-66 26C-61 20-58 13-55 5C-57-3-62-6-69-4C-66-11-63-15-58-19C-58-27-60-33-67-41C-61-38-56-37-50-38C-48-45-48-50-50-60C-45-54-38-50-30-49C-24-53-21-57-21-66C-14-56-7-54 0-44Z'
const FACE = 'M0-38C10-40 22-38 30-31C36-26 40-16 40-6C42 2 41 9 37 14C36 25 33 35 26 42C18 49 8 51 0 51C-8 51-18 49-26 42C-33 35-36 25-37 14C-41 9-42 2-40-6C-40-16-36-26-30-31C-22-38-10-40 0-38Z'
const HORN = 'M16-29C15-38 18-45 25-51C35-60 40-72 36-94C52-78 55-60 46-46C42-39 38-33 36-24C30-22 21-24 16-29Z'

/** Maça de madeira de oito faces com cravos de ferro, da empunhadura (embaixo, à esquerda) à cabeça. */
const Kanabo = () => (
  <g transform="rotate(59)">
    <path d="M-5 84L-4 22L-12-8L-13-88Q0-96 13-88L12-8L4 22L5 84Z" fill="#05070d" opacity={0.5} transform="translate(5 3)" />
    <path d="M-4.4 84L-3.6 20H3.6L4.4 84Z" fill="#3a2216" stroke="#1c0806" strokeWidth={1.4} /><path d="M-4.2 78L4.2 74M-4.2 71L4.2 67M-4.1 64L4 60M-4 57L4 53M-4 50L4 46" stroke="#9a7656" strokeWidth={1.6} />
    <path d="M-6 79H6L5 88H-5Z" fill="#5c5c64" stroke="#1c0806" strokeWidth={0.8} /><path d="M-5.4 80.4H1" stroke="#c8c8d0" strokeWidth={1.2} />
    <path d="M-3.6 22L-11-6L-12.4-88Q0-95 12.4-88L11-6L3.6 22Z" fill="url(#medal-oni-wood)" />
    <path d="M-11-6L-12.4-88Q-9-91.4-4.4-92L-4-4L-1.4 22H-3.6Z" fill="#a0705a" opacity={0.7} /><path d="M11-6L12.4-88Q9-91.4 5.4-92L5-4L1.8 22H3.6Z" fill="#120806" opacity={0.5} />
    {[-82, -70, -58, -46, -34, -22, -10].map((y, i) => (
      <g key={y}>
        {(i % 2 ? [-9.6, 0, 9.6] : [-5, 5]).map((x) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M-3.4 2.4L0 4.4L4.4 3L2-3.4Z" fill="#120806" opacity={0.7} /><path d="M-3.2 1.6L0-3.8L3.2 1.6L0 3.4Z" fill="#7a7a82" /><path d="M-3.2 1.6L0-3.8V3.4Z" fill="#d0d0d8" />
          </g>
        ))}
      </g>
    ))}
  </g>
)

export const OniEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-oni-skin" cx={0.34} cy={0.22} r={0.9}>
        <stop offset={0} stopColor="#ff9a6b" /><stop offset={0.3} stopColor="#e8432b" /><stop offset={0.65} stopColor="#b01c17" /><stop offset={1} stopColor="#4a070b" />
      </radialGradient>
      <linearGradient id="medal-oni-hair" x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#6b4232" /><stop offset={0.45} stopColor="#3a2219" /><stop offset={1} stopColor="#2e1a12" />
      </linearGradient>
      <linearGradient id="medal-oni-horn" gradientUnits="userSpaceOnUse" x1={18} y1={-30} x2={44} y2={-90}>
        <stop offset={0} stopColor="#7a5a34" /><stop offset={0.35} stopColor="#d9bd84" /><stop offset={0.75} stopColor="#fff3cf" /><stop offset={1} stopColor="#8a6a42" />
      </linearGradient>
      <linearGradient id="medal-oni-brow" x1={0} y1={1} x2={0.3} y2={0}>
        <stop offset={0} stopColor="#fff2a0" /><stop offset={0.4} stopColor="#ffb52e" /><stop offset={1} stopColor="#f0621a" />
      </linearGradient>
      <radialGradient id="medal-oni-eye" cx={0.4} cy={0.6} r={0.7}>
        <stop offset={0} stopColor="#fffbe0" /><stop offset={0.55} stopColor="#ffd84f" /><stop offset={1} stopColor="#c2720f" />
      </radialGradient>
      <linearGradient id="medal-oni-wood"><stop offset={0} stopColor="#8a5a44" /><stop offset={0.5} stopColor="#5a3626" /><stop offset={1} stopColor="#2a140c" /></linearGradient>
      <linearGradient id="medal-oni-tusk" x1={0} y1={0} x2={1} y2={0.4}><stop offset={0} stopColor="#fffdf0" /><stop offset={1} stopColor="#b59a6c" /></linearGradient>
      <linearGradient id="medal-oni-cup" x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor="#5b4b55" /><stop offset={0.25} stopColor="#2a1f29" /><stop offset={1} stopColor="#07050a" />
      </linearGradient>
    </defs>

    {/* Mar de nuvens do monte Ōe. */}
    <path d="M-72 22Q-52 12-34 20Q-14 10 8 19Q30 9 50 18Q62 13 72 18V72H-72Z" fill="#c9d6ec" opacity={0.2} /><path d="M-72 40Q-46 28-24 38Q4 28 28 38Q52 28 72 36V72H-72Z" fill="#dfe8f6" opacity={0.2} />
    <path d={HAIR} fill="#04060d" opacity={0.55} transform="translate(5 7)" />
  </>
)

/** A cabeça e a maça ficam num plano só, na frente do aro. */
export const OniOver = () => (
  <>
    <path d={HAIR} fill="url(#medal-oni-hair)" />
    <g fill="none" stroke="#a8795a" strokeLinecap="round" opacity={0.65}>
      <path d="M-44-22Q-52-32-62-38M-40-32Q-46-44-48-54M-28-40Q-24-52-22-60M-46-10Q-56-12-65-8M-46 4Q-54 12-61 22M-44 20Q-48 32-51 48" strokeWidth={1.3} />
      <path d="M46-24Q54-32 62-37M40-34Q46-46 48-54M48-8Q58-10 65-7M47 6Q55 14 61 22M44 22Q47 36 51 48" strokeWidth={0.9} opacity={0.6} />
    </g>

    <Kanabo />

    {/* Chifres: nascem por trás da testa. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d={HORN} fill="#05060c" opacity={0.45} transform={`translate(${side * 3} 4)`} />
        <path d={HORN} fill="url(#medal-oni-horn)" stroke="#3b2612" strokeWidth={0.8} />
        <path d="M36-94C52-78 55-60 46-46C42-39 38-33 36-24C33-23 30-23.4 27-24C30-36 38-44 42-54C45-66 42-80 36-94Z" fill="#4a2f14" opacity={side > 0 ? 0.6 : 0.25} />
        <path d="M20-44Q29-39 42-40M26-51Q34-47 47-48M33-59Q39-56 50-58M37-68Q42-66 51-68M39-77Q42-76 48-77" fill="none" stroke="#5a3d1c" strokeWidth={1.2} opacity={0.6} />
        <path d="M20-40C21-45 23-48 28-51C36-58 40-70 39-84" fill="none" stroke="#fffbe6" strokeWidth={1.5} strokeLinecap="round" opacity={side < 0 ? 0.45 : 0.9} />
      </g>
    ))}
    <path d="M-40-20C-38-32-28-42-16-43Q0-46 16-43C28-42 38-32 40-20Z" fill="#26040a" opacity={0.75} />

    {/* Orelhas em ponta. */}
    <path d="M-37-9C-44-17-51-22-60-23C-58-8-50 5-38 9Z" fill="url(#medal-oni-skin)" /><path d="M-40-5C-46-12-50-15-55-17C-53-7-47 1-40 4Z" fill="#5a0a0d" opacity={0.75} />
    <path d="M37-9C44-17 51-22 60-23C58-8 50 5 38 9Z" fill="#8d1613" /><path d="M40-5C46-12 50-15 55-17C53-7 47 1 40 4Z" fill="#33060a" />

    {/* Rosto: massa, depois os planos. */}
    <path d={FACE} fill="url(#medal-oni-skin)" />
    <path d="M0-38C10-40 22-38 30-31C36-26 40-16 40-6C42 2 41 9 37 14C36 25 33 35 26 42C18 49 8 51 0 51C14 44 24 34 26 20C28 8 24-4 27-14C20-22 8-28 0-38Z" fill="#33040a" opacity={0.38} />
    <path d="M-34-20C-30-30-18-36-4-35C-12-30-22-28-28-20C-30-17-33-16-34-20Z" fill="#ffd0a6" opacity={0.6} />
    <path d="M-3-31C-7-26-8-22-6-16M3-31C7-26 8-22 6-16M0-33V-19" fill="none" stroke="#5a0a0d" strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />

    {/* Maçãs do rosto salientes e o sulco até a boca. */}
    <path d="M-38 3C-34 13-24 14-15 7C-20 17-30 21-36 15C-39 11-39 7-38 3Z" fill="#ffb48a" opacity={0.75} /><path d="M38 3C34 13 24 14 15 7C20 17 30 21 36 15C39 11 39 7 38 3Z" fill="#e85a3c" opacity={0.6} />
    <path d="M-14 13C-24 17-30 22-31 33C-34 24-33 19-29 17C-24 15-19 15-14 13ZM14 13C24 17 30 22 31 33C34 24 33 19 29 17C24 15 19 15 14 13Z" fill="#4a070b" opacity={0.6} />

    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        {/* Órbita funda, olho arregalado e a pálpebra pesada. */}
        <path d="M4-2C10-13 24-18 37-13C38-2 28 9 16 8C9 8 5 4 4-2Z" fill="#3a0509" opacity={0.85} />
        <path d="M7.4-0.6C12-8 22-11.6 33-9.6C32-2 25 4.4 17 4.4C12 4.4 8.6 2.4 7.4-0.6Z" fill="url(#medal-oni-eye)" />
        <circle cx={18} cy={-2.8} r={4.6} fill="#8d1a10" /><circle cx={18} cy={-2.8} r={2.4} fill="#120305" />
        <path d="M6.4-0.4C12-10 23-14 35-11C24-10.4 14-6.6 7.4 0.6Z" fill="#26040a" />
        <path d="M11 6.4C17 8.6 25 6.4 30 1" fill="none" stroke="#ff9a72" strokeWidth={1.2} strokeLinecap="round" opacity={side < 0 ? 0.8 : 0.4} />
        {/* Sobrancelha de fogo. */}
        <path d="M2-3C4-12 10-17 13-28C16-22 17-19 19-17C22-22 25-27 25-35C30-28 30-22 31-19C36-23 40-29 42-40C47-29 45-21 41-15C46-17 50-20 54-26C54-14 45-7 35-9C24-12 13-9 5 1Z" fill="url(#medal-oni-brow)" stroke="#7a1c08" strokeWidth={0.8} />
        <path d="M6-4C11-10 14-13 15-19C18-15 20-13 22-13C25-16 27-19 28-24C31-19 32-16 33-14C38-16 41-20 42-26C44-20 42-15 37-12C26-15 14-12 6-4Z" fill="#fff7bd" opacity={0.75} />
      </g>
    ))}
    <circle cx={-20} cy={-5} r={1.4} fill="#fff" /><circle cx={16} cy={-5} r={1.4} fill="#fff" />

    {/* Nariz largo: dorso aceso, asa direita na sombra. */}
    <path d="M-5-7C-5 2-8 6-13 10C-17 15-13 20-7 18Q0 22 7 18C13 20 17 15 13 10C8 6 5 2 5-7Q0-10-5-7Z" fill="#d6321f" /><path d="M1-9C2 4 3 12 1 20Q5 20 7 18C13 20 17 15 13 10C8 6 5 2 5-7Q3-9 1-9Z" fill="#5a0a0d" opacity={0.6} />
    <path d="M-3.4-6C-3 4-5 9-6 13Q-2 16 1 13C2 6 1-1 0-7Z" fill="#ffb893" opacity={0.75} /><path d="M-13 12Q-12 9-9 8.6" fill="none" stroke="#ffc4a0" strokeWidth={1.4} strokeLinecap="round" />
    <path d="M-10.4 17Q-9 13-4.6 15.4Q-6 18.6-10.4 17ZM10.4 17Q9 13 4.6 15.4Q6 18.6 10.4 17Z" fill="#1d0205" />

    {/* Boca arreganhada: gengiva escura, dentes e as presas que sobem. */}
    <path d="M-29 23C-21 20-12 25 0 25C12 25 21 20 29 23C30 35 20 44 0 44C-20 44-30 35-29 23Z" fill="#7d1010" /><path d="M-26.4 25C-19 23-11 27 0 27C11 27 19 23 26.4 25C26 34 18 41 0 41C-18 41-26 34-26.4 25Z" fill="#1b0205" />
    <path d="M-23 25C-16 24.6-9 27 0 27C9 27 16 24.6 23 25L21 31L16 31.6L15 33L9.4 33L8 34L0.4 34H-0.4L-8 34L-9.4 33H-15L-16 31.6L-21 31Z" fill="#f4e7c4" /><path d="M0 27V34M-8.6 26.6V34M8.6 26.6V34M-15.6 25.4V32M15.6 25.4V32" stroke="#6e4c33" strokeWidth={0.9} />
    <path d="M1 27C9 27 16 24.6 23 25L21 31L16 31.6L15 33H9.4L8 34H1Z" fill="#7a5a3c" opacity={0.35} />
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M15.6 41C15 33 18 24 25 14C27 23 26.6 33 23.4 39.6Q19 43 15.6 41Z" fill="#2a0306" opacity={0.6} transform="translate(1.4 1)" /><path d="M15.6 41C15 33 18 24 25 14C27 23 26.6 33 23.4 39.6Q19 43 15.6 41Z" fill="url(#medal-oni-tusk)" />
        <path d="M17.6 38C17.4 31 19.6 25 23.4 19" fill="none" stroke="#fff" strokeWidth={1.3} strokeLinecap="round" opacity={0.9} />
      </g>
    ))}

    {/* Sakazuki de laca com o saquê até a borda. */}
    <path d="M-42 50C-36 62-20 68 0 68C20 68 36 62 42 50Z" fill="#120206" opacity={0.65} transform="translate(1 -5)" />
    <path d="M-39 50C-34 63-18 70 0 70C18 70 34 63 39 50Z" fill="url(#medal-oni-cup)" /><path d="M-34 55C-27 64-14 67 -2 67.6" fill="none" stroke="#d9c4cc" strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />
    <ellipse cy={50} rx={39} ry={7} fill="#eabf55" /><ellipse cy={50.4} rx={36.4} ry={5.6} fill="#7c1512" /><ellipse cx={0.6} cy={51.2} rx={33} ry={4.4} fill="#f3e6c0" /><path d="M-31 50.6Q-16 47.4 6 47.4Q-12 49-24 53Q-30 52.4-31 50.6Z" fill="#fff" opacity={0.85} />
    <path d="M-38.6 49.4Q-30 43.6-4 43.1" fill="none" stroke="#fff6cf" strokeWidth={1} strokeLinecap="round" />
    <g transform="translate(24 59.4)" fill="#eabf55">{Array.from({ length: 10 }, (_, i) => <ellipse key={i} transform={`rotate(${i * 36})`} cy={-3} rx={0.9} ry={1.9} />)}<circle r={1} fill="#fff3c0" /></g>
  </>
)
