// Seluruh suara disintesis: tidak ada loop pendek. Buffer panjang berpanjang prima + butiran acak → tak pernah berulang sama.
import * as T from 'three'
import {G} from '../core/globals.js'
import {TREE,WATER_Y,shore,surface} from '../terrain/world.js'
import {clamp,lerp} from '../utils/util.js'
const R=Math.random,rr=(a,b)=>a+(b-a)*R()
export const CHANNELS={water:'Hujan di danau',leaves:'Hujan di dedaunan',stone:'Hujan di batu',wood:'Hujan di kayu',drip:'Tetesan dahan',shore:'Riak tepian',wind:'Angin',thunder:'Guntur jauh',birds:'Burung',frogs:'Katak & serangga',steps:'Langkah kaki',music:'Piano kenangan'}
// jenis, detik, sintesis, posisi [x,y,z,jarak,redam], filter, volume. Derau angin/riak cukup 24 kHz.
const BEDS=[
 ['water',23,{rate:2600,tone:[1800,5200],dec:.0022,bed:.20,lp:.5},[-7,WATER_Y,-5,7],['highpass',480],.60],
 ['water',29,{rate:2600,tone:[1500,4600],dec:.0026,bed:.22,lp:.45},[8,WATER_Y,-6,7],['highpass',420],.60],
 ['water',31,{rate:900,tone:[600,1500],dec:.007,bed:.30,lp:.12},null,['lowpass',1500],.34],
 ['leaves',19,{rate:1500,tone:[1100,3600],dec:.0042,bed:.16,lp:.35},[TREE.x-1,5,TREE.z,5],['bandpass',2300,.5],1.0],
 ['leaves',27,{rate:1300,tone:[900,3000],dec:.005,bed:.14,lp:.3},[2.6,4.3,-.6,4.5],['bandpass',1900,.5],.95],
 ['leaves',37,{rate:2200,tone:[900,2800],dec:.004,bed:.3,lp:.25},[0,4,17,11],['bandpass',1500,.4],.8],
 ['stone',21,{rate:420,tone:[2600,7200],dec:.0016,bed:.05,lp:.8},[2.2,0,3,4],['highpass',1600],.8],
 ['stone',17,{rate:300,tone:[2200,6200],dec:.0018,bed:.05,lp:.8},[-6,0,3.8,4],['highpass',1500],.7],
 ['wood',13,{rate:46,tone:[320,900],dec:.013,bed:0,lp:.3},[0,.5,1.1,1.3,1.5],['bandpass',640,.8],1.7],
 ['wind',41,{rate:0,bed:1,lp:.06},[-5,6,14,16],['bandpass',330,.6],.85],
 ['wind',43,{rate:0,bed:1,lp:.10},null,['bandpass',620,.8],.30],
 ['shore',33,{rate:0,bed:1,lp:.09},[-2,WATER_Y,-.6,2.2,1.3],['bandpass',520,.9],.55],
 ['shore',39,{rate:0,bed:1,lp:.12},[4.2,WATER_Y,-.5,2.2,1.3],['bandpass',700,1],.45]]
export class Audio{
 constructor(){this.ready=false;this.vol={};this.master=.7;this.muted=true;this.rain=.6;this.indoor=0;this.next={}}
 // tanpa dukungan suara, game tetap harus bisa dimainkan
 start(){try{this.begin()}catch(e){console.warn('Suara tidak tersedia:',e.message);this.ready=false;this.muted=true;this.none=true}}
 begin(){if(this.none){this.muted=true;return}if(this.ready){this.ctx.resume();return}const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)({sampleRate:48000});this.ready=true
  this.out=c.createGain();this.out.gain.value=0;const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=3;comp.attack.value=.02;this.out.connect(comp).connect(c.destination)
  // gema lembah: respons impuls sintetis
  this.rev=c.createConvolver();this.when(-1,b=>this.rev.buffer=b);const rg=c.createGain();rg.gain.value=.55;this.rev.connect(rg).connect(this.out)
  this.ch={};for(const k in CHANNELS){const g=c.createGain();g.gain.value=this.vol[k]??1;g.connect(this.out);if(['birds','frogs','thunder','music','drip'].includes(k)){const s=c.createGain();s.gain.value={birds:.8,frogs:.35,thunder:.6,music:.9,drip:.16}[k];g.connect(s).connect(this.rev)}this.ch[k]=g}
  // tetesan hujan sebagai proses Poisson: ribuan impuls kecil beramplitudo hukum pangkat
  this.src={};const mk=(k,sec,opt,pos,filt,gain)=>{const s=c.createBufferSource();s.loop=true;const f=c.createBiquadFilter();f.type=filt[0];f.frequency.value=filt[1];f.Q.value=filt[2]||.5;const g=c.createGain();g.gain.value=gain;let n=s.connect(f).connect(g);let p=null;if(pos){p=c.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=pos[3];p.rolloffFactor=pos[4]||1;this.put(p,pos[0],pos[1],pos[2]);n.connect(p).connect(this.ch[k])}else n.connect(this.ch[k]);this.when(opt,b=>{s.buffer=b;s.start(0,R()*b.duration)});(this.src[k]??=[]).push({g,p,f,base:gain,s});return s}
  BEDS.forEach(([k,sec,,pos,filt,gain],id)=>mk(k,sec,id,pos,filt,gain))
  const t=c.currentTime;this.next={drip:t+.5,thunder:t+rr(18,40),birds:t+rr(4,9),frogs:t+rr(2,5),music:t+5,lap:t+1}
  this.out.gain.setTargetAtTime(this.muted?0:this.master,t,1.2)}
 put(p,x,y,z){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}
 // Semua suara dasar disintesis di worker sejak halaman dibuka, jadi klik pertama tidak pernah membekukan game.
 prepare(lite){this.got={};this.wait={};const hi=lite?24000:48000,jobs=BEDS.map((b,id)=>({id,sec:b[1],opt:b[2],sr:b[2].rate?hi:24000}));jobs.unshift({id:-1,ir:1,sr:48000});for(const o of [0,1]){const w=new Worker('src/workers/synth.js');w.onmessage=({data:q})=>{this.got[q.id]=q;this.flush()};w.onerror=e=>console.error('Suara gagal disiapkan:',e.message);w.postMessage(jobs.filter((_,i)=>i%2==o))}}
 when(id,fn){this.wait[id]=fn;this.flush()}
 flush(){if(!this.ctx||this.busy)return;const id=Object.keys(this.wait).find(i=>this.got[i]);if(id==null)return;const q=this.got[id],f=this.wait[id];delete this.got[id];delete this.wait[id];const b=this.ctx.createBuffer(2,q.d[0].length,q.sr);q.d.forEach((d,k)=>b.copyToChannel(d,k));f(b);this.busy=true;setTimeout(()=>{this.busy=false;this.flush()},30)}
 // panner HRTF mahal dan lambat dilepas browser, jadi jumlahnya tetap dan dipakai bergiliran
 at(k,x,y,z,ref=3,roll=1){const o=(this.pool??={})[k]??={i:0,l:[]},n={drip:8,frogs:4,birds:3}[k]||2;let p=o.l[o.i%n];if(!p){p=o.l[o.i%n]=this.ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.connect(this.ch[k])}o.i++;p.refDistance=ref;p.rolloffFactor=roll;this.put(p,x,y,z);return p}
 tone(dst,t,f0,f1,dur,g,type='sine',att=.004){const c=this.ctx,o=c.createOscillator(),e=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+att);e.gain.exponentialRampToValueAtTime(.0004,t+dur);o.connect(e).connect(dst);o.onended=()=>{o.disconnect();e.disconnect()};o.start(t);o.stop(t+dur+.03);return o}
 noise(dst,t,dur,g,type,f,q=.7,att=.004){const c=this.ctx,s=c.createBufferSource();this.nb??=(()=>{const b=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;return b})();s.buffer=this.nb;const l=c.createBiquadFilter(),e=c.createGain();l.type=type;l.frequency.value=f;l.Q.value=q;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+att);e.gain.exponentialRampToValueAtTime(.0004,t+dur);s.connect(l).connect(e).connect(dst);s.loop=true;s.start(t,R()*2);s.onended=()=>{s.disconnect();l.disconnect();e.disconnect()};s.stop(t+dur+.05);return l}
 drip(t){const a=R()*6.28,d=rr(.6,5),x=TREE.x+1.5+Math.cos(a)*d,z=TREE.z-1+Math.sin(a)*d,s=surface(x,z),p=this.at('drip',x,0,z,1.6,1.3);if(s=='water'){const f=rr(620,1500);this.tone(p,t,f,f*rr(1.5,2.3),rr(.05,.11),.24)}else if(s=='stone'){this.tone(p,t,rr(1700,3200),1200,.035,.13);this.noise(p,t,.03,.12,'highpass',2800)}else this.noise(p,t,.05,.16,'bandpass',rr(500,900),1.2)}
 step(x,y,z,run){if(!this.ready||this.muted)return;const s=surface(x,z),t=this.ctx.currentTime+.005,p=this.at('steps',x,y-1.4,z,1.2),g=(run?1.25:.85)*rr(.8,1.1),w=G.uWet.value
  if(s=='stone'){this.noise(p,t,.07,.30*g,'lowpass',rr(420,620),1);this.noise(p,t+.008,.05,.10*g,'bandpass',rr(1700,2600),1);if(w>.2)this.noise(p,t+.015,.13,.11*g*w,'bandpass',rr(3000,4600),1.2,.02)}
  else if(s=='wood'){const f=rr(95,135);this.tone(p,t,f,f*.72,.13,.42*g,'sine',.003);this.tone(p,t,f*2.7,f*2.2,.06,.13*g,'triangle',.002);this.noise(p,t,.05,.2*g,'bandpass',rr(500,800),1.4);if(R()<.16)this.tone(p,t+.06,rr(330,420),rr(260,310),.17,.022*g,'sawtooth',.05);if(w>.2)this.noise(p,t+.012,.1,.07*g*w,'bandpass',rr(2800,4200),1.2,.02)}
  else if(s=='gravel'){for(let i=0;i<7;i++)this.noise(p,t+rr(0,.11),.035,rr(.08,.22)*g,'bandpass',rr(1400,4200),2.2)}
  else if(s=='mud'){this.noise(p,t,.13,.34*g,'lowpass',rr(260,420),1.4,.012);this.noise(p,t+.06,.12,.12*g,'bandpass',rr(800,1300),2.5,.03);this.tone(p,t+.09,rr(180,260),rr(320,460),.07,.05*g)}
  else if(s=='grass'){this.noise(p,t,.16,.16*g,'bandpass',rr(2200,3600),.8,.035);this.noise(p,t,.08,.2*g,'lowpass',300,1)}
  else{this.noise(p,t,.28,.34*g,'bandpass',rr(700,1100),.8,.02);for(let i=0;i<5;i++){const f=rr(500,1300);this.tone(p,t+rr(.03,.2),f,f*1.7,.07,.08*g)}}}
 bird(t){const a=rr(-2.6,2.6),d=rr(18,48),p=this.at('birds',Math.sin(a)*d,rr(5,14),Math.cos(a)*d*(R()<.75?1:-1),12),k=R();if(k<.4){const f=rr(2300,3300),n=2+Math.floor(R()*3);for(let i=0;i<n;i++){const s=t+i*rr(.21,.27),u=f*(1-.07*i);this.tone(p,s,u*1.08,u*.88,.17,.17,'sine',.03)}}else if(k<.75){const f=rr(2900,4300),n=5+Math.floor(R()*7);let s=t;for(let i=0;i<n;i++){this.tone(p,s,f*rr(.85,1.15),f*rr(.8,1.25),rr(.04,.09),.10,'sine',.012);s+=rr(.07,.14)}}else{for(const i of [0,.52]){const f=i?590:720;this.tone(p,t+i,f,f*.985,.4,.19,'sine',.06)}}}
 frog(t){const x=rr(-17,-9)*(R()<.6?1:-1.1),z=shore(x)-.5,p=this.at('frogs',x,0,z,6),f=rr(.8,1.25),n=2+Math.floor(R()*4);for(let i=0;i<n;i++){const s=t+i*rr(.30,.40);for(let j=0;j<9;j++)this.tone(p,s+j*.0165,430*f,300*f,.016,.10*Math.sin(Math.PI*(j+.6)/9.4),'triangle',.003)}}
 cricket(t){const p=this.at('frogs',rr(-22,22),.3,rr(8,20),7),f=rr(3900,4700),n=3+Math.floor(R()*9);for(let i=0;i<n;i++)for(let j=0;j<3;j++)this.tone(p,t+i*.34+j*.032,f,f,.024,.016,'sine',.006)}
 thunder(t){const p=this.at('thunder',rr(-300,300),90,-420,160),D=rr(5,10),l=this.noise(p,t,D,1.5,'lowpass',rr(95,170),.6,rr(.5,1.4));l.frequency.linearRampToValueAtTime(45,t+D);for(let i=0;i<5;i++)this.noise(p,t+rr(.4,D*.6),rr(1,2.6),rr(.3,.9),'lowpass',rr(60,140),.8,rr(.15,.5));this.onThunder?.()}
 // piano kenangan: frasa pentatonik jarang, dipilih acak, larut dalam hujan
 note(t,m,v,d=4.5){const f=440*Math.pow(2,(m-69)/12),c=this.ctx,l=c.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(Math.min(5200,f*6),t);l.frequency.exponentialRampToValueAtTime(Math.max(280,f*1.4),t+d*.7);l.connect(this.ch.music);for(const [h,a,k] of [[1,1,1],[2.001,.34,.62],[3.004,.13,.42],[4.01,.06,.3]])this.tone(l,t,f*h,f*h,d*k,v*a*.13,'sine',.008);this.noise(l,t,.025,v*.025,'bandpass',f*3,1)}
 phrase(t){const ch=[[50,57,62,66],[47,54,59,62],[43,50,55,59],[45,52,57,61]],mel=[[78,76,74,69],[74,73,69,66],[71,74,76,74],[76,73,71,69],[81,78,76,74],[69,71,74,78]];let s=t;const st=Math.floor(R()*2)*2;for(let b=0;b<2;b++){const c=ch[(st+b)%4],m=mel[Math.floor(R()*mel.length)];c.forEach((n,i)=>this.note(s+i*.42+rr(0,.03),n,rr(.45,.6),6));m.forEach((n,i)=>{if(R()<.82)this.note(s+1.7+i*rr(.82,.95),n,rr(.5,.85),4.6)});s+=6.2}return s-t}
 // Penghalusan di JS, bukan setTargetAtTime tiap frame: antrean otomasi yang menumpuk membuat tab crash setelah ±1 menit.
 ease(p,to,dt,tau){const m=this.eased??=new Map,v=m.get(p)??p.value,d=to-v;if(Math.abs(d)<1e-5)return;const n=Math.abs(d)<1e-4*(1+Math.abs(to))?to:v+d*(1-Math.exp(-dt/tau));m.set(p,n);p.value=n}
 update(dt,cam,weather){if(!this.ready)return;const c=this.ctx,t=c.currentTime,l=c.listener,e=cam.matrixWorld.elements,p=[e[12],e[13],e[14],-e[8],-e[9],-e[10],e[4],e[5],e[6]];if(l.positionX){['positionX','positionY','positionZ','forwardX','forwardY','forwardZ','upX','upY','upZ'].forEach((k,i)=>this.ease(l[k],p[i],dt,.03))}else{l.setPosition(...p.slice(0,3));l.setOrientation(...p.slice(3))}
  this.ease(this.out.gain,this.muted?0:this.master,dt,.25);for(const k in this.ch)this.ease(this.ch[k].gain,this.vol[k]??1,dt,.12)
  const r=G.uRain.value,w=G.uWind.value.z,under=clamp(1-Math.hypot(e[12]-TREE.x-1,e[14]-TREE.z)/6,0,1),set=(k,f,cut)=>this.src[k].forEach((s,i)=>{this.ease(s.g.gain,s.base*f(i),dt,.6);if(cut)this.ease(s.f.frequency,cut(i),dt,.6)})
  set('water',()=>Math.pow(r,.8)*lerp(1,.78,under));set('leaves',i=>Math.pow(r,.7)*(i<2?lerp(.7,1.25,under):1));set('stone',()=>r*lerp(1,.45,under));set('wood',()=>Math.pow(r,.6));const gu=.55+.45*Math.sin(t*.13)*Math.sin(t*.071+1);set('wind',i=>w*(.35+gu),i=>(i?520:260)+gu*260*(.5+w));set('shore',i=>.35+.65*Math.pow(.5+.5*Math.sin(t*(i?.83:.67)+i*2),2),i=>420+260*Math.sin(t*.7+i))
  const L=t+.25,n=this.next;if(n.drip<L){this.drip(n.drip);n.drip+=rr(.05,.5)/(.3+r+G.uWet.value*.3)}if(n.birds<L){this.bird(n.birds);n.birds+=rr(5,17)*(1+r*1.3)}if(n.frogs<L){R()<.62?this.frog(n.frogs):this.cricket(n.frogs);n.frogs+=rr(1.4,6.5)}if(n.thunder<L){if(r>.35)this.thunder(n.thunder);n.thunder+=rr(45,110)/(.4+r)}if(n.music<L){const d=this.phrase(n.music);n.music+=d+rr(7,19)}
  // jika tab lama tidak aktif, jangan kejar jadwal yang tertinggal
  for(const k in n)if(n[k]<t-1)n[k]=t+rr(.2,2)}}
