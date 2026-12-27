# Character Short View Specification

## ADDED Requirements

### Requirement: Character Short View Mode
The system SHALL provide a compact interactive Short View mode inside the existing Character Sheet sharing a single state and autosave lifecycle with Full View, with instant switching between Short View and Full View without page reload.

#### Scenario: Shared state across modes
- **WHEN** пользователь изменяет HP, экипировку, заклинания, способности или инвентарь в Short View и переключается в Full View (или обратно)
- **THEN** оба режима немедленно отображают одно и то же актуальное состояние, сохраняемое через существующий persistence adapter

### Requirement: Persistent Top Combat Strip and Four Tabs
The system SHALL display a persistent top area in Short View containing avatar, name, species, class, level, interactive HP bar with quick HP controls, Armor Class, Initiative, Speed, and a Full View button, followed by four icon tabs: Character, Spells, Skills, and Inventory.

#### Scenario: Switching tabs preserves top combat strip
- **WHEN** пользователь переключается между вкладками Character, Spells, Skills и Inventory
- **THEN** верхняя панель остаётся на месте и позволяет в любой момент изменить HP или перейти в Full View

### Requirement: Combats-style Character Tab
The system SHALL render the character's full-body image in the center (with separate upload, replace, remove, and a silhouette fallback scaled without cropping), square equipment slots on the left and right sides matching the existing equipment model, and STR/DEX/CON/INT/WIS/CHA scores with modifiers below.

#### Scenario: Equipment slot and ability inspection
- **WHEN** пользователь нажимает на слот экипировки или характеристику
- **THEN** открывается панель с описанием и доступными действиями без перехода на другую страницу

### Requirement: One-screen Mobile Layout
The system SHALL fit Short View into the dynamic viewport height in portrait orientation without page scrolling, keeping the top combat strip and the bottom tabs always visible, and SHALL allow scrolling only inside the tab content area when that content exceeds the available space. The Character tab MUST NOT require scrolling on portrait viewports of 360x640 and larger.

#### Scenario: Character tab on a small phone
- **WHEN** пользователь открывает вкладку Character на экране 360x640 в портретной ориентации
- **THEN** HP, AC, Initiative, Speed, персонаж, слоты экипировки, шесть характеристик и вкладки видны одновременно без прокрутки

### Requirement: Short View Spells and Skills Tabs
The system SHALL render Spells (icons, names, levels, known/prepared state, Spell Slots, Spell Save DC, Spell Attack Bonus, resource usage, and an Empty State for non-casters) and Skills (active/passive features with remaining uses and D&D skills with final modifiers) with detail panels on click.

#### Scenario: Using a spell or active feature
- **WHEN** пользователь активирует заклинание или способность с ограниченным числом применений
- **THEN** соответствующие ресурсы (Spell Slots или счётчик применений) обновляются по правилам Rules Engine и сохраняются

### Requirement: RPG Grid Inventory
The system SHALL provide a reusable RPG Inventory Grid of equal square slots showing only the item icon and quantity badge (when greater than 1), with empty slots visible, an Item Details panel (Popover on Desktop, Bottom Sheet on Mobile), slot-to-slot moving (Drag & Drop on Desktop and touch-friendly move on Mobile), stack merging, SRD catalog search/filter, custom item creation and editing (name, icon, description, quantity, and optional damage, cost and weight in pounds), slot capacity expansion, and a currency bar (CP/SP/EP/GP/PP).

#### Scenario: Reusable inventory across Short View and Full View
- **WHEN** пользователь добавляет, перемещает, использует, экипирует, удаляет предмет или расширяет вместимость сумки
- **THEN** изменения без потерь и дублирования сохраняются и одинаково отображаются в Short View и Full View

#### Scenario: Equipping a custom item
- **WHEN** пользователь выбирает тип кастомного предмета (оружие, лёгкая, средняя или тяжёлая броня, щит, аксессуар) и экипирует его
- **THEN** предмет занимает слот своего типа без проверки владения, а броня и щит меняют AC по заданному значению и правилам DEX для этого типа

#### Scenario: Changing the type of an equipped custom item
- **WHEN** пользователь меняет тип экипированного предмета на тип с другим слотом
- **THEN** предмет снимается, а AC пересчитывается

#### Scenario: Custom item stats
- **WHEN** пользователь указывает урон, стоимость или вес кастомного предмета при создании или редактировании
- **THEN** заполненные значения сохраняются и видны в панели предмета, а предметы с разными значениями не объединяются в одну стопку
