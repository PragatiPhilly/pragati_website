"use client";

import { useRouter } from "next/navigation";

/** Switch to another event's sections, keeping the same tab. */
export default function EventPicker({ events, current, tab }: { events: { id: string; label: string }[]; current: string; tab: string }) {
  const router = useRouter();
  return (
    <select className="a-in" aria-label="Event" value={current} onChange={(e) => router.push(`/admin/website/event/${e.target.value}?tab=${tab}`)} style={{ width: "auto", maxWidth: "100%" }}>
      {events.map((e) => (
        <option key={e.id} value={e.id}>
          {e.label}
        </option>
      ))}
    </select>
  );
}
