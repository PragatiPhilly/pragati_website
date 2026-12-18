"use server";

import { saveSettingChanges, type SaveResult } from "@/lib/admin/settings-save";
import { SWITCH_KEYS } from "@/lib/admin/switchboard";

/** One switch on the switchboard. Super admins only; logged like any setting. */
export async function flipSwitchAction(key: string, shown: string): Promise<SaveResult> {
  return saveSettingChanges({ [key]: shown }, "switchboard", SWITCH_KEYS);
}
