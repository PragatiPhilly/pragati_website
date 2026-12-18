"use server";

/**
 * Admin → Website → an event → Programme / Food → Save (spec/23). Each saves
 * the whole section as one system_config row, cleaned the same way the
 * homepage reads it, and logs what changed. Anyone with the
 * "Schedule, programme and food" section may save.
 */
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { requireSectionAccess } from "@/lib/auth/access";
import { saveEventPart } from "@/lib/event-page/server";
import { okTime, sanitizeFood, sanitizeProgramme, type Food, type Programme } from "@/lib/event-page/model";
import { isDate } from "@/lib/pujo-schedule/model";

type Result = { ok: true; message: string } | { ok: false; errors: string[] };

async function guard(eventId: string) {
  let session;
  try {
    session = await requireSectionAccess("pujo_schedule");
  } catch {
    return { error: "Your session has ended, or this section isn’t yours. Sign in again." } as const;
  }
  const [ev] = await getDb().select({ id: schema.events.id, name: schema.events.name }).from(schema.events).where(eq(schema.events.id, eventId)).catch(() => []);
  if (!ev) return { error: "That event isn’t on the calendar any more." } as const;
  return { session, ev } as const;
}

async function log(userId: string, action: string, eventId: string, part: string, changes: Record<string, unknown>) {
  await getDb()
    .insert(schema.auditLog)
    .values({ userId, action, entityType: "system_config", entityId: `event_${part}:${eventId}`, changes })
    .catch((e) => console.error("[event-page] audit failed:", e));
}

export async function saveProgrammeAction(eventId: string, input: Programme): Promise<Result> {
  const g = await guard(eventId);
  if ("error" in g) return { ok: false, errors: [g.error!] };
  const errors: string[] = [];
  (input.items ?? []).forEach((t, i) => {
    const row = `Item ${i + 1}${t.en || t.bn ? ` (${t.en || t.bn})` : ""}`;
    if (!t.en?.trim() && !t.bn?.trim() && !t.text?.trim()) errors.push(`${row}: give it a title, or remove it.`);
    if (!okTime(t.time ?? "")) errors.push(`${row}: the time isn’t valid.`);
  });
  const clean = sanitizeProgramme(input);
  if (clean.on && !clean.items.length && !clean.posters && !clean.intro) errors.push("There’s nothing to show yet: add an item, tick the posters, or switch the programme off.");
  if (errors.length) return { ok: false, errors };
  await saveEventPart("programme", eventId, clean, g.session.userId);
  await log(g.session.userId, "event_programme_saved", eventId, "programme", { on: clean.on, items: clean.items.length, posters: clean.posters });
  revalidatePath("/");
  revalidatePath("/admin/website/event", "layout");
  return { ok: true, message: clean.on ? `Saved. The programme is on ${g.ev.name}’s pages.` : "Saved. The programme is switched off." };
}

export async function saveFoodAction(eventId: string, input: Food): Promise<Result> {
  const g = await guard(eventId);
  if ("error" in g) return { ok: false, errors: [g.error!] };
  const errors: string[] = [];
  (input.meals ?? []).forEach((m, i) => {
    const row = `Meal ${i + 1}${m.label ? ` (${m.label})` : ""}`;
    if (!m.label?.trim()) errors.push(`${row}: name the meal (Lunch, Bhog…).`);
    if (m.date && !isDate(m.date)) errors.push(`${row}: pick a day.`);
    if (!okTime(m.time ?? "")) errors.push(`${row}: the time isn’t valid.`);
    if (!(m.dishes ?? []).some((d) => d.name?.trim())) errors.push(`${row}: add at least one dish, or remove the meal.`);
    (m.dishes ?? []).forEach((d, j) => {
      if (!d.name?.trim() && (d.bn?.trim() || d.about?.trim())) errors.push(`${row}, dish ${j + 1}: give the dish a name.`);
    });
  });
  const clean = sanitizeFood(input);
  if (clean.on && !clean.meals.length) errors.push("There’s nothing to show yet: add a meal, or switch the food off.");
  if (errors.length) return { ok: false, errors };
  await saveEventPart("food", eventId, clean, g.session.userId);
  await log(g.session.userId, "event_food_saved", eventId, "food", { on: clean.on, meals: clean.meals.map((m) => `${m.date || "—"} ${m.label}: ${m.dishes.length} dishes`) });
  revalidatePath("/");
  revalidatePath("/events", "layout");
  revalidatePath("/admin/website/event", "layout");
  return { ok: true, message: clean.on ? `Saved. The food is on ${g.ev.name}’s pages.` : "Saved. The food is switched off." };
}

/** Quick on/off from the Website desk, without opening the editor. */
export async function setPartOnAction(eventId: string, part: "schedule" | "programme" | "food", on: boolean): Promise<Result> {
  const g = await guard(eventId);
  if ("error" in g) return { ok: false, errors: [g.error!] };
  const { getEventPage } = await import("@/lib/event-page/server");
  const { hasContent } = await import("@/lib/event-page/model");
  const page = await getEventPage(eventId);
  if (on && !hasContent[part](page[part] as never)) return { ok: false, errors: [`${part[0].toUpperCase()}${part.slice(1)} is empty: fill it in first.`] };
  if (part === "schedule") {
    const { savePujoSchedule } = await import("@/lib/pujo-schedule/server");
    await savePujoSchedule({ ...page.schedule, enabled: on }, g.session.userId, eventId);
  } else if (part === "programme") await saveEventPart("programme", eventId, { ...page.programme, on }, g.session.userId);
  else await saveEventPart("food", eventId, { ...page.food, on }, g.session.userId);
  await log(g.session.userId, on ? "event_section_on" : "event_section_off", eventId, part, { on });
  revalidatePath("/");
  revalidatePath("/admin/website", "layout");
  return { ok: true, message: `${part[0].toUpperCase()}${part.slice(1)} ${on ? "shown" : "hidden"} for ${g.ev.name}.` };
}

