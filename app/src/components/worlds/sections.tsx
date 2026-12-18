/**
 * An event's own sections as the world looks draw them (spec/23-sections.md):
 * Schedule, Programme and Food. Durga and Kali draw the same data in the
 * classic page's own way (temple wall, thali). Server components; the skin is
 * styles/worlds.css.
 */
import Link from "next/link";
import { headingFor, dishImage, type Food, type Programme, type Schedule } from "@/lib/event-page/model";
import { flatten, fmtTime, timeLabel, type PublicFlyer } from "@/lib/pujo-schedule/model";
import { formatCents } from "@/lib/pricing";
import type { Caterer } from "@/lib/caterer";
import type { Home } from "@/lib/home";
import PosterPanels from "@/components/site/PosterPanels";
import PastLineup from "@/components/site/PastLineup";
import { Heading } from "./parts";

const dayName = (date: string) => (date ? new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }) : "");

/** The day hour by hour: beads on an arc for one short day, a column per day otherwise. */
export function ScheduleBlock({ s, kind, flyer, eventId, stop = "day" }: { s: Schedule; kind: string; flyer: PublicFlyer | null; eventId: string; stop?: string }) {
  const h = headingFor("schedule", kind, s);
  const one = s.days.length === 1 && s.days[0].rites.length <= 8 ? s.days[0] : null;
  const ids = flatten(s.days).slice(0, 20).map((r) => r.id).join(",");
  return (
    <section id="day" data-stop={stop} className="wd-sec wd-c">
      <div className="wd-wrap">
        <Heading bn={h.bn}>{h.en}</Heading>
        {one ? (
          <ol className="wd-arc" style={{ "--n": one.rites.length } as React.CSSProperties}>
            {one.rites.map((r, i, all) => {
              const x = all.length === 1 ? 50 : 8 + (i / (all.length - 1)) * 84;
              return (
                <li key={i} className="wd-glass" style={{ "--x": `${x}%`, "--y": `${(84 - 70 * Math.sin((Math.PI * x) / 100)).toFixed(1)}%` } as React.CSSProperties}>
                  <time>{fmtTime(r.t)}</time>
                  {r.bn && <span className="wd-bn" lang="bn">{r.bn}</span>}
                  <small>{r.name}</small>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="wd-days">
            {s.days.map((d) => (
              <div key={d.date} className="wd-glass wd-pane">
                <h3>
                  {d.en || dayName(d.date)}
                  {d.bn && <span className="wd-bn" lang="bn">{d.bn}</span>}
                </h3>
                {d.en && <p className="wd-fine" style={{ margin: "2px 0 0" }}>{dayName(d.date)}</p>}
                <ol>
                  {d.rites.map((r, i) => (
                    <li key={i}>
                      <time>{timeLabel(r)}</time>
                      <span>
                        {r.name}
                        {r.bn && <span className="wd-bn" lang="bn">{r.bn}</span>}
                        {r.note && <small>{r.note}</small>}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )}
        {one && <p className="wd-fine" style={{ marginTop: 18 }}>{dayName(one.date)}</p>}
        <div className="wd-acts wd-mid">
          <a className="wd-btn b" href={`/api/pujo-schedule/calendar?ids=${ids}&e=${eventId}`}>Add to my calendar</a>
          {flyer?.download && (
            <a className="wd-btn b" href={flyer.download} download={flyer.fileName}>
              Download the flyer
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

/** Who is on stage, or what is being played: tiles, and the concert posters with their tickets. */
export function ProgrammeBlock({ p, kind, home, slug, isCurrent, over, stop = "stage" }: { p: Programme; kind: string; home: Home; slug: string; isCurrent: boolean; over: boolean; stop?: string }) {
  const h = headingFor("programme", kind, p);
  const posters = p.posters ? home.posters : [];
  return (
    <section id="lineup" data-stop={stop} className="wd-sec">
      <div className="wd-wrap">
        <Heading bn={h.bn}>{h.en}</Heading>
        {p.intro && <p className="wd-lead" style={{ maxWidth: 760 }}>{p.intro}</p>}
        {posters.length > 0 &&
          (over ? (
            <PastLineup acts={posters.slice(0, 4).map((photo) => ({ photo }))} />
          ) : (
            <>
              <PosterPanels photos={posters} />
              {isCurrent && <Passes home={home} slug={slug} />}
            </>
          ))}
        {p.items.length > 0 && !over && (
          <div className="wd-tiles" style={{ gridTemplateColumns: `repeat(${Math.min(4, p.items.length)}, 1fr)` }}>
            {p.items.map((t, i) => (
              <div className="wd-glass" key={i}>
                {t.time && <time className="wd-ptime">{fmtTime(t.time)}</time>}
                {t.bn && <p className="wd-bn" lang="bn">{t.bn}</p>}
                {t.en && <p className="wd-ptitle">{t.en}</p>}
                {t.text && <p>{t.text}</p>}
              </div>
            ))}
          </div>
        )}
        {p.perform && !over && (
          <div className="wd-acts">
            <Link className="wd-btn b" href="/contact">Ask to perform</Link>
          </div>
        )}
      </div>
    </section>
  );
}

/** The concert passes, each a button to its own checkout. */
export function Passes({ home, slug }: { home: Home; slug: string }) {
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

const PLATE_WORDS = { veg: "Veg", nv: "Non-veg", both: "" } as const;

/** Each meal as a row of bowls, veg and non-veg marked, and what the children get. */
export function FoodBlock({ f, kind, caterer, ticketsHref, stop = "feast" }: { f: Food; kind: string; caterer: Caterer | null; ticketsHref: string | null; stop?: string }) {
  const h = headingFor("food", kind, f);
  const mixed = f.meals.some((m) => m.dishes.some((d) => d.plate !== "both"));
  return (
    <section id="menu" data-stop={stop} className="wd-sec wd-c">
      <div className="wd-wrap">
        <div className="wd-glass wd-pane">
          <Heading bn={h.bn}>{h.en}</Heading>
          {f.intro && <p className="wd-lead">{f.intro}</p>}
          {caterer && (
            <p className="wd-caterer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={caterer.logo.src} alt="" width={caterer.logo.width} height={caterer.logo.height} />
              <span>
                Cooked by {caterer.url ? <a href={caterer.url} target="_blank" rel="noreferrer">{caterer.name}</a> : caterer.name}
              </span>
            </p>
          )}
          <div className="wd-meals">
            {f.meals.map((m) => {
              const adults = m.dishes.filter((d) => !d.kids), kids = m.dishes.filter((d) => d.kids);
              return (
                <div key={m.id} className="wd-meal">
                  {(f.meals.length > 1 || m.time) && (
                    <h3>
                      {[m.date && f.meals.some((x) => x.date !== m.date) ? dayName(m.date) : "", m.label].filter(Boolean).join(", ")}
                      {m.time && <time>{fmtTime(m.time)}</time>}
                      {m.bn && <span className="wd-bn" lang="bn">{m.bn}</span>}
                    </h3>
                  )}
                  <ul className="wd-bowls" style={{ gridTemplateColumns: `repeat(${Math.min(6, Math.max(3, adults.length))}, 1fr)` }}>
                    {adults.map((d, i) => (
                      <li key={i} style={{ "--i": i } as React.CSSProperties} className={d.star ? "is-star" : undefined}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <span><img src={dishImage(d.photo)} alt="" loading="lazy" /></span>
                        {d.name}
                        {mixed && d.plate !== "both" && <em className={`wd-plate ${d.plate}`}>{PLATE_WORDS[d.plate]}</em>}
                        {d.bn && <small className="wd-bn" lang="bn">{d.bn}</small>}
                      </li>
                    ))}
                  </ul>
                  {kids.length > 0 && (
                    <p className="wd-kids">
                      <b>For children</b> {kids.map((d) => d.name + (mixed && d.plate !== "both" ? ` (${PLATE_WORDS[d.plate].toLowerCase()})` : "")).join(", ")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="wd-fine">
            {f.meals.some((m) => m.dishes.some((d) => d.photo)) ? "The photos show what each dish looks like; our kitchen’s plates will differ." : ""}
            {f.poster && (
              <>
                {" "}
                <a href={f.poster} target="_blank" rel="noreferrer">See the menu poster</a>.
              </>
            )}
          </p>
          {ticketsHref && (
            <div className="wd-acts wd-mid">
              <Link className="wd-btn b" href={ticketsHref}>Passes with food</Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
