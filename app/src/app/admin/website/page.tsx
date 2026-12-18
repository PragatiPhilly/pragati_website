import Link from "next/link";
import { getAllConfig } from "@/lib/system-config";
import { getSession } from "@/lib/auth/session";
import { requireSectionAccess } from "@/lib/auth/access";
import { getActiveEvent } from "@/lib/queries/events";
import { getEventPage, getSiteSections } from "@/lib/event-page/server";
import { EVENT_PARTS, SITE_SECTIONS, hasContent } from "@/lib/event-page/model";
import { fmtTime } from "@/lib/pujo-schedule/model";
import { sectionsForRole } from "@/lib/auth/access";
import { featuredEventId } from "./event/featured";
import { getEventById } from "@/lib/queries/events";
import { EventParts, SiteSections, type PartRow } from "./SectionSwitches";
import { getHomeBox } from "@/lib/home-box-server";
import { SETTINGS, SETTING_SECTIONS, describeValue, settingByKey, shownValue, type SettingSectionKey } from "@/config/settings-catalog";
import SettingsEditor from "@/components/admin/shell/SettingsEditor";
import Icon from "@/components/admin/Icon";
import LookPanel from "../settings/LookPanel";
import { saveWebsiteAction } from "./actions";
import type { IconName } from "@/lib/auth/sections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Homepage and look" };

type Part = "look" | "banner" | "box" | "sections" | "caterer" | "thanks" | "donate";
const PARTS: { key: Part; n: number; title: string; icon: IconName }[] = [
  { key: "look", n: 1, title: "The look of the whole site", icon: "website" },
  { key: "banner", n: 2, title: "Announcement banner", icon: "megaphone" },
  { key: "box", n: 3, title: "Box under the picture", icon: "clock" },
  { key: "sections", n: 4, title: "Sections of the page", icon: "book" },
  { key: "caterer", n: 5, title: "Caterer", icon: "bowl" },
  { key: "thanks", n: 6, title: "Thank-you card", icon: "gift" },
  { key: "donate", n: 7, title: "Donate page", icon: "gift" },
];

/** The order every look follows (spec/23). */
const ORDER = ["The opening picture, with the countdown and Register", "Schedule", "Programme", "Food", "About Pragati", "Register", "Events", "People", "Magazine", "Verse", "Membership", "Donate"];

/**
 * The Website desk (spec/22-admin.md): point at the part of the homepage to
 * change. The settings themselves are the same ones the old Settings page had.
 */
export default async function WebsiteDeskPage({ searchParams }: { searchParams: Promise<{ part?: string }> }) {
  await requireSectionAccess("website");
  const { part: asked } = await searchParams;
  const part: Part = (PARTS.find((p) => p.key === asked)?.key ?? "sections") as Part;
  const [session, cfg, active, sections, featuredId] = await Promise.all([getSession(), getAllConfig(), getActiveEvent(), getSiteSections(), featuredEventId()]);
  const readOnly = session?.role !== "super_admin";
  const canEditEvent = !!session && (await sectionsForRole(session.role)).includes("pujo_schedule");
  const box = active ? await getHomeBox(active.id) : null;
  const featured = featuredId ? await getEventById(featuredId) : null;
  const page = await getEventPage(featured?.id);
  const partRows: PartRow[] = EVENT_PARTS.map((p) => {
    const filled = hasContent[p.key](page[p.key] as never);
    const on = p.key === "schedule" ? page.schedule.enabled : page[p.key].on;
    const summary =
      p.key === "schedule"
        ? `${page.schedule.days.length} ${page.schedule.days.length === 1 ? "day" : "days"}, ${page.schedule.days.reduce((n, d) => n + d.rites.length, 0)} timings`
        : p.key === "programme"
          ? [page.programme.items.length ? `${page.programme.items.length} ${page.programme.items.length === 1 ? "item" : "items"}` : "", page.programme.posters ? "concert posters" : ""].filter(Boolean).join(", ")
          : `${page.food.meals.length} ${page.food.meals.length === 1 ? "meal" : "meals"}: ${page.food.meals.map((m) => `${m.label}${m.time ? ` ${fmtTime(m.time)}` : ""}`).join(", ")}`;
    return { key: p.key, label: p.label, about: p.about, on: on && filled, filled, summary };
  });
  const onCount = partRows.filter((r) => r.on).length;

  const state: Record<Part, string> = {
    look: "",
    banner: describeValue(settingByKey("home_banner_enabled")!, cfg.home_banner_enabled) === "On" ? "Showing" : "Off",
    box: active ? (box?.mode === "numbers" ? "Last festival's numbers" : "Countdown") : "No current event",
    sections: `${onCount} of 3 for the event, ${SITE_SECTIONS.filter((x) => sections[x.key]).length} of ${SITE_SECTIONS.length} others`,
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
            {spot("sections", { minHeight: 120 })}
            {spot("caterer", { minHeight: 44 })}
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
          {part === "sections" && (
            <>
              <section className="a-card" aria-labelledby="ws-ev">
                <div className="a-card-h">
                  <div style={{ minWidth: 0 }}>
                    <h2 className="a-h3" id="ws-ev">{featured ? `${featured.name}’s own sections` : "The event’s own sections"}</h2>
                    <p className="a-sm" style={{ margin: "2px 0 0" }}>
                      Every event has these three, and every look draws them in its own style. They show while the event is {featured && active?.id === featured.id ? "current" : "next on the calendar"}.
                    </p>
                  </div>
                  {canEditEvent && <Link className="a-btn sm quiet" href="/admin/website/event">Another event</Link>}
                </div>
                {featured ? (
                  <EventParts eventId={featured.id} eventName={featured.name} rows={partRows} canEdit={canEditEvent} />
                ) : (
                  <p className="a-pad a-sub" style={{ margin: 0 }}>Nothing on the calendar yet.</p>
                )}
              </section>
              <section className="a-card" aria-labelledby="ws-all">
                <div className="a-card-h">
                  <div>
                    <h2 className="a-h3" id="ws-all">On every page</h2>
                    <p className="a-sm" style={{ margin: "2px 0 0" }}>The same switches for every look. Each change shows on the website at once.</p>
                  </div>
                </div>
                <SiteSections list={SITE_SECTIONS.map((x) => ({ key: x.key, label: x.label, about: x.about }))} values={sections} canEdit={!readOnly} looks={{ verse: "Each look has its own line" }} />
              </section>
              <details className="a-card a-behind">
                <summary>
                  <Icon name="book" size={18} />
                  <b>The order on the page</b>
                  <span className="a-sm">The same in every look</span>
                  <Icon name="chevron" size={18} />
                </summary>
                <ol className="a-pad a-order">
                  {ORDER.map((o) => <li key={o}>{o}</li>)}
                </ol>
              </details>
            </>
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
