import * as T from 'three'
import {G,LAYER} from '../core/globals.js'
import {patch} from '../shaders/patch.js'
import {breathe} from '../core/assets.js'
import {RNG,sst,noise2,noise3,fbm2,Builder,place} from '../utils/util.js'
import {REGION,WATER_Y,TREE,height,masks,paved,shore,surface} from './world.js'
export async function makeMaps(){const W=768,H=448,hd=new Uint16Array(W*H),md=new Uint8Array(W*H*4)
 for(let j=0;j<H;j++,await breathe())for(let i=0;i<W;i++){const x=REGION.x+(i+.5)/W*REGION.w,z=REGION.z+(j+.5)/H*REGION.h,k=j*W+i,m=masks(x,z);hd[k]=T.DataUtils.toHalfFloat(height(x,z));md.set([m.p*255,m.peb*255,m.moist*255,m.g*255],k*4)}
 const h=new T.DataTexture(hd,W,H,T.RedFormat,T.HalfFloatType),m=new T.DataTexture(md,W,H);for(const t of [h,m]){t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true}
 G.uHeight.value=h;G.uMask.value=m}
export const REG=`const vec4 REG=vec4(${REGION.x.toFixed(1)},${REGION.z.toFixed(1)},${(1/REGION.w).toFixed(8)},${(1/REGION.h).toFixed(8)});`
const puddleLib=`
float puddleMask(vec3 p,float low){float n=texture2D(uNoise,p.xz*.043+.17).r*.62+texture2D(uNoise,p.xz*.13).g*.38;return smoothstep(0.,.10,n+low-(1.02-uPuddle*.86*(.35+.65*uWet)));}
vec2 rainSlope(vec3 p){float k=1.-smoothstep(5.,16.,distance(p,cameraPosition));return (texture2D(uRipple,p.xz*.41).xy*.9+texture2D(uRipple,p.zx*.63+.37).yx*.5)*uRain*k;}`
function grid(x0,z0,w,h,nx,nz,fn){const p=new Float32Array((nx+1)*(nz+1)*3),idx=new Uint32Array(nx*nz*6);let k=0
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+w*i/nx,z=z0+h*j/nz;p[k++]=x;p[k++]=fn(x,z);p[k++]=z}k=0
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;idx[k++]=a;idx[k++]=b;idx[k++]=a+1;idx[k++]=a+1;idx[k++]=b;idx[k++]=b+1}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();return g}
export function makeTerrain(scene,S){
 const m=patch(new T.MeshStandardMaterial({roughness:.9}),{mirror:1,wetDark:.5,wetRough:.3,wetAmt:.62,uniforms:{uMask:G.uMask,sc:{value:S.soil.c},sn:{value:S.soil.n},lc:{value:S.leaves.c},ln:{value:S.leaves.n},gc:{value:S.gravel.c},gn:{value:S.gravel.n}},
 fPars:`uniform sampler2D uMask,sc,sn,lc,ln,gc,gn;${REG}${puddleLib}`,
 fSurface:`{vec2 q=vWP.xz;vec4 k=texture2D(uMask,(q-REG.xy)*REG.zw);float d=distance(vWP,cameraPosition);
 vec2 ob=(q-REG.xy)*REG.zw;if(ob.x<0.||ob.y<0.||ob.x>1.||ob.y>1.)k=vec4(0.,0.,.5,.6);
 float n1=texture2D(uNoise,q*.05).r,n2=texture2D(uNoise,q*.31).g;
 vec4 s=texture2D(sc,q*.46),l=texture2D(lc,q*.55+.3),g=texture2D(gc,q*1.05);
 vec4 s2=texture2D(sc,q.yx*.093);s.rgb*=mix(vec3(1.),s2.rgb/.22,.35);
 float wl=smoothstep(.42,.6,n1*.6+n2*.4+(l.a-.5)*.25),wg=smoothstep(.35,.65,k.y+(g.a-s.a)*.4+(n2-.5)*.2);
 vec3 c=mix(s.rgb,l.rgb*.9,wl);vec3 t=mix(texture2D(sn,q*.46).xyz,texture2D(ln,q*.55+.3).xyz,wl);
 if(vWP.y<-1.6){s=l=g;t=vec3(.5,.5,.8);}
 float moss=smoothstep(.5,.75,k.z*.55+n2*.5)*(1.-k.y)*(1.-wl*.6);c=mix(c,vec3(.055,.085,.022)*(.55+1.1*s.a),moss*.7);
 c=mix(c,vec3(.05,.062,.022)*(.6+s.a),k.w*.55);
 vec3 gcol=mix(vec3(dot(g.rgb,vec3(.33))),g.rgb,.55)*.72;c=mix(c,gcol,wg);t=mix(t,texture2D(gn,q*1.05).xyz,wg);
 float under=smoothstep(${(WATER_Y+.05).toFixed(3)},${(WATER_Y-.25).toFixed(3)},vWP.y);c=mix(c,gcol*vec3(.62,.72,.55),under*.6);
 c*=mix(1.,.42,smoothstep(.25,.8,k.x));
 float a=mix(s.a,l.a,wl);a=mix(a,g.a,wg);
 diffuseColor.rgb=c;roughnessFactor=t.z*.55+.45;
 vec2 nm=(t.xy*2.-1.)*1.25;wN=normalize(wN+vec3(nm.x,0.,-nm.y));
 puddle=puddleMask(vWP,(.5-a)*.35+k.x*.05-.05-moss*.2)*smoothstep(.9,.98,1.-abs(dFdx(vWP.y))*.0)*(1.-under)*(1.-smoothstep(.3,.7,k.w)*.8);
 float shoreWet=smoothstep(.16,.0,vWP.y-(${WATER_Y.toFixed(2)}));diffuseColor.rgb*=mix(1.,.62,shoreWet*(1.-under));roughnessFactor=mix(roughnessFactor,.3,shoreWet);
 vec2 rs=rainSlope(vWP);wN=normalize(mix(wN,vec3(-rs.x*.8,1.,-rs.y*.8),puddle));occ=mix(.55,1.,a);
 normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}`})
 const near=new T.Mesh(grid(REGION.x,REGION.z,REGION.w,REGION.h,320,186,height),m);near.receiveShadow=true
 const far=new T.Mesh(grid(-330,-18,660,300,88,40,(x,z)=>{const ins=x>REGION.x+2&&x<REGION.x+REGION.w-2&&z<REGION.z+REGION.h-2;return height(x,z)+(ins?-2.5:-.12)+(z>40?Math.pow((z-40)*.09,1.35)*(1+.6*noise2(x*.02,z*.02)):0)}),m)
 near.renderOrder=10;far.renderOrder=11;scene.add(near,far);return{near,far}}
export function makeStones(scene,S){const r=RNG(77),B=new Builder,V=(x,y,z)=>new T.Vector3(x,y,z)
 function stone(poly,y,tint){let cx=0,cz=0;for(const p of poly){cx+=p[0];cz+=p[1]}cx/=poly.length;cz/=poly.length;{const p=poly[0],q=poly[1];if((cz-p[1])*(q[0]-p[0])-(cx-p[0])*(q[1]-p[1])<0)poly.reverse()}
  // haluskan sudut lalu beri tepi aus
  const pts=[];poly.forEach((p,i)=>{const a=poly[(i+poly.length-1)%poly.length],c=poly[(i+1)%poly.length],k=r(.05,.12),l1=Math.hypot(a[0]-p[0],a[1]-p[1]),l2=Math.hypot(c[0]-p[0],c[1]-p[1]);
   pts.push([p[0]+(a[0]-p[0])*k/l1*.9,p[1]+(a[1]-p[1])*k/l1*.9],[p[0]+((a[0]-p[0])/l1+(c[0]-p[0])/l2)*k*.28,p[1]+((a[1]-p[1])/l1+(c[1]-p[1])/l2)*k*.28],[p[0]+(c[0]-p[0])*k/l2*.9,p[1]+(c[1]-p[1])*k/l2*.9]);for(const t of [.35,.68])pts.push([p[0]+(c[0]-p[0])*t+r(-.012,.012),p[1]+(c[1]-p[1])*t+r(-.012,.012)])})
  const n=pts.length,ou=r()*7,ov=r()*7,ro=r()<.5,tx=r(-.012,.012),tz=r(-.012,.012),rings=[[0,-.09,1,0],[0,-.02,1,0],[.007,-.006,.75,.66],[.024,0,.12,1],[.13,.0015,0,1]],base=B.count
  rings.forEach(([ins,dy,out,up])=>pts.forEach(([x,z])=>{const dx=x-cx,dz=z-cz,L=Math.hypot(dx,dz),k=1-ins/L,X=cx+dx*k,Z=cz+dz*k,Y=y+dy+dx*tx+dz*tz+(dy>-.05?(noise2(X*5,Z*5)-.5)*.007:0),nn=V(dx/L*out-tx*2,up||.05,dz/L*out-tz*2).normalize();B.v(V(X,Y,Z),nn,(ro?X:Z)*.62+ou,(ro?Z:-X)*.62+ov+(dy<-.05?dy:0),tint)}))
  const cc=B.v(V(cx,y+.001,cz),V(-tx,1,-tz).normalize(),(ro?cx:cz)*.62+ou,(ro?cz:-cx)*.62+ov,tint)
  for(let q=0;q<rings.length-1;q++)for(let i=0;i<n;i++){const a=base+q*n+i,b=base+q*n+(i+1)%n;B.f(a,a+n,b,b,a+n,b+n)}
  for(let i=0;i<n;i++)B.f(base+(rings.length-1)*n+i,cc,base+(rings.length-1)*n+(i+1)%n)}
 const col=()=>{const t=r(.55,1.12),w=r(-.05,.05);return[t*(1+w),t,t*(1-w)]}
 // teras: baris batu berpotongan tak rata, saling pas seperti dipasang tangan
 const wob=(k,x)=>k*.62+.05*Math.sin(x*1.9+k*2.3)+.03*Math.sin(x*4.7+k)
 for(let k=-8;k<9;k++){let x=-8+r()*.6;while(x<9){const w=r(.52,1.12),g=.011,j=()=>r(-.028,.028);const a=x+g,b=x+w-g,q=[[a+j(),wob(k,a)+g],[b+j(),wob(k,b)+g],[b+j(),wob(k+1,b)-g],[a+j(),wob(k+1,a)-g]];x+=w;const cx=(a+b)/2,cz=q[0][1]*.5+q[2][1]*.5;if(cz>4.75||paved(cx,cz)<.5||paved(a,cz)<.12||paved(b,cz)<.12)continue;q.reverse();stone(q,height(cx,cz)+.052+r(-.006,.006),col())}}
 // jalan setapak: batu pijak tak beraturan
 const step=(x,z,s)=>{const n=Math.floor(r(5,8)),a0=r(0,6),q=[];for(let i=n;i>0;i--){const a=a0+i/n*6.283,k=s*r(.8,1.12);q.push([x+Math.cos(a)*k*1.12,z+Math.sin(a)*k])}stone(q,height(x,z)+r(.03,.05),col())}
 const used=[];for(let i=0;i<9000;i++){const x=r(-31,31),z=r(-8,21);if(paved(x,z)<.6||(x>-6.6&&x<7.7&&z<5&&z>.2))continue;const s=r(.2,.38);if(used.some(u=>Math.hypot(u[0]-x,u[1]-z)<(u[2]+s)*1.06))continue;used.push([x,z,s]);step(x,z,s)}
 const mat=patch(new T.MeshStandardMaterial({map:S.rock.c,normalMap:S.rock.n,vertexColors:true,roughness:.8,normalScale:new T.Vector2(.9,.9)}),{mirror:1,wetDark:.42,wetRough:.13,wetAmt:.92,uniforms:{},fPars:puddleLib,
 fColor:`float hgt=diffuseColor.a;diffuseColor.a=1.;{vec3 c=diffuseColor.rgb;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.3);diffuseColor.rgb=c*1.05*vec3(1.,.985,.94);}`,
 fSurface:`{float rr=texture2D(normalMap,vNormalMapUv).z;roughnessFactor=.35+.5*rr;
 float edge=1.-smoothstep(.9,1.,wN.y);float m=texture2D(uNoise,vWP.xz*.6).g*.6+texture2D(uNoise,vWP.xz*2.7).r*.4;
 float ms=smoothstep(.62,.8,m+edge*.26)*(1.-smoothstep(-.02,.015,vWP.y-.02)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.072,.018),ms*.6);roughnessFactor=mix(roughnessFactor,.9,ms);
 float top=smoothstep(.75,.95,wN.y);puddle=puddleMask(vWP,(.5-hgt)*.42+.05)*top;
 vec2 rs=rainSlope(vWP);vec3 flatN=normalize(vec3(-rs.x,1.,-rs.y));wN=normalize(mix(wN,flatN,puddle*.97));wN=normalize(wN+vec3(-rs.x,0.,-rs.y)*.35*top*uWet*(1.-puddle));
 occ=mix(.6,1.,smoothstep(0.,.25,hgt+top*.2));normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}`})
 // normal map paket: RG=normal, B=kekasaran → rekonstruksi Z
 fixNormal(mat)
 const g=B.build(),mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.renderOrder=6;mesh.castShadow=false;mesh.layers.set(LAYER.NO_MIRROR);scene.add(mesh);return mesh}
export function fixNormal(mat){const o=mat.onBeforeCompile;mat.onBeforeCompile=(s,r)=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0','unpackN(texture2D( normalMap, vNormalMapUv ))')+'\n#include <normal_fragment_maps>').replace('#include <common>','#include <common>\nvec3 unpackN(vec4 t){vec2 n=t.xy*2.-1.;return vec3(n,sqrt(max(1.-dot(n,n),.05)));}');
  const marker='#include <normal_fragment_maps>';o(s,r);const i=s.fragmentShader.indexOf(marker);s.fragmentShader=s.fragmentShader.replace(marker,'')}
 return mat}
export function makePebbles(scene,S,N=8200){const r=RNG(5),shapes=[0,1,2].map(k=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=.78+.42*noise3(x*1.1+k*9+4,y*1.1+4,z*1.1+4);p.setXYZ(i,x*d*1.25,y*d*.62,z*d)}g.computeVertexNormals();
 // Icosahedron non-indexed: normal halus dari posisi
 const n=g.attributes.normal;const acc=new Map;for(let i=0;i<p.count;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();const a=acc.get(key)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);acc.set(key,a)}for(let i=0;i<p.count;i++){const a=acc.get([p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join()),l=Math.hypot(...a);n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}return g})
 const mat=patch(new T.MeshStandardMaterial({color:0xffffff,roughness:.72}),{wetDark:.5,wetRough:.12,wetAmt:.95,fSurface:`{float n=texture2D(uNoise,vWP.xz*3.1+vWP.y*2.).r,m=texture2D(uNoise,vWP.zx*9.+vWP.y*5.).g;diffuseColor.rgb*=.62+.75*n*m*1.6;roughnessFactor=.45+.4*m;occ=mix(.35,1.,smoothstep(-.6,.5,wN.y));}`})
 const list=[[],[],[]];let t=0;const c=new T.Color;while(t<N){const near=r()<.72,x=near?r(-7,9):r(-31,31),z=shore(x)+r(-1.7,2.9+2);const m=masks(x,z);if(m.peb<r(.25,.9)||m.p>.45)continue;const s=Math.pow(r(),2.2)*.052+.014;list[t%3].push([x,height(x,z)+s*.22,z,s*r(.8,1.2),s*r(.7,1.15),r(0,6.28),r(-.25,.25)]);t++}
 return list.map((l,k)=>{const me=new T.InstancedMesh(shapes[k],mat,l.length);l.forEach((a,i)=>{place(me,i,a[0],a[1],a[2],a[5],a[3],a[6],a[6]*.7,a[4],a[3]);const v=r(.055,.23);c.setRGB(v*r(.95,1.18),v,v*r(.8,1.02));if(r()<.1)c.setRGB(v*1.35,v*1.0,v*.72);me.setColorAt(i,c)});me.receiveShadow=true;me.layers.set(LAYER.NO_MIRROR);me.userData.maxD=30;me.userData.cell=7;scene.add(me);return me})}
