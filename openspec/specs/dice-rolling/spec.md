# dice-rolling Specification

## Purpose

Запускает физический бросок выбранных кубиков и отображает реальные engine results и общую сумму.

## Requirements

### Requirement: Запуск броска
The system SHALL start one physical roll only when at least one die is selected and the engine is ready.

#### Scenario: Активный набор
- **WHEN** engine готов и пользователь нажимает Roll Dice при ненулевом наборе
- **THEN** начинается одна физическая симуляция для точного выбранного набора
- **AND** состояние становится Rolling
- **AND** повторный Roll Dice недоступен до завершения броска

#### Scenario: Пустой набор
- **WHEN** пользователь нажимает недоступную или неактивную кнопку Roll Dice при нулевом наборе
- **THEN** новая симуляция не запускается

### Requirement: Совпадение визуальных кубиков с набором
The visual dice SHALL correspond to the selected dice types and quantities.

#### Scenario: Комбинированный бросок
- **WHEN** выбран набор 2D6, 3D8 и 1D20
- **THEN** игровая область создаёт ровно два D6, три D8 и один D20

#### Scenario: D100
- **WHEN** выбран один или несколько D100
- **THEN** каждый выбранный D100 визуализируется как один подходящий engine die

### Requirement: Результаты физического броска
The system SHALL display only the final total of the Dice Engine values after all dice stop; individual die values SHALL NOT be rendered as UI elements.

#### Scenario: Завершённый бросок
- **WHEN** движок сообщает завершение физической симуляции всех кубиков
- **THEN** в интерфейсе отображается только общая сумма
- **AND** общая сумма равна сумме всех фактических value, полученных от движка
- **AND** числовые значения не создаются отдельным генератором вне движка
- **AND** отдельные значения кубиков не выводятся списком или плашками; они видны только на физических кубиках в Dice Arena
- **AND** итоговая сумма отображается в центральном reveal поверх Dice Arena согласно requirement «Результат в центре Dice Arena»

### Requirement: Повторный бросок
The system SHALL allow repeating the roll with the current selection after completion.

#### Scenario: Повтор
- **WHEN** пользователь нажимает Roll Dice после состояния Completed
- **THEN** предыдущие кубики удаляются из игровой области перед новым броском
- **AND** текущий набор запускается снова

### Requirement: Состояния броска
The system SHALL expose Idle, Initializing, Rolling, Completed and Error states.

#### Scenario: Инициализация
- **WHEN** engine начинает подготовку при первом использовании
- **THEN** состояние становится Initializing
- **AND** Roll Dice недоступна до готовности engine

#### Scenario: Ошибка
- **WHEN** engine не инициализируется или бросок завершается ошибкой
- **THEN** состояние становится Error
- **AND** пользователю отображается понятное сообщение об ошибке
- **AND** активная симуляция не остаётся в состоянии Rollable или Rolling

### Requirement: Ограничение активных кубиков
The system SHALL impose a documented maximum count of simultaneously rolled dice.

#### Scenario: Достижение лимита
- **WHEN** пользователь пытается превысить установленный лимит после выбора кубика
- **THEN** количество не увеличивается сверх лимита
- **AND** пользователь видит доступное ограничение

### Requirement: Полноэкранная игровая поверхность
The Dice Arena SHALL use the available viewport space without outer margins, decorative frames or unwanted scrolling.

#### Scenario: Arena на мобильном устройстве
- **WHEN** DiceRoller открыт на мобильном устройстве
- **THEN** игровая поверхность занимает всю доступную область над панелью управления
- **AND** высота учитывает dynamic viewport
- **AND** safe area применяется к controls только там, где он нужен для доступности
- **AND** горизонтальная прокрутка отсутствует

#### Scenario: Изменение viewport
- **WHEN** пользователь изменяет ориентацию или размер окна
- **THEN** Dice Arena подстраивает свою область визуализации без повторной инициализации движка

### Requirement: Адаптивный масштаб физических кубиков
The system SHALL render dice large enough to read on mobile screens and adapt their scale to the available arena and selected quantity.

#### Scenario: Небольшое количество кубиков на мобильном экране
- **WHEN** на мобильном экране бросают один или несколько кубиков
- **THEN** их размер примерно в 1.5–2 раза больше текущего мобильного базового масштаба, насколько позволяет библиотека без нарушения физической симуляции
- **AND** обозначения на гранях остаются различимыми

#### Scenario: Большое количество кубиков
- **WHEN** количество выбранных кубиков увеличивается
- **THEN** масштаб адаптируется, чтобы кубики оставались в пределах Arena и не перекрывали друг друга сверх естественных физических столкновений

#### Scenario: Десктопный экран
- **WHEN** бросок выполняется на десктопном экране
- **THEN** масштаб остаётся комфортным для чтения и не становится чрезмерным при малом количестве кубиков

### Requirement: Результат в центре Dice Arena
The system SHALL reveal the final total over the center of the Dice Arena after the physical roll completes.

#### Scenario: Результат после остановки кубиков
- **WHEN** Dice Engine сообщает завершение симуляции всех кубиков и возвращает результаты
- **THEN** система выдерживает короткую паузу примерно 200–350 мс
- **AND** игровая поверхность плавно затемняется
- **AND** общая сумма появляется в центре поверх игровой поверхности с плавным появлением и увеличением (scale + fade с overshoot)
- **AND** результат выводится без карточек и рамок, только как итоговая сумма
- **AND** остановившиеся кубики остаются видимыми на заднем плане
- **AND** overlay не блокирует панель управления

#### Scenario: Анимация без motion preference
- **WHEN** пользователь не включил `prefers-reduced-motion`
- **THEN** reveal использует плавные fade и scale переходы без layout shift

#### Scenario: Уменьшение движения
- **WHEN** пользователь включил `prefers-reduced-motion`
- **THEN** итоговая сумма появляется без существенного перемещения или overshoot
- **AND** результат по-прежнему появляется только после завершения физической симуляции

### Requirement: Грейды результата броска
The system SHALL grade a completed roll as crit-fail, low, normal, high or crit-success using a per-die rule table in which every supported die has a rule and an `enabled` flag. Only the D20 SHALL be enabled for now; the other dice are prepared for the future and SHALL NOT affect the grade while disabled.

#### Scenario: Бросок одного D20
- **WHEN** в броске один D20
- **THEN** значение 1 даёт crit-fail, 2–5 — low, 6–15 — normal, 16–19 — high, 20 — crit-success

#### Scenario: D20 вместе с другими кубиками
- **WHEN** в броске есть D20 и кубики с выключенным правилом
- **THEN** грейд определяется только значением D20, а не общей суммой

#### Scenario: Несколько D20
- **WHEN** в броске несколько D20
- **THEN** критический результат одного вида определяет грейд броска
- **AND** одновременные 1 и 20 дают normal
- **AND** low и high не присваиваются

#### Scenario: Бросок без оцениваемых кубиков
- **WHEN** в броске нет кубиков с включённым правилом
- **THEN** грейд не присваивается и результат показывается как обычно

#### Scenario: Критический результат
- **WHEN** результат с грейдом crit-fail или crit-success появляется в центре Dice Arena
- **THEN** он выделяется собственным цветом, фоном, подписью и анимацией и остаётся на экране дольше обычного
- **AND** воспроизводится соответствующий звук, если звук включён, и вибрация, если устройство её поддерживает
- **AND** запись в истории бросков отмечается цветом и текстом

#### Scenario: Low и high
- **WHEN** результат получает грейд low или high
- **THEN** меняется подпись результата и звучит тихий сигнал, если звук включён
- **AND** вибрация и отметка в истории отсутствуют

#### Scenario: Уменьшение движения для критического результата
- **WHEN** пользователь включил `prefers-reduced-motion`
- **THEN** критический результат сохраняет цвет, фон и подпись, но показывается без анимации

### Requirement: Переход к следующему броску
The system SHALL dismiss the prior result reveal before starting a subsequent physical roll.

#### Scenario: Повторный бросок
- **WHEN** пользователь нажимает Roll Dice после состояния Completed
- **THEN** предыдущее затемнение и центральный результат плавно исчезают
- **AND** затем движок очищает предыдущие кубики из игровой области
- **AND** текущий набор запускается снова
