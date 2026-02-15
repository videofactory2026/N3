import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { NudgeDecision } from "./types";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  // Android requires a channel for notifications
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('nudges', {
        name: 'Nudges',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    } catch {}
  }

  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function sendNudgeNotification(decision: NudgeDecision): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "NutriWalk AI",
      body: decision.message,
      data: { type: "evening_steps" },
      // Android channel
      ...(Platform.OS === 'android' ? { channelId: 'nudges' } : {}),
    },
    trigger: null,
  });
}
