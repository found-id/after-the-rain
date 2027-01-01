// Pipeline sinematik HDR: opaque → salinan warna+kedalaman → air/transparan → AO → kabut volumetrik → DOF/motion blur → bloom → grading → AA+CAS
import * as T from 'three'
import {G,LAYER,black} from '../core/globals.js'
import {HASH,FOG,UNI} from '../shaders/lib.js'
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const DEPTH='uniform sampler2D tD;uniform mat4 uIP,uCW;uniform vec2 uNF;float lin(float z){float n=uNF.x,f=uNF.y;return n*f/(f-z*(f-n));}vec3 vpos(vec2 u){float z=textureLod(tD,u,0.).r;vec4 p=uIP*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}'
export class Pipeline{
 constructor(renderer,scene,cam,sun){Object.assign(this,{r:renderer,scene,cam,sun});this.o=new T.OrthographicCamera(-1,1,1,-1,0,1);this.qs=new T.Scene;this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.qs.add(this.q);this.prev=new T.Matrix4;this.cfg={ao:1,vol:2,bloom:1,dof:0,motion:0,aa:1,sharp:.4,samples:4,refr:1,shafts:1};this.tmp=new T.Matrix4
  const F=(f,u,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,...o}),v=value=>({value}),dm=this.dm={tD:v(null),uIP:v(new T.Matrix4),uCW:v(new T.Matrix4),uNF:v(new T.Vector2)}
  this.mCopy=F(`varying vec2 v;uniform sampler2D tC;${DEPTH}void main(){vec3 p=vpos(v);gl_FragColor=vec4(textureLod(tC,v,0.).rgb,length(p));}`,{...dm,tC:v(null)})
  this.mAO=F(`varying vec2 v;uniform vec2 px;uniform float uProj;${DEPTH}${HASH}void main(){vec3 p=vpos(v);float d=-p.z;if(d>55.){gl_FragColor=vec4(1.);return;}
   vec3 a=vpos(v+vec2(px.x,0.))-p,b=p-vpos(v-vec2(px.x,0.)),c=vpos(v+vec2(0.,px.y))-p,e=p-vpos(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
   float R=mix(.42,1.1,smoothstep(2.,20.,d)),rs=min(R*uProj/d,.16),an=ign(gl_FragCoord.xy)*6.2832,o=0.;for(int i=0;i<12;i++){float k=(float(i)+.6)/12.,t=float(i)*2.39996+an;vec2 u=v+vec2(cos(t)*px.x/px.y,sin(t))*rs*k*k;vec3 q=vpos(u)-p;float dd=dot(q,q),f=max(1.-dd/(R*R),0.);o+=max(dot(q,n)-.012*d*.12-.004,0.)/sqrt(dd+1e-4)*f*f;}
   gl_FragColor=vec4(pow(clamp(1.-o/12.*2.6,0.,1.),1.15),d,0.,1.);}`,{...dm,px:v(new T.Vector2),uProj:v(1)})
  this.mAOB=F(`varying vec2 v;uniform sampler2D tC;uniform vec2 px;void main(){vec2 c=textureLod(tC,v,0.).rg;float s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 q=textureLod(tC,v+vec2(x,y)*px,0.).rg;float k=exp(-abs(q.g-c.g)*6./(1.+c.g*.12));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`,{tC:v(null),px:v(new T.Vector2)})
  // kabut volumetrik + berkas cahaya: raymarch menembus shadow map
  this.mVol=F(`varying vec2 v;uniform sampler2D tS;uniform mat4 uSM;uniform float uN,uShaft,uMist,uHasS,uFr;${DEPTH}${HASH}${UNI}${FOG}
#include <packing>
   float sh(vec3 p){if(uHasS<.5)return 1.;vec4 c=uSM*vec4(p,1.);if(c.x<.01||c.y<.01||c.x>.99||c.y>.99||c.z>1.)return 1.;vec4 t=textureLod(tS,c.xy,0.);return step(c.z-.003,unpackRGBAToDepth(t));}
   float shd(vec3 p){return sh(p);}
   void main(){vec3 q=vpos(v);vec3 e=(uCW*vec4(q,1.)).xyz-cameraPosition;float L=length(e);vec3 d=e/L;float far=min(L,210.),j=fract(ign(gl_FragCoord.xy)+uFr*.618);vec3 acc=vec3(0.);float tr=1.;float g=pow(max(dot(d,uGlowDir),0.),4.);float pt=0.;vec3 tint=fogTint(d)*uLight;
   for(float i=0.;i<uN;i++){float k=(i+j)/uN,t=k*k*far;vec3 p=cameraPosition+d*t;float dt=max(t-pt,.001);pt=t;float y=max(p.y+.16,0.);
    vec2 w=p.xz*.021-uWind.xy*uTime*.0065;float n=texture2D(uNoise,w+p.y*.03).r*.62+texture2D(uNoise,w*3.3+uTime*.004+p.y*.05).g*.38;
    float lake=smoothstep(3.,-9.,p.z)*exp(-y*.62)*smoothstep(.40,.72,n)*.030+smoothstep(-20.,-70.,p.z)*exp(-y*.17)*smoothstep(.38,.75,n)*.0052;
    float gr=exp(-y*1.5)*smoothstep(.45,.8,n)*.022*uRain+.0006+.0014*uRain*uRain+smoothstep(4.,16.,p.z)*exp(-y*.16)*(.4+n)*.0085;float D=(lake+gr)*uMist;
    float s=t<24.?mix(1.,shd(p),uShaft):1.;vec3 li=tint*(.72+.28*s)+uGlowCol*uLight*s*g*.55*uShaft;float a=exp(-D*dt);acc+=tr*(1.-a)*li;tr*=a;}
   gl_FragColor=vec4(acc,tr);}`,{...dm,...G,tS:v(null),uSM:v(new T.Matrix4),uN:v(12),uShaft:v(1),uMist:v(1),uHasS:v(0),uFr:v(0)})
  this.mComp=F(`varying vec2 v;uniform sampler2D tC,tAO,tV,tF;uniform vec2 px,vpx;uniform float uAO,uVol,uMB,uDOF,uFocus;uniform mat4 uPrev;${DEPTH}${HASH}
   vec4 vol(vec2 u,float z){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 o=(vec2(i%2,i/2)-.5)*1.6;s+=textureLod(tV,u+o*vpx,0.);}return s*.25;}
   vec3 C(vec2 u){return textureLod(tC,u,0.).rgb;}
   void main(){vec3 p=vpos(v);float d=-p.z;vec3 c=C(v);
   if(uMB>0.){vec4 w=uCW*vec4(p,1.),q=uPrev*w;vec2 o=q.xy/q.w*.5+.5;vec2 m=(v-o)*uMB;float l=length(m);m*=min(1.,.035/max(l,1e-5));if(l>px.y){float j=ign(gl_FragCoord.xy)-.5;vec3 s=vec3(0.);for(int i=0;i<8;i++)s+=C(clamp(v+m*((float(i)+.5+j)/8.-.5),0.,1.));c=s/8.;}}
   if(uDOF>0.){float f=textureLod(tF,vec2(.5),0.).r;float coc=clamp(abs(1./f-1./d)*uDOF*.020,0.,.0075);if(coc>px.y*.7){vec3 s=c;float W=1.,an=ign(gl_FragCoord.xy)*6.28;for(int i=0;i<22;i++){float r=sqrt((float(i)+.5)/22.),t=float(i)*2.39996+an;vec2 u=v+vec2(cos(t)*px.x/px.y,sin(t))*r*coc;float dd=lin(textureLod(tD,u,0.).r),cc=clamp(abs(1./f-1./dd)*uDOF*.020,0.,.0075),k=dd<d-.3?smoothstep(0.,.6,cc/coc):1.;vec3 x=C(u);k*=1.+dot(x,vec3(.1));s+=x*k;W+=k;}c=s/W;}}
   float ao=uAO>0.?mix(1.,textureLod(tAO,v,0.).r,uAO*(1.-smoothstep(18.,50.,d))):1.;c*=mix(vec3(1.),vec3(ao)*vec3(1.,1.01,1.)+(1.-ao)*vec3(.03,.04,.035),1.);
   if(uVol>0.){vec4 k=vol(v,d);c=c*k.a+k.rgb;}gl_FragColor=vec4(max(c,0.),1.);}`,{...dm,tC:v(null),tAO:v(null),tV:v(null),tF:v(null),px:v(new T.Vector2),vpx:v(new T.Vector2),uAO:v(1),uVol:v(1),uMB:v(0),uDOF:v(0),uFocus:v(3),uPrev:v(this.prev)})
  this.mFoc=F(`varying vec2 v;uniform sampler2D tF;uniform float k;${DEPTH}void main(){float s=0.;for(int i=0;i<9;i++)s+=1./lin(textureLod(tD,vec2(.5)+(vec2(i%3,i/3)-1.)*.02,0.).r);s=9./s;float o=textureLod(tF,vec2(.5),0.).r;gl_FragColor=vec4(o<=0.?s:mix(o,min(s,80.),k));}`,{...dm,tF:v(null),k:v(.08)})
  this.mDn=F(`varying vec2 v;uniform sampler2D tC;uniform vec2 px;uniform float first;vec3 s(float x,float y){vec3 c=textureLod(tC,v+vec2(x,y)*px,0.).rgb;if(first>.5){c=min(c,vec3(8.));float l=max(c.r,max(c.g,c.b));c*=max(l-.82,0.)/max(l,.001);}return c;}void main(){gl_FragColor=vec4((s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125*1.+(s(0.,0.))*.2+(s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.))*.075,1.);}`,{tC:v(null),px:v(new T.Vector2),first:v(0)})
  this.mUp=F(`varying vec2 v;uniform sampler2D tC;uniform vec2 px;void main(){vec3 c=textureLod(tC,v,0.).rgb*4.;for(int i=0;i<4;i++){float s=i<2?1.:-1.;c+=textureLod(tC,v+(i%2==0?vec2(px.x*s,0.):vec2(0.,px.y*s))*1.5,0.).rgb*2.;}for(int i=0;i<4;i++)c+=textureLod(tC,v+(vec2(i%2,i/2)*2.-1.)*px*1.5,0.).rgb;gl_FragColor=vec4(c/16.,1.);}`,{tC:v(null),px:v(new T.Vector2)},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true})
  this.g={tC:v(null),tB:v(null),tN:G.uNoise,uTime:G.uTime,uRain:G.uRain,asp:v(1),uExp:v(1),uCon:v(1),uSat:v(1),uTemp:v(0),uBloom:v(.5),uGrain:v(.3),uVig:v(.4),uBars:v(0),uLens:v(0),uGrade:v(1)}
  this.mFin=F(`varying vec2 v;uniform sampler2D tC,tB,tN;uniform float uTime,uRain,asp,uExp,uCon,uSat,uTemp,uBloom,uGrain,uVig,uBars,uLens,uGrade;${HASH}
   vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(B*x,0.,1.);}
   vec2 lens(vec2 u){vec2 o=vec2(0.);for(int l=0;l<2;l++){float s=l==0?5.:11.;vec2 p=u*vec2(asp,1.)*s;float cx=floor(p.x);p.y+=uTime*(l==0?.06:.0)*(.3+h11(cx+3.))+h11(cx)*9.;vec2 c=floor(p),f=fract(p)-.5,h=h22(c+float(l)*31.);float per=6.+10.*h.x,a=fract(uTime/per+h.y);vec2 q=f-(h-.5)*.55;float r=(.07+.13*h.x)*smoothstep(0.,.03,a)*smoothstep(1.,.6,a)*step(h21(c+5.),.30*uRain+.05);q.x*=1.15;float dd=length(q);if(dd<r)o+=-q/r*.05*sqrt(max(1.-dd*dd/r/r,0.))*smoothstep(r,r*.72,dd)*(.4+dd/r);}return o;}
   void main(){vec2 u=v;if(uLens>0.)u=clamp(v+lens(v)*uLens,0.,1.);vec3 c=textureLod(tC,u,0.).rgb;vec3 b=textureLod(tB,u,0.).rgb;c+=b*uBloom*.16;
   vec2 q=v-.5;c*=mix(1.,smoothstep(1.05,.22,length(q*vec2(1.,.92))*1.32),uVig);
   c*=uExp;c*=vec3(1.+uTemp*.12,1.,1.-uTemp*.14);
   float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,uSat),0.);
   // grading: bayangan hijau-teal, sorotan perak hangat
   if(uGrade>0.){c*=mix(vec3(1.),mix(vec3(.90,1.02,1.03),vec3(1.025,1.,.965),smoothstep(.02,.9,l)),uGrade);}
   c=pow(max(c,0.)/.18,vec3(uCon))*.18;c=aces(c*1.5);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
   float gr=h21(gl_FragCoord.xy+fract(uTime*7.13)*911.)+h21(gl_FragCoord.xy*1.3+fract(uTime*3.7)*577.)-1.;float L=dot(c,vec3(.33));c+=gr*uGrain*.085*(1.-abs(L*2.-1.)*.55);
   c+=(h21(gl_FragCoord.yx)-.5)/255.;float br=uBars*(1.-asp/2.39)*.5;if(uBars>0.&&asp<2.39&&(v.y<br||v.y>1.-br))c=vec3(0.);gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`,this.g)
  this.mAA=F(`varying vec2 v;uniform sampler2D tC;uniform vec2 px;uniform float uAA,uSharp;
   vec4 S(vec2 u){return textureLod(tC,u,0.);}
   vec3 fx(){vec2 p=px;float M=S(v).a,a=S(v+vec2(-1,-1)*p).a,b=S(v+vec2(1,-1)*p).a,c=S(v+vec2(-1,1)*p).a,d=S(v+vec2(1,1)*p).a,mn=min(M,min(min(a,b),min(c,d))),mx=max(M,max(max(a,b),max(c,d)));if(mx-mn<max(.035,mx*.11))return S(v).rgb;vec2 D=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078),k=1./(min(abs(D.x),abs(D.y))+r);D=clamp(D*k,-8.,8.)*p;vec3 A=.5*(S(v-D*.1667).rgb+S(v+D*.1667).rgb),B=A*.5+.25*(S(v-D*.5).rgb+S(v+D*.5).rgb);float l=dot(B,vec3(.299,.587,.114));return l<mn||l>mx?A:B;}
   void main(){vec3 c=uAA>.5?fx():S(v).rgb;if(uSharp>0.){vec3 a=S(v+vec2(0.,-px.y)).rgb,b=S(v+vec2(-px.x,0.)).rgb,d=S(v+vec2(px.x,0.)).rgb,e=S(v+vec2(0.,px.y)).rgb;vec3 mn=min(c,min(min(a,b),min(d,e))),mx=max(c,max(max(a,b),max(d,e)));vec3 w=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.))*-mix(.02,.19,uSharp);c=clamp((c+(a+b+d+e)*w)/(1.+4.*w),0.,1.);}gl_FragColor=vec4(c,1.);}`,{tC:v(null),px:v(new T.Vector2),uAA:v(1),uSharp:v(.4)})
  this.fi=0;this.w=this.h=0;this.copyScale=.5}
 rt(w,h,o={}){return new T.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o})}
 resize(w,h){w=Math.max(64,w|0);h=Math.max(36,h|0);const key=[w,h,this.cfg.samples,this.copyScale].join();if(key==this.key)return;this.key=key;this.w=w;this.h=h;for(const k of ['main','copy','ao','ao2','vol','comp','ldr'])this[k]?.dispose();this.bl?.forEach(b=>b.dispose())
  const d=new T.DepthTexture(w,h,T.UnsignedIntType);this.main=this.rt(w,h,{depthBuffer:true,depthTexture:d,samples:this.cfg.samples});this.dm.tD.value=d
  this.copy=this.rt(w*this.copyScale,h*this.copyScale);this.ao=this.rt(w/2,h/2);this.ao2=this.rt(w/2,h/2);this.vol=this.rt(w/2,h/2);this.comp=this.rt(w,h);this.ldr=this.rt(w,h,{type:T.UnsignedByteType});this.foc??=[0,1].map(()=>this.rt(1,1,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}))
  this.bl=[];let a=w/2,b=h/2;for(let i=0;i<6&&b>8;i++){this.bl.push(this.rt(a,b));a/=2;b/=2}}
 pass(m,rt,clear=false){this.q.material=m;this.r.setRenderTarget(rt);if(clear)this.r.clear();this.r.render(this.qs,this.o)}
 render(water,mirror,opt){const {r,cam,scene,cfg:c,sun}=this,D=this.dm;r.autoClear=false;cam.updateMatrixWorld()
  D.uIP.value.copy(cam.projectionMatrixInverse);D.uCW.value.copy(cam.matrixWorld);D.uNF.value.set(cam.near,cam.far)
  if(opt.mirror){const t=G.uMirror.value;G.uMirror.value=black;G.uMirrorOn.value=0;G.uA2C.value=0;mirror.render(cam);G.uMirror.value=t;G.uMirrorOn.value=1}
  if(opt.shadow)r.shadowMap.needsUpdate=true
  G.uA2C.value=c.samples>0?1:0
  cam.layers.set(LAYER.WORLD);cam.layers.enable(LAYER.NO_MIRROR);r.setRenderTarget(this.main);r.setClearColor(0,1);r.clear();r.render(scene,cam)
  this.mCopy.uniforms.tC.value=this.main.texture;this.pass(this.mCopy,this.copy)
  water.u.tCopy.value=this.copy.texture;water.u.uRes.value.set(this.w,this.h);cam.layers.set(LAYER.WATER);r.setRenderTarget(this.main);const bg=scene.background;r.render(scene,cam);cam.layers.enable(LAYER.WORLD)
  if(c.ao){const u=this.mAO.uniforms;u.px.value.set(2/this.w,2/this.h);u.uProj.value=.5/Math.tan(cam.fov*Math.PI/360);this.pass(this.mAO,this.ao);this.mAOB.uniforms.tC.value=this.ao.texture;this.mAOB.uniforms.px.value.copy(u.px.value);this.pass(this.mAOB,this.ao2)}
  if(c.vol){const u=this.mVol.uniforms;u.tS.value=sun.shadow.map?.texture||null;u.uHasS.value=sun.castShadow&&sun.shadow.map?1:0;u.uSM.value.copy(sun.shadow.matrix);u.uN.value=[0,8,13,20][c.vol];u.uShaft.value=c.shafts;u.uFr.value=0;this.pass(this.mVol,this.vol)}
  if(c.dof){this.fi^=1;const u=this.mFoc.uniforms;u.tF.value=this.foc[this.fi^1].texture;this.pass(this.mFoc,this.foc[this.fi]);this.mComp.uniforms.tF.value=this.foc[this.fi].texture}
  {const u=this.mComp.uniforms;u.tC.value=this.main.texture;u.tAO.value=this.ao2.texture;u.tV.value=this.vol.texture;u.px.value.set(1/this.w,1/this.h);u.vpx.value.set(2/this.w,2/this.h);u.uAO.value=c.ao;u.uVol.value=c.vol?1:0;u.uMB.value=c.motion;u.uDOF.value=c.dof;this.pass(this.mComp,this.comp)}
  this.prev.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  if(this.g.uBloom.value>0){let s=this.comp;this.bl.forEach((b,i)=>{const u=this.mDn.uniforms;u.tC.value=s.texture;u.px.value.set(1/s.width,1/s.height);u.first.value=i==0?1:0;this.pass(this.mDn,b);s=b});for(let i=this.bl.length-1;i>0;i--){const u=this.mUp.uniforms;u.tC.value=this.bl[i].texture;u.px.value.set(1/this.bl[i].width,1/this.bl[i].height);this.pass(this.mUp,this.bl[i-1])}}
  this.g.tC.value=this.comp.texture;this.g.tB.value=this.bl[0].texture;this.g.asp.value=this.w/this.h;this.pass(this.mFin,this.ldr)
  const u=this.mAA.uniforms;u.tC.value=this.ldr.texture;u.px.value.set(1/this.w,1/this.h);u.uAA.value=c.aa;u.uSharp.value=c.sharp;this.pass(this.mAA,null);r.autoClear=true}}
