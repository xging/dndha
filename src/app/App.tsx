import { useEffect, useState } from 'react'
import {
  CompanionSettingsControl,
  CompanionSnackbar,
  useCompanions,
} from '../features/companions'
import { CharacterApp } from '../features/character-sheet/CharacterApp'
import { useI18n } from '../features/character-sheet/i18n/useI18n'
import { DiceRoller } from '../features/dice-roller/ui/DiceRoller'
import { ThemeProvider } from '../shared/theme/ThemeProvider'
import { Home } from './Home'

type Screen = 'home' | 'characters' | 'dice'

const currentScreen = (): Screen => {
  if (window.location.hash === '#/characters') return 'characters'
  if (window.location.hash === '#/dice') return 'dice'
  return 'home'
}

export const App = () => {
  const { settings, activeMessage, phase, emit, setFrequency } = useCompanions()
  const { m } = useI18n()
  const [screen, setScreen] = useState<Screen>(currentScreen)

  useEffect(() => {
    const syncScreen = () => setScreen(currentScreen())
    window.addEventListener('popstate', syncScreen)
    window.addEventListener('hashchange', syncScreen)
    return () => {
      window.removeEventListener('popstate', syncScreen)
      window.removeEventListener('hashchange', syncScreen)
    }
  }, [])

  const navigate = (next: Screen) => {
    if (screen === next) return
    const hash = next === 'home' ? '#/' : `#/${next}`
    window.history.pushState(null, '', hash)
    setScreen(next)
  }

  return (
    <ThemeProvider>
      {screen === 'home' && <Home onCharacters={() => navigate('characters')} onDice={() => navigate('dice')} />}
      {screen === 'characters' && <CharacterApp onHome={() => navigate('home')} onDice={() => navigate('dice')} />}
      {screen === 'dice' && (
        <DiceRoller
          onHome={() => navigate('home')}
          homeLabel={m.home}
          onRollCompleted={(payload) => emit({ type: 'ROLL_COMPLETED', payload })}
          extraSettingsSlot={
            <CompanionSettingsControl
              frequency={settings.frequency}
              onFrequencyChange={setFrequency}
            />
          }
        />
      )}
      <CompanionSnackbar message={activeMessage} phase={phase} />
    </ThemeProvider>
  )
};
