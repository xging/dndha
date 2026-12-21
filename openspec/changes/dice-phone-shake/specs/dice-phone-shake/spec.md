# dice-phone-shake Specification

## Purpose

Provide a tactile "dice cup" mobile/tablet interaction on top of `@3d-dice/dice-box`: shaking the phone rattles the selected dice with sound, haptics, and visual feedback, and throwing or releasing triggers the 3D roll.

## ADDED Requirements

### Requirement: Shake-and-throw detection

The system SHALL detect phone shaking and throw gestures from `DeviceMotionEvent` acceleration samples without blocking desktop browsers where motion sensors are unavailable.

#### Scenario: Shaking produces rattle feedback and throw triggers a roll
- **WHEN** `shakeEnabled` is `true`, dice are selected, rolling is allowed, and acceleration exceeds the shake threshold repeatedly
- **THEN** the detector enters the `shaking` state, emits throttled shake ticks (sound + haptics + visual indicator), and triggers a roll when a throw impulse is detected or after a brief pause following shaking

#### Scenario: Shake is ignored when rolling is disabled
- **WHEN** no dice are selected, a roll is already in progress, or the History panel is open
- **THEN** shaking does not trigger rattle feedback or start a roll

### Requirement: Settings toggle and iOS permission flow

The system SHALL expose a `Shake` (`On` / `Off`) setting in the Settings modal and persist it in skin preferences.

#### Scenario: Enabling shake on iOS requests motion permission
- **WHEN** the user taps `On` for `Shake` on a browser that exposes `DeviceMotionEvent.requestPermission`
- **THEN** the app requests permission inside the click gesture, enables shake if granted, or displays an error and keeps shake off if denied
