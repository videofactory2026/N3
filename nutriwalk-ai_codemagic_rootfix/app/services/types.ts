export type ISODate = `${number}-${number}-${number}`;

export type NudgeAction = "opened_app" | "dismissed" | "ignored" | "completed_steps" | "unknown";

export interface DailySummary {
  date: ISODate;
  caloriesIn: number;
  caloriesTarget: number;
  steps: number;
  stepsTarget: number;
  weightKg?: number;
}

export interface WeeklySummary {
  weekStart: ISODate;
  weekEnd: ISODate;
  totalCaloriesIn: number;
  totalCaloriesTarget: number;
  weeklyDeficitKcal: number;
  avgSteps: number;
  daysCounted: number;
}

export interface NudgeDecision {
  shouldNudge: boolean;
  reason: string;
  caloriesSurplus: number;
  stepsShortfall: number;
  walkMinutes: number;
  walkKm: number;
  suggestedSteps: number;
  message: string;
}

export interface NudgeLog {
  id: string;
  createdAt: number;
  date: ISODate;
  type: "evening_steps";
  decision: NudgeDecision;
  userAction: NudgeAction;
}
