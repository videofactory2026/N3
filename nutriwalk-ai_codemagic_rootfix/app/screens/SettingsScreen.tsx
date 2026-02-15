import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Button, Alert, TextInput, Platform, ScrollView } from "react-native";
import { useAppContext } from "../context/AppContext";
import { openHCSettings, openHCDataManagement, isHealthConnectAvailable } from "../services/healthConnect";
import { resetLearningData, deleteAllLocalData } from "../services/dataReset";
import { ensureNotificationPermissions } from "../services/nudgeNotifications";

export default function SettingsScreen() {
  const { profile, updateProfile, adaptiveStepsTarget } = useAppContext();
  const [hcAvailable, setHcAvailable] = useState(false);

  const [age, setAge] = useState(String(profile.age));
  const [height, setHeight] = useState(String(profile.heightCm));
  const [deficit, setDeficit] = useState(String(profile.deficitKcal));
  const [stepsTarget, setStepsTarget] = useState(String(profile.baseStepsTarget));
  const [activity, setActivity] = useState(String(profile.activityMultiplier));

  useEffect(() => {
    if (Platform.OS === "android") {
      isHealthConnectAvailable().then(setHcAvailable).catch(() => setHcAvailable(false));
    }
  }, []);

  const save = async () => {
    const next = {
      age: Math.max(10, Math.min(100, Number(age) || profile.age)),
      heightCm: Math.max(120, Math.min(230, Number(height) || profile.heightCm)),
      deficitKcal: Math.max(0, Math.min(900, Number(deficit) || profile.deficitKcal)),
      baseStepsTarget: Math.max(3000, Math.min(20000, Number(stepsTarget) || profile.baseStepsTarget)),
      activityMultiplier: Math.max(1.1, Math.min(2.2, Number(activity) || profile.activityMultiplier)),
    };
    await updateProfile(next);
    Alert.alert("Saved", "Profile updated.");
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      <Text style={styles.title}>Settings</Text>

      <View style={styles.card}>
        <Text style={styles.section}>Profile</Text>

        <Text style={styles.label}>Age</Text>
        <TextInput style={styles.input} value={age} onChangeText={setAge} keyboardType="numeric" />

        <Text style={styles.label}>Height (cm)</Text>
        <TextInput style={styles.input} value={height} onChangeText={setHeight} keyboardType="numeric" />

        <Text style={styles.label}>Activity multiplier (1.2 sedentary, 1.375 light, 1.55 moderate)</Text>
        <TextInput style={styles.input} value={activity} onChangeText={setActivity} keyboardType="numeric" />

        <Text style={styles.label}>Daily deficit target (kcal)</Text>
        <TextInput style={styles.input} value={deficit} onChangeText={setDeficit} keyboardType="numeric" />

        <Text style={styles.label}>Base steps target</Text>
        <TextInput style={styles.input} value={stepsTarget} onChangeText={setStepsTarget} keyboardType="numeric" />

        <Text style={styles.note}>Adaptive steps target (from learning): {adaptiveStepsTarget}</Text>

        <Button title="Save profile" onPress={save} />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Permissions</Text>
        <Button
          title="Enable notifications"
          onPress={async () => {
            const ok = await ensureNotificationPermissions();
            Alert.alert(ok ? "Enabled" : "Not granted", ok ? "Notifications enabled." : "Notifications permission denied.");
          }}
        />

        {Platform.OS === "android" && (
          <>
            <Text style={styles.note}>Health Connect available: {hcAvailable ? "Yes" : "No"}</Text>
            <Button title="Open Health Connect settings" onPress={() => openHCSettings().catch(() => {})} />
            <View style={{ height: 8 }} />
            <Button title="Open Health Connect data management" onPress={() => openHCDataManagement().catch(() => {})} />
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Data</Text>
        <Button
          title="Reset learning data (nudges + behavior)"
          onPress={() => {
            Alert.alert("Reset learning", "This clears nudge history and behavior learning.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Reset",
                style: "destructive",
                onPress: async () => {
                  await resetLearningData();
                  Alert.alert("Done", "Learning data reset.");
                },
              },
            ]);
          }}
        />
        <View style={{ height: 10 }} />
        <Button
          title="Delete ALL local data"
          onPress={() => {
            Alert.alert("Delete all data", "This deletes meals, weight logs, steps logs, nudges and profile resets.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                  await deleteAllLocalData();
                  Alert.alert("Deleted", "Local data removed.");
                },
              },
            ]);
          }}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Notes</Text>
        <Text style={styles.note}>
          Calories and AI recognition are estimates. Always confirm portion sizes. If you have medical conditions, consult
          a clinician.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f2f2f2", padding: 16 },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 10 },
  card: { backgroundColor: "#fff", borderRadius: 10, padding: 14, marginBottom: 12 },
  section: { fontSize: 16, fontWeight: "700", marginBottom: 10 },
  label: { fontSize: 13, color: "#555", marginTop: 8, marginBottom: 6 },
  input: { backgroundColor: "#f7f7f7", borderRadius: 8, padding: 10 },
  note: { marginTop: 10, color: "#444", fontSize: 13, lineHeight: 18 },
});
