// Plánování upozornění v telefonu (místní upozornění, fungují i bez serveru).
// Při každé změně dat se všechna naplánovaná upozornění smažou a naplánují znovu.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Medication } from './meds';
import { shiftTime } from './meds';
import type { Reminder } from './reminders';
import { tzOffsetMinutes } from './time';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Jindra Airways',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Čas léku podle hodin, které telefon právě ukazuje. */
function medDeviceTime(time: string, med: Medication): string {
  if (med.mode === 'local') return time;
  const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const now = new Date();
  return shiftTime(time, tzOffsetMinutes(now, deviceTz) - tzOffsetMinutes(now, 'Europe/Prague')).time;
}

export async function syncNotifications(reminders: Reminder[], meds: Medication[]): Promise<number> {
  if (!(await ensurePermission())) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  let count = 0;
  for (const r of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'default' },
    });
    count++;
  }
  for (const m of meds) {
    for (const t of m.timesHome) {
      const [hour, minute] = medDeviceTime(t, m).split(':').map(Number);
      await Notifications.scheduleNotificationAsync({
        identifier: `${m.id}-${t}`,
        content: { title: `💊 ${m.name}`, body: `${m.holder}, čas na lék.` },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'default' },
      });
      count++;
    }
  }
  return count;
}
