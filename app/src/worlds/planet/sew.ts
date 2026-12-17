/**
 * Drawing → stitches. A drawing is painted small, every pixel learns how far it
 * is from the nearest edge of its own colour, and running stitches are laid in
 * rows that follow that distance: the way kantha is really quilted, echoing the
 * outline inwards row by row.
 */
import { clamp } from "../engine";
import { Pen } from "../folk";

export type Stitch = { x: number; y: number; a: number; len: number; r: number; g: number; b: number };
export type Board = { stitches: Stitch[]; px: Uint8ClampedArray; dist: Float32Array; size: number };

let scratch: CanvasRenderingContext2D | null = null;

/**
 * @param draw  draws around (0,0); `span` units across fit the board
 * @param gap   distance between rows, in board pixels
 */
export function sew(draw: (o: Pen) => void, o: { size: number; span: number; ox?: number; oy?: number; gap: number; len: number; max: number; rnd: () => number }): Board {
  const S = o.size, n = S * S;
  if (!scratch) scratch = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const x = scratch, c = x.canvas;
  if (c.width !== S) c.width = c.height = S;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, S, S);
  x.save();
  x.translate(S * (o.ox ?? 0.5), S * (o.oy ?? 0.5));
  x.scale(S / o.span, S / o.span);
  draw(new Pen(x, false));
  x.restore();
  const px = x.getImageData(0, 0, S, S).data;

  // distance to the nearest change of colour (two-pass chamfer)
  const lab = new Int32Array(n), dist = new Float32Array(n).fill(1e4);
  for (let i = 0; i < n; i++) lab[i] = px[i * 4 + 3] < 128 ? 0 : 1 + (((px[i * 4] >> 4) << 8) | ((px[i * 4 + 1] >> 4) << 4) | (px[i * 4 + 2] >> 4));
  for (let j = 1; j < S - 1; j++)
    for (let i = 1; i < S - 1; i++) {
      const k = j * S + i;
      if (lab[k] !== lab[k + 1] || lab[k] !== lab[k + S]) dist[k] = 0.5;
    }
  const sweep = (from: number, to: number, d: number) => {
    for (let i = from; i !== to; i += d) {
      const v = Math.min(dist[i], dist[i - d] + 1, dist[i - d * S] + 1, dist[i - d * S - d] + 1.414, dist[i - d * S + d] + 1.414);
      dist[i] = v;
    }
  };
  sweep(S + 1, n - S - 1, 1);
  sweep(n - S - 2, S, -1);

  // rows: walk the pixels in random order, keep those on a row with room around them
  const out: Stitch[] = [], cell = 4, gw = Math.ceil(S / cell), taken = new Int32Array(gw * gw).fill(-1);
  const R = o.gap * 0.94, r2 = R * R, stride = 7919 % n || 1;
  let i = (o.rnd() * n) | 0;
  for (let step = 0; step < n && out.length < o.max; step++) {
    i = (i + stride) % n;
    if (!lab[i]) continue;
    const X = i % S, Y = (i / S) | 0, d = dist[i];
    if (X < 4 || Y < 4 || X > S - 5 || Y > S - 5 || d < 1.5) continue;
    const m = (d - 1.5) % o.gap;
    if (Math.abs(m - o.gap * 0.42) > 0.8 && !(d < 2.6 && m < 0.9)) continue;
    const x0 = Math.max(0, ((X - R) / cell) | 0), x1 = Math.min(gw - 1, ((X + R) / cell) | 0);
    const y0 = Math.max(0, ((Y - R) / cell) | 0), y1 = Math.min(gw - 1, ((Y + R) / cell) | 0);
    let free = true;
    for (let b = y0; b <= y1 && free; b++)
      for (let a = x0; a <= x1; a++) {
        const q = taken[b * gw + a];
        if (q >= 0 && (out[q].x - X) ** 2 + (out[q].y - Y) ** 2 < r2) {
          free = false;
          break;
        }
      }
    if (!free) continue;
    let gx = dist[i + 2] - dist[i - 2], gy = dist[i + 2 * S] - dist[i - 2 * S];
    if (Math.hypot(gx, gy) < 0.8) {
      gx = 0;
      gy = 1;
    }
    taken[((Y / cell) | 0) * gw + ((X / cell) | 0)] = out.length;
    out.push({ x: X, y: Y, a: Math.atan2(gy, gx) + Math.PI / 2, len: o.len, r: px[i * 4], g: px[i * 4 + 1], b: px[i * 4 + 2] });
  }
  return { stitches: out, px, dist, size: S };
}

/** Thread a shade away from its cloth, so a row is always visible on it. */
export function thread(r: number, g: number, b: number, k: number): [number, number, number] {
  const l = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
  const to = l > 0.82 ? [214, 178, 128] : l > 0.5 ? [255, 250, 236] : [255, 236, 196];
  const m = l > 0.82 ? 0.5 + k * 0.3 : 0.3 + k * 0.34;
  return [r + (to[0] - r) * m, g + (to[1] - g) * m, b + (to[2] - b) * m].map((v) => clamp(v, 0, 255)) as [number, number, number];
}

/**
 * The same drawing painted large for the cloth itself. The alpha channel carries
 * how padded the appliqué is: 0 outside, rising to 1 a little way in.
 */
export function cloth(draw: (o: Pen) => void, size: number, span: number, oy: number, pad: number): ImageData {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.translate(size / 2, size * oy);
  x.scale(size / span, size / span);
  draw(new Pen(x));
  const im = x.getImageData(0, 0, size, size), d = im.data, n = size * size;
  const h = new Float32Array(n);
  for (let i = 0; i < n; i++) h[i] = d[i * 4 + 3] > 127 ? 1e4 : 0;
  const sweep = (from: number, to: number, s: number) => {
    for (let i = from; i !== to; i += s) if (h[i]) h[i] = Math.min(h[i], h[i - s] + 1, h[i - s * size] + 1, h[i - s * size - s] + 1.414, h[i - s * size + s] + 1.414);
  };
  sweep(size + 1, n - size - 1, 1);
  sweep(n - size - 2, size, -1);
  // carry colour a little past the edge, so filtering never picks up black
  for (let pass = 0; pass < 3; pass++)
    for (let j = 1; j < size - 1; j++)
      for (let i = 1; i < size - 1; i++) {
        const k = j * size + i;
        if (d[k * 4 + 3]) continue;
        for (const q of [k - 1, k + 1, k - size, k + size])
          if (d[q * 4 + 3] > 8) {
            d[k * 4] = d[q * 4];
            d[k * 4 + 1] = d[q * 4 + 1];
            d[k * 4 + 2] = d[q * 4 + 2];
            d[k * 4 + 3] = 1 + pass;
            break;
          }
      }
  for (let i = 0; i < n; i++) d[i * 4 + 3] = h[i] > 0 ? 110 + 145 * Math.min(1, h[i] / pad) : d[i * 4 + 3] > 8 ? Math.min(100, d[i * 4 + 3]) : 0;
  return im;
}
