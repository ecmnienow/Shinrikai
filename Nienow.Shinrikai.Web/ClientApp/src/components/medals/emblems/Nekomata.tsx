// Cores de monsters/Nekomata.tsx com a vida cheia: kijitora parda de listra quase preta, peito creme e tenugui índigo.

/** As duas caudas em S, uma para cada lado. */
const TAILS: [string, number, number][] = [['M-4 26C-26 48-52 40-51 14C-50-6-68-18-80-2C-84 4-82 10-77 11', -77, 11], ['M8 26C30 48 57 38 54 12C52-8 70-20 82-5C86 1 84 8 79 9', 79, 9]]

const Tails = () => (
  <>
    {TAILS.map(([d, x, y], i) => (
      <g key={d} fill="none" strokeLinecap="round">
        <path d={d} stroke="#160602" strokeWidth={10} opacity={0.45} transform="translate(2.6 4)" /><path d={d} stroke="#241810" strokeWidth={11.4} />
        <path d={d} stroke={i ? '#8c7252' : '#a88c66'} strokeWidth={9.6} /><path d={d} stroke="#2a1e14" strokeWidth={9.6} pathLength={100} strokeDasharray="3.4 5.6" strokeDashoffset={-8} strokeLinecap="butt" opacity={0.85} />
        <path d={d} stroke="#1f150d" strokeWidth={9.6} pathLength={100} strokeDasharray="0 90 11" strokeLinecap="butt" /><circle cx={x} cy={y} r={4.8} fill="#1f150d" />
        <path d={d} stroke={i ? '#c9ae84' : '#e2caa0'} strokeWidth={2} opacity={0.7} transform="translate(-1.6-2.2)" /><path d={d} stroke="#1a120b" strokeWidth={2.2} opacity={0.5} transform="translate(1.8 2.6)" />
      </g>
    ))}
  </>
)

const Whiskers = () => <path d="M-10-29.6L-25-32M-10-28L-25-27M-9.6-26.4L-23-21.6M10-29.6L25-32M10-28L25-27M9.6-26.4L23-21.6" stroke="#fffaf0" strokeWidth={0.8} strokeLinecap="round" />

/** A gata Tora dança de pé, de tenugui na cabeça e com as duas caudas abertas, contra o papel aceso do andon. */
export const NekomataEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-nekomata-paper" gradientUnits="userSpaceOnUse" cx={-4} cy={-8} r={62}>
        <stop offset={0} stopColor="#fffbe2" /><stop offset={0.45} stopColor="#ffe9a6" /><stop offset={0.8} stopColor="#f6b95a" /><stop offset={1} stopColor="#c9772c" />
      </radialGradient>
      <linearGradient id="medal-nekomata-wood" x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#7d4a2c" /><stop offset={0.5} stopColor="#3a1e14" /><stop offset={1} stopColor="#160a08" />
      </linearGradient>
      <linearGradient id="medal-nekomata-fur" gradientUnits="userSpaceOnUse" x1={-22} y1={-40} x2={24} y2={40}>
        <stop offset={0} stopColor="#c2a77e" /><stop offset={0.4} stopColor="#8c7252" /><stop offset={1} stopColor="#54432f" />
      </linearGradient>
      <linearGradient id="medal-nekomata-cream" x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#fffdf4" /><stop offset={0.55} stopColor="#eee6d2" /><stop offset={1} stopColor="#b5a684" />
      </linearGradient>
      <linearGradient id="medal-nekomata-cloth" x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#5b7fc0" /><stop offset={0.45} stopColor="#2e4a7a" /><stop offset={1} stopColor="#1a2a4a" />
      </linearGradient>
    </defs>

    {/* Andon: caixa de papel aceso com a armação de madeira escura. */}
    <circle cy={-4} r={68} fill="#ffb84a" opacity={0.12} />
    <path d="M-38-74H46V66H-34Z" fill="#160602" opacity={0.45} />
    <path d="M-38-74H38V56H-38Z" fill="url(#medal-nekomata-paper)" />
    {/* Sombra da gata no papel. */}
    <path d="M-17-34L-17-58L0-50L17-58L17-34L8-20L36-34L42-22L12-4L14 14L30 20L28 46L16 44L4 34L-2 58H-18L-14 20L-10-6L-34-8L-40-38L-28-38L-24-18L-8-20Z" fill="#5e4424" stroke="#5e4424" strokeWidth={4} opacity={0.4} strokeLinejoin="round" transform="translate(4.6 5)" />
    <path d="M-13-74V56M13-74V56M-38-36H38M-38 4H38" stroke="#a8642c" strokeWidth={1.3} opacity={0.5} />
    <path d="M-42-74H-36V64H-42ZM36-74H42V64H36Z" fill="url(#medal-nekomata-wood)" /><path d="M-41-74V62M37-74V62" stroke="#c98d5c" strokeWidth={0.9} opacity={0.8} />
    <path d="M-72 58H72V74H-72Z" fill="#2a120a" /><path d="M-46 52H46V60H-46Z" fill="url(#medal-nekomata-wood)" /><path d="M-45 52.8H45" stroke="#d99a66" strokeWidth={1} opacity={0.8} />
    <path d="M-72 60.6H72" stroke="#8a4c26" strokeWidth={1.2} />

    <Tails />

    {/* Perna erguida no passo da dança. */}
    <path d="M3 16C10 9 23 10 28.6 16C32 21 29.6 28 27.4 35L18 36L18.4 28C14 32 7 33 2 31Z" fill="url(#medal-nekomata-fur)" stroke="#241810" strokeWidth={0.9} />
    <path d="M16.6 34Q14.6 42 19 46.4Q25 50.4 31 47.4Q33.6 44 28.4 40.4L28 34Q22 31.6 16.6 34Z" fill="url(#medal-nekomata-cream)" stroke="#241810" strokeWidth={0.9} /><path d="M21 47.6Q21.6 44.6 23 43.4M26 48.6Q26.4 46 28 44.6" fill="none" stroke="#6e583c" strokeWidth={0.9} strokeLinecap="round" />
    <path d="M12 11.4Q13 17 17 20Q18.6 15 16.6 10.6ZM21 11.4Q21 16 24 19.6Q26.6 16 25 12.8ZM30 22Q25 21 21.6 23.6Q25 25.6 29.4 25.4ZM28.8 29Q24 28 21 30Q24 32 28 32Z" fill="#2a1e14" /><path d="M8 13Q17 9 26 15.4" fill="none" stroke="#dcc296" strokeWidth={1.4} strokeLinecap="round" opacity={0.75} />

    {/* Perna de apoio e pé inteiro no chão. */}
    <path d="M-12 14C-19 24-17 34-13 42L-14 53H-3L-1 42C3 36 6 28 4 20Z" fill="url(#medal-nekomata-fur)" stroke="#241810" strokeWidth={0.9} /><path d="M-16.4 27Q-11 26-8 29Q-12 31-16 31ZM-15 35.6Q-10 34.6-7 37.4Q-10 39.6-13.8 39ZM1.6 36Q-3 34.6-6 37Q-3 39-0.6 39.4Z" fill="#2a1e14" />
    <path d="M-21.4 56Q-22 52-18.6 50.6Q-16 49.4-13 49.4Q-3.6 48.8-1.6 53Q-0.6 58.4-4 58.8H-18Q-21.6 58.8-21.4 56Z" fill="url(#medal-nekomata-cream)" stroke="#241810" strokeWidth={0.9} /><path d="M-17 58.4Q-17.4 55.6-16 54M-12.6 58.4Q-13 55.4-11.6 53.6" fill="none" stroke="#6e583c" strokeWidth={0.9} strokeLinecap="round" />

    {/* Tronco ondulado, com o peito creme. */}
    <path d="M-9-23C-15-12-13-2-12.6 6C-14 14-16 22-11 29C-5 35 6 35 11 29C16 22 13 12 11.6 4C11-6 13-14 9-23Z" fill="url(#medal-nekomata-fur)" stroke="#241810" strokeWidth={0.9} />
    <path d="M-6-22C-9-12-6-4-6 4C-7 13-8 22-4 28Q1 32 5 28C9 21 6 12 6 4C6-4 8-12 6-22Z" fill="url(#medal-nekomata-cream)" /><path d="M6-22C8-12 6-4 6 4C6 12 9 21 5 28Q3 30 1 30C5 20 2 12 3 2C4-8 3-14 3-22Z" fill="#7a6a4a" opacity={0.35} />
    <path d="M-13.4-4Q-9-3.6-7.4-0.6Q-10 0.6-12.8 0.4ZM-13 7Q-9 7.6-7.6 10.4Q-10.6 11.6-13.6 11ZM-14.4 17Q-10 17.6-8.4 20.6Q-11.4 21.8-14.4 21.4ZM12-4Q8.6-3.4 7.2-0.8Q9 0.6 11.4 0.4ZM12.4 7Q9-7 7.8 10Q10 11.8 13 11ZM14 17Q10 17.6 8.8 20.4Q11 22 14.4 21.4Z" fill="#2a1e14" />
    <path d="M-3-14L-1.6-10M1-12L2-8M-3 2L-2 6M2 6L2.6 10M-2 15L-1 19" stroke="#b8a884" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />

    {/* Braços erguidos: um dobrado chamando, o outro aberto. */}
    <path d="M-5-21C-12-21-19-19-23.6-19C-26-24-27.4-29-27.6-36H-38C-39-26-37-15-32-9.6C-27-5-16-6.6-8-8Z" fill="url(#medal-nekomata-fur)" stroke="#241810" strokeWidth={0.9} /><path d="M-38.4-30Q-34-30.6-31-28.4Q-34-26.4-38-26.4ZM-37.6-21Q-33-22-30-19.4Q-33-17.4-36.4-17.4ZM-29-7.6Q-28.6-12-25-14.6Q-22.6-10.6-24.4-7ZM-19-7Q-18.6-11.6-15-14Q-13-10-14.6-7Z" fill="#2a1e14" /><path d="M-36.6-34C-37-26-35-17-30.6-12" fill="none" stroke="#dcc296" strokeWidth={1.4} strokeLinecap="round" opacity={0.85} />
    <path d="M-39.6-35Q-42.6-43-37-46.4Q-31-49-27-45Q-24.4-40-27-34.6Q-33-32-39.6-35Z" fill="url(#medal-nekomata-cream)" stroke="#241810" strokeWidth={0.9} /><path d="M-36-46Q-36.4-43-35-41M-31.4-47Q-31.6-44-30.6-42" fill="none" stroke="#6e583c" strokeWidth={0.9} strokeLinecap="round" />
    <path d="M6-21C14-21 22-24 29.6-34L38-27.6C31-15 20-7.6 8-7Z" fill="url(#medal-nekomata-fur)" stroke="#241810" strokeWidth={0.9} /><path d="M17-23.4Q18-18.6 15.6-14.6Q13-18 13.6-22ZM25-29Q27-24.6 26-20Q22-22 21.6-26ZM32-30Q34-26 33.4-22Q29.6-24 29-28Z" fill="#2a1e14" />
    <path d="M28.6-33Q27-40 33-43Q40-45 43.4-39.6Q45.6-33 39.6-27.4Q33-27.6 28.6-33Z" fill="url(#medal-nekomata-cream)" stroke="#241810" strokeWidth={0.9} /><path d="M37-43.4Q35.6-41 36.4-38.6M41.6-41Q39.6-39.4 39.8-37" fill="none" stroke="#6e583c" strokeWidth={0.9} strokeLinecap="round" />

    {/* Cabeça inclinada, de olhos fechados de riso. */}
    <g transform="rotate(-6 0-34)">
      <path d="M-9-20Q0-15 9-20L7-16Q0-12-7-16Z" fill="#1a120b" opacity={0.5} />
      <path d="M-16.4-40L-19.6-59Q-10-57-4-48Z" fill="url(#medal-nekomata-fur)" stroke="#241810" strokeWidth={0.9} strokeLinejoin="round" /><path d="M16.4-40L19.6-59Q10-57 4-48Z" fill="#6a563e" stroke="#241810" strokeWidth={0.9} strokeLinejoin="round" />
      <path d="M-14.6-44L-17-55Q-11.6-53-8-47.6Z" fill="#d89a94" /><path d="M14.6-44L17-55Q11.6-53 8-47.6Z" fill="#a8645e" />
      <path d="M0-50C11-50 18.6-43 18.4-35L22-32.6L18-31L20.4-27.4L15.6-26.6C12-21.6 6-19.6 0-19.6C-6-19.6-12-21.6-15.6-26.6L-20.4-27.4L-18-31L-22-32.6L-18.4-35C-18.6-43-11-50 0-50Z" fill="url(#medal-nekomata-fur)" stroke="#241810" strokeWidth={0.9} strokeLinejoin="round" />
      <path d="M8-48C15-45 18.6-41 18.4-35L22-32.6L18-31L20.4-27.4L15.6-26.6C12-21.6 6-19.6 0-19.6C10-25 14-36 8-48Z" fill="#1a120b" opacity={0.35} />
      <path d="M-18-38Q-14-37-12-34Q-15-33.6-18.4-34ZM-18-31Q-14-31-12.4-28.6Q-15-27.4-17-28.4ZM18-38Q14-37 12-34Q15-33.6 18.4-34ZM18-31Q14-31 12.4-28.6Q15-27.4 17-28.4Z" fill="#2a1e14" />
      <path d="M0-33.6Q5-33.6 8.6-29.6Q10.6-24 5-21.6Q0-19.8-5-21.6Q-10.6-24-8.6-29.6Q-5-33.6 0-33.6Z" fill="url(#medal-nekomata-cream)" />
      <path d="M-12.6-33.4Q-8.4-40-4-34M4-34Q8.4-40 12.6-33.4" fill="none" stroke="#1c0a06" strokeWidth={2} strokeLinecap="round" />
      <path d="M-2.4-31.4Q0-32.6 2.4-31.4Q1.6-28.8 0-28.6Q-1.6-28.8-2.4-31.4Z" fill="#d0807a" stroke="#4a2420" strokeWidth={0.5} /><path d="M-4.4-27.4Q0-26 4.4-27.4Q4-21.8 0-21.6Q-4-21.8-4.4-27.4Z" fill="#7a1622" /><path d="M-2.6-23.6Q0-25.6 2.6-23.6Q1.6-21.8 0-21.6Q-1.6-21.8-2.6-23.6Z" fill="#ff8a94" /><path d="M0-28.6V-26.6M-6-28.4Q-3-25.4 0-26.8Q3-25.4 6-28.4" fill="none" stroke="#3a1008" strokeWidth={1.1} strokeLinecap="round" />
      <ellipse cx={-11.4} cy={-29.4} rx={2.6} ry={1.4} fill="#d89a94" opacity={0.55} /><ellipse cx={11.4} cy={-29.4} rx={2.6} ry={1.4} fill="#d89a94" opacity={0.45} />
      <Whiskers />

      {/* Tenugui de bolinhas índigo, com o nó e as duas pontas ao vento. */}
      <path d="M15-44C21-47 24-55 32-57L35-50C29-49 26-43 19-40Z" fill="url(#medal-nekomata-cloth)" stroke="#14203a" strokeWidth={0.8} /><path d="M17-42C24-42 29-46 36-44L36-37C30-38 25-36 17-38Z" fill="url(#medal-nekomata-cloth)" stroke="#14203a" strokeWidth={0.8} />
      <path d="M-18-39.6Q-10-44.6 0-44.6Q10-44.6 18-39.6Q18-46 12.6-49.6Q6-53 0-53Q-6-53-12.6-49.6Q-18-46-18-39.6Z" fill="url(#medal-nekomata-cloth)" stroke="#14203a" strokeWidth={0.8} />
      <path d="M-16.4-41.8Q-9-46 0-46Q9-46 16.6-41.8" fill="none" stroke="#8fa8d8" strokeWidth={0.8} opacity={0.8} />
      {[[-13, -46], [-7, -48], [-1, -49.4], [5, -48.6], [11, -46.4], [-4, -51.6], [3, -51.8], [23, -47.6], [28, -52.6], [32, -53.4], [24, -40.4], [30, -41.6], [33.6, -40]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={1.25} fill="#e8e4d8" />)}
      <path d="M14-45Q19-47 21-43Q21-38.6 17-38Q13-39 14-45Z" fill="#3f5f98" stroke="#14203a" strokeWidth={0.8} /><path d="M16-44Q17.6-42 17-39.6" stroke="#8fa8d8" strokeWidth={0.8} fill="none" />
    </g>
  </>
)

/** As pontas das duas caudas passam por cima do aro. */
export const NekomataOver = () => (
  <>
    <clipPath id="medal-nekomata-rim"><path clipRule="evenodd" d="M-110-110H110V110H-110ZM-69.5 0a69.5 69.5 0 1 0 139 0a69.5 69.5 0 1 0-139 0Z" /></clipPath>
    <g clipPath="url(#medal-nekomata-rim)"><Tails /></g>
  </>
)
