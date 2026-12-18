/**
 * An event's own homepage sections (spec/23-sections.md): its Schedule, its
 * Programme and its Food. Every look draws the same three, in the same place,
 * in its own style; each event keeps its own, set in Admin → Website.
 * Plus the sections every page has (About, Events, People…), switched on and
 * off once for the whole site.
 *
 * Pure and client-safe: no database, no fs.
 */
import { DEFAULT_PUJO_SCHEDULE, isDate, sanitizeSchedule, scheduleVisible, toMin, HHMM, type PujoSchedule, type Rite, type RiteKind } from "@/lib/pujo-schedule/model";
import { PUJO_MENU, type Meal } from "@/lib/pujo-menu";
import { FESTIVALS } from "@/config/festivals";

// ── the sections every page has ─────────────────────────────────────────────

export const SITE_SECTIONS = [
  { key: "about", label: "About Pragati", about: "Who we are, since 1972, with the photo slideshow" },
  { key: "events", label: "Events on the calendar", about: "What's coming up, and what has just been" },
  { key: "people", label: "The people who make it happen", about: "The Executive Committee and the Board of Trustees" },
  { key: "magazine", label: "Magazine", about: "The yearly magazine, newest first" },
  { key: "verse", label: "Verse", about: "A line in Bengali that fits the look" },
  { key: "membership", label: "Membership", about: "Becoming a member, with this year's fee" },
  { key: "donate", label: "Donate", about: "A short invitation to give" },
] as const;
export type SiteSectionKey = (typeof SITE_SECTIONS)[number]["key"];
export type SiteSections = Record<SiteSectionKey, boolean>;
export const SITE_SECTIONS_KEY = "home_sections";

/** Anything stored → every switch, on unless it was turned off. */
export function sanitizeSiteSections(raw: unknown): SiteSections {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(SITE_SECTIONS.map((s) => [s.key, r[s.key] !== false])) as SiteSections;
}

// ── the event's own sections ────────────────────────────────────────────────

export const EVENT_PARTS = [
  { key: "schedule", label: "Schedule", about: "The day hour by hour, with a printable flyer" },
  { key: "programme", label: "Programme", about: "Who is on stage, games, posters for the concerts" },
  { key: "food", label: "Food", about: "Each meal and its dishes, veg and non-veg, kids' plates" },
] as const;
export type EventPartKey = (typeof EVENT_PARTS)[number]["key"];
export const partKey = (part: EventPartKey, eventId: string) => `event_${part}:${eventId}`;

export type ProgrammeItem = { bn: string; en: string; text: string; time: string };
export type Programme = {
  v: 1;
  on: boolean;
  titleBn: string;
  title: string;
  intro: string;
  items: ProgrammeItem[];
  /** show the posters ticked "Event posters" in Admin → Photos */
  posters: boolean;
  /** an "Ask to perform" button to the contact page */
  perform: boolean;
};

export type Plate = "both" | "veg" | "nv";
export type FoodDish = { name: string; bn: string; photo: string; plate: Plate; kids: boolean; star: boolean; about: string };
export type FoodMeal = { id: string; date: string; label: string; bn: string; time: string; dishes: FoodDish[] };
export type Food = {
  v: 1;
  on: boolean;
  titleBn: string;
  title: string;
  intro: string;
  meals: FoodMeal[];
  /** the caterer's name and logo (Admin → Website → Caterer) */
  caterer: boolean;
  /** a menu poster, a picture path or link; "" for none */
  poster: string;
};

/** The schedule is the old Pujo schedule, kept per event, with a heading of its own. */
export type Schedule = PujoSchedule & { title: string; titleBn: string };

export type EventPage = { schedule: Schedule; programme: Programme; food: Food };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const long = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[ \t]+/g, " ").trim().slice(0, max) : "");
const hhmm = (v: unknown) => (HHMM.test(str(v, 5)) ? str(v, 5) : "");

export function sanitizeEventSchedule(raw: unknown): Schedule {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return { ...sanitizeSchedule(raw), title: str(r.title, 80), titleBn: str(r.titleBn, 80) };
}

export function sanitizeProgramme(raw: unknown): Programme {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const items = (Array.isArray(r.items) ? r.items : [])
    .map((x): ProgrammeItem | null => {
      const i = x && typeof x === "object" ? (x as Record<string, unknown>) : {};
      const it = { bn: str(i.bn, 60), en: str(i.en, 80), text: long(i.text, 240), time: hhmm(i.time) };
      return it.bn || it.en || it.text ? it : null;
    })
    .filter((x): x is ProgrammeItem => !!x)
    .slice(0, 12);
  return { v: 1, on: r.on === true, titleBn: str(r.titleBn, 80), title: str(r.title, 80), intro: long(r.intro, 400), items, posters: r.posters === true, perform: r.perform === true };
}

const PLATES = new Set<Plate>(["both", "veg", "nv"]);
export const DISH_PHOTO = /^[a-z0-9-]{1,60}$/;

export function sanitizeFood(raw: unknown): Food {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const ids = new Set<string>();
  const meals = (Array.isArray(r.meals) ? r.meals : [])
    .map((x, mi): FoodMeal | null => {
      const m = x && typeof x === "object" ? (x as Record<string, unknown>) : {};
      const date = str(m.date, 10);
      const dishes = (Array.isArray(m.dishes) ? m.dishes : [])
        .map((y): FoodDish | null => {
          const d = y && typeof y === "object" ? (y as Record<string, unknown>) : {};
          const name = str(d.name, 60);
          if (!name) return null;
          const photo = str(d.photo, 60);
          return {
            name,
            bn: str(d.bn, 60),
            photo: DISH_PHOTO.test(photo) ? photo : "",
            plate: PLATES.has(d.plate as Plate) ? (d.plate as Plate) : "both",
            kids: d.kids === true,
            star: d.star === true,
            about: long(d.about, 160),
          };
        })
        .filter((d): d is FoodDish => !!d)
        .slice(0, 24);
      if (!dishes.length) return null;
      let id = str(m.id, 40).replace(/[^\w-]/g, "") || `meal-${mi + 1}`;
      while (ids.has(id)) id += "-b";
      ids.add(id);
      return { id, date: isDate(date) ? date : "", label: str(m.label, 30) || "Meal", bn: str(m.bn, 60), time: hhmm(m.time), dishes };
    })
    .filter((m): m is FoodMeal => !!m)
    .slice(0, 12)
    .sort((a, b) => (a.date || "9").localeCompare(b.date || "9") || (a.time || "99").localeCompare(b.time || "99"));
  const poster = str(r.poster, 400);
  return {
    v: 1,
    on: r.on === true,
    titleBn: str(r.titleBn, 80),
    title: str(r.title, 80),
    intro: long(r.intro, 400),
    meals,
    caterer: r.caterer === true,
    poster: /^\/(?!\/)[\w\-./]+$/.test(poster) && !poster.includes("..") ? poster : /^https:\/\/[^\s"'<>]+$/.test(poster) ? poster : "",
  };
}

// ── headings, in each look's own words ──────────────────────────────────────

type Words = { bn: string; en: string };
const HEADINGS: Record<EventPartKey, Record<string, Words>> = {
  schedule: {
    durga: { bn: "পুজোর নির্ঘণ্ট", en: "Pujo, hour by hour" },
    kali: { bn: "পুজোর নির্ঘণ্ট", en: "The night, hour by hour" },
    saraswati: { bn: FESTIVALS.saraswati.dayBn, en: FESTIVALS.saraswati.day },
    boishakh: { bn: FESTIVALS.boishakh.dayBn, en: FESTIVALS.boishakh.day },
    none: { bn: "দিনের সূচি", en: "How the day runs" },
  },
  programme: {
    durga: { bn: "উৎসবের মঞ্চ", en: "On stage this year" },
    kali: { bn: "উৎসবের মঞ্চ", en: "On stage on the night" },
    saraswati: { bn: FESTIVALS.saraswati.stageBn, en: FESTIVALS.saraswati.stage },
    boishakh: { bn: FESTIVALS.boishakh.stageBn, en: FESTIVALS.boishakh.stage },
    picnic: { bn: "খেলা আর মজা", en: "Games for every age" },
    sports: { bn: "খেলার সূচি", en: "The matches" },
    none: { bn: "অনুষ্ঠান", en: "The programme" },
  },
  food: {
    durga: { bn: "পুজোর ভোজ", en: "A taste of Bengal, served" },
    kali: { bn: "ভোগ আর ভোজ", en: "Bhog, and dinner after" },
    saraswati: { bn: FESTIVALS.saraswati.feastBn, en: FESTIVALS.saraswati.feast },
    boishakh: { bn: FESTIVALS.boishakh.feastBn, en: FESTIVALS.boishakh.feast },
    picnic: { bn: "বনভোজনের খাবার", en: "Lunch on the grass" },
    sports: { bn: "খাবার", en: "Food at the ground" },
    none: { bn: "খাবার", en: "Food" },
  },
};

/** The heading a section shows: the event's own if set, else its look's. */
export function headingFor(part: EventPartKey, kind: string, own?: { title?: string; titleBn?: string }): Words {
  const d = HEADINGS[part][kind] ?? HEADINGS[part].none;
  return { bn: own?.titleBn || d.bn, en: own?.title || d.en };
}

// ── starting points ─────────────────────────────────────────────────────────

/** The event's days, YYYY-MM-DD, first to last (at most ten). */
export function eventDates(firstDay: string, lastDay: string): string[] {
  const out: string[] = [];
  if (!isDate(firstDay)) return out;
  const end = isDate(lastDay) && lastDay >= firstDay ? lastDay : firstDay;
  for (let t = Date.parse(`${firstDay}T12:00:00Z`); out.length < 10; t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (d > end) break;
    out.push(d);
  }
  return out;
}

type R = [string, string, string, RiteKind, string?];
const rites = (list: R[]): Rite[] => list.map(([t, name, bn, kind, note]) => ({ t, name, bn, kind, ...(note ? { note } : {}) }));

const DAY_TEMPLATES: Record<string, { en: string; bn: string; rites: Rite[] }> = {
  saraswati: {
    en: "Saraswati Pujo",
    bn: "সরস্বতী পূজা",
    rites: rites([
      ["09:30", "Pujo begins", "পূজা", "puja"],
      ["11:00", "Pushpanjali", "পুষ্পাঞ্জলি", "anjali", "Offer flowers to Ma with the priest’s mantra."],
      ["11:45", "Hate khori: first letters", "হাতেখড়ি", "puja", "Chalk and slate for children writing their first letter."],
      ["12:30", "Bhog for everyone", "ভোগ", "bhog"],
      ["17:00", "Songs, dance, poems", "অনুষ্ঠান", "stage"],
      ["19:00", "Evening arati", "সন্ধ্যারতি", "arati"],
    ]),
  },
  boishakh: {
    en: "Boishakhi Adda",
    bn: "বৈশাখী আড্ডা",
    rites: rites([
      ["11:00", "Songs to wake the year", "প্রভাতী গান", "stage"],
      ["12:00", "Haal khata: a new book, opened with sweets", "হালখাতা", "other"],
      ["12:30", "The mela", "মেলা", "games"],
      ["13:30", "New Year’s lunch", "ভোজ", "bhog"],
      ["16:00", "Songs, dance, poems", "অনুষ্ঠান", "stage"],
      ["19:00", "Adda, till the lights go out", "আড্ডা", "other"],
    ]),
  },
  kali: {
    en: "Kali Pujo",
    bn: "কালী পূজা",
    rites: rites([
      ["18:00", "Lamps lit, the night begins", "দীপ জ্বালানো", "other"],
      ["19:00", "Kali Puja", "কালী পূজা", "puja"],
      ["21:00", "Pushpanjali", "পুষ্পাঞ্জলি", "anjali"],
      ["21:30", "Bhog and dinner", "ভোগ", "bhog"],
      ["22:30", "Fireworks", "আতশবাজি", "other"],
    ]),
  },
  picnic: {
    en: "Annual Picnic",
    bn: "বার্ষিক বনভোজন",
    rites: rites([
      ["10:30", "Arrive, tea and breakfast", "জলখাবার", "bhog"],
      ["11:30", "Games for children", "ছোটদের খেলা", "games"],
      ["13:00", "Lunch", "দুপুরের খাবার", "bhog"],
      ["14:30", "Games for grown-ups, tug of war", "বড়দের খেলা", "games"],
      ["16:30", "Prizes, and home", "পুরস্কার", "other"],
    ]),
  },
  sports: {
    en: "Football Game",
    bn: "ফুটবল ম্যাচ",
    rites: rites([
      ["09:30", "Teams arrive and warm up", "দল", "games"],
      ["10:00", "Kick-off: the first matches", "খেলা শুরু", "games"],
      ["12:30", "Lunch", "দুপুরের খাবার", "bhog"],
      ["14:00", "The final", "ফাইনাল", "games"],
      ["16:00", "The trophy", "পুরস্কার", "other"],
    ]),
  },
};

/** How the day usually runs, laid on the event's dates. A draft to edit, never shown until saved and switched on. */
export function scheduleTemplate(kind: string, dates: string[]): ScheduleDayDraft[] {
  if (!dates.length) return [];
  if (kind === "durga") {
    // The committee's 2026 days, moved onto this year's dates in order.
    return DEFAULT_PUJO_SCHEDULE.days.slice(0, dates.length).map((d, i) => ({ date: dates[i], en: d.en, bn: d.bn, rites: d.rites.map((r) => ({ ...r })) }));
  }
  const t = DAY_TEMPLATES[kind];
  if (!t) return [];
  return [{ date: dates[0], en: t.en, bn: t.bn, rites: t.rites.map((r) => ({ ...r })) }];
}
export type ScheduleDayDraft = { date: string; en: string; bn: string; rites: Rite[] };

const PROGRAMME_TEMPLATES: Record<string, ProgrammeItem[]> = {
  saraswati: FESTIVALS.saraswati.stageTiles.map((t) => ({ bn: t.bn, en: "", text: t.en, time: "" })),
  boishakh: FESTIVALS.boishakh.stageTiles.map((t) => ({ bn: t.bn, en: "", text: t.en, time: "" })),
  durga: [
    { bn: "সন্ধ্যার অনুষ্ঠান", en: "Cultural evenings", text: "Songs, dance and drama by our own members, every evening of the Pujo.", time: "" },
    { bn: "ধুনুচি নাচ", en: "Dhunuchi naach", text: "Smoke, dhak and the dance with the clay burner, after the evening arati.", time: "" },
    { bn: "ছোটদের অনুষ্ঠান", en: "The children's programme", text: "The little ones on stage, rehearsed for weeks.", time: "" },
    { bn: "জলসা", en: "Concert night", text: "This year's guest artists. Posters and tickets as soon as they are announced.", time: "" },
  ],
  kali: [
    { bn: "গান", en: "Songs", text: "Shyama sangeet and more, after the pujo.", time: "" },
    { bn: "নাচ", en: "Dance", text: "Our members on stage.", time: "" },
    { bn: "আতশবাজি", en: "Fireworks", text: "Lamps in every corner, then the sky lights up.", time: "" },
  ],
  picnic: [
    { bn: "দৌড়", en: "Races", text: "Sack race, spoon and lemon, and a sprint for every age.", time: "" },
    { bn: "দড়ি টানাটানি", en: "Tug of war", text: "The grown-ups' grudge match.", time: "" },
    { bn: "আঁকা", en: "Drawing", text: "Crayons and paper for the little ones.", time: "" },
    { bn: "পুরস্কার", en: "Prizes", text: "Something for everyone who took part.", time: "" },
  ],
  sports: [
    { bn: "ছোটদের ম্যাচ", en: "Children's matches", text: "Short games, every child plays.", time: "" },
    { bn: "বড়দের ম্যাচ", en: "Grown-ups' matches", text: "Teams drawn on the day.", time: "" },
    { bn: "ফাইনাল", en: "The final", text: "And a trophy to argue over until next year.", time: "" },
  ],
};
export const programmeTemplate = (kind: string): ProgrammeItem[] => (PROGRAMME_TEMPLATES[kind] ?? []).map((x) => ({ ...x }));

const dish = (photo: string, name: string, bn = "", plate: Plate = "both", extra: Partial<FoodDish> = {}): FoodDish => ({ name, bn, photo, plate, kids: false, star: false, about: "", ...extra });
const FOOD_TEMPLATES: Record<string, { label: string; bn: string; time: string; dishes: FoodDish[] }> = {
  saraswati: {
    label: "Bhog",
    bn: "ভোগ",
    time: "12:30",
    dishes: [
      dish("thakurbarir-khichuri", "Khichuri", "খিচুড়ি", "both", { star: true }),
      dish("panchmisali-labra", "Labra", "লাবড়া"),
      dish("beguni", "Beguni", "বেগুনি"),
      dish("papad", "Papad", "পাঁপড়"),
      dish("tomato-khejur-chatni", "Chatni", "চাটনি"),
      dish("nolen-gurer-rosogolla", "Rosogolla", "রসগোল্লা"),
    ],
  },
  boishakh: {
    label: "New Year’s lunch",
    bn: "নববর্ষের ভোজ",
    time: "13:30",
    dishes: [
      dish("ilish-bhapa", "Ilish bhapa", "ইলিশ ভাপা", "nv", { star: true }),
      dish("basmati-rice", "Bhaat", "ভাত"),
      dish("mochar-chop", "Mochar chop", "মোচার চপ"),
      dish("mutton-kosha", "Kosha mangsho", "কষা মাংস", "nv"),
      dish("dhokar-dalna", "Dhokar dalna", "ধোকার ডালনা", "veg", { star: true }),
      dish("mango-chatni", "Aamer chatni", "আমের চাটনি"),
      dish("mishti", "Mishti", "মিষ্টি"),
    ],
  },
  kali: {
    label: "Bhog",
    bn: "ভোগ",
    time: "21:30",
    dishes: [
      dish("thakurbarir-khichuri", "Khichuri", "খিচুড়ি", "both", { star: true }),
      dish("panchmisali-labra", "Labra", "লাবড়া"),
      dish("beguni", "Beguni", "বেগুনি"),
      dish("tomato-khejur-chatni", "Chatni", "চাটনি"),
      dish("mishti", "Mishti", "মিষ্টি"),
    ],
  },
  picnic: {
    label: "Lunch",
    bn: "দুপুরের খাবার",
    time: "13:00",
    dishes: [
      dish("chicken-biryani", "Chicken biryani", "চিকেন বিরিয়ানি", "nv", { star: true }),
      dish("veg-pulao", "Veg pulao", "ভেজ পোলাও", "veg", { star: true }),
      dish("chicken-tengri-kabab", "Chicken kabab", "চিকেন কাবাব", "nv"),
      dish("mishti", "Mishti", "মিষ্টি"),
    ],
  },
  sports: {
    label: "Lunch",
    bn: "দুপুরের খাবার",
    time: "12:30",
    dishes: [dish("chicken-biryani", "Chicken biryani", "চিকেন বিরিয়ানি", "nv", { star: true }), dish("veg-pulao", "Veg pulao", "ভেজ পোলাও", "veg", { star: true }), dish("fries", "Fries")],
  },
};

const MEAL_TIME: Record<string, string> = { Lunch: "13:00", Dinner: "20:00" };
/** The usual meals for this kind of event, on its dates. Durga starts from the 2026 menu. */
export function foodTemplate(kind: string, dates: string[]): FoodMeal[] {
  if (!dates.length) return [];
  if (kind === "durga") {
    const firstDay = PUJO_MENU.meals[0].date;
    const offset = (d: string) => Math.round((Date.parse(`${d}T12:00:00Z`) - Date.parse(`${firstDay}T12:00:00Z`)) / 864e5);
    return PUJO_MENU.meals
      .filter((m) => offset(m.date) < dates.length)
      .map((m) => ({ ...durgaMeal(m), date: dates[offset(m.date)] }));
  }
  const t = FOOD_TEMPLATES[kind];
  if (!t) return [];
  return [{ id: "meal-1", date: dates[0], label: t.label, bn: t.bn, time: t.time, dishes: t.dishes.map((d) => ({ ...d })) }];
}

function durgaMeal(m: Meal): FoodMeal {
  const conv = (d: Meal["adults"][number], kids: boolean): FoodDish => ({ name: d.name, bn: d.bn ?? "", photo: d.slug, plate: d.plate, kids, star: !!d.star, about: d.about ?? "" });
  return { id: m.id, date: m.date, label: m.meal, bn: m.bn.split("·").pop()?.trim() ?? "", time: MEAL_TIME[m.meal] ?? "", dishes: [...m.adults.map((d) => conv(d, false)), ...m.kids.map((d) => conv(d, true))] };
}

/** Durga Pujo 2026's menu as stored food: what the one-time job puts on that event. */
export function durga2026Food(): Food {
  return { v: 1, on: true, titleBn: "", title: "", intro: "", meals: PUJO_MENU.meals.map(durgaMeal), caterer: true, poster: PUJO_MENU.poster };
}

/** A section copied from another event: its days laid onto this event's dates, in order. */
export function moveDays<T extends { date: string }>(list: T[], dates: string[]): T[] {
  const from = [...new Set(list.map((x) => x.date).filter(Boolean))].sort();
  return list
    .map((x) => {
      const i = from.indexOf(x.date);
      return i >= 0 && i < dates.length ? { ...x, date: dates[i] } : i < 0 ? { ...x } : null;
    })
    .filter((x): x is T => !!x);
}

// ── for the thali and the menu explorer ─────────────────────────────────────

export const dishSlug = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "dish";
/** A dish's picture: from the dish library, or the plain leaf plate. */
export const dishImage = (photo: string) => (photo && DISH_PHOTO.test(photo) ? `/menu/dishes/${photo}.webp` : "/menu/leaf-plate.svg");

const wd = (date: string, o: Intl.DateTimeFormatOptions) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...o });
/** Stored meals → the shape the thali and the menu explorer draw. */
export function mealsForMenu(food: Food): Meal[] {
  return food.meals.map((m) => {
    const used = new Set<string>();
    const toDish = (d: FoodDish) => {
      let slug = d.photo || dishSlug(d.name);
      while (used.has(slug)) slug += "-x";
      used.add(slug);
      return { slug, name: d.name, bn: d.bn || undefined, plate: d.plate, about: d.about || undefined, star: d.star || undefined, photo: dishImage(d.photo) };
    };
    const date = m.date || "";
    return {
      id: m.id,
      dayKey: date ? wd(date, { weekday: "short" }).toLowerCase().slice(0, 3) : "day",
      day: date ? wd(date, { weekday: "long" }) : "",
      short: date ? `${wd(date, { weekday: "short" })} ${Number(date.slice(8))}` : "",
      date,
      meal: m.label,
      bn: m.bn,
      night: m.time ? toMin(m.time) >= 17 * 60 : /dinner|supper|night/i.test(m.label),
      // a meal with only children's dishes is shown as the meal itself
      adults: (m.dishes.some((d) => !d.kids) ? m.dishes.filter((d) => !d.kids) : m.dishes).map(toDish),
      kids: m.dishes.some((d) => !d.kids) ? m.dishes.filter((d) => d.kids).map(toDish) : [],
    };
  });
}

/** Has this section got anything to show? */
export const hasContent = {
  schedule: (s: Schedule) => s.days.some((d) => d.rites.length > 0),
  programme: (p: Programme) => p.items.length > 0 || p.posters || !!p.intro,
  food: (f: Food) => f.meals.length > 0,
};

/**
 * What an event's page shows now. A section shows when it is switched on and
 * has something in it; the food steps aside once the event is over, the
 * schedule after its own take-down date. The programme stays (the looks turn
 * concert posters into a "who played" strip).
 */
export type Shown = { schedule: Schedule | null; programme: Programme | null; food: Food | null };
export function shownParts(page: EventPage, ended: boolean, now = new Date()): Shown {
  return {
    schedule: scheduleVisible(page.schedule, now) && hasContent.schedule(page.schedule) ? page.schedule : null,
    programme: page.programme.on && hasContent.programme(page.programme) ? page.programme : null,
    food: page.food.on && hasContent.food(page.food) && !ended ? page.food : null,
  };
}

/** The dishes the library has a picture for (public/menu/dishes). */
export const DISH_LIBRARY: { slug: string; name: string }[] = [
  ["aloo-dum", "Aloo dum"], ["aloo-potol-dorma", "Aloo potol dorma"], ["basmati-rice", "Rice"], ["beguni", "Beguni"],
  ["chanar-paturi", "Chhanar paturi"], ["cheese-pizza", "Cheese pizza"], ["chicken-alfredo-pasta", "Chicken pasta"],
  ["chicken-biryani", "Chicken biryani"], ["chicken-butter-masala", "Butter chicken"], ["chicken-kosha", "Chicken kosha"],
  ["chicken-tender", "Chicken tenders"], ["chicken-tengri-kabab", "Chicken kabab"], ["chowmein", "Chowmein"],
  ["dhokar-dalna", "Dhokar dalna"], ["echor", "Echor"], ["fish-fry", "Fish fry"], ["fries", "Fries"],
  ["garlic-chicken", "Garlic chicken"], ["gobi-manchurian", "Gobi manchurian"], ["ilish-bhapa", "Ilish bhapa"],
  ["jhuri-aloo-bhaja", "Jhuri aloo bhaja"], ["malai-kofta", "Malai kofta"], ["malai-paneer", "Malai paneer"],
  ["mango-chatni", "Mango chatni"], ["mishti", "Mishti"], ["mixed-fruit-chatni", "Fruit chatni"], ["mochar-chop", "Mochar chop"],
  ["moong-daal", "Moong dal"], ["mutton-kosha", "Mutton kosha"], ["naan", "Naan"], ["nolen-gurer-rosogolla", "Rosogolla"],
  ["panchmisali-labra", "Labra"], ["papad", "Papad"], ["peas-kochuri", "Peas kochuri"], ["pineapple-chatni", "Pineapple chatni"],
  ["sweet-sour-chicken", "Sweet and sour chicken"], ["thakurbarir-khichuri", "Khichuri"], ["tomato-khejur-chatni", "Tomato chatni"],
  ["veg-fried-rice", "Veg fried rice"], ["veg-pasta", "Veg pasta"], ["veg-pulao", "Veg pulao"],
].map(([slug, name]) => ({ slug, name }));

/** The library picture whose name is closest to a dish's, for a new dish. */
export function guessPhoto(name: string): string {
  const n = dishSlug(name);
  if (!n) return "";
  const exact = DISH_LIBRARY.find((d) => d.slug === n || dishSlug(d.name) === n);
  if (exact) return exact.slug;
  const words = n.split("-").filter((w) => w.length > 3);
  const hit = DISH_LIBRARY.find((d) => words.some((w) => d.slug.includes(w)));
  return hit?.slug ?? "";
}

/** True when a start-time string is fine to keep ("" or HH:MM). */
export const okTime = (t: string) => !t || HHMM.test(t);
