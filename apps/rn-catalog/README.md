# Tactile catalog (React Native)

Every Tactile component, live, in an Expo app built on `platforms/react-native`.

```bash
npm run build                 # from the repo root: syncs the package and the component list
cd apps/rn-catalog
npm install
npx expo run:android          # or run:ios; Reanimated needs a development build
```

`metro.config.js` resolves `@tactile/react-native` to the package source in this repo, so edits to components show up without publishing.
