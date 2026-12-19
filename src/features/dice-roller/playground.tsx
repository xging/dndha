import { createRoot } from 'react-dom/client'
import { DiceRoller } from './ui/DiceRoller'

export function DiceRollerPlayground() {
  return <DiceRoller />
}

createRoot(document.getElementById('root')!).render(
  <DiceRollerPlayground />,
)
