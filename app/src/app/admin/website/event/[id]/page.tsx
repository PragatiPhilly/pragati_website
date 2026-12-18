/**
 * Admin → Website → an event's own sections (spec/23): its Schedule, Programme
 * and Food, the same three for every event and every look. Each shows on the
 * homepage (while the event is current or next) and on the event's own page,
 * once it is filled in and switched on.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSectionAccess, sectionsForRole } from "@/lib/auth/access";
import { loadCalendar } from "@/lib/calendar";
import { getEventPages } from "@/lib/event-page/server";
import {
  EVENT_PARTS,
  eventDates,
  foodTemplate,
  hasContent,
  headingFor,
  moveDays,
  programmeTemplate,
  scheduleTemplate,
  type EventPartKey,
} from "@/lib/event-page/model";
import { BUNDLED_FLYER, publicFlyer } from "@/lib/pujo-schedule/model";
import { getPosterImages } from "@/lib/media/queries";
import { getCaterer } from "@/lib/caterer";
import { kindOf, LOOKS } from "@/config/year";
import { kindColours, whenWords } from "@/config/calendar-model";
import { easternYmd } from "@/lib/tz";
import Icon from "@/components/admin/Icon";
import ScheduleEditor, { type AdminFlyer, type StartFrom } from "../../../pujo-schedule/ScheduleEditor";
import ProgrammeEditor from "../ProgrammeEditor";
import FoodEditor from "../FoodEditor";
import EventPicker from "../EventPicker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Schedule, programme and food" };

const TAB_ICON: Record<EventPartKey, "clock" | "stage" | "bowl"> = { schedule: "clock", programme: "stage", food: "bowl" };

export default async function EventSectionsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const session = await requireSectionAccess("pujo_schedule");
  const { id } = await params;
  const { tab: asked } = await searchParams;
  const tab: EventPartKey = (EVENT_PARTS.find((p) => p.key === asked)?.key ?? "schedule") as EventPartKey;
  const { events } = await loadCalendar();
  const e = events.find((x) => x.id === id);
  if (!e) notFound();
  const allowed = new Set(await sectionsForRole(session.role));
  const pages = await getEventPages(events.map((x) => x.id));
  const page = pages.get(e.id)!;
  const kind = kindOf(e.theme);
  const look = LOOKS.find((l) => l.value === kind.look)?.name ?? "Year-round";
  const dates = eventDates(easternYmd(e.startsAt), easternYmd(e.endsAt));
  const now = new Date();
  const c = kindColours(kind.value);

  // Where a section can start from: the usual day for this kind, or another event's.
  const others = events.filter((x) => x.id !== e.id).sort((a, b) => +b.startsAt - +a.startsAt);
  const usual = `The usual ${kind.value === "none" ? "day" : kind.en}`;
  const scheduleStarts: StartFrom[] = [];
  const st = scheduleTemplate(kind.value, dates);
  if (st.length) scheduleStarts.push({ label: usual, days: st.map((d) => ({ date: d.date, en: d.en, bn: d.bn, rites: d.rites.map((r) => ({ t: r.t, end: r.end ?? "", name: r.name, bn: r.bn ?? "", kind: r.kind, note: r.note ?? "" })) })) });
  for (const o of others) {
    const s = pages.get(o.id)?.schedule;
    if (s && hasContent.schedule(s) && scheduleStarts.length < 5)
      scheduleStarts.push({ label: `Copy ${o.name}`, days: moveDays(s.days, dates).map((d) => ({ date: d.date, en: d.en, bn: d.bn, rites: d.rites.map((r) => ({ t: r.t, end: r.end ?? "", name: r.name, bn: r.bn ?? "", kind: r.kind, note: r.note ?? "" })) })) });
  }
  const programmeStarts = [
    ...(programmeTemplate(kind.value).length ? [{ label: usual, items: programmeTemplate(kind.value) }] : []),
    ...others.filter((o) => (pages.get(o.id)?.programme.items.length ?? 0) > 0).slice(0, 4).map((o) => ({ label: `Copy ${o.name}`, items: pages.get(o.id)!.programme.items })),
  ];
  const foodStarts = [
    ...(foodTemplate(kind.value, dates).length ? [{ label: usual, meals: foodTemplate(kind.value, dates) }] : []),
    ...others.filter((o) => hasContent.food(pages.get(o.id)!.food)).slice(0, 4).map((o) => ({ label: `Copy ${o.name}`, meals: moveDays(pages.get(o.id)!.food.meals, dates) })),
  ];

  const s = page.schedule;
  const pub = s.flyer ? publicFlyer({ ...s, showFlyer: true, allowDownload: true }, e.id) : null;
  const flyer: AdminFlyer | null = s.flyer && pub ? { src: pub.src, width: s.flyer.width, height: s.flyer.height, name: s.flyer.name, bytes: s.flyer.bytes, bundled: s.flyer.display === BUNDLED_FLYER.display } : null;
  const state = (k: EventPartKey) => {
    const on = k === "schedule" ? page.schedule.enabled : page[k].on;
    const full = hasContent[k](page[k] as never);
    return on && full ? "On" : full ? "Off" : "Empty";
  };
  const [posters, caterer] = await Promise.all([tab === "programme" ? getPosterImages().catch(() => []) : Promise.resolve([]), tab === "food" ? getCaterer() : Promise.resolve(null)]);
  const pickList = events
    .filter((x) => x.status !== "cancelled")
    .sort((a, b) => +a.startsAt - +b.startsAt)
    .map((x) => ({ id: x.id, label: `${x.name}${x.isCurrent ? " (current)" : ""}` }));

  return (
    <div>
      <Link href={allowed.has("website") ? "/admin/website" : `/admin/events/${e.id}`} className="a-back">
        <Icon name="back" size={16} />
        {allowed.has("website") ? "Homepage and look" : e.name}
      </Link>
      <div className="a-head" style={{ paddingTop: 0, alignItems: "flex-start" }}>
        <div>
          <h1 className="a-h1">Schedule, programme and food</h1>
          <p className="a-sub">
            The same three sections for every event, in every look. Each one shows on the homepage while the event is current or next, and on the event’s own page, once you fill it in and switch it on.
          </p>
        </div>
        <a className="a-btn" href={e.status === "published" ? `/events/${e.slug}` : "/"} target="_blank" rel="noopener">
          <Icon name="external" size={18} />See it on the website
        </a>
      </div>

      <div className="a-card a-pad" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", marginBottom: 16 }}>
        <span className="a-chip" style={{ background: c.tint, color: c.ink }}>{kind.en}</span>
        <span style={{ flex: "1 1 240px", minWidth: 0 }}>
          <b>{e.name}</b>
          <span className="a-sm" style={{ display: "block" }}>
            {whenWords(e.startsAt, e.endsAt, { year: true })}. Drawn in the <b>{look}</b> look{kind.value === "durga" ? ": the temple wall and the banana-leaf thali" : ""}.
          </span>
        </span>
        <EventPicker events={pickList} current={e.id} tab={tab} />
      </div>

      <nav className="a-tabs inpage" aria-label="Sections" style={{ marginBottom: 18 }}>
        {EVENT_PARTS.map((p) => (
          <Link key={p.key} href={`?tab=${p.key}`} scroll={false} aria-current={tab === p.key ? "page" : undefined}>
            <Icon name={TAB_ICON[p.key]} size={17} />
            {p.label}
            <span className={`a-chip ${state(p.key) === "On" ? "ok" : ""}`} style={{ marginLeft: 6 }}>{state(p.key)}</span>
          </Link>
        ))}
      </nav>

      {e.endsAt < now && (
        <p className="a-note info" style={{ marginTop: 0 }}>
          <Icon name="clock" />
          <span>{e.name} has finished. Its sections stay with it, so you can copy them to next year’s event from that event’s page.</span>
        </p>
      )}

      {tab === "schedule" && (
        <ScheduleEditor
          key={e.id}
          eventId={e.id}
          eventName={e.name}
          durga={kind.value === "durga"}
          heading={headingFor("schedule", kind.value)}
          starts={scheduleStarts}
          initial={{
            enabled: s.enabled,
            hideAfter: s.hideAfter,
            showFlyer: s.showFlyer,
            allowDownload: s.allowDownload,
            title: s.title,
            titleBn: s.titleBn,
            days: s.days.map((d) => ({ date: d.date, en: d.en, bn: d.bn, rites: d.rites.map((r) => ({ t: r.t, end: r.end ?? "", name: r.name, bn: r.bn ?? "", kind: r.kind, note: r.note ?? "" })) })),
          }}
          flyer={flyer}
          storageMissing={!process.env.BLOB_READ_WRITE_TOKEN && !!process.env.VERCEL}
          nowISO={now.toISOString()}
        />
      )}
      {tab === "programme" && (
        <ProgrammeEditor key={e.id} eventId={e.id} eventName={e.name} initial={page.programme} heading={headingFor("programme", kind.value)} starts={programmeStarts} posterCount={posters.length} />
      )}
      {tab === "food" && (
        <FoodEditor key={e.id} eventId={e.id} eventName={e.name} initial={page.food} heading={headingFor("food", kind.value)} starts={foodStarts} dates={dates} caterer={caterer?.name ?? null} />
      )}
    </div>
  );
}
