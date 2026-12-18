"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { getConfig } from "@/lib/system-config";
import { buildEventDays, sameDaySet } from "@/lib/event-days";
import { ensureExtraColumns } from "@/lib/schema-ensure";
import { homeBoxKey } from "@/lib/home-box";
import { kindOf } from "@/config/year";
import { easternYear } from "@/lib/tz";
import { calendarInstants, eventWall, nameForYear, sameWeekdayNextYear, slugify, isTimeUnset } from "@/config/calendar-model";

export type CalendarEventInput = {
  id?: string;
  name: string;
  nameBengali: string;
  kind: string;
  firstDay: string;
  lastDay: string;
  startTime: string;
  endTime: string;
  venueName: string;
  venueAddress: string;
  onWebsite: boolean;
};

type Result = { ok: true; id: string; message: string } | { ok: false; error: string };

function refresh(id?: string) {
  revalidatePath("/", "layout");
  revalidatePath("/admin/events");
  if (id) revalidatePath(`/admin/events/${id}`);
}

async function freeSlug(base: string, notId?: string): Promise<string> {
  const db = getDb();
  for (let i = 0; i < 50; i++) {
    const slug = i ? `${base}-${i + 1}` : base;
    const [hit] = await db.select({ id: schema.events.id }).from(schema.events).where(eq(schema.events.slug, slug));
    if (!hit || hit.id === notId) return slug;
  }
  return `${base}-${Date.now()}`;
}

/**
 * Add an event to the calendar, or change one's name, kind, dates, times,
 * venue and whether the website shows it. Passes, prices and the homepage box
 * are on its "Details and passes" page, which works exactly as before.
 */
export async function saveCalendarEventAction(input: CalendarEventInput): Promise<Result> {
  const admin = await requireAdmin();
  await ensureExtraColumns();
  const db = getDb();
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Give the event a name." };
  const when = calendarInstants(input);
  if (!when.ok) return when;
  const days = buildEventDays(when.startWall, when.endWall);
  const venueName = input.venueName.trim() || null;
  const venueAddress = input.venueAddress.trim() || null;

  if (input.id) {
    const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, input.id));
    if (!ev) return { ok: false, error: "That event no longer exists." };
    // Passes are sold for particular days; moving the days under them would
    // leave them pointing nowhere. Their page moves passes and dates together.
    const passes = await db
      .select({ id: schema.ticketTypes.id })
      .from(schema.ticketTypes)
      .where(and(eq(schema.ticketTypes.eventId, ev.id), isNull(schema.ticketTypes.archivedAt)));
    const oldKeys = ((ev.days as { key: string }[] | null) ?? []).map((d) => d.key);
    const sameDays = (ev.days as { date: string }[] | null)?.map((d) => d.date).join() === days.map((d) => d.date).join() && sameDaySet(oldKeys, days.map((d) => d.key));
    if (passes.length > 0 && !sameDays) {
      return { ok: false, error: "This event already has passes for its days. Change its dates on “Details and passes”, where the passes move with them." };
    }
    const activeSlug = await getConfig<string>("active_event_slug");
    if (!input.onWebsite && ev.slug === activeSlug) return { ok: false, error: "This is the current event, so it has to stay on the website. End it first." };
    await db
      .update(schema.events)
      .set({
        name,
        nameBengali: input.nameBengali.trim() || null,
        theme: kindOf(input.kind).value,
        startsAt: when.startsAt,
        endsAt: when.endsAt,
        days,
        venueName,
        venueAddress,
        venueMapUrl: venueName !== ev.venueName || venueAddress !== ev.venueAddress ? mapLink(venueName, venueAddress) ?? ev.venueMapUrl : ev.venueMapUrl,
        status: ev.status === "archived" || ev.status === "cancelled" ? ev.status : input.onWebsite ? "published" : "draft",
        updatedAt: new Date(),
      })
      .where(eq(schema.events.id, ev.id));
    await db.insert(schema.auditLog).values({ userId: admin.userId, action: "update", entityType: "event", entityId: ev.id, changes: { via: "calendar", name, firstDay: input.firstDay, lastDay: input.lastDay || input.firstDay, startTime: input.startTime || null, endTime: input.endTime || null, venueName, onWebsite: input.onWebsite } });
    refresh(ev.id);
    return { ok: true, id: ev.id, message: `${name} is saved.` };
  }

  const slug = await freeSlug(slugify(name));
  const [ev] = await db
    .insert(schema.events)
    .values({
      slug,
      name,
      nameBengali: input.nameBengali.trim() || null,
      theme: kindOf(input.kind).value,
      description: "",
      startsAt: when.startsAt,
      endsAt: when.endsAt,
      days,
      venueName,
      venueAddress,
      venueMapUrl: mapLink(venueName, venueAddress),
      status: input.onWebsite ? "published" : "draft",
      createdBy: admin.userId,
    })
    .returning();
  await db.insert(schema.auditLog).values({ userId: admin.userId, action: "create", entityType: "event", entityId: ev.id, changes: { via: "calendar", name, firstDay: input.firstDay, onWebsite: input.onWebsite } });
  refresh(ev.id);
  return { ok: true, id: ev.id, message: `${name} is on the calendar.` };
}

function mapLink(venue: string | null, address: string | null): string | null {
  const q = [venue, address].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

/** Show or hide an event on the website (published ↔ draft). */
export async function setOnWebsiteAction(id: string, on: boolean): Promise<Result> {
  const admin = await requireAdmin();
  const db = getDb();
  const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, id));
  if (!ev) return { ok: false, error: "That event no longer exists." };
  if (!on && ev.slug === (await getConfig<string>("active_event_slug"))) return { ok: false, error: "This is the current event, so it has to stay on the website. End it first." };
  if (ev.status === "archived" || ev.status === "cancelled") return { ok: false, error: "This event is closed." };
  await db.update(schema.events).set({ status: on ? "published" : "draft", updatedAt: new Date() }).where(eq(schema.events.id, id));
  await db.insert(schema.auditLog).values({ userId: admin.userId, action: "update", entityType: "event", entityId: id, changes: { via: "calendar", onWebsite: on } });
  refresh(id);
  return { ok: true, id, message: on ? `${ev.name} is on the website.` : `${ev.name} is hidden from the website.` };
}

/**
 * Take an event off the calendar. Only an event nobody has booked: anything
 * with bookings is history and stays (hide it instead).
 */
export async function removeFromCalendarAction(id: string): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const db = getDb();
  const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, id));
  if (!ev) return { ok: false, error: "That event is already gone." };
  if (ev.slug === (await getConfig<string>("active_event_slug"))) return { ok: false, error: "This is the current event. End it before taking it off the calendar." };
  const booked = await db.select({ id: schema.registrations.id }).from(schema.registrations).where(eq(schema.registrations.eventId, id)).limit(1);
  if (booked.length) return { ok: false, error: "People have booked this event, so it stays as history. You can hide it from the website instead." };
  const sold = await db.select({ id: schema.ticketTypes.id, sold: schema.ticketTypes.soldCount }).from(schema.ticketTypes).where(eq(schema.ticketTypes.eventId, id));
  if (sold.some((t) => t.sold > 0)) return { ok: false, error: "Passes for this event have been sold, so it stays as history. You can hide it from the website instead." };
  try {
    const { ensureScanTables } = await import("@/lib/scans/ensure");
    await ensureScanTables();
    await db.delete(schema.scanSessions).where(eq(schema.scanSessions.eventId, id));
  } catch {
    /* no scan tables yet */
  }
  await db.delete(schema.systemConfig).where(eq(schema.systemConfig.key, homeBoxKey(id)));
  await db.delete(schema.events).where(eq(schema.events.id, id));
  await db.insert(schema.auditLog).values({ userId: admin.userId, action: "delete", entityType: "event", entityId: id, changes: { via: "calendar", name: ev.name, startsAt: ev.startsAt.toISOString() } });
  refresh();
  return { ok: true, message: `${ev.name} is off the calendar.` };
}

/**
 * Plan the next year: copy this year's events to the same weekday a year
 * later, hidden from the website until someone checks the dates (pujo dates
 * follow the Bengali calendar). Names, kinds, times and venues come along;
 * passes do not. A kind that already has an event next year is skipped.
 */
export async function copyYearAction(year: number): Promise<{ ok: true; made: number; skipped: number; message: string } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const db = getDb();
  const all = await db.select().from(schema.events);
  const from = all.filter((e) => easternYear(e.startsAt) === year && e.status !== "cancelled");
  if (!from.length) return { ok: false, error: `There is nothing on the ${year} calendar to copy.` };
  const nextKinds = new Set(all.filter((e) => easternYear(e.startsAt) === year + 1).map((e) => kindOf(e.theme).value));
  let made = 0, skipped = 0;
  const ids: string[] = [];
  for (const e of from.sort((a, b) => +a.startsAt - +b.startsAt)) {
    const kind = kindOf(e.theme).value;
    if (kind !== "none" && nextKinds.has(kind)) {
      skipped++;
      continue;
    }
    const w = eventWall(e.startsAt, e.endsAt);
    const unset = isTimeUnset(e.startsAt, e.endsAt);
    const when = calendarInstants({ firstDay: sameWeekdayNextYear(w.firstDay), lastDay: sameWeekdayNextYear(w.lastDay), startTime: unset ? "" : w.startTime, endTime: unset ? "" : w.endTime });
    if (!when.ok) {
      skipped++;
      continue;
    }
    const name = nameForYear(e.name, year, year + 1);
    const [ev] = await db
      .insert(schema.events)
      .values({
        slug: await freeSlug(slugify(name === e.name ? `${e.name} ${year + 1}` : name)),
        name,
        nameBengali: e.nameBengali ? nameForYear(e.nameBengali, year, year + 1) : null,
        theme: e.theme,
        description: e.description ?? "",
        startsAt: when.startsAt,
        endsAt: when.endsAt,
        days: buildEventDays(when.startWall, when.endWall),
        venueName: e.venueName,
        venueAddress: e.venueAddress,
        venueMapUrl: e.venueMapUrl,
        status: "draft",
        createdBy: admin.userId,
      })
      .returning({ id: schema.events.id });
    ids.push(ev.id);
    nextKinds.add(kind);
    made++;
  }
  await db.insert(schema.auditLog).values({ userId: admin.userId, action: "create", entityType: "event", changes: { via: "calendar", copiedYear: year, toYear: year + 1, made, skipped, ids } });
  refresh();
  return {
    ok: true,
    made,
    skipped,
    message: made
      ? `${made} ${made === 1 ? "event is" : "events are"} on the ${year + 1} calendar, hidden from the website until you check the dates.${skipped ? ` ${skipped} skipped: already planned.` : ""}`
      : `Nothing to copy: ${year + 1} already has these events.`,
  };
}
