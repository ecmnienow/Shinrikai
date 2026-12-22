import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'

/**
 * "Ver como censurado", guardado por usuário e comum às telas de criaturas do administrador e do professor. Sem escolha
 * guardada, começa marcado para o professor que não vê conteúdo sensível.
 */
export function useCensored() {
  const { user, isAdmin } = useAuth()
  const key = `shinrikai.creatures.preview.${user?.id}`
  const [censored, setCensored] = useState(() => (localStorage.getItem(key) ?? String(!isAdmin && !user?.seesSensitive)) === 'true')
  const change = (value: boolean) => {
    setCensored(value)
    localStorage.setItem(key, String(value))
  }
  const toggle = (
    <label className="inline"><input type="checkbox" checked={censored} onChange={(e) => change(e.target.checked)} /> Ver como censurado</label>
  )
  return { censored, toggle }
}
