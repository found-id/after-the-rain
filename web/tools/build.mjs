// Versi rilis: node tools/build.mjs → dist/ (satu berkas JS, nama ber-hash, sudah dikompres gzip dan brotli)
import {build} from 'esbuild';import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import crypto from 'node:crypto'
const D='dist',hash=b=>crypto.createHash('sha1').update(b).digest('hex').slice(0,10),walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)])
fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D)
const three={name:'three',setup(b){b.onResolve({filter:/^three$/},()=>({path:path.resolve('vendor/three.module.js')}))}},opt={bundle:true,minify:true,write:false,format:'esm',target:'es2022',plugins:[three],legalComments:'none'}
// aset disimpan di folder bernama hash isinya, supaya browser boleh menyimpannya selamanya
const A='a-'+hash(Buffer.concat(walk('assets').sort().map(f=>fs.readFileSync(f))));fs.cpSync('assets',`${D}/${A}`,{recursive:true})
const files={};for(const w of ['synth','hdr']){const c=(await build({...opt,format:'iife',entryPoints:[`src/workers/${w}.js`]})).outputFiles[0].contents,n=`w-${w}-${hash(c)}.js`;fs.writeFileSync(`${D}/${n}`,c);files[`src/workers/${w}.js`]=n}
let js=(await build({...opt,entryPoints:['src/main.js']})).outputFiles[0].text;for(const k in files){if(!js.includes(k))throw Error('worker tidak dirujuk: '+k);js=js.replaceAll(k,files[k])}js=js.replaceAll('assets/',A+'/')
const J=`game-${hash(js)}.js`;fs.writeFileSync(`${D}/${J}`,js)
let h=fs.readFileSync('index.html','utf8').replace(/<script type="importmap">.*?<\/script>\n?/s,'').replace('./src/main.js','./'+J).replace('</title>',`</title>\n<link rel="modulepreload" href="./${J}">`);if(h.includes('src/main.js'))throw Error('index');fs.writeFileSync(`${D}/index.html`,h)
for(const f of ['icon.svg','cover.jpg','CREDITS.md'])if(fs.existsSync(f))fs.copyFileSync(f,`${D}/${f}`)
let raw=0,net=0;for(const f of walk(D)){const b=fs.readFileSync(f);raw+=b.length;if(!/\.(js|html|svg|gltf|bin|hdr|md)$/.test(f)){net+=b.length;continue}const br=zlib.brotliCompressSync(b,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:11}});fs.writeFileSync(f+'.br',br);fs.writeFileSync(f+'.gz',zlib.gzipSync(b,{level:9}));net+=br.length}
console.log(`dist/ siap: ${(raw/1e6).toFixed(1)} MB, terkirim ${(net/1e6).toFixed(1)} MB`)
