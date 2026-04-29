import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Home from "./app/screens/Home";
import Navbar from "./app/navbar/Navbar";
import Settings from "./app/screens/Settings";
import Tracker from "./app/screens/Tracker";
import CycleSetup from "./app/content/onboarding/CycleSetup";
import { Colors } from "./app/util/Colors";
import { getCycleProjection } from "./app/util/cycleMath";

const STORAGE_KEY = "fleev.cycleProfile";

export default function App() {
  const [activeTab, setActiveTab] = useState("Home");
  const [profile, setProfile] = useState(null);
  const [setupSkipped, setSetupSkipped] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  useEffect(() => {
    let mounted = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((storedProfile) => {
        if (!mounted) {
          return;
        }

        setProfile(storedProfile ? JSON.parse(storedProfile) : null);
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

  const cycleProjection = profile ? getCycleProjection(profile, new Date()) : null;

  const saveProfile = async (nextProfile) => {
    setSetupSkipped(false);
    setProfile(nextProfile);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
  };

  const updateProfile = async (nextPatch) => {
    const nextProfile = {
      ...profile,
      ...nextPatch,
      updatedAt: new Date().toISOString(),
    };

    setProfile(nextProfile);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
  };

  const resetProfile = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setProfile(null);
    setSetupSkipped(false);
    setActiveTab("Home");
  };

  if (isLoadingProfile) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={Colors.BUTTON.primaryActive} />
        <Text style={styles.loadingText}>Fleev wird geladen...</Text>
      </View>
    );
  }

  if (!profile) {
    if (!setupSkipped) {
      return (
        <CycleSetup
          onComplete={saveProfile}
          onCancel={() => {
            setSetupSkipped(true);
            setActiveTab("Home");
          }}
        />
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
      case "Settings":
        return <Settings
          cycleProfile={profile}
          onEditCycleSetup={resetProfile}
          onUpdateCycleProfile={updateProfile}
        />;
      case "Home":
      default:
        return <Home
          cycleProfile={profile}
          cycleProjection={cycleProjection}
        />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>{renderScreen()}</View>
      <Navbar activeTab={activeTab} onTabPress={setActiveTab} />
    </View>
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
