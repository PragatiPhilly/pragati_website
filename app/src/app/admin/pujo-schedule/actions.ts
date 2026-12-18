"use server";

/**
 * Admin → Website → an event → Schedule → Save. Writes the event's whole
 * schedule (timings + switches + heading) as one system_config row
 * (event_schedule:<id>, spec/23). The flyer is NOT taken from the browser: it is
 * changed only by its own upload / remove route, so a stale form can never undo
 * a flyer someone just uploaded. Spec: spec/15-pujo-schedule.md
 */
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { getPujoSchedule, savePujoSchedule } from "@/lib/pujo-schedule/server";
import { eq } from "drizzle-orm";
import { HHMM, RITE_KINDS, dayParts, isDate, toMin } from "@/lib/pujo-schedule/model";
import { sanitizeEventSchedule } from "@/lib/event-page/model";

export type RiteInput = { t: string; end: string; name: string; bn: string; kind: string; note: string };
export type DayInput = { date: string; en: string; bn: string; rites: RiteInput[] };
export type ScheduleInput = {
  enabled: boolean;
  hideAfter: string;
  showFlyer: boolean;
  allowDownload: boolean;
  /** the heading over it; blank = the look's own words */
  title?: string;
  titleBn?: string;
  days: DayInput[];
};

const KINDS = new Set(RITE_KINDS.map((k) => k.value as string));

/** Plain-English problems, in the order an admin would fix them. */
function validate(input: ScheduleInput): string[] {
  const errors: string[] = [];
  if (input.hideAfter && !isDate(input.hideAfter)) errors.push("“Take it down after” is not a real date.");
  if (!Array.isArray(input.days) || input.days.length === 0) {
    // An empty schedule can be kept, switched off; it can't be shown.
    if (input.enabled) errors.push("Add at least one day, or switch the schedule off.");
    return errors;
  }
  if (input.days.length > 10) errors.push("Ten days at most.");
  const seen = new Set<string>();
  input.days.forEach((d, di) => {
    const label = isDate(d.date) ? (() => { const p = dayParts(d.date); return `${p.dow} ${p.dd} ${p.mon}`; })() : `Day ${di + 1}`;
    if (!isDate(d.date)) errors.push(`${label}: pick a date.`);
    else if (seen.has(d.date)) errors.push(`${label} is listed twice — merge the two days.`);
    seen.add(d.date);
    if (!d.rites?.length) errors.push(`${label}: add at least one row, or remove the day.`);
    if ((d.rites?.length ?? 0) > 40) errors.push(`${label}: forty rows at most.`);
    (d.rites ?? []).forEach((r, ri) => {
      const row = `${label}, row ${ri + 1}${r.name?.trim() ? ` (${r.name.trim()})` : ""}`;
      if (!HHMM.test(r.t ?? "")) errors.push(`${row}: pick a start time.`);
      if (!r.name?.trim()) errors.push(`${row}: say what happens.`);
      if (r.end && !HHMM.test(r.end)) errors.push(`${row}: the “until” time isn’t valid.`);
      if (r.end && HHMM.test(r.end) && HHMM.test(r.t ?? "") && toMin(r.end) <= toMin(r.t)) errors.push(`${row}: “until” must be after the start.`);
      if (!KINDS.has(r.kind)) errors.push(`${row}: choose a type.`);
    });
  });
  return errors;
}

/** Save one event's schedule (spec/23). The flyer is not taken from the form. */
export async function savePujoScheduleAction(eventId: string, input: ScheduleInput): Promise<{ ok: true } | { ok: false; errors: string[] }> {
  let session;
  try {
    session = await requireAdmin();
  } catch {
    return { ok: false, errors: ["Your session has ended — please sign in again."] };
  }
  const errors = validate(input);
  if (errors.length) return { ok: false, errors };
  const [ev] = await getDb().select({ id: schema.events.id }).from(schema.events).where(eq(schema.events.id, eventId)).catch(() => []);
  if (!ev) return { ok: false, errors: ["That event isn’t on the calendar any more."] };

  try {
    const current = await getPujoSchedule(eventId);
    const next = sanitizeEventSchedule({
      v: 1,
      enabled: input.enabled === true,
      hideAfter: input.hideAfter,
      showFlyer: input.showFlyer !== false,
      allowDownload: input.allowDownload !== false,
      flyer: current.flyer,
      title: input.title ?? "",
      titleBn: input.titleBn ?? "",
      days: input.days,
    });
    await savePujoSchedule(next, session.userId, eventId);
    await getDb().insert(schema.auditLog).values({
      userId: session.userId,
      action: "pujo_schedule_saved",
      entityType: "system_config",
      entityId: `event_schedule:${eventId}`,
      changes: {
        enabled: next.enabled,
        hideAfter: next.hideAfter,
        days: next.days.map((d) => `${d.date} · ${d.rites.length} rituals`),
      },
    });
    revalidatePath("/");
    revalidatePath("/admin/website/event", "layout");
    return { ok: true };
  } catch (e) {
    console.error("[pujo-schedule] save failed:", e);
    return { ok: false, errors: ["Couldn’t save just now — please try again in a moment."] };
  }
}
