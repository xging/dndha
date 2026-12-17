# Tasks

## 1. Создать изолированный Dice Roller playground

- [x] 1.1 Создать `src/features/dice-roller/playground.html` и
  `playground.tsx` с минимальной оболочкой без логики бросков; проверить, что
  Vite открывает страницу Dice Roller отдельно от основного приложения.
- [x] 1.2 Добавить script `dice-roller` в `package.json`; проверить, что
  `bun run dice-roller` запускает Vite и открывает нужный playground.
- [x] 1.3 Описать соглашение для будущих feature-playgrounds в
  `docs/architecture.md` и команду запуска в `README.md`; проверить, что
  документация совпадает с путём и script в проекте.

## 2. Проверить интеграцию

- [x] 2.1 Выполнить `npm run build` и `npm run lint`; убедиться, что основное
  приложение собирается, playground не попадает в production build и проверки
  завершаются успешно.
