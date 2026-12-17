/**
 * Lotus lake, মানস সরোবর: the Saraswati Puja world.
 * Still water at first light. The swan follows the hand, lotuses open as the
 * day goes on, palash petals fall and ring the surface.
 */
import * as T from "three";
import { HALF, createWater, waterWord } from "./water";
import { canvasTexture, loft } from "./three-kit";
import { PI, TAU, clamp, createWalk, lerp, seeded, smooth, type Engine, type Stops } from "./engine";

const SKY = `vec3 sky(vec3 d){float y=clamp(d.y,0.,1.);
 vec3 a0=vec3(1.,.86,.60),a1=vec3(.97,.94,.86),a2=vec3(.58,.79,.89);
 vec3 b0=vec3(1.,.95,.80),b1=vec3(.90,.97,.95),b2=vec3(.62,.84,.93);
 vec3 c0=vec3(1.,.80,.44),c1=vec3(1.,.89,.66),c2=vec3(.80,.88,.86);
 float m=uDay*2.;vec3 p=mix(mix(a0,b0,min(m,1.)),c0,max(m-1.,0.)),q=mix(mix(a1,b1,min(m,1.)),c1,max(m-1.,0.)),r=mix(mix(a2,b2,min(m,1.)),c2,max(m-1.,0.));
 vec3 c=mix(p,q,smoothstep(0.,.16,y));c=mix(c,r,smoothstep(.10,.62,y));
 float cl=fb(vec2(d.x*2.6+uT*.012,y*7.)+vec2(0.,uT*.004));c=mix(c,vec3(1.),smoothstep(.48,.86,cl)*.75*smoothstep(.02,.2,y));
 float g=max(dot(d,normalize(uSun)),0.);c+=vec3(1.,.86,.5)*pow(g,16.)*.10+vec3(1.,.95,.8)*pow(g,110.)*.16;c=mix(c,vec3(1.,.992,.95),smoothstep(.9962,.9972,g));return min(c,vec3(1.));}`;

/* Camera stops: from x y z, towards x y z, time of day, how open the lotuses are,
   how visible the name is, and where the swan rests (x, z). */
const DESK: Stops = {
  hero: [0, 2.7, 11, 0, 0.3, -4, 0.05, 0.3, 1, 0.9, 2.4],
  about: [-3.4, 1.5, 8.6, -1.2, 0.85, 3.4, 0.22, 0.95, 0, -1.6, 1.4],
  day: [0, 12, 4.6, 0, 0, -0.4, 0.45, 0.8, 0, 1.6, 2.6],
  stage: [2.6, 1.5, 7.4, 0.6, 1.5, -5, 0.75, 0.9, 0, 3.6, -1.2],
  feast: [-1, 8, 7, -0.4, 0, 0.4, 0.5, 1, 0, -3.4, 3.2],
  come: [2, 1.7, 8.6, 2.2, 0.75, 3.6, 0.6, 1, 0, 3.2, 1.4],
  events: [0, 3.4, 11, 0, 3.2, -8, 0.38, 0.8, 0, 0.5, 1],
  people: [-2, 5, 10, -1, 5.4, -10, 0.3, 0.8, 0, -1.5, 1],
  mantra: [0, 1.5, 9.4, 0, 2.4, -9, 0.86, 0.9, 0, 0.2, 0.6],
  join: [3, 4.2, 10, 1, 4, -9, 0.7, 0.9, 0, 1.2, 1.5],
  foot: [0, 2.9, 12.5, 0, 1.7, -8, 1, 1, 1, 3.2, 1.2],
};
const PHONE: Stops = {
  ...DESK,
  hero: [0, 2.6, 16.5, 0, -2.2, -4, 0.05, 0.3, 1, 0.4, 3.4],
  about: [-3.1, 2.2, 10, -3.1, -0.5, 4, 0.22, 0.75, 0, -2.6, 2.2],
  come: [3.5, 2.4, 9.4, 3.5, -0.6, 4.6, 0.6, 1, 0, 3.4, 2.2],
};

export function mountLake(canvas: HTMLCanvasElement, root: HTMLElement, engine: Engine) {
  const { s } = engine;
  const rnd = seeded();
  const low = innerWidth < 700;
  const water = createWater(canvas, engine, { sky: SKY });
  const { scene, U, drop } = water;
  const std = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial(o);

  farBanks(scene, rnd);
  const mists = mist(scene);
  const word = waterWord(water, "সরস্বতী", { font: '400 560px "Tiro Bangla"', top: "#ffffff", foot: "#fff1c4", glow: "rgba(176,100,10,.5)", w: s.vw < 700 ? 11.6 : 16 });

  // ── lotuses: every petal in one mesh, opened in the vertex shader ────────
  const petals = lotusPetals();
  const podGeo = new T.CylinderGeometry(0.13, 0.06, 0.16, 18), podMat = std({ color: "#f5c93c", roughness: 0.7 });
  const stamenGeo = new T.CylinderGeometry(0.006, 0.004, 0.2, 4), stamenMat = std({ color: "#ffd95e", emissive: "#a86f00", emissiveIntensity: 0.25 });
  type Lotus = { g: T.Group; open: T.IUniform<number>; o: number; k: number };
  const lotuses: Lotus[] = [];
  const addLotus = (x: number, z: number, q: number, tint: string) => {
    const g = new T.Group(), open = { value: 0.1 };
    const m = std({ vertexColors: true, side: T.DoubleSide, roughness: 0.62, color: tint, emissive: "#ffdcd2", emissiveIntensity: 0.2 });
    m.onBeforeCompile = (h) => {
      h.uniforms.uOpen = open;
      h.vertexShader =
        "attribute vec3 aPet;uniform float uOpen;\nmat3 rY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}\n" +
        h.vertexShader
          .replace("#include <beginnormal_vertex>", "float op=clamp(uOpen*1.5-aPet.z*.16,0.,1.);mat3 M=rY(aPet.x)*rX(mix(.05+.05*(3.-aPet.z),aPet.y,op)+.22*op*position.y*position.y);vec3 objectNormal=M*normal;")
          .replace("#include <begin_vertex>", "vec3 transformed=M*(position+vec3(0.,0.,.07));");
    };
    const pm = new T.Mesh(petals, m);
    pm.frustumCulled = false;
    const pod = new T.Mesh(podGeo, podMat);
    pod.position.y = 0.16;
    const st = new T.InstancedMesh(stamenGeo, stamenMat, 34), mx = new T.Matrix4(), e = new T.Euler();
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU;
      mx.makeRotationFromEuler(e.set(0.5 * Math.cos(a), 0, -0.5 * Math.sin(a)));
      mx.setPosition(Math.sin(a) * 0.15, 0.2, Math.cos(a) * 0.15);
      st.setMatrixAt(i, mx);
    }
    g.add(pm, pod, st);
    g.position.set(x, 0.02, z);
    g.scale.setScalar(q);
    g.rotation.y = rnd() * 6;
    scene.add(g);
    lotuses.push({ g, open, o: 0.1, k: rnd() * 6 });
  };
  const pads: T.Mesh[] = [];
  const padGeo = lilyPad(), padMat = std({ map: lilyTexture(), roughness: 0.5, side: T.DoubleSide });
  const addPad = (x: number, z: number, q: number) => {
    const m = new T.Mesh(padGeo, padMat);
    m.position.set(x, 0.015 + rnd() * 0.01, z);
    m.scale.setScalar(q);
    m.rotation.y = rnd() * 6;
    scene.add(m);
    pads.push(m);
  };
  const spots = [[-3.1, 4.6, 1.15], [3.5, 5.1, 0.95], [-5.4, 1.6, 0.8], [5.8, 1.4, 0.9], [-2.2, -2.4, 0.62], [2.6, -3.4, 0.55], [7.6, -2.2, 0.7], [-8, -1.6, 0.75], [-6.4, 5.6, 0.8], [6.4, 6.6, 0.8], [0.4, -6.2, 0.5], [-9.6, -6, 0.7], [9.8, -6.4, 0.7]];
  spots.forEach(([x, z, q], i) => {
    addLotus(x, z, q, ["#ffe9ea", "#fff6dc", "#ffffff"][i % 3]);
    for (let k = 0; k < 3; k++) {
      const a = rnd() * 6.3, r = q * (1 + rnd() * 0.5);
      addPad(x + Math.cos(a) * r, z + Math.sin(a) * r, q * (0.55 + rnd() * 0.4));
    }
  });

  const swan = makeSwan();
  swan.position.set(2.6, 0, 2.4);
  scene.add(swan);
  const branch = palashBranch(rnd);
  scene.add(branch);

  // ── falling petals ───────────────────────────────────────────────────────
  const petalGeo = loft(6, 4, (u, v) => {
    const q = v * 2 - 1, w = 0.07 * Math.sin(PI * u) + 0.001;
    return [q * w, 0.03 * Math.sin(u * 3) + q * q * w * 0.5, u * 0.24 - 0.12];
  });
  const petalMats = [std({ color: "#f47a3c", side: T.DoubleSide, emissive: "#c2370a", emissiveIntensity: 0.2 }), std({ color: "#ffd85c", side: T.DoubleSide }), std({ color: "#ffffff", side: T.DoubleSide })];
  const falling = Array.from({ length: low ? 22 : 44 }, (_, i) => {
    const m = new T.Mesh(petalGeo, petalMats[i % 5 < 3 ? 0 : (i % 5) - 2]);
    m.position.set(rnd() * 14 - 6, rnd() * 5, rnd() * 8 - 5);
    scene.add(m);
    return { m, f: rnd() * 6, r: rnd() * 6, rest: 0 };
  });

  const walk = createWalk(root, () => (s.vw < 900 ? PHONE : DESK));
  const goal = new T.Vector3(1.2, 0, 0.4);
  let heading = PI * 0.92, wake = 0;
  const deep = [new T.Color(0.7, 0.885, 0.865), new T.Color(0.8, 0.93, 0.9)];

  engine.onFrame((_, dt) => {
    const { v } = walk(s);
    if (!v.length) return;
    const [x, y, z, tx, ty, tz, day, open, name, hx, hz] = v;
    U.uT.value = s.t;
    U.uDay.value = day;
    U.uDeep.value.copy(deep[0]).lerp(deep[1], day < 0.5 ? day * 2 : 1);
    U.uSun.value.set(lerp(-0.34, 0.42, day), lerp(0.07, 0.5, Math.sin(day * PI)), -1);
    water.sun.position.copy(U.uSun.value).multiplyScalar(20);
    water.sun.position.z = 8;
    water.sun.position.y += 6;
    water.moveCamera(s, dt, [x, y, z], [tx, ty, tz]);
    water.clearOpening(s, 0.18, 0.47);

    const hand = water.trail(s);
    // it rests near its place in the picture, and comes most of the way to the hand
    const to = s.seen && hand ? 0.6 : 0;
    goal.set(lerp(hx + Math.cos(s.t * 0.12) * 0.9, clamp(hand?.x ?? 0, -5.5, 5.5), to), 0, lerp(hz + Math.sin(s.t * 0.17) * 0.6, clamp(hand?.z ?? 0, -0.5, 3.6), to));

    // the swan swims to the hand and leaves a wake
    const p = swan.position, dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz);
    if (d > 1.1) {
      const want = Math.atan2(-dz, dx) - heading;
      heading += clamp(Math.atan2(Math.sin(want), Math.cos(want)), -1.1, 1.1) * dt * 0.9;
      const speed = Math.min(1.15, (d - 0.9) * 0.5);
      p.x += Math.cos(heading) * speed * dt;
      p.z -= Math.sin(heading) * speed * dt;
      wake += dt * speed;
      if (wake > 0.13) {
        wake = 0;
        drop(p.x + Math.cos(heading) * 0.8, p.z - Math.sin(heading) * 0.8, 0.3, 0.035);
      }
    } else if (rnd() < dt * 0.7) drop(p.x, p.z, 0.6, 0.02);
    swan.rotation.set(Math.sin(s.t * 1.1) * 0.02, heading, Math.sin(s.t * 0.9) * 0.025);
    p.y = Math.sin(s.t * 1.3) * 0.025;

    for (const l of lotuses) {
      const near = hand ? clamp(1 - Math.hypot(hand.x - l.g.position.x, hand.z - l.g.position.z) / 2.2) : 0;
      l.o += (clamp(open + near * 0.6, 0.06, 1) - l.o) * (1 - Math.exp(-dt * 1.8));
      l.open.value = l.o;
      l.g.position.y = 0.02 + Math.sin(s.t * 0.8 + l.k) * 0.02;
      l.g.rotation.z = Math.sin(s.t * 0.6 + l.k) * 0.03;
    }
    word(name > 0.5 ? smooth(0.5, 0.95, name) : 0, dt);
    pads.forEach((m, i) => (m.rotation.x = Math.sin(s.t * 0.7 + i) * 0.02));
    mists(s.t, dt);
    branch.rotation.z = Math.sin(s.t * 0.6) * 0.02 + s.mx * 0.02;
    for (const f of falling) {
      const q = f.m.position;
      if (q.y > 0.03) {
        q.y -= dt * (0.35 + 0.2 * Math.sin(f.f));
        q.x += Math.sin(s.t * 1.2 + f.f) * dt * 0.5 - dt * 0.12;
        f.m.rotation.set(s.t * 1.1 + f.r, s.t * 0.7 + f.f, s.t * 0.5);
        if (q.y <= 0.03) {
          q.y = 0.03;
          f.rest = 8 + rnd() * 10;
          if (Math.abs(q.x) < HALF) drop(q.x, q.z, 0.14, 0.045);
        }
      } else {
        f.m.rotation.x *= 0.9;
        f.m.rotation.z *= 0.9;
        f.rest -= dt;
        q.x += dt * 0.04;
        if (f.rest < 0) q.set(rnd() * 12 - 5, 5 + rnd() * 2, rnd() * 8 - 5);
      }
    }
    water.draw(s);
  });
  engine.own(() => water.dispose());
}

// ── the pieces ─────────────────────────────────────────────────────────────

/** Two misty banks and a line of palash in bloom, painted soft. */
export function farBanks(scene: T.Scene, rnd: () => number, tones = ["rgb(176,208,206)", "rgb(158,203,186)", "rgb(242,158,104)"], alphas = [0.62, 0.66, 0.55]) {
  const bank = (z: number, w: number, h: number, tone: string, alpha: number, seed: number, trees: number) => {
    const t = canvasTexture(2048, 256, (x, W, H) => {
      x.filter = "blur(2px)";
      x.fillStyle = x.strokeStyle = tone;
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= W; i += 8) x.lineTo(i, H - 46 - 20 * Math.sin(i * 0.004 + seed) - 12 * Math.sin(i * 0.013 + seed * 2));
      x.lineTo(W, H);
      x.fill();
      for (let k = 0; k < trees; k++) {
        const a = rnd() * W, b = H - 60 - rnd() * 16, q = 14 + rnd() * 30;
        x.beginPath();
        if (k % 4 === 0) {
          // a palm
          x.lineWidth = 4;
          x.moveTo(a, b + 30);
          x.quadraticCurveTo(a + 8, b - 40, a + 14, b - 84);
          x.stroke();
          x.lineWidth = 3.4;
          for (let f = 0; f < 8; f++) {
            const an = (f / 8) * TAU;
            x.beginPath();
            x.moveTo(a + 14, b - 84);
            x.quadraticCurveTo(a + 14 + Math.cos(an) * 24, b - 100 + Math.sin(an) * 12, a + 14 + Math.cos(an) * 44, b - 78 + Math.sin(an) * 22);
            x.stroke();
          }
        } else {
          for (let f = 0; f < 5; f++) x.arc(a + (rnd() - 0.5) * q * 2, b - rnd() * q, q * (0.6 + rnd() * 0.5), 0, 7);
          x.fill();
        }
      }
    });
    t.wrapS = T.RepeatWrapping;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: alpha }));
    m.position.set(0, h / 2 - 0.4, z);
    m.renderOrder = -2;
    scene.add(m);
    return m;
  };
  return [bank(-74, 190, 15, tones[0], alphas[0], 1, 60), bank(-58, 150, 10, tones[1], alphas[1], 4, 46), bank(-46, 120, 7.4, tones[2], alphas[2], 2.2, 40)];
}

export function mist(scene: T.Scene, opacity = 0.4) {
  const tex = canvasTexture(256, 64, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,255,255,.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.setTransform(1, 0, 0, 0.25, 0, h * 0.375);
    x.fillStyle = g;
    x.fillRect(0, -h * 2, w, h * 6);
  });
  const all = Array.from({ length: 7 }, (_, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(46, 4.2), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.position.set((i - 3) * 12, 0.8, -26 - (i % 3) * 8);
    m.renderOrder = -1;
    scene.add(m);
    return m;
  });
  return (t: number, dt: number, k = 1) =>
    all.forEach((m, i) => {
      m.position.x += dt * (0.25 + i * 0.05);
      if (m.position.x > 50) m.position.x = -50;
      m.material.opacity = (opacity + opacity * 0.5 * Math.sin(t * 0.2 + i)) * k;
    });
}

function lotusPetals() {
  const pos: number[] = [], pet: number[] = [], col: number[] = [], idx: number[] = [], c = new T.Color();
  // count, length, ring, how far it opens
  const rings = [[9, 1.0, 0, 1.18], [8, 0.92, 1, 0.86], [7, 0.78, 2, 0.5], [5, 0.6, 3, 0.2]];
  const nu = 6, nv = 14;
  let base = 0;
  rings.forEach(([n, len, r, maxA], ri) => {
    for (let k = 0; k < n; k++) {
      const ang = ((k + ri * 0.5) / n) * TAU + ri * 0.2, w = len * 0.3;
      for (let v = 0; v <= nv; v++)
        for (let u = 0; u <= nu; u++) {
          const q = (u / nu) * 2 - 1, t = v / nv;
          const wd = w * (Math.pow(Math.sin(PI * Math.min(1, 0.05 + Math.pow(t, 1.12) * 0.95)), 0.62) + 0.004);
          const cup = 0.34 * q * q * wd + 0.16 * Math.sin(t * PI) * len * 0.5;
          pos.push(q * wd, t * len, -cup + 0.05);
          pet.push(ang, maxA, r);
          c.set("#ffffff").lerp(new T.Color(ri < 2 ? "#f6b9c4" : "#fbd7d4"), Math.pow(t, 2.2) * 0.85 * (ri === 3 ? 0.5 : 1)).lerp(new T.Color("#fff0b4"), Math.pow(1 - t, 3) * 0.7);
          col.push(c.r, c.g, c.b);
        }
      for (let v = 0; v < nv; v++)
        for (let u = 0; u < nu; u++) {
          const a = base + v * (nu + 1) + u;
          idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
        }
      base += (nu + 1) * (nv + 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("aPet", new T.Float32BufferAttribute(pet, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function lilyPad() {
  const sh = new T.Shape();
  sh.moveTo(0, 0);
  for (let i = 0; i <= 40; i++) {
    const a = 0.22 + (i / 40) * (TAU - 0.44), r = 1 + 0.025 * Math.sin(i * 1.9);
    sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  sh.lineTo(0, 0);
  const g = new T.ShapeGeometry(sh);
  g.rotateX(-PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2 + 0.5, p.getZ(i) / 2 + 0.5);
  return g;
}

const lilyTexture = () =>
  canvasTexture(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 6, 128, 128, 128);
    g.addColorStop(0, "#d6efc2");
    g.addColorStop(0.7, "#9fd3a0");
    g.addColorStop(1, "#7dbd92");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "rgba(255,255,255,.55)";
    x.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      x.beginPath();
      x.moveTo(128, 128);
      x.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122);
      x.stroke();
    }
  });

function makeSwan() {
  const swan = new T.Group();
  const white = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55, side: T.DoubleSide, emissive: "#cfe6ee", emissiveIntensity: 0.16 });
  const ink = new T.MeshStandardMaterial({ color: "#23383f", roughness: 0.4 }), beak = new T.MeshStandardMaterial({ color: "#f0853a", roughness: 0.5 });
  const body = loft(30, 22, (u, v) => {
    const a = v * TAU, up = 0.48 * Math.pow(Math.sin(PI * Math.pow(u, 0.86) * 0.96 + 0.05), 0.8) + 0.01, sy = Math.sin(a);
    const w = 0.62 * Math.pow(Math.sin(PI * Math.pow(u, 0.8) * 0.97 + 0.04), 0.72) + 0.004;
    return [-1.25 + u * 2.35, 0.16 + Math.pow(1 - u, 4) * 0.52 + (sy > 0 ? sy * up : sy * up * 0.8), Math.cos(a) * w];
  });
  const wing = (side: number) =>
    loft(26, 14, (u, v) => {
      const q = v * 1.25 - 0.12, an = 0.12 + q * 1.32, sc = 1 + 0.05 * Math.sin(v * 14) * smooth(0.2, 0.9, u);
      const r = 0.12 + 0.58 * Math.pow(Math.sin(PI * (0.12 + 0.86 * Math.pow(1 - u, 0.8))), 0.85);
      return [0.74 - u * 2.2 + 0.2 * Math.sin(v * 3) * u, 0.2 + Math.sin(an) * r * 0.98 * sc + u * u * 0.34, side * (Math.cos(an) * r * 1.16 * sc + 0.05)];
    });
  swan.add(new T.Mesh(body, white), new T.Mesh(wing(1), white), new T.Mesh(wing(-1), white));
  const ball = new T.SphereGeometry(1, 14, 8);
  for (const d of [1, -1])
    for (let i = 0; i < 6; i++) {
      const m = new T.Mesh(ball, white);
      m.scale.set(0.5 - i * 0.035, 0.035, 0.12);
      m.position.set(-0.95 - i * 0.06, 0.5 + i * 0.055, d * (0.4 - i * 0.055));
      m.rotation.set(d * 0.5, d * 0.16, -0.26 - i * 0.03);
      swan.add(m);
    }
  const curve = new T.CatmullRomCurve3([[0.72, 0.2], [1.02, 0.42], [1.14, 0.78], [1.0, 1.14], [0.84, 1.46], [0.9, 1.8], [1.14, 1.94], [1.34, 1.86]].map(([x, y]) => new T.Vector3(x, y, 0)));
  const neck = loft(44, 16, (u, v) => {
    const p = curve.getPoint(u), t = curve.getTangent(u), a = v * TAU;
    const r = lerp(0.36, 0.125, Math.pow(Math.min(1, u * 1.35), 0.62)) * (u > 0.9 ? 1.12 : 1) * (u > 0.985 ? 0.5 : 1);
    return [p.x - t.y * Math.cos(a) * r, p.y + t.x * Math.cos(a) * r, Math.sin(a) * r * 0.92];
  });
  const head = new T.Mesh(ball, white);
  head.scale.set(0.2, 0.145, 0.135);
  head.position.set(1.24, 1.9, 0);
  head.rotation.z = -0.34;
  const bill = new T.Mesh(new T.ConeGeometry(0.085, 0.4, 14), beak);
  bill.scale.set(0.72, 1, 1);
  bill.rotation.z = -PI / 2 - 0.42;
  bill.position.set(1.56, 1.76, 0);
  const knob = new T.Mesh(ball, ink);
  knob.scale.set(0.085, 0.075, 0.085);
  knob.position.set(1.4, 1.87, 0);
  swan.add(new T.Mesh(neck, white), head, bill, knob);
  for (const d of [1, -1]) {
    const e = new T.Mesh(ball, ink);
    e.scale.setScalar(0.023);
    e.position.set(1.32, 1.935, d * 0.105);
    swan.add(e);
  }
  swan.scale.setScalar(0.92);
  return swan;
}

function palashBranch(rnd: () => number) {
  const g = new T.Group(), bark = new T.MeshStandardMaterial({ color: "#8a6a55", roughness: 1 });
  const tube = (a: number[][], r: number) => g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(a.map((p) => new T.Vector3(p[0], p[1], p[2]))), 26, r, 7), bark));
  tube([[0, 0, 0], [-1.6, -0.25, 0.1], [-3, -0.7, 0], [-4.3, -1.35, 0.1]], 0.06);
  tube([[-1.3, -0.2, 0], [-2, 0.15, 0.2], [-2.9, 0.2, 0.2]], 0.035);
  tube([[-2.5, -0.5, 0], [-3, -1.1, 0.2], [-3.2, -1.7, 0.2]], 0.03);
  const petal = loft(8, 5, (u, v) => {
    const q = v * 2 - 1, w = 0.11 * Math.sin(PI * Math.pow(u, 0.8)) + 0.002;
    return [q * w, u * 0.44, 0.1 * Math.sin(u * 2.4) + q * q * w * 0.6];
  });
  const tones = ["#f2622a", "#ff8a45", "#e9501d"].map((c) => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.7, emissive: "#c2370a", emissiveIntensity: 0.22 }));
  const cup = new T.SphereGeometry(0.065, 8, 6);
  const at = [[-1.1, -0.12], [-1.7, -0.3], [-2.2, -0.42], [-2.75, -0.62], [-3.3, -0.85], [-3.8, -1.12], [-4.3, -1.38], [-2.1, 0.2], [-2.6, 0.26], [-2.95, 0.24], [-3.05, -1.2], [-3.22, -1.7], [-1.4, 0.02], [-3.55, -0.98], [-2.45, -0.5], [-4.05, -1.24]];
  at.forEach(([x, y], i) => {
    const f = new T.Group();
    for (let k = 0; k < 4; k++) {
      const m = new T.Mesh(petal, tones[(i + k) % 3]);
      m.rotation.set(0.35 + (k % 2) * 0.25, k * 1.6 + i, 0, "YXZ");
      f.add(m);
    }
    f.add(new T.Mesh(cup, bark));
    f.position.set(x, y, 0.06 * (i % 3));
    f.rotation.set(0.5 * (rnd() - 0.5), 0, (rnd() - 0.5) * 2.4);
    g.add(f);
  });
  g.position.set(7.2, 5.1, 0.4);
  g.scale.setScalar(1.12);
  return g;
}
