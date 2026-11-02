import type { Entry } from "../types";
import { normalizeTime } from "./duration.ts";

type TimedActivity = {
  id: number;
  date: string;
  startTime?: string;
  endTime?: string;
};

function timeRange(activity: TimedActivity) {
  const day = Date.parse(`${activity.date}T00:00:00Z`) / 60000;
  if (!Number.isFinite(day)) return null;
  const minutes = (value?: string) => {
    const time = normalizeTime(value || "");
    if (!time) return null;
    const [hours, minutes] = time.split(":").map(Number);
    return day + hours * 60 + minutes;
  };
  const start = minutes(activity.startTime);
  let end = minutes(activity.endTime);
  if (start !== null && end !== null && end < start) end += 1440;
  return { start, end };
}

/** Compare wall-clock dates and times, including ranges crossing midnight. */
export function findOverlaps(activity: TimedActivity, entries: Entry[]): Entry[] {
  const range = timeRange(activity);
  if (!range) return [];
  return entries.filter((entry) => {
    if (entry.id === activity.id) return false;
    const other = timeRange(entry);
    if (!other || other.start === null || other.end === null || other.start === other.end)
      return false;
    if (range.start !== null && range.end !== null) {
      return range.start < range.end && range.start < other.end && other.start < range.end;
    }
    // With only one endpoint entered, warn when it falls inside a saved range.
    const point = range.start ?? range.end;
    return point !== null && other.start < point && point < other.end;
  });
}
