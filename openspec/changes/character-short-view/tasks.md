> Требования о двух режимах и показе инициативы заменены изменением unify-character-sheet. Пункты о переключении ниже отражают исходный план.

# Tasks: Character Short View

## Этап 1. Proposal & согласование
- [x] Изучить текущую реализацию `src/features/character-sheet/` и оформить OpenSpec Proposal
- [ ] Согласовать Proposal с пользователем

## Этап 2. Модель, иконки и переиспользуемые компоненты
- [ ] Добавить опциональные `fullBodyImageDataUrl` и `customIconId` в `domain/character.ts`
- [ ] Создать единую библиотеку рисованных RPG-иконок (`ui/RpgIcons/RpgItemIcon.tsx`) и силуэт персонажа
- [ ] Реализовать переиспользуемый `InventoryGrid` + `ItemDetailsPanel` + `AddItemModal` (сетка квадратных слотов, D&D + сенсорный перенос, объединение стопок, добавление из каталога и кастомные предметы, увеличение вместимости, валюта)
- [ ] Реализовать переиспользуемый `EquipmentSlots` (слоты по бокам от полноразмерного изображения + загрузка/замена/удаление full-body арта)

## Этап 3. Short View и интеграция с Full View
- [ ] Реализовать `CharacterShortView` (постоянная верхняя панель с HP/AC/Initiative/Speed и кнопкой `Full View`, 4 вкладки: Character, Spells, Skills, Inventory)
- [ ] Подключить переключение Short View ↔ Full View на едином состоянии `useCharacterSheet` и переиспользовать `InventoryGrid` в Full View

## Этап 4. Тесты и проверка
- [ ] Написать тесты на Short View, переключение режимов, экипировку, заклинания, способности, RPG-инвентарь (перемещение, стопки, кастомные предметы, вместимость, валюта)
- [ ] Проверить Desktop и Mobile (320px+, без горизонтального скролла), прогнать `npm test`, `npm run build`, `npm run lint`, `npx openspec validate`
