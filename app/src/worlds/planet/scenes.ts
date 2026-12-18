/**
 * What stands on the planet: one scene for each part of the Pragati year, drawn
 * as flat appliqué and then sewn. 1000 drawing units are WIDE metres of planet;
 * (0,0) is the ground at the middle of a scene, y is negative going up.
 *
 * To add a plot: add a Scene here, a month in map.ts, and an entry in
 * src/config/year.ts (words, links, which events belong to it).
 */
import { TAU } from "../engine";
import { Pen, SKIN, TONE, alpona, dhak, fish, horse, kalka, kite, lamp, owl, person, someone, sunFace, type Person } from "../folk";

export const R = 7; // radius of the planet
export const WIDE = 5.4; // metres covered by one 1000-unit board
export const UNIT = WIDE / 1000;

/** Colour that glows at night: windows, flames, bulbs. */
export const LIT = "#ffe08a";

export type Layer = {
  z: number;
  draw: (o: Pen) => void;
  /** turns about a point of the board, radians per second */
  spin?: { x: number; y: number; speed: number };
  /** bobs up and down like a ball or a kite */
  bob?: { high: number; speed: number; sway?: number };
  /** a firework: thread flies out from (x, y) and fades, again and again */
  burst?: { x: number; y: number; at: number };
  /** rows per board; lower sews faster and looser */
  gap?: number;
  /** redrawn at run time (the name in the hoop) */
  live?: boolean;
};
export type Scene = Layer[];

/** The ground falls away from the middle: stand things on it, leaning with it. */
const put = (o: Pen, x: number, draw: () => void, k = 1, flip = false, lift = 0) => {
  const w = x * UNIT, drop = (R - Math.sqrt(R * R - w * w)) / UNIT;
  o.at(x, drop + 4 - lift, w / R, k, draw, flip);
};
const who = (o: Pen, x: number, p: Person, k = 1) => put(o, x, () => person(o, 0, 0, p), k);

const tree = (o: Pen, x: number, k: number, a: string = TONE.green, b: string = TONE.leaf, fruit?: string) =>
  put(o, x, () => {
    o.f(TONE.brown, "M-13 10L-8 -150H8L13 10Z");
    for (const [cx, cy, r, c] of [[-52, -176, 58, a], [54, -182, 56, b], [0, -236, 70, a], [-30, -300, 46, b], [38, -290, 44, a]] as const) o.c(c, cx, cy, r);
    if (fruit) for (const [fx, fy] of [[-60, -150], [-18, -190], [30, -168], [70, -196], [-40, -250], [22, -270], [4, -226]]) o.f(fruit, `M${fx} ${fy}c-13 6 -16 25 -4 33c13 6 23 -9 19 -23c-3 -9 -9 -12 -15 -10z`);
  }, k);

const banana = (o: Pen, x: number, k: number, flip = false) =>
  put(o, x, () => {
    o.f("#8dae52", "M-15 10L-10 -190H10L15 10Z");
    for (const [a, l] of [[-1.5, 190], [-0.95, 230], [-0.4, 250], [0.15, 250], [0.7, 235], [1.3, 200]])
      o.at(0, -184, a, 1, () => {
        o.petal(a > 0.4 || a < -1 ? TONE.green : TONE.leaf, 0, l, 36);
        o.fine(() => o.l("rgba(255,255,255,.5)", 3, `M0 -10V${-l + 20}`));
      });
  }, k, flip);

const kash = (o: Pen, x: number, n: number, k: number) =>
  put(o, x, () => {
    for (let i = 0; i < n; i++) {
      const a = -0.45 + (i / Math.max(1, n - 1)) * 0.9, h = 170 + ((i * 47) % 70);
      o.at((i - n / 2) * 13, 6, a, 1, () => {
        o.l("#9fae5c", 5, `M0 0Q4 ${-h * 0.5} 0 ${-h}`);
        o.f("#ffffff", `M0 ${-h + 22}C-19 ${-h - 12} -13 ${-h - 66} 8 ${-h - 94}C17 ${-h - 58} 17 ${-h - 6} 0 ${-h + 22}Z`);
      });
    }
  }, k);

const house = (o: Pen, x: number, w: number, h: number, wall: string, roof: string, floors: number) =>
  put(o, x, () => {
    o.f(wall, `M${-w / 2} 20V${-h}H${w / 2}V20Z`);
    o.f(roof, `M${-w / 2 - 8} ${-h}L${-w / 2 + 12} ${-h - 34}H${w / 2 - 12}L${w / 2 + 8} ${-h}Z`);
    const step = (h - 70) / floors;
    for (let r = 0; r < floors; r++) for (const s of [-1, 1]) o.f(LIT, `M${s * w * 0.22 - w * 0.12} ${-h + 22 + r * step}h${w * 0.24}v${step * 0.56}h${-w * 0.24}z`);
    o.f(TONE.deep, `M${-w * 0.13} 20V-52Q0 -70 ${w * 0.13} -52V20Z`);
  });

const swan = (o: Pen) => {
  o.f("#ffffff", "M96 168c-4 34 42 60 112 60 70 0 118-28 130-84 2-10-2-16-9-10-8 8-18 10-28 8 6-8 8-16 5-18-12 12-26 16-40 14C248 104 196 92 152 112c-22 10-36 26-40 40z");
  o.l("#ffffff", 30, "M120 178C74 160 62 122 82 92c14-20 34-30 30-52-3-15-22-20-36-8");
  o.f(TONE.sky, "M102 186c14 24 52 40 106 40 58 0 102-20 120-58-34 22-72 30-122 28-44-2-84-2-104-10z");
  o.f(TONE.orange, "M72 20C46 26 30 40 22 56c20 2 38-2 54-10z");
  o.c(TONE.ink, 92, 28, 5);
  o.l(TONE.yellow, 8, "M152 128c22 22 46 30 76 38M206 124c18 16 34 22 56 24");
};

const veena = (o: Pen) => {
  o.f(TONE.brown, "M-12 -300H12V150H-12Z");
  o.c(TONE.orange, 0, 150, 70, 62);
  o.c(TONE.yellow, 0, 150, 42, 37);
  o.c(TONE.orange, 0, -210, 44, 40);
  o.f(TONE.red, "M-12 -300C-40 -310 -44 -350 -14 -356C14 -360 26 -334 12 -300Z");
  o.fine(() => {
    o.l(TONE.cream, 2.4, "M-4 -292V150M3 -292V150");
    for (let i = 0; i < 12; i++) o.l(TONE.yellow, 4, `M-12 ${-170 + i * 22}H12`);
  });
};

const pennants = (o: Pen, x0: number, y0: number, x1: number, y1: number, n: number, sag = 60) => {
  const at = (u: number) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
  o.l(TONE.brown, 4, `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`);
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.5) / n);
    o.f([TONE.red, TONE.yellow, TONE.teal, TONE.cream, TONE.orange][i % 5], `M${x - 15} ${y}H${x + 15}L${x} ${y + 34}Z`);
  }
};

const spark = (o: Pen, tones: string[], r: number) => {
  for (let i = 0; i < 16; i++) o.at(0, 0, (i / 16) * TAU, 1, () => {
    o.f(tones[i % tones.length], `M-5 ${-r * 0.3}H5V${-r * (i % 2 ? 1 : 0.78)}H-5Z`);
    o.c(tones[(i + 1) % tones.length], 0, -r * (i % 2 ? 1.1 : 0.88), 9);
  });
};

// ── the year ───────────────────────────────────────────────────────────────

/** মাঘ: Saraswati. Lotus, swan and veena; a child's first letter. */
const saraswati: Scene = [
  {
    z: -1.15,
    draw: (o) => {
      banana(o, -338, 0.82);
      banana(o, 340, 0.82, true);
      o.f(TONE.cream, "M-270 10V-330C-270 -640 270 -640 270 -330V10Z");
      o.f(TONE.yellow, "M-240 10V-330C-240 -600 240 -600 240 -330V10Z");
      o.at(0, -330, 0, 1, () => {
        for (let i = 0; i < 13; i++) o.at(0, 0, -1.5 + (i / 12) * 3, 1, () => o.petal(i % 2 ? TONE.orange : "#ffffff", 100, 218, 22));
      });
    },
  },
  {
    z: 0,
    draw: (o) => {
      for (const [a, c] of [[-76, TONE.pink], [76, TONE.pink], [-50, "#f3a9b4"], [50, "#f3a9b4"], [-25, TONE.pink], [25, TONE.pink], [0, "#ffffff"]] as const) o.at(0, 24, (a * Math.PI) / 180, 1, () => o.petal(c, 0, 226, 66));
      o.at(-205, -440, 0, 1.12, () => swan(o));
      o.at(215, -190, 0.34, 0.92, () => veena(o));
      for (let i = 0; i < 4; i++) put(o, -285, () => o.f([TONE.red, TONE.teal, TONE.cream, TONE.blue][i], `M${-60 + i * 6} ${-i * 25}h${116 - i * 9}v-23h${-(116 - i * 9)}z`));
    },
  },
  {
    z: 1.35,
    draw: (o) => {
      who(o, -330, { wear: "sari", a: TONE.yellow, b: TONE.red, skin: SKIN[2], flower: "#ffffff", r: [34, -108], l: [10, -104] }, 1.05);
      o.at(-300, -64, 0, 1, () => { o.f(TONE.yellow, "M-26 0H26L18 12H-18Z"); o.c(TONE.orange, -10, -4, 8); o.c("#ffffff", 4, -5, 8); o.c(TONE.red, 14, -3, 7); });
      put(o, 165, () => { o.f(TONE.brown, "M-58 -104L38 -112L44 -22L-52 -14Z"); o.f("#2c3b3a", "M-48 -95L30 -102L35 -31L-43 -24Z"); o.fine(() => { o.x.fillStyle = "#fff"; o.x.font = '700 60px "Atma",sans-serif'; o.x.fillText("অ", -30, -42); }); });
      who(o, 250, { wear: "frock", a: TONE.cream, b: TONE.yellow, skin: SKIN[0], l: [-46, -72] }, 1.05);
      who(o, 350, { wear: "shorts", a: TONE.teal, b: TONE.cream, skin: SKIN[1], l: [-6, -62], r: [14, -62] }, 1.05);
    },
  },
];

/** বৈশাখ: Poila Boishakh. The nagordola turns over a mela. */
const boishakh: Scene = [
  {
    z: -1.3,
    spin: { x: 60, y: -470, speed: 0.22 },
    draw: (o) => o.at(60, -470, 0, 1, () => {
      for (let i = 0; i < 10; i++) o.at(0, 0, (i / 10) * TAU, 1, () => {
        o.l(TONE.red, 11, "M0 0V-250");
        o.f([TONE.yellow, TONE.teal, TONE.cream, TONE.orange, TONE.blue][i % 5], "M-36 -300H36L26 -246H-26Z");
      });
      o.l(TONE.red, 17, (x) => x.arc(0, 0, 250, 0, 7));
      o.l(TONE.yellow, 11, (x) => x.arc(0, 0, 130, 0, 7));
      o.c(TONE.yellow, 0, 0, 34);
      o.c(TONE.red, 0, 0, 17);
    }),
  },
  {
    z: -1.05,
    draw: (o) => {
      o.l(TONE.deep, 22, "M-60 34L60 -470L180 34");
      for (const [x, a, b] of [[-340, TONE.red, TONE.cream], [370, TONE.teal, TONE.cream]] as const) put(o, x, () => {
        o.f("#7a3a28", "M-84 10V-120H84V10Z");
        for (let i = 0; i < 6; i++) o.f(i % 2 ? a : b, `M${-96 + i * 32} -116L${-14 + i * 4.6} -214H${-9 + i * 4.6}L${-64 + i * 32} -116Z`);
        o.f(a, "M-2 -214V-262L40 -246L2 -232V-214Z");
      });
      pennants(o, -340, -262, 60, -330, 9, 46);
    },
  },
  {
    z: 0.2,
    draw: (o) => {
      put(o, -225, () => owl(o), 1.06);
      put(o, 235, () => { o.f(TONE.brown, "M-120 -6H120V-26H-120Z"); o.at(0, -24, 0, 1, () => horse(o, TONE.red, TONE.yellow)); for (const x of [-84, 84]) { o.c(TONE.yellow, x, 0, 24); o.c(TONE.teal, x, 0, 11); } }, 0.98);
    },
  },
  {
    z: 1.4,
    draw: (o) => {
      who(o, -60, { wear: "sari", a: TONE.cream, b: TONE.red, skin: SKIN[0], flower: "#ffffff", l: [-52, -176], r: [50, -120] }, 1.08);
      who(o, 60, { wear: "panjabi", a: TONE.red, b: TONE.yellow, skin: SKIN[1], l: [-48, -124], r: [54, -172] }, 1.08);
      put(o, 60, () => o.at(58, -188, 0.3, 1.08, () => { o.f(TONE.yellow, "M-4 24H4V-12H-4Z"); o.c(TONE.orange, 0, -38, 34); o.c(TONE.cream, 0, -38, 19); }));
      who(o, 380, { wear: "frock", a: TONE.orange, b: TONE.yellow, skin: SKIN[2], l: [-34, -128] }, 1.02);
      put(o, 380, () => o.at(-38, -160, 0, 1, () => { o.l(TONE.brown, 6, "M0 34V0"); o.ring(4, [TONE.red, TONE.yellow], 2, 42, 19, 0.4); }));
      who(o, -395, { wear: "shorts", a: TONE.yellow, b: TONE.blue, skin: SKIN[3], r: [34, -120] }, 1.02);
    },
  },
];

/** আষাঢ়: the summer picnic. */
const picnic: Scene = [
  {
    z: -1.2,
    draw: (o) => {
      o.f("#a9cf86", "M-500 110C-420 -90 -250 -130 -120 -40C20 -190 260 -190 500 110Z");
      tree(o, -262, 1.6, TONE.green, "#5c9f55", TONE.yellow);
      tree(o, 345, 0.66, TONE.leaf, TONE.green);
    },
  },
  {
    z: -0.9,
    bob: { high: 22, speed: 0.9, sway: 0.16 },
    gap: 1.15,
    draw: (o) => { o.l(TONE.cream, 4, "M240 -600C220 -420 320 -330 300 -120"); o.at(240, -600, 0.5, 1.15, () => kite(o, TONE.red, TONE.yellow)); },
  },
  {
    z: 0.15,
    draw: (o) => {
      put(o, 300, () => {
        o.f(TONE.ink, "M-62 -86H62C54 -44 -54 -44 -62 -86Z");
        o.l(TONE.ink, 8, "M-34 -54L-52 6M34 -54L52 6M0 -50V6");
        for (let i = 0; i < 4; i++) o.f(i % 2 ? TONE.orange : TONE.red, `M${-48 + i * 25} -88h18v-12h-18z`);
        for (const [x, y, r] of [[-14, -134, 15], [8, -172, 20], [-8, -220, 25]]) o.c("#f2ece1", x, y, r);
      });
      who(o, 400, { wear: "panjabi", a: TONE.blue, b: TONE.yellow, skin: SKIN[1], hair: "#b9b2ad", l: [-58, -104] }, 1.1);
      put(o, -120, () => {
        o.f("#ffffff", "M-190 12L-130 -52H170L214 12Z");
        for (let i = 0; i < 5; i++) o.f(TONE.red, `M${-166 + i * 76} 12L${-112 + i * 60} -52h26L${-128 + i * 76} 12Z`);
        o.f(TONE.red, "M-160 -20H193L203 -4H-174Z");
        o.f("#b7c3c9", "M-60 -52V-150H0V-52Z");
        for (let i = 0; i < 3; i++) o.f("#8d9ba3", `M-64 ${-84 - i * 32}H4v-8H-64z`);
        o.l("#8d9ba3", 7, "M-54 -150C-54 -186 -6 -186 -6 -150");
        o.f(TONE.green, "M40 -52A52 52 0 0 1 144 -52Z");
        o.f(TONE.red, "M50 -52A42 42 0 0 1 134 -52Z");
        o.fine(() => { for (let i = 0; i < 5; i++) o.c(TONE.ink, 66 + i * 13, -62 - (i % 2) * 10, 3); });
      });
    },
  },
  {
    z: 1.35,
    draw: (o) => {
      who(o, -330, { wear: "sari", a: TONE.teal, b: TONE.yellow, skin: SKIN[2], sit: true, r: [38, -86] }, 1.1);
      who(o, -205, { wear: "shorts", a: TONE.red, b: TONE.cream, skin: SKIN[0], sit: true, r: [30, -110] }, 1.05);
      who(o, 40, { wear: "panjabi", a: TONE.yellow, b: TONE.red, skin: SKIN[1], sit: true, l: [-36, -84] }, 1.1);
      who(o, 200, { wear: "frock", a: TONE.pink, b: TONE.deep, skin: SKIN[2], r: [34, -128], l: [-34, -112] }, 1.05);
      put(o, 130, () => { for (const [x, c] of [[-12, TONE.yellow], [12, TONE.orange], [0, TONE.yellow]] as const) o.f(c, `M${x} ${x ? 0 : -18}c-18 -2 -22 -24 -6 -34c16 -4 26 12 20 26c-3 6 -8 8 -14 8z`); });
    },
  },
];

/** ভাদ্র: sports day. */
const sports: Scene = [
  {
    z: -1.2,
    draw: (o) => {
      put(o, 250, () => {
        for (let i = 0; i < 7; i++) o.l("#dfe9e6", 4, `M${-140 + i * 46} -250V10`);
        for (let i = 0; i < 6; i++) o.l("#dfe9e6", 4, `M-150 ${-230 + i * 46}H150`);
        o.l("#ffffff", 20, "M-156 14V-256H156V14");
      }, 1.1);
      tree(o, -352, 0.62);
      pennants(o, -420, -470, 250, -420, 12, 62);
      o.l(TONE.brown, 10, "M-420 60V-480M250 -290V-430");
    },
  },
  {
    z: 0.05,
    draw: (o) => {
      put(o, -30, () => {
        o.f(TONE.deep, "M-74 0H74V-54H-74Z");
        o.f(TONE.yellow, "M-44 -54H44L24 -88H-24ZM-14 -84H14V-128H-14Z");
        o.f(TONE.yellow, "M-82 -300H82C82 -206 52 -132 0 -124C-52 -132 -82 -206 -82 -300Z");
        o.l(TONE.yellow, 16, "M-78 -278C-148 -284 -142 -188 -56 -184M78 -278C148 -284 142 -188 56 -184");
        o.at(0, -222, 0, 1, () => o.ring(5, TONE.red, 0, 44, 18));
        o.fine(() => { o.x.fillStyle = TONE.cream; o.x.font = '700 34px "Atma",sans-serif'; o.x.textAlign = "center"; o.x.fillText("প্রগতি", 0, -16); });
      }, 1.15);
      put(o, -350, () => { for (const x of [-26, 0, 26]) o.f(TONE.cream, `M${x - 5} 4V-128H${x + 5}V4Z`); o.f(TONE.red, "M-32 -126H-2V-136H-32ZM2 -126H32V-136H2Z"); });
    },
  },
  {
    z: 0.9,
    bob: { high: 190, speed: 2.1 },
    gap: 0.8,
    draw: (o) => o.at(205, -36, 0, 1, () => { o.c("#ffffff", 0, 0, 36); o.ring(5, TONE.ink, 16, 40, 11); o.c(TONE.ink, 0, 0, 12); }),
  },
  {
    z: 1.3,
    draw: (o) => {
      who(o, -255, { wear: "panjabi", a: TONE.cream, b: TONE.blue, skin: SKIN[0], l: [-44, -98], r: [-34, -104] }, 1.12);
      put(o, -255, () => o.at(-46, -96, 0.55, 1, () => { o.f(TONE.yellow, "M-13 96H13V-4H-13Z"); o.f(TONE.red, "M-5 -4H5V-50H-5Z"); }), 1.12);
      who(o, 300, { wear: "shorts", a: TONE.red, b: "#ffffff", skin: SKIN[1], l: [-36, -104], r: [34, -86] }, 1.12);
      who(o, 100, { wear: "shorts", a: TONE.blue, b: TONE.yellow, skin: SKIN[3], l: [-32, -134], r: [32, -134] }, 1.08);
      who(o, 405, { wear: "frock", a: TONE.green, b: TONE.yellow, skin: SKIN[2], l: [-30, -138], r: [30, -138] }, 1.02);
    },
  },
];

/** আশ্বিন: Durga Puja. The pandal, the three eyes, the dhak, and kash in flower. */
const durga: Scene = [
  {
    z: -1.25,
    draw: (o) => {
      kash(o, -404, 7, 1.15);
      kash(o, 404, 7, 1.15);
      o.f(TONE.red, "M-330 20V-420H330V20Z");
      o.f(TONE.deep, "M-250 20V-330C-250 -470 250 -470 250 -330V20Z");
      for (const x of [-290, 290]) { o.f(TONE.cream, `M${x - 22} 20V-420H${x + 22}V20Z`); for (let i = 0; i < 9; i++) o.f(TONE.orange, `M${x - 22} ${-400 + i * 47}h44v14h-44z`); }
      [[360, -420, TONE.yellow], [290, -478, TONE.cream], [214, -536, TONE.orange], [140, -594, TONE.cream]].forEach(([w, y, c]) => o.f(c as string, `M${-(w as number)} ${y}L${-(w as number) + 34} ${(y as number) - 58}H${(w as number) - 34}L${w} ${y}Z`));
      o.f(TONE.red, "M-104 -652C-90 -720 -20 -726 0 -800C20 -726 90 -720 104 -652Z");
      for (let i = 0; i < 11; i++) o.c(LIT, -300 + i * 60, -408 + Math.abs(Math.sin(i * 1.2)) * 12, 11);
    },
  },
  {
    z: -0.35,
    draw: (o) => {
      // chalchitra behind, then crown, face and the three eyes
      o.at(0, -278, 0, 0.84, () => {
        o.c(TONE.yellow, 0, 0, 226);
        for (let i = 0; i < 17; i++) o.at(0, 0, -1.9 + (i / 16) * 3.8, 1, () => o.petal(i % 2 ? TONE.red : TONE.teal, 150, 216, 17));
        for (let i = 0; i < 10; i++) { const d = i < 5 ? -1 : 1; o.at(0, 30, d * (0.75 + (i % 5) * 0.3), 1, () => o.l("#f6c684", 15, "M0 -60V-168")); }
        o.f(TONE.orange, "M-84 -30L-112 -118L-62 -84L-42 -158L0 -98L42 -158L62 -84L112 -118L84 -30Z");
        o.c(TONE.red, 0, -58, 15);
        o.f("#f6c684", "M-82 -34C-92 60 -42 112 0 122C42 112 92 60 82 -34C40 -52 -40 -52 -82 -34Z");
        o.f(TONE.ink, "M-82 -34C-70 -8 -40 -26 0 -30C40 -26 70 -8 82 -34C40 -52 -40 -52 -82 -34Z");
        o.f(TONE.red, "M-210 340V190C-140 110 140 110 210 190V340Z");
        for (const d of [-1, 1]) { o.f("#ffffff", `M${d * 10} 18Q${d * 36} -14 ${d * 72} 8Q${d * 38} 36 ${d * 10} 18Z`); o.c(TONE.ink, d * 38, 11, 13); }
        o.at(0, -10, Math.PI / 2, 0.6, () => { o.f("#ffffff", "M-30 0Q0 -24 30 0Q0 24 -30 0Z"); o.c(TONE.ink, 0, 0, 11); });
        o.f(TONE.red, "M-24 78Q0 70 24 78Q0 98 -24 78Z");
        o.fine(() => { o.l(TONE.ink, 6, "M-82 -4Q-46 -30 -8 4M82 -4Q46 -30 8 4"); o.l(TONE.yellow, 5, (x) => x.arc(-20, 62, 18, 1.2, 5.2)); o.l("#b5651d", 4, "M-2 20L-8 56Q0 64 8 57"); });
      });
      o.l("#c9cfd4", 12, "M250 20V-420");
      o.f("#c9cfd4", "M242 -400H258V-520L250 -546L242 -520ZM196 -470C196 -410 304 -410 304 -470L294 -520L282 -470C276 -440 224 -440 218 -470L206 -520Z");
    },
  },
  {
    z: 1.3,
    draw: (o) => {
      who(o, -300, { wear: "panjabi", a: TONE.cream, b: TONE.red, skin: SKIN[3], l: [-50, -104], r: [44, -96] }, 1.12);
      put(o, -300, () => o.at(4, -84, -0.16, 0.78, () => dhak(o)), 1.12);
      who(o, 330, { wear: "panjabi", a: TONE.yellow, b: TONE.red, skin: SKIN[1], l: [-44, -96], r: [50, -104] }, 1.12);
      put(o, 330, () => o.at(-4, -84, 0.16, 0.78, () => dhak(o, TONE.teal), true), 1.12);
      who(o, -168, { wear: "sari", a: TONE.cream, b: TONE.red, skin: SKIN[0], flower: "#ffffff", l: [-50, -168], r: [52, -130] }, 1.1);
      put(o, -168, () => o.at(-54, -182, 0, 1.1, () => { o.f(TONE.brown, "M-18 -12H18L8 10H14V16H-14V10H-8Z"); for (const [x, y, r] of [[0, -30, 12], [10, -58, 16], [-4, -94, 20]]) o.c("#efe9df", x, y, r); }));
      who(o, 180, { wear: "frock", a: TONE.red, b: TONE.yellow, skin: SKIN[2], l: [-30, -128], r: [30, -128] }, 1.02);
      who(o, 40, { wear: "shorts", a: TONE.teal, b: TONE.cream, skin: SKIN[0], r: [34, -120] }, 0.95);
    },
  },
];

const burst = (x: number, y: number, r: number, at: number, tones: string[]): Layer => ({ z: -1.6, burst: { x, y, at }, gap: 0.9, draw: (o) => o.at(x, y, 0, 1, () => spark(o, tones, r)) });

/** কার্তিক: Kali Puja. The darkest night and a thousand lamps. */
const kali: Scene = [
  burst(-270, -610, 170, 0, [TONE.yellow, TONE.orange]),
  burst(262, -630, 150, 1.7, ["#8fe6da", "#ffffff"]),
  burst(30, -690, 118, 3.1, [TONE.pink, TONE.yellow]),
  {
    z: -1.1,
    draw: (o) => {
      o.f(TONE.cream, "M-260 20V-270H260V20Z");
      o.f(TONE.red, "M-280 -270H280V-300H-280Z");
      o.f(TONE.cream, "M-160 -300V-420H160V-300Z");
      o.f(TONE.red, "M-176 -420H176V-446H-176Z");
      const spire = (x: number, y: number, k: number) => o.at(x, y, 0, k, () => { o.f(TONE.cream, "M-38 0V-70H38V0Z"); o.f(TONE.red, "M-50 -70C-46 -130 -14 -138 0 -190C14 -138 46 -130 50 -70Z"); o.c(TONE.yellow, 0, -196, 11); });
      spire(0, -446, 1.35);
      for (const d of [-1, 1]) { spire(d * 120, -446, 0.78); spire(d * 224, -300, 0.86); }
      o.f(LIT, "M-62 20V-150C-62 -210 62 -210 62 -150V20Z");
      for (const x of [-190, -120, 120, 190]) o.f(LIT, `M${x - 22} 0V-120C${x - 22} -160 ${x + 22} -160 ${x + 22} -120V0Z`);
      for (const x of [-90, 0, 90]) o.f(LIT, `M${x - 17} -320V-372C${x - 17} -398 ${x + 17} -398 ${x + 17} -372V-320Z`);
    },
  },
  {
    z: 0.1,
    draw: (o) => {
      for (let i = 0; i < 9; i++) put(o, -420 + i * 105, () => o.at(0, 0, 0, i % 2 ? 0.8 : 1, () => { lamp(o, "#b5623a"); o.f(LIT, "M0 -22C-8 -34 -4 -46 2 -58C8 -44 10 -34 0 -22Z"); }), i === 4 ? 1.9 : 1);
      for (const [x, k] of [[-240, 0.85], [246, 0.85]]) put(o, x, () => o.at(0, -150, 0, k, () => { o.ring(5, TONE.red, 8, 104, 50); o.ring(5, "#e34a55", 6, 60, 24, 0.6); o.l(TONE.yellow, 10, "M0 0L44 -78"); for (let i = 0; i < 4; i++) o.c(TONE.yellow, 40 + (i % 2) * 12, -70 - i * 9, 7); o.l(TONE.green, 10, "M0 96V170"); }));
    },
  },
  {
    z: 1.35,
    draw: (o) => {
      who(o, -330, { wear: "sari", a: TONE.red, b: TONE.yellow, skin: SKIN[2], flower: "#ffffff", r: [40, -104], l: [18, -100] }, 1.1);
      put(o, -330, () => o.at(34, -108, 0, 0.5, () => lamp(o)), 1.1);
      who(o, 130, { wear: "frock", a: TONE.plum, b: TONE.yellow, skin: SKIN[0], r: [44, -126] }, 1.06);
      who(o, 330, { wear: "shorts", a: TONE.yellow, b: TONE.deep, skin: SKIN[1], l: [-44, -126] }, 1.06);
      for (const [x, y] of [[184, -150], [278, -150]]) put(o, x, () => o.at(0, y, 0, 0.34, () => { spark(o, [LIT, TONE.orange], 100); o.c(LIT, 0, 0, 24); }));
      who(o, -110, { wear: "panjabi", a: TONE.teal, b: TONE.yellow, skin: SKIN[3], l: [-34, -150] }, 1.1);
    },
  },
];

/** পৌষ: music nights while it snows outside. */
const music: Scene = [
  {
    z: -1.15,
    draw: (o) => {
      for (const [x, k] of [[-422, 0.95], [424, 1]]) put(o, x, () => { o.f(TONE.brown, "M-10 8V-40H10V8Z"); for (let i = 0; i < 4; i++) o.f(i % 2 ? "#e9f1f4" : "#3d7d70", `M${-74 + i * 15} ${-30 - i * 56}H${74 - i * 15}L0 ${-140 - i * 56}Z`); }, k);
      o.f(TONE.deep, "M-360 20V-560H360V20Z");
      o.f(TONE.plum, "M-320 -30V-500H320V-30Z");
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) o.f(i % 2 ? TONE.red : "#e0404c", `M${d * 350} -540H${d * (270 - i * 40)}C${d * (262 - i * 40)} -330 ${d * (292 - i * 14)} -200 ${d * (328 - i * 8)} -30H${d * 350}Z`);
      o.f(TONE.yellow, "M-376 -560H376V-600H-376Z");
      for (let i = 0; i < 9; i++) o.f(i % 2 ? TONE.red : TONE.yellow, `M${-342 + i * 76} -560Q${-304 + i * 76} -470 ${-266 + i * 76} -560Z`);
      for (let i = 0; i < 12; i++) o.c(LIT, -340 + i * 62, -580, 11);
      o.f(TONE.brown, "M-390 30H390V-130H-390Z");
      for (let i = 0; i < 9; i++) o.at(-320 + i * 80, -70, 0, 0.3, () => o.ring(8, TONE.yellow, 10, 90, 26));
    },
  },
  {
    z: -0.35,
    draw: (o) => {
      const on = (x: number, d: () => void, k = 1) => o.at(x, -128, 0, k, d);
      on(0, () => person(o, 0, 0, { wear: "sari", a: TONE.yellow, b: TONE.red, skin: SKIN[2], sit: true, flower: "#ffffff", l: [-24, -62], r: [26, -62] }), 1.2);
      on(0, () => { o.f(TONE.brown, "M-64 10H64V-38H-64Z"); o.f(TONE.cream, "M-56 -38H56V-50H-56Z"); o.fine(() => { for (let i = 0; i < 12; i++) o.l(TONE.ink, 3, `M${-50 + i * 9} -49V-41`); }); o.f(TONE.red, "M-58 0H58V-26H-58Z"); });
      on(-195, () => person(o, 0, 0, { wear: "panjabi", a: TONE.cream, b: TONE.red, skin: SKIN[1], sit: true, l: [-30, -44], r: [26, -44] }), 1.2);
      on(-195, () => { o.f("#b9c2c8", "M-62 10C-70 -30 -14 -30 -20 10Z"); o.c("#ffffff", -41, -20, 21, 9); o.f(TONE.orange, "M10 10C2 -34 56 -34 48 10Z"); o.c("#ffffff", 29, -23, 18, 8); });
      on(200, () => person(o, 0, 0, { wear: "panjabi", a: TONE.teal, b: TONE.yellow, skin: SKIN[3], sit: true, l: [-50, -96], r: [20, -52] }), 1.2);
      on(200, () => o.at(26, -34, -0.86, 0.62, () => { o.f(TONE.brown, "M-10 -250H10V0H-10Z"); o.c(TONE.orange, 0, 26, 52, 46); o.c(TONE.yellow, 0, 26, 30, 26); }));
      o.l("#22262b", 6, "M78 -128V-272L46 -290");
      o.c("#22262b", 42, -292, 13);
    },
  },
  {
    z: 1.35,
    draw: (o) => {
      [-340, -215, -90, 45, 175, 300, 405].forEach((x, i) => who(o, x, { ...someone(i * 2 + 3), back: true, flower: i % 3 === 0 ? "#ffffff" : undefined }, i % 3 === 1 ? 0.98 : 0.94));
    },
  },
];

/** সারা বছর: home, Greater Philadelphia. */
const home: Scene = [
  {
    z: -1.3,
    draw: (o) => {
      const tower = (x: number, w: number, h: number, c: string, top = 0) => put(o, x, () => {
        o.f(c, `M${-w / 2} 30V${-h}H${w / 2}V30Z`);
        if (top) o.f(c, `M${-w / 2} ${-h}L0 ${-h - top}L${w / 2} ${-h}Z`);
        for (let y = 0; y < h / 46 - 1; y++) for (let k = 0; k < 2; k++) if ((y * 3 + k * 5 + x) % 4) o.f(LIT, `M${-w * 0.3 + k * w * 0.36} ${-h + 24 + y * 46}h${w * 0.2}v22h${-w * 0.2}z`);
      });
      tower(-410, 92, 330, "#8d86c9");
      tower(-300, 90, 520, "#6f69b4", 96);
      tower(-186, 84, 420, "#a09ad6", 70);
      tower(186, 96, 560, "#6f69b4", 120);
      tower(300, 88, 400, "#8d86c9");
      tower(410, 96, 290, "#a09ad6");
      // City Hall, with its tower
      o.f("#efe2cc", "M-120 20V-230H120V20Z");
      o.f("#dccbb0", "M-48 -230V-520H48V-230Z");
      o.f("#8fa7a0", "M-58 -520C-54 -610 54 -610 58 -520Z");
      o.f("#55706a", "M-10 -586H10V-640C10 -664 -10 -664 -10 -640Z");
      o.c(LIT, 0, -456, 27);
      o.l(TONE.ink, 5, "M0 -456V-474M0 -456L13 -448");
      for (const x of [-92, -50, 50, 92]) o.f(LIT, `M${x - 12} -60V-120C${x - 12} -142 ${x + 12} -142 ${x + 12} -120V-60Z`);
    },
  },
  {
    z: 0,
    draw: (o) => {
      ([[-408, "#c8553d", TONE.cream], [-290, TONE.yellow, TONE.red], [-172, "#b5483a", TONE.cream], [172, TONE.teal, TONE.cream], [290, "#e9a08a", TONE.deep], [408, "#c8553d", TONE.cream]] as const).forEach(([x, a, b], i) => house(o, x, 108, i % 2 ? 250 : 214, a, b, 2));
      tree(o, -60, 0.72, TONE.orange, TONE.yellow);
      tree(o, 66, 0.7, TONE.green, TONE.leaf);
      o.l(TONE.brown, 7, "M-230 -270Q0 -186 230 -270");
      for (let i = 0; i < 6; i++) { const x = -165 + i * 66, y = -230 - Math.abs(i - 2.5) * 9 + 8; o.f([TONE.red, TONE.yellow][i % 2], `M${x - 28} ${y}H${x + 28}V${y + 56}L${x} ${y + 42}L${x - 28} ${y + 56}Z`); }
    },
  },
  {
    z: 1.35,
    draw: (o) => {
      // three generations, hand in hand
      const row: [number, Person, number][] = [
        [-345, { wear: "sari", a: "#ffffff", b: TONE.red, skin: SKIN[2], hair: "#d8d2cc", r: [46, -78] }, 1.04],
        [-250, { wear: "panjabi", a: TONE.cream, b: TONE.brown, skin: SKIN[1], hair: "#d8d2cc", l: [-48, -80], r: [44, -66] }, 1.1],
        [-160, { wear: "shorts", a: TONE.orange, b: TONE.blue, skin: SKIN[0], l: [-44, -74], r: [40, -80] }, 1],
        [-66, { wear: "sari", a: TONE.teal, b: TONE.yellow, skin: SKIN[2], l: [-50, -78], r: [44, -62], flower: "#ffffff" }, 1.1],
        [22, { wear: "frock", a: TONE.pink, b: TONE.red, skin: SKIN[0], l: [-42, -66], r: [40, -70] }, 1],
        [116, { wear: "panjabi", a: TONE.red, b: TONE.yellow, skin: SKIN[3], l: [-50, -68], r: [46, -74] }, 1.12],
        [216, { wear: "sari", a: TONE.yellow, b: TONE.deep, skin: SKIN[1], l: [-48, -76], r: [42, -70] }, 1.08],
        [308, { wear: "shorts", a: TONE.green, b: TONE.cream, skin: SKIN[2], l: [-46, -72], r: [34, -116] }, 0.98],
      ];
      row.forEach(([x, p, k]) => who(o, x, p, k));
    },
  },
];

/** নতুন: an empty hoop, for whatever comes next, or for your name. */
const hoopText = { name: "" };
export const setHoop = (name: string) => void (hoopText.name = name);
const drawHoop = (o: Pen) => o.at(0, -440, 0, 1, () => {
  const words = hoopText.name.trim().split(/\s+/).filter(Boolean).slice(0, 3);
  if (!words.length) {
    o.x.scale(0.74, 0.74);
    o.ring(16, [TONE.red, TONE.orange], 196, 300, 26);
    o.ring(12, [TONE.teal, TONE.blue], 112, 190, 26, 0.26);
    o.ring(8, TONE.yellow, 40, 106, 24);
    o.c(TONE.red, 0, 0, 36);
    return;
  }
  const x = o.x, font = (q: number) => `700 ${q}px "Atma","Yatra One",sans-serif`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineJoin = "round";
  x.font = font(190);
  const widest = Math.max(...words.map((w) => x.measureText(w).width));
  const q = Math.min(170, (190 * 400) / widest, 380 / words.length);
  x.font = font(q);
  words.forEach((w, i) => {
    x.fillStyle = [TONE.red, TONE.blue, TONE.green][i % 3];
    x.fillText(w, 0, (i - (words.length - 1) / 2) * q * 1.12);
  });
  for (let i = 0; i < 20; i++) o.at(0, 0, (i / 20) * TAU, 1, () => o.petal([TONE.yellow, TONE.orange][i % 2], 226, 258, 9));
});
const open: Scene = [
  {
    z: -0.7,
    draw: (o) => {
      o.f(TONE.brown, "M-26 20L-14 -170H14L26 20ZM-150 26H150V-6H-150Z");
      o.c("#b9793f", 0, -440, 306);
      o.c("#8f5528", 0, -440, 284);
      o.c(TONE.cream, 0, -440, 272);
      o.f("#b9793f", "M-34 -742H34V-792H-34Z");
      o.c(TONE.yellow, 0, -768, 15);
      tree(o, -352, 0.6, TONE.leaf, TONE.green);
      tree(o, 355, 0.6, TONE.orange, TONE.yellow);
    },
  },
  { z: -0.62, live: true, draw: drawHoop },
  {
    z: 1.3,
    draw: (o) => {
      who(o, -300, { wear: "sari", a: TONE.cream, b: TONE.red, skin: SKIN[0], flower: "#ffffff", r: [52, -118] }, 1.12);
      put(o, -205, () => o.at(0, -150, 0.7, 1, () => { o.f("#cfd6db", "M-6 120L0 152L6 120V-110C6 -130 -6 -130 -6 -110Z"); o.f(TONE.deep, "M-2.5 -92H2.5V-112H-2.5Z"); }));
      o.l(TONE.red, 8, "M-128 -216C-40 -330 40 -90 150 -120S250 -40 286 -56");
      who(o, 215, { wear: "shorts", a: TONE.yellow, b: TONE.teal, skin: SKIN[2], l: [-46, -102] }, 1.06);
      put(o, 330, () => { o.f(TONE.brown, "M-50 4H50V-14H-50ZM-50 -104H50V-122H-50Z"); o.f(TONE.red, "M-40 -14H40V-104H-40Z"); o.fine(() => { for (let i = 0; i < 6; i++) o.l("#e8606a", 4, `M-38 ${-26 - i * 14}L38 ${-32 - i * 14}`); }); });
      who(o, 60, { wear: "frock", a: TONE.teal, b: TONE.yellow, skin: SKIN[1], l: [-30, -136], r: [34, -124] }, 1.04);
    },
  },
];

export const SCENES: Scene[] = [saraswati, boishakh, picnic, sports, durga, kali, music, home, open];
/** The event kind (config/year.ts) each scene belongs to. The open hoop is also where names are sewn. */
export const SCENE_KINDS = ["saraswati", "boishakh", "picnic", "sports", "durga", "kali", "music", "home", "none"] as const;
export const HOOP = SCENE_KINDS.indexOf("none");

/**
 * Which scenes stand on the planet, in order round it: one for each kind of
 * event on the calendar (from the page's data-plots), and always the open hoop
 * last, for names. With nothing to go on, all of them.
 */
export function pickScenes(kinds: string | null | undefined): number[] {
  if (kinds == null) return SCENES.map((_, i) => i);
  const picks = [...new Set(kinds.split(",").map((k) => SCENE_KINDS.indexOf(k.trim() as (typeof SCENE_KINDS)[number])).filter((i) => i >= 0 && i !== HOOP))].sort((a, b) => a - b);
  return [...picks, HOOP];
}

// ── the face of the planet ─────────────────────────────────────────────────

export const MONTHS = ["মাঘ", "বৈশাখ", "আষাঢ়", "ভাদ্র", "আশ্বিন", "কার্তিক", "পৌষ", "বারো মাস", "নতুন"];
/** ground, panel, thread */
export const PLOTS: [string, string, string][] = [
  ["#f3c94a", "#fff0bd", "#c5202f"], ["#e8794f", "#ffd9b0", "#8f1222"], ["#8cbf6a", "#e6f0c2", "#2f6b3a"],
  ["#4fa58c", "#cfe9d8", "#1c5a4a"], ["#eba23c", "#ffe3a6", "#a31c2e"], ["#3c3a78", "#8f8ac6", "#f5c84a"],
  ["#b9c4e2", "#eef1fa", "#4a3f86"], ["#d98a78", "#f9dcc9", "#7d2a24"], ["#efe0bf", "#fffaf0", "#c5202f"],
];
export const MAP = 1000; // map units from the middle of the face…
export const MAPANGLE = 1.95; // …to this many radians round the globe

/** The kantha that wraps the planet: a lotus at the heart, a panel for every month, then open ground. */
export function drawFace(o: Pen, picks: number[] = PLOTS.map((_, i) => i)) {
  const n = picks.length, step = TAU / n;
  const wedge = (c: string, i: number, r0: number, r1: number, inset = 0) => o.f(c, (x) => {
    const a = i * step - Math.PI / 2 - step / 2;
    x.arc(0, 0, r1, a + inset / r1, a + step - inset / r1);
    if (r0) x.arc(0, 0, r0, a + step - inset / r0, a + inset / r0, true);
    else x.lineTo(0, 0);
    x.closePath();
  });
  for (let i = 0; i < n; i++) {
    const p = picks[i];
    const [ground, panel, thread] = PLOTS[p];
    wedge(ground, i, 0, MAP);
    o.at(0, 0, i * step, 1, () => {
      // old-sari patches on the open ground
      for (let k = 0; k < 4; k++) o.fine(() => {
        o.x.globalAlpha = 0.35;
        const a = -step / 2 + (k + 0.5) * (step / 4);
        o.at(0, 0, a, 1, () => {
          if ((k + i) % 2) for (let q = 0; q < 6; q++) o.l(panel, 5, `M${-34 + q * 14} -690V-985`);
          else for (let q = 0; q < 24; q++) o.c(panel, ((q * 37) % 90) - 45, -700 - ((q * 53) % 280), 5);
        });
        o.x.globalAlpha = 1;
      });
    });
    wedge(panel, i, 330, 640, 16);
    o.at(0, 0, i * step, 1, () => {
      const m = PANELS[p];
      o.at(0, -505, 0, 1, () => m(o, thread));
      o.x.fillStyle = thread;
      o.x.font = `700 ${MONTHS[p].length > 6 ? 48 : 60}px "Atma",sans-serif`;
      o.x.textAlign = "center";
      o.x.fillText(MONTHS[p], 0, -366);
    });
  }
  // borders
  const band = (r: number, w: number, c: string) => o.l(c, w, (x) => x.arc(0, 0, r, 0, 7));
  band(664, 30, TONE.deep);
  for (let i = 0; i < 72; i++) o.at(0, 0, (i / 72) * TAU, 1, () => o.f(i % 2 ? TONE.yellow : TONE.cream, "M-13 -653H13L0 -676Z"));
  band(310, 26, TONE.blue);
  o.c(TONE.cream, 0, 0, 298);
  for (let i = 0; i < 36; i++) o.at(0, 0, (i / 36) * TAU, 1, () => o.c(TONE.yellow, 0, -310, 8));
  // the hundred-petalled lotus every nakshi kantha starts from
  o.ring(18, [TONE.red, TONE.orange], 196, 290, 25);
  o.ring(18, [TONE.yellow, TONE.teal], 170, 246, 15, Math.PI / 18);
  o.ring(12, [TONE.pink, TONE.red], 92, 190, 30);
  o.ring(12, TONE.blue, 100, 150, 11, Math.PI / 12);
  o.ring(8, [TONE.yellow, TONE.orange], 34, 96, 21);
  o.c(TONE.red, 0, 0, 34);
  o.c(TONE.yellow, 0, 0, 14);
}

const PANELS: ((o: Pen, t: string) => void)[] = [
  (o) => o.at(-118, -96, 0, 0.72, () => swan(o)),
  (o) => sunFace(o, 62),
  (o) => { o.at(-14, 4, -0.3, 0.6, () => kalka(o, TONE.green, TONE.yellow, TONE.red)); o.at(62, 6, 0.3, 0.6, () => kalka(o, TONE.orange, TONE.yellow, TONE.green), true); o.at(-84, 4, -0.5, 0.5, () => kalka(o, TONE.red, TONE.cream, TONE.green)); },
  (o) => { o.at(0, -26, 0.06, 0.62, () => fish(o, TONE.teal, TONE.yellow, TONE.red)); o.at(0, 40, -0.06, 0.5, () => fish(o, TONE.orange, TONE.cream, TONE.blue), true); },
  (o) => o.at(0, 10, 0, 0.95, () => dhak(o)),
  (o) => { for (const [x, k] of [[-78, 0.78], [0, 1.15], [78, 0.78]]) o.at(x, 54, 0, k, () => lamp(o)); },
  (o) => o.at(0, 10, 0.5, 0.42, () => veena(o)),
  (o) => { for (let i = 0; i < 5; i++) person(o, -104 + i * 52, 66, { ...someone(i + 2), scale: 0.66 }); },
  (o) => o.at(0, 0, 0, 0.19, () => alpona(o, TONE.red)),
];

export const clampWords = (s: string) => s.slice(0, 26).replace(/[<>]/g, "");
