/**
 * The old Pujo schedule page. Since spec/23 every event has its own schedule,
 * next to its programme and food: this opens the one the homepage is about.
 */
import { redirect } from "next/navigation";
import { requireSectionAccess } from "@/lib/auth/access";
import { featuredEventId } from "../website/event/featured";

export const dynamic = "force-dynamic";

export default async function PujoSchedulePage() {
  await requireSectionAccess("pujo_schedule");
  const id = await featuredEventId();
  redirect(id ? `/admin/website/event/${id}?tab=schedule` : "/admin/events");
}
