"use client";

/**
 * The Website desk's section switches (spec/23): the event's own three, and the
 * ones every page has. Each switch saves at once, with an Undo.
 */
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import { saveSiteSectionsAction } from "./actions";
import { setPartOnAction } from "./event/actions";

type Toast = { text: string; bad?: boolean; undo?: () => void } | null;

function useToast() {
  const [toast, setToast] = useState<Toast>(null);
  const show = (t: Toast) => {
    setToast(t);
    if (t) setTimeout(() => setToast((x) => (x === t ? null : x)), 6000);
  };
  const el = toast && (
    <div className="a-toast" role="status" style={toast.bad ? { background: "#8e1b17" } : undefined}>
      <span style={{ display: "inline-flex", gap: 12, alignItems: "center" }}>
        <Icon name={toast.bad ? "alert" : "check"} size={18} />
        {toast.text}
        {toast.undo && (
          <button type="button" className="a-btn sm" style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.5)" }} onClick={() => { toast.undo!(); setToast(null); }}>
            Undo
          </button>
        )}
      </span>
    </div>
  );
  return { show, el };
}

export type PartRow = { key: "schedule" | "programme" | "food"; label: string; about: string; on: boolean; filled: boolean; summary: string };

export function EventParts({ eventId, eventName, rows, canEdit }: { eventId: string; eventName: string; rows: PartRow[]; canEdit: boolean }) {
  const router = useRouter();
  const [state, setState] = useState(() => Object.fromEntries(rows.map((r) => [r.key, r.on])) as Record<PartRow["key"], boolean>);
  const [pending, start] = useTransition();
  const { show, el } = useToast();
  const flip = (k: PartRow["key"], to: boolean, undoable = true) =>
    start(async () => {
      setState((s) => ({ ...s, [k]: to }));
      const r = await setPartOnAction(eventId, k, to);
      if (!r.ok) {
        setState((s) => ({ ...s, [k]: !to }));
        return show({ text: r.errors[0], bad: true });
      }
      show({ text: r.message, undo: undoable ? () => flip(k, !to, false) : undefined });
      router.refresh();
    });
  return (
    <div>
      {rows.map((r) => (
        <div className="a-set" key={r.key}>
          <span className="a-what">
            <b>{r.label}</b>
            <span>{r.filled ? r.summary : `Empty. ${r.about}.`}</span>
          </span>
          <span style={{ display: "inline-flex", gap: 10, alignItems: "center" }}>
            {canEdit && (
              <Link className="a-btn sm" href={`/admin/website/event/${eventId}?tab=${r.key}`}>
                {r.filled ? "Edit" : "Fill in"}
              </Link>
            )}
            <button
              type="button"
              role="switch"
              className="a-sw"
              aria-checked={state[r.key]}
              aria-label={`Show ${r.label.toLowerCase()} for ${eventName}`}
              disabled={pending || !canEdit || (!r.filled && !state[r.key])}
              title={!r.filled ? "Fill it in first" : undefined}
              onClick={() => flip(r.key, !state[r.key])}
            />
          </span>
        </div>
      ))}
      {el}
    </div>
  );
}

export function SiteSections({ list, values, canEdit, looks }: { list: { key: string; label: string; about: string }[]; values: Record<string, boolean>; canEdit: boolean; looks: Record<string, string> }) {
  const router = useRouter();
  const [state, setState] = useState(values);
  const [pending, start] = useTransition();
  const { show, el } = useToast();
  const flip = (k: string, to: boolean, undoable = true) =>
    start(async () => {
      setState((s) => ({ ...s, [k]: to }));
      const r = await saveSiteSectionsAction({ [k]: to });
      if (!r.ok) {
        setState((s) => ({ ...s, [k]: !to }));
        return show({ text: r.error, bad: true });
      }
      show({ text: r.message, undo: undoable ? () => flip(k, !to, false) : undefined });
      router.refresh();
    });
  return (
    <div>
      {list.map((s) => (
        <div className="a-set" key={s.key}>
          <span className="a-what">
            <b>{s.label}</b>
            <span>{s.about}{looks[s.key] ? `. ${looks[s.key]}` : ""}</span>
          </span>
          <span className="a-swl">
            <span>{state[s.key] ? "Shown" : "Hidden"}</span>
            <button type="button" role="switch" className="a-sw" aria-checked={state[s.key]} aria-label={`Show ${s.label}`} disabled={pending || !canEdit} onClick={() => flip(s.key, !state[s.key])} />
          </span>
        </div>
      ))}
      {el}
    </div>
  );
}
