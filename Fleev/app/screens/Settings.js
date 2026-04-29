import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
  Text,
  StyleSheet,
  TextInput,
} from "react-native";
import { Colors } from "../util/Colors";
import { formatCompactDate } from "../util/cycleMath";

export default function Settings({
  cycleProfile,
  onEditCycleSetup,
  onUpdateCycleProfile,
}) {
  const [delayDays, setDelayDays] = useState(
    `${cycleProfile?.manualDelayDays ?? 0}`,
  );
  const scrollRef = useRef(null);
  const delayInputY = useRef(null);

  useEffect(() => {
    setDelayDays(`${cycleProfile?.manualDelayDays ?? 0}`);
  }, [cycleProfile?.manualDelayDays]);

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

  if (!cycleProfile) {
    return (
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={styles.title}>Einstellungen</Text>
            <Text style={styles.subtitle}>
              Hier findest du allgemeine Einstellungen und die Zyklus-Steuerung.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Kein Profil vorhanden</Text>
            <Text style={styles.rowText}>
              Du hast die Ersteinrichtung abgebrochen oder noch nicht
              abgeschlossen. Es wurde nichts gespeichert.
            </Text>
            <Pressable onPress={onEditCycleSetup} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>
                Zyklus jetzt einrichten
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  const lastStart = cycleProfile.lastPeriodStart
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
            Hier findest du allgemeine Einstellungen und die Zyklus-Steuerung.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Zyklusprofil</Text>
          <Text style={styles.rowText}>Letzter Start: {lastStart}</Text>
          <Text style={styles.rowText}>
            Zykluslänge: {cycleProfile.cycleLength ?? "?"} Tage
          </Text>
          <Text style={styles.rowText}>
            Periodendauer: {cycleProfile.periodLength ?? "?"} Tage
          </Text>
          <Text style={styles.rowText}>
            Abweichung: {cycleProfile.variationDays ?? "?"} Tage
          </Text>
          <Text style={styles.rowText}>
            Aktuelle Verzögerung: {cycleProfile.manualDelayDays ?? 0} Tage
          </Text>

          <Pressable onPress={onEditCycleSetup} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Zyklus einrichten</Text>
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
    paddingTop: "20%",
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
  },
  secondaryButton: {
    marginTop: 10,
    alignSelf: "flex-start",
    backgroundColor: Colors.BACKGROUND,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.FONT.primary,
  },
  primaryButton: {
    marginTop: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: Colors.BUTTON.primaryActive,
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
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 8,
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
