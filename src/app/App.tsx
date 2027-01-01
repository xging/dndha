import {
  CompanionSettingsControl,
  CompanionSnackbar,
  useCompanions,
} from '../features/companions'
import { DiceRoller } from '../features/dice-roller/ui/DiceRoller'
import { ThemeProvider } from '../shared/theme/ThemeProvider'

export const App = () => {
  const { settings, activeMessage, phase, emit, setFrequency } = useCompanions()

  return (
    <ThemeProvider>
      <DiceRoller
        onRollCompleted={(payload) => emit({ type: 'ROLL_COMPLETED', payload })}
        extraSettingsSlot={
          <CompanionSettingsControl
            frequency={settings.frequency}
            onFrequencyChange={setFrequency}
          />
        }
      />
      <CompanionSnackbar message={activeMessage} phase={phase} />
    </ThemeProvider>
  )
};
