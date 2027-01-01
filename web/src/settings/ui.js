import {SCHEMA,PRESETS,PNAME,KEYS} from './settings.js'
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
export const keyName=k=>({ShiftLeft:'Shift',ShiftRight:'Shift kanan',ControlLeft:'Ctrl',Space:'Spasi',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}[k]||k.replace(/^(Key|Digit)/,''))
const I={mute:'M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6',sound:'M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14',photo:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',menu:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h4m4 0h10M8 4v4h4V4zM13 10v4h4v-4zM7 16v4h4v-4z'}
export class UI{constructor(S,act){this.S=S;this.act=act;this.tab='Tampilan';this.bind='';this.dlg=$('#menu')
  $('#close').onclick=()=>this.toggle();$('#reset').onclick=()=>{S.reset();this.panel()};$('#home').onclick=()=>{act.home();this.toggle()};this.dlg.addEventListener('close',()=>{this.bind=''});this.nav()}
 nav(){const n=$('nav');n.innerHTML='';for(const [k,a] of [['mute',this.act.muted()?'mute':'sound'],['photo','photo'],['full','full'],['menu','menu']]){if(k=='full'&&!document.fullscreenEnabled)continue;const b=el('button');b.title=`${KEYS[k][0]} (${keyName(this.S.k[k])})`;b.setAttribute('aria-label',KEYS[k][0]);b.innerHTML=`<svg viewBox="0 0 24 24"><path d="${I[a]}"/></svg>`;b.onclick=()=>{this.act[k]();b.blur()};n.append(b)}
  const k=this.S.k;$('#keys').innerHTML='';const add=(ks,t)=>{const s=el('span');for(const x of ks)s.append(el('kbd','',keyName(x)));s.append(' '+t);$('#keys').append(s)};add([k.fwd,k.left,k.back,k.right],'Berjalan');add(['Mouse'],'Melihat');add([k.sit],'Duduk');add([k.menu],'Pengaturan')}
 get open(){return this.dlg.open}
 toggle(){if(this.dlg.open)this.dlg.close();else{document.exitPointerLock?.();this.panel();this.dlg.show()}}
 panel(){const S=this.S,pr=$('#presets');pr.innerHTML='';for(const p of [...Object.keys(PRESETS),'Custom']){const b=el('button',p==S.preset?'on':'',PNAME[p]);b.dataset.p=p;b.onclick=()=>{S.usePreset(p);this.panel()};pr.append(b)}
  const t=$('#tabs');t.innerHTML='';for(const n in SCHEMA){const b=el('button',n==this.tab?'on':'',n);b.onclick=()=>{this.tab=n;this.panel();$('#opts').scrollTop=0};t.append(b)}
  const o=$('#opts'),st=o.scrollTop;o.innerHTML='';for(const [k,d] of Object.entries(SCHEMA[this.tab])){const r=el('label','row');r.append(el('span','',d.n));let i;
   if(d.o){i=el('select');for(const [v,n] of d.o)i.add(new Option(n,v));i.value=S.v[k];i.onchange=()=>{S.set(k,+i.value);this.mark()}}
   else if(d.c){i=el('input');i.type='checkbox';i.checked=!!S.v[k];i.onchange=()=>{S.set(k,+i.checked);this.mark()}}
   else{i=el('input');i.type='range';i.min=d.a;i.max=d.b;i.step=d.s;i.value=S.v[k];const out=el('output','',S.v[k]+d.u);i.oninput=()=>{out.textContent=i.value+d.u;S.set(k,+i.value);this.mark()};i.ondblclick=()=>{i.value=d.d;i.oninput()};r.append(out)}
   i.id='o-'+k;r.insertBefore(i,r.children[1]||null);o.append(r)}
  if(this.tab=='Kontrol')for(const k in KEYS){const r=el('div','row');r.append(el('span','',KEYS[k][0]));const b=el('button','key',this.bind==k?'Tekan tombol…':keyName(S.k[k]));b.onclick=()=>{this.bind=k;this.panel()};r.append(b);o.append(r)}o.scrollTop=st}
 mark(){for(const b of $('#presets').children)b.className=b.dataset.p==this.S.preset?'on':''}
 key(e){if(!this.bind)return false;e.preventDefault();if(e.code!='Escape'){const k=this.S.k,o=Object.keys(k).find(a=>k[a]==e.code);if(o)k[o]=k[this.bind];k[this.bind]=e.code;this.S.save()}this.bind='';this.nav();this.panel();return true}}
