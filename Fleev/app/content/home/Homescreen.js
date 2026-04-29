import { useMemo } from "react";
import { Pressable, ScrollView, View, Text, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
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

function getOverviewItems(cycleProfile, cycleProjection) {
  if (!cycleProjection) {
    return [];
  }

  return [
    {
      icon: "calendar-month-outline",
      label: "Nächster Start",
      value: formatCompactDate(cycleProjection.nextPeriodStart),
    },
    {
      icon: "sync",
      label: "Zyklustag",
      value: `${cycleProjection.cycleDay} / ${cycleProjection.cycleLength}`,
    },
    {
      icon: "water",
      label: "Periode",
      value: `${cycleProjection.periodLength} Tage`,
    },
    {
      icon: "swap-horizontal",
      label: "Variation",
      value: `${cycleProjection.variationDays} Tage`,
    },
  ];
}

export default function Homescreen({
  cycleProfile,
  cycleProjection,
  onOpenGames,
  onOpenSettings,
}) {
  const status = useMemo(
    () => getHomeStatus(cycleProfile, cycleProjection),
    [cycleProfile, cycleProjection],
  );

  const overviewItems = useMemo(
    () => getOverviewItems(cycleProfile, cycleProjection),
    [cycleProfile, cycleProjection],
  );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroBadge}>
            <MaterialCommunityIcons
              name="heart-pulse"
              size={16}
              color={Colors.BUTTON.textPrimaryActive}
            />
            <Text style={styles.heroBadgeText}>Fleev</Text>
          </View>

          <View style={styles.smallBadge}>
            <MaterialCommunityIcons
              name="calendar-month-outline"
              size={14}
              color={Colors.FONT.primary}
            />
            <Text style={styles.smallBadgeText}>Heute</Text>
          </View>
        </View>

        <Text style={styles.heroKicker}>{status.kicker}</Text>
        <Text style={styles.heroTip}>{status.tip}</Text>
      </View>

      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Überblick</Text>
        <Text style={styles.sectionHint}>Deine wichtigsten Zyklusdaten</Text>
      </View>

      <View style={styles.overviewGrid}>
        {overviewItems.map((item) => (
          <View key={item.label} style={styles.overviewCard}>
            <MaterialCommunityIcons
              name={item.icon}
              size={20}
              color={Colors.BUTTON.primaryActive}
            />
            <Text style={styles.overviewLabel}>{item.label}</Text>
            <Text style={styles.overviewValue}>{item.value}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Aktionen</Text>
        <Text style={styles.sectionBody}>
          Starte direkt ein Spiel oder teile deinen Zyklus mit jemandem.
        </Text>

        <Pressable onPress={onOpenGames} style={styles.primaryActionButton}>
          <MaterialCommunityIcons
            name="gamepad-variant-outline"
            size={18}
            color={Colors.BUTTON.textPrimaryActive}
          />
          <Text style={styles.primaryActionText}>Spiele starten</Text>
        </Pressable>

        <Pressable onPress={onOpenSettings} style={styles.secondaryActionButton}>
          <MaterialCommunityIcons
            name="share-variant-outline"
            size={18}
            color={Colors.FONT.primary}
          />
          <Text style={styles.secondaryActionText}>Zyklus teilen</Text>
        </Pressable>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Heute wichtig</Text>
        <Text style={styles.sectionBody}>
          {cycleProjection
            ? `Letzter Start: ${formatCompactDate(
                new Date(cycleProjection.lastPeriodStart),
              )}`
            : "Bitte richte zuerst dein Zyklusprofil ein."}
        </Text>
        <Text style={styles.sectionBody}>
          {cycleProjection
            ? `Aktuelle Verzögerung: ${cycleProjection.manualDelayDays} Tage`
            : "Noch keine Daten vorhanden."}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: Colors.BACKGROUND,
    paddingTop: 36,
  },
  content: {
    padding: 20,
    paddingBottom: 24,
  },
  heroCard: {
    backgroundColor: Colors.SURFACE,
    borderRadius: 28,
    padding: 20,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.BUTTON.primaryActive,
  },
  heroBadgeText: {
    color: Colors.BUTTON.textPrimaryActive,
    fontWeight: "800",
    fontSize: 13,
  },
  smallBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  smallBadgeText: {
    color: Colors.FONT.primary,
    fontWeight: "700",
    fontSize: 12,
  },
  heroKicker: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "900",
    color: Colors.FONT.primary,
    marginBottom: 10,
  },
  heroTip: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.FONT.secondary,
  },
  sectionHeaderRow: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 4,
  },
  sectionHint: {
    fontSize: 13,
    color: Colors.FONT.secondary,
  },
  overviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 18,
  },
  overviewCard: {
    width: "48%",
    minHeight: 110,
    backgroundColor: Colors.SURFACE,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  overviewLabel: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: Colors.FONT.secondary,
  },
  overviewValue: {
    marginTop: 6,
    fontSize: 15,
    fontWeight: "800",
    color: Colors.FONT.primary,
    lineHeight: 21,
  },
  sectionCard: {
    backgroundColor: Colors.SURFACE,
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  sectionBody: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.FONT.body,
    marginBottom: 10,
  },
  primaryActionButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: Colors.BUTTON.primaryActive,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  primaryActionText: {
    color: Colors.BUTTON.textPrimaryActive,
    fontSize: 15,
    fontWeight: "800",
  },
  secondaryActionButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  secondaryActionText: {
    color: Colors.FONT.primary,
    fontSize: 15,
    fontWeight: "800",
  },
});
