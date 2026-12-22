# dice-engine-core Specification

## Purpose

Определяет поведение внутреннего 3D-движка броска кубиков (`@dnd/dice-engine`): точность чтения граней, детерминированную физику, качество 3D-рендеринга, управление ресурсами и интерактивные физические события.

## Requirements

### Requirement: Точное чтение выпавших граней
The engine SHALL accurately read settled face values for all supported dice types and themes, including face-down d4, custom collider face maps, and percentile d100 pairs.

#### Scenario: Чтение d4 в теме gemstone
- **WHEN** кубик d4 в теме с флагом `d4FaceDown` останавливается на столе
- **THEN** движок определяет выпавшее значение по нижней грани

#### Scenario: Чтение d12 в теме gemstone
- **WHEN** кубик d12 в теме `gemstone` останавливается на столе
- **THEN** движок использует корректную карту граней `colliderFaceMap` и возвращает видимое сверху число

#### Scenario: Комбинация d100 `00` и `0`
- **WHEN** пара кубиков d100 останавливается на значениях `00` (десятки) и `0` (единицы)
- **THEN** движок возвращает итоговый результат `100`

### Requirement: Детерминированная физика с фиксированным шагом
The physics simulation SHALL advance in fixed timesteps with pose interpolation so trajectories and settle times are independent of display refresh rate.

#### Scenario: Одинаковый результат при разном FPS
- **WHEN** одинаковый бросок симулируется при 30 FPS, 60 FPS и 120 FPS
- **THEN** финальные позы кубиков и итоговое время остановки совпадают

#### Scenario: Подталкивание кубика на ребре
- **WHEN** кубик останавливается с недостаточным прилеганием грани к поверхности стола
- **THEN** физический воркер применяет ограниченное число подталкиваний (до 3 попыток), чтобы кубик лёг на грань

### Requirement: Качество 3D-рендеринга
The renderer SHALL support HiDPI displays up to 2x DPR, anisotropic texture filtering, soft shadows, and safe material specular settings across all themes.

#### Scenario: Рендеринг на HiDPI-экране
- **WHEN** движок инициализируется на устройстве с `devicePixelRatio > 1`
- **THEN** рендерер использует повышенное разрешение с ограничением до `2x DPR` и `8x` анизотропную фильтрацию текстур

#### Scenario: Применение specularPower темы
- **WHEN** загружается тема с `specularPower`
- **THEN** свойство применяется к материалу, а значения `<= 1` не вызывают засветку поверхности

### Requirement: Направленный бросок, гравитация и события столкновений
The engine SHALL support directional throw vectors, runtime gravity updates, and filtered collision events for significant impacts.

#### Scenario: Направленный бросок
- **WHEN** бросок запускается с вектором `throwVector`
- **THEN** кубики получают начальный импульс в заданном направлении по столу

#### Scenario: Фильтрация микро-столкновений
- **WHEN** кубики сталкиваются со столом, стенками или друг с другом
- **THEN** событие `collision` отправляется только при силе удара выше порога покоя (`totalForce > 0.8`)

### Requirement: Безопасное освобождение ресурсов и отмена бросков
The engine SHALL release WASM physics bodies, event listeners, and rendering resources on disposal, and reject interrupted rolls cleanly.

#### Scenario: Полное освобождение ресурсов
- **WHEN** вызывается `dispose()`
- **THEN** движок освобождает WASM-объекты Ammo.js, снимает слушатели resize и останавливает цикл рендеринга

#### Scenario: Отмена незавершённого броска
- **WHEN** активный бросок прерывается очисткой или уничтожением движка
- **THEN** промис броска завершается контролируемой ошибкой `RollCancelledError`, а не зависает бесконечно
