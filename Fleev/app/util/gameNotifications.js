import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { update, sharedCycleMemberRef } from "./firebase";

const ANDROID_CHANNEL_ID = "fleev-games";
const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";

let gameChannelReady = false;

function getProjectId() {
  return (
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.manifest?.extra?.eas?.projectId ??
    null
  );
}

async function ensureGameChannel() {
  if (Platform.OS !== "android" || gameChannelReady) {
    return;
  }

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "Fleev Spiele",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#ff3157",
  });

  gameChannelReady = true;
}

async function requestPermissionIfNeeded() {
  const current = await Notifications.getPermissionsAsync();

  if (current.status === "granted") {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === "granted";
}

export async function registerGamePushTokenForRoom(code, user, displayName) {
  if (Platform.OS === "web" || !code || !user?.uid) {
    return null;
  }

  const permissionGranted = await requestPermissionIfNeeded();

  if (!permissionGranted) {
    return null;
  }

  await ensureGameChannel();

  const projectId = getProjectId();
  const tokenResult = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );
  const expoPushToken = tokenResult?.data ?? null;

  if (!expoPushToken) {
    return null;
  }

  await update(sharedCycleMemberRef(code, user.uid), {
    displayName: displayName ?? user.displayName ?? user.email ?? "",
    expoPushToken,
    pushTokenUpdatedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  return expoPushToken;
}

export async function sendGameStartedNotifications({
  initiatorName,
  gameModeLabel,
  recipients,
}) {
  const messages = (recipients ?? [])
    .map((recipient) => recipient?.expoPushToken)
    .filter(Boolean)
    .map((to) => ({
      to,
      sound: "default",
      title: "Fleev Spiel gestartet",
      body: `${initiatorName} hat ein Spiel gestartet.`,
      channelId: Platform.OS === "android" ? ANDROID_CHANNEL_ID : undefined,
      data: {
        type: "game-started",
        initiatorName,
        gameModeLabel,
      },
    }));

  if (!messages.length) {
    return { sent: 0 };
  }

  await ensureGameChannel();

  const response = await fetch(EXPO_PUSH_ENDPOINT, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(messages),
  });

  if (!response.ok) {
    throw new Error("Spiel-Benachrichtigung konnte nicht gesendet werden.");
  }

  return { sent: messages.length };
}
