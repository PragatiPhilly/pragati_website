"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import type { SettingDef, SettingSection } from "@/config/settings-catalog";
import type { SaveResult } from "@/lib/admin/settings-save";

const WHO: Record<NonNullable<SettingDef["who"]>, string> = {
  visitors: "Visitors see this",
  buyers: "People paying see this",
  staff: "Staff only",
  emails: "Goes into emails",
};

/**
 * One editor for every setting (spec/22-admin.md): switches for yes/no,
 * buttons for a few choices, dollars for money, a calendar for dates. Changes
 * collect in a bar at the bottom and are saved together, or undone.
 */
export default function SettingsEditor({
  sections,
  defs,
  values,
  readOnly,
  save,
  searchable,
}: {
  sections: SettingSection[];
  defs: SettingDef[];
  values: Record<string, string>;
  readOnly: boolean;
  save: (changes: Record<string, string>) => Promise<SaveResult>;
  searchable?: boolean;
}) {
  const router = useRouter();
  const [base, setBase] = useState(values);
  const [form, setForm] = useState(values);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    setBase(values);
    setForm(values);
  }, [values]);
  useEffect(() => {
    if (!msg || msg.bad) return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);
  // a link like /admin/settings#zelle_recipient_email opens on that row
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "center" }), 60);
  }, []);

  const changed = Object.keys(form).filter((k) => form[k] !== base[k]);
  const set = (k: string, v: string) => {
    setMsg(null);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const query = q.trim().toLowerCase();
  const visible = useMemo(() => {
    if (!query) return defs;
    const words = query.split(/\s+/);
    return defs.filter((d) => {
      const sec = sections.find((s) => s.key === d.section)!;
      const hay = `${d.label} ${d.help ?? ""} ${d.words ?? ""} ${sec.title}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [query, defs, sections]);

  const onSave = () =>
    start(async () => {
      const r = await save(Object.fromEntries(changed.map((k) => [k, form[k]])));
      if (!r.ok) {
        setMsg({ text: r.error, bad: true });
        return;
      }
      setBase(form);
      setMsg({ text: r.changed.length ? "Saved. The website already shows it." : "Nothing needed saving." });
      router.refresh();
    });

  const control = (d: SettingDef) => {
    const v = form[d.key] ?? "";
    const dis = readOnly;
    switch (d.kind) {
      case "switch":
        return (
          <span className="a-swl">
            <span style={{ minWidth: 56, textAlign: "right" }}>{v === "on" ? d.on ?? "On" : d.off ?? "Off"}</span>
            <button type="button" role="switch" className="a-sw" aria-checked={v === "on"} aria-label={d.label} disabled={dis} onClick={() => set(d.key, v === "on" ? "off" : "on")} />
          </span>
        );
      case "choice":
        return (
          <span className="a-seg" role="group" aria-label={d.label} style={{ flexDirection: d.options!.some(([, l]) => l.length > 26) ? "column" : "row", width: d.options!.some(([, l]) => l.length > 26) ? "100%" : undefined }}>
            {d.options!.map(([o, label]) => (
              <button key={o} type="button" aria-pressed={v === o} disabled={dis} onClick={() => set(d.key, o)}>
                {label}
              </button>
            ))}
          </span>
        );
      case "money":
        return (
          <span className="a-pre" style={{ width: 160 }}>
            <span>$</span>
            <input inputMode="decimal" value={v} disabled={dis} aria-label={d.label} onChange={(e) => set(d.key, e.target.value.replace(/[^\d.]/g, ""))} />
          </span>
        );
      case "number":
        return (
          <span className="a-pre" style={{ width: d.unit && d.unit.length > 2 ? 170 : 130 }}>
            <input inputMode="numeric" value={v} disabled={dis} aria-label={d.label} onChange={(e) => set(d.key, e.target.value.replace(/[^\d.]/g, ""))} />
            {d.unit && <span className="after">{d.unit}</span>}
          </span>
        );
      case "date":
        return (
          <span style={{ display: "flex", gap: 8, alignItems: "center", width: "100%" }}>
            <input className="a-in a-num" type="date" value={v} disabled={dis} aria-label={d.label} onChange={(e) => set(d.key, e.target.value)} />
            {v && !dis && <button type="button" className="a-btn sm" onClick={() => set(d.key, "")}>Clear</button>}
          </span>
        );
      case "longtext":
        return <textarea className="a-in" value={v} disabled={dis} aria-label={d.label} placeholder={d.placeholder} rows={3} onChange={(e) => set(d.key, e.target.value)} />;
      default:
        return (
          <input
            className="a-in"
            type={d.kind === "email" ? "email" : "text"}
            value={v}
            disabled={dis}
            aria-label={d.label}
            placeholder={d.placeholder}
            onChange={(e) => set(d.key, e.target.value)}
            lang={d.key.endsWith("_bn") ? "bn" : undefined}
          />
        );
    }
  };

  return (
    <div className="a-stack">
      {searchable && (
        <label className="a-pre" style={{ minHeight: 52, borderWidth: 2, borderColor: "var(--ink-1)" }}>
          <span style={{ paddingLeft: 14 }}><Icon name="search" /></span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type what you want to change: fee, zelle, membership, backup…" aria-label="Search the settings" style={{ fontSize: 16, minHeight: 50 }} />
          {q && (
            <span className="after"><button type="button" className="a-btn sm" onClick={() => setQ("")}>Clear</button></span>
          )}
        </label>
      )}
      {readOnly && (
        <p className="a-note info">
          <Icon name="lock" />
          <span>You can see these settings. Only super admins can change them.</span>
        </p>
      )}

      {sections.map((sec) => {
        const rows = visible.filter((d) => d.section === sec.key);
        if (!rows.length) return null;
        return (
          <section key={sec.key} id={`sec-${sec.key}`} className="a-card" aria-labelledby={`h-${sec.key}`} style={{ scrollMarginTop: 130 }}>
            <div className="a-card-h">
              <div style={{ flex: 1, minWidth: 200 }}>
                <h2 className="a-h2" id={`h-${sec.key}`}>{sec.title}</h2>
                <p className="a-sm" style={{ margin: "2px 0 0" }}>{sec.about}</p>
              </div>
              {sec.isNew && <span className="a-chip warn">New here: could only be changed in the database before</span>}
            </div>
            <div>
              {rows.map((d) => {
                const needs = d.needs ? defs.find((x) => x.key === d.needs) : null;
                const idle = !!needs && form[needs.key] !== "on";
                const wide = d.kind === "longtext" || (d.kind === "choice" && d.options!.some(([, l]) => l.length > 26));
                return (
                  <div key={d.key} id={d.key} className={`a-set${idle ? " is-muted" : ""}${wide ? " is-wide" : ""}`}>
                    <span className="a-what">
                      <b>{d.label}</b>
                      {d.help && <span>{d.help}</span>}
                      {idle && <span className="a-who">Used only while “{needs!.label}” is on</span>}
                      {!idle && d.who && <span className="a-who">{WHO[d.who]}</span>}
                    </span>
                    <span className="a-ctl">
                      {control(d)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      {query && visible.length === 0 && <p className="a-sub">No setting matches “{q}”. The search box at the top of the page also finds pages and events.</p>}

      {changed.length > 0 && !readOnly && (
        <div className="a-savebar" role="region" aria-label="Unsaved changes">
          <span>{changed.length === 1 ? "1 change not saved yet" : `${changed.length} changes not saved yet`}</span>
          <button type="button" className="a-btn sm" onClick={() => { setForm(base); setMsg(null); }} disabled={pending}>Undo</button>
          <button type="button" className="a-btn sm pri" onClick={onSave} disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
        </div>
      )}
      {msg && (
        <div className="a-toast" role="status" style={msg.bad ? { background: "#8e1b17" } : undefined}>
          <span style={{ display: "inline-flex", gap: 10, alignItems: "center" }}><Icon name={msg.bad ? "alert" : "check"} size={18} />{msg.text}</span>
        </div>
      )}
    </div>
  );
}
