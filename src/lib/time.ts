// Japan time, whatever the phone's time zone. Railways run on a "service day"
// that starts at 03:00: a 00:20 train belongs to the previous day's timetable,
// and is stored as minute 1460 (24:20).

import holidays from "../data/holidays.json";

const HOLIDAYS = new Set(holidays.dates);
const DAY_START = 3 * 60;

const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Calendar date and minute of day in Tokyo. */
export function tokyo(now: Date): { date: string; minute: number } {
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Service day (YYYY-MM-DD) and minutes since its midnight (03:00–26:59). */
export function serviceDay(now: Date): { date: string; minute: number } {
  const t = tokyo(now);
  return t.minute < DAY_START ? { date: addDays(t.date, -1), minute: t.minute + 1440 } : t;
}

export type Calendar = "weekday" | "holiday";

/** Japanese railways run two timetables: weekdays, and Saturdays/Sundays/holidays (土休日). */
export function calendarOf(date: string): Calendar {
  const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
  return dow === 0 || dow === 6 || HOLIDAYS.has(date) ? "holiday" : "weekday";
}

/** The real moment of `minute` on service day `date`. */
export function atServiceMinute(date: string, minute: number): Date {
  return new Date(Date.parse(`${date}T00:00:00+09:00`) + minute * 60_000);
}

/** "HH:MM" in Tokyo time. */
export function hhmm(d: Date): string {
  const m = tokyo(d).minute;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** Service-day minute as "HH:MM" (24:10 shown as 00:10). */
export function clock(minute: number): string {
  const m = minute % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
