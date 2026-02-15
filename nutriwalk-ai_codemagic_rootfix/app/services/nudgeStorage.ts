import { getDecryptedJSON, setEncryptedJSON } from "./encryptedStorage";
import { NudgeAction, NudgeLog } from "./types";

const KEY = "nutriwalk_nudges_v1";

export async function loadNudgeLogs(): Promise<NudgeLog[]> {
  const logs = await getDecryptedJSON<NudgeLog[]>(KEY);
  return logs ?? [];
}

export async function saveNudgeLogs(logs: NudgeLog[]): Promise<void> {
  await setEncryptedJSON(KEY, logs);
}

export async function appendNudgeLog(entry: NudgeLog): Promise<void> {
  const logs = await loadNudgeLogs();
  logs.unshift(entry);
  await saveNudgeLogs(logs.slice(0, 500));
}

export async function clearNudgeLogs(): Promise<void> {
  await saveNudgeLogs([]);
}

export async function updateNudgeAction(id: string, action: NudgeAction): Promise<void> {
  const logs = await loadNudgeLogs();
  const updated = logs.map((l) => (l.id === id ? { ...l, userAction: action } : l));
  await saveNudgeLogs(updated);
}

export async function markLatestEveningNudgeAs(action: NudgeAction, date?: string): Promise<void> {
  const logs = await loadNudgeLogs();
  const target = logs.find((l) => l.type === "evening_steps" && (date ? l.date === date : true));
  if (!target) return;
  const updated = logs.map((l) => (l.id === target.id ? { ...l, userAction: action } : l));
  await saveNudgeLogs(updated);
}
