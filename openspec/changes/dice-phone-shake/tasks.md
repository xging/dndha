# Tasks: dice-phone-shake

- [x] 1. Implement `phoneShakeDetector.ts` (pure shake/throw state machine + `DeviceMotionEvent` listener + iOS `requestMotionPermission`) and unit tests (`phoneShakeDetector.test.ts`).
- [x] 2. Add `playCupRattle` to `diceSoundPlayer.ts`.
- [x] 3. Add `shakeEnabled` to `SkinPreferences` (`skinPreferencesStorage.ts`) and `Shake` (`On`/`Off`) toggle to `DiceSkinPicker.tsx` with iOS permission handling.
- [x] 4. Wire shake detector, haptics, cup rattle sound, and visual shaking indicator into `DiceRoller.tsx` and `DiceRoller.css`.
- [x] 5. Run `tsc -b`, `oxlint src`, `vitest run`, `npm run build`, and `openspec validate dice-phone-shake --type change`.
