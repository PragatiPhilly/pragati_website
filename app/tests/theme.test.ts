import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolveTheme } from "../src/lib/theme";
import { LOOKS, YEAR, comingKinds, isPujoKind, kindOf } from "../src/config/year";
import { site } from "../src/config/site";
import { SCENES } from "../src/worlds/planet/scenes";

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
  it("Poila Boishakh has its own look", () => {
    expect(resolveTheme("auto", "boishakh")).toBe("boishakh");
    expect(resolveTheme("yearround", "boishakh")).toBe("yearround");
  });
});

describe("the Pragati year (src/config/year.ts)", () => {
  it("has one planet scene per plot, and a look picture for every look", () => {
    expect(YEAR.length).toBe(SCENES.length);
    expect(LOOKS.map((l) => l.value).sort()).toEqual([...site.themes].sort());
    for (const f of [...YEAR.map((k) => k.art), ...LOOKS.map((l) => l.still)]) expect(existsSync(`public${f}`), f).toBe(true);
  });
  it("knows every stored kind and treats anything else as something new", () => {
    expect(kindOf("kali").en).toBe("Kali Pujo");
    expect(kindOf("home").value).toBe("none"); // a plot, not an event
    expect(kindOf(undefined).value).toBe("none");
    expect(isPujoKind("durga")).toBe(true);
    expect(isPujoKind("picnic")).toBe(false);
  });
  it("lists what is coming in calendar order, without what is already scheduled", () => {
    const dec = new Date("2026-12-17T12:00:00Z");
    expect(comingKinds(dec, ["music"]).slice(0, 3).map((k) => k.value)).toEqual(["saraswati", "boishakh", "picnic"]);
  });
});
