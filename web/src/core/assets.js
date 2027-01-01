import * as T from 'three'
import {GLTFLoader} from '../../vendor/jsm/loaders/GLTFLoader.js'
export const manager=new T.LoadingManager
// Safari lama tidak mengenal AVIF: coba baca satu gambar mungil, kalau gagal semua tekstur diambil dari cadangan WebP.
export const formats=async()=>{const b=Uint8Array.from(atob('AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAABwAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAgAAAAIAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAkbWRhdBIACgg4CL9pAQ0GkDIOGsJi5OAAFAAAkDWOOmA='),c=>c.charCodeAt(0));let ok=false;try{const i=await Promise.race([createImageBitmap(new Blob([b],{type:'image/avif'})),new Promise((_,n)=>setTimeout(n,3000))]);ok=i.width>0}catch{}if(!ok)manager.setURLModifier(u=>u.replace(/\.avif$/,'.webp'));return ok}
const bmp=new T.ImageBitmapLoader(manager);bmp.setOptions({premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:'flipY'})
const small=new T.ImageBitmapLoader(manager);small.setOptions({premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:'flipY',resizeWidth:1024,resizeHeight:1024,resizeQuality:'high'});let lite=false;export const setLite=v=>lite=v
export const failed=[];let aniso=8;export const setAniso=v=>aniso=v
export const all=[];export const setAllAniso=v=>{aniso=v;for(const t of all){t.anisotropy=v;t.needsUpdate=true}}
export async function tex(name,srgb=false){const t=new T.Texture;t.name='tex:'+name;t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.anisotropy=aniso;if(srgb)t.colorSpace=T.SRGBColorSpace
 try{t.image=await (lite&&/_[cn]\./.test(name)?small:bmp).loadAsync('assets/tex/'+name);t.needsUpdate=true}catch(e){failed.push(name);console.error('Tekstur gagal:',name,e)}all.push(t);return t}
export async function pbr(n){const [c,nr]=await Promise.all([tex(n+'_c.avif',true),tex(n+'_n.avif')]);return{c,n:nr}}
const gl=new GLTFLoader(manager)
export async function model(n){try{const g=await gl.loadAsync(`assets/models/${n}/${n}.gltf`);const m=[];g.scene.traverse(o=>o.isMesh&&m.push(o));return m}catch(e){failed.push(n);console.error('Model gagal:',n,e);return[]}}
export const hdr=()=>new Promise((ok,no)=>{const w=new Worker('src/workers/hdr.js');w.onerror=e=>no(Error('langit: '+e.message));w.onmessage=({data:q})=>{w.terminate();if(q.err)return no(Error('langit: '+q.err));const t=new T.DataTexture(q.d,q.w,q.h,T.RGBAFormat,T.HalfFloatType);t.flipY=true;t.colorSpace=T.LinearSRGBColorSpace;ok(t)};w.postMessage(new URL('assets/sky/overcast.hdr',document.baseURI).href)})
// ---------- memberi napas ke browser ----------
export const frame=()=>new Promise(r=>{let d=0;const f=()=>d||(d=1,r());requestAnimationFrame(f);setTimeout(f,60)})
let last=performance.now();export const breathe=async()=>{if(performance.now()-last>14){await frame();last=performance.now()}}
// Jalankan fn tanpa menggambar sampai semua shader siap (kompilasi di driver, bukan membekukan halaman), lalu sekali sungguhan.
export async function settle(R,fn,prog){let top=0;for(let i=0;i<4000;i++){R.dry=true;R.pending=0;R.deadline=performance.now()+10;try{fn()}finally{R.dry=false}if(!R.pending)break;top=Math.max(top,R.pending);prog?.(1-R.pending/top);await frame()}fn();last=performance.now()}
export async function upload(R,list){for(const t of list){if(t?.image&&(t.image.width||t.image.data)){R.initTexture(t);await breathe()}}}
