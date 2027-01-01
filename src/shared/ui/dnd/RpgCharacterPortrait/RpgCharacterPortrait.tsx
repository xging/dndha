import { useState, type ReactNode } from 'react'
import './RpgCharacterPortrait.css'

export type RpgCharacterPortraitProps = {
  src?: string | null
  loading?: boolean
  favoriteControl?: ReactNode
  className?: string
}

const PortraitImage = ({ src, loading }: { src?: string | null; loading: boolean }) => {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')
  const pending = loading || (!!src && status === 'loading')
  return (
    <>
      {src && status !== 'error' && (
        <img
          src={src}
          alt=""
          className={status === 'loaded' && !loading ? 'is-loaded' : ''}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
        />
      )}
      {pending && <span className="ds-rpg-portrait__loading" aria-hidden="true" />}
    </>
  )
}

export const RpgCharacterPortrait = ({ src, loading = false, favoriteControl, className = '' }: RpgCharacterPortraitProps) => (
  <span className={`ds-rpg-portrait${className ? ` ${className}` : ''}`}>
    <PortraitImage key={src ?? ''} src={src} loading={loading} />
    {favoriteControl && <span className="ds-rpg-portrait__favorite">{favoriteControl}</span>}
  </span>
)
