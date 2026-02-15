import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDecryptedJSON, setEncryptedJSON } from '../services/encryptedStorage';
import { Pedometer } from 'expo-sensors';
import { Platform } from 'react-native';
import { isHealthConnectAvailable, initHealthConnect, requestHealthPermissions, readTodayStepsTotalISO } from '../services/healthConnect';
import { DEFAULT_PROFILE, loadUserProfile, saveUserProfile, UserProfile, calculateTargetCalories as calcTargetCalories } from '../services/userProfile';
import { estimateStepsPerKm, caloriesPerKmWalking } from '../services/walkingMath';
import { loadBehaviorProfile } from '../services/behaviorStorage';
import { getAdaptiveStepsTarget } from '../services/learningEngine';

/**
 * Types for meals, weight logs and step logs. Dates are stored as ISO strings in
 * `YYYY-MM-DD` format to group entries by day.
 */
export interface Meal {
  id: string;
  name: string;
  calories: number;
  /**
   * ISO date (YYYY-MM-DD) representing the day this meal was eaten. We
   * separate date and timestamp so that behaviour analysis can look at
   * temporal patterns while grouping meals by day.
   */
  date: string;
  /**
   * Unix timestamp in milliseconds when the meal was logged. This gives
   * approximate timing for pattern analysis (e.g. breakfast vs dinner).
   */
  timestamp: number;
}

export interface WeightLog {
  date: string;
  weight: number;
}

export interface StepLog {
  date: string;
  steps: number;
  updatedAt?: number;
}

interface AppContextValue {
  meals: Meal[];
  weights: WeightLog[];
  steps: StepLog[];
  /**
   * Add a meal for the current day. The date is set automatically.
   */
  addMeal: (name: string, calories: number) => Promise<void>;
  /**
   * Add or update today's weight. If a log for today exists it is replaced.
   */
  logWeight: (weight: number) => Promise<void>;
  /**
   * Set or update today's steps. If a log for today exists it is replaced.
   */
  setSteps: (steps: number) => Promise<void>;
  /**
   * Get total calories consumed on a given date.
   */
  getTotalCalories: (date: string) => number;
  /**
   * Get weight logged on a given date. Returns undefined if not logged.
   */
  getWeight: (date: string) => number | undefined;
  /**
   * Get steps logged on a given date. Returns undefined if not logged.
   */
  getSteps: (date: string) => number | undefined;
  /**
   * Compute walking suggestion for a given date based on calories consumed and steps taken.
   */
  getWalkingSuggestion: (date: string) => {
    caloriesSurplus: number;
    distanceKm: number;
    minutes: number;
    steps: number;
  };
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

/**
 * Helper to get today as YYYY-MM-DD in the device's local timezone. This format
 * allows grouping entries by day without worrying about time zones when sorting.
 */
export const getTodayString = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * User profile constants. In a production app these values should be editable
 * through a settings screen and persisted. For this MVP we initialise them
 * based on the user details provided in the conversation. You can modify
 * age, height, weight and gender here if desired.
 */
const USER_AGE = 35;
const USER_HEIGHT_CM = 170;
const USER_GENDER: 'male' | 'female' = 'male';

/**
 * Compute Basal Metabolic Rate using the Mifflin-St Jeor equation. We use
 * constants for height and age but the weight passed to the function so that
 * the suggestion adapts as the user logs new weights.
 */
function calculateBMR(weightKg: number): number {
  const bmr =
    10 * weightKg + 6.25 * USER_HEIGHT_CM - 5 * USER_AGE + (USER_GENDER === 'male' ? 5 : -161);
  return bmr;
}

/**
 * Calculate the recommended daily calorie target for weight loss. We assume
 * a light activity level (1.375 multiplier) and subtract 500 kcal for a
 * sustainable deficit. You can tweak the multiplier or deficit values based
 * on your personal goals.
 */
function calculateTargetCalories(weightKg: number): number {
  const bmr = calculateBMR(weightKg);
  const tdee = bmr * 1.375; // light activity
  const deficit = 500;
  return tdee - deficit;
}

/**
 * Estimate the calories burned per kilometre walking based on body weight.
 * Research suggests walking burns roughly 0.7 kcal per kilogram per kilometre.
 */
function caloriesPerKm(weightKg: number): number {
  return 0.7 * weightKg;
}

/**
 * Steps per kilometre based on user height. For a height of 170 cm this is
 * roughly 1 350 steps. Adjust for your height if needed.
 */
const STEPS_PER_KM = 1330;

/**
 * Default walking speed in km/h for suggestion calculations. You can allow the
 * user to choose normal (5 km/h) or brisk (6 km/h) walking speeds in future.
 */
const DEFAULT_WALK_SPEED_KMH = 5.5;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [steps, setStepsLogs] = useState<StepLog[]>([]);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [adaptiveStepsTarget, setAdaptiveStepsTarget] = useState<number>(DEFAULT_PROFILE.baseStepsTarget);

  // Load persisted data from AsyncStorage on mount.
  useEffect(() => {
    (async () => {
      try {
        const storedMeals = await getDecryptedJSON('nutriwalk_meals');
        const storedProfile = await loadUserProfile();
        setProfile(storedProfile);
        try {
          const behavior = await loadBehaviorProfile();
          setAdaptiveStepsTarget(getAdaptiveStepsTarget(storedProfile, behavior));
        } catch {}
        const storedWeights = await getDecryptedJSON('nutriwalk_weights');
        const storedSteps = await getDecryptedJSON('nutriwalk_steps');
        if (storedMeals) setMeals(storedMeals);
        if (storedWeights) setWeights(storedWeights);
        if (storedSteps) setStepsLogs(storedSteps);
      } catch (e) {
        console.warn('Failed to load data', e);
      }
    })();
  }, []);

  // Step tracking:
// - Android: Prefer Health Connect (aggregated daily steps, background-friendly)
// - Fallback: Expo Pedometer (best-effort)
useEffect(() => {
  let subscription: any;
  let interval: any;

  (async () => {
    try {
      if (Platform.OS === 'android' && (await isHealthConnectAvailable())) {
        await initHealthConnect();
        await requestHealthPermissions();

        const sync = async () => {
          const today = getTodayString();
          const stepsTotal = await readTodayStepsTotalISO();
          setStepsLogs((prev) => {
            const other = prev.filter((s) => s.date !== today);
            return [...other, { date: today, steps: Math.round(stepsTotal), updatedAt: Date.now() }];
          });
        };

        await sync();
        interval = setInterval(sync, 30 * 60 * 1000); // every 30 mins
        return;
      }

      // Fallback to Pedometer (all platforms)
      const available = await Pedometer.isAvailableAsync();
      if (!available) return;

      subscription = Pedometer.watchStepCount(({ steps: newSteps }) => {
        const today = getTodayString();
        setStepsLogs((prev) => {
          const other = prev.filter((s) => s.date !== today);
          return [...other, { date: today, steps: newSteps, updatedAt: Date.now() }];
        });
      });
    } catch (err) {
      console.warn('Step tracking failed', err);
    }
  })();

  return () => {
    if (subscription) subscription.remove();
    if (interval) clearInterval(interval);
  };
}, []);


  // Persist meals when they change
  useEffect(() => {
    setEncryptedJSON('nutriwalk_meals', meals).catch(() => {});
  }, [meals]);

  // Persist weights when they change
  useEffect(() => {
    setEncryptedJSON('nutriwalk_weights', weights).catch(() => {});
  }, [weights]);

  // Persist step logs when they change
  useEffect(() => {
    setEncryptedJSON('nutriwalk_steps', steps).catch(() => {});
  }, [steps]);

  const updateProfile = async (patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const addMeal = async (name: string, calories: number) => {
    const date = getTodayString();
    const newMeal: Meal = {
      id: String(Date.now()),
      name: name.trim() || 'Meal',
      calories,
      date,
      timestamp: Date.now(),
    };
    setMeals((prev) => [...prev, newMeal]);
  };

  const logWeight = async (weight: number) => {
    const date = getTodayString();
    setWeights((prev) => {
      const other = prev.filter((w) => w.date !== date);
      return [...other, { date, weight }];
    });
  };

  const setSteps = async (stepsCount: number) => {
    const date = getTodayString();
    setStepsLogs((prev) => {
      const other = prev.filter((s) => s.date !== date);
      return [...other, { date, steps: stepsCount }];
    });
  };

  const getTotalCalories = (date: string) => {
    return meals
      .filter((m) => m.date === date)
      .reduce((total, m) => total + m.calories, 0);
  };

  const getWeight = (date: string) => {
    const entry = weights.find((w) => w.date === date);
    return entry?.weight;
  };

  const getSteps = (date: string) => {
    const entry = steps.find((s) => s.date === date);
    return entry?.steps;
  };

  /**
   * Compute walking suggestion for a given date. If the user has logged weight
   * for that date we use it for BMR calculations, otherwise we fall back to
   * the most recent weight or 82 kg. If calories consumed are below target the
   * suggestion will be zero.
   */
  const getWalkingSuggestion = (date: string) => {
    // Determine the weight to use
    let weight = getWeight(date);
    if (weight === undefined) {
      // use most recent logged weight or default to 82 kg
      const sortedWeights = [...weights].sort((a, b) => (a.date < b.date ? 1 : -1));
      weight = sortedWeights[0]?.weight ?? 82;
    }
    const totalCals = getTotalCalories(date);
    const target = calculateTargetCalories(weight);
    const surplus = totalCals - target;
    if (surplus <= 0) {
      return { caloriesSurplus: surplus, distanceKm: 0, minutes: 0, steps: 0 };
    }
    const perKm = caloriesPerKm(weight);
    const distanceKm = surplus / perKm;
    const hours = distanceKm / DEFAULT_WALK_SPEED_KMH;
    const minutes = Math.round(hours * 60);
    const stepsNeeded = Math.round(distanceKm * estimateStepsPerKm(profile.heightCm));
    return {
      caloriesSurplus: surplus,
      distanceKm: parseFloat(distanceKm.toFixed(2)),
      minutes,
      steps: stepsNeeded,
    };
  };

  return (
    <AppContext.Provider
      value={{
        meals,
        weights,
        steps,
        profile,
        adaptiveStepsTarget,
        updateProfile,
        addMeal,
        logWeight,
        setSteps,
        getTotalCalories,
        getWeight,
        getSteps,
        getWalkingSuggestion,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = (): AppContextValue => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};