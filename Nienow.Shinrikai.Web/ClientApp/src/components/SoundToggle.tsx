import { setMuted, useMuted } from './sound'

/** Liga e desliga a sonoplastia das criaturas; a escolha fica no navegador. */
export function SoundToggle() {
  const off = useMuted()
  return (
    <button type="button" className="icon" title={off ? 'Ligar o som' : 'Desligar o som'} aria-label="Som" aria-pressed={!off} onClick={() => setMuted(!off)}>
      {off ? '🔇' : '🔊'}
    </button>
  )
}
