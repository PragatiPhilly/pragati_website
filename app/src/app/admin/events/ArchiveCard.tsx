"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLensAction } from "../lens-actions";
import type { EventSummary } from "@/lib/seasons";

const usd = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** A closed event's frozen final numbers + one click to load it everywhere (spec/19). */
export default function ArchiveCard({ eventId, summary, closedAt, closedBy }: { eventId: string; summary: EventSummary; closedAt: string; closedBy: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const open = (href: string) =>
    start(async () => {
      await setLensAction(eventId);
      router.push(href);
    });
  const cell = (label: string, value: string, sub?: string) => (
    <div className="a-stat">
      <span className="a-sm">{label}</span>
      <b className="a-num">{value}</b>
      {sub && <span className="a-sm">{sub}</span>}
    </div>
  );
  return (
    <div>
      <h2 className="a-h3" style={{ margin: "0 0 4px" }}>Final numbers</h2>
      <p className="a-sm" style={{ margin: "0 0 12px" }}>
        Frozen {new Date(closedAt).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "long", day: "numeric", year: "numeric" })}
        {closedBy ? ` by ${closedBy}` : ""}. Nothing was deleted.
      </p>
      <div className="a-stats">
        {cell("Registrations", String(summary.registrations.paid), `${summary.registrations.online} online, ${summary.registrations.walkIn} walk-in`)}
        {cell("People", String(summary.people.total), `${summary.people.adults} adults, ${summary.people.children} children, ${summary.people.under5} under 5`)}
        {cell("Collected", usd(summary.money.collected), `tickets ${usd(summary.money.tickets)}`)}
        {cell("Donations", usd(summary.money.donations), `${summary.donations.count} gifts`)}
        {cell("Membership dues", usd(summary.money.memberships))}
        {cell("Checked in", String(summary.checkedIn), "passes scanned")}
        {cell("Refunded", usd(summary.money.refunded), summary.money.outstanding ? `${usd(summary.money.outstanding)} still unpaid` : undefined)}
        {summary.plates ? cell("Plates", String(summary.plates.given + summary.plates.offList), `${summary.plates.offList} off-list`) : cell("Card fees", usd(summary.money.fees))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        <button className="a-btn sm ink" disabled={pending} onClick={() => open("/admin")}>
          {pending ? "Loading…" : "Open this event across the admin"}
        </button>
        <button className="a-btn sm" disabled={pending} onClick={() => open("/admin/registrations")}>
          Registrations
        </button>
        <button className="a-btn sm" disabled={pending} onClick={() => open("/admin/payments")}>
          Payments
        </button>
        <a className="a-btn sm quiet" href={`/api/admin/export/registrations?event=${eventId}`}>
          Registrations CSV
        </a>
        <a className="a-btn sm quiet" href={`/api/admin/export/payments?event=${eventId}`}>
          Payments CSV
        </a>
      </div>
    </div>
  );
}
