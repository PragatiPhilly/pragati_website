/**
 * The kinds of event on the Pragati calendar (spec/21, spec/22-admin.md).
 *
 * Every event on the calendar is one of these. One entry decides:
 *   - what an admin can pick for an event (Admin → Calendar → "What kind of event")
 *   - which look the whole site wears while that event is the current one
 *   - what its plot of the year-round planet says. A plot is shown only while
 *     the calendar has an event of that kind: nothing appears on the website
 *     that isn't on the calendar.
 *
 * `value` is what is stored in events.theme. The planet's drawing for each kind
 * is in src/worlds/planet/scenes.ts (SCENE_KINDS).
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
  /** picture used on event cards */
  art: string;
  /** after dark on the planet: light words on night cloth */
  night?: boolean;
};

export const YEAR: readonly EventKind[] = [
  { value: "saraswati", look: "saraswati", pujo: true, bn: "সরস্বতী পূজা", en: "Saraswati Pujo", line: "White swans, yellow saris, books on the altar, and a child’s first letter on a slate.", art: "/worlds/plot-saraswati.webp" },
  { value: "boishakh", look: "boishakh", pujo: false, bn: "বৈশাখী আড্ডা", en: "Boishakhi Adda", line: "The Bengali New Year: new clothes, sweets, songs, and adda that runs late.", art: "/worlds/plot-boishakh.webp" },
  { value: "picnic", look: "yearround", pujo: false, bn: "বার্ষিক বনভোজন", en: "Annual Picnic", line: "A red-checked blanket, a kite that won’t stay up, and somebody’s uncle in charge of the grill.", art: "/worlds/plot-picnic.webp" },
  { value: "sports", look: "yearround", pujo: false, bn: "ফুটবল ম্যাচ", en: "Football Game", line: "Football for every age till the light goes, and a trophy to argue over.", art: "/worlds/plot-sports.webp" },
  { value: "durga", look: "durga", pujo: true, bn: "দুর্গা পূজা", en: "Durga Pujo", line: "Days of dhaak, bhog and anjali among the kash flowers. The big one.", art: "/about/pandal-patachitra.jpg" },
  { value: "kali", look: "kali", pujo: true, bn: "কালী পূজা", en: "Kali Pujo", line: "On the darkest night we light a thousand lamps, and then the fireworks start.", art: "/worlds/plot-kali.webp", night: true },
  { value: "none", look: "yearround", pujo: false, bn: "অনুষ্ঠান", en: "Another event", line: "Something new on the calendar, sewn into the open hoop.", art: "/worlds/plot-none.webp" },
];

/** What an event can be, in the order the admin form lists them. */
export const EVENT_KINDS = YEAR;

const NONE = YEAR[YEAR.length - 1];
/** The entry for a stored events.theme; anything unknown (an old "music" event, say) is "Another event". */
export const kindOf = (theme: string | null | undefined): EventKind => EVENT_KINDS.find((k) => k.value === theme) ?? NONE;
export const isPujoKind = (theme: string | null | undefined) => kindOf(theme).pujo;

// ── looks ──────────────────────────────────────────────────────────────────

export type Look = { value: ThemeName; name: string; bn: string; when: string; about: string; still: string };
/** The looks in Admin → Website look, in calendar order with the year-round one first. */
export const LOOKS: readonly Look[] = [
  { value: "yearround", name: "Year-round", bn: "সারা বছর", when: "Between events, and for the picnic and the football game", about: "The stitched planet: the year's calendar sewn onto one kantha globe.", still: "/worlds/look-yearround.jpg" },
  { value: "saraswati", name: "Saraswati Pujo", bn: "সরস্বতী পূজা", when: "January or February", about: "Lotus lake: still water at first light, and a swan that follows your hand.", still: "/worlds/look-saraswati.jpg" },
  { value: "boishakh", name: "Boishakhi Adda", bn: "বৈশাখী আড্ডা", when: "April", about: "The first boat of the year: a red-bordered sari streaming over a river in procession.", still: "/worlds/look-boishakh.jpg" },
  { value: "durga", name: "Durga Pujo", bn: "দুর্গা পূজা", when: "September or October", about: "Marigold, sindoor and the pandal: the look you already know.", still: "/worlds/look-durga.jpg" },
  { value: "kali", name: "Kali Pujo", bn: "কালী পূজা", when: "October or November", about: "Amavasya night: lamps, kandils and fireworks.", still: "/worlds/look-kali.jpg" },
];
