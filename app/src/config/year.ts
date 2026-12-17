/**
 * The Pragati year, in one list (spec/21-year-round-worlds.md).
 *
 * Every kind of event the site knows about. One entry decides:
 *   - what an admin can pick for an event (Admin → Events → "What kind of event?")
 *   - which look the whole site wears while that event is the current one
 *   - which plot of the year-round planet it belongs to, and what is said there
 *
 * `value` is what is stored in events.theme. The order is the order round the
 * planet and must match SCENES in src/worlds/planet/scenes.ts.
 *
 * Client-safe: no imports from lib/, no database.
 */
import type { ThemeName } from "./site";

export type EventKind = {
  value: string;
  /** the look the site wears for it */
  look: ThemeName;
  /** a pujo, as opposed to a community event */
  pujo: boolean;
  bn: string;
  en: string;
  /** said on its plot of the planet */
  line: string;
  /** shown when nothing is on the calendar for it */
  usual: string;
  /** month it usually falls in, 1–12: puts "coming up" lists in calendar order */
  month: number;
  /** picture used on event cards */
  art: string;
  /** after dark on the planet: light words on night cloth */
  night?: boolean;
  /** false = a plot on the planet, not something an event can be */
  event?: boolean;
};

export const YEAR: readonly EventKind[] = [
  { value: "saraswati", look: "saraswati", pujo: true, bn: "সরস্বতী পূজা", en: "Saraswati Pujo", line: "White swans, yellow saris, books on the altar, and a child’s first letter on a slate.", usual: "Late January or February, on Vasant Panchami", month: 2, art: "/worlds/plot-saraswati.webp" },
  { value: "boishakh", look: "boishakh", pujo: false, bn: "পয়লা বৈশাখ", en: "Poila Boishakh", line: "The Bengali New Year, with a mela: new clothes, sweets, and a nagordola going round.", usual: "Mid-April", month: 4, art: "/worlds/plot-boishakh.webp" },
  { value: "picnic", look: "yearround", pujo: false, bn: "বনভোজন", en: "Summer picnic", line: "A red-checked blanket, a kite that won’t stay up, and somebody’s uncle in charge of the grill.", usual: "Summer", month: 7, art: "/worlds/plot-picnic.webp" },
  { value: "sports", look: "yearround", pujo: false, bn: "খেলার দিন", en: "Sports day", line: "Cricket till the light goes, football for the children, and a trophy to argue over.", usual: "Date to come", month: 8, art: "/worlds/plot-sports.webp" },
  { value: "durga", look: "durga", pujo: true, bn: "দুর্গা পূজা", en: "Durga Pujo", line: "Days of dhaak, bhog and anjali among the kash flowers. The big one.", usual: "September or October", month: 10, art: "/about/pandal-patachitra.jpg" },
  { value: "kali", look: "kali", pujo: true, bn: "কালী পূজা", en: "Kali Pujo", line: "On the darkest night we light a thousand lamps, and then the fireworks start.", usual: "October or November", month: 11, art: "/worlds/plot-kali.webp", night: true },
  { value: "music", look: "yearround", pujo: false, bn: "গানের সন্ধ্যা", en: "Music and culture", line: "Rabindrasangeet, bands, natok and recitation, while it snows outside.", usual: "Dates to come", month: 12, art: "/worlds/plot-music.webp", night: true },
  { value: "home", look: "yearround", pujo: false, bn: "আমাদের পাড়া", en: "Home, Greater Philadelphia", line: "Three generations, three states, one neighbourhood since 1972.", usual: "All year round", month: 0, art: "/worlds/plot-home.webp", event: false },
  { value: "none", look: "yearround", pujo: false, bn: "নতুন কিছু", en: "Something new", line: "A film club? A quiz night? A fishing trip? Every new event gets sewn into this plot.", usual: "This hoop is empty. What should we make?", month: 0, art: "/worlds/plot-none.webp" },
];

/** What an event can be, in the order the admin form lists them. */
export const EVENT_KINDS = YEAR.filter((k) => k.event !== false);

/** "Mid-April. Date to come" */
export const usualLine = (k: EventKind) => (/to come$/.test(k.usual) ? k.usual : `${k.usual}. Date to come`);

const NONE = YEAR[YEAR.length - 1];
/** The entry for a stored events.theme; anything unknown is "Something new". */
export const kindOf = (theme: string | null | undefined): EventKind => EVENT_KINDS.find((k) => k.value === theme) ?? NONE;
export const isPujoKind = (theme: string | null | undefined) => kindOf(theme).pujo;

/** Kinds with nothing scheduled, soonest first, leaving out the ones in `have`. */
export function comingKinds(now: Date, have: Iterable<string>): EventKind[] {
  const skip = new Set(have), at = now.getUTCMonth() + 1;
  return EVENT_KINDS.filter((k) => k.month > 0 && !skip.has(k.value)).sort((a, b) => ((a.month - at + 12) % 12) - ((b.month - at + 12) % 12));
}

// ── looks ──────────────────────────────────────────────────────────────────

export type Look = { value: ThemeName; name: string; bn: string; when: string; about: string; still: string };
/** The looks in Admin → Website look, in calendar order with the year-round one first. */
export const LOOKS: readonly Look[] = [
  { value: "yearround", name: "Year-round", bn: "বারো মাসে তেরো পার্বণ", when: "Between festivals, and for picnics, sports and music nights", about: "The stitched planet: every celebration of the year sewn onto one kantha globe.", still: "/worlds/look-yearround.jpg" },
  { value: "saraswati", name: "Saraswati Pujo", bn: "সরস্বতী পূজা", when: "January or February", about: "Lotus lake: still water at first light, and a swan that follows your hand.", still: "/worlds/look-saraswati.jpg" },
  { value: "boishakh", name: "Poila Boishakh", bn: "পয়লা বৈশাখ", when: "Mid-April", about: "The first boat of the year: a red-bordered sari streaming over a river in procession.", still: "/worlds/look-boishakh.jpg" },
  { value: "durga", name: "Durga Pujo", bn: "দুর্গা পূজা", when: "September or October", about: "Marigold, sindoor and the pandal: the look you already know.", still: "/worlds/look-durga.jpg" },
  { value: "kali", name: "Kali Pujo", bn: "কালী পূজা", when: "October or November", about: "Amavasya night: lamps, kandils and fireworks.", still: "/worlds/look-kali.jpg" },
];

/**
 * The day a festival itself falls on, for the countdown before the committee
 * has fixed Pragati's own date. Eastern time. Add next year's when it is known.
 */
export const FESTIVAL_DAYS: Partial<Record<ThemeName, { name: string; at: string }[]>> = {
  // Vasant Panchami, Drik Panchang for Pennsylvania
  saraswati: [{ name: "Vasant Panchami", at: "2027-02-11T06:42:00-05:00" }],
  // 1 Boishakh 1434, West Bengal reckoning
  boishakh: [{ name: "Poila Boishakh, 1434", at: "2027-04-15T06:30:00-04:00" }],
};
