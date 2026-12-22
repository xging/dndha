# dice-engine-integration Specification

## Purpose

Изолирует Feature UI и доменную логику от стороннего Dice Engine и отвечает за его жизненный цикл.

## Requirements

### Requirement: Dice Engine adapter
The UI and domain logic SHALL communicate with dice visualization only through a dedicated engine adapter.

#### Scenario: Передача набора
- **WHEN** feature инициирует бросок
- **THEN** adapter преобразует доменный набор в notation или roll objects для Dice Engine
- **AND** UI не использует API сторонней библиотеки напрямую

#### Scenario: Нормализация результатов
- **WHEN** Dice Engine возвращает группы или индивидуальные результаты
- **THEN** adapter преобразует их в типизированные данные DiceRoller
- **AND** UI и доменная логика не зависят от структуры стороннего результата

### Requirement: Инициализация и повторное использование
The adapter SHALL initialize the engine once and reuse it until the feature is destroyed.

#### Scenario: Первый запуск
- **WHEN** DiceRoller впервые монтируется
- **THEN** adapter асинхронно создаёт и инициализирует engine один раз

#### Scenario: Повторная инициализация
- **WHEN** feature остаётся смонтированной и пользователь повторяет бросок
- **THEN** adapter не создаёт новую engine instance

### Requirement: Очистка игровой области
The adapter SHALL clear previous dice before a repeated roll.

#### Scenario: Повторная очистка
- **WHEN** adapter получает новый валидный roll после Completed
- **THEN** previous engine dice are removed from scene and internal roll data is reset
- **AND** новый физический бросок запускается только после очистки

### Requirement: Изменение размеров Arena
The adapter SHALL adapt the engine visualization to Arena size changes.

#### Scenario: Desktop и mobile resize
- **WHEN** размер игровой области изменяется из-за viewport или ориентации
- **THEN** engine получает обновление размеров или переопределённого canvas container
- **AND** визуализация остаётся внутри области Arena

### Requirement: Освобождение ресурсов
The adapter SHALL release resources owned by the engine when the feature is destroyed.

#### Scenario: Размонтирование
- **WHEN** DiceRoller или playground размонтируется
- **THEN** adapter очищает текущие dice
- **AND** отсоединяет callbacks
- **AND** удаляет или заменяет engine-owned canvas
- **AND** отменяет незавершённые инициализации или броски, которые могут быть отменены

### Requirement: Обработка технических ошибок
The adapter SHALL report initialization, WebGL and asset-loading failures to feature state.

#### Scenario: Отсутствие WebGL
- **WHEN** браузер не поддерживает необходимый WebGL context
- **THEN** пользователь получает сообщение об отсутствии поддержки 3D-рендеринга
- **AND** физический бросок не запускается

#### Scenario: Ошибка загрузки assets
- **WHEN** engine models or physics assets fail to load
- **THEN** feature переходит в Error
- **AND** сообщение описывает невозможность загрузить Dice Engine assets

### Requirement: Интерактивное управление броском через адаптер
The adapter SHALL expose optional directional throw vectors, runtime gravity updates, and collision event subscriptions to the dice roller feature.

#### Scenario: Свайп-бросок на DiceArena
- **WHEN** пользователь выполняет свайп по игровой области `DiceArena` при готовом наборе кубиков
- **THEN** UI вычисляет нормализованный `throwVector` и передаёт его в `adapter.roll(..., { throwVector })`

#### Scenario: Озвучка столкновений кубиков
- **WHEN** движок генерирует событие `collision` через `adapter.onCollision`
- **THEN** `diceSoundPlayer` воспроизводит rate-limited звук удара кубика с учётом силы столкновения и выбранной поверхности стола
