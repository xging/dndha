import { Button, Icon, RpgFrame, RpgMasthead, RpgPageBackdrop } from '@/design-system'
import { useI18n } from '../features/character-sheet/i18n/useI18n'
import { CharacterTheme } from '../features/character-sheet/ui/CharacterTheme'
import { SettingsButton } from '../features/character-sheet/ui/Settings/SettingsButton'
import './Home.css'

export const Home = ({ onCharacters, onDice }: { onCharacters: () => void; onDice: () => void }) => {
  const { locale, m } = useI18n()
  const isRussian = locale === 'ru'

  return (
    <CharacterTheme>
      <RpgPageBackdrop className="home-screen">
        <RpgMasthead title="D&D Dashboard"><SettingsButton /></RpgMasthead>
        <main className="home-screen__content">
          <h2>{isRussian ? 'Выберите раздел' : 'Choose where to go'}</h2>
          <nav className="home-screen__choices" aria-label={m.home}>
            <RpgFrame>
              <Button className="home-screen__choice" variant="ghost" fullWidth onClick={onCharacters}>
                <Icon className="home-screen__icon" name="characters" size="lg" />
                <span className="home-screen__choice-text">
                  <strong>{m.characters}</strong>
                  <span>{isRussian ? 'Ваши герои и их истории' : 'Your heroes and their stories'}</span>
                </span>
                <Icon name="open" />
              </Button>
            </RpgFrame>
            <RpgFrame>
              <Button className="home-screen__choice" variant="ghost" fullWidth onClick={onDice}>
                <Icon className="home-screen__icon" name="dice" size="lg" />
                <span className="home-screen__choice-text">
                  <strong>{isRussian ? 'Бросок кубиков' : 'Dice Roller'}</strong>
                  <span>{isRussian ? 'Бросьте кубики для игры' : 'Roll dice for your game'}</span>
                </span>
                <Icon name="open" />
              </Button>
            </RpgFrame>
          </nav>
        </main>
      </RpgPageBackdrop>
    </CharacterTheme>
  )
}
