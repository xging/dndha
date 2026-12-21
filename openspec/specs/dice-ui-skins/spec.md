# dice-ui-skins Specification

## Purpose

Система UI-скинов DiceRoller рассчитана на множество разных скинов (10+). У всех скинов одинаковая структура интерфейса и расположение элементов — меняется только визуальное оформление: картинки, цвета, шрифт и подписи. Расположение и состав элементов управления не меняются. Компоненты не знают конкретный скин. Новый скин добавляется конфигом и папкой с картинками, без правок компонентов и CSS.

Это отдельный слой от темы кубиков Dice Engine и от фона поля. Тема кубиков и фон поля описаны в изменении `dice-skins` и здесь не меняются.

Где лежит код:

- `src/features/dice-roller/ui/skins/skinTypes.ts` — id скинов, слоты картинок, ключи палитры, типы конфига.
- `src/features/dice-roller/ui/skins/index.ts` — реестр `SKIN_CONFIGS`, список для меню, `getUiSkin`.
- `src/features/dice-roller/ui/skins/<id>Skin.ts` — конфиг одного скина. Сейчас есть `twitchSkin.ts` и `fantasySkin.ts`.
- `src/features/dice-roller/ui/SkinArt/` — общие компоненты и CSS для всех арт-скинов. Стили читают CSS-переменные, которые выставляет `skinStyle.ts`.
- `public/assets/skins/<id>/` — картинки скина. У Fantasy это `public/assets/skins/fantasy/`.
- Выбранный id хранится вместе с остальными настройками и проверяется по `UI_SKINS` в `src/features/dice-roller/services/skinPreferencesStorage.ts`.

## Requirements

### Requirement: Новый UI-скин добавляется конфигом
The system SHALL let a new UI skin be added by registering a config. Components, `SkinArt.css` and the persistence check MUST NOT need edits for a skin that uses the existing layout.

#### Scenario: Четыре шага
- **WHEN** добавляется UI-скин с той же раскладкой
- **THEN** его id дописывается в `UI_SKIN_IDS` в `skinTypes.ts`
- **AND** создаётся конфиг `src/features/dice-roller/ui/skins/<id>Skin.ts`
- **AND** конфиг регистрируется в `SKIN_CONFIGS` в `index.ts`
- **AND** картинки кладутся в `public/assets/skins/<id>/`, а пути к ним записываются в конфиг

#### Scenario: Пропущенное поле не компилируется
- **WHEN** у арт-скина не заполнен слот картинки, кубик, цвет палитры или подпись
- **THEN** проект не проходит проверку типов

#### Scenario: Другая раскладка
- **WHEN** скину нужна другая раскладка, а не другие картинки и цвета
- **THEN** этого конфига недостаточно: раскладка общая и описана в `SkinArt.css`

### Requirement: Два вида оформления
The system SHALL treat every UI skin as either a text skin or an art skin.

#### Scenario: Текстовый скин
- **WHEN** активен скин с `chrome: 'text'` (сейчас это Twitch)
- **THEN** кнопки показывают текст из конфига
- **AND** типы кубиков рисуются стандартными SVG-иконками
- **AND** корневой элемент не получает класс `dice-roller--art`

#### Scenario: Арт-скин
- **WHEN** активен скин с `chrome: 'art'` (сейчас это Fantasy)
- **THEN** кнопки, кубики, плашка результата и фон стола берутся из картинок конфига
- **AND** корневой элемент получает класс `dice-roller--art` и CSS-переменные этого скина
- **AND** текст кнопок, который уже нарисован на спрайте, остаётся в DOM только для доступности

### Requirement: Арт-скин описывает все слоты
An art skin MUST provide a font, the full palette, every art slot, die art for every die type and the full set of labels.

#### Scenario: Слоты картинок
- **WHEN** описывается арт-скин
- **THEN** конфиг задаёт пути для слотов `arena`, `wood`, `formulaBar`, `btnRoll`, `btnGear`, `btnHistory`, `btnTrash`, `btnMinus`, `wreath` и `swords`
- **AND** имена файлов могут быть любыми: на них ссылается конфиг, а не CSS

#### Scenario: Кубики
- **WHEN** описывается арт-скин
- **THEN** для каждого типа d4, d6, d8, d10, d12, d20 и d100 заданы две картинки: обычное состояние и выбранное
- **AND** слот показывает только кубик, без рамки вокруг него
- **AND** выбранный слот отличается картинкой и подсветкой

#### Scenario: Подписи
- **WHEN** описывается любой скин
- **THEN** конфиг задаёт подписи `summaryEmpty`, `roll`, `rolling`, `clear`, `resultLabel`, `history`, `historyEmpty`, `historyClear`, `skins` и функции `addDie`, `removeDie`, `quantity`
- **AND** компоненты берут видимый текст и доступные имена только из этого конфига

### Requirement: Одинаковая структура для всех скинов
The system SHALL render every UI skin with the same interface structure and element placement. A skin MUST ONLY change visual properties (images, colours, font and labels) and MUST NOT change the layout or position of controls.

#### Scenario: Что меняется и что остаётся на своих местах
- **WHEN** пользователь переключает один скин на другой
- **THEN** структура интерфейса и расположение элементов остаются прежними: сцена стола, ряд из семи слотов, полоса формулы, кнопка очистки, кнопка броска, кнопки истории и скинов в панели инструментов и плашка итога
- **AND** меняются только визуальные параметры активного скина: картинки, цвета, шрифт и подписи

#### Scenario: Переключение не трогает бросок
- **WHEN** пользователь меняет UI-скин
- **THEN** тема кубиков Dice Engine не перезагружается
- **AND** выбранный набор кубиков сохраняется
- **AND** числовой результат броска не меняется

### Requirement: Скин по умолчанию и выбор в меню
The system SHALL offer every registered UI skin in the skin switcher and start on the Twitch skin.

#### Scenario: Первый запуск
- **WHEN** пользователь открывает Dice Roller впервые
- **THEN** активен UI-скин Twitch

#### Scenario: Меню
- **WHEN** пользователь открывает группу UI в переключателе скинов
- **THEN** там есть пункт на каждый id из `UI_SKIN_IDS`, с названием из поля `label` конфига

#### Scenario: Сохранённый id
- **WHEN** в сохранённых настройках записан id, которого нет в `UI_SKINS`
- **THEN** применяется скин по умолчанию
