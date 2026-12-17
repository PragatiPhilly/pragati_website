"use client";

import { useTransition } from "react";
import { setActiveEventAction } from "./actions";

/** `again` = an event that was switched off and can be brought back. */
export default function SetActiveButton({ slug, again = false }: { slug: string; again?: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      className="btn-secondary !py-2 !px-4 text-xs"
      disabled={pending}
      onClick={() => startTransition(() => setActiveEventAction(slug))}
    >
      {pending ? "…" : again ? "Make current again" : "Make current"}
    </button>
  );
}
