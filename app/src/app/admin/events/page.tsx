import Link from "next/link";
import { formatCents } from "@/lib/pricing";
import { getConfig } from "@/lib/system-config";
import { requireSectionAccess } from "@/lib/auth/access";
import { computeEventSummary } from "@/lib/seasons";
import { loadCalendar, nextOnCalendar, type CalendarEvent } from "@/lib/calendar";
import { EVENT_KINDS, LOOKS, kindOf } from "@/config/year";
import { countdownWords, kindColours, whenWords } from "@/config/calendar-model";
import { TZ, easternYear } from "@/lib/tz";
import YearRuler from "@/components/admin/calendar/YearRuler";
import Icon from "@/components/admin/Icon";
import CloseOutPanel from "./CloseOutPanel";
import EndEventPanel from "./EndEventPanel";
import { AddEventButton, PlanNextYear } from "./CalendarClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendar" };

const kindOptions = () => EVENT_KINDS.map((k) => ({ value: k.value, label: k.en, look: LOOKS.find((l) => l.value === k.look)?.name ?? "Year-round" }));

/** A row's state in a few words. */
function stateChips(e: CalendarEvent) {
  const chips: { text: string; tone?: "ok" | "warn" | "red" | "ink" }[] = [];
  if (e.isCurrent) chips.push({ text: "Current event", tone: "ink" });
  if (e.status === "draft") chips.push({ text: "Hidden from the website", tone: "warn" });
  if (e.status === "cancelled") chips.push({ text: "Cancelled", tone: "red" });
  if (e.archived) chips.push({ text: "Closed, numbers kept" });
  else if (e.isPast) chips.push({ text: "Finished" });
  if (!e.isPast) chips.push(e.passes ? { text: `${e.passes} ${e.passes === 1 ? "pass" : "passes"}${e.isCurrent ? (e.passesOpen ? ", on sale" : ", closed online") : ""}`, tone: e.isCurrent && e.passesOpen ? "ok" : undefined } : { text: "No passes yet" });
  if (e.registrations) chips.push({ text: `${e.registrations} ${e.registrations === 1 ? "booking" : "bookings"}` });
  return chips;
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ done?: string; year?: string }> }) {
  await requireSectionAccess("events");
  const { done, year: yearParam } = await searchParams;
  const { events, activeSlug, years } = await loadCalendar();
  const now = new Date();
  const active = events.find((e) => e.slug === activeSlug) ?? null;
  const upcoming = nextOnCalendar(events, now);
  const year = Number(yearParam) || (upcoming ? easternYear(upcoming.startsAt) : easternYear(now));
  const shownYears = [...new Set([...years, year, year + 1])].sort().filter((y) => y >= Math.min(...years) && y <= Math.max(...years, easternYear(now)) + 1);
  const inYear = events.filter((e) => e.year === year).sort((a, b) => +a.startsAt - +b.startsAt);
  const nextYearHas = events.some((e) => e.year === year + 1);
  const pujoDonations = (await getConfig<string>("donation_mode")) === "pujo";

  // The one "close & start" button (spec/19): the next event waiting to start.
  const next = events
    .filter((e) => e.slug !== activeSlug && e.endsAt > now && !e.archived && e.status !== "cancelled")
    .sort((a, b) => +a.startsAt - +b.startsAt)[0];
  const activeSummary = next && active ? await computeEventSummary(active.id, { isCurrent: true }) : null;

  return (
    <div>
      <div className="a-head">
        <div>
          <h1 className="a-h1">Calendar</h1>
          <p className="a-sub">
            The year's events. The homepage counts down to the next one by itself; change a date here and the countdown, the year-round planet and the event's page all follow.
          </p>
        </div>
        <nav className="a-seg" aria-label="Year">
          {shownYears.map((y) => (
            <Link key={y} href={`/admin/events?year=${y}`} aria-current={y === year ? "page" : undefined} className="a-seglink">
              {y}
            </Link>
          ))}
        </nav>
        <AddEventButton kinds={kindOptions()} />
      </div>

      <div className="a-stack">
        {done && (
          <p className="a-note ok" role="status" style={{ margin: 0 }}>
            <Icon name="check" />
            <span>{done.slice(0, 600)}</span>
          </p>
        )}

        {active ? (
          <section className="a-card" aria-labelledby="cur-h">
            <div className="a-card-h">
              <div style={{ flex: 1, minWidth: 220 }}>
                <p className="a-sm" style={{ margin: 0 }}>Current event</p>
                <h2 className="a-h2" id="cur-h">{active.name}</h2>
                <p className="a-sm" style={{ margin: "2px 0 0" }}>{whenWords(active.startsAt, active.endsAt, { year: true })}{active.isPast ? ". It has finished." : ""}</p>
              </div>
              <Link className="a-btn" href={`/admin/events/${active.id}`}>Open</Link>
            </div>
            {active.startsAt <= now && (
              <div className="a-pad">
                <EndEventPanel name={active.name} over={active.endsAt <= now} pujoDonations={pujoDonations} restarts={next?.name} />
              </div>
            )}
          </section>
        ) : (
          <p className="a-note info" style={{ margin: 0 }}>
            <Icon name="calendar" />
            <span>
              <b>No event is current.</b> The website shows the year-round page{upcoming ? ` and counts down to ${upcoming.name}, ${whenWords(upcoming.startsAt, upcoming.endsAt)}` : ""}. Start an event when you are ready to open its registration.
            </span>
          </p>
        )}

        <section className="a-card" aria-labelledby="yr-h">
          <div className="a-card-h">
            <h2 className="a-h3" id="yr-h">{year}: {inYear.length === 0 ? "nothing planned yet" : `${inYear.length} ${inYear.length === 1 ? "event" : "events"}`}</h2>
            <span className="a-sm">Open an event to set it up</span>
          </div>
          {inYear.length > 0 && (
            <div className="a-pad" style={{ paddingBottom: 6 }}>
              <YearRuler year={year} events={inYear} now={now} />
            </div>
          )}
          <div className="a-list" style={{ borderTop: "1px solid var(--rule)" }}>
            {inYear.map((e) => {
              const c = kindColours(kindOf(e.theme).value);
              const many = e.startsAt.toLocaleDateString("en-CA", { timeZone: TZ }) !== e.endsAt.toLocaleDateString("en-CA", { timeZone: TZ }) && +e.endsAt - +e.startsAt > 18 * 3600_000;
              const d = (x: Date, o: Intl.DateTimeFormatOptions) => x.toLocaleDateString("en-US", { timeZone: TZ, ...o });
              return (
                <Link key={e.id} href={`/admin/events/${e.id}`} className={`a-evrow${e.isPast ? " is-past" : ""}`}>
                  <span className="a-date" style={{ background: c.tint, color: c.ink }}>
                    <span className={many ? "d range" : "d"}>{many ? `${d(e.startsAt, { day: "numeric" })}–${d(e.endsAt, { day: "numeric" })}` : d(e.startsAt, { day: "numeric" })}</span>
                    <span className="m">{d(e.startsAt, { month: "short" })}</span>
                    <span className="w">{many ? `${d(e.startsAt, { weekday: "short" })} to ${d(e.endsAt, { weekday: "short" })}` : d(e.startsAt, { weekday: "long" })}</span>
                  </span>
                  <span className="a-evmain">
                    <span className="a-h3">
                      {e.name} {e.nameBengali && <span className="bn" lang="bn" style={{ fontWeight: 500, color: "var(--ink-2)" }}>{e.nameBengali}</span>}
                    </span>
                    <span className="a-sm">{whenWords(e.startsAt, e.endsAt)}{e.venueName ? `, ${e.venueName}` : ", venue to come"}</span>
                    <span className="a-evmeta">
                      <span className="a-chip" style={{ background: c.tint, color: c.ink }}>{kindOf(e.theme).en}</span>
                      {stateChips(e).map((ch) => (
                        <span key={ch.text} className={`a-chip${ch.tone ? ` ${ch.tone}` : ""}`}>{ch.text}</span>
                      ))}
                      <span className="a-chip a-cd-phone">{countdownWords(e.startsAt, e.endsAt, now)}</span>
                    </span>
                  </span>
                  <span className="a-evleft a-num">{countdownWords(e.startsAt, e.endsAt, now)}</span>
                  <Icon name="chevron" size={18} />
                </Link>
              );
            })}
            {inYear.length === 0 && (
              <div className="a-pad a-sub">
                Nothing on the {year} calendar yet. Add the events one by one{events.some((e) => e.year === year - 1) ? `, or copy ${year - 1}'s from the ${year - 1} page` : ""}.
              </div>
            )}
          </div>
        </section>

        {next && (
          <CloseOutPanel
            current={active && activeSummary ? { name: active.name, regs: activeSummary.registrations.paid, collected: formatCents(activeSummary.money.collected) } : null}
            next={{
              id: next.id,
              name: next.name,
              when: `${whenWords(next.startsAt, next.endsAt, { year: true })}, ${next.venueName ?? "venue not set"}`,
              published: next.status === "published",
              passes: next.passes,
            }}
          />
        )}

        {inYear.length > 0 && !nextYearHas && <PlanNextYear year={year} count={inYear.filter((e) => e.status !== "cancelled").length} />}

        <p className="a-sm" style={{ margin: 0 }}>
          Setting up an event with its passes in one go? <Link href="/admin/events/new">Use the full event form</Link>.
        </p>
      </div>
    </div>
  );
}
