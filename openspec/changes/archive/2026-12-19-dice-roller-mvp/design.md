# Design

## Context

См. `proposal.md`. Проект использует React, TypeScript и Vite и уже содержит изолированный
Dice Roller playground. Текущий стек не имеет тестовых зависимостей; тестовый дизайн должен
использовать Vitest и React Testing Library только после отдельного согласования, как
предписано архитектурной документацией.

## Goals / Non-Goals

**Goals:**

- Разделить UI, feature state, доменную логику и сторонний API на разные уровни.
- Инициализировать и переиспользовать один Dice Engine instance.
- Передавать в библиотеку только валидированный набор доменных данных.
- Обеспечить responsive arena и корректную очистку при повторных бросках.
- Сохранить типизированные engine results как единственный источник индивидуальных значений.

**Non-Goals:**

- Новые модели кубиков, материалы или темы.
- Пользовательские скины и конфигурация темы.
- Backend, persistent state и история бросков.
- Модификаторы и расширенная dice notation.
- Поддержка нескольких одновременно работающих engine instances.

## Decisions

### Структура feature

Используется структура:

- `domain/` — DiceType, selection и validation rules.
- `model/` — feature-local reducer/hook, roll states и typed results.
- `engine/` — adapter и локальные типы контракта адаптера.
- `ui/` — arena, selector, controls и results.
- `playground.tsx` — mounting feature в dev-entry.

Доменные функции остаются чистыми и не импортируют React или `@3d-dice/dice-box`.
Публичный API feature экспортирует только root-компонент и, если потребуется, feature-local hook.

### Адаптер как единственная граница библиотеки

Adapter инкапсулирует создание `DiceBox`, `init`, `clear`, `roll`, callbacks и resize.
Он принимает только типизированный набор вида `{ type, quantity }`, а возвращает
типизированный `RollResult`.

Для одной инициализации adapter хранит engine instance и Promise инициализации.
Повторные вызовы используют уже активный Promise. Roll доступен только после resolved init.

### Нотация и D100

Набор преобразуется в массив roll objects для Dice Engine: `{ qty, sides: 100 }`.
Default theme поддерживает D4, D6, D8, D10, D12, D20 и D100. D100 передаётся как
один D100 die и не разбивается на два D10, поскольку requirement требует тип каждого кубика.

### Ограничение количества

Для MVP устанавливается максимум 20 кубиков в одном наборе. Значение фиксируется в
feature domain и отражается в UI. Ограничение защищает мобильную производительность и
предотвращает неконтролируемую нагрузку physics workers. Максимум может быть изменён позднее
только отдельным OpenSpec решением.

### Состояния

Feature state machine допускает переходы:

- `Idle -> Initializing -> Idle/Completed/Error`
- `Idle/Completed -> Rolling -> Completed/Error`
- `Idle/Completed/Rolling -> Error`

Изменение выбора разрешено в `Idle` и `Completed`, блокируется во время `Initializing`
и `Rolling`, чтобы набор не расходился с активной симуляцией.

### Жизненный цикл и очистка

При монтировании adapter создаёт engine в контейнере Arena. При размонтировании:

1. вызывает `clear`;
2. заменяет callback handlers на noop;
3. удаляет engine-owned canvas из Arena container;
4. сбрасывает ссылки adapter state;
5. игнорирует late results и initialization errors после размонтирования.

Изученная версия 1.1.4 не показывает публичного API полного уничтожения/terminate для
внутренних physics и offscreen workers. Поэтому adapter не может гарантировать завершение
workers напрямую через методы библиотеки. Он должен выполнять публичную очистку, удалять
engine-owned canvas и не переинициализировать engine при повторном mounting в пределах одной
активной feature. Полное расширение cleanup возможно только после проверки обновленной версии
или публичного lifecycle API библиотеки.

### Resize

Engine instance получает изменение размеров через его `resizeWorld`/эквивалентный adapter
контракт или обновлением canvas container при fallback. Контейнер Arena имеет явные
ширину и высоту от layout; resize привязан к `ResizeObserver` и не запускает init заново.

### Ошибки и WebGL

Adapter различает инициализационную ошибку, отсутствие WebGL и ошибку загрузки assets.
Для отсутствия WebGL физическая симуляция не запускается. Никакой random fallback не должен
использоваться для официальных UI results, даже если библиотека предоставляет fallback:
результаты доступны только при реальном engine roll.

### Зависимость и assets

`@3d-dice/dice-box` устанавливается npm. Assets копируются в `public/assets/dice-box`,
а `assetPath` adapter указывает на этот локальный каталог. Package и assets остаются
локальными для production build и не требуют Backend.

## Risks / Trade-offs

- Ограничение в 20 dice может не покрыть все будущие сценарии → Начальный MVP лимит
  легко вынести в feature domain при появлении подтверждённых требований.
- Оффлайн инициализация зависит от локальных assets и WASM → Сборка должна проверять их
  наличие в production output.
- `@3d-dice/dice-box` v1.1.4 не имеет публичного полного lifecycle teardown → Очистка
  выполняется через clear/callback/canvas; обновление библиотеки потребует отдельной проверки.
- Offscreen Canvas может быть недоступен → Library fallback к onscreen canvas поддерживается,
  но должен быть проверен в браузере.
- D100 с конкретной theme может иметь отличную форму или mapping → MVP использует default theme
  и проверяет mapping результатов в ручном browser smoke test.
- Нет тестовой зависимости → Unit/component тесты добавляются с feature только при согласовании
  согласно архитектурному контексту проекта.

## Migration Plan

Новая feature не меняет существующие production маршруты и не требует миграции данных.
Между playground и production-композицией feature переиспользует один root-компонент.
В случае ошибки adapter переводит feature в Error и не оставляет активный roll.
Откат MVP выполняется отключением feature entry/playground и удалением зависимости и assets.
