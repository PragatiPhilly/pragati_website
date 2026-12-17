/**
 * Folk drawings, shared by the river (painted on sails and boats) and the
 * planet (sewn). Every figure is drawn from its feet up: (0,0) is the ground,
 * y goes up the screen as a negative number, a grown-up is about 180 tall.
 *
 * Two kinds of mark: shapes (f, c, petal…) are what the planet turns into
 * stitches; `fine` marks (faces, buttons, pleats) are only ever painted.
 */
import { TAU } from "./engine";

export const INK = "#2a1418";
export const TONE = {
  red: "#c5202f", deep: "#8f1222", orange: "#e8602c", yellow: "#f5b324", cream: "#fff4df", white: "#ffffff",
  green: "#3f8a4c", leaf: "#7cb35a", teal: "#127c86", sky: "#6bb7c6", blue: "#24407f", night: "#1b2350",
  pink: "#e87f92", plum: "#7a3268", brown: "#8a5532", ink: INK,
} as const;
export const SKIN = ["#b9784f", "#a5663f", "#c98c62", "#8d5433"];

type PathArg = string | ((x: CanvasRenderingContext2D) => void);

export class Pen {
  constructor(public x: CanvasRenderingContext2D, public painted = true) {}
  f(c: string, d: PathArg) {
    this.x.fillStyle = c;
    if (typeof d === "string") this.x.fill(new Path2D(d));
    else {
      this.x.beginPath();
      d(this.x);
      this.x.fill();
    }
  }
  l(c: string, w: number, d: PathArg, dash?: number[]) {
    const x = this.x;
    x.strokeStyle = c;
    x.lineWidth = w;
    x.lineCap = x.lineJoin = "round";
    if (dash) x.setLineDash(dash);
    if (typeof d === "string") x.stroke(new Path2D(d));
    else {
      x.beginPath();
      d(x);
      x.stroke();
    }
    if (dash) x.setLineDash([]);
  }
  c(c: string, px: number, py: number, r: number, ry = r) {
    this.f(c, (x) => x.ellipse(px, py, r, ry, 0, 0, 7));
  }
  at(px: number, py: number, rot: number, k: number, draw: () => void, flip = false) {
    this.x.save();
    this.x.translate(px, py);
    this.x.rotate(rot);
    this.x.scale(flip ? -k : k, k);
    draw();
    this.x.restore();
  }
  /** Marks too small to sew: only painted. */
  fine(draw: () => void) {
    if (this.painted) draw();
  }
  petal(c: string, a: number, b: number, w: number) {
    const q = b - a;
    this.f(c, `M0 ${-a}C${-w} ${-a - q * 0.35} ${-w} ${-a - q * 0.75} 0 ${-b}C${w} ${-a - q * 0.75} ${w} ${-a - q * 0.35} 0 ${-a}Z`);
  }
  ring(n: number, c: string | string[], a: number, b: number, w: number, off = 0) {
    for (let i = 0; i < n; i++) this.at(0, 0, (i / n) * TAU + off, 1, () => this.petal(Array.isArray(c) ? c[i % c.length] : c, a, b, w));
  }
}

// ── people ─────────────────────────────────────────────────────────────────

export type Person = {
  wear: "sari" | "panjabi" | "frock" | "shorts";
  a: string; // main cloth
  b: string; // border / second cloth
  skin?: string;
  hair?: string;
  /** where each hand is, from the feet; default: hanging */
  l?: [number, number];
  r?: [number, number];
  scale?: number;
  flip?: boolean;
  flower?: string;
  sit?: boolean;
  back?: boolean; // seen from behind
};

export function person(o: Pen, px: number, py: number, p: Person) {
  const kid = p.wear === "frock" || p.wear === "shorts";
  const skin = p.skin ?? SKIN[0], hair = p.hair ?? "#24151a";
  const top = kid ? -92 : -128; // shoulders
  const hy = kid ? -116 : -152, hr = kid ? 19 : 18;
  const drop = p.sit ? (kid ? 26 : 44) : 0;
  const arm = (side: number, to: [number, number] | undefined) => {
    const sx = side * (kid ? 13 : 18), sy = top + 8;
    const [hx, hy2] = to ?? [side * (kid ? 22 : 29), kid ? -52 : -70];
    const ex = (sx + hx) / 2 + side * 7, ey = (sy + hy2) / 2 + 7;
    o.l(skin, kid ? 9 : 10, `M${sx} ${sy}Q${ex} ${ey} ${hx} ${hy2}`);
    const mx = sx + (ex - sx) * 0.62, my = sy + (ey - sy) * 0.62;
    o.l(p.wear === "sari" ? p.b : p.a, kid ? 13 : 15, p.wear === "panjabi" ? `M${sx} ${sy}Q${ex} ${ey} ${sx * 0.2 + hx * 0.8} ${sy * 0.2 + hy2 * 0.8}` : `M${sx} ${sy}L${mx} ${my}`);
  };
  o.at(px, py + drop, 0, p.scale ?? 1, () => {
    // long hair behind
    if (p.wear === "sari" && !p.back) o.c(hair, -13, hy + 10, 12, 13);
    if (p.wear === "frock") {
      o.c(hair, -17, hy + 10, 7, 12);
      o.c(hair, 17, hy + 10, 7, 12);
    }
    if (p.wear === "sari") {
      arm(1, p.r);
      o.f(p.b, `M-19 ${top}Q0 ${top - 9} 19 ${top}L15 -92H-15Z`); // blouse
      o.f(p.a, p.sit ? "M-17 -96C-30 -84 -62 -66 -58 -46C-40 -40 40 -40 58 -46C62 -66 30 -84 17 -96Z" : "M-16 -98C-24 -70 -36 -30 -40 0C-14 6 14 6 40 0C36 -30 24 -70 16 -98Z");
      if (!p.sit) {
        o.f(p.b, "M-38.5 -13C-14 -7 14 -7 38.5 -13L40 0C14 6 -14 6 -40 0Z");
        o.fine(() => o.l("rgba(0,0,0,.18)", 1.6, "M-6 -92C-10 -60 -14 -30 -15 -12M4 -92C4 -60 4 -30 3 -10M12 -92C18 -60 22 -34 22 -12"));
      } else o.f(p.b, "M-58 -50C-40 -44 40 -44 58 -50L58 -42C40 -36 -40 -36 -58 -42Z");
      o.f(p.a, `M14 -100L-20 ${top - 2}C-27 ${top + 6} -30 -84 -33 -58L-20 -56C-19 -80 -16 -100 -10 -106L10 -88Z`); // pallu
      o.f(p.b, "M-34 -66L-20 -64L-20 -54L-33 -56Z");
      arm(-1, p.l);
    } else if (p.wear === "panjabi") {
      if (p.sit) o.f(TONE.white, "M-52 -44C-30 -62 30 -62 52 -44C40 -32 -40 -32 -52 -44Z");
      else {
        o.f(TONE.cream, "M-18 -62L-20 -6H-5L0 -54L5 -6H20L18 -62Z");
        o.f(skin, "M-21 -6H-4V0H-25ZM4 -6H21L25 0H4Z");
      }
      arm(1, p.r);
      o.f(p.a, `M-21 ${top}Q0 ${top - 9} 21 ${top}C24 -96 26 -70 ${p.sit ? "26 -48H-26" : "29 -44Q0 -38 -29 -44"}C-26 -70 -24 -96 -21 ${top}Z`);
      o.f(p.b, p.back ? "" : `M-3 ${top - 4}H3V-92H-3Z`);
      if (!p.sit) o.f(p.b, "M-28.5 -50Q0 -44 28.5 -50L29 -44Q0 -38 -29 -44Z");
      arm(-1, p.l);
    } else if (p.wear === "frock") {
      if (!p.sit) o.f(skin, "M-11 -30H-4V0H-12ZM4 -30H11L12 0H4Z");
      arm(1, p.r);
      o.f(p.a, p.sit ? "M-14 -92Q0 -97 14 -92C18 -70 40 -44 38 -28H-38C-40 -44 -18 -70 -14 -92Z" : "M-14 -92Q0 -97 14 -92C18 -70 28 -44 33 -24Q0 -16 -33 -24C-28 -44 -18 -70 -14 -92Z");
      if (!p.sit) o.f(p.b, "M-31 -32Q0 -24 31 -32L33 -24Q0 -16 -33 -24Z");
      arm(-1, p.l);
    } else {
      if (!p.sit) o.f(skin, "M-13 -30H-4V0H-14ZM4 -30H13L14 0H4Z");
      o.f(p.b, p.sit ? "M-34 -38Q0 -56 34 -38Q0 -24 -34 -38Z" : "M-16 -54H16L17 -24H3L0 -38L-3 -24H-17Z");
      arm(1, p.r);
      o.f(p.a, `M-16 -92Q0 -97 16 -92L18 -48H-18Z`);
      arm(-1, p.l);
    }
    // neck and head
    o.f(skin, `M-5 ${top + 3}V${hy + 8}H5V${top + 3}Z`);
    if (p.back) {
      o.c(hair, 0, hy, hr, hr + 1);
      if (p.wear === "sari") o.c(hair, 0, hy + 14, 11, 9);
    } else {
      o.c(hair, 0, hy - 2.5, hr + 1.5, hr + 0.5);
      o.f(skin, `M${-hr + 2} ${hy - 4}C${-hr - 1} ${hy + hr * 1.42} ${hr + 1} ${hy + hr * 1.42} ${hr - 2} ${hy - 4}C${hr * 0.45} ${hy - hr * 0.72} ${-hr * 0.2} ${hy - hr * 0.55} ${-hr + 2.5} ${hy - 3}Z`);
      o.fine(() => {
        o.l(INK, 1.7, `M-9.5 ${hy + 0.5}Q-6 ${hy - 2.5} -2.5 ${hy + 0.5}M2.5 ${hy + 0.5}Q6 ${hy - 2.5} 9.5 ${hy + 0.5}`);
        o.c(INK, -6, hy + 1, 1.9);
        o.c(INK, 6, hy + 1, 1.9);
        o.l("#7a1f1a", 1.9, `M-4.5 ${hy + 8.5}Q0 ${hy + 12.5} 4.5 ${hy + 8.5}`);
        if (p.wear === "sari") {
          o.c(TONE.red, 0, hy - 5.5, 2.3);
          o.c(TONE.yellow, -15.5, hy + 7, 2);
          o.c(TONE.yellow, 15.5, hy + 7, 2);
        }
      });
    }
    if (p.flower) for (let i = 0; i < 3; i++) o.c(p.flower, -19 + i * 4.5, hy + (p.back ? 12 : 2) + Math.abs(i - 1) * 3, 4.2);
  }, p.flip);
}

/** A repeatable stranger: give it any number. */
export function someone(i: number): Person {
  const cloth: [string, string][] = [[TONE.cream, TONE.red], [TONE.yellow, TONE.red], [TONE.red, TONE.yellow], [TONE.teal, TONE.yellow], [TONE.orange, TONE.cream], [TONE.green, TONE.cream], [TONE.blue, TONE.yellow], [TONE.pink, TONE.deep], [TONE.plum, TONE.yellow]];
  const [a, b] = cloth[(i * 5) % cloth.length];
  const wear = (["sari", "panjabi", "frock", "sari", "panjabi", "shorts"] as const)[i % 6];
  return { wear, a, b, skin: SKIN[(i * 3) % 4], hair: i % 7 === 4 ? "#b9b2ad" : undefined, flower: wear === "sari" && i % 2 ? TONE.white : undefined };
}

// ── creatures and things ───────────────────────────────────────────────────

/** A painted wooden owl, about 260 tall. */
export function owl(o: Pen, a: string = TONE.red, b: string = TONE.yellow, c: string = TONE.cream) {
  o.f(b, "M-40 0H-8V-14H-40ZM8 0H40V-14H8Z");
  o.f(a, "M0 -262C-42 -240 -96 -232 -98 -170C-104 -80 -78 -10 0 -8C78 -10 104 -80 98 -170C96 -232 42 -240 0 -262Z");
  o.f(a, "M-92 -206L-104 -268L-44 -238ZM92 -206L104 -268L44 -238Z");
  o.f(c, "M0 -132C-46 -132 -56 -84 -52 -52C-40 -22 40 -22 52 -52C56 -84 46 -132 0 -132Z");
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) o.c(r % 2 ? a : b, (i - (3 - (r % 2)) / 2) * 24, -104 + r * 26, 8, 10);
  o.f(b, "M-98 -160C-118 -110 -108 -56 -70 -30C-66 -80 -74 -130 -98 -160ZM98 -160C118 -110 108 -56 70 -30C66 -80 74 -130 98 -160Z");
  for (const d of [-1, 1]) {
    o.c(c, d * 42, -186, 38);
    o.c(INK, d * 42, -186, 26);
    o.c(b, d * 42, -186, 18);
    o.c(INK, d * 42, -186, 9);
    o.fine(() => {
      for (let i = 0; i < 12; i++) o.at(d * 42, -186, (i / 12) * TAU, 1, () => o.l(a, 3, "M0 -29V-36"));
      o.c("#fff", d * 42 - 4, -190, 3.5);
    });
  }
  o.f(TONE.orange, "M-13 -172H13L0 -140Z");
  o.fine(() => o.l(c, 4, "M-60 -232Q-30 -222 0 -240Q30 -222 60 -232", [1, 9]));
}

/** A terracotta horse: tall neck, pricked ears, painted saddle. About 270 tall. */
export function horse(o: Pen, a: string = TONE.orange, b: string = TONE.yellow, c: string = TONE.cream) {
  o.f(a, "M-92 0L-84 -110H-56L-62 0ZM62 0L56 -110H84L92 0Z");
  o.f(a, "M-96 -150C-60 -176 40 -176 70 -160L64 -240C62 -262 84 -274 104 -262L142 -236C148 -224 140 -214 126 -216L104 -216C108 -180 108 -140 88 -100C40 -84 -50 -84 -92 -100C-102 -116 -102 -136 -96 -150Z");
  o.f(a, "M72 -258L66 -300L86 -268ZM92 -264L98 -302L108 -262Z");
  o.f(a, "M-94 -146C-124 -140 -126 -90 -112 -60C-104 -90 -104 -116 -88 -124Z");
  o.f(c, "M-48 -172C-20 -178 10 -178 34 -172L30 -112H-44Z");
  o.f(b, "M-38 -164H24L21 -122H-35Z");
  for (let i = 0; i < 3; i++) o.c(TONE.red, -26 + i * 20, -143, 7);
  o.f(b, "M60 -206L106 -200L108 -186L61 -192ZM58 -176L106 -172L104 -158L59 -162Z");
  o.f(c, "M-88 -30H-60V-18H-89ZM62 -30H90L91 -18H62Z");
  o.fine(() => {
    o.c(INK, 106, -244, 5);
    o.l(INK, 3, "M130 -224H116");
    o.l(c, 4, "M62 -252C56 -220 60 -190 60 -166", [1, 9]);
  });
}

export function elephant(o: Pen, a: string = TONE.blue, b: string = TONE.yellow, c: string = TONE.red) {
  o.f(a, "M-120 0V-90C-128 -170 -70 -206 0 -204C40 -224 100 -212 112 -166C122 -120 116 -70 126 -30C134 -14 150 -20 150 -36L162 -30C160 0 126 8 112 -14C98 -50 104 -90 84 -108L80 0H44L40 -70H-40L-44 0H-80L-82 -56H-86L-88 0Z");
  o.f(c, "M-74 -186C-40 -206 0 -206 16 -200L12 -96H-70Z");
  o.f(b, "M-64 -176C-36 -192 -4 -192 8 -188L5 -108H-60Z");
  o.at(-28, -144, 0, 1, () => o.ring(8, [c, TONE.teal], 6, 30, 10));
  o.f(b, "M28 -196C52 -186 60 -150 48 -122C28 -116 12 -140 14 -168Z");
  o.f(TONE.cream, "M100 -96C118 -92 134 -86 142 -72C126 -76 112 -78 102 -80Z");
  o.f(b, "M-120 -16H-86V0H-120ZM44 -16H80V0H44ZM-80 -16H-45V0H-80Z");
  o.fine(() => {
    o.c("#fff", 84, -160, 8);
    o.c(INK, 85, -160, 5);
    o.l(TONE.cream, 4, "M70 -196C90 -196 104 -180 106 -160", [1, 9]);
  });
}

export function tiger(o: Pen, a: string = TONE.yellow, b: string = TONE.red) {
  o.f(a, "M-150 0V-40C-150 -120 -110 -150 -40 -150H30C50 -206 140 -204 152 -146C158 -104 130 -80 98 -78L96 0H62L58 -60H-60L-70 0H-104L-108 -50H-112L-116 0Z");
  o.f(a, "M-146 -96C-190 -110 -186 -180 -150 -186C-168 -160 -160 -130 -126 -124ZM44 -186L48 -216L74 -196ZM118 -198L142 -214L146 -182Z");
  for (let i = 0; i < 5; i++) o.f(b, `M${-112 + i * 32} -148L${-100 + i * 32} -150L${-104 + i * 32} -92Z`);
  o.c(TONE.cream, 96, -116, 34, 24);
  o.f(b, "M84 -134H108L96 -120Z");
  o.f(b, "M70 -190L78 -194L80 -172ZM92 -198H100L96 -174ZM114 -194L122 -190L112 -172Z");
  o.fine(() => {
    for (const d of [-1, 1]) {
      o.c("#fff", 96 + d * 24, -152, 10);
      o.c(INK, 96 + d * 24, -151, 6);
    }
    o.l(INK, 3.5, "M96 -120V-112M76 -108Q86 -98 96 -110Q106 -98 116 -108");
    o.l(INK, 2, "M66 -120H44M66 -112L46 -106M126 -120H148M126 -112L146 -106");
  });
}

export function fish(o: Pen, a: string, b: string, c: string) {
  o.f(a, "M-150 0C-110-70-20-82 60-30 84-14 96-6 110 0 96 6 84 14 60 30-20 82-110 70-150 0Z");
  o.f(b, "M92 0C120-30 150-58 178-62 168-30 168 30 178 62 150 58 120 30 92 0Z");
  o.f(b, "M-40-58C-20-96 30-92 48-40 20-54-10-60-40-58ZM-20 60C0 88 30 84 40 44 20 54 0 60-20 60Z");
  o.f(c, "M-150 0C-128-36-104-50-84-56-70-20-70 20-84 56-104 50-128 36-150 0Z");
  for (let i = 0; i < 3; i++) o.l(c, 9, `M${-50 + i * 40} -38C${-30 + i * 40} -14 ${-30 + i * 40} 14 ${-50 + i * 40} 38`);
  o.c(TONE.white, -112, -14, 13);
  o.c(INK, -112, -14, 6);
}

export function sunFace(o: Pen, r: number, a: string = TONE.yellow, b: string = TONE.red) {
  o.ring(16, [b, TONE.orange], r * 1.02, r * 1.5, r * 0.17);
  o.c(b, 0, 0, r * 1.08);
  o.c(a, 0, 0, r * 0.95);
  o.fine(() => {
    for (const d of [-1, 1]) {
      o.f("#fff", `M${d * r * 0.16} ${-r * 0.08}Q${d * r * 0.38} ${-r * 0.36} ${d * r * 0.64} ${-r * 0.08}Q${d * r * 0.38} ${r * 0.06} ${d * r * 0.16} ${-r * 0.08}Z`);
      o.c(INK, d * r * 0.39, -r * 0.12, r * 0.1);
      o.l(INK, r * 0.05, `M${d * r * 0.14} ${-r * 0.3}Q${d * r * 0.38} ${-r * 0.5} ${d * r * 0.68} ${-r * 0.28}`);
    }
    o.l(b, r * 0.05, `M0 ${-r * 0.2}V${r * 0.18}Q${-r * 0.08} ${r * 0.26} ${r * 0.1} ${r * 0.24}`);
    o.f(b, `M${-r * 0.3} ${r * 0.42}Q0 ${r * 0.36} ${r * 0.3} ${r * 0.42}Q0 ${r * 0.7} ${-r * 0.3} ${r * 0.42}Z`);
    o.c(b, 0, -r * 0.55, r * 0.07);
  });
}

export function kite(o: Pen, a: string, b: string, c: string = TONE.cream) {
  o.f(a, "M0 -90L72 0L0 90L-72 0Z");
  o.f(b, "M0 -90L72 0H-72Z");
  o.c(c, 0, 0, 22);
  o.f(a, "M-20 104L0 88L20 104Z");
}

/** A dhak: drum, skins, and a burst of white feathers. Centre of the drum at 0,0. */
export function dhak(o: Pen, a: string = TONE.red) {
  for (let i = 0; i < 7; i++) o.at(-62, -20, -1.25 + i * 0.22, 1, () => o.petal(i % 2 ? "#ffffff" : "#f3e9d6", 0, 86, 11));
  o.f(a, "M-66 -36C-30 -46 30 -46 66 -36V36C30 46 -30 46 -66 36Z");
  for (let i = 0; i < 4; i++) o.f(TONE.yellow, `M${-54 + i * 32} -41L${-40 + i * 32} -42L${-54 + i * 32} 41L${-62 + i * 32} 39Z`);
  o.c(TONE.cream, -66, 0, 13, 37);
  o.c(TONE.cream, 66, 0, 13, 37);
  o.c(TONE.ink, 66, 0, 6, 18);
}

/** A mango or kalka: the paisley of every Bengali border. */
export function kalka(o: Pen, a: string, b: string, c: string) {
  o.f(a, "M0 60C-52 56 -62 -4 -30 -44C-8 -70 26 -78 40 -58C22 -62 14 -46 26 -28C52 8 44 62 0 60Z");
  o.f(b, "M0 42C-34 40 -40 0 -18 -28C-6 -42 4 -48 10 -44C4 -30 8 -20 16 -8C30 14 24 44 0 42Z");
  o.c(c, -4, 14, 11, 14);
}

export function lamp(o: Pen, clay: string = TONE.brown) {
  o.f(clay, "M-44 -22C-34 10 34 10 44 -22C20 -12 -20 -12 -44 -22Z");
  o.f(TONE.orange, "M0 -18C-18 -38 -8 -62 2 -84C14 -60 20 -38 0 -18Z");
  o.f(TONE.yellow, "M0 -20C-9 -34 -4 -48 2 -60C8 -46 11 -34 0 -20Z");
}

/** Alpona: rice-paste rings, drawn at 0,0 to radius 480, one colour. */
export function alpona(o: Pen, c: string) {
  const L = (w: number, d: PathArg) => o.l(c, w, d);
  const ringLine = (n: number, a: number, b: number, w: number, lw: number, off = 0) => {
    for (let i = 0; i < n; i++)
      o.at(0, 0, (i / n) * TAU + off, 1, () => {
        const q = b - a;
        L(lw, `M0 ${-a}C${-w} ${-a - q * 0.35} ${-w} ${-a - q * 0.75} 0 ${-b}C${w} ${-a - q * 0.75} ${w} ${-a - q * 0.35} 0 ${-a}Z`);
      });
  };
  const circle = (r: number, w: number) => L(w, (x) => x.arc(0, 0, r, 0, 7));
  o.c(c, 0, 0, 14);
  ringLine(8, 20, 92, 26, 7);
  ringLine(8, 34, 74, 10, 5);
  circle(104, 6);
  circle(116, 3);
  o.ring(16, c, 126, 158, 9);
  ringLine(16, 122, 196, 30, 6, TAU / 32);
  circle(208, 7);
  for (let i = 0; i < 12; i++)
    o.at(0, 0, (i / 12) * TAU, 1, () => {
      L(6, "M0 -216C-44 -236 -56 -290 -22 -318C8 -338 38 -310 24 -286C12 -268 -10 -280 -4 -296");
      L(5, "M0 -216C40 -232 66 -268 62 -306");
      for (let k = 0; k < 4; k++) o.c(c, 44 + k * 6, -236 - k * 24, 5 - k * 0.6);
    });
  circle(348, 7);
  circle(360, 3);
  o.ring(32, c, 368, 396, 7);
  ringLine(24, 366, 446, 34, 6, TAU / 48);
  o.ring(24, c, 384, 430, 8, TAU / 48);
  for (let i = 0; i < 48; i++) o.at(0, 0, (i / 48) * TAU, 1, () => o.c(c, 0, -466, 6));
}
