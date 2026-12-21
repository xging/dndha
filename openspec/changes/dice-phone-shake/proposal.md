# Proposal: Phone Shake-to-Roll (Dice Cup v1)

## Why

On phones and tablets, rolling dice by tapping a button feels less tactile than physically shaking dice in a cup and tossing them onto the table. We want a mobile-first interaction where shaking the device produces a "dice cup" feel (rattle audio, haptics, and visual feedback) and a forward throw (or ending the shake) triggers the 3D roll.

## What Changes

- Add a pure `DeviceMotionEvent` shake-and-throw detector (`phoneShakeDetector.ts`) with iOS permission support (`DeviceMotionEvent.requestPermission()`).
- Add a cup-rattle sound effect (`playCupRattle`) to `diceSoundPlayer.ts` and short haptic pulses (`navigator.vibrate`) during shaking.
- Add a `Shake` (`On` / `Off`) toggle in the Settings modal (`DiceSkinPicker.tsx`) persisted in `SkinPreferences` (`shakeEnabled`, default `false`).
- Show visual "shaking in cup" feedback on the arena while shaking, and trigger `handleRoll()` on throw/release (respecting `rollDisabled`, including when History is open or no dice are selected).

## Out of Scope (v2)

- Replacing `@3d-dice/dice-box` with a custom 3D physics engine for live 3D dice bouncing inside a visible cup or pushing already-landed dice.
