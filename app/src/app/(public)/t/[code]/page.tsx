/**
 * Live ticket page — what a phone camera opens when it scans a ticket QR.
 * Everyone sees the ticket's live status (valid / checked in / not paid).
 * Signed-in admins additionally get one-tap check-in right here.
 */
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { getSession } from "@/lib/auth/session";
import { ensureScanTables } from "@/lib/scans/ensure";
import { dayLabel, fmtClock, foodLabel } from "@/lib/ticket-labels";
import { dailyState, daysLabel, type EventDayLite } from "@/lib/checkin/daily";
import { isTicketVoided } from "@/lib/refunds";
import { plateForWindow } from "@/lib/foodline/rules";
import ScanCheckInButton from "./ScanCheckInButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ticket" };

export default async function TicketPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const db = getDb();
  const [ticket] = await db.select().from(schema.tickets).where(eq(schema.tickets.qrCode, code));
  if (!ticket) notFound();
  const [reg] = await db.select().from(schema.registrations).where(eq(schema.registrations.id, ticket.registrationId));
  const [event] = await db.select().from(schema.events).where(eq(schema.events.id, reg.eventId));
  const [type] = await db.select().from(schema.ticketTypes).where(eq(schema.ticketTypes.id, ticket.ticketTypeId));

  const session = await getSession();
  const isAdmin = session && ["admin", "super_admin", "volunteer"].includes(session.role);

  // A staff phone set up as a FOOD LINE station (Scan desk → a meal chip) that
  // scans with the camera app lands straight on this family's plates — the
  // whole booking, not just this one pass (spec/18). Nothing is given until
  // the volunteer taps, so landing there is never an action by itself.
  if (isAdmin) {
    const station = decodeURIComponent((await cookies()).get("pragati_station")?.value ?? "");
    if (station.startsWith("food:")) {
      const sid = station.slice(5);
      await ensureScanTables();
      const [win] = await db.select().from(schema.scanSessions).where(eq(schema.scanSessions.id, sid));
      if (win && win.status === "open" && win.eventId === reg.eventId)
        redirect(`/admin/checkin?w=${encodeURIComponent(sid)}&q=${encodeURIComponent(code)}`);
    }
  }
  // A pass cancelled after a refund behaves like an unpaid one: it never admits.
  const cancelled = await isTicketVoided(ticket.id);
  const paid = reg.status === "paid" && !cancelled;
  // Per day (lib/checkin/daily.ts): on an event day, "checked in" means
  // checked in TODAY, and a pass for another day says so.
  const evDays = (event?.days as EventDayLite[] | null) ?? [];
  const day = await dailyState(ticket, type?.dayKeys, evDays);
  const checkedIn = !!day.inAt;
  const wrongDay = paid && day.wrongDay;
  const inAtText = day.inAt
    ? day.inAt.toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" })
    : "";

  // Open food windows for this event — staff jump to the whole booking's
  // plates at the food line from here (the camera-app path on iPhones).
  let openMealSessions: { id: string; label: string }[] = [];
  if (isAdmin && !cancelled) {
    await ensureScanTables();
    const open = await db
      .select()
      .from(schema.scanSessions)
      .where(and(eq(schema.scanSessions.eventId, reg.eventId), eq(schema.scanSessions.status, "open")));
    openMealSessions = open.map((s) => ({ id: s.id, label: s.label }));
  }

  // Today's food windows (meals and snacks) for this pass. The QR that got
  // them in at the gate is the same one the food line scans, so a late arrival
  // can check in and go straight to the snack line.
  type FoodToday = { id: string; label: string; kind: string; open: boolean; gets: boolean; givenAt: string | null };
  let foodToday: FoodToday[] = [];
  if (paid && day.today && type) {
    await ensureScanTables();
    const todayKey = day.today.key;
    const wins = (await db.select().from(schema.scanSessions).where(eq(schema.scanSessions.eventId, reg.eventId))).filter(
      (w) => w.dayKey === todayKey || w.dayKey === "all"
    );
    const given = wins.length
      ? await db
          .select()
          .from(schema.ticketScans)
          .where(and(eq(schema.ticketScans.ticketId, ticket.id), inArray(schema.ticketScans.sessionId, wins.map((w) => w.id))))
      : [];
    const order: Record<string, number> = { breakfast: 0, lunch: 1, snacks: 2, dinner: 3 };
    foodToday = wins
      .sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9))
      .map((w) => {
        const g = given.find((x) => x.sessionId === w.id);
        return {
          id: w.id,
          label: w.label.split(" · ").pop() ?? w.label,
          kind: w.kind,
          open: w.status === "open",
          gets: plateForWindow(ticket, type, { kind: w.kind, dayKey: todayKey }, evDays.map((d) => d.key)).plate !== null,
          givenAt: g
            ? g.scannedAt.toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" })
            : null,
        };
      });
  }
  const foodNames = foodToday.filter((f) => f.gets).map((f) => f.label);

  const status = cancelled
    ? { label: "CANCELLED — this pass was refunded", bg: "rgba(200,16,46,0.12)", fg: "var(--sindoor)", icon: "⛔" }
    : !paid
    ? { label: "NOT VALID — payment pending", bg: "rgba(200,16,46,0.12)", fg: "var(--sindoor)", icon: "⛔" }
    : wrongDay
      ? { label: `NOT FOR TODAY — valid ${daysLabel(day.covered, evDays)}`, bg: "rgba(200,16,46,0.12)", fg: "var(--sindoor)", icon: "📅" }
      : checkedIn && !isAdmin
        ? { label: `You're checked in${day.today ? " today" : ""} · ${inAtText}`, bg: "rgba(92,138,58,0.15)", fg: "var(--leaf-deep)", icon: "✅" }
      : checkedIn
        ? { label: `Already checked in${day.today ? " today" : ""} · ${inAtText}`, bg: "rgba(232,169,60,0.2)", fg: "var(--terracotta-deep)", icon: "🔁" }
        : { label: "VALID — ready to check in", bg: "rgba(92,138,58,0.15)", fg: "var(--leaf-deep)", icon: "✅" };

  return (
    // No data-force-light here: this page sits inside the public ThemeWorld,
    // whose Kali sky, header and phone cards are dark by design. Forcing the
    // light tokens put dark ink on those dark surfaces (unreadable on phones).
    // Every colour below is a theme token, so it reads in Durga and Kali alike.
    <div className="mx-auto max-w-md px-5 py-10">
      {/* status banner — the first thing the gate volunteer sees */}
      <div className="rounded-2xl px-5 py-4 mb-6 flex items-center gap-3 text-lg font-bold" style={{ background: status.bg, color: status.fg }}>
        <span className="text-2xl">{status.icon}</span> {status.label}
      </div>

      <div className="festive-card overflow-hidden">
        <div className="h-1.5 w-full" style={{ background: "linear-gradient(90deg, var(--marigold), var(--sindoor), var(--terracotta))" }} />
        <div className="p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] mb-1" style={{ color: "var(--terracotta)" }}>
            {event?.name}
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-black">
            {ticket.attendeeFirstName} {ticket.attendeeLastName}
          </h1>
          <div className="mt-4 grid gap-2 text-sm">
            <p>
              <span style={{ color: "var(--ink-soft)" }}>Pass:</span> <strong>{type?.name}</strong>
            </p>
            <p>
              <span style={{ color: "var(--ink-soft)" }}>Day:</span>{" "}
              <strong>{dayLabel(ticket.dayKey, (event?.days as { key: string; label?: string }[] | null) ?? [])}</strong>
              <span className="mx-2" style={{ color: "var(--line)" }}>|</span>
              <span style={{ color: "var(--ink-soft)" }}>Food:</span>{" "}
              <strong>{type?.ageBand === "concert" ? "No meal (concert)" : foodLabel(ticket.foodPref)}</strong>
            </p>
            {fmtClock(type?.checkInStart) && (
              <p>
                <span style={{ color: "var(--ink-soft)" }}>Entry from:</span> <strong>{fmtClock(type?.checkInStart)}</strong>
                <span style={{ color: "var(--ink-soft)" }}> — this pass won&apos;t scan before then</span>
              </p>
            )}
            <p>
              <span style={{ color: "var(--ink-soft)" }}>Booked by:</span> {reg.buyerName} ·{" "}
              <span className="font-mono text-xs">{reg.confirmationNumber}</span>
            </p>
          </div>

          {isAdmin && ticket.studentInfo != null && (
            <div className="mt-4 rounded-xl px-4 py-3 text-sm" style={{ background: "var(--accent-soft)" }}>
              <p className="font-bold mb-1">🎓 Student pass — check student ID</p>
              {(() => {
                const si = ticket.studentInfo as { eduEmail?: string; university?: string; city?: string; gradYear?: string };
                return (
                  <div style={{ color: "var(--ink-soft)" }}>
                    <p>
                      {[si.university, si.city].filter(Boolean).join(", ")}
                      {si.gradYear ? ` · grad ${si.gradYear}` : ""}
                    </p>
                    {si.eduEmail && <p className="font-mono text-xs break-all">{si.eduEmail}</p>}
                  </div>
                );
              })()}
            </div>
          )}

          {/* The pass QR — what the attendee shows at the gate. The gate
              volunteer scans it, which opens this same page on their (signed-in)
              phone with the one-tap check-in button below. */}
          {paid && (
            <div className="mt-6 flex flex-col items-center text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/qr/${code}?v=2`}
                alt={`Entry QR for ${ticket.attendeeFirstName} ${ticket.attendeeLastName ?? ""}`}
                width={224}
                height={224}
                className="w-56 h-56 rounded-2xl bg-white p-3"
                style={{ boxShadow: "var(--shadow)" }}
              />
              {/* Kept at full strength after check-in: the food line scans this same QR. */}
              <p className="mt-3 text-sm font-semibold" style={{ color: "var(--leaf-deep)" }}>
                {checkedIn
                  ? foodNames.length > 0
                    ? `Checked in${inAtText ? ` at ${inAtText}` : ""} — keep this QR, it's also your pass for ${foodNames.join(" & ").toLowerCase()}`
                    : `Checked in${inAtText ? ` at ${inAtText}` : ""}${day.today ? "" : " — this pass has been used"}`
                  : foodNames.length > 0
                    ? `Show this QR at the gate, then at ${foodNames.join(" & ").toLowerCase()} — one person`
                    : "Show this QR at the gate — admits one person"}
              </p>
              <p className="mt-1 font-mono text-[11px] break-all" style={{ color: "var(--ink-soft)" }}>
                {code}
              </p>
            </div>
          )}

          {foodToday.length > 0 && (
            <div className="mt-5 grid gap-1.5 text-sm">
              {foodToday.map((f) => (
                <p key={f.id} className="flex justify-between gap-3 rounded-xl px-3 py-2" style={{ background: "var(--accent-soft)" }}>
                  <span className="font-semibold">
                    {f.kind === "snacks" ? "🥟" : "🍛"} {f.label}
                  </span>
                  <span style={{ color: f.givenAt ? "var(--leaf-deep)" : "var(--ink-soft)" }} className="text-right">
                    {!f.gets
                      ? `not on this pass`
                      : f.givenAt
                        ? `✓ given ${f.givenAt}`
                        : f.open
                          ? "serving now — not given yet"
                          : "not given yet"}
                  </span>
                </p>
              ))}
            </div>
          )}

          {isAdmin && paid && !checkedIn && !wrongDay && <ScanCheckInButton ticketId={ticket.id} />}

          {isAdmin && wrongDay && (
            <p className="mt-6 text-sm rounded-xl px-4 py-3" style={{ background: "var(--accent-soft)" }}>
              This pass is for {daysLabel(day.covered, evDays)}, not today. Send them to the walk-in desk to change the day.
            </p>
          )}

          {isAdmin && (
            <div className="mt-6 grid gap-2.5">
              <Link href={`/admin/checkin?q=${encodeURIComponent(reg.confirmationNumber)}`} className="btn-secondary w-full justify-center !py-3">
                🎟 Whole booking at the gate — check in the family →
              </Link>
              {openMealSessions.map((m) => (
                <Link
                  key={m.id}
                  href={`/admin/checkin?w=${encodeURIComponent(m.id)}&q=${encodeURIComponent(code)}`}
                  className="btn-primary w-full justify-center !py-3.5 text-base"
                >
                  {`🍛 Food line · ${m.label} — whole booking's plates →`}
                </Link>
              ))}
            </div>
          )}

          {isAdmin && checkedIn && (
            <p className="mt-6 text-sm rounded-xl px-4 py-3" style={{ background: "var(--accent-soft)" }}>
              This pass was already used{day.today ? " today" : ""}{inAtText && ` at ${inAtText}`}. If the person in front of you hasn&apos;t entered yet, someone else scanned their ticket — check a photo ID against the booking name.
            </p>
          )}

          {!isAdmin && (
            <div className="mt-6 pt-5 border-t text-center" style={{ borderColor: "var(--line)" }}>
              <Link
                href={`/lookup?email=${encodeURIComponent(reg.buyerEmail)}&conf=${encodeURIComponent(reg.confirmationNumber)}`}
                className="btn-secondary !py-2 !px-5 text-sm inline-flex"
              >
                See all passes for {reg.confirmationNumber} →
              </Link>
              <p className="mt-4 text-xs" style={{ color: "var(--ink-soft)" }}>
                Gate volunteers: <Link href={`/login?next=/t/${code}`} className="underline underline-offset-4 font-semibold">sign in</Link> to check this pass in.
              </p>
            </div>
          )}
        </div>
      </div>

      {isAdmin && (
        <Link href="/admin/checkin" className="btn-secondary w-full justify-center mt-5 text-sm">
          ← Back to check-in desk
        </Link>
      )}
    </div>
  );
}
