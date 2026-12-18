/**
 * Every setting the admin can change, described once (spec/22-admin.md).
 *
 * The Settings page, the Website desk, the switchboard and the search box all
 * read this list, so a setting is labelled, explained and validated the same way
 * wherever it shows. The STORED values are exactly what they always were
 * ("yes"/"no" strings, numbers, cents): only how they are shown changed.
 * tests/settings-catalog.test.ts checks that no setting the old Settings page
 * offered is missing here and that every stored type matches the defaults.
 *
 * Client-safe: no imports from lib/, no database.
 */

export type SettingKind =
  | "switch" // stored "yes" | "no"
  | "choice" // stored one of options
  | "money" // stored whole cents, shown in dollars
  | "number" // stored a number
  | "text"
  | "longtext"
  | "email"
  | "emails" // comma-separated email addresses, may be empty
  | "date"; // stored "YYYY-MM-DD" or ""

export type SettingSectionKey =
  | "payments" | "zelle" | "membership" | "registration" | "desk" | "email" | "organization"
  | "look" | "banner" | "thanks" | "caterer" | "donate";

export type SettingDef = {
  key: string;
  label: string;
  help?: string;
  kind: SettingKind;
  section: SettingSectionKey;
  options?: [string, string][];
  unit?: string;
  min?: number;
  max?: number;
  placeholder?: string;
  /** Words for the two states of a switch (default On / Off). */
  on?: string;
  off?: string;
  /** The switch shows ON while the stored value is "no" (registration_paused). */
  invert?: boolean;
  /** Who notices a change. */
  who?: "visitors" | "buyers" | "staff" | "emails";
  /** Only used while another switch is on; shown, but greyed, while it is off. */
  needs?: string;
  /** Other words people use, for search. */
  words?: string;
};

export type SettingSection = {
  key: SettingSectionKey;
  title: string;
  about: string;
  page: "settings" | "website";
  /** It could only be changed in the database before. */
  isNew?: boolean;
};

export const SETTING_SECTIONS: SettingSection[] = [
  { key: "payments", title: "Payments", about: "How people can pay, everywhere on the site and at the walk-in desk", page: "settings" },
  { key: "zelle", title: "Zelle details", about: "Used only while Zelle is on", page: "settings" },
  { key: "membership", title: "Membership", about: "The yearly price and how member prices work", page: "settings" },
  { key: "registration", title: "Registration", about: "Stop or allow every new online booking at once", page: "settings" },
  { key: "desk", title: "Walk-in desk", about: "Rules the desk follows on event day", page: "settings", isNew: true },
  { key: "email", title: "Email and alerts", about: "Where emails come from, who gets alerts, backups", page: "settings" },
  { key: "organization", title: "Organization", about: "Name, address and public contact email", page: "settings" },
  { key: "look", title: "The look of the whole site", about: "Follows the current event unless you pin one", page: "website" },
  { key: "banner", title: "Announcement banner", about: "The strip at the top of the homepage", page: "website" },
  { key: "thanks", title: "Thank-you card", about: "Shown instead of Register after an event", page: "website" },
  { key: "caterer", title: "Menu and caterer", about: "The caterer's signboard over the Pujo menu", page: "website" },
  { key: "donate", title: "Donate page", about: "How the Donate page asks", page: "website" },
];

const YN = "switch" as const;

export const SETTINGS: SettingDef[] = [
  // ── Payments
  { key: "payments_square_enabled", label: "Card payments (Square)", help: "Tickets, donations and membership can be paid by card. Turn off only if Square is down.", kind: YN, section: "payments", who: "buyers", words: "square card credit" },
  { key: "payments_zelle_enabled", label: "Zelle", help: "Lets people pay by bank transfer as well as by card. The treasurer confirms each one.", kind: YN, section: "payments", who: "buyers", words: "zelle bank transfer" },
  { key: "card_fee_enabled", label: "Card processing fee", help: "Adds the fee to card payments online and at the walk-in desk. Off since Kali Pujo 2026, by EC decision.", kind: YN, section: "payments", who: "buyers", words: "surcharge processing fee 3%" },
  { key: "card_fee_percent", label: "Fee amount", help: "Added to each card payment, as a share of the total", kind: "number", unit: "%", min: 0, max: 10, section: "payments", needs: "card_fee_enabled", words: "surcharge percent" },
  // ── Zelle details
  { key: "zelle_recipient_email", label: "Send Zelle money to", help: "The email registered with Zelle at the bank", kind: "email", section: "zelle", needs: "payments_zelle_enabled", who: "buyers", words: "zelle recipient email" },
  { key: "zelle_recipient_display_name", label: "Name people see in their bank app", kind: "text", section: "zelle", needs: "payments_zelle_enabled", who: "buyers" },
  { key: "zelle_verification_sla_hours", label: "We check each Zelle payment within", help: "Promised on the payment page", kind: "number", unit: "hours", min: 1, max: 336, section: "zelle", needs: "payments_zelle_enabled", words: "sla verify" },
  { key: "zelle_reservation_hours", label: "Keep their places for", help: "After they say they have sent the money", kind: "number", unit: "hours", min: 1, max: 336, section: "zelle", needs: "payments_zelle_enabled", words: "hold reservation" },
  // ── Membership
  { key: "membership_annual_price_cents", label: "Yearly membership", help: "Charged when someone joins or renews", kind: "money", min: 0, section: "membership", who: "buyers", words: "membership price dues cost" },
  { key: "member_discount_mode", label: "Member prices apply to", kind: "choice", options: [["per_adult", "Each adult who is a member"], ["whole_family", "The whole family on the booking"]], section: "membership", who: "buyers", words: "discount family" },
  { key: "member_mode", label: "When someone says they are a member", help: "While registering for an event", kind: "choice", options: [["honor", "Trust them, no check"], ["verify", "Check it against our member list"]], section: "membership", words: "honor verify member check" },
  // ── Registration
  { key: "registration_paused", label: "Online registration", help: "Pausing stops every new booking at once. It also closes by itself after the current event's last day.", kind: YN, invert: true, on: "Open", off: "Paused", section: "registration", who: "buyers", words: "pause stop registration bookings kill switch" },
  { key: "registration_pause_message", label: "Message shown while paused", kind: "longtext", section: "registration", who: "buyers", words: "pause message" },
  // ── Walk-in desk (could only be changed in the database before)
  { key: "desk_volunteer_balance_cap_cents", label: "A volunteer can let a family owe up to", help: "Above this, an admin has to approve", kind: "money", min: 0, section: "desk", who: "staff", words: "owe balance cap volunteer limit" },
  { key: "desk_custody_overdue_days", label: "Flag cash and cheques not banked after", help: "Shows in Money, To the bank, with who is holding it", kind: "number", unit: "days", min: 1, max: 60, section: "desk", who: "staff", words: "custody overdue bank deposit" },
  { key: "desk_card_fee_default", label: "Card fee ticked by default at the desk", help: "The volunteer can still untick it each time", kind: YN, section: "desk", who: "staff", words: "desk card fee" },
  // ── Email and alerts
  { key: "system_email_from", label: "Emails come from", kind: "email", section: "email", who: "emails", words: "sender from address" },
  { key: "system_email_reply_to", label: "Replies go to", kind: "email", section: "email", who: "emails", words: "reply to" },
  { key: "treasurer_notification_email", label: "Money alerts go to", help: "The treasurer", kind: "email", section: "email", who: "staff", words: "treasurer alerts" },
  { key: "admin_alert_email", label: "Deletion and security alerts go to", kind: "email", section: "email", who: "staff", words: "security deletion alerts" },
  { key: "zelle_alert_minutes", label: "Zelle alerts, at most one every", help: "Several claims in between come as one email", kind: "number", unit: "minutes", min: 1, max: 1440, section: "email", who: "staff", words: "zelle digest frequency" },
  { key: "email_daily_budget", label: "Most emails a day", help: "Keeps us inside the free plan. Tickets always send.", kind: "number", unit: "a day", min: 10, max: 100000, section: "email", words: "budget limit brevo quota" },
  { key: "backup_enabled", label: "Nightly backup of registrations", help: "A spreadsheet by email every night", kind: YN, section: "email", who: "staff", words: "backup csv nightly" },
  { key: "backup_email", label: "The backup goes to", kind: "email", section: "email", who: "staff", words: "backup email" },
  { key: "ec_summary_enabled", label: "Nightly summary on Pujo days", help: "A short report of the day to the EC", kind: YN, section: "email", who: "staff", words: "ec summary report nightly" },
  { key: "ec_summary_emails", label: "The summary goes to", help: "Separate addresses with commas. Empty: the backup address.", kind: "emails", section: "email", who: "staff", needs: "ec_summary_enabled", placeholder: "Empty: the backup address", words: "ec summary recipients" },
  // ── Organization
  { key: "org_name", label: "Name", kind: "text", section: "organization", who: "visitors", words: "organization name" },
  { key: "org_address", label: "Address", kind: "text", section: "organization", who: "visitors", words: "address" },
  { key: "contact_email", label: "Public contact email", kind: "email", section: "organization", who: "visitors", words: "contact email" },

  // ── Website: announcement banner
  { key: "home_banner_enabled", label: "Show the banner", kind: YN, section: "banner", who: "visitors", words: "banner announcement" },
  { key: "home_banner_text", label: "Message", kind: "text", section: "banner", who: "visitors", placeholder: "Register soon: early bird prices end September 5", words: "banner text" },
  { key: "home_banner_style", label: "Design", help: "Durga and Kali looks. The other looks have their own.", kind: "choice", options: [["aurora", "Aurora: a glowing marigold ring"], ["alpona", "Alpona: draws itself, with a garland"], ["toran", "Toran: red panel, hanging marigolds"]], section: "banner", who: "visitors", words: "banner style aurora alpona toran" },
  { key: "home_banner_reveal", label: "Pandal curtains open to show it", help: "Once per visit", kind: YN, section: "banner", who: "visitors", words: "curtain reveal" },
  { key: "home_banner_cta_label", label: "Button words", help: "Leave empty for no button. The whole strip is clickable anyway.", kind: "text", section: "banner", who: "visitors", placeholder: "No button", words: "banner button" },
  { key: "home_banner_href", label: "Banner goes to", kind: "text", section: "banner", who: "visitors", placeholder: "/register", words: "banner link" },
  { key: "home_banner_deadline", label: "Count down to", help: "Shows “N days left”. The banner hides itself after this day.", kind: "date", section: "banner", who: "visitors", words: "banner deadline countdown early bird" },
  // ── Website: thank-you card
  { key: "post_event_mode", label: "Show the thank-you card", kind: "choice", options: [["auto", "By itself, after the current event's end"], ["on", "Now"], ["off", "Never"]], section: "thanks", who: "visitors", words: "thank you recap after event post event mode" },
  { key: "recap_title", label: "Title", help: "Empty: “<event name>, thank you!”", kind: "text", section: "thanks", who: "visitors", words: "recap title" },
  { key: "recap_title_bn", label: "Bengali line", help: "Empty: “<Bengali event name> সুসম্পন্ন”", kind: "text", section: "thanks", who: "visitors", words: "recap bengali" },
  { key: "recap_message", label: "Thank-you message", kind: "longtext", section: "thanks", who: "visitors", words: "recap message" },
  { key: "recap_stat_1_value", label: "Number 1", kind: "text", section: "thanks", who: "visitors", placeholder: "e.g. 3 or 650+", words: "recap numbers stats" },
  { key: "recap_stat_1_label", label: "What number 1 counts", kind: "text", section: "thanks", who: "visitors", words: "recap numbers stats" },
  { key: "recap_stat_2_value", label: "Number 2", kind: "text", section: "thanks", who: "visitors", words: "recap numbers stats" },
  { key: "recap_stat_2_label", label: "What number 2 counts", kind: "text", section: "thanks", who: "visitors", words: "recap numbers stats" },
  { key: "recap_stat_3_value", label: "Number 3", kind: "text", section: "thanks", who: "visitors", words: "recap numbers stats" },
  { key: "recap_stat_3_label", label: "What number 3 counts", kind: "text", section: "thanks", who: "visitors", words: "recap numbers stats" },
  { key: "recap_stat_4_value", label: "Number 4", kind: "text", section: "thanks", who: "visitors", words: "recap numbers stats" },
  { key: "recap_stat_4_label", label: "What number 4 counts", kind: "text", section: "thanks", who: "visitors", words: "recap numbers stats" },
  { key: "recap_cta_label", label: "Button words", help: "Optional, such as See the photos", kind: "text", section: "thanks", who: "visitors", words: "recap button" },
  { key: "recap_cta_href", label: "Button goes to", kind: "text", section: "thanks", who: "visitors", placeholder: "/gallery", words: "recap link" },
  // ── Website: menu and caterer
  { key: "caterer_enabled", label: "Use a caterer's signboard", help: "Then each event's Food can show it. The logo comes from Photos (tick “Caterer logo”)", kind: YN, section: "caterer", who: "visitors", words: "caterer menu food logo" },
  { key: "caterer_name", label: "Caterer name", help: "Read aloud by screen readers", kind: "text", section: "caterer", who: "visitors", words: "caterer" },
  { key: "caterer_url", label: "Caterer website", help: "Optional. Makes the signboard a link.", kind: "text", section: "caterer", who: "visitors", placeholder: "https://", words: "caterer website" },
  // ── Website: Donate page
  { key: "donation_mode", label: "How the Donate page asks", help: "Also changes the menu label and the donation step when registering", kind: "choice", options: [["generic", "Donate: year-round giving, in honour or in memory of someone"], ["pujo", "Pujo sponsorship: donors choose bhog, dakshina, alpona…"]], section: "donate", who: "visitors", words: "donation sponsorship donate wording" },
];

/** Settings edited on another page, listed so search can still find them. */
export const SETTINGS_ELSEWHERE: { label: string; where: string; href: string; words: string }[] = [
  { label: "The look of the whole site", where: "Website, Homepage and look", href: "/admin/website?part=look", words: "look theme planet lotus river durga kali pin preview" },
  { label: "Box under the opening picture", where: "Calendar, each event", href: "/admin/events", words: "homepage box countdown numbers" },
  { label: "Adult plate from age", where: "Event day, Food line", href: "/admin/food", words: "adult meal age plate teen" },
  { label: "Only serve people checked in at the door", where: "Event day, Food line", href: "/admin/food", words: "gate check in food rule" },
  { label: "Plate colours on the serving screen", where: "Event day, Scan setup", href: "/admin/scans", words: "food colour color veg non-veg kid" },
  { label: "Meal and snack windows", where: "Event day, Scan setup", href: "/admin/scans", words: "breakfast lunch dinner snacks windows scan sessions" },
  { label: "An event's schedule and flyer", where: "Website, Schedule, programme and food", href: "/admin/website/event?tab=schedule", words: "schedule timings rituals flyer nirghonto pujo" },
  { label: "An event's programme", where: "Website, Schedule, programme and food", href: "/admin/website/event?tab=programme", words: "programme program stage cultural concert posters perform games" },
  { label: "An event's food and menu", where: "Website, Schedule, programme and food", href: "/admin/website/event?tab=food", words: "food menu bhog lunch dinner dishes thali veg kids" },
  { label: "Sections on every page", where: "Website, Sections of the page", href: "/admin/website?part=sections", words: "sections about events people magazine verse membership donate hide show homepage" },
  { label: "Who can open which part of the admin", where: "Settings, Team and access", href: "/admin/roles", words: "roles access volunteer admin" },
];

export const settingByKey = (key: string) => SETTINGS.find((s) => s.key === key);

/** Where a setting is changed. */
export function settingHref(def: SettingDef): string {
  const sec = SETTING_SECTIONS.find((s) => s.key === def.section)!;
  return sec.page === "website" ? `/admin/website?part=${def.section}#${def.key}` : `/admin/settings#${def.key}`;
}

// ── shown ↔ stored ─────────────────────────────────────────────────────────

/** The value a form shows, from what is stored. */
export function shownValue(def: SettingDef, stored: unknown): string {
  if (def.kind === "switch") {
    const yes = String(stored ?? "").toLowerCase() === "yes" || stored === true;
    return (def.invert ? !yes : yes) ? "on" : "off";
  }
  if (def.kind === "money") {
    const c = Number(stored);
    return Number.isFinite(c) ? (c / 100).toFixed(2) : "";
  }
  return stored === null || stored === undefined ? "" : String(stored);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * What to store for a value typed in the form, or an error in plain words.
 * Types match the code defaults: "yes"/"no" strings, numbers, cents.
 */
export function storedValue(def: SettingDef, shown: string): { ok: true; value: unknown } | { ok: false; error: string } {
  const v = String(shown ?? "").trim();
  switch (def.kind) {
    case "switch": {
      const on = v === "on";
      return { ok: true, value: (def.invert ? !on : on) ? "yes" : "no" };
    }
    case "choice": {
      if (!def.options?.some(([o]) => o === v)) return { ok: false, error: `${def.label}: pick one of the choices.` };
      return { ok: true, value: v };
    }
    case "money": {
      const n = Number(v.replace(/[$,\s]/g, ""));
      if (!v || !Number.isFinite(n) || n < (def.min ?? 0)) return { ok: false, error: `${def.label}: type an amount in dollars, like 35.00.` };
      return { ok: true, value: Math.round(n * 100) };
    }
    case "number": {
      const n = Number(v);
      if (!v || !Number.isFinite(n)) return { ok: false, error: `${def.label}: type a number.` };
      if (def.min !== undefined && n < def.min) return { ok: false, error: `${def.label}: at least ${def.min}.` };
      if (def.max !== undefined && n > def.max) return { ok: false, error: `${def.label}: at most ${def.max}.` };
      return { ok: true, value: n };
    }
    case "email": {
      if (v && !EMAIL.test(v)) return { ok: false, error: `${def.label}: that doesn't look like an email address.` };
      return { ok: true, value: v };
    }
    case "emails": {
      const list = v.split(",").map((x) => x.trim()).filter(Boolean);
      const bad = list.find((x) => !EMAIL.test(x));
      if (bad) return { ok: false, error: `${def.label}: “${bad}” doesn't look like an email address.` };
      return { ok: true, value: list.join(", ") };
    }
    case "date": {
      if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return { ok: false, error: `${def.label}: pick a date.` };
      return { ok: true, value: v };
    }
    default:
      return { ok: true, value: v };
  }
}

/** "On" / "Paused" / "$35.00" / "24 hours": a setting's value in a few words. */
export function describeValue(def: SettingDef, stored: unknown): string {
  const s = shownValue(def, stored);
  if (def.kind === "switch") return s === "on" ? def.on ?? "On" : def.off ?? "Off";
  if (def.kind === "money") return s ? `$${s}` : "Not set";
  if (def.kind === "choice") return def.options?.find(([o]) => o === s)?.[1].split(":")[0] ?? (s || "Not set");
  if (def.kind === "number") return s ? `${s}${def.unit ? (def.unit === "%" ? "%" : ` ${def.unit}`) : ""}` : "Not set";
  return s || "Not set";
}
