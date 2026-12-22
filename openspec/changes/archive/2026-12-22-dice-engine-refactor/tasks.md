# Tasks

## 1. Этапы 0–1: Baseline, багфиксы и жизненный цикл (`cursor/dice-engine-stabilize`)

- [x] 1.1 Зафиксировать physics baseline snapshot (`physicsBaseline.test.js`, `physicsHarness.js`) и визуальный baseline по 6 темам — проверено прогоном `npx vitest run` и скриншотами.
- [x] 1.2 Исправить чтение граней (`d4FaceDown`, `gemstone` d12 `colliderFaceMap`, `combineD100` для `00`+`0` = `100`) — проверено тестами `diceResults.test.js`.
- [x] 1.3 Устранить утечки Ammo.js WASM (`Ammo.destroy`), алиасинг `emptyVector`, утечку `resizeWorld()`, зависание при паузе вкладки, добавить `RollCancelledError` и `dispose()` — проверено `physicsWorker.test.js` и `worldFacade.test.js`.

## 2. Этап 2: Типизация и модули ядра (`cursor/dice-engine-ts-modules`)

- [x] 2.1 Выделить строгие TS-модули в `packages/dice-engine/src/engine/` (`NotationParser`, `ResultReader`, `RollSession`, `ThemeRepository`, `PhysicsWorld`, `DiceRenderer`, `asyncQueue`, `types`) и подключить `packages/dice-engine/tsconfig.json` в `tsconfig.json` — проверено `npx tsc -b`.
- [x] 2.2 Делегировать `WorldFacade.js`, `Dice.js`, `world.onscreen.js` в новые модули и покрыть модули 33 юнит-тестами (`engineModules.test.js`) — проверено `npx vitest run`.

## 3. Этап 3: Физика (`cursor/dice-engine-physics`)

- [x] 3.1 Перевести `physics.worker.js` на фиксированный шаг (`FIXED_TIME_STEP = 1/90`), интерполяцию поз и отправку финальной позы перед `-1`, добавить `physicsMath.ts` и `nudgeDie` — проверено `physicsMath.test.js`, `physicsWorker.test.js` (10/30/60/120 FPS) и обновлённым `physicsBaseline.test.js.snap`.

## 4. Этап 4: Картинка (`cursor/dice-engine-visuals`)

- [x] 4.1 Включить HiDPI (до 2x DPR), 8x анизотропную фильтрацию, улучшенный свет и мягкие PCF-тени, исправить `specularPower` в `ThemeLoader.js` — проверено визуально по всем 6 темам и `npm run build`.

## 5. Этап 5: Управление и звук (`cursor/dice-engine-controls`)

- [x] 5.1 Отфильтровать микро-столкновения (`totalForce > 0.8`), добавить `throwVector`, `setGravity`, `onCollision`, rate-limited `playDieCollision` и свайп-бросок на `DiceArena` — проверено полным прогоном `npx vitest run` (17 файлов, 152 теста), `npx tsc -b` и `npm run build`.

## Workflow follow-up

- Влить стековые ветки (`cursor/dice-engine-stabilize` → `cursor/dice-engine-ts-modules` → `cursor/dice-engine-physics` → `cursor/dice-engine-visuals` → `cursor/dice-engine-controls`) в `main`.
- После мерджа выполнить `openspec archive dice-engine-refactor`, чтобы перенести спеки в `openspec/specs/`.
