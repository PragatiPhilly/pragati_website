"use server";

/** The Scan desk's live name list — gate check-ins, or one food window's gives. */
import { getSession } from "@/lib/auth/session";
import { getActiveEvent } from "@/lib/queries/events";
import { recentCheckins, recentGiven, type RecentList } from "@/lib/checkin/recent";
import type { EventDayLite } from "@/lib/checkin/daily";

/** mode: "entry" for the gate, otherwise a meal / snacks window id. */
export async function recentScansAction(mode: string): Promise<RecentList | null> {
  const s = await getSession();
  if (!s || !["admin", "super_admin", "volunteer"].includes(s.role)) return null;
  try {
    if (mode !== "entry") return await recentGiven(mode);
    const event = await getActiveEvent();
    if (!event) return null;
    return await recentCheckins(event.id, (event.days as EventDayLite[] | null) ?? []);
  } catch (e) {
    console.error("[recent-scans]", e);
    return null;
  }
}
