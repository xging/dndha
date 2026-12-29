# Character Character Sheet Specification

## ADDED Requirements

### Requirement: Persistent Top Combat Strip and Four Tabs
Система SHALL сохранять шапку с портретом, именем, уровнем, HP, AC и Speed при переключении вкладок единой карточки.

#### Scenario: Switching tabs preserves top combat strip
- **WHEN** пользователь выбирает Character, Spells, Skills или Inventory
- **THEN** шапка остаётся доступной и использует общее состояние персонажа

### Requirement: Combats-style Character Tab
The system SHALL render the character's full-body image in the center (with separate upload, replace, remove, and a silhouette fallback scaled without cropping), square equipment slots on the left and right sides matching the existing equipment model, and STR/DEX/CON/INT/WIS/CHA scores with modifiers below.

#### Scenario: Equipment slot and ability inspection
- **WHEN** пользователь нажимает на слот экипировки или характеристику
- **THEN** открывается панель с описанием и доступными действиями без перехода на другую страницу

### Requirement: One-screen Mobile Layout
The system SHALL fit Character Sheet into the dynamic viewport height in portrait orientation without page scrolling, keeping the top combat strip and the bottom tabs always visible, and SHALL allow scrolling only inside the tab content area when that content exceeds the available space. The Character tab MUST NOT require scrolling on portrait viewports of 360x640 and larger.

#### Scenario: Character tab on a small phone
- **WHEN** пользователь открывает вкладку Character на экране 360x640 в портретной ориентации
- **THEN** HP, AC, Speed, персонаж, слоты экипировки, шесть характеристик и вкладки видны одновременно без прокрутки

### Requirement: Character Sheet Spells and Skills Tabs
The system SHALL render Spells (icons, names, levels, known/prepared state, Spell Slots, Spell Save DC, Spell Attack Bonus, resource usage, and an Empty State for non-casters) and Skills (active/passive features with remaining uses and D&D skills with final modifiers) with detail panels on click.

#### Scenario: Using a spell or active feature
- **WHEN** пользователь активирует заклинание или способность с ограниченным числом применений
- **THEN** соответствующие ресурсы (Spell Slots или счётчик применений) обновляются по правилам Rules Engine и сохраняются

### Requirement: RPG Grid Inventory
Система SHALL предоставлять сетку квадратных слотов с иконками, количеством и пустыми ячейками, просмотр предметов, перенос и объединение стопок, каталог с поиском, создание и редактирование предметов, расширение сумки и пять валют.

#### Scenario: Presentation and input
- **WHEN** игрок открывает предмет или переносит его в другой слот
- **THEN** на телефоне доступны нижняя панель и сенсорный перенос, на десктопе — popover и drag-and-drop, а число предметов отображается при количестве больше одного

#### Scenario: Reusable inventory across sheet tabs
- **WHEN** пользователь добавляет, перемещает, использует, экипирует, удаляет предмет или расширяет вместимость сумки
- **THEN** изменения без потерь и дублирования сохраняются и одинаково отображаются на вкладках Character и Inventory

#### Scenario: Equipping a custom item
- **WHEN** пользователь выбирает тип кастомного предмета (оружие, лёгкая, средняя или тяжёлая броня, щит, аксессуар) и экипирует его
- **THEN** предмет занимает слот своего типа без проверки владения, а броня и щит меняют AC по заданному значению и правилам DEX для этого типа

#### Scenario: Changing the type of an equipped custom item
- **WHEN** пользователь меняет тип экипированного предмета на тип с другим слотом
- **THEN** предмет снимается, а AC пересчитывается

#### Scenario: Custom item stats
- **WHEN** пользователь указывает урон, стоимость или вес кастомного предмета при создании или редактировании
- **THEN** заполненные значения сохраняются и видны в панели предмета, а предметы с разными значениями не объединяются в одну стопку
