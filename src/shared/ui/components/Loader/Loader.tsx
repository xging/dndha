import './Loader.css'

export type LoaderProps = {
  label?: string
  size?: 'sm' | 'md' | 'lg'
}

export const Loader = ({ label = 'Загрузка', size = 'md' }: LoaderProps) => (
  <span className={`ds-loader ds-loader--${size}`} role="status" aria-label={label}>
    <span className="ds-loader__spinner" aria-hidden="true" />
  </span>
)
