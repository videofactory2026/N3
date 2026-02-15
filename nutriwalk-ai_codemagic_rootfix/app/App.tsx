import React, { useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppState, AppStateStatus } from 'react-native';
import * as Notifications from 'expo-notifications';

import { AppProvider } from './context/AppContext';
import AppNavigation from './navigation';

import { registerEveningNudgeTask } from './services/nudgeTask';
import { registerStepSyncTask } from './services/stepSyncTask';
import { ensureNotificationPermissions } from './services/nudgeNotifications';
import { appendUsageEvent } from './services/appUsage';
import { markLatestEveningNudgeAs } from './services/nudgeStorage';
import { toISODate } from './services/dateUtils';

/**
 * Root component.
 * - Registers background tasks (step sync + evening nudges)
 * - Requests notification permissions (user can deny)
 * - Logs app foreground/background events (lightweight "usage" signal)
 * - Marks nudge "opened_app" when user taps the notification
 */
export default function App() {
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    // Background tasks (best-effort; OS may throttle).
    registerStepSyncTask().catch(() => {});
    registerEveningNudgeTask().catch(() => {});

    // Notifications (nudges)
    ensureNotificationPermissions().catch(() => {});

    // If user taps a nudge, mark as opened.
    const respSub = Notifications.addNotificationResponseReceivedListener(() => {
      markLatestEveningNudgeAs('opened_app', toISODate(new Date()) as any).catch(() => {});
    });

    return () => {
      respSub.remove();
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (nextState) => {
      const prev = appState.current;
      appState.current = nextState;

      if (prev.match(/inactive|background/) && nextState === 'active') {
        appendUsageEvent({ ts: Date.now(), type: 'foreground' }).catch(() => {});
      } else if (prev === 'active' && nextState.match(/inactive|background/)) {
        appendUsageEvent({ ts: Date.now(), type: 'background' }).catch(() => {});
      }
    });

    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <AppProvider>
        <AppNavigation />
        <StatusBar style="auto" />
      </AppProvider>
    </SafeAreaProvider>
  );
}
