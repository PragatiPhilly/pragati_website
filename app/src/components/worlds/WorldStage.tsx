"use client";

/**
 * The live picture behind a world homepage. The engine and its 3D code are
 * loaded only here, only in the browser, only for this look, and after the page
 * itself: if they never arrive, or the browser can't draw them, the still
 * picture ThemeWorld puts underneath simply stays.
 */
import { useEffect, useRef } from "react";
import type { WorldTheme } from "@/config/site";

export default function WorldStage({ look }: { look: WorldTheme }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    const root = el?.closest<HTMLElement>(".world");
    if (!el || !root) return;
    let gone = false;
    let stop = () => {};
    import("@/worlds/start")
      .then(({ startWorld }) => {
        if (!gone) stop = startWorld(look, el, root);
      })
      .catch((e) => console.error("[world] staying with the still picture:", e));
    return () => {
      gone = true;
      stop();
    };
  }, [look]);
  return <div ref={host} className="world-canvas" aria-hidden="true" />;
}
