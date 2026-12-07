import { useSyncExternalStore } from 'react'
import { serverStatus } from '../api/client'

/**
 * Cobre a tela enquanto a API não responde. As requisições pendentes ficam aguardando no client.ts e são
 * reenviadas quando ela volta, então o que estava na página (respostas, texto do editor) não se perde.
 */
export function ServerStatus() {
  const since = useSyncExternalStore(serverStatus.subscribe, serverStatus.unavailableSince)
  if (since === null) return null
  const offline = !navigator.onLine
  return (
    <div className="modal-backdrop server-status">
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="server-status-title" aria-describedby="server-status-text">
        <div className="modal-body">
          <span className="spinner" aria-hidden="true" />
          <h3 id="server-status-title">{offline ? 'Sem conexão com a internet' : 'Reconectando ao servidor…'}</h3>
          <p id="server-status-text">
            {offline
              ? 'Verifique sua conexão. Continuamos de onde você parou assim que ela voltar.'
              : 'O Shinrikai está sendo atualizado ou reiniciado. Nada do que está nesta página foi perdido: continuamos sozinhos assim que ele voltar.'}
          </p>
          <p className="muted server-status-slow">
            Está demorando mais que o normal.{' '}
            <button type="button" className="link" onClick={() => location.reload()}>Recarregar a página</button>{' '}
            (o que não foi salvo será perdido).
          </p>
        </div>
      </div>
    </div>
  )
}
