import type { FoodAIProvider } from "./types.js";

/**
 * LogMeal provider adapter.
 *
 * IMPORTANT:
 * - Different LogMeal endpoints/plans may return slightly different JSON shapes.
 * - This adapter is written to be resilient: it tries multiple common fields.
 * - If nutrition is missing, the backend normalizer can fill using USDA.
 */
export const logmealProvider: FoodAIProvider = {
  name: "logmeal",
  async analyze(imageBytes: Buffer, contentType: string) {
    const apiKey = process.env.LOGMEAL_API_KEY;
    if (!apiKey) throw new Error("Missing LOGMEAL_API_KEY");

    const base = (process.env.LOGMEAL_BASE_URL || "https://api.logmeal.com").replace(/\/$/, "");
    const url = `${base}/v2/image/segmentation/complete`;

    const form = new FormData();
    const blob = new Blob([imageBytes], { type: contentType });
    form.append("image", blob, "meal.jpg");

    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 5000);

    const resp = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: controller.signal,
    }).finally(() => clearTimeout(t));

    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`LogMeal error: ${resp.status} ${txt}`);
    }

    const raw: any = await resp.json();

    const candidates = extractCandidates(raw).slice(0, 12);

    const items = candidates.map((r: any, idx: number) => {
      const label =
        String(r?.name ?? r?.label ?? r?.food_name ?? r?.foodName ?? r?.display_name ?? r?.description ?? "").trim() ||
        `Item ${idx + 1}`;

      const conf = Number(r?.confidence ?? r?.prob ?? r?.score ?? raw?.confidence ?? 0.7);

      const nutritionRaw = r?.nutrition ?? r?.nutrients ?? r?.macros ?? null;

      const nutrition =
        nutritionRaw && (nutritionRaw.calories || nutritionRaw.kcal || nutritionRaw.energy || nutritionRaw.energy_kcal)
          ? {
              kcal: Number(nutritionRaw.calories ?? nutritionRaw.kcal ?? nutritionRaw.energy_kcal ?? nutritionRaw.energy ?? 0),
              protein_g: numberOrUndef(nutritionRaw.protein ?? nutritionRaw.protein_g),
              carbs_g: numberOrUndef(nutritionRaw.carbs ?? nutritionRaw.carbohydrates ?? nutritionRaw.carbs_g),
              fat_g: numberOrUndef(nutritionRaw.fat ?? nutritionRaw.fat_g ?? nutritionRaw.total_fat),
            }
          : undefined;

      // Portion is uncertain without a dedicated portion endpoint.
      const portion = { type: "unknown" as const };

      return {
        label,
        confidence: Number.isFinite(conf) ? conf : 0.7,
        portion,
        nutrition,
      };
    });

    const confidence = items.length ? Math.max(...items.map((i) => i.confidence)) : 0.5;
    return { confidence, items, raw };
  },
};

function numberOrUndef(v: any): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function extractCandidates(raw: any): any[] {
  // Try common shapes
  const direct =
    raw?.recognition_results ??
    raw?.food_results ??
    raw?.results ??
    raw?.foods ??
    raw?.predictions ??
    raw?.items ??
    null;

  if (Array.isArray(direct)) return direct;

  // Nested segmentation results
  const seg = raw?.segmentation_results ?? raw?.segmentation ?? raw?.result ?? null;
  if (seg) {
    const nested =
      seg?.recognition_results ??
      seg?.food_results ??
      seg?.results ??
      seg?.foods ??
      seg?.predictions ??
      seg?.items ??
      null;
    if (Array.isArray(nested)) return nested;
  }

  // Sometimes providers return an object with a key holding an array
  if (direct && typeof direct === "object") {
    const arrKey = Object.keys(direct).find((k) => Array.isArray((direct as any)[k]));
    if (arrKey) return (direct as any)[arrKey];
  }

  return [];
}
