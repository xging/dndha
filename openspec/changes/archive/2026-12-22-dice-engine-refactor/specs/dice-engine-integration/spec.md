# Spec Delta

## ADDED Requirements

### Requirement: Интерактивное управление броском через адаптер
The adapter SHALL expose optional directional throw vectors, runtime gravity updates, and collision event subscriptions to the dice roller feature.

#### Scenario: Свайп-бросок на DiceArena
- **WHEN** пользователь выполняет свайп по игровой области `DiceArena` при готовом наборе кубиков
- **THEN** UI вычисляет нормализованный `throwVector` и передаёт его в `adapter.roll(..., { throwVector })`

#### Scenario: Озвучка столкновений кубиков
- **WHEN** движок генерирует событие `collision` через `adapter.onCollision`
- **THEN** `diceSoundPlayer` воспроизводит rate-limited звук удара кубика с учётом силы столкновения и выбранной поверхности стола
