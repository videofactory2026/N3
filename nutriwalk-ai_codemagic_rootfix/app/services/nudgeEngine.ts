import { DailySummary, WeeklySummary, NudgeDecision } from "./types";
import { caloriesToWalk } from "./walkingMath";

export function decideEveningNudge(params: {
  now: Date;
  today: DailySummary;
  weekly: WeeklySummary;
  heightCm: number;
  weightKg: number;
  suppression: { suppressed: boolean; reason: string };
  eveningStartHour?: number;
  eveningEndHour?: number;
  weeklyDeficitGateKcal?: number;
  baseStepsTarget?: number;
  maxWalkMinutes?: number;
}): NudgeDecision {
  const startH = params.eveningStartHour ?? 20;
  const endH = params.eveningEndHour ?? 21;
  const weeklyGate = params.weeklyDeficitGateKcal ?? 500;
  const baseStepsTarget = params.baseStepsTarget ?? 10000;
  const maxWalk = params.maxWalkMinutes ?? 60;

  if (params.suppression.suppressed) return empty(params.suppression.reason, params.today);

  const hour = params.now.getHours();
  if (hour < startH || hour >= endH) return empty("Outside evening nudge window.", params.today);

  if (params.weekly.daysCounted >= 3 && params.weekly.weeklyDeficitKcal >= weeklyGate) {
    return empty("Weekly deficit is strong; no nudge needed.", params.today);
  }

  const caloriesSurplus = Math.round(params.today.caloriesIn - params.today.caloriesTarget);
  if (caloriesSurplus <= 0) return empty("Within calorie goal today.", params.today);

  const targetSteps = params.today.stepsTarget || baseStepsTarget;

  const burnModel = caloriesToWalk(caloriesSurplus, { weightKg: params.weightKg, heightCm: params.heightCm, speedKmh: 6 });
  const dynamicTarget = Math.min(targetSteps + 6000, Math.max(targetSteps, burnModel.steps));
  const stepsShortfall = Math.max(0, dynamicTarget - params.today.steps);

  if (stepsShortfall <= 0) return empty("Steps already sufficient versus dynamic target.", params.today, caloriesSurplus);

  const proportion = burnModel.steps > 0 ? stepsShortfall / burnModel.steps : 1;
  const walkKm = Number((burnModel.km * proportion).toFixed(2));
  const walkMinutes = Math.min(maxWalk, Math.max(10, Math.round(burnModel.minutes * proportion)));

  const message = `You’re about ${caloriesSurplus} kcal over today. Before sleep, aim for ~${stepsShortfall.toLocaleString()} steps (~${walkMinutes} min / ${walkKm} km).`;

  return {
    shouldNudge: true,
    reason: "Calorie surplus + steps shortfall during evening window + weekly gate not met.",
    caloriesSurplus,
    stepsShortfall,
    walkMinutes,
    walkKm,
    suggestedSteps: stepsShortfall,
    message,
  };
}

function empty(reason: string, today: DailySummary, caloriesSurplusOverride?: number): NudgeDecision {
  const caloriesSurplus = caloriesSurplusOverride ?? Math.round(today.caloriesIn - today.caloriesTarget);
  return {
    shouldNudge: false,
    reason,
    caloriesSurplus: Math.max(0, caloriesSurplus),
    stepsShortfall: 0,
    walkMinutes: 0,
    walkKm: 0,
    suggestedSteps: 0,
    message: reason,
  };
}
