import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useAppContext, getTodayString } from "../context/AppContext";
import { computeWeeklySummary } from "../services/weeklyEngine";
import { DailySummary } from "../services/types";
import { calculateTargetCalories } from "../services/userProfile";

export default function WeeklyInsightsScreen() {
  const { meals, weights, steps, getTotalCalories, profile, adaptiveStepsTarget } = useAppContext();
  const today = getTodayString();

  const weekly = useMemo(() => {
    const dates = new Set<string>();
    meals.forEach((m) => dates.add(m.date));
    weights.forEach((w) => dates.add(w.date));
    steps.forEach((s) => dates.add(s.date));
    dates.add(today);

    const latestWeight = weights.length
      ? [...weights].sort((a, b) => (a.date < b.date ? 1 : -1))[0].weight
      : 82;

    const list: DailySummary[] = Array.from(dates)
      .sort()
      .slice(-30)
      .map((d) => {
        const w = weights.find((x) => x.date === d)?.weight ?? latestWeight;
        const st = steps.find((x) => x.date === d)?.steps ?? 0;
        return {
          date: d as any,
          caloriesIn: Math.round(getTotalCalories(d)),
          caloriesTarget: Math.round(calculateTargetCalories(profile, w)),
          steps: Math.round(st),
          stepsTarget: adaptiveStepsTarget,
          weightKg: w,
        };
      });

    return computeWeeklySummary(list, today as any);
  }, [meals, weights, steps, today, profile, adaptiveStepsTarget]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Weekly Insights</Text>
      <Text style={styles.subtitle}>
        {weekly.weekStart} → {weekly.weekEnd}
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Weekly deficit (kcal)</Text>
        <Text style={styles.value}>{weekly.weeklyDeficitKcal}</Text>
        <Text style={styles.note}>
          {weekly.weeklyDeficitKcal >= 500
            ? "You’re in a solid weekly deficit. No need for aggressive daily compensation."
            : "Weekly deficit is small. Gentle extra steps can help keep the week on track."}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Average steps</Text>
        <Text style={styles.value}>{weekly.avgSteps}</Text>
        <Text style={styles.note}>Adaptive daily step target: {adaptiveStepsTarget}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f2f2f2", padding: 16 },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 6 },
  subtitle: { fontSize: 14, color: "#555", marginBottom: 12 },
  card: { backgroundColor: "#fff", borderRadius: 10, padding: 14, marginBottom: 12 },
  label: { fontSize: 14, color: "#666", marginBottom: 6 },
  value: { fontSize: 24, fontWeight: "700" },
  note: { marginTop: 8, color: "#444", fontSize: 13, lineHeight: 18 },
});
