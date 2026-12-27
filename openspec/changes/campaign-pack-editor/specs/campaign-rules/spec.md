# Spec Delta

## ADDED Requirements

### Requirement: Visual campaign pack editor
The system SHALL let the user create and edit a campaign rules pack through a form inside the Campaign Rules dialog, covering pack details, creation, progression and content (including added species), and SHALL save the result through the same validation and import path as pasted JSON.

#### Scenario: Create a pack from scratch
- **WHEN** пользователь нажимает Create pack, заполняет название и меняет стартовый уровень, затем сохраняет
- **THEN** пакет проходит валидацию, сохраняется локально, становится активным, а его отличия видны в превью diff

#### Scenario: Invalid values are reported per field
- **WHEN** пользователь сохраняет форму с пустым названием, невалидным id или отсутствующей ценой Point Buy
- **THEN** форма показывает ошибки вида `path: message` и не вызывает сохранение

#### Scenario: Editing a preset creates a copy
- **WHEN** пользователь редактирует встроенный пресет и сохраняет форму
- **THEN** сохраняется отдельный импортированный пакет с новым id, а сам пресет остаётся неизменным

#### Scenario: Editing an imported pack updates it
- **WHEN** пользователь редактирует импортированный пакет и сохраняет форму с тем же id
- **THEN** пакет обновляется на устройстве и остаётся активным

### Requirement: AI prompt export
The system SHALL provide a ready-made prompt describing the pack format, field ranges, available content ids and a complete example, for pasting into any external AI chat.

#### Scenario: Copy prompt
- **WHEN** пользователь нажимает Copy AI prompt
- **THEN** в буфер обмена копируется текст промпта с требованием ответить только JSON

#### Scenario: Prompt fallback
- **WHEN** буфер обмена недоступен
- **THEN** пользователь видит поле с уже выделенным текстом промпта для ручного копирования

#### Scenario: AI answer goes through import validation
- **WHEN** пользователь вставляет ответ ИИ-чата в Import JSON и нажимает Check JSON
- **THEN** пакет проверяется и показывается в превью diff, а невалидный ответ отклоняется с ошибками по полям
