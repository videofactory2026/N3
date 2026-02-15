import { BehaviorProfile } from "./behaviorStorage";
import { NudgeLog } from "./types";
import { UserProfile } from "./userProfile";
import { addDays, toISODate } from "./dateUtils";

type StepLog = { date: string; steps: number; updatedAt?: number };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function computeBehaviorProfile(params: {
  now: Date;
  stepsLogs: StepLog[];
  nudgeLogs: NudgeLog[];
  profile: UserProfile;
}): BehaviorProfile {
  const today = toISODate(params.now);
  const start = addDays(today as any, -6); // last 7 days inclusive

  const weekSteps = params.stepsLogs.filter((s) => s.date >= start && s.date <= today);
  const avgSteps7d = weekSteps.length ? weekSteps.reduce((a, s) => a + (s.steps || 0), 0) / weekSteps.length : 0;

  // Compliance vs base target
  const compliantDays = weekSteps.filter((s) => (s.steps || 0) >= (params.profile.baseStepsTarget || 10000)).length;
  const stepsCompliance7d = weekSteps.length ? compliantDays / weekSteps.length : 0;

  const weekNudges = params.nudgeLogs.filter((n) => n.date >= start && n.date <= today && n.type === "evening_steps");
  const ignored = weekNudges.filter((n) => n.userAction === "ignored").length;
  const nudgeIgnoreRate7d = weekNudges.length ? ignored / weekNudges.length : 0;

  // Preferred hour: mode of updatedAt hour for steps logs
  const hours = weekSteps
    .map((s) => (s.updatedAt ? new Date(s.updatedAt).getHours() : null))
    .filter((h): h is number => typeof h === "number");

  const preferredStepUpdateHour = mode(hours);

  return {
    updatedAt: Date.now(),
    avgSteps7d: Math.round(avgSteps7d),
    stepsCompliance7d: Number(stepsCompliance7d.toFixed(2)),
    nudgeIgnoreRate7d: Number(nudgeIgnoreRate7d.toFixed(2)),
    preferredStepUpdateHour: preferredStepUpdateHour ?? undefined,
  };
}

function mode(arr: number[]): number | null {
  if (!arr.length) return null;
  const counts = new Map<number, number>();
  for (const x of arr) counts.set(x, (counts.get(x) || 0) + 1);
  let best: { k: number; v: number } | null = null;
  for (const [k, v] of counts.entries()) {
    if (!best || v > best.v) best = { k, v };
  }
  return best?.k ?? null;
}

export function getAdaptiveStepsTarget(profile: UserProfile, behavior: BehaviorProfile | null): number {
  const base = profile.baseStepsTarget || 10000;
  if (!behavior) return base;

  // If user is consistently compliant, increase slightly; if struggling, reduce slightly.
  const adj =
    behavior.stepsCompliance7d >= 0.7 ? 800 :
    behavior.stepsCompliance7d <= 0.3 ? -800 :
    0;

  // Also anchor to average steps + 1000, but keep within bounds.
  const anchored = behavior.avgSteps7d ? behavior.avgSteps7d + 1000 : base;
  const candidate = Math.round((base + anchored) / 2 + adj);

  return clamp(candidate, 8000, 12000);
}

export function getAdaptiveNudgeTone(behavior: BehaviorProfile | null): "gentle" | "standard" {
  if (!behavior) return "standard";
  return behavior.nudgeIgnoreRate7d >= 0.5 ? "gentle" : "standard";
}
