# Character Sheet Specification

## Purpose

Самостоятельная frontend-feature интерактивного листа персонажа для D&D 5e 2024 (SRD 5.2) с созданием, управлением боевыми параметрами, магией, инвентарём, экипировкой, отдыхом, повышением уровня и локальным сохранением в IndexedDB.

## Requirements

### Requirement: Character List
The system SHALL provide a Character List screen displaying all saved characters with portrait, name, species, class/subclass, level, and current/max HP.

#### Scenario: Empty, loading, and error states
- **WHEN** у пользователя нет персонажей, идёт загрузка или произошла ошибка чтения хранилища
- **THEN** отображается соответствующее состояние (Empty, Loading или Error) с понятным действием

#### Scenario: Character management actions
- **WHEN** пользователь взаимодействует со списком персонажей
- **THEN** он может создать нового персонажа, открыть лист, редактировать профиль, дублировать персонажа и удалить его после явного подтверждения

### Requirement: Basic Character Creator
The system SHALL provide a single profile form for D&D 5e 2024 and Free. It SHALL collect name, species, class, subclass from level 3, level, background, alignment, age, gender, height, weight, and languages.

#### Scenario: Создание по одному имени
- **WHEN** пользователь вводит имя и нажимает Create Character
- **THEN** персонаж сохраняется и сразу открывается в Short View с незаполненными характеристиками и HP, а также пустыми списками навыков, способностей, заклинаний и предметов

#### Scenario: Выбор уровня и подкласса
- **WHEN** пользователь открывает форму создания
- **THEN** начальный уровень подставляется из кампании для D&D и равен 1 для Free. Начиная с 3-го уровня, форма позволяет указать необязательный подкласс

### Requirement: Interactive Character Sheet
The system SHALL provide an interactive Character Sheet with Header/Profile, Combat Overview (HP, Temp HP, AC, Initiative, Speed, Hit Dice, Death Saves), Ability Scores, Saving Throws, Skills, and Abilities & Features.

#### Scenario: Редактирование из обоих видов
- **WHEN** пользователь открывает редактор из существующей карточки или вкладки Short View либо Full View
- **THEN** он использует общую форму редактирования. В обоих видах доступны одни и те же данные, включая портрет, который появляется в Short View после загрузки в листе

#### Scenario: Незаданные HP
- **WHEN** игрок открывает нового персонажа и пробует изменить текущие HP до заполнения максимума
- **THEN** лист открывает редактор HP, а незаданные значения визуально отличаются от введённых 0 HP

#### Scenario: Live combat updates
- **WHEN** пользователь изменяет Current HP, Temporary HP, Death Saving Throws или счётчик применений способности
- **THEN** изменения немедленно отражаются в интерфейсе и сохраняются через autosave

#### Scenario: Interactive info panels
- **WHEN** пользователь нажимает на характеристику, навык, спасбросок, способность, заклинание или предмет
- **THEN** открывается информационная панель с данными из справочника (Popover/Side Panel на Desktop, Bottom Sheet на Mobile)

### Requirement: Game Rules Engine
The system SHALL isolate D&D 5e 2024 game calculations in a pure Rules Engine independent of React and UI, distinguishing base, derived, temporary, and manual override values.

#### Scenario: Recalculation preserves manual overrides
- **WHEN** изменяется характеристика или экипировка персонажа
- **THEN** зависимые параметры пересчитываются автоматически, не затирая явные ручные переопределения других параметров

### Requirement: Spellbook
The system SHALL group saved spells by level and allow users to add them from the catalog or enter custom spells. D&D characters SHALL support preparation, spell slot management, and automatic Spell Save DC and Spell Attack Bonus calculation when the required character data is available.

#### Scenario: Non-spellcasting class
- **WHEN** у персонажа класс без заклинательства
- **THEN** пользователь всё равно может открыть редактор заклинаний и вручную добавить запись

### Requirement: Inventory and Equipment
The system SHALL provide a slot-based Inventory (grid, SRD catalog, custom items, expandable slot capacity, currency CP/SP/EP/GP/PP) and an Equipment section (Main Hand, Off Hand, Armor, Shield, Accessories) with compatibility checks and automatic AC/attack recalculation.

#### Scenario: Full inventory capacity
- **WHEN** все слоты сумки заполнены и пользователь пытается добавить предмет
- **THEN** добавление блокируется с понятным сообщением и возможностью увеличить вместимость, без потери данных

### Requirement: Rest, Level Up, and Character Details
The system SHALL provide Short Rest and Long Rest with resource preview, a guided Level Up flow with rule-driven choices, and an auto-saved Character Details section for backstory and notes.

#### Scenario: Rest confirmation
- **WHEN** пользователь инициирует Short Rest или Long Rest
- **THEN** система показывает список восстанавливаемых ресурсов и применяет изменения по правилам D&D 5e 2024 только после подтверждения

### Requirement: Local Persistence with Autosave
The system SHALL persist characters and portraits in IndexedDB behind an isolated repository adapter and display explicit Saving, Saved, and Error states.

#### Scenario: Reload persistence
- **WHEN** пользователь вносит изменения, дожидается статуса Saved и перезагружает приложение
- **THEN** все данные персонажа полностью восстанавливаются
