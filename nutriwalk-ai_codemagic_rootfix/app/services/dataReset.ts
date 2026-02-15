import { setEncryptedJSON } from "./encryptedStorage";
import { clearNudgeLogs } from "./nudgeStorage";
import { saveUserProfile, DEFAULT_PROFILE } from "./userProfile";
import { resetBehaviorProfile } from "./behaviorStorage";

export async function resetLearningData(): Promise<void> {
  await clearNudgeLogs();
  await resetBehaviorProfile();
}

export async function deleteAllLocalData(): Promise<void> {
  await setEncryptedJSON("nutriwalk_meals", []);
  await setEncryptedJSON("nutriwalk_weights", []);
  await setEncryptedJSON("nutriwalk_steps", []);
  await setEncryptedJSON("nutriwalk_app_usage_v1", []);
  await resetLearningData();
  await saveUserProfile(DEFAULT_PROFILE);
}
