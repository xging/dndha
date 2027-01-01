# DND Dashboard

Веб-приложение для управления игровыми кампаниями Dungeons & Dragons.
Сейчас в проекте настроена архитектурная основа; предметные функции будут
добавляться отдельными изменениями через OpenSpec.

## Версии фич

- **Dice Roller — v1** (зафиксирована 24 декабря 2026 года): физический движок
  кубиков и Dice Arena, унифицированные скины и WebP-ассеты, грейды результата
  бросков для D20 (`crit-fail` / `low` / `normal` / `high` / `crit-success`),
  компаньоны Bim & Bom (этап 1: комментарии к броскам) и Android-сборка на
  Capacitor. Второй этап компаньонов запланирован после v1 и записан в
  [техдолг](docs/tech-debt.md).

## Запуск

```sh
npm install
npm run dev
```

Для production-сборки:

```sh
npm run build
```

### UI Sandbox

Общие UI-компоненты и токены находятся в `src/shared/ui`; приложение и истории
импортируют их через `@/design-system`. Для разработки компонентов и
адаптивной проверки используйте Storybook:

```sh
npm run storybook
npm run build-storybook
```

Storybook запускается отдельно и не включается в production-сборку Vite.

### Запуск на телефоне в локальной сети

Подключите телефон и компьютер к одной Wi-Fi сети, затем запустите приложение с
доступом из локальной сети:

```sh
npm run dev:host
```

Для отдельного Dice Roller playground:

```sh
npm run dice-roller:host
```

Откройте на телефоне сетевой адрес, который Vite напечатает в терминале.
Команда `dice-roller:host` автоматически перенаправляет корень на playground.
Если страница не открывается, разрешите Node.js/Vite принимать соединения в
Windows Firewall для частной сети.
Обычные команды `npm run dev` и `npm run dice-roller` по-прежнему доступны
только на этом компьютере.

Для изолированной разработки реализованных features используются именованные
Vite playground scripts:

```sh
bun run dice-roller
```

Dice Roller playground доступен по адресу
`http://localhost:5173/src/features/dice-roller/playground.html`.
Текущий `dice-roller` script запускается через `vite --open` и открывает
эту страницу отдельно от основного приложения.

### Android-приложение

Для сборки нужны Node.js и npm, Android Studio с Android SDK Platform 37 и
установленный совместимый JDK (можно использовать JDK из Android Studio).
Для установки и запуска приложения подготовьте Android-эмулятор или подключите
Android-устройство с включённой отладкой по USB.

Собрать локальный debug APK:

```sh
npm run android:build
```

APK создаётся в `android/app/build/outputs/apk/debug/app-debug.apk`. Команда
сначала собирает Vite-приложение и синхронизирует web assets с Android-проектом.

Синхронизировать assets отдельно, запустить на подключённом устройстве или
открыть проект в Android Studio:

```sh
npm run android:sync
npm run android:run
npm run android:open
```

`android:run` устанавливает и запускает приложение на выбранном устройстве или
запущенном эмуляторе. Для последующего добавления iOS сохраняется общий
Capacitor config; iOS-проект и сборка пока не входят в этот этап и потребуют
macOS и Xcode.

#### Если сборка падает на сертификатах (Norton, `PKIX path building failed`)

На этом компьютере Norton Web/Mail Shield перехватывает HTTPS-трафик, а Java по
умолчанию не доверяет корневому сертификату Norton. Из-за этого Gradle не может
скачать дистрибутив Gradle и зависимости и падает с ошибками
`PKIX path building failed` / `unable to find valid certification path`.

Обходной путь для PowerShell — попросить JVM брать доверенные сертификаты из
Windows ROOT store (куда Norton ставит свой корень):

```powershell
$env:JAVA_TOOL_OPTIONS='-Djavax.net.ssl.trustStoreType=Windows-ROOT'
npm run android:build
Remove-Item Env:JAVA_TOOL_OPTIONS
```

Это локальная особенность машины, в репозиторий этот workaround не добавляем.
Первая сборка с этим флагом скачивает Gradle 9.8.2 и зависимости и может идти
несколько минут; последующие сборки из кэша — порядка 10–15 секунд.

## Деплой на Vercel

Импортируйте Git-репозиторий в Vercel. Платформа использует настройки из
`vercel.json`: команда сборки `npm run build`, каталог публикации `dist` и
перенаправление SPA-маршрутов на `index.html`. Дополнительные build-настройки
в панели Vercel обычно не требуются. Корневой адрес сайта открывает главную
страницу с переходами к персонажам и Dice Roller; playground-страницы предназначены
для отдельной локальной разработки.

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

Для проверок доступны тесты на Vitest, production-сборка и статический анализ:

```sh
npm test
npm run build
npm run lint
```

# dndha
