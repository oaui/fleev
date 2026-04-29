import { useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Colors } from "../../util/Colors";
import {
  formatCompactDate,
  getCycleProjection,
  parseDateParts,
} from "../../util/cycleMath";

function NumberField({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength = 3,
  onFocus,
  onLayout,
}) {
  return (
    <View style={styles.fieldBlock} onLayout={onLayout}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.FONT.secondary}
        keyboardType="number-pad"
        maxLength={maxLength}
        style={styles.numberInput}
        onFocus={onFocus}
      />
    </View>
  );
}

export default function CycleSetup({ onComplete, onCancel }) {
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [cycleLength, setCycleLength] = useState("28");
  const [periodLength, setPeriodLength] = useState("5");
  const [variationDays, setVariationDays] = useState("3");
  const [error, setError] = useState("");
  const scrollRef = useRef(null);
  const fieldLayouts = useRef({});

  const parsedStartDate = useMemo(
    () => parseDateParts(day, month, year),
    [day, month, year],
  );

  const preview = useMemo(() => {
    if (!parsedStartDate) {
      return null;
    }

    return getCycleProjection(
      {
        lastPeriodStart: parsedStartDate,
        cycleLength: Number(cycleLength),
        periodLength: Number(periodLength),
        variationDays: Number(variationDays),
      },
      new Date(),
    );
  }, [parsedStartDate, cycleLength, periodLength, variationDays]);

  const handleSave = () => {
    setError("");

    if (!parsedStartDate) {
      setError("Bitte gib ein gueltiges Startdatum ein.");
      return;
    }

    const cycle = Number(cycleLength);
    const period = Number(periodLength);
    const variation = Number(variationDays);

    if (!Number.isFinite(cycle) || cycle < 21 || cycle > 45) {
      setError("Die Zykluslaenge liegt normalerweise zwischen 21 und 45 Tagen.");
      return;
    }

    if (!Number.isFinite(period) || period < 1 || period > 14) {
      setError("Die Periodendauer sollte zwischen 1 und 14 Tagen liegen.");
      return;
    }

    if (!Number.isFinite(variation) || variation < 0 || variation > 14) {
      setError("Die Abweichung sollte zwischen 0 und 14 Tagen liegen.");
      return;
    }

    onComplete({
      lastPeriodStart: parsedStartDate.toISOString(),
      cycleLength: cycle,
      periodLength: period,
      variationDays: variation,
      manualDelayDays: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  const fillToday = () => {
    const today = new Date();
    setDay(`${today.getDate()}`.padStart(2, "0"));
    setMonth(`${today.getMonth() + 1}`.padStart(2, "0"));
    setYear(`${today.getFullYear()}`);
  };

  const scrollToField = (fieldKey) => {
    const scrollView = scrollRef.current;
    const position = fieldLayouts.current[fieldKey];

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
        <View style={styles.hero}>
          <View style={styles.heroRow}>
            <View style={styles.heroText}>
              <Text style={styles.kicker}>Ersteinrichtung</Text>
              <Text style={styles.title}>Lege dein Zyklusprofil an</Text>
              <Text style={styles.subtitle}>
                Gib uns einmal die wichtigsten Daten, dann kann Fleev dein
                nächstes Zyklusfenster automatisch berechnen.
              </Text>
            </View>

            <Pressable
              onPress={onCancel}
              style={styles.cancelButton}
              accessibilityRole="button"
              accessibilityLabel="Ersteinrichtung abbrechen"
            >
              <Text style={styles.cancelButtonText}>×</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Letzter Periodenbeginn</Text>
          <Text style={styles.sectionText}>
            Trage den ersten Tag der Blutung ein. Das ist Tag 1 des Zyklus.
          </Text>

          <View style={styles.dateRow}>
            <NumberField
              onLayout={(event) => {
                fieldLayouts.current.day = event.nativeEvent.layout.y;
              }}
              onFocus={() => scrollToField("day")}
              label="Tag"
              value={day}
              onChangeText={setDay}
              placeholder="DD"
              maxLength={2}
            />
            <NumberField
              onLayout={(event) => {
                fieldLayouts.current.month = event.nativeEvent.layout.y;
              }}
              onFocus={() => scrollToField("month")}
              label="Monat"
              value={month}
              onChangeText={setMonth}
              placeholder="MM"
              maxLength={2}
            />
            <NumberField
              onLayout={(event) => {
                fieldLayouts.current.year = event.nativeEvent.layout.y;
              }}
              onFocus={() => scrollToField("year")}
              label="Jahr"
              value={year}
              onChangeText={setYear}
              placeholder="YYYY"
              maxLength={4}
            />
          </View>

          <Pressable onPress={fillToday} style={styles.ghostButton}>
            <Text style={styles.ghostButtonText}>Heute verwenden</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Zyklusdetails</Text>
          <Text style={styles.sectionText}>
            Die Standardwerte sind bereits ausgefuellt, du kannst sie aber an
            deinen Koerper anpassen.
          </Text>

          <View style={styles.inlineRow}>
            <NumberField
              onLayout={(event) => {
                fieldLayouts.current.cycleLength = event.nativeEvent.layout.y;
              }}
              onFocus={() => scrollToField("cycleLength")}
              label="Zykluslaenge"
              value={cycleLength}
              onChangeText={setCycleLength}
              placeholder="28"
              maxLength={2}
            />
            <NumberField
              onLayout={(event) => {
                fieldLayouts.current.periodLength = event.nativeEvent.layout.y;
              }}
              onFocus={() => scrollToField("periodLength")}
              label="Periodendauer"
              value={periodLength}
              onChangeText={setPeriodLength}
              placeholder="5"
              maxLength={2}
            />
          </View>

          <NumberField
            onLayout={(event) => {
              fieldLayouts.current.variationDays = event.nativeEvent.layout.y;
            }}
            onFocus={() => scrollToField("variationDays")}
            label="Abweichung / Verzoegerung"
            value={variationDays}
            onChangeText={setVariationDays}
            placeholder="3"
            maxLength={2}
          />
        </View>

        <View style={styles.previewCard}>
          <Text style={styles.sectionTitle}>Vorschau</Text>
          {parsedStartDate && preview ? (
            <>
              <Text style={styles.previewLine}>
                Letzter Start: {formatCompactDate(parsedStartDate)}
              </Text>
              <Text style={styles.previewLine}>
                Naechster erwarteter Beginn:{" "}
                {formatCompactDate(preview.nextPeriodStart)}
              </Text>
              <Text style={styles.previewLine}>
                Aktueller Zyklustag: {preview.cycleDay}
              </Text>
              <Text style={styles.previewLine}>
                Erwartetes Fenster: {formatCompactDate(preview.nextWindowStart)} -{" "}
                {formatCompactDate(preview.nextWindowEnd)}
              </Text>
            </>
          ) : (
            <Text style={styles.previewLine}>
              Trage das Datum ein, um eine Live-Vorschau zu sehen.
            </Text>
          )}
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Pressable onPress={handleSave} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Einrichtung speichern</Text>
        </Pressable>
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
    padding: 10,
    paddingBottom: 60,
    paddingTop: 48,
  },
  hero: {
    marginBottom: 20,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  heroText: {
    flex: 1,
  },
  cancelButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.SURFACE,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  cancelButtonText: {
    fontSize: 28,
    lineHeight: 28,
    color: Colors.FONT.secondary,
    fontWeight: "400",
    marginTop: -2,
  },
  kicker: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 6,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.FONT.secondary,
  },
  card: {
    backgroundColor: Colors.SURFACE,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  previewCard: {
    backgroundColor: Colors.SURFACE,
    borderRadius: 20,
    padding: 18,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 6,
  },
  sectionText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.FONT.secondary,
    marginBottom: 14,
  },
  dateRow: {
    flexDirection: "row",
    gap: 10,
  },
  inlineRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 8,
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
  ghostButton: {
    alignSelf: "flex-start",
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  ghostButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.FONT.primary,
  },
  previewLine: {
    fontSize: 14,
    lineHeight: 22,
    color: Colors.FONT.body,
    marginTop: 6,
  },
  errorText: {
    color: "#b00020",
    fontWeight: "600",
    marginBottom: 12,
  },
  primaryButton: {
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: Colors.BUTTON.primaryActive,
  },
  primaryButtonText: {
    color: Colors.BUTTON.textPrimaryActive,
    fontSize: 16,
    fontWeight: "800",
  },
});
