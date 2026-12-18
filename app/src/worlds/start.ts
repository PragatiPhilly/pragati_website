/**
 * Starts a world behind a homepage and returns the function that stops it.
 * Called only by components/worlds/WorldStage.tsx.
 */
import type { WorldTheme } from "@/config/site";
import { createEngine, type Engine } from "./engine";

type Mount = (canvas: HTMLCanvasElement, root: HTMLElement, engine: Engine) => void;

const load: Record<WorldTheme, () => Promise<Mount>> = {
  saraswati: () => import("./lake").then((m) => m.mountLake),
  boishakh: () => import("./river").then((m) => m.mountRiver),
  yearround: () => import("./planet").then((m) => m.mountPlanet),
};

/** `still` freezes the loop so a checker can step it by hand. */
export function startWorld(look: WorldTheme, host: HTMLElement, root: HTMLElement, opts: { still?: boolean; onEngine?: (e: Engine) => void } = {}): () => void {
  const canvas = document.createElement("canvas");
  // No WebGL2: leave the still picture where it is.
  if (!canvas.getContext || !document.createElement("canvas").getContext("webgl2")) return () => {};
  const engine = createEngine(opts);
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    engine.stop();
    canvas.remove();
    host.classList.remove("on");
  };
  load[look]()
    .then((mount) => {
      if (stopped) return;
      host.append(canvas);
      mount(canvas, root, engine);
      behaviours(look, root, engine);
      // the browser may take the graphics away (sleep, too many tabs): fall back to the still
      canvas.addEventListener("webglcontextlost", () => !stopped && stop());
      engine.start();
      opts.onEngine?.(engine);
      requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add("on")));
    })
    .catch((e) => {
      console.error("[world] staying with the still picture:", e);
      stop();
    });
  return stop;
}

/** Small things on the page that answer the hand. */
function behaviours(look: WorldTheme, root: HTMLElement, engine: Engine) {
  const { s } = engine;
  const glass = [...root.querySelectorAll<HTMLElement>(".wd-glass,.wd-card")];
  if (!matchMedia("(hover:hover)").matches || !glass.length) return;
  engine.listen("pointermove", (e) => {
    for (const g of glass) {
      const r = g.getBoundingClientRect();
      if (r.bottom < 0 || r.top > s.vh) continue;
      g.style.setProperty("--gx", `${e.clientX - r.left}px`);
      g.style.setProperty("--gy", `${e.clientY - r.top}px`);
      if (g.classList.contains("wd-card") && !s.calm) {
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        g.style.transform = Math.abs(x) < 0.5 && Math.abs(y) < 0.5 ? `rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)` : "";
      }
    }
  }, { passive: true });
}
