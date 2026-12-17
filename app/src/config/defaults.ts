/**
 * Default values for the `system_config` table, seeded on first run.
 * Every one of these is editable at runtime from Admin → Settings —
 * no redeploy needed. Spec: 03-data-model.md § system_config.
 */
import { DEFAULT_PUJO_SCHEDULE } from "../lib/pujo-schedule/model";

export const systemConfigDefaults: Record<string, unknown> = {
  org_name: "Pragati — Bengali Association of Greater Philadelphia",
  org_address: "127 Lotus Lane, Malvern, PA 19355",
  contact_email: "pragati.management@gmail.com",

  membership_annual_price_cents: 3500,
  member_discount_percent: 30,
  member_discount_mode: "per_adult", // per_adult | whole_family
  adult_age: 18,

  // ── membership ↔ registration coupling (the backdoor)
  //    honor  = trust "I'm already a member" claims at registration; give member
  //             pricing, save a member record, NO database/sign-in check.
  //    verify = require a real account / DB match (incl. multi-email lookup).
  //    This event runs on honor; flip to "verify" in Admin → Settings later.
  member_mode: "honor",

  active_event_slug: "durga-pujo-2026",

  // ── website look (spec/21-year-round-worlds.md): auto = wear the current
  //    event's look, or the year-round one when none is current. A look's name
  //    (durga | kali | saraswati | boishakh | yearround) pins it. Admin →
  //    Settings → Website look. Staff screens stay light.
  site_theme: "auto",

  // ── donations framing: generic | pujo (Pujo Sponsorship). Flip to "generic"
  //    after the festival to restore year-round giving + in-honor/in-memory.
  donation_mode: "pujo",

  // ── Zelle (TEST: Sayantan's email; switch to org email in Admin → Settings)
  zelle_recipient_email: "sayantankundu93@gmail.com",
  zelle_recipient_display_name: "Pragati",
  zelle_verification_sla_hours: 24,
  zelle_reservation_hours: 48,
  // Retired 2026-08-27. Card checkouts no longer expire and nothing cancels
  // them automatically — kept only so older saved configs still parse.
  square_reservation_minutes: 0,

  system_email_from: "sayantankundu93@gmail.com", // TEST override; org email later
  system_email_reply_to: "sayantankundu93@gmail.com",
  treasurer_notification_email: "sayantankundu93@gmail.com",
  admin_alert_email: "sayantankundu93@gmail.com", // deletion & security alerts

  refund_cutoff_days: 0,

  // ── emergency kill-switches (flip in Admin → Settings, no redeploy)
  registration_paused: "no", // yes = stop new registrations site-wide
  registration_pause_message:
    "Online registration is briefly paused — please check back in a little while.",
  payments_square_enabled: "yes", // no = hide/refuse card payments (e.g. Square outage)
  payments_zelle_enabled: "no", // yes = also offer Zelle (card is always available); off by default
  // Card processing fee passed on to the buyer (lib/payments/card-fee.ts).
  // Off since Kali Pujo 2026 (EC decision) — turn on again in Settings, no code change.
  card_fee_enabled: "no",
  card_fee_percent: 3,

  // ── Zelle alert frequency: at most one treasurer alert email per this many
  //    minutes; claims arriving in between are batched into one digest.
  zelle_alert_minutes: 5,

  // ── email sending budget (per rolling 24h — protects free-tier limits;
  //    Brevo free = 300/day, so 280 leaves headroom. Critical mail like
  //    tickets always sends; see src/lib/email/index.ts)
  email_daily_budget: 280,

  // ── daily registration backup (CSV email — see src/lib/backup.ts)
  backup_email: "pragati.management@gmail.com",
  // ── nightly Pujo-day summary to the EC (lib/reports/day-summary.ts):
  //    comma-separated; blank = the backup address above. "no" turns it off.
  ec_summary_emails: "",
  ec_summary_enabled: "yes",
  backup_enabled: "yes", // yes | no


  // ── food-scan color codes (shown full-screen at the serving line)
  food_color_veg: "#3E7C3A", // green
  food_color_non_veg: "#B3402A", // red-brown
  food_color_kid: "#2B6CB0", // blue — kid non-veg (and older "kid" plates)
  food_color_kid_veg: "#7B4FA8", // purple — kid veg

  // ── plates (Admin → Food line). See spec/18-food-line-and-party-scan.md
  adult_meal_min_age: 12, // a youth this age or older may pick an adult plate (same price)
  food_require_gate_checkin: "no", // "yes" = the food line refuses people not checked in at the gate today

  magazine_purchase_note:
    "Magazines are sold at the Pujo event counter — not available online.",

  // Day-of kiosk (the old public ?mode=dayof screen — retired in favour of the
  // staffed walk-in desk at /admin/desk; kept so older saved configs parse)
  dayof_enabled: true,
  dayof_idle_reset_seconds: 90,

  // ── walk-in desk (Admin → Walk-in desk). Staff only, never public.
  desk_station_default: "desk-1",
  // How much a VOLUNTEER may let someone in owing before an admin has to
  // approve it. Above this the tender screen asks for an admin.
  desk_volunteer_balance_cap_cents: 5000,
  // Money the desk took that has not reached the org account within this many
  // days raises a custody_overdue reconciliation finding, naming the holder.
  desk_custody_overdue_days: 7,
  // Card at the desk: add the 3% surcharge by default (still a per-tender choice).
  desk_card_fee_default: "yes",

  // ── home hero announcement banner (animated; Admin → Settings)
  home_banner_enabled: "yes", // yes = show the animated banner in the home hero
  home_banner_style: "aurora", // aurora | alpona | toran (three animated designs)
  home_banner_reveal: "yes", // yes = pandal curtains part to reveal it, once per visit
  home_banner_text: "Register soon — Early Bird pricing ends September 5.",
  // Blank by default: the hero already has a big Register button, so the banner
  // stays an announcement (the whole strip is clickable). Fill this in to add a
  // second, explicit button.
  home_banner_cta_label: "",
  home_banner_href: "/register",
  home_banner_deadline: "2026-09-05", // optional YYYY-MM-DD → live "N days left" chip (blank to hide)

  // ── caterer signboard over the homepage Pujo menu (Admin → Settings).
  //    The logo is picked in Admin → Photos ("Caterer logo"); until one is
  //    ticked, the bundled /brand/caterer-logo.jpg is shown.
  caterer_enabled: "yes", // yes = hang the caterer's signboard over the menu
  caterer_name: "Taste of Bengal",
  caterer_url: "", // optional website — the signboard becomes a link when set

  // ── after the event: thank-you mode (spec/16-post-event-mode.md).
  //    auto = switches on by itself once the active event's end time passes and
  //    off again when a new, unfinished event is made active. on | off force it.
  post_event_mode: "auto",
  // Blank title = "<event name> — thank you!"; blank Bengali = "<বাংলা নাম> সুসম্পন্ন".
  recap_title: "",
  recap_title_bn: "",
  recap_message:
    "Three days of dhaak, bhog, anjali and music — thank you to every family, volunteer, sponsor and artist who made Pragati feel like home. See you at the next celebration!",
  // Starting numbers from the database (2026-10-19): online + comp + desk tickets.
  // Walk-ins taken on the paper coupon desk are not in the database — replace the
  // second number with the EC's official attendance if there is one.
  recap_stat_1_value: "3",
  recap_stat_1_label: "Days of Pujo",
  recap_stat_2_value: "650+",
  recap_stat_2_label: "Passes issued",
  recap_stat_3_value: "160+",
  recap_stat_3_label: "Families booked online",
  recap_stat_4_value: "2",
  recap_stat_4_label: "Concert nights",
  recap_cta_label: "", // optional button on the thank-you band (e.g. "See the photos")
  recap_cta_href: "",

  // ── Pujo schedule (Pujo Nirghonto) — the terracotta wall on the homepage.
  //    Admin → Content → Pujo schedule edits it; until then the committee's
  //    2026 flyer timings (and the bundled flyer image) are shown.
  //    Spec: spec/15-pujo-schedule.md
  pujo_schedule: DEFAULT_PUJO_SCHEDULE,
};
