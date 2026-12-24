# Design: Character Sheet (D&D 5e 2024)

## Архитектурные границы

Feature размещается в `src/features/character-sheet/` и следует соглашениям
`docs/architecture.md`: не импортирует внутренности `dice-roller` или `companions`.

```text
src/features/character-sheet/
  domain/          # типы модели персонажа, rulesetVersion, миграции
  rules/           # чистый Game Rules Engine (D&D 5e 2024), без React/DOM
  compendium/      # статические справочники SRD 5.2 (Species, Classes, Backgrounds, Spells, Items, Skills, Feats)
  services/        # CharacterRepository контракт + IndexedDB адаптер + валидация портретов
  hooks/           # useCharacterList, useCharacterSheet (autosave + undo-safe state)
  ui/
    CharacterList/
    CharacterCreator/
    CharacterSheet/
    Spellbook/
    Inventory/
    Equipment/
    CharacterDetails/
    RestModal/
    LevelUpModal/
    InfoPanel/     # Popover/Side Panel на Desktop, Bottom Sheet на Mobile
  playground.html
  playground.tsx
```

Запуск на этапе разработки — через `npm run character-sheet` (`vite --open /src/features/character-sheet/playground.html`).
Внутренняя навигация между экранами (`list` / `create` / `sheet/:id` + вкладки листа)
реализуется через лёгкий state/hash-навигатор внутри playground, чтобы позже без
переписывания экранов подключить React Router.

## Редакция и справочники (D&D 5e 2024 / SRD 5.2)

- Игровая система фиксируется в каждом персонаже: `ruleset: 'dnd-5e-2024'`, `schemaVersion: 1`.
- Правила 2024 года:
  - Ability Score Increases привязаны к **Background** (origin feat + +2/+1 или +1/+1/+1), а не к Species.
  - **Species** дают размер, скорость, языки и видовые особенности (без штрафов/бонусов характеристик).
  - **Weapon Mastery** и обновлённые правила классов/заклинаний учитываются в рамках SRD 5.2.
- Источник: открытые материалы SRD 5.2 (CC-BY-4.0). В UI и документации явно
  указывается, что справочник содержит SRD 5.2, а не закрытые книги.

## Модель данных и Persistence

Логические сущности хранятся в одном версионированном документе `CharacterRecord`
в IndexedDB (store `characters`, ключ `id`; портреты — как сжатые WebP/JPEG Blob
или data URL с лимитом 2 МБ и проверкой MIME-типа):
- `id`, `schemaVersion`, `ruleset`, `createdAt`, `updatedAt`
- `profile` (name, portrait, appearance, backgroundId, alignment, notes)
- `speciesId`, `classId`, `subclassId`, `level`, `experience`
- `abilities` (base, backgroundBonuses, overrides)
- `combat` (currentHp, maxHpOverride, tempHp, hitDiceUsed, deathSaves, speedOverride, acOverride, initiativeOverride)
- `skills` (proficiency, expertise, customBonus)
- `features` (id, source, usesRemaining, maxUses, recharge)
- `spellcasting` (known/prepared spellIds, slotsUsed)
- `inventory` (capacitySlots, items с `slotIndex`, `quantity`, `isCustom`, `customData`)
- `equipment` (mainHand, offHand, armor, shield, accessories)
- `currency` (`cp`, `sp`, `ep`, `gp`, `pp`)
- `details` (backstory, personalityTraits, ideals, bonds, flaws, appearance, additionalNotes)

`CharacterRepository` предоставляет async-контракт (`list`, `get`, `save`, `delete`, `duplicate`).
UI работает только с этим контрактом; autosave запускается с debounce (~500 мс) и
показывает статус `Saving` / `Saved` / `Error` только после подтверждения IndexedDB.

## Game Rules Engine

Чистые функции в `rules/`:
- Различают `base`, `derived`, `temporary` и `override` значения; пересчёт одного
  параметра не затирает ручные overrides других.
- Покрываются unit-тестами: модификаторы характеристик, Proficiency Bonus,
  Saving Throws, Skills/Expertise, Initiative, AC (с учётом брони, щита и DEX-капа),
  Max HP, Spell Save DC / Spell Attack Bonus, Spell Slots, Level Up, Short/Long Rest.

## Готовность к будущим интеграциям

- У `CharacterRecord` предусмотрено опциональное поле `worldId?: string` (без UI-заглушек).
- В `CharacterSheet` закладывается опциональный коллбэк `onRollRequest?: (request) => void`
  для будущего подключения Dice Roller.
