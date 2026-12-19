# dice-rolling Specification

## Purpose

Запускает физический бросок выбранных кубиков и отображает реальные engine results и общую сумму.

## Requirements

### Requirement: Запуск броска
The system SHALL start one physical roll only when at least one die is selected and the engine is ready.

#### Scenario: Активный набор
- **WHEN** engine готов и пользователь нажимает Roll Dice при ненулевом наборе
- **THEN** начинается одна физическая симуляция для точного выбранного набора
- **AND** состояние становится Rolling
- **AND** повторный Roll Dice недоступен до завершения броска

#### Scenario: Пустой набор
- **WHEN** пользователь нажимает недоступную или неактивную кнопку Roll Dice при нулевом наборе
- **THEN** новая симуляция не запускается

### Requirement: Совпадение визуальных кубиков с набором
The visual dice SHALL correspond to the selected dice types and quantities.

#### Scenario: Комбинированный бросок
- **WHEN** выбран набор 2D6, 3D8 и 1D20
- **THEN** игровая область создаёт ровно два D6, три D8 и один D20

#### Scenario: D100
- **WHEN** выбран один или несколько D100
- **THEN** каждый выбранный D100 визуализируется как один подходящий engine die

### Requirement: Результаты физического броска
The system SHALL display the Dice Engine values for every die after all dice stop.

#### Scenario: Завершённый бросок
- **WHEN** движок сообщает завершение физической симуляции всех кубиков
- **THEN** для каждого кубика отображается его фактический тип и value
- **AND** общая сумма равна сумме всех фактических value
- **AND** числовые значения не создаются отдельным генератором вне движка

### Requirement: Повторный бросок
The system SHALL allow repeating the roll with the current selection after completion.

#### Scenario: Повтор
- **WHEN** пользователь нажимает Roll Dice после состояния Completed
- **THEN** предыдущие кубики удаляются из игровой области перед новым броском
- **AND** текущий набор запускается снова

### Requirement: Состояния броска
The system SHALL expose Idle, Initializing, Rolling, Completed and Error states.

#### Scenario: Инициализация
- **WHEN** engine начинает подготовку при первом использовании
- **THEN** состояние становится Initializing
- **AND** Roll Dice недоступна до готовности engine

#### Scenario: Ошибка
- **WHEN** engine не инициализируется или бросок завершается ошибкой
- **THEN** состояние становится Error
- **AND** пользователю отображается понятное сообщение об ошибке
- **AND** активная симуляция не остаётся в состоянии Rollable или Rolling

### Requirement: Ограничение активных кубиков
The system SHALL impose a documented maximum count of simultaneously rolled dice.

#### Scenario: Достижение лимита
- **WHEN** пользователь пытается превысить установленный лимит после выбора кубика
- **THEN** количество не увеличивается сверх лимита
- **AND** пользователь видит доступное ограничение
