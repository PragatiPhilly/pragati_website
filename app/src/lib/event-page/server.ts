/**
 * Reading and saving an event's own sections, and the site-wide section
 * switches (spec/23-sections.md). Server only: it reaches the database through
 * system-config. Never throws on read: a fault just hides a section.
 */
import { getAllConfig, getConfig, setConfig } from "@/lib/system-config";
import {
  SITE_SECTIONS_KEY,
  partKey,
  sanitizeEventSchedule,
  sanitizeFood,
  sanitizeProgramme,
  sanitizeSiteSections,
  type EventPage,
  type EventPartKey,
  type Food,
  type Programme,
  type Schedule,
  type SiteSections,
} from "./model";

/** One event's Schedule, Programme and Food (all off until someone sets them). */
export async function getEventPage(eventId: string | null | undefined): Promise<EventPage> {
  if (!eventId) return { schedule: sanitizeEventSchedule(null), programme: sanitizeProgramme(null), food: sanitizeFood(null) };
  try {
    const cfg = await getAllConfig();
    return {
      schedule: sanitizeEventSchedule(cfg[partKey("schedule", eventId)]),
      programme: sanitizeProgramme(cfg[partKey("programme", eventId)]),
      food: sanitizeFood(cfg[partKey("food", eventId)]),
    };
  } catch (e) {
    console.error("[event-page] read failed:", e);
    return { schedule: sanitizeEventSchedule(null), programme: sanitizeProgramme(null), food: sanitizeFood(null) };
  }
}

export async function getEventSchedule(eventId: string): Promise<Schedule> {
  try {
    return sanitizeEventSchedule(await getConfig<unknown>(partKey("schedule", eventId)));
  } catch (e) {
    console.error("[event-page] schedule read failed:", e);
    return sanitizeEventSchedule(null);
  }
}

type PartValue = { schedule: Schedule; programme: Programme; food: Food };
export async function saveEventPart<K extends EventPartKey>(part: K, eventId: string, value: PartValue[K], userId?: string): Promise<void> {
  await setConfig(partKey(part, eventId), value, userId);
}

export async function getSiteSections(): Promise<SiteSections> {
  try {
    return sanitizeSiteSections(await getConfig<unknown>(SITE_SECTIONS_KEY));
  } catch {
    return sanitizeSiteSections(null);
  }
}

export async function saveSiteSections(value: SiteSections, userId?: string): Promise<void> {
  await setConfig(SITE_SECTIONS_KEY, value, userId);
}

/** Every event's sections at once (for "copy from another event"). */
export async function getEventPages(eventIds: string[]): Promise<Map<string, EventPage>> {
  const out = new Map<string, EventPage>();
  try {
    const cfg = await getAllConfig();
    for (const id of eventIds)
      out.set(id, {
        schedule: sanitizeEventSchedule(cfg[partKey("schedule", id)]),
        programme: sanitizeProgramme(cfg[partKey("programme", id)]),
        food: sanitizeFood(cfg[partKey("food", id)]),
      });
  } catch (e) {
    console.error("[event-page] read failed:", e);
  }
  return out;
}
