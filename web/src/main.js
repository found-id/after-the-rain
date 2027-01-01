import * as T from 'three'
import {G,LAYER,black} from './core/globals.js'
import {formats,manager,pbr,tex,model,hdr,failed,setAllAniso,all,setLite,frame,settle,upload} from './core/assets.js'
import {clamp,lerp,noise2,sst} from './utils/util.js'
import {makeMaps,makeTerrain,makeStones,makePebbles} from './terrain/terrain.js'
import {makeBench,makePier,makePavilion,makeRocks,BENCH} from './terrain/props.js'
import {makeOak} from './vegetation/tree.js'
import {makeGrass} from './vegetation/grass.js'
import {makeForest} from './vegetation/forest.js'
import {makePlants,makeLitter} from './vegetation/plants.js'
import {makeSky} from './lighting/sky.js'
import {makeWater,makeMirror,makeRipples} from './water/water.js'
import {makeRain,bakeTop} from './weather/rain.js'
import {makeLife} from './utils/life.js'
import {Pipeline} from './rendering/pipeline.js'
import {Perf,Adaptive} from './optimization/perf.js'
import {partition} from './optimization/partition.js'
import {Settings,FLAT,guess} from './settings/settings.js'
import {UI,keyName} from './settings/ui.js'
import {shore as shoreAt} from './terrain/world.js'
import {Player} from './player/player.js'
import {Touch} from './player/touch.js'
import {Audio} from './audio/audio.js'
const $=s=>document.querySelector(s),canvas=$('#view'),S=new Settings,audio=new Audio
const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'})
if(!gl){$('#status').textContent='WebGL 2 tidak tersedia. Buka di Chrome atau Edge dan aktifkan akselerasi grafis di pengaturan browser.';throw Error('WebGL2 required')}
const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false,powerPreference:'high-performance'})
renderer.outputColorSpace=T.LinearSRGBColorSpace;renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
const scene=new T.Scene,cam=new T.PerspectiveCamera(55,16/9,.06,2600);scene.matrixWorldAutoUpdate=true
const sun=new T.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.layers.enableAll();scene.add(sun,sun.target)
const stage=async(t,p)=>{$('#status').textContent=t;$('#bar i').style.width=p+'%';await frame()}
const touch=matchMedia('(pointer:coarse)').matches,gpuName=(()=>{const e=gl.getExtension('WEBGL_debug_renderer_info');return String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER))})()
if(S.auto){if(!S.saved&&touch)S.v.limit=60;S.usePreset(guess(gpuName,touch),true)}
renderer.debug.checkShaderErrors=location.search.includes('debug');setLite(touch||['Potato','Mobile','Low'].includes(S.preset));audio.prepare(touch)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#load').hidden=false;$('#load').classList.remove('gone');$('#status').textContent='Tampilan terputus karena perangkat kehabisan memori grafis atau lama di latar. Ketuk untuk memuat ulang.';$('#bar').style.visibility='hidden';$('#enter').hidden=true;$('#load').onclick=()=>location.reload()})
const smooth={rain:S.v.rain/100,wet:S.v.wet/100,wind:S.v.wind/100};let W={}
async function boot(){
 await stage('Mengunduh tekstur…',4);await formats();let n=0;manager.onProgress=(u,a,b)=>{$('#bar i').style.width=4+a/b*40+'%'}
 const names=['bark','pebble','gravel','leaves','soil','rock','plank','metal','wood'],leaf=['oak','fir','beech','maple','oakdry'],mods=['fern_02','rock_moss_set_02','nettle_plant','shrub_04','shrub_sorrel_01','weed_plant_02','periwinkle_plant','dry_branches_medium_01']
 const [P,L,M,sky]=await Promise.all([Promise.all(names.map(pbr)),Promise.all(leaf.map(l=>tex(l+'.webp',true))),Promise.all(mods.map(model)),hdr()])
 const X={};names.forEach((k,i)=>X[k]=P[i]);leaf.forEach((k,i)=>X[k]=L[i]);const md={};mods.forEach((k,i)=>md[k]=M[i])
 await stage('Membentuk tepi danau…',46)
 {const N=256,d=new Uint8Array(N*N*4),per=(x,y,s,o)=>{let v=0,a=.5,f=s;for(let i=0;i<4;i++){const X=x*f,Y=y*f,xi=Math.floor(X),yi=Math.floor(Y),fx=X-xi,fy=Y-yi,sm=t=>t*t*(3-2*t),h=(p,q)=>{let k=((p%f+f)%f)*374761393+((q%f+f)%f)*668265263+o*1442695041+i*97;k=(k^(k>>>13))*1274126177;return((k^(k>>>16))>>>0)/4294967295},A=lerp(h(xi,yi),h(xi+1,yi),sm(fx)),B=lerp(h(xi,yi+1),h(xi+1,yi+1),sm(fx));v+=a*lerp(A,B,sm(fy));a*=.5;f*=2}return v/.9375};for(let j=0;j<N;j++)for(let i=0;i<N;i++)for(let k=0;k<4;k++)d[(j*N+i)*4+k]=clamp((per(i/N,j/N,[4,8,16,32][k],k+1)-.5)*1.5+.5,0,1)*255;const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;G.uNoise.value=t}
 await makeMaps();const ripples=await makeRipples(renderer);G.uMirror.value=black;G.uTopDepth.value=black
 const skyO=makeSky(scene,sky,renderer);skyO.bake()
 const ter=makeTerrain(scene,X),stones=makeStones(scene,X);await stage('Menyusun batu dan bangku…',54);const pebbles=makePebbles(scene,X),bench=makeBench(scene,X),pier=makePier(scene,X),pav=makePavilion(scene,X),rocks=makeRocks(scene,md.rock_moss_set_02)
 await stage('Menumbuhkan pohon tua…',62);const oak=await makeOak(scene,X)
 await stage('Menanam hutan…',72);const forest=await makeForest(scene,X,renderer)
 await stage('Menebar rumput dan pakis…',80);const grass=makeGrass(scene),plants=makePlants(scene,md,X);makeLitter(scene,X)
 await stage('Memanggil hujan…',87);const water=makeWater(scene),mirror=makeMirror(renderer,scene),rain=makeRain(scene,oak),life=makeLife(scene,X,oak)
 await bakeTop(renderer,scene,[ter.near,bench,oak.trunk,...oak.lo,...forest.near,pier,pav,...rocks])
 const part=partition(scene);oak.hi=part.swap(oak.hi);oak.lo=part.swap(oak.lo);oak.casters=part.swap([oak.caster]);forest.near=part.swap(forest.near);plants.list=part.swap(plants.list);const small=part.all.filter(m=>m.userData.maxD)
 const lods=forest.near.filter(m=>m.userData.lod)
 const cull=p=>{for(const m of lods){const c=m.boundingSphere.center,d=Math.hypot(c.x-p.x,c.z-p.z),far=m.geometry==m.userData.lod[1];m.geometry=m.userData.lod[d>(far?17:19)?1:0]}
  for(const m of small){const b=m.boundingSphere,c=b.center;m.visible=Math.hypot(c.x-p.x,c.z-p.z)-b.radius<m.userData.maxD}}
 const pipe=new Pipeline(renderer,scene,cam,sun),perf=new Perf(gl,renderer),ad=new Adaptive,pl=new Player(cam,S,canvas);for(const s of forest.spots)pl.circles.push([s.x,s.z,.42*s.s]);pl.circles.push([18.6,-1.2,0])
 Object.assign(W,{ripples,skyO,ter,stones,pebbles,bench,oak,forest,grass,plants,water,mirror,rain,life,pipe,perf,ad,pl,rocks})
 pl.onStep=(p,run)=>audio.step(p.x,cam.position.y,p.z,run);pl.onFirst=()=>{if(!audio.ready){audio.muted=false;audio.start();ui.nav()}}
 let flash=0;audio.onThunder=()=>{flash=1}
 const act={muted:()=>audio.muted,mute(){if(!audio.ready){audio.muted=false;audio.start()}else audio.muted=!audio.muted;ui.nav()},photo(){pl.photo=!pl.photo;document.body.classList.toggle('photo',pl.photo);if(!pl.photo)document.exitPointerLock?.()},full(){if(!document.fullscreenEnabled)return;document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})},menu(){ui.toggle()},sit(){pl.sit()},hud(){S.set('hud',S.v.hud?0:1);if(ui.open)ui.panel()},perf(){S.set('fps',S.v.fps?0:1);if(ui.open)ui.panel()},home(){pl.home()}}
 const ui=new UI(S,act),ctl=new Touch(pl,S,act,canvas);W.ui=ui;W.act=act
 // ---------- setelan → dunia ----------
 let shadowDirty=true
 function size(){const dpr=Math.min(devicePixelRatio||1,2),cw=Math.round(innerWidth*dpr),ch=Math.round(innerHeight*dpr);renderer.setPixelRatio(1);if(canvas.width!=cw||canvas.height!=ch)renderer.setSize(cw,ch,false);cam.aspect=cw/ch;cam.fov=S.v.fov+(cam.aspect<1?14:0);cam.updateProjectionMatrix();const cap=Math.min(1,3840/cw);W.rs=S.v.scale/100*ad.s*cap;pipe.resize(cw*W.rs,ch*W.rs);mirror.setSize(S.v.reflRes,Math.max(.6,cam.aspect))}
 let last={};function apply(k){const v=S.v,c=pipe.cfg,ch=n=>last[n]!==v[n]
  c.samples=Math.min(v.aa>=2?v.aa:0,renderer.capabilities.maxSamples);c.aa=v.aa==1?1:0;c.sharp=v.sharp/100;c.ao=v.ao/100;c.vol=v.vol;c.dof=v.dof/50;c.motion=v.motion/100;c.shafts=v.shaft/100;pipe.copyScale=v.refr==2?1:.5
  Object.assign(pipe.g,{});const g=pipe.g;g.uExp.value=v.exposure/100;g.uCon.value=v.contrast/100;g.uSat.value=v.sat/100;g.uTemp.value=v.temp/100;g.uBloom.value=v.bloom/50;g.uGrain.value=v.grain/100;g.uVig.value=v.vig/100;g.uGrade.value=v.grade/100;g.uBars.value=v.bars;g.uLens.value=v.lens/100;pipe.mVol.uniforms.uMist.value=v.fog/100
  const w=water.u;w.uQ.value=v.waterQ;G.uMirrorI.value=v.reflI/100;G.uMirrorSharp.value=v.reflSharp/100;w.uRefr.value=v.refr?1:0;w.uClear.value=v.clear/100;w.uWaveAmt.value=v.wave/100;w.uRainAmt.value=Math.min(1.6,v.ripple/100);ripples.density=v.ripple/100*.62;ripples.setSize(v.waterQ>2?1024:v.waterQ>0?512:256);w.uTint.value.setRGB(...[[.022,.037,.033],[.018,.043,.022],[.024,.040,.055],[.006,.014,.015]][v.tint]);rain.splash([0,.35,.7,1][v.splash]);
  grass.o.dens=v.grass/100;grass.o.far=v.grassD;grass.U.uH.value=v.grassH/100;G.uInteract.value=v.grassI;G.uAnim.value=v.anim/100;oak.density(v.leaf/100);
  const lo=v.tree==0;oak.hi.forEach(m=>m.visible=!lo);for(const m of oak.lo){m.layers.set(LAYER.MIRROR_ONLY);if(lo)m.layers.enable(LAYER.NO_MIRROR)}forest.density(v.forest/100);forest.near.forEach(m=>{m.count=Math.ceil(m.userData.full*(v.tree==0?.55:v.tree==1?.8:1))});for(const m of plants.list)m.count=Math.ceil(m.userData.full*(v.tree==0?.4:v.tree==1?.75:1))
  if(ch('shadow')||ch('shadowD')||ch('leaf')||ch('tree')||k=='*'){sun.castShadow=v.shadow>0;if(v.shadow&&sun.shadow.mapSize.x!=v.shadow){sun.shadow.mapSize.set(v.shadow,v.shadow);sun.shadow.map?.dispose();sun.shadow.map=null}const d=v.shadowD,s=sun.shadow.camera;Object.assign(s,{left:-d,right:d,top:d,bottom:-d,near:1,far:90});s.updateProjectionMatrix();sun.shadow.normalBias=.03;sun.shadow.bias=-.0006;shadowDirty=true}
  sun.shadow.radius=v.shadowS/100*(v.shadow/(v.shadowD*2))*.16+.6;G.uAtmo.value=v.atmo/100;G.uCloud.value=v.cloud/100;rain.U.uVis.value=v.rainV/100;rain.density(v.rainN/100);if(ch('aniso'))setAllAniso(Math.min(v.aniso,renderer.capabilities.getMaxAnisotropy()))
  audio.master=v.master/100;for(const q in FLAT)if(q.startsWith('a_'))audio.vol[q.slice(2)]=v[q]/100
  document.body.classList.toggle('nohud',!v.hud);$('#perf').hidden=!v.fps;size();last={...v}}
 S.on=k=>{apply(k);if(k=='*')ui.nav()};addEventListener('resize',size);new ResizeObserver(size).observe(document.documentElement);apply('*')
 addEventListener('keydown',e=>{if(ui.key(e))return;if(e.code==S.k.menu&&!e.repeat){ui.toggle();return}if(ui.open){if(e.code=='Escape')ui.toggle();return}if(e.code=='Escape'&&pl.photo){act.photo();return}if(e.repeat)return;if(e.code=='F3'||e.code=='Space')e.preventDefault();pl.held[e.code]=true;for(const a of ['sit','photo','full','mute','hud','perf'])if(S.k[a]==e.code)act[a]()});addEventListener('keyup',e=>pl.held[e.code]=false)
 $('#prompt').onclick=()=>pl.sit();$('#back').onclick=()=>act.photo();$('#snap').onclick=()=>{W.snap=true}
 // di ponsel, suara berhenti saat aplikasi ditinggalkan dan hidup lagi saat kembali
 document.addEventListener('visibilitychange',()=>{if(!audio.ctx)return;if(document.hidden){if(ctl.on)audio.ctx.suspend()}else audio.ctx.resume()});addEventListener('pointerup',()=>{if(audio.ctx&&audio.ctx.state!='running'&&!document.hidden)audio.ctx.resume()})
 // ditanam di portal Petak: ikut jeda dan bisu dari halaman induk (hanya dari alamat itu)
 let held=false,hush=false;addEventListener('message',e=>{if(e.origin!='https://game.foundid.cv'||e.source!=parent)return;const d=e.data;if(d=='jeda'){held=true;pl.held={};audio.ctx?.suspend()}else if(d=='lanjut'){held=false;prev=performance.now();audio.ctx?.resume()}else if(d=='bisu'||d=='suara'){hush=d=='bisu';if(audio.ready){audio.muted=hush;ui.nav()}}})
 // ---------- frame ----------
 let due=0,live=0,weak=0,prev=performance.now(),fc=0,hudT=0,acc=0
 let eye=1;W.step=(dt)=>{const v=S.v;G.uTime.value+=dt;const t=G.uTime.value
  // hujan bernapas: gelombang lambat lebat ↔ rintik; semua sistem mengikuti nilai ini
  const br=v.dyn?lerp(.62,1.28,sst(.25,.75,noise2(t*.012,3.1))):1,tr=clamp(v.rain/100*br,0,1);smooth.rain+=(tr-smooth.rain)*(1-Math.exp(-dt*.45));const wetT=v.wet/100*lerp(.55,1,sst(0,.35,smooth.rain));smooth.wet+=(wetT-smooth.wet)*(1-Math.exp(-dt*(wetT>smooth.wet?.5:.05)));smooth.wind+=(v.wind/100*lerp(.8,1.25,noise2(t*.05,8))+smooth.rain*.08-smooth.wind)*(1-Math.exp(-dt*.6));if(W.settle){smooth.rain=tr;smooth.wet=wetT;W.settle=false}
  G.uRain.value=smooth.rain;G.uWet.value=smooth.wet;G.uPuddle.value=v.puddle/100;G.uWind.value.set(.86,.5,v.wind>0?smooth.wind:0,0)
  const cl=lerp(.9,1.1,noise2(t*.022,17)),dim=lerp(1.06,.82,smooth.rain)*lerp(1.08,.92,v.cloud/100);flash=Math.max(0,flash-dt*2.2);const L=v.env/100*cl*dim*(1+flash*.35*Math.abs(Math.sin(t*31)));G.uLight.value=L;G.uFogD.value=.00185*v.fog/100*lerp(.6,1.75,smooth.rain)
  const si=.95*L*lerp(1.25,.75,v.cloud/100);sun.intensity=si;G.uSunCol.value.setRGB(si*1.0,si*1.01,si*.98);sun.color.setRGB(1,1.01,.98);const c=G.uSunDir.value;sun.target.position.set(1,0,0);sun.position.set(1+c.x*42,c.y*42,c.z*42)
  ctl.update(dt);pl.update(dt,!ui.open);life.update(dt);audio.rain=smooth.rain;audio.update(dt,cam);grass.update(cam.position);cull(cam.position)
  // mata menyesuaikan diri: di bawah tajuk dan membelakangi danau, eksposur naik perlahan
  const inW=sst(1.5,8,pl.pos.z-shoreAt(pl.pos.x)),want=1+S.v.eye/100*inW*(.45+.55*sst(.5,-.6,Math.cos(pl.yaw)));eye=W.settle?want:eye+(want-eye)*(1-Math.exp(-dt*.9));pipe.g.uExp.value=S.v.exposure/100*eye;rain.U.uStreak.value=1}
 W.draw=()=>{ripples.update();fc++;const v=S.v;pipe.render(water,mirror,{mirror:W.warm||(v.reflI>0&&(fc%v.reflEvery==0||fc<3))||fc<3,shadow:W.warm||shadowDirty||(v.shadow>=4096&&fc%8==0)});shadowDirty=false;if(W.snap){W.snap=false;canvas.toBlob(b=>{const a=document.createElement('a');a.download='After-the-Rain.png';a.href=URL.createObjectURL(b);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3)})}}
 function tick(now){requestAnimationFrame(tick);if(W.hold||held)return;const lim=S.v.limit;if(lim){if(now<due-1)return;due=Math.max(due+1000/lim,now)}const raw=(now-prev)/1000;prev=now;const dt=Math.min(.08,raw);perf.begin();W.step(dt);W.draw();perf.end(raw)
  if(!document.hidden&&live>90&&ad.step(dt,perf,S.v.target,S.v.adaptive))size()
  // perangkat ternyata lebih lemah dari tebakan: turunkan satu tingkat, paling cepat tiap 6 detik
  if(!document.hidden&&++live>90&&S.auto){weak=perf.fps<Math.min(S.v.target,S.v.limit||999)*.72&&(!S.v.adaptive||ad.s<.75)?weak+dt:0;if(weak>6){weak=0;if(S.lower()){ad.s=1;live=0;size()}}}
  hudT+=dt;if(hudT>.25){hudT=0;if(S.v.fps)$('#perf').textContent=perf.text(pipe.w,pipe.h,W.rs);const p=$('#prompt');p.hidden=!(pl.seated||pl.nearBench);p.textContent=(ctl.on?'':keyName(S.k.sit)+' · ')+(pl.seated?'Berdiri':'Duduk');$('#wx').textContent=smooth.rain>.68?'Hujan deras':smooth.rain>.3?'Hujan tenang':smooth.rain>.04?'Rintik':'Mendung';const m=16*60+42+Math.floor(G.uTime.value/60);$('#clock').textContent=`${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`}}
 await stage('Mengirim tekstur ke kartu grafis…',88);await upload(renderer,[...all,...mods.flatMap(k=>md[k]).flatMap(o=>[o.material.map,o.material.normalMap,o.material.roughnessMap])])
 await stage('Menyiapkan cahaya dan air…',90);W.settle=true;W.step(.016);
 {const cu=[];scene.traverse(o=>{if(o.frustumCulled){cu.push(o);o.frustumCulled=false}});W.warm=true;await settle(renderer,W.draw,k=>{$('#bar i').style.width=90+k*9+'%'});W.warm=false;cu.forEach(o=>o.frustumCulled=true)}
 if(parent!=window){parent.postMessage({hujan:'siap'},'*')}
 await stage(failed.length?'Sebagian aset gagal dimuat: '+failed.join(', '):/swiftshader|llvmpipe|basic render/i.test(gpuName)?'Akselerasi grafis browser mati, jadi game akan lambat. Nyalakan di pengaturan browser.':'',100)
 const enter=$('#enter');$('#load').classList.add('ready');enter.hidden=false;enter.focus({preventScroll:true});enter.onclick=()=>{enter.onclick=null;audio.muted=hush;audio.start();ui.nav();$('#load').classList.add('gone');setTimeout(()=>$('#load').hidden=true,1600);if(touch&&document.fullscreenEnabled)document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{})};prev=performance.now();requestAnimationFrame(tick);W.ready=true}
window.ATR={W,S,G,scene,cam,renderer,audio,T,failed}
boot().catch(e=>{console.error(e);$('#status').textContent='Gagal memulai: '+e.message;window.ATR.error=e.message+'\n'+e.stack})
