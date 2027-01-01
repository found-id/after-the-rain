import * as T from 'three'
import {breathe} from '../core/assets.js'
import {G,LAYER} from '../core/globals.js'
import {patch} from '../shaders/patch.js'
import {fixNormal} from '../terrain/terrain.js'
import {RNG,noise3,Builder,sst,lerp} from '../utils/util.js'
import {TREE,height} from '../terrain/world.js'
const V=(x,y,z)=>new T.Vector3(x,y,z)
export const OAK=[[.0459,.543,.2627,.9658],[.3379,.5732,.5947,.9531],[.6592,.5752,.9346,.9404],[.0361,.0557,.3184,.4404],[.6895,.0557,.9189,.4326],[.3818,.0654,.626,.4287]]
export const BEECH=[[.3906,.6777,.6104,.9961],[.0469,.6729,.29,.9932],[.7197,.6768,.9492,.9932],[.7188,.3389,.9424,.6602],[.0527,.3447,.2793,.6553],[.3828,.0088,.6152,.3252]]
// ---------- daun ----------
// Satu rumpun ranting: daun-daun individual melipat di tulang tengah dan melengkung, bukan kartu datar.
export function cluster(rects,seed,{leaves=17,size=.105,len=.42,rows=2,stem=true,fan=1}={}){const r=RNG(seed),B=new Builder
 if(stem)for(let k=0;k<3;k++){const a=k*2.094,b=a+2.094;const m=(t,q)=>V(Math.cos(q)*.0035*(1-t*.6)+.02*Math.sin(t*5),t*len,Math.sin(q)*.0035*(1-t*.6));const n=V(Math.cos(a+1),0,Math.sin(a+1));const i=[B.v(m(0,a),n,.002,.002,[.3,.22,.14]),B.v(m(0,b),n,.002,.002,[.3,.22,.14]),B.v(m(1,b),n,.002,.002,[.3,.22,.14]),B.v(m(1,a),n,.002,.002,[.3,.22,.14])];B.f(i[0],i[1],i[2],i[0],i[2],i[3])}
 for(let q=0;q<leaves;q++){const t=q<5?r(.86,1):.12+.85*q/leaves,az=q*2.4+r(-.4,.4),out=lerp(1.25,.45,t)*fan+r(-.25,.25),rc=r.pick(rects),asp=(rc[2]-rc[0])/(rc[3]-rc[1]),s=size*r(.62,1.2)*(1.1-t*.25),o=V(.02*Math.sin(t*5),t*len,0);
  const d=V(Math.cos(az)*Math.sin(out),Math.cos(out),Math.sin(az)*Math.sin(out)).normalize(),side=V(0,1,0).cross(d).normalize().applyAxisAngle(d,r(-.7,.7)),nn=d.clone().cross(side).normalize();if(nn.y<0){nn.negate();side.negate()}
  o.addScaledVector(d,.012);const fold=r(.12,.42),curl=r(-.25,.55),tint=r(.66,1.22),hue=r(-.1,.1),col=[tint*(1+hue),tint,tint*(1-hue*1.5)],ids=[];
  for(let j=0;j<=rows;j++)for(let i=-1;i<=1;i++){const u=j/rows,w=i*asp*.5*s,p=o.clone().addScaledVector(d,u*s).addScaledVector(side,w).addScaledVector(nn,Math.abs(w)*fold-curl*u*u*s*.5),n=nn.clone().addScaledVector(side,-i*fold).addScaledVector(d,curl*u*.8).normalize();
   ids.push(B.v(p,n,lerp(rc[0],rc[2],(i+1)/2),lerp(rc[1],rc[3],u),col,u+Math.floor(r()*0)+.0))}
  for(let j=0;j<rows;j++)for(let i=0;i<2;i++){const a=ids[j*3+i],b=ids[j*3+i+1],c=ids[j*3+i+3],e=ids[j*3+i+4];B.f(a,b,c,b,e,c)}}
 return B.build('aTip')}
export function leafMat(map,o={}){return patch(new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.55,alphaTest:.42,color:o.color??0x9db26a}),{a2c:true,trans:o.trans??.62,wetDark:.84,wetRough:o.wetRough??.42,wetAmt:o.wetAmt??.5,side:.7,ao:o.ao??1,uniforms:{uRoot:{value:o.root||V(0,-50,0)}},
 vPars:'attribute float aTip;uniform vec3 uRoot;',
 vWorld:`{vec3 ip=vec3(0.);
#ifdef USE_INSTANCING
 ip=instanceMatrix[3].xyz;
#endif
 float ph=dot(ip,vec3(3.1,5.7,4.3))+float(gl_VertexID/9)*1.7,gs=gust(ip.xz)*uWind.z*uAnim;
 ${o.root?'wPos.xyz+=treeSway(wPos.xyz,uRoot);':'wPos.xz+=uWind.xy*gs*.012*max(wPos.y-1.,0.)*sin(uTime*.8+modelMatrix[3].x+ip.x*.3);'}
 // getar daun + hentakan saat tertimpa tetes
 float hit=fract(uTime*(.16+.1*fract(ph*.7))+ph*.37),tap=exp(-hit*22.)*sin(hit*95.)*uRain*uAnim;
 wPos.y+=aTip*(sin(uTime*(2.6+fract(ph)*3.)+ph)*.0085*(.25+gs*1.8)-tap*.028);wPos.x+=aTip*cos(uTime*3.1+ph*1.3)*.006*gs;}`,
 fColor:o.fColor||'',fSurface:o.fSurface||`{float l=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.86);}`})}
// ---------- batang & dahan ----------
const seg=(p,l)=>{ // jarak ke rangkaian kerucut
 let m=1e9;for(let i=0;i<l.n;i++){const ax=l.x[i],ay=l.y[i],az=l.z[i],bx=l.x[i+1]-ax,by=l.y[i+1]-ay,bz=l.z[i+1]-az,px=p.x-ax,py=p.y-ay,pz=p.z-az,h=Math.max(0,Math.min(1,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz))),dx=px-bx*h,dy=py-by*h,dz=pz-bz*h,d=Math.sqrt(dx*dx+dy*dy+dz*dz)-(l.r[i]+(l.r[i+1]-l.r[i])*h);if(d<m)m=d}return m}
function limb(points,r0,r1,pow=1){const c=new T.CatmullRomCurve3(points,false,'centripetal'),n=Math.max(5,points.length*3),l={c,n,x:[],y:[],z:[],r:[],r0,r1,pow,len:c.getLength()};for(let i=0;i<=n;i++){const p=c.getPointAt(i/n);l.x.push(p.x);l.y.push(p.y);l.z.push(p.z);l.r.push(r1+(r0-r1)*Math.pow(1-i/n,pow))}return l}
const radius=(l,t)=>l.r1+(l.r0-l.r1)*Math.pow(1-t,l.pow)
function tube(B,l,rad,rings,{sdf,gnarl=.1,uvk=1,cap=true}={}){const fr=l.c.computeFrenetFrames(rings,false),base=B.count,q=V(0,0,0),U=Math.max(1,Math.round(6.283*l.r0*1.05*uvk));let L=0,prev=null
 for(let i=0;i<=rings;i++){const t=i/rings,c=l.c.getPointAt(t),R=radius(l,t),N=fr.normals[i],M=fr.binormals[i];if(prev)L+=c.distanceTo(prev);prev=c
  for(let j=0;j<=rad;j++){const a=(j%rad)/rad*6.28318,dx=N.x*Math.cos(a)+M.x*Math.sin(a),dy=N.y*Math.cos(a)+M.y*Math.sin(a),dz=N.z*Math.cos(a)+M.z*Math.sin(a);let d=R*(1+gnarl*(noise3(c.x*3.1+dx*1.2,c.y*2.3+dy*1.2,c.z*3.1+dz*1.2)-.5)*2),n=V(dx,dy,dz)
   if(sdf){let s=R*.35;for(let k=0;k<9;k++){q.set(c.x+dx*s,c.y+dy*s,c.z+dz*s);const e=sdf(q);if(Math.abs(e)<.003)break;s=Math.min(s-e*.85,R*1.75);if(s<0){s=.01;break}}d=s;q.set(c.x+dx*s,c.y+dy*s,c.z+dz*s);const h=.018,f0=sdf(q);n.set(sdf(q.clone().add(V(h,0,0)))-f0,sdf(q.clone().add(V(0,h,0)))-f0,sdf(q.clone().add(V(0,0,h)))-f0).normalize()}
   B.v(V(c.x+dx*d,c.y+dy*d,c.z+dz*d),n,j/rad*U,L/1.05*uvk*(U/(6.283*l.r0*1.05*uvk)),1)}}
 for(let i=0;i<rings;i++)for(let j=0;j<rad;j++){const a=base+i*(rad+1)+j,b=a+rad+1;B.f(a,a+1,b,a+1,b+1,b)}}
const UP=V(0,1,0)
// dahan berkelok alami: jalan acak yang membelok, terkulai oleh berat, ujungnya mencari cahaya
function wander(p,d,len,r,{gn=.42,droop=.1,lift=.12,steps=5}={}){const pts=[p.clone()];let q=p.clone(),v=d.clone().normalize();for(let i=0;i<steps;i++){const t=i/steps;v.add(V(r(-gn,gn),r(-gn,gn)*.8-droop*(1-t)+lift*t*t*2,r(-gn,gn))).normalize();q=q.clone().addScaledVector(v,len/steps);pts.push(q)}return pts}
export function barkMat(S,root,o={}){return fixNormal(patch(new T.MeshStandardMaterial({map:S.c,normalMap:S.n,roughness:.9,color:o.color??new T.Color(.62,.56,.47),normalScale:new T.Vector2(1.7,1.7)}),{wetDark:.5,wetRough:.36,wetAmt:.62,side:.75,uniforms:{uRoot:{value:root}},vPars:'uniform vec3 uRoot;',vWorld:'wPos.xyz+=treeSway(wPos.xyz,uRoot);',fPars:'uniform vec3 uRoot;',
 fColor:`float hgt=diffuseColor.a;diffuseColor.a=1.;`,
 fSurface:`{float n=texture2D(uNoise,vWP.xz*.8+vWP.y*.27).g,m=texture2D(uNoise,vWP.xy*2.6+vWP.z*1.7).r,f=texture2D(uNoise,vWP.xz*13.+vWP.y*9.).g;
 vec2 rd=normalize(vWP.xz-uRoot.xz+1e-4);float low=1.-smoothstep(.2,3.4,vWP.y-uRoot.y);
 // lumut: sisi atas dahan, sisi teduh batang, sela kulit kayu
 float ms=smoothstep(.5,.78,n*.62+m*.25+wN.y*.36+low*.12+dot(rd,normalize(vec2(.65,.75)))*.08*low+(.5-hgt)*.2);
 vec3 mc=mix(vec3(.028,.046,.008),vec3(.115,.155,.026),f*.75+wN.y*.2);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,.7);
 diffuseColor.rgb*=.62+.62*smoothstep(.15,.75,hgt);diffuseColor.rgb=mix(diffuseColor.rgb,mc,ms*.9);roughnessFactor=mix(.62+.3*(1.-hgt),.97,ms);
 wN=normalize(wN+(vec3(f,m,n)-.5)*.75*ms);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
 // aliran air tipis di batang
 float run=smoothstep(.6,.75,texture2D(uNoise,vec2(atan(rd.y,rd.x)*1.1,vWP.y*.09-uTime*.015*uRain)).g)*uWet*(1.-ms);roughnessFactor=mix(roughnessFactor,.14,run*.6);diffuseColor.rgb*=1.-run*.3;
 occ=mix(.42,1.,smoothstep(.05,.55,hgt))*mix(.55,1.,smoothstep(-.8,.3,wN.y));}`}))}
export async function makeOak(scene,S){const r=RNG(2024),root=V(TREE.x,0,TREE.z),A=(x,y,z)=>V(x+TREE.x+2.2,y,z+TREE.z-2)
 const major=[limb([A(-2.32,-.4,2.12),A(-2.26,.5,2.06),A(-2.12,1.4,2),A(-2.05,2.3,1.94),A(-2.1,3.2,1.82),A(-2.2,4.2,1.6)],.82,.36,.8)]
 const M=(p,a,b,k)=>{const l=limb(p,a,b,k);major.push(l);return l}
 const arms=[
  M([A(-2.05,1.95,1.92),A(-1.5,2.85,1.7),A(-.62,3.34,1.25),A(.35,3.38,.62),A(1.25,3.02,-.15),A(2.2,2.9,-.75),A(3.1,3.2,-1.35),A(4.2,3.12,-2.1),A(5.3,3.5,-2.7)],.4,.05,.85),
  M([A(-2.1,2.6,1.75),A(-2.2,3.35,.7),A(-2.75,3.75,-.55),A(-3.1,3.55,-1.9),A(-3.85,3.75,-3.1)],.31,.05,.9),
  M([A(-2,2.7,2.05),A(-1.1,3.8,2.8),A(.2,4.35,3.7),A(1.4,4.3,4.9),A(2.7,4.75,5.8)],.3,.05,.9),
  M([A(-2.15,3.6,1.7),A(-1.75,5,1.35),A(-1.05,6.4,.7),A(-.5,7.9,.3)],.31,.05,.9),
  M([A(-2.2,2.9,1.95),A(-3.4,3.9,2.5),A(-4.7,4.15,3),A(-6.1,4.75,3.5)],.3,.05,.9),
  M([A(-2.2,3.9,1.6),A(-3.1,5.2,1.3),A(-3.7,6.5,.7),A(-4.6,7.6,.4)],.26,.045,.9),
  M([A(-1.95,3.1,1.75),A(-1,4.25,.85),A(.35,4.75,-.15),A(1.7,4.9,-1.2),A(3,5.35,-2),A(4.1,5.2,-3)],.27,.045,.9)]
 for(let i=0;i<13;i++){const a=i*2.4+r(-.25,.25),L=r(1.15,2.5),c=Math.cos(a),s=Math.sin(a),bx=TREE.x-.08,bz=TREE.z+.08,w=r(-.5,.5);const at=(d,y)=>{const x=bx+c*d-s*w*d*d*.22,z=bz+s*d+c*w*d*d*.22;return V(x,Math.max(height(x,z),-.35)+y,z)};
  M([V(bx+c*.18,1.05+r(-.2,.3),bz+s*.18),at(.62,.42),at(.98,.12),at(L*.62+.3,.045),at(L*.85+.35,.0),at(L+.5,-.14)],r(.24,.36),.03,.85)}
 const sdf=p=>{let d=1e9;for(const l of major){const e=seg(p,l),k=.16,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}
  const low=p.y<2.4?1:.45;return d-.075*low*(noise3(p.x*4.2,p.y*.75,p.z*4.2)-.5)*2-.05*(noise3(p.x*2.1+7,p.y*2.1,p.z*2.1)-.5)*2-.016*(noise3(p.x*11,p.y*3.5,p.z*11)-.5)}
 const B=new Builder;tube(B,major[0],54,58,{sdf});for(const [i,l] of arms.entries()){await breathe();tube(B,l,i==0?26:18,Math.round(l.len*(i==0?11:7)),{sdf})}for(const l of major.slice(8))tube(B,l,15,20,{sdf})
 // percabangan sekunder → ranting → rumpun daun
 const spots=[],tmp=V(0,0,0);const twig=(p,d,s,bias)=>spots.push([p.clone(),d.clone(),s*r(.8,1.25),bias])
 for(const [ai,l] of arms.entries()){await breathe();const n=[13,8,8,8,8,7,10][ai];for(let i=0;i<n;i++){const t=lerp(ai?.32:.27,1,(i+.35)/n),p=l.c.getPointAt(t),tan=l.c.getTangentAt(t),a=i*2.4+ai,side=V(Math.cos(a),0,Math.sin(a)).addScaledVector(tan,-V(Math.cos(a),0,Math.sin(a)).dot(tan)).normalize();
   const hang=ai==0?(i%3==1?-.75:.25):ai==6?-.1:.28,d=side.addScaledVector(tan,.7).add(V(0,hang,0)).normalize(),len=lerp(2.3,1.05,t)*r(.8,1.2),R=Math.min(radius(l,t)*.55,.085),pts=wander(p,d,len,r,{droop:ai==0?.2:.08,gn:.5}),l2=limb(pts,R,.014,.9);tube(B,l2,8,14,{gnarl:.18});
   const k=Math.round(len*6.2);for(let j=0;j<k;j++){const u=lerp(.22,1,(j+.5)/k),q=l2.c.getPointAt(u),tg=l2.c.getTangentAt(u),b=j*2.4+i,s2=V(Math.cos(b),r(-.35,.4),Math.sin(b)).addScaledVector(tg,.75).normalize(),L3=r(.42,.95)*lerp(1.1,.7,u),l3=limb(wander(q,s2,L3,r,{steps:4,gn:.45,droop:.16}),.013,.004);tube(B,l3,4,5,{gnarl:0});
    const m=Math.round(L3*11);for(let h=0;h<m;h++){const w=lerp(.2,1,(h+.5)/m);l3.c.getPointAt(w,tmp);const dd=l3.c.getTangentAt(w).multiplyScalar(.75).add(V(r(-1,1),r(-.35,.75),r(-1,1)).multiplyScalar(.8)).normalize();twig(tmp,dd,.86,w)}}
   }}
 const mat=barkMat(S.bark,root),geo=B.build(),trunk=new T.Mesh(geo,mat);trunk.castShadow=trunk.receiveShadow=true;scene.add(trunk)
 // acak urutan supaya pengurangan kepadatan merata
 for(let i=spots.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]]}
 const lm=leafMat(S.oak,{root,color:new T.Color(.43,.40,.15),trans:.62}),q=new T.Quaternion,mt=new T.Matrix4,c=new T.Color,sets=[]
 const mk=(geos,layer,boost)=>geos.map((g,k)=>{const l=spots.filter((_,i)=>i%geos.length==k),m=new T.InstancedMesh(g,lm,l.length);l.forEach(([p,d,s],i)=>{q.setFromUnitVectors(UP,d).multiply(new T.Quaternion().setFromAxisAngle(UP,(i*2.4)%6.28));mt.compose(p,q,tmp.setScalar(s*boost));m.setMatrixAt(i,mt);
   // tajuk bagian dalam/bawah lebih gelap, pucuk lebih segar
   const f=((i*7919+k*13)%97)/97,y=sst(2,7,p.y);c.setRGB(.78+.3*f+.1*y,.86+.2*f+.12*y,.72+.18*f);if(f>.985)c.setRGB(1.5,1.12,.45);m.setColorAt(i,c)});m.userData.full=l.length;m.layers.set(layer);m.userData.cell=5;scene.add(m);sets.push(m);return m})
 const hi=mk([1,2,3].map(s=>cluster(OAK,s*37,{leaves:17,rows:2})),LAYER.NO_MIRROR,1)
 const lo=mk([cluster(OAK,99,{leaves:9,size:.145,rows:1,stem:false})],LAYER.MIRROR_ONLY,1)
 hi.forEach(m=>{m.castShadow=false;m.receiveShadow=true});const caster=lo[0].clone();caster.userData={full:lo[0].userData.full,cell:5};caster.layers.set(LAYER.WORLD);caster.material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});caster.castShadow=true;caster.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:S.oak,alphaTest:.4,side:T.DoubleSide});scene.add(caster)
 return{trunk,hi,lo,caster,spots,density(k){for(const m of [...this.hi,...this.lo,...(this.casters||[caster])])m.count=Math.floor(m.userData.full*Math.min(1,k))},tris:geo.index.count/3}}
