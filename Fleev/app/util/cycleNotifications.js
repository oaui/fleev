import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import {
  addDays,
  getCycleProjection,
  getCycleStateForDate,
  getDateKey,
  normalizeDate,
} from "./cycleMath";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const ANDROID_CHANNEL_ID = "fleev-cycle-reminders";
const MAX_CYCLES_TO_SCHEDULE = 12;

let scheduledNotificationIds = [];
let channelReady = false;

function isSameDay(left, right) {
  return getDateKey(left) === getDateKey(right);
}

async function ensureChannel() {
  if (Platform.OS !== "android" || channelReady) {
    return;
  }

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "Fleev Zyklus",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#00ff99",
  });

  channelReady = true;
}

async function requestPermissionIfNeeded() {
  const current = await Notifications.getPermissionsAsync();

  if (current.status === "granted") {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === "granted";
}

async function scheduleDateNotification(title, body, date) {
  const triggerDate = new Date(date);
  triggerDate.setHours(8, 0, 0, 0);
  const trigger = triggerDate.getTime() <= Date.now() ? null : triggerDate;

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: "default",
      channelId: Platform.OS === "android" ? ANDROID_CHANNEL_ID : undefined,
      data: {
        type: "cycle-reminder",
        title,
        body,
      },
    },
    trigger: Platform.OS === "web" ? null : trigger,
  });
}

export async function cancelCycleNotifications() {
  const ids = scheduledNotificationIds;
  scheduledNotificationIds = [];

  await Promise.all(
    ids.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => {}),
    ),
  );
}

export async function syncCycleNotifications(profile) {
  if (Platform.OS === "web") {
    return [];
  }

  await cancelCycleNotifications();

  if (!profile?.lastPeriodStart) {
    return [];
  }

  const projection = getCycleProjection(profile, new Date());

  if (!projection) {
    return [];
  }

  const permissionGranted = await requestPermissionIfNeeded();

  if (!permissionGranted) {
    return [];
  }

  await ensureChannel();

  const reminders = [];
  const startCursor = normalizeDate(projection.nextPeriodStart);
  const horizon = addDays(new Date(), 365);
  const today = normalizeDate(new Date());

  for (
    let cycleIndex = 0, periodCursor = startCursor;
    cycleIndex < MAX_CYCLES_TO_SCHEDULE && periodCursor <= horizon;
    cycleIndex += 1, periodCursor = addDays(periodCursor, projection.cycleLength)
  ) {
    const state = getCycleStateForDate(periodCursor, profile);

    reminders.push({
      date: periodCursor,
      title: "Periode beginnt",
      body: `Deine Periode startet laut Fleev am ${periodCursor.toLocaleDateString("de-DE")}.`,
    });

    if (state?.fertileWindowStart) {
      reminders.push({
        date: state.fertileWindowStart,
        title: "Fruchtbare Phase beginnt",
        body: `Dein fruchtbares Fenster startet am ${state.fertileWindowStart.toLocaleDateString("de-DE")}.`,
      });
    }
  }

  const scheduledIds = [];

  for (const reminder of reminders) {
    if (reminder.date < today && !isSameDay(reminder.date, today)) {
      continue;
    }

    const identifier = await scheduleDateNotification(
      reminder.title,
      reminder.body,
      reminder.date,
    );

    scheduledIds.push(identifier);
  }

  scheduledNotificationIds = scheduledIds;
  return scheduledIds;
}
