import Link from "next/link";
import EventForm from "../EventForm";
import Icon from "@/components/admin/Icon";
import { requireSectionAccess } from "@/lib/auth/access";
import { suggestHomeBoxFor } from "@/lib/home-box-server";

export const dynamic = "force-dynamic";

export const metadata = { title: "New event" };

export default async function NewEventPage() {
  await requireSectionAccess("events");
  const suggestedBox = await suggestHomeBoxFor(null);
  return (
    <div>
      <Link href="/admin/events" className="a-back">
        <Icon name="back" size={16} />
        Calendar
      </Link>
      <div className="a-head" style={{ paddingTop: 0 }}>
        <div>
          <h1 className="a-h1">New event, full form</h1>
          <p className="a-sub">Dates, passes and prices in one go. For a quick entry on the calendar, use “Add an event” on the Calendar instead.</p>
        </div>
      </div>
      <EventForm
        suggestedBox={suggestedBox}
        initial={{
          name: "",
          nameBengali: "",
          slug: "",
          theme: "none",
          description: "",
          startsAt: "",
          endsAt: "",
          venueName: "",
          venueAddress: "",
          venueMapUrl: "",
          status: "draft",
          ticketTypes: [
            { name: "Adult · with food", ageBand: "adult", dayKeys: [], checkInStart: null, withFood: true, priceMember: 0, priceNonmember: 0, capacity: null },
          ],
          promoCodes: [],
        }}
      />
    </div>
  );
}
