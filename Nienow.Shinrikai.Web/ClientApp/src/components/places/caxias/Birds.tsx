import type { CSSProperties } from 'react'
import { disc } from './draw'

/** As aves da cena, cada uma em volta do ponto onde pousa ou do ombro da asa. */

/** Quero-quero: penacho, peito preto, barriga branca e esporão vermelho; belisca o chão de tempos em tempos. */
export const Lapwing = ({ lag }: { lag: number }) => (
  <g>
    <path d={disc([6, 0], 11, 1.8)} fill="#16301A" opacity="0.45" />
    <path d="M-1 -9L-2 0h3M3 -9L3 0h3" fill="none" stroke="#B8433C" strokeWidth="1" />
    <g className="cx-peck" style={{ animationDelay: `${lag}s` }}>
      <path d="M-15 -11Q-6 -20 5 -20Q12 -19 12 -14Q8 -7 -1 -7.5Q-8 -8 -15 -11Z" fill="#F4F0E6" />
      <path d="M-17 -11Q-8 -21 4 -20.5Q6 -15 -2 -12.5Q-10 -10.5 -17 -11Z" fill="#8D8272" />
      <path d="M-10 -14.5Q-3 -19 3 -18.5Q1 -15 -10 -14.5Z" fill="#5F8F7C" />
      <path d="M-17 -11L-22 -9L-15 -13Z" fill="#231F22" />
      <path d="M5 -21Q8 -26 12 -26Q16 -25 15 -21Q15 -14 9 -11.5Q5 -14 5 -21Z" fill="#9A9084" />
      <path d="M8 -20Q13 -21 14.5 -19Q14 -12 9 -10.5Q6 -13 8 -20Z" fill="#1C1A1F" />
      <path d="M14.5 -23.5L20 -22.5L14.5 -21.5Z" fill="#D6574A" />
      <path d="M9 -26Q4 -28 1 -31" fill="none" stroke="#1C1A1F" strokeWidth="1" strokeLinecap="round" />
      <circle cx="12.5" cy="-23.5" r="1" fill="#C2302C" />
    </g>
  </g>
)

/** Gralha-azul pousada: azul vivo, com a cabeça, o pescoço e o peito pretos; no outono, com um pinhão no bico. */
export const Jay = ({ nut }: { nut: boolean }) => (
  <g>
    <path d="M-9 -6L-21 18L-14 20L-3 -2Z" fill="#1F4FA0" />
    <path d="M-9 -6L-17 19L-14 20L-3 -2Z" fill="#17386F" />
    <path d="M-3 0V4M3 0V4M-6 4h6M0 4h6" stroke="#15161B" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    <path d="M-11 -6C-12 -18 -4 -29 6 -29C13 -27 13 -16 9 -8C6 -1 -2 2 -11 -6Z" fill="#2E6FCB" />
    <path d="M-11 -6C-12 -17 -6 -24 1 -25C3 -16 -1 -6 -9 -3Z" fill="#1E54AA" />
    <path d="M-10 -8C-9 -14 -5 -19 -1 -21M-8 -5C-6 -11 -3 -15 0 -17" stroke="#6FA6EE" strokeWidth="1" fill="none" strokeLinecap="round" />
    <path d="M-2 -27C2 -31 12 -31 13 -26C14 -19 11 -12 7 -10C3 -12 3 -20 -2 -27Z" fill="#15161B" />
    <g className="cx-tilt">
      <path d="M-1 -29C-2 -38 5 -43 11 -41C17 -39 18 -32 14 -28C9 -25 2 -25 -1 -29Z" fill="#15161B" />
      <path d="M15 -38Q22 -37 25 -33.5Q19 -32 15 -33Z" fill="#23242B" />
      <path d="M2 -38Q6 -41 10 -40" stroke="#3C4252" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <circle cx="11.5" cy="-36" r="1.7" fill="#3A2A20" />
      <circle cx="12" cy="-36.6" r="0.6" fill="#FFFFFF" />
      {nut && <><path d="M20 -36Q27 -36 31 -30Q25 -29 20 -33Z" fill="#8E3F1E" /><path d="M22 -35Q26 -34.5 28 -32" stroke="#E0A06A" strokeWidth="0.8" fill="none" /></>}
    </g>
  </g>
)

/** Curicaca em voo: pescoço claro esticado, bico longo e curvo, asa escura com a faixa branca. */
export const Ibis = ({ lag }: { lag: number }) => {
  const beat = { animationDuration: '0.95s', animationDelay: `${lag}s` } as CSSProperties
  return (
    <g>
      <g className="cx-flap" style={beat}><path d="M4 -1C0 -14 -8 -24 -17 -29C-15 -18 -12 -8 -7 0Z" fill="#6C7072" /></g>
      <path d="M-24 1L-12 -3C-4 -6 8 -5 14 -3C22 -4 27 -5 31 -5C33 -5 33 -2 31 -1.5C26 0 18 3 10 4C0 6 -10 5 -24 1Z" fill="#8C847C" />
      <path d="M10 -4C20 -5 26 -6 31 -5C33 -5 33 -2 31 -1.5C26 0 18 2 12 3Z" fill="#E6C88C" />
      <path d="M27 -5.5C31 -6 33 -4 32 -2L28 -2Z" fill="#C98A4A" />
      <path d="M32 -4.5Q41 -4 45 2Q39 -1 32 -2.5Z" fill="#33302E" />
      <path d="M-14 3L-27 5" stroke="#C0605A" strokeWidth="1.4" />
      <g className="cx-flap" style={beat}>
        <path d="M8 -2C6 -16 0 -28 -8 -35C-9 -22 -8 -10 -6 1Z" fill="#85898A" />
        <path d="M7 -5C5 -14 1 -21 -4 -26C-5 -18 -5 -10 -4 -4Z" fill="#E9E7E0" />
      </g>
    </g>
  )
}

/** Andorinha: asa em foice e cauda em forquilha. */
export const Swallow = () => (
  <g>
    <path d="M12 0Q6 -3 -4 -1L-14 -5L-9 0L-14 4L-4 2Q6 3 12 0Z" fill="#1E2A44" />
    <path d="M10 0.5Q4 2.5 -3 1.5Q3 0 10 0.5Z" fill="#F2EEE4" />
    <g className="cx-flap" style={{ animationDuration: '0.34s' }}><path d="M5 -1C0 -10 -8 -16 -18 -18C-11 -11 -6 -5 -2 0Z" fill="#26365A" /></g>
  </g>
)

/** Borboleta: as asas fecham e abrem em volta do corpo. */
export const Butterfly = ({ ink, edge }: { ink: string; edge: string }) => (
  <g>
    {[1, -1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <g className="cx-wing">
          <path d="M0 0C3 -9 12 -11 13 -6C13 -1 6 1 0 1ZM0 1C6 1 10 4 8 8C5 11 1 6 0 2Z" fill={ink} />
          <path d="M12 -8.5Q14 -5 11 -1.5Q12 -5 9 -8.5ZM8.6 4.5Q9 8 6 8.8Q7.5 6.5 8.6 4.5Z" fill={edge} />
        </g>
      </g>
    ))}
    <path d="M0 -4V6M0 -4L-2.5 -8M0 -4L2.5 -8" stroke="#2A1E18" strokeWidth="1" strokeLinecap="round" fill="none" />
  </g>
)

/** Canário-da-terra ciscando: amarelo-ouro, testa alaranjada e asa oliva; pés em (0, 0). */
export const Canary = ({ lag }: { lag: number }) => (
  <g>
    <path d={disc([2, 0.2], 6.5, 1.1)} fill="#16301A" opacity="0.45" />
    <g className="cx-hop" style={{ animationDelay: `${lag}s` }}>
      <path d="M-0.5 -4.5L-1 0M-2 0.2h2.4M2 -4.5L2.2 0M1.2 0.2h2.4" fill="none" stroke="#B8785A" strokeWidth="0.6" strokeLinecap="round" />
      <g className="cx-crumb" style={{ animationDelay: `${lag * 1.7}s` }}>
        <path d="M-6 -6L-13 -4.6L-12.4 -3L-5 -4.2Z" fill="#6E7230" />
        <path d="M-6 -6L-13 -4.6L-12.8 -4L-5.4 -5.2Z" fill="#A8A848" />
        <path d="M-7 -5.6C-6 -10 0 -12.6 4.4 -11C7 -9.6 6.4 -5.6 3.4 -4C0 -2.4 -5.4 -3 -7 -5.6Z" fill="#F2C62C" />
        <path d="M-7 -5.6C-4 -4.2 2 -4.4 5.4 -8C6 -6 5 -4.8 3.4 -4C0 -2.4 -5.4 -3 -7 -5.6Z" fill="#CF9A1C" />
        <path d="M-8 -6.4C-6 -10 -1 -11.2 1.6 -9.6C1 -6.8 -4 -5.4 -8 -6.4Z" fill="#8A8A34" />
        <path d="M-7.4 -6.6Q-3 -7 0.4 -9M-6 -7.6Q-3 -8 0 -9.6" fill="none" stroke="#D6CE6A" strokeWidth="0.5" strokeLinecap="round" />
        <path d="M2 -10.6C1.6 -14 4 -16 6.6 -15.4C9.2 -14.6 9.4 -11.4 7.4 -9.8C5.4 -8.6 2.6 -8.8 2 -10.6Z" fill="#F7D23C" />
        <path d="M4.4 -15.4C6.4 -16 8.6 -14.8 8.8 -13C7.6 -14 6 -14.4 4 -14.4Z" fill="#EE8A28" />
        <path d="M8.6 -13.2L11.4 -12.2L8.6 -11.4Z" fill="#8E7A62" />
        <path d="M6.9 -13h.1" stroke="#1E1612" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </g>
  </g>
)

/** Corujinha-do-mato no galho, de frente, com os olhos amarelos que piscam; pés em (0, 0). Só na camada da noite. */
export const Owl = () => (
  <g>
    <path d="M-6 -1L-7 9L-3 11L0 9L3 11L7 9L6 -1Z" fill="#2C2A3E" />
    <path d="M-10 -14C-12 -24 -8 -31 0 -31C8 -31 12 -24 10 -14C9 -5 5 0 0 0C-5 0 -9 -5 -10 -14Z" fill="#4A4458" />
    <path d="M-5.5 -14C-5 -6 -3 -1.5 0 -1C3 -1.5 5 -6 5.5 -14C3 -17 -3 -17 -5.5 -14Z" fill="#8A8298" />
    <path d="M-3 -13v3M0 -14v4M3 -13v3M-2 -8.5v3M1.5 -8.5v3M-0.5 -4.5v2" stroke="#3A3448" strokeWidth="0.9" strokeLinecap="round" />
    <path d="M-10 -14C-11 -20 -10.5 -24 -9 -27C-7.5 -20 -7.5 -10 -6 -3C-8.5 -5.5 -9.7 -9.5 -10 -14Z" fill="#6E6880" />
    <path d="M10 -14C11 -20 10.5 -24 9 -27C7.5 -20 7.5 -10 6 -3C8.5 -5.5 9.7 -9.5 10 -14Z" fill="#332E42" />
    <path d="M-9 -28L-8.5 -36L-3.5 -31ZM9 -28L8.5 -36L3.5 -31Z" fill="#4A4458" />
    <path d="M-9 -28L-8.5 -36L-6.5 -33L-7.5 -28Z" fill="#8A8298" />
    <g className="cx-tilt" style={{ transformOrigin: '0 -22px' }}>
      <path d="M0 -21.5C-1 -28 -4 -30 -6.5 -29C-9.5 -27.5 -9.5 -21 -6 -19C-3.5 -18 -1 -19 0 -21.5C1 -19 3.5 -18 6 -19C9.5 -21 9.5 -27.5 6.5 -29C4 -30 1 -28 0 -21.5Z" fill="#A79EB4" />
      <path d="M-9.3 -25C-9 -21 -7.5 -19 -5 -18.7M9.3 -25C9 -21 7.5 -19 5 -18.7" fill="none" stroke="#2C2A3E" strokeWidth="1" />
      <path d="M-7.2 -24a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0M1.4 -24a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0" fill="#FFD24A" />
      <path d="M-5.6 -24a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0M3 -24a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0" fill="#17131E" />
      <path d="M-4.9 -25h.1M3.7 -25h.1" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />
      <path className="cx-mate-blink" d="M-7.4 -24a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0M1.2 -24a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0" fill="#8A8298" />
      <path d="M-1.2 -22.5Q0 -23.5 1.2 -22.5L0 -18.5Z" fill="#D8C48A" />
    </g>
    <path d="M-5 0q-0.5 2.5 -1.5 3M-3 0q0 2.5 -0.5 3.2M3 0q0 2.5 0.5 3.2M5 0q0.5 2.5 1.5 3" fill="none" stroke="#B8A88A" strokeWidth="1.3" strokeLinecap="round" />
    {/* Luar no ombro e na cabeça. */}
    <path d="M-10.5 -20C-10.5 -27 -6.5 -30.7 0 -31" fill="none" stroke="#C8D4F0" strokeWidth="0.9" opacity="0.8" strokeLinecap="round" />
  </g>
)
