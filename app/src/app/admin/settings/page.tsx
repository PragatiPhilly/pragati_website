import Link from "next/link";
import { getAllConfig } from "@/lib/system-config";
import { getSession } from "@/lib/auth/session";
import { requireSectionAccess } from "@/lib/auth/access";
import { SETTINGS, SETTING_SECTIONS, shownValue } from "@/config/settings-catalog";
import SettingsEditor from "@/components/admin/shell/SettingsEditor";
import Icon from "@/components/admin/Icon";
import { saveSettingsPageAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireSectionAccess("settings");
  const [session, config] = await Promise.all([getSession(), getAllConfig()]);
  const sections = SETTING_SECTIONS.filter((s) => s.page === "settings");
  const defs = SETTINGS.filter((d) => sections.some((s) => s.key === d.section));
  const values = Object.fromEntries(defs.map((d) => [d.key, shownValue(d, config[d.key])]));

  return (
    <div>
      <div className="a-head">
        <div>
          <h1 className="a-h1">Settings</h1>
          <p className="a-sub">
            Rules for the whole year. Each event's dates, passes and homepage box are on its page in the <Link href="/admin/events">Calendar</Link>; the look, banner and thank-you card are under <Link href="/admin/website">Website</Link>.
          </p>
        </div>
      </div>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "flex-start" }}>
        <nav aria-label="Settings sections" className="a-setnav" style={{ flex: "0 1 210px", position: "sticky", top: 84, display: "flex", flexDirection: "column", gap: 2 }}>
          {sections.map((s) => (
            <a key={s.key} href={`#sec-${s.key}`} className="a-setnav-a">{s.title}</a>
          ))}
          <Link href="/admin/roles" className="a-setnav-a">Team and access <Icon name="chevron" size={16} /></Link>
          <Link href="/admin/audit" className="a-setnav-a">Activity log <Icon name="chevron" size={16} /></Link>
          <Link href="/admin/website" className="a-setnav-a">Homepage and look <Icon name="chevron" size={16} /></Link>
        </nav>
        <div style={{ flex: "1 1 560px", minWidth: 0 }}>
          <SettingsEditor sections={sections} defs={defs} values={values} readOnly={session?.role !== "super_admin"} save={saveSettingsPageAction} searchable />
        </div>
      </div>
    </div>
  );
}
