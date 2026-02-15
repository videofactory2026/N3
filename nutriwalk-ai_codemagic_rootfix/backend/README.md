# NutriWalk AI Backend

Node/Express backend that provides:

- Auth middleware (demo mode by default; JWT mode optional)
- AI provider adapter (LogMeal)
- Meal-photo analysis endpoint (`/v1/meals/analyze-upload`) — mobile posts multipart image
- Optional nutrition normalization via USDA FoodData Central (if `USDA_API_KEY` is configured)

## Setup

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Default port: `8787`

## Environment

Required:
- `LOGMEAL_API_KEY` — LogMeal bearer token
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Optional:
- `USDA_API_KEY` — for nutrition normalization fallback
- `LOGMEAL_BASE_URL` — defaults to `https://api.logmeal.com`
- `SUPABASE_JWT_SECRET` — enable JWT verification (recommended for production)

## API

### POST /v1/meals/analyze-upload
Multipart form-data:
- `image` (file)
- `locale` (string, optional)

Returns:
- `items`: label + confidence + nutrition (kcal/macros) if available
- `source`: provider/usda/none

### POST /v1/meals/analyze
Legacy flow (photoId + storage download). Kept for compatibility.

### POST /v1/meals/normalize
Normalize a list of items (provider output → USDA fallback).

## Notes

- LogMeal segmentation endpoint used: `https://api.logmeal.com/v2/image/segmentation/complete`
- Nutrition is always an estimate. The mobile UI asks the user to confirm portion via multiplier buttons.

