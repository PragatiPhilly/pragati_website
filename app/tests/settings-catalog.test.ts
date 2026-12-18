import { describe, expect, it } from "vitest";
import { SETTINGS, SETTING_SECTIONS, settingByKey, settingHref, shownValue, storedValue } from "../src/config/settings-catalog";
import { systemConfigDefaults } from "../src/config/defaults";

// Every key the old Settings page let a super admin change (before spec/22).
const OLD_PAGE = "payments_square_enabled payments_zelle_enabled card_fee_enabled card_fee_percent zelle_recipient_email zelle_recipient_display_name zelle_verification_sla_hours zelle_reservation_hours membership_annual_price_cents member_discount_mode member_mode donation_mode registration_paused registration_pause_message post_event_mode recap_title recap_title_bn recap_message recap_stat_1_value recap_stat_1_label recap_stat_2_value recap_stat_2_label recap_stat_3_value recap_stat_3_label recap_stat_4_value recap_stat_4_label recap_cta_label recap_cta_href home_banner_enabled home_banner_style home_banner_reveal home_banner_text home_banner_cta_label home_banner_href home_banner_deadline caterer_enabled caterer_name caterer_url system_email_from system_email_reply_to treasurer_notification_email admin_alert_email zelle_alert_minutes email_daily_budget backup_email ec_summary_emails ec_summary_enabled org_name org_address contact_email".split(" ");

describe("settings catalog (spec/22-admin.md)", () => {
  it("still lets every old setting be changed: nothing was lost in the move", () => {
    for (const key of OLD_PAGE) expect(settingByKey(key), key).toBeTruthy();
  });
  it("puts every setting in a section that exists, once", () => {
    const sections = new Set(SETTING_SECTIONS.map((s) => s.key));
    for (const s of SETTINGS) expect(sections.has(s.section), `${s.key} → ${s.section}`).toBe(true);
    expect(new Set(SETTINGS.map((s) => s.key)).size).toBe(SETTINGS.length);
  });
  it("saves each default back exactly as it is stored today", () => {
    for (const def of SETTINGS) {
      if (!(def.key in systemConfigDefaults)) continue;
      const stored = systemConfigDefaults[def.key];
      const round = storedValue(def, shownValue(def, stored));
      expect(round.ok, def.key).toBe(true);
      if (round.ok) expect(round.value, def.key).toStrictEqual(stored);
    }
  });
  it("keeps switches as yes/no and money as cents", () => {
    const pause = settingByKey("registration_paused")!;
    expect(storedValue(pause, "on")).toEqual({ ok: true, value: "no" }); // open = not paused
    expect(storedValue(pause, "off")).toEqual({ ok: true, value: "yes" });
    const price = settingByKey("membership_annual_price_cents")!;
    expect(shownValue(price, 3500)).toBe("35.00");
    expect(storedValue(price, "40")).toEqual({ ok: true, value: 4000 });
    expect(storedValue(price, "-1").ok).toBe(false);
  });
  it("links each setting to the page it lives on", () => {
    expect(settingHref(settingByKey("payments_zelle_enabled")!)).toBe("/admin/settings#payments_zelle_enabled");
    expect(settingHref(settingByKey("home_banner_text")!)).toMatch(/^\/admin\/website\?part=banner#home_banner_text$/);
  });
});
