import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { formatCents } from "@/lib/pricing";
import { getActiveEvent } from "@/lib/queries/events";
import StatusBadge from "@/components/admin/StatusBadge";
import { requireSectionAccess, sectionsForRole } from "@/lib/auth/access";
import EventLens from "@/components/admin/EventLens";
import { getLens, inLens, loadAttribution, paymentEventId, donationEventId } from "@/lib/seasons";
import { navBadges } from "@/lib/admin/needs";
import { loadSwitchboard } from "@/lib/admin/switchboard";
import { eventReadiness, loadCalendar } from "@/lib/calendar";
import { countdownWords, kindColours, whenWords } from "@/config/calendar-model";
import { kindOf } from "@/config/year";
import { TZ, easternYear } from "@/lib/tz";
import Icon from "@/components/admin/Icon";
import YearRuler from "@/components/admin/calendar/YearRuler";
import Switchboard from "@/components/admin/shell/Switchboard";
import EndEventPanel from "./events/EndEventPanel";
import type { IconName } from "@/lib/auth/sections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Home" };

type Need = { key: string; icon: IconName; text: string; sub?: string; href: string; tone?: "red" | "tur" };

export default async function AdminHome() {
  const session = await requireSectionAccess("dashboard");
  const allowed = new Set(await sectionsForRole(session.role));
  const staff = ["admin", "super_admin"].includes(session.role);
  const db = getDb();
  // (Loading this page used to cancel "expired" checkouts as a side effect.
  // Nothing cancels payments automatically any more — see lib/sweeper.ts.)
  const active = await getActiveEvent();

  // Money comes from the ledger, so the three streams are separable and the
  // cards reconcile with the Payments log. (registrations.total_cents can't do
  // this — it silently bundles in-checkout donations and membership dues.)
  // Everything event-shaped is seen through the event lens (spec/19): the
  // current event by default, or a past one picked in the switcher.
  const lens = await getLens();
  const attribution = await loadAttribution(db);
  const { listPayments } = await import("@/lib/ledger");
  const lensPays = (await listPayments()).filter((p) => inLens(paymentEventId(attribution, p), lens));
  const bucket = (k: string) => ({
    collected: lensPays.filter((p) => p.kind === k && p.status === "paid").reduce((n, p) => n + p.amountCents, 0),
    count: lensPays.filter((p) => p.kind === k && p.status === "paid").length,
  });
  const money = {
    registration: bucket("registration"),
    donation: bucket("donation"),
    membership: bucket("membership"),
    totalCollected: lensPays.filter((p) => p.status === "paid").reduce((n, p) => n + p.amountCents, 0),
    totalOutstanding: lensPays.filter((p) => p.status === "pending" || p.status === "pending_verification").reduce((n, p) => n + p.amountCents, 0),
  };
  const lensRegs = lens
    ? await db.select().from(schema.registrations).where(eq(schema.registrations.eventId, lens.event.id))
    : await db.select().from(schema.registrations);

  // Roster counts. All three statuses are reported so the numbers always add up
  // to the Members page row count.
  const memberRows = await db
    .select({ status: schema.members.membershipStatus, n: sql<number>`count(*)` })
    .from(schema.members)
    .groupBy(schema.members.membershipStatus);
  const memberCount = (s: string) => Number(memberRows.find((r) => r.status === s)?.n ?? 0);
  const activeMembers = memberCount("active");
  const awaitingMembers = memberCount("pending_payment");
  const inactiveMembers = memberCount("inactive");

  const paidRegs = { n: lensRegs.filter((r) => r.status === "paid").length };
  const zelleWaiting = lensRegs.filter((r) => r.status === "pending_zelle_verification");
  const pendingZelle = { n: zelleWaiting.length, amount: zelleWaiting.reduce((n, r) => n + r.totalCents, 0) };
  // Only tickets on registrations that were actually paid.
  const [tickets] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.tickets)
    .innerJoin(schema.registrations, eq(schema.tickets.registrationId, schema.registrations.id))
    .where(lens ? and(eq(schema.registrations.status, "paid"), eq(schema.registrations.eventId, lens.event.id)) : eq(schema.registrations.status, "paid"));
  const donations = {
    n: (await db.select().from(schema.donations)).filter((d) => d.status === "paid" && inLens(donationEventId(attribution, d.id), lens)).length,
  };
  const recent = [...lensRegs].sort((a, b) => +b.createdAt - +a.createdAt).slice(0, 8);

  // ── behind the scenes (fail-safe visibility) ──────────────────────
  const { getConfig } = await import("@/lib/system-config");
  const paused = (await getConfig<string>("registration_paused")) === "yes";
  const { getPostEventMode, isPostEvent } = await import("@/lib/season");
  const thankYouMode = isPostEvent(await getPostEventMode(), active);
  const squareOff = (await getConfig<string>("payments_square_enabled")) === "no";
  const zelleOff = (await getConfig<string>("payments_zelle_enabled")) === "no";
  const emailLive = (process.env.EMAIL_PROVIDER ?? "console") !== "console" && (!!process.env.BREVO_API_KEY || !!process.env.RESEND_API_KEY);
  const paymentsMode = process.env.PAYMENTS_MODE ?? "test";
  const [lastBackup] = await db.select().from(schema.emailLog).where(eq(schema.emailLog.template, "registration_backup")).orderBy(desc(schema.emailLog.createdAt)).limit(1);
  const [failedMail] = await db.select({ n: sql<number>`count(*)` }).from(schema.emailLog).where(eq(schema.emailLog.status, "failed"));
  const { ensureScanTables } = await import("@/lib/scans/ensure");
  await ensureScanTables();
  const [queuedMail] = await db.select({ n: sql<number>`count(*)` }).from(schema.emailOutbox).where(eq(schema.emailOutbox.status, "queued"));
  const [deadMail] = await db.select({ n: sql<number>`count(*)` }).from(schema.emailOutbox).where(eq(schema.emailOutbox.status, "failed"));
  const { sentToday } = await import("@/lib/email");
  const emailsUsed = await sentToday();
  // One-time backfills apply themselves on deploy; surface any that didn't take.
  const { dataMigrationStatus } = await import("@/lib/data-migrations");
  const failedMigrations = (await dataMigrationStatus()).filter((m) => m.status === "failed");
  type Health = { text: string; serious?: boolean; href?: string };
  const health = [
    paused && { text: "Registration is paused. Turn it back on in Settings or Live switches.", serious: true, href: "/admin/settings#registration_paused" },
    thankYouMode && { text: `${active?.name ?? "The current event"} is over: the homepage shows the thank-you card instead of Register.`, href: "/admin/website?part=thanks" },
    squareOff && { text: "Card payments are turned off.", href: "/admin/settings#payments_square_enabled" },
    zelleOff && { text: "Zelle is turned off.", href: "/admin/settings#payments_zelle_enabled" },
    !emailLive && { text: "Email is in console mode, so no real emails go out (set EMAIL_PROVIDER=live with a BREVO_API_KEY or RESEND_API_KEY)." },
    paymentsMode !== "live" && { text: "Payments are in test mode: no real money moves." },
    lastBackup?.status === "failed" && { text: "The last backup email failed. Check Sent emails.", serious: true, href: "/admin/emails" },
    !lastBackup && { text: "No backup email has been sent yet. Try “Email backup now” on Registrations.", href: "/admin/registrations" },
    Number(failedMail?.n ?? 0) > 0 && { text: `${failedMail.n} email ${Number(failedMail.n) === 1 ? "send has" : "sends have"} failed. They are retried by themselves; see Sent emails.`, href: "/admin/emails" },
    Number(queuedMail?.n ?? 0) > 5 && { text: `${queuedMail.n} emails are queued (digests and deferred). They go out every 15 minutes.` },
    Number(deadMail?.n ?? 0) > 0 && { text: `${deadMail.n} ${Number(deadMail.n) === 1 ? "email" : "emails"} gave up after 10 tries. Look in Sent emails.`, serious: true, href: "/admin/emails" },
    ...failedMigrations.map((m) => ({ text: `The one-time data fix “${m.key}” failed and will be retried by itself. Detail: ${m.detail ?? "none"}`, serious: true })),
  ].filter(Boolean) as Health[];

  // ── the calendar and the queues ──────────────────────────────────
  const now = new Date();
  const [{ events }, badges, board] = await Promise.all([
    loadCalendar(),
    navBadges(),
    staff ? loadSwitchboard().catch(() => null) : Promise.resolve(null),
  ]);
  const upcoming = events.filter((e) => e.endsAt > now && e.status !== "cancelled" && !e.archived && !e.isCurrent).sort((a, b) => +a.startsAt - +b.startsAt);
  const nextEv = upcoming[0] ?? null;
  const steps = nextEv ? await eventReadiness(nextEv) : [];
  const open = steps.filter((s) => !s.done && !s.optional);
  const current = events.find((e) => e.isCurrent) ?? null;
  const pujoDonations = (await getConfig<string>("donation_mode")) === "pujo";
  const year = nextEv ? easternYear(nextEv.startsAt) : easternYear(now);

  const needs: Need[] = [];
  if (badges.zelle && allowed.has("zelle")) needs.push({ key: "zelle", icon: "hourglass", text: `${badges.zelle} Zelle ${badges.zelle === 1 ? "payment" : "payments"} to confirm`, sub: "Families waiting for their tickets", href: "/admin/payments/pending-zelle", tone: "tur" });
  if (badges.reconciliation && allowed.has("reconciliation")) needs.push({ key: "rec", icon: "scale", text: `${badges.reconciliation} Square ${badges.reconciliation === 1 ? "payment doesn't" : "payments don't"} match`, sub: "Approve or dismiss each one", href: "/admin/reconciliation", tone: "tur" });
  if (badges.desk && allowed.has("desk")) needs.push({ key: "desk", icon: "receipt", text: `${badges.desk} walk-in desk ${badges.desk === 1 ? "follow-up" : "follow-ups"}`, sub: "Families missing an email or a payment", href: "/admin/desk", tone: "tur" });
  if (badges.messages && allowed.has("messages")) needs.push({ key: "msg", icon: "mail", text: `${badges.messages} ${badges.messages === 1 ? "message" : "messages"} from the website`, sub: "Not answered yet", href: "/admin/messages" });
  if (nextEv && open.length && allowed.has("events")) needs.push({ key: "next", icon: "check", text: `${nextEv.name}: ${open[0].title.toLowerCase()}`, sub: `${open.length} ${open.length === 1 ? "step" : "steps"} left before it can open`, href: `/admin/events/${nextEv.id}` });
  const serious = health.filter((h) => h.serious);
  if (serious.length) needs.push({ key: "health", icon: "alert", text: `${serious.length} ${serious.length === 1 ? "thing" : "things"} behind the scenes need a look`, sub: serious[0].text, href: "#health", tone: "red" });

  const hour = Number(now.toLocaleString("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }));
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = (session.name ?? "").trim().split(/\s+/)[0];

  const statCard = (label: string, value: string, sub: string, href: string, alert = false) => (
    <Link key={label} href={href} className={`a-statcard${alert ? " alert" : ""}`}>
      <span className="a-sm">{label}</span>
      <b className="a-num">{value}</b>
      <span className="a-sm">{sub}</span>
    </Link>
  );

  return (
    <div>
      <div className="a-head">
        <div>
          <h1 className="a-h1">{hello}{first ? `, ${first}` : ""}</h1>
          {board ? (
            <p className="a-sub a-sentence">
              {board.sentence.map((p, i) =>
                p.strong ? (
                  p.href && allowed.has(p.href.startsWith("/admin/website") ? "website" : "settings") ? (
                    <Link key={i} href={p.href}><b>{p.text}</b></Link>
                  ) : (
                    <b key={i}>{p.text}</b>
                  )
                ) : (
                  <span key={i}>{p.text}</span>
                ),
              )}
            </p>
          ) : (
            <p className="a-sub">Current event: <b>{active?.name ?? "none"}</b>.</p>
          )}
        </div>
        {allowed.has("events") && (
          <Link className="a-btn" href="/admin/events?add=1"><Icon name="plus" size={18} />Add an event</Link>
        )}
      </div>

      <div className="a-stack">
        {current && current.startsAt <= now && allowed.has("events") && (
          <div id="end" style={{ scrollMarginTop: 120 }}>
            <EndEventPanel name={current.name} over={current.endsAt <= now} pujoDonations={pujoDonations} restarts={nextEv?.name} />
          </div>
        )}

        <div className="a-home-grid">
          <section className="a-card" aria-labelledby="needs-h">
            <div className="a-card-h">
              <h2 className="a-h3" id="needs-h">Needs you</h2>
              <span className="a-sm">{needs.length ? `${needs.length} ${needs.length === 1 ? "thing" : "things"}` : "All clear"}</span>
            </div>
            {needs.length ? (
              <ul className="a-needs">
                {needs.map((n) => (
                  <li key={n.key}>
                    <Link href={n.href} className={n.tone ? `t-${n.tone}` : undefined}>
                      <span className="ic"><Icon name={n.icon} size={20} /></span>
                      <span className="tx"><b>{n.text}</b>{n.sub && <span>{n.sub}</span>}</span>
                      <Icon name="chevron" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="a-pad a-sub" style={{ margin: 0 }}>Nothing is waiting on anyone. Zelle, card checks, the desk and the inbox are all clear.</p>
            )}
          </section>

          {nextEv ? (
            <section className="a-card a-nextcard" aria-labelledby="next-ev-h" style={{ ["--k-tint" as string]: kindColours(kindOf(nextEv.theme).value).tint, ["--k-ink" as string]: kindColours(kindOf(nextEv.theme).value).ink }}>
              <div className="a-pad">
                <p className="a-sm" style={{ margin: 0 }}>Next on the calendar</p>
                <h2 className="a-h2" id="next-ev-h" style={{ margin: "2px 0 2px" }}>{nextEv.name}</h2>
                <p className="a-sub" style={{ margin: 0 }}>{whenWords(nextEv.startsAt, nextEv.endsAt, { year: true })}{nextEv.venueName ? `, ${nextEv.venueName}` : ""}</p>
                <p className="a-count a-num">{countdownWords(nextEv.startsAt, nextEv.endsAt, now)}</p>
                <div className="a-meter" aria-hidden><span style={{ width: `${Math.round((steps.filter((s) => s.done).length / Math.max(1, steps.length)) * 100)}%` }} /></div>
                <p className="a-sm" style={{ margin: "6px 0 12px" }}>
                  {steps.filter((s) => s.done).length} of {steps.length} ready{nextEv.status !== "published" ? ". Hidden from the website" : ""}{nextEv.passes ? `, ${nextEv.passes} ${nextEv.passes === 1 ? "pass" : "passes"}` : ", no passes yet"}
                </p>
                {allowed.has("events") && <Link className="a-btn sm ink" href={`/admin/events/${nextEv.id}`}>Get it ready</Link>}
              </div>
            </section>
          ) : (
            <section className="a-card a-pad">
              <h2 className="a-h3">Nothing on the calendar yet</h2>
              <p className="a-sub">Add the year's events and the homepage counts down to each one by itself.</p>
              {allowed.has("events") && <Link className="a-btn sm pri" href="/admin/events?add=1">Add an event</Link>}
            </section>
          )}
        </div>

        {events.some((e) => e.year === year) && (
          <section className="a-card" aria-labelledby="yr-h">
            <div className="a-card-h">
              <h2 className="a-h3" id="yr-h">{year} at a glance</h2>
              {allowed.has("events") && <Link className="a-btn sm quiet" href={`/admin/events?year=${year}`}>Open the calendar</Link>}
            </div>
            <div className="a-pad" style={{ paddingBottom: 6 }}>
              <YearRuler year={year} events={events.filter((e) => e.year === year && e.status !== "cancelled")} now={now} link={allowed.has("events")} />
            </div>
          </section>
        )}

        {board && (
          <section className="a-card" aria-labelledby="sw-h">
            <div className="a-card-h">
              <h2 className="a-h3" id="sw-h">Live switches</h2>
              <span className="a-sm">{session.role === "super_admin" ? "Each one changes the website at once, with an Undo" : "Only a super admin can flip these"}</span>
            </div>
            <Switchboard view={board} canFlip={session.role === "super_admin"} compact grid />
          </section>
        )}

        <section aria-labelledby="nums-h">
          <div className="a-head" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="a-h2" id="nums-h">Numbers{lens ? ` for ${lens.event.name}` : ""}</h2>
              <p className="a-sub">Money, bookings and donations for one event. Members are counted across all years.</p>
            </div>
          </div>
          <EventLens note="Money, registrations and donations below are for this event. Members are all years." />
          <Link href="/admin/payments" className="a-card a-total">
            <span>
              <span className="a-sm">Total collected</span>
              <b className="a-num">{formatCents(money.totalCollected)}</b>
              <span className="a-sm">Tickets, donations and membership dues. Open the Payments log</span>
            </span>
            <span className="a-total-split">
              {([
                ["Tickets", money.registration.collected],
                ["Donations", money.donation.collected],
                ["Memberships", money.membership.collected],
                ["Outstanding", money.totalOutstanding],
              ] as const).map(([label, amount]) => (
                <span key={label} className={label === "Outstanding" && amount > 0 ? "out" : undefined}>
                  <span className="a-sm">{label}</span>
                  <b className="a-num">{formatCents(amount)}</b>
                </span>
              ))}
            </span>
          </Link>
          <div className="a-statgrid">
            {statCard("Zelle to confirm", String(pendingZelle.n), `${formatCents(Number(pendingZelle.amount))} waiting to be checked`, "/admin/payments/pending-zelle", pendingZelle.n > 0)}
            {statCard("Paid registrations", String(paidRegs.n), `${formatCents(money.registration.collected)} in ticket sales`, "/admin/registrations")}
            {statCard("Tickets issued", String(tickets.n), "On paid registrations", "/admin/registrations")}
            {statCard("Active members", String(activeMembers), `${formatCents(money.membership.collected)} dues this event, ${awaitingMembers} awaiting${inactiveMembers > 0 ? `, ${inactiveMembers} inactive` : ""}`, "/admin/members")}
            {statCard("Donations", String(donations.n), `${formatCents(money.donation.collected)} received`, "/admin/donations")}
            {statCard("Scan tickets", "Open", "Check people in at the door", "/admin/checkin")}
            {statCard("Walk-in desk", "Open", "Cash, cheque, Zelle and card at the door", "/admin/desk")}
          </div>
        </section>

        <section className="a-card" aria-labelledby="recent-h">
          <div className="a-card-h">
            <h2 className="a-h3" id="recent-h">Latest bookings</h2>
            <Link className="a-btn sm quiet" href="/admin/registrations">All registrations</Link>
          </div>
          <div className="a-tablewrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Confirmation</th>
                  <th>Buyer</th>
                  <th>Total</th>
                  <th>Paid by</th>
                  <th>Status</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td className="a-num">{r.confirmationNumber}</td>
                    <td>{r.buyerName}</td>
                    <td className="a-num"><b>{formatCents(r.totalCents)}</b></td>
                    <td>{r.paymentMethod}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td className="a-sm">{r.createdAt.toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr>
                    <td colSpan={6} className="a-sub" style={{ textAlign: "center", padding: 24 }}>No bookings yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <details className="a-card a-behind" id="health" open={serious.length > 0}>
          <summary>
            <span className={`a-dot ${health.length === 0 ? "ok" : serious.length ? "red" : "tur"}`} aria-hidden />
            <b>Behind the scenes</b>
            <span className="a-sm">{health.length === 0 ? "All systems normal" : `${health.length} ${health.length === 1 ? "thing" : "things"} to know`}</span>
            <Icon name="chevron" size={18} />
          </summary>
          <div className="a-pad" style={{ paddingTop: 0 }}>
            <p className="a-sm" style={{ margin: "0 0 10px" }}>
              Emails sent in the last 24 hours: {emailsUsed}
              {Number(queuedMail?.n ?? 0) > 0 ? `, ${queuedMail.n} queued` : ""}. Last backup:{" "}
              {lastBackup ? `${lastBackup.status}, ${lastBackup.createdAt.toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : "never"}.
            </p>
            {health.length > 0 && (
              <ul className="a-ticks">
                {health.map((h) => (
                  <li key={h.text}>
                    <Icon name={h.serious ? "alert" : "eye"} />
                    <span>{h.href ? <Link href={h.href}>{h.text}</Link> : h.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
