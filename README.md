# DND Dashboard

Веб-приложение для управления игровыми кампаниями Dungeons & Dragons.
Сейчас в проекте настроена архитектурная основа; предметные функции будут
добавляться отдельными изменениями через OpenSpec.

## Запуск

```sh
npm install
npm run dev
```

Для production-сборки:

```sh
npm run build
```

Для изолированной разработки реализованных features используются именованные
Vite playground scripts:

```sh
bun run dice-roller
```

Dice Roller playground доступен по адресу
`http://localhost:5173/src/features/dice-roller/playground.html`.
Текущий `dice-roller` script запускается через `vite --open` и открывает
эту страницу отдельно от основного приложения.

## Деплой на Vercel

Импортируйте Git-репозиторий в Vercel. Платформа использует настройки из
`vercel.json`: команда сборки `npm run build`, каталог публикации `dist` и
перенаправление SPA-маршрутов на `index.html`. Дополнительные build-настройки
в панели Vercel обычно не требуются.

Для локальной проверки production-сборки:

```sh
npm run build
npm run preview
```

## Структура

- `src/app` — запуск и композиция приложения, глобальные стили и провайдеры.
- `src/pages` — страницы, собирающие виджеты и функции.
- `src/widgets` — крупные самостоятельные блоки интерфейса.
- `src/features` — пользовательские действия и сценарии.
- `src/entities` — предметные сущности и связанное с ними представление.
- `src/shared` — переиспользуемый UI, API-клиент, типы и утилиты без доменной логики.
- `openspec/specs` — актуальные спецификации поведения продукта.
- `openspec/changes` — предложения и задачи для изменений до их реализации.

Архитектурные соглашения и направление зависимостей описаны в
[`docs/architecture.md`](docs/architecture.md).

## OpenSpec

Создать предложение для изменения:

```sh
npx @fission-ai/openspec new change <название-изменения>
```

Структурные файлы OpenSpec и инструкции для GitHub Copilot находятся в
`openspec/` и `.agents/skills/`. Проект настроен создавать артефакты OpenSpec
на русском языке.

## Проверки

Тестовый стек пока не подключен. Для текущей основы доступны production-сборка
и статический анализ:

```sh
npm run build
npm run lint
```

# dndha
