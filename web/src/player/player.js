import * as T from 'three'
import {G} from '../core/globals.js'
import {clamp,lerp,sst} from '../utils/util.js'
import {TREE,BOUNDS,WATER_Y,ground,shore,PIER,onPier} from '../terrain/world.js'
import {BENCH} from '../terrain/props.js'
const EYE=1.58
export class Player{constructor(cam,S,canvas){Object.assign(this,{cam,S,canvas});this.held={};this.pos=new T.Vector3;this.vel=new T.Vector3;this.yaw=this.pitch=this.ty=this.tp=0;this.seat=0;this.seated=false;this.stride=0;this.bob=0;this.circles=[[TREE.x,TREE.z,1.12]];this.trailT=0;this.ti=0;this.photo=false;this.home()
  let px,py,drag=false;canvas.addEventListener('pointerdown',e=>{this.onFirst?.();if(e.pointerType!='mouse')return;drag=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId);if(e.pointerType=='mouse'&&!this.noLock){const p=canvas.requestPointerLock?.();p?.catch?.(()=>{})}});const end=()=>drag=false;canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end)
  canvas.addEventListener('pointermove',e=>{if(e.pointerType!='mouse')return;if(drag&&document.pointerLockElement!=canvas)this.look((e.clientX-px)*1.6,(e.clientY-py)*1.6);px=e.clientX;py=e.clientY});document.addEventListener('mousemove',e=>{if(document.pointerLockElement==canvas)this.look(e.movementX,e.movementY)})
  addEventListener('blur',()=>{this.held={};drag=false})}
 look(dx,dy){const k=.0000215*this.S.v.sens;this.ty-=dx*k;this.tp=clamp(this.tp-dy*k*(this.S.v.invert?-1:1),-1.45,1.45)}
 // sudut pembuka = komposisi gambar acuan
 home(){this.seated=false;this.seat=0;this.pos.set(2.72,0,3.2);this.pos.y=ground(this.pos.x,this.pos.z);this.yaw=this.ty=.70;this.pitch=this.tp=-.045;this.vel.set(0,0,0)}
 get nearBench(){return Math.hypot(this.pos.x-BENCH.x,this.pos.z-BENCH.z)<2.3}
 sit(){if(this.seated){this.seated=false;this.pos.set(clamp(this.sx,-.8,.8),0,BENCH.z+.95)}else if(this.nearBench){this.seated=true;this.sx=clamp(this.pos.x,-.5,.5);const d=Math.round(this.ty/6.28318)*6.28318;this.ty=d+.0;this.tp=.01}}
 blocked(x,z){if(onPier(x,z,.16))return false;if(Math.abs(x-BENCH.x)<1.14&&Math.abs(z-BENCH.z)<.62)return true;for(const [a,b,r] of this.circles)if((x-a)**2+(z-b)**2<r*r)return true;return x<BOUNDS.x0||x>BOUNDS.x1||z>BOUNDS.z1||z<shore(x)-.9}
 update(dt,active){const v=this.S.v,k=n=>this.held[this.S.k[n]]?1:0;let x=0,z=0;if(active){x=k('right')-k('left')+(this.pad?.x||0);z=k('back')-k('fwd')+(this.pad?.y||0)}
  if(this.seated&&(x||z)&&active)this.sit();const run=(k('run')||this.pad?.run)&&active,l=Math.max(1,Math.hypot(x,z)),wade=onPier(this.pos.x,this.pos.z)?0:sst(.1,-.8,this.pos.z-shore(this.pos.x)),sp=(run?3.6*v.run:1.55*v.walk)/100*(this.photo?.6:1)*(1-.45*wade),c=Math.cos(this.ty),s=Math.sin(this.ty),wx=(c*x+s*z)/l*sp,wz=(c*z-s*x)/l*sp,a=1-Math.exp(-dt*(this.S.v.smooth>0?lerp(16,5,v.smooth/100):40))
  this.vel.x+=(wx-this.vel.x)*a;this.vel.z+=(wz-this.vel.z)*a;if(!this.seated){const nx=this.pos.x+this.vel.x*dt,nz=this.pos.z+this.vel.z*dt;if(!this.blocked(nx,nz)){this.pos.x=nx;this.pos.z=nz}else if(!this.blocked(nx,this.pos.z))this.pos.x=nx;else if(!this.blocked(this.pos.x,nz))this.pos.z=nz;const g=onPier(this.pos.x,this.pos.z)?PIER.y:ground(this.pos.x,this.pos.z);this.pos.y+=(g-this.pos.y)*(1-Math.exp(-dt*10))}
  const spd=this.seated?0:Math.hypot(this.vel.x,this.vel.z);this.speed=spd;const q=this.stride;this.stride+=spd*dt/(run?1.05:.74);if(Math.floor(q)!=Math.floor(this.stride)&&spd>.25)this.onStep?.(this.pos,run,spd)
  const e=1-Math.exp(-dt*lerp(60,7,v.smooth/100));this.yaw+=(this.ty-this.yaw)*e;this.pitch+=(this.tp-this.pitch)*e;this.seat+=((this.seated?1:0)-this.seat)*(1-Math.exp(-dt*2.6));const h=sst(0,1,this.seat)
  this.bob+=(clamp(spd/1.6,0,1.3)-this.bob)*(1-Math.exp(-dt*7));const b=this.bob*v.bob/100*(this.photo?0:1),ph=this.stride*Math.PI,t=G.uTime.value,br=.0045*Math.sin(t*1.25)*v.bob/60
  const by=Math.abs(Math.sin(ph))*.034*b,bx=Math.cos(ph)*.02*b;const X=lerp(this.pos.x,this.sx||0,h),Y=lerp(this.pos.y+EYE,1.24,h),Z=lerp(this.pos.z,BENCH.z+.03,h);this.cam.position.set(X+bx*Math.cos(this.yaw),Y+by+br,Z-bx*Math.sin(this.yaw));this.cam.rotation.set(this.pitch,this.yaw,-bx*.12,'YXZ')
  // jejak yang menyibakkan rumput lalu pulih
  const tr=G.uTrail.value;for(const w of tr)w.z=Math.max(0,w.z-dt*.55);tr[0].set(this.pos.x,this.pos.z,this.seated?0:1,0);this.trailT+=spd*dt;if(this.trailT>.45){this.trailT=0;this.ti=this.ti%5+1;tr[this.ti].set(this.pos.x,this.pos.z,.9,0)}}}
