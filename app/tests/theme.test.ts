import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolveTheme } from "../src/lib/theme";
import { LOOKS, YEAR, isPujoKind, kindOf } from "../src/config/year";
import { site } from "../src/config/site";
import { HOOP, SCENES, SCENE_KINDS, pickScenes } from "../src/worlds/planet/scenes";

describe("site theme (spec/17-kali-theme.md)", () => {
  it("auto / blank follows the active event", () => {
    expect(resolveTheme("auto", "kali")).toBe("kali");
    expect(resolveTheme("", "saraswati")).toBe("saraswati");
    expect(resolveTheme(undefined, "durga")).toBe("durga");
  });
  it("a forced theme wins over the event", () => {
    expect(resolveTheme("kali", "durga")).toBe("kali");
    expect(resolveTheme(" KALI ", "durga")).toBe("kali");
    expect(resolveTheme("durga", "kali")).toBe("durga");
  });
  it("is year-round with no event, for events without a look of their own, or after a typo", () => {
    expect(resolveTheme("auto", null)).toBe("yearround");
    expect(resolveTheme("auto", "none")).toBe("yearround");
    expect(resolveTheme("auto", "picnic")).toBe("yearround");
    expect(resolveTheme("auto", "sports")).toBe("yearround");
    expect(resolveTheme("kaali", "none")).toBe("yearround");
  });
  it("Boishakhi Adda has its own look", () => {
    expect(resolveTheme("auto", "boishakh")).toBe("boishakh");
    expect(resolveTheme("yearround", "boishakh")).toBe("yearround");
  });
});

describe("the Pragati year (src/config/year.ts)", () => {
  it("has a planet scene for every kind of event, and a look picture for every look", () => {
    for (const k of YEAR) expect(SCENE_KINDS as readonly string[], k.value).toContain(k.value);
    expect(SCENE_KINDS.length).toBe(SCENES.length);
    expect(LOOKS.map((l) => l.value).sort()).toEqual([...site.themes].sort());
    for (const f of [...YEAR.map((k) => k.art), ...LOOKS.map((l) => l.still)]) expect(existsSync(`public${f}`), f).toBe(true);
  });
  it("names the kinds the way the calendar does", () => {
    expect(YEAR.map((k) => k.en)).toEqual(["Saraswati Pujo", "Boishakhi Adda", "Annual Picnic", "Football Game", "Durga Pujo", "Kali Pujo", "Another event"]);
  });
  it("knows every stored kind and treats anything else as another event", () => {
    expect(kindOf("kali").en).toBe("Kali Pujo");
    expect(kindOf("home").value).toBe("none"); // no longer a plot
    expect(kindOf("music").value).toBe("none"); // no longer on the calendar
    expect(kindOf(undefined).value).toBe("none");
    expect(isPujoKind("durga")).toBe(true);
    expect(isPujoKind("picnic")).toBe(false);
  });
});

describe("the planet follows the calendar (src/worlds/planet/scenes.ts)", () => {
  it("stands one scene per kind on the calendar, in order, with the open hoop last", () => {
    expect(pickScenes("saraswati,boishakh,picnic,sports,durga,kali")).toEqual([0, 1, 2, 3, 4, 5, HOOP]);
    expect(pickScenes("kali,saraswati")).toEqual([0, 5, HOOP]);
    expect(pickScenes("durga,none")).toEqual([4, HOOP]);
    expect(pickScenes("")).toEqual([HOOP]);
  });
  it("draws everything when the page says nothing", () => {
    expect(pickScenes(undefined)).toEqual(SCENES.map((_, i) => i));
  });
});
