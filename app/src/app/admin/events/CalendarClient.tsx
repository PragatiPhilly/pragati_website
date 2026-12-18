"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/admin/Icon";
import CalendarEventForm, { type KindOption } from "./CalendarEventForm";
import { copyYearAction, removeFromCalendarAction, setOnWebsiteAction } from "./calendar-actions";
import { setLensAction } from "../lens-actions";
import type { CalendarEventInput } from "./calendar-actions";

/** "Add an event": a dialog with the calendar form. Opens itself for ?add=1. */
export function AddEventButton({ kinds }: { kinds: KindOption[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (params.get("add") === "1") setOpen(true);
  }, [params]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  return (
    <>
      <button type="button" className="a-btn pri" onClick={() => setOpen(true)}>
        <Icon name="plus" size={18} />
        Add an event
      </button>
      {open && (
        <>
          <div className="a-sheet-scrim" onClick={() => setOpen(false)} />
          <div className="a-dialog" role="dialog" aria-modal="true" aria-labelledby="add-h">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <h2 className="a-h2" id="add-h" style={{ flex: 1 }}>Add an event to the calendar</h2>
              <button type="button" className="a-iconbtn" onClick={() => setOpen(false)} aria-label="Close"><Icon name="close" size={18} /></button>
            </div>
            <CalendarEventForm
              kinds={kinds}
              initial={{ onWebsite: true }}
              onCancel={() => setOpen(false)}
              onDone={(id, message) => {
                setOpen(false);
                router.push(`/admin/events/${id}?done=${encodeURIComponent(`${message} Next: set up its passes when you're ready.`)}`);
              }}
            />
            <p className="a-sm" style={{ margin: "14px 0 0" }}>
              Passes, prices and the homepage box come next, on the event's own page.
            </p>
          </div>
        </>
      )}
    </>
  );
}

/** Copy the year's events to next year, hidden until the dates are checked. */
export function PlanNextYear({ year, count }: { year: number; count: number }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="a-card a-pad" style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-start" }}>
      <div style={{ flex: "1 1 360px" }}>
        <h2 className="a-h3">Plan {year + 1} from {year}</h2>
        <p className="a-sub" style={{ margin: "6px 0 12px" }}>
          Copies {year}'s {count} {count === 1 ? "event" : "events"} to {year + 1}, each on the same weekday a year later, with the same times and venues. They stay hidden from the website until you check them: pujo dates follow the Bengali calendar. Passes are not copied.
        </p>
        {!sure ? (
          <button type="button" className="a-btn" onClick={() => setSure(true)}><Icon name="copy" size={18} />Copy to {year + 1}</button>
        ) : (
          <span style={{ display: "inline-flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="a-btn pri"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await copyYearAction(year);
                  if (!r.ok) return setMsg({ text: r.error, bad: true });
                  setMsg({ text: r.message });
                  router.push(`/admin/events?year=${year + 1}`);
                  router.refresh();
                })
              }
            >
              {pending ? "Copying…" : `Yes, copy them to ${year + 1}`}
            </button>
            <button type="button" className="a-btn" onClick={() => setSure(false)} disabled={pending}>Not now</button>
          </span>
        )}
        {msg && <p className="a-sm" role="status" style={{ marginTop: 10, color: msg.bad ? "var(--red)" : undefined }}>{msg.text}</p>}
      </div>
    </div>
  );
}

/** The event page's "Change date and place" card. */
export function ChangeDatePlace({ initial, kinds, locked }: { initial: CalendarEventInput; kinds: KindOption[]; locked?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <section className="a-card" aria-labelledby="cdp">
      <div className="a-card-h">
        <h2 className="a-h3" id="cdp">Name, date and place</h2>
        {!open && <button type="button" className="a-btn sm" onClick={() => { setOpen(true); setMsg(""); }}>Change</button>}
      </div>
      <div className="a-pad">
        {open ? (
          <CalendarEventForm
            initial={initial}
            kinds={kinds}
            locked={locked}
            onCancel={() => setOpen(false)}
            onDone={(_, m) => {
              setOpen(false);
              setMsg(m);
              router.refresh();
            }}
          />
        ) : (
          <p className="a-sub" style={{ margin: 0 }}>{msg || "Change the name, kind, dates, times, venue, or whether the website shows it."}</p>
        )}
      </div>
    </section>
  );
}

/** Show / hide on the website. */
export function WebsiteSwitch({ id, on, locked }: { id: string; on: boolean; locked?: string }) {
  const router = useRouter();
  const [v, setV] = useState(on);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  useEffect(() => setV(on), [on]);
  return (
    <div className="a-set">
      <span className="a-what">
        <b>Show it on the website</b>
        <span>{locked ?? (v ? "On the Events page, the homepage countdown and the planet" : "Hidden. Visitors can't see it yet.")}</span>
        {err && <span style={{ color: "var(--red)" }} role="alert">{err}</span>}
      </span>
      <span className="a-swl">
        <span>{v ? "Shown" : "Hidden"}</span>
        <button
          type="button"
          role="switch"
          className="a-sw"
          aria-checked={v}
          aria-label="Show it on the website"
          disabled={pending || !!locked}
          onClick={() =>
            start(async () => {
              setErr("");
              const was = v;
              setV(!was);
              const r = await setOnWebsiteAction(id, !was);
              if (!r.ok) {
                setV(was);
                setErr(r.error);
              } else router.refresh();
            })
          }
        />
      </span>
    </div>
  );
}

/** Take it off the calendar (only when nobody has booked). */
export function RemoveFromCalendar({ id, name, blocked }: { id: string; name: string; blocked?: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="a-set">
      <span className="a-what">
        <b>Take it off the calendar</b>
        <span>{blocked ?? "Removes it everywhere. Only possible while nobody has booked it."}</span>
        {err && <span style={{ color: "var(--red)" }} role="alert">{err}</span>}
      </span>
      {!blocked &&
        (sure ? (
          <span style={{ display: "inline-flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="a-btn sm pri"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await removeFromCalendarAction(id);
                  if (!r.ok) return setErr(r.error);
                  router.push(`/admin/events?done=${encodeURIComponent(r.message)}`);
                  router.refresh();
                })
              }
            >
              {pending ? "Removing…" : `Yes, remove ${name}`}
            </button>
            <button type="button" className="a-btn sm" onClick={() => setSure(false)}>Keep it</button>
          </span>
        ) : (
          <button type="button" className="a-btn sm danger" onClick={() => setSure(true)}>Remove</button>
        ))}
    </div>
  );
}

/** Open an admin page with this event chosen (the event lens, spec/19). */
export function OpenWithEvent({ eventId, href, children, className = "a-btn sm" }: { eventId: string; href: string; children: React.ReactNode; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setLensAction(eventId);
          router.push(href);
        })
      }
    >
      {pending ? "Opening…" : children}
    </button>
  );
}
