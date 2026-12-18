"use server";

import { SETTINGS, SETTING_SECTIONS } from "@/config/settings-catalog";
import { saveSettingChanges, type SaveResult } from "@/lib/admin/settings-save";

const DESK_KEYS = SETTINGS.filter((d) => SETTING_SECTIONS.find((s) => s.key === d.section)?.page === "website").map((d) => d.key);

/** Save one part of the homepage. Super admins only; every change is logged. */
export async function saveWebsiteAction(changes: Record<string, string>): Promise<SaveResult> {
  return saveSettingChanges(changes, "website desk", DESK_KEYS);
}
