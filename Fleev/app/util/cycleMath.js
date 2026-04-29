const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function clampNumber(value, min, max, fallback) {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

export function normalizeDate(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

export function addDays(date, days) {
  const next = normalizeDate(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function differenceInDays(laterDate, earlierDate) {
  return Math.round(
    (normalizeDate(laterDate).getTime() - normalizeDate(earlierDate).getTime()) /
      DAY_MS,
  );
}

export function parseDateParts(dayText, monthText, yearText) {
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);

  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) {
    return null;
  }

  const candidate = new Date(year, month - 1, day, 12);

  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate;
}

export function formatPrettyDate(date) {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatCompactDate(date) {
  return `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}`;
}

export function getDateKey(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCycleProjection(profile, referenceDate = new Date()) {
  if (!profile?.lastPeriodStart) {
    return null;
  }

  const lastPeriodStart = normalizeDate(new Date(profile.lastPeriodStart));
  const cycleLength = clampNumber(Number(profile.cycleLength), 21, 45, 28);
  const periodLength = clampNumber(Number(profile.periodLength), 1, 14, 5);
  const variationDays = clampNumber(Number(profile.variationDays), 0, 14, 3);
  const manualDelayDays = clampNumber(
    Number(profile.manualDelayDays),
    0,
    30,
    0,
  );
  const today = normalizeDate(referenceDate);
  const effectiveCycleStart = addDays(lastPeriodStart, manualDelayDays);

  if (today < effectiveCycleStart) {
    const nextPeriodStart = effectiveCycleStart;
    const nextWindowStart = addDays(nextPeriodStart, -variationDays);
    const nextWindowEnd = addDays(nextPeriodStart, variationDays);

    return {
      lastPeriodStart,
      currentCycleStart: lastPeriodStart,
      nextPeriodStart,
      periodEnd: addDays(nextPeriodStart, periodLength - 1),
      cycleDay: Math.max(1, differenceInDays(today, lastPeriodStart) + 1),
      cycleLength,
      periodLength,
      variationDays,
      manualDelayDays,
      nextWindowStart,
      nextWindowEnd,
      daysUntilNextPeriod: differenceInDays(nextPeriodStart, today),
      daysUntilWindowStart: differenceInDays(nextWindowStart, today),
      daysPastWindowEnd: 0,
      isWithinExpectedWindow: today >= nextWindowStart && today <= nextWindowEnd,
      isLikelyDelayed: manualDelayDays > 0,
      isDelayPending: manualDelayDays > 0,
    };
  }

  let currentCycleStart = effectiveCycleStart;
  let nextPeriodStart = addDays(currentCycleStart, cycleLength);

  while (nextPeriodStart <= today) {
    currentCycleStart = nextPeriodStart;
    nextPeriodStart = addDays(currentCycleStart, cycleLength);
  }

  const periodEnd = addDays(currentCycleStart, periodLength - 1);
  const cycleDay = Math.max(1, differenceInDays(today, currentCycleStart) + 1);
  const nextWindowStart = addDays(nextPeriodStart, -variationDays);
  const nextWindowEnd = addDays(nextPeriodStart, variationDays);
  const daysUntilNextPeriod = differenceInDays(nextPeriodStart, today);
  const daysUntilWindowStart = differenceInDays(nextWindowStart, today);
  const daysPastWindowEnd = Math.max(0, differenceInDays(today, nextWindowEnd));

  return {
    lastPeriodStart,
    currentCycleStart,
    nextPeriodStart,
    periodEnd,
    cycleDay,
    cycleLength,
    periodLength,
    variationDays,
    manualDelayDays,
    nextWindowStart,
    nextWindowEnd,
    daysUntilNextPeriod,
    daysUntilWindowStart,
    daysPastWindowEnd,
    isWithinExpectedWindow:
      today >= nextWindowStart && today <= nextWindowEnd,
    isLikelyDelayed: today > nextWindowEnd,
    isDelayPending: false,
  };
}

export function getCycleStateForDate(date, profile) {
  if (!profile?.lastPeriodStart) {
    return null;
  }

  const lastPeriodStart = normalizeDate(new Date(profile.lastPeriodStart));
  const cycleLength = clampNumber(Number(profile.cycleLength), 21, 45, 28);
  const periodLength = clampNumber(Number(profile.periodLength), 1, 14, 5);
  const variationDays = clampNumber(Number(profile.variationDays), 0, 14, 3);
  const manualDelayDays = clampNumber(
    Number(profile.manualDelayDays),
    0,
    30,
    0,
  );
  const effectiveLastPeriodStart = addDays(lastPeriodStart, manualDelayDays);
  const currentDate = normalizeDate(date);

  if (currentDate < effectiveLastPeriodStart) {
    const nextCycleStart = effectiveLastPeriodStart;
    const periodEnd = addDays(nextCycleStart, periodLength - 1);
    const ovulationDay = addDays(nextCycleStart, cycleLength - 14);
    const fertileWindowStart = addDays(ovulationDay, -5);
    const fertileWindowEnd = addDays(ovulationDay, 1);
    const predictedWindowStart = addDays(nextCycleStart, -variationDays);
    const predictedWindowEnd = addDays(nextCycleStart, variationDays);

    return {
      type: "delayed",
      cycleStart: lastPeriodStart,
      nextCycleStart,
      periodStart: nextCycleStart,
      periodEnd,
      ovulationDay,
      fertileWindowStart,
      fertileWindowEnd,
      predictedWindowStart,
      predictedWindowEnd,
      cycleDay: Math.max(1, differenceInDays(currentDate, lastPeriodStart) + 1),
      cycleLength,
      periodLength,
      variationDays,
      manualDelayDays,
      isMenstruation: false,
      isOvulation: false,
      isFertile: false,
      isPredictedStart: getDateKey(currentDate) === getDateKey(nextCycleStart),
      isDelayPending: true,
    };
  }

  const daysFromStart = differenceInDays(currentDate, effectiveLastPeriodStart);
  const completedCycles = Math.floor(daysFromStart / cycleLength);
  const cycleStart = addDays(
    effectiveLastPeriodStart,
    completedCycles * cycleLength,
  );
  const nextCycleStart = addDays(cycleStart, cycleLength);
  const periodStart = cycleStart;
  const periodEnd = addDays(periodStart, periodLength - 1);
  const ovulationDay = addDays(cycleStart, cycleLength - 14);
  const fertileWindowStart = addDays(ovulationDay, -5);
  const fertileWindowEnd = addDays(ovulationDay, 1);
  const predictedWindowStart = addDays(nextCycleStart, -variationDays);
  const predictedWindowEnd = addDays(nextCycleStart, variationDays);

  const isMenstruation = currentDate >= periodStart && currentDate <= periodEnd;
  const isOvulation = getDateKey(currentDate) === getDateKey(ovulationDay);
  const isFertile =
    currentDate >= fertileWindowStart && currentDate <= fertileWindowEnd;

  let type = null;

  if (isMenstruation) {
    type = "menstruation";
  } else if (isOvulation) {
    type = "ovulation";
  } else if (isFertile) {
    type = "fertile";
  }

  return {
    type,
    cycleStart,
    nextCycleStart,
    periodStart,
    periodEnd,
    ovulationDay,
    fertileWindowStart,
    fertileWindowEnd,
    predictedWindowStart,
    predictedWindowEnd,
    cycleDay: Math.max(1, differenceInDays(currentDate, cycleStart) + 1),
    cycleLength,
    periodLength,
    variationDays,
    manualDelayDays,
    isMenstruation,
    isOvulation,
    isFertile,
    isPredictedStart: getDateKey(currentDate) === getDateKey(nextCycleStart),
    isDelayPending: false,
  };
}
