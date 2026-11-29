# Tactile

Designed, animated mobile components for **Jetpack Compose, React Native and Flutter**: the same API, look and motion on all three.

Copy a component into your app and own it, or depend on the package for your platform. Every component is one source file per platform, written from one spec, and is checked for parity in CI.

> Status: v0.1 scaffold. One component (`HoldButton`) runs end to end through tokens, spec, registry, CLI and all three platforms. "Tactile" is a working name; see the architecture doc for open decisions.

## Install a component

```bash
npx tactile init          # detects Compose (settings.gradle), React Native (package.json) or Flutter (pubspec.yaml)
npx tactile add hold-button
npx tactile list
```

`init` writes `tactile.json` with the target folder (and, for Compose, your app's package). `add` copies the component and the shared token file, rewrites Kotlin packages to live under your app, and tells you which React Native dependencies to install. Files you have edited are never overwritten unless you pass `--overwrite`.

## How it fits together

```
tokens/tactile.tokens.json        one source of motion, color, shape, type, haptics
        │  npm run tokens
        ▼
generated/tokens/                 TactileTokens.kt · tokens.ts · tokens.dart
components/<category>/<slug>/     component.yaml (spec) + HoldButton.kt · HoldButton.tsx · hold_button.dart + examples/
        │  npm run registry
        ▼
registry/                         index.json · tokens.json · <slug>.json   (served statically; read by the CLI)
        │  npm run sync  (same install path as `tactile add`)
        ▼
platforms/android  platforms/react-native  platforms/flutter   (library packages, tests, CI)
```

| Path | What it holds |
| --- | --- |
| `tokens/` | The design tokens. Springs are stored as duration + bounce and converted to stiffness and damping per platform. |
| `components/` | **Source of truth.** One folder per component: spec, three implementations, examples, notes. |
| `generated/` | Token files generated from `tokens/`. Committed; CI fails if stale. |
| `registry/` | Generated registry JSON. Committed; CI fails if stale. |
| `tooling/cli` | The `tactile` CLI (`init`, `add`, `list`). |
| `tooling/codegen` | Token generator, registry builder, `sync`. |
| `tooling/spec-check` | Parity checker: every platform's public API must match `component.yaml` (names, required/optional, defaults). |
| `platforms/*` | Library packages and tests. Their `src` folders are synced from `components/` and not committed. |

## Commands

```bash
npm install
npm run build        # tokens -> registry -> sync into the three platform packages
npm run check        # tokens:check, registry:check, spec:check, typecheck, unit tests

# Platforms (after npm run build)
(cd platforms/react-native && npm install --ignore-scripts && npm run typecheck)
(cd platforms/android && ./gradlew :tactile:testDebugUnitTest :tactile:assembleRelease)
(cd platforms/flutter && flutter analyze && flutter test)
```

## Adding a component

1. Create `components/<category>/<slug>/component.yaml`: props with types, defaults and docs; events; states; motion roles; haptics; accessibility; one entry per platform.
2. Write the three implementations. Read motion, color, shape and type only from the token file; use the same parameter names and defaults as the spec.
3. Add one usage example per platform in `examples/`. They are compiled on every platform build.
4. Add tests in each platform package: hold/drag behaviour, cancellation, disabled state, screen reader activation, reduced motion.
5. Run `npm run build && npm run check`, then the three platform commands above.

A component ships only when all three platforms pass.

## Rules for every component

- Dependencies: Compose uses AndroidX only; React Native uses Reanimated and worklets (plus optional `expo-haptics`); Flutter uses the SDK only.
- Motion follows the finger: drags set position directly; only releases animate, using a token role.
- Reduced motion swaps springs for short fades or instant changes.
- Screen readers get a direct path: a gesture-only interaction must also work from one accessibility action.
- RTL, font scaling, light and dark themes are supported.

## Licence

Not chosen yet (see the architecture doc's open decisions). All code here is original to this project.
