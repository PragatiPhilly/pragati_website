/** Pieces every world homepage shares. Server components; the skins live in styles/worlds.css. */
import Link from "next/link";
import type { ReactNode } from "react";
import LeadershipBoards from "@/components/site/LeadershipBoards";
import MagazineShelf from "@/components/site/MagazineShelf";
import { comingKinds, kindOf, usualLine, type EventKind } from "@/config/year";
import { shortDates, type Home, type HomeEvent } from "@/lib/home";
import type { Recap } from "@/lib/season-model";
import { formatCents } from "@/lib/pricing";

export const Heading = ({ bn, children, as: As = "h2" }: { bn: string; children: ReactNode; as?: "h1" | "h2" }) => (
  <As className="wd-h">
    <span className="wd-bn" lang="bn">{bn}</span>
    {children}
  </As>
);

/** A label strip from Admin → Settings → Home banner. */
export function Banner({ home }: { home: Home }) {
  if (!home.banner) return null;
  const { text, href, cta } = home.banner;
  return (
    <Link href={href} className="wd-banner">
      <span>{text}</span>
      {cta && <b>{cta}</b>}
    </Link>
  );
}

/** The thank-you card, or a past festival's numbers. */
export function Numbers({ card, foot }: { card: Recap; foot?: string }) {
  return (
    <>
      <p className="wd-kick">{card.kicker}</p>
      {card.titleBn && <p className="wd-bn" lang="bn">{card.titleBn}</p>}
      <h3>{card.title}</h3>
      {card.stats.length > 0 && (
        <dl className="wd-stats">
          {card.stats.map((s) => (
            <div key={s.label + s.text}>
              <dd>{s.text}</dd>
              <dt>{s.label}</dt>
            </div>
          ))}
        </dl>
      )}
      {foot && <p className="wd-fine">{foot}</p>}
    </>
  );
}

const Card = ({ href, kind, title, bn, sub, flag }: { href: string | null; kind: EventKind; title: string; bn?: string | null; sub: string; flag?: string }) => {
  const inner = (
    <>
      <span className="wd-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={kind.art} alt="" loading="lazy" />
      </span>
      <span className="wd-tx">
        {flag && <em>{flag}</em>}
        {bn && <span className="wd-bn" lang="bn">{bn}</span>}
        <strong>{title}</strong>
        <small>{sub}</small>
      </span>
    </>
  );
  return href ? <Link href={href} className="wd-card">{inner}</Link> : <div className="wd-card">{inner}</div>;
};

const where = (e: HomeEvent, now: Date) => [shortDates(e, now), e.venueName].filter(Boolean).join(", ");

/** What's on, what's just been, and what usually comes next. */
export function EventCards({ home, max = 5 }: { home: Home; max?: number }) {
  const { now, upcoming, past, current } = home;
  const first = current && upcoming.includes(current) ? current : upcoming[0];
  const list = [...(first ? [first] : []), ...upcoming.filter((e) => e !== first)].slice(0, max - 1);
  const last = past[0];
  const soon = comingKinds(now, list.map((e) => kindOf(e.theme).value)).slice(0, Math.max(0, max - list.length - (last ? 1 : 0)));
  return (
    <div className="wd-cards">
      {list.map((e, i) => (
        <Card key={e.id} href={`/events/${e.slug}`} kind={kindOf(e.theme)} title={e.name} bn={e.nameBengali} sub={where(e, now)} flag={i === 0 ? "Next" : undefined} />
      ))}
      {soon.map((k) => (
        <Card key={k.value} href={null} kind={k} title={k.en} bn={k.bn} sub={usualLine(k)} />
      ))}
      {last && <Card href={`/events/${last.slug}`} kind={kindOf(last.theme)} title={last.name} bn={last.nameBengali} sub={`${where(last, now)}. Thank you for coming.`} flag="Celebrated" />}
    </div>
  );
}

export const Boards = () => (
  <div className="wd-boards">
    <LeadershipBoards
      boards={[
        { src: "/about/committee-2026.jpg", alt: "Pragati Executive Committee 2026–2027 members", title: "Executive Committee", bn: "কার্যকরী সমিতি", meta: "2026–2027" },
        { src: "/about/trustees.jpg", alt: "Pragati Board of Trustees members", title: "Board of Trustees", bn: "অছি পরিষদ" },
      ]}
    />
  </div>
);

export const Magazine = ({ home }: { home: Home }) => (
  <div className="wd-mag">
    <MagazineShelf magazines={home.magazines} />
    <div>
      <Heading bn="প্রগতি পত্রিকা">Voices of our community, in print</Heading>
      <p className="wd-lead">
        Essays, poetry, recipes and art from our members, published every year.
        {home.magazines.length > 0 && " Tap a cover to browse the archive and download any year."}
      </p>
    </div>
  </div>
);

/** "$35", or "$35.50" when there are cents. */
export const dollars = (cents: number) => formatCents(cents).replace(/\.00$/, "");

const BENEFITS = ["Member pricing on every event", "Free annual Pragati magazine", "Seasonal social events", "Eligibility for Executive Committee positions", "Recognition on our website and in the magazine"];
export const Fee = ({ home }: { home: Home }) => (
  <>
    <p className="wd-price">{dollars(home.membershipCents)}</p>
    <p><span className="wd-bn" lang="bn">প্রতি পরিবার, প্রতি বছর</span> per family, per year</p>
    <ul className="wd-list">{BENEFITS.map((b) => <li key={b}>{b}</li>)}</ul>
    <Link className="wd-btn a" href="/signup">Become a member</Link>
  </>
);
