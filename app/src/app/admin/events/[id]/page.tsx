import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, isNull, and } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { requireSectionAccess, sectionsForRole } from "@/lib/auth/access";
import { getConfig } from "@/lib/system-config";
import { formatCents } from "@/lib/pricing";
import { computeEventSummary, listArchives } from "@/lib/seasons";
import { eventReadiness, loadCalendar } from "@/lib/calendar";
import { EVENT_KINDS, LOOKS, kindOf } from "@/config/year";
import { eventWall, isTimeUnset, whenWords } from "@/config/calendar-model";
import Icon from "@/components/admin/Icon";
import EventHeader from "./EventHeader";
import CloseOutPanel from "../CloseOutPanel";
import EndEventPanel from "../EndEventPanel";
import ArchiveCard from "../ArchiveCard";
import SetActiveButton from "../SetActiveButton";
import { EventOnlineShortcuts, PassOnlineSwitch } from "../OnlineSwitch";
import { ChangeDatePlace, OpenWithEvent, RemoveFromCalendar, WebsiteSwitch } from "../CalendarClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [ev] = await getDb().select({ name: schema.events.name }).from(schema.events).where(eq(schema.events.id, id)).catch(() => []);
  return { title: ev?.name ?? "Event" };
}

export default async function EventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  const session = await requireSectionAccess("events");
  const { id } = await params;
  const { done } = await searchParams;
  const { events, activeSlug } = await loadCalendar();
  const e = events.find((x) => x.id === id);
  if (!e) notFound();
  const now = new Date();
  const db = getDb();
  const allowed = new Set(await sectionsForRole(session.role));
  const [steps, types, archives, pujoDonations] = await Promise.all([
    eventReadiness(e),
    db
      .select()
      .from(schema.ticketTypes)
      .where(and(eq(schema.ticketTypes.eventId, e.id), isNull(schema.ticketTypes.archivedAt)))
      .orderBy(asc(schema.ticketTypes.displayOrder)),
    listArchives().catch(() => []),
    getConfig<string>("donation_mode").then((m) => m === "pujo"),
  ]);
  const archive = archives.find((a) => a.eventId === e.id);
  const active = events.find((x) => x.slug === activeSlug) ?? null;
  const next = events
    .filter((x) => x.slug !== activeSlug && x.endsAt > now && !x.archived && x.status !== "cancelled")
    .sort((a, b) => +a.startsAt - +b.startsAt)[0];
  const isNext = next?.id === e.id;
  const activeSummary = isNext && active ? await computeEventSummary(active.id, { isCurrent: true }) : null;
  const kind = kindOf(e.theme);
  const look = LOOKS.find((l) => l.value === kind.look)?.name ?? "Year-round";

  const doneCount = steps.filter((s) => s.done).length;
  const firstOpen = steps.find((s) => !s.done && !s.optional);
  const stepLink: Record<string, { href: string; label: string } | null> = {
    date: { href: "#cdp", label: "Change" },
    time: { href: "#cdp", label: "Set" },
    venue: { href: "#cdp", label: "Set" },
    passes: { href: `/admin/events/${e.id}/edit#passes`, label: "Add passes" },
    box: { href: `/admin/events/${e.id}/edit#box`, label: "Choose" },
    sections: allowed.has("pujo_schedule") ? { href: `/admin/website/event/${e.id}`, label: "Fill in" } : null,
    dayof: allowed.has("scans") ? { href: "/admin/scans", label: "Open" } : null,
    website: { href: "#web", label: "Show it" },
    current: isNext ? { href: "#start", label: "Start" } : null,
  };
  const linkFor = (key: string, done: boolean) => {
    const l = stepLink[key];
    if (!l || (done && key === "current")) return null;
    return done && key !== "dayof" ? { ...l, label: "Change" } : l;
  };

  const wall = eventWall(e.startsAt, e.endsAt);
  const unset = isTimeUnset(e.startsAt, e.endsAt);
  // A one-day event that runs past midnight is still one day in the form.
  const dayAfter = (ymd: string) => new Date(Date.parse(`${ymd}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  if (!unset && wall.endTime < wall.startTime && dayAfter(wall.firstDay) === wall.lastDay) wall.lastDay = wall.firstDay;
  const formInitial = {
    id: e.id,
    name: e.name,
    nameBengali: e.nameBengali ?? "",
    kind: kind.value,
    firstDay: wall.firstDay,
    lastDay: wall.lastDay,
    startTime: unset ? "" : wall.startTime,
    endTime: unset ? "" : wall.endTime,
    venueName: e.venueName ?? "",
    venueAddress: e.venueAddress ?? "",
    onWebsite: e.status === "published",
  };
  const kindOptions = EVENT_KINDS.map((k) => ({ value: k.value, label: k.en, look: LOOKS.find((l) => l.value === k.look)?.name ?? "Year-round" }));
  const canRemove = e.isCurrent ? "This is the current event. End it first." : e.registrations > 0 ? `${e.registrations} ${e.registrations === 1 ? "booking is" : "bookings are"} kept with it, so it stays. Hide it from the website instead.` : undefined;

  return (
    <div>
      <EventHeader e={e} tab="overview" isCurrent={e.isCurrent} archived={e.archived} />
      <div className="a-stack">
        {done && (
          <p className="a-note ok" role="status" style={{ margin: 0 }}>
            <Icon name="check" />
            <span>{done.slice(0, 600)}</span>
          </p>
        )}

        {e.isCurrent && e.startsAt <= now && (
          <EndEventPanel name={e.name} over={e.endsAt <= now} pujoDonations={pujoDonations} restarts={next?.name} />
        )}
        {isNext && (
          <div id="start" style={{ scrollMarginTop: 120 }}>
            <CloseOutPanel
              current={active && activeSummary ? { name: active.name, regs: activeSummary.registrations.paid, collected: formatCents(activeSummary.money.collected) } : null}
              next={{ id: e.id, name: e.name, when: `${whenWords(e.startsAt, e.endsAt, { year: true })}, ${e.venueName ?? "venue not set"}`, published: e.status === "published", passes: e.passes }}
            />
          </div>
        )}
        {archive && !e.isCurrent && (
          <section className="a-card a-pad">
            <ArchiveCard eventId={e.id} summary={archive.summary} closedAt={archive.closedAt.toISOString()} closedBy={archive.closedByName} />
            {!active && (
              <p className="a-sm" style={{ margin: "14px 0 0", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <SetActiveButton slug={e.slug} again />
                Brings it back as the current event: the website takes its look again.
              </p>
            )}
          </section>
        )}

        <div className="a-ev-grid">
          <section className="a-card" aria-labelledby="ready-h">
            <div className="a-card-h" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                <h2 className="a-h3" id="ready-h" style={{ flex: 1 }}>{e.isPast ? "How it was set up" : "Getting it ready"}</h2>
                <span className="a-sm a-num">{doneCount} of {steps.length} done</span>
              </div>
              <div className="a-meter" aria-hidden>
                <span style={{ width: `${Math.round((doneCount / steps.length) * 100)}%` }} />
              </div>
            </div>
            <ol className="a-steps">
              {steps.map((s) => {
                const link = linkFor(s.key, s.done);
                return (
                  <li key={s.key} className={s.done ? "done" : s === firstOpen ? "next" : undefined}>
                    <span className="dot" aria-hidden>
                      <Icon name="check" size={16} />
                    </span>
                    <span className="txt">
                      <b>
                        {s.title}
                        {s.optional && !s.done ? <span className="a-sm" style={{ fontWeight: 500 }}> (optional)</span> : null}
                      </b>
                      <span>{s.note}</span>
                    </span>
                    <span className="a-vh">{s.done ? "Done" : "Not done"}</span>
                    {link && (
                      <Link className={`a-btn sm${s === firstOpen ? " pri" : ""}`} href={link.href}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="a-stack">
            <section className="a-card" id="web" style={{ scrollMarginTop: 120 }} aria-labelledby="web-h">
              <div className="a-card-h">
                <h2 className="a-h3" id="web-h">On the website</h2>
                {e.status === "published" && (
                  <a className="a-btn sm quiet" href={`/events/${e.slug}`} target="_blank" rel="noreferrer">
                    See its page <Icon name="external" size={14} />
                  </a>
                )}
              </div>
              {e.status === "archived" || e.status === "cancelled" ? (
                <p className="a-pad a-sub" style={{ margin: 0, paddingBottom: 0 }}>{e.status === "cancelled" ? "Cancelled" : "Archived"}: the website doesn't list it. Change this under Details and passes.</p>
              ) : (
                <WebsiteSwitch id={e.id} on={e.status === "published"} locked={e.isCurrent ? "It is the current event, so it stays on the website." : undefined} />
              )}
              <div className="a-pad" style={{ paddingTop: 12 }}>
                <p className="a-sm" style={{ margin: 0 }}>
                  While it is the current event, the website wears the <b>{look}</b> look{!e.isCurrent && !e.isPast ? "; until then the homepage counts down to it when it is next" : ""}.
                </p>
              </div>
            </section>

            <section className="a-card" aria-labelledby="pass-h">
              <div className="a-card-h">
                <h2 className="a-h3" id="pass-h">Online booking</h2>
                <Link className="a-btn sm" href={`/admin/events/${e.id}/edit#passes`}>{types.length ? "Passes and prices" : "Add passes"}</Link>
              </div>
              <div className="a-pad" style={{ paddingTop: 4 }}>
                {types.length === 0 ? (
                  <p className="a-sub" style={{ margin: 0 }}>No passes yet, so the website shows the event without a Register button.</p>
                ) : (
                  <>
                    {!(archive && !e.isCurrent) && <EventOnlineShortcuts eventId={e.id} openCount={types.filter((t) => !t.onlineClosedAt).length} total={types.length} />}
                    <div className="a-passes" style={{ marginTop: 12 }}>
                      {types.map((t) => (
                        <div key={t.id} className={`a-pass${t.onlineClosedAt ? " closed" : ""}`}>
                          <span>
                            <span className="a-pass-name">{t.name}</span>
                            <br />
                            <span className="a-sm a-num">
                              {t.priceNonmemberCents < 0 ? "members only" : formatCents(t.priceNonmemberCents)}, members {formatCents(t.priceMemberCents)}. Sold {t.soldCount}
                              {t.capacity !== null ? ` of ${t.capacity}` : ""}
                            </span>
                          </span>
                          <PassOnlineSwitch id={t.id} name={t.name} open={!t.onlineClosedAt} />
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </section>

            <section className="a-card" aria-labelledby="ppl-h">
              <div className="a-card-h">
                <h2 className="a-h3" id="ppl-h">People</h2>
              </div>
              <div className="a-pad" style={{ paddingTop: 4, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <p className="a-sub" style={{ margin: 0, flex: "1 1 100%" }}>
                  {e.registrations ? `${e.registrations} ${e.registrations === 1 ? "booking" : "bookings"}.` : "Nobody has booked yet."}
                </p>
                {allowed.has("registrations") && <OpenWithEvent eventId={e.id} href="/admin/registrations">See its bookings</OpenWithEvent>}
                {allowed.has("payments") && <OpenWithEvent eventId={e.id} href="/admin/payments">Its payments</OpenWithEvent>}
                {e.isCurrent && allowed.has("announce") && <Link className="a-btn sm" href="/admin/announce">Email attendees</Link>}
              </div>
            </section>
          </div>
        </div>

        <div id="cdp" style={{ scrollMarginTop: 120 }}>
          <ChangeDatePlace initial={formInitial} kinds={kindOptions} />
        </div>

        <section className="a-card" aria-labelledby="more-h">
          <div className="a-card-h">
            <h2 className="a-h3" id="more-h">More</h2>
          </div>
          <div>
            {!e.isCurrent && !isNext && !archive && e.status !== "cancelled" && (
              <div className="a-set">
                <span className="a-what">
                  <b>Make it the current event</b>
                  <span>Closes the current event{active ? ` (${active.name})` : ""} with its numbers kept, then the website follows this one.</span>
                </span>
                <SetActiveButton slug={e.slug} />
              </div>
            )}
            <RemoveFromCalendar id={e.id} name={e.name} blocked={canRemove} />
          </div>
        </section>
      </div>
    </div>
  );
}
