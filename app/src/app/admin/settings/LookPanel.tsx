/**
 * "Website look" (spec/21): what visitors see, why, and the pictures to choose
 * from. Automatic is the normal state; pinning is for exceptions.
 */
import Link from "next/link";
import { LOOKS, kindOf } from "@/config/year";
import { getLiveTheme, isTheme } from "@/lib/theme";
import { getActiveEvent, listPublishedEvents } from "@/lib/queries/events";
import { previewLookAction } from "@/lib/look-actions";
import { eventHasEnded } from "@/lib/season-model";
import { shortDates } from "@/lib/home";
import EndEventPanel from "../events/EndEventPanel";
import { setLookAction } from "./actions";

export default async function LookPanel({ setting, canEdit, pujoDonations }: { setting: string; canEdit: boolean; pujoDonations: boolean }) {
  const [live, active, events] = await Promise.all([getLiveTheme(), getActiveEvent(), listPublishedEvents()]);
  const now = new Date();
  const pinned = isTheme(setting);
  const liveLook = LOOKS.find((l) => l.value === live)!;
  const next = events.find((e) => e.startsAt > now && e.id !== active?.id);
  const why = pinned
    ? "You pinned this look. It stays until you change it here or start another event."
    : active
      ? `It follows the current event, ${active.name}.`
      : "No event is current, so the year-round look is showing.";
  const then = pinned
    ? null
    : active
      ? active.startsAt <= now
        ? null // the switch itself is right below
        : `When ${active.name} is done, end it here or on the Events page and the year-round look comes on.`
      : next
        ? `When you start ${next.name} (${shortDates(next, now)}), the site changes to ${LOOKS.find((l) => l.value === kindOf(next.theme).look)!.name}.`
        : "When you start the next event, its look comes on by itself.";

  return (
    <section id="look" className="festive-card p-6 scroll-mt-24">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={liveLook.still} alt="" className="w-full rounded-xl sm:w-64" style={{ aspectRatio: "16 / 10", objectFit: "cover" }} />
        <div>
          <p className="text-sm font-semibold" style={{ color: "var(--ink-soft)" }}>Website look: visitors see</p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-black leading-tight">{liveLook.name}</h2>
          <p className="mt-2 text-sm">{why}</p>
          {then && <p className="mt-1 text-sm" style={{ color: "var(--ink-soft)" }}>{then}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {pinned && canEdit && (
              <form action={setLookAction}>
                <input type="hidden" name="look" value="auto" />
                <button className="btn-primary !py-2 !px-5 text-sm">Go back to automatic</button>
              </form>
            )}
            <Link href="/admin/events" className="btn-secondary !py-2 !px-5 text-sm">Open Events</Link>
          </div>
        </div>
      </div>

      {active && active.startsAt <= now && <EndEventPanel name={active.name} over={eventHasEnded(active, now)} pujoDonations={pujoDonations} restarts={next?.name} />}

      <h3 className="mt-7 text-base font-bold">All the looks</h3>
      <p className="mt-1 text-sm" style={{ color: "var(--ink-soft)" }}>
        You normally don’t need to touch these: the site wears the look of whichever event is current. Preview shows a look to you alone. Pin puts it on for everyone, whatever the event is.
      </p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {LOOKS.map((l) => (
          <li key={l.value} className="flex flex-col overflow-hidden rounded-2xl" style={{ border: l.value === live ? "2px solid var(--sindoor)" : "1px solid var(--line)", background: "var(--card)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.still} alt={`The ${l.name} homepage`} loading="lazy" className="w-full" style={{ aspectRatio: "16 / 10", objectFit: "cover" }} />
            <div className="flex flex-1 flex-col p-4">
              <p className="flex flex-wrap items-center gap-2 font-bold">
                {l.name}
                {l.value === live && <span className="rounded-full px-2.5 py-0.5 text-xs" style={{ background: "var(--accent-soft)", color: "var(--sindoor)" }}>{pinned ? "Live, pinned" : "Live now"}</span>}
              </p>
              <p className="mt-0.5 text-sm" style={{ color: "var(--ink-soft)" }}>{l.when}</p>
              <p className="mt-2 flex-1 text-sm">{l.about}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <form action={previewLookAction}>
                  <input type="hidden" name="look" value={l.value} />
                  <button className="btn-secondary !py-1.5 !px-4 text-sm">Preview</button>
                </form>
                {canEdit && !(pinned && l.value === live) && (
                  <form action={setLookAction}>
                    <input type="hidden" name="look" value={l.value} />
                    <button className="btn-secondary !py-1.5 !px-4 text-sm">Pin this look</button>
                  </form>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
