# Design: Character Short View

## Единое состояние Short View и Full View

- `CharacterSheet` остаётся единой точкой входа и владеет одним вызовом
  `useCharacterSheet(character, repository, onSaved)` — оба режима (`short` и
  `full`) читают и обновляют один и тот же `CharacterRecord` с общим autosave.
- Переключатель режима (`Full View` / `Short View`) хранит состояние в
  компоненте листа (по умолчанию можно стартовать в `short` или `full`, без
  перезагрузки страницы).

## Обратно совместимое расширение модели (`domain/character.ts`)

Без смены `schemaVersion` (все опциональные поля с безопасным fallback для уже
сохранённых персонажей в IndexedDB):
- `CharacterRecord.fullBodyImageDataUrl?: string | null` — полноразмерный арт
  персонажа отдельно от `portraitDataUrl` (JPEG/PNG/WebP ≤ 15 МБ).
  Обе картинки при загрузке уменьшаются (аватар до 512 px, арт до 1600 px по
  длинной стороне) и сохраняются в WebP.
- `InventoryItemRecord.customIconId?: string | null` — выбранная иконка из
  единой библиотеки RPG-иконок для пользовательского предмета.

## Переиспользуемые компоненты

```text
src/features/character-sheet/ui/
  RpgIcons/
    RpgItemIcon.tsx        # Единая библиотека рисованных векторных RPG-иконок (мечи, броня, щиты, зелья, свитки, инструменты, еда, мешок, силуэт персонажа)
  InventoryGrid/
    InventoryGrid.tsx      # Квадратная сетка слотов, D&D (desktop) + tap-to-move (mobile), объединение стопок, +capacity, валюта
    ItemDetailsPanel.tsx   # Popover (Desktop) / Bottom Sheet (Mobile) с действиями по типу/состоянию предмета
    AddItemModal.tsx       # Поиск/фильтр каталога SRD + форма кастомного предмета (Name, Icon, Description, Quantity)
  EquipmentSlots/
    EquipmentSlots.tsx     # Квадратные слоты слева/справа от полноразмерного изображения (Main Hand, Off Hand, Armor, Shield, Accessories)
  ShortView/
    CharacterShortView.tsx # Постоянный верхний блок + 4 вкладки (Character, Spells, Skills, Inventory)
    CharacterShortView.css
```

- `InventoryGrid` переиспользуется и в `ShortView` (вкладка Inventory), и в
  `FullView` (`CharacterSheet`), чтобы поведение сумки было единым.
- Сетка сумки: адаптивное число колонок (`repeat(auto-fill, minmax(56px, 1fr))`
  на Mobile и `minmax(64px, 1fr)` на Desktop), `aspect-ratio: 1`, в ячейке
  только иконка и бейдж количества при `quantity > 1`.
- Перемещение между слотами: HTML5 Drag & Drop на Desktop + кнопка «Move to
  slot» / режим выбора целевого слота на Mobile, без потери и дублирования
  предметов.
