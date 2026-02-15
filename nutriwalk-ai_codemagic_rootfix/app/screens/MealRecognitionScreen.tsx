import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TextInput, TouchableOpacity, FlatList, Alert, ScrollView } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../navigation';
import { useAppContext } from '../context/AppContext';
import { analyzeMealPhoto } from '../services/foodAI';
import { API_BASE_URL, DEMO_TOKEN } from '../config';

// Type for each recognized or manually added item
interface RecognizedItem {
  id: string;
  name: string;
  calories: string; // displayed calories (editable)
  baseCalories?: number; // calories for 1x portion (if from AI/DB)
  portionMultiplier?: number; // 0.5, 1, 1.5, 2...
}




/**
 * Screen that displays a captured photo and allows the user to review and
 * confirm detected meals. The user can edit names and calories and add
 * additional items. Once confirmed, each item is saved as a meal entry.
 */
const MealRecognitionScreen: React.FC = () => {
  const route = useRoute<RouteProp<RootStackParamList, 'MealRecognition'>>();
  const navigation = useNavigation();
  const { addMeal } = useAppContext();
  const { photoUri } = route.params;
  const [items, setItems] = useState<RecognizedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  (async () => {
    try {
      const res = await analyzeMealPhoto({
        baseUrl: API_BASE_URL,
        token: DEMO_TOKEN,
        photoUri,
      });

      setItems(
        res.items.map((it, idx) => ({
          id: `${Date.now()}_${idx}`,
          name: it.label,
          baseCalories: it.nutrition?.kcal ? Math.round(it.nutrition.kcal) : undefined,
          portionMultiplier: 1,
          calories: it.nutrition?.kcal ? String(Math.round(it.nutrition.kcal)) : "",
        }))
      );
    } catch (e: any) {
      console.warn(e);
      Alert.alert("AI failed", "Could not analyze the meal photo. Add items manually.");
      setItems([{ id: String(Date.now()), name: "", calories: "", baseCalories: undefined, portionMultiplier: 1 }]);
    } finally {
      setLoading(false);
    }
  })();
}, [photoUri]);


  const updateItem = (id: string, field: 'name' | 'calories', value: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  
const updateMultiplier = (id: string, multiplier: number) => {
  setItems((prev) =>
    prev.map((it) => {
      if (it.id !== id) return it;
      if (!it.baseCalories) return { ...it, portionMultiplier: multiplier };
      const newCals = Math.round(it.baseCalories * multiplier);
      return { ...it, portionMultiplier: multiplier, calories: String(newCals) };
    })
  );
};

const addBlankItem = () => {
    setItems((prev) => [
      ...prev,
      { id: String(Date.now()), name: '', calories: '', baseCalories: undefined, portionMultiplier: 1 },
    ]);
  };

  const handleSave = async () => {
    // Validate and save each item
    for (const item of items) {
      const cals = parseFloat(item.calories);
      if (!item.name.trim() || isNaN(cals) || cals <= 0) {
        Alert.alert('Invalid item', 'Please fill in all names and valid calorie values.');
        return;
      }
    }
    for (const item of items) {
      await addMeal(item.name.trim(), parseFloat(item.calories));
    }
    // Navigate back to main screen after saving all items
    navigation.navigate('MainTabs');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Review Meal</Text>
      <Image source={{ uri: photoUri }} style={styles.photo} />
      {loading ? (
        <Text>Recognizing food…</Text>
      ) : (
        <ScrollView style={{ flex: 1 }}>
          {items.map((item) => (
  <View key={item.id} style={{ marginBottom: 10 }}>
    <View style={styles.itemRow}>
      <TextInput
        style={styles.itemName}
        placeholder="Item name"
        value={item.name}
        onChangeText={(text) => updateItem(item.id, 'name', text)}
      />
      <TextInput
        style={styles.itemCalories}
        placeholder="Calories"
        keyboardType="numeric"
        value={item.calories}
        onChangeText={(text) => updateItem(item.id, 'calories', text)}
      />
    </View>

    {item.baseCalories ? (
      <View style={styles.portionRow}>
        <Text style={styles.portionLabel}>Portion:</Text>
        {[0.5, 1, 1.5, 2].map((m) => (
          <TouchableOpacity
            key={String(m)}
            style={[
              styles.portionBtn,
              item.portionMultiplier === m ? styles.portionBtnActive : null,
            ]}
            onPress={() => updateMultiplier(item.id, m)}
          >
            <Text style={styles.portionBtnText}>{m}x</Text>
          </TouchableOpacity>
        ))}
        <Text style={styles.portionHint}>
          (1x ≈ {item.baseCalories} kcal)
        </Text>
      </View>
    ) : null}
  </View>
))}
          <TouchableOpacity style={styles.addButton} onPress={addBlankItem}>
            <Text style={styles.addButtonText}>+ Add Item</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </ScrollView>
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
  photo: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: '#eee',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemName: {
    flex: 2,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
    marginRight: 4,
  },
  itemCalories: {
    flex: 1,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
  },
  addButton: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
  },
  addButtonText: {
    fontSize: 14,
    color: '#333',
  },
  saveButton: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#1e88e5',
    borderRadius: 4,
  },
  saveButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});

export default MealRecognitionScreen;