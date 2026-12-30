# D&D 2024 Compact v1.3.7 — Character Sheet Handoff

This package is the current compact data bundle for staged integration into the existing Character Sheet. It is **not certified as a fully source-verified or production-ready rules database**. The original data files are preserved from v1.3.6; this release adds explicit integration guidance and a machine-readable readiness matrix.

## Product boundary

The application is a digital tabletop character sheet and rules reference. It should help players create and manage characters, display rules, calculate ordinary character values when enabled, and track resources. It is not a combat simulator, does not resolve every spell or saving throw automatically, does not control monsters, and does not replace the Dungeon Master.

## Main data files

- `classes.json`, `subclasses.json`, `features.json` — classes and feature references
- `spells.json`, `spell_lists.json` — spell catalog and class lists
- `feats.json`, `species.json`, `backgrounds.json` — character options
- `skills.json` — 18 skill records
- `progression.json`, `resources.json`, `rules.json` — progression and reference rules
- `indexes.json` — entity lookup/reference index
- `manifest.json` — release metadata and readiness status

## Important open items

1. All 321 spell descriptions exist, but the content audit flags descriptions for editorial/source review. In the audit, 21 are placeholder-like, 45 are fragments/very short, 158 have mechanics-fragment wording, and 119 are under 100 characters. Flag categories overlap; do not sum them.
2. All 241 subclass feature descriptions exist, but 64 are flagged for concise-description review and 2 for short-description review. Heading/page matching does not prove semantic accuracy.
3. All 12 classes have proficiency records and skill-choice references. Their records are marked for second-person source review; presence and source-heading matches do not guarantee correctness of every proficiency entry.
4. Equipment is intentionally not included. Do not invent an equipment catalog or assume item data exists.
5. Frontend integration has not been tested. The included reference data and previous QA artifacts are not proof that the application works end-to-end.

## Integration instructions

1. Inspect the existing Character Sheet architecture before changing code. Do not rewrite existing screens or state management.
2. Implement a small data-access layer over these JSON files. Resolve entities by stable `id` and use `indexes.json`; do not key entities by display names.
3. Store character selections as IDs and mutable character state separately from reference data. Do not copy entire reference records into each character save.
4. Keep current UI design and workflows. Add data-backed options to existing creation, spells, features, and progression screens.
5. Make automatic calculations optional and user-overridable. Manual overrides must survive reloads and must not be overwritten by recalculation or data refresh.
6. Display descriptions as supplied, but preserve their `needs_source_review` status in developer/debug metadata. Do not silently present unverified content as officially verified.
7. Do not implement combat simulation, automatic enemy actions, full spell resolution, automatic saving-throw resolution, or DM replacement.
8. Do not implement equipment in this task. Keep an extension point for a future generic Item catalog, where category is optional and item capabilities are independent.
9. Add loading/error handling, schema validation, and tests for ID resolution, character creation options, level-up availability, spell filtering, and manual overrides.
10. Report any missing or malformed data with entity ID and file path. Do not guess missing rules or create duplicate hard-coded data in frontend components.

## Release gate

This package is suitable for **staged integration and UI wiring**, provided open review statuses are respected. It is not a claim that every spell or subclass description has been semantically verified against PHB 2024. Before calling the content complete, review the open items in `INTEGRATION_READINESS.json` and update statuses only after evidence-based checks.
