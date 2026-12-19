# Tasks

## 1. Подготовить зависимость и assets

- [x] 1.1 Установить `@3d-dice/dice-box` как runtime dependency в `package.json` и
  обновить `package-lock.json`; проверить `npm run build` и отсутствие ошибок импорта.
- [x] 1.2 Скопировать локальные models, textures, theme config и physics/WASM assets
  библиотеки в `public/assets/dice-box`; проверить загрузку конфигурации и assets
  на dev-server URL.
- [x] 1.3 Добавить Vitest, React Testing Library и jsdom как согласованные test
  dependencies, настроить npm scripts и проверить успешный запуск пустого test suite.

## 2. Реализовать domain и state

- [x] 2.1 Создать типы DiceType и selection, валидируемые наборы и лимит 20 кубиков;
  проверить unit-тестами поддержку всех типов, сложение, уменьшение и сброс.
- [x] 2.2 Реализовать feature-local reducer/hook для состояний Idle, Initializing,
  Rolling, Completed и Error; проверить запрещённые переходы и блокировку повторного Roll.
- [x] 2.3 Реализовать чистое преобразование набора в Dice Engine roll objects и
  нормализацию engine results в typed dice results; проверить суммы и обработку D100
  unit-тестами.

## 3. Реализовать Dice Engine adapter

- [x] 3.1 Создать adapter для `init`, `clear`, `roll`, callbacks и resize; проверить
  единственную инициализацию mock engine и отсутствие прямого import библиотеки вне adapter.
- [x] 3.2 Реализовать передачу набора и promise/callback completion; проверить тестами,
  что adapter не запускает второй roll во время Rolling и сообщает engine errors.
- [x] 3.3 Реализовать clear перед repeat roll и cleanup при размонтировании; проверить
  тестами вызовы clear/callback detachment/canvas removal и отсутствие late result updates.
- [x] 3.4 Реализовать обработку отсутствия WebGL и ошибок загрузки assets; проверить
  переход в Error и понятные сообщения пользователя.
- [x] 3.5 Подключить responsive resize через `ResizeObserver`; проверить изменение размеров
  Arena mock/touch viewport сценариями или browser smoke test.

## 4. Реализовать UI DiceRoller

- [x] 4.1 Создать Arena, selector для семи типов кубиков и controls Roll/Clear;
  проверить добавление, уменьшение, сброс и disabled states компонентными тестами.
- [x] 4.2 Отобразить индивидуальные типы и значения, общую сумму и текущий roll state;
  проверить сценарий 2D6 + 3D8 + 1D20 и пустой набор.
- [x] 4.3 Адаптировать layout для ширины от 320 px и touch-сенсорное управление;
  проверить desktop/mobile вручную и visible keyboard focus.
- [x] 4.4 Обновить feature playground так, чтобы он монтировал реальный DiceRoller;
  проверить `npm run dice-roller` и изолированный запуск.

## 5. Интеграция и verification

- [x] 5.1 Включить DiceRoller в production composition только по отдельному production
  routing decision, если оно предусмотрено; проверить основную build без изменения existing behavior.
- [x] 5.2 Добавить unit/component тесты для набора, engine requests/results, state machine,
  повторного roll и engine errors; проверить `npm test`.
- [x] 5.3 Выполнить browser integration smoke test бросков для всех типов и D100,
  сочетания 2D6 + 3D8 + 1D20 и repeat roll; убедиться в совпадении engine values и UI.
- [x] 5.4 Выполнить manual mobile и desktop проверку физики, resize, touch controls,
  collisions и остановки кубиков; зафиксировать найденные критические ограничения в task summary.
- [x] 5.5 Выполнить `npm run build`, `npm run lint` и test suite; убедиться, что все проверки
  проходят и production build не содержит feature asset ошибок.

## Workflow follow-up

- После review пользователем выполнить архивирование change через `openspec-archive-change`.
