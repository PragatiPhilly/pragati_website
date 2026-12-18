/**
 * The calendar on the server (spec/22-admin.md): the year's events with what
 * the admin needs to see about each one, and the facts for its checklist.
 */
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { getConfig } from "@/lib/system-config";
import { ensureExtraColumns } from "@/lib/schema-ensure";
import { listArchives } from "@/lib/seasons";
import { homeBoxKey } from "@/lib/home-box";
import { getEventPage } from "@/lib/event-page/server";
import { hasContent } from "@/lib/event-page/model";
import { kindOf } from "@/config/year";
import { easternYear, easternYmd } from "@/lib/tz";
import { isTimeUnset, readySteps, type ReadyStep } from "@/config/calendar-model";

type Event = typeof schema.events.$inferSelect;

export type CalendarEvent = Event & {
  year: number;
  isCurrent: boolean;
  archived: boolean;
  isPast: boolean;
  passes: number;
  passesOpen: number;
  registrations: number;
};

export async function loadCalendar(): Promise<{ events: CalendarEvent[]; activeSlug: string; years: number[] }> {
  await ensureExtraColumns().catch(() => {});
  const db = getDb();
  const [events, activeSlug, archives] = await Promise.all([
    db.select().from(schema.events).orderBy(asc(schema.events.startsAt)),
    getConfig<string>("active_event_slug"),
    listArchives().catch(() => []),
  ]);
  const ids = events.map((e) => e.id);
  const types = ids.length
    ? await db
        .select({ eventId: schema.ticketTypes.eventId, closed: schema.ticketTypes.onlineClosedAt })
        .from(schema.ticketTypes)
        .where(and(inArray(schema.ticketTypes.eventId, ids), isNull(schema.ticketTypes.archivedAt)))
    : [];
  const regs = ids.length
    ? await db
        .select({ eventId: schema.registrations.eventId, n: sql<number>`count(*)` })
        .from(schema.registrations)
        .where(inArray(schema.registrations.eventId, ids))
        .groupBy(schema.registrations.eventId)
    : [];
  const archived = new Set(archives.map((a) => a.eventId));
  const now = new Date();
  const out = events.map((e) => ({
    ...e,
    year: easternYear(e.startsAt),
    isCurrent: !!activeSlug && e.slug === activeSlug,
    archived: archived.has(e.id) && e.slug !== activeSlug,
    isPast: e.endsAt <= now,
    passes: types.filter((t) => t.eventId === e.id).length,
    passesOpen: types.filter((t) => t.eventId === e.id && !t.closed).length,
    registrations: Number(regs.find((r) => r.eventId === e.id)?.n ?? 0),
  }));
  const years = [...new Set([...out.map((e) => e.year), easternYear(now)])].sort();
  return { events: out, activeSlug: activeSlug ?? "", years };
}

/** The next event on the calendar that hasn't started: what the homepage counts down to. */
export function nextOnCalendar(events: CalendarEvent[], now = new Date()) {
  return events.filter((e) => e.status === "published" && e.startsAt > now).sort((a, b) => +a.startsAt - +b.startsAt)[0] ?? null;
}

/** The checklist for one event. */
export async function eventReadiness(e: CalendarEvent): Promise<ReadyStep[]> {
  const db = getDb();
  let boxChosen = false, scanWindows = 0;
  const sections = { schedule: false, programme: false, food: false };
  try {
    boxChosen = (await db.select({ k: schema.systemConfig.key }).from(schema.systemConfig).where(eq(schema.systemConfig.key, homeBoxKey(e.id)))).length > 0;
  } catch { /* ignore */ }
  try {
    const { ensureScanTables } = await import("@/lib/scans/ensure");
    await ensureScanTables();
    scanWindows = (await db.select({ id: schema.scanSessions.id }).from(schema.scanSessions).where(eq(schema.scanSessions.eventId, e.id))).filter(Boolean).length;
  } catch { /* ignore */ }
  try {
    const page = await getEventPage(e.id);
    sections.schedule = page.schedule.enabled && hasContent.schedule(page.schedule);
    sections.programme = page.programme.on && hasContent.programme(page.programme);
    sections.food = page.food.on && hasContent.food(page.food);
  } catch { /* ignore */ }
  return readySteps({
    kind: kindOf(e.theme).value,
    timeSet: !isTimeUnset(e.startsAt, e.endsAt),
    venue: !!e.venueName,
    passes: e.passes,
    boxChosen,
    sections,
    scanWindows,
    published: e.status === "published",
    isCurrent: e.isCurrent,
    isPast: e.isPast,
  });
}
