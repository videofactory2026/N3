import { getDecryptedJSON, setEncryptedJSON } from "./encryptedStorage";

export type BehaviorProfile = {
  updatedAt: number;
  avgSteps7d: number;
  stepsCompliance7d: number; // fraction of days meeting steps target
  nudgeIgnoreRate7d: number; // ignored / sent
  preferredStepUpdateHour?: number; // 0-23
};

const KEY = "nutriwalk_behavior_profile_v1";

export async function loadBehaviorProfile(): Promise<BehaviorProfile | null> {
  return (await getDecryptedJSON<BehaviorProfile>(KEY)) ?? null;
}

export async function saveBehaviorProfile(p: BehaviorProfile): Promise<void> {
  await setEncryptedJSON(KEY, p);
}

export async function resetBehaviorProfile(): Promise<void> {
  await setEncryptedJSON(KEY, null);
}
