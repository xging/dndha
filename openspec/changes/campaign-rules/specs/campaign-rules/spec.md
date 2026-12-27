# Spec Delta

## Purpose

Пакет правил кампании позволяет мастеру описывать отличия своей компании от базовой D&D 5e 2024 одним переносным JSON-файлом и передавать его игрокам без правок приложения.

## ADDED Requirements

### Requirement: Campaign rules JSON pack format
The system SHALL represent campaign rules as a JSON pack with `formatVersion: 1`, `id`, `name`, `version` and `base: "dnd-5e-2024"`, containing only optional sections `creation`, `progression` and `content` that override the base rules.

#### Scenario: Base pack is valid
- **WHEN** пакет содержит только обязательные поля и ни одной секции отличий
- **THEN** система принимает его и применяет базовые правила 5e 2024 без изменений

#### Scenario: Unknown base is rejected
- **WHEN** поле `base` не равно `"dnd-5e-2024"` или `formatVersion` не равен `1`
- **THEN** импорт отклоняется с ошибкой, указывающей на поле

### Requirement: Pack validation with field paths
The system SHALL validate an imported pack field by field and report every error as a path plus message (for example `creation.pointBuy.budget`), without applying a pack that has errors.

#### Scenario: Invalid numbers are reported
- **WHEN** бюджет Point Buy отрицательный, а стандартный массив содержит дубли
- **THEN** импорт показывает обе ошибки с путями полей и кнопка применения недоступна

#### Scenario: Unpriced Point Buy scores are reported
- **WHEN** пакет расширяет `min` или `max` Point Buy, но не задаёт цену новых значений, в том числе когда секции `costs` нет
- **THEN** импорт отклоняется с ошибкой `creation.pointBuy.costs` для каждого значения без цены

#### Scenario: Unknown content ids are reported
- **WHEN** секция отключает или добавляет контент с неизвестным либо дублирующимся `id`
- **THEN** импорт отклоняется с ошибкой на соответствующем элементе массива

### Requirement: Download, copy and template export
The system SHALL allow downloading the active pack as a `.json` file, downloading an editable template pack, and copying the active pack JSON to the clipboard.

#### Scenario: Download active pack
- **WHEN** пользователь нажимает Download JSON
- **THEN** скачивается файл `<id>-campaign-rules.json` с полным содержимым активного пакета

#### Scenario: Copy fails gracefully
- **WHEN** буфер обмена недоступен
- **THEN** пользователь видит сообщение об ошибке и поле с уже выделенным JSON активного пакета для ручного копирования, а введённый в поле импорта текст не меняется

### Requirement: Import with preview of differences
The system SHALL let the user import a pack from a file or pasted JSON and SHALL show the list of differences from the base rules before the pack is applied.

#### Scenario: Successful import preview
- **WHEN** пользователь вставляет валидный JSON с отличиями от базы
- **THEN** система показывает список отличий (например, стартовый уровень и бюджет Point Buy) и предлагает применить пакет

#### Scenario: Applying makes pack active
- **WHEN** пользователь подтверждает применение импортированного пакета
- **THEN** пакет сохраняется локально, становится активным и используется при создании новых персонажей

### Requirement: Campaign rules open on demand
The system SHALL keep campaign rules controls hidden behind an icon button in the character list header and open them in a modal dialog. The button SHALL indicate when the active pack is not the base rules.

#### Scenario: Opening and closing the dialog
- **WHEN** пользователь нажимает кнопку правил кампании, а затем Escape, кнопку закрытия или фон
- **THEN** диалог открывается поверх списка и закрывается, а фокус возвращается на кнопку

#### Scenario: Non-base pack is indicated
- **WHEN** активен пакет, отличный от базовых правил
- **THEN** кнопка визуально выделена, а её доступное имя содержит название пакета

### Requirement: Built-in presets and local storage
The system SHALL ship built-in presets (base, heroic start, gritty start), store imported packs locally on the device, and allow removing an imported pack.

#### Scenario: Preset selection without import
- **WHEN** пользователь выбирает встроенный пресет
- **THEN** создание персонажа сразу использует его правила, даже если на устройстве нет импортированных пакетов

#### Scenario: Imported pack survives reload
- **WHEN** пользователь перезагружает приложение после импорта
- **THEN** импортированный пакет остаётся в списке и может быть выбран снова

### Requirement: Resolved rules merge pack with base
The system SHALL resolve a pack into effective rules by merging its sections over the base 5e 2024 defaults, including filtered and extended species/class/background lists.

#### Scenario: Disabled and custom species
- **WHEN** пакет отключает расу `orc` и добавляет свою расу
- **THEN** в конструкторе недоступна `orc`, а добавленная раса доступна для выбора

#### Scenario: Class override applies
- **WHEN** пакет меняет хит-дайс класса в секции `content.classes.override`
- **THEN** конструктор и расчёт HP используют новое значение
