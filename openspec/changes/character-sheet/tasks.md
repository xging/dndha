# Tasks: Character Sheet (D&D 5e 2024)

## Этап 1. Audit & OpenSpec (текущий)
- [x] Аудит репозитория и согласование редакции (D&D 5e 2024 / SRD 5.2), языка (EN) и точки входа (playground)
- [x] Подготовить OpenSpec Proposal (`proposal.md`, `design.md`, `tasks.md`, `specs/character-sheet/spec.md`)
- [x] Согласовать Proposal с пользователем перед началом реализации

## Этап 2. Foundation (модели, справочники, Rules Engine, IndexedDB)
- [x] Создать `domain/` типы (`CharacterRecord`, `schemaVersion`, валидация) и `CharacterRepository` с IndexedDB-адаптером
- [x] Создать структуру и черновое наполнение `compendium/`: Species, Classes, Subclasses, Backgrounds, Skills, Feats, Spells, Items/Weapons/Armor
- [ ] Сверить `compendium/`, пороги XP и Long Rest с текстом SRD 5.2: в черновике есть правила 2014 года и контент вне SRD
- [x] Реализовать чистый `rules/` Game Rules Engine (модификаторы, PB, спасброски, навыки, AC, HP, инициатива, магия, слоты, отдых, level up, overrides)
- [x] Написать unit-тесты для Rules Engine и in-memory репозитория
- [ ] Написать автотесты для IndexedDB persistence-адаптера
- [x] Добавить `playground.html`, `playground.tsx` и npm-скрипт `character-sheet`

## Этап 3. Character List & Character Creator
- [x] Реализовать экран `CharacterList` (карточки, Empty/Loading/Error states, create/open/edit/duplicate/delete с подтверждением)
- [x] Реализовать пошаговый `CharacterCreator` (Profile + портрет, Species, Class/Subclass, Ability Scores: Standard Array / Point Buy / Manual, Skills & Proficiencies, Starting Equipment, Review & Create)
- [x] Написать интеграционные тесты создания, валидации и сохранения персонажа

## Этап 4. Character Sheet (основной лист)
- [x] Реализовать Header/Profile и Combat Overview (HP +/-/ручной ввод, Temp HP, AC, Initiative, Speed, Hit Dice, Death Saves)
- [x] Реализовать Ability Scores, Saving Throws, Skills (с proficiency/expertise) и Abilities & Features (со счётчиками применений)
- [x] Реализовать единый `InfoPanel` (Popover/Side Panel на Desktop, Bottom Sheet на Mobile) для подсказок из справочника
- [x] Подключить autosave с индикатором `Saving` / `Saved` / `Error`

## Этап 5. Spellbook
- [x] Реализовать раздел `Spellbook` (группировка по уровням, известные/подготовленные, добавление/удаление, детали заклинаний, Spell Slots, Spell Save DC и Spell Attack Bonus)
- [x] Скрывать/не перегружать интерфейс для классов без магии

## Этап 6. Inventory & Equipment
- [ ] Реализовать `Inventory` (сетка слотов, перемещение, количество, использование, каталог SRD, Custom Items, управляемая вместимость слотов, валюта CP/SP/EP/GP/PP)
- [ ] Реализовать `Equipment` (слоты Main Hand, Off Hand, Armor, Shield, Accessories, проверка совместимости/владений, автопересчёт AC и атак)

## Этап 7. Details, Rest & Level Up
- [ ] Реализовать `CharacterDetails` (Backstory, Personality Traits, Ideals, Bonds, Flaws, Appearance, Additional Notes)
- [ ] Реализовать `Short Rest` и `Long Rest` с превью восстанавливаемых ресурсов и выбором Hit Dice
- [ ] Реализовать пошаговый `Level Up` с проверкой уровня, выбором HP/ASI/Feats/заклинаний и пересчётом параметров

## Этап 8. Persistence, Responsive QA & Verification
- [ ] Проверить полный E2E-сценарий (создание → редактирование → перезагрузка → восстановление)
- [ ] Проверить адаптивность на Desktop, Tablet и Mobile (320px+, touch targets, без горизонтального скролла)
- [ ] Прогнать `npm test`, `npm run build`, `npm run lint` и `npx openspec validate`
