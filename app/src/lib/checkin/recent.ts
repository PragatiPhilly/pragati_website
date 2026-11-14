/**
 * "Who just came in" and "who just got food" — the latest names, newest first.
 *
 * Read-only. Used by the Scan desk (a live list under the scanner) and by
 * Admin → Right now, so whoever is running the gate or the food line can see
 * the actual names going through, not just a count.
 */
import { and, count, desc, eq, isNotNull } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { ensureDailyCheckins, todayOf, type EventDayLite } from "@/lib/checkin/daily";
import { ensureScanTables } from "@/lib/scans/ensure";
import { plateForWindow } from "@/lib/foodline/rules";
import { clock, staffNames } from "@/lib/foodline/party";
import type { Plate } from "@/lib/food";

export type RecentRow = {
  /** ticket id + time — unique enough for a React key */
  key: string;
  name: string;
  conf: string;
  at: string;
  by: string | null;
  /** food lists only: the plate this pass gets in that window */
  plate?: Plate | null;
  /** gate list only: the pass name (Adult, Child 5–11…) */
  pass?: string;
};

export type RecentList = { total: number; rows: RecentRow[]; title: string };

const fullName = (f: string, l: string | null) => `${f} ${l ?? ""}`.trim();

/**
 * Latest gate check-ins for one event. On an event day: TODAY's check-ins
 * (a 3-day pass checked in yesterday doesn't show). Any other day: the latest
 * check-ins ever recorded for the event.
 */
export async function recentCheckins(eventId: string, days: EventDayLite[], limit = 25): Promise<RecentList> {
  const db = getDb();
  const today = todayOf(days);
  type Row = { ticketId: string; f: string; l: string | null; conf: string; pass: string; at: Date; by: string | null };
  let rows: Row[];
  let total: number;
  if (today) {
    await ensureDailyCheckins();
    const where = and(eq(schema.ticketDayCheckins.dayKey, today.key), eq(schema.ticketTypes.eventId, eventId));
    const base = db
      .select({
        ticketId: schema.tickets.id,
        f: schema.tickets.attendeeFirstName,
        l: schema.tickets.attendeeLastName,
        conf: schema.registrations.confirmationNumber,
        pass: schema.ticketTypes.name,
        at: schema.ticketDayCheckins.checkedInAt,
        by: schema.ticketDayCheckins.checkedInBy,
      })
      .from(schema.ticketDayCheckins)
      .innerJoin(schema.tickets, eq(schema.tickets.id, schema.ticketDayCheckins.ticketId))
      .innerJoin(schema.ticketTypes, eq(schema.ticketTypes.id, schema.tickets.ticketTypeId))
      .innerJoin(schema.registrations, eq(schema.registrations.id, schema.tickets.registrationId));
    rows = await base.where(where).orderBy(desc(schema.ticketDayCheckins.checkedInAt)).limit(limit);
    const [c] = await db
      .select({ n: count() })
      .from(schema.ticketDayCheckins)
      .innerJoin(schema.tickets, eq(schema.tickets.id, schema.ticketDayCheckins.ticketId))
      .innerJoin(schema.ticketTypes, eq(schema.ticketTypes.id, schema.tickets.ticketTypeId))
      .where(where);
    total = Number(c?.n ?? 0);
  } else {
    const where = and(isNotNull(schema.tickets.checkedInAt), eq(schema.ticketTypes.eventId, eventId));
    const found = await db
      .select({
        ticketId: schema.tickets.id,
        f: schema.tickets.attendeeFirstName,
        l: schema.tickets.attendeeLastName,
        conf: schema.registrations.confirmationNumber,
        pass: schema.ticketTypes.name,
        at: schema.tickets.checkedInAt,
        by: schema.tickets.checkedInBy,
      })
      .from(schema.tickets)
      .innerJoin(schema.ticketTypes, eq(schema.ticketTypes.id, schema.tickets.ticketTypeId))
      .innerJoin(schema.registrations, eq(schema.registrations.id, schema.tickets.registrationId))
      .where(where)
      .orderBy(desc(schema.tickets.checkedInAt))
      .limit(limit);
    rows = found.filter((r): r is Row => r.at !== null);
    const [c] = await db
      .select({ n: count() })
      .from(schema.tickets)
      .innerJoin(schema.ticketTypes, eq(schema.ticketTypes.id, schema.tickets.ticketTypeId))
      .where(where);
    total = Number(c?.n ?? 0);
  }
  const names = await staffNames(rows.map((r) => r.by));
  return {
    total,
    title: today ? `Checked in today · ${(today.label ?? today.key).split(",")[0]}` : "Checked in",
    rows: rows.map((r) => ({
      key: `${r.ticketId}:${r.at.toISOString()}`,
      name: fullName(r.f, r.l),
      conf: r.conf,
      pass: r.pass,
      at: clock(r.at),
      by: r.by ? (names.get(r.by) ?? null) : null,
    })),
  };
}

/** Latest people given food in one meal / snacks window (passes only — off-list plates are on the Food line page). */
export async function recentGiven(sessionId: string, limit = 25): Promise<RecentList | null> {
  await ensureScanTables();
  const db = getDb();
  const [sess] = await db.select().from(schema.scanSessions).where(eq(schema.scanSessions.id, sessionId));
  if (!sess) return null;
  const [ev] = await db.select({ days: schema.events.days }).from(schema.events).where(eq(schema.events.id, sess.eventId));
  const dayKeys = (((ev?.days as EventDayLite[] | null) ?? []) as EventDayLite[]).map((d) => d.key);
  const rows = await db
    .select({ s: schema.ticketScans, t: schema.tickets, tt: schema.ticketTypes, conf: schema.registrations.confirmationNumber })
    .from(schema.ticketScans)
    .innerJoin(schema.tickets, eq(schema.tickets.id, schema.ticketScans.ticketId))
    .innerJoin(schema.ticketTypes, eq(schema.ticketTypes.id, schema.tickets.ticketTypeId))
    .innerJoin(schema.registrations, eq(schema.registrations.id, schema.tickets.registrationId))
    .where(eq(schema.ticketScans.sessionId, sessionId))
    .orderBy(desc(schema.ticketScans.scannedAt))
    .limit(limit);
  const [c] = await db.select({ n: count() }).from(schema.ticketScans).where(eq(schema.ticketScans.sessionId, sessionId));
  const names = await staffNames(rows.map((r) => r.s.scannedBy));
  return {
    total: Number(c?.n ?? 0),
    title: `Given · ${sess.label}`,
    rows: rows.map(({ s, t, tt, conf }) => {
      const v = plateForWindow(t, tt, { kind: sess.kind, dayKey: sess.dayKey }, dayKeys);
      return {
        key: `${t.id}:${s.scannedAt.toISOString()}`,
        name: fullName(t.attendeeFirstName, t.attendeeLastName),
        conf,
        at: clock(s.scannedAt),
        by: s.scannedBy ? (names.get(s.scannedBy) ?? null) : null,
        plate: v.plate,
      };
    }),
  };
}
