"use client";

/**
 * Live list under the scanner: the names that just went through this station —
 * gate check-ins in Entry mode, people given food in a meal / snacks window.
 * Polls every 8 seconds (only while the tab is visible) and right after a scan
 * on this phone, so it also shows what OTHER phones at the same station did.
 */
import { useEffect, useState } from "react";
import { PLATE_LABEL, plateColor, type PlateColors } from "@/lib/food";
import type { RecentList } from "@/lib/checkin/recent";
import { recentScansAction } from "./recent-actions";

export default function RecentScans({ mode, bump, colors }: { mode: string; bump: number; colors: Partial<PlateColors> }) {
  const [list, setList] = useState<RecentList | null>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const r = await recentScansAction(mode).catch(() => null);
      if (alive) setList(r);
    };
    load();
    const t = setInterval(load, 8000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [mode, bump]);

  // a different station starts collapsed again
  useEffect(() => setMore(false), [mode]);

  if (!list) return null;
  const rows = more ? list.rows : list.rows.slice(0, 8);
  const food = mode !== "entry";

  return (
    <div className="festive-card p-4 mt-6">
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <p className="font-bold text-sm">
          {food ? "🍽" : "✅"} {list.title}
        </p>
        <p className="text-xs tabular-nums" style={{ color: "var(--ink-soft)" }}>
          {list.total} so far · newest first
        </p>
      </div>
      {list.rows.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
          {food ? "Nobody given yet." : "Nobody checked in yet."}
        </p>
      ) : (
        <ul className="divide-y" style={{ borderColor: "var(--line)" }}>
          {rows.map((r) => (
            <li key={r.key} className="py-2 flex items-center gap-3 text-sm" style={{ borderColor: "var(--line)" }}>
              {food && <span className="w-3 h-3 rounded-full shrink-0" style={{ background: r.plate ? plateColor(r.plate, colors) : "#bbb" }} />}
              <span className="flex-1 min-w-0">
                <span className="font-semibold">{r.name}</span>
                <span className="block text-xs truncate" style={{ color: "var(--ink-soft)" }}>
                  {r.conf}
                  {food ? (r.plate ? ` · ${PLATE_LABEL[r.plate].long}` : "") : r.pass ? ` · ${r.pass}` : ""}
                  {r.by ? ` · by ${r.by}` : ""}
                </span>
              </span>
              <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color: "var(--ink-soft)" }}>
                {r.at}
              </span>
            </li>
          ))}
        </ul>
      )}
      {list.rows.length > 8 && (
        <button className="text-xs underline underline-offset-4 mt-2 opacity-80 hover:opacity-100" onClick={() => setMore((v) => !v)}>
          {more ? "Show fewer" : `Show the last ${list.rows.length}`}
        </button>
      )}
    </div>
  );
}
