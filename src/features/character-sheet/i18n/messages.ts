export type Locale = 'en' | 'ru'

export type Messages = {
  settings: string
  settingsTitle: string
  language: string
  languageEn: string
  languageRu: string
  close: string
  back: string
  editCharacter: string
  rest: string
  levelAndXp: string
  free: string
  xp: string
  level: string
  hpGroup: string
  hpDecrease: (n: number) => string
  hpIncrease: (n: number) => string
  editHp: string
  ac: string
  speed: string
  armorClass: string
  speedStat: string
  feet: (n: number) => string
  effects: string
  editNotes: string
  removePhoto: string
  replacePhoto: string
  uploadPhoto: string
  photoFile: string
  silhouette: string
  portrait: (name: string) => string
  abilities: string
  sections: string
  character: string
  spells: string
  skills: string
  inventory: string
  campaign: (name: string, version: string) => string
  campaignRules: string
  noSpellcasting: string
  noSpells: string
  saveDc: string
  attack: string
  ability: string
  spellSaveDc: string
  spellAttack: string
  manageSlots: string
  manageSpells: string
  manageSkills: string
  manageAbilities: string
  skillsHint: string
  skillsEmpty: string
  featuresTitle: string
  featuresEmpty: string
  passiveScores: string
  proficiencies: string
  savingThrows: string
  spellHint: string
  concentration: string
  none: string
  useSlot: (level: number, remaining: number, max: number) => string
  restoreSlot: (level: number) => string
  lvl: (n: number) => string
  unleveled: string
  cantrips: string
  spellLevel: (n: number) => string
  resources: string
  manageResources: string
  useFeature: (name: string) => string
  restoreFeature: (name: string) => string
  decreaseResource: (name: string) => string
  increaseResource: (name: string) => string
  saving: string
  saved: string
  retrySave: string
  save: string
  rules: (mode: string) => string
  rulesPrefix: string
  attuned: string
  extra: string
  extraSlots: (used: number, total: number) => string
  equipment: string
  empty: string
  attunedMark: string
  slotAria: (label: string, name: string | null, attuned: boolean) => string
  slotTitle: (label: string, name: string | null) => string
  slots: Record<string, string>
  extraSlot: (n: string) => string
  modes: Record<'standard' | 'homebrew' | 'free', string>
  characters: string
  newCharacter: string
  characterFilterAll: string
  characterFilterMine: string
  characterFilterCompanions: string
  characterFilterFavorites: string
  home: string
  dice: string
  reference: string
  unavailable: string
  edit: string
  duplicate: string
  delete: string
  openCharacter: (name: string) => string
  loadFailed: string
  duplicateFailed: string
  deleteFailed: string
  campaignStorageFailed: string
  tryAgain: string
  loading: string
  noCharacters: string
  noCharactersHint: string
  createCharacter: string
  deleteTitle: (name: string) => string
  deleteHint: string
  cancel: string
  deleteCharacter: string
  hp: string
  temporaryHp: string
  levelLine: (level: number, rest: string) => string
  shortRest: string
  longRest: string
  hitDiceLine: (remaining: number, level: number, die: number) => string
  hitDiceToSpend: string
  hpRecovery: (n: number) => string
  hitDiceSpent: (n: number) => string
  restoredFeatures: string
  usesOnlyRest: string
  hpRestoredTo: (n: number) => string
  tempHpRemoved: string
  hitDiceRestored: string
  slotsRestored: string
  restFeaturesRestored: string
  deathSavesCleared: string
  takeShortRest: string
  takeLongRest: string
  catalog: CatalogMessages
}

type ItemCategory = 'spell' | 'skill' | 'ability' | 'feature' | 'trait' | 'custom'

export type CatalogMessages = {
  title: string
  create: string
  search: string
  kind: string
  categories: Record<ItemCategory, string>
  propertyLabels: Partial<Record<string, string>>
  all: string
  type: string
  group: string
  source: string
  presetContent: string
  myContent: string
  class: string
  race: string
  recommended: string
  recommendedForCharacter: string
  noRecommendations: string
  freeMode: string
  freeSelection: string
  mismatch: string
  classAssociation: string
  raceAssociation: string
  allClasses: string
  specificClasses: string
  noClassAssociation: string
  allRaces: string
  specificRaces: string
  noRaceAssociation: string
  filters: string
  filterCount: (count: number) => string
  results: (count: number) => string
  browseHint: string
  recommendedHint: string
  showAllRecommendations: (count: number) => string
  showFewerRecommendations: string
  noMatchingRecommendations: string
  selectMultiple: string
  selectItem: (name: string) => string
  deselectItem: (name: string) => string
  selectedCount: (count: number) => string
  addSelected: string
  cancelSelection: string
  optionalDetails: string
  optionalDetailsHint: string
  allResults: string
  remainingResults: string
  noOtherResults: string
  resetFilters: string
  freeModeHint: string
  reasonClass: (name: string) => string
  reasonRace: (name: string) => string
  reasonSuggestedSpell: string
  reasonRaceTrait: string
  reasonClassFeature: string
  reasonSubclass: string
  suggestedOnly: string
  readyContent: string
  noReadyContent: string
  empty: string
  added: string
  add: string
  remove: string
  addItem: (name: string) => string
  removeItem: (name: string) => string
  confirmRemove: (name: string) => string
  confirmRemoveAction: string
  removeCharacterOnly: string
  active: string
  spellSettings: string
  spellLevelFilters: string
  spellsTab: string
  abilitiesTab: string
  addSpell: string
  addSkill: string
  addAbility: string
  itemNotFound: string
  cast: string
  castSpell: (name: string) => string
  castSlot: string
  castSlotOption: (level: number, remaining: number, maximum: number) => string
  noCastSlots: string
  castEffectNote: string
  progression: string
  progressionHint: string
  upgrades: string
  scaling: string
  addUpgrade: string
  addScaling: string
  upgradeLevel: string
  scalingLevel: string
  damage: string
  range: string
  duration: string
  targets: string
  customProperties: string
  invalidProgression: string
  removeProgression: string
  noUpgrade: string
  activeScaling: (level: number) => string
  chooseUpgrade: (name: string) => string
  editItem: (name: string) => string
  deleteItem: (name: string) => string
  confirmDelete: (name: string) => string
  libraryFailed: string
  name: string
  icon: string
  description: string
  propertyName: string
  propertyValue: string
  addProperty: string
  removeProperty: string
  requirements: string
  recommendedLevel: string
  invalidRecommendedLevel: string
  effects: string
  usage: string
  usageHint: string
  limit: string
  cost: string
  costResource: string
  costAmount: string
  cooldown: string
  condition: string
  manualTracking: string
  recovery: string
  restoredBy: (event: string) => string
  saveItem: string
  nameRequired: string
  invalidNumber: string
  incompleteCost: string
  prepared: string
  use: string
  useFor: (amount: number, resource: string) => string
  undo: string
  undoUse: (name: string) => string
  markReady: string
  usesLeft: (left: number, limit: number) => string
  timesUsed: (count: number) => string
  status: { noUses: string; cooldown: string; noResource: (resource: string) => string }
}

const catalogEn: CatalogMessages = {
  title: 'Catalog',
  create: 'Create your own',
  search: 'Search by name',
  kind: 'Kind',
  categories: { spell: 'Spell', skill: 'Skill', ability: 'Ability', feature: 'Feature', trait: 'Trait', custom: 'Other' },
  propertyLabels: {},
  all: 'All',
  type: 'Type',
  group: 'Category',
  source: 'Source',
  presetContent: 'Ready-made',
  myContent: 'My content',
  class: 'Class',
  race: 'Race',
  recommended: 'Recommended',
  recommendedForCharacter: 'Recommended for Your Character',
  noRecommendations: 'No recommendations for this character.',
  freeMode: 'FREE mode',
  freeSelection: 'Free selection',
  mismatch: 'May not match your character',
  classAssociation: 'Class Association',
  raceAssociation: 'Race Association',
  allClasses: 'All Classes',
  specificClasses: 'Specific classes',
  noClassAssociation: 'No class association',
  allRaces: 'All Races',
  specificRaces: 'Specific races',
  noRaceAssociation: 'No race association',
  filters: 'Filters and settings',
  filterCount: (count) => `${count} active`,
  results: (count) => `${count} ${count === 1 ? 'result' : 'results'}`,
  browseHint: 'Search, open an item for details, then add it to your character.',
  recommendedHint: 'A few picks based on your character.',
  showAllRecommendations: (count) => `Show all ${count} recommendations`,
  showFewerRecommendations: 'Show fewer recommendations',
  noMatchingRecommendations: 'No recommendations match the current filters.',
  selectMultiple: 'Select multiple',
  selectItem: (name) => `Select ${name}`,
  deselectItem: (name) => `Deselect ${name}`,
  selectedCount: (count) => `Selected: ${count}`,
  addSelected: 'Add selected',
  cancelSelection: 'Cancel selection',
  optionalDetails: 'More options',
  optionalDetailsHint: 'Optional: add properties or associate this item with classes and races.',
  allResults: 'Catalog',
  remainingResults: 'More in the catalog',
  noOtherResults: 'All matching items are shown above.',
  resetFilters: 'Clear filters',
  freeModeHint: 'You can add any item. Free mode hides class and race mismatch notices.',
  reasonClass: (name) => `For ${name}`,
  reasonRace: (name) => `For ${name}`,
  reasonSuggestedSpell: 'Suggested for your class',
  reasonRaceTrait: 'Your race trait',
  reasonClassFeature: 'Your class feature',
  reasonSubclass: 'Your subclass',
  suggestedOnly: 'Only suggested for this character',
  readyContent: 'Ready-made content',
  noReadyContent: 'None, only my own',
  empty: 'Nothing matches. Change the filters or create your own.',
  added: 'On character',
  add: 'Add',
  remove: 'Remove',
  addItem: (name) => `Add ${name}`,
  removeItem: (name) => `Remove ${name}`,
  confirmRemove: (name) => `Confirm removing ${name}`,
  confirmRemoveAction: 'Confirm removal',
  removeCharacterOnly: 'This removes the item from this character, not from the catalog.',
  active: 'Active',
  spellSettings: 'Spell mechanics',
  spellLevelFilters: 'Spell level filters',
  spellsTab: 'Spells',
  abilitiesTab: 'Abilities',
  addSpell: 'Add spell',
  addSkill: 'Add skill',
  addAbility: 'Add ability',
  itemNotFound: 'This item is no longer on the character.',
  cast: 'Cast',
  castSpell: (name) => `Cast ${name}`,
  castSlot: 'Spell slot',
  castSlotOption: (level, remaining, maximum) => `Level ${level} (${remaining} of ${maximum} left)`,
  noCastSlots: 'No suitable spell slots remain. Restore a slot or adjust its capacity.',
  castEffectNote: 'Apply spell effects manually; casting only spends the selected slot.',
  progression: 'Upgrades and scaling',
  progressionHint: 'Upgrades are chosen manually. Scaling uses the highest applicable character-level entry. Effects are applied manually.',
  upgrades: 'Custom upgrades',
  scaling: 'Character-level scaling',
  addUpgrade: 'Add upgrade',
  addScaling: 'Add scaling entry',
  upgradeLevel: 'Upgrade level',
  scalingLevel: 'Character level',
  damage: 'Damage',
  range: 'Range',
  duration: 'Duration',
  targets: 'Target count',
  customProperties: 'Custom properties',
  invalidProgression: 'Each entry needs a unique whole-number level of at least 1.',
  removeProgression: 'Remove entry',
  noUpgrade: 'No upgrade',
  activeScaling: (level) => `Scaling at character level ${level}`,
  chooseUpgrade: (name) => `Upgrade for ${name}`,
  editItem: (name) => `Edit ${name}`,
  deleteItem: (name) => `Delete ${name}`,
  confirmDelete: (name) => `Confirm deleting ${name}`,
  libraryFailed: 'Could not read or update My content. Check browser storage and try again.',
  name: 'Name',
  icon: 'Icon',
  description: 'Description',
  propertyName: 'Property',
  propertyValue: 'Value',
  addProperty: 'Add property',
  removeProperty: 'Remove property',
  requirements: 'Requirements',
  recommendedLevel: 'Recommended character level',
  invalidRecommendedLevel: 'Recommended character level must be a whole number from 1.',
  effects: 'Effects',
  usage: 'Usage rules',
  usageHint: 'All optional. Leave empty for something that is always available.',
  limit: 'Usage limit',
  cost: 'Cost',
  costResource: 'Cost resource',
  costAmount: 'Cost amount',
  cooldown: 'Cooldown',
  condition: 'Activation condition',
  manualTracking: 'Track use by hand',
  recovery: 'Restored by',
  restoredBy: (event) => `Restored by ${event}`,
  saveItem: 'Save item',
  nameRequired: 'Enter a name.',
  invalidNumber: 'Usage limit must be a whole number from 0, cost amount from 1.',
  incompleteCost: 'Enter both the cost resource and the amount, or neither.',
  prepared: 'Prepared',
  use: 'Use',
  useFor: (amount, resource) => `Use for ${amount} ${resource}`,
  undo: 'Undo use',
  undoUse: (name) => `Undo use of ${name}`,
  markReady: 'Mark ready',
  usesLeft: (left, limit) => `${left} of ${limit} uses left`,
  timesUsed: (count) => `Used ${count} ${count === 1 ? 'time' : 'times'}`,
  status: {
    noUses: 'No uses left',
    cooldown: 'On cooldown',
    noResource: (resource) => `Not enough ${resource}`,
  },
}

const catalogRu: CatalogMessages = {
  title: 'Каталог',
  create: 'Создать своё',
  search: 'Поиск по названию',
  kind: 'Вид',
  categories: { spell: 'Заклинание', skill: 'Навык', ability: 'Способность', feature: 'Особенность', trait: 'Черта', custom: 'Другое' },
  propertyLabels: {
    Level: 'Уровень',
    'Casting time': 'Время применения',
    Range: 'Дальность',
    Duration: 'Длительность',
    Components: 'Компоненты',
    Concentration: 'Концентрация',
    Ritual: 'Ритуал',
    'Higher level': 'На высоких уровнях',
    Ability: 'Характеристика',
    'Related attribute': 'Связанная характеристика',
    Bonus: 'Бонус',
  },
  all: 'Все',
  type: 'Тип',
  group: 'Категория',
  source: 'Источник',
  presetContent: 'Готовый контент',
  myContent: 'Мой контент',
  class: 'Класс',
  race: 'Раса',
  recommended: 'Рекомендовано',
  recommendedForCharacter: 'Рекомендовано для вашего персонажа',
  noRecommendations: 'Для этого персонажа нет рекомендаций.',
  freeMode: 'Режим FREE',
  freeSelection: 'Свободный выбор',
  mismatch: 'Может не соответствовать вашему персонажу',
  classAssociation: 'Привязка к классам',
  raceAssociation: 'Привязка к расам',
  allClasses: 'Все классы',
  specificClasses: 'Несколько классов',
  noClassAssociation: 'Без привязки к классу',
  allRaces: 'Все расы',
  specificRaces: 'Несколько рас',
  noRaceAssociation: 'Без привязки к расе',
  filters: 'Фильтры и настройки',
  filterCount: (count) => `Выбрано: ${count}`,
  results: (count) => `Найдено: ${count}`,
  browseHint: 'Найдите элемент, откройте его описание и добавьте персонажу.',
  recommendedHint: 'Подборка на основе вашего персонажа.',
  showAllRecommendations: (count) => `Показать все рекомендации: ${count}`,
  showFewerRecommendations: 'Свернуть рекомендации',
  noMatchingRecommendations: 'По выбранным фильтрам рекомендаций нет.',
  selectMultiple: 'Выбрать несколько',
  selectItem: (name) => `Выбрать: ${name}`,
  deselectItem: (name) => `Отменить выбор: ${name}`,
  selectedCount: (count) => `Выбрано: ${count}`,
  addSelected: 'Добавить выбранное',
  cancelSelection: 'Отменить выбор',
  optionalDetails: 'Дополнительные настройки',
  optionalDetailsHint: 'Необязательно: добавьте свойства или привяжите элемент к классам и расам.',
  allResults: 'Каталог',
  remainingResults: 'Ещё в каталоге',
  noOtherResults: 'Все найденные элементы показаны выше.',
  resetFilters: 'Сбросить фильтры',
  freeModeHint: 'Можно добавить любой элемент. Режим FREE скрывает предупреждения о несоответствии класса и расы.',
  reasonClass: (name) => `Для класса ${name}`,
  reasonRace: (name) => `Для расы ${name}`,
  reasonSuggestedSpell: 'Подходит вашему классу',
  reasonRaceTrait: 'Черта вашей расы',
  reasonClassFeature: 'Особенность вашего класса',
  reasonSubclass: 'Ваш подкласс',
  suggestedOnly: 'Только рекомендованные персонажу',
  readyContent: 'Готовый набор',
  noReadyContent: 'Без набора, только своё',
  empty: 'Ничего не найдено. Измените фильтры или создайте своё.',
  added: 'У персонажа',
  add: 'Добавить',
  remove: 'Убрать',
  addItem: (name) => `Добавить: ${name}`,
  removeItem: (name) => `Убрать: ${name}`,
  confirmRemove: (name) => `Подтвердить удаление у персонажа: ${name}`,
  confirmRemoveAction: 'Подтвердить',
  removeCharacterOnly: 'Элемент будет убран только у этого персонажа и останется в каталоге.',
  active: 'Активно',
  spellSettings: 'Механики заклинаний',
  spellLevelFilters: 'Фильтр по уровню заклинаний',
  spellsTab: 'Заклинания',
  abilitiesTab: 'Способности',
  addSpell: 'Добавить заклинание',
  addSkill: 'Добавить навык',
  addAbility: 'Добавить способность',
  itemNotFound: 'Этого элемента больше нет у персонажа.',
  cast: 'Применить',
  castSpell: (name) => `Применить: ${name}`,
  castSlot: 'Ячейка заклинания',
  castSlotOption: (level, remaining, maximum) => `Уровень ${level} (осталось ${remaining} из ${maximum})`,
  noCastSlots: 'Подходящих ячеек нет. Восстановите ячейку или измените их количество.',
  castEffectNote: 'Примените эффекты вручную: действие только расходует выбранную ячейку.',
  progression: 'Улучшения и масштабирование',
  progressionHint: 'Улучшения выбираются вручную. Масштабирование использует последнюю подходящую запись по уровню персонажа. Эффекты применяются вручную.',
  upgrades: 'Пользовательские улучшения',
  scaling: 'Масштабирование по уровню персонажа',
  addUpgrade: 'Добавить улучшение',
  addScaling: 'Добавить масштабирование',
  upgradeLevel: 'Уровень улучшения',
  scalingLevel: 'Уровень персонажа',
  damage: 'Урон',
  range: 'Дальность',
  duration: 'Длительность',
  targets: 'Количество целей',
  customProperties: 'Дополнительные свойства',
  invalidProgression: 'Укажите для каждой записи уникальный целый уровень не меньше 1.',
  removeProgression: 'Удалить запись',
  noUpgrade: 'Без улучшения',
  activeScaling: (level) => `Масштабирование на уровне персонажа ${level}`,
  chooseUpgrade: (name) => `Улучшение: ${name}`,
  editItem: (name) => `Изменить: ${name}`,
  deleteItem: (name) => `Удалить: ${name}`,
  confirmDelete: (name) => `Подтвердить удаление: ${name}`,
  libraryFailed: 'Не удалось прочитать или обновить «Мой контент». Проверьте хранилище браузера и повторите.',
  name: 'Название',
  icon: 'Иконка',
  description: 'Описание',
  propertyName: 'Свойство',
  propertyValue: 'Значение',
  addProperty: 'Добавить свойство',
  removeProperty: 'Убрать свойство',
  requirements: 'Требования',
  recommendedLevel: 'Рекомендуемый уровень персонажа',
  invalidRecommendedLevel: 'Рекомендуемый уровень персонажа должен быть целым числом от 1.',
  effects: 'Эффекты',
  usage: 'Правила использования',
  usageHint: 'Всё необязательно. Оставьте пустым, если ограничений нет.',
  limit: 'Лимит использований',
  cost: 'Стоимость',
  costResource: 'Ресурс стоимости',
  costAmount: 'Количество ресурса',
  cooldown: 'Восстановление',
  condition: 'Условие активации',
  manualTracking: 'Отмечать использование вручную',
  recovery: 'Восстанавливается',
  restoredBy: (event) => `Восстанавливается: ${event}`,
  saveItem: 'Сохранить элемент',
  nameRequired: 'Введите название.',
  invalidNumber: 'Лимит — целое число от 0, количество ресурса — от 1.',
  incompleteCost: 'Укажите и ресурс, и количество, или оставьте оба поля пустыми.',
  prepared: 'Подготовлено',
  use: 'Использовать',
  useFor: (amount, resource) => `Использовать за ${amount} ${resource}`,
  undo: 'Отменить',
  undoUse: (name) => `Отменить использование: ${name}`,
  markReady: 'Готово снова',
  usesLeft: (left, limit) => `Осталось ${left} из ${limit}`,
  timesUsed: (count) => `Использовано: ${count}`,
  status: {
    noUses: 'Использования закончились',
    cooldown: 'Восстанавливается',
    noResource: (resource) => `Не хватает: ${resource}`,
  },
}

const en: Messages = {
  catalog: catalogEn,
  settings: 'Settings',
  settingsTitle: 'Settings',
  language: 'Language',
  languageEn: 'English',
  languageRu: 'Русский',
  close: 'Close',
  back: 'Back to characters',
  editCharacter: 'Edit character',
  rest: 'Rest',
  levelAndXp: 'Level and experience',
  free: 'Free',
  xp: 'XP',
  level: 'Level',
  hpGroup: 'Hit Points',
  hpDecrease: (n) => `Decrease HP by ${n}`,
  hpIncrease: (n) => `Increase HP by ${n}`,
  editHp: 'Edit Hit Points',
  ac: 'AC',
  speed: 'Speed',
  armorClass: 'Armor Class',
  speedStat: 'Speed',
  feet: (n) => `${n} ft`,
  effects: 'Effects',
  editNotes: 'Edit Notes',
  removePhoto: 'Remove character photo',
  replacePhoto: 'Replace character photo',
  uploadPhoto: 'Upload character photo',
  photoFile: 'Character photo file',
  silhouette: 'Default character silhouette',
  portrait: (name) => `${name} portrait`,
  abilities: 'Ability scores',
  sections: 'Character sheet sections',
  character: 'Character',
  spells: 'Spells',
  skills: 'Skills',
  inventory: 'Inventory',
  campaign: (name, version) => `Campaign: ${name}${version}`,
  campaignRules: 'Campaign rules',
  noSpellcasting: 'This character does not have spellcasting.',
  noSpells: 'No spells learned yet.',
  saveDc: 'Save DC',
  attack: 'Attack',
  ability: 'Ability',
  spellSaveDc: 'Spell Save DC',
  spellAttack: 'Spell Attack Bonus',
  manageSlots: 'Manage Spell Slots',
  manageSpells: 'Manage Spells',
  manageSkills: 'Manage Skills',
  manageAbilities: 'Manage Abilities',
  skillsHint: 'Select a skill to edit its bonus and proficiency.',
  skillsEmpty: 'No skills added yet. Open Manage Skills to add some.',
  featuresTitle: 'Features & Abilities',
  featuresEmpty: 'No features yet. Open Manage Abilities to add some.',
  passiveScores: 'Passive scores',
  proficiencies: 'Proficiencies',
  savingThrows: 'Saving Throws',
  spellHint: 'Select a spell to read its details.',
  concentration: 'Concentration',
  none: 'None',
  useSlot: (level, remaining, max) => `Use ${level}-level spell slot, ${remaining} of ${max} left`,
  restoreSlot: (level) => `Restore ${level}-level spell slot`,
  lvl: (n) => `Lvl ${n}`,
  unleveled: 'Unleveled',
  cantrips: 'Cantrips',
  spellLevel: (n) => `Level ${n}`,
  resources: 'Resources',
  manageResources: 'Manage Resources',
  useFeature: (name) => `Use ${name}`,
  restoreFeature: (name) => `Restore ${name}`,
  decreaseResource: (name) => `Decrease ${name}`,
  increaseResource: (name) => `Increase ${name}`,
  saving: 'Saving…',
  saved: 'Saved',
  retrySave: 'Retry save',
  save: 'Save',
  rules: (mode) => `Equipment rules: ${mode}`,
  rulesPrefix: 'Rules:',
  attuned: 'Attuned',
  extra: 'Extra',
  extraSlots: (used, total) => `Extra slots, ${used} of ${total} used`,
  equipment: 'Equipment',
  empty: 'Empty',
  attunedMark: ', attuned',
  slotAria: (label, name, attuned) => `${label}: ${name ?? 'Empty'}${attuned ? ', attuned' : ''}`,
  slotTitle: (label, name) => `${label}: ${name ?? 'Empty'}`,
  slots: {
    head: 'Head',
    neck: 'Neck',
    shoulders: 'Shoulders',
    cloak: 'Cloak',
    chest: 'Chest',
    bracers: 'Bracers',
    hands: 'Hands',
    waist: 'Waist',
    legs: 'Legs',
    feet: 'Feet',
    'main-hand': 'Main Hand',
    'off-hand': 'Off Hand',
    'ring-1': 'Ring 1',
    'ring-2': 'Ring 2',
  },
  extraSlot: (n) => `Extra ${n}`,
  modes: { standard: 'Standard', homebrew: 'Homebrew', free: 'Free' },
  characters: 'Characters',
  newCharacter: 'New Character',
  characterFilterAll: 'All',
  characterFilterMine: 'Mine',
  characterFilterCompanions: 'Companions',
  characterFilterFavorites: 'Favorites',
  home: 'Home',
  dice: 'Dice',
  reference: 'Reference',
  unavailable: 'Not available yet',
  edit: 'Edit',
  duplicate: 'Duplicate',
  delete: 'Delete',
  openCharacter: (name) => `Open ${name}`,
  loadFailed: 'Characters could not be loaded',
  duplicateFailed: 'Could not duplicate the character.',
  deleteFailed: 'Could not delete the character.',
  campaignStorageFailed: 'Campaign rules could not be loaded or saved. Changes are disabled to protect existing data; check browser storage and reload.',
  tryAgain: 'Try again',
  loading: 'Loading characters…',
  noCharacters: 'No characters yet',
  noCharactersHint: 'Characters you create are saved on this device and appear here.',
  createCharacter: 'Create Character',
  deleteTitle: (name) => `Delete ${name}?`,
  deleteHint: 'This permanently removes the character from this device.',
  cancel: 'Cancel',
  deleteCharacter: 'Delete character',
  hp: 'HP',
  temporaryHp: 'Temporary HP',
  levelLine: (level, rest) => `Level ${level}${rest ? ` ${rest}` : ''}`,
  shortRest: 'Short Rest',
  longRest: 'Long Rest',
  hitDiceLine: (remaining, level, die) => `Hit Dice: ${remaining}/${level} d${die}`,
  hitDiceToSpend: 'Hit Dice to spend',
  hpRecovery: (n) => `HP recovery: up to ${n}`,
  hitDiceSpent: (n) => `Hit Dice spent: ${n}`,
  restoredFeatures: 'Restored features:',
  usesOnlyRest: 'Only spent uses come back. HP and resources stay as they are.',
  hpRestoredTo: (n) => `HP restored to ${n}`,
  tempHpRemoved: 'Temporary HP removed',
  hitDiceRestored: 'All spent Hit Dice restored',
  slotsRestored: 'Spell slots restored',
  restFeaturesRestored: 'Short Rest and Long Rest features restored',
  deathSavesCleared: 'Death saving throws cleared',
  takeShortRest: 'Take Short Rest',
  takeLongRest: 'Take Long Rest',
}

const ru: Messages = {
  catalog: catalogRu,
  settings: 'Настройки',
  settingsTitle: 'Настройки',
  language: 'Язык',
  languageEn: 'English',
  languageRu: 'Русский',
  close: 'Закрыть',
  back: 'К персонажам',
  editCharacter: 'Редактировать персонажа',
  rest: 'Отдых',
  levelAndXp: 'Уровень и опыт',
  free: 'Свободно',
  xp: 'опыта',
  level: 'Уровень',
  hpGroup: 'Хиты',
  hpDecrease: (n) => `Уменьшить хиты на ${n}`,
  hpIncrease: (n) => `Увеличить хиты на ${n}`,
  editHp: 'Изменить хиты',
  ac: 'КД',
  speed: 'Скорость',
  armorClass: 'Класс доспеха',
  speedStat: 'Скорость',
  feet: (n) => `${n} фт`,
  effects: 'Эффекты',
  editNotes: 'Заметки',
  removePhoto: 'Удалить изображение',
  replacePhoto: 'Заменить изображение',
  uploadPhoto: 'Загрузить изображение',
  photoFile: 'Файл изображения',
  silhouette: 'Силуэт персонажа',
  portrait: (name) => `Портрет: ${name}`,
  abilities: 'Характеристики',
  sections: 'Разделы листа',
  character: 'Персонаж',
  spells: 'Заклинания',
  skills: 'Навыки',
  inventory: 'Инвентарь',
  campaign: (name, version) => `Кампания: ${name}${version}`,
  campaignRules: 'Правила кампании',
  noSpellcasting: 'У этого персонажа нет заклинаний.',
  noSpells: 'Заклинания ещё не изучены.',
  saveDc: 'СЛ',
  attack: 'Атака',
  ability: 'Хар-ка',
  spellSaveDc: 'Сложность спасброска',
  spellAttack: 'Бонус атаки заклинанием',
  manageSlots: 'Ячейки заклинаний',
  manageSpells: 'Список заклинаний',
  manageSkills: 'Управлять навыками',
  manageAbilities: 'Управлять способностями',
  skillsHint: 'Выберите навык, чтобы изменить бонус и владение.',
  skillsEmpty: 'Навыков пока нет. Откройте управление навыками, чтобы добавить их.',
  featuresTitle: 'Особенности и способности',
  featuresEmpty: 'Особенностей пока нет. Добавьте их в управлении способностями.',
  passiveScores: 'Пассивные значения',
  proficiencies: 'Владение',
  savingThrows: 'Спасброски',
  spellHint: 'Выберите заклинание, чтобы прочитать описание.',
  concentration: 'Концентрация',
  none: 'Нет',
  useSlot: (level, remaining, max) => `Потратить ячейку ${level} уровня, осталось ${remaining} из ${max}`,
  restoreSlot: (level) => `Вернуть ячейку ${level} уровня`,
  lvl: (n) => `Ур. ${n}`,
  unleveled: 'Без уровня',
  cantrips: 'Заговоры',
  spellLevel: (n) => `Уровень ${n}`,
  resources: 'Ресурсы',
  manageResources: 'Управление ресурсами',
  useFeature: (name) => `Использовать: ${name}`,
  restoreFeature: (name) => `Восстановить: ${name}`,
  decreaseResource: (name) => `Уменьшить: ${name}`,
  increaseResource: (name) => `Увеличить: ${name}`,
  saving: 'Сохранение…',
  saved: 'Сохранено',
  retrySave: 'Повторить сохранение',
  save: 'Сохранить',
  rules: (mode) => `Правила экипировки: ${mode}`,
  rulesPrefix: 'Правила:',
  attuned: 'Настроено',
  extra: 'Доп.',
  extraSlots: (used, total) => `Дополнительные слоты, занято ${used} из ${total}`,
  equipment: 'Снаряжение',
  empty: 'Пусто',
  attunedMark: ', настроено',
  slotAria: (label, name, attuned) => `${label}: ${name ?? 'Пусто'}${attuned ? ', настроено' : ''}`,
  slotTitle: (label, name) => `${label}: ${name ?? 'Пусто'}`,
  slots: {
    head: 'Голова',
    neck: 'Шея',
    shoulders: 'Плечи',
    cloak: 'Плащ',
    chest: 'Грудь',
    bracers: 'Наручи',
    hands: 'Кисти',
    waist: 'Пояс',
    legs: 'Ноги',
    feet: 'Ступни',
    'main-hand': 'Основная рука',
    'off-hand': 'Вторая рука',
    'ring-1': 'Кольцо 1',
    'ring-2': 'Кольцо 2',
  },
  extraSlot: (n) => `Доп. ${n}`,
  modes: { standard: 'Стандарт', homebrew: 'Хоумбрю', free: 'Свободно' },
  characters: 'Персонажи',
  newCharacter: 'Новый персонаж',
  characterFilterAll: 'Все',
  characterFilterMine: 'Мои',
  characterFilterCompanions: 'Компаньоны',
  characterFilterFavorites: 'Избранные',
  home: 'Главная',
  dice: 'Кубики',
  reference: 'Справочник',
  unavailable: 'Пока недоступно',
  edit: 'Изменить',
  duplicate: 'Копия',
  delete: 'Удалить',
  openCharacter: (name) => `Открыть ${name}`,
  loadFailed: 'Не удалось загрузить персонажей',
  duplicateFailed: 'Не удалось создать копию персонажа.',
  deleteFailed: 'Не удалось удалить персонажа.',
  campaignStorageFailed: 'Не удалось загрузить или сохранить правила кампании. Изменения отключены для сохранности данных; проверьте хранилище браузера и перезагрузите страницу.',
  tryAgain: 'Ещё раз',
  loading: 'Загрузка персонажей…',
  noCharacters: 'Персонажей пока нет',
  noCharactersHint: 'Созданные персонажи сохраняются на этом устройстве и появляются здесь.',
  createCharacter: 'Создать персонажа',
  deleteTitle: (name) => `Удалить ${name}?`,
  deleteHint: 'Персонаж будет навсегда удалён с этого устройства.',
  cancel: 'Отмена',
  deleteCharacter: 'Удалить персонажа',
  hp: 'ХП',
  temporaryHp: 'Временные хиты',
  levelLine: (level, rest) => `Уровень ${level}${rest ? ` ${rest}` : ''}`,
  shortRest: 'Короткий отдых',
  longRest: 'Долгий отдых',
  hitDiceLine: (remaining, level, die) => `Кости хитов: ${remaining}/${level} к${die}`,
  hitDiceToSpend: 'Костей хитов потратить',
  hpRecovery: (n) => `Восстановление хитов: до ${n}`,
  hitDiceSpent: (n) => `Потрачено костей хитов: ${n}`,
  restoredFeatures: 'Восстановленные умения:',
  usesOnlyRest: 'Возвращаются только потраченные использования. HP и ресурсы не меняются.',
  hpRestoredTo: (n) => `Хиты восстановлены до ${n}`,
  tempHpRemoved: 'Временные хиты сняты',
  hitDiceRestored: 'Все потраченные кости хитов восстановлены',
  slotsRestored: 'Ячейки заклинаний восстановлены',
  restFeaturesRestored: 'Умения короткого и долгого отдыха восстановлены',
  deathSavesCleared: 'Спасброски от смерти сброшены',
  takeShortRest: 'Короткий отдых',
  takeLongRest: 'Долгий отдых',
}

export const messages: Record<Locale, Messages> = { en, ru }
