// Sintesis suara di luar thread utama. Butiran diambil dari 256 contoh siap pakai, bukan dihitung ulang satu per satu.
const R=Math.random,rr=(a,b)=>a+(b-a)*R(),lerp=(a,b,t)=>a+(b-a)*t
function grain(sr,sec,{rate,tone=[1000,2000],dec=.003,bed=0,lp=.3}){const n=Math.floor(sec*sr),X=Math.floor(sr*.4),out=[]
 const K=48000/sr,q=1-Math.pow(1-lp,K),bd=bed/Math.sqrt(K),q2=1-Math.pow(.5,K)
 const lib=[];if(rate)for(let k=0;k<256;k++){const f=lerp(tone[0],tone[1],R())*6.2832/sr,dc=Math.exp(-1/(dec*rr(.5,1.7)*sr)),L=Math.min(Math.floor(dec*sr*6),2400),g=new Float32Array(L);let e=1,ph=R()*6,m=0;for(let i=0;i<L;i++){g[i]=Math.sin(ph)*e*(i<6?i/6:1);ph+=f*(1-.12*i/L);e*=dc;if(e<.004){m=i;break}m=i}lib.push(g.subarray(0,m+1))}
 for(let k=0;k<2;k++){const d=new Float32Array(n);let y=0,z=0;if(bed)for(let i=0;i<n;i++){y+=(R()*2-1-y)*q;z+=(y-z)*q2;d[i]=(y*.6+z*.4)*bd}
  const cnt=Math.floor(rate*sec);for(let c=0;c<cnt;c++){const g=lib[R()*256|0],at=Math.floor(R()*(n-g.length)),a=Math.min(1,.028/Math.pow(R()+.004,.62))*.5;for(let i=0;i<g.length;i++)d[at+i]+=g[i]*a}
  for(let i=0;i<X;i++){const t=i/X;d[i]=d[i]*Math.sqrt(t)+d[n-X+i]*Math.sqrt(1-t)}
  out.push(d.slice(0,n-X))}
 return out}
function impulse(sr){const L=Math.floor(sr*3.4),o=[];for(let k=0;k<2;k++){const d=new Float32Array(L);let lp=0;for(let i=0;i<L;i++){const t=i/L;lp+=((R()*2-1)-lp)*lerp(.55,.08,t);d[i]=lp*Math.pow(1-t,3.2)*(i<sr*.03?i/(sr*.03):1)}o.push(d)}return o}
onmessage=e=>{for(const j of e.data){const d=j.ir?impulse(j.sr):grain(j.sr,j.sec,j.opt);postMessage({id:j.id,sr:j.sr,d},d.map(a=>a.buffer))}close()}
