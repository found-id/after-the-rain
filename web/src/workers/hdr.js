// Mengurai langit HDR (RGBE) di luar thread utama. Berkas hanya berisi belahan atas; bagian bawah tidak pernah dilihat shader.
onmessage=async e=>{try{const r=await fetch(e.data);if(!r.ok)throw Error('HTTP '+r.status);const b=new Uint8Array(await r.arrayBuffer());let p=0,line=()=>{let s='';while(b[p]!=10)s+=String.fromCharCode(b[p++]);p++;return s},l;while((l=line())!='');const m=line().match(/-Y (\d+) \+X (\d+)/),h=+m[1],w=+m[2],H=w/2
 const out=new Uint16Array(w*H*4),sc=new Uint8Array(w*4),f=new Float32Array(1),u=new Uint32Array(f.buffer),half=v=>{f[0]=Math.min(v,65504);const x=u[0],E=(x>>>23&255)-112;return E<=0?(E<-10?0:((x&0x7fffff|0x800000)>>(14-E))):E<<10|(x&0x7fffff)>>13}
 for(let y=0;y<h;y++){if(b[p]!=2||b[p+1]!=2)throw Error('RGBE');p+=4;for(let c=0;c<4;c++)for(let x=0;x<w;){let n=b[p++];if(n>128){n-=128;const v=b[p++];while(n--)sc[c*w+x++]=v}else while(n--)sc[c*w+x++]=b[p++]}
  for(let x=0;x<w;x++){const s=Math.pow(2,sc[3*w+x]-136),k=(y*w+x)*4;out[k]=half(sc[x]*s);out[k+1]=half(sc[w+x]*s);out[k+2]=half(sc[2*w+x]*s);out[k+3]=15360}}
 const last=out.slice((h-1)*w*4,h*w*4);for(let y=h;y<H;y++)out.set(last,y*w*4)
 postMessage({w,h:H,d:out},[out.buffer])}catch(x){postMessage({err:x.message})}}
