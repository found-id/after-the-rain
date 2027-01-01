import * as T from 'three'
import {LAYER} from '../core/globals.js'
import {patch} from '../shaders/patch.js'
import {fixNormal} from './terrain.js'
import {RNG,place,noise2} from '../utils/util.js'
import {height,WATER_Y,shore,PIER,paved,TREE} from './world.js'
const V=(x,y,z)=>new T.Vector3(x,y,z)
const add=(p,g,m,x=0,y=0,z=0)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a}
export function woodMat(S,tint,o={}){const m=new T.MeshStandardMaterial({map:S.c,normalMap:S.n,color:tint,roughness:.6,normalScale:new T.Vector2(.8,.8)});patch(m,{wetDark:.62,wetRough:.16,wetAmt:.95,side:.45,ao:1,
 fPars:`float drop(vec2 p){vec2 c=floor(p),f=fract(p)-.5;vec2 h=h22(c)-.5;float r=.12+.22*h21(c+7.);return smoothstep(r,r*.2,length(f-h*.5))*step(.45,h21(c+3.));}`,
 fColor:'float hgt=diffuseColor.a;diffuseColor.a=1.;',
 fSurface:`{roughnessFactor=.42+.4*texture2D(normalMap,vNormalMapUv).z;diffuseColor.rgb*=.75+.5*texture2D(uNoise,vWP.xz*.9+vWP.y).r;
 float worn=smoothstep(.62,.8,texture2D(uNoise,vWP.xz*2.3+vWP.y*3.).g+.12*(1.-abs(wN.y)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.115,.085)*(.5+hgt),worn*.35);
 // butir air yang menempel di atas pernis
 float up=smoothstep(.55,.9,wN.y);if(up>0.&&uWet>.1){float e=.0035,a=drop(vWP.xz*42.),b=max(a,drop(vWP.zx*78.+5.));float bx=max(drop((vWP.xz+vec2(e,0.))*42.),drop((vWP.zx+vec2(0.,e))*78.+5.)),bz=max(drop((vWP.xz+vec2(0.,e))*42.),drop((vWP.zx+vec2(e,0.))*78.+5.));float near=1.-smoothstep(2.5,6.,distance(vWP,cameraPosition));wN=normalize(wN-vec3(bx-b,0.,bz-b)*1.1*near*uWet*up);roughnessFactor=mix(roughnessFactor,.06,b*near*uWet);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}}`,...o});return fixNormal(m)}
const ironMat=(S,c=0x1d2221)=>fixNormal(patch(new T.MeshStandardMaterial({map:S.c,normalMap:S.n,color:c,metalness:.55,roughness:.5,normalScale:new T.Vector2(.5,.5)}),{wetDark:.75,wetRough:.18,wetAmt:.8,fColor:'diffuseColor.a=1.;{float l=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(vec3(.02,.024,.024),diffuseColor.rgb*1.6,.35);}',fSurface:`{float ru=smoothstep(.63,.8,texture2D(uNoise,vWP.xz*1.7+vWP.yx*1.3).g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.05,.022),ru*.55);roughnessFactor=mix(.42,.85,ru);metalnessFactor*=1.-ru*.8;}`}))
// batang besi cor pipih mengikuti kurva pada bidang (z,y)
function bar(pts,w0,w1,depth,mat,x,parent){const c=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],0))),n=pts.length*7,A=[],Bk=[];for(let i=0;i<=n;i++){const t=i/n,p=c.getPoint(t),d=c.getTangent(t),w=(w0+(w1-w0)*t)/2;A.push(new T.Vector2(p.x-d.y*w,p.y+d.x*w));Bk.unshift(new T.Vector2(p.x+d.y*w,p.y-d.x*w))}
 const s=new T.Shape([...A,...Bk]),g=new T.ExtrudeGeometry(s,{depth:depth-.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:1});g.translate(0,0,-depth/2+.006);g.rotateY(-Math.PI/2);
 const m=add(parent,g,mat,x,0,0);return m}
function plank(L,h,d,mat,parent,x,y,z,rx,ry=0){const s=new T.Shape,r=.009,a=d/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
 const g=new T.ExtrudeGeometry(s,{depth:L-.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1,curveSegments:3,steps:1});g.translate(0,0,-L/2+.004);g.rotateY(Math.PI/2)
 const p=g.attributes.position,u=g.attributes.uv,o=Math.random()*5,q=Math.random()*5;for(let i=0;i<p.count;i++)u.setXY(i,(p.getY(i)+p.getZ(i))*1.5+q,p.getX(i)*.62+o);
 const m=add(parent,g,mat,x,y,z);m.rotation.set(rx,ry,0,'YXZ');return m}
export const BENCH={x:0,z:1.12}
export function makeBench(scene,S){const b=new T.Group;b.position.set(BENCH.x,height(BENCH.x,BENCH.z)+.052,BENCH.z);scene.add(b)
 const wood=woodMat(S.wood,new T.Color(1.15,.40,.34)),iron=ironMat(S.metal),L=1.86
 // sudut sandaran 14°, dudukan sedikit miring ke belakang
 for(let i=0;i<5;i++)plank(L,.03,.082,wood,b,0,.452-.006*i+(i==0?-.004:0),-.262+i*.097,.05+(i==0?.16:0))
 const up=V(0,Math.cos(.24),Math.sin(.24));for(let i=0;i<5;i++){const k=.1+i*.094;plank(L,.078,.028,wood,b,0,.452+up.y*k,.232+up.z*k,.24)}
 for(const x of [-.74,.74]){bar([[.43,.012],[.35,.1],[.262,.24],[.232,.4],[.262,.52],[.335,.76],[.392,.985]],.062,.036,.044,iron,x,b)
  bar([[-.4,.012],[-.33,.1],[-.262,.24],[-.252,.36],[-.292,.425]],.062,.046,.044,iron,x,b)
  bar([[-.3,.426],[-.1,.41],[.1,.398],[.25,.392]],.04,.044,.044,iron,x,b)
  bar([[-.335,.105],[-.23,.2],[-.1,.262],[.03,.272],[.15,.25],[.27,.19],[.35,.105]],.034,.034,.034,iron,x,b)
  for(const z of [.445,-.415])add(b,new T.BoxGeometry(.075,.022,.12),iron,x,.011,z)
  for(let i=0;i<5;i++){const k=.1+i*.094,s=add(b,new T.SphereGeometry(.0105,10,6),iron,x,.452+up.y*k+.004,.232+up.z*k-.017);s.scale.z=.55;const q=add(b,new T.SphereGeometry(.0105,10,6),iron,x,.468-.006*i,-.262+i*.097);q.scale.y=.5}}
 return b}
export function makePier(scene,S){const g=new T.Group,wood=woodMat(S.plank,0xb8b2a4),r=RNG(8);g.position.set(PIER.x,0,PIER.z);g.rotation.y=PIER.a
 for(let i=0;i<58;i++)plank(1.55+r(-.05,.05),.035,.15,wood,g,r(-.03,.03),.32+r(-.006,.006),-i*.166,r(-.012,.012),r(-.012,.012))
 for(let i=0;i<6;i++)for(const x of [-.7,.7]){const c=add(g,new T.CylinderGeometry(.062,.075,2.5,10),wood,x,-.6+(i>3?.25:0),-.4-i*1.8);c.rotation.z=r(-.03,.03)}
 for(const x of [-.6,.6])add(g,new T.BoxGeometry(.09,.12,9.6),wood,x,.235,-4.7)
 scene.add(g);return g}
// Paviliun batu kecil di teluk kiri, seperti pada gambar acuan
export function makePavilion(scene,S){const g=new T.Group,m=fixNormal(patch(new T.MeshStandardMaterial({map:S.rock.c,normalMap:S.rock.n,color:0xf0ebdc,roughness:.85}),{wetDark:.62,wetRough:.35,fColor:'diffuseColor.a=1.;{float l=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.35)*1.9;}',fSurface:`{float dr=texture2D(uNoise,vec2(vWP.x+vWP.z,vWP.y*.12)*.4).r;diffuseColor.rgb*=.55+.8*dr;float ms=smoothstep(.55,.8,texture2D(uNoise,vWP.xz*.5+vWP.y*.3).g+max(wN.y,0.)*.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.08,.03),ms*.5);}`})),roof=fixNormal(patch(new T.MeshStandardMaterial({map:S.rock.c,normalMap:S.rock.n,color:0x8d938c,roughness:.8}),{wetDark:.5,fColor:'diffuseColor.a=1.;'}))
 const uvw=(geo,k=.5)=>{const p=geo.attributes.position,u=geo.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+p.getZ(i))*k,p.getY(i)*k+p.getX(i)*.1);return geo}
 const base=add(g,uvw(new T.CylinderGeometry(2.7,2.95,1.7,8)),m,0,-.35,0);add(g,uvw(new T.CylinderGeometry(2.95,2.95,.16,8)),m,0,.55,0)
 for(let i=0;i<8;i++){const a=(i+.5)/8*6.2832+Math.PI/8,x=Math.cos(a)*2.35,z=Math.sin(a)*2.35;if(i%2==0||1){add(g,uvw(new T.CylinderGeometry(.13,.16,2.35,14)),m,x,1.85,z);add(g,uvw(new T.BoxGeometry(.42,.14,.42)),m,x,.7,z);add(g,uvw(new T.BoxGeometry(.4,.13,.4)),m,x,3.05,z)}
  if(i!=1){const b=(i+1.5)/8*6.2832+Math.PI/8,X=Math.cos(b)*2.35,Z=Math.sin(b)*2.35,l=Math.hypot(X-x,Z-z),rail=add(g,uvw(new T.BoxGeometry(l,.11,.2)),m,(x+X)/2,1.36,(z+Z)/2);rail.rotation.y=-Math.atan2(Z-z,X-x);for(let k=1;k<5;k++){const t=k/5;add(g,uvw(new T.LatheGeometry([[.05,0],[.085,.05],[.05,.14],[.09,.3],[.045,.5],[.07,.62],[.05,.68]].map(p=>new T.Vector2(...p)),10)),m,x+(X-x)*t,.63,z+(Z-z)*t)}}}
 add(g,uvw(new T.CylinderGeometry(2.75,2.65,.3,8)),m,0,3.25,0);add(g,uvw(new T.CylinderGeometry(.25,3.15,1.35,8,4)),roof,0,4.05,0);add(g,new T.SphereGeometry(.22,14,10),m,0,4.85,0)
 g.position.set(-21.5,WATER_Y+.1,-13.2);g.rotation.y=.2;scene.add(g);return g}
export function makeRocks(scene,models){if(!models.length)return[];const r=RNG(31),src=models[0].material,mat=patch(new T.MeshStandardMaterial({map:src.map,normalMap:src.normalMap,roughness:.85,color:0xb9bdb4}),{wetDark:.5,wetRough:.2,wetAmt:.8,fSurface:`{float n=texture2D(uNoise,vWP.xz*.7+vWP.y*.4).g;diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,.55);
 float ms=smoothstep(.45,.8,n*.8+wN.y*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.078,.02)*(.7+n),ms*.75);roughnessFactor=mix(.75,.95,ms);float wl=smoothstep(.16,.02,vWP.y-(${WATER_Y.toFixed(2)}));diffuseColor.rgb*=mix(1.,.5,wl);roughnessFactor=mix(roughnessFactor,.2,wl);occ=mix(.45,1.,smoothstep(-.7,.4,wN.y));}`})
 const pos=models.map(()=>[]);const put=(x,z,s,sink=.25)=>{pos[Math.floor(r()*models.length)].push([x,height(x,z)-s*sink,z,s])}
 for(const [x,z,s] of [[5.6,-.35,.55],[6.5,-.2,.8],[7.6,-.9,.62],[8.6,-1.2,1],[-5.1,-.4,.6],[-6.2,-.75,.85],[-7.4,-1.3,.7],[-4.35,.25,.3],[4.9,.1,.28],[-3.9,3.3,.42],[-4.6,2.6,.55],[10.5,-2.6,.9],[3.6,-.75,.2],[-1.9,-.6,.18]])put(x,z,s)
 for(let i=0;i<90;i++){const x=r(-31,31);if(Math.abs(x)<4.5)continue;put(x,shore(x)+r(-1.6,.5),Math.pow(r(),2)*.9+.14)}
 for(let i=0;i<46;i++){const x=r(-31,31),z=r(5,24);if(paved(x,z)>.02)continue;put(x,z,Math.pow(r(),1.6)*1.1+.2,.35)}
 return models.map((m,k)=>{const g=m.geometry.clone();g.computeBoundingBox();const b=g.boundingBox,c=b.getCenter(V(0,0,0)),s=b.getSize(V(0,0,0)),q=1.4/Math.max(s.x,s.z);g.translate(-c.x,-b.min.y,-c.z);g.scale(q,q,q);const a=new T.InstancedMesh(g,mat,pos[k].length);pos[k].forEach((p,i)=>place(a,i,p[0],p[1],p[2],r(0,6.28),p[3],r(-.15,.15),r(-.15,.15),p[3]*r(.8,1.15),p[3]*r(.85,1.2)));a.castShadow=a.receiveShadow=true;scene.add(a);return a})}
