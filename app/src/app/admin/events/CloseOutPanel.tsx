"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Icon from "@/components/admin/Icon";
import { closeOutAndSwitchAction } from "./actions";

/**
 * "Close <current> and make <next> current" — the one button (spec/19).
 * Says exactly what will happen before it happens; nothing is deleted.
 */
export default function CloseOutPanel({
  current,
  next,
}: {
  current: { name: string; regs: number; collected: string } | null;
  next: { id: string; name: string; when: string; published: boolean; passes: number };
}) {
  const router = useRouter();
  const [publish, setPublish] = useState(true);
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const go = () =>
    start(async () => {
      const r = await closeOutAndSwitchAction(next.id, publish);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      // This panel disappears once the switch is done (there is no "next" event
      // any more), so the confirmation travels with the page instead.
      const text = `${r.result.archived ? `${r.result.archived} is archived — ${r.result.tagged.donations} donation(s) and ${r.result.tagged.payments} dues/other payment(s) filed under it, final numbers frozen below. ` : ""}${r.result.nowCurrent} is now the current event${r.result.published ? " and online registration is open" : " (still a draft — publish it to open registration)"}.`;
      router.push(`/admin/events?done=${encodeURIComponent(text)}`);
      router.refresh();
    });

  if (next.passes === 0) {
    return (
      <div className="a-note info" style={{ margin: 0, alignItems: "center" }}>
        <Icon name="calendar" />
        <span style={{ flex: 1 }}>
          <b>Next up: {next.name}</b>, {next.when}. It needs at least one pass before it can be started{current ? ` and ${current.name} closed` : ""}.
        </span>
        <Link className="a-btn sm" href={`/admin/events/${next.id}/edit#passes`}>Add passes</Link>
      </div>
    );
  }

  return (
    <section className="a-card a-pad a-next" aria-labelledby="next-h">
      <p className="a-sm" style={{ margin: 0, color: "var(--red)", fontWeight: 700 }}>Start the next event</p>
      <h2 className="a-h2" id="next-h" style={{ margin: "4px 0 12px" }}>
        {current ? `Close ${current.name}, then start ${next.name}` : `Start ${next.name}`}
      </h2>
      <ul className="a-ticks">
        {current && (
          <li>
            <Icon name="book" />
            <span>
              <b>{current.name}</b> is kept, not deleted: {current.regs} registrations, {current.collected} collected. Its final numbers are frozen as a summary, and every page can load it again from the event switcher.
            </span>
          </li>
        )}
        {current && (
          <li>
            <Icon name="gift" />
            <span>Donations and membership dues that came in during {current.name} are filed under it.</span>
          </li>
        )}
        <li>
          <Icon name="spark" />
          <span>
            Home, Registrations, Payments, Donations, Kitchen and Food line start fresh for <b>{next.name}</b> ({next.when}, {next.passes} {next.passes === 1 ? "pass" : "passes"}).
          </span>
        </li>
        <li>
          <Icon name="website" />
          <span>The homepage features {next.name}; {current?.name ?? "the old event"} shows as a past event. Members are not affected.</span>
        </li>
      </ul>
      <div className="a-stack" style={{ gap: 8, marginTop: 14 }}>
        {!next.published && (
          <label className="a-check">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
            Show {next.name} on the website and open online registration now
          </label>
        )}
        <label className="a-check">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
          I&apos;ve checked {next.name}&apos;s date, venue and prices
        </label>
      </div>
      <button className="a-btn pri" style={{ marginTop: 14 }} disabled={pending || !sure || next.passes === 0} onClick={go}>
        {pending ? "Working…" : current ? `Close ${current.name} and start ${next.name}` : `Start ${next.name}`}
      </button>
      {msg && (
        <p className={`a-note${msg.ok ? " ok" : ""}`} style={{ marginTop: 12, marginBottom: 0 }} role="status">
          {msg.text}
        </p>
      )}
    </section>
  );
}
