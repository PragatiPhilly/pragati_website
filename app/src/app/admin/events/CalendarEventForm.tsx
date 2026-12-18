"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import { saveCalendarEventAction, type CalendarEventInput } from "./calendar-actions";

export type KindOption = { value: string; label: string; look: string };

const EMPTY: CalendarEventInput = { name: "", nameBengali: "", kind: "none", firstDay: "", lastDay: "", startTime: "", endTime: "", venueName: "", venueAddress: "", onWebsite: true };

/**
 * Put an event on the calendar, or change its date and place. Times can wait:
 * until they are set the website shows the date alone.
 */
export default function CalendarEventForm({
  initial,
  kinds,
  onDone,
  onCancel,
  locked,
}: {
  initial?: Partial<CalendarEventInput>;
  kinds: KindOption[];
  onDone?: (id: string, message: string) => void;
  onCancel?: () => void;
  /** Dates can't move here (the event has passes for its days). */
  locked?: string;
}) {
  const router = useRouter();
  const [f, setF] = useState<CalendarEventInput>({ ...EMPTY, ...initial });
  const [manyDays, setManyDays] = useState(!!initial?.lastDay && initial.lastDay !== initial.firstDay);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const set = (p: Partial<CalendarEventInput>) => {
    setErr("");
    setF((x) => ({ ...x, ...p }));
  };
  useEffect(() => {
    if (!manyDays) set({ lastDay: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manyDays]);

  const look = kinds.find((k) => k.value === f.kind)?.look ?? "Year-round";
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await saveCalendarEventAction({ ...f, lastDay: manyDays ? f.lastDay : f.firstDay });
      if (!r.ok) return setErr(r.error);
      router.refresh();
      onDone?.(r.id, r.message);
    });
  };

  return (
    <form onSubmit={submit} className="a-stack" style={{ gap: 16, maxWidth: 780 }}>
      <div className="a-row2" style={{ gap: 14 }}>
        <div className="a-field">
          <label htmlFor="cf-name">Name</label>
          <input id="cf-name" className="a-in" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="Durga Pujo 2027" required />
        </div>
        <div className="a-field">
          <label htmlFor="cf-bn">Name in Bengali</label>
          <input id="cf-bn" className="a-in bn" lang="bn" value={f.nameBengali} onChange={(e) => set({ nameBengali: e.target.value })} placeholder="দুর্গা পূজা ২০২৭" />
        </div>
      </div>
      <div className="a-field">
        <label htmlFor="cf-kind">What kind of event</label>
        <select id="cf-kind" className="a-in" value={f.kind} onChange={(e) => set({ kind: e.target.value })}>
          {kinds.map((k) => (
            <option key={k.value} value={k.value}>{k.label}</option>
          ))}
        </select>
        <span className="a-sm">While it is the current event, the website wears the <b>{look}</b> look.</span>
      </div>

      {locked ? (
        <p className="a-note info" style={{ margin: 0 }}><Icon name="lock" /><span>{locked}</span></p>
      ) : (
        <>
          <div className="a-field">
            <span className="a-lbl">How long</span>
            <span className="a-seg" role="group" aria-label="How long">
              <button type="button" aria-pressed={!manyDays} onClick={() => setManyDays(false)}>One day</button>
              <button type="button" aria-pressed={manyDays} onClick={() => setManyDays(true)}>Several days</button>
            </span>
          </div>
          <div className="a-row2" style={{ gap: 14 }}>
            <div className="a-field">
              <label htmlFor="cf-d1">{manyDays ? "First day" : "Day"}</label>
              <input id="cf-d1" className="a-in a-num" type="date" value={f.firstDay} onChange={(e) => set({ firstDay: e.target.value })} required />
            </div>
            {manyDays && (
              <div className="a-field">
                <label htmlFor="cf-d2">Last day</label>
                <input id="cf-d2" className="a-in a-num" type="date" value={f.lastDay} min={f.firstDay} onChange={(e) => set({ lastDay: e.target.value })} required />
              </div>
            )}
          </div>
          <div className="a-row2" style={{ gap: 14 }}>
            <div className="a-field">
              <label htmlFor="cf-t1">Starts at</label>
              <input id="cf-t1" className="a-in a-num" type="time" value={f.startTime} onChange={(e) => set({ startTime: e.target.value })} />
            </div>
            <div className="a-field">
              <label htmlFor="cf-t2">Ends at</label>
              <input id="cf-t2" className="a-in a-num" type="time" value={f.endTime} onChange={(e) => set({ endTime: e.target.value })} />
            </div>
          </div>
          <p className="a-sm" style={{ margin: "-6px 0 0" }}>Times are Pennsylvania time. Leave them empty until they are decided.</p>
        </>
      )}

      <div className="a-row2" style={{ gap: 14 }}>
        <div className="a-field">
          <label htmlFor="cf-v">Venue</label>
          <input id="cf-v" className="a-in" value={f.venueName} onChange={(e) => set({ venueName: e.target.value })} placeholder="Not decided yet" />
        </div>
        <div className="a-field">
          <label htmlFor="cf-a">Venue address</label>
          <input id="cf-a" className="a-in" value={f.venueAddress} onChange={(e) => set({ venueAddress: e.target.value })} placeholder="Street, town, PA" />
        </div>
      </div>
      <div className="a-set" style={{ border: "1px solid var(--rule)", borderRadius: 12, padding: "12px 14px" }}>
        <span className="a-what">
          <b>Show it on the website</b>
          <span>On the Events page, the homepage countdown and the year-round planet. Registration opens only when you start it.</span>
        </span>
        <button type="button" role="switch" className="a-sw" aria-checked={f.onWebsite} aria-label="Show it on the website" onClick={() => set({ onWebsite: !f.onWebsite })} />
      </div>
      {err && <p className="a-note" role="alert" style={{ margin: 0, background: "var(--red-bg)", borderColor: "#efb8b1" }}><Icon name="alert" /><span>{err}</span></p>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="a-btn pri" type="submit" disabled={pending}>{pending ? "Saving…" : initial?.id ? "Save" : "Put it on the calendar"}</button>
        {onCancel && <button className="a-btn" type="button" onClick={onCancel} disabled={pending}>Cancel</button>}
      </div>
    </form>
  );
}
