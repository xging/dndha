## ADDED Requirements

### Requirement: Equipment Slots
The system SHALL give every character, regardless of class, species or level, the same 14 body slots (Head, Neck, Shoulders, Cloak, Chest, Bracers, Hands, Waist, Legs, Feet, Main Hand, Off Hand, Ring 1, Ring 2) around the character image and 10 universal extra slots. Items in extra slots MUST count as fully equipped.

#### Scenario: Equip, replace and move
- **WHEN** пользователь помещает предмет из сумки в занятый слот
- **THEN** новый предмет экипируется, а прежний остаётся в сумке
- **WHEN** пользователь переносит экипированный предмет в другой занятый слот
- **THEN** предметы меняются слотами

#### Scenario: Characters saved before this change
- **WHEN** загружается персонаж со старой моделью экипировки
- **THEN** предметы переносятся в новые слоты, а сумка не меняется

### Requirement: Non-blocking Rule Warnings
The system SHALL check equipment against the selected rules and MUST NOT prevent equipping or attuning because of a rule. A warning SHALL name the item, the reason and the consequence, and offer to cancel or proceed. The system MUST NOT apply penalties automatically.

#### Scenario: Equip despite a warning
- **WHEN** волшебник надевает латы и нажимает Equip anyway
- **THEN** предмет экипируется и получает индикатор, который открывает подробное описание

#### Scenario: Cancel
- **WHEN** пользователь нажимает Cancel
- **THEN** экипировка не меняется

### Requirement: Rules Modes
The system SHALL provide Standard (all checks of the edition), Homebrew (individual checks, attunement limit and single warnings can be changed) and Free (no checks or warnings) modes. Slot capacity SHALL apply in every mode.

#### Scenario: Switching modes
- **WHEN** пользователь меняет режим
- **THEN** ни один предмет не снимается, а предупреждения пересчитываются

### Requirement: Attunement and Bonuses
The system SHALL keep attunement independent from equipment and let the player turn each item's bonuses on or off.

#### Scenario: Unequipping an attuned item
- **WHEN** пользователь снимает настроенный предмет
- **THEN** настройка сохраняется, а бонусы предмета перестают действовать

### Requirement: Custom Item Rules
The system SHALL let custom items have their own image, bonuses, effects, slot, attunement, ability, level, class and species requirements, conflict group and special restriction.

#### Scenario: Item outside the catalog
- **WHEN** пользователь создаёт предмет без типа и требований
- **THEN** его можно экипировать в дополнительный слот без предупреждений

### Requirement: Extensible Rule Sets
The system SHALL keep edition-specific checks in replaceable rule sets, separate from equipment, inventory and UI.

#### Scenario: Another rule set
- **WHEN** в конфигурации указан другой набор правил
- **THEN** проверки и лимит настройки берутся из него без изменений в модуле экипировки
