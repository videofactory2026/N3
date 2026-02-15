import { getDecryptedJSON, setEncryptedJSON } from "./encryptedStorage";

export type AppUsageEvent = {
  ts: number;
  type: "foreground" | "background";
};

const KEY = "nutriwalk_app_usage_v1";

export async function appendUsageEvent(ev: AppUsageEvent): Promise<void> {
  const list = (await getDecryptedJSON<AppUsageEvent[]>(KEY)) ?? [];
  list.unshift(ev);
  await setEncryptedJSON(KEY, list.slice(0, 2000));
}

export async function loadUsageEvents(): Promise<AppUsageEvent[]> {
  return (await getDecryptedJSON<AppUsageEvent[]>(KEY)) ?? [];
}
