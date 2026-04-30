import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Home from "./app/screens/Home";
import Games from "./app/screens/Games";
import Navbar from "./app/navbar/Navbar";
import Settings from "./app/screens/Settings";
import Tracker from "./app/screens/Tracker";
import CycleSetup from "./app/content/onboarding/CycleSetup";
import { Colors } from "./app/util/Colors";
import { getCycleProjection } from "./app/util/cycleMath";
import {
  cancelCycleNotifications,
  syncCycleNotifications,
} from "./app/util/cycleNotifications";
import {
  authStateListener,
  createPersonalProfile,
  leaveSharedCycleRoom,
  onValue,
  personalCycleRef,
  remove,
  sharedCycleProfileRef,
  syncUserRecord,
  userRecordRef,
  writeSharedCycleProfile,
} from "./app/util/firebase";
import { registerGamePushTokenForRoom } from "./app/util/gameNotifications";

const STORAGE_KEY = "fleev.cycleProfile";

export default function App() {
  const [activeTab, setActiveTab] = useState("Home");
  const [profile, setProfile] = useState(null);
  const [setupSkipped, setSetupSkipped] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [firebaseUserRecord, setFirebaseUserRecord] = useState(null);
  const [syncTarget, setSyncTarget] = useState(null);
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);
  const latestProfileRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((storedProfile) => {
        if (!mounted) {
          return;
        }

        const parsedProfile = storedProfile ? JSON.parse(storedProfile) : null;
        latestProfileRef.current = parsedProfile;
        setProfile(parsedProfile);
      })
      .catch(() => {
        if (mounted) {
          setProfile(null);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoadingProfile(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = authStateListener((user) => {
      setFirebaseUser(user);
      setIsFirebaseReady(true);

      if (!user) {
        setFirebaseUserRecord(null);
        setSyncTarget(null);
        return;
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!firebaseUser?.uid) {
      return undefined;
    }

    const userRef = userRecordRef(firebaseUser.uid);

    const unsubscribe = onValue(userRef, async (snapshot) => {
      const record = snapshot.exists() ? snapshot.val() : null;

      if (!record) {
        const nextRecord = {
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? "",
          displayName: firebaseUser.displayName ?? "",
          sharedCycleCode: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        await syncUserRecord(firebaseUser.uid, nextRecord);
        setFirebaseUserRecord(nextRecord);
        setSyncTarget({ type: "personal", key: firebaseUser.uid });
        return;
      }

      setFirebaseUserRecord(record);
      setSyncTarget(
        record.sharedCycleCode
          ? { type: "shared", key: record.sharedCycleCode }
          : { type: "personal", key: firebaseUser.uid },
      );
    });

    return unsubscribe;
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!profile) {
      cancelCycleNotifications().catch(() => {});
      return undefined;
    }

    syncCycleNotifications(profile).catch(() => {});

    return () => {
      cancelCycleNotifications().catch(() => {});
    };
  }, [
    profile?.lastPeriodStart,
    profile?.cycleLength,
    profile?.periodLength,
    profile?.variationDays,
    profile?.manualDelayDays,
  ]);

  useEffect(() => {
    if (!firebaseUser || syncTarget?.type !== "shared") {
      return;
    }

    registerGamePushTokenForRoom(
      syncTarget.key,
      firebaseUser,
      firebaseUser.displayName ?? firebaseUser.email ?? "",
    ).catch(() => {});
  }, [
    firebaseUser?.uid,
    firebaseUser?.displayName,
    firebaseUser?.email,
    syncTarget?.type,
    syncTarget?.key,
  ]);

  useEffect(() => {
    if (!firebaseUser || !syncTarget) {
      return undefined;
    }

    const dbRef =
      syncTarget.type === "shared"
        ? sharedCycleProfileRef(syncTarget.key)
        : personalCycleRef(syncTarget.key);

    const unsubscribe = onValue(dbRef, async (snapshot) => {
      if (!snapshot.exists()) {
        const localProfile = latestProfileRef.current;

        if (syncTarget.type === "personal" && localProfile) {
          await createPersonalProfile(firebaseUser.uid, localProfile);
        }

        return;
      }

      const remoteProfile = snapshot.val();
      latestProfileRef.current = remoteProfile;
      setProfile(remoteProfile);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(remoteProfile));
      setSetupSkipped(false);
    });

    return unsubscribe;
  }, [firebaseUser?.uid, syncTarget?.type, syncTarget?.key]);

  const cycleProjection = profile
    ? getCycleProjection(profile, new Date())
    : null;

  const persistProfile = async (nextProfile) => {
    const normalizedProfile = {
      ...nextProfile,
      updatedAt: new Date().toISOString(),
    };

    latestProfileRef.current = normalizedProfile;
    setSetupSkipped(false);
    setProfile(normalizedProfile);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedProfile));

    if (firebaseUser && syncTarget) {
      if (syncTarget.type === "shared") {
        await writeSharedCycleProfile(syncTarget.key, normalizedProfile);
      } else {
        await createPersonalProfile(firebaseUser.uid, normalizedProfile);
      }
    }
  };

  const saveProfile = async (nextProfile) => {
    await persistProfile(nextProfile);
  };

  const updateProfile = async (nextPatch) => {
    const nextProfile = {
      ...(latestProfileRef.current ?? profile ?? {}),
      ...nextPatch,
    };

    await persistProfile(nextProfile);
  };

  const resetProfile = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    latestProfileRef.current = null;
    setProfile(null);
    setSetupSkipped(false);
    setActiveTab("Home");

    if (firebaseUser) {
      if (syncTarget?.type === "shared") {
        await leaveSharedCycleRoom(syncTarget.key, firebaseUser.uid);
        await syncUserRecord(firebaseUser.uid, {
          sharedCycleCode: null,
        });
        setSyncTarget(null);
      } else {
        await remove(personalCycleRef(firebaseUser.uid));
      }
    }
  };

  if (isLoadingProfile || !isFirebaseReady) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={Colors.BUTTON.primaryActive} />
          <Text style={styles.loadingText}>Fleev wird geladen...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if (!profile) {
    if (!setupSkipped) {
      return (
        <SafeAreaProvider>
          <CycleSetup
            onComplete={saveProfile}
            onCancel={() => {
              setSetupSkipped(true);
              setActiveTab("Home");
            }}
          />
        </SafeAreaProvider>
      );
    }
  }

  const renderScreen = () => {
    switch (activeTab) {
      case "Tracker":
        return (
          <Tracker
            cycleProfile={profile}
            cycleProjection={cycleProjection}
          />
        );
      case "Games":
        return (
          <Games
            firebaseUser={firebaseUser}
            firebaseUserRecord={firebaseUserRecord}
            syncTarget={syncTarget}
          />
        );
      case "Settings":
        return (
          <Settings
            cycleProfile={profile}
            onEditCycleSetup={resetProfile}
            onUpdateCycleProfile={updateProfile}
            firebaseUser={firebaseUser}
            firebaseUserRecord={firebaseUserRecord}
            syncTarget={syncTarget}
          />
        );
      case "Home":
      default:
        return (
          <Home
            cycleProfile={profile}
            cycleProjection={cycleProjection}
            onOpenGames={() => setActiveTab("Games")}
            onOpenSettings={() => setActiveTab("Settings")}
          />
        );
    }
  };

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <View style={styles.content}>{renderScreen()}</View>
        <Navbar activeTab={activeTab} onTabPress={setActiveTab} />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.BACKGROUND,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 16,
    color: Colors.FONT.secondary,
    fontWeight: "600",
  },
  container: {
    flex: 1,
    backgroundColor: Colors.BACKGROUND,
  },
  content: {
    flex: 1,
  },
});
