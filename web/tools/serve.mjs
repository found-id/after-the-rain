// Server statis kecil tanpa dependensi: node tools/serve.mjs [port] [--open]
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {exec} from 'node:child_process'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..',process.argv.includes('--dist')?'dist':'.')
const port=+(process.argv[2]||8080),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gltf':'model/gltf+json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'}
http.createServer((q,s)=>{let u;try{u=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch{s.writeHead(400);return s.end()}
let f=path.join(root,u);if(f!==root&&!f.startsWith(root+path.sep)){s.writeHead(403);return s.end()}
fs.stat(f,(e,st)=>{if(!e&&st.isDirectory()){f=path.join(f,'index.html')}
fs.stat(f,(e,st)=>{if(e||!st.isFile()){s.writeHead(404);return s.end('404')}
const type=mime[path.extname(f).toLowerCase()]||'application/octet-stream',enc={};if(/\bbr\b/.test(q.headers['accept-encoding']||'')&&fs.existsSync(f+'.br')){f+='.br';st=fs.statSync(f);enc['Content-Encoding']='br'}
s.writeHead(200,{...enc,'Content-Type':type,'Content-Length':st.size,'Cache-Control':'no-cache'});fs.createReadStream(f).pipe(s)})})})
.on('error',e=>{console.error(e.code==='EADDRINUSE'?`Port ${port} sedang dipakai. Coba: node tools/serve.mjs ${port+1} --open`:e);process.exit(1)})
.listen(port,'127.0.0.1',()=>{const u=`http://127.0.0.1:${port}/`;console.log('After the Rain  →  '+u+'\nTutup jendela ini untuk berhenti.');if(process.argv.includes('--open'))exec(process.platform==='win32'?`start "" "${u}"`:`xdg-open "${u}"`)})
