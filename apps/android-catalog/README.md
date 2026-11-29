# Tactile catalog (Android, Compose)

Every Tactile component, live, in a Compose app. It is built from the Gradle project in `platforms/android`.

```bash
npm run build                 # from the repo root: syncs the library and the component list
cd platforms/android
./gradlew :catalog:installDebug
```

Each release attaches the APK, so you can install it without building.
