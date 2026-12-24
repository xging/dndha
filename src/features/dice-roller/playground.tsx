import { createRoot } from 'react-dom/client'
import { App } from '../../app/App'

export function DiceRollerPlayground() {
  return <App />
}

createRoot(document.getElementById('root')!).render(
  <DiceRollerPlayground />,
)
