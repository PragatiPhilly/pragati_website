import { notFound, redirect } from "next/navigation";
import { eventDateLine } from "@/lib/event-dates";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { getActiveEvent, getEventBySlug } from "@/lib/queries/events";
import { getSession } from "@/lib/auth/session";
import { getConfig } from "@/lib/system-config";
import RegisterFlow, { type FlowEvent, type FlowMemberContext } from "./RegisterFlow";
import Header from "@/components/site/Header";
import ThemeWorld from "@/components/site/ThemeWorld";
import Link from "next/link";
import { eventHasEnded } from "@/lib/season";

export const dynamic = "force-dynamic";
export const metadata = { title: "Register" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string; mode?: string; concert?: string }>;
}) {
  const { event: slugParam, mode, concert } = await searchParams;

  // ── the day-of kiosk is no longer a public URL ──────────────────────────
  // It used to be this page with four steps hidden, reachable by anyone with
  // the link, taking counter-payable orders that nothing could attribute to a
  // volunteer. Walk-ins are now taken at the staffed desk behind a login.
  // Staff who follow an old link are sent there; everybody else just gets the
  // ordinary registration page, so no bookmarked link 404s on event day.
  if (mode === "dayof") {
    const staff = await getSession();
    if (staff && ["admin", "super_admin", "volunteer"].includes(staff.role)) redirect("/admin/desk");
  }

  const base = slugParam ? { slug: slugParam } : await getActiveEvent();
  // Between events nothing is current (spec/21): say so, don't 404 an old link.
  if (!base) {
    const { listPublishedEvents } = await import("@/lib/queries/events");
    const soon = (await listPublishedEvents()).filter((e) => !eventHasEnded(e));
    if (soon.length > 0) redirect(`/events/${soon[0].slug}`);
    return (
      <ThemeWorld>
        <Header />
        <div className="mx-auto max-w-lg px-5 py-24 text-center">
          <p className="font-[family-name:var(--font-bangla)] text-xl mb-1" style={{ color: "var(--sindoor)" }}>আসছে বছর আবার হবে</p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-black mb-3">Nothing to register for just now</h1>
          <p className="leading-relaxed" style={{ color: "var(--ink-soft)" }}>
            Registration for our next celebration will open here. Already booked? Your tickets are under <Link href="/lookup" className="underline underline-offset-4">Find my tickets</Link>.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="btn-primary">Become a member</Link>
            <Link href="/events" className="btn-secondary">See events</Link>
          </div>
        </div>
      </ThemeWorld>
    );
  }
  const full = await getEventBySlug(base.slug);
  if (!full || full.status !== "published") notFound();

  // The event is over (its end time has passed) — nothing left to sell. Say so
  // warmly instead of offering passes for days that have already happened.
  // submitRegistration enforces the same rule server-side. Spec: 16-post-event-mode.md
  if (eventHasEnded(full)) {
    return (
      <ThemeWorld>
        <Header />
        <div className="mx-auto max-w-lg px-5 py-24 text-center">
          <p className="text-5xl mb-4">🪔</p>
          {full.nameBengali && (
            <p className="font-[family-name:var(--font-bangla)] text-xl mb-1" style={{ color: "var(--sindoor)" }}>
              {full.nameBengali} সুসম্পন্ন
            </p>
          )}
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-black mb-3">
            {full.name} has ended — thank you!
          </h1>
          <p className="leading-relaxed" style={{ color: "var(--ink-soft)" }}>
            Online registration is closed. Registration for our next celebration will open here soon.
            Already booked? Your tickets are still under <Link href="/lookup" className="underline underline-offset-4">Find my tickets</Link>.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="btn-primary">Become a member →</Link>
            <Link href="/events" className="btn-secondary">See events</Link>
          </div>
        </div>
      </ThemeWorld>
    );
  }

  // On the calendar, but its passes aren't set up yet: nothing to sell.
  if (full.ticketTypes.length === 0) {
    return (
      <ThemeWorld>
        <Header />
        <div className="mx-auto max-w-lg px-5 py-24 text-center">
          <p className="text-5xl mb-4">🪔</p>
          {full.nameBengali && (
            <p className="font-[family-name:var(--font-bangla)] text-xl mb-1" style={{ color: "var(--sindoor)" }}>
              {full.nameBengali}
            </p>
          )}
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-black mb-3">
            {`Tickets for ${full.name} aren’t on sale yet`}
          </h1>
          <p className="leading-relaxed" style={{ color: "var(--ink-soft)" }}>
            {eventDateLine(full.startsAt, full.endsAt)}. Registration opens here closer to the day. Members hear first.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={`/events/${full.slug}`} className="btn-primary">About {full.name}</Link>
            <Link href="/signup" className="btn-secondary">Become a member</Link>
          </div>
        </div>
      </ThemeWorld>
    );
  }

  const session = await getSession();
  let memberCtx: FlowMemberContext | null = null;
  if (session?.memberId) {
    const db = getDb();
    const [member] = await db.select().from(schema.members).where(eq(schema.members.id, session.memberId));
    if (member) {
      const family = await db
        .select()
        .from(schema.familyMembers)
        .where(eq(schema.familyMembers.memberId, member.id));
      memberCtx = {
        isActiveMember: member.membershipStatus === "active",
        primaryName: `${member.primaryFirstName} ${member.primaryLastName}`,
        email: session.email,
        phone: member.phone ?? "",
        family: family.map((f) => ({
          firstName: f.firstName,
          lastName: f.lastName ?? "",
          relationship: f.relationship,
          dateOfBirth: f.dateOfBirth,
          foodPref: (f.foodPref ?? "non_veg") as "veg" | "non_veg" | "kid",
          isMember: f.isMember,
        })),
      };
    }
  }

  const discountMode = (await getConfig<string>("member_discount_mode")) as "per_adult" | "whole_family";
  const idleResetSeconds = await getConfig<number>("dayof_idle_reset_seconds");

  // Emergency kill-switches (Admin → Settings, no redeploy needed)
  const paused = (await getConfig<string>("registration_paused")) === "yes";
  const squareEnabled = (await getConfig<string>("payments_square_enabled")) !== "no";
  const zelleEnabled = (await getConfig<string>("payments_zelle_enabled")) === "yes";
  const membershipPriceCents = Number(await getConfig<number>("membership_annual_price_cents")) || 3500;
  const { cardFeeRate } = await import("@/lib/payments/card-fee");
  const feeRate = await cardFeeRate();
  const adultMealMinAge = Number(await getConfig<number>("adult_meal_min_age")) || 12;
  const memberMode = ((await getConfig<string>("member_mode")) === "verify" ? "verify" : "honor") as "honor" | "verify";
  const { getDonationMode, DONATION_COPY } = await import("@/lib/donation-mode");
  const donateCopy = DONATION_COPY[await getDonationMode()];
  if (paused) {
    const pauseMessage = await getConfig<string>("registration_pause_message");
    return (
      <ThemeWorld>
        <Header />
        <div className="mx-auto max-w-lg px-5 py-24 text-center">
          <p className="text-5xl mb-4">🪔</p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-black mb-3">
            Registration is taking a short break
          </h1>
          <p className="leading-relaxed" style={{ color: "var(--ink-soft)" }}>{pauseMessage}</p>
        </div>
      </ThemeWorld>
    );
  }

  const flowEvent: FlowEvent = {
    id: full.id,
    name: full.name,
    nameBengali: full.nameBengali,
    slug: full.slug,
    days: (full.days as { key: string; label: string; date: string }[] | null) ?? [],
    ticketTypes: full.ticketTypes.map((t) => ({
      id: t.id,
      name: t.name,
      ageBand: t.ageBand,
      dayKeys: (t.dayKeys as string[] | null) ?? null,
      withFood: t.withFood,
      checkInStart: t.checkInStart ?? null,
      priceMemberCents: t.priceMemberCents,
      priceNonmemberCents: t.priceNonmemberCents,
      onlineClosed: !!t.onlineClosedAt,
    })),
  };

  return (
    <ThemeWorld>
      <Header />
      <RegisterFlow
        event={flowEvent}
        member={memberCtx}
        // Always false now — the staffed desk replaced the public kiosk. The
        // prop stays because RegisterFlow's kiosk affordances are still the
        // right shape if a self-serve tablet is ever wanted again.
        dayOfMode={false}
        discountMode={discountMode}
        idleResetSeconds={idleResetSeconds}
        squareEnabled={squareEnabled}
        zelleEnabled={zelleEnabled}
        membershipPriceCents={membershipPriceCents}
        concertDay={concert ?? null}
        memberMode={memberMode}
        donateTitle={donateCopy.regTitle}
        donateIntro={donateCopy.regIntro}
        donateLineLabel={donateCopy.lineLabel}
        donateLineLabelLong={donateCopy.lineLabelLong}
        adultMealMinAge={adultMealMinAge}
        cardFeeRate={feeRate}
      />
    </ThemeWorld>
  );
}
