/**
 * Living water: a ripple simulation that answers the hand, a true mirror of the
 * scene, and a painted sky that the water and the far haze both share.
 * The lake (Saraswati) and the river (Poila Boishakh) are both built on it.
 */
import * as T from "three";
import { clamp, smooth, type Engine, type EngineState } from "./engine";
import { disposeScene, makeRenderer } from "./three-kit";

const N = 256; // ripple grid
export const HALF = 13; // the rippling patch reaches this far from the middle, in metres
const DROPS = 6; // drops accepted per simulation step

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*ns(p);p=p*2.03+7.1;a*=.5;}return v;}
`;

export type WaterOptions = {
  /** GLSL that defines: vec3 sky(vec3 dir). May use uT, uDay, uSun and `uniforms`. */
  sky: string;
  uniforms?: Record<string, T.IUniform>;
  /** optional GLSL run on the water colour `c` at world point `p`, with ripple slope `g` */
  surface?: string;
  /** how fast the current runs along x; 0 is a still lake */
  flow?: number;
  fov?: [desk: number, phone: number];
};

export type Water = ReturnType<typeof createWater>;

export function createWater(canvas: HTMLCanvasElement, engine: Engine, opts: WaterOptions) {
  const { s } = engine;
  const R = makeRenderer(canvas, engine);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 200);
  const opening = document.querySelector<HTMLElement>(".wd-hero .wd-say");
  const U = {
    uT: { value: 0 },
    uDay: { value: 0 },
    uSun: { value: new T.Vector3(0, 0.2, -1) },
    uDeep: { value: new T.Color(0.75, 0.9, 0.88) },
    uShal: { value: new T.Color(0.9, 0.975, 0.94) },
    uFlow: { value: opts.flow ?? 0 },
    ...(opts.uniforms ?? {}),
  };
  const uniformDecl = "uniform float uT,uDay,uFlow;uniform vec3 uSun,uDeep,uShal;\n";
  const SKY = uniformDecl + NOISE + opts.sky;

  const dome = new T.Mesh(
    new T.SphereGeometry(120, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader: "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;${SKY}
void main(){gl_FragColor=vec4(pow(sky(normalize(v)),vec3(2.2)),1.);
#include <colorspace_fragment>
}`,
    }),
  );
  dome.renderOrder = -10;
  scene.add(dome);

  const hemi = new T.HemisphereLight("#f4fbff", "#d9efe6", 2.1);
  const sun = new T.DirectionalLight("#fff0cf", 2);
  scene.add(hemi, sun);

  // ── ripples ────────────────────────────────────────────────────────────
  const target = () =>
    new T.WebGLRenderTarget(N, N, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
  let front = target(), back = target();
  const slots = Array.from({ length: DROPS }, () => new T.Vector4(-9, -9, 0.01, 0));
  const queue: [number, number, number, number][] = [];
  const simScene = new T.Scene(), simCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sim = new T.ShaderMaterial({
    uniforms: { t: { value: null as T.Texture | null }, d: { value: slots } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec4 d[${DROPS}];
void main(){vec2 e=vec2(1./${N}.,0.);vec4 c=texture2D(t,v);
 float a=(texture2D(t,v+e.xy).r+texture2D(t,v-e.xy).r+texture2D(t,v+e.yx).r+texture2D(t,v-e.yx).r)*.25;
 float vel=(c.g+(a-c.r)*1.7)*.984,h=(c.r+vel)*.996;
 for(int i=0;i<${DROPS};i++){float q=distance(v,d[i].xy);h+=d[i].w*exp(-q*q/(d[i].z*d[i].z));}
 vec2 b=smoothstep(vec2(0.),vec2(.06),v)*smoothstep(vec2(0.),vec2(.06),1.-v);h*=mix(.9,1.,b.x*b.y);
 gl_FragColor=vec4(h,vel,0.,1.);}`,
  });
  simScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), sim));
  /** Touch the water at (x, z): r is how wide, a how hard. */
  const drop = (x: number, z: number, r = 0.25, a = 0.05) => {
    if (queue.length < 24) queue.push([x, z, r, a]);
  };

  // ── mirror and surface ─────────────────────────────────────────────────
  const mirror = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType });
  const mirrorCam = new T.PerspectiveCamera(), tm = new T.Matrix4();
  const clip = [new T.Plane(new T.Vector3(0, 1, 0), 0.02)];
  const surface = new T.Mesh(
    new T.PlaneGeometry(240, 240).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { ...U, tR: { value: mirror.texture }, tH: { value: null as T.Texture | null }, tm: { value: tm }, cp: { value: camera.position } },
      vertexShader:
        "varying vec3 w;varying vec4 q;uniform mat4 tm;void main(){w=(modelMatrix*vec4(position,1.)).xyz;q=tm*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
      fragmentShader: `varying vec3 w;varying vec4 q;uniform sampler2D tR,tH;uniform vec3 cp;${SKY}
void main(){
 vec2 p=w.xz,u=vec2(p.x,-p.y)/${2 * HALF}.+.5;float e=1./${N}.;vec2 g=vec2(0.);
 if(all(greaterThan(u,vec2(.01)))&&all(lessThan(u,vec2(.99)))){float hh=texture2D(tH,u).r;g=vec2(texture2D(tH,u+vec2(e,0.)).r-hh,-(texture2D(tH,u+vec2(0.,e)).r-hh))*5.;}
 float dist=length(cp-w),f=1./(1.+dist*.05);
 vec2 dr=vec2(uFlow*uT,0.),pa=p*vec2(mix(1.,.55,min(1.,abs(uFlow))),1.)-dr;
 vec2 n=vec2(fb(pa*.55+uT*.09)-fb(pa*.55+vec2(.35,0.)+uT*.09),fb(pa*.55-uT*.07)-fb(pa*.55+vec2(0.,.35)-uT*.07))*(.62+.25*min(1.,abs(uFlow)))*f;
 vec3 N=normalize(vec3(-g.x-n.x,1.,-g.y-n.y)),V=normalize(cp-w);
 float fr=pow(1.-max(dot(N,V),0.),2.2);
 vec2 r=q.xy/q.w+N.xz*vec2(.055,.09)*(.5+f);
 vec3 m=pow(texture2D(tR,clamp(r,.002,.998)).rgb,vec3(1./2.2));
 vec3 c=mix(uDeep,uShal,smoothstep(0.,1.,fb(pa*.35+3.)));
 float ca=1.-abs(sin(fb(pa*1.1+uT*.05)*12.));c+=pow(ca,9.)*.09*f;
 c=mix(c,m,clamp(.34+fr*.75,0.,.96));
 ${opts.surface ?? ""}
 vec3 H=normalize(V+normalize(uSun));c+=vec3(1.,.95,.78)*pow(max(dot(N,H),0.),320.)*.5;
 c+=max(0.,g.x+g.y)*.55;c-=max(0.,-(g.x+g.y))*.13;
 c=mix(c,sky(vec3(0.,.01,-1.)),smoothstep(24.,78.,dist));
 gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(2.2)),1.);
#include <colorspace_fragment>
}`,
    }),
  );
  scene.add(surface);

  engine.onSize(() => {
    const [desk, phone] = opts.fov ?? [38, 52];
    R.setSize(s.vw, s.vh, false);
    camera.aspect = s.vw / s.vh;
    camera.fov = s.vw < 700 ? phone : desk;
    camera.updateProjectionMatrix();
    mirror.setSize(Math.max(16, (s.vw * 0.6) | 0), Math.max(16, (s.vh * 0.6) | 0));
  });
  engine.onQuality((d) => {
    R.setPixelRatio(d);
    R.setSize(s.vw, s.vh, false);
  });

  // ── the hand on the water ──────────────────────────────────────────────
  const ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), m2 = new T.Vector2();
  const hit = new T.Vector3(), last = new T.Vector3(99, 0, 99);
  const aim = (px: number, py: number) => {
    m2.set((px / s.vw) * 2 - 1, 1 - (py / s.vh) * 2);
    ray.setFromCamera(m2, camera);
    return !!ray.ray.intersectPlane(ground, hit) && hit.distanceTo(camera.position) < 40;
  };
  engine.listen("pointerdown", (e) => {
    if (aim(e.clientX, e.clientY) && hit.length() < HALF) drop(hit.x, hit.z, 0.34, 0.13);
  }, { passive: true });

  const look = new T.Vector3(), from = new T.Vector3(), tv = new T.Vector3();
  let placed = false;

  return {
    T, R, scene, camera, U, sun, hemi, drop, hit, dome, surface,
    /** Ease the camera towards a position and a point to look at. */
    moveCamera(st: EngineState, dt: number, p: number[], t: number[], sway = 0.5) {
      const k = st.calm || !placed ? 1 : 1 - Math.exp(-dt * 4);
      from.set(p[0] + st.mx * sway, p[1] - st.my * sway * 0.4, p[2]);
      camera.position.lerp(from, k);
      look.lerp(tv.set(t[0], t[1], t[2]), k);
      placed = true;
      camera.up.set(0, 1, 0);
      camera.lookAt(look);
      camera.updateMatrixWorld();
    },
    /**
     * On a short window the opening panel would cover the word on the water, so
     * the whole picture is lifted just enough to clear it, and settles back as the
     * page is scrolled. `top` and `foot` say where the word starts and ends, as
     * shares of the window's height.
     */
    clearOpening(st: EngineState, top: number, foot: number) {
      const k = st.vw > 900 ? 1 - smooth(0, 0.9, st.sy / st.vh) : 0;
      if (k <= 0 || !opening) return camera.view?.enabled ? camera.clearViewOffset() : undefined;
      const need = foot * st.vh + 14 - (opening.getBoundingClientRect().top + st.y);
      const lift = clamp(need, 0, Math.max(0, top * st.vh - 72)) * k;
      if (lift > 0.5) camera.setViewOffset(st.vw, st.vh, 0, lift, st.vw, st.vh);
      else if (camera.view?.enabled) camera.clearViewOffset();
    },
    /** Where the pointer meets the water; null when it is over the sky. */
    trail(st: EngineState): T.Vector3 | null {
      if (!st.seen || !aim(st.px, st.py)) return null;
      if (Math.hypot(hit.x, hit.z) < HALF * 0.96) {
        const v = last.distanceTo(hit);
        if (v > 0.05 && v < 4) drop(hit.x, hit.z, 0.17, Math.min(0.05, v * 0.06));
        last.copy(hit);
      }
      return hit;
    },
    draw(st: EngineState) {
      if (!st.calm)
        for (let k = 0; k < 2; k++) {
          for (const d of slots) {
            const q = k ? undefined : queue.shift();
            if (q) d.set(q[0] / (2 * HALF) + 0.5, -q[1] / (2 * HALF) + 0.5, q[2] / (2 * HALF), q[3]);
            else d.set(-9, -9, 0.01, 0);
          }
          sim.uniforms.t.value = front.texture;
          R.setRenderTarget(back);
          R.render(simScene, simCam);
          [front, back] = [back, front];
        }
      surface.material.uniforms.tH.value = front.texture;
      R.setRenderTarget(null);
      if (st.dry) return;
      mirrorCam.copy(camera);
      mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
      mirrorCam.up.set(0, -1, 0);
      mirrorCam.lookAt(look.x, -look.y, look.z);
      mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
      mirrorCam.updateMatrixWorld();
      tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
      surface.visible = false;
      R.clippingPlanes = clip;
      R.setRenderTarget(mirror);
      R.render(scene, mirrorCam);
      R.setRenderTarget(null);
      R.clippingPlanes = [];
      surface.visible = true;
      R.render(scene, camera);
    },
    dispose() {
      disposeScene(scene);
      disposeScene(simScene);
      front.dispose();
      back.dispose();
      mirror.dispose();
      R.dispose();
      R.forceContextLoss();
    },
  };
}

/** A word that stands on the water and is mirrored in it. */
export function waterWord(water: Water, text: string, o: { font: string; top: string; foot: string; glow: string; outline?: string; w?: number; y?: number; z?: number }) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 640;
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const w = o.w ?? 16;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, w * 0.3125), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.position.set(0, o.y ?? 1.28, o.z ?? -9);
  mesh.visible = false;
  water.scene.add(mesh);
  const draw = () => {
    const x = c.getContext("2d")!;
    x.clearRect(0, 0, 2048, 640);
    x.font = o.font;
    x.textAlign = "center";
    x.shadowColor = o.glow;
    x.shadowBlur = 30;
    const gr = x.createLinearGradient(0, 80, 0, 540);
    gr.addColorStop(0, o.top);
    gr.addColorStop(1, o.foot);
    x.fillStyle = gr;
    const k = Math.min(1, 1900 / x.measureText(text).width);
    x.save();
    x.translate(1024, 474);
    x.scale(k, k);
    if (o.outline) {
      x.strokeStyle = o.outline;
      x.lineWidth = 34;
      x.lineJoin = "round";
      x.strokeText(text, 0, 0);
      x.shadowBlur = 0;
    }
    x.fillText(text, 0, 0);
    x.restore();
    tex.needsUpdate = true;
  };
  let ready = false;
  document.fonts.load(o.font, text).catch(() => undefined).then(() => {
    draw();
    ready = true;
  });
  return (show: number, dt: number, px = 0) => {
    const m = mesh.material;
    mesh.position.x = px;
    m.opacity += (clamp(show) - m.opacity) * (1 - Math.exp(-dt * 4));
    mesh.visible = ready && m.opacity > 0.01;
  };
}
