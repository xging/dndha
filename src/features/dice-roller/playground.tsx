import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

export function DiceRollerPlayground() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        boxSizing: 'border-box',
        fontFamily: 'system-ui, sans-serif',
        background: '#171717',
        color: '#f5f5f5',
      }}
    >
      <h1>Dice Roller Playground</h1>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DiceRollerPlayground />
  </StrictMode>,
)
