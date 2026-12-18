"use server";

import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db/client";
import { getSession } from "@/lib/auth/session";
import { setConfig } from "@/lib/system-config";
import { isTheme } from "@/lib/theme";
import { SETTINGS, SETTING_SECTIONS } from "@/config/settings-catalog";
import { saveSettingChanges, type SaveResult } from "@/lib/admin/settings-save";

const PAGE_KEYS = SETTINGS.filter((d) => SETTING_SECTIONS.find((s) => s.key === d.section)?.page === "settings").map((d) => d.key);

/** Save what changed on the Settings page. Super admins only; every change is logged. */
export async function saveSettingsPageAction(changes: Record<string, string>): Promise<SaveResult> {
  return saveSettingChanges(changes, "settings", PAGE_KEYS);
}

/** Pin a look for everyone, or "auto" to follow the current event again. */
export async function setLookAction(form: FormData) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") throw new Error("Super-admin required");
  const look = form.get("look");
  const value = isTheme(look) ? look : "auto";
  await setConfig("site_theme", value, session.userId);
  await getDb().insert(schema.auditLog).values({ userId: session.userId, action: "update", entityType: "system_config", changes: { site_theme: value } });
  revalidatePath("/", "layout");
}
