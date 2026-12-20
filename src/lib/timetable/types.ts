import type { ServiceId } from "../lines";
import type { Calendar } from "../time";

/**
 * A line's timetable in the shape the app uses: one entry per train, with its
 * time at every station of the line (service-day minutes; null = passes or
 * doesn't reach). Generated from the operator's open data by
 * scripts/fetch-timetables.mjs, never typed by hand.
 */
export interface TrainRun {
  /** Train number from the operator. */
  id: string;
  type: ServiceId;
  /** "up" = toward station index 0 (渋谷). */
  dir: "up" | "down";
  /** Destination as shown on the train (Japanese), e.g. 押上. */
  dest: string;
  times: (number | null)[];
}

export interface LineTimetable {
  line: string;
  /** Station codes in line order; must match the line data. */
  stations: string[];
  source: { name: string; url: string; license: string; retrieved: string; validFrom?: string };
  calendars: Record<Calendar, TrainRun[]>;
}
