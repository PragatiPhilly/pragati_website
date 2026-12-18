/**
 * Homepage for the two water worlds: the lotus lake (Saraswati Puja) and the
 * Boishakh river. Same page, same live data; the words come from
 * config/festivals.ts, the skin from styles/worlds.css, and the moving picture
 * from src/worlds. Each section's data-stop is where the camera goes for it.
 */
import Link from "next/link";
import { FESTIVALS } from "@/config/festivals";
import { kindOf } from "@/config/year";
import { eventSections, loadHome, shortDates, type HomeEvent } from "@/lib/home";
import { eventHasEnded } from "@/lib/season-model";
import { isOneDay, timesUnset } from "@/lib/event-dates";
import { TZ, easternYmd } from "@/lib/tz";
import PhotoSlideshow from "@/components/site/PhotoSlideshow";
import FloatingRegister from "@/components/site/FloatingRegister";
import ScrollToTop from "@/components/site/ScrollToTop";
import WorldStage from "./WorldStage";
import Until from "./Until";
import { Banner, Boards, EventCards, Fee, Heading, Magazine, Numbers } from "./parts";
import { FoodBlock, ProgrammeBlock, ScheduleBlock } from "./sections";

const long = (d: Date) => d.toLocaleDateString("en-US", { timeZone: TZ, weekday: "long", month: "long", day: "numeric", year: "numeric" });
const clock = (d: Date) => d.toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });

export default async function FestivalHome({ look }: { look: "saraswati" | "boishakh" }) {
  const home = await loadHome();
  const { now } = home;
  const c = FESTIVALS[look];
  const mine = (e: HomeEvent | null) => !!e && kindOf(e.theme).look === look;
  const fest = mine(home.current) ? home.current : (home.upcoming.find(mine) ?? null);
  const isCurrent = !!fest && fest === home.current;
  const recap = isCurrent ? home.recap : null;
  const numbers = isCurrent && home.numbers?.card ? home.numbers : null;
  // Register only for an event with passes to sell (a calendar entry may have none yet).
  const open = !!fest && fest.passes > 0 && !recap && !eventHasEnded(fest, now) && (!isCurrent || !!home.registerFor);
  const registerHref = fest ? `/register?event=${fest.slug}` : "/register";
  const year = +easternYmd(fest?.startsAt ?? now).slice(0, 4);
  // The event's own Schedule, Programme and Food, and the switches for the rest (Admin → Website).
  const own = await eventSections(fest, now);
  const on = home.sections;
  const over = !!fest && eventHasEnded(fest, now);

  const cta = open ? (
    <Link className="wd-btn a" href={registerHref} data-register-cta>{c.register}</Link>
  ) : (
    <Link className="wd-btn a" href="/signup">Become a member</Link>
  );

  return (
    <div className="world-home">
      <WorldStage look={look} />
      <ScrollToTop />
      {open && <FloatingRegister label={c.register} />}

      <section id="hero" data-stop="hero" className="wd-sec wd-hero">
        <div className="wd-wrap">
          <div className="wd-glass wd-say">
            <Heading as="h1" bn={c.titleBn(year)}>{c.title}</Heading>
            <p className="wd-lead">{c.lead}</p>
            <div className="wd-acts">
              {cta}
              {own.schedule ? <a className="wd-btn b" href="#day">See the day</a> : own.food ? <a className="wd-btn b" href="#menu">See the menu</a> : null}
            </div>
          </div>
          <div className="wd-glass wd-when">
            {recap ? (
              <Numbers card={recap} foot={fest ? [shortDates(fest, now), fest.venueName].filter(Boolean).join(", ") : undefined} />
            ) : numbers ? (
              <Numbers card={numbers.card!} foot={numbers.foot || undefined} />
            ) : (
              <When fest={fest} now={now} />
            )}
          </div>
        </div>
        <Banner home={home} />
      </section>

      {own.schedule && <ScheduleBlock s={own.schedule} kind={look} flyer={own.flyer} eventId={own.eventId!} />}
      {own.programme && <ProgrammeBlock p={own.programme} kind={look} home={home} slug={fest!.slug} isCurrent={isCurrent} over={over} />}
      {own.food && <FoodBlock f={own.food} kind={look} caterer={own.caterer} ticketsHref={open && fest ? `/events/${fest.slug}#tickets` : null} />}

      {on.about && (
      <section id="about" data-stop="about" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-glass wd-pane wd-r">
            <Heading bn={c.aboutBn}>{c.about}</Heading>
            <blockquote>
              <p className="wd-bn" lang="bn">{c.quoteBn}</p>
              <p className="wd-tr">{c.quote}</p>
            </blockquote>
            <p className="wd-lead">{c.aboutText}</p>
            <div className="wd-acts"><Link className="wd-btn b" href="/about">Read our story</Link></div>
          </div>
        </div>
      </section>
      )}

      <section id="come" data-stop="come" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-glass wd-pane wd-l">
            {recap ? (
              <>
                <Heading bn={c.thanksBn}>Thank you for coming home.</Heading>
                {recap.message && <p className="wd-lead">{recap.message}</p>}
                <div className="wd-acts">
                  {recap.ctaLabel && recap.ctaHref && <a className="wd-btn a" href={recap.ctaHref}>{recap.ctaLabel}</a>}
                  <Link className="wd-btn b" href="/signup">Become a member</Link>
                </div>
              </>
            ) : (
              <>
                <Heading bn={c.comeBn}>{c.come}</Heading>
                <p className="wd-lead">{c.comeText}</p>
                {fest && <p className="wd-strong">{[long(fest.startsAt), fest.venueName].filter(Boolean).join(", ")}</p>}
                <div className="wd-acts">
                  {cta}
                  <Link className="wd-btn b" href="/lookup">Find my tickets</Link>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {on.events && (
      <section id="events" data-stop="events" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-head">
            <Heading bn="সারা বছরের উৎসব">This year’s calendar</Heading>
            <Link className="wd-btn b" href="/events">All events</Link>
          </div>
          <EventCards home={home} />
        </div>
      </section>
      )}

      {on.people && (
      <section id="people" data-stop="people" className="wd-sec">
        <div className="wd-wrap">
          <Heading bn="নেতৃত্ব">The people who make it happen</Heading>
          <Boards />
        </div>
      </section>
      )}

      {on.magazine && (
      <section id="magazine" data-stop="people" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-glass wd-pane wd-magpane">
            {home.slides.length > 0 && <div className="wd-slides"><PhotoSlideshow photos={home.slides} /></div>}
            <Magazine home={home} />
          </div>
        </div>
      </section>
      )}

      {on.verse && (
      <section id="verse" data-stop="mantra" className="wd-sec wd-c wd-verse">
        <div className="wd-wrap">
          <p className="wd-bn" lang="bn">{c.verseBn.map((l) => <span key={l}>{l}</span>)}</p>
          <p className="wd-tr">{c.verse}</p>
        </div>
      </section>
      )}

      {(on.membership || on.donate) && (
      <section id="join" data-stop="join" className="wd-sec">
        <div className="wd-wrap wd-join">
          {on.membership && (
            <>
              <div className="wd-glass wd-pane">
                <Heading bn={c.joinBn}>{c.join}</Heading>
                <p className="wd-lead">{c.joinText}</p>
              </div>
              <div className="wd-glass wd-pane wd-fee"><Fee home={home} /></div>
            </>
          )}
          {on.donate && (
            <div className="wd-glass wd-give">
              <div>
                <h3>{c.give}</h3>
                <p>{home.donation.homeIntro}</p>
              </div>
              <Link className="wd-btn b" href="/donate">{home.donation.homeCta}</Link>
            </div>
          )}
        </div>
      </section>
      )}
    </div>
  );
}

/** Before the day: Pragati's own date if there is one, else the festival's. */
function When({ fest, now }: { fest: HomeEvent | null; now: Date }) {
  const timed = !!fest && !timesUnset(fest.startsAt, fest.endsAt);
  if (fest && fest.startsAt <= now)
    return (
      <>
        <p className="wd-kick">Happening now</p>
        <h3>{fest.name}</h3>
        <p>{timed && isOneDay(fest.startsAt, fest.endsAt) ? `Until ${clock(fest.endsAt)}` : `Until ${long(fest.endsAt)}`}{fest.venueName ? `, ${fest.venueName}` : ""}. Come and join us.</p>
      </>
    );
  if (fest)
    return (
      <>
        <h3>{fest.name}<br />{long(fest.startsAt)}</h3>
        <Until at={fest.startsAt.toISOString()} now={now.toISOString()} />
        <p>
          {[isOneDay(fest.startsAt, fest.endsAt) ? (timed ? `${clock(fest.startsAt)} to ${clock(fest.endsAt)}` : null) : `Until ${long(fest.endsAt)}`, fest.venueName].filter(Boolean).join(", ") ||
            "Times and venue will be announced here."}
        </p>
      </>
    );
  return (
    <>
      <h3>Date to come</h3>
      <p>Pragati’s date and venue will be announced here.</p>
    </>
  );
}
