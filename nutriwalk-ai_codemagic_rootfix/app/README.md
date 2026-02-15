# NutriWalk AI (NutriWalk AI)

This repository contains:

- `app/` — Expo React Native app (Expo **prebuild** required for Health Connect)
- `backend/` — Node/Express API for meal-photo AI recognition + normalization

## What’s implemented (PRD v1 MVP)

- AI meal recognition (photo → items → calories) via backend provider adapter (LogMeal) + USDA normalization fallback
- Daily meals logging + manual edit
- Daily weight tracking
- Step tracking:
  - Android: Health Connect aggregated daily steps
  - Fallback: Expo Pedometer (best-effort)
- Calorie → walk conversion
- Smart Nudges (8–9 PM) + weekly intelligence gating
- Adaptive learning (Phase 1):
  - Adaptive step target (based on last 7 days)
  - Nudge tone adapts when nudges are often ignored
  - Records “opened_app” when user taps a nudge
- Local encryption at rest:
  - AES-encrypted JSON blobs stored in AsyncStorage
  - Key stored in SecureStore

---

## App setup

### 1) Install deps
```bash
cd app
npm install
```

### 2) Configure environment

Set your backend URL at build time:

- Android emulator default: `http://10.0.2.2:8787`
- iOS simulator: `http://localhost:8787`
- Physical device: `http://<YOUR_LAN_IP>:8787` or your hosted API URL

Example:
```bash
export EXPO_PUBLIC_API_BASE_URL="http://10.0.2.2:8787"
export EXPO_PUBLIC_DEMO_TOKEN="demo-user"
```

### 3) Health Connect requires a Dev Build (not Expo Go)

Health Connect is a native module. Expo Go will **not** work.

```bash
npx expo prebuild --clean
eas build --profile development --platform android
```

Then install the dev build on your device/emulator and run:
```bash
npx expo start --dev-client
```

---

## Backend setup

```bash
cd backend
cp .env.example .env
# Fill: LOGMEAL_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
# Optional: USDA_API_KEY, LOGMEAL_BASE_URL
npm install
npm run dev
```

Backend runs on port `8787` by default.

---

## Production launch notes

Before app-store release, you should:
- Replace demo auth with real JWT auth (Supabase Auth or your IdP)
- Host the backend (Fly.io / Render / Railway / Cloud Run)
- Add privacy policy + consent screens
- Add analytics/telemetry (optional, privacy-respecting)

