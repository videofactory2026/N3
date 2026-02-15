export function estimateStepsPerKm(heightCm: number): number {
  const base = 1330;
  const delta = (170 - heightCm) * 6;
  return Math.max(1100, Math.min(1600, Math.round(base + delta)));
}

export function caloriesPerKmWalking(weightKg: number): number {
  return 0.7 * weightKg;
}

export function caloriesToWalk(caloriesToBurn: number, params: { weightKg: number; heightCm: number; speedKmh?: number }) {
  const speed = params.speedKmh ?? 6;
  const perKm = caloriesPerKmWalking(params.weightKg);
  const km = caloriesToBurn <= 0 ? 0 : caloriesToBurn / perKm;
  const minutes = Math.round((km / speed) * 60);
  const spk = estimateStepsPerKm(params.heightCm);
  const steps = Math.round(km * spk);
  return { km: Number(km.toFixed(2)), minutes: Math.max(0, minutes), steps: Math.max(0, steps) };
}
