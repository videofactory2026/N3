import type { FoodAIProvider } from "./types.js";

export const mockProvider: FoodAIProvider = {
  name: "mock",
  async analyze() {
    return {
      confidence: 0.5,
      items: [
        {
          label: "Unknown meal (manual confirmation required)",
          confidence: 0.5,
          portion: { type: "unknown" },
          nutrition: { kcal: 500, protein_g: 20, carbs_g: 50, fat_g: 20 },
        },
      ],
      raw: {},
    };
  },
};
