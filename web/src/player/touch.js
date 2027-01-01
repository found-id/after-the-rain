// Kontrol sentuh dan gamepad. Paruh kiri layar: tongkat jalan yang muncul di bawah ibu jari (dorong penuh = lari). Paruh kanan: geser untuk melihat.
const $=s=>document.querySelector(s),R=46
export class Touch{constructor(pl,S,act,canvas){Object.assign(this,{pl,S,act});this.stick=null;this.eye=null;this.idle=0;this.gp={};const pad=$('#pad'),knob=pad.firstElementChild,body=document.body
  const mode=t=>{if(t!=this.on){this.on=t;body.classList.toggle('touch',t)}};mode(matchMedia('(pointer:coarse)').matches)
  addEventListener('pointerdown',e=>{mode(e.pointerType!='mouse');this.wake()},true)
  const move=(x,y)=>{let dx=x-this.stick.x,dy=y-this.stick.y,d=Math.hypot(dx,dy);if(d>R*1.7){const k=1-R*1.7/d;this.stick.x+=dx*k;this.stick.y+=dy*k;dx=x-this.stick.x;dy=y-this.stick.y;d=R*1.7;this.place()}
   const c=Math.min(d,R)/(d||1),f=Math.min(d/R,1),dead=.14,v=f<dead?0:Math.pow((f-dead)/(1-dead),1.25),run=d>R*1.4;knob.style.transform=`translate(${dx*c}px,${dy*c}px)`;pad.classList.toggle('run',run);pl.pad=v?{x:dx/(d||1)*v,y:dy/(d||1)*v,run}:null}
  this.place=()=>{pad.style.left=this.stick.x+'px';pad.style.top=this.stick.y+'px'}
  const drop=()=>{this.stick=null;pl.pad=null;knob.style.transform='';pad.classList.remove('held','run');pad.style.left=pad.style.top=''}
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType=='mouse')return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch{}
   if(!this.stick&&e.clientX<innerWidth*.45&&e.clientY>innerHeight*.25&&!pl.photo){this.stick={id:e.pointerId,x:e.clientX,y:e.clientY};pad.classList.add('held');this.place()}else if(!this.eye)this.eye={id:e.pointerId,x:e.clientX,y:e.clientY}})
  canvas.addEventListener('pointermove',e=>{if(this.stick?.id===e.pointerId)move(e.clientX,e.clientY);else if(this.eye?.id===e.pointerId){const k=1050/Math.max(520,Math.min(innerWidth,innerHeight)*1.35)*2.1;pl.look((e.clientX-this.eye.x)*k*S.v.touchS/100,(e.clientY-this.eye.y)*k*.85*S.v.touchS/100);this.eye.x=e.clientX;this.eye.y=e.clientY}})
  const up=e=>{if(this.stick?.id===e.pointerId)drop();if(this.eye?.id===e.pointerId)this.eye=null};for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,up)
  addEventListener('blur',()=>{if(this.stick)drop();this.eye=null});for(const n of ['contextmenu','gesturestart','dblclick'])document.addEventListener(n,e=>{if(this.on)e.preventDefault()},{passive:false})
  // layar tidak padam selagi menikmati hujan
  const lock=()=>{if(document.visibilityState=='visible'&&this.on&&!this.wl)navigator.wakeLock?.request('screen').then(w=>{this.wl=w;w.onrelease=()=>this.wl=null}).catch(()=>{})};addEventListener('pointerup',lock)}
 wake(){this.idle=0;document.body.classList.remove('calm')}
 update(dt){this.idle+=dt;if(this.idle>4&&this.on&&!this.eye&&!this.stick)document.body.classList.add('calm')
  const g=[...(navigator.getGamepads?.()||[])].find(g=>g&&g.connected&&g.mapping=='standard');if(!g){if(this.gpOn){this.gpOn=false;this.pl.pad=null}return}
  const a=i=>{const v=g.axes[i]||0;return Math.abs(v)<.16?0:(v-Math.sign(v)*.16)/.84},b=(i,f)=>{const p=g.buttons[i]?.pressed;if(p&&!this.gp[i])f();this.gp[i]=p},x=a(0),y=a(1)
  if(!this.stick){if(x||y){this.pl.pad={x,y,run:g.buttons[10]?.pressed||g.buttons[7]?.value>.4};this.gpOn=true}else if(this.gpOn){this.pl.pad=null;this.gpOn=false}}
  if(a(2)||a(3))this.pl.look(a(2)*Math.abs(a(2))*dt*1500,a(3)*Math.abs(a(3))*dt*1100);b(0,()=>this.act.sit());b(3,()=>this.act.photo());b(9,()=>this.act.menu())}}
