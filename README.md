<div align="center">

# Tactile

**Designed, animated mobile components for Jetpack Compose, React Native and Flutter, with the same API, look and motion on all three.**

[Website](https://isaacpitwa.github.io/tactile/) · [Components](https://isaacpitwa.github.io/tactile/components/) · [Getting started](https://isaacpitwa.github.io/tactile/docs/) · [Live catalog](https://isaacpitwa.github.io/tactile/preview/) · [Releases](https://github.com/isaacpitwa/tactile/releases)

[![Tooling](https://github.com/isaacpitwa/tactile/actions/workflows/tooling.yml/badge.svg)](https://github.com/isaacpitwa/tactile/actions/workflows/tooling.yml)
[![Android](https://github.com/isaacpitwa/tactile/actions/workflows/android.yml/badge.svg)](https://github.com/isaacpitwa/tactile/actions/workflows/android.yml)
[![React Native](https://github.com/isaacpitwa/tactile/actions/workflows/react-native.yml/badge.svg)](https://github.com/isaacpitwa/tactile/actions/workflows/react-native.yml)
[![Flutter](https://github.com/isaacpitwa/tactile/actions/workflows/flutter.yml/badge.svg)](https://github.com/isaacpitwa/tactile/actions/workflows/flutter.yml)
[![Website](https://github.com/isaacpitwa/tactile/actions/workflows/pages.yml/badge.svg)](https://github.com/isaacpitwa/tactile/actions/workflows/pages.yml)

</div>

Tactile is a library of designed interactions (hold-to-confirm buttons, swipe decks, scrubbable charts), not primitives. Copy a component into your app and own the code, or depend on the package for your platform. Haptics, reduced motion, screen readers, RTL and dark mode are already handled.

> **Status: 0.1.0-alpha.1.** The whole pipeline works end to end with the first component, [HoldButton](https://isaacpitwa.github.io/tactile/components/hold-button/). Eleven more are planned for 0.1.

## Quick start

```bash
npx tactile init              # detects Compose, React Native or Flutter
npx tactile add hold-button
```

```kotlin
HoldButton(label = "Hold to delete account", onConfirm = { viewModel.deleteAccount() })   // Compose
```

```tsx
<HoldButton label="Hold to delete account" onConfirm={deleteAccount} />                    // React Native
```

```dart
HoldButton(label: 'Hold to delete account', onConfirm: deleteAccount)                     // Flutter
```

The [getting started guide](https://isaacpitwa.github.io/tactile/docs/) covers setup, React Native dependencies and theming. Prefer a dependency? Every [release](https://github.com/isaacpitwa/tactile/releases) ships an Android library (AAR), an npm package for React Native and a Flutter package, built from the same source.

## Catalog apps

| App | Runs on | Get it |
| --- | --- | --- |
| [Compose catalog](apps/android-catalog) | Android | APK on each [release](https://github.com/isaacpitwa/tactile/releases) |
| [React Native catalog](apps/rn-catalog) | Android, iOS (Expo) | Build from source |
| [Flutter catalog](apps/flutter-catalog) | Android, iOS, web | [Open in your browser](https://isaacpitwa.github.io/tactile/preview/) |

## How it works

```
tokens/tactile.tokens.json        motion, color, shape, type, haptics
        │  npm run tokens
        ▼
generated/tokens/                 TactileTokens.kt · tokens.ts · tokens.dart
components/<category>/<slug>/     component.yaml (the spec) + .kt · .tsx · .dart + examples/
        │  npm run registry
        ▼
registry/                         served at isaacpitwa.github.io/tactile/r/, read by the CLI
        │  npm run sync           (the same install path as `tactile add`)
        ▼
platforms/{android,react-native,flutter}     library packages and tests
apps/{android-catalog,rn-catalog,flutter-catalog}   demo apps
site/                             the website, deployed to GitHub Pages
```

Every component has one spec and three implementations. `npm run spec:check` fails if any platform's parameters, required fields or defaults drift from the spec, and a component ships only when all three platforms pass.

| Path | What it holds |
| --- | --- |
| `tokens/` | Design tokens. Springs are stored as duration and bounce, and converted to stiffness and damping for each platform. |
| `components/` | **Source of truth.** One folder per component: spec, implementations, examples, notes. |
| `generated/`, `registry/` | Generated from the above and committed; CI fails if they are stale. |
| `tooling/` | The `tactile` CLI, code generators, parity checker and release scripts. |
| `platforms/` | The Compose library, React Native package and Flutter package, with their tests. |
| `apps/` | Catalog apps for each platform. |
| `site/` | The website generator. |

## Development

```bash
npm install
npm run build        # tokens -> registry -> sync into platforms/ and apps/
npm run check        # tokens, registry, parity, types, unit tests
npm run site         # website -> site/dist

(cd platforms/react-native && npm install --ignore-scripts && npm run typecheck)
(cd platforms/android && ./gradlew :tactile:testDebugUnitTest :catalog:assembleDebug)
(cd platforms/flutter && flutter test) && (cd apps/flutter-catalog && flutter test)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for adding a component and cutting a release, and [CHANGELOG.md](CHANGELOG.md) for what changed.

## Licence

Not chosen yet. All code in this repository is original to Tactile.
