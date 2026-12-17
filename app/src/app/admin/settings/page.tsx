import { getAllConfig } from "@/lib/system-config";
import { getSession } from "@/lib/auth/session";
import SettingsForm from "./SettingsForm";
import { sectionId, type Group } from "./groups";
import LookPanel from "./LookPanel";
import { requireSectionAccess } from "@/lib/auth/access";

export const dynamic = "force-dynamic";

const GROUPS: Group[] = [
  {
    title: "Payments — methods",
    note: "Card (Square) is always available to buyers. Turn Zelle on only when you also want to accept bank transfers — it's off by default. The card processing fee is off (EC decision, Kali Pujo 2026); switch it back on here any time — tickets, donations, membership dues and the walk-in desk all follow. Super-admin only.",
    keys: [
      { key: "payments_square_enabled", label: "Accept card payments (Square)", type: "toggle" },
      { key: "payments_zelle_enabled", label: "Accept Zelle payments", type: "toggle" },
      { key: "card_fee_enabled", label: "Add a card processing fee on card payments (online and at the walk-in desk)", type: "toggle" },
      { key: "card_fee_percent", label: "Card processing fee (%) — used only when the switch above is on", type: "number" },
    ],
  },
  {
    title: "Payments — Zelle",
    note: "Currently pointed at the TEST email. Switch to the org's Zelle-registered email before launch — takes effect immediately, no redeploy.",
    keys: [
      { key: "zelle_recipient_email", label: "Zelle recipient email" },
      { key: "zelle_recipient_display_name", label: "Recipient display name (as buyers see it in their bank app)" },
      { key: "zelle_verification_sla_hours", label: "Verification promise (hours)", type: "number" },
      { key: "zelle_reservation_hours", label: "Seat hold after \"I've sent it\" (hours)", type: "number" },
    ],
  },
  {
    title: "Membership & pricing",
    keys: [
      { key: "membership_annual_price_cents", label: "Annual membership price (cents)", type: "number" },
      { key: "member_discount_mode", label: "Member pricing applies to", options: [["per_adult", "Each adult who is a member"], ["whole_family", "The whole family on the booking"]] },
      { key: "member_mode", label: "When someone says “I’m a member” while registering", options: [["honor", "Trust them, no check"], ["verify", "Check it against our member list"]] },
    ],
  },
  {
    title: "Donations",
    note: "Changes the Donate page, the menu label and the donation step in registration. Ending an event on the Events page offers to switch this back for you.",
    keys: [
      { key: "donation_mode", label: "How giving is described", options: [["generic", "Donate: year-round giving, in honour or in memory of someone"], ["pujo", "Pujo Sponsorship: donors choose bhog, dakshina, alpona…"]] },
    ],
  },
  {
    title: "Registration",
    note: "Pausing stops every new online registration at once and shows the message below instead. Online registration also closes by itself once the active event's end time has passed — remember to un-pause when the next event opens.",
    keys: [
      { key: "registration_paused", label: "Pause online registration", type: "toggle" },
      { key: "registration_pause_message", label: "Message shown while paused" },
    ],
  },
  {
    title: "After the event — thank-you mode",
    note: "The card the homepage shows between an event's last hour and the moment you end it on the Events page. Update the numbers after each event; a blank number hides that box.",
    keys: [
      { key: "post_event_mode", label: "Show the thank-you card", options: [["auto", "By itself, once the current event’s end time passes"], ["on", "Now"], ["off", "Never"]] },
      { key: "recap_title", label: "Title (blank = \"<event name> — thank you!\")" },
      { key: "recap_title_bn", label: "Bengali line (blank = \"<Bengali event name> সুসম্পন্ন\")" },
      { key: "recap_message", label: "Thank-you message" },
      { key: "recap_stat_1_value", label: "Number 1 (e.g. 3 or 650+)" },
      { key: "recap_stat_1_label", label: "Number 1 — what it counts" },
      { key: "recap_stat_2_value", label: "Number 2" },
      { key: "recap_stat_2_label", label: "Number 2 — what it counts" },
      { key: "recap_stat_3_value", label: "Number 3" },
      { key: "recap_stat_3_label", label: "Number 3 — what it counts" },
      { key: "recap_stat_4_value", label: "Number 4" },
      { key: "recap_stat_4_label", label: "Number 4 — what it counts" },
      { key: "recap_cta_label", label: "Button label (optional, e.g. See the photos)" },
      { key: "recap_cta_href", label: "Button link (optional)" },
    ],
  },
  {
    title: "Home banner",
    note: "An animated announcement banner in the top hero of the homepage. Turn it on, set the message, and it appears instantly — no redeploy.",
    keys: [
      { key: "home_banner_enabled", label: "Show the home banner", type: "toggle" },
      { key: "home_banner_style", label: "Banner design (Durga and Kali looks; the other looks have their own)", options: [["aurora", "Aurora: a glowing marigold ring"], ["alpona", "Alpona: draws itself, with a garland"], ["toran", "Toran: red panel, hanging marigolds"]] },
      { key: "home_banner_reveal", label: "Pandal curtain reveal (curtains part to reveal the banner, once per visit)", type: "toggle" },
      { key: "home_banner_text", label: "Banner message" },
      { key: "home_banner_cta_label", label: "Button label (blank = no button)" },
      { key: "home_banner_href", label: "Button link (e.g. /register)" },
      { key: "home_banner_deadline", label: "Deadline date for live countdown (YYYY-MM-DD; blank = no countdown)" },
    ],
  },
  {
    title: "Pujo menu — caterer",
    note: "The caterer's signboard that hangs over the Pujo menu on the homepage. To change the logo, upload it in Admin → Photos and tick \"Caterer logo\" — the newest ticked one is used.",
    keys: [
      { key: "caterer_enabled", label: "Show the caterer's signboard", type: "toggle" },
      { key: "caterer_name", label: "Caterer name (read aloud by screen readers)" },
      { key: "caterer_url", label: "Caterer website (optional — makes the signboard a link)" },
    ],
  },
  {
    title: "Emails",
    note: "In test mode all outbound email is redirected to TEST_EMAIL_OVERRIDE from .env — these become live values in production.",
    keys: [
      { key: "system_email_from", label: "From address" },
      { key: "system_email_reply_to", label: "Reply-to address" },
      { key: "treasurer_notification_email", label: "Treasurer alerts go to" },
      { key: "admin_alert_email", label: "Deletion & security alerts go to" },
      { key: "zelle_alert_minutes", label: "Zelle alert frequency (minutes between alert emails; several claims batch into one digest)", type: "number" },
      { key: "email_daily_budget", label: "Daily email budget (protects the free-tier limit; tickets always send)", type: "number" },
      { key: "backup_email", label: "Nightly backup CSVs go to" },
      { key: "ec_summary_emails", label: "Nightly Pujo-day summary goes to (comma-separated; blank = backup address)" },
      { key: "ec_summary_enabled", label: "Send the nightly Pujo-day summary", type: "toggle" },
    ],
  },
  {
    title: "Organization",
    keys: [
      { key: "org_name", label: "Organization name" },
      { key: "org_address", label: "Address" },
      { key: "contact_email", label: "Public contact email" },
    ],
  },
];

export default async function SettingsPage() {
  await requireSectionAccess("settings");
  const session = await getSession();
  const config = await getAllConfig();
  const isSuper = session?.role === "super_admin";

  return (
    <div className="max-w-3xl">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-black mb-1">Settings</h1>
      <p className="text-sm mb-5" style={{ color: "var(--ink-soft)" }}>
        Changes apply across the site straight away. {!isSuper && "(Read-only: super-admin required to edit.)"}
      </p>
      <nav aria-label="Settings sections" className="mb-6 flex flex-wrap gap-2">
        {[{ title: "Website look", id: "look" }, ...GROUPS.map((g) => ({ title: g.title, id: sectionId(g.title) }))].map((x) => (
          <a key={x.id} href={`#${x.id}`} className="hairline rounded-full px-3.5 py-1.5 text-sm font-semibold hover:opacity-75">{x.title}</a>
        ))}
      </nav>
      <div className="mb-6"><LookPanel setting={String(config.site_theme ?? "auto")} canEdit={isSuper} pujoDonations={config.donation_mode === "pujo"} /></div>
      <SettingsForm groups={GROUPS} values={config} readOnly={!isSuper} />
    </div>
  );
}
