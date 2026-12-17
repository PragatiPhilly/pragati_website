/**
 * The first boat of the year, বৈশাখী নদী: the Poila Boishakh world, sister to the
 * lotus lake. Where the lake is still, this one moves: a red-bordered sari
 * streams through the whole page on the wind, painted boats go by in procession,
 * and your pointer is the wind. The day runs from the first red sun through a
 * kalboishakhi storm to lamps on the water.
 */
import * as T from "three";
import { HALF, createWater, waterWord } from "./water";
import { canvasTexture, loft } from "./three-kit";
import { farBanks, mist } from "./lake";
import { PI, TAU, clamp, createWalk, lerp, seeded, smooth, turn, type Engine, type Stops } from "./engine";
import { Pen, TONE, alpona, elephant, fish, horse, kalka, kite, owl, person, someone, sunFace, tiger, type Person } from "./folk";

const SKY = `uniform float uStorm,uBolt,uBow;
vec3 sky(vec3 d){float y=clamp(d.y,0.,1.);
 vec3 a0=vec3(1.,.74,.52),a1=vec3(1.,.87,.74),a2=vec3(.47,.77,.79);
 vec3 b0=vec3(1.,.95,.80),b1=vec3(.80,.94,.90),b2=vec3(.28,.70,.76);
 vec3 c0=vec3(1.,.66,.30),c1=vec3(.95,.52,.42),c2=vec3(.34,.24,.47);
 float m=uDay*2.,u=min(m,1.),v=max(m-1.,0.);
 vec3 p=mix(mix(a0,b0,u),c0,v),q=mix(mix(a1,b1,u),c1,v),r=mix(mix(a2,b2,u),c2,v);
 vec3 c=mix(p,q,smoothstep(0.,.17,y));c=mix(c,r,smoothstep(.10,.60,y));
 float cl=fb(vec2(d.x*2.4+uT*.03,y*6.5));c=mix(c,mix(vec3(1.),vec3(1.,.84,.66),v),smoothstep(.48,.88,cl)*.7*smoothstep(.02,.2,y)*(1.-uStorm));
 /* the year's first sun, big and red as a bindi, whitening as it climbs */
 float g=max(dot(d,normalize(uSun)),0.);vec3 sc=mix(vec3(.90,.19,.13),vec3(1.,.98,.9),smoothstep(0.,.5,uDay));sc=mix(sc,vec3(1.,.80,.42),v);
 float rad=mix(.9905,.9972,smoothstep(0.,.45,uDay));float disc=smoothstep(rad,rad+.0006,g)*(1.-uStorm);
 c+=mix(vec3(1.,.45,.25),vec3(1.,.9,.6),u)*pow(g,14.)*.16*(1.-uStorm);c=mix(c,sc,disc);
 /* kalboishakhi */
 float t1=fb(vec2(d.x*1.9+uT*.10,y*3.2-uT*.02)),t2=fb(vec2(d.x*4.2+uT*.16,y*7.)+t1*2.);
 vec3 s0=mix(vec3(.80,.83,.66),vec3(.36,.44,.52),smoothstep(0.,.13,y)),st=mix(s0,vec3(.13,.17,.28),smoothstep(.08,.55,y)+(t1-.5)*.7);
 st=mix(st,vec3(.52,.58,.64),smoothstep(.5,.85,t2)*.5);st+=vec3(.75,.8,1.)*uBolt*(.35+.65*smoothstep(.45,.75,t1));c=mix(c,st,uStorm);
 /* and what comes after it */
 float ra=length(vec2(d.x+.12,d.y+.18)),bw=(ra-.60)/.085;if(uBow>.01&&bw>0.&&bw<1.){vec3 k=clamp(abs(mod((1.-bw)*5.2+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);c=mix(c,mix(vec3(1.),k,.75),uBow*.42*sin(bw*3.14159)*smoothstep(0.,.16,y));}
 return clamp(c,0.,1.);}`;

/* from x y z, towards x y z, time of day, storm, rainbow, alpona, lamps, name, boat home x z */
const DESK: Stops = {
  hero: [0, 2.7, 11.5, 0, 1.0, -4, 0.02, 0, 0, 0, 0, 1, 6.2, -3.4],
  about: [-3.6, 1.9, 9.4, -1.2, 1.55, 3.4, 0.2, 0, 0, 0, 0, 0, -2.7, 3.2],
  day: [0, 12.4, 4.8, 0, 0, -0.4, 0.42, 0, 0, 1, 0, 0, 5.6, 4.2],
  stage: [2.6, 1.7, 8.4, 0.6, 2.5, -5, 0.5, 1, 0, 0, 0, 0, 4.6, -1.4],
  feast: [-1, 8, 7, -0.4, 0, 0.4, 0.5, 0, 0, 0.6, 0, 0, 2, 3],
  come: [2, 1.9, 9.2, 2.2, 1.9, 3.6, 0.5, 0.08, 1, 0, 0, 0, 3.9, 2.6],
  events: [0, 3.6, 11.5, 0, 3.0, -8, 0.36, 0, 0.2, 0, 0, 0, 0.5, 1],
  people: [-2, 4.6, 10.5, -1, 5.6, -10, 0.46, 0, 0, 0, 0, 0, 2, 1],
  mantra: [0, 1.7, 9.8, 0, 2.6, -9, 0.84, 0, 0, 0, 0.6, 0, 2.6, 0.4],
  join: [3, 4.0, 10.5, 1, 3.6, -9, 0.92, 0, 0, 0, 1, 0, 0.6, 2],
  foot: [0, 2.9, 12.8, 0, 1.9, -8, 1, 0, 0, 0, 1, 1, 6.2, -3],
};
const PHONE: Stops = {
  ...DESK,
  hero: [0, 2.6, 17.5, 0, -1.6, -4, 0.02, 0, 0, 0, 0, 1, 4.8, 4.4],
  about: [-3, 2.6, 12, -3, -0.4, 4, 0.2, 0, 0, 0, 0, 0, -3, 3.4],
  come: [3.4, 2.6, 11.5, 3.4, 0.1, 4.6, 0.5, 0.08, 1, 0, 0, 0, 3.4, 3],
};

const mixTo = (c: T.Color, ks: [number, number, number][], day: number, storm: number) => {
  const m = day * 2, a = ks[0], b = ks[1], d = ks[2], q = ks[3], u = Math.min(m, 1), v = Math.max(m - 1, 0);
  const at = (i: number) => lerp(lerp(lerp(a[i], b[i], u), d[i], v), q[i], storm);
  c.setRGB(at(0), at(1), at(2), T.LinearSRGBColorSpace);
};

export function mountRiver(canvas: HTMLCanvasElement, root: HTMLElement, engine: Engine) {
  const { s } = engine, rnd = seeded(1434), low = innerWidth < 700;
  const alponaTex = canvasTexture(1024, 1024, (x) => {
    x.translate(512, 512);
    x.scale(1.04, 1.04);
    alpona(new Pen(x), "#fff");
  });
  const uStorm = { value: 0 }, uBolt = { value: 0 }, uBow = { value: 0 }, uAl = { value: 0 }, wind = { value: 0 }, gust = { value: 0 };
  const water = createWater(canvas, engine, {
    sky: SKY,
    flow: 0.42,
    uniforms: { uStorm, uBolt, uBow, tA: { value: alponaTex }, uAl },
    // rice-paste alpona drawn on the water itself; the ripples bend it
    surface: `{vec2 k=(p-vec2(0.,-.4)+g*1.6+n*1.2)/9.6;float rr=length(k)*2.,an=atan(k.x,-k.y)/6.2832+.5;
 float on=smoothstep(0.,.10,uAl*1.35-rr*.85-.22*fract(an+rr*.3));
 if(abs(k.x)<.5&&abs(k.y)<.5&&on>0.)c=mix(c,vec3(1.,.985,.95),texture2D(tA,k*vec2(1.,-1.)+.5).a*on*.94);}`,
    fov: [38, 52],
  });
  water.surface.material.fragmentShader = "uniform sampler2D tA;uniform float uAl;\n" + water.surface.material.fragmentShader;
  const { scene, U, drop } = water;

  const banks = farBanks(scene, rnd, ["rgb(150,196,190)", "rgb(110,170,140)", "rgb(206,92,58)"], [0.6, 0.62, 0.5]);
  const mists = mist(scene, 0.3);
  const mela = makeMela(scene);
  const word = waterWord(water, "নববর্ষ", { font: '400 520px "Galada"', top: "#d81f2a", foot: "#a80f1d", outline: "#fffaf0", glow: "rgba(90,20,10,.45)", w: 11, y: 1.45, z: -3.2 });

  // ── the sari that runs through everything ────────────────────────────────
  const sari = makeSari(wind, gust);
  scene.add(sari.mesh);

  // ── boats ────────────────────────────────────────────────────────────────
  const lead = peacockBoat(wind, gust);
  lead.position.set(7.2, 0, -3.4);
  scene.add(lead);
  const parade = paradeBoats(wind, gust);
  parade.forEach((b) => scene.add(b.g));

  const kites = makeKites(scene, low ? 4 : 7);
  const branch = krishnachura(rnd);
  scene.add(branch);

  // ── petals on the wind ───────────────────────────────────────────────────
  const petalGeo = loft(5, 3, (u, v) => {
    const q = v * 2 - 1, w = 0.085 * Math.sin(PI * Math.pow(u, 0.7)) + 0.001;
    return [q * w, 0.04 * Math.sin(u * 3) + q * q * w * 0.5, u * 0.2 - 0.1];
  });
  const np = low ? 36 : 80;
  const petals = new T.InstancedMesh(petalGeo, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.7, emissive: "#8a1808", emissiveIntensity: 0.25 }), np);
  petals.frustumCulled = false;
  const tones = ["#e8341f", "#f2622a", "#ffb02e", "#e8341f", "#ffffff"].map((c) => new T.Color(c));
  const pet = Array.from({ length: np }, (_, i) => {
    petals.setColorAt(i, tones[i % 5]);
    return { x: rnd() * 22 - 11, y: rnd() * 6, z: rnd() * 11 - 6, a: rnd() * 6, rest: 0 };
  });
  scene.add(petals);

  // ── rain ─────────────────────────────────────────────────────────────────
  const nr = low ? 260 : 620;
  const rainGeo = new T.BufferGeometry(), rp = new Float32Array(nr * 6);
  rainGeo.setAttribute("position", new T.BufferAttribute(rp, 3));
  const rainMat = new T.LineBasicMaterial({ color: "#dfeaf2", transparent: true, opacity: 0, depthWrite: false });
  const rain = new T.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  scene.add(rain);
  const drops = Array.from({ length: nr }, () => [rnd() * 26 - 13, rnd() * 10, rnd() * 18 - 9, 0.7 + rnd() * 0.6]);

  // ── lamps for the evening ────────────────────────────────────────────────
  const lamps = floatingLamps(rnd, low ? 16 : 30);
  scene.add(lamps.g);

  const walk = createWalk(root, () => (s.vw < 900 ? PHONE : DESK));
  const goal = new T.Vector3(), m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), one = new T.Vector3(1, 1, 1), ps = new T.Vector3();
  let heading = PI * 0.96, wake = 0, bolt = 4, reveal = 0;

  engine.onFrame((_, dt) => {
    const { v } = walk(s);
    if (!v.length) return;
    const [x, y, z, tx, ty, tz, day, storm, bow, al, lit, name, hx, hz] = v;
    const sp = 0.55 + s.gust * 2.4 + storm * 1.7; // how hard it blows
    wind.value += s.calm ? 0 : dt * sp;
    gust.value += (clamp(0.25 + s.gust + storm * 0.8, 0, 1.4) - gust.value) * (1 - Math.exp(-dt * 2));
    U.uT.value = s.t;
    U.uDay.value = day;
    uStorm.value = storm;
    uBow.value = bow;
    reveal += (al - reveal) * (1 - Math.exp(-dt * 0.9));
    uAl.value = s.calm ? al : reveal;
    // far lightning: one soft glow inside the cloud, never a strobe
    bolt -= dt;
    if (bolt < 0) bolt = 5 + rnd() * 5;
    uBolt.value = s.calm ? 0 : Math.max(0, 1 - Math.abs(bolt - 0.7) / 0.55) * 0.42 * storm;
    U.uSun.value.set(lerp(-0.16, 0.3, day), lerp(0.055, 0.62, Math.sin(Math.min(1, day * 1.06) * PI)) + (day > 0.9 ? -0.03 : 0), -1);
    water.sun.position.set(U.uSun.value.x * 18, U.uSun.value.y * 18 + 6, 9);
    water.sun.intensity = lerp(2.3, 0.7, storm) * lerp(1, 0.8, smooth(0.8, 1, day));
    water.sun.color.setHSL(lerp(0.09, 0.07, day), 1, lerp(0.9, 0.8, smooth(0.7, 1, day)));
    water.hemi.intensity = lerp(2, 1.25, storm) * lerp(1, 0.78, smooth(0.7, 1, day));
    water.hemi.color.setHSL(lerp(0.1, 0.02, smooth(0.6, 1, day)), 0.6, 0.94);
    mixTo(U.uDeep.value, [[0.8, 0.66, 0.56], [0.42, 0.72, 0.66], [0.55, 0.36, 0.42], [0.24, 0.32, 0.38]], day, storm);
    mixTo(U.uShal.value, [[0.98, 0.84, 0.72], [0.7, 0.9, 0.82], [0.86, 0.58, 0.46], [0.42, 0.5, 0.54]], day, storm);
    banks.forEach((b) => b.material.color.setScalar(lerp(1, 0.42, storm) * lerp(1, 0.62, smooth(0.75, 1, day))));
    water.moveCamera(s, dt, [x, y, z], [tx, ty, tz], 0.6);
    water.clearOpening(s, 0.285, 0.55);

    // the peacock boat keeps near its place in the picture and leans to the hand
    const hand = water.trail(s), home = s.seen && hand ? 0.45 : 0;
    goal.set(lerp(hx + Math.cos(s.t * 0.2) * 0.5, clamp(hand?.x ?? 0, -6, 6), home), 0, lerp(hz + Math.sin(s.t * 0.27) * 0.3, clamp(hand?.z ?? 0, 0, 4), home));
    const p = lead.position, dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz);
    const face = Math.abs(dx) > 0.5 ? (dx > 0 ? -0.12 : PI + 0.12) + clamp(-dz * 0.12, -0.35, 0.35) * Math.sign(dx) : Math.cos(heading) > 0 ? -0.12 : PI + 0.12;
    heading += clamp(turn(heading, face), -0.9, 0.9) * dt * 0.9;
    const k = Math.min(1.4, d * 0.55) * dt;
    if (d > 0.02) {
      p.x += (dx / d) * k;
      p.z += (dz / d) * k;
    }
    wake += k;
    if (wake > 0.16) {
      wake = 0;
      drop(p.x + Math.cos(heading) * 1.9, p.z - Math.sin(heading) * 1.9, 0.34, 0.04);
      drop(p.x - Math.cos(heading) * 1.5, p.z + Math.sin(heading) * 1.5, 0.4, 0.03);
    }
    rock(lead, heading, s.t, storm, s.gustX);
    word(name > 0.5 ? smooth(0.5, 0.95, name) : 0, dt, s.vw < 900 ? 0 : -2.3);

    for (const b of parade) {
      b.x += dt * b.speed * (1 + gust.value * 0.6);
      if (b.x > 24) b.x = -24;
      b.g.position.x = b.x;
      rock(b.g, 0, s.t * 0.9 + b.k, storm * 0.8, s.gustX * 0.5);
      if (Math.abs(b.x) < HALF && Math.abs(b.g.position.z) < HALF && rnd() < dt * 2) drop(b.x + 1.2, b.g.position.z, 0.3, 0.03);
    }
    kites.move(s.t, wind.value, s.mx, storm);
    mela.rotation.z = -s.t * 0.12;
    mists(s.t, dt, 1 - storm * 0.5);
    branch.rotation.z = Math.sin(wind.value * 0.9) * (0.02 + gust.value * 0.03) + s.mx * 0.02;

    for (let i = 0; i < np; i++) {
      const q = pet[i];
      if (q.y > 0.04) {
        q.x += dt * (0.5 + sp * 0.75 + s.gustX * 4) * (0.7 + 0.3 * Math.sin(q.a));
        q.y += dt * (Math.sin(wind.value * 1.7 + q.a * 3) * 0.55 * (0.4 + gust.value) - 0.32);
        q.z += Math.sin(s.t + q.a) * dt * 0.2;
        if (q.y <= 0.04) {
          q.y = 0.04;
          q.rest = 5 + rnd() * 8;
          if (Math.hypot(q.x, q.z) < HALF) drop(q.x, q.z, 0.13, 0.03);
        }
        eu.set(wind.value * 1.6 + q.a, s.t + q.a * 2, wind.value * 1.1);
      } else {
        q.rest -= dt;
        q.x += dt * 0.42;
        eu.set(0.05, q.a, 0.05);
        if (q.rest < 0) q.y = 0.05 + rnd() * 0.1;
      }
      if (q.x > 12 || q.rest < -0.5) {
        q.x = -12 + rnd() * 3;
        q.y = 1 + rnd() * 6;
        q.rest = 0;
      }
      petals.setMatrixAt(i, m4.compose(ps.set(q.x, q.y, q.z), qt.setFromEuler(eu), one));
    }
    petals.instanceMatrix.needsUpdate = true;

    rain.visible = storm > 0.03;
    if (rain.visible) {
      rainMat.opacity = storm * 0.42;
      const lean = 0.22 + s.gustX * 0.4;
      drops.forEach((r, i) => {
        r[1] -= dt * 13 * r[3];
        r[0] += dt * 13 * r[3] * lean;
        if (r[1] < 0) {
          if (rnd() < 0.05) drop(r[0], r[2], 0.12, 0.05);
          r[1] += 10;
          r[0] = rnd() * 28 - 15;
        }
        const L = 0.5 * r[3];
        rp.set([r[0], r[1], r[2], r[0] - L * lean, r[1] + L, r[2]], i * 6);
      });
      rainGeo.attributes.position.needsUpdate = true;
    }
    lamps.move(s.t, dt, lit);
    sari.set(storm, smooth(0.75, 1, day));
    water.draw(s);
  });
  engine.own(() => {
    water.dispose();
    alponaTex.dispose();
  });
}

function rock(g: T.Object3D, heading: number, t: number, storm: number, push: number) {
  const k = 1 + storm * 2.6;
  g.rotation.set(Math.sin(t * 0.9) * 0.028 * k + push * 0.06, heading, Math.sin(t * 1.15) * 0.022 * k);
  g.position.y = Math.sin(t * 1.3) * 0.03 * k;
}

// ── the sari ───────────────────────────────────────────────────────────────

function makeSari(wind: T.IUniform<number>, gust: T.IUniform<number>) {
  const tex = canvasTexture(2048, 256, (x, w, h) => {
    x.fillStyle = "#fffaf0";
    x.fillRect(0, 0, w, h);
    const o = new Pen(x);
    for (const top of [true, false]) {
      x.save();
      if (!top) {
        x.translate(0, h);
        x.scale(1, -1);
      }
      o.f("#c8102e", (c) => c.rect(0, 0, w, 34));
      o.f("#f5b324", (c) => c.rect(0, 38, w, 3));
      o.f("#c8102e", (c) => c.rect(0, 45, w, 4));
      for (let i = 0; i < 64; i++) {
        o.f("#c8102e", `M${i * 32} 50L${i * 32 + 16} 68L${i * 32 + 32} 50Z`);
        o.c("#fff0cf", i * 32 + 16, 17, 5, 8);
      }
      x.restore();
    }
    for (let i = 0; i < 32; i++) o.at(i * 64 + 32, i % 2 ? 106 : 150, 0, 0.2, () => o.ring(6, "#c8102e", 8, 42, 14));
  });
  tex.wrapS = T.RepeatWrapping;
  const uniforms = { tex: { value: tex }, w: wind, g: gust, dim: { value: 0 }, eve: { value: 0 } };
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: `uniform float w,g;varying vec2 u;varying vec3 n,p;
vec3 path(float s,float c){
 float a=s*6.2832;
 vec3 q=vec3(mix(-19.,17.,s),4.15+1.35*sin(a*1.25+.9-w*.35)-1.9*smoothstep(.42,.95,s)*(1.-.55*smoothstep(.95,1.,s))+.35*sin(a*3.1-w*.9)*(.5+g),-6.2+7.4*smoothstep(.35,.95,s)+1.5*sin(a*1.6-w*.28));
 float tw=.55*sin(a*1.7-w*.5+.6)+.5*sin(a*3.3-w*1.1)*(.3+g*.7);
 float wd=1.75*(.8+.2*sin(a*2.-w*.4));
 vec3 side=normalize(vec3(.12*sin(a*2.),cos(tw),sin(tw)));
 float rip=sin(a*9.-w*3.+c*3.)*.07+sin(a*17.-w*5.1+c*5.)*.032*(.4+g);
 return q+side*c*wd+vec3(0.,.35,1.)*rip*(.6+g*.9);}
void main(){u=uv;float s=uv.x,c=uv.y-.5;p=path(s,c);vec3 a=path(s+.003,c)-p,b=path(s,c+.04)-p;n=normalize(cross(a,b));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D tex;uniform float dim,eve;varying vec2 u;varying vec3 n,p;
void main(){vec3 c=texture2D(tex,vec2(u.x*9.,u.y)).rgb;vec3 N=normalize(n);vec3 V=normalize(cameraPosition-p);if(dot(N,V)<0.)N=-N;
 vec3 L=normalize(vec3(-.35,.75,.5));float d=dot(N,L)*.5+.5;float back=pow(max(0.,1.-abs(dot(N,V))),2.);
 vec3 lit=c*(mix(vec3(.62,.55,.62),vec3(1.04,1.02,.98),smoothstep(.25,.95,d))+back*vec3(.18,.12,.06));
 lit=mix(lit,lit*vec3(.62,.70,.82),dim);lit=mix(lit,lit*vec3(1.,.80,.66),eve);
 gl_FragColor=vec4(pow(lit,vec3(1.)),1.);
#include <colorspace_fragment>
}`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 360, 10), mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    set(storm: number, eve: number) {
      uniforms.dim.value = storm;
      uniforms.eve.value = eve;
    },
  };
}

// ── boats ──────────────────────────────────────────────────────────────────

/** A cloth sail that fills with the wind. The picture is painted by `draw` on a 512 square. */
function sail(w: number, h: number, wind: T.IUniform<number>, gust: T.IUniform<number>, draw: (o: Pen) => void, taper = 0.16) {
  const tex = canvasTexture(512, 512, (x) => draw(new Pen(x)));
  const g = new T.PlaneGeometry(w, h, 22, 18);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const v = pos.getY(i) / h + 0.5;
    pos.setX(i, pos.getX(i) * (1 - taper * v));
  }
  const m = new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: 0.9, transparent: true, alphaTest: 0.5, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.16 });
  m.onBeforeCompile = (q) => {
    q.uniforms.w = wind;
    q.uniforms.gu = gust;
    q.vertexShader = "uniform float w,gu;\n" + q.vertexShader.replace("#include <begin_vertex>", `vec3 transformed=position;{vec2 k=uv;float b=sin(k.x*3.14159)*(.35+.65*sin(k.y*2.6+.3));transformed.z+=b*(${(w * 0.2).toFixed(3)}*(.55+gu*.6))+sin(k.y*7.-w*3.+k.x*3.)*.035*(.5+gu);}`);
  };
  return new T.Mesh(g, m);
}

const cutout = (w: number, h: number, pw: number, ph: number, draw: (o: Pen) => void) => {
  const tex = canvasTexture(pw, ph, (x) => draw(new Pen(x)));
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, side: T.DoubleSide, roughness: 0.85, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.18 }));
};

/** A Bengali nouka: crescent hull, painted bands. Bow towards +x. */
function hull(len: number, beam: number, bands: string[], rise = 0.55) {
  const tex = canvasTexture(1024, 256, (x, w, h) => {
    // v runs gunwale → keel → gunwale
    const o = new Pen(x), n = bands.length;
    for (const side of [0, 1])
      bands.forEach((c, i) => {
        const a = (i / n) * 0.5, b = ((i + 1) / n) * 0.5;
        o.f(c, (q) => q.rect(0, (side ? 1 - b : a) * h, w, (b - a) * h + 1));
      });
    const y = (0.5 / n) * 1.5 * h;
    for (let i = 0; i < 40; i++)
      for (const yy of [y, h - y]) {
        o.c(i % 2 ? TONE.cream : TONE.red, (i + 0.5) * (w / 40), yy, 6, 8);
        o.f(TONE.cream, (q) => q.rect(i * (w / 40), yy < h / 2 ? 2 : h - 9, w / 80, 7));
      }
    for (const yy of [y, h - y]) {
      o.c(TONE.white, w * 0.9, yy + (yy < h / 2 ? 12 : -12), 22, 15);
      o.c(TONE.ink, w * 0.905, yy + (yy < h / 2 ? 12 : -12), 10);
    }
  });
  const g = loft(48, 18, (u, v) => {
    const q = u * 2 - 1, taper = Math.pow(1 - Math.pow(Math.abs(q), 2.3), 0.75);
    const top = 0.3 + rise * Math.pow(Math.abs(q), 3.1) * (q < 0 ? 1.15 : 1), depth = 0.5 * Math.pow(1 - Math.pow(Math.abs(q), 2.8), 0.6) + 0.02;
    const a = PI * v;
    return [(q * len) / 2, top - Math.pow(Math.sin(a), 0.72) * depth, Math.cos(a) * beam * taper * 0.5];
  });
  return new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: 0.6 }));
}

const wood = (c: string) => new T.MeshStandardMaterial({ color: c, roughness: 0.8 });
const pole = (r: number, h: number, c: string, x: number, y: number, z = 0) => {
  const m = new T.Mesh(new T.CylinderGeometry(r, r * 1.2, h, 8), wood(c));
  m.position.set(x, y + h / 2, z);
  return m;
};

/** People standing on deck: one painted cut-out per group, feet at deck height. */
const crowd = (list: [number, Person][], width: number, height = 1.15) => {
  const pw = 1024, k = pw / (width / (height / 220));
  const ph = Math.round(220 * k);
  return cutout(width, height, pw, ph, (o) => list.forEach(([x, p]) => o.at(pw / 2 + x * k, ph - 6 * k, 0, k, () => person(o, 0, 0, p))));
};

/** Red-bordered sail used by the lead boat: a sun over a strip of alpona. */
const sunSail = (o: Pen) => {
  o.f("#fffaf0", (x) => x.rect(0, 0, 512, 512));
  for (const a of [0, 1]) {
    o.f(TONE.red, (x) => x.rect(a ? 468 : 0, 0, 44, 512));
    o.f(TONE.red, (x) => x.rect(0, a ? 462 : 0, 512, 50));
  }
  o.f(TONE.yellow, (x) => {
    x.rect(50, 56, 412, 5);
    x.rect(50, 452, 412, 5);
    x.rect(50, 56, 5, 400);
    x.rect(458, 56, 5, 400);
  });
  for (let i = 0; i < 16; i++) {
    o.c(TONE.cream, 16 + i * 32, 25, 6, 9);
    o.c(TONE.cream, 16 + i * 32, 487, 6, 9);
    o.c(TONE.cream, 22, 16 + i * 32, 9, 6);
    o.c(TONE.cream, 490, 16 + i * 32, 9, 6);
  }
  o.at(256, 224, 0, 1, () => sunFace(o, 92));
  for (const d of [-1, 1]) o.at(256 + d * 130, 400, 0, 0.62, () => kalka(o, TONE.teal, TONE.yellow, TONE.red), d > 0);
  o.at(256, 404, 0, 0.42, () => o.ring(8, [TONE.red, TONE.orange], 10, 80, 24));
};

/** Mayurpankhi, the peacock barge. */
function peacockBoat(wind: T.IUniform<number>, gust: T.IUniform<number>) {
  const g = new T.Group();
  g.add(hull(4.4, 1.05, [TONE.yellow, TONE.red, TONE.teal, "#0d4f57"], 0.5));
  // neck and head
  const curve = new T.CatmullRomCurve3([[1.95, 0.5], [2.35, 0.86], [2.5, 1.32], [2.36, 1.78], [2.34, 2.12], [2.56, 2.34], [2.78, 2.28]].map(([x, y]) => new T.Vector3(x, y, 0)));
  const scales = canvasTexture(512, 128, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "#127c86");
    gr.addColorStop(0.55, "#1b4fa0");
    gr.addColorStop(1, "#223a9a");
    x.fillStyle = gr;
    x.fillRect(0, 0, w, h);
    const o = new Pen(x);
    for (let i = 0; i < 26; i++) for (let j = 0; j < 6; j++) o.l(i % 5 === 0 ? "#f5b324" : "rgba(120,220,210,.65)", 2.4, (c) => c.arc(i * 20 + (j % 2) * 10, j * 22 + 8, 9, -1.4, 1.4));
  });
  const neck = loft(40, 14, (u, v) => {
    const p = curve.getPoint(u), t = curve.getTangent(u), a = v * TAU;
    const r = lerp(0.36, 0.125, Math.pow(Math.min(1, u * 1.25), 0.7)) * (u > 0.88 ? 1.25 : 1) * (u > 0.985 ? 0.45 : 1);
    return [p.x - t.y * Math.cos(a) * r, p.y + t.x * Math.cos(a) * r, Math.sin(a) * r * 0.85];
  });
  g.add(new T.Mesh(neck, new T.MeshStandardMaterial({ map: scales, roughness: 0.45, side: T.DoubleSide })));
  const gold = new T.MeshStandardMaterial({ color: "#f5b324", roughness: 0.4, emissive: "#a35c00", emissiveIntensity: 0.2 });
  const beak = new T.Mesh(new T.ConeGeometry(0.075, 0.34, 10), gold);
  beak.rotation.z = -PI / 2 - 0.35;
  beak.position.set(2.96, 2.2, 0);
  g.add(beak);
  const ball = new T.SphereGeometry(1, 12, 8);
  for (const d of [1, -1]) {
    const e = new T.Mesh(ball, wood("#ffffff")), i = new T.Mesh(ball, wood(TONE.ink));
    e.scale.set(0.055, 0.055, 0.02);
    e.position.set(2.66, 2.36, d * 0.125);
    i.scale.set(0.028, 0.028, 0.02);
    i.position.set(2.67, 2.36, d * 0.14);
    g.add(e, i);
  }
  for (let i = 0; i < 5; i++) {
    const a = 0.55 + i * 0.26, st = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.34, 4), gold), bob = new T.Mesh(ball, i % 2 ? gold : wood("#1fa39a"));
    st.position.set(2.5 - Math.cos(a) * 0.16, 2.46 + Math.sin(a) * 0.16, 0);
    bob.scale.setScalar(0.042);
    bob.position.set(2.5 - Math.cos(a) * 0.34, 2.46 + Math.sin(a) * 0.34, 0);
    st.rotation.z = Math.atan2(Math.cos(a), Math.sin(a));
    g.add(st, bob);
  }
  // the tail, a painted fan at the stern
  const tail = cutout(2.5, 1.9, 1024, 778, (o) => {
    o.x.translate(512, 770);
    for (const [r, n, w] of [[740, 15, 66], [560, 12, 58], [390, 9, 50]])
      for (let i = 0; i < n; i++)
        o.at(0, 0, -1.32 + (i / (n - 1)) * 2.64, 1, () => {
          o.petal(i % 2 ? "#127c86" : "#1f8f6b", 40, r, w);
          o.c(TONE.yellow, 0, -r + 92, 40, 50);
          o.c("#1b3f93", 0, -r + 96, 27, 34);
          o.c("#5fd0c5", 0, -r + 102, 12, 15);
        });
    o.c(TONE.red, 0, 0, 90);
  });
  tail.position.set(-1.95, 1.62, 0);
  tail.rotation.set(0, 0.5, 0.18);
  g.add(tail);
  // canopy
  const stripes = canvasTexture(256, 64, (x) => {
    for (let i = 0; i < 8; i++) {
      x.fillStyle = i % 2 ? TONE.red : "#fff4df";
      x.fillRect(i * 32, 0, 32, 64);
    }
  });
  const hood = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 1.15, 22, 1, true, -PI / 2, PI), new T.MeshStandardMaterial({ map: stripes, side: T.DoubleSide, roughness: 0.9 }));
  hood.rotation.set(0, 0, PI / 2);
  hood.position.set(-0.75, 0.52, 0);
  g.add(hood);
  // mast, sail, pennant
  g.add(pole(0.035, 3.5, TONE.brown, 0.35, 0.1));
  const main = sail(2.15, 2.1, wind, gust, sunSail);
  main.position.set(0.38, 2.35, 0.06);
  main.rotation.y = 0.22;
  g.add(main);
  const flag = sail(0.8, 0.3, wind, gust, (o) => o.f(TONE.red, "M0 0L512 256L0 512Z"), 0);
  flag.position.set(0.78, 3.62, 0);
  g.add(flag);
  // aboard
  const folk = crowd([[-60, { wear: "sari", a: TONE.cream, b: TONE.red, l: [-34, -150], flower: TONE.white }], [22, { wear: "frock", a: TONE.yellow, b: TONE.red, r: [26, -120], skin: "#c98c62" }], [92, { wear: "panjabi", a: TONE.red, b: TONE.yellow, r: [40, -160], skin: "#a5663f" }]], 1.5, 1.0);
  folk.position.set(1.1, 0.78, 0.2);
  g.add(folk);
  const rower = crowd([[0, { wear: "panjabi", a: TONE.teal, b: TONE.cream, l: [20, -92], r: [44, -76], skin: "#8d5433" }]], 0.7, 1.0);
  rower.position.set(-1.6, 0.95, 0.12);
  g.add(rower);
  const oar = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1.9, 6), wood(TONE.brown)), blade = new T.Mesh(new T.SphereGeometry(1, 10, 6), wood(TONE.red));
  oar.position.set(-1.5, 0.7, 0.55);
  oar.rotation.set(0.75, 0, -0.35);
  blade.scale.set(0.09, 0.26, 0.02);
  blade.position.set(-1.8, 0.04, 1.18);
  blade.rotation.copy(oar.rotation);
  g.add(oar, blade);
  return g;
}

type Float = { g: T.Group; x: number; speed: number; k: number };
/** The procession: giant painted toys riding on working boats. */
function paradeBoats(wind: T.IUniform<number>, gust: T.IUniform<number>): Float[] {
  const cast: { draw: (o: Pen) => void; w: number; h: number; z: number; x: number; bands: string[] }[] = [
    { draw: (o) => o.at(256, 500, 0, 1.75, () => owl(o)), w: 1.9, h: 1.9, z: -4.6, x: -17, bands: [TONE.yellow, TONE.teal, TONE.red] },
    { draw: (o) => o.at(250, 506, 0, 1.6, () => horse(o)), w: 1.9, h: 1.9, z: -6.4, x: -8.5, bands: [TONE.cream, TONE.blue, TONE.deep] },
    { draw: (o) => o.at(236, 500, 0, 1.5, () => elephant(o)), w: 2, h: 2, z: -5.2, x: 0.5, bands: [TONE.yellow, TONE.red, TONE.ink] },
    { draw: (o) => o.at(256, 500, 0, 1.5, () => tiger(o)), w: 2, h: 2, z: -7, x: 9.5, bands: [TONE.red, TONE.green, TONE.ink] },
    { draw: (o) => { o.l(TONE.brown, 14, "M256 300V512"); o.at(250, 200, 0.06, 1.34, () => fish(o, TONE.sky, TONE.yellow, TONE.red), true); }, w: 2.1, h: 2.1, z: -5.6, x: 18, bands: [TONE.orange, TONE.cream, TONE.blue] },
  ];
  return cast.map((c, i) => {
    const g = new T.Group();
    g.add(hull(4.2, 1, c.bands, 0.6));
    const toy = cutout(c.w, c.h, 512, 512, c.draw);
    toy.position.set(0.25, 0.3 + c.h / 2, 0.05);
    g.add(toy);
    const deck = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 0.09, 24), wood(TONE.red));
    deck.position.set(0.25, 0.28, 0);
    deck.scale.z = 0.55;
    g.add(deck);
    g.add(pole(0.028, 2.5, TONE.brown, -1.1, 0.1, -0.1));
    const sl = sail(1.1, 1.35, wind, gust, (o) => patchSail(o, i), 0.1);
    sl.position.set(-1.05, 1.75, -0.06);
    g.add(sl);
    const line = bunting(i);
    g.add(line);
    const a = someone(i * 3 + 1), b = someone(i * 3 + 2);
    const folk = crowd([[-40, { ...a, r: [36, -150] }], [40, { ...b }]], 0.95, 0.92);
    folk.position.set(1.42, 0.82, 0.14);
    g.add(folk);
    const back = crowd([[0, { wear: "panjabi", a: TONE.cream, b: TONE.red, r: [42, -80] }]], 0.6, 0.92);
    back.position.set(-1.6, 0.9, 0.14);
    g.add(back);
    g.position.set(c.x, 0, c.z);
    return { g, x: c.x, speed: 0.26 + (i % 2) * 0.05, k: i * 1.7 };
  });
}

/** Sails patched from old saris, each one different. */
function patchSail(o: Pen, i: number) {
  const sets = [[TONE.red, TONE.yellow, TONE.cream, TONE.teal], [TONE.teal, TONE.cream, TONE.orange, TONE.yellow], [TONE.yellow, TONE.red, TONE.blue, TONE.cream], [TONE.green, TONE.yellow, TONE.cream, TONE.red], [TONE.orange, TONE.blue, TONE.yellow, TONE.cream]][i % 5];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const t = sets[(r * 3 + c * 2 + i) % 4];
      o.f(t, (x) => x.rect(c * 128, r * 128, 129, 129));
      const dark = t === TONE.cream || t === TONE.yellow ? TONE.red : TONE.cream;
      if ((r + c) % 3 === 0) o.at(c * 128 + 64, r * 128 + 64, 0, 1, () => o.ring(6, dark, 6, 42, 14));
      else if ((r + c) % 3 === 1) for (let k = 0; k < 4; k++) o.f(dark, (x) => x.rect(c * 128, r * 128 + 14 + k * 30, 129, 8));
      o.l("rgba(42,20,24,.5)", 3, `M${c * 128 + 6} ${r * 128 + 6}h116v116h-116z`, [10, 9]);
    }
}

function bunting(i: number) {
  const g = new T.Group(), tones = [TONE.red, TONE.yellow, TONE.teal, TONE.cream];
  const tri = new T.BufferGeometry();
  tri.setAttribute("position", new T.Float32BufferAttribute([-0.075, 0, 0, 0.075, 0, 0, 0, -0.17, 0], 3));
  tri.computeVertexNormals();
  for (let k = 0; k < 15; k++) {
    const u = k / 14, m = new T.Mesh(tri, new T.MeshStandardMaterial({ color: tones[(k + i) % 4], side: T.DoubleSide }));
    m.position.set(lerp(-1.1, 2.0, u), lerp(2.55, 1.0, u) - Math.sin(u * PI) * 0.3, 0.02);
    g.add(m);
  }
  return g;
}

// ── sky and shore ──────────────────────────────────────────────────────────

function makeKites(scene: T.Scene, n: number) {
  const tones: [string, string][] = [[TONE.red, TONE.yellow], [TONE.teal, TONE.cream], [TONE.blue, TONE.orange], [TONE.orange, TONE.cream], [TONE.green, TONE.yellow], [TONE.plum, TONE.yellow], [TONE.red, TONE.cream]];
  const all = Array.from({ length: n }, (_, i) => {
    const m = cutout(1.1, 1.1, 256, 256, (o) => o.at(128, 122, 0, 1.15, () => kite(o, tones[i % 7][0], tones[i % 7][1])));
    const pts = new Float32Array(16 * 3), lg = new T.BufferGeometry();
    lg.setAttribute("position", new T.BufferAttribute(pts, 3));
    const line = new T.Line(lg, new T.LineBasicMaterial({ color: "#fff8ea", transparent: true, opacity: 0.75 }));
    line.frustumCulled = false;
    scene.add(m, line);
    return { m, pts, lg, home: [[-5.2, 6.4, -7], [5.4, 7.4, -9], [-0.8, 8.4, -12], [8.6, 5.6, -8], [-9.4, 8, -11], [2.4, 6.2, -14], [-3, 10, -13]][i], k: i * 2.1 };
  });
  return {
    move(t: number, w: number, mx: number, storm: number) {
      for (const q of all) {
        const [x, y, z] = q.home, p = q.m.position;
        p.set(x + Math.sin(w * 0.5 + q.k) * 0.9 + mx * 0.8, y + Math.sin(w * 0.8 + q.k * 2) * 0.5 - storm * 2, z);
        q.m.rotation.z = Math.sin(w * 0.9 + q.k) * 0.35 + 0.2;
        q.m.visible = storm < 0.6;
        for (let i = 0; i < 16; i++) {
          const u = i / 15;
          q.pts.set([p.x - u * 3.2, p.y - u * (p.y - 0.4) - Math.sin(u * PI) * 0.7 + Math.sin(t * 2 + u * 9 + q.k) * 0.03, p.z - u * 3], i * 3);
        }
        q.lg.attributes.position.needsUpdate = true;
      }
    },
  };
}

/** The mela on the far bank: a turning nagordola between striped tents. */
function makeMela(scene: T.Scene) {
  const wheel = cutout(9, 9, 1024, 1024, (o) => {
    o.x.translate(512, 512);
    for (let i = 0; i < 12; i++) o.at(0, 0, (i / 12) * TAU, 1, () => {
      o.l("#8f2a1a", 9, "M0 0V-420");
      o.l("#c8402a", 6, "M0 -210L110 -406");
      o.f([TONE.yellow, TONE.teal, TONE.red, TONE.cream][i % 4], "M-44 -470H44L34 -402H-34Z");
      o.c(TONE.ink, 0, -478, 15);
    });
    o.l("#b5321f", 15, (x) => x.arc(0, 0, 420, 0, 7));
    o.l("#e8a93c", 8, (x) => x.arc(0, 0, 212, 0, 7));
    o.c(TONE.yellow, 0, 0, 40);
    o.c(TONE.red, 0, 0, 22);
  });
  wheel.position.set(10.5, 5.1, -36);
  scene.add(wheel);
  const stand = cutout(26, 5.6, 2048, 440, (o) => {
    o.l("#8f2a1a", 13, "M1552 440L1674 16L1796 440");
    const tents: [number, number, string, string][] = [[120, 190, TONE.red, TONE.cream], [330, 150, TONE.yellow, TONE.teal], [520, 210, TONE.teal, TONE.cream], [760, 160, TONE.orange, TONE.cream], [960, 200, TONE.red, TONE.yellow], [1190, 150, TONE.green, TONE.cream], [1390, 180, TONE.blue, TONE.yellow], [1920, 200, TONE.red, TONE.cream]];
    for (const [x, w, a, b] of tents) {
      for (let k = 0; k < 6; k++) {
        const u0 = x - w / 2 + (k * w) / 6, u1 = u0 + w / 6, t0 = x + (u0 - x) * 0.12, t1 = x + (u1 - x) * 0.12;
        o.f(k % 2 ? a : b, `M${t0} 190L${t1} 190L${u1} 300L${u0} 300Z`);
        o.c(k % 2 ? a : b, (u0 + u1) / 2, 300, w / 12, 13);
      }
      o.f("#7a3a28", `M${x - w / 2 + 8} 305H${x + w / 2 - 8}V440H${x - w / 2 + 8}Z`);
      o.l(a, 5, `M${x} 190V140`);
      o.f(a, `M${x} 140L${x + 44} 154L${x} 168Z`);
    }
    for (let i = 0; i < 46; i++) {
      const x = 40 + i * 43 + ((i * 37) % 23);
      o.f([TONE.red, TONE.cream, TONE.yellow, TONE.teal, TONE.orange][i % 5], `M${x - 10} 440L${x - 6} 392H${x + 6}L${x + 10} 440Z`);
      o.c(TONE.ink, x, 382, 9);
    }
  });
  stand.position.set(4.2, 2.35, -35.5);
  scene.add(stand);
  return wheel;
}

/** Krishnachura in flower, hanging in from the corner. */
function krishnachura(rnd: () => number) {
  const g = new T.Group(), bark = wood("#6e4a3a");
  const tube = (a: number[][], r: number) => g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(a.map((p) => new T.Vector3(p[0], p[1], p[2]))), 22, r, 6), bark));
  tube([[0, 0, 0], [-1.6, -0.2, 0.1], [-3.1, -0.55, 0], [-4.5, -1.05, 0.1]], 0.06);
  tube([[-1.2, -0.12, 0], [-2, 0.3, 0.2], [-3, 0.42, 0.2]], 0.032);
  tube([[-2.6, -0.4, 0], [-3.2, -1, 0.2], [-3.4, -1.6, 0.2]], 0.028);
  const petal = loft(6, 4, (u, v) => {
    const q = v * 2 - 1, w = 0.13 * Math.pow(Math.sin(PI * Math.pow(u, 1.5) * 0.96 + 0.06), 0.8);
    return [q * w, u * 0.3, 0.1 * u * u + q * q * w * 0.4];
  });
  const reds = ["#e8341f", "#f2562a", "#d81f1f"].map((c) => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.65, emissive: "#a81405", emissiveIntensity: 0.3 }));
  const gold = new T.MeshStandardMaterial({ color: "#ffd24a", side: T.DoubleSide, roughness: 0.6 });
  const at: number[][] = [];
  for (let i = 0; i < 30; i++) {
    const u = rnd();
    at.push(i % 3 === 0 ? [-1.4 - u * 1.7, 0.1 + u * 0.4] : i % 3 === 1 ? [-0.8 - u * 3.8, -0.1 - u * 1.05] : [-2.6 - u * 0.85, -0.45 - u * 1.2]);
  }
  for (const [x, y] of at) {
    const f = new T.Group();
    for (let k = 0; k < 5; k++) {
      const m = new T.Mesh(petal, k === 0 ? gold : reds[k % 3]);
      m.rotation.set(1.05, (k / 5) * TAU, 0, "YXZ");
      f.add(m);
    }
    f.position.set(x + (rnd() - 0.5) * 0.3, y + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.5);
    f.rotation.set(rnd() * 1.4 - 0.2, rnd() * 6, rnd() - 0.5);
    f.scale.setScalar(0.8 + rnd() * 0.5);
    g.add(f);
  }
  // feathery leaves
  const leaf = cutout(1.5, 0.6, 512, 200, (o) => {
    o.l("#4c8a3f", 6, "M0 100Q250 70 505 110");
    for (let i = 0; i < 22; i++) for (const d of [-1, 1]) o.at(16 + i * 22, 92 + (i > 11 ? (i - 11) * 1.2 : 0), d > 0 ? PI * 0.86 : PI * 0.14, 1, () => o.petal(i % 3 ? "#6fae4e" : "#4f9447", 0, 74 - Math.abs(i - 10) * 3, 9));
  });
  for (const [x, y, r] of [[-1, 0.2, 2.6], [-2, -0.6, 3.5], [-3.5, 0.5, 2.9], [-3.9, -1.2, 3.8], [-4.7, -1.1, 3.4], [-2.6, -1.3, 4.1], [-0.6, -0.4, 3.9]]) {
    const m = leaf.clone();
    m.position.set(x, y, -0.14);
    m.rotation.z = r;
    g.add(m);
  }
  g.position.set(7.4, 5.5, 0.4);
  g.scale.setScalar(1.12);
  return g;
}

/** Leaf-boat lamps that are lit as evening comes. */
function floatingLamps(rnd: () => number, n: number) {
  const g = new T.Group();
  const clay = new T.MeshStandardMaterial({ color: "#b5623a", roughness: 0.9 }), leaf = new T.MeshStandardMaterial({ color: "#4f9447", roughness: 0.8, side: T.DoubleSide });
  const cup = new T.CylinderGeometry(0.13, 0.07, 0.09, 14), pad = new T.CircleGeometry(0.24, 18).rotateX(-PI / 2);
  const flame = new T.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: "#ffc561" });
  const core = new T.MeshBasicMaterial({ color: "#fff0b8", transparent: true }), drop = new T.SphereGeometry(0.035, 8, 8).scale(1, 2.1, 1);
  const all = Array.from({ length: n }, (_, i) => {
    const q = new T.Group(), a = new T.Mesh(pad, leaf), b = new T.Mesh(cup, clay), c = new T.Mesh(drop, core), d = new T.Sprite(flame);
    a.position.y = 0.02;
    b.position.y = 0.07;
    c.position.y = 0.19;
    d.position.y = 0.24;
    d.scale.setScalar(0.85);
    q.add(a, b, c, d);
    q.position.set(rnd() * 22 - 11, 0, rnd() * 12 - 5.5);
    q.scale.setScalar(0.8 + rnd() * 0.6);
    g.add(q);
    return { q, k: i * 1.3, v: 0.12 + rnd() * 0.12 };
  });
  g.visible = false;
  return {
    g,
    move(t: number, dt: number, lit: number) {
      g.visible = lit > 0.02;
      if (!g.visible) return;
      flame.opacity = lit * (0.62 + 0.1 * Math.sin(t * 7));
      core.opacity = lit;
      for (const { q, k, v } of all) {
        q.position.x += dt * v;
        if (q.position.x > 12) q.position.x = -12;
        q.position.y = Math.sin(t * 1.4 + k) * 0.02 - (1 - lit) * 0.4;
      }
    },
  };
}

function glowTexture() {
  return canvasTexture(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,240,200,1)");
    g.addColorStop(0.18, "rgba(255,190,90,.75)");
    g.addColorStop(1, "rgba(255,130,30,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
}
