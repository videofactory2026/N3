import { DailySummary, WeeklySummary, ISODate } from "./types";
import { addDays, getWeekStart } from "./dateUtils";

export function computeWeeklySummary(allDaily: DailySummary[], today: ISODate, weekStartsOn: 0|1 = 1): WeeklySummary {
  const weekStart = getWeekStart(today, weekStartsOn);
  const weekEnd = addDays(weekStart, 6);
  const inWeek = allDaily.filter(d => d.date >= weekStart && d.date <= weekEnd);

  const totalIn = inWeek.reduce((s,d)=>s+d.caloriesIn,0);
  const totalTarget = inWeek.reduce((s,d)=>s+d.caloriesTarget,0);
  const avgSteps = inWeek.length ? inWeek.reduce((s,d)=>s+d.steps,0)/inWeek.length : 0;

  return {
    weekStart,
    weekEnd,
    totalCaloriesIn: Math.round(totalIn),
    totalCaloriesTarget: Math.round(totalTarget),
    weeklyDeficitKcal: Math.round(totalTarget - totalIn),
    avgSteps: Math.round(avgSteps),
    daysCounted: inWeek.length,
  };
}
