/**
 * The year as a strip (spec/22-admin.md): months along a line, each event a
 * coloured tag on its date, today in red. Tags alternate above and below the
 * line so close dates don't collide. Plain HTML: no script.
 */
import Link from "next/link";
import { kindOf } from "@/config/year";
import { kindColours } from "@/config/calendar-model";
import { TZ, easternYmd } from "@/lib/tz";

type E = { id: string; name: string; theme: string; startsAt: Date; endsAt: Date; status: string };

const DAY = 86_400_000;
const at = (ymd: string) => Date.parse(`${ymd}T12:00:00Z`);

export default function YearRuler({ year, events, now = new Date(), link = true }: { year: number; events: E[]; now?: Date; link?: boolean }) {
  const today = easternYmd(now);
  // Show December before the year too when today falls in it, so "today" is on the strip.
  const startYmd = today >= `${year - 1}-12-01` && today < `${year}-01-01` ? `${year - 1}-12-01` : `${year}-01-01`;
  const t0 = at(startYmd), t1 = at(`${year + 1}-01-01`), span = (t1 - t0) / DAY;
  const pct = (ymd: string) => Math.max(0, Math.min(100, ((at(ymd) - t0) / DAY / span) * 100));
  const months: { label: string; left: number }[] = [];
  for (let m = startYmd.startsWith(String(year - 1)) ? -1 : 0; m < 12; m++) {
    const y = m < 0 ? year - 1 : year, mm = m < 0 ? 12 : m + 1;
    const ymd = `${y}-${String(mm).padStart(2, "0")}-01`;
    months.push({ label: new Date(at(ymd)).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }), left: pct(ymd) });
  }
  const list = events.filter((e) => easternYmd(e.startsAt).startsWith(String(year))).sort((a, b) => +a.startsAt - +b.startsAt);
  const todayIn = today >= startYmd && today < `${year + 1}-01-01`;
  return (
    <div className="a-ruler-wrap">
      <div className="a-ruler" role="img" aria-label={`${list.length} events in ${year}: ${list.map((e) => `${e.name}, ${e.startsAt.toLocaleDateString("en-US", { timeZone: TZ, month: "long", day: "numeric" })}`).join("; ")}`}>
        {months.map((m) => (
          <span key={m.label + m.left} className="mo" style={{ left: `${m.left}%` }}>{m.label}</span>
        ))}
        <span className="axis" />
        {list.map((e, i) => {
          const c = kindColours(kindOf(e.theme).value);
          const p = pct(easternYmd(e.startsAt));
          const left = `${p}%`;
          const cls = p > 72 ? "tag end" : "tag";
          const down = i % 2 === 1;
          const when = e.startsAt.toLocaleDateString("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" });
          const body = (
            <>
              {e.name.replace(/\s*\b20\d\d\b/, "")}
              <small>{when}{e.status !== "published" ? ", hidden" : ""}</small>
            </>
          );
          return (
            <span key={e.id}>
              <span className="stem" style={{ left, height: down ? 56 : 8 }} />
              <span className="pin" style={{ left, background: c.ink }} />
              {link ? (
                <Link href={`/admin/events/${e.id}`} className={cls} style={{ left, top: down ? 100 : 52, background: c.tint, color: c.ink, opacity: e.status === "published" ? 1 : 0.75 }}>{body}</Link>
              ) : (
                <span className={cls} style={{ left, top: down ? 100 : 52, background: c.tint, color: c.ink }}>{body}</span>
              )}
            </span>
          );
        })}
        {todayIn && (
          <span className="today" style={{ left: `${pct(today)}%` }}>
            <span>Today</span>
          </span>
        )}
      </div>
    </div>
  );
}
