# dice-ui-skins Specification

## Purpose

Система UI-скинов DiceRoller рассчитана на множество разных скинов (10+) на базе CSS-токенов без внешних графических ассетов. У всех скинов одинаковая структура интерфейса и расположение элементов — меняется только визуальное оформление: цвета, градиенты, шрифт, скругления, тени и подписи. Расположение и состав элементов управления не меняются. Компоненты не знают конкретный скин. Новый скин добавляется конфигом, без правок компонентов и CSS.

Это отдельный слой от темы кубиков Dice Engine и от фона поля. Тема кубиков и фон поля описаны в изменении `dice-skins` и здесь не меняются.

Где лежит код:

- `src/features/dice-roller/ui/skins/skinTypes.ts` — id скинов (`UI_SKIN_IDS`), типы `ThemeTokens`, `DiceRollerLabels`, `UiSkinConfig`.
- `src/features/dice-roller/ui/skins/skinStyle.ts` — преобразует `tokens` активного скина в CSS-переменные `--dice-*` на корневом элементе.
- `src/features/dice-roller/ui/skins/index.ts` — реестр `SKIN_CONFIGS`, список для меню `UI_SKIN_OPTIONS`, `getUiSkin`.
- `src/features/dice-roller/ui/skins/skin1.ts` .. `skin5.ts` — конфиги скинов (`Skin 1` – `Skin 5`).
- `src/features/dice-roller/ui/DiceRoller/DiceRoller.css` — общая вёрстка, полностью завязанная на CSS-переменные `--dice-*`.
- Выбранный id хранится вместе с остальными настройками и проверяется по `UI_SKINS` в `src/features/dice-roller/services/skinPreferencesStorage.ts`.

## Requirements

### Requirement: Новый UI-скин добавляется конфигом
The system SHALL let a new UI skin be added by registering a config. Components, `DiceRoller.css` and the persistence check MUST NOT need edits for a skin that uses the existing layout.

#### Scenario: Три шага
- **WHEN** добавляется UI-скин с той же раскладкой
- **THEN** его id дописывается в `UI_SKIN_IDS` в `skinTypes.ts`
- **AND** создаётся конфиг в `src/features/dice-roller/ui/skins/`
- **AND** конфиг регистрируется в `SKIN_CONFIGS` в `index.ts`

#### Scenario: Пропущенное поле не компилируется
- **WHEN** у скина не заполнен токен из `ThemeTokens` или подпись из `DiceRollerLabels`
- **THEN** проект не проходит проверку типов

### Requirement: Скины работают через CSS-токены
The system SHALL style every UI skin through `--dice-*` CSS custom properties generated from its config, without external image assets.

#### Scenario: Применение токенов
- **WHEN** активен любой скин из `UI_SKIN_IDS`
- **THEN** корневой элемент получает класс `dice-roller--<id>` и CSS-переменные `--dice-*` из поля `tokens` конфига
- **AND** типы кубиков рисуются стандартными SVG-иконками
- **AND** компоненты берут видимый текст и доступные имена только из поля `labels` конфига

### Requirement: Одинаковая структура для всех скинов
The system SHALL render every UI skin with the same interface structure and element placement. A skin MUST ONLY change visual properties (colours, gradients, font, radii, shadows and labels) and MUST NOT change the layout or position of controls.

#### Scenario: Что меняется и что остаётся на своих местах
- **WHEN** пользователь переключает один скин на другой
- **THEN** структура интерфейса и расположение элементов остаются прежними: арена, ряд из семи слотов, сводка формулы, кнопка очистки, кнопка броска, кнопки истории и скинов в панели инструментов и оверлей итога
- **AND** меняются только визуальные параметры активного скина

#### Scenario: Переключение не трогает бросок
- **WHEN** пользователь меняет UI-скин
- **THEN** тема кубиков Dice Engine не перезагружается
- **AND** выбранный набор кубиков сохраняется
- **AND** числовой результат броска не меняется

### Requirement: Скин по умолчанию и выбор в меню
The system SHALL offer every registered UI skin in the skin switcher and start on `Skin 1`.

#### Scenario: Первый запуск
- **WHEN** пользователь открывает Dice Roller впервые
- **THEN** активен UI-скин `Skin 1` (`skin-1`)

#### Scenario: Меню
- **WHEN** пользователь открывает группу UI в переключателе скинов
- **THEN** там есть пункт на каждый id из `UI_SKIN_IDS` с названием из поля `label` конфига (`Skin 1` – `Skin 5`)

#### Scenario: Сохранённый id
- **WHEN** в сохранённых настройках записан id, которого нет в `UI_SKINS`
- **THEN** применяется скин по умолчанию (`skin-1`)
