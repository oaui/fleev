import { useEffect, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Colors } from "../util/Colors";
import { formatCompactDate } from "../util/cycleMath";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import {
  createSharedCycleRoom,
  ensureUserRecord,
  joinSharedCycleRoom,
  makeInviteCode,
  leaveSharedCycleRoom,
  signInWithEmail,
  signInWithGoogleIdToken,
  signOutFirebase,
  signUpWithEmail,
  syncUserRecord,
} from "../util/firebase";

WebBrowser.maybeCompleteAuthSession();

function getEnvValue(name, fallback = null) {
  if (typeof process === "undefined" || !process?.env) {
    return fallback;
  }

  const value = process.env[name];
  return value ?? fallback;
}

const GOOGLE_WEB_CLIENT_ID =
  getEnvValue(
    "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID",
    "751134276148-mqlhs0hrg5ksplh5l0e4dr1lufnkdit3.apps.googleusercontent.com",
  ) ?? null;
const GOOGLE_ANDROID_CLIENT_ID = getEnvValue(
  "EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID",
  null,
);
const GOOGLE_IOS_CLIENT_ID = getEnvValue(
  "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID",
  null,
);

function getPlatformGoogleClientId() {
  if (Platform.OS === "android") {
    return GOOGLE_ANDROID_CLIENT_ID;
  }

  if (Platform.OS === "ios") {
    return GOOGLE_IOS_CLIENT_ID;
  }

  return GOOGLE_WEB_CLIENT_ID;
}

function getReadableErrorMessage(error, fallbackMessage) {
  const code = String(error?.code ?? "").toLowerCase();
  const message = String(error?.message ?? "");

  if (code.includes("permission-denied") || /permission denied/i.test(message)) {
    return "Zugriff verweigert. Bitte Firebase Realtime Database Rules für gemeinsame Räume prüfen.";
  }

  return message || fallbackMessage;
}

function GoogleLoginButton() {
  const nativeClientId = getPlatformGoogleClientId();
  const googleConfig = {
    ...(GOOGLE_WEB_CLIENT_ID ? { webClientId: GOOGLE_WEB_CLIENT_ID } : {}),
    ...(nativeClientId ? { clientId: nativeClientId } : {}),
    selectAccount: true,
    ...(Platform.OS === "android" && GOOGLE_ANDROID_CLIENT_ID
      ? { androidClientId: GOOGLE_ANDROID_CLIENT_ID }
      : {}),
    ...(Platform.OS === "ios" && GOOGLE_IOS_CLIENT_ID
      ? { iosClientId: GOOGLE_IOS_CLIENT_ID }
      : {}),
  };

  const [googleRequest, googleResponse, promptGoogleSignIn] =
    Google.useIdTokenAuthRequest(googleConfig);

  useEffect(() => {
    const handleGoogleResponse = async () => {
      if (googleResponse?.type !== "success") {
        return;
      }

      const idToken =
        googleResponse.authentication?.idToken ??
        googleResponse.params?.id_token ??
        null;

      if (!idToken) {
        Alert.alert(
          "Google Login fehlgeschlagen",
          "Es konnte kein Google Token gelesen werden.",
        );
        return;
      }

      try {
        await signInWithGoogleIdToken(idToken);
        Alert.alert("Mit Google angemeldet", "Dein Konto ist jetzt verbunden.");
      } catch (error) {
        Alert.alert(
          "Google Login fehlgeschlagen",
          getReadableErrorMessage(error, "Unbekannter Fehler"),
        );
      }
    };

    handleGoogleResponse();
  }, [googleResponse]);

  const handleGoogleSignIn = async () => {
    if (!googleRequest) {
      Alert.alert("Bitte warten", "Google Login wird gerade geladen.");
      return;
    }

    try {
      await promptGoogleSignIn({
        useProxy: Platform.OS !== "web",
      });
    } catch (error) {
      Alert.alert(
        "Google Login fehlgeschlagen",
        getReadableErrorMessage(error, "Unbekannter Fehler"),
      );
    }
  };

  return (
    <Pressable
      onPress={handleGoogleSignIn}
      style={styles.secondaryButton}
      disabled={!googleRequest}
    >
      <Text style={styles.secondaryButtonText}>Mit Google anmelden</Text>
    </Pressable>
  );
}

export default function Settings({
  cycleProfile,
  onEditCycleSetup,
  onUpdateCycleProfile,
  firebaseUser,
  firebaseUserRecord,
  syncTarget,
}) {
  const [delayDays, setDelayDays] = useState(
    `${cycleProfile?.manualDelayDays ?? 0}`,
  );
  const [displayName, setDisplayName] = useState(
    firebaseUser?.displayName ?? "",
  );
  const [email, setEmail] = useState(firebaseUser?.email ?? "");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(
    firebaseUserRecord?.sharedCycleCode ?? "",
  );
  const [isBusy, setIsBusy] = useState(false);
  const scrollRef = useRef(null);
  const delayInputY = useRef(null);
  const nativeGoogleClientId = getPlatformGoogleClientId();
  const googleAuthAvailable =
    Platform.OS === "web"
      ? Boolean(GOOGLE_WEB_CLIENT_ID)
      : Boolean(nativeGoogleClientId);
  const googleNoticeText =
    Platform.OS === "android"
      ? "Auf Android brauchst du eine Android Client ID in EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID."
      : Platform.OS === "ios"
        ? "Auf iOS brauchst du eine iOS Client ID in EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID."
        : "Für Web brauchst du eine Web Client ID in EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID.";

  useEffect(() => {
    setDelayDays(`${cycleProfile?.manualDelayDays ?? 0}`);
  }, [cycleProfile?.manualDelayDays]);

  useEffect(() => {
    setDisplayName(firebaseUser?.displayName ?? "");
    setEmail(firebaseUser?.email ?? "");
  }, [firebaseUser?.displayName, firebaseUser?.email]);

  useEffect(() => {
    setInviteCode(firebaseUserRecord?.sharedCycleCode ?? "");
  }, [firebaseUserRecord?.sharedCycleCode]);

  const scrollToDelayInput = () => {
    const scrollView = scrollRef.current;
    const position = delayInputY.current;

    if (!scrollView || typeof position !== "number") {
      return;
    }

    requestAnimationFrame(() => {
      scrollView.scrollTo({
        y: Math.max(0, position - 28),
        animated: true,
      });
    });
  };

  const handleSaveDelay = () => {
    const parsedDelay = Number(delayDays);
    const safeDelay = Number.isFinite(parsedDelay)
      ? Math.max(0, Math.min(30, Math.round(parsedDelay)))
      : 0;

    onUpdateCycleProfile?.({
      manualDelayDays: safeDelay,
    });
  };

  const handleResetDelay = () => {
    setDelayDays("0");
    onUpdateCycleProfile?.({
      manualDelayDays: 0,
    });
  };

  const handlePeriodStarted = () => {
    const today = new Date();
    onUpdateCycleProfile?.({
      lastPeriodStart: today.toISOString(),
      manualDelayDays: 0,
    });
  };

  const handleSignUp = async () => {
    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (!trimmedEmail || !password) {
      Alert.alert("Fehlt etwas", "Bitte E-Mail und Passwort eingeben.");
      return;
    }

    setIsBusy(true);
    try {
      await signUpWithEmail(trimmedEmail, password, trimmedName);
      Alert.alert("Konto erstellt", "Du bist jetzt angemeldet.");
      setPassword("");
    } catch (error) {
      Alert.alert("Registrierung fehlgeschlagen", error?.message ?? "Unbekannter Fehler");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSignIn = async () => {
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      Alert.alert("Fehlt etwas", "Bitte E-Mail und Passwort eingeben.");
      return;
    }

    setIsBusy(true);
    try {
      await signInWithEmail(trimmedEmail, password);
      Alert.alert("Willkommen zurück", "Du bist jetzt angemeldet.");
      setPassword("");
    } catch (error) {
      Alert.alert("Anmeldung fehlgeschlagen", error?.message ?? "Unbekannter Fehler");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSignOut = async () => {
    setIsBusy(true);
    try {
      await signOutFirebase();
      Alert.alert("Abgemeldet", "Du wurdest erfolgreich abgemeldet.");
    } catch (error) {
      Alert.alert("Abmelden fehlgeschlagen", error?.message ?? "Unbekannter Fehler");
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateSharedCycle = async () => {
    if (!firebaseUser) {
      Alert.alert("Nicht angemeldet", "Bitte melde dich zuerst an.");
      return;
    }

    if (!cycleProfile) {
      Alert.alert("Kein Profil", "Du brauchst zuerst ein Zyklusprofil.");
      return;
    }

    setIsBusy(true);
    try {
      await ensureUserRecord(firebaseUser, {
        sharedCycleCode: firebaseUserRecord?.sharedCycleCode ?? null,
      });
      const code = makeInviteCode();
      await createSharedCycleRoom(
        code,
        firebaseUser.uid,
        cycleProfile,
        firebaseUser.displayName ?? displayName.trim(),
      );
      setInviteCode(code);
      await Share.share({
        message: `Fleev Einladungscode: ${code}`,
        title: "Fleev Zyklus teilen",
      });
      Alert.alert(
        "Gemeinsamer Zyklus erstellt",
        "Der Code wurde erstellt und kann jetzt weitergegeben werden.",
      );
    } catch (error) {
      Alert.alert(
        "Erstellen fehlgeschlagen",
        getReadableErrorMessage(error, "Unbekannter Fehler"),
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoinSharedCycle = async () => {
    if (!firebaseUser) {
      Alert.alert("Nicht angemeldet", "Bitte melde dich zuerst an.");
      return;
    }

    const code = inviteCode.trim().toUpperCase();

    if (!code) {
      Alert.alert("Code fehlt", "Bitte einen Einladungscode eingeben.");
      return;
    }

    setIsBusy(true);
    try {
      await ensureUserRecord(firebaseUser, {
        sharedCycleCode: firebaseUserRecord?.sharedCycleCode ?? null,
      });
      const room = await joinSharedCycleRoom(
        code,
        firebaseUser.uid,
        firebaseUser.displayName ?? displayName.trim(),
      );

      if (!room) {
        Alert.alert("Code nicht gefunden", "Dieser Raum existiert nicht.");
        return;
      }

      Alert.alert("Verbunden", "Du bist jetzt mit dem gemeinsamen Zyklus verbunden.");
    } catch (error) {
      Alert.alert(
        "Beitritt fehlgeschlagen",
        getReadableErrorMessage(error, "Unbekannter Fehler"),
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleLeaveSharedCycle = async () => {
    if (!firebaseUser || !firebaseUserRecord?.sharedCycleCode) {
      return;
    }

    setIsBusy(true);
    try {
      await leaveSharedCycleRoom(firebaseUserRecord.sharedCycleCode, firebaseUser.uid);
      await syncUserRecord(firebaseUser.uid, {
        sharedCycleCode: null,
      });
      setInviteCode("");
      Alert.alert("Getrennt", "Du nutzt jetzt wieder deinen eigenen Zyklusraum.");
    } catch (error) {
      Alert.alert("Trennen fehlgeschlagen", error?.message ?? "Unbekannter Fehler");
    } finally {
      setIsBusy(false);
    }
  };

  const lastStart = cycleProfile?.lastPeriodStart
    ? formatCompactDate(new Date(cycleProfile.lastPeriodStart))
    : "nicht gesetzt";

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Einstellungen</Text>
          <Text style={styles.subtitle}>
            Hier findest du allgemeine Einstellungen, Konto und Zyklus-Steuerung.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Konto</Text>
          <Text style={styles.rowText}>
            {firebaseUser
              ? `Angemeldet als ${firebaseUser.displayName || firebaseUser.email || "Unbekannt"}`
              : "Noch nicht angemeldet. Ein Konto brauchst du für gemeinsame Zyklus-Räume."}
          </Text>

          <View style={styles.doubleRow}>
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Name</Text>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Benutzername"
                placeholderTextColor={Colors.FONT.secondary}
                style={styles.textInput}
              />
            </View>
          </View>

          <View style={styles.fieldStack}>
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>E-Mail</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="name@example.com"
                placeholderTextColor={Colors.FONT.secondary}
                style={styles.textInput}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Passwort</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Passwort"
                placeholderTextColor={Colors.FONT.secondary}
                style={styles.textInput}
                secureTextEntry
              />
            </View>
          </View>

          <Pressable onPress={handleSignIn} style={styles.primaryButton} disabled={isBusy}>
            <Text style={styles.primaryButtonText}>Anmelden</Text>
          </Pressable>

          <Pressable onPress={handleSignUp} style={styles.secondaryButton} disabled={isBusy}>
            <Text style={styles.secondaryButtonText}>Konto erstellen</Text>
          </Pressable>

          {googleAuthAvailable ? (
            <GoogleLoginButton />
          ) : (
            <View style={styles.googleNotice}>
              <Text style={styles.googleNoticeTitle}>Google Login noch nicht komplett</Text>
              <Text style={styles.googleNoticeText}>{googleNoticeText}</Text>
            </View>
          )}

          {firebaseUser ? (
            <Pressable onPress={handleSignOut} style={styles.secondaryButton} disabled={isBusy}>
              <Text style={styles.secondaryButtonText}>Abmelden</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Gemeinsamer Zyklus</Text>
          <Text style={styles.rowText}>
            Erstelle einen gemeinsamen Raum oder trete einem Raum mit Code bei.
          </Text>

          <TextInput
            value={inviteCode}
            onChangeText={setInviteCode}
            placeholder="Einladungscode"
            placeholderTextColor={Colors.FONT.secondary}
            style={styles.codeInput}
            autoCapitalize="characters"
          />

          <Pressable
            onPress={handleCreateSharedCycle}
            style={styles.primaryButton}
            disabled={isBusy}
          >
            <Text style={styles.primaryButtonText}>Raum erstellen</Text>
          </Pressable>

          <Pressable
            onPress={handleJoinSharedCycle}
            style={styles.secondaryButton}
            disabled={isBusy}
          >
            <Text style={styles.secondaryButtonText}>Raum beitreten</Text>
          </Pressable>

          {firebaseUserRecord?.sharedCycleCode ? (
            <Pressable
              onPress={handleLeaveSharedCycle}
              style={styles.secondaryButton}
              disabled={isBusy}
            >
              <Text style={styles.secondaryButtonText}>Raum verlassen</Text>
            </Pressable>
          ) : null}

          <Text style={styles.smallNote}>
            Aktiver Raum: {syncTarget?.type === "shared" ? syncTarget.key : "persönlich"}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Zyklusprofil</Text>
          <Text style={styles.rowText}>Letzter Start: {lastStart}</Text>
          <Text style={styles.rowText}>
            Zykluslänge: {cycleProfile?.cycleLength ?? "?"} Tage
          </Text>
          <Text style={styles.rowText}>
            Periodendauer: {cycleProfile?.periodLength ?? "?"} Tage
          </Text>
          <Text style={styles.rowText}>
            Abweichung: {cycleProfile?.variationDays ?? "?"} Tage
          </Text>
          <Text style={styles.rowText}>
            Aktuelle Verzögerung: {cycleProfile?.manualDelayDays ?? 0} Tage
          </Text>

          <Pressable onPress={onEditCycleSetup} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Zyklus neu einrichten</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Periode verspätet</Text>
          <Text style={styles.rowText}>
            Wenn die Periode noch nicht begonnen hat, kannst du die Verzögerung
            hier eintragen. Kalender und Vorhersagen verschieben sich dann.
          </Text>

          <View style={styles.delayRow}>
            <View
              style={styles.delayField}
              onLayout={(event) => {
                delayInputY.current = event.nativeEvent.layout.y;
              }}
            >
              <Text style={styles.fieldLabel}>Tage</Text>
              <TextInput
                value={delayDays}
                onChangeText={setDelayDays}
                onFocus={scrollToDelayInput}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={Colors.FONT.secondary}
                style={styles.numberInput}
                maxLength={2}
              />
            </View>
          </View>

          <Pressable onPress={handleSaveDelay} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Verzögerung speichern</Text>
          </Pressable>

          <Pressable onPress={handleResetDelay} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>
              Verzögerung zurücksetzen
            </Text>
          </Pressable>

          <Pressable
            onPress={handlePeriodStarted}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Periode ist gestartet</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.BACKGROUND,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 24,
    paddingTop: "12%",
    paddingBottom: 56,
  },
  card: {
    backgroundColor: Colors.SURFACE,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.FONT.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.FONT.secondary,
    lineHeight: 22,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 10,
  },
  rowText: {
    fontSize: 15,
    color: Colors.FONT.body,
    marginBottom: 8,
    lineHeight: 22,
  },
  smallNote: {
    fontSize: 12,
    color: Colors.FONT.secondary,
    marginTop: 10,
  },
  fieldStack: {
    gap: 10,
  },
  doubleRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
  },
  fieldBlock: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 8,
  },
  textInput: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.BACKGROUND,
    color: Colors.FONT.primary,
    fontSize: 16,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  codeInput: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.BACKGROUND,
    color: Colors.FONT.primary,
    fontSize: 16,
    fontWeight: "700",
    borderWidth: 1,
    borderColor: Colors.BORDER,
    marginBottom: 12,
  },
  secondaryButton: {
    marginTop: 10,
    alignSelf: "stretch",
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.BACKGROUND,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    paddingHorizontal: 14,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.FONT.primary,
  },
  googleNotice: {
    marginTop: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    backgroundColor: Colors.BACKGROUND,
  },
  googleNoticeTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 6,
  },
  googleNoticeText: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.FONT.secondary,
  },
  primaryButton: {
    marginTop: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: Colors.BUTTON.primaryActive,
    paddingHorizontal: 14,
  },
  primaryButtonText: {
    color: Colors.BUTTON.textPrimaryActive,
    fontSize: 15,
    fontWeight: "800",
  },
  delayRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  delayField: {
    flex: 1,
  },
  numberInput: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.BACKGROUND,
    color: Colors.FONT.primary,
    fontSize: 16,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
});
