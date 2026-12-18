"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import type { FindItem } from "@/lib/admin/search-index";

const KIND_TITLE: Record<FindItem["kind"], string> = { page: "Pages", setting: "Settings", event: "Events", action: "Do something" };
const ORDER: FindItem["kind"][] = ["page", "setting", "event", "action"];

/** Score an item for a query; 0 = no match. Every word typed must appear somewhere. */
export function scoreItem(item: FindItem, q: string): number {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  const label = item.label.toLowerCase();
  const hay = `${label} ${item.sub.toLowerCase()} ${item.words.toLowerCase()}`;
  let score = 0;
  for (const w of words) {
    if (!hay.includes(w)) return 0;
    score += label.startsWith(w) ? 6 : label.includes(w) ? 4 : item.words.toLowerCase().includes(w) ? 2 : 1;
  }
  return score + (item.kind === "page" ? 1 : 0);
}

/**
 * The search box: "/" or Ctrl/⌘-K from anywhere in the admin. Finds a page, a
 * setting (and opens it highlighted), an event, or an action.
 */
export default function CommandPalette({ items, open, onClose }: { items: FindItem[]; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
      setTimeout(() => input.current?.focus(), 10);
    }
  }, [open]);

  const results = useMemo(() => {
    if (!q.trim()) {
      // Before typing: the pages, so the box doubles as a map of the admin.
      return items.filter((i) => i.kind === "page" || i.id === "a:add");
    }
    return items
      .map((i) => ({ i, s: scoreItem(i, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 24)
      .map((x) => x.i);
  }, [q, items]);

  const grouped = useMemo(() => {
    const flat: FindItem[] = [];
    const groups = ORDER.map((k) => ({ k, list: results.filter((r) => r.kind === k) })).filter((g) => g.list.length);
    groups.forEach((g) => flat.push(...g.list));
    return { groups, flat };
  }, [results]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (!open) return null;

  const go = (it: FindItem) => {
    onClose();
    if (it.external) window.open(it.href, "_blank", "noopener");
    else router.push(it.href);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((s) => Math.min(grouped.flat.length - 1, s + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === "Enter") {
      const it = grouped.flat[sel];
      if (it) go(it);
    } else if (e.key === "Escape") onClose();
  };

  let n = -1;
  return (
    <div className="a-pal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="presentation">
      <div className="a-pal" role="dialog" aria-modal="true" aria-label="Find a page, a setting or an event">
        <div className="a-pal-in">
          <Icon name="search" size={22} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Find a page, a setting or an event: zelle, banner, Durga…"
            aria-label="Search the admin"
            role="combobox"
            aria-expanded="true"
            aria-controls="a-pal-results"
            aria-activedescendant={grouped.flat[sel] ? `pal-${sel}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className="a-btn sm" onClick={onClose}>Close</button>
        </div>
        <div className="a-pal-list" ref={list} id="a-pal-results" role="listbox" aria-label="Results">
          {grouped.groups.map((g) => (
            <div key={g.k} role="group" aria-label={KIND_TITLE[g.k]}>
              <p className="a-pal-h">{q.trim() ? KIND_TITLE[g.k] : g.k === "page" ? "Everything in the admin" : KIND_TITLE[g.k]}</p>
              {g.list.map((it) => {
                n += 1;
                const i = n;
                return (
                  <button
                    key={it.id}
                    id={`pal-${i}`}
                    data-i={i}
                    type="button"
                    role="option"
                    aria-selected={i === sel}
                    className="a-pal-item"
                    onMouseMove={() => setSel(i)}
                    onClick={() => go(it)}
                  >
                    <span className="a-pal-ic"><Icon name={it.icon} size={18} /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <b>{it.label}</b>
                      <small>{it.sub}</small>
                    </span>
                    {i === sel && <Icon name="chevron" size={16} />}
                  </button>
                );
              })}
            </div>
          ))}
          {q.trim() && grouped.flat.length === 0 && <p className="a-pad a-sub">Nothing matches “{q}”. Try another word, such as fee, zelle, photos or members.</p>}
        </div>
        <div className="a-pal-foot">
          <span>↑ ↓ to move</span>
          <span>Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
