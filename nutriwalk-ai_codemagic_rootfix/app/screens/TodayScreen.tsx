import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, Button } from 'react-native';
import { useAppContext, getTodayString } from '../context/AppContext';

/**
 * TodayScreen displays the current day's summary: total calories consumed,
 * current weight, steps taken and a walking suggestion if a surplus exists. It
 * also lists the meals logged for today and allows the user to enter their
 * current step count.
 */
const TodayScreen: React.FC = () => {
  const {
    meals,
    getTotalCalories,
    getWeight,
    getSteps,
    getWalkingSuggestion,
    setSteps,
    logWeight,
    adaptiveStepsTarget,
  } = useAppContext();
  const today = getTodayString();
  const todayMeals = meals.filter((m) => m.date === today);
  const totalCalories = getTotalCalories(today);
  const weight = getWeight(today);
  const steps = getSteps(today);
  const stepsForToday = steps ?? 0;
  const remainingSteps = Math.max(0, adaptiveStepsTarget - stepsForToday);
  const suggestion = getWalkingSuggestion(today);

  // local state for weight and step inputs; initialise with existing values
  const [weightInput, setWeightInput] = useState<string>(weight?.toString() ?? '');
  const [stepInput, setStepInput] = useState<string>(steps?.toString() ?? '');

  const handleSaveSteps = async () => {
    const numeric = parseInt(stepInput, 10);
    if (!isNaN(numeric)) {
      await setSteps(numeric);
    }
  };

  const handleSaveWeight = async () => {
    const numeric = parseFloat(weightInput);
    if (!isNaN(numeric)) {
      await logWeight(numeric);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Today ({today})</Text>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Calories:</Text>
        <Text style={styles.summaryValue}>{totalCalories.toFixed(0)} kcal</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Weight:</Text>
        <Text style={styles.summaryValue}>{weight ? `${weight} kg` : 'Not logged'}</Text>
      </View>
      {/* Weight input */}
      <View style={styles.inputRow}>
        <TextInput
          placeholder="Enter today's weight (kg)"
          value={weightInput}
          onChangeText={setWeightInput}
          keyboardType="decimal-pad"
          style={styles.input}
        />
        <Button title="Save" onPress={handleSaveWeight} />
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Steps:</Text>
        <Text style={styles.summaryValue}>{steps !== undefined ? steps : 'Not logged'}</Text>
      <Text style={styles.subStat}>Target: {adaptiveStepsTarget} • Remaining: {remainingSteps}</Text>
      </View>
      {/* Step input */}
      <View style={styles.inputRow}>
        <TextInput
          placeholder="Enter today's steps"
          value={stepInput}
          onChangeText={setStepInput}
          keyboardType="numeric"
          style={styles.input}
        />
        <Button title="Save" onPress={handleSaveSteps} />
      </View>
      {/* Walking suggestion */}
      {suggestion.caloriesSurplus > 0 ? (
        <View style={styles.suggestionBox}>
          <Text style={styles.suggestionText}>
            You have consumed {suggestion.caloriesSurplus.toFixed(0)} kcal above your target.
          </Text>
          <Text style={styles.suggestionText}>
            Walk {suggestion.distanceKm.toFixed(2)} km ({suggestion.minutes} min) ≈{' '}
            {suggestion.steps} steps to offset it.
          </Text>
        </View>
      ) : (
        <View style={styles.suggestionBox}>
          <Text style={styles.suggestionText}>
            You are within your calorie goal today. Great job!
          </Text>
        </View>
      )}
      <Text style={[styles.heading, { marginTop: 16 }]}>Meals</Text>
      {todayMeals.length === 0 ? (
        <Text>No meals logged yet.</Text>
      ) : (
        <FlatList
          data={todayMeals}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.mealItem}>
              <Text style={styles.mealName}>{item.name}</Text>
              <Text style={styles.mealCalories}>{item.calories.toFixed(0)} kcal</Text>
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  heading: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 16,
    color: '#555',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  input: {
    flex: 1,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
    marginRight: 8,
  },
  suggestionBox: {
    marginVertical: 12,
    padding: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 6,
  },
  suggestionText: {
    fontSize: 14,
    color: '#333',
  },
  mealItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomColor: '#eee',
    borderBottomWidth: 1,
  },
  mealName: {
    fontSize: 16,
  },
  mealCalories: {
    fontSize: 16,
    fontWeight: '500',
  },
  subStat: {
    fontSize: 13,
    color: '#555',
    marginBottom: 6,
  },
});

export default TodayScreen;