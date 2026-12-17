/**
 * Homepage for the two water worlds: the lotus lake (Saraswati Puja) and the
 * Boishakh river. Same page, same live data; the words come from
 * config/festivals.ts, the skin from styles/worlds.css, and the moving picture
 * from src/worlds. Each section's data-stop is where the camera goes for it.
 */
import Link from "next/link";
import { FESTIVALS } from "@/config/festivals";
import { FESTIVAL_DAYS, kindOf } from "@/config/year";
import { loadHome, shortDates, type Home, type HomeEvent } from "@/lib/home";
import { eventHasEnded } from "@/lib/season-model";
import { flatten, fmtTime, timeLabel } from "@/lib/pujo-schedule/model";
import { formatCents } from "@/lib/pricing";
import { isOneDay } from "@/lib/event-dates";
import { TZ, easternYmd } from "@/lib/tz";
import PosterPanels from "@/components/site/PosterPanels";
import PastLineup from "@/components/site/PastLineup";
import PhotoSlideshow from "@/components/site/PhotoSlideshow";
import FloatingRegister from "@/components/site/FloatingRegister";
import ScrollToTop from "@/components/site/ScrollToTop";
import WorldStage from "./WorldStage";
import Until from "./Until";
import { Banner, Boards, EventCards, Fee, Heading, Magazine, Numbers } from "./parts";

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
  const open = !!fest && !recap && !eventHasEnded(fest, now) && (!isCurrent || !!home.registerFor);
  const registerHref = fest ? `/register?event=${fest.slug}` : "/register";
  const holy = FESTIVAL_DAYS[look]?.find((d) => +new Date(d.at) > +now) ?? null;
  const year = +easternYmd(fest?.startsAt ?? (holy ? new Date(holy.at) : now)).slice(0, 4);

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
              <a className="wd-btn b" href="#day">See the day</a>
            </div>
          </div>
          <div className="wd-glass wd-when">
            {recap ? (
              <Numbers card={recap} foot={fest ? [shortDates(fest, now), fest.venueName].filter(Boolean).join(", ") : undefined} />
            ) : numbers ? (
              <Numbers card={numbers.card!} foot={numbers.foot || undefined} />
            ) : (
              <When fest={fest} holy={holy} now={now} />
            )}
          </div>
        </div>
        <Banner home={home} />
      </section>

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

      <section id="day" data-stop="day" className="wd-sec wd-c">
        <div className="wd-wrap">
          <Heading bn={c.dayBn}>{c.day}</Heading>
          <Day home={home} rites={c.rites} />
        </div>
      </section>

      <section id="lineup" data-stop="stage" className="wd-sec">
        <div className="wd-wrap">
          <Heading bn={c.stageBn}>{c.stage}</Heading>
          {home.posters.length > 0 && isCurrent ? (
            recap ? <PastLineup acts={home.posters.slice(0, 4).map((photo) => ({ photo }))} /> : (
              <>
                <PosterPanels photos={home.posters} />
                <Passes home={home} slug={fest!.slug} />
              </>
            )
          ) : (
            <>
              <div className="wd-tiles">
                {c.stageTiles.map((t) => (
                  <div className="wd-glass" key={t.bn}>
                    <p className="wd-bn" lang="bn">{t.bn}</p>
                    <p>{t.en}</p>
                  </div>
                ))}
              </div>
              {!recap && <div className="wd-acts"><Link className="wd-btn b" href="/contact">Ask to perform</Link></div>}
            </>
          )}
        </div>
      </section>

      <section id="menu" data-stop="feast" className="wd-sec wd-c">
        <div className="wd-wrap">
          <div className="wd-glass wd-pane">
            <Heading bn={c.feastBn}>{c.feast}</Heading>
            <p className="wd-lead">{c.feastText}</p>
            <ul className="wd-bowls">
              {c.dishes.map((d, i) => (
                <li key={d.img} style={{ "--i": i } as React.CSSProperties}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span><img src={`/menu/dishes/${d.img}.webp`} alt="" loading="lazy" /></span>
                  {d.name}
                </li>
              ))}
            </ul>
            <p className="wd-fine">Photos from Unsplash show what each dish looks like; our kitchen’s plates will differ.</p>
          </div>
        </div>
      </section>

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

      <section id="events" data-stop="events" className="wd-sec">
        <div className="wd-wrap">
          <div className="wd-head">
            <Heading bn="সারা বছরের উৎসব">Festivals, food and music, together</Heading>
            <Link className="wd-btn b" href="/events">Full calendar</Link>
          </div>
          <EventCards home={home} />
        </div>
      </section>

      <section id="people" data-stop="people" className="wd-sec">
        <div className="wd-wrap">
          <Heading bn="নেতৃত্ব">The people who make it happen</Heading>
          <Boards />
          <div className="wd-glass wd-pane wd-magpane">
            {home.slides.length > 0 && <div className="wd-slides"><PhotoSlideshow photos={home.slides} /></div>}
            <Magazine home={home} />
          </div>
        </div>
      </section>

      <section id="verse" data-stop="mantra" className="wd-sec wd-c wd-verse">
        <div className="wd-wrap">
          <p className="wd-bn" lang="bn">{c.verseBn.map((l) => <span key={l}>{l}</span>)}</p>
          <p className="wd-tr">{c.verse}</p>
        </div>
      </section>

      <section id="join" data-stop="join" className="wd-sec">
        <div className="wd-wrap wd-join">
          <div className="wd-glass wd-pane">
            <Heading bn={c.joinBn}>{c.join}</Heading>
            <p className="wd-lead">{c.joinText}</p>
          </div>
          <div className="wd-glass wd-pane wd-fee"><Fee home={home} /></div>
          <div className="wd-glass wd-give">
            <div>
              <h3>{c.give}</h3>
              <p>{home.donation.homeIntro}</p>
            </div>
            <Link className="wd-btn b" href="/donate">{home.donation.homeCta}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Before the day: Pragati's own date if there is one, else the festival's. */
function When({ fest, holy, now }: { fest: HomeEvent | null; holy: { name: string; at: string } | null; now: Date }) {
  if (fest && fest.startsAt <= now)
    return (
      <>
        <p className="wd-kick">Happening now</p>
        <h3>{fest.name}</h3>
        <p>Until {isOneDay(fest.startsAt, fest.endsAt) ? clock(fest.endsAt) : long(fest.endsAt)}{fest.venueName ? `, ${fest.venueName}` : ""}. Come and join us.</p>
      </>
    );
  if (fest)
    return (
      <>
        <h3>{fest.name}<br />{long(fest.startsAt)}</h3>
        <Until at={fest.startsAt.toISOString()} now={now.toISOString()} />
        <p>{[isOneDay(fest.startsAt, fest.endsAt) ? `${clock(fest.startsAt)} to ${clock(fest.endsAt)}` : `Until ${long(fest.endsAt)}`, fest.venueName].filter(Boolean).join(", ")}</p>
      </>
    );
  if (holy)
    return (
      <>
        <h3>{holy.name}<br />{long(new Date(holy.at))}</h3>
        <Until at={holy.at} now={now.toISOString()} />
        <p>Pragati’s own date and venue will be announced here.</p>
      </>
    );
  return (
    <>
      <h3>Date to come</h3>
      <p>Pragati’s date and venue will be announced here.</p>
    </>
  );
}

/** The committee's schedule when it has been saved; until then, how the day usually runs. */
function Day({ home, rites }: { home: Home; rites: { bn: string; en: string }[] }) {
  const s = home.schedule;
  const one = s?.days.length === 1 && s.days[0].rites.length <= 8 ? s.days[0] : null;
  const beads = one ? one.rites.map((r) => ({ bn: r.bn ?? "", en: r.name, time: fmtTime(r.t) })) : s ? null : rites.map((r) => ({ ...r, time: "" }));
  return (
    <>
      {beads ? (
        <ol className="wd-arc" style={{ "--n": beads.length } as React.CSSProperties}>
          {beads.map((b, i) => {
            const x = beads.length === 1 ? 50 : 8 + (i / (beads.length - 1)) * 84;
            return (
              <li key={i} className="wd-glass" style={{ "--x": `${x}%`, "--y": `${(84 - 70 * Math.sin((Math.PI * x) / 100)).toFixed(1)}%` } as React.CSSProperties}>
                {b.time && <time>{b.time}</time>}
                {b.bn && <span className="wd-bn" lang="bn">{b.bn}</span>}
                <small>{b.en}</small>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="wd-days">
          {s!.days.map((d) => (
            <div key={d.date} className="wd-glass wd-pane">
              <h3>{d.en || d.date}{d.bn && <span className="wd-bn" lang="bn">{d.bn}</span>}</h3>
              <ol>
                {d.rites.map((r, i) => (
                  <li key={i}>
                    <time>{timeLabel(r)}</time>
                    <span>{r.name}{r.bn && <span className="wd-bn" lang="bn">{r.bn}</span>}{r.note && <small>{r.note}</small>}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
      {s ? (
        <div className="wd-acts wd-mid">
          <a className="wd-btn b" href={`/api/pujo-schedule/calendar?ids=${flatten(s.days).slice(0, 20).map((r) => r.id).join(",")}`}>Add to my calendar</a>
          {s.flyer?.download && <a className="wd-btn b" href={s.flyer.download} download={s.flyer.fileName}>Download the flyer</a>}
        </div>
      ) : (
        <p className="wd-fine">How the day usually runs. Timings will be posted here closer to the date.</p>
      )}
    </>
  );
}

function Passes({ home, slug }: { home: Home; slug: string }) {
  if (!home.passes.length) return null;
  return (
    <div className="wd-acts wd-mid">
      {home.passes.map((p) => {
        const day = Array.isArray(p.dayKeys) ? (p.dayKeys as string[])[0] : "";
        const price = p.priceNonmemberCents >= 0 ? p.priceNonmemberCents : p.priceMemberCents;
        return p.onlineClosedAt ? (
          <span key={p.id} className="wd-btn b" aria-disabled="true">{p.name}: tickets at the venue</span>
        ) : (
          <Link key={p.id} className="wd-btn a" href={`/register?event=${slug}&concert=${day ?? ""}`}>{p.name}, {formatCents(price)}</Link>
        );
      })}
    </div>
  );
}
