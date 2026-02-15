import { normalizeLabelWithUsda } from "./usda.js";

export type NormalizedItem = {
  label: string;
  confidence: number;
  portion?: { type: "piece" | "grams" | "cup" | "unknown"; quantity?: number; grams?: number };
  nutrition?: { kcal: number; protein_g?: number; carbs_g?: number; fat_g?: number };
  source: "provider" | "usda" | "none";
};

/**
 * Normalize provider items:
 * - If provider has kcal, keep it (source=provider)
 * - Else, try USDA (source=usda)
 * - Else, source=none
 */
export async function normalizeItems(items: Array<any>, locale = "en"): Promise<NormalizedItem[]> {
  const out: NormalizedItem[] = [];
  for (const it of items) {
    const label = String(it.label ?? it.name ?? "").trim() || "Unknown item";
    const confidence = Number(it.confidence ?? 0.5);
    const portion = it.portion;

    const providerNutrition = it.nutrition && Number.isFinite(Number(it.nutrition.kcal))
      ? {
          kcal: Number(it.nutrition.kcal),
          protein_g: it.nutrition.protein_g != null ? Number(it.nutrition.protein_g) : undefined,
          carbs_g: it.nutrition.carbs_g != null ? Number(it.nutrition.carbs_g) : undefined,
          fat_g: it.nutrition.fat_g != null ? Number(it.nutrition.fat_g) : undefined,
        }
      : null;

    if (providerNutrition && providerNutrition.kcal > 0) {
      out.push({ label, confidence, portion, nutrition: providerNutrition, source: "provider" });
      continue;
    }

    const usda = await normalizeLabelWithUsda(label, locale);
    if (usda?.kcal && usda.kcal > 0) {
      out.push({
        label,
        confidence,
        portion,
        nutrition: {
          kcal: Number(usda.kcal),
          protein_g: usda.protein_g,
          carbs_g: usda.carbs_g,
          fat_g: usda.fat_g,
        },
        source: "usda",
      });
      continue;
    }

    out.push({ label, confidence, portion, source: "none" });
  }
  return out;
}
