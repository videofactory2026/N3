import { Platform } from "react-native";
import {
  getSdkStatus,
  initialize,
  requestPermission,
  aggregateRecord,
  aggregateGroupByPeriod,
  openHealthConnectDataManagement,
  openHealthConnectSettings,
} from "react-native-health-connect";

/**
 * Health Connect (Android) integration for Expo prebuild + dev build.
 *
 * Notes:
 * - This will not work in Expo Go (native module).
 * - Requires `expo prebuild` + EAS dev build.
 * - Uses aggregation to avoid double counting across sources.
 */

export async function isHealthConnectAvailable(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  try {
    const status = await getSdkStatus();
    // "available" indicates a HealthConnectClient implementation exists.
    return status === "available";
  } catch {
    return false;
  }
}

export async function initHealthConnect(): Promise<void> {
  if (Platform.OS !== "android") return;
  await initialize();
}

export async function requestHealthPermissions(): Promise<void> {
  if (Platform.OS !== "android") return;

  // Request steps + distance + active calories + background access (optional but needed for background sync)
  await requestPermission([
    { accessType: "read", recordType: "Steps" },
    { accessType: "read", recordType: "Distance" },
    { accessType: "read", recordType: "ActiveCaloriesBurned" },
    { accessType: "read", recordType: "BackgroundAccessPermission" },
  ]);
}

export async function openHCSettings() {
  if (Platform.OS !== "android") return;
  await openHealthConnectSettings();
}

export async function openHCDataManagement() {
  if (Platform.OS !== "android") return;
  await openHealthConnectDataManagement();
}

export async function readTodayStepsTotalISO(timezoneOffsetMinutes?: number): Promise<number> {
  // Uses aggregateGroupByPeriod to align totals per day.
  // If this fails on some devices, fall back to aggregateRecord.
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const startTime = start.toISOString();
  const endTime = end.toISOString();

  try {
    const groups = await aggregateGroupByPeriod({
      recordType: "Steps",
      timeRangeFilter: { operator: "between", startTime, endTime },
      timeRangeSlicer: { period: "DAYS", length: 1 },
    });

    const first = groups?.[0];
    const count = Number(first?.result?.COUNT_TOTAL ?? 0);
    return Number.isFinite(count) ? count : 0;
  } catch {
    const result = await aggregateRecord({
      recordType: "Steps",
      timeRangeFilter: { operator: "between", startTime, endTime },
    });
    const count = Number((result as any)?.COUNT_TOTAL ?? 0);
    return Number.isFinite(count) ? count : 0;
  }
}
