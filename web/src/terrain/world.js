// Bentuk dunia dalam satu tempat: dipakai terrain, rumput, tanaman, pemain dan suara langkah.
import {sst,fbm2,noise2,clamp,lerp} from '../utils/util.js'
export const WATER_Y=-.16,TREE={x:-2.55,z:2.15,r:.95},BOUNDS={x0:-31,x1:31,z1:21}
export const REGION={x:-48,z:-16,w:96,h:56}
export const shore=x=>{const a=Math.abs(x);return -3.4*sst(4.5,19,-x)+2.6*sst(24,40,-x)-2.2*sst(6,17,x)+3.2*sst(17,34,x)+.16*Math.sin(x*1.3)*sst(1,5,a)+.1*Math.sin(x*3.1+1)*sst(1,5,a)}
const pathZ=x=>shore(x)*.8+2.5+.55*Math.sin(x*.31+.6)*sst(6,12,Math.abs(x))
// jalan setapak ke hutan
const trailX=z=>4.6+1.7*Math.sin((z-4)*.33)
export function paved(x,z){const d=z-shore(x);
 let m=sst(-6.2,-5.4,x)*sst(7.4,6.6,x)*sst(.5,.75,d)*sst(4.75,4.35,d+.25*Math.sin(x*1.1));
 m=Math.max(m,sst(.98,.72,Math.abs(z-pathZ(x))));
 if(z>3.6)m=Math.max(m,sst(.82,.6,Math.abs(x-trailX(z)))*sst(20.5,18.5,z));
 const t=Math.hypot(x-TREE.x,(z-TREE.z)*1.05);return m*sst(1.75,2.15,t+.25*Math.sin(Math.atan2(z-TREE.z,x-TREE.x)*5))}
export function height(x,z){const d=z-shore(x);
 if(d<.55){const e=.55-d;return -.02-.17*sst(0,.75,e)-.32*sst(.5,2.6,e)-1.1*sst(2,9,e)-2.2*sst(7,30,e)+(fbm2(x*.9,z*.9)-.5)*.1*sst(.4,2,e)}
 const i=sst(4.4,9,d),b=sst(9,30,d);let h=i*.32+b*3.4+(fbm2(x*.23,z*.23)-.45)*1.1*i+(noise2(x*1.7,z*1.7)-.5)*.07*sst(.6,1.4,d);
 const p=paved(x,z),soft=p>0?p:0;h=lerp(h,i*.3+b*3.2+(fbm2(x*.23,z*.23)-.45)*.9*i-.045,soft)
 h+=.2*Math.exp(-(((x-TREE.x)**2+(z-TREE.z)**2)/1.6));return h}
// dermaga: satu sumber untuk model, pijakan, dan suara
export const PIER={x:17.5,z:shore(17.5)+1.2,a:-.42,y:.345,len:9.5}
export function onPier(x,z,m=0){const c=Math.cos(PIER.a),s=Math.sin(PIER.a),X=x-PIER.x,Z=z-PIER.z,l=X*s+Z*c;return Math.abs(X*c-Z*s)<.76-m&&l<.1&&l>-PIER.len+m}
// jarak tepi yang sudah dilapisi batu
export const ground=(x,z)=>height(x,z)+(paved(x,z)>.5?.05:0)
export function masks(x,z){const d=z-shore(x),p=paved(x,z),t=Math.hypot(x-TREE.x,z-TREE.z);
 const peb=Math.max(sst(1.15,.45,d+(noise2(x*2,z*2)-.5)*.5)*sst(-3.5,-1,d)*.999,sst(3,1.7,t+(noise2(x*3,z*3)-.5)*.9)*sst(4.6,3.2,d));
 const moist=clamp(sst(9,0,d)*.6+fbm2(x*.5+9,z*.5)*.75,0,1);
 let g=sst(1,1.9,d)*sst(.35,.05,p)*(1-peb*.85);
 // rumpul alami: tepi jalan, celah cahaya; menipis di bawah tajuk
 const cl=fbm2(x*.55,z*.55+30);g*=clamp(sst(.3,.62,cl)*1.15+.12,0,1)*(t<4?.55:1)
 if(d>-.35&&d<1.1&&Math.abs(x)>7.5&&p<.05)g=Math.max(g,sst(.48,.66,noise2(x*.7+3,z*.7))*.8)
 return{p,peb,moist,g,d}}
export function surface(x,z){if(onPier(x,z))return'wood';const m=masks(x,z);if(m.d<.12)return'water';if(m.p>.5)return'stone';if(m.peb>.45)return'gravel';return m.g>.35?'grass':'mud'}
