import { loadCalendar } from "@/lib/calendar";

/** The event the homepage is about: the current one, else the next, else the latest. */
export async function featuredEventId(): Promise<string | null> {
  const { events } = await loadCalendar();
  const now = new Date();
  const live = events.filter((e) => e.status !== "cancelled");
  return (
    live.find((e) => e.isCurrent)?.id ??
    live.filter((e) => e.endsAt > now).sort((a, b) => +a.startsAt - +b.startsAt)[0]?.id ??
    live.sort((a, b) => +b.startsAt - +a.startsAt)[0]?.id ??
    null
  );
}
