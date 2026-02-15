import * as TaskManager from "expo-task-manager";
import * as BackgroundFetch from "expo-background-fetch";
import { Platform } from "react-native";
import { toISODate } from "./dateUtils";
import { getDecryptedJSON, setEncryptedJSON } from "./encryptedStorage";
import { isHealthConnectAvailable, initHealthConnect, requestHealthPermissions, readTodayStepsTotalISO } from "./healthConnect";

export const STEP_SYNC_TASK = "nutriwalk-step-sync-task";
const STEPS_KEY = "nutriwalk_steps";

type StepLog = { date: string; steps: number; updatedAt?: number };

TaskManager.defineTask(STEP_SYNC_TASK, async () => {
  try {
    if (Platform.OS !== "android") return BackgroundFetch.BackgroundFetchResult.NoData;

    const now = new Date();
    const h = now.getHours();
    // Run all day, but keep it light. BackgroundFetch controls actual cadence.
    // Optional: skip late-night hours to reduce battery.
    if (h >= 0 && h < 6) return BackgroundFetch.BackgroundFetchResult.NoData;

    if (!(await isHealthConnectAvailable())) return BackgroundFetch.BackgroundFetchResult.NoData;

    await initHealthConnect();
    await requestHealthPermissions();

    const today = toISODate(now);
    const stepsTotal = await readTodayStepsTotalISO();

    const logs = (await getDecryptedJSON<StepLog[]>(STEPS_KEY)) ?? [];
    const other = logs.filter((s) => s.date !== today);
    const updated: StepLog[] = [...other, { date: today, steps: Math.round(stepsTotal), updatedAt: Date.now() }];

    await setEncryptedJSON(STEPS_KEY, updated);

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (e) {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerStepSyncTask() {
  const status = await BackgroundFetch.getStatusAsync();
  if (status !== BackgroundFetch.BackgroundFetchStatus.Available) return;

  const tasks = await TaskManager.getRegisteredTasksAsync();
  const already = tasks.some((t) => t.taskName === STEP_SYNC_TASK);
  if (already) return;

  await BackgroundFetch.registerTaskAsync(STEP_SYNC_TASK, {
    minimumInterval: 30 * 60, // 30 minutes
    stopOnTerminate: false,
    startOnBoot: true,
  });
}
