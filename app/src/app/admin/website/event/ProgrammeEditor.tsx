"use client";

/**
 * An event's Programme (spec/23): who is on stage, what is played, the concert
 * posters. Saved with the Save bar; nothing shows until switched on.
 */
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import type { Programme, ProgrammeItem } from "@/lib/event-page/model";
import { saveProgrammeAction } from "./actions";

export type ProgrammeStart = { label: string; items: ProgrammeItem[] };
const blank = (): ProgrammeItem => ({ bn: "", en: "", text: "", time: "" });

export default function ProgrammeEditor({ eventId, eventName, initial, heading, starts, posterCount }: { eventId: string; eventName: string; initial: Programme; heading: { bn: string; en: string }; starts: ProgrammeStart[]; posterCount: number }) {
  const router = useRouter();
  const [form, setForm] = useState<Programme>(initial);
  const [base, setBase] = useState(() => JSON.stringify(initial));
  const [errors, setErrors] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const dirty = useMemo(() => JSON.stringify(form) !== base, [form, base]);
  const set = (p: Partial<Programme>) => {
    setMsg("");
    setForm((f) => ({ ...f, ...p }));
  };
  const setItem = (i: number, p: Partial<ProgrammeItem>) => set({ items: form.items.map((t, j) => (j === i ? { ...t, ...p } : t)) });
  const move = (i: number, d: -1 | 1) => {
    const items = [...form.items];
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    set({ items });
  };
  const save = () =>
    start(async () => {
      setErrors([]);
      const r = await saveProgrammeAction(eventId, form);
      if (!r.ok) return setErrors(r.errors);
      setBase(JSON.stringify(form));
      setMsg(r.message);
      router.refresh();
    });

  return (
    <div className="a-stack">
      <div className="a-ev-grid">
        <section className="a-card" aria-labelledby="pg-items">
          <div className="a-card-h">
            <h2 className="a-h3" id="pg-items">What’s on</h2>
            <span className="a-sm">{form.items.length ? `${form.items.length} ${form.items.length === 1 ? "item" : "items"}, in this order` : "Empty"}</span>
          </div>
          <div className="a-pad a-stack" style={{ gap: 14 }}>
            {form.items.length === 0 && (
              <div className="a-empty">
                <p style={{ margin: 0 }}>
                  <b>Nothing here yet.</b> Add what happens on stage or on the ground: a song group, the children’s dance, the tug of war. Or start from:
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  {starts.map((s) => (
                    <button key={s.label} type="button" className="a-btn sm" onClick={() => set({ items: s.items.map((x) => ({ ...x })) })}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {form.items.map((t, i) => (
              <div key={i} className="a-rowcard">
                <div className="a-rowcard-h">
                  <b>Item {i + 1}</b>
                  <span style={{ flex: 1 }} />
                  <button type="button" className="a-iconbtn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={16} /></button>
                  <button type="button" className="a-iconbtn" aria-label="Move down" disabled={i === form.items.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={16} /></button>
                  <button type="button" className="a-iconbtn" aria-label={`Remove item ${i + 1}`} onClick={() => set({ items: form.items.filter((_, j) => j !== i) })}><Icon name="trash" size={16} /></button>
                </div>
                <div className="a-row2" style={{ gap: 12 }}>
                  <div className="a-field">
                    <label htmlFor={`pg-en-${i}`}>Title</label>
                    <input id={`pg-en-${i}`} className="a-in" value={t.en} maxLength={80} placeholder="Songs, dance, poems" onChange={(e) => setItem(i, { en: e.target.value })} />
                  </div>
                  <div className="a-field">
                    <label htmlFor={`pg-bn-${i}`}>Title in Bengali</label>
                    <input id={`pg-bn-${i}`} className="a-in bn" lang="bn" value={t.bn} maxLength={60} placeholder="গান" onChange={(e) => setItem(i, { bn: e.target.value })} />
                  </div>
                  <div className="a-field" style={{ flex: "0 1 150px" }}>
                    <label htmlFor={`pg-t-${i}`}>Time <span className="a-sm">(optional)</span></label>
                    <input id={`pg-t-${i}`} className="a-in a-num" type="time" value={t.time} onChange={(e) => setItem(i, { time: e.target.value })} />
                  </div>
                </div>
                <div className="a-field" style={{ marginTop: 10 }}>
                  <label htmlFor={`pg-x-${i}`}>One or two lines <span className="a-sm">(optional)</span></label>
                  <textarea id={`pg-x-${i}`} className="a-in a-ta" rows={2} maxLength={240} value={t.text} placeholder="Who is in it, or what to bring" onChange={(e) => setItem(i, { text: e.target.value })} />
                </div>
              </div>
            ))}
            <button type="button" className="a-btn" style={{ alignSelf: "flex-start" }} onClick={() => set({ items: [...form.items, blank()] })} disabled={form.items.length >= 12}>
              <Icon name="plus" size={18} />Add an item
            </button>
          </div>
        </section>

        <section className="a-card" aria-labelledby="pg-home">
          <div className="a-card-h"><h2 className="a-h3" id="pg-home">On the homepage</h2></div>
          <div>
            <div className="a-set">
              <span className="a-what"><b>Show the programme</b><span>On the homepage while {eventName} is current or next, and on its own page</span></span>
              <button type="button" role="switch" className="a-sw" aria-checked={form.on} aria-label="Show the programme" onClick={() => set({ on: !form.on })} />
            </div>
            <div className="a-set">
              <span className="a-what"><b>Concert posters</b><span>{posterCount ? `The ${posterCount} ${posterCount === 1 ? "picture" : "pictures"} ticked “Event posters” in Photos, with the concert passes` : "None ticked “Event posters” in Photos yet"}</span></span>
              <button type="button" role="switch" className="a-sw" aria-checked={form.posters} aria-label="Show the concert posters" onClick={() => set({ posters: !form.posters })} />
            </div>
            <div className="a-set">
              <span className="a-what"><b>“Ask to perform” button</b><span>Goes to the contact page</span></span>
              <button type="button" role="switch" className="a-sw" aria-checked={form.perform} aria-label="Ask to perform button" onClick={() => set({ perform: !form.perform })} />
            </div>
          </div>
          <div className="a-pad a-stack" style={{ gap: 12 }}>
            <div className="a-field">
              <label htmlFor="pg-title">Heading</label>
              <input id="pg-title" className="a-in" value={form.title} maxLength={80} placeholder={heading.en} onChange={(e) => set({ title: e.target.value })} />
            </div>
            <div className="a-field">
              <label htmlFor="pg-titlebn">Heading in Bengali</label>
              <input id="pg-titlebn" className="a-in bn" lang="bn" value={form.titleBn} maxLength={80} placeholder={heading.bn} onChange={(e) => set({ titleBn: e.target.value })} />
            </div>
            <div className="a-field">
              <label htmlFor="pg-intro">A line under the heading <span className="a-sm">(optional)</span></label>
              <textarea id="pg-intro" className="a-in a-ta" rows={3} maxLength={400} value={form.intro} onChange={(e) => set({ intro: e.target.value })} />
            </div>
            <p className="a-sm" style={{ margin: 0 }}>Empty headings use the look’s own words, shown faintly in the boxes.</p>
          </div>
        </section>
      </div>
      <SaveBar dirty={dirty} pending={pending} errors={errors} msg={msg} onSave={save} onUndo={() => { setForm(JSON.parse(base)); setErrors([]); }} />
    </div>
  );
}

export function SaveBar({ dirty, pending, errors, msg, onSave, onUndo }: { dirty: boolean; pending: boolean; errors: string[]; msg: string; onSave: () => void; onUndo: () => void }) {
  return (
    <>
      {errors.length > 0 && (
        <div className="a-note" role="alert" style={{ margin: 0, background: "var(--red-bg)", borderColor: "#efb8b1", alignItems: "flex-start" }}>
          <Icon name="alert" />
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}
            {errors.length > 8 && <li>…and {errors.length - 8} more.</li>}
          </ul>
        </div>
      )}
      {dirty && (
        <div className="a-savebar" role="region" aria-label="Unsaved changes">
          <span>Changes not saved yet</span>
          <button type="button" className="a-btn sm" onClick={onUndo} disabled={pending}>Undo</button>
          <button type="button" className="a-btn sm pri" onClick={onSave} disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
        </div>
      )}
      {msg && !dirty && (
        <div className="a-toast" role="status">
          <span style={{ display: "inline-flex", gap: 10, alignItems: "center" }}><Icon name="check" size={18} />{msg}</span>
        </div>
      )}
    </>
  );
}
