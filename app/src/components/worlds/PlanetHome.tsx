/**
 * The year-round homepage: what the site is between festivals, and during
 * picnics, sports days and music nights. One stitched planet with a plot for
 * every part of the Pragati year. The plots come from config/year.ts and fill
 * themselves from Admin → Events.
 */
import Link from "next/link";
import { FESTIVAL_DAYS, YEAR, comingKinds, kindOf, usualLine, type EventKind } from "@/config/year";
import { eventsOfKind, loadHome, shortDates, type Home, type HomeEvent } from "@/lib/home";
import { eventHasEnded } from "@/lib/season-model";
import PhotoSlideshow from "@/components/site/PhotoSlideshow";
import ScrollToTop from "@/components/site/ScrollToTop";
import FloatingRegister from "@/components/site/FloatingRegister";
import { TZ } from "@/lib/tz";
import WorldStage from "./WorldStage";
import Until from "./Until";
import { Banner, Boards, Fee, Heading, Magazine, Numbers, dollars } from "./parts";

const RECENT = 300 * 864e5; // "celebrated" is worth saying for about ten months

export default async function PlanetHome() {
  const home = await loadHome();
  const { now, upcoming, past, registerFor, recap, current } = home;
  const next = (current && upcoming.includes(current) ? current : null) ?? upcoming[0] ?? null;
  // Nothing on the calendar: count down to the next festival day we know of.
  const holy = next ? null : Object.entries(FESTIVAL_DAYS).flatMap(([look, l]) => l!.map((d) => ({ ...d, kind: kindOf(look) }))).filter((d) => +new Date(d.at) > +now).sort((a, b) => +new Date(a.at) - +new Date(b.at))[0] ?? null;

  return (
    <div className="world-home">
      <WorldStage look="yearround" />
      <ScrollToTop />
      {registerFor && !recap && <FloatingRegister label={`Register for ${registerFor.name}`} />}

      <section id="hero" data-stop="hero" className="wd-sec wd-hero">
        <div className="wd-wrap">
          <div className="wd-say">
            <Heading as="h1" bn="বারো মাসে তেরো পার্বণ">A small planet that never stops celebrating</Heading>
            <p className="wd-lead">Thirteen festivals in twelve months, as the saying goes. Every one of ours is sewn onto this kantha. Turn it, tap a place, or scroll round the year.</p>
          </div>
          <div className="wd-patch wd-when">
            {recap ? (
              <Numbers card={recap} foot={current ? [shortDates(current, now), current.venueName].filter(Boolean).join(", ") : undefined} />
            ) : next ? (
              <>
                <p className="wd-bn" lang="bn">{next.nameBengali || "এর পরে"}</p>
                <h3>{next.startsAt <= now ? `On now: ${next.name}` : `Next: ${next.name}`}</h3>
                <p>{[shortDates(next, now), next.venueName].filter(Boolean).join(", ")}</p>
                {next.startsAt > now && <Until at={next.startsAt.toISOString()} now={now.toISOString()} />}
                <div className="wd-acts">
                  <EventButton e={next} home={home} main />
                </div>
              </>
            ) : holy ? (
              <>
                <p className="wd-bn" lang="bn">এর পরে {holy.kind.bn}</p>
                <h3>Next: {holy.kind.en}</h3>
                <p>{holy.name} is {new Date(holy.at).toLocaleDateString("en-US", { timeZone: TZ, weekday: "long", month: "long", day: "numeric" })}. Pragati’s date and venue to come.</p>
                <Until at={holy.at} now={now.toISOString()} />
                <div className="wd-acts"><a className="wd-btn a" href="#next">See what’s coming</a></div>
              </>
            ) : (
              <>
                <h3>The next celebration is being planned</h3>
                <p>Become a member and you’ll be the first to hear.</p>
                <div className="wd-acts"><Link className="wd-btn a" href="/signup">Become a member</Link></div>
              </>
            )}
          </div>
        </div>
        <Banner home={home} />
        <nav className="wd-tags" aria-label="Around the year">
          {YEAR.map((k, i) => (
            <a key={k.value} href={`#plot-${i}`} data-tag={i}>{k.en}</a>
          ))}
        </nav>
      </section>

      {YEAR.map((k, i) => <Plot key={k.value} kind={k} i={i} home={home} />)}

      <section id="next" data-stop="next" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-half">
            <Heading bn="সামনে কী আছে">What’s coming round</Heading>
            <ul className="wd-rows">
              {upcoming.slice(0, 5).map((e) => (
                <li key={e.id}><Link href={`/events/${e.slug}`}><b>{e.name}</b><span>{[shortDates(e, now), e.venueName].filter(Boolean).join(", ")}</span></Link></li>
              ))}
              {comingKinds(now, upcoming.map((e) => kindOf(e.theme).value)).slice(0, Math.max(0, 5 - upcoming.length)).map((k) => (
                <li key={k.value}><div><b>{k.en}</b><span>{usualLine(k)}</span></div></li>
              ))}
            </ul>
            <div className="wd-acts">
              <Link className="wd-btn a" href="/events">Full calendar</Link>
              <Link className="wd-btn b" href="/contact">Suggest an event</Link>
            </div>
          </div>
        </div>
      </section>

      {past.length > 0 && (
        <section id="past" data-stop="past" className="wd-sec wd-night">
          <div className="wd-wrap">
            <div className="wd-half wd-r">
              <Heading bn="এই তো সেদিন">Just celebrated</Heading>
              {past.slice(0, 2).map((e) => <Celebrated key={e.id} e={e} home={home} />)}
            </div>
          </div>
        </section>
      )}

      <section id="about" data-stop="about" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-half">
            <Heading bn="আমাদের লক্ষ্য, আমাদের পরিবার">Culture, compassion, continuity</Heading>
            <p className="wd-lead">Formed in 1972, Pragati is among the oldest Bengali organizations on the East Coast: one cloth, sewn by many hands, with room for every neighbour, friend and stranger who wants to pick up a needle.</p>
            <div className="wd-acts"><Link className="wd-btn a" href="/about">Read our story</Link></div>
          </div>
        </div>
      </section>

      <section id="people" data-stop="people" className="wd-sec wd-top">
        <div className="wd-wrap">
          <Heading bn="নেতৃত্ব">The hands that hold the needle</Heading>
          <Boards />
        </div>
      </section>

      <section id="magazine" data-stop="magazine" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-half wd-patch wd-pane">
            {home.slides.length > 0 && <div className="wd-slides"><PhotoSlideshow photos={home.slides} /></div>}
            <Magazine home={home} />
          </div>
        </div>
      </section>

      <section id="join" data-stop="join" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-half">
            <Heading bn="প্রগতি পরিবারের অংশ হোন">Sew your name in</Heading>
            <div className="wd-name">
              <label htmlFor="sew-name">Your name, in English or বাংলা. Watch the hoop.</label>
              <input id="sew-name" data-sew-name maxLength={26} autoComplete="off" placeholder="Type your name" />
            </div>
            <div className="wd-patch wd-pane wd-fee"><Fee home={home} /></div>
          </div>
        </div>
      </section>

      <section id="give" data-stop="give" className="wd-sec wd-night wd-c wd-top">
        <div className="wd-wrap">
          <Heading bn="আপনার আশীর্বাদে">{home.donation.homeTitle}</Heading>
          <p className="wd-lead">{home.donation.homeIntro}</p>
          <div className="wd-acts wd-mid"><Link className="wd-btn a" href="/donate">{home.donation.homeCta}</Link></div>
        </div>
      </section>

      <section id="again" data-stop="foot" className="wd-sec wd-night wd-c wd-again">
        <div className="wd-wrap">
          <p className="wd-bn" lang="bn">আসছে বছর আবার হবে</p>
          <p className="wd-lead">Aschhe bochhor abar hobe. Next year, again, we will meet.</p>
        </div>
      </section>
    </div>
  );
}

function EventButton({ e, home, main = false }: { e: HomeEvent; home: Home; main?: boolean }) {
  const open = !eventHasEnded(e, home.now) && (e !== home.current || !!home.registerFor);
  return open && (main || e === home.registerFor) ? (
    <Link className="wd-btn a" href={`/register?event=${e.slug}`} data-register-cta={main || undefined}>Register</Link>
  ) : (
    <Link className="wd-btn b" href={`/events/${e.slug}`}>See details</Link>
  );
}

/** One plot of the planet: what it is, and what is on the calendar for it. */
function Plot({ kind, i, home }: { kind: EventKind; i: number; home: Home }) {
  const { next, last } = eventsOfKind(home, kind.value);
  const recent = last && +home.now - +last.endsAt < RECENT ? last : null;
  return (
    <section id={`plot-${i}`} data-stop={`plot-${i}`} className={`wd-sec wd-plot${i % 2 ? " wd-flip" : ""}${kind.night ? " wd-night" : ""}`}>
      <div className="wd-wrap">
        <div className="wd-half">
          <Heading bn={kind.bn}>{kind.en}</Heading>
          <p className="wd-lead">{kind.line}</p>
          {next ? (
            <>
              <p className="wd-label">{next.name}: {[shortDates(next, home.now), next.venueName].filter(Boolean).join(", ")}</p>
              <div className="wd-acts"><EventButton e={next} home={home} /></div>
            </>
          ) : recent ? (
            <>
              <p className="wd-label">Celebrated {shortDates(recent, home.now)}</p>
              <div className="wd-acts"><Link className="wd-btn b" href={`/events/${recent.slug}`}>Look back</Link></div>
            </>
          ) : kind.value === "none" ? (
            <>
              <p className="wd-label">{kind.usual}</p>
              <div className="wd-acts"><Link className="wd-btn a" href="/contact">Suggest an event</Link></div>
            </>
          ) : kind.event === false ? (
            <div className="wd-acts"><Link className="wd-btn a" href="/signup">Become a neighbour, {dollars(home.membershipCents)} a year</Link></div>
          ) : (
            <p className="wd-label">{usualLine(kind)}</p>
          )}
        </div>
      </div>
    </section>
  );
}

function Celebrated({ e, home }: { e: HomeEvent; home: Home }) {
  const kind = kindOf(e.theme);
  return (
    <Link href={`/events/${e.slug}`} className="wd-patch wd-past">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={kind.art} alt="" loading="lazy" />
      <span>
        <span className="wd-bn" lang="bn">{e.nameBengali || kind.bn}</span>
        <strong>{e.name}</strong>
        <small>{[shortDates(e, home.now), e.venueName].filter(Boolean).join(", ")}</small>
      </span>
    </Link>
  );
}
