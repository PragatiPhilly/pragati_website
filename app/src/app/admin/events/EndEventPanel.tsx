"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { endEventAction } from "./actions";

/**
 * The "event is done" switch (spec/21): archive the current event and let the
 * website land on the year-round look. Two presses, and it says what happens.
 */
export default function EndEventPanel({ name, over, pujoDonations, restarts }: { name: string; over: boolean; pujoDonations: boolean; restarts?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [generic, setGeneric] = useState(pujoDonations);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  const go = () =>
    start(async () => {
      const r = await endEventAction(generic);
      if (!r.ok) return setErr(r.error);
      router.push(`/admin/events?done=${encodeURIComponent(r.message)}`);
      router.refresh();
    });

  return (
    <div className="mt-4 rounded-2xl p-4" style={{ background: over ? "var(--accent-soft)" : "transparent", border: "1px solid var(--line)" }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <strong>{over ? `${name} is over.` : `${name} is on.`}</strong>{" "}
          <span style={{ color: "var(--ink-soft)" }}>
            {over ? "Switch it off and the website goes back to the year-round planet." : "When it is done, switch it off here."}
          </span>
        </p>
        {!open && (
          <button className={`${over ? "btn-primary" : "btn-secondary"} !py-2 !px-5 text-sm`} onClick={() => setOpen(true)}>
            End this event
          </button>
        )}
      </div>
      {open && (
        <div className="mt-3">
          <ul className="grid gap-1.5 text-sm" style={{ color: "var(--ink-soft)" }}>
            <li>The website changes to the year-round look straight away, and {name} moves to “Just celebrated”.</li>
            <li>Online registration and concert tickets for {name} close.</li>
            <li>Its final numbers are frozen here, and every admin tab can still open it. Nothing is deleted.</li>
            <li>Changed your mind? Press “Make current again” on {name} and it all comes back.</li>
            {restarts && <li>{restarts} is waiting. To go straight to it instead, use “Start the next event” on the Events page.</li>}
          </ul>
          {pujoDonations && (
            <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="h-5 w-5" checked={generic} onChange={(e) => setGeneric(e.target.checked)} />
              Change “Pujo Sponsorship” back to “Donate” across the site
            </label>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-primary !py-2.5 !px-6 text-sm" disabled={pending} onClick={go}>
              {pending ? "Switching off…" : `Yes, end ${name}`}
            </button>
            <button className="btn-secondary !py-2.5 !px-6 text-sm" disabled={pending} onClick={() => setOpen(false)}>
              Keep it on
            </button>
          </div>
          {err && <p className="mt-3 text-sm font-semibold" style={{ color: "var(--sindoor)" }} role="alert">{err}</p>}
        </div>
      )}
    </div>
  );
}
