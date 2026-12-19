# Spec Delta

## ADDED Requirements

### Requirement: Компактная панель выбора кубиков
The system SHALL present supported dice in a compact, touch-friendly Dice Dock that remains available after a roll.

#### Scenario: Dice Dock на мобильном экране
- **WHEN** пользователь открывает DiceRoller на мобильном устройстве
- **THEN** типы кубиков представлены в компактной нижней панели
- **AND** controls панели доступны без hover и без точных жестов
- **AND** интерактивные элементы имеют размер, подходящий для touch

#### Scenario: Различимые типы и выбранное количество
- **WHEN** пользователь просматривает Dice Dock
- **THEN** каждый тип D4, D6, D8, D10, D12, D20 и D100 имеет узнаваемое геометрическое обозначение и короткую подпись
- **AND** выбранное количество отображается компактным badge
- **AND** выбранные типы визуально отличаются от невыбранных

#### Scenario: Уменьшение количества
- **WHEN** пользователь хочет уменьшить количество выбранного типа
- **THEN** он может сделать это отдельным доступным действием рядом с типом кубика
- **AND** действие не требует hover или скрытого жеста

### Requirement: Сводка выбранного набора
The system SHALL show a compact textual summary of the current non-zero dice selection.

#### Scenario: Комбинация нескольких типов
- **WHEN** выбрано 2 D6, 1 D8 и 1 D20
- **THEN** панель показывает сводку `2d6 + 1d8 + 1d20`

#### Scenario: Пустая комбинация
- **WHEN** пользователь удаляет последний выбранный кубик или сбрасывает набор
- **THEN** сводка обновляется и не показывает типы с нулевым количеством

### Requirement: Основные действия Dice Dock
The system SHALL provide a primary Roll Dice action and a secondary Clear Selection action in the Dice Dock.

#### Scenario: Основные действия остаются доступны
- **WHEN** бросок завершён и результат отображается
- **THEN** Roll Dice и Clear Selection остаются видимыми и доступными согласно состоянию feature
