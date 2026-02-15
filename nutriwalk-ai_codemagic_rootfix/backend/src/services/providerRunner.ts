import type { FoodAIProvider } from "../providers/types.js";
import { logmealProvider } from "../providers/logmeal.js";
import { mockProvider } from "../providers/mock.js";

const providers: FoodAIProvider[] = [logmealProvider];

export async function runProvider(bytes: Buffer, contentType: string) {
  let best: any = null;
  const warnings: string[] = [];

  for (const p of providers) {
    try {
      const out = await p.analyze(bytes, contentType);
      const candidate = { provider: p.name, ...out };
      if (!best || candidate.confidence > best.confidence) best = candidate;
      if (candidate.confidence >= 0.85) break;
    } catch (e) {
      warnings.push(`${p.name}_failed`);
    }
  }

  if (!best) {
    const out = await mockProvider.analyze(bytes, contentType);
    best = { provider: mockProvider.name, ...out };
    warnings.push("provider_fallback_mock");
  }

  if (best.confidence < 0.7) warnings.push("low_confidence");
  warnings.push("portion_uncertain");

  return { ...best, warnings };
}
