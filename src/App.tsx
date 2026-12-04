import { lazy, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

const Game = lazy(() => import('./BotanyGame').then(({ BotanyGame }) => ({ default: BotanyGame })))

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

export function App() {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const [announcement, announce] = useState('Carregando o laboratório 3D.')
  return (
    <main className="game" aria-label={t('lab')}>
      <Suspense fallback={null}>
        <Game speak={announce} reduced={reduced} label={t('lab')} />
      </Suspense>
      <p className="screen-reader" role="status">{announcement}</p>
    </main>
  )
}
