/**
 * Everything a world homepage shows, gathered once on the server. The Durga and
 * Kali pages have their own loading in app/(public)/page.tsx; the rules here
 * (thank-you mode, the numbers box, who is featured) are the same ones.
 */
import { getActiveEvent, getConcertPasses, listPublishedEvents } from "@/lib/queries/events";
import { getAllConfig } from "@/lib/system-config";
import { getPosterImages, getSlideshowImages, type MediaImage } from "@/lib/media/queries";
import { listMagazines } from "@/lib/magazines";
import { getDonationMode, DONATION_COPY } from "@/lib/donation-mode";
import { getEventPage, getSiteSections } from "@/lib/event-page/server";
import { shownParts } from "@/lib/event-page/model";
import { publicFlyer } from "@/lib/pujo-schedule/model";
import { getCaterer } from "@/lib/caterer";
import { eventHasEnded, getPostEventMode, getRecap, isPostEvent } from "@/lib/season";
import { homeBoxCard } from "@/lib/home-box";
import { getHomeBox } from "@/lib/home-box-server";
import { isOneDay } from "@/lib/event-dates";
import { TZ, easternYmd } from "@/lib/tz";
import { kindOf } from "@/config/year";

const photo = (m: MediaImage) => ({ fileBase: m.fileBase, width: m.width, height: m.height, variants: m.variants, blurDataUrl: m.blurDataUrl });
export type HomePhoto = ReturnType<typeof photo>;

export type HomeEvent = Awaited<ReturnType<typeof listPublishedEvents>>[number];

/** "Sat, Nov 14" or "Oct 9–11"; with the year when it isn't this one. */
export function shortDates(e: { startsAt: Date; endsAt: Date }, now = new Date()): string {
  const f = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-US", { timeZone: TZ, ...o });
  const year = easternYmd(e.startsAt).slice(0, 4) === easternYmd(now).slice(0, 4) ? "" : `, ${easternYmd(e.startsAt).slice(0, 4)}`;
  if (isOneDay(e.startsAt, e.endsAt)) return f(e.startsAt, { weekday: "short", month: "short", day: "numeric" }) + year;
  const sameMonth = easternYmd(e.startsAt).slice(0, 7) === easternYmd(e.endsAt).slice(0, 7);
  return `${f(e.startsAt, { month: "short", day: "numeric" })}–${f(e.endsAt, sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" })}${year}`;
}

export async function loadHome() {
  const [cfg, active, events, slides, posters, magazines, donationMode, postMode, sections] = await Promise.all([
    getAllConfig(),
    getActiveEvent(),
    listPublishedEvents(),
    getSlideshowImages(),
    getPosterImages(),
    listMagazines(),
    getDonationMode(),
    getPostEventMode(),
    getSiteSections(),
  ]);
  const now = new Date();
  const str = (k: string) => String(cfg[k] ?? "").trim();
  const upcoming = events.filter((e) => e.endsAt > now);
  const past = events.filter((e) => e.endsAt <= now).sort((a, b) => +b.endsAt - +a.endsAt);
  // The same row as in the lists (so `upcoming.includes(current)` holds), with its pass count.
  const current = active && active.status === "published" ? (events.find((e) => e.id === active.id) ?? null) : null;

  // Online registration is for the current event only, and only while it is on
  // sale: not ended, not paused, and with at least one pass to sell.
  const registerFor = current && !eventHasEnded(current, now) && current.passes > 0 && str("registration_paused") !== "yes" ? current : null;
  const postEvent = isPostEvent(postMode, current, now);
  const recap = postEvent && current ? await getRecap(current) : null;
  const box = current && !recap ? await getHomeBox(current.id) : null;
  const passes = current && !postEvent ? await getConcertPasses(current.id) : [];

  // A banner that points at registration has nothing to say when none is open,
  // and one with a deadline has nothing to say after it.
  const href = str("home_banner_href") || "/register", deadline = str("home_banner_deadline");
  const inTime = !/^\d{4}-\d{2}-\d{2}$/.test(deadline) || easternYmd(now) <= deadline;
  const banner = str("home_banner_enabled") === "yes" && str("home_banner_text") && inTime && (registerFor || !href.startsWith("/register"))
    ? { text: str("home_banner_text"), href, cta: str("home_banner_cta_label") }
    : null;

  return {
    now,
    current,
    upcoming,
    past,
    registerFor,
    postEvent,
    recap,
    numbers: box ? { card: homeBoxCard(box), foot: box.foot } : null,
    passes,
    banner,
    posters: posters.map(photo),
    slides: slides.map(photo),
    magazines: magazines.map((m) => ({
      year: m.year,
      title: m.title,
      // private-store covers stream through our own route
      coverUrl: m.coverUrl ? (m.coverUrl.startsWith("blob:") ? `/api/magazines/${m.year}/cover` : m.coverUrl) : null,
    })),
    donation: DONATION_COPY[donationMode],
    membershipCents: Number(cfg.membership_annual_price_cents) || 3500,
    /** the sections every page has, switched on and off in Admin → Website */
    sections,
  };
}
export type Home = Awaited<ReturnType<typeof loadHome>>;

/**
 * An event's own Schedule, Programme and Food as its homepage shows them now
 * (spec/23): each only when switched on and filled in.
 */
export async function eventSections(ev: { id: string; startsAt: Date; endsAt: Date } | null | undefined, now = new Date()) {
  if (!ev) return { schedule: null, programme: null, food: null, flyer: null, caterer: null, eventId: null };
  const shown = shownParts(await getEventPage(ev.id), eventHasEnded(ev, now), now);
  return {
    ...shown,
    flyer: shown.schedule ? publicFlyer(shown.schedule, ev.id) : null,
    caterer: shown.food?.caterer ? await getCaterer() : null,
    eventId: ev.id,
  };
}
export type EventSections = Awaited<ReturnType<typeof eventSections>>;

/** Newest-first events of one kind, upcoming before past. */
export function eventsOfKind(home: Home, kind: string) {
  const is = (e: HomeEvent) => kindOf(e.theme).value === kind;
  return { next: home.upcoming.find(is) ?? null, last: home.past.find(is) ?? null };
}
