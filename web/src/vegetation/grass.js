// Rumput per helai di GPU: petak-petak instanced memakai peta tinggi & kepadatan, LOD tanpa popping.
import * as T from 'three'
import {G,LAYER} from '../core/globals.js'
import {patch} from '../shaders/patch.js'
import {REG} from '../terrain/terrain.js'
import {RNG} from '../utils/util.js'
import {REGION,masks} from '../terrain/world.js'
const SIZE=4
function blade(segs,n,seed){const r=RNG(seed),g=new T.InstancedBufferGeometry,p=[],idx=[];for(let i=0;i<=segs;i++){const t=i/segs;if(i==segs)p.push(0,t,0);else p.push(-1,t,0,1,t,0)}
 for(let i=0;i<segs;i++){const a=i*2;if(i==segs-1)idx.push(a,a+1,a+2);else idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);const A=new Float32Array(n*4);
 // helai tumbuh berumpun, bukan tersebar rata
 let cx=0,cz=0,cr=0,left=0;for(let i=0;i<n;i++){if(!left--){cx=r()*SIZE;cz=r()*SIZE;cr=r();left=Math.floor(r(5,16))}const a=r()*6.283,d=Math.sqrt(r())*.13;A.set([(cx+Math.cos(a)*d+SIZE)%SIZE,(cz+Math.sin(a)*d+SIZE)%SIZE,a+r(-.8,.8),cr*.6+r()*.4],i*4)}
 // urutan acak → memotong instanceCount = mengurangi kepadatan merata
 for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));for(let k=0;k<4;k++){const t=A[i*4+k];A[i*4+k]=A[j*4+k];A[j*4+k]=t}}
 g.setAttribute('aB',new T.InstancedBufferAttribute(A,4));g.instanceCount=n;g.boundingSphere=new T.Sphere(new T.Vector3(SIZE/2,.3,SIZE/2),SIZE);return g}
export function makeGrass(scene){const N=[7600,3600,1300],U={uH:{value:1},uFar:{value:26},uDens:{value:1},uHeight:G.uHeight,uMask:G.uMask,uTrail:G.uTrail}
 const mk=lod=>patch(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.5}),{grass:1,trans:.85,wetDark:.8,wetRough:.2,wetAmt:.75,side:.8,uniforms:{...U,uWide:{value:[1,1.7,3.2][lod]},uLod:{value:lod}},
  vPars:`attribute vec4 aB;uniform sampler2D uHeight,uMask;uniform float uH,uFar,uWide,uDens;uniform vec4 uTrail[6];varying vec4 vB;varying float vK;${REG}`,
  vBegin:`vec3 bw;{vec2 o=(modelMatrix*vec4(0.,0.,0.,1.)).xz,q=o+aB.xy;vec2 uvT=(q-REG.xy)*REG.zw;vec4 k=texture2D(uMask,uvT);float hy=texture2D(uHeight,uvT).r,dC=distance(vec3(q.x,hy,q.y),cameraPosition);
   float rnd=h21(q*7.31+aB.zw),sp=h21(floor(q*.9)+3.),keep=k.w*(1.15-rnd*.75);
   // spesies: rumput halus pendek, rumput danau panjang, helai lebar
   float kind=step(.62,sp)+step(.88,sp);float len=mix(mix(.05,.24,aB.w),mix(.16,.5,aB.w),step(.5,kind));len=mix(len,mix(.12,.34,aB.w),step(1.5,kind));
   float reed=step(q.y,-90.);len*=mix(.55,1.18,smoothstep(.1,.8,k.w))*(.8+.45*k.z)*uH;len=clamp(len,.03,.65);
   float fadeD=smoothstep(uFar,uFar*.72,dC+rnd*uFar*.16);len*=smoothstep(.16,.34,keep)*fadeD;
   float t=position.y,wd=mix(.0026,.0042,step(.5,kind));wd=mix(wd,.0075,step(1.5,kind))*uWide*(1.+smoothstep(4.,18.,dC)*1.2);
   float g=gust(q)*uWind.z*uAnim,tb=texture2D(uNoise,q*.16+uTime*.03*uWind.xy).g-.5;
   vec2 dir=vec2(cos(aB.z),sin(aB.z)),bend=dir*(.28+.5*rnd)+uWind.xy*(g*.62+.05)+vec2(tb,-tb)*.5*g+uWind.xy*sin(uTime*(2.1+rnd)+q.x*1.7+q.y*1.3)*.07*uAnim*(.3+g);
   // tetes hujan mengetuk helai
   float hc=fract(uTime*(.21+.13*rnd)+rnd*9.),tap=exp(-hc*16.)*uRain*uAnim*(.6+.4*sin(hc*70.));bend+=dir*(tap*.55+uRain*.12);
   // terinjak pemain
   float press=0.;for(int i=0;i<6;i++){vec2 v=q-uTrail[i].xy;float w=uTrail[i].z*smoothstep(.52,.06,length(v))*uInteract;bend+=normalize(v+1e-3)*w*1.5;press=max(press,w);}
   len*=1.-press*.35;float b2=clamp(length(bend),.02,1.5);vec2 bd=bend/max(length(bend),1e-3);float an=b2*t;
   vec2 perp=normalize(vec2(-dir.y,dir.x)),toC=normalize(cameraPosition.xz-q),fc=vec2(-toC.y,toC.x);perp=normalize(perp+fc*(dot(perp,fc)<0.?-.6:.6));
   float taper=1.-pow(t,1.7);vec3 c=vec3(q.x,hy-.01,q.y);c.xz+=bd*len*(1.-cos(an))/b2;c.y+=len*sin(an)/b2;
   c.xz+=perp*position.x*wd*taper;bw=c;vB=vec4(t,rnd,kind,sp);vK=k.z;
   vec3 tg=normalize(vec3(bd.x*sin(an),cos(an),bd.y*sin(an))),sd=vec3(perp.x,0.,perp.y);vec3 nn=normalize(cross(sd,tg)+sd*position.x*.55+vec3(0.,.55,0.));vNormal=normalize((viewMatrix*vec4(nn,0.)).xyz);transformedNormal=vNormal;}`,
  vWorld:'wPos=vec4(bw,1.);',fPars:'varying vec4 vB;varying float vK;',
  fColor:`{float t=vB.x;vec3 a=vec3(.020,.032,.010),b=mix(vec3(.105,.175,.034),vec3(.165,.205,.055),vB.y);b=mix(b,vec3(.075,.15,.045),step(.5,vB.z)*.8);b=mix(b,vec3(.10,.19,.035),step(1.5,vB.z));
   float dry=step(.93,fract(vB.y*17.));b=mix(b,vec3(.27,.21,.09),dry*.8);diffuseColor.rgb=mix(a,b,smoothstep(0.,.75,t))*(.8+.4*fract(vB.y*31.));}`,
  // embun: titik berkilau di helai dekat kamera
  fSurface:`{float d=distance(vWP,cameraPosition);float dew=step(.86,h21(floor(vec2(vB.x*14.,vB.y*97.))))*(1.-smoothstep(1.5,4.5,d))*uWet;roughnessFactor=mix(mix(.62,.4,vB.x),.05,dew);diffuseColor.rgb+=dew*.05;occ=mix(.25,1.,smoothstep(0.,.55,vB.x));}`})
 const chunks=[],geos=[blade(6,N[0],1),blade(3,N[1],2),blade(2,N[2],3)],mats=[mk(0),mk(1),mk(2)],group=new T.Group;scene.add(group)
 for(let x=REGION.x+8;x<REGION.x+REGION.w-8;x+=SIZE)for(let z=REGION.z+4;z<REGION.z+REGION.h-10;z+=SIZE){let s=0;for(let i=0;i<49;i++)s+=masks(x+(i%7+.5)/7*SIZE,z+(Math.floor(i/7)+.5)/7*SIZE).g;s/=49;if(s<.02)continue
  const lods=geos.map((g,k)=>{const gg=new T.InstancedBufferGeometry;gg.index=g.index;gg.attributes=g.attributes;gg.boundingSphere=g.boundingSphere;gg.instanceCount=N[k];const m=new T.Mesh(gg,mats[k]);m.position.set(x,0,z);m.layers.set(LAYER.NO_MIRROR);m.receiveShadow=true;m.visible=false;m.matrixAutoUpdate=false;m.updateMatrix();group.add(m);return m});chunks.push({x:x+SIZE/2,z:z+SIZE/2,lods})}
 const o={dens:1,far:26,anim:1};return{U,chunks,group,o,update(p){U.uFar.value=o.far;for(const c of chunks){const d=Math.max(0,Math.hypot(c.x-p.x,c.z-p.z)-SIZE*.6),k=d<5?0:d<13?1:2,on=o.dens>0&&d<o.far;c.lods.forEach((m,i)=>{m.visible=on&&i==k;if(m.visible)m.geometry.instanceCount=Math.floor(N[i]*Math.min(1,o.dens))})}}}}
