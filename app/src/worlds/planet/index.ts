/**
 * The stitched planet, নকশি পৃথিবী: the year-round world.
 *
 * A globe wrapped in kantha. Thread lies in its ground in running rows; as a
 * part of the year comes round to the top, that thread gets up and sews its
 * scene. Day cloth and night cloth are hemmed together across the sky, and the
 * hem travels as you scroll. Families walk round it all year.
 *
 * Plain WebGL2 so that the page people land on most stays light.
 */
import { PI, TAU, clamp, createWalk, seeded, smooth, type Engine, type Stops } from "../engine";
import { Pen, person, someone, type Person } from "../folk";
import * as G from "./gl";
import { cloth, sew, thread, type Stitch } from "./sew";
import { MAP, MAPANGLE, R, SCENES, UNIT, WIDE, clampWords, drawFace, pickScenes, setHoop, type Layer } from "./scenes";

const OY = 0.82; // where the ground sits on a board, from the top
const FOCAL = 1 / Math.tan((35 * PI) / 360);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/*
 * Stops: which plot is on top, distance, eye height, look height, where the
 * planet sits (x, y in half-screens), tilt, hem (−1.5 all night … 1.5 all day),
 * then the day cloth's lower and upper colour.
 */
const stop = (at: number, dist: number, eye: number, look: number, x: number, y: number, tilt: number, seam: number, lo: string, hi: string) => [at, dist, eye, look, x, y, tilt, seam, ...rgb(lo), ...rgb(hi)];
const near = (i: number, x: number, seam: number, lo: string, hi: string) => stop(i, 10.9, R + 2.7, R + 1.95, x, 0, 0, seam, lo, hi);
/** Each scene's sky: the hem (day or night) and the day cloth's colours. */
const SKY: [number, string, string][] = [
  [1.6, "#fff3c4", "#bfe4ea"],
  [1.6, "#ffe9c9", "#ffbe8e"],
  [1.6, "#eaf6d6", "#9ad6e6"],
  [1.6, "#fff4cf", "#8fd0dd"],
  [1.6, "#ffe7b4", "#f9a877"],
  [-1.6, "#ffe7b4", "#f9a877"],
  [-1.6, "#e2d5fa", "#b9c4f0"],
  [1.6, "#ffe0cf", "#dccdf6"],
  [1.6, "#fff6e6", "#ffdcb4"],
];

/**
 * The camera's stops for the scenes on this planet (`picks`, in order round it,
 * the open hoop last). With all nine scenes these are exactly the stops the
 * planet was drawn with; with fewer, the stops after the plots close up so the
 * "Sew your name in" stop still lands on the hoop.
 */
function planStops(picks: number[], feature = -1): { DESK: Stops; PHONE: Stops } {
  const N = picks.length;
  // The hoop is plot N−1; join must come to rest on it (≡ N−1 round the planet).
  // Pick the turn nearest where it sat with nine scenes, and spread the stops
  // between "past" and "join" over the same distance.
  const past = N + 4, want = N + 8;
  let join = want + ((((N - 1 - want) % N) + N) % N);
  if (join - N >= past + 1.5 && join - want > N / 2) join -= N;
  const k = (join - past) / 4, at = (o: number) => past + o * k;
  const DESK: Stops = { hero: stop(0, 40, 3.2, 0.4, 0.39, -0.03, 0, 0.4, "#ffe9c6", "#ffd3a1") };
  picks.forEach((p, r) => {
    const [seam, lo, hi] = SKY[p];
    DESK[`plot-${r}`] = near(r, r % 2 ? -0.4 : 0.4, seam, lo, hi);
  });
  // The event's own Schedule, Programme and Food (spec/23) sit over its plot,
  // a little further out so the words have room.
  const f = feature >= 0 && feature < N ? feature : 0;
  const [fs, flo, fhi] = SKY[picks[f]];
  Object.assign(DESK, {
    day: stop(f, 15, R + 3.4, R + 1.9, 0, -0.42, 0, fs, flo, fhi),
    stage: stop(f + 0.12, 17, R + 3.8, R + 2, 0, -0.44, 0, fs, flo, fhi),
    feast: stop(f - 0.12, 15, R + 3.4, R + 1.9, 0, -0.42, 0, fs, flo, fhi),
    // The rest of the page in the uniform order: about, the calendar, people…
    about: stop(N + 0.6, 21, 1.5, 0.4, 0.56, 0, 0, 1.6, "#d9efe6", "#a8d8d6"),
    next: stop(N + 2, 30, 10.5, 5.2, 0.5, -0.1, 0.1, 1.6, "#fff3dd", "#f6d9ae"),
    past: stop(past, 30, 10.5, 5.2, -0.5, -0.1, 0.1, -1.6, "#ffe7b4", "#f9a877"),
    people: stop(at(1.5), 27, R + 7.5, R + 5.6, 0, -0.42, 0, 1.6, "#ffe6d2", "#ffcfa6"),
    magazine: stop(at(2.6), 22, R + 3, R + 1.5, 0.45, -0.2, 0, 1.6, "#fff0d6", "#f3d6a2"),
    mantra: stop(at(3.3), 40, 3.2, 0.4, 0, -0.1, 0, -1.6, "#e2d5fa", "#b9c4f0"),
    join: stop(join, 11.4, R + 2.8, R + 2.15, 0.42, 0, 0, 1.6, "#fff6e6", "#ffd9a0"),
    give: stop(join + 6, 26, R + 4, R + 1.4, 0, -0.34, 0, -1.6, "#e2d5fa", "#b9c4f0"),
    foot: stop(join + 10, 62, 4, 0.5, 0, -0.27, 0, -1.6, "#e2d5fa", "#b9c4f0"),
  });
  const tall = (v: number[], dist: number, x: number, y: number, look = v[3]) => [v[0], dist, v[2], look, x, y, ...v.slice(6)];
  const PHONE: Stops = Object.fromEntries(
    Object.entries(DESK).map(([key, v]) => {
      if (key === "hero") return [key, tall(v, 84, 0, 0.36)];
      if (key.startsWith("plot")) return [key, tall(v, 23, 0, 0.14, R + 0.9)];
      if (key === "day" || key === "stage" || key === "feast") return [key, tall(v, 30, 0, 0.42, R + 1.2)];
      if (key === "join") return [key, tall(v, 25, 0, 0.5)];
      if (key === "foot") return [key, tall(v, 92, 0, 0.05)];
      if (key === "people") return [key, tall(v, 34, 0, -0.5)];
      return [key, tall(v, v[1] * 1.7, v[4] * 1.2, -0.45)];
    }),
  );
  return { DESK, PHONE };
}

type Unit = { scene: number; layer?: Layer; angle: number; z: number; px: number; py: number; k: number; walk?: number };

export function mountPlanet(canvas: HTMLCanvasElement, root: HTMLElement, engine: Engine) {
  const { s } = engine, rnd = seeded(), low = innerWidth < 800;
  // The scenes on this planet: one per kind of event on the calendar, then the hoop.
  const picks = pickScenes(root.querySelector<HTMLElement>("[data-plots]")?.dataset.plots);
  const N = picks.length, STEP = TAU / N;
  const host = root.querySelector<HTMLElement>("[data-plots]");
  const { DESK, PHONE } = planStops(picks, Number(host?.dataset.feature ?? -1));
  const ourFace = (o: Pen) => drawFace(o, picks);
  const ctx = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!ctx) throw new Error("webgl2 unavailable");
  const gl = ctx;

  // ── programs ─────────────────────────────────────────────────────────────
  const common = G.COMMON.replace("uniform vec2 res", `const float RAD=${R.toFixed(1)};const float MAPANGLE=${MAPANGLE};\nuniform vec2 res`);
  const units = G.UNITS.replaceAll("GROUND(", "sqrt(RAD*RAD-").replaceAll("sqrt(RAD*RAD-A.y)", "sqrt(RAD*RAD-A.y*A.y)");
  const ground = (x: string) => x.replaceAll("GROUND(A.y)", "sqrt(RAD*RAD-A.y*A.y)");
  const P = {
    sky: G.program(gl, G.skyVert, common + G.skyFrag),
    globe: G.program(gl, common + G.globeVert, common + G.globeFrag),
    cloth: G.program(gl, common + units + ground(G.clothVert), common + G.clothFrag),
    unit: G.program(gl, common + units + G.THREAD + ground(G.unitVert), G.threadFrag),
    face: G.program(gl, common + G.THREAD + G.faceVert, G.threadFrag),
    stars: G.program(gl, common + G.THREAD + G.skyStitchVert, G.threadFrag),
  };

  // ── buffers ──────────────────────────────────────────────────────────────
  const ball = sphere(low ? 40 : 64, low ? 64 : 104);
  const ballVao = gl.createVertexArray()!;
  gl.bindVertexArray(ballVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, ball.pos, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ball.idx, gl.STATIC_DRAW);

  /** A growing list of instances, `sizes` floats per attribute. */
  const batch = (sizes: number[], cap: number) => {
    const stride = sizes.reduce((a, b) => a + b, 0), vao = gl.createVertexArray()!, buf = gl.createBuffer()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, cap * stride * 4, gl.DYNAMIC_DRAW);
    let off = 0;
    sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off);
      gl.vertexAttribDivisor(i, 1);
      off += n * 4;
    });
    const b = {
      vao,
      count: 0,
      put(rows: number[][], from?: number): number {
        const at = from ?? b.count;
        rows = rows.slice(0, cap - at);
        if (!rows.length) return at;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, at * stride * 4, new Float32Array(rows.flat()));
        b.count = Math.max(b.count, at + rows.length);
        return at;
      },
    };
    return b;
  };
  const DENSE = low ? 1.5 : 1; // looser rows on phones
  const sUnit = batch([4, 4, 4], low ? 9000 : 20000), sFace = batch([4, 4, 4], low ? 3600 : 7000), sSky = batch([4, 4, 4], 5200), sCloth = batch([4, 4, 2], 160);

  // ── units: every layer of every scene, then the walkers ─────────────────
  const all: Unit[] = [];
  picks.map((p) => SCENES[p]).forEach((sc, i) => sc.forEach((l) => {
    const c = l.spin ?? l.burst ?? { x: 0, y: 0 };
    all.push({ scene: i, layer: l, angle: i * STEP, z: l.z, px: c.x * UNIT, py: -c.y * UNIT, k: rnd() * 9 });
  }));
  const CAST: Person[] = Array.from({ length: 12 }, (_, i) => ({ ...someone(i + 1), ...([{}, { r: [44, -80] }, { l: [-40, -78] }, { l: [-34, -150] }, { r: [38, -130] }] as Partial<Person>[])[i % 5] }));
  const groups = low ? 9 : 13;
  for (let g = 0; g < groups; g++) {
    const n = 2 + (g % 3), a0 = (g / groups) * TAU + 0.3;
    for (let k = 0; k < n; k++) all.push({ scene: -1, angle: a0 + k * 0.118, z: 2.05 + (g % 2) * 0.5, px: 0, py: 0, k: g * 2.1 + k * 0.9, walk: (g * 5 + k * 7) % 12 });
  }
  const firstWalker = all.findIndex((u) => u.scene < 0);
  const uData = new Float32Array(all.length * 8);
  const uTex = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, uTex);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, all.length, 2, 0, gl.RGBA, gl.FLOAT, uData);

  // ── cloth pictures: one array layer per drawing, plus one for the walkers ─
  const flat = all.filter((u) => u.layer && !u.layer.burst);
  const ART = low ? 384 : 640, artTex = gl.createTexture()!, mips = Math.floor(Math.log2(ART)) + 1;
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, artTex);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, mips, gl.RGBA8, ART, ART, flat.length + 1);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const putArt = (layer: number, draw: (o: Pen) => void, oy = OY) => {
    const im = cloth(draw, ART, 1000, oy, ART * 0.02);
    gl.activeTexture(gl.TEXTURE1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, ART, ART, 1, gl.RGBA, gl.UNSIGNED_BYTE, im.data);
  };

  // ── sewing ───────────────────────────────────────────────────────────────
  const BOARD = 460;
  const ready = new Array<number>(N).fill(0); // 0 waiting, 1 sewn and may rise
  const instances = (st: Stitch[], u: number, l?: Layer): number[][] =>
    st.map((e) => {
      const x = (e.x / BOARD - 0.5) * WIDE, y = (OY - e.y / BOARD) * WIDE, c = thread(e.r, e.g, e.b, rnd());
      const row = Math.round(((x * 0.37 + y * 2.3 + rnd() * 3) % 1 + rnd()) * 11) - 10;
      const lit = e.r > 250 && Math.abs(e.g - 224) < 6 && Math.abs(e.b - 138) < 8;
      return [x, y, -e.a, (e.len / BOARD) * WIDE, x * 1.12 + (rnd() - 0.5) * 0.5, l?.burst ? 99 : 0.1 + row * 0.19, rnd(), u, ...(l?.burst ? [e.r, e.g, e.b] : c).map((v) => v / 255), lit || l?.burst ? 1.7 : 1];
    });
  const sewLayer = (u: Unit, i: number) =>
    instances(sew(u.layer!.draw, { size: BOARD, span: 1000, oy: OY, gap: 7.4 * DENSE * (u.layer!.gap ?? 1), len: 7.6 * DENSE, max: low ? 360 : 760, rnd }).stitches, i, u.layer);
  const blank = (n: number, u: number) => Array.from({ length: n }, () => [0, 0, 0, 0, 0, 0, 0, u, 0, 0, 0, 0]);

  // the hoop is sewn again whenever a name is typed
  const LIVE = low ? 380 : 800;
  const live = { unit: all.findIndex((u) => u.layer?.live), at: 0, g: 1, want: 1, next: null as string | null, name: "" };
  const padTo = (rows: number[][], n: number, u: number) => (rows.length < n ? rows.concat(blank(n - rows.length, u)) : rows.slice(0, n));
  const sewName = (text: string) => {
    live.next = clampWords(text);
    live.want = 0;
  };

  const face = gl.createTexture()!;
  const jobs: (() => void)[] = [];
  jobs.push(() => {
    // the face, as cloth…
    const q = low ? 1024 : 2048, c = document.createElement("canvas");
    c.width = c.height = q;
    const x = c.getContext("2d")!;
    x.fillStyle = "#efe0bf";
    x.fillRect(0, 0, q, q);
    x.translate(q / 2, q / 2);
    x.scale(q / 2 / MAP, q / 2 / MAP);
    ourFace(new Pen(x));
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, face);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    faceUp = true;
  });
  jobs.push(() => {
    // …and as stitches
    const S = low ? 760 : 1040;
    const b = sew(ourFace, { size: S, span: MAP * 2, gap: 7.6 * (low ? 1.15 : 1), len: 8.2 * (low ? 1.15 : 1), max: low ? 3600 : 7000, rnd });
    sFace.put(b.stitches.map((e) => {
      const X = (e.x / S - 0.5) * 2, Y = (0.5 - e.y / S) * 2, r = Math.hypot(X, Y), ph = Math.atan2(Y, X);
      const c = thread(e.r, e.g, e.b, rnd());
      return [r * MAPANGLE, ph, -e.a - ph, (e.len / S) * 2 * MAPANGLE * R, 0, 0, rnd(), 0, c[0] / 255, c[1] / 255, c[2] / 255, 1];
    }));
  });
  jobs.push(() => sSky.put(skyThread(rnd, low)));
  // scenes, starting with the one on top and working outwards both ways
  const order = Array.from({ length: N }, (_, j) => (j % 2 ? N - (j + 1) / 2 : j / 2));
  for (const i of order) {
    const mine = all.map((u, k) => ({ u, k })).filter(({ u }) => u.scene === i).sort((a, b) => a.u.z - b.u.z);
    for (const { u, k } of mine) {
      if (!u.layer!.burst)
        jobs.push(() => {
          const a = flat.indexOf(u);
          putArt(a, u.layer!.draw);
          sCloth.put([[-WIDE / 2, -(1 - OY) * WIDE, WIDE / 2, OY * WIDE, 0, 1, 1, 0, k, a]]);
        });
      jobs.push(() => {
        const rows = sewLayer(u, k);
        if (u.layer!.live) live.at = sUnit.put(padTo(rows, LIVE, k));
        else sUnit.put(rows);
      });
    }
    jobs.push(() => void (ready[i] = 1));
  }
  jobs.push(() => {
    // the walkers share one board, four by three
    const K = 1.46, board = (o: Pen) => CAST.forEach((p, i) => o.at(125 + (i % 4) * 250 - 500, (Math.floor(i / 4) + 1) * 333 - 22 - 500, 0, K, () => person(o, 0, 0, p)));
    putArt(flat.length, board, 0.5);
    const b = sew(board, { size: 520, span: 1000, gap: 7.2 * DENSE, len: 7, max: low ? 700 : 1300, rnd });
    const cells = CAST.map((_, i) => b.stitches.filter((e) => Math.floor(e.x / 130) === i % 4 && Math.floor(e.y / (520 / 3)) === Math.floor(i / 4)));
    const size = (UNIT * 1.12) / K; // board units → metres
    all.slice(firstWalker).forEach((u, j) => {
      const i = u.walk!, k = firstWalker + j, cx = 125 + (i % 4) * 250, cy = (Math.floor(i / 4) + 1) * 333 - 22;
      const u0 = (i % 4) / 4, v0 = (Math.floor(i / 4) * 333) / 1000, w = 125 * size;
      sCloth.put([[-w, -22 * size, w, 311 * size, u0, v0 + 0.333, u0 + 0.25, v0, k, flat.length]]);
      sUnit.put(cells[i].map((e) => {
        const c = thread(e.r, e.g, e.b, rnd());
        return [((e.x / 520) * 1000 - cx) * size, (cy - (e.y / 520) * 1000) * size, -e.a, (e.len / 520) * 1000 * size, 0, 0.1, rnd(), k, c[0] / 255, c[1] / 255, c[2] / 255, 1];
      }));
    });
    gl.activeTexture(gl.TEXTURE1);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    walkersUp = true;
    canvas.dataset.ready = "1";
  });
  let faceUp = false, walkersUp = false, faceSewn = 0, crowd = 0, timer = 0;
  const work = () => {
    // a few milliseconds of sewing at a time, so scrolling never stalls
    const until = performance.now() + 9;
    while (jobs.length && performance.now() < until) jobs.shift()!();
    if (jobs.length) timer = window.setTimeout(work, 12);
  };
  document.fonts.load('700 60px "Atma"', "অমA").catch(() => undefined).then(work);
  engine.own(() => clearTimeout(timer));

  // ── the page around it ───────────────────────────────────────────────────
  const tags = [...root.querySelectorAll<HTMLElement>("[data-tag]")].map((el) => ({ el, i: +el.dataset.tag!, half: el.offsetWidth / 2 + 10 }));
  const input = root.querySelector<HTMLInputElement>("[data-sew-name]");
  let typing = 0;
  const onType = () => {
    clearTimeout(typing);
    typing = window.setTimeout(() => sewName(input!.value), 380);
  };
  input?.addEventListener("input", onType);
  engine.own(() => {
    clearTimeout(typing);
    input?.removeEventListener("input", onType);
  });

  // drag the planet round (mouse only: on a phone a drag is a scroll)
  let drag: number | null = null, vel = 0, idle = 0, over = false;
  engine.listen("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || !over || (e.target as Element).closest?.("a,button,input,label,summary,.cloth")) return;
    drag = e.clientX;
    e.preventDefault();
  });
  engine.listen("pointerup", () => void (drag = null));
  engine.listen("pointermove", (e) => {
    if (drag === null) return;
    vel = (e.clientX - drag) * 0.0032;
    drag = e.clientX;
    idle += vel;
  }, { passive: true });

  const resize = () => {
    const d = engine.dpr();
    canvas.width = Math.round(s.vw * d);
    canvas.height = Math.round(s.vh * d);
  };
  engine.onSize(resize);
  engine.onQuality(resize);

  const walk = createWalk(root, () => (s.vw < 900 ? PHONE : DESK), 0.52);
  const hop = new Float32Array(N), hv = new Float32Array(N), rise = new Float32Array(N);
  let cur: number[] | null = null, lastHot = -1;

  engine.onFrame((_, dt) => {
    const w = walk(s);
    if (!w.v.length) return;
    cur = cur && !s.calm ? cur.map((v, i) => v + (w.v[i] - v) * (1 - Math.exp(-dt * 7))) : [...w.v];
    const [at, dist, eye, look, ox, oy, tx, seam] = cur;
    const farness = smooth(17, 30, dist / (s.vw < 900 ? 1.95 : 1)), asp = s.vw / s.vh;

    // turning: the stop, plus a slow drift and any push from the hand while far away
    if (drag === null) {
      vel *= Math.exp(-dt * 2.2);
      idle += vel + (s.calm ? 0 : dt * 0.035 * farness);
    }
    const loose = Math.atan2(Math.sin(idle), Math.cos(idle)) * farness;
    if (farness < 0.02 && drag === null) idle = 0;
    const spin = at * STEP + loose;

    // the same camera as the shaders, for labels and hit tests
    const ax = tx - s.my * 0.07 * (1 - farness * 0.4), ay = s.mx * 0.11;
    const ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay);
    const tilt = [cb, sa * sb, -ca * sb, 0, ca, sa, sb, -sa * cb, ca * cb];
    const dy = look - eye, dl = Math.hypot(dy, dist), dir = [dy / dl, -dist / dl];
    const project = (x: number, y: number, z: number): [number, number] => {
      const X = tilt[0] * x + tilt[3] * y + tilt[6] * z, Y = tilt[1] * x + tilt[4] * y + tilt[7] * z, Z = tilt[2] * x + tilt[5] * y + tilt[8] * z;
      const q = Y - eye, r = Z - dist, up = q * -dir[1] + r * dir[0], depth = q * dir[0] + r * dir[1];
      return [((X * FOCAL) / asp) / depth + ox, (up * FOCAL) / depth + oy];
    };
    const mx = s.seen ? (s.px / s.vw) * 2 - 1 : 9, my = s.seen ? 1 - (s.py / s.vh) * 2 : 9;
    const mid = project(0, 0, 0), disc = (R * FOCAL) / Math.sqrt(Math.max(1, dl * dl - R * R));
    over = farness > 0.5 && Math.hypot((mx - mid[0]) * asp, my - mid[1]) < disc * 1.5;

    // scenes rise as they come to the top, and stand all round when seen from far
    let hot = -1;
    for (let i = 0; i < N; i++) {
      const off = Math.atan2(Math.sin(spin - i * STEP), Math.cos(spin - i * STEP)) / STEP;
      const want = ready[i] * Math.max(farness, 1 - smooth(0.2, 0.86, Math.abs(off)));
      rise[i] += clamp(want - rise[i], -dt * (s.calm ? 99 : 1.5), dt * (s.calm ? 99 : 0.85));
      const a = i * STEP - spin, [hx, hy] = project(Math.sin(a) * (R + 1.7), Math.cos(a) * (R + 1.7), 0);
      if (Math.hypot((hx - mx) * asp, hy - my) < (2 * FOCAL) / dl) hot = i;
      hv[i] += (-hop[i] * 70 - hv[i] * 5) * dt;
      hop[i] = Math.max(-0.1, hop[i] + hv[i] * dt);
    }
    if (hot >= 0 && hot !== lastHot) hv[hot] = 2.2;
    lastHot = hot;

    crowd += ((walkersUp ? 1 : 0) - crowd) * (1 - Math.exp(-dt * 1.6));
    faceSewn += ((sFace.count ? 1 : 0) - faceSewn) * (1 - Math.exp(-dt * 1.4));
    live.g += clamp(live.want - live.g, -dt * 2.4, dt * 1.1);
    if (live.next !== null && live.g <= 0.001) {
      live.name = live.next;
      live.next = null;
      setHoop(live.name);
      const u = all[live.unit];
      putArt(flat.indexOf(u), u.layer!.draw);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      sUnit.put(padTo(sewLayer(u, live.unit), LIVE, live.unit), live.at);
      live.want = 1;
    }
    const M = all.length;
    all.forEach((u, i) => {
      const l = u.layer;
      let lift = 0, turn = 0, g = crowd, angle = u.angle, px = u.px, py = u.py, show = 1;
      if (l) {
        g = rise[u.scene];
        lift = hop[u.scene] * 0.5;
        if (l.spin) turn = -s.t * l.spin.speed;
        if (l.bob) {
          const b = Math.sin(s.t * l.bob.speed + u.k);
          lift += (l.bob.sway ? b : Math.abs(b)) * l.bob.high * UNIT;
          turn = l.bob.sway ? Math.sin(s.t * l.bob.speed * 0.7 + u.k) * l.bob.sway : 0;
        }
        if (l.burst) g = rise[u.scene] > 0.8 ? (((s.calm ? 1.4 : s.t) + l.burst.at) % 4.6) / 2.6 : 0;
        if (l.burst && g > 1) g = 0;
        if (l.live) g *= live.g;
      } else {
        // walking, all the way round
        const step = s.t * 5 + u.k * 2;
        angle += s.t * 0.012 * (u.z > 2.3 ? -1 : 1);
        lift = Math.abs(Math.sin(step)) * 0.05 - 0.02;
        turn = Math.sin(step) * 0.05;
        px = 0;
        py = 0;
      }
      uData.set([angle, u.z, lift, turn], i * 4);
      uData.set([g, px, py, show], (M + i) * 4);
    });

    const hero = w.name === "hero" ? 1 - smooth(0, 0.3, w.t) : 0;
    for (const { el, i, half } of tags) {
      const a = i * STEP - spin, [X, Y] = project(Math.sin(a) * (R + 5), Math.cos(a) * (R + 5), 0);
      // keep them on screen on the right, and let them go before they reach the words on the left
      const px = Math.min(((X + 1) / 2) * s.vw, s.vw - half), show = hero * smooth(0.7, 1, farness) * smooth(0.5, 1, rise[i]) * smooth(0.43, 0.47, (px - half) / s.vw);
      el.style.transform = `translate(${px.toFixed(1)}px,${(((1 - Y) / 2) * s.vh).toFixed(1)}px) translate(-50%,-50%)`;
      el.style.opacity = String(show);
      el.style.visibility = show < 0.05 ? "hidden" : "visible";
    }

    if (s.dry || !faceUp || gl.isContextLost()) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, uTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, M, 2, gl.RGBA, gl.FLOAT, uData);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const use = (p: G.Program) => {
      gl.useProgram(p.p);
      const u = p.u;
      gl.uniform2f(u.res ?? null, canvas.width, canvas.height);
      gl.uniform2f(u.off ?? null, ox, oy);
      gl.uniform2f(u.mouse ?? null, mx, my);
      gl.uniform4f(u.cam ?? null, eye, look, dist, FOCAL);
      gl.uniform1f(u.t ?? null, s.t);
      gl.uniform1f(u.spin ?? null, spin);
      gl.uniform1f(u.seam ?? null, seam);
      if (u.tilt) gl.uniformMatrix3fv(u.tilt, false, tilt);
      if (u.units) gl.uniform1i(u.units, 0);
      if (u.art) gl.uniform1i(u.art, 1);
      if (u.face) gl.uniform1i(u.face, 2);
      if (u.artSize) gl.uniform1f(u.artSize, ART);
      if (u.sewn) gl.uniform1f(u.sewn, faceSewn);
      return u;
    };
    const instanced = (p: G.Program, b: { vao: WebGLVertexArrayObject; count: number }, shadow = true) => {
      if (!b.count) return;
      const u = use(p);
      gl.bindVertexArray(b.vao);
      for (const k of shadow ? [1, 0] : [0]) {
        gl.uniform1f(u.shade ?? null, k);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.count);
      }
    };
    // sky
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    const u = use(P.sky);
    gl.uniform3f(u.d0, cur[8], cur[9], cur[10]);
    gl.uniform3f(u.d1, cur[11], cur[12], cur[13]);
    gl.uniform3f(u.n0, 0.2, 0.16, 0.4);
    gl.uniform3f(u.n1, 0.065, 0.075, 0.235);
    gl.uniform4f(u.disc, mid[0] * asp, mid[1], disc, s.t * 0.25);
    gl.bindVertexArray(ballVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    instanced(P.stars, sSky, false);
    // globe
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    use(P.globe);
    gl.bindVertexArray(ballVao);
    gl.drawElements(gl.TRIANGLES, ball.idx.length, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(false);
    instanced(P.face, sFace);
    // scenes: shadow first, then cloth, then thread
    const c = use(P.cloth);
    gl.bindVertexArray(sCloth.vao);
    if (sCloth.count) {
      gl.uniform1f(c.shade, 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sCloth.count);
      gl.depthMask(true);
      gl.uniform1f(c.shade, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sCloth.count);
      gl.depthMask(false);
    }
    instanced(P.unit, sUnit);
    gl.depthMask(true);
  });
  engine.own(() => {
    jobs.length = 0;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  });
}

function sphere(rows: number, cols: number) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const th = (i / rows) * PI, ph = (j / cols) * TAU;
      pos.push(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th));
    }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j, b = a + cols + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  return { pos: new Float32Array(pos), idx: new Uint16Array(idx) };
}

/** Rings of running thread round the planet, stars for the night cloth, clouds for the day. */
function skyThread(rnd: () => number, low: boolean): number[][] {
  const out: number[][] = [];
  for (let r = 9.4, k = 0; r < (low ? 24 : 31); r += low ? 1.9 : 1.25, k++) {
    const len = 0.62, n = Math.floor((TAU * r) / (len * 1.75)), v = (k % 2 ? -1 : 1) * (0.028 - k * 0.0011);
    for (let i = 0; i < n; i++) out.push([r, (i / n) * TAU, 0, len, v, 0, rnd(), 0, 1, 1, 1, 1]);
  }
  // direction of a ring stitch is along the ring: a.z holds the angle at rest, so add it up front
  out.forEach((e) => (e[2] = 0));
  const motif = (r: number, a: number, st: [number, number, number, number, number[]][], kind: number, speed: number) => {
    const sd = rnd();
    for (const [x, y, an, len, c] of st) {
      const R0 = Math.hypot(r + y, x), A = a + Math.atan2(x, r + y);
      out.push([R0, A, an + (A - a), len, speed, 0.35, sd, kind, ...c, 1]);
    }
  };
  const gold = [1, 0.86, 0.5], white = [1, 1, 1], pale = [0.75, 0.82, 1];
  for (let i = 0; i < (low ? 46 : 96); i++) {
    const q = 0.28 + rnd() * 0.5, c = [gold, white, pale][i % 3], st: [number, number, number, number, number[]][] = [];
    const arms = i % 4 === 0 ? 4 : 3;
    for (let k = 0; k < arms; k++) st.push([0, 0, (k / arms) * PI + 0.3, q * (k % 2 && arms === 4 ? 0.6 : 1), c]);
    motif(10.5 + rnd() * 19, rnd() * TAU, st, 1, 0.008);
  }
  // a crescent, filled with rows
  const moon: [number, number, number, number, number[]][] = [];
  for (let k = 0; k < 5; k++) for (let i = 0; i < 15; i++) {
    const a = PI * 0.62 + (i / 14) * PI * 1.06, r = 1.5 - k * 0.2, cx = k * 0.1;
    moon.push([Math.cos(a) * r + cx, Math.sin(a) * r, a + PI / 2, 0.3, [1, 0.92, 0.66]]);
  }
  motif(15.5, 0.95, moon, 1, 0.004);
  // clouds: curls of thread
  for (let i = 0; i < 9; i++) {
    const st: [number, number, number, number, number[]][] = [], k = 0.8 + rnd() * 0.7, tone = i % 3 ? [1, 1, 1] : [0.98, 0.72, 0.5];
    for (const [cx, cy, r] of [[-0.95, 0, 0.55], [0, 0.32, 0.85], [0.98, 0, 0.6]])
      for (let j = 0; j < 20; j++) {
        const u = j / 19, a = PI * 1.04 - u * PI * 1.9, q = r * (1 - u * 0.72);
        st.push([(cx + Math.cos(a) * q) * k, (cy + Math.sin(a) * q) * k, a - PI / 2, 0.21 * k, tone]);
      }
    for (let j = 0; j < 13; j++) st.push([(-1.5 + j * 0.25) * k, -0.1 * k, 0, 0.17 * k, tone]);
    motif(12.6 + rnd() * 11, (i / 9) * TAU + rnd() * 0.4, st, 2, 0.012 + rnd() * 0.01);
  }
  return out;
}
