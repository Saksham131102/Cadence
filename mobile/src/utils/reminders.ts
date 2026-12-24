export interface ReminderSettings {
  waterReminders: boolean;
  gymReminders: boolean;
}

/**
 * Lazy-loads expo-notifications only when the user enables reminders,
 * preventing Expo Go on Android (SDK 53+) from throwing startup errors
 * related to remote push notification removal.
 */
async function loadNotifications() {
  if (process.env.EXPO_OS === 'web') return null;
  try {
    const mod = await import('expo-notifications');
    mod.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    return mod;
  } catch {
    return null;
  }
}

export async function syncLocalReminders(settings: ReminderSettings): Promise<{
  ok: boolean;
  message: string;
}> {
  if (process.env.EXPO_OS === 'web') {
    return { ok: false, message: 'Local reminders are supported on Android & iOS devices.' };
  }

  const Notifications = await loadNotifications();
  if (!Notifications) {
    return {
      ok: false,
      message: 'Local reminders require a standalone APK/Play Store build (not Expo Go).',
    };
  }

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!settings.waterReminders && !settings.gymReminders) {
      return { ok: true, message: 'All local reminders paused.' };
    }

    if (process.env.EXPO_OS === 'android') {
      await Notifications.setNotificationChannelAsync('cadence-reminders', {
        name: 'Cadence Daily Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 200, 150, 200],
        lightColor: '#0F766E',
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    const status =
      existing === 'granted' ? existing : (await Notifications.requestPermissionsAsync()).status;

    if (status !== 'granted') {
      return {
        ok: false,
        message: 'Notification permission denied. Enable it in device Settings.',
      };
    }

    if (settings.waterReminders) {
      const waterSlots = [
        { hour: 10, minute: 0, title: 'Morning Hydration Check', body: 'Aim for your first 1.0L before noon!' },
        { hour: 13, minute: 30, title: 'Midday Water Break', body: 'Grab 500ml water to stay on pace for 3.0L.' },
        { hour: 17, minute: 0, title: 'Afternoon Hydration', body: 'Push toward 2.25L before your evening session.' },
        { hour: 20, minute: 30, title: 'Final Hydration Push', body: 'Finish your 3.0L daily hydration target!' },
      ];
      for (const slot of waterSlots) {
        await Notifications.scheduleNotificationAsync({
          content: { title: slot.title, body: slot.body, sound: true },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: slot.hour,
            minute: slot.minute,
            channelId: 'cadence-reminders',
          },
        });
      }
    }

    if (settings.gymReminders) {
      const gymDays: Array<{ weekday: number; focus: string }> = [
        { weekday: 2, focus: 'Day 1: Shoulders & Upper Chest at 8:00 PM' },
        { weekday: 3, focus: 'Day 2: Back Taper & Abs (Office Day — 100g Chicken at Dinner!)' },
        { weekday: 4, focus: 'Day 3: Athletic Legs & Core (Office Day — 100g Chicken at Dinner!)' },
        { weekday: 5, focus: 'Day 4: Delts, Upper Chest & Arms at 8:00 PM' },
      ];
      for (const d of gymDays) {
        await Notifications.scheduleNotificationAsync({
          content: { title: 'Gym Session in 30 mins', body: d.focus, sound: true },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: d.weekday,
            hour: 19,
            minute: 30,
            channelId: 'cadence-reminders',
          },
        });
      }
    }

    return { ok: true, message: 'Daily reminders scheduled cleanly.' };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : 'Could not schedule reminders in Expo Go. Works in standalone APK/Play Store build.',
    };
  }
}
