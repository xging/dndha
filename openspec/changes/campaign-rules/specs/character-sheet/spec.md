# Spec Delta

## ADDED Requirements

### Requirement: Creator follows active campaign pack
The system SHALL apply the active campaign pack in the Character Creator for the default D&D starting level and catalog availability. Ability assignment methods and HP-per-level rules SHALL be available in the character sheet. Starting gold and equipment SHALL remain unassigned until the player enters them.

#### Scenario: Heroic start character
- **WHEN** активен пресет «Героический старт» (уровень 3, Point Buy 30, 150 gp) и пользователь создаёт персонажа
- **THEN** персонаж создаётся с уровнем 3, HP за 3 уровня и валютой 150 gp

#### Scenario: Disallowed ability method is hidden
- **WHEN** пакет разрешает только Standard Array
- **THEN** конструктор не предлагает Point Buy и Manual, а значения берутся из массива пакета

### Requirement: Character records campaign origin
The system SHALL store `campaignId`, `campaignName` and `campaignVersion` on characters created under any pack other than the unmodified base rules, and SHALL keep characters without these fields on the base rules.

#### Scenario: New character references pack
- **WHEN** персонаж создан под импортированным пакетом
- **THEN** его запись содержит id, название и версию этого пакета

#### Scenario: Base rules leave no campaign line
- **WHEN** персонаж создан по неизменённым базовым правилам
- **THEN** его запись не содержит ссылки на пакет, а лист не показывает строку кампании

#### Scenario: Legacy character still opens
- **WHEN** открывается персонаж, созданный до появления пакетов
- **THEN** он отображается и редактируется по базовым правилам без ошибок

### Requirement: Editing preserves accumulated character data
The system SHALL preserve a character's existing expertise, custom skill bonuses, feature uses/recharge, custom features and level-up feats when the profile is rebuilt in the Creator.

#### Scenario: Expertise survives edit
- **WHEN** у персонажа есть экспертиза навыка и пользователь открывает Edit Character и сохраняет без изменений
- **THEN** экспертиза и кастомные бонусы навыков остаются прежними

#### Scenario: Level-up feat survives edit
- **WHEN** пользователь сохраняет профиль персонажа, получившего фит при повышении уровня
- **THEN** этот фит остаётся в списке особенностей с прежними счётчиками использований

### Requirement: Campaign limits do not block saving existing characters
The system SHALL enforce campaign limits (`maxLevel`, ability cap, allowed content) when creating and levelling up, but SHALL NOT prevent saving an existing character whose data predates a changed pack.

#### Scenario: Changed pack does not break old character
- **WHEN** пакет поднял `maxLevel` или отключил расу существующего персонажа, и пользователь редактирует этого персонажа
- **THEN** сохранение проходит, а текущий выбор расы сохраняется с пометкой о недоступности в пакете

#### Scenario: Level up respects campaign cap
- **WHEN** персонаж достиг `maxLevel` пакета
- **THEN** повышение уровня недоступно, а ASI не превышает потолок характеристик пакета
