import * as ImageManipulator from "expo-image-manipulator";

export type FoodAIItem = {
  label: string;
  confidence: number;
  nutrition?: { kcal: number; protein_g?: number; carbs_g?: number; fat_g?: number };
  source?: "provider" | "usda" | "none";
};

export type AnalyzeResponse = {
  photoId: string;
  provider: string;
  confidence: number;
  items: FoodAIItem[];
  warnings: string[];
  latencyMs: number;
};

async function compress(uri: string): Promise<string> {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: 1024 } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
  );
  return result.uri;
}

export async function analyzeMealPhoto(params: {
  baseUrl: string;
  token: string; // auth token (stubbed as userId in backend starter)
  photoUri: string;
  locale?: string;
}): Promise<AnalyzeResponse> {
  const compressed = await compress(params.photoUri);

  const form = new FormData();
  // React Native fetch supports file object for multipart
  form.append("image", {
    // @ts-ignore
    uri: compressed,
    name: "meal.jpg",
    type: "image/jpeg",
  });
  form.append("locale", params.locale ?? "en");

  const resp = await fetch(`${params.baseUrl}/v1/meals/analyze-upload`, {
    method: "POST",
    headers: {
      // Do NOT set Content-Type manually for multipart; fetch will set boundary
      Authorization: `Bearer ${params.token}`,
    },
    body: form,
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(text || `HTTP ${resp.status}`);
  }

  return (await resp.json()) as AnalyzeResponse;
}
