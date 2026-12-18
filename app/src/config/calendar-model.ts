/**
 * The yearly calendar's rules (spec/22-admin.md), pure and client-safe.
 *
 * An event on the calendar is simply an event row. "Time not set yet" is kept
 * as a whole-day event: it starts at 00:00 and ends at 23:59 Eastern on its
 * first and last days. Nothing else needs storing for it.
 */
import { TZ, dateToEasternWall, easternWallToDate, easternYmd } from "@/lib/tz";

const DAY = 86_400_000;

/** Wall-clock pieces of an event's start and end, Eastern time. */
export function eventWall(startsAt: Date | string, endsAt: Date | string) {
  const s = dateToEasternWall(startsAt), e = dateToEasternWall(endsAt);
  return { firstDay: s.slice(0, 10), lastDay: e.slice(0, 10), startTime: s.slice(11, 16), endTime: e.slice(11, 16) };
}

/** Times not chosen yet: 00:00 to 23:59. */
export function isTimeUnset(startsAt: Date | string, endsAt: Date | string): boolean {
  const w = eventWall(startsAt, endsAt);
  return w.startTime === "00:00" && w.endTime === "23:59";
}

export type CalendarInput = {
  firstDay: string;
  lastDay: string;
  startTime: string; // "" = not set yet
  endTime: string;
};

/** The instants to store for what was typed, or an error in plain words. */
export function calendarInstants(i: CalendarInput): { ok: true; startsAt: Date; endsAt: Date; startWall: string; endWall: string } | { ok: false; error: string } {
  const ymd = /^\d{4}-\d{2}-\d{2}$/, hm = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!ymd.test(i.firstDay)) return { ok: false, error: "Pick the day it starts." };
  const last = i.lastDay || i.firstDay;
  if (!ymd.test(last)) return { ok: false, error: "Pick the day it ends." };
  if (last < i.firstDay) return { ok: false, error: "The last day can't be before the first day." };
  if (i.startTime && !hm.test(i.startTime)) return { ok: false, error: "Type the start time like 10:00." };
  if (i.endTime && !hm.test(i.endTime)) return { ok: false, error: "Type the end time like 18:00." };
  const timed = !!(i.startTime || i.endTime);
  const startWall = `${i.firstDay}T${timed ? i.startTime || "00:00" : "00:00"}`;
  // An end time earlier than the start on a one-day event runs past midnight.
  let endDay = last;
  if (timed && i.endTime && last === i.firstDay && i.startTime && i.endTime <= i.startTime) {
    endDay = new Date(Date.parse(`${last}T12:00:00Z`) + DAY).toISOString().slice(0, 10);
  }
  const endWall = `${endDay}T${timed ? i.endTime || "23:59" : "23:59"}`;
  const startsAt = easternWallToDate(startWall), endsAt = easternWallToDate(endWall);
  if (isNaN(+startsAt) || isNaN(+endsAt)) return { ok: false, error: "Those dates don't look right." };
  if (!(startsAt < endsAt)) return { ok: false, error: "It has to end after it starts." };
  return { ok: true, startsAt, endsAt, startWall, endWall };
}

/** Whole days from today (Eastern) to the event's first day: 0 = today, negative = started. */
export function daysUntil(startsAt: Date | string, now = new Date()): number {
  const a = Date.parse(`${easternYmd(startsAt)}T12:00:00Z`), b = Date.parse(`${easternYmd(now)}T12:00:00Z`);
  return Math.round((a - b) / DAY);
}

/** "57 days to go", "Tomorrow", "Today", "On now", "Done". */
export function countdownWords(startsAt: Date | string, endsAt: Date | string, now = new Date()): string {
  if (+new Date(endsAt) <= +now) return "Finished";
  if (+new Date(startsAt) <= +now) return "On now";
  const d = daysUntil(startsAt, now);
  return d > 1 ? `${d} days to go` : d === 1 ? "Tomorrow" : "Today";
}

/** The same weekday a year later (+52 weeks), as a "YYYY-MM-DD". */
export function sameWeekdayNextYear(ymd: string): string {
  return new Date(Date.parse(`${ymd}T12:00:00Z`) + 364 * DAY).toISOString().slice(0, 10);
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const toBengaliDigits = (s: string) => s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

/** "Durga Pujo 2027" → "Durga Pujo 2028" (and the Bengali year too). Names without the year stay as they are. */
export function nameForYear(name: string, from: number, to: number): string {
  return name.replaceAll(String(from), String(to)).replaceAll(toBengaliDigits(String(from)), toBengaliDigits(String(to)));
}

/** A web address from a name: "Durga Pujo 2028" → "durga-pujo-2028". */
export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+/g, "-")
      .slice(0, 60) || "event"
  );
}

/** "Saturday, February 13" / "Friday, October 8 to Sunday, October 10" (+ times when set). */
export function whenWords(startsAt: Date | string, endsAt: Date | string, opts: { year?: boolean } = {}): string {
  const o: Intl.DateTimeFormatOptions = { timeZone: TZ, weekday: "long", month: "long", day: "numeric", ...(opts.year ? { year: "numeric" } : {}) };
  const w = eventWall(startsAt, endsAt);
  const s = new Date(startsAt), e = new Date(endsAt);
  const t = (d: Date) => d.toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
  const timed = !isTimeUnset(s, e);
  const oneDay = w.firstDay === w.lastDay || (timed && +e - +s < 18 * 3600_000);
  if (oneDay) return `${s.toLocaleDateString("en-US", o)}${timed ? `, ${t(s)} to ${t(e)}` : ""}`;
  return `${s.toLocaleDateString("en-US", o)} to ${e.toLocaleDateString("en-US", o)}`;
}

// ── getting an event ready ────────────────────────────────────────────────

export type ReadyFacts = {
  kind: string;
  timeSet: boolean;
  venue: boolean;
  passes: number;
  boxChosen: boolean;
  /** the event's own homepage sections that are switched on (spec/23) */
  sections?: { schedule: boolean; programme: boolean; food: boolean };
  /** kept for older callers: the schedule alone */
  scheduleSet?: boolean;
  scanWindows: number;
  published: boolean;
  isCurrent: boolean;
  isPast: boolean;
};

export type ReadyStep = {
  key: "date" | "time" | "venue" | "passes" | "box" | "sections" | "dayof" | "website" | "current";
  title: string;
  note: string;
  done: boolean;
  optional?: boolean;
};

/** The checklist on each event's page: what is done, what is left, in order. */
export function readySteps(f: ReadyFacts): ReadyStep[] {
  const steps: ReadyStep[] = [
    { key: "date", title: "Date on the calendar", note: "Change it any time", done: true },
    { key: "time", title: "Start and end time", note: f.timeSet ? "Set" : "Not set yet. Until then the website shows the date only.", done: f.timeSet },
    { key: "venue", title: "Venue", note: f.venue ? "Set" : "Not set yet. It shows on the event page with a map link.", done: f.venue },
    { key: "passes", title: "Passes and prices", note: f.passes ? `${f.passes} ${f.passes === 1 ? "pass" : "passes"}` : "None yet. Nobody can register until there is at least one.", done: f.passes > 0 },
    { key: "box", title: "Box under the homepage picture", note: f.boxChosen ? "Chosen" : "Optional. Until you choose, it counts down to the event.", done: f.boxChosen, optional: true },
  ];
  const sec = f.sections ?? { schedule: !!f.scheduleSet, programme: false, food: false };
  const onNames = (["schedule", "programme", "food"] as const).filter((k) => sec[k]).map((k) => k[0].toUpperCase() + k.slice(1));
  steps.push({
    key: "sections",
    title: "Schedule, programme and food",
    note: onNames.length ? `On the homepage: ${onNames.join(", ")}` : "Optional. Each one shows on the homepage once you fill it in and switch it on.",
    done: onNames.length > 0,
    optional: true,
  });
  steps.push(
    { key: "dayof", title: "Event-day setup", note: f.scanWindows ? `${f.scanWindows} meal or snack ${f.scanWindows === 1 ? "window" : "windows"} ready` : "Meal windows and plate colours. Ready once it is the current event.", done: f.scanWindows > 0, optional: true },
    { key: "website", title: "Shown on the website", note: f.published ? "On the Events page and the homepage" : "Hidden. Visitors can't see it yet.", done: f.published },
    { key: "current", title: "Current event, registration open", note: f.isCurrent ? "The website follows it" : f.isPast ? "It has finished" : "When you start it, the website changes to its look and online booking opens", done: f.isCurrent || f.isPast },
  );
  return steps;
}

/** Each kind's colours, from the committee's 2027 calendar poster. */
export const KIND_COLOURS: Record<string, { tint: string; ink: string }> = {
  saraswati: { tint: "#FFF1B8", ink: "#6B5100" },
  boishakh: { tint: "#FBD3E0", ink: "#8E1C45" },
  picnic: { tint: "#D5EFC0", ink: "#355F19" },
  sports: { tint: "#CFE3F7", ink: "#1D4C8A" },
  durga: { tint: "#FDE0C2", ink: "#8C4003" },
  kali: { tint: "#E4D8F3", ink: "#4F2783" },
  none: { tint: "#E9EAE3", ink: "#3F4459" },
};
export const kindColours = (kind: string) => KIND_COLOURS[kind] ?? KIND_COLOURS.none;
