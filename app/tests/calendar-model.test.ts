import { describe, expect, it } from "vitest";
import { calendarInstants, countdownWords, isTimeUnset, readySteps, sameWeekdayNextYear, toBengaliDigits, nameForYear, whenWords } from "../src/config/calendar-model";
import { eventDateLine, timesUnset } from "../src/lib/event-dates";

const et = (d: Date) => d.toLocaleString("en-CA", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

describe("calendar dates (spec/22-admin.md)", () => {
  it("stores a date without times as the whole day, Pennsylvania time", () => {
    const r = calendarInstants({ firstDay: "2027-02-13", lastDay: "", startTime: "", endTime: "" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(et(r.startsAt)).toBe("2027-02-13, 00:00");
    expect(et(r.endsAt)).toBe("2027-02-13, 23:59");
    expect(isTimeUnset(r.startsAt, r.endsAt)).toBe(true);
    expect(timesUnset(r.startsAt, r.endsAt)).toBe(true);
    expect(eventDateLine(r.startsAt, r.endsAt)).toBe("Saturday, February 13, 2027");
  });
  it("keeps the times once they are set, in summer time too", () => {
    const r = calendarInstants({ firstDay: "2027-07-10", lastDay: "2027-07-10", startTime: "11:00", endTime: "17:30" });
    if (!r.ok) throw new Error(r.error);
    expect(et(r.startsAt)).toBe("2027-07-10, 11:00");
    expect(et(r.endsAt)).toBe("2027-07-10, 17:30");
    expect(isTimeUnset(r.startsAt, r.endsAt)).toBe(false);
    expect(eventDateLine(r.startsAt, r.endsAt)).toBe("Saturday, July 10, 2027 · 11:00 AM – 5:30 PM");
  });
  it("runs a one-day evening past midnight when it ends before it starts", () => {
    const r = calendarInstants({ firstDay: "2027-11-06", lastDay: "", startTime: "19:00", endTime: "00:30" });
    if (!r.ok) throw new Error(r.error);
    expect(et(r.endsAt)).toBe("2027-11-07, 00:30");
  });
  it("refuses a last day before the first", () => {
    expect(calendarInstants({ firstDay: "2027-10-10", lastDay: "2027-10-08", startTime: "", endTime: "" }).ok).toBe(false);
    expect(calendarInstants({ firstDay: "", lastDay: "", startTime: "", endTime: "" }).ok).toBe(false);
  });
  it("says days to go, and when it's on or over", () => {
    const now = new Date("2026-12-17T20:00:00Z");
    expect(countdownWords(new Date("2027-02-13T05:00:00Z"), new Date("2027-02-14T04:59:00Z"), now)).toBe("58 days to go");
    expect(countdownWords(new Date("2026-12-17T05:00:00Z"), new Date("2026-12-18T04:59:00Z"), now)).toBe("On now");
    expect(countdownWords(new Date("2026-11-14T22:00:00Z"), new Date("2026-11-15T04:30:00Z"), now)).toBe("Finished");
  });
  it("plans next year on the same weekday, with the year in the name", () => {
    expect(sameWeekdayNextYear("2027-02-13")).toBe("2028-02-12");
    expect(toBengaliDigits("2027")).toBe("২০২৭");
    expect(nameForYear("Durga Pujo 2027", 2027, 2028)).toBe("Durga Pujo 2028");
    expect(nameForYear("দুর্গা পূজা ২০২৭", 2027, 2028)).toBe("দুর্গা পূজা ২০২৮");
  });
  it("words the dates for people", () => {
    const r = calendarInstants({ firstDay: "2027-10-08", lastDay: "2027-10-10", startTime: "", endTime: "" });
    if (!r.ok) throw new Error(r.error);
    expect(whenWords(r.startsAt, r.endsAt)).toMatch(/October 8 to .*October 10/);
  });
});

describe("getting an event ready", () => {
  const base = { kind: "saraswati", timeSet: false, venue: false, passes: 0, boxChosen: false, scanWindows: 0, published: true, isCurrent: false, isPast: false };
  it("lists what is left, with the event's own sections for every kind", () => {
    expect(readySteps(base).map((s) => s.key)).toEqual(["date", "time", "venue", "passes", "box", "sections", "dayof", "website", "current"]);
    expect(readySteps({ ...base, kind: "picnic" }).map((s) => s.key)).toContain("sections");
  });
  it("says which sections are on", () => {
    const step = readySteps({ ...base, sections: { schedule: true, programme: false, food: true } }).find((s) => s.key === "sections")!;
    expect(step.done).toBe(true);
    expect(step.note).toBe("On the homepage: Schedule, Food");
    expect(readySteps(base).find((s) => s.key === "sections")!.optional).toBe(true);
  });
  it("counts passes as the step that opens registration", () => {
    expect(readySteps(base).find((s) => s.key === "passes")!.done).toBe(false);
    expect(readySteps({ ...base, passes: 4 }).find((s) => s.key === "passes")!.done).toBe(true);
  });
});
