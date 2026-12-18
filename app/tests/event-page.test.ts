import { describe, expect, it } from "vitest";
import {
  SITE_SECTIONS,
  dishImage,
  eventDates,
  foodTemplate,
  guessPhoto,
  headingFor,
  mealsForMenu,
  moveDays,
  programmeTemplate,
  sanitizeFood,
  sanitizeProgramme,
  sanitizeSiteSections,
  scheduleTemplate,
  shownParts,
  sanitizeEventSchedule,
} from "../src/lib/event-page/model";

describe("an event's own sections (spec/23)", () => {
  it("start switched off and empty, whatever is stored", () => {
    expect(sanitizeProgramme(null)).toMatchObject({ on: false, items: [], posters: false, perform: false });
    expect(sanitizeFood("nonsense")).toMatchObject({ on: false, meals: [] });
    expect(sanitizeEventSchedule(undefined)).toMatchObject({ enabled: false, days: [] });
  });

  it("show only what is switched on and filled in, food not after the event", () => {
    const page = {
      schedule: sanitizeEventSchedule({ enabled: true, days: [{ date: "2027-02-13", en: "", bn: "", rites: [{ t: "10:00", name: "Pujo", kind: "puja" }] }] }),
      programme: sanitizeProgramme({ on: false, items: [{ en: "Songs" }] }),
      food: sanitizeFood({ on: true, meals: [{ label: "Bhog", date: "2027-02-13", dishes: [{ name: "Khichuri" }] }] }),
    };
    const now = new Date("2027-02-01T12:00:00Z");
    expect(Object.values(shownParts(page, false, now)).map(Boolean)).toEqual([true, false, true]);
    expect(shownParts(page, true, now).food).toBeNull();
    expect(shownParts({ ...page, food: sanitizeFood({ on: true, meals: [] }) }, false, now).food).toBeNull();
  });

  it("clean what an admin types: no empty dishes, real times, known photos", () => {
    const f = sanitizeFood({
      on: true,
      meals: [
        { id: "a", label: "Lunch", date: "2027-02-13", time: "25:00", dishes: [{ name: " Khichuri ", photo: "thakurbarir-khichuri", plate: "veg" }, { name: "" }, { name: "Bad", photo: "../../etc" }] },
        { id: "b", label: "Dinner", date: "2027-02-12", dishes: [] },
      ],
      poster: "javascript:alert(1)",
    });
    expect(f.meals).toHaveLength(1);
    expect(f.meals[0].time).toBe("");
    expect(f.meals[0].dishes.map((d) => [d.name, d.photo, d.plate])).toEqual([["Khichuri", "thakurbarir-khichuri", "veg"], ["Bad", "", "both"]]);
    expect(f.poster).toBe("");
  });

  it("speak each look's own words unless the event has its own", () => {
    expect(headingFor("food", "saraswati").en).toBe("Bhog, floating your way");
    expect(headingFor("schedule", "picnic").en).toBe("How the day runs");
    expect(headingFor("programme", "kali", { title: "Shyama sangeet night" }).en).toBe("Shyama sangeet night");
  });

  it("offer the usual day as a starting point, on the event's own dates", () => {
    const dates = eventDates("2027-10-08", "2027-10-10");
    expect(dates).toEqual(["2027-10-08", "2027-10-09", "2027-10-10"]);
    expect(scheduleTemplate("durga", dates).map((d) => d.date)).toEqual(dates);
    expect(scheduleTemplate("saraswati", ["2027-02-13"])[0].rites.length).toBeGreaterThan(3);
    expect(foodTemplate("durga", dates)).toHaveLength(5);
    expect(new Set(foodTemplate("durga", dates).map((m) => m.date))).toEqual(new Set(dates));
    expect(foodTemplate("saraswati", ["2027-02-13"])[0].dishes[0].name).toBe("Khichuri");
    expect(programmeTemplate("none")).toEqual([]);
  });

  it("copy another event's days onto this one in order", () => {
    const moved = moveDays([{ date: "2026-10-09", x: 1 }, { date: "2026-10-10", x: 2 }, { date: "2026-10-11", x: 3 }], ["2027-10-08", "2027-10-09"]);
    expect(moved).toEqual([{ date: "2027-10-08", x: 1 }, { date: "2027-10-09", x: 2 }]);
  });

  it("feed the thali: adults and children, evening meals at night", () => {
    const [m] = mealsForMenu(sanitizeFood({ on: true, meals: [{ id: "d", label: "Dinner", date: "2027-11-06", time: "20:30", dishes: [{ name: "Luchi", photo: "" }, { name: "Fries", kids: true, photo: "fries" }] }] }));
    expect(m.night).toBe(true);
    expect(m.day).toBe("Saturday");
    expect(m.adults.map((d) => d.photo)).toEqual(["/menu/leaf-plate.svg"]);
    expect(m.kids.map((d) => d.photo)).toEqual(["/menu/dishes/fries.webp"]);
  });

  it("find a picture for a typed dish", () => {
    expect(guessPhoto("Khichuri")).toBe("thakurbarir-khichuri");
    expect(guessPhoto("Rosogolla")).toBe("nolen-gurer-rosogolla");
    expect(guessPhoto("Something new")).toBe("");
    expect(dishImage("")).toBe("/menu/leaf-plate.svg");
  });

  it("keep every page's sections on unless switched off", () => {
    const all = sanitizeSiteSections(null);
    expect(Object.keys(all)).toEqual(SITE_SECTIONS.map((s) => s.key));
    expect(Object.values(all).every(Boolean)).toBe(true);
    expect(sanitizeSiteSections({ verse: false }).verse).toBe(false);
  });
});
