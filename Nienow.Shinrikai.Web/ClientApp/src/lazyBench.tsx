import { Suspense, useLayoutEffect, type ReactNode } from 'react'

function Ready({ onReady }: { onReady: () => void }) {
  useLayoutEffect(onReady, [onReady])
  return null
}

/** Nas bancadas, espera o desenho baixado sob demanda (lazyArt) entrar na tela e só então chama onReady. */
export const WhenReady = ({ onReady, children }: { onReady: () => void; children: ReactNode }) => (
  <Suspense>
    {children}
    <Ready onReady={onReady} />
  </Suspense>
)
