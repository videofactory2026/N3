# Expo prebuild + Health Connect (Android)

Health Connect uses native code, so **Expo Go will not work**.

## 1) Install deps
```bash
cd app
npm install
```

## 2) Prebuild native projects
```bash
npx expo prebuild --clean
```

## 3) Create an EAS development build (recommended)
```bash
eas build --profile development --platform android
```

## 4) Run on device/emulator
Use the dev build to open the project. Health Connect permissions will be requested on first run.

## Notes
- Health Connect requires **minSdk 26** and on Android 14+ it can be part of the framework.
- Aggregation is used to avoid double counting across multiple sources.
