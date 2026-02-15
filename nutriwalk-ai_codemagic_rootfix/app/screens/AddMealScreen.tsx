import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { useNavigation } from '@react-navigation/native';

/**
 * Screen to add a new meal entry. The user enters a name and calorie value.
 * Once saved, the meal is added for today and the user is navigated back to
 * the Today tab.
 */

const AddMealScreen: React.FC = () => {
  const { addMeal } = useAppContext();
  const navigation = useNavigation();
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');

  const handleAdd = async () => {
    const numericCals = parseFloat(calories);
    if (!name.trim()) {
      Alert.alert('Please enter a meal name');
      return;
    }
    if (isNaN(numericCals) || numericCals <= 0) {
      Alert.alert('Please enter a valid number of calories');
      return;
    }
    await addMeal(name, numericCals);
    setName('');
    setCalories('');
    // Navigate back to Today tab
    // The current navigator is the bottom tab. To switch tabs from within a nested stack we can
    // navigate to the MainTabs route with params specifying the desired tab.
    // @ts-ignore - navigation types may not know about nested params
    navigation.navigate('MainTabs', { screen: 'Today' });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Add Meal</Text>
      <TouchableOpacity
        style={styles.photoButton}
        onPress={() => {
          // Navigate to camera screen
          // @ts-ignore - defined in root stack param list
          navigation.navigate('MealCamera');
        }}
      >
        <Text style={styles.photoButtonText}>Capture Meal Photo</Text>
      </TouchableOpacity>
      <TextInput
        placeholder="Meal name"
        value={name}
        onChangeText={setName}
        style={styles.input}
      />
      <TextInput
        placeholder="Calories"
        value={calories}
        onChangeText={setCalories}
        keyboardType="numeric"
        style={styles.input}
      />
      <Button title="Save Meal" onPress={handleAdd} />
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
    marginBottom: 16,
  },
  input: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
    marginBottom: 12,
  },
  photoButton: {
    marginBottom: 16,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
  },
  photoButtonText: {
    fontSize: 14,
    color: '#333',
  },
});

export default AddMealScreen;