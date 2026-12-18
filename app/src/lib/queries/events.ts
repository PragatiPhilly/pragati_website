import { and, asc, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { getConfig } from "@/lib/system-config";

export type EventDay = { key: string; label: string; date: string };

export async function getActiveEvent() {
  const db = getDb();
  const slug = await getConfig<string>("active_event_slug");
  if (!slug) return null;
  const [event] = await db.select().from(schema.events).where(eq(schema.events.slug, slug));
  return event ?? null;
}

export async function listPublishedEvents() {
  const db = getDb();
  const events = await db
    .select()
    .from(schema.events)
    .where(eq(schema.events.status, "published"))
    .orderBy(asc(schema.events.startsAt));
  // How many passes each has: an event on the calendar without passes is shown
  // with its date, but nobody is offered a Register button for it yet.
  const types = events.length
    ? await db
        .select({ eventId: schema.ticketTypes.eventId })
        .from(schema.ticketTypes)
        .where(isNull(schema.ticketTypes.archivedAt))
    : [];
  return events.map((e) => ({ ...e, passes: types.filter((t) => t.eventId === e.id).length }));
}

/** Concert-band passes for an event (homepage poster "buy" buttons). */
export async function getConcertPasses(eventId: string) {
  const db = getDb();
  return db
    .select()
    .from(schema.ticketTypes)
    .where(
      and(
        eq(schema.ticketTypes.eventId, eventId),
        eq(schema.ticketTypes.ageBand, "concert"),
        isNull(schema.ticketTypes.archivedAt)
      )
    )
    .orderBy(asc(schema.ticketTypes.displayOrder));
}

export async function getEventBySlug(slug: string) {
  const db = getDb();
  const [event] = await db.select().from(schema.events).where(eq(schema.events.slug, slug));
  if (!event) return null;
  const ticketTypes = await db
    .select()
    .from(schema.ticketTypes)
    .where(and(eq(schema.ticketTypes.eventId, event.id), isNull(schema.ticketTypes.archivedAt)))
    .orderBy(asc(schema.ticketTypes.displayOrder));
  return { ...event, ticketTypes };
}

/** One event by id, any status; null when there is none. */
export async function getEventById(id: string) {
  const [ev] = await getDb().select().from(schema.events).where(eq(schema.events.id, id)).limit(1);
  return ev ?? null;
}
