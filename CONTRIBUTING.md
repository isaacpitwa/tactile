# Contributing to Tactile

Thanks for helping. Components, fixes, docs and app improvements are all welcome.

## Before you start

- **Small fix?** Open a pull request.
- **New component?** Open a [component proposal](https://github.com/isaacpitwa/tactile/issues/new?template=component-proposal.yml) first. A component has to ship on Compose, React Native and Flutter at once, so agreeing on the API early saves a lot of work.

## Setup

You need Node 22.18 or newer. For platform work you also need the toolchain for that platform: JDK 21 and the Android SDK (Compose), Flutter stable (Flutter), or nothing extra (React Native type checks).

```bash
npm install
npm run build        # tokens -> registry -> sync into platforms/ and apps/
npm run check        # tokens, registry, parity, types, unit tests
```

`npm run sync` copies every component into the platform packages through the same code path as `tactile add`. The synced folders are not committed: edit components in `components/`, never in `platforms/`.

## Adding a component

1. Write `components/<category>/<slug>/component.yaml`: props with types, defaults and docs, events, states, motion roles, haptics and accessibility.
2. Write the three implementations beside it: `<Name>.kt`, `<Name>.tsx`, `<name>.dart`. Read motion, color, shape and type only from the tokens. Use the spec's parameter names and defaults exactly; `npm run spec:check` fails otherwise.
3. Add one usage example per platform in `examples/`. They're compiled by each platform's build and shown on the website.
4. Write `README.mdx`: when to use it, behaviour, accessibility, do and don't, platform notes.
5. Add tests in each platform package, covering the gesture, cancellation, the disabled state, screen-reader activation and reduced motion.
6. Add a demo to each catalog app: `apps/flutter-catalog/lib/demos.dart`, `apps/android-catalog/.../Demos.kt`, `apps/rn-catalog/src/demos.tsx`. Each catalog has a test that fails if a component has no demo.
7. Add a line under Unreleased in `CHANGELOG.md`.

## Rules

- Dependencies: Compose uses AndroidX only; React Native uses Reanimated and worklets (plus optional `expo-haptics`); Flutter uses the SDK only, with no Material or Cupertino imports in components.
- Motion follows the finger: drags set position directly, and only releases animate, with a token role.
- Reduced motion swaps springs for short fades or instant changes.
- A gesture-only interaction also works from one accessibility action.
- Support RTL, font scaling, and light and dark themes.

## Releasing

Every platform shares one version number.

1. Move the Unreleased notes in `CHANGELOG.md` under a new `## [x.y.z] - YYYY-MM-DD` heading.
2. `npm run version:set -- x.y.z` writes the version into every package.
3. Commit, then tag and push:

   ```bash
   git tag -a vx.y.z -m "Tactile x.y.z"
   git push origin main vx.y.z
   ```

The Release workflow checks that the tag, every package and the changelog agree, runs all checks, and publishes a GitHub release with the registry, the CLI, the React Native package, the Flutter package, the Android library (AAR) and the Android catalog APK. A tag with a hyphen (`v0.2.0-beta.1`) is published as a prerelease.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `ci:`.
