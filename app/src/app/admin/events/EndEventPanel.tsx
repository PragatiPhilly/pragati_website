"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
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
    <div className={`a-endev${over ? " over" : ""}`}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        <p style={{ margin: 0, flex: "1 1 280px" }}>
          <b>{over ? `${name} is over.` : `${name} is on.`}</b>{" "}
          <span style={{ color: "var(--ink-2)" }}>{over ? "End it and the website goes back to the year-round planet." : "When it is done, end it here."}</span>
        </p>
        {!open && (
          <button className={`a-btn${over ? " pri" : ""}`} onClick={() => setOpen(true)}>
            End this event
          </button>
        )}
      </div>
      {open && (
        <div style={{ marginTop: 12 }}>
          <ul className="a-ticks">
            <li><Icon name="website" /><span>The website changes to the year-round look straight away, and {name} moves to “Just celebrated”.</span></li>
            <li><Icon name="lock" /><span>Online registration and concert tickets for {name} close.</span></li>
            <li><Icon name="book" /><span>Its final numbers are frozen, and every admin page can still open it. Nothing is deleted.</span></li>
            <li><Icon name="back" /><span>Changed your mind? Press “Make current again” on {name} and it all comes back.</span></li>
            {restarts && <li><Icon name="calendar" /><span>{restarts} is waiting. To go straight to it instead, use “Start the next event” on the Calendar.</span></li>}
          </ul>
          {pujoDonations && (
            <label className="a-check" style={{ marginTop: 12 }}>
              <input type="checkbox" checked={generic} onChange={(e) => setGeneric(e.target.checked)} />
              Change “Pujo Sponsorship” back to “Donate” across the site
            </label>
          )}
          <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button className="a-btn pri" disabled={pending} onClick={go}>
              {pending ? "Ending…" : `Yes, end ${name}`}
            </button>
            <button className="a-btn" disabled={pending} onClick={() => setOpen(false)}>
              Keep it on
            </button>
          </div>
          {err && <p className="a-note" style={{ marginTop: 12, marginBottom: 0, background: "var(--red-bg)" }} role="alert">{err}</p>}
        </div>
      )}
    </div>
  );
}
