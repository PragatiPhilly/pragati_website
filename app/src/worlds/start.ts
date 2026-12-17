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
  if (look === "yearround") needle(root, engine);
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

/** A needle that follows the pointer, pulling a length of red thread through the page. */
function needle(root: HTMLElement, engine: Engine) {
  const { s } = engine;
  if (!matchMedia("(hover:hover)").matches || s.calm) return;
  const host = document.createElement("div");
  host.className = "wd-needle";
  host.setAttribute("aria-hidden", "true");
  host.innerHTML =
    '<svg><g fill="none" stroke-linecap="round"><path stroke="rgba(0,0,0,.22)" stroke-width="4" stroke-dasharray="11 8" transform="translate(1.5 3)"/><path stroke="#c22338" stroke-width="3.6" stroke-dasharray="11 8"/><path stroke="#c22338" stroke-width="2"/></g><g><path d="M0 0L-58-3.6C-64-4-70-2-70 0S-64 4-58 3.6Z" fill="#dfe5ea" stroke="#5d6871"/><path d="M-65 0h9" stroke="#4a545c" stroke-width="2" stroke-linecap="round"/></g></svg>';
  root.append(host);
  engine.own(() => host.remove());
  const [shade, dash, tail] = host.querySelectorAll<SVGPathElement>("g:first-child path"), tip = host.querySelectorAll("g")[1];
  const pts: [number, number][] = [];
  let ang = 0, x = -200, y = -200;
  engine.onFrame(() => {
    if (!s.seen) return;
    const dx = s.px - x, dy = s.py - y, far = Math.hypot(dx, dy);
    x += dx * 0.35;
    y += dy * 0.35;
    if (far > 2) {
      const w = Math.atan2(dy, dx) - ang;
      ang += Math.atan2(Math.sin(w), Math.cos(w)) * 0.25;
    }
    tip.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(ang * 57.3).toFixed(1)})`);
    const ex = x - Math.cos(ang) * 62, ey = y - Math.sin(ang) * 62, l = pts[pts.length - 1];
    if (!l || Math.hypot(ex - l[0], ey - l[1]) > 9) pts.push([ex, ey]);
    if (pts.length > 34 || (pts.length > 2 && far < 1 && s.t % 0.1 < 0.02)) pts.shift();
    const d = pts.length > 2 ? "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") : "";
    shade.setAttribute("d", d);
    dash.setAttribute("d", d);
    tail.setAttribute("d", l ? `M${l[0]} ${l[1]}L${ex} ${ey}` : "");
  });
}
