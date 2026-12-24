# Character Sheet Specification

## Purpose

Самостоятельная frontend-feature интерактивного листа персонажа для D&D 5e 2024 (SRD 5.2) с созданием, управлением боевыми параметрами, магией, инвентарём, экипировкой, отдыхом, повышением уровня и локальным сохранением в IndexedDB.

## ADDED Requirements

### Requirement: Character List
The system SHALL provide a Character List screen displaying all saved characters with portrait, name, species, class/subclass, level, and current/max HP.

#### Scenario: Empty, loading, and error states
- **WHEN** у пользователя нет персонажей, идёт загрузка или произошла ошибка чтения хранилища
- **THEN** отображается соответствующее состояние (Empty, Loading или Error) с понятным действием

#### Scenario: Character management actions
- **WHEN** пользователь взаимодействует со списком персонажей
- **THEN** он может создать нового персонажа, открыть лист, редактировать профиль, дублировать персонажа и удалить его после явного подтверждения

### Requirement: Step-by-step Character Creator
The system SHALL provide a multi-step Character Creator for D&D 5e 2024 (SRD 5.2) covering Profile, Species, Class/Subclass, Ability Scores (Standard Array, Point Buy, Manual), Skills & Proficiencies, Starting Equipment, and Review & Create.

#### Scenario: Creating a valid character
- **WHEN** пользователь заполняет обязательные шаги и нажимает Create Character на шаге Review
- **THEN** персонаж сохраняется через persistence adapter и сразу открывается его Character Sheet

#### Scenario: Validation and free navigation
- **WHEN** пользователь переходит между шагами или оставляет обязательное поле незаполненным
- **THEN** прогресс и введённые данные сохраняются, а ошибки подсвечиваются с возможностью вернуться к нужному шагу

### Requirement: Interactive Character Sheet
The system SHALL provide an interactive Character Sheet with Header/Profile, Combat Overview (HP, Temp HP, AC, Initiative, Speed, Hit Dice, Death Saves), Ability Scores, Saving Throws, Skills, and Abilities & Features.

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
The system SHALL provide a Spellbook section for spellcasting classes with level grouping, preparation/known rules, Spell Slots management, and automatic Spell Save DC and Spell Attack Bonus calculation.

#### Scenario: Non-spellcasting class
- **WHEN** у персонажа класс без заклинательства
- **THEN** раздел Spellbook не занимает пустое место и не вводит пользователя в заблуждение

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
