import { NudgeLog, ISODate } from "./types";
import { addDays } from "./dateUtils";

export function computeSuppressionState(today: ISODate, nudgeLogs: NudgeLog[]) {
  const alreadySentToday = nudgeLogs.some(l => l.date === today && l.type === "evening_steps");
  if (alreadySentToday) return { suppressed: true, reason: "Already sent an evening nudge today." };

  const windowStart = addDays(today, -7);
  const recent = nudgeLogs.filter(l => l.date >= windowStart && l.date <= today && l.type === "evening_steps");
  const ignored = recent.filter(l => l.userAction === "ignored").length;
  if (ignored >= 3) return { suppressed: true, reason: "Suppressed due to >=3 ignored nudges in last 7 days." };

  return { suppressed: false, reason: "Not suppressed." };
}
