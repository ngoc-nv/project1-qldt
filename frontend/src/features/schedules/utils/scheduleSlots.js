export function normalizeTimeToHHmm(timeStr) {
  if (typeof timeStr !== "string") return "";
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return timeStr.trim();
  const h = match[1].padStart(2, "0");
  const m = match[2].padStart(2, "0");
  return `${h}:${m}`;
}

export function parseTimeToMinutes(timeStr) {
  const normalized = normalizeTimeToHHmm(timeStr);
  if (!/^\d{2}:\d{2}$/.test(normalized)) return null;
  const [h, m] = normalized.split(":").map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatMinutesToTime(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const m = String(totalMinutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function buildSessionSlots({
  label,
  startStr,
  endStr,
  periodMinutes,
  numScheduleToBreak,
  breakMinutes,
}) {
  const start = parseTimeToMinutes(startStr);
  const end = parseTimeToMinutes(endStr);
  if (start === null || end === null || end <= start || periodMinutes <= 0) {
    return [];
  }

  const slots = [];
  let cursor = start;
  let index = 1;

  while (cursor + periodMinutes <= end) {
    const slotEnd = cursor + periodMinutes;
    slots.push({
      session: label,
      period: index,
      range: `${formatMinutesToTime(cursor)} - ${formatMinutesToTime(slotEnd)}`,
    });
    cursor = slotEnd;

    if (
      numScheduleToBreak > 0 &&
      breakMinutes > 0 &&
      index % numScheduleToBreak === 0
    ) {
      cursor += breakMinutes;
    }
    index += 1;
  }

  return slots;
}

export function splitSlotsInHalf(slots) {
  const mid = Math.ceil(slots.length / 2);
  return {
    left: slots.slice(0, mid),
    right: slots.slice(mid),
  };
}
