# Proposal: Character Sheet (D&D 5e 2024)

## Why

Сейчас в приложении реализован только Dice Roller (v1) с компаньонами Bim & Bom.
Чтобы игрок мог использовать приложение на реальной настольной сессии, нужна
самостоятельная feature **Character Sheet** — интерактивный лист персонажа D&D
с созданием, хранением и полным управлением игровыми ресурсами без привязки к
World System или DM Dashboard.

## What Changes

Создаётся изолированная frontend-feature `src/features/character-sheet/` для
редакции **D&D 5e 2024 (SRD 5.2, CC-BY-4.0)** с англоязычным интерфейсом и
запуском через отдельный playground (`npm run character-sheet`), без добавления
глобального роутера на этом этапе.

В scope входят 7 пользовательских разделов:
1. **Character List** — список персонажей с портретом, классом/подклассом,
   происхождением, уровнем, HP, созданием, открытием, редактированием,
   дублированием и удалением с подтверждением (plus Empty / Loading / Error states).
2. **Character Creator** — пошаговый мастер (Profile, Species, Class/Subclass,
   Ability Scores: Standard Array / Point Buy / Manual, Skills & Proficiencies,
   Starting Equipment, Review & Create).
3. **Character Sheet** — шапка профиля, Combat Overview (HP/Temp HP/AC/Initiative/Speed/Hit Dice/Death Saves),
   Ability Scores с инфо-панелями, Saving Throws, Skills, Abilities & Features со счётчиками применений.
4. **Spellbook** — заклинания по уровням, подготовка, слоты, авторасчёт Spell Save DC
   и Spell Attack Bonus (скрыт/не мешает для классов без магии).
5. **Inventory** — сетка слотов, каталог предметов (SRD 5.2), пользовательские предметы,
   управляемая вместимость слотов, валюта (CP/SP/EP/GP/PP).
6. **Equipment** — слоты экипировки (Main Hand, Off Hand, Armor, Shield, Accessories),
   проверка совместимости/владений и автопересчёт AC и атак.
7. **Character Details, Rest & Level Up** — заметки/биография, Short Rest / Long Rest
   с превью и расходом Hit Dice, пошаговый Level Up с выборами (ASI/Feats, HP, слоты, умения).

Хранение — **IndexedDB** за изолированным persistence-адаптером (autosave со
статусами Saving / Saved / Error), готовым к замене на Backend API.

## Out of Scope

- Backend, база данных, авторизация, синхронизация между устройствами.
- World System, DM Dashboard, NPC Manager, совместное редактирование, права доступа.
- Автоматическая боевая система, карты, токены, торговля между игроками.
- Глобальная маршрутизация между Dice Roller и Character Sheet (подключится позже).
- Закрытый контент официальных книг вне SRD 5.2 (покрытие явно фиксируется).
