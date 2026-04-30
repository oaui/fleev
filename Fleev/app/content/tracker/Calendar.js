import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../util/Colors";
import { getCycleStateForDate } from "../../util/cycleMath";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_DAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mrz",
  "Apr",
  "Mai",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Okt",
  "Nov",
  "Dez",
];

function normalizeDate(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

function addDays(date, days) {
  const next = normalizeDate(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date, months) {
  const next = normalizeDate(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 12);
}

function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 12);
}

export function formatDate(date) {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function formatMonthTitle(date) {
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getVisibleWindow(anchorDate, delayDays) {
  const delayedAnchor = addDays(normalizeDate(anchorDate), delayDays);
  const startDate = startOfMonth(addMonths(delayedAnchor, -1));
  const endDate = endOfMonth(addMonths(delayedAnchor, 11));
  const periodDays =
    Math.round((endDate.getTime() - startDate.getTime()) / DAY_MS) + 1;

  return {
    startDate,
    endDate,
    periodDays,
  };
}

function buildMonthSections(startDate, endDate) {
  const sections = [];
  let cursor = startOfMonth(startDate);

  while (cursor <= endDate) {
    const monthStart = startOfMonth(cursor);
    const monthEnd = endOfMonth(cursor);
    const visibleStart = monthStart < startDate ? startDate : monthStart;
    const visibleEnd = monthEnd > endDate ? endDate : monthEnd;
    const days = [];

    for (
      let current = normalizeDate(visibleStart);
      current <= visibleEnd;
      current = addDays(current, 1)
    ) {
      days.push(normalizeDate(current));
    }

    sections.push({
      monthStart,
      days,
    });

    cursor = addMonths(cursor, 1);
  }

  return sections;
}

export function getDayStatusLabel(dayState, isToday) {
  if (!dayState) {
    return isToday ? "Heute ohne Zyklusdaten" : "Kein Zyklusereignis";
  }

  if (dayState.type === "delayed") {
    return dayState.isPredictedStart
      ? "Verzögerter Periodenstart"
      : "Periode verzögert";
  }

  if (dayState.isMenstruation) {
    return "Menstruation";
  }

  if (dayState.isOvulation) {
    return "Eisprung";
  }

  if (dayState.isFertile) {
    return "Fruchtbare Tage";
  }

  return isToday ? "Heute" : "Kein Zyklusereignis";
}

export function getDayStatusDescription(dayState, day) {
  if (!dayState) {
    return `Für den ${formatDate(day)} ist kein Eintrag im Zyklus markiert.`;
  }

  if (dayState.type === "delayed") {
    return `Die Periode ist aktuell um ${dayState.manualDelayDays} Tage verschoben.`;
  }

  if (dayState.isMenstruation) {
    return `Menstruation vom ${formatDate(dayState.periodStart)} bis ${formatDate(dayState.periodEnd)}.`;
  }

  if (dayState.isOvulation) {
    return `Eisprung ungefähr am ${formatDate(dayState.ovulationDay)}.`;
  }

  if (dayState.isFertile) {
    return `Fruchtbares Fenster vom ${formatDate(dayState.fertileWindowStart)} bis ${formatDate(dayState.fertileWindowEnd)}.`;
  }

  return `Für den ${formatDate(day)} ist kein Zyklusereignis markiert.`;
}

export default function Calendar({
  anchorDate = new Date(),
  delayDays = 0,
  cycleProfile,
  onDayPress,
  selectedDate,
  showSelectionCard = true,
}) {
  const [internalSelectedDate, setInternalSelectedDate] = useState(null);

  const { startDate, endDate, periodDays } = useMemo(
    () => getVisibleWindow(anchorDate, delayDays),
    [anchorDate, delayDays],
  );

  const sections = useMemo(
    () => buildMonthSections(startDate, endDate),
    [startDate, endDate],
  );

  const activeSelectedDate =
    selectedDate === undefined ? internalSelectedDate : selectedDate;
  const selectedKey = activeSelectedDate
    ? getDateKey(normalizeDate(activeSelectedDate))
    : null;
  const todayKey = getDateKey(normalizeDate(new Date()));
  const selectedDay = activeSelectedDate ? normalizeDate(activeSelectedDate) : null;
  const selectedDayState = selectedDay
    ? getCycleStateForDate(selectedDay, cycleProfile)
    : null;

  const handleDayPress = (day) => {
    if (selectedDate === undefined) {
      setInternalSelectedDate(day);
    }

    onDayPress?.(day);
  };

  const handleClearSelection = () => {
    if (selectedDate === undefined) {
      setInternalSelectedDate(null);
      return;
    }

    onDayPress?.(null);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {!activeSelectedDate || !showSelectionCard ? (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Monatsfenster</Text>
          <Text style={styles.summaryTitle}>
            {formatDate(startDate)} bis {formatDate(endDate)}
          </Text>
          <Text style={styles.summaryText}>{periodDays} Tage insgesamt</Text>
          <Text style={styles.summaryText}>
            Verzögerung: {delayDays >= 0 ? `+${delayDays}` : delayDays} Tage
          </Text>
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, styles.legendMenstruation]} />
              <Text style={styles.legendText}>Menstruation</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, styles.legendFertile]} />
              <Text style={styles.legendText}>Fruchtbar</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, styles.legendOvulation]} />
              <Text style={styles.legendText}>Eisprung</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, styles.legendDelayed]} />
              <Text style={styles.legendText}>Verspätet</Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.selectionCard}>
          <View style={styles.selectionHeader}>
            <View style={styles.selectionHeaderText}>
              <Text style={styles.summaryLabel}>Ausgewählter Tag</Text>
              <Text style={styles.selectionTitle}>{formatDate(selectedDay)}</Text>
              <Text style={styles.selectionStatus}>
                {getDayStatusLabel(selectedDayState, selectedKey === todayKey)}
              </Text>
            </View>
            <Pressable onPress={handleClearSelection} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>Schließen</Text>
            </Pressable>
          </View>
          <Text style={styles.selectionDescription}>
            {getDayStatusDescription(selectedDayState, selectedDay)}
          </Text>
        </View>
      )}

      {sections.map((section) => {
        const firstDayIndex = section.days.length
          ? section.days[0].getDay()
          : 0;
        const leadingBlankCount = section.days.length ? firstDayIndex : 0;

        return (
          <View key={getDateKey(section.monthStart)} style={styles.monthCard}>
            <Text style={styles.monthTitle}>
              {formatMonthTitle(section.monthStart)}
            </Text>

            <View style={styles.weekRow}>
              {WEEK_DAYS.map((day) => (
                <Text key={day} style={styles.weekLabel}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {Array.from({ length: leadingBlankCount }).map((_, index) => (
                <View key={`blank-${index}`} style={styles.daySpacer} />
              ))}

              {section.days.map((day) => {
                const key = getDateKey(day);
                const isSelected = key === selectedKey;
                const isToday = key === todayKey;
                const dayState = getCycleStateForDate(day, cycleProfile);
                const isDelayedStart =
                  dayState?.type === "delayed" && dayState?.isPredictedStart;

                return (
                  <Pressable
                    key={key}
                    onPress={() => handleDayPress(day)}
                    style={styles.dayCell}
                  >
                    <View
                      style={[
                        styles.dayRing,
                        dayState?.type === "menstruation" &&
                          styles.dayRingMenstruation,
                        dayState?.type === "fertile" && styles.dayRingFertile,
                        dayState?.type === "ovulation" &&
                          styles.dayRingOvulation,
                        isDelayedStart && styles.dayRingDelayed,
                        isToday && styles.dayRingToday,
                        isSelected && styles.dayRingSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          dayState?.type && !isToday && styles.dayTextMarked,
                          isToday && styles.dayTextToday,
                          isSelected && !isToday && styles.dayTextSelected,
                        ]}
                      >
                        {day.getDate()}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: Colors.BACKGROUND,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  summaryCard: {
    backgroundColor: Colors.SURFACE,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  selectionCard: {
    backgroundColor: Colors.SURFACE,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.1,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 6,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.FONT.primary,
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
    color: Colors.FONT.body,
    marginTop: 4,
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
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  legendMenstruation: {
    backgroundColor: Colors.STYLING.menstruation,
  },
  legendFertile: {
    backgroundColor: Colors.STYLING.fertile,
  },
  legendOvulation: {
    backgroundColor: Colors.STYLING.ovulation,
  },
  legendDelayed: {
    backgroundColor: "#f29f05",
  },
  legendText: {
    fontSize: 13,
    color: Colors.FONT.secondary,
    fontWeight: "600",
  },
  monthCard: {
    borderTopColor: Colors.STYLING.accent,
    borderTopWidth: 1,
    marginBottom: 16,
    borderRadius: 20,
    paddingTop: 18,
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 12,
  },
  weekRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  weekLabel: {
    width: `${100 / 7}%`,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "700",
    color: Colors.FONT.secondary,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  daySpacer: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  dayRing: {
    width: 38,
    height: 38,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },
  dayRingMenstruation: {
    borderColor: Colors.STYLING.menstruation,
    backgroundColor: "#ffe4ea",
  },
  dayRingFertile: {
    borderColor: Colors.STYLING.fertile,
    backgroundColor: "#e3f7eb",
  },
  dayRingOvulation: {
    borderColor: Colors.STYLING.ovulation,
    backgroundColor: "#fff1c9",
  },
  dayRingDelayed: {
    borderColor: "#f29f05",
    borderStyle: "dashed",
    backgroundColor: "#fff6df",
  },
  dayRingToday: {
    borderColor: Colors.BUTTON.primaryActive,
    borderWidth: 3,
    backgroundColor: Colors.STYLING.accent,
  },
  dayRingSelected: {
    borderColor: Colors.FONT.primary,
    borderWidth: 3,
  },
  dayText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.FONT.body,
  },
  dayTextMarked: {
    color: Colors.FONT.primary,
  },
  dayTextToday: {
    color: Colors.FONT.inverted,
  },
  dayTextSelected: {
    color: Colors.FONT.primary,
  },
});
