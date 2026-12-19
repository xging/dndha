# Spec Delta

## Purpose

Позволяет выбрать UI-оформление DiceRoller в стиле «Fantasy» или «Twitch» без изменения логики броска, результатов и физики кубиков.

## ADDED Requirements

### Requirement: Выбор UI-скина
The system SHALL allow the user to switch the dice roller UI between the «Twitch» skin and the «Fantasy» skin.

#### Scenario: Скин по умолчанию
- **WHEN** пользователь открывает Dice Roller впервые
- **THEN** активен UI-скин «Twitch»

#### Scenario: Переключение на Fantasy
- **WHEN** пользователь выбирает «Fantasy» в группе «UI» переключателя скинов
- **THEN** интерфейс меняет оформление на фэнтези-стиль
- **AND** выбранная тема кубиков и фон поля не меняются

#### Scenario: Переключение не запускает загрузку
- **WHEN** пользователь переключает UI-скин
- **THEN** тема кубиков не перезагружается
- **AND** выбор кубиков в доке сохраняется

### Requirement: Фэнтези-оформление панели
The system SHALL render the dice dock with a fantasy style when the «Fantasy» UI skin is active.

#### Scenario: Слоты дока
- **WHEN** активен UI-скин «Fantasy»
- **THEN** каждый слот кубика отображается рамкой с золотой обводкой
- **AND** количество выбранных кубиков показывается бейджем

#### Scenario: Подписи на русском
- **WHEN** активен UI-скин «Fantasy»
- **THEN** кнопки и подписи интерфейса отображаются на русском языке

#### Scenario: Подписи Twitch не меняются
- **WHEN** активен UI-скин «Twitch»
- **THEN** подписи интерфейса остаются на английском языке

### Requirement: Баннер результата показывает только итог
The system SHALL show only the total in the result banner, including the «Fantasy» skin.

#### Scenario: Результат в баннере
- **WHEN** бросок завершён и активен UI-скин «Fantasy»
- **THEN** баннер «Результат» показывает итоговое значение
- **AND** значения отдельных кубиков не отображаются

#### Scenario: Формула не выводится
- **WHEN** бросок завершён
- **THEN** интерфейс не выводит формулу с значениями каждого кубика
