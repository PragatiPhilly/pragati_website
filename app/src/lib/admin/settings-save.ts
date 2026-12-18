/**
 * Saving settings from the Settings page, the Website desk and the switchboard
 * (spec/22-admin.md). Only keys in the catalog are accepted, each is checked
 * and stored in its usual type, and every change is written to the activity log
 * with what it was before.
 */
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db/client";
import { getSession } from "@/lib/auth/session";
import { getAllConfig, setConfig } from "@/lib/system-config";
import { settingByKey, storedValue } from "@/config/settings-catalog";

export type SaveResult = { ok: true; changed: string[] } | { ok: false; error: string };

export async function saveSettingChanges(changes: Record<string, string>, via: string, allowed?: readonly string[]): Promise<SaveResult> {
  const session = await getSession();
  if (!session || session.role !== "super_admin") return { ok: false, error: "Only super admins can change settings." };

  // Check everything first, so a bad value saves nothing.
  const writes: { key: string; value: unknown }[] = [];
  for (const [key, shown] of Object.entries(changes ?? {})) {
    const def = settingByKey(key);
    if (!def || (allowed && !allowed.includes(key))) return { ok: false, error: `“${key}” can't be changed here.` };
    const r = storedValue(def, shown);
    if (!r.ok) return { ok: false, error: r.error };
    writes.push({ key, value: r.value });
  }
  if (writes.length === 0) return { ok: true, changed: [] };

  const before = await getAllConfig();
  const diff: Record<string, { from: unknown; to: unknown }> = {};
  for (const w of writes) {
    if (JSON.stringify(before[w.key]) === JSON.stringify(w.value)) continue;
    diff[w.key] = { from: before[w.key] ?? null, to: w.value };
    await setConfig(w.key, w.value, session.userId);
  }
  const changed = Object.keys(diff);
  if (changed.length) {
    await getDb().insert(schema.auditLog).values({
      userId: session.userId,
      action: "update",
      entityType: "system_config",
      changes: { ...diff, via },
    });
    revalidatePath("/", "layout");
  }
  return { ok: true, changed };
}
