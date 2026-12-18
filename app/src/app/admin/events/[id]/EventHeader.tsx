/**
 * The top of an event's pages: its date, name and state, and the two tabs
 * (Overview, Details and passes). Server component.
 */
import Link from "next/link";
import Icon from "@/components/admin/Icon";
import { kindOf, LOOKS } from "@/config/year";
import { countdownWords, kindColours, whenWords } from "@/config/calendar-model";
import { TZ } from "@/lib/tz";

type E = { id: string; name: string; nameBengali: string | null; theme: string; startsAt: Date; endsAt: Date; status: string; venueName: string | null };

export default function EventHeader({ e, tab, isCurrent, archived }: { e: E; tab: "overview" | "details"; isCurrent: boolean; archived: boolean }) {
  const kind = kindOf(e.theme);
  const c = kindColours(kind.value);
  const look = LOOKS.find((l) => l.value === kind.look)?.name ?? "Year-round";
  const d = (o: Intl.DateTimeFormatOptions, x = e.startsAt) => x.toLocaleDateString("en-US", { timeZone: TZ, ...o });
  const many = d({ day: "numeric", month: "numeric" }) !== d({ day: "numeric", month: "numeric" }, e.endsAt) && +e.endsAt - +e.startsAt > 18 * 3600_000;
  const now = new Date();
  return (
    <header style={{ marginBottom: 18 }}>
      <Link href={`/admin/events?year=${d({ year: "numeric" })}`} className="a-back">
        <Icon name="back" size={16} />
        Calendar {d({ year: "numeric" })}
      </Link>
      <div className="a-evhead">
        <span className="a-date big" style={{ background: c.tint, color: c.ink }}>
          <span className={many ? "d range" : "d"}>{many ? `${d({ day: "numeric" })}–${d({ day: "numeric" }, e.endsAt)}` : d({ day: "numeric" })}</span>
          <span className="m">{d({ month: "short" })}</span>
          <span className="w">{many ? `${d({ weekday: "short" })} to ${d({ weekday: "short" }, e.endsAt)}` : d({ weekday: "long" })}</span>
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 className="a-h1" style={{ marginBottom: 2 }}>
            {e.name}
          </h1>
          {e.nameBengali && (
            <p className="bn" lang="bn" style={{ margin: 0, fontSize: 19, fontWeight: 600, color: "var(--ink-2)" }}>
              {e.nameBengali}
            </p>
          )}
          <p className="a-sub" style={{ margin: "4px 0 8px" }}>
            {whenWords(e.startsAt, e.endsAt, { year: true })}, {e.venueName ?? "venue to come"}
          </p>
          <span className="a-evmeta" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <span className="a-chip" style={{ background: c.tint, color: c.ink }}>{kind.en}</span>
            {isCurrent && <span className="a-chip ink">Current event</span>}
            {e.status === "published" ? <span className="a-chip ok">On the website</span> : e.status === "draft" ? <span className="a-chip warn">Hidden from the website</span> : <span className="a-chip">{e.status === "cancelled" ? "Cancelled" : "Archived"}</span>}
            {archived && <span className="a-chip">Closed, numbers kept</span>}
            <span className="a-chip">Look: {look}</span>
          </span>
        </div>
        <span className="a-evleft a-num" style={{ fontSize: 18, color: "var(--red)", fontWeight: 700 }}>{countdownWords(e.startsAt, e.endsAt, now)}</span>
      </div>
      <nav className="a-tabs inpage" aria-label="Event pages" style={{ marginTop: 16 }}>
        <Link href={`/admin/events/${e.id}`} aria-current={tab === "overview" ? "page" : undefined}>
          Overview
        </Link>
        <Link href={`/admin/events/${e.id}/edit`} aria-current={tab === "details" ? "page" : undefined}>
          Details and passes
        </Link>
      </nav>
    </header>
  );
}
