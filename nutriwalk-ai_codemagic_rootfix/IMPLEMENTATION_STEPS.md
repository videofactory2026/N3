# NutriWalk AI — Final Launch Bundle (Expo prebuild + Health Connect + Smart Nudges + AI)

This bundle contains:
- `app/` — Expo React Native app (requires **dev build** for Health Connect)
- `backend/` — Node/Express API (AI meal recognition + USDA fallback)

## 1) Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Backend runs on: `http://localhost:8787`

### Required env
- `LOGMEAL_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Optional:
- `USDA_API_KEY` (nutrition normalization fallback)
- `SUPABASE_JWT_SECRET` (recommended production auth)

## 2) App

### Configure API URL
Set at build time:

```bash
export EXPO_PUBLIC_API_BASE_URL="http://10.0.2.2:8787"   # Android emulator
export EXPO_PUBLIC_DEMO_TOKEN="demo-user"               # demo auth token
```

### Install and run
```bash
cd app
npm install
```

### Health Connect requires prebuild + dev client
```bash
npx expo prebuild --clean
eas build --profile development --platform android
npx expo start --dev-client
```

## Background tasks
- Step sync (Android Health Connect) polls every ~30 min (OS-controlled)
- Evening nudge task runs every ~30 min and triggers only during 8–9 PM window

## Production checklist
- Replace demo auth with JWT (set `SUPABASE_JWT_SECRET` and send real access tokens)
- Host backend and set `EXPO_PUBLIC_API_BASE_URL` to production URL
- Add privacy policy + consent screen (camera/health/notifications)
- App Store/Play Store assets + release build via EAS

