import { useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "../util/Colors";
import Calendar, {
  formatDate,
  getDayStatusDescription,
  getDayStatusLabel,
} from "../content/tracker/Calendar";
import { formatCompactDate, getCycleStateForDate } from "../util/cycleMath";

export default function Tracker({ cycleProfile, cycleProjection }) {
  const [selectedDate, setSelectedDate] = useState(null);

  const nextPeriodLabel = cycleProjection
    ? formatCompactDate(cycleProjection.nextPeriodStart)
    : "Unbekannt";

  const selectedDay = selectedDate ? new Date(selectedDate) : null;
  const selectedDayState = useMemo(
    () => (selectedDay ? getCycleStateForDate(selectedDay, cycleProfile) : null),
    [cycleProfile, selectedDay],
  );
  const today = new Date();
  const selectedIsToday = selectedDay
    ? selectedDay.toDateString() === today.toDateString()
    : false;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Zyklus</Text>
        <Text style={styles.subtitle}>
          Der Kalender unten zeigt den Vormonat, den aktuellen Monat und die
          folgenden Monate. Er nutzt deine gespeicherten Daten, um das nächste
          Zyklusfenster zu berechnen.
        </Text>
      </View>

      {cycleProjection ? (
        selectedDay ? (
          <View style={styles.selectionCard}>
            <View style={styles.selectionHeader}>
              <View style={styles.selectionHeaderText}>
                <Text style={styles.summaryLabel}>Ausgewählter Tag</Text>
                <Text style={styles.selectionTitle}>{formatDate(selectedDay)}</Text>
                <Text style={styles.selectionStatus}>
                  {getDayStatusLabel(selectedDayState, selectedIsToday)}
                </Text>
              </View>
              <Pressable
                onPress={() => setSelectedDate(null)}
                style={styles.clearButton}
              >
                <Text style={styles.clearButtonText}>Schließen</Text>
              </Pressable>
            </View>
            <Text style={styles.selectionDescription}>
              {getDayStatusDescription(selectedDayState, selectedDay)}
            </Text>
          </View>
        ) : (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Zyklusübersicht</Text>
            <Text style={styles.summaryText}>
              Letzter eingetragener Start:{" "}
              {cycleProfile?.lastPeriodStart
                ? formatCompactDate(new Date(cycleProfile.lastPeriodStart))
                : "Unbekannt"}
            </Text>
            <Text style={styles.summaryText}>
              Nächster erwarteter Start: {nextPeriodLabel}
            </Text>
            <Text style={styles.summaryText}>
              Zyklustag: {cycleProjection.cycleDay} von{" "}
              {cycleProjection.cycleLength}
            </Text>
            <Text style={styles.summaryText}>
              Periodendauer: {cycleProjection.periodLength} Tage
            </Text>
            <Text style={styles.summaryText}>
              Aktuelle Verzögerung: {cycleProjection.manualDelayDays} Tage
            </Text>
            <Text style={styles.summaryText}>
              Variationsfenster:{" "}
              {formatCompactDate(cycleProjection.nextWindowStart)} -{" "}
              {formatCompactDate(cycleProjection.nextWindowEnd)}
            </Text>
            <Text style={styles.summaryText}>
              {cycleProjection.isDelayPending
                ? `Die Periode ist aktuell um ${cycleProjection.manualDelayDays} Tage verschoben.`
                : cycleProjection.isLikelyDelayed
                  ? `Dieser Zyklus wirkt um etwa ${cycleProjection.daysPastWindowEnd} Tage verzögert.`
                  : cycleProjection.isWithinExpectedWindow
                    ? "Du befindest dich gerade im erwarteten Fenster."
                    : `Das erwartete Fenster beginnt in etwa ${cycleProjection.daysUntilWindowStart} Tagen.`}
            </Text>
          </View>
        )
      ) : null}

      <View style={styles.calendar}>
        <Calendar
          delayDays={cycleProfile?.manualDelayDays ?? 0}
          cycleProfile={cycleProfile}
          selectedDate={selectedDate}
          onDayPress={setSelectedDate}
          showSelectionCard={false}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: 32,
    flex: 1,
    backgroundColor: Colors.BACKGROUND,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 12,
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
  summaryCard: {
    marginHorizontal: 24,
    marginBottom: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: Colors.SURFACE,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.FONT.body,
    marginTop: 4,
  },
  selectionCard: {
    marginHorizontal: 24,
    marginBottom: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: Colors.SURFACE,
  },
  selectionHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  selectionHeaderText: {
    flex: 1,
  },
  selectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 6,
  },
  selectionStatus: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.BUTTON.primaryActive,
  },
  selectionDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.FONT.body,
    marginTop: 10,
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  clearButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.FONT.primary,
  },
  calendar: {
    flex: 1,
  },
});
