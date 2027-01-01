import * as T from 'three'
export const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
export function RNG(s){const f=()=>(s=s*16807%2147483647)/2147483647;f();const r=(a=0,b=1)=>a+(b-a)*f();r.pick=a=>a[Math.floor(f()*a.length)];return r}
const P=new Float32Array(4096);{const r=RNG(911);for(let i=0;i<4096;i++)P[i]=r()}
const h3=(x,y,z)=>P[(x*73856093^y*19349663^z*83492791)&4095],sm=t=>t*t*(3-2*t)
export function noise3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),a=sm(x-X),b=sm(y-Y),c=sm(z-Z);
 const l=(p,q,t)=>p+(q-p)*t,e=(j,k)=>l(h3(X,Y+j,Z+k),h3(X+1,Y+j,Z+k),a);return l(l(e(0,0),e(1,0),b),l(e(0,1),e(1,1),b),c)}
export const noise2=(x,y)=>noise3(x,y,7.3),fbm2=(x,y)=>noise2(x,y)*.55+noise2(x*2.1+5,y*2.1)*.29+noise2(x*4.3,y*4.3+9)*.16
const dummy=new T.Object3D
export function place(mesh,i,x,y,z,ry=0,s=1,rx=0,rz=0,sy=s,sz=s){dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(s,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}
// Geometri sederhana yang tumbuh lewat push, lalu dibekukan ke BufferGeometry
export class Builder{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.x=[]}
 get count(){return this.p.length/3}
 v(p,n,u,v,c=1,x=0){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.u.push(u,v);this.c.push(...(c.length?c:[c,c,c]));this.x.push(x);return this.count-1}
 f(...i){this.i.push(...i)}
 build(extra){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));if(extra)g.setAttribute(extra,new T.Float32BufferAttribute(this.x,1));g.setIndex(this.i);return g}}
