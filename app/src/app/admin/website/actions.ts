"use server";

import { SETTINGS, SETTING_SECTIONS } from "@/config/settings-catalog";
import { saveSettingChanges, type SaveResult } from "@/lib/admin/settings-save";

const DESK_KEYS = SETTINGS.filter((d) => SETTING_SECTIONS.find((s) => s.key === d.section)?.page === "website").map((d) => d.key);

/** Save one part of the homepage. Super admins only; every change is logged. */
export async function saveWebsiteAction(changes: Record<string, string>): Promise<SaveResult> {
  return saveSettingChanges(changes, "website desk", DESK_KEYS);
}

/** The sections every page has (About, Events, People…), on or off for the whole site. Super admins only; logged. */
export async function saveSiteSectionsAction(values: Record<string, boolean>): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const { getSession } = await import("@/lib/auth/session");
  const session = await getSession();
  if (session?.role !== "super_admin") return { ok: false, error: "Only a super admin can change the homepage sections." };
  const { getSiteSections, saveSiteSections } = await import("@/lib/event-page/server");
  const { SITE_SECTIONS, sanitizeSiteSections } = await import("@/lib/event-page/model");
  const before = await getSiteSections();
  const next = sanitizeSiteSections({ ...before, ...values });
  const changed = SITE_SECTIONS.filter((s) => before[s.key] !== next[s.key]);
  if (!changed.length) return { ok: true, message: "Nothing changed." };
  await saveSiteSections(next, session.userId);
  const { getDb, schema } = await import("@/db/client");
  await getDb()
    .insert(schema.auditLog)
    .values({ userId: session.userId, action: "site_sections_saved", entityType: "system_config", entityId: "home_sections", changes: Object.fromEntries(changed.map((s) => [s.key, { from: before[s.key], to: next[s.key] }])) })
    .catch(() => {});
  const { revalidatePath } = await import("next/cache");
  revalidatePath("/");
  return { ok: true, message: changed.map((s) => `${s.label} ${next[s.key] ? "on" : "off"}`).join(", ") + "." };
}
