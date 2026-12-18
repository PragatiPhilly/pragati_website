import Link from "next/link";
import { getAllConfig } from "@/lib/system-config";
import { getSession } from "@/lib/auth/session";
import { requireSectionAccess } from "@/lib/auth/access";
import { getActiveEvent } from "@/lib/queries/events";
import { getPujoSchedule } from "@/lib/pujo-schedule/server";
import { scheduleVisible } from "@/lib/pujo-schedule/model";
import { getHomeBox } from "@/lib/home-box-server";
import { SETTINGS, SETTING_SECTIONS, describeValue, settingByKey, shownValue, type SettingSectionKey } from "@/config/settings-catalog";
import SettingsEditor from "@/components/admin/shell/SettingsEditor";
import Icon from "@/components/admin/Icon";
import LookPanel from "../settings/LookPanel";
import { saveWebsiteAction } from "./actions";
import type { IconName } from "@/lib/auth/sections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Homepage and look" };

type Part = "look" | "banner" | "box" | "schedule" | "caterer" | "thanks" | "donate";
const PARTS: { key: Part; n: number; title: string; icon: IconName }[] = [
  { key: "look", n: 1, title: "The look of the whole site", icon: "website" },
  { key: "banner", n: 2, title: "Announcement banner", icon: "megaphone" },
  { key: "box", n: 3, title: "Box under the picture", icon: "clock" },
  { key: "schedule", n: 4, title: "Pujo schedule", icon: "diya" },
  { key: "caterer", n: 5, title: "Menu and caterer", icon: "bowl" },
  { key: "thanks", n: 6, title: "Thank-you card", icon: "gift" },
  { key: "donate", n: 7, title: "Donate page", icon: "gift" },
];

/**
 * The Website desk (spec/22-admin.md): point at the part of the homepage to
 * change. The settings themselves are the same ones the old Settings page had.
 */
export default async function WebsiteDeskPage({ searchParams }: { searchParams: Promise<{ part?: string }> }) {
  await requireSectionAccess("website");
  const { part: asked } = await searchParams;
  const part: Part = (PARTS.find((p) => p.key === asked)?.key ?? "look") as Part;
  const [session, cfg, active, schedule] = await Promise.all([getSession(), getAllConfig(), getActiveEvent(), getPujoSchedule()]);
  const readOnly = session?.role !== "super_admin";
  const now = new Date();
  const box = active ? await getHomeBox(active.id) : null;

  const state: Record<Part, string> = {
    look: "",
    banner: describeValue(settingByKey("home_banner_enabled")!, cfg.home_banner_enabled) === "On" ? "Showing" : "Off",
    box: active ? (box?.mode === "numbers" ? "Last festival's numbers" : "Countdown") : "No current event",
    schedule: scheduleVisible(schedule, now) ? "Showing" : "Hidden",
    caterer: describeValue(settingByKey("caterer_enabled")!, cfg.caterer_enabled) === "On" ? "Shown" : "Hidden",
    thanks: describeValue(settingByKey("post_event_mode")!, cfg.post_event_mode),
    donate: String(cfg.donation_mode) === "pujo" ? "Pujo sponsorship" : "Donate",
  };
  const editor = (sec: SettingSectionKey) => {
    const sections = SETTING_SECTIONS.filter((s) => s.key === sec);
    const defs = SETTINGS.filter((d) => d.section === sec);
    return <SettingsEditor sections={sections} defs={defs} values={Object.fromEntries(defs.map((d) => [d.key, shownValue(d, cfg[d.key])]))} readOnly={readOnly} save={saveWebsiteAction} />;
  };
  const spot = (p: Part, extra?: React.CSSProperties, dark?: boolean) => {
    const it = PARTS.find((x) => x.key === p)!;
    return (
      <Link href={`?part=${p}`} scroll={false} className={`a-spot${dark ? " dark" : ""}`} aria-current={part === p ? "true" : undefined} style={extra}>
        <b>{it.n}</b>
        <span>{it.title}</span>
        {state[p] && <small>{state[p]}</small>}
      </Link>
    );
  };

  return (
    <div>
      <div className="a-head">
        <div>
          <h1 className="a-h1">Homepage and look</h1>
          <p className="a-sub">Point at the part of the homepage you want to change. Changes show on the website as soon as they are saved.</p>
        </div>
        <a className="a-btn" href="/" target="_blank" rel="noopener"><Icon name="external" size={18} />Open the website</a>
      </div>

      <div className="a-row2" style={{ alignItems: "flex-start" }}>
        <section aria-label="The homepage, part by part" className="a-sketch" style={{ flex: "1 1 400px", maxWidth: 520 }}>
          <div className="a-sketch-bar"><span /><span /><em>pragatiphilly.org</em></div>
          <div className="a-sketch-body">
            <div className="a-sketch-hero">
              <p className="a-sketch-nav"><b>Pragati</b><span>Events  About  Donate</span></p>
              {spot("banner", { minHeight: 40 }, true)}
              {spot("look", { minHeight: 130, flexDirection: "column" }, true)}
            </div>
            {spot("box", { width: "82%", alignSelf: "center", marginTop: -44, minHeight: 60, background: "#fff" })}
            <div style={{ display: "flex", gap: 10 }}>
              {spot("schedule", { flex: 1, minHeight: 96 })}
              {spot("caterer", { flex: 1, minHeight: 96 })}
            </div>
            {spot("thanks", { minHeight: 56 })}
            {spot("donate", { minHeight: 44 })}
          </div>
        </section>

        <div style={{ flex: "1 1 520px", minWidth: 0 }} className="a-stack">
          {part === "look" && <LookPanel setting={String(cfg.site_theme ?? "auto")} canEdit={!readOnly} pujoDonations={cfg.donation_mode === "pujo"} />}
          {part === "banner" && editor("banner")}
          {part === "thanks" && editor("thanks")}
          {part === "caterer" && (
            <>
              {editor("caterer")}
              <p className="a-note info"><Icon name="photo" /><span>The caterer's logo is a picture in <Link href="/admin/media">Photos</Link>: upload it and tick “Caterer logo”. The newest ticked one is used.</span></p>
            </>
          )}
          {part === "donate" && editor("donate")}
          {part === "box" && (
            <section className="a-card a-pad a-stack" style={{ gap: 12 }}>
              <h2 className="a-h2">Box under the opening picture</h2>
              <p className="a-sub" style={{ margin: 0 }}>
                Each event has its own box: a countdown to the event, or the last festival's numbers. It is part of the event, so it is set on the event's page.
              </p>
              {active ? (
                <>
                  <p style={{ margin: 0 }}>Now showing for <b>{active.name}</b>: {state.box.toLowerCase()}.</p>
                  <Link className="a-btn pri" href={`/admin/events/${active.id}/edit#box`} style={{ alignSelf: "flex-start" }}>Change {active.name}'s box</Link>
                </>
              ) : (
                <p style={{ margin: 0 }}>No event is current, so the year-round homepage shows its own countdown to the next event on the calendar.</p>
              )}
            </section>
          )}
          {part === "schedule" && (
            <section className="a-card a-pad a-stack" style={{ gap: 12 }}>
              <h2 className="a-h2">Pujo schedule</h2>
              <p className="a-sub" style={{ margin: 0 }}>
                The ritual timings for each Pujo day and the flyer. {scheduleVisible(schedule, now) ? "It is on the homepage now." : "It is not on the homepage now: it shows during the Pujo days set in it."} It has {schedule.days.length} {schedule.days.length === 1 ? "day" : "days"} set up.
              </p>
              <Link className="a-btn pri" href="/admin/pujo-schedule" style={{ alignSelf: "flex-start" }}>Open the Pujo schedule</Link>
            </section>
          )}
          <div className="a-card a-list">
            <Link className="a-set" href="/admin/media" style={{ textDecoration: "none", color: "inherit" }}><Icon name="photo" /><span className="a-what"><b>Photos</b><span>Slideshow, posters, event pictures and the caterer logo</span></span><Icon name="chevron" size={16} /></Link>
            <Link className="a-set" href="/admin/magazines" style={{ textDecoration: "none", color: "inherit" }}><Icon name="book" /><span className="a-what"><b>Magazines</b><span>The yearly magazine, by year</span></span><Icon name="chevron" size={16} /></Link>
          </div>
        </div>
      </div>
    </div>
  );
}
