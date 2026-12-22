# Proposal

## Why

Вендорный 3D-движок кубиков (`packages/dice-engine`, форк `@3d-dice/dice-box` v1.1.4) содержал критические баги чтения результатов (`gemstone` d4/d12, `d100` `00`+`0`), утечки памяти WASM/Ammo.js и слушателей, зависания бросков при переключении вкладки, зависимость физики от FPS, мыльный рендер на HiDPI-экранах и отсутствие направленного броска и звуков столкновений. Поэтапная переработка (этапы 0–5 в стеке отдельных веток) стабилизирует движок, переводит ядро на строгий TypeScript и улучшает физику, картинку и управление.

## What Changes

- **Этапы 0–1 (Baseline и исправление багов, ветка `cursor/dice-engine-stabilize`)**:
  - Зафиксирован physics baseline snapshot и визуальный baseline по 6 темам.
  - Исправлено чтение граней: `d4FaceDown` для `gemstone` d4, `colliderFaceMap` для `gemstone` d12, `combineD100` (`00`+`0` = `100`).
  - Устранены утечки WASM-объектов Ammo.js (`Ammo.destroy`), алиасинг `emptyVector`/`sharedVector3`, утечка `resizeWorld()`, зависание кубиков в воздухе при паузе вкладки и «проглоченные» ошибки бросков (`RollCancelledError`).
  - Добавлен полноценный `dispose()` в `WorldFacade`, worlds и `diceEngineAdapter`.
- **Этап 2 (TypeScript и модули, ветка `cursor/dice-engine-ts-modules`)**:
  - Выделены типизированные модули под `packages/dice-engine/src/engine/`: `NotationParser.ts`, `ResultReader.ts`, `RollSession.ts`, `ThemeRepository.ts`, `PhysicsWorld.ts`, `DiceRenderer.ts`, `asyncQueue.ts`, `types.ts`.
  - Подключён `packages/dice-engine/tsconfig.json` в корневой `tsconfig.json` (`tsc -b`).
- **Этап 3 (Физика, ветка `cursor/dice-engine-physics`)**:
  - Воркер `physics.worker.js` переведён на фиксированный шаг (`FIXED_TIME_STEP = 1/90`, `maxSubSteps = 0`, `MAX_SUB_STEPS = 10`, `MAX_FRAME_MS = 100`) с интерполяцией поз (`interpolatePose`) и точной отправкой финальной позы перед флагом сна `-1`.
  - Добавлен `physicsMath.ts` (`computeFaceNormals`, `maxFaceAlignmentDown`, `interpolatePose`) и подталкивание кубиков на ребре (`nudgeDie`, до 3 попыток при `maxFaceAlignmentDown < 0.95`).
- **Этап 4 (Картинка, ветка `cursor/dice-engine-visuals`)**:
  - Включён HiDPI-рендер с ограничением `2x DPR` и `8x` анизотропная фильтрация текстур.
  - Улучшено освещение (тёплый ключевой свет, `HemisphericLight` с отражением от стола, контровой свет) и мягкие PCF-тени (`usePercentageCloserFiltering`).
  - Исправлен баг `specularPower` в `ThemeLoader.js` (применяется на материал при `> 1`, чтобы не засвечивать стандартные темы).
- **Этап 5 (Управление и звук, ветка `cursor/dice-engine-controls`)**:
  - Отфильтрованы микро-столкновения лежащих кубиков (`totalForce > 0.8`), добавлены направленный бросок (`throwVector`) и управление гравитацией (`setGravity`).
  - Проброшены `onCollision`, `throwVector` и `setGravity` через `diceEngineAdapter`, добавлен rate-limited звук столкновений (`playDieCollision`) и свайп-бросок на `DiceArena`.

## Capabilities

### New Capabilities
- `dice-engine-core`: Внутренний 3D-движок кубиков (`@dnd/dice-engine`) — точное чтение граней, детерминированная физика с фиксированным шагом и edge-nudging, HiDPI-рендеринг с улучшенным светом и тенями, управление жизненным циклом ресурсов, направленные броски и события столкновений.

### Modified Capabilities
- `dice-engine-integration`: Расширение контракта адаптера (`dispose()`, `onCollision`, `throwVector`, `setGravity`), поддержка свайп-броска на `DiceArena` и озвучка физических столкновений кубиков.

## Impact

- Пакет `packages/dice-engine/` (воркер физики, рендерер, загрузчик тем, TS-модули ядра, `WorldFacade`, тесты).
- Ассеты тем: `public/assets/dice-box/themes/gemstone/gemstone.json`.
- Фича `src/features/dice-roller/` (`diceEngineTypes.ts`, `diceEngineAdapter.ts`, `diceSoundPlayer.ts`, `DiceArena.tsx`, `DiceRoller.tsx`).
- Конфигурация TypeScript: корневой `tsconfig.json` и `packages/dice-engine/tsconfig.json`.
