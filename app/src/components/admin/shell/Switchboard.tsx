"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import { flipSwitchAction } from "@/app/admin/shell-actions";
import type { SwitchboardView } from "@/lib/admin/switchboard";

const SAYS: Record<string, (v: string) => string> = {
  registration_paused: (v) => (v === "on" ? "Online registration is open." : "Online registration is paused. Nobody can book online."),
  payments_square_enabled: (v) => (v === "on" ? "Card payments are on." : "Card payments are off everywhere."),
  payments_zelle_enabled: (v) => (v === "on" ? "Zelle is on. Check the Zelle details in Settings." : "Zelle is off."),
  card_fee_enabled: (v) => (v === "on" ? "The card fee is added again." : "No card fee is added."),
  home_banner_enabled: (v) => (v === "on" ? "The homepage banner is showing." : "The homepage banner is hidden."),
  post_event_mode: (v) => (v === "on" ? "The thank-you card shows now." : v === "off" ? "The thank-you card never shows." : "The thank-you card comes on by itself after the event."),
};

/**
 * Live switches: each one changes the website the moment it is flipped, with
 * an Undo. Super admins can flip; everyone else sees the state.
 */
export default function Switchboard({ view, canFlip, compact, grid }: { view: SwitchboardView; canFlip: boolean; compact?: boolean; grid?: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(view.items.map((i) => [i.key, i.value])));
  const [toast, setToast] = useState<{ text: string; undo?: () => void; bad?: boolean } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => setValues(Object.fromEntries(view.items.map((i) => [i.key, i.value]))), [view]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const set = (key: string, next: string, quiet?: boolean) => {
    const was = values[key];
    if (was === next) return;
    setValues((v) => ({ ...v, [key]: next }));
    start(async () => {
      const r = await flipSwitchAction(key, next);
      if (!r.ok) {
        setValues((v) => ({ ...v, [key]: was }));
        setToast({ text: r.error, bad: true });
        return;
      }
      router.refresh();
      if (!quiet) setToast({ text: SAYS[key]?.(next) ?? "Saved.", undo: () => set(key, was, true) });
    });
  };

  return (
    <div className={grid ? undefined : "a-card"} style={{ overflow: "hidden" }}>
      {!compact && (
        <div className="a-card-h">
          <h2 className="a-h3">Live switches</h2>
          <span className="a-sm">{canFlip ? "Each one changes the website straight away" : "Only super admins can flip these"}</span>
        </div>
      )}
      <div className={grid ? "a-list a-swgrid" : "a-list"}>
        {view.items.map((it) => (
          <div key={it.key} className="a-set" style={compact ? { padding: "13px 16px" } : undefined}>
            <span className="a-what">
              <b>{it.label}</b>
              <span>{it.help}</span>
            </span>
            {it.kind === "switch" ? (
              <span className="a-swl">
                <span style={{ minWidth: 52, textAlign: "right" }}>{it.key === "registration_paused" ? (values[it.key] === "on" ? "Open" : "Paused") : values[it.key] === "on" ? "On" : "Off"}</span>
                <button
                  type="button"
                  role="switch"
                  className="a-sw"
                  aria-checked={values[it.key] === "on"}
                  aria-label={it.label}
                  disabled={!canFlip || pending}
                  onClick={() => set(it.key, values[it.key] === "on" ? "off" : "on")}
                />
              </span>
            ) : (
              <span className="a-seg" role="group" aria-label={it.label}>
                {it.options?.map(([v, label]) => (
                  <button key={v} type="button" aria-pressed={values[it.key] === v} disabled={!canFlip || pending} onClick={() => set(it.key, v)}>
                    {label}
                  </button>
                ))}
              </span>
            )}
          </div>
        ))}
        <div className="a-set" style={compact ? { padding: "13px 16px" } : undefined}>
          <span className="a-what">
            <b>Website look: {view.look.name}</b>
            <span>{view.look.why}</span>
          </span>
          <Link className="a-btn sm" href="/admin/website?part=look">Change</Link>
        </div>
        <div className="a-set" style={compact ? { padding: "13px 16px" } : undefined}>
          <span className="a-what">
            <b>Current event: {view.current ? view.current.name : "none"}</b>
            <span>{view.current ? (view.current.over ? "It has finished. End it to show the year-round page." : "The website follows it") : "The website shows the year-round page"}</span>
          </span>
          <Link className="a-btn sm" href={view.current ? `/admin/events/${view.current.id}` : "/admin/events"}>{view.current?.over ? "End it" : "Open"}</Link>
        </div>
      </div>
      {toast && (
        <div className="a-toast" role="status" style={toast.bad ? { background: "#8e1b17" } : undefined}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
            <Icon name={toast.bad ? "alert" : "check"} size={18} />
            {toast.text}
            {toast.undo && (
              <button type="button" className="a-btn sm" style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={() => { toast.undo?.(); setToast(null); }}>
                Undo
              </button>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
