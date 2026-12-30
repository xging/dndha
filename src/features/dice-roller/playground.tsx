import { createRoot } from 'react-dom/client'
import { App } from '../../app/App'

export const DiceRollerPlayground = () => {
  return <App />
}

createRoot(document.getElementById('root')!).render(
  <DiceRollerPlayground />,
)
