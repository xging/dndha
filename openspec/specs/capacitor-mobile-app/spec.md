# capacitor-mobile-app Specification

## Purpose

Позволяет запускать существующий Dice Roller как локальное Android-приложение. Оболочка использует тот же интерфейс и игровые ресурсы, что и веб-версия, без обязательного подключения к удалённому серверу.

## Requirements

### Requirement: Запуск из локального пакета
The Android app SHALL launch the existing Dice Roller from resources bundled with the application without requiring a development server or remote web application.

#### Scenario: Запуск без сети
- **WHEN** пользователь открывает приложение на Android без подключения к сети
- **THEN** отображается интерфейс Dice Roller из установленного пакета приложения
- **AND** для запуска интерфейса не требуется доступ к удалённому web host

### Requirement: Доступность Dice Engine assets
The Android app SHALL make the Dice Engine runtime, physics worker, WASM files, models, and selected themes available to the Dice Roller from the installed application package.

#### Scenario: Физический бросок на устройстве
- **WHEN** пользователь запускает бросок в Android-приложении
- **THEN** Dice Engine загружает необходимые runtime и игровые ресурсы из пакета приложения
- **AND** бросок завершается с результатами, возвращёнными физическим движком

#### Scenario: Ресурс недоступен
- **WHEN** обязательный ресурс Dice Engine не может быть загружен из пакета приложения
- **THEN** пользователю отображается существующая ошибка инициализации или загрузки движка
- **AND** интерфейс не сообщает об успешном броске

### Requirement: Сохранение доступности управления на мобильном экране
The Android app SHALL keep Dice Roller controls reachable within the device's usable display area, including areas constrained by system UI and display cutouts.

#### Scenario: Устройство с системными отступами
- **WHEN** Dice Roller отображается на устройстве с вырезом экрана или системными областями
- **THEN** кнопки управления остаются видимыми и доступными для касания
- **AND** игровая область не создаёт нежелательную прокрутку по горизонтали
