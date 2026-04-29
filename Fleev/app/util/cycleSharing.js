import { clampNumber } from "./cycleMath";

function parseDateOrNull(value) {
  if (!value) {
    return null;
  }

  const candidate = new Date(value);

  if (Number.isNaN(candidate.getTime())) {
    return null;
  }

  return candidate.toISOString();
}

export function buildCycleSharePayload(profile) {
  if (!profile) {
    return null;
  }

  return {
    version: 1,
    kind: "cycle-profile",
    exportedAt: new Date().toISOString(),
    profile: {
      lastPeriodStart: profile.lastPeriodStart ?? null,
      cycleLength: profile.cycleLength ?? 28,
      periodLength: profile.periodLength ?? 5,
      variationDays: profile.variationDays ?? 3,
      manualDelayDays: profile.manualDelayDays ?? 0,
      createdAt: profile.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  };
}

export function serializeCycleSharePayload(payload) {
  if (!payload) {
    return "";
  }

  return JSON.stringify(payload);
}

export function createCycleShareMessage(profile) {
  const payload = buildCycleSharePayload(profile);
  const code = serializeCycleSharePayload(payload);

  return [
    "Fleev Zyklus teilen",
    "",
    "Kopiere diesen Code in Fleev unter \"Zyklus teilen\":",
    code,
  ].join("\n");
}

export function parseCycleShareText(text) {
  const rawText = `${text ?? ""}`.trim();

  if (!rawText) {
    return null;
  }

  const startIndex = rawText.indexOf("{");
  const endIndex = rawText.lastIndexOf("}");

  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawText.slice(startIndex, endIndex + 1));
    const profile = parsed?.profile ?? parsed;

    const lastPeriodStart = parseDateOrNull(profile?.lastPeriodStart);

    if (!lastPeriodStart) {
      return null;
    }

    return {
      lastPeriodStart,
      cycleLength: clampNumber(Number(profile?.cycleLength), 21, 45, 28),
      periodLength: clampNumber(Number(profile?.periodLength), 1, 14, 5),
      variationDays: clampNumber(Number(profile?.variationDays), 0, 14, 3),
      manualDelayDays: clampNumber(Number(profile?.manualDelayDays), 0, 30, 0),
      createdAt: profile?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
