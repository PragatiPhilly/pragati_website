/** Helpers shared by the two water worlds. */
import * as T from "three";
import type { Engine } from "./engine";

export function makeRenderer(canvas: HTMLCanvasElement, engine: Engine) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  r.outputColorSpace = T.SRGBColorSpace;
  r.setPixelRatio(engine.dpr());
  return r;
}

export function canvasTexture(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A surface swept from f(u, v) -> [x, y, z], u along it and v around it. */
export function loft(n: number, m: number, f: (u: number, v: number) => number[]) {
  const p: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      p.push(...f(i / n, j / m));
      uv.push(i / n, j / m);
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j;
      idx.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Free every geometry, material and texture in a scene. */
export function disposeScene(scene: T.Scene) {
  scene.traverse((o) => {
    const m = o as T.Mesh;
    m.geometry?.dispose?.();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const x of mats) {
      for (const v of Object.values(x)) if (v instanceof T.Texture) v.dispose();
      x.dispose();
    }
  });
}
