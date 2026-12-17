/** Shaders and the few WebGL helpers the planet needs. Plain WebGL2, no library. */

export type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export function program(gl: WebGL2RenderingContext, vert: string, frag: string): Program {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;\n" + src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("planet shader: " + gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, vert));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("planet link: " + gl.getProgramInfoLog(p));
  const u: Program["u"] = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0;
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(p, i)!.name;
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

/**
 * Shared by everything: the camera, where night falls, and the light.
 *   cam   = eye height, look height, distance, focal length
 *   off   = where the planet's middle sits on screen, in clip units
 *   seam  = x of the hem between day cloth and night cloth
 */
export const COMMON = `
uniform vec2 res,off,mouse;uniform vec4 cam;uniform float t,spin,seam;uniform mat3 tilt;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec4 view(vec3 p){
 vec3 d=normalize(vec3(0.,cam.y-cam.x,-cam.z));vec3 r=vec3(1.,0.,0.),u=cross(r,d);vec3 q=p-vec3(0.,cam.x,cam.z);
 vec3 e=vec3(q.x,dot(q,u),-dot(q,d));float n=.5,f=160.;
 vec4 c=vec4(e.x*cam.w*res.y/res.x,e.y*cam.w,(e.z*(f+n)+2.*f*n)/(n-f),-e.z);c.xy+=off*c.w;return c;}
/* the hem hangs in a slow curve */
float hem(float y){return seam+.05*sin(y*2.6+t*.22)+.02*sin(y*7.1-t*.3);}
float night(vec2 s){return smoothstep(-.10,.10,s.x-hem(s.y));}
`;

/** Thread: one quad per stitch, drawn between two world points. */
export const THREAD = `
out vec2 q;out vec4 col;flat out vec2 sz;out float nt;
void lay(vec3 p,vec3 d,float len,float w,vec4 c,float sh){
 vec4 A=view(p-d*len*.5),B=view(p+d*len*.5);vec2 asp=vec2(res.x/res.y,1.);
 vec2 a=A.xy/A.w*asp,b=B.xy/B.w*asp;float W=max(w*cam.w/max(.5,A.w),1.3/res.y);
 vec2 k=b-a;float L=length(k);vec2 x=L>1e-5?k/L:vec2(1.,0.),y=vec2(-x.y,x.x);
 q=vec2(float(gl_VertexID&1)*2.-1.,float((gl_VertexID>>1)&1)*2.-1.);
 vec2 s=(a+b)*.5+x*q.x*(L*.5+W)+y*q.y*W;s+=sh*vec2(.0022,-.0042);
 float z=mix(A.z/A.w,B.z/B.w,.5);sz=vec2(L*.5/W,W);q.x*=(L*.5+W)/W;col=c;nt=night(s/asp);
 gl_Position=vec4(s/asp,z-.00006+sh*.00004,1.);if(A.w<.5||B.w<.5)gl_Position=vec4(2.,2.,2.,1.);}
`;

export const threadFrag = `
in vec2 q;in vec4 col;flat in vec2 sz;in float nt;uniform float shade;out vec4 o;
void main(){float d=length(vec2(max(0.,abs(q.x)-sz.x),q.y));float a=smoothstep(1.,.5,d)*min(1.,col.a);if(a<.02)discard;
 if(shade>0.){o=vec4(.06,.02,.05,a*.34);return;}
 float r=1.-.42*q.y*q.y;r*=.88+.18*sin(q.x*3.+q.y*2.6);r*=1.-.28*smoothstep(.5,1.,abs(q.x)/(sz.x+1.));r+=.16*smoothstep(.6,0.,abs(q.y+.35));
 vec3 c=col.rgb*r;float glow=max(0.,col.a-1.);
 c=mix(c,c*vec3(.60,.62,.90)+vec3(.02,.02,.07),nt*(1.-glow));c*=1.+glow*nt*.5;o=vec4(c,a);}`;

/** The sky is two lengths of cloth, the night one hemmed over the day. */
export const skyVert = "out vec2 v;void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));v=q*2.-1.;gl_Position=vec4(v,.9999,1.);}";
export const skyFrag = `in vec2 v;out vec4 o;uniform vec3 d0,d1,n0,n1;uniform vec4 disc;
void main(){vec2 asp=vec2(res.x/res.y,1.);vec2 p=v*asp;float h=hem(v.y),k=v.x-h;
 float y=v.y*.5+.5;vec3 day=mix(d0,d1,smoothstep(0.,1.,y)),ni=mix(n0,n1,smoothstep(0.,1.,y));
 float side=smoothstep(-.0025,.0025,k);vec3 c=mix(day,ni,side);
 /* quilting: puckered rows that ring the planet */
 vec2 m=p-disc.xy;float r=length(m);float w=sin(r*46.-disc.w+.5*sin(atan(m.y,m.x)*5.));c*=1.+w*.018*smoothstep(0.,.3,r-disc.z);
 c*=1.+(ns(vec2(gl_FragCoord.x*.9,gl_FragCoord.y*.06))+ns(vec2(gl_FragCoord.x*.06,gl_FragCoord.y*.9))-1.)*.055;
 c+=(ns(p*3.)-.5)*.03;
 /* turned hem and the shadow it throws */
 float sh=exp(-max(0.,-k)*34.)*step(k,0.);c*=1.-.26*sh;float f=smoothstep(.0,.004,k)*smoothstep(.030,.024,k);c=mix(c,c*1.28+.02,f*.6);
 c+=mix(vec3(1.,.93,.7)*.10,vec3(.5,.5,1.)*.07,side)*exp(-max(0.,r-disc.z)*3.2);
 o=vec4(c,1.);}`;

/** The globe: the kantha face wrapped round a ball of cloth. */
export const globeVert = `layout(location=0)in vec3 p;out vec3 n,ob;out vec4 sp;
void main(){ob=p;vec3 w=p;w.xy=rot(spin)*w.xy;w=tilt*w;n=w;sp=view(w*RAD);gl_Position=sp;}`;
export const globeFrag = `in vec3 n,ob;in vec4 sp;out vec4 o;uniform sampler2D face;
void main(){vec3 b=normalize(ob);float th=acos(clamp(b.z,-1.,1.));vec2 dir=normalize(b.xy+1e-6);
 vec2 uv=.5+.5*vec2(dir.x,dir.y)*min(1.,th/MAPANGLE);vec3 c=texture(face,uv).rgb;
 vec3 N=normalize(n);
 /* quilting between rows */
 float pk=sin(th*78.+1.6*sin(atan(b.y,b.x)*9.));N=normalize(N+vec3(dir*pk*.07,0.));
 vec2 wv=uv*1400.;c*=1.+(ns(vec2(wv.x*1.3,wv.y*.09))+ns(vec2(wv.x*.09,wv.y*1.3))-1.)*.16;
 vec3 L=normalize(vec3(-.45,.72,.62));float d=dot(N,L)*.5+.5;c*=mix(.62,1.12,smoothstep(.15,.95,d));
 float rim=pow(1.-max(0.,normalize(n).z),3.);c*=1.-rim*.28;
 float k=night(sp.xy/sp.w);c=mix(c,c*vec3(.46,.48,.80)+vec3(.02,.02,.07)+rim*vec3(.12,.12,.32),k);o=vec4(c,1.);}`;

/**
 * Units are the things that stand up: a layer of a scene, or a person. Each has
 * two texels: [angle round the rim, z, lift, own turn] and [sewn 0..1, pivot x, pivot y, glow].
 */
export const UNITS = `uniform sampler2D units;
vec3 stand(vec2 p,int u,out vec4 A,out vec4 B){A=texelFetch(units,ivec2(u,0),0);B=texelFetch(units,ivec2(u,1),0);vec2 k=rot(A.w)*(p-B.yz)+B.yz;return vec3(k.x,GROUND(A.y)+k.y+A.z,A.y);}
vec3 place(vec3 q,float a){q.xy=rot(spin-a)*q.xy;return tilt*q;}
`;

export const clothVert = `layout(location=0)in vec4 box;layout(location=1)in vec4 tex;layout(location=2)in vec2 who;
out vec3 uv;out vec2 hp;out float g,nt2;flat out float gl0;out vec4 sp;uniform float shade;
void main(){vec2 c=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1));vec2 p=mix(box.xy,box.zw,c);vec4 A,B;vec3 w=stand(p,int(who.x),A,B);
 if(shade>0.)w+=vec3(.05,-.05,-.05);
 uv=vec3(mix(tex.xy,tex.zw,vec2(c.x,c.y)),who.y);hp=vec2(p.x,p.y);g=B.x;gl0=B.w;sp=view(place(w,A.x));gl_Position=sp;}`;
export const clothFrag = `in vec3 uv;in vec2 hp;in float g;flat in float gl0;in vec4 sp;out vec4 o;uniform sampler2DArray art;uniform float shade,artSize;
void main(){vec4 c=texture(art,uv);float a=c.a;float w=max(fwidth(a),.02);float cov=smoothstep(.40-w,.40+w,a);
 /* the cloth follows the needle upwards */
 float e=g*6.6-.5-hp.y-.35*ns(hp*5.);cov*=smoothstep(0.,.25,e);if(cov<.03)discard;
 if(shade>0.){o=vec4(.05,.02,.06,cov*.28);return;}
 vec2 px=vec2(1.6/artSize,0.);float gx=texture(art,uv+vec3(px.xy,0.)).a-texture(art,uv-vec3(px.xy,0.)).a,gy=texture(art,uv+vec3(px.yx,0.)).a-texture(art,uv-vec3(px.yx,0.)).a;
 vec3 N=normalize(vec3(-gx*1.5,gy*1.5,1.));float d=dot(N,normalize(vec3(-.45,.72,.62)));
 vec3 b=c.rgb;b*=1.+(ns(vec2(uv.x*900.,uv.y*60.))+ns(vec2(uv.x*60.,uv.y*900.))-1.)*.14;
 vec3 r=b*mix(.60,1.16,smoothstep(.05,.95,d));
 float lit=smoothstep(.10,.03,distance(c.rgb,vec3(1.,.878,.541)));
 float k=night(sp.xy/sp.w);r=mix(r,r*vec3(.58,.60,.88)+vec3(.02,.02,.07),k*(1.-lit));r+=lit*k*vec3(.30,.18,.04);o=vec4(r,cov*gl0);}`;

/** Stitches on things that stand up. Unsewn, they lie in the ground as running rows. */
export const unitVert = `layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform float shade;
void main(){int u=int(b.w);vec4 A,B;vec3 w=stand(a.xy,u,A,B);float sd=b.z;
 vec2 dr=rot(A.w)*vec2(cos(a.z),sin(a.z));vec3 d=vec3(dr,0.);float alpha=c.a;
 float k=clamp(B.x*2.1-.85*clamp(a.y/4.6,0.,1.)-.25*sd,0.,1.);k=k*k*(3.-2.*k);
 vec3 s,sd3;
 if(b.y>90.){ /* a firework: from its heart outwards */
  s=vec3(B.y,GROUND(A.y)+B.z,A.y);sd3=d;float g=B.x;k=1.-pow(1.-clamp(g*1.25-.12*sd,0.,1.),3.);w.y-=g*g*.35;alpha*=smoothstep(0.,.08,g)*smoothstep(1.,.62,g+.12*sd);
 }else{ /* a row in the ground */
  float ang=b.x/RAD;float z=b.y,rr=sqrt(RAD*RAD-z*z);s=vec3(sin(ang)*rr,cos(ang)*rr,z);sd3=vec3(cos(ang),-sin(ang),0.);
 }
 vec3 p=mix(s,w,k);float arc=sin(3.14159*k);p+=arc*vec3(sin(sd*40.+p.y*2.)*.5,.25+.5*sin(sd*23.),.5+.6*cos(sd*57.));
 d=normalize(mix(sd3,d,k)+arc*vec3(sin(sd*9.+t),cos(sd*7.+t*1.3),0.)*.9+1e-4);
 if(b.y<90.)p+=normalize(vec3(p.xy,0.)+1e-4)*(1.-k)*.03;p.z+=.045*k;
 p=place(p,A.x);d=place(d,A.x);
 /* stitches lift to the hand */
 vec4 q0=view(p);vec2 m=q0.xy/q0.w-mouse;m.x*=res.x/res.y;float near=exp(-dot(m,m)*34.);p.z+=near*.16;d=normalize(d+near*.8*vec3(sin(t*2.+sd*9.),cos(t*2.3+sd*7.),0.));
 lay(p,d,a.w*(1.+arc*.5),.017,vec4(c.rgb,alpha),shade);}`;

/** Stitches worn by the globe itself. */
export const faceVert = `layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform float shade,sewn;
void main(){float th=a.x,ph=a.y;vec3 n=vec3(sin(th)*cos(ph),sin(th)*sin(ph),cos(th)),et=vec3(cos(th)*cos(ph),cos(th)*sin(ph),-sin(th)),ep=vec3(-sin(ph),cos(ph),0.);
 vec3 d=et*cos(a.z)+ep*sin(a.z);n.xy=rot(spin)*n.xy;d.xy=rot(spin)*d.xy;n=tilt*n;d=tilt*d;
 float k=clamp(sewn*1.6-.6*b.z,0.,1.);k=1.-pow(1.-k,3.);vec3 p=n*(RAD+.02+(1.-k)*5.*(.4+b.z));
 vec4 q0=view(p);vec2 m=q0.xy/q0.w-mouse;m.x*=res.x/res.y;float near=exp(-dot(m,m)*30.);p+=n*near*.14;d=normalize(d+near*.8*vec3(sin(t*2.+b.z*9.),cos(t*2.3+b.z*7.),0.)+(1.-k)*vec3(sin(b.z*50.),cos(b.z*40.),0.));
 float face=smoothstep(.02,.16,n.z);lay(p,d,a.w,.0155,vec4(c.rgb,c.a*face*k),shade);}`;

/** Stitches in the sky: rings of thread that travel round the planet, stars, clouds. */
export const skyStitchVert = `layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform float shade,far;
void main(){float ang=a.y+b.x*t-spin*b.y,r=a.x;vec3 p=vec3(sin(ang)*r,cos(ang)*r,-9.);float da=a.z-ang;vec3 d=vec3(cos(da),sin(da),0.);
 vec4 s=view(p);vec2 v=s.xy/s.w;float k=night(v);
 /* kind: 0 running rows, 1 only by night, 2 only by day */
 float al=b.w<.5?mix(.62,.55,k):b.w<1.5?k:1.-k;vec3 cc=b.w<.5?mix(vec3(1.,.97,.88),vec3(.58,.60,.90),k):c.rgb;
 if(b.w>.5&&b.w<1.5)al*=.7+.3*sin(t*1.7+b.z*30.);
 vec2 m=v-mouse;m.x*=res.x/res.y;float near=exp(-dot(m,m)*18.);p.xy+=normalize(m+1e-4)*near*.5;d=normalize(d+near*vec3(sin(t+b.z*9.),cos(t+b.z*7.),0.)*.7);
 lay(p,d,a.w,.036,vec4(cc,al*(b.w<1.5&&b.w>.5?1.6:1.)),shade);}`;
