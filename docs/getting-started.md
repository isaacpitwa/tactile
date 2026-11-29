# Getting started

Tactile components are source files you copy into your app and own. Nothing to link, and no runtime to keep in step with: if you want to change a component, edit the file.

## 1. Set up your project

Run this at the root of your app:

```bash
npx tactile init
```

The CLI reads your project to decide where components go:

| Project | Detected by | Components go to |
| --- | --- | --- |
| Jetpack Compose | `settings.gradle(.kts)` | `app/src/main/kotlin/<your package>/tactile` |
| React Native | `react-native` in `package.json` | `src/tactile` |
| Flutter | `pubspec.yaml` | `lib/tactile` |

It writes `tactile.json`, which you can edit or commit. Pass `--platform`, `--dir` or `--package` to choose for yourself.

## 2. Add a component

```bash
npx tactile add hold-button
```

This copies the component and `tokens` (the shared motion, color, shape and type values) into your project. Kotlin files are moved into your app's package. Run it again later and files you changed are left alone, unless you pass `--overwrite`.

## 3. Install what React Native needs

React Native components use Reanimated 4 and react-native-worklets. The CLI lists anything missing; on Expo:

```bash
npx expo install react-native-reanimated react-native-worklets expo-haptics
```

`expo-haptics` is optional. Without it, components skip haptics. Compose and Flutter components need nothing beyond the SDK.

## 4. Use it

Compose:

```kotlin
HoldButton(label = "Hold to delete account", onConfirm = { viewModel.deleteAccount() })
```

React Native:

```tsx
<HoldButton label="Hold to delete account" onConfirm={deleteAccount} />
```

Flutter:

```dart
HoldButton(label: 'Hold to delete account', onConfirm: deleteAccount)
```

The parameters are the same on all three platforms. Each component page lists them, with their defaults.

## Prefer a dependency?

Every release also ships packages built from the same source: an Android library (AAR), an npm package for React Native and a Flutter package. See the [releases](https://github.com/isaacpitwa/tactile/releases).

## Theming

Components read colors from `tokens` and follow the system light or dark setting. To use your brand colors, edit the values in the installed tokens file, or change `tokens/tactile.tokens.json` in a fork and rebuild.

## Accessibility

Every component works with TalkBack and VoiceOver, follows the system's reduced motion setting, scales with the user's font size and supports right-to-left layouts. Gesture-only interactions always have a single accessibility action as well: a screen reader user confirms a HoldButton with one double tap.
