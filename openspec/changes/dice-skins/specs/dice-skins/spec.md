# Spec Delta

## Purpose

Позволяет пользователю выбирать внешний вид кубиков и игрового поля без изменения физики броска и числовых результатов Dice Engine.

## ADDED Requirements

### Requirement: Выбор темы кубиков
The system SHALL allow the user to choose one of the available dice themes before a roll.

#### Scenario: Смена темы
- **WHEN** пользователь выбирает другую тему кубиков в переключателе скинов
- **THEN** движок загружает выбранную тему
- **AND** следующий бросок использует кубики выбранной темы

#### Scenario: Тема загружается
- **WHEN** выбранная тема ещё не загружена
- **THEN** интерфейс показывает состояние загрузки
- **AND** Roll Dice недоступна до завершения загрузки

#### Scenario: Ошибка загрузки темы
- **WHEN** загрузка выбранной темы завершается ошибкой
- **THEN** предыдущая тема остаётся активной
- **AND** пользователь видит понятное сообщение об ошибке

### Requirement: Доступность типов кубиков в теме
The system SHALL keep every supported die type (D4, D6, D8, D10, D12, D20, D100) available in every selectable theme.

#### Scenario: D100 в выбранной теме
- **WHEN** пользователь выбирает любую доступную тему
- **THEN** D100 может быть выбран и брошен

### Requirement: Фон игрового поля
The system SHALL allow the user to choose a table background for the Dice Arena from a fixed set of presets.

#### Scenario: Смена фона
- **WHEN** пользователь выбирает другой фон поля
- **THEN** фон Dice Arena меняется без перезагрузки
- **AND** уже остановившиеся кубики остаются на игровой области

#### Scenario: Фон по умолчанию
- **WHEN** пользователь открывает DiceRoller впервые
- **THEN** применяется нейтральный фон поля

### Requirement: Независимость результатов от скина
The system SHALL NOT change the physical result, the set of rolled dice or the total when a skin is changed.

#### Scenario: Смена скина не влияет на сумму
- **WHEN** пользователь меняет тему кубиков или фон поля
- **THEN** набор бросаемых кубиков остаётся прежним
- **AND** итоговая сумма формируется только из значений Dice Engine

### Requirement: Расположение переключателя скинов
The system SHALL provide the skin switcher outside the Dice Dock so that the dock stays compact.

#### Scenario: Переключатель в арене
- **WHEN** пользователь открывает DiceRoller
- **THEN** переключатель скинов доступен вне нижней панели выбора кубиков
- **AND** переключатель не блокирует Roll Dice
