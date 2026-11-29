# Changelog

All notable changes to Tactile. Each release covers every platform at once: Compose, React Native and Flutter share one version number.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/). Releases are cut by pushing a `v*` tag; see [CONTRIBUTING.md](CONTRIBUTING.md#releasing).

## [Unreleased]

## [0.1.0-alpha.1] - 2026-11-29

First preview: the pipeline end to end, with one component.

### Added

- `HoldButton` for Jetpack Compose, React Native and Flutter: press and hold to confirm, with a linear fill, spring-back on early release, a success haptic and pop, screen-reader activation, reduced motion and RTL support.
- Design tokens (`tokens/tactile.tokens.json`) generated into Kotlin, TypeScript and Dart: springs by duration and bounce, color (light and dark), shape, type and haptics.
- `tactile` CLI: `init`, `add` and `list`, which copies components into a project and moves Kotlin files into the app's package.
- Static registry, served from GitHub Pages at `/r/`.
- Parity checker (`npm run spec:check`): fails when any platform's parameters, required fields or defaults drift from the component's spec.
- Catalog apps: Compose (Android), Expo (React Native) and Flutter (Android, iOS and web).
- Documentation site on GitHub Pages, with a live preview of each component from the Flutter web build.
- CI for tooling and each platform, a Pages deployment, and a release workflow that publishes the registry, the CLI, the React Native package, the Flutter package, the Android library and the Android catalog APK.

[Unreleased]: https://github.com/isaacpitwa/tactile/compare/v0.1.0-alpha.1...HEAD
[0.1.0-alpha.1]: https://github.com/isaacpitwa/tactile/releases/tag/v0.1.0-alpha.1
