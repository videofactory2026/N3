/**
 * USDA FoodData Central integration (optional).
 * Docs: https://fdc.nal.usda.gov/api-guide.html
 *
 * This service is used to normalize calories/macros when AI provider does not
 * supply nutrition, or to improve consistency.
 *
 * Requires env: USDA_API_KEY
 */

export type UsdaFoodMatch = {
  fdcId: number;
  description: string;
  score: number;
};

export type UsdaNutrients = {
  kcal?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
};

const cache = new Map<string, { nutrients: UsdaNutrients; ts: number }>();
const TTL_MS = 14 * 24 * 60 * 60 * 1000;

function getKey(query: string, locale: string) {
  return `${locale}:${query}`.toLowerCase().trim();
}

export async function searchUsdaBestMatch(query: string, locale = "en"): Promise<UsdaFoodMatch | null> {
  const apiKey = process.env.USDA_API_KEY;
  if (!apiKey) return null;

  const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("query", query);
  url.searchParams.set("pageSize", "5");

  const resp = await fetch(url.toString(), { method: "GET" });
  if (!resp.ok) return null;
  const data: any = await resp.json();

  const foods: any[] = data?.foods ?? [];
  if (!foods.length) return null;

  // Use the USDA-provided score if present, else naive.
  const best = foods
    .map((f) => ({
      fdcId: Number(f.fdcId),
      description: String(f.description ?? ""),
      score: Number(f.score ?? 0.5),
    }))
    .sort((a, b) => b.score - a.score)[0];

  return best ?? null;
}

export async function getUsdaNutrients(fdcId: number): Promise<UsdaNutrients | null> {
  const apiKey = process.env.USDA_API_KEY;
  if (!apiKey) return null;

  const url = new URL(`https://api.nal.usda.gov/fdc/v1/food/${fdcId}`);
  url.searchParams.set("api_key", apiKey);

  const resp = await fetch(url.toString(), { method: "GET" });
  if (!resp.ok) return null;
  const data: any = await resp.json();

  // Nutrients are in foodNutrients with nutrient.name or nutrientNumber
  // We map common macros.
  const nutrients: any[] = data?.foodNutrients ?? [];

  const out: UsdaNutrients = {};
  for (const n of nutrients) {
    const name = String(n?.nutrient?.name ?? "").toLowerCase();
    const num = String(n?.nutrient?.number ?? "");
    const value = Number(n?.amount ?? NaN);
    if (!Number.isFinite(value)) continue;

    // Energy: kcal, nutrient number 208 is often kcal.
    if (name.includes("energy") && (name.includes("kcal") || num === "208")) out.kcal = value;
    if (name.includes("protein") || num === "203") out.protein_g = value;
    if (name.includes("carbohydrate") || name.includes("carb") || num === "205") out.carbs_g = value;
    if (name.includes("total lipid") || name.includes("fat") || num === "204") out.fat_g = value;
  }

  return out;
}

export async function normalizeLabelWithUsda(label: string, locale = "en"): Promise<UsdaNutrients | null> {
  const k = getKey(label, locale);
  const hit = cache.get(k);
  const now = Date.now();
  if (hit && now - hit.ts < TTL_MS) return hit.nutrients;

  const match = await searchUsdaBestMatch(label, locale);
  if (!match) return null;

  const nutrients = await getUsdaNutrients(match.fdcId);
  if (!nutrients) return null;

  cache.set(k, { nutrients, ts: now });
  return nutrients;
}
