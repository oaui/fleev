import { useMemo } from "react";
import { ScrollView, View, Text, StyleSheet } from "react-native";
import { Colors } from "../../util/Colors";
import {
  differenceInDays,
  formatCompactDate,
  getCycleStateForDate,
} from "../../util/cycleMath";

function getHomeStatus(cycleProfile, cycleProjection) {
  if (!cycleProfile || !cycleProjection) {
    return {
      kicker: "Zyklusdaten fehlen",
      tip: "Bitte richte zuerst dein Zyklusprofil ein.",
    };
  }

  const today = new Date();
  const todayState = getCycleStateForDate(today, cycleProfile);

  if (!todayState) {
    return {
      kicker: "Zyklusdaten fehlen",
      tip: "Bitte richte zuerst dein Zyklusprofil ein.",
    };
  }

  const now = new Date();

  if (todayState.isDelayPending) {
    const daysUntilPeriod = Math.max(
      0,
      differenceInDays(todayState.nextCycleStart, now),
    );
    return {
      kicker:
        daysUntilPeriod === 0
          ? "Periode beginnt heute."
          : `Periode beginnt in ${daysUntilPeriod} Tagen.`,
      tip: `Du hast aktuell eine Verzögerung von ${cycleProjection.manualDelayDays} Tagen gespeichert.`,
    };
  }

  if (todayState.isMenstruation) {
    const daysLeft = Math.max(0, differenceInDays(todayState.periodEnd, now));
    return {
      kicker:
        daysLeft === 0
          ? "Periode läuft gerade."
          : `Periode endet in ${daysLeft} Tagen.`,
      tip: `Deine aktuelle Phase hat am ${formatCompactDate(
        todayState.periodStart,
      )} begonnen.`,
    };
  }

  if (now < todayState.fertileWindowStart) {
    const daysUntilFertile = differenceInDays(
      todayState.fertileWindowStart,
      now,
    );
    return {
      kicker:
        daysUntilFertile === 0
          ? "Fruchtbares Fenster beginnt heute."
          : `Fruchtbar in ${daysUntilFertile} Tagen.`,
      tip: `Dein fruchtbares Fenster läuft ungefähr von ${formatCompactDate(
        todayState.fertileWindowStart,
      )} bis ${formatCompactDate(todayState.fertileWindowEnd)}.`,
    };
  }

  if (todayState.isFertile) {
    const daysUntilOvulation = Math.max(
      0,
      differenceInDays(todayState.ovulationDay, now),
    );
    return {
      kicker:
        daysUntilOvulation === 0
          ? "Eisprung ist heute."
          : `Fruchtbar bis in ${daysUntilOvulation} Tagen.`,
      tip: `Das fruchtbare Fenster endet am ${formatCompactDate(
        todayState.fertileWindowEnd,
      )}.`,
    };
  }

  const daysUntilPeriod = differenceInDays(todayState.nextCycleStart, now);

  return {
    kicker:
      daysUntilPeriod === 0
        ? "Periode beginnt heute."
        : `Periode beginnt in ${daysUntilPeriod} Tagen.`,
    tip: `Der nächste Start wird aktuell für ${formatCompactDate(
      cycleProjection.nextPeriodStart,
    )} berechnet.`,
  };
}

export default function Homescreen({ cycleProfile, cycleProjection }) {
  const status = useMemo(
    () => getHomeStatus(cycleProfile, cycleProjection),
    [cycleProfile, cycleProjection],
  );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={styles.info}>
          <Text style={styles.kicker}>{status.kicker}</Text>
          <Text style={styles.tip}>{status.tip}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Schnellaktionen</Text>
        <Text style={styles.sectionBody}>
          Hier kannst du später Buttons, Zusammenfassungen, Karten oder Charts
          ergänzen.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Geplante Funktionen</Text>
        <Text style={styles.sectionBody}>- Aktivitätsverlauf</Text>
        <Text style={styles.sectionBody}>- Statistikübersicht</Text>
        <Text style={styles.sectionBody}>- Gespeicherte Kurzbefehle</Text>
        <Text style={styles.sectionBody}>- Eigene Startseiten-Widgets</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Freier Bereich</Text>
        <Text style={styles.sectionBody}>
          Scroll weiter und füge später einfach weitere Bereiche hinzu.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: Colors.BACKGROUND,
    paddingTop: 45,
  },
  content: {
    padding: 24,
    paddingBottom: 20,
  },
  hero: {
    marginBottom: 24,
  },
  kicker: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: Colors.FONT.primary,
    marginBottom: 8,
    textAlign: "center",
  },
  info: {
    paddingTop: "40%",
    paddingBottom: "40%",
  },
  tip: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.FONT.primary,
    textAlign: "center",
  },
  section: {
    padding: 18,
    borderRadius: 18,
    backgroundColor: Colors.SURFACE,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.FONT.primary,
    marginBottom: 8,
  },
  sectionBody: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.FONT.body,
    marginBottom: 6,
  },
});
