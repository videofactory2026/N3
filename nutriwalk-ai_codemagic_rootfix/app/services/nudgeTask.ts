import * as TaskManager from "expo-task-manager";
import * as BackgroundFetch from "expo-background-fetch";
import { Platform } from "react-native";
import { toISODate } from "./dateUtils";
import { computeWeeklySummary } from "./weeklyEngine";
import { decideEveningNudge } from "./nudgeEngine";
import { computeSuppressionState } from "./nudgeSuppression";
import { appendNudgeLog, loadNudgeLogs } from "./nudgeStorage";
import { ensureNotificationPermissions, sendNudgeNotification } from "./nudgeNotifications";
import { DailySummary } from "./types";
import { getDecryptedJSON, setEncryptedJSON } from "./encryptedStorage";
import { isHealthConnectAvailable, initHealthConnect, requestHealthPermissions, readTodayStepsTotalISO } from "./healthConnect";
import { loadUserProfile, calculateTargetCalories } from "./userProfile";
import { computeBehaviorProfile, getAdaptiveStepsTarget, getAdaptiveNudgeTone } from "./learningEngine";
import { saveBehaviorProfile } from "./behaviorStorage";

// Task name
export const EVENING_NUDGE_TASK = "nutriwalk-evening-nudge-task";

// Storage keys (must match AppContext encrypted storage keys)
const MEALS_KEY = "nutriwalk_meals";
const WEIGHTS_KEY = "nutriwalk_weights";
const STEPS_KEY = "nutriwalk_steps";

type StepLog = { date: string; steps: number; updatedAt?: number };

function latestWeight(weights: any[], fallback = 82): number {
  if (!weights.length) return fallback;
  const sorted = [...weights].sort((a, b) => (a.date < b.date ? 1 : -1));
  return Number(sorted[0]?.weight ?? fallback);
}

TaskManager.defineTask(EVENING_NUDGE_TASK, async () => {
  try {
    const now = new Date();
    const today = toISODate(now);

    // This task may run at any time; only act within the evening window.
    const h = now.getHours();
    if (h < 20 || h >= 21) return BackgroundFetch.BackgroundFetchResult.NoData;

    const meals = (await getDecryptedJSON<any[]>(MEALS_KEY)) ?? [];
    const weights = (await getDecryptedJSON<any[]>(WEIGHTS_KEY)) ?? [];
    const stepsStored = (await getDecryptedJSON<StepLog[]>(STEPS_KEY)) ?? [];

    const profile = await loadUserProfile();
    const weight = weights.find((w) => w.date === today)?.weight ?? latestWeight(weights, 82);

    // Prefer Health Connect total for today (Android), otherwise use stored steps.
    let todaySteps = stepsStored.find((s) => s.date === today)?.steps ?? 0;
    if (Platform.OS === "android" && (await isHealthConnectAvailable())) {
      try {
        await initHealthConnect();
        await requestHealthPermissions();
        todaySteps = await readTodayStepsTotalISO();

        const other = stepsStored.filter((s) => s.date !== today);
        const updated: StepLog[] = [...other, { date: today, steps: Math.round(todaySteps), updatedAt: Date.now() }];
        await setEncryptedJSON(STEPS_KEY, updated);
      } catch {
        // keep stored
      }
    }

    const todayCalories = meals.filter((m) => m.date === today).reduce((s, m) => s + Number(m.calories || 0), 0);

    // Build summaries for last ~30 days for weekly intelligence
    const dates = new Set<string>();
    meals.forEach((m) => dates.add(m.date));
    weights.forEach((w) => dates.add(w.date));
    stepsStored.forEach((s) => dates.add(s.date));
    dates.add(today);

    const dailyList: DailySummary[] = Array.from(dates)
      .sort()
      .slice(-30)
      .map((d) => {
        const cal = meals.filter((m) => m.date === d).reduce((s, m) => s + Number(m.calories || 0), 0);
        const w = weights.find((x) => x.date === d)?.weight ?? weight;
        const st = d === today ? todaySteps : stepsStored.find((x) => x.date === d)?.steps ?? 0;
        const target = calculateTargetCalories(profile, w);
        return {
          date: d as any,
          caloriesIn: Math.round(cal),
          caloriesTarget: Math.round(target),
          steps: Math.round(st),
          stepsTarget: profile.baseStepsTarget,
          weightKg: w,
        };
      });

    const weekly = computeWeeklySummary(dailyList, today as any);

    // Learning/adaptation: compute profile from last 7 days + nudge history
    let nudgeLogs = await loadNudgeLogs();
// Mark old "unknown" nudges as ignored (simple heuristic: >2h old).
const twoHours = 2 * 60 * 60 * 1000;
const updatedLogs = nudgeLogs.map((l) => {
  if (l.userAction !== "unknown") return l;
  if (Date.now() - l.createdAt > twoHours) return { ...l, userAction: "ignored" as const };
  return l;
});
// Persist if changed
if (updatedLogs.some((l, i) => l.userAction !== nudgeLogs[i]?.userAction)) {
  // Lazy-import to avoid circular imports
  const { saveNudgeLogs } = await import("./nudgeStorage");
  await saveNudgeLogs(updatedLogs);
}
nudgeLogs = updatedLogs;

    const behavior = computeBehaviorProfile({
      now,
      stepsLogs: stepsStored,
      nudgeLogs,
      profile,
    });
    await saveBehaviorProfile(behavior);

    const adaptiveStepsTarget = getAdaptiveStepsTarget(profile, behavior);
    const tone = getAdaptiveNudgeTone(behavior);

    const suppression = computeSuppressionState(today as any, nudgeLogs);

    const daily: DailySummary = {
      date: today as any,
      caloriesIn: Math.round(todayCalories),
      caloriesTarget: Math.round(calculateTargetCalories(profile, weight)),
      steps: Math.round(todaySteps),
      stepsTarget: adaptiveStepsTarget,
      weightKg: weight,
    };

    const decision = decideEveningNudge({
      now,
      today: daily,
      weekly,
      heightCm: profile.heightCm,
      weightKg: weight,
      suppression,
      baseStepsTarget: adaptiveStepsTarget,
      // If user is doing well weekly, be more forgiving:
      weeklyDeficitGateKcal: behavior.stepsCompliance7d >= 0.7 ? 700 : 500,
      maxWalkMinutes: tone === "gentle" ? 45 : 60,
    });

    if (!decision.shouldNudge) return BackgroundFetch.BackgroundFetchResult.NoData;

    // Gentle wording adaptation
    if (tone === "gentle") {
      decision.message = `Small win idea: ${decision.message}`;
    }

    const ok = await ensureNotificationPermissions();
    if (!ok) return BackgroundFetch.BackgroundFetchResult.NoData;

    await sendNudgeNotification(decision);
    await appendNudgeLog({
      id: String(Date.now()),
      createdAt: Date.now(),
      date: today as any,
      type: "evening_steps",
      decision,
      userAction: "unknown",
    });

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (e) {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerEveningNudgeTask() {
  const status = await BackgroundFetch.getStatusAsync();
  if (status !== BackgroundFetch.BackgroundFetchStatus.Available) return;

  const tasks = await TaskManager.getRegisteredTasksAsync();
  const already = tasks.some((t) => t.taskName === EVENING_NUDGE_TASK);
  if (already) return;

  await BackgroundFetch.registerTaskAsync(EVENING_NUDGE_TASK, {
    minimumInterval: 30 * 60,
    stopOnTerminate: false,
    startOnBoot: true,
  });
}
