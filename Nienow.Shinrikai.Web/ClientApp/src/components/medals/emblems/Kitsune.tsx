/** Máscara de raposa de Inari diante do torii, com dois fogos-fátuos e a joia onde ela guarda a alma. */
export const KitsuneEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-kitsune-torii" x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#ff8f63" /><stop offset={0.45} stopColor="#d23a22" /><stop offset={1} stopColor="#6d120d" />
      </linearGradient>
      <radialGradient id="medal-kitsune-face" cx={0.36} cy={0.26} r={0.85}>
        <stop offset={0} stopColor="#ffffff" /><stop offset={0.5} stopColor="#f3ecec" /><stop offset={0.8} stopColor="#c4bccd" /><stop offset={1} stopColor="#847c9c" />
      </radialGradient>
      <linearGradient id="medal-kitsune-ear" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#f0563c" /><stop offset={1} stopColor="#5f0d10" />
      </linearGradient>
      <linearGradient id="medal-kitsune-iris" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#8a4a08" /><stop offset={0.5} stopColor="#ffc83d" /><stop offset={1} stopColor="#fff0a8" />
      </linearGradient>
      <radialGradient id="medal-kitsune-halo">
        <stop offset={0} stopColor="#dff6ff" stopOpacity={0.95} /><stop offset={0.35} stopColor="#7cc8ff" stopOpacity={0.5} /><stop offset={1} stopColor="#4d8dff" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="medal-kitsune-fire" x1={0} y1={1} x2={0} y2={0}>
        <stop offset={0} stopColor="#f4fdff" /><stop offset={0.4} stopColor="#8fdcff" /><stop offset={1} stopColor="#2f6bff" stopOpacity={0.55} />
      </linearGradient>
      <radialGradient id="medal-kitsune-jewel" cx={0.36} cy={0.32} r={0.8}>
        <stop offset={0} stopColor="#ffffff" /><stop offset={0.4} stopColor="#c6ecff" /><stop offset={0.8} stopColor="#5fa3ee" /><stop offset={1} stopColor="#23418f" />
      </radialGradient>
    </defs>

    {/* Lua atrás do torii, para a silhueta da máscara recortar. */}
    <circle cy={-10} r={47} fill="#dfe8ff" opacity={0.14} />
    <circle cy={-10} r={38} fill="#eef3ff" opacity={0.16} />

    {/* Torii: colunas inclinadas, viga curva e a travessa, cada peça com a face acesa à esquerda. */}
    <g>
      <path d="M-50 70L-45-34H-36L-39 70Z" fill="url(#medal-kitsune-torii)" /><path d="M50 70L45-34H36L39 70Z" fill="url(#medal-kitsune-torii)" />
      <path d="M-47 60L-42.6-34" stroke="#ffc09c" strokeWidth={1.3} opacity={0.7} /><path d="M41 60L38.6-34" stroke="#ffa27c" strokeWidth={1.1} opacity={0.5} />
      <path d="M-50 70L-49.4 58H-39.4L-39 70ZM50 70L49.4 58H39.4L39 70Z" fill="#191325" />
      <path d="M-58-27H58V-19H-58Z" fill="url(#medal-kitsune-torii)" /><path d="M-58-26.2H58" stroke="#ffb48f" strokeWidth={1.1} opacity={0.75} />
      <path d="M-68-52Q0-35 68-52L66-40Q0-26-66-40Z" fill="url(#medal-kitsune-torii)" />
      <path d="M-70-57Q0-39 70-57L69-50Q0-33-69-50Z" fill="#241a33" /><path d="M-69-56.2Q0-38.4 69-56.2" fill="none" stroke="#8d7fb8" strokeWidth={1.1} opacity={0.8} />
    </g>

    {/* Fogos-fátuos (kitsunebi). */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`translate(${side * 53} 14) scale(${side} 1)`}>
        <circle r={20} fill="url(#medal-kitsune-halo)" opacity={0.75} />
        <path d="M0 13C-9 12-11 3-6-5C-4-8-5-13-2-19C-1-13 3-12 5-7C6-9 6-11 5-14C11-6 11 11 0 13Z" fill="url(#medal-kitsune-fire)" />
        <path d="M0 11C-5 10-5 4-2-1C-1 2 1 1 2-3C6 3 5 10 0 11Z" fill="#fbffff" opacity={0.9} />
      </g>
    ))}

    <g transform="translate(0 -3) scale(0.86)">
      {/* Sombra da máscara no esmalte e no torii. */}
      <path d="M4-24L15-29L37-60Q46-34 45-6C44 14 28 26 16 40Q9 49 4 49Q-2 49-8 40C-20 26-36 14-37-6Q-38-34-29-60L-7-29Z" fill="#05061a" opacity={0.45} transform="translate(2 4)" />

      {/* Cordões com borla, presos na têmpora. */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M39-2C46 8 40 18 43 30" fill="none" stroke="#7d1512" strokeWidth={2.8} /><path d="M38.6-2C45.6 8 39.6 18 42.6 30" fill="none" stroke="#f0583f" strokeWidth={1.3} />
          <circle cx={43} cy={31} r={3} fill="#e9b949" /><circle cx={42.2} cy={30} r={1.1} fill="#fff3c0" />
          <path d="M40.4 33H45.6L47 45Q43 47 39 45Z" fill="#b3221b" /><path d="M41 34L40.6 45M43 34V46M45 34L45.6 45" stroke="#ff8a6a" strokeWidth={0.7} opacity={0.7} />
        </g>
      ))}

      {/* Máscara: massa única, depois os planos de luz. */}
      <path d="M0-27Q5-29 11-31Q18-52 34-65Q43-40 41-12C40 9 24 22 12 37Q6 46 0 46Q-6 46-12 37C-24 22-40 9-41-12Q-43-40-34-65Q-18-52-11-31Q-5-29 0-27Z" fill="url(#medal-kitsune-face)" />
      <path d="M0-27Q5-29 11-31Q18-52 34-65Q43-40 41-12C40 9 24 22 12 37Q6 46 0 46C10 34 12 20 9 6C20 2 27-8 26-20Q12-14 0-27Z" fill="#5d5480" opacity={0.3} />
      <path d="M-41-12C-40 9-24 22-12 37Q-6 46 0 46C-7 36-13 24-24 15Q-37 5-41-12Z" fill="#4a4470" opacity={0.22} />

      {/* Orelhas: concha funda, vermelha, com o pelo da borda. */}
      <path d="M31-55Q20-46 15.5-30Q25-27 35-18Q38-38 31-55Z" fill="url(#medal-kitsune-ear)" /><path d="M-31-55Q-20-46-15.5-30Q-25-27-35-18Q-38-38-31-55Z" fill="url(#medal-kitsune-ear)" />
      <path d="M31-55Q21-45 17-31Q24-38 27-46Q25-34 30-24Q34-40 31-55Z" fill="#2d0508" opacity={0.5} /><path d="M-31-55Q-37-38-35-20Q-30-26-29-38Q-26-32-20-29Q-22-44-31-55Z" fill="#2d0508" opacity={0.45} />
      <path d="M16-30Q21-36 21-42Q24-34 29-31Q31-26 35-18" fill="#f6efee" opacity={0.9} /><path d="M-16-30Q-21-36-21-42Q-24-34-29-31Q-31-26-35-18" fill="#fffafa" opacity={0.95} />
      <path d="M-34-64Q-42-40-40-14" fill="none" stroke="#fff" strokeWidth={1.3} opacity={0.9} /><path d="M33-64Q19-51 12-31" fill="none" stroke="#fff" strokeWidth={1.1} opacity={0.75} />

      {/* Testa e dorso do focinho: um plano aceso, o outro na sombra. */}
      <path d="M-9-10Q-5-22 0-24Q0 6-2 29Q-9 26-9 14Q-6 2-9-10Z" fill="#fff" opacity={0.8} />
      <path d="M9-10Q5-22 0-24Q0 6 2 29Q9 26 9 14Q6 2 9-10Z" fill="#8f86a8" opacity={0.35} />
      <path d="M-20 13Q-12 18-9 28M20 13Q12 18 9 28" fill="none" stroke="#7a7194" strokeWidth={1} opacity={0.5} />

      {/* Olhos em fenda, dentro da órbita rebaixada, com o traço vermelho. */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M8-1Q14-13 33-17Q31-3 19 2Q12 4 8-1Z" fill="#6b6288" opacity={0.35} />
          <path d="M9-1.5Q16-11 31-14.5Q27-4 18-0.6Q12 1 9-1.5Z" fill="#1c0b14" />
          <path d="M12.6-2Q17-9 27.5-12Q24-4.6 17.6-2Q14.6-1 12.6-2Z" fill="url(#medal-kitsune-iris)" />
          <path d="M19.4-9.4Q21.6-6 19-2.6Q17.2-5.6 19.4-9.4Z" fill="#1a0a05" />
          <path d="M7-0.6Q15-13 34-18" fill="none" stroke="#c22a1f" strokeWidth={2.2} strokeLinecap="round" />
          <path d="M11 1.6Q20 3.4 28-5" fill="none" stroke="#c22a1f" strokeWidth={1.1} strokeLinecap="round" />
        </g>
      ))}
      <circle cx={-20.6} cy={-7.4} r={1.1} fill="#fff" /><circle cx={17.6} cy={-7} r={1.1} fill="#fff" />

      {/* Pintura: chama na testa, riscos das bochechas e bigodes. */}
      <path d="M0-9C-5-13-4.6-18-1.6-22C-1.6-19 0.4-18 0.6-24C5-19 5-13 0-9Z" fill="#cf2f21" /><path d="M0-11C-2-13-2-15.6-0.4-18C0.6-16 2.4-14 0-11Z" fill="#ffb13d" />
      <circle cx={-6.6} cy={-17} r={1.3} fill="#cf2f21" /><circle cx={6.6} cy={-17} r={1.3} fill="#a8231b" />
      <g fill="none" stroke="#cf2f21" strokeLinecap="round">
        <path d="M-34 1Q-27 5-19 5M-31 8Q-25 11-18 10M-26 15Q-21 16.6-16 15" strokeWidth={2} /><path d="M34 1Q27 5 19 5M31 8Q25 11 18 10M26 15Q21 16.6 16 15" strokeWidth={2} opacity={0.8} />
      </g>

      {/* Focinho: nariz, sulco e a boca que ri. */}
      <path d="M-5.4 27Q0 23.6 5.4 27Q4 32.6 0 34Q-4 32.6-5.4 27Z" fill="#2a0c12" /><path d="M-3.4 27Q-1.4 25.6 0.6 26" fill="none" stroke="#ff9d8a" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
      <path d="M0 34V37.6M-13 31Q-8 39.6 0 37.6Q8 39.6 13 31" fill="none" stroke="#7d1512" strokeWidth={1.5} strokeLinecap="round" />
      <path d="M-5 42Q0 45.4 5 42" fill="none" stroke="#6b6288" strokeWidth={0.9} opacity={0.6} />
      <path d="M-41-12C-40 9-24 22-12 37Q-6 46 0 46" fill="none" stroke="#fff" strokeWidth={1} opacity={0.6} />
    </g>

    {/* Hoshi no tama: a pérola com a coroa de chamas, solta do queixo para não parecer uma gota. */}
    <g transform="translate(0 55)">
      <circle r={24} fill="url(#medal-kitsune-halo)" />
      <path d="M-7 5C-17 3-19-5-15-12C-14-8-12-7-10-8C-11-11-10-14-7-16C-6-11-2-11 0-15C2-11 6-11 7-16C10-14 11-11 10-8C12-7 14-8 15-12C19-5 17 3 7 5Z" fill="url(#medal-kitsune-fire)" />
      <path d="M-8 2C-13 0-14-4-12-8C-11-5-8-5-7-9C-5-6-2-7 0-10C2-7 5-6 7-9C8-5 11-5 12-8C14-4 13 0 8 2Z" fill="#fbffff" opacity={0.75} />
      <circle cx={1} cy={1.4} r={9.6} fill="#0a1140" opacity={0.45} />
      <circle r={9.4} fill="url(#medal-kitsune-jewel)" stroke="#23418f" strokeWidth={0.6} />
      <path d="M-5 3.4C-2 7.4 4 6 4.6 1.6C5-2 0.6-3.6-1-1C-2 1 0 2.6 1.4 1.4" fill="none" stroke="#fff" strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />
      <path d="M-6.6-2.4Q-4.6-6.4-0.6-7.2" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M7.4 2.6Q5.6 6.4 2 7.6" fill="none" stroke="#d8f2ff" strokeWidth={1} strokeLinecap="round" opacity={0.8} />
    </g>
  </>
)
