export interface FoodAIProvider {
  name: string;
  analyze(
    imageBytes: Buffer,
    contentType: string
  ): Promise<{
    confidence: number;
    items: Array<{
      label: string;
      confidence: number;
      portion?: { type: "piece" | "grams" | "cup" | "unknown"; quantity?: number; grams?: number };
      nutrition?: { kcal: number; protein_g?: number; carbs_g?: number; fat_g?: number };
    }>;
    raw: any;
  }>;
}
