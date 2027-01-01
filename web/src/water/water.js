import * as T from 'three'
import {G,LAYER} from '../core/globals.js'
import {UNI,FOG,HASH,WIND,MIRROR} from '../shaders/lib.js'
import {settle} from '../core/assets.js'
import {REG} from '../terrain/terrain.js'
import {WATER_Y} from '../terrain/world.js'
const quadV='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
export async function makeRipples(renderer){const half={type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:8},o=new T.OrthographicCamera(-1,1,1,-1,0,1)
 // (1) kemiringan gelombang angin: 44 gelombang periodik, varian di kanal A untuk kekasaran jarak jauh
 const wave=new T.WebGLRenderTarget(512,512,half),ws=new T.Scene;ws.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:quadV,fragmentShader:`varying vec2 v;${HASH}void main(){vec3 s=vec3(0.);for(int i=0;i<44;i++){vec3 h=h31(float(i)+3.);float m=2.+22.*pow(float(i)/44.,1.35),a=(h.x-.5)*2.7;vec2 k=floor(vec2(cos(a),sin(a))*m+.5);if(dot(k,k)<1.)k=vec2(2.,1.);float l=length(k),A=pow(l,-1.15),p=6.2831853*(dot(k,v)+h.y);
  s.xy+=k/l*A*cos(p)*(1.+.35*sin(p));s.z+=A*sin(p)/l;}s.xy*=.36;gl_FragColor=vec4(s,dot(s.xy,s.xy));}`})))
 await settle(renderer,()=>{renderer.setRenderTarget(wave);renderer.render(ws,o);renderer.setRenderTarget(null)});G.uWave.value=wave.texture
 // (2) cincin tetes hujan: tiap tetes sebuah paket gelombang; aditif = saling berinterferensi seperti air sungguhan
 let size=512,rt=new T.WebGLRenderTarget(size,size,half);const N=420,g=new T.InstancedBufferGeometry,q=new T.PlaneGeometry(2,2);g.index=q.index;g.attributes.position=q.attributes.position;g.instanceCount=N*4
 const u={uTime:G.uTime,uA:{value:1}},m=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,uniforms:u,
  vertexShader:`uniform float uTime;varying vec2 p;varying float t,amp;${HASH}void main(){float id=floor(float(gl_InstanceID)/4.),c=mod(float(gl_InstanceID),4.),L=.85+.7*h11(id*1.7);float x=uTime/L+h11(id+9.)*17.;t=fract(x);float cy=floor(x);vec2 o=h22(vec2(id*1.31+mod(cy,911.),mod(cy,577.)*.77+id));amp=.45+.9*pow(h11(id*3.1+mod(cy,331.)),3.);float R=.13;p=position.xy*R;
   vec2 s=vec2(mod(c,2.),floor(c/2.));vec2 q=o+s*vec2(o.x>.5?-1.:1.,o.y>.5?-1.:1.);gl_Position=vec4((q+p)*2.-1.,0.,1.);}`,
  fragmentShader:`varying vec2 p;varying float t,amp;void main(){float r=length(p)+1e-5,f=.008+.108*pow(t,.86),w=.0085+.016*t,x=(r-f)/w,e=exp(-x*x)*amp*pow(1.-t,1.6);float K=mix(520.,300.,t),h=cos((r-f)*K);
   // turunan tinggi terhadap jari-jari
   float s=e*(-h*2.*x/w/K*.55-sin((r-f)*K))*.62*smoothstep(.13,.115,r);float c=exp(-r*r/.00007)*exp(-t*22.)*1.4;vec2 d=p/r;s-=c*smoothstep(0.,.006,r);gl_FragColor=vec4(d*s,e*h*.1+c,s*s);}`}),mesh=new T.Mesh(g,m),sc=new T.Scene;mesh.frustumCulled=false;sc.add(mesh);G.uRipple.value=rt.texture
 return{setSize(s){if(s!=size){size=s;rt.setSize(s,s)}},density:1,update(){const n=Math.floor(N*Math.min(1,this.density*(.25+.75*Math.min(1,G.uRain.value)))*(G.uRain.value>.01?1:0));g.instanceCount=n*4;renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();if(n)renderer.render(sc,o);renderer.setRenderTarget(null)}}}
// ---------- cermin planar ----------
export function makeMirror(renderer,scene){let rt=null;const cam=new T.PerspectiveCamera,nrm=new T.Vector3(0,1,0),plane=new T.Plane,cp=new T.Vector4,q=new T.Vector4,p=new T.Vector3,d=new T.Vector3,up=new T.Vector3,rot=new T.Matrix4
 cam.layers.set(LAYER.WORLD);cam.layers.enable(LAYER.MIRROR_ONLY)
 return{size:0,setSize(w,asp){const h=Math.max(16,Math.round(w/asp));if(rt&&rt.width==w&&rt.height==h)return;rt?.dispose();rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,samples:0});G.uMirror.value=rt.texture;this.size=w},
 render(main){p.setFromMatrixPosition(main.matrixWorld);rot.extractRotation(main.matrixWorld);d.set(0,0,-1).applyMatrix4(rot);up.set(0,1,0).applyMatrix4(rot);
  cam.position.set(p.x,2*WATER_Y-p.y,p.z);d.y=-d.y;up.y=-up.y;cam.up.copy(up);cam.lookAt(p.set(cam.position.x+d.x,cam.position.y+d.y,cam.position.z+d.z));cam.fov=Math.min(140,main.fov*1.1);cam.aspect=main.aspect;cam.near=main.near;cam.far=main.far;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  G.uMirrorVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  // bidang potong miring tepat di permukaan air
  plane.setFromNormalAndCoplanarPoint(nrm,p.set(0,WATER_Y-.02,0));plane.applyMatrix4(cam.matrixWorldInverse);cp.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);const m=cam.projectionMatrix,e=m.elements;q.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;cam.projectionMatrixInverse.copy(m).invert()
  renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(null)},get texture(){return rt.texture}}}
// ---------- permukaan danau ----------
export function makeWater(scene){const u={...G,tCopy:{value:null},uRes:{value:new T.Vector2(1,1)},uRefr:{value:1},uClear:{value:1},uWaveAmt:{value:1},uRainAmt:{value:1},uQ:{value:2},uTint:{value:new T.Color(.030,.082,.076)}}
 const g=new T.PlaneGeometry(1800,1000,1,1);g.rotateX(-Math.PI/2);g.translate(0,WATER_Y,-470)
 const m=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`varying vec3 w;uniform sampler2D tCopy,uHeight;uniform vec2 uRes;uniform float uRefr,uClear,uWaveAmt,uRainAmt,uQ;uniform vec3 uTint;${UNI}${HASH}${FOG}${WIND}${MIRROR}${REG}
 vec3 slopeVar(vec2 uv,float a,vec2 r){vec4 t=texture2D(uWave,uv);vec2 s=vec2(t.x*r.x-t.y*r.y,t.x*r.y+t.y*r.x)*a;return vec3(s,a*a*max(t.w-dot(t.xy,t.xy),0.));}
 vec3 skyFallback(vec3 R){vec3 c=fogTint(R);return mix(c,vec3(.62,.69,.70),smoothstep(.05,.6,R.y))*uLight;}
 void main(){vec3 Vd=cameraPosition-w;float d=length(Vd);vec3 V=Vd/d;vec2 p=w.xz;float t=uTime;
 // --- lapisan gerak mandiri ---
 vec2 wd=normalize(uWind.xy);float ws=uWind.z;
 // jejak angin: petak tenang dan petak beriak yang merayap perlahan
 float cat=smoothstep(.34,.72,texture2D(uNoise,p*vec2(.0052,.0115)-wd*t*.0031).r*.6+texture2D(uNoise,p*vec2(.017,.031)+t*.0013).g*.4);
 float amp=uWaveAmt*(.35+.85*ws)*mix(.38,1.25,cat);
 vec3 s=slopeVar(p/38.+t*vec2(.0016,.0023),.030*amp,vec2(1.,0.));                              // 1 ayunan besar sangat lambat
 s+=slopeVar(vec2(dot(p,wd),dot(p,vec2(-wd.y,wd.x))*.62)/9.5-vec2(t*.021,0.),.043*amp,wd);       // 2 riak searah angin
 s+=slopeVar(p.yx/3.1+t*vec2(.031,-.024),.036*amp,vec2(0.,1.));                                 // 3 gangguan halus
 if(d<60.)s+=slopeVar(p/1.07-t*vec2(.043,.051),.022*amp,vec2(.8,.6))*(1.-smoothstep(30.,60.,d));
 vec2 ht=(p-REG.xy)*REG.zw;float bed=(ht.x>0.&&ht.y>0.&&ht.x<1.&&ht.y<1.)?texture2D(uHeight,ht).r:-9.,shallow=smoothstep(-.75,-.17,bed);
 float lap=0.;if(shallow>0.){float e=bed*26.+t*1.15+texture2D(uNoise,p*.21).r*5.;lap=shallow*.045*uWaveAmt;s.xy+=vec2(cos(e)*.35,cos(e))*lap;}   // 7 kecipak di tepi
 // 4-6 cincin tetes hujan pada tiga skala putaran, saling bertumpuk
 float rn=uRain*uRainAmt;vec4 r1=texture2D(uRipple,p*.385),r2=texture2D(uRipple,vec2(p.y,-p.x)*.271+.37),r3=uQ>1.5?texture2D(uRipple,(p*.8+p.yx*vec2(-.6,.6))*.62+.71):vec4(0.);
 vec2 rs=r1.xy+r2.yx*vec2(-1.,1.)*1.1+r3.xy*.65;float rv=max(r1.w-dot(r1.xy,r1.xy),0.)+max(r2.w-dot(r2.xy,r2.xy),0.)+max(r3.w-dot(r3.xy,r3.xy),0.)*.4;
 s.xy+=rs*rn*.62;float var=s.z+rv*rn*rn*.05+rn*.00022;
 vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(N,V),.0),cs=max(V.y,.004);
 // --- refleksi: sebaran vertikal mengikuti varian kemiringan ---
 float sg=sqrt(var)*mix(1.7,.55,clamp(uMirrorSharp*.5,0.,1.));vec3 R0=reflect(-V,N);vec2 vh=normalize(V.xz);float D=5.+d*.75;vec3 ref=vec3(0.);float tw=0.,j=ign(gl_FragCoord.xy)-.5;
 int n=uQ<.5?1:uQ<1.5?3:uQ<2.5?5:7;float lod=log2(1.+sg*uRes.y*.16)*.9;
 for(int i=0;i<7;i++){if(i>=n)break;float o=n==1?0.:((float(i)+.5+j*.9)/float(n)-.5)*2.;vec3 Ni=normalize(N+vec3(vh.x,0.,vh.y)*o*sg*1.15);vec3 R=reflect(-V,Ni);R.y=abs(R.y)+.002;R=normalize(R);float wt=exp(-o*o*1.1);vec4 c=mirrorAt(w,R,D,lod);vec3 f=skyFallback(R);ref+=mix(f,c.rgb,c.a*uMirrorOn)*wt;tw+=wt;}ref/=tw;
 // pantulan memudar di kejauhan karena riak sub-piksel, bukan dipotong mendadak
 float F=.02+.98*pow(1.-mix(cs,max(nv,cs*.5),.6),5.);F=mix(F,F*.72+.05,smoothstep(0.,.02,var));
 float Fi=1.-pow(1.-clamp(F*1.14+.085,0.,1.),max(uMirrorI,0.)*1.5);if(uMirrorI<.001)Fi=0.;
 // --- bawah permukaan: refraksi + serapan ---
 vec2 sc=gl_FragCoord.xy/uRes;float z0=texture2D(tCopy,sc).a;vec3 body=uTint*(1.35+.9*uLight)*mix(vec3(1.),vec3(1.25,1.12,1.),shallow*.5);vec3 under=body;float edge=1.;
 if(d<70.&&uRefr>0.){vec2 o=s.xy*vec2(1.,.7)*.16*clamp((z0-d)*1.4,0.,1.)*uRefr;vec4 c=texture2D(tCopy,clamp(sc+o,.001,.999));if(c.a<d-.02)c=texture2D(tCopy,sc);float th=max(c.a-d,0.);
  vec3 ab=exp(-th*vec3(1.35,.58,.66)*(1.15/max(uClear,.05)));float vert=max(z0-d,0.)*cs;edge=smoothstep(0.,.03+.02*lap*20.,vert);
  under=c.rgb*ab*vec3(.86,.97,.93)+body*(1.-ab.g*.92);under=mix(c.rgb*.8,under,edge);}
 vec3 col=mix(under,ref*vec3(.955,1.,.985),Fi*mix(.25,1.,edge));
 // kilau langit pada lereng cincin yang menghadap cahaya
 float gl=max(dot(R0,uGlowDir),0.);col+=uGlowCol*(pow(gl,90.)*.35+pow(gl,16.)*.05)*uLight*F*min(uMirrorI,1.5)*edge;
 float sp=dot(rs,normalize(uGlowDir.xz))*rn*(1.-smoothstep(6.,26.,d));col*=1.+clamp(sp*.55,-.28,.5);
 gl_FragColor=vec4(applyFog(max(col,vec3(0.)),w),1.);}`})
 const mesh=new T.Mesh(g,m);mesh.layers.set(LAYER.WATER);mesh.renderOrder=-5;mesh.frustumCulled=false;scene.add(mesh);return{mesh,u}}
