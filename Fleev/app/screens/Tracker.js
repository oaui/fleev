import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../util/Colors";
import Calendar from "../content/tracker/Calendar";
import { formatCompactDate } from "../util/cycleMath";

export default function Tracker({ cycleProfile, cycleProjection }) {
  const nextPeriodLabel = cycleProjection
    ? formatCompactDate(cycleProjection.nextPeriodStart)
    : "Unbekannt";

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
      ) : null}

      <View style={styles.calendar}>
        <Calendar
          delayDays={cycleProfile?.manualDelayDays ?? 0}
          cycleProfile={cycleProfile}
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
  calendar: {
    flex: 1,
  },
});
