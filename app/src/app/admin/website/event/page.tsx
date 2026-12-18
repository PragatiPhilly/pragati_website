import { redirect } from "next/navigation";
import { requireSectionAccess } from "@/lib/auth/access";
import { featuredEventId } from "./featured";

export const dynamic = "force-dynamic";

/** Schedule, programme and food: open the event the homepage is about. */
export default async function EventSectionsIndex({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireSectionAccess("pujo_schedule");
  const { tab } = await searchParams;
  const id = await featuredEventId();
  redirect(id ? `/admin/website/event/${id}${tab ? `?tab=${tab}` : ""}` : "/admin/events");
}
