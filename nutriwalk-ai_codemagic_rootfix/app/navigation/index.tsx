import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TodayScreen from '../screens/TodayScreen';
import AddMealScreen from '../screens/AddMealScreen';
import ProgressScreen from '../screens/ProgressScreen';
import WeeklyInsightsScreen from '../screens/WeeklyInsightsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import MealCameraScreen from '../screens/MealCameraScreen';
import MealRecognitionScreen from '../screens/MealRecognitionScreen';
import { Ionicons } from '@expo/vector-icons';

// Parameters for bottom tabs
export type RootTabParamList = {
  Today: undefined;
  AddMeal: undefined;
  Progress: undefined;
  Weekly: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

/**
 * Main bottom tab navigator. It contains the core screens for the app.
 */
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;
          if (route.name === 'Today') {
            iconName = focused ? 'today' : 'today-outline';
          } else if (route.name === 'AddMeal') {
            iconName = focused ? 'fast-food' : 'fast-food-outline';
          } else if (route.name === 'Weekly') {
            iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-outline';
          } else {
            iconName = focused ? 'bar-chart' : 'bar-chart-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#1e88e5',
        tabBarInactiveTintColor: 'gray',
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: 'Today' }} />
      <Tab.Screen name="AddMeal" component={AddMealScreen} options={{ title: 'Add Meal' }} />
      <Tab.Screen name="Progress" component={ProgressScreen} options={{ title: 'Progress' }} />
      <Tab.Screen name="Weekly" component={WeeklyInsightsScreen} options={{ title: 'Weekly' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
}

// Define a root stack to allow pushing additional screens above the tabs
export type RootStackParamList = {
  MainTabs: undefined;
  MealCamera: undefined;
  MealRecognition: { photoUri: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Root navigation container. This wraps the bottom tabs and additional
 * screens, such as the camera and recognition screens, in a stack
 * navigator. The header is hidden by default, but you can enable
 * per-screen headers if desired.
 */
const AppNavigation: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="MealCamera" component={MealCameraScreen} />
        <Stack.Screen name="MealRecognition" component={MealRecognitionScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigation;