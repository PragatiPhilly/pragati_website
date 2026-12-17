/**
 * The small engine behind every "world" homepage (spec/21-year-round-worlds.md).
 *
 * One loop, one set of listeners, one place that cleans up. A world never adds
 * a window listener or a timer of its own without going through `on*` / `own`,
 * so leaving the homepage always leaves nothing running.
 *
 * Browser only. Nothing in this folder may be imported by a server component.
 */

export type EngineState = {
  /** scroll: raw and eased */
  y: number;
  sy: number;
  vw: number;
  vh: number;
  /** seconds since start (stands still for people who prefer reduced motion) */
  t: number;
  /** eased pointer, -1..1 from the middle of the screen */
  mx: number;
  my: number;
  /** raw pointer in pixels, and whether it has moved at all */
  px: number;
  py: number;
  seen: boolean;
  /** how hard the pointer is being swept, 0..1 (wind, swing) */
  gust: number;
  gustX: number;
  calm: boolean;
  phone: boolean;
  /** true while a checker is fast-forwarding: simulate, don't draw */
  dry: boolean;
};

export type Frame = (s: EngineState, dt: number) => void;

export type Engine = {
  s: EngineState;
  onFrame(f: Frame): void;
  onSize(f: (s: EngineState) => void): void;
  listen<K extends keyof WindowEventMap>(type: K, f: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions): void;
  own(dispose: () => void): void;
  /** current render scale; drops by itself on slow devices */
  dpr(): number;
  onQuality(f: (dpr: number) => void): void;
  start(): void;
  step(n: number): void;
  stop(): void;
};

export const PI = Math.PI;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** shortest signed way round from a to b, in radians */
export const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** A repeatable random source, so a world looks the same on every visit. */
export function seeded(seed = 1972): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export function createEngine(opts: { still?: boolean } = {}): Engine {
  const still = !!opts.still;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const s: EngineState = {
    y: scrollY, sy: scrollY, vw: innerWidth, vh: innerHeight, t: 0,
    mx: 0, my: 0, px: -999, py: -999, seen: false, gust: 0, gustX: 0,
    calm: reduced.matches, phone: innerWidth < 800, dry: false,
  };
  let tx = 0, ty = 0, sweep = 0, sweepX = 0;
  const frames: Frame[] = [];
  const sizes: ((s: EngineState) => void)[] = [];
  const owned: (() => void)[] = [];
  const quality: ((dpr: number) => void)[] = [];

  // Render scale: start from what the screen asks for, and step down if the
  // device can't hold a smooth rate. It never climbs back, so it can't hunt.
  let scale = still ? 1 : Math.min(devicePixelRatio || 1, s.phone ? 1.6 : 1.75);
  let slow = 0, counted = 0;
  const watch = (dt: number) => {
    if (still || s.calm || ++counted < 40) return; // ignore the start-up hitches
    slow = slow * 0.96 + (dt > 1 / 36 ? 1 : 0) * 0.04;
    if (slow > 0.6 && scale > 0.7) {
      scale = Math.max(0.7, scale * 0.78);
      slow = 0;
      counted = 0;
      quality.forEach((f) => f(scale));
    }
  };

  const tick = (dt: number) => {
    s.y = scrollY;
    s.t += s.calm ? 0 : dt;
    const k = s.calm ? 1 : 1 - Math.exp(-dt * 9);
    s.sy += (s.y - s.sy) * k;
    if (Math.abs(s.y - s.sy) < 0.2) s.sy = s.y;
    const m = 1 - Math.exp(-dt * 5);
    s.mx += (tx - s.mx) * m;
    s.my += (ty - s.my) * m;
    const g = 1 - Math.exp(-dt * 2.2);
    s.gust += (clamp(sweep) - s.gust) * g;
    s.gustX += (clamp(sweepX, -1, 1) - s.gustX) * g;
    sweep *= Math.exp(-dt * 3);
    sweepX *= Math.exp(-dt * 3);
    for (const f of frames) f(s, dt);
  };

  let raf = 0, last = 0, running = false;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = (now - last) / 1000 || 0.016;
    last = now;
    watch(dt);
    tick(Math.min(0.05, dt));
  };
  const go = () => {
    if (!running || raf || still || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const halt = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const listen: Engine["listen"] = (type, f, o) => {
    addEventListener(type, f as EventListener, o);
    owned.push(() => removeEventListener(type, f as EventListener, o));
  };
  const size = () => {
    s.vw = document.documentElement.clientWidth;
    s.vh = innerHeight;
    s.phone = s.vw < 800;
    sizes.forEach((f) => f(s));
  };
  listen("pointermove", (e) => {
    const dx = s.seen ? e.clientX - s.px : 0;
    sweep += Math.abs(dx) / s.vw * 3;
    sweepX += dx / s.vw * 3;
    s.px = e.clientX;
    s.py = e.clientY;
    s.seen = true;
    tx = (e.clientX / s.vw) * 2 - 1;
    ty = (e.clientY / s.vh) * 2 - 1;
  }, { passive: true });
  listen("resize", size);
  const vis = () => (document.hidden ? halt() : go());
  document.addEventListener("visibilitychange", vis);
  owned.push(() => document.removeEventListener("visibilitychange", vis));
  const motion = () => {
    s.calm = reduced.matches;
  };
  reduced.addEventListener("change", motion);
  owned.push(() => reduced.removeEventListener("change", motion));

  return {
    s,
    onFrame: (f) => void frames.push(f),
    onSize: (f) => {
      sizes.push(f);
      f(s);
    },
    listen,
    own: (d) => void owned.push(d),
    dpr: () => scale,
    onQuality: (f) => void quality.push(f),
    start: () => {
      running = true;
      size();
      go();
    },
    step: (n) => {
      for (let i = 0; i < n; i++) {
        s.dry = i < n - 1;
        tick(1 / 60);
      }
      s.dry = false;
    },
    stop: () => {
      running = false;
      halt();
      while (owned.length) owned.pop()!();
      frames.length = sizes.length = quality.length = 0;
    },
  };
}

/**
 * The walk through a page. Sections carry data-stop="name"; a world has one
 * camera position (an array of plain numbers) per name. Between two sections
 * the numbers glide from one stop to the next, so the picture behind the words
 * never cuts. A section whose name the world doesn't know is simply passed over.
 */
export type Stops = Record<string, number[]>;
export type Walk = { v: number[]; name: string; next: string; t: number };

export function createWalk(root: ParentNode, stops: () => Stops, hold = 0.45) {
  const els = [...root.querySelectorAll<HTMLElement>("[data-stop]")].filter((e) => stops()[e.dataset.stop!]);
  const out: Walk = { v: [], name: "", next: "", t: 0 };
  return (s: EngineState): Walk => {
    if (!els.length) return out;
    const mid = s.sy + s.vh * 0.5;
    let k = 0, f = 0;
    for (let i = 0; i < els.length; i++) {
      const top = els[i].getBoundingClientRect().top + s.y;
      if (mid < top) break;
      k = i;
      f = clamp((mid - top) / els[i].offsetHeight);
    }
    const st = stops();
    const a = els[k].dataset.stop!, b = els[Math.min(els.length - 1, k + 1)].dataset.stop!;
    const t = a === b ? 0 : smooth(hold, 1, f);
    out.v = st[a].map((x, i) => lerp(x, st[b][i], t));
    out.name = a;
    out.next = b;
    out.t = t;
    return out;
  };
}
