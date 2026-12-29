# Universal character abilities: model and migration

## Model

| Concern | Where it lives |
| --- | --- |
| Shared item data and type-specific properties | `GameItemDefinition` (`domain/gameContent.ts`) |
| Game system content and recovery events | `GameRulesPreset`; D&D 2024 is `compendium/dnd2024Preset.ts` |
| Per-character state (uses, cooldown, prepared) | `CharacterElement` in `CharacterRecord.elements` |
| Catalog and usage operations | `domain/characterElements.ts` |
| Player-authored items reusable across characters | `services/elementLibrary.ts` (`localStorage`) |

Every usage mechanic (limit, resource cost, cooldown, condition, manual
tracking, recovery event) is optional. Resource costs are matched to the
character's resources by name, ignoring case.

## Existing characters

- `elements` is an optional field. The schema version and IndexedDB version are
  unchanged, and opening an old record does not rewrite it.
- Ready-made spells, skills, and features stay in `spells`, `skills`, and
  `features`, so D&D rules, rests, and preparation keep working.
- Older custom spells and abilities appear in the catalog as they are. One moves
  into `elements` only when the player edits and saves it; spent uses and the
  prepared flag are carried over.
- Removing a custom item keeps it in the personal library. Deleting it removes
  it from the library and the open character only.

## Limitations

- The personal library is local to the device. A character keeps its own copy of
  each custom item and takes a newer library version (by the optional
  `updatedAt`) when it is opened.
- D&D 2024 is the only preset. A Free character can turn its ready-made content
  off (optional `contentPreset: 'none'`); this only changes what the catalog
  offers, and items the character already has stay.
- Rest for a Free character only returns spent uses; HP and resources do not
  change. Rest events still come from the D&D 2024 preset.
- Only the catalog, usage tracking, and resources are system-independent. Core
  attributes, classes, species, spell slots, level-up, and the character creator
  still use D&D structures. Separating them is a further migration.
