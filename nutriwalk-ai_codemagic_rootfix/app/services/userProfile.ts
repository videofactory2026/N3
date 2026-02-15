import { getDecryptedJSON, setEncryptedJSON } from "./encryptedStorage";

export type Gender = "male" | "female";

export type UserProfile = {
  age: number;
  heightCm: number;
  gender: Gender;
  activityMultiplier: number; // e.g., 1.2 sedentary, 1.375 light, 1.55 moderate
  deficitKcal: number;        // daily deficit target
  baseStepsTarget: number;    // base steps target before adaptation
};

const KEY = "nutriwalk_profile_v1";

export const DEFAULT_PROFILE: UserProfile = {
  age: 35,
  heightCm: 170,
  gender: "male",
  activityMultiplier: 1.375,
  deficitKcal: 500,
  baseStepsTarget: 10000,
};

export async function loadUserProfile(): Promise<UserProfile> {
  const p = await getDecryptedJSON<UserProfile>(KEY);
  return p ?? DEFAULT_PROFILE;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await setEncryptedJSON(KEY, profile);
}

export function calculateBMR(profile: UserProfile, weightKg: number): number {
  return 10 * weightKg + 6.25 * profile.heightCm - 5 * profile.age + (profile.gender === "male" ? 5 : -161);
}

export function calculateTargetCalories(profile: UserProfile, weightKg: number): number {
  const bmr = calculateBMR(profile, weightKg);
  const tdee = bmr * profile.activityMultiplier;
  return tdee - profile.deficitKcal;
}
