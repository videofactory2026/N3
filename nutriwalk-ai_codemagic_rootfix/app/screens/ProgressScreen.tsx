import React, { useMemo } from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { useAppContext, getTodayString } from "../context/AppContext";
import LineChart from "../components/LineChart";
import { addDays } from "../services/dateUtils";

/**
 * ProgressScreen shows:
 * - Weight trend chart (7-day moving average)
 * - Plateau warning (no meaningful loss for ~14 days)
 * - Daily logs list (weight + calories + steps)
 */
export default function ProgressScreen() {
  const { weights, getTotalCalories, getSteps } = useAppContext();
  const today = getTodayString() as any;
  const start30 = addDays(today, -29);
  const start14 = addDays(today, -13);

  const sortedAsc = useMemo(() => [...weights].sort((a, b) => (a.date > b.date ? 1 : -1)), [weights]);

  const last30 = useMemo(() => sortedAsc.filter((w) => w.date >= start30 && w.date <= today), [sortedAsc, start30, today]);
  const last14 = useMemo(() => sortedAsc.filter((w) => w.date >= start14 && w.date <= today), [sortedAsc, start14, today]);

  const movingAvg = useMemo(() => {
    const vals = last30.map((w) => w.weight);
    const out: number[] = [];
    for (let i = 0; i < vals.length; i++) {
      const from = Math.max(0, i - 6);
      const slice = vals.slice(from, i + 1);
      const avg = slice.reduce((a, v) => a + v, 0) / slice.length;
      out.push(Number(avg.toFixed(2)));
    }
    return out;
  }, [last30]);

  const plateau = useMemo(() => {
    if (last14.length < 8) return null;
    const first = last14[0].weight;
    const last = last14[last14.length - 1].weight;
    const change = last - first; // positive = gain
    if (change <= -0.3) return null; // losing
    return { change: Number(change.toFixed(2)), days: last14.length };
  }, [last14]);

  const sortedWeightsDesc = useMemo(() => [...weights].sort((a, b) => (a.date < b.date ? 1 : -1)), [weights]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Progress</Text>

      <View style={styles.card}>
        <Text style={styles.section}>Weight trend (7-day average)</Text>
        {movingAvg.length >= 2 ? (
          <LineChart values={movingAvg} />
        ) : (
          <Text style={styles.note}>Log weight daily to see a trend chart.</Text>
        )}

        {plateau ? (
          <Text style={styles.warn}>
            Plateau detected: last ~{plateau.days} days change {plateau.change} kg. Consider increasing steps slightly or
            tightening portions.
          </Text>
        ) : (
          <Text style={styles.note}>No plateau detected.</Text>
        )}
      </View>

      <Text style={styles.section}>Daily logs</Text>

      <FlatList
        data={sortedWeightsDesc}
        keyExtractor={(item) => item.date}
        renderItem={({ item }) => {
          const calories = getTotalCalories(item.date);
          const steps = getSteps(item.date) ?? 0;
          return (
            <View style={styles.row}>
              <View>
                <Text style={styles.rowDate}>{item.date}</Text>
                <Text style={styles.rowSub}>Calories: {Math.round(calories)} • Steps: {steps}</Text>
              </View>
              <Text style={styles.rowWeight}>{item.weight.toFixed(1)} kg</Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f2f2f2" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 10 },
  card: { backgroundColor: "#fff", borderRadius: 10, padding: 14, marginBottom: 12 },
  section: { fontSize: 16, fontWeight: "700", marginBottom: 10 },
  note: { color: "#555", fontSize: 13, lineHeight: 18 },
  warn: { marginTop: 10, color: "#8a2b2b", fontSize: 13, lineHeight: 18, fontWeight: "600" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#fff", borderRadius: 10, padding: 12, marginBottom: 8 },
  rowDate: { fontSize: 14, fontWeight: "700" },
  rowSub: { fontSize: 12, color: "#555", marginTop: 4 },
  rowWeight: { fontSize: 16, fontWeight: "700" },
});
