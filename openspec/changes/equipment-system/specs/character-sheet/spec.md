## MODIFIED Requirements

### Requirement: Inventory and Equipment
The system SHALL provide a slot-based Inventory (grid, SRD catalog, custom items, expandable slot capacity, currency CP/SP/EP/GP/PP) and an Equipment section described by the `character-equipment` capability, with automatic AC recalculation from equipped items.

#### Scenario: Full inventory capacity
- **WHEN** все слоты сумки заполнены и пользователь пытается добавить предмет
- **THEN** добавление блокируется с понятным сообщением и возможностью увеличить вместимость, без потери данных

#### Scenario: Equipped items are not merged
- **WHEN** пользователь перемещает экипированный или настроенный предмет на такой же предмет в сумке
- **THEN** предметы меняются местами, а экипировка и настройка сохраняются
